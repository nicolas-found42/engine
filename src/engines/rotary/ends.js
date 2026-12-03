import * as THREE from 'three';
import { boltField, roundedBox } from '../../kit/geometry.js';
import { makeLabelTexture } from '../../kit/materials.js';
import { offsetPolyline, TAU } from './kin.js';
import { extrudeBetween, circlePts, zCyl, mesh, merged, toothOutline, tube } from './helpers.js';

const Zc = { fc0: -0.1575, fc1: -0.1275, rc0: 0.1275, rc1: 0.1575, fh1: -0.0925 };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [];
  for (const q of p) {
    while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
    lo.push(q);
  }
  const up = [];
  for (const q of [...p].reverse()) {
    while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop();
    up.push(q);
  }
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
}

function allMats(group) {
  const set = new Set();
  group.traverse((o) => {
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((x) => set.add(x));
  });
  return [...set];
}

function lathePulley(profile, mat, seg = 56) {
  const g = new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(r, z)), seg);
  g.rotateX(Math.PI / 2);
  return mesh(g, mat);
}

export function buildFront(eng) {
  const { m, mat, root } = eng;
  // ---------------- front cover
  const cmat = mat.cover;
  const g = new THREE.Group();
  const outline = offsetPolyline(eng.boreOuter, -0.0035);
  g.add(mesh(extrudeBetween(outline, [], Zc.fc0 + 0.0004, Zc.fc1 - 0.0004, 0.0015), cmat));
  g.add(mesh(extrudeBetween(offsetPolyline(eng.boreOuter, -0.0047), [], Zc.fc1 - 0.0008, Zc.fc1 + 0.0004, 0), mat.gasketRC));
  g.add(mesh(zCyl(0.07, 0.074, 0.016, 48), cmat, 0, 0, Zc.fc0 - 0.007));
  g.add(mesh(zCyl(0.04, 0.04, 0.012, 40), m.darkSteel(0x3e4144), 0, 0, Zc.fc0 - 0.017));
  // radial ribs on the cover
  const ribs = [];
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * TAU + 0.13;
    const b = new THREE.BoxGeometry(0.09, 0.006, 0.004);
    b.translate(0.1, 0, 0);
    b.rotateZ(a);
    b.translate(0, 0, Zc.fc0 - 0.002);
    ribs.push(b);
  }
  g.add(mesh(merged(ribs), cmat));
  // crank angle sensor
  const cas = new THREE.Group();
  cas.add(mesh(roundedBox(0.032, 0.05, 0.026, 0.004, 2), m.plastic(0x1a1b1c, 0.55), 0, 0, 0));
  cas.add(mesh(zCyl(0.006, 0.006, 0.02, 10), m.plastic(0x0f1010, 0.5), 0, 0.03, 0));
  cas.position.set(-0.04, 0.085, Zc.fc0 - 0.02);
  g.add(cas);
  // oil metering pump
  const pumpMat = m.castAluminum(0xb0b3b2);
  const pump = new THREE.Group();
  pump.add(mesh(roundedBox(0.055, 0.05, 0.036, 0.006, 2), pumpMat, 0, 0, 0));
  pump.add(mesh(zCyl(0.014, 0.014, 0.03, 20), m.chrome(0xd6d6d0), 0.015, -0.03, 0.0));
  const stepper = mesh(zCyl(0.016, 0.016, 0.03, 20), m.plastic(0x232425, 0.5), -0.015, 0.0, -0.03);
  pump.add(stepper);
  pump.position.set(-0.07, -0.075, Zc.fc0 - 0.026);
  g.add(pump);
  for (const dx of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.07, 8), m.plastic(0x16171a, 0.6), -0.07 + dx * 0.03, -0.11, Zc.fc0 - 0.03));
  eng.part('front-cover', {
    name: 'Front cover',
    subtitle: 'Cast cover, oil metering pump, crank sensor',
    description: 'Aluminium front cover closing the front side housing. It carries the shaft nose seal, the crank-angle sensor and the oil metering pump that injects oil into the rotor chambers for apex-seal lubrication.',
    specs: [['MATERIAL', 'ALUMINIUM'], ['MOUNTED', 'OIL METERING PUMP · CAS']],
    group: g,
    explode: [0, 0, -0.32],
    shellMaterials: [cmat, mat.gasketRC],
    category: 'COVER',
  });

  // ---------------- crank pulley + trigger wheel (spin with shaft)
  const pg = new THREE.Group();
  const spin = new THREE.Group();
  pg.add(spin);
  const pm = m.darkSteel(0x4d5155);
  spin.add(lathePulley([[0.015, -0.205], [0.058, -0.205], [0.064, -0.2], [0.064, -0.178], [0.058, -0.173], [0.026, -0.173]], pm));
  const rubber = m.rubber(0x15161a);
  spin.add(lathePulley([[0.06, -0.2], [0.066, -0.2], [0.066, -0.183], [0.06, -0.183]], rubber));
  spin.add(mesh(zCyl(0.065, 0.065, 0.0014, 56), m.darkSteel(0x2c2f31), 0, 0, -0.1735));
  for (const zz of [-0.199, -0.195, -0.191, -0.187]) spin.add(mesh(new THREE.TorusGeometry(0.0645, 0.0009, 5, 56), m.darkSteel(0x23262a), 0, 0, zz));
  spin.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 6).rotateX(Math.PI / 2), m.chrome(0xd6d6d0), 0, 0, -0.209));
  // trigger wheel between pulley and cover
  const trig = extrudeBetween(toothOutline(12, 0.04, 0.0035, 0.0012, 0, false), [circlePts(0, 0, 0.02, 24)], -0.169, -0.1655, 0);
  spin.add(mesh(trig, m.forgedSteel(0x8d9296)));
  eng.spinners.push(spin);
  eng.part('crank-pulley', {
    name: 'Crank pulley / damper',
    subtitle: 'Rubber-bonded damper, trigger wheel',
    description: 'Front end of the eccentric shaft: bolted damper pulley driving the accessory belt, with the crank-angle trigger wheel behind it.',
    specs: [['DRIVE', '3 : 1 TO ROTOR'], ['BELT', 'SERPENTINE · 5 RIB']],
    group: pg,
    explode: [0, 0, -0.45],
    shellMaterials: allMats(pg),
    category: 'ACCESSORY',
  });

  // ---------------- accessory drive: alternator, water pump, tensioner, belt
  const ag = new THREE.Group();
  const zp = -0.19;
  const alt = { x: -0.208, y: 0.075, r: 0.030 };
  const wp = { x: 0.118, y: 0.09, r: 0.04 };
  const idl = { x: -0.085, y: -0.075, r: 0.026 };
  const crank = { x: 0, y: 0, r: 0.0645 };
  const altMat = m.castAluminum(0x9c9f9f);
  const altBody = mesh(zCyl(0.047, 0.047, 0.082, 32), altMat, alt.x, alt.y, -0.138);
  ag.add(altBody);
  ag.add(mesh(zCyl(0.05, 0.05, 0.02, 32), m.plastic(0x1b1c1e, 0.6), alt.x, alt.y, -0.185));
  ag.add(mesh(zCyl(0.03, 0.03, 0.012, 32), m.darkSteel(0x2f3235), alt.x, alt.y, -0.188));
  const driven = [];
  const altP = mesh(zCyl(alt.r, alt.r, 0.016, 28), m.darkSteel(0x45494c), alt.x, alt.y, zp);
  ag.add(altP);
  driven.push({ o: altP, k: crank.r / alt.r });
  ag.add(mesh(new THREE.BoxGeometry(0.03, 0.03, 0.06), altMat, alt.x + 0.035, alt.y - 0.06, -0.14));
  // coolant pump
  ag.add(mesh(zCyl(0.05, 0.05, 0.03, 32), m.castAluminum(0xa6a9a8), wp.x, wp.y, -0.172));
  ag.add(mesh(zCyl(0.03, 0.03, 0.022, 24), m.castAluminum(0xb7bab9), wp.x, wp.y, -0.19));
  const wpP = mesh(zCyl(wp.r, wp.r, 0.016, 28), m.darkSteel(0x45494c), wp.x, wp.y, zp);
  ag.add(wpP);
  driven.push({ o: wpP, k: crank.r / wp.r });
  // tensioner / idler
  const idlP = mesh(zCyl(idl.r, idl.r, 0.018, 28), m.darkSteel(0x3a3e41), idl.x, idl.y, zp);
  ag.add(idlP);
  ag.add(mesh(zCyl(0.008, 0.008, 0.03, 10), m.chrome(0xd6d6d0), idl.x, idl.y, zp - 0.012));
  ag.add(mesh(roundedBox(0.05, 0.016, 0.014, 0.003, 2), m.castAluminum(0xa4a7a6), idl.x - 0.02, idl.y + 0.012, -0.172));
  eng.driven = driven;
  const bp = [];
  for (const c of [crank, alt, wp, idl]) {
    circlePts(c.x, c.y, c.r + 0.0012, 48).forEach((p) => bp.push(p));
  }
  const h = hull(bp);
  const outerB = offsetPolyline(h, 0.0035);
  const beltGeo = extrudeBetween(outerB, [h], zp - 0.0075, zp + 0.0075, 0.0006);
  ag.add(mesh(beltGeo, m.rubber(0x0d0e10)));
  eng.part('front-drive', {
    name: 'Front accessory drive',
    subtitle: 'Alternator, coolant pump, tensioner, belt',
    description: 'Serpentine belt from the crank damper to the alternator, coolant pump and tensioner.',
    specs: [['ALTERNATOR', '12 V · 110 A'], ['COOLANT PUMP', 'BELT DRIVEN'], ['BELT', 'MULTI-RIB']],
    group: ag,
    explode: [0, 0, -0.38],
    shellMaterials: allMats(ag),
    category: 'ACCESSORY',
  });
}

export function buildRear(eng) {
  const { m, mat } = eng;
  const g = new THREE.Group();
  const cmat = mat.rcover;
  const outline = offsetPolyline(eng.boreOuter, -0.0035);
  g.add(mesh(extrudeBetween(outline, [], Zc.rc0 + 0.0004, Zc.rc1 - 0.0004, 0.0015), cmat));
  g.add(mesh(extrudeBetween(offsetPolyline(eng.boreOuter, -0.0047), [], Zc.rc0 - 0.0004, Zc.rc0 + 0.0008, 0), mat.gasketRC));
  g.add(mesh(zCyl(0.085, 0.09, 0.018, 48), cmat, 0, 0, Zc.rc1 + 0.007));
  g.add(mesh(zCyl(0.05, 0.05, 0.012, 40), m.darkSteel(0x3e4144), 0, 0, Zc.rc1 + 0.021));
  // starter motor + oil level / output flange details
  const sm = new THREE.Group();
  sm.add(mesh(zCyl(0.04, 0.04, 0.1, 28), m.paint(0x15171a, { roughness: 0.5, metalness: 0.4 }), 0, 0, 0));
  sm.add(mesh(zCyl(0.028, 0.028, 0.05, 24), m.castAluminum(0xa7a9a8), 0, 0, 0.07));
  sm.add(mesh(roundedBox(0.03, 0.045, 0.03, 0.004, 2), m.plastic(0x202123, 0.6), -0.038, 0.036, -0.01));
  sm.position.set(0.115, -0.04, 0.19);
  g.add(sm);
  eng.part('rear-cover', {
    name: 'Rear cover',
    subtitle: 'Cast cover, flywheel side',
    description: 'Aluminium rear cover closing the rear side housing; carries the rear shaft seal and starter.',
    specs: [['MATERIAL', 'ALUMINIUM'], ['STARTER', '12 V']],
    group: g,
    explode: [0, 0, 0.32],
    shellMaterials: [cmat, mat.gasketRC],
    category: 'COVER',
  });

  // flywheel
  const fg = new THREE.Group();
  const spin = new THREE.Group();
  fg.add(spin);
  const z0 = 0.18;
  const fm = m.darkSteel(0x6e7276);
  spin.add(mesh(extrudeBetween(circlePts(0, 0, 0.128, 96), [circlePts(0, 0, 0.026, 32)], z0, z0 + 0.024, 0.001), fm));
  const ringGeo = extrudeBetween(toothOutline(118, 0.134, 0.0022, 0.0022, 0, false), [circlePts(0, 0, 0.129, 96)], z0 + 0.004, z0 + 0.02, 0.0004);
  spin.add(mesh(ringGeo, m.forgedSteel(0x83888b)));
  spin.add(mesh(extrudeBetween(circlePts(0, 0, 0.105, 80), [circlePts(0, 0, 0.065, 64)], z0 + 0.022, z0 + 0.0275, 0.0003), m.machinedAluminum(0xb2b5b6)));
  spin.add(mesh(zCyl(0.05, 0.05, 0.012, 32), m.forgedSteel(0x9a9ea1), 0, 0, z0 + 0.03));
  const tf = [];
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU;
    tf.push({ position: V3(Math.cos(a) * 0.038, Math.sin(a) * 0.038, z0 + 0.034), quaternion: q, scale: 1.5 });
  }
  spin.add(boltField(tf, m.chrome(0xd6d6d0)));
  eng.spinners.push(spin);
  eng.part('flywheel', {
    name: 'Flywheel',
    subtitle: 'Output end, starter ring gear',
    description: 'Steel flywheel with starter ring gear on the rear of the eccentric shaft — the engine output toward the dyno.',
    specs: [['RING GEAR', '118 T'], ['OUTPUT', 'SHAFT SPEED']],
    group: fg,
    explode: [0, 0, 0.3],
    shellMaterials: allMats(fg),
    category: 'DRIVETRAIN',
  });
}
