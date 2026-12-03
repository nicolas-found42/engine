import * as THREE from 'three';

function finish(canvas, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/** Silver coil cover top: raised HONDA lettering, i-VTEC badge and three ribs. Returns {map, bump}. */
export function coilCoverTextures() {
  const W = 2048;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const b = document.createElement('canvas');
  b.width = W;
  b.height = H;
  const h = b.getContext('2d');

  // base silver (light satin metallic paint) with a faint vertical gradient
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#a4a7a7');
  grad.addColorStop(0.5, '#979a9a');
  grad.addColorStop(1, '#8a8d8d');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  // speckle
  for (let i = 0; i < 9000; i += 1) {
    g.fillStyle = `rgba(${90 + Math.random() * 90},${90 + Math.random() * 90},${90 + Math.random() * 90},0.05)`;
    g.fillRect(Math.random() * W, Math.random() * H, 2, 2);
  }
  h.fillStyle = '#808080';
  h.fillRect(0, 0, W, H);

  // three thin raised ribs (two above the badge, one below) running along the length
  for (const y of [34, 76, 470]) {
    g.fillStyle = 'rgba(255,255,255,0.55)';
    g.fillRect(40, y, W - 80, 4);
    g.fillStyle = 'rgba(70,72,74,0.5)';
    g.fillRect(40, y + 4, W - 80, 5);
    h.fillStyle = '#d0d0d0';
    h.fillRect(40, y, W - 80, 7);
  }

  // HONDA raised lettering
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '900 262px "Arial Black", "Helvetica Neue", Arial, sans-serif';
  const word = 'HONDA';
  const cx = W * 0.5;
  const cy = 190;
  // shadow edge then light face to read as embossed
  g.save();
  g.letterSpacing = '14px';
  g.fillStyle = 'rgba(60,62,64,0.8)';
  g.fillText(word, cx + 5, cy + 7);
  g.fillStyle = '#c5c8c8';
  g.fillText(word, cx, cy);
  g.strokeStyle = 'rgba(120,122,124,0.9)';
  g.lineWidth = 3;
  g.strokeText(word, cx, cy);
  g.restore();
  h.save();
  h.textAlign = 'center';
  h.textBaseline = 'middle';
  h.font = g.font;
  h.letterSpacing = '14px';
  h.fillStyle = '#ffffff';
  h.fillText(word, cx, cy);
  h.restore();

  // i-VTEC badge (red, chrome rim)
  const bx = W * 0.5 - 280;
  const by = 360;
  const bw = 560;
  const bh = 104;
  g.fillStyle = '#8c8e90';
  g.fillRect(bx - 8, by - 8, bw + 16, bh + 16);
  g.fillStyle = '#c40d16';
  g.fillRect(bx, by, bw, bh);
  g.fillStyle = '#f5f5f5';
  g.font = 'italic 800 90px "Arial", sans-serif';
  g.letterSpacing = '3px';
  g.fillText('i-VTEC', W * 0.5, by + bh / 2 + 4);
  h.fillStyle = '#b8b8b8';
  h.fillRect(bx - 8, by - 8, bw + 16, bh + 16);

  return { map: finish(c), bump: finish(b, false) };
}

/** Silver 'HONDA' strip on the red cam cover (machined aluminium with etched letters). */
export function hondaStripTexture() {
  const W = 2048;
  const H = 160;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#f1f2f1');
  grad.addColorStop(0.5, '#c8cac9');
  grad.addColorStop(1, '#e2e3e2');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 1600; i += 1) {
    g.fillStyle = `rgba(80,80,80,${Math.random() * 0.06})`;
    g.fillRect(Math.random() * W, Math.random() * H, 80 + Math.random() * 120, 1);
  }
  g.fillStyle = 'rgba(40,42,44,0.55)';
  g.fillRect(0, 0, W, 6);
  g.fillRect(0, H - 6, W, 6);
  g.fillStyle = '#6e7173';
  g.font = '900 96px "Arial Black", Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.letterSpacing = '16px';
  g.fillText('HONDA', W * 0.5, H / 2 + 4);
  return finish(c);
}

/** Small spec sticker for the intake manifold / valve-cover end. */
export function stickerTexture(lines, bg = '#e8e6dc') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#151515';
  g.font = '700 26px Arial, sans-serif';
  g.textAlign = 'left';
  lines.forEach((l, i) => g.fillText(l, 12, 34 + i * 34));
  g.fillStyle = '#d3181f';
  g.fillRect(0, 0, 256, 8);
  return finish(c);
}

/** i-VTEC / "K20A" cast marking for the intake plenum. */
export function plenumTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 512, 128);
  g.fillStyle = 'rgba(90,92,94,0.9)';
  g.font = '800 64px Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('K20A', 256, 64);
  return finish(c);
}
