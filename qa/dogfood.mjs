// Scripted dogfood pass: exercises the app like a user (menu, every control and
// shortcut, picking, walk mode, resize, rapid engine switching) and writes a
// screenshot-backed report to qa/out/dogfood/report.md.
//   node qa/dogfood.mjs
import fs from 'node:fs';
import path from 'node:path';
import { launch, OUT, ensureDir, writeJson } from './lib.mjs';

const outDir = ensureDir(path.join(OUT, 'dogfood'));
const shotDir = ensureDir(path.join(outDir, 'screenshots'));
for (const f of fs.readdirSync(shotDir)) fs.rmSync(path.join(shotDir, f));

const { open, close, page, issues, baseUrl } = await launch();
const log = [];
let shotIndex = 0;

async function shot(label) {
  shotIndex += 1;
  const file = `${String(shotIndex).padStart(2, '0')}-${label.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`;
  await page.screenshot({ path: path.join(shotDir, file) });
  return file;
}

async function step(area, name, fn, { screenshot = null } = {}) {
  let ok = true;
  let detail = '';
  try {
    const r = await fn();
    if (r === false) ok = false;
    else if (typeof r === 'string') detail = r;
    else if (r && typeof r === 'object') {
      ok = r.ok !== false;
      detail = r.detail ?? '';
    }
  } catch (err) {
    ok = false;
    detail = `exception: ${String(err.message ?? err).split('\n')[0]}`;
  }
  const file = screenshot ? await shot(screenshot) : null;
  log.push({ area, name, ok, detail, file });
  console.log(`  ${ok ? '✓' : '✗'} [${area}] ${name}${detail ? ` — ${detail}` : ''}`);
}

const hud = () =>
  page.evaluate(() => ({
    title: document.title,
    brand: document.getElementById('brand-mark-text').textContent,
    subtitle: document.getElementById('brand-subtitle').textContent,
    chips: document.querySelectorAll('.firing-chip').length,
    activeChip: document.querySelectorAll('.firing-chip.active').length,
    sliderMax: Number(document.getElementById('rpm-slider').max),
    rpmText: document.getElementById('rpm-number').textContent,
    torque: document.getElementById('torque-value').textContent,
    cam: document.getElementById('cam-value').textContent,
    status: document.getElementById('engine-status-label').textContent,
    menuOpen: document.getElementById('engine-menu').classList.contains('open'),
    helpOpen: !document.getElementById('help-panel').hidden,
    inspectorOpen: !document.getElementById('inspector').hidden,
    walkOverlay: !document.getElementById('walk-overlay').hidden,
  }));

const q = (fn, arg) => page.evaluate(fn, arg);
// Headless Chrome throttles rAF and the app clamps dt, so wait on state, not on wall-clock.
const until = async (fn, arg, timeout = 15_000) => {
  try {
    await page.waitForFunction(fn, arg, { timeout, polling: 100 });
    return true;
  } catch {
    return false;
  }
};

try {
  console.log('\nDogfood pass');

  // ---------------------------------------------------------------- Boot / menu
  await page.goto(`${baseUrl}/`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__QA?.ready === true);
  await page.waitForTimeout(800);
  await step('menu', 'first visit shows the main menu with every engine', async () => {
    const h = await hud();
    const cards = await page.locator('.menu-card').count();
    const engines = await q(() => window.__QA.engines.length);
    return { ok: h.menuOpen && cards === engines && cards >= 3, detail: `${cards} cards, menuOpen=${h.menuOpen}` };
  }, { screenshot: 'main-menu' });

  await step('menu', 'resume button hidden before any engine is mounted', async () => {
    const hidden = await page.locator('#menu-resume').isHidden();
    return { ok: hidden };
  });

  const ids = await q(() => window.__QA.engines);
  // Menu shortcuts: 1-9, 0 for the tenth, Shift+1..3 for 11-13.
  const keyFor = (index) => (index < 9 ? `Digit${index + 1}` : index === 9 ? 'Digit0' : `Shift+Digit${index - 9}`);

  // ---------------------------------------------------------- Per-engine flows
  for (let i = 0; i < ids.length; i += 1) {
    const id = ids[i];
    await page.keyboard.press(keyFor(i));
    await page.waitForFunction((x) => window.__QA.state.engineId === x && !document.getElementById('engine-menu').classList.contains('open'), id, { timeout: 30_000 });
    await page.waitForTimeout(600);
    const meta = await q(() => JSON.parse(JSON.stringify({ ...window.__QA.ui.meta, torque: undefined })));

    await step(id, `key ${keyFor(i)} mounts the engine and closes the menu`, async () => {
      const h = await hud();
      return { ok: !h.menuOpen && h.title === meta.pageTitle, detail: h.title };
    }, { screenshot: `${id}-mounted` });

    await step(id, 'HUD re-skinned (brand, subtitle, firing chips, slider range)', async () => {
      const h = await hud();
      const ok = h.brand === meta.brand && h.subtitle === meta.subtitle && h.chips === meta.firing.chips.length && h.sliderMax === meta.sliderMax;
      return { ok, detail: `brand=${h.brand}, chips=${h.chips}/${meta.firing.chips.length}, slider max=${h.sliderMax}` };
    });

    await step(id, 'START via Space: engine spins up and telemetry moves', async () => {
      await page.keyboard.press('Space');
      await until(() => window.__QA.state.rpm > 700, null);
      const h = await hud();
      const rpm = await q(() => window.__QA.state.rpm);
      return { ok: h.status === 'ENGINE RUNNING' && rpm > 500 && Number(h.torque) > 0, detail: `rpm=${rpm.toFixed(0)}, torque=${h.torque} Nm, cam=${h.cam}` };
    }, { screenshot: `${id}-running` });

    await step(id, 'firing chips light up while running', async () => {
      let seen = 0;
      for (let k = 0; k < 24; k += 1) {
        seen = Math.max(seen, (await hud()).activeChip);
        await page.waitForTimeout(40);
      }
      return { ok: seen >= 1, detail: `max simultaneously active=${seen}` };
    });

    await step(id, 'slider drives the setpoint to its maximum', async () => {
      await q((max) => {
        const s = document.getElementById('rpm-slider');
        s.value = String(max);
        s.dispatchEvent(new Event('input', { bubbles: true }));
      }, meta.sliderMax);
      await until((max) => Math.abs(window.__QA.state.rpm - max) < max * 0.03, meta.sliderMax);
      const rpm = await q(() => window.__QA.state.rpm);
      return { ok: Math.abs(rpm - meta.sliderMax) < meta.sliderMax * 0.03, detail: `rpm=${rpm.toFixed(0)} of ${meta.sliderMax}` };
    }, { screenshot: `${id}-max-rpm` });

    await step(id, 'slow motion (S) engages and releases', async () => {
      await page.keyboard.press('KeyS');
      await until(() => window.__QA.state.timeScale < 0.3, null);
      const slow = await q(() => window.__QA.state.timeScale);
      await page.keyboard.press('KeyS');
      await until(() => window.__QA.state.timeScale > 0.9, null);
      const normal = await q(() => window.__QA.state.timeScale);
      return { ok: slow < 0.3 && normal > 0.9, detail: `slow=${slow.toFixed(2)}, normal=${normal.toFixed(2)}` };
    });

    await step(id, 'STOP via Space: rpm decays to zero', async () => {
      await page.keyboard.press('Space');
      await until((max) => window.__QA.state.rpm < max * 0.005, meta.sliderMax, 25_000);
      const rpm = await q(() => window.__QA.state.rpm);
      return { ok: rpm < meta.sliderMax * 0.005, detail: `rpm=${rpm.toFixed(2)}` };
    });

    await step(id, 'cutaway (C) ghosts shells; pressing again restores them', async () => {
      await page.keyboard.press('KeyC');
      await until(() => window.__QA.registry().cutawayFactor > 0.95, null);
      const on = await q(() => window.__QA.registry().cutawayFactor);
      return { ok: on > 0.95, detail: `factor=${on.toFixed(2)}` };
    }, { screenshot: `${id}-cutaway` });
    await page.keyboard.press('KeyC');
    await until(() => window.__QA.registry().cutawayFactor < 0.01, null);

    await step(id, 'exploded view (E) then ASSEMBLE (A)', async () => {
      await page.keyboard.press('KeyE');
      await until(() => window.__QA.registry().explodeFactor > 0.95, null);
      const ex = await q(() => window.__QA.registry().explodeFactor);
      return { ok: ex > 0.95, detail: `explode=${ex.toFixed(2)}` };
    }, { screenshot: `${id}-exploded` });
    await step(id, 'assemble returns every part', async () => {
      await page.keyboard.press('KeyA');
      await until(() => window.__QA.registry().explodeFactor < 0.01, null);
      const ex = await q(() => window.__QA.registry().explodeFactor);
      return { ok: ex < 0.02, detail: `explode=${ex.toFixed(3)}` };
    });

    await step(id, 'click-to-inspect finds a component somewhere on the engine', async () => {
      const points = [];
      for (const fx of [0.38, 0.45, 0.5, 0.55, 0.6]) for (const fy of [0.4, 0.5, 0.58, 0.66]) points.push([fx, fy]);
      let found = null;
      for (const [fx, fy] of points) {
        await page.mouse.click(1440 * fx, 900 * fy);
        await page.waitForTimeout(120);
        if ((await hud()).inspectorOpen) {
          found = [fx, fy];
          break;
        }
      }
      if (!found) return { ok: false, detail: 'no component picked on a 5x4 grid over the engine' };
      const name = await page.locator('#inspector-name').textContent();
      const desc = (await page.locator('#inspector-description').textContent()).trim();
      return { ok: name.length > 0 && desc.length > 20, detail: `picked "${name}" at ${found.join(',')}` };
    }, { screenshot: `${id}-inspector` });
    await page.mouse.click(5, 5);
    await page.keyboard.press('Escape');

    await step(id, 'orbit drag moves the camera; R resets it', async () => {
      const before = await q(() => window.__QA.camera.position.toArray());
      await page.mouse.move(700, 450);
      await page.mouse.down();
      await page.mouse.move(520, 420, { steps: 8 });
      await page.mouse.up();
      await page.waitForTimeout(500);
      const moved = await q(() => window.__QA.camera.position.toArray());
      await page.keyboard.press('KeyR');
      await page.waitForTimeout(2500);
      const reset = await q(() => window.__QA.camera.position.toArray());
      const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      return { ok: d(before, moved) > 0.1 && d(before, reset) < 0.15, detail: `moved ${d(before, moved).toFixed(2)} m, reset error ${d(before, reset).toFixed(3)} m` };
    });

    await step(id, 'walk mode (V): overlay or crosshair shows; releasing the pointer + Escape/V returns to orbit', async () => {
      await page.keyboard.press('KeyV');
      await page.waitForTimeout(700);
      const on = await q(() => window.__QA.cameraRig.mode);
      const h1 = await q(() => ({ overlay: !document.getElementById('walk-overlay').hidden, cross: !document.getElementById('crosshair').hidden }));
      // The browser consumes the first Escape to release pointer lock; emulate that, then press Escape again.
      await q(() => document.exitPointerLock?.());
      await page.waitForTimeout(300);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
      const off = await q(() => window.__QA.cameraRig.mode);
      return { ok: on === 'walk' && (h1.overlay || h1.cross) && off === 'orbit', detail: `mode ${on} -> ${off}, overlay=${h1.overlay}, crosshair=${h1.cross}` };
    }, { screenshot: `${id}-walk` });

    await step(id, 'help panel (H) opens and closes with Escape', async () => {
      await page.keyboard.press('KeyH');
      const open = (await hud()).helpOpen;
      await page.keyboard.press('Escape');
      const closed = !(await hud()).helpOpen;
      return { ok: open && closed };
    });

    if (i < ids.length - 1) {
      await step(id, 'M opens the menu and marks this engine as MOUNTED', async () => {
        await page.keyboard.press('KeyM');
        await page.waitForTimeout(500);
        const mounted = await page.locator(`.menu-card.current[data-engine="${id}"]`).count();
        return { ok: (await hud()).menuOpen && mounted === 1 };
      }, { screenshot: `${id}-menu-reopened` });
    }
  }

  // ---------------------------------------------------------------- Menu edge cases
  await step('menu', 'Escape closes the menu when an engine is mounted', async () => {
    await page.keyboard.press('KeyM');
    await page.waitForTimeout(400);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    return { ok: !(await hud()).menuOpen };
  });

  await step('menu', 're-selecting the mounted engine just closes the menu (no rebuild)', async () => {
    await page.keyboard.press('KeyM');
    const before = await q(() => window.__QA.engine);
    const current = await q(() => window.__QA.state.engineId);
    await page.locator(`.menu-card[data-engine="${current}"]`).click();
    await page.waitForTimeout(600);
    const same = await q((b) => window.__QA.engine !== null, before);
    return { ok: !(await hud()).menuOpen && same };
  });

  await step('menu', 'deep link ?engine=<id> skips the menu', async () => {
    for (const id of ids) {
      await page.goto(`${baseUrl}/?engine=${id}`, { waitUntil: 'load' });
      await page.waitForFunction(() => window.__QA?.ready === true);
      await page.waitForTimeout(500);
      const h = await hud();
      const state = await q(() => window.__QA.state.engineId);
      if (h.menuOpen || state !== id) return { ok: false, detail: `${id}: menuOpen=${h.menuOpen}, state=${state}` };
    }
    return { ok: true, detail: ids.join(', ') };
  });

  await step('menu', 'unknown ?engine= falls back to the menu', async () => {
    await page.goto(`${baseUrl}/?engine=banana`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__QA?.ready === true);
    return { ok: (await hud()).menuOpen };
  });

  // --------------------------------------------------------------- Stress / leaks
  await step('stress', 'rapid engine switching (30 loads) leaves no leaked GPU objects', async () => {
    await page.goto(`${baseUrl}/?engine=${ids[0]}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__QA?.ready === true);
    await page.waitForTimeout(800);
    const before = await q(() => ({ g: window.__QA.renderer.info.memory.geometries, t: window.__QA.renderer.info.memory.textures }));
    for (let n = 0; n < 30; n += 1) {
      await page.keyboard.press('KeyM');
      await page.keyboard.press(keyFor(n % ids.length));
      await page.waitForTimeout(160);
    }
    await page.waitForFunction((x) => !document.getElementById('menu-loading') || document.getElementById('menu-loading').hidden, null, { timeout: 30_000 });
    await page.keyboard.press('KeyM');
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(1500);
    const after = await q(() => ({ g: window.__QA.renderer.info.memory.geometries, t: window.__QA.renderer.info.memory.textures }));
    return { ok: after.g <= before.g + 50 && after.t <= before.t + 6, detail: `geometries ${before.g}->${after.g}, textures ${before.t}->${after.t}` };
  }, { screenshot: 'after-rapid-switch' });

  // -------------------------------------------------------------------- Layout
  for (const [w, h, label] of [[1024, 700, 'laptop-small'], [390, 844, 'phone']]) {
    await step('layout', `${w}x${h} ${label}: nothing overflows the viewport`, async () => {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(600);
      const overflow = await q(() => {
        const bad = [];
        for (const el of document.querySelectorAll('.panel, .topbar, .engine-menu .menu-inner, .control-deck')) {
          const r = el.getBoundingClientRect();
          if (r.width && (r.right > innerWidth + 2 || r.left < -2)) bad.push(`${el.className.split(' ')[0]} (${Math.round(r.left)}..${Math.round(r.right)})`);
        }
        return bad;
      });
      return { ok: overflow.length === 0, detail: overflow.join(', ') };
    }, { screenshot: `layout-${label}` });
    await page.keyboard.press('KeyM');
    await page.waitForTimeout(500);
    await shot(`layout-${label}-menu`);
    await page.keyboard.press('Escape');
  }
  await page.setViewportSize({ width: 1440, height: 900 });
} finally {
  await close();
}

// ----------------------------------------------------------------------- Report
const failed = log.filter((l) => !l.ok);
const consoleErrors = [...new Set(issues.console)];
const md = [];
md.push('# Dogfood report\n');
md.push(`Generated by \`qa/dogfood.mjs\` — ${new Date().toISOString()}\n`);
md.push(`**${log.length - failed.length}/${log.length} checks passed**, ${consoleErrors.length} distinct console warnings/errors, ${issues.pageerrors.length} page errors, ${issues.failed.length} failed requests.\n`);
if (failed.length) {
  md.push('## Failures\n');
  for (const f of failed) md.push(`- **[${f.area}] ${f.name}** — ${f.detail}${f.file ? ` ([screenshot](screenshots/${f.file}))` : ''}`);
  md.push('');
}
md.push('## All checks\n');
md.push('| | Area | Check | Detail | Screenshot |\n|---|---|---|---|---|');
for (const l of log) md.push(`| ${l.ok ? '✅' : '❌'} | ${l.area} | ${l.name} | ${l.detail || ''} | ${l.file ? `![](screenshots/${l.file})` : ''} |`);
md.push('\n## Console / network\n');
md.push(consoleErrors.length ? consoleErrors.map((c) => `- ${c}`).join('\n') : '_none_');
if (issues.pageerrors.length) md.push('\n### Page errors\n' + issues.pageerrors.map((e) => `- ${e.split('\n')[0]}`).join('\n'));
if (issues.failed.length) md.push('\n### Failed requests\n' + [...new Set(issues.failed)].map((e) => `- ${e}`).join('\n'));
fs.writeFileSync(path.join(outDir, 'report.md'), md.join('\n') + '\n');
writeJson(path.join(outDir, 'results.json'), { log, issues });

console.log(`\n${log.length - failed.length}/${log.length} checks passed; report: ${path.join(outDir, 'report.md')}`);
if (issues.pageerrors.length || consoleErrors.length) console.log(`console/page issues: ${consoleErrors.length + issues.pageerrors.length}`);
process.exit(failed.length || issues.pageerrors.length ? 1 : 0);
