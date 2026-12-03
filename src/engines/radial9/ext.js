import * as THREE from 'three';
import { roundedBox, ringGeometry, boltField, gearGeometry } from '../../kit/geometry.js';
import { makeLabelTexture } from '../../kit/materials.js';
import { DIM, CYL } from './config.js';
import { V, xf, merge, polar, zCyl, latheZ, tube, boltCircle } from './util.js';

/** Magnesium-style reduction-gear nose, bolt circle, data plates and prop shaft. */
export function buildNose(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const nose = m.paint(0x7c8782, { roughness: 0.46, metalness: 0.32, clearcoat: 0.3, envMapIntensity: 1.05 });
  const machined = m.machinedAluminum(0xc5c8c4);
  const dark = m.darkSteel(0x3e4447);
  const boltMat = m.darkSteel(0x9ba0a2);
  const brass = m.standard(0xb28c47, { roughness: 0.34, metalness: 1 });

  // Tapered nose case in front of the cam ring (front = -Z).
  g.add(new THREE.Mesh(latheZ([
    [0, -0.165], [0.142, -0.165], [0.166, -0.188], [0.165, -0.214],
    [0.136, -0.258], [0.106, -0.286], [0.098, -0.300], [0, -0.300],
  ], 48), nose));
  // flange + bolt circle around the gear-case mouth
  g.add(new THREE.Mesh(xf(ringGeometry(0.162, 0.118, 0.018, 0.003), { p: [0, 0, -0.190] }), machined));
  g.add(boltField(boltCircle(0.148, 18, -0.202, { scale: 1.3 }), boltMat));
  g.add(new THREE.Mesh(xf(ringGeometry(0.108, 0.040, 0.014, 0.002), { p: [0, 0, -0.302] }), machined));
  g.add(boltField(boltCircle(0.086, 12, -0.311, { scale: 0.95 }), boltMat));
  // raised prop mounting flange, thrust-bearing rings and side cooling ribs
  g.add(new THREE.Mesh(xf(zCyl(0.076, 0.076, 0.018, 36), { p: [0, 0, -0.318] }), machined));
  g.add(boltField(boltCircle(0.061, 8, -0.329, { scale: 1.15 }), boltMat));
  g.add(new THREE.Mesh(xf(ringGeometry(0.052, 0.031, 0.010), { p: [0, 0, -0.319] }), dark));
  for (const [z, r] of [[-0.225, 0.163], [-0.244, 0.153], [-0.263, 0.139]]) {
    g.add(new THREE.Mesh(xf(ringGeometry(r, r - 0.008, 0.006, 0.001), { p: [0, 0, z] }), machined));
  }

  // Planetary reduction gear hint: fixed ring gear and three pinion bosses behind the cover.
  g.add(new THREE.Mesh(xf(gearGeometry(0.124, 0.012, 42, 0.004), { p: [0, 0, -0.168] }), dark));
  for (let k = 0; k < 3; k += 1) {
    const a = (k / 3) * Math.PI * 2;
    g.add(new THREE.Mesh(xf(gearGeometry(0.035, 0.010, 14, 0.003), { p: [0.084 * Math.cos(a), 0.084 * Math.sin(a), -0.176] }), machined));
  }

  // Prop shaft and splines rotate at 0.5625 x crank (geared -82 variant).
  const prop = new THREE.Group();
  g.add(prop);
  const shaft = [];
  const shaftCore = zCyl(0.028, 0.028, 0.160, 28);
  shaftCore.translate(0, 0, -0.378);
  shaft.push(shaftCore);
  for (let k = 0; k < 12; k += 1) {
    const a = (k / 12) * Math.PI * 2;
    const rib = roundedBox(0.006, 0.006, 0.120, 0.0015, 1);
    rib.applyQuaternion(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a));
    rib.translate(0.027 * Math.cos(a), 0.027 * Math.sin(a), -0.385);
    shaft.push(rib);
  }
  prop.add(new THREE.Mesh(merge(shaft), machined));
  const nut = zCyl(0.031, 0.026, 0.022, 6);
  nut.translate(0, 0, -0.468);
  prop.add(new THREE.Mesh(nut, brass));
  e.propRotor = prop;

  // Data plate and brass pitch-change oil loop.
  const plateMat = new THREE.MeshStandardMaterial({
    map: makeLabelTexture(['WRIGHT CYCLONE', 'R-1820 · GEARED', '0.5625 : 1 PROP DRIVE'], {
      width: 512, height: 240, bg: '#cfc8b0', fg: '#1c2021', accent: '#a9843c', stripe: false,
    }),
    roughness: 0.42, metalness: 0.5,
  });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.102, 0.048), plateMat);
  plate.position.set(0.075, -0.045, -0.296);
  plate.rotation.y = Math.PI;
  g.add(plate);
  const loop = tube([
    V(-0.090, -0.052, -0.292), V(-0.105, -0.021, -0.286),
    V(-0.105, 0.012, -0.284), V(-0.081, 0.034, -0.288),
  ], 0.0036, 8, 32);
  g.add(new THREE.Mesh(loop, brass));

  e.registry.add('nose-gear', {
    name: 'Reduction gear nose',
    subtitle: 'PLANETARY · 0.5625 PROP/CRANK',
    description: 'Tapered magnesium-alloy nose case with an 18-bolt flange, a fixed planetary ring gear and three pinions. The splined steel prop shaft turns at 0.5625 × crank on the geared -82 variant; a brass retaining nut secures the hub.',
    specs: [['REDUCTION', '0.5625 : 1 (prop/crank)'], ['PROP SHAFT', 'Splined steel, hollow'], ['CASE', 'Cast magnesium alloy']],
    group: g,
    explode: [0, 0, -0.32],
    shellMaterials: [nose, machined],
    anchor: [0, 0, -0.28],
    category: 'GEARBOX',
  });
}

/** Sooty exhaust collector with nine branches and a single dyno outlet stub. */
export function buildExhaust(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const pipe = m.standard(0x3a3632, { roughness: 0.52, metalness: 0.86, envMapIntensity: 0.9 });
  const clampMat = m.darkSteel(0x8c9190);
  const parts = [new THREE.TorusGeometry(0.520, 0.023, 10, 96)];
  const clamps = [];
  for (const c of CYL) {
    const tx = -c.u[1]; const ty = c.u[0];
    const port = V(c.u[0] * 0.560 - tx * 0.080, c.u[1] * 0.560 - ty * 0.080, 0.030);
    const mid = polar(0.595, c.theta, 0.070);
    const end = polar(0.520, c.theta, 0.098);
    parts.push(tube([port, mid, end], 0.019, 10, 24));
    for (const p of [port, end]) {
      const ring = new THREE.TorusGeometry(0.022, 0.003, 6, 16);
      ring.rotateX(Math.PI / 2);
      ring.translate(p.x, p.y, p.z);
      clamps.push(ring);
    }
  }
  // collector outlet elbow towards the rear plenum
  parts.push(tube([polar(0.520, -Math.PI / 2, 0.098), V(-0.06, -0.52, 0.16), V(-0.10, -0.55, 0.24)], 0.024, 10, 28));
  g.add(new THREE.Mesh(merge(parts), pipe));
  g.add(new THREE.Mesh(merge(clamps), clampMat));
  e.exhaustCollector = g;
  e.exhaustLocal = V(-0.10 + 0.0, -0.55, 0.24);
  e.registry.add('exhaust', {
    name: 'Exhaust collector',
    subtitle: 'NINE BRANCHES · SOOTY STEEL',
    description: 'One branch from each cylinder head feeds a circular collector around the rear of the cylinder ring. A single elbow routes the merged flow back to the dyno extraction plenum.',
    specs: [['BRANCHES', '9 into 1'], ['FINISH', 'Heat-sooted steel'], ['OUTLET', 'To test-cell plenum']],
    group: g,
    explode: [0, -0.08, 0.16],
    shellMaterials: [pipe],
    anchor: [0, -0.50, 0.10],
    category: 'EXHAUST',
  });
}

/** Rear-mounted induction plenum and nine curved intake runners. */
export function buildIntake(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const alu = m.castAluminum(0xb8bbb8);
  const boltMat = m.darkSteel(0x9ba0a2);
  const rubber = m.rubber(0x191b1c);
  const parts = [new THREE.TorusGeometry(0.352, 0.034, 12, 84)];
  const translated = parts.pop();
  translated.translate(0, 0, 0.145);
  parts.push(translated);
  const flanges = [];
  for (const c of CYL) {
    const tx = -c.u[1]; const ty = c.u[0];
    const a = polar(0.352, c.theta, 0.145);
    const b = polar(0.44, c.theta, 0.105);
    const port = V(c.u[0] * 0.548 + tx * 0.082, c.u[1] * 0.548 + ty * 0.082, -0.020);
    parts.push(tube([a, b, port], 0.024, 10, 28));
    const ring = zCyl(0.032, 0.032, 0.010, 14);
    ring.translate(a.x, a.y, a.z);
    flanges.push(ring);
  }
  // throttle body / filter can beneath the rear accessory housing
  parts.push(xf(zCyl(0.058, 0.058, 0.09, 24), { p: [0, -0.352, 0.145] }));
  g.add(new THREE.Mesh(merge(parts), alu));
  g.add(new THREE.Mesh(merge(flanges), boltMat));
  g.add(new THREE.Mesh(xf(zCyl(0.066, 0.066, 0.028, 24), { p: [0, -0.352, 0.200] }), rubber));
  e.registry.add('intake', {
    name: 'Induction plenum & runners',
    subtitle: 'NINE-RUNNER REAR MANIFOLD',
    description: 'A rear circular induction plenum feeds nine equal-length curved runners to the intake ports. The throttle body hangs below the accessory section and the runners stay clear of the pushrod fan.',
    specs: [['RUNNERS', '9 equal length'], ['PLENUM', 'Rear circular casting'], ['MATERIAL', 'Cast aluminium']],
    group: g,
    explode: [0, 0, 0.22],
    shellMaterials: [alu],
    anchor: [0, 0.35, 0.14],
    category: 'INTAKE',
  });
}

/** Braided ignition leads from the twin magnetos to two plugs per cylinder. */
export function buildIgnition(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const lead = m.standard(0xa8864a, { roughness: 0.48, metalness: 0.9, envMapIntensity: 0.95 });
  const dark = m.rubber(0x1d1e1e);
  const wires = [];
  const clips = [];
  for (const c of CYL) {
    const tx = -c.u[1]; const ty = c.u[0];
    for (const side of [-1, 1]) {
      const from = V(side * 0.094, -0.068, 0.298);
      const mid = V(c.u[0] * 0.31 + tx * side * 0.12, c.u[1] * 0.31 + ty * side * 0.12, 0.205);
      const to = V(c.u[0] * 0.578 + tx * side * 0.030, c.u[1] * 0.578 + ty * side * 0.030, 0.064);
      wires.push(tube([from, mid, to], 0.0034, 7, 32));
      const nut = zCyl(0.010, 0.008, 0.016, 10);
      nut.translate(to.x, to.y, to.z);
      clips.push(nut);
    }
  }
  g.add(new THREE.Mesh(merge(wires), lead));
  g.add(new THREE.Mesh(merge(clips), dark));
  e.registry.add('ignition', {
    name: 'Dual ignition harness',
    subtitle: '18 LEADS · 2 PLUGS / CYLINDER',
    description: 'Braided brass-coloured leads run from the two rear magnetos to both spark plugs in each head. Dual ignition was standard on the R-1820 for reliability and better combustion.',
    specs: [['PLUGS', '18 (2 / cylinder)'], ['SOURCES', '2 magnetos'], ['LEADS', 'Braided, shielded']],
    group: g,
    explode: [0, 0.08, 0.14],
    shellMaterials: [lead],
    anchor: [0, 0.2, 0.2],
    category: 'IGNITION',
  });
}
