import * as THREE from 'three';

function finish(canvas, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/** Black early non-VVT-i cam cover: raised silver TWIN CAM 24 VALVE script. */
export function coverScriptTexture() {
  const W = 2048;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.clearRect(0, 0, W, H);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '900 132px "Arial Black", "Helvetica Neue", Arial, sans-serif';
  g.letterSpacing = '10px';
  // dark drop shadow then a brushed-silver face to suggest cast raised letters
  const word = '2JZ-GTE  TWIN CAM 24 VALVE';
  g.fillStyle = 'rgba(0,0,0,0.85)';
  g.fillText(word, W / 2 + 5, H / 2 + 7);
  g.fillStyle = '#d4d7d5';
  g.fillText(word, W / 2, H / 2);
  g.strokeStyle = 'rgba(40,42,44,0.7)';
  g.lineWidth = 2;
  g.strokeText(word, W / 2, H / 2);
  return finish(c);
}

/** Small oval Toyota-style badge and a rectangular spec plaque. */
export function badgeTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#d9dcd8';
  g.beginPath();
  g.ellipse(128, 80, 116, 66, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#9ea29f';
  g.lineWidth = 6;
  g.stroke();
  g.fillStyle = '#1d2022';
  g.font = '800 42px "Arial Black", Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('TOYOTA', 128, 76);
  g.font = '700 20px Arial, sans-serif';
  g.fillText('MOTOR CORP.', 128, 112);
  return finish(c);
}

/** Cast-in plaque on the intake plenum. */
export function plenumPlaque() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#c9ccc8';
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = '#4b4e4c';
  g.fillRect(0, 0, 512, 6);
  g.fillRect(0, 122, 512, 6);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '800 88px "Arial Black", Arial, sans-serif';
  g.fillText('2JZ-GTE', 256, 68);
  return finish(c);
}
