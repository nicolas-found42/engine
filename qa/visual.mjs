// Automated visual regression.
//   node qa/visual.mjs            compare against qa/baselines
//   node qa/visual.mjs --update   (re)write baselines
//   node qa/visual.mjs --engine=rotary --view=hero
// Deterministic: simulation time is frozen (?qa=1), crank angle and camera are set explicitly.
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import { launch, BASELINES, OUT, ensureDir, report, writeJson } from './lib.mjs';
import { VIEWS, CRANK_ANGLE_DEG } from './views.mjs';

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, '').split('=');
    return [k, v ?? true];
  }),
);
const UPDATE = Boolean(args.update);
const MAX_DIFF_RATIO = Number(args.tolerance ?? 0.004); // fraction of pixels allowed to differ
const PIXEL_THRESHOLD = 0.12; // pixelmatch per-pixel colour sensitivity

const outDir = ensureDir(path.join(OUT, 'visual'));
const { open, close, page, issues } = await launch();
const rows = [];
const results = [];
let failed = 0;

try {
  await open(null, { hideUI: false });
  const engineIds = args.engine ? [args.engine] : await page.evaluate(() => window.__QA.engines);

  for (const engineId of engineIds) {
    await open(engineId);
    await page.evaluate((deg) => {
      window.__QA.setRpm(0, false);
      window.__QA.setCrank(deg);
    }, CRANK_ANGLE_DEG);

    const views = VIEWS.filter((v) => !args.view || v.id === args.view);
    for (const view of views) {
      await page.evaluate((v) => {
        window.__QA.setView({ cutaway: !!v.cutaway, exploded: !!v.exploded });
        window.__QA.setCamera(v.position, v.target);
        window.__QA.step(v.cutaway || v.exploded ? 2.5 : 0.4);
      }, view);
      const shot = await page.screenshot({ type: 'png' });
      const name = `${engineId}/${view.id}.png`;
      const actualPath = path.join(outDir, 'actual', name);
      ensureDir(path.dirname(actualPath));
      fs.writeFileSync(actualPath, shot);
      const basePath = path.join(BASELINES, name);

      if (UPDATE || !fs.existsSync(basePath)) {
        ensureDir(path.dirname(basePath));
        fs.writeFileSync(basePath, shot);
        rows.push([name, UPDATE ? 'baseline written' : 'new baseline (none existed)', true]);
        results.push({ name, status: 'baseline' });
        continue;
      }

      const a = PNG.sync.read(fs.readFileSync(basePath));
      const b = PNG.sync.read(shot);
      if (a.width !== b.width || a.height !== b.height) {
        rows.push([name, `size mismatch ${a.width}x${a.height} vs ${b.width}x${b.height}`, false]);
        results.push({ name, status: 'size-mismatch' });
        failed += 1;
        continue;
      }
      const diff = new PNG({ width: a.width, height: a.height });
      const bad = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: PIXEL_THRESHOLD });
      const ratio = bad / (a.width * a.height);
      const diffPath = path.join(outDir, 'diff', name);
      ensureDir(path.dirname(diffPath));
      fs.writeFileSync(diffPath, PNG.sync.write(diff));
      const ok = ratio <= MAX_DIFF_RATIO;
      if (!ok) failed += 1;
      rows.push([name, `${(ratio * 100).toFixed(3)}% pixels differ (limit ${(MAX_DIFF_RATIO * 100).toFixed(2)}%)`, ok]);
      results.push({ name, status: ok ? 'pass' : 'fail', diffRatio: ratio });
    }
    // Leave the engine in a neutral state before the next one.
    await page.evaluate(() => window.__QA.setView({ cutaway: false, exploded: false }));
  }
} finally {
  await close();
}

// Contact sheet for human review (baseline | actual | diff).
const items = results
  .map((r) => {
    const cells = ['baseline', 'actual', 'diff']
      .map((kind) => {
        const src =
          kind === 'baseline'
            ? path.join('..', '..', 'baselines', r.name)
            : path.join(kind, r.name);
        return `<figure><img loading="lazy" src="${src}"><figcaption>${kind}</figcaption></figure>`;
      })
      .join('');
    return `<section class="${r.status}"><h3>${r.name} — ${r.status}${r.diffRatio !== undefined ? ` (${(r.diffRatio * 100).toFixed(3)}%)` : ''}</h3><div>${cells}</div></section>`;
  })
  .join('\n');
fs.writeFileSync(
  path.join(outDir, 'index.html'),
  `<!doctype html><meta charset=utf-8><title>Visual regression</title><style>body{background:#111;color:#ddd;font:13px system-ui;margin:20px}section{margin:0 0 28px}section.fail h3{color:#f66}section.pass h3{color:#7c7}div{display:flex;gap:8px}figure{margin:0;flex:1}img{width:100%;border:1px solid #333}figcaption{color:#888;font-size:11px}</style>${items}`,
);
writeJson(path.join(outDir, 'results.json'), { updated: UPDATE, failed, results, issues });

report('Visual regression', rows);
if (issues.pageerrors.length) {
  console.log('\nPage errors during run:');
  issues.pageerrors.forEach((e) => console.log(`  ✗ ${e.split('\n')[0]}`));
  failed += issues.pageerrors.length;
}
console.log(`\nContact sheet: ${path.join(outDir, 'index.html')}`);
console.log(failed ? `\nFAILED: ${failed}` : '\nPASS');
process.exit(failed ? 1 : 0);
