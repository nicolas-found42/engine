// Mechanism check: measures the LIVE scene graph (not the kinematics formulae) to
// prove that each engine's moving parts stay connected and in phase.
//   node qa/mechanism.mjs [--engine=v8]
import path from 'node:path';
import { launch, OUT, report, writeJson } from './lib.mjs';

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, '').split('=');
    return [k, v ?? true];
  }),
);

const { open, close, page, issues } = await launch();
const failures = [];
const summary = {};

function check(rows, name, value, ok) {
  rows.push([name, value, ok]);
  if (!ok) failures.push(name);
}

try {
  await open(null, { hideUI: false });
  const ids = args.engine ? [args.engine] : await page.evaluate(() => window.__QA.engines);

  for (const id of ids) {
    await open(id);
    const rows = [];
    const meta = await page.evaluate(() => ({
      id: window.__QA.state.engineId,
      cycle: window.__QA.ui.meta.cycleDegrees,
      camRatio: window.__QA.ui.meta.camRatio,
      redline: window.__QA.ui.meta.redline,
      chips: window.__QA.ui.meta.firing.chips,
      // Optional published interval table for uneven-firing engines (V10, V-twin).
      intervals: window.__QA.ui.meta.firing.intervals ?? null,
    }));

    // 1. Geometric constraints over a full cycle, measured from the scene graph.
    const sweep = await page.evaluate((cycle) => {
      const worst = new Map();
      const step = 5;
      const e = window.__QA.engine;
      for (let a = 0; a <= cycle; a += step) {
        for (const c of e.mechanismCheck(a)) {
          const prev = worst.get(c.name);
          if (!prev || c.value > prev.value) worst.set(c.name, { ...c, angle: a });
        }
      }
      return [...worst.values()];
    }, meta.cycle);
    if (!sweep.length) check(rows, 'engine exposes mechanismCheck() measurements', 'none returned', false);
    for (const c of sweep) {
      if (c.limit === null || c.limit === undefined) {
        rows.push([c.name, `${c.value.toFixed(3)} (informational)`, undefined]);
      } else {
        check(rows, c.name, `${c.value.toFixed(4)} ≤ ${c.limit} (worst at ${c.angle}°)`, c.value <= c.limit);
      }
    }

    // 2. Firing order measured from piston/valve/rotor state against what the HUD advertises.
    const firing = await page.evaluate(() => {
      const e = window.__QA.engine;
      return typeof e.measureFiringOrder === 'function' ? e.measureFiringOrder() : null;
    });
    if (firing) {
      const expected = meta.chips.join(',');
      check(rows, 'firing order (measured) matches HUD', `${firing.order.join(',')} vs ${expected}`, firing.order.join(',') === expected);
      const gaps = firing.intervals;
      if (meta.intervals) {
        const ok =
          gaps.length === meta.intervals.length &&
          gaps.every((g, i) => Math.abs(g - meta.intervals[i]) < 0.5);
        check(rows, 'firing intervals match published table', `${gaps.map((g) => g.toFixed(1)).join(' / ')}°`, ok);
      } else {
        const even = Math.max(...gaps) - Math.min(...gaps) < 0.5;
        check(rows, 'firing intervals even', gaps.map((g) => g.toFixed(1)).join(' / ') + '°', even);
      }
    } else {
      rows.push(['firing order', 'engine does not implement measureFiringOrder()', false]);
      failures.push(`${id}: measureFiringOrder missing`);
    }

    // 3. Crank speed follows the dyno setpoint (integrator accuracy + frame pacing clamp).
    for (const rpm of [600, Math.round(meta.redline * 0.5), meta.redline]) {
      const measured = await page.evaluate((target) => {
        const q = window.__QA;
        q.setRpm(target, true);
        const a0 = q.engine.crankAngle;
        q.step(0.5, 120);
        const a1 = q.engine.crankAngle;
        return ((a1 - a0) * 180) / Math.PI / 0.5 / 6; // deg/s -> rpm
      }, rpm);
      check(rows, `crank speed @ ${rpm} rpm`, `${measured.toFixed(1)} rpm`, Math.abs(measured - rpm) / rpm < 0.01);
    }
    await page.evaluate(() => window.__QA.setRpm(0, false));

    // 4. Exploded view round-trips and cutaway restores shell materials.
    const exploded = await page.evaluate(() => {
      const q = window.__QA;
      const reg = q.registry();
      q.setView({ exploded: true });
      q.step(2.5);
      let maxDisp = 0;
      for (const p of reg.list) maxDisp = Math.max(maxDisp, p.group.position.distanceTo(p.basePosition));
      q.setView({ exploded: false });
      q.step(3);
      let residual = 0;
      for (const p of reg.list) residual = Math.max(residual, p.group.position.distanceTo(p.basePosition));
      return { maxDisp, residual, parts: reg.list.length };
    });
    check(rows, 'exploded view moves parts', `max ${(exploded.maxDisp * 1000).toFixed(0)} mm over ${exploded.parts} parts`, exploded.maxDisp > 0.05);
    check(rows, 'assemble restores positions', `residual ${(exploded.residual * 1000).toFixed(3)} mm`, exploded.residual < 0.0005);

    const cutaway = await page.evaluate(() => {
      const q = window.__QA;
      const reg = q.registry();
      q.setView({ cutaway: true });
      q.step(2.5);
      const ghost = [];
      for (const p of reg.list) for (const m of p.shellMaterials) ghost.push(m.opacity);
      q.setView({ cutaway: false });
      q.step(3);
      let bad = 0;
      let shells = 0;
      for (const p of reg.list) {
        for (const m of p.shellMaterials) {
          shells += 1;
          const baseOpacity = m.userData.baseOpacity ?? 1;
          if (Math.abs(m.opacity - baseOpacity) > 0.002) bad += 1;
          if (m.depthWrite !== (m.userData.baseDepthWrite ?? true)) bad += 1;
          if (m.transparent !== (m.userData.baseTransparent ?? false)) bad += 1;
        }
        for (const mesh of p.shellMeshes) if (!mesh.castShadow) bad += 1;
      }
      return { ghostMax: Math.max(0, ...ghost), bad, shells };
    });
    check(rows, 'cutaway ghosts shells (≈0.115 opacity)', `max ${cutaway.ghostMax.toFixed(3)} over ${cutaway.shells} shell materials`, cutaway.shells === 0 || cutaway.ghostMax < 0.14);
    check(rows, 'cutaway restores opacity/depthWrite/shadows', `${cutaway.bad} mismatches`, cutaway.bad === 0);

    report(`Mechanism — ${id}`, rows);
    summary[id] = rows.map(([name, value, ok]) => ({ name, value: String(value), ok: ok ?? null }));
  }
} finally {
  await close();
}

writeJson(path.join(OUT, 'mechanism.json'), { failures, summary, issues });
if (issues.pageerrors.length) {
  issues.pageerrors.forEach((e) => console.log(`  ✗ page error: ${e.split('\n')[0]}`));
  failures.push(...issues.pageerrors);
}
console.log(failures.length ? `\nFAILED (${failures.length}):\n  - ${failures.join('\n  - ')}` : '\nPASS');
process.exit(failures.length ? 1 : 0);
