// Contact sheet of baselines for human review: node qa/sheet.mjs <engine> -> qa/out/sheet-<engine>.png
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import { BASELINES, OUT, ensureDir } from './lib.mjs';
import { VIEWS } from './views.mjs';

const engine = process.argv[2];
const cols = 2;
const scale = 2; // 1440x900 -> 720x450
const tw = 720;
const th = 450;
const views = VIEWS.map((v) => v.id);
const rows = Math.ceil(views.length / cols);
const sheet = new PNG({ width: tw * cols, height: th * rows });
views.forEach((id, i) => {
  const src = PNG.sync.read(fs.readFileSync(path.join(BASELINES, engine, `${id}.png`)));
  const ox = (i % cols) * tw;
  const oy = Math.floor(i / cols) * th;
  for (let y = 0; y < th; y += 1) {
    for (let x = 0; x < tw; x += 1) {
      for (let c = 0; c < 4; c += 1) {
        let sum = 0;
        for (let dy = 0; dy < scale; dy += 1) for (let dx = 0; dx < scale; dx += 1) sum += src.data[((y * scale + dy) * src.width + (x * scale + dx)) * 4 + c];
        sheet.data[((oy + y) * sheet.width + ox + x) * 4 + c] = sum / (scale * scale);
      }
    }
  }
});
ensureDir(OUT);
const out = path.join(OUT, `sheet-${engine}.png`);
fs.writeFileSync(out, PNG.sync.write(sheet));
console.log(out);
