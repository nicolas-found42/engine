import * as THREE from 'three';
import { boltField, roundedBox, makeHose } from '../../kit/geometry.js';
import { offsetPolyline } from './kin.js';
import { extrudeBetween, circlePts, zCyl, mesh, tube, merged } from './helpers.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const ROT_Z = [-0.0525, 0.0525];
const FLANGE_Z = [-0.1105, 0, 0.1105];

function atPolar(pts, deg) {
  const a = (deg * Math.PI) / 180;
  let best = 1e9;
  let bi = 0;
  pts.forEach((p, i) => {
    const d = Math.abs(Math.atan2(Math.sin(Math.atan2(p[1], p[0]) - a), Math.cos(Math.atan2(p[1], p[0]) - a)));
    if (d < best) {
      best = d;
      bi = i;
    }
  });
  const p = pts[bi];
  const q = pts[(bi + 1) % pts.length];
  const o = pts[(bi + pts.length - 1) % pts.length];
  let tx = q[0] - o[0];
  let ty = q[1] - o[1];
  const l = Math.hypot(tx, ty);
  tx /= l;
  ty /= l;
  return { x: p[0], y: p[1], nx: ty, ny: -tx };
}

function atX(pts, x) {
  let best = 1e9;
  let bi = 0;
  pts.forEach((p, i) => {
    if (p[1] > 0 && Math.abs(p[0] - x) < best) {
      best = Math.abs(p[0] - x);
      bi = i;
    }
  });
  const p = pts[bi];
  const q = pts[(bi + 1) % pts.length];
  const o = pts[(bi + pts.length - 1) % pts.length];
  let tx = q[0] - o[0];
  let ty = q[1] - o[1];
  const l = Math.hypot(tx, ty);
  tx /= l;
  ty /= l;
  return { x: p[0], y: p[1], nx: ty, ny: -tx };
}

function labelTexture() {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 800;
  const x = c.getContext('2d');
  x.clearRect(0, 0, 640, 800);
  // red shield: wide at the rear (top of canvas = toward -x of the plane's rotation), pointed at the front
  const g = x.createLinearGradient(0, 0, 0, 800);
  g.addColorStop(0, '#a3201d');
  g.addColorStop(1, '#6e100f');
  x.fillStyle = g;
  x.beginPath();
  x.moveTo(60, 40);
  x.quadraticCurveTo(320, 10, 580, 40);
  x.quadraticCurveTo(620, 330, 470, 560);
  x.quadraticCurveTo(380, 720, 320, 780);
  x.quadraticCurveTo(260, 720, 170, 560);
  x.quadraticCurveTo(20, 330, 60, 40);
  x.closePath();
  x.fill();
  x.fillStyle = 'rgba(0,0,0,0.10)';
  for (let i = 0; i < 2200; i += 1) x.fillRect(Math.random() * 640, Math.random() * 800, 2, 2);
  x.fillStyle = '#d6d3cf';
  x.textAlign = 'center';
  x.font = '800 74px "Arial Black", Helvetica, Arial, sans-serif';
  x.fillText('RENESIS', 320, 150);
  x.font = '600 22px Helvetica, Arial, sans-serif';
  x.fillText('MULTI SIDE PORT', 320, 184);
  x.strokeStyle = '#d6d3cf';
  x.lineWidth = 9;
  x.beginPath();
  x.ellipse(320, 400, 96, 76, 0, 0, Math.PI * 2);
  x.stroke();
  x.beginPath();
  x.moveTo(236, 372);
  x.quadraticCurveTo(284, 440, 320, 400);
  x.quadraticCurveTo(356, 440, 404, 372);
  x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function buildPlumbing(eng) {
  const { m, mat } = eng;
  const outer = eng.boreOuter;

  // ---------------- spark plugs, coils, bosses
  const ig = new THREE.Group();
  const plugMat = m.stainless(0xc8c8c2);
  const ceram = m.plastic(0xe6e0d0, 0.35);
  const coilMat = m.plastic(0x16171a, 0.5);
  const boot = m.rubber(0x1a1b1d);
  const bossG = [];
  for (let idx = 0; idx < 2; idx += 1) {
    [{ x: 0.026, lead: true }, { x: -0.028, lead: false }].forEach((pl) => {
      const o = atX(outer, pl.x);
      const ang = Math.atan2(o.ny, o.nx) - Math.PI / 2;
      eng.plugs.push({ idx, x: o.x, y: o.y });
      const gp = new THREE.Group();
      gp.position.set(o.x - o.nx * 0.03, o.y - o.ny * 0.03, ROT_Z[idx]);
      gp.rotation.z = ang;
      // local +y = outward normal
      const boss = new THREE.CylinderGeometry(0.0165, 0.0185, 0.052, 20);
      boss.translate(0, 0.04, 0);
      const bm = mesh(boss, eng.rhMats[idx]);
      bm.position.copy(gp.position);
      bm.rotation.copy(gp.rotation);
      eng.housingGroups[idx === 0 ? 'rh1' : 'rh2'].add(bm);
      const hex = new THREE.CylinderGeometry(0.0115, 0.0115, 0.011, 6);
      hex.translate(0, 0.0635, 0);
      const cer = new THREE.CylinderGeometry(0.0062, 0.0075, 0.03, 14);
      cer.translate(0, 0.0785, 0);
      gp.add(mesh(hex, plugMat));
      gp.add(mesh(cer, ceram));
      gp.add(mesh(new THREE.CylinderGeometry(0.009, 0.0105, 0.03, 16).translate(0, 0.095, 0), boot));
      gp.add(mesh(roundedBox(0.034, 0.045, 0.046, 0.005, 2).translate(0, 0.128, 0), coilMat));
      gp.add(mesh(roundedBox(0.02, 0.01, 0.022, 0.003, 2).translate(0.004, 0.155, 0.0), coilMat));
      gp.add(mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.014, 8).translate(0, 0.163, 0), m.plastic(0x2a2b2d, 0.5)));
      ig.add(gp);
    });
  }
  eng.part('ignition', {
    name: 'Spark plugs & coil packs',
    subtitle: '4 plugs · leading + trailing per rotor',
    description: 'Each rotor housing carries a leading and a trailing spark plug near the minor axis, each with its own direct-mount coil pack (four coils).',
    specs: [['PLUGS', '4'], ['COILS', '4 DIRECT-MOUNT'], ['ORDER', 'LEADING → TRAILING']],
    group: ig,
    explode: [0, 0.14, 0],
    shellMaterials: [],
    category: 'IGNITION',
  });

  // ---------------- intake
  const ig2 = new THREE.Group();
  const intakeMat = m.wrinkle(0x1b1d1f);
  const intakeAl = eng.alu(0x7f8283, 0.72);
  const plenumShape = (() => {
    const w = 0.115;
    const d = 0.285;
    const r = 0.022;
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -d / 2);
    s.lineTo(w / 2 - r, -d / 2);
    s.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r);
    s.lineTo(w / 2, d / 2 - r);
    s.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2);
    s.lineTo(-w / 2 + r, d / 2);
    s.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r);
    s.lineTo(-w / 2, -d / 2 + r);
    s.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);
    return s;
  })();
  const pg = new THREE.ExtrudeGeometry(plenumShape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 3, curveSegments: 6 });
  pg.rotateX(-Math.PI / 2);
  pg.translate(0.138, 0.142, 0);
  pg.computeVertexNormals();
  const plenum = mesh(pg, intakeAl);
  ig2.add(plenum);
  // ribs on the plenum
  for (let i = 0; i < 5; i += 1) ig2.add(mesh(roundedBox(0.1, 0.004, 0.012, 0.002, 1), intakeAl, 0.138, 0.2045, -0.1 + i * 0.05));
  // runners: plenum underside -> side flanges low on the right of the housing stack
  const runnerMat = intakeAl;
  FLANGE_Z.forEach((z) => {
    const fl = atPolar(outer, 318);
    const pts = [
      V3(0.145, 0.145, z),
      V3(0.172, 0.1, z),
      V3(0.186, 0.04, z),
      V3(0.178, -0.015, z),
      V3(fl.x + fl.nx * 0.03 + 0.008, fl.y + fl.ny * 0.03 + 0.004, z),
      V3(fl.x + fl.nx * 0.004, fl.y + fl.ny * 0.004, z),
    ];
    ig2.add(tube(pts, 0.0155, runnerMat, 48, 14));
    const fb = mesh(roundedBox(0.03, 0.046, z === 0 ? 0.024 : 0.034, 0.004, 2), runnerMat, fl.x + fl.nx * 0.004, fl.y + fl.ny * 0.004, z);
    fb.rotation.z = Math.atan2(fl.ny, fl.nx);
    ig2.add(fb);
  });
  // variable-intake actuator (diaphragm can) on the front of the plenum
  const act = mesh(zCyl(0.026, 0.026, 0.04, 24), m.paint(0x1e1f21, { roughness: 0.6, metalness: 0.4 }), 0.15, 0.19, -0.168);
  ig2.add(act);
  ig2.add(mesh(zCyl(0.009, 0.009, 0.03, 10), m.chrome(0xd6d6d0), 0.15, 0.19, -0.14));
  // trumpets between plenum and runners, flange bolts, sensors
  const dark = m.plastic(0x18191b, 0.55);
  const trumpets = [];
  const small = [];
  FLANGE_Z.forEach((z) => {
    const t = new THREE.CylinderGeometry(0.026, 0.0165, 0.03, 20);
    t.translate(0.145, 0.138, z);
    trumpets.push(t);
  });
  ig2.add(mesh(merged(trumpets), intakeAl));
  // vacuum solenoids + MAP sensor + IAT clutter along the front of the plenum
  const sens = [];
  for (let i = 0; i < 4; i += 1) {
    const c = new THREE.CylinderGeometry(0.0085, 0.0085, 0.032, 12);
    c.rotateX(Math.PI / 2);
    c.translate(0.1 + i * 0.022, 0.178, -0.158);
    sens.push(c);
  }
  const mapBox = roundedBox(0.03, 0.02, 0.03, 0.004, 2);
  mapBox.translate(0.185, 0.19, -0.125);
  sens.push(mapBox);
  ig2.add(mesh(merged(sens), dark));
  // vacuum hoses
  [[V3(0.1, 0.18, -0.175), V3(0.1, 0.21, -0.19), V3(0.07, 0.22, -0.14), V3(0.07, 0.205, -0.06)],
    [V3(0.144, 0.18, -0.175), V3(0.17, 0.215, -0.19), V3(0.19, 0.22, -0.1), V3(0.188, 0.2, -0.04)],
    [V3(0.188, 0.19, -0.125), V3(0.2, 0.17, -0.07), V3(0.21, 0.12, -0.05), V3(0.2, 0.09, -0.01)]].forEach((pp) => ig2.add(tube(pp, 0.0035, dark, 24, 6)));
  // runner-flange bolts (instanced)
  const fbolts = [];
  const fl2 = atPolar(outer, 318);
  const tang = new THREE.Vector3(-fl2.ny, fl2.nx, 0);
  const nrm = new THREE.Vector3(fl2.nx, fl2.ny, 0);
  const qq = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), nrm);
  FLANGE_Z.forEach((z) => {
    [-1, 1].forEach((sg) => {
      const pos = V3(fl2.x + fl2.nx * 0.019, fl2.y + fl2.ny * 0.019, z).addScaledVector(tang, sg * 0.016);
      fbolts.push({ position: pos, quaternion: qq, scale: 1 });
    });
  });
  ig2.add(boltField(fbolts, m.chrome(0xd6d6d0)));
  // throttle body + inlet hose to the rear
  const inletPts = [V3(0.14, 0.17, 0.14), V3(0.14, 0.17, 0.2), V3(0.14, 0.172, 0.3), V3(0.14, 0.175, 0.36)];
  ig2.add(tube(inletPts, 0.038, m.rubber(0x15171a), 24, 18));
  ig2.add(mesh(zCyl(0.044, 0.044, 0.05, 30), intakeAl, 0.14, 0.17, 0.175));
  ig2.add(mesh(zCyl(0.046, 0.046, 0.012, 30), m.rubber(0x0e0f10), 0.14, 0.175, 0.37));
  ig2.add(mesh(new THREE.BoxGeometry(0.03, 0.03, 0.03), dark, 0.18, 0.2, 0.175));
  eng.part('intake', {
    name: 'Intake plenum & runners',
    subtitle: 'Variable-intake plenum, side-port runners',
    description: 'Cast plenum on top of the stack feeds three runner pairs that curve down the right side into the side housings and intermediate housing. A diaphragm actuator switches the secondary intake ports, as on the Renesis.',
    specs: [['PORTS', 'SIDE INTAKE (PRIMARY + SECONDARY)'], ['TIMING', 'OPENS 3° ATDC'], ['VARIABLE', 'DYNAMIC EFFECT']],
    group: ig2,
    explode: [0.12, 0.1, 0],
    shellMaterials: [intakeAl],
    category: 'INTAKE',
  });

  // ---------------- exhaust
  const ex = new THREE.Group();
  const exMat = m.castIron(0x5e4d42);
  const exOut = m.stainless(0x9b9890, true);
  const xc = -0.148;
  const yc = -0.098;
  FLANGE_Z.forEach((z) => {
    const fl = atPolar(outer, 214);
    const fb = mesh(roundedBox(0.032, 0.05, z === 0 ? 0.024 : 0.034, 0.004, 2), exMat, fl.x + fl.nx * 0.004, fl.y + fl.ny * 0.004, z);
    fb.rotation.z = Math.atan2(fl.ny, fl.nx);
    ex.add(fb);
    const pts = [
      V3(fl.x + fl.nx * 0.01, fl.y + fl.ny * 0.01, z),
      V3(fl.x + fl.nx * 0.03, fl.y + fl.ny * 0.03 - 0.012, z),
      V3(xc - 0.004, yc + 0.018, z),
      V3(xc, yc, z),
    ];
    ex.add(tube(pts, 0.0155, exMat, 28, 14));
  });
  const collector = [V3(xc, yc, -0.11), V3(xc, yc, 0.0), V3(xc, yc, 0.11), V3(xc, yc, 0.2), V3(xc - 0.004, yc - 0.01, 0.255)];
  ex.add(tube(collector, 0.024, exMat, 48, 18));
  ex.add(mesh(zCyl(0.03, 0.03, 0.012, 24), exMat, xc, yc, 0.255));
  // heat shield
  const hs = mesh(roundedBox(0.012, 0.05, 0.22, 0.002, 1), m.stainless(0xa3a29c), xc - 0.032, yc + 0.03, 0.0);
  hs.rotation.z = 0.2;
  ex.add(hs);
  eng.part('exhaust', {
    name: 'Exhaust manifold',
    subtitle: 'Side-port runners, low collector',
    description: 'Short cast runners bolt to the exhaust flanges of the side and intermediate housings, joining a single collector low on the left that leads to the dyno extraction hose.',
    specs: [['PORTING', 'SIDE (2 PER ROTOR)'], ['CLOSES', '3° BTDC'], ['OUTLET', '1 × Ø 60 mm']],
    group: ex,
    explode: [-0.12, -0.03, 0.04],
    shellMaterials: [exMat],
    category: 'EXHAUST',
  });
  const outletStart = V3(xc - 0.004, yc - 0.01, 0.26).add(new THREE.Vector3(0, 1.035, 0));
  eng.exhaustOutlets = [{
    points: [
      outletStart,
      V3(-0.152, 0.93, 0.32),
      V3(-0.158, 0.8, 0.5),
      V3(-0.16, 0.62, 0.78),
      V3(-0.16, 0.5, 0.95),
      V3(-0.16, 0.47, 1.02),
    ],
  }];

  // ---------------- engine cover
  const cg = new THREE.Group();
  const coverMat = m.plastic(0x0b0c0d, 0.7);
  const cs = new THREE.Shape();
  const w = 0.3;
  const d = 0.31;
  const r = 0.035;
  cs.moveTo(-w / 2 + r, -d / 2);
  cs.lineTo(w / 2 - r, -d / 2);
  cs.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r);
  cs.lineTo(w / 2, d / 2 - r);
  cs.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2);
  cs.lineTo(-w / 2 + r, d / 2);
  cs.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r);
  cs.lineTo(-w / 2, -d / 2 + r);
  cs.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);
  const cgeo = new THREE.ExtrudeGeometry(cs, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.02, bevelSegments: 5, curveSegments: 8 });
  cgeo.rotateX(-Math.PI / 2);
  cgeo.translate(0.045, 0.232, 0.0);
  cgeo.computeVertexNormals();
  cg.add(mesh(cgeo, coverMat));
  const tex = labelTexture();
  const pmat = new THREE.MeshStandardMaterial({ map: tex, color: 0xb8b8b8, transparent: true, alphaTest: 0.5, roughness: 0.62, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.19), pmat);
  panel.rotation.x = -Math.PI / 2;
  panel.position.set(0.045, 0.2645, -0.03);
  cg.add(panel);
  for (let i = 0; i < 3; i += 1) cg.add(mesh(roundedBox(0.2, 0.002, 0.014, 0.001, 1), coverMat, 0.045, 0.265, 0.1 + i * 0.016));
  // side air-box style cover bumps
  eng.part('engine-cover', {
    name: 'Engine cover',
    subtitle: '"RENESIS MULTI SIDE PORT"',
    description: 'Black acoustic cover over the coil packs with the red Renesis centre panel.',
    specs: [['MATERIAL', 'ABS'], ['PANEL', 'RED']],
    group: cg,
    explode: [0, 0.24, 0],
    shellMaterials: [coverMat, pmat],
    category: 'COVER',
  });
}
