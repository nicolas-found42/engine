// Perf audit: render cost per engine (draw calls, triangles, GPU memory objects),
// measured frame time with the GPU drained, and a load/unload leak test.
//   node qa/perf.mjs            audit against qa/budgets.json
//   node qa/perf.mjs --update   record qa/baselines/perf.json (regression reference)
import fs from 'node:fs';
import path from 'node:path';
import { launch, OUT, BASELINES, report, writeJson, ensureDir } from './lib.mjs';

const UPDATE = process.argv.includes('--update');
const budgets = JSON.parse(fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), 'budgets.json'), 'utf8'));
const baselinePath = path.join(BASELINES, 'perf.json');
const baseline = fs.existsSync(baselinePath) ? JSON.parse(fs.readFileSync(baselinePath, 'utf8')) : null;

const { open, close, page, issues } = await launch();
const failures = [];
const measured = {};
const rows = [];
const check = (name, value, ok) => {
  rows.push([name, value, ok]);
  if (!ok) failures.push(name);
};

try {
  await open(null, { hideUI: false });
  const ids = await page.evaluate(() => window.__QA.engines);

  for (const id of ids) {
    // Unfrozen page so the real animation loop and registry run.
    await open(id, { qa: false, hideUI: true });
    await page.evaluate(() => window.__QA.setRpm(window.__QA.ui.meta.redline * 0.8, true));
    await page.waitForTimeout(1500);

    const stats = await page.evaluate(async () => {
      const q = window.__QA;
      const r = q.renderer;
      const gl = r.getContext();
      r.info.autoReset = false;
      // rAF cadence while the engine is running at 80% of redline.
      const deltas = [];
      await new Promise((resolve) => {
        let last = performance.now();
        let n = 0;
        const tick = (t) => {
          deltas.push(t - last);
          last = t;
          if (++n < 180) requestAnimationFrame(tick);
          else resolve();
        };
        requestAnimationFrame(tick);
      });
      // GPU-inclusive render cost: render + finish, camera fixed on the hero view.
      q.freeze(true);
      q.setCamera([1.02, 1.92, -1.86], [0, 1.23, 0.03]);
      q.step(0.2);
      const costs = [];
      for (let i = 0; i < 90; i += 1) {
        r.info.reset();
        const t0 = performance.now();
        r.render(q.scene, q.camera);
        gl.finish();
        costs.push(performance.now() - t0);
      }
      const info = r.info;
      const out = {
        calls: info.render.calls,
        triangles: info.render.triangles,
        geometries: info.memory.geometries,
        textures: info.memory.textures,
        programs: info.programs.length,
        deltas,
        costs,
        heapMB: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null,
        pixelRatio: r.getPixelRatio(),
        drawingBuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      };
      r.info.autoReset = true;
      q.freeze(false);
      return out;
    });

    const pct = (arr, p) => {
      const s = [...arr].sort((a, b) => a - b);
      return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))];
    };
    const m = {
      calls: stats.calls,
      triangles: stats.triangles,
      geometries: stats.geometries,
      textures: stats.textures,
      programs: stats.programs,
      rafP50: pct(stats.deltas, 50),
      rafP95: pct(stats.deltas, 95),
      rafP99: pct(stats.deltas, 99),
      renderP50: pct(stats.costs, 50),
      renderP95: pct(stats.costs, 95),
      heapMB: stats.heapMB,
    };
    measured[id] = m;

    const b = budgets.engines[id] ?? budgets.default;
    check(`${id}: draw calls`, `${m.calls} (budget ${b.maxDrawCalls})`, m.calls <= b.maxDrawCalls);
    check(`${id}: triangles`, `${(m.triangles / 1000).toFixed(0)}k (budget ${b.maxTriangles / 1000}k)`, m.triangles <= b.maxTriangles);
    check(`${id}: geometries`, `${m.geometries} (budget ${b.maxGeometries})`, m.geometries <= b.maxGeometries);
    check(`${id}: textures`, `${m.textures} (budget ${budgets.default.maxTextures})`, m.textures <= budgets.default.maxTextures);
    check(`${id}: shader programs`, `${m.programs} (budget ${budgets.default.maxPrograms})`, m.programs <= budgets.default.maxPrograms);
    check(
      `${id}: render+GPU p95`,
      `${m.renderP95.toFixed(2)} ms (budget ${budgets.default.maxRenderP95Ms} ms; p50 ${m.renderP50.toFixed(2)})`,
      m.renderP95 <= budgets.default.maxRenderP95Ms,
    );
    rows.push([`${id}: rAF cadence (informational, headless-throttled)`, `p50 ${pct(stats.deltas, 50).toFixed(1)} / p95 ${m.rafP95.toFixed(1)} ms`, undefined]);

    if (baseline?.[id] && !UPDATE) {
      const tol = budgets.regressionTolerance;
      for (const key of ['calls', 'triangles', 'geometries']) {
        const ok = m[key] <= baseline[id][key] * (1 + tol);
        check(`${id}: ${key} vs baseline`, `${m[key]} vs ${baseline[id][key]} (+${(tol * 100).toFixed(0)}% allowed)`, ok);
      }
    }
  }

  // Leak test: cycle through every engine twice, then return to the first.
  await open(ids[0], { qa: true, hideUI: true });
  const leak = await page.evaluate(async (list) => {
    const q = window.__QA;
    const r = q.renderer;
    const snap = () => ({ g: r.info.memory.geometries, t: r.info.memory.textures, p: r.info.programs.length });
    q.step(0.5);
    const first = snap();
    for (let round = 0; round < 3; round += 1) {
      for (const id of [...list.slice(1), list[0]]) {
        q.loadEngine(id);
        q.step(0.3);
      }
    }
    q.step(0.5);
    return { first, last: snap() };
  }, ids);
  check(
    'leak: geometries after 3 engine cycles',
    `${leak.first.g} -> ${leak.last.g}`,
    leak.last.g <= leak.first.g + 40,
  );
  check(
    'leak: textures after 3 engine cycles',
    `${leak.first.t} -> ${leak.last.t}`,
    leak.last.t <= leak.first.t + 6,
  );
  measured.leak = leak;
} finally {
  await close();
}

report('Perf audit (1440x900, system Chrome)', rows);
writeJson(path.join(OUT, 'perf.json'), { measured, failures, issues });
if (UPDATE) {
  const { leak, ...engines } = measured;
  ensureDir(BASELINES);
  writeJson(baselinePath, engines);
  console.log(`\nBaseline written: ${baselinePath}`);
}
if (issues.pageerrors.length) {
  issues.pageerrors.forEach((e) => console.log(`  ✗ page error: ${e.split('\n')[0]}`));
  failures.push(...issues.pageerrors);
}
console.log(failures.length ? `\nFAILED (${failures.length}):\n  - ${failures.join('\n  - ')}` : '\nPASS');
process.exit(failures.length ? 1 : 0);
