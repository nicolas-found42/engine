import * as THREE from 'three';
import { roundedBox, ringGeometry, boltField, boltTransformsOnGrid } from '../../kit/geometry.js';
import { DIM, CYL, MOUNT_PADS } from './config.js';
import { LINKS } from './kin.js';
import { V, xf, merge, polar, zCyl, latheZ, radialCyl, radialQuat, boltCircle, tube } from './util.js';

/** Forged crankcase: central circular case, nine cylinder pads, front/rear flanges. */
export function buildCrankcase(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const caseMat = m.castAluminum(0xa9aca8);
  const machined = m.machinedAluminum(0xc4c6c2);
  const dark = m.darkSteel(0x565b5e);
  const boltMat = m.darkSteel(0x9ba0a2);

  // Main forged case, revolved about the crank axis (+Z).
  const body = latheZ([
    [0, -0.166], [0.126, -0.166], [0.168, -0.154], [0.190, -0.128],
    [0.194, -0.092], [0.194, 0.092], [0.190, 0.128], [0.168, 0.154],
    [0.126, 0.166], [0, 0.166],
  ], 52);
  g.add(new THREE.Mesh(body, caseMat));

  // Cylinder pad flanges and their hold-down studs, nine stations at 40 deg.
  const pads = [];
  const studs = [];
  for (const c of CYL) {
    pads.push(xf(zCyl(0.086, 0.086, 0.03, 28), {
      p: [0.182 * c.u[0], 0.182 * c.u[1], 0],
      r: [0, 0, c.theta],
    }));
    for (const dz of [-0.052, 0.052]) {
      for (const da of [-0.036, 0.036]) {
        const a = c.theta + da;
        studs.push({ position: polar(0.185, a, dz), quaternion: radialQuat(c.theta), scale: 1.5 });
      }
    }
  }
  g.add(new THREE.Mesh(merge(pads), caseMat));
  g.add(boltField(studs, boltMat));

  // Through-bolt bosses between the cylinder pads.
  const bosses = [];
  for (let i = 0; i < 9; i += 1) {
    const a = CYL[i].theta + DIM.pitch / 2;
    bosses.push(xf(zCyl(0.017, 0.017, 0.32, 12), { p: [0.186 * Math.cos(a), 0.186 * Math.sin(a), 0] }));
  }
  g.add(new THREE.Mesh(merge(bosses), machined));

  // Front and rear case flanges with bolt circles.
  for (const z of [-0.154, 0.154]) {
    g.add(new THREE.Mesh(xf(ringGeometry(0.177, 0.126, 0.016, 0.002), { p: [0, 0, z] }), machined));
    g.add(boltField(boltCircle(0.152, 18, z + Math.sign(z) * 0.009, { phase: Math.PI / 18, scale: 1.35 }), boltMat));
  }

  // Main bearing saddle and cam-ring drive boss inside the front face.
  g.add(new THREE.Mesh(xf(zCyl(0.052, 0.052, 0.33, 32, true), { p: [0, 0, 0] }), dark));
  g.add(new THREE.Mesh(xf(ringGeometry(0.062, 0.040, 0.014), { p: [0, 0, -0.174] }), machined));
  g.add(boltField(boltCircle(0.056, 8, -0.183, { scale: 1.1 }), boltMat));

  e.registry.add('crankcase', {
    name: 'Crankcase',
    subtitle: 'FORGED ALUMINIUM · SINGLE-ROW',
    description: 'One-piece forged aluminium crankcase with nine radial cylinder pads at 40° pitch, through-bolt bosses between pads and a front cam-ring drive boss. The crank axis runs along +Z.',
    specs: [
      ['CYLINDERS', '9 × 40° single row'],
      ['DISPLACEMENT', '1,823 in³ / 29.87 L'],
      ['BORE × STROKE', '155.6 × 174.6 mm'],
      ['CONSTRUCTION', 'Forged aluminium case'],
    ],
    group: g,
    explode: [0, 0, -0.07],
    shellMaterials: [caseMat, machined, dark, boltMat],
    anchor: [0.18, 0.05, 0],
    category: 'CASE',
  });
  e.crankcaseGroup = g;
}

/** Master rod, eight articulated link rods, crank throw and nine pistons. */
export function buildReciprocating(e) {
  const m = e.mats;
  const holder = new THREE.Group(); // registry may translate this holder
  e.root.add(holder);
  const moving = new THREE.Group();
  holder.add(moving);

  const steel = m.forgedSteel(0x9ba0a4);
  const darkSteel = m.darkSteel(0x373c40);
  const pinMat = m.chrome(0xd4d6d2);
  const pistonMat = m.castAluminum(0xbcc0c0);
  const ringMat = m.darkSteel(0x4b5054);

  // Crank throw: single pin, two webs and a broad counterweight, on +Z axis.
  const crank = new THREE.Group();
  moving.add(crank);
  const webs = [];
  for (const z of [-0.062, 0.062]) {
    webs.push(xf(roundedBox(0.062, 0.148, 0.022, 0.012, 3), { p: [DIM.crankR / 2, 0, z] }));
    webs.push(xf(zCyl(0.055, 0.055, 0.02, 24), { p: [0, 0, z] }));
  }
  webs.push(xf(zCyl(0.034, 0.034, 0.132, 28), { p: [DIM.crankR, 0, 0] }));
  crank.add(new THREE.Mesh(merge(webs), darkSteel));
  const cw = new THREE.Shape();
  cw.absarc(0, 0, 0.085, Math.PI * 0.58, Math.PI * 1.42, false);
  cw.absarc(0, 0, 0.032, Math.PI * 1.42, Math.PI * 0.58, true);
  cw.closePath();
  const cwGeo = new THREE.ExtrudeGeometry(cw, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2, curveSegments: 24 });
  for (const z of [-0.074, 0.074]) crank.add(new THREE.Mesh(xf(cwGeo, { p: [0, 0, z] }), darkSteel));
  e.crankRotor = crank;

  // Master rod: flange carries eight knuckle pins at fixed flange angles.
  const master = new THREE.Group();
  moving.add(master);
  const Lm = DIM.rodMaster;
  const mGeo = [
    xf(zCyl(0.050, 0.050, 0.042, 32, true), { p: [0, 0, 0] }),
    xf(roundedBox(0.040, Lm - 0.045, 0.030, 0.010, 3), { p: [0, Lm / 2, 0] }),
    xf(zCyl(0.024, 0.024, 0.036, 24, true), { p: [0, Lm, 0] }),
  ];
  master.add(new THREE.Mesh(merge(mGeo), steel));
  master.userData.length = DIM.rodMaster;
  const knuckles = [];
  for (let i = 1; i < CYL.length; i += 1) {
    // Flange frame: local +Y = e (toward master piston), local +X = -t.
    const d = CYL[i].delta;
    const x = -DIM.knuckleR * Math.sin(d);
    const y = DIM.knuckleR * Math.cos(d);
    const pin = new THREE.Group();
    pin.position.set(x, y, 0);
    pin.add(new THREE.Mesh(zCyl(0.012, 0.012, 0.052, 16), pinMat));
    master.add(pin);
    knuckles.push(pin);
  }
  e.masterRod = master;
  e.knuckles = knuckles;

  // Eight link rods: each mesh is cut to its calibrated centre-to-centre length.
  const rods = [];
  for (let i = 0; i < 9; i += 1) {
    const L = LINKS[i];
    const grp = new THREE.Group();
    moving.add(grp);
    if (i > 0) {
      const geo = [
        xf(zCyl(0.020, 0.020, 0.028, 20, true), { p: [0, 0, 0] }),
        xf(roundedBox(0.022, L - 0.028, 0.022, 0.007, 3), { p: [0, L / 2, 0] }),
        xf(zCyl(0.015, 0.015, 0.028, 18, true), { p: [0, L, 0] }),
      ];
      grp.add(new THREE.Mesh(merge(geo), i % 2 ? steel : darkSteel));
    } else {
      // Visual duplicate of the master-rod shank would z-fight; master is above.
      grp.add(new THREE.Mesh(merge(mGeo), steel));
      grp.visible = false;
    }
    grp.userData.length = L;
    rods.push(grp);
  }

  // Pistons: local +Y is the cylinder axis, pin boss at the local origin.
  const pistons = [];
  for (const c of CYL) {
    const grp = new THREE.Group();
    grp.rotation.z = radialQuat(c.theta).z;
    moving.add(grp);
    const skirt = radialCyl(DIM.barrelInner - 0.0015, DIM.barrelInner - 0.0015, DIM.pistonSkirt, 32, true);
    skirt.translate(0, -DIM.pistonSkirt / 2 + 0.008, 0);
    grp.add(new THREE.Mesh(skirt, pistonMat));
    const crown = radialCyl(DIM.barrelInner - 0.001, DIM.barrelInner - 0.001, 0.016, 32);
    crown.translate(0, DIM.compressionHeight - 0.008, 0);
    grp.add(new THREE.Mesh(crown, pistonMat));
    const rings = [];
    for (const y of [-0.004, 0.004, 0.012]) {
      const r = new THREE.TorusGeometry(DIM.barrelInner - 0.0008, 0.0017, 6, 32);
      r.rotateX(Math.PI / 2);
      r.translate(0, y, 0);
      rings.push(r);
    }
    grp.add(new THREE.Mesh(merge(rings), ringMat));
    grp.add(new THREE.Mesh(zCyl(0.016, 0.016, 0.072, 18), pinMat));
    pistons.push(grp);
  }

  e.moving = { ...(e.moving || {}), rods, pistons, master, crank, knuckles };
  e.registry.add('reciprocating', {
    name: 'Master & articulated rods',
    subtitle: 'ONE MASTER ROD + EIGHT LINK RODS',
    description: 'A single master rod turns on the one crankpin; eight articulated link rods ride knuckle pins bolted to its flange. Each link rod was cut so its piston reaches the master TDC height, leaving the small real stroke and TDC spread.',
    specs: [
      ['MASTER ROD c-c', '350 mm (modelling estimate)'],
      ['LINK RODS', '8 × 300–302 mm, calibrated'],
      ['KNUCKLE CIRCLE', 'Ø100 mm flange (estimate)'],
      ['PISTON STROKE', '174.6 mm'],
    ],
    group: holder,
    explode: [0, -0.16, 0],
    shellMaterials: [],
    anchor: [0, 0.18, 0],
    category: 'INTERNALS',
  });
}

/** Fabricated adapter arms that land on the dyno cradle pads. */
export function buildMounts(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const mat = m.darkSteel(0x555b5e);
  const brace = m.castAluminum(0x9ea29f);
  const boltMat = m.darkSteel(0x9ba0a2);
  const plates = [];
  const padCaps = [];
  const bolts = [];
  for (const [x, z] of MOUNT_PADS) {
    const sx = Math.sign(x);
    const start = V(sx * 0.142, 0.008, 0);
    const end = V(x, -0.040, z);
    const dir = end.clone().sub(start);
    const beam = roundedBox(dir.length() + 0.028, 0.032, 0.044, 0.008, 2);
    beam.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), dir.clone().normalize()));
    beam.translate((start.x + end.x) / 2, (start.y + end.y) / 2, (start.z + end.z) / 2);
    plates.push(beam);
    // triangular web either side of the beam, and a flat landing pad at the stud
    for (const dz of [-0.028, 0.028]) {
      const shape = new THREE.Shape();
      const pts = [[sx * 0.145, 0.036], [sx * 0.220, -0.026], [sx * 0.241, -0.048], [sx * 0.145, -0.030]];
      const list = sx > 0 ? pts : pts.map(([a, b]) => [-a, b]).reverse();
      list.forEach(([a, b], i) => (i === 0 ? shape.moveTo(a, b) : shape.lineTo(a, b)));
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.007, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0015, bevelSegments: 1, curveSegments: 4 });
      geo.translate(0, 0, z + dz);
      plates.push(geo);
    }
    padCaps.push(xf(roundedBox(0.112, 0.016, 0.106, 0.006, 2), { p: [x, -0.041, z] }));
    bolts.push({ position: V(x, -0.029, z), quaternion: new THREE.Quaternion(), scale: 2.4 });
    bolts.push({ position: V(sx * 0.150, 0.026, z), quaternion: new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), sx * Math.PI / 2), scale: 1.7 });
  }
  g.add(new THREE.Mesh(merge(plates), mat));
  g.add(new THREE.Mesh(merge(padCaps), brace)); // pad caps read as machined aluminium
  g.add(boltField(bolts, boltMat));
  e.registry.add('mounts', {
    name: 'Adapter mounts',
    subtitle: 'FABRICATED ARMS · FOUR PADS',
    description: 'Because the radial cylinder circle replaces a conventional sump, four fabricated adapter arms carry the load from the crankcase out to the four dyno cradle pads at x = ±228 mm, z = ±80 mm.',
    specs: [['PADS', '4 × ±228 / ±80 mm'], ['ATTACHMENT', 'Bolted crankcase lugs'], ['MATERIAL', 'Cast/fabricated steel']],
    group: g,
    explode: [0, -0.07, 0],
    shellMaterials: [],
    category: 'MOUNT',
  });
}

/** Rear induction / accessory section: magnetos, carburettor, pumps and covers. */
export function buildRear(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const cast = m.castAluminum(0xa4a7a4);
  const black = m.standard(0x25282a, { roughness: 0.56, metalness: 0.65, envMapIntensity: 0.7 });
  const boltMat = m.darkSteel(0x9ba0a2);
  const brass = m.standard(0xa88442, { roughness: 0.36, metalness: 1 });

  g.add(new THREE.Mesh(latheZ([
    [0, 0.166], [0.116, 0.166], [0.132, 0.186], [0.132, 0.244],
    [0.108, 0.263], [0.062, 0.268], [0, 0.268],
  ], 40), black));
  g.add(new THREE.Mesh(xf(ringGeometry(0.132, 0.100, 0.014), { p: [0, 0, 0.176] }), cast));
  g.add(boltField(boltCircle(0.116, 14, 0.185, { scale: 1.3 }), boltMat));

  // Two magneto cans and the carburettor throat, hung below/behind the case.
  const boxes = [];
  for (const [x, y, z, w, h, d] of [
    [-0.096, -0.064, 0.246, 0.086, 0.066, 0.10],
    [0.096, -0.064, 0.246, 0.086, 0.066, 0.10],
    [0, -0.112, 0.222, 0.074, 0.072, 0.084],
  ]) boxes.push(xf(roundedBox(w, h, d, 0.012, 3), { p: [x, y, z] }));
  g.add(new THREE.Mesh(merge(boxes), black));
  // starter and generator cans on the flanks, with retaining bands
  const cans = [];
  const bands = [];
  for (const sx of [-1, 1]) {
    const can = radialCyl(0.044, 0.044, 0.104, 22);
    can.rotateZ(Math.PI / 2);
    can.translate(sx * 0.128, 0.022, 0.228);
    cans.push(can);
    for (const dx of [-0.033, 0.033]) {
      const band = new THREE.TorusGeometry(0.045, 0.0035, 6, 20);
      band.rotateY(Math.PI / 2);
      band.translate(sx * 0.128 + dx, 0.022, 0.228);
      bands.push(band);
    }
  }
  g.add(new THREE.Mesh(merge(cans), black));
  g.add(new THREE.Mesh(merge(bands), cast));
  g.add(new THREE.Mesh(xf(zCyl(0.036, 0.04, 0.062, 20), { p: [0, -0.112, 0.29] }), cast));
  g.add(new THREE.Mesh(xf(zCyl(0.026, 0.026, 0.016, 20), { p: [0, -0.112, 0.324] }), boltMat));

  // Oil pump / governor covers and short curved lines.
  const covers = [];
  for (const [x, y, r] of [[0.064, 0.062, 0.032], [-0.070, 0.058, 0.028], [0.0, 0.088, 0.024]]) {
    covers.push(xf(zCyl(r, r, 0.016, 20), { p: [x, y, 0.268] }));
  }
  g.add(new THREE.Mesh(merge(covers), cast));
  const b = [];
  for (const [x, y] of [[0.064, 0.062], [-0.07, 0.058], [0, 0.088]]) {
    b.push(...boltCircle(0.024, 6, 0.278, { phase: 0.2, scale: 0.9 }).map((t) => ({ position: V(t.position.x + x, t.position.y + y, t.position.z), scale: t.scale })));
  }
  g.add(boltField(b, boltMat));
  for (const sx of [-1, 1]) {
    const line = tube([V(sx * 0.09, -0.09, 0.29), V(sx * 0.13, -0.12, 0.25), V(sx * 0.16, -0.09, 0.20)], 0.006, 8, 20);
    g.add(new THREE.Mesh(line, brass));
  }
  e.registry.add('rear-accessories', {
    name: 'Rear accessory section',
    subtitle: 'MAGNETOS · INDUCTION · PUMPS',
    description: 'Rear cast housing with twin magnetos, carburettor throat, oil pump and governor covers, and brass oil lines. It balances the tapered reduction-gear nose in profile views.',
    specs: [['IGNITION', 'Dual magnetos · 2 plugs/cyl'], ['INDUCTION', 'Rear carburettor'], ['DRIVES', 'Oil pump + governor']],
    group: g,
    explode: [0, 0, 0.26],
    shellMaterials: [cast, black],
    anchor: [0, -0.06, 0.25],
    category: 'ACCESSORY',
  });
}
