import * as THREE from 'three';
import { makeLabelTexture } from '../../kit/materials.js';

function finish(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/** Round chrome air-cleaner badge: arched TWIN CAM, large 88 under the centre screw. */
export function airCleanerBadge() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 512, 512);
  // chrome outer ring
  const rim = g.createLinearGradient(0, 0, 512, 512);
  rim.addColorStop(0, '#f4f5f2');
  rim.addColorStop(0.35, '#959a9d');
  rim.addColorStop(0.55, '#e8eae6');
  rim.addColorStop(1, '#6f7478');
  g.fillStyle = rim;
  g.beginPath();
  g.arc(256, 256, 250, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#141619';
  g.beginPath();
  g.arc(256, 256, 218, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#cdd0cb';
  g.lineWidth = 4;
  g.beginPath();
  g.arc(256, 256, 218, 0, Math.PI * 2);
  g.stroke();

  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#e9eae5';
  // arched TWIN CAM
  const text = 'TWIN CAM';
  const r = 166;
  g.font = '800 66px "Arial Black", Arial, sans-serif';
  for (let i = 0; i < text.length; i += 1) {
    const a = Math.PI * (1.15 + (i / (text.length - 1)) * 0.7);
    g.save();
    g.translate(256 + Math.cos(a) * r, 256 + Math.sin(a) * r);
    g.rotate(a + Math.PI / 2);
    g.fillText(text[i], 0, 0);
    g.restore();
  }
  g.font = '900 130px "Arial Black", Arial, sans-serif';
  g.fillText('88', 256, 318);
  g.font = '600 24px Arial, sans-serif';
  g.fillText('TWIN CAM 88', 256, 398);
  g.fillStyle = '#a8aca9';
  g.beginPath();
  g.arc(256, 256, 24, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#414648';
  g.beginPath();
  g.arc(256, 256, 13, 0, Math.PI * 2);
  g.fill();
  return finish(c);
}

/** Cam-cover medallion: black field, concentric chrome rings, bar & shield motif. */
export function camMedallion() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(230, 200, 20, 256, 256, 250);
  grad.addColorStop(0, '#e3e5e1');
  grad.addColorStop(0.7, '#9ba0a2');
  grad.addColorStop(1, '#565b5e');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(256, 256, 248, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#17191b';
  g.beginPath();
  g.arc(256, 256, 200, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#c3c7c4';
  g.lineWidth = 5;
  g.beginPath();
  g.arc(256, 256, 176, 0, Math.PI * 2);
  g.stroke();
  // shield
  g.fillStyle = '#d9dbd7';
  g.beginPath();
  g.moveTo(256, 118);
  g.lineTo(334, 152);
  g.lineTo(334, 270);
  g.quadraticCurveTo(330, 336, 256, 386);
  g.quadraticCurveTo(182, 336, 178, 270);
  g.lineTo(178, 152);
  g.closePath();
  g.fill();
  g.fillStyle = '#16181a';
  g.fillRect(190, 156, 132, 22);
  g.fillRect(190, 326, 132, 14);
  g.font = '900 52px "Arial Black", Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('HD', 256, 254);
  g.font = '700 26px Arial, sans-serif';
  g.fillStyle = '#c8cbc6';
  g.fillText('TWIN CAM 88', 256, 312);
  return finish(c);
}

/** Cast-in identification plate on the cam chest. */
export function twinCamPlate() {
  return makeLabelTexture(['TWIN CAM 88', '1450 cc · 88 ci', '45 deg V-TWIN · OHV'], {
    bg: '#b9b8aa',
    fg: '#191a18',
    accent: '#8a1c16',
    width: 512,
    height: 256,
  });
}
