// Headless screenshot capture for visual review.
//   node qa/capture.mjs <engine-id> [outDir] [--view=hero,front,...] [--angle=37] [--ui]
// Uses the same frozen-time __QA surface as the regression suites, so captures
// are deterministic. Writes 1440x900 PNGs; no GUI window is opened.
import fs from 'node:fs';
import path from 'node:path';
import { launch, OUT, ensureDir } from './lib.mjs';
import { VIEWS, CRANK_ANGLE_DEG } from './views.mjs';

const args = process.argv.slice(2);
const engine = args.find((a) => !a.startsWith('--')) ?? null;
const outArg = args.find((a) => a.startsWith('--out='));
outArg && args.splice(args.indexOf(outArg), 1);
const outDir = outArg ? outArg.slice(6) : path.join(OUT, 'capture');
const viewArg = args.find((a) => a.startsWith('--view='));
const angleArg = args.find((a) => a.startsWith('--angle='));
const showUi = args.includes('--ui');
const views = (viewArg ? viewArg.slice(7).split(',') : VIEWS.map((v) => v.id))
  .map((id) => VIEWS.find((v) => v.id === id))
  .filter(Boolean);
const angle = angleArg ? Number(angleArg.slice(8)) : CRANK_ANGLE_DEG;

if (!engine) {
  console.error('usage: node qa/capture.mjs <engine-id> [--out=dir] [--view=hero,front] [--angle=37] [--ui]');
  process.exit(2);
}
ensureDir(outDir);
const { open, close, page, issues } = await launch();
try {
  await open(engine);
  await page.evaluate((deg) => {
    window.__QA.setRpm(0, false);
    window.__QA.setCrank(deg);
  }, angle);
  for (const view of views) {
    await page.evaluate((v) => {
      window.__QA.setView({ cutaway: !!v.cutaway, exploded: !!v.exploded });
      window.__QA.setCamera(v.position, v.target);
      window.__QA.step(v.cutaway || v.exploded ? 2.5 : 0.4);
    }, view);
    await page.evaluate((flag) => window.__QA.setView({ hideUI: !flag }), showUi);
    const file = path.join(outDir, `${engine}-${view.id}.png`);
    await page.screenshot({ type: 'png', path: file });
    console.log(file);
  }
} finally {
  await close();
}
if (issues.pageerrors.length) {
  issues.pageerrors.forEach((e) => console.error(`page error: ${e.split('\n')[0]}`));
  process.exitCode = 1;
}
