import * as THREE from 'three';

function finish(canvas, { srgb = true } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

function canvasOf(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

/** Four interlocking Audi rings, drawn as offset ellipses. */
function rings(g, cx, cy, rx, ry, gap, color, width = 6) {
  g.save();
  g.strokeStyle = color;
  g.lineWidth = width;
  for (let i = 0; i < 4; i += 1) {
    g.beginPath();
    g.ellipse(cx + (i - 1.5) * gap, cy, rx, ry, 0, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();
}

/** Brushed silver "2.5 TFSI" plaque for the red cam cover (shot-06 style). */
export function coverPlaqueTexture() {
  const [c, g] = canvasOf(1024, 256);
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#f3f5f4');
  grad.addColorStop(0.35, '#b9bdbe');
  grad.addColorStop(0.6, '#e4e7e6');
  grad.addColorStop(1, '#9ba0a2');
  g.fillStyle = grad;
  g.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 1600; i += 1) {
    g.fillStyle = `rgba(70,75,78,${Math.random() * 0.06})`;
    g.fillRect(Math.random() * 1024, Math.random() * 256, 40 + Math.random() * 120, 1);
  }
  g.strokeStyle = '#74797c';
  g.lineWidth = 10;
  g.strokeRect(8, 8, 1008, 240);
  rings(g, 215, 128, 66, 44, 78, '#1c1e20', 7);
  g.fillStyle = '#202326';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '800 88px "Helvetica Neue", Arial, sans-serif';
  g.fillText('2.5 TFSI', 690, 120);
  g.font = '600 32px "Helvetica Neue", Arial, sans-serif';
  g.fillStyle = '#5b6165';
  g.fillText('DAZA  ·  2,480 cc', 690, 194);
  return finish(c);
}

/** Audi rings + TFSI script for the intake plenum cover (shot-01 style). */
export function plenumBadgeTexture() {
  const [c, g] = canvasOf(1024, 256);
  g.clearRect(0, 0, 1024, 256);
  g.fillStyle = 'rgba(18,20,22,0.16)';
  g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = 'rgba(235,238,238,0.92)';
  g.lineWidth = 5;
  g.strokeRect(18, 18, 988, 220);
  rings(g, 258, 128, 58, 42, 72, 'rgba(234,238,238,0.95)', 6);
  g.fillStyle = 'rgba(236,239,239,0.96)';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '800 120px "Helvetica Neue", Arial, sans-serif';
  g.fillText('TFSI', 700, 130);
  return finish(c);
}

/** Small etched cast marking for the intake manifold / AVS cover. */
export function castMarkTexture(text, sub = '') {
  const [c, g] = canvasOf(512, 128);
  g.clearRect(0, 0, 512, 128);
  g.fillStyle = 'rgba(48,52,55,0.78)';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '800 68px "Helvetica Neue", Arial, sans-serif';
  g.fillText(text, 256, 52);
  if (sub) {
    g.font = '600 30px "Helvetica Neue", Arial, sans-serif';
    g.fillText(sub, 256, 106);
  }
  return finish(c);
}

/** Five individual coil-top caps; faint raised pads and connector slots. */
export function coilTopTexture() {
  const [c, g] = canvasOf(256, 256);
  g.fillStyle = '#202225';
  g.fillRect(0, 0, 256, 256);
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#34373b');
  grad.addColorStop(1, '#17191b');
  g.fillStyle = grad;
  g.fillRect(18, 18, 220, 220);
  g.strokeStyle = '#4a4e52';
  g.lineWidth = 5;
  g.strokeRect(30, 30, 196, 196);
  g.fillStyle = '#0c0d0e';
  g.fillRect(88, 88, 80, 80);
  g.fillStyle = '#2a2d30';
  g.fillRect(100, 100, 56, 56);
  return finish(c);
}
