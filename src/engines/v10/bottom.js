import * as THREE from 'three';
import {
  addMesh, roundedBox, extrudeCentered, ringGeometry, boltField, gearGeometry, makeHose,
} from '../../kit/geometry.js';
import { DIM, PIN_PHASES_DEG, BANKS, CYLINDER_BY_BANK, CYLINDERS } from './config.js';
import { DEG, TAU, V, xf, merge, zCyl, latheZ } from './util.js';
import { pistonKinematics } from './config.js';

const UP = V(0, 1, 0);
const QFLIP = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI);
const QFRONT = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2);

export function buildBlock(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const cast = m.castAluminum(0xa8acaa);
  const castDark = m.castAluminum(0x919795);
  const machined = m.machinedAluminum(0xc2c4be);
  const liner = m.liner();
  const boltMat = m.darkSteel(0x929694);
  const bearing = m.darkSteel(0x555b5e);
  const shell = [cast, castDark, machined, liner, boltMat, bearing];

  // Crankcase: deep-skirt Alusil two-piece casting [P], split at the crank axis.
  const cs = new THREE.Shape();
  cs.moveTo(-0.147, -0.155);
  cs.quadraticCurveTo(-0.16, -0.06, -0.157, 0.045);
  cs.lineTo(-0.133, 0.112);
  cs.lineTo(0.133, 0.112);
  cs.lineTo(0.157, 0.045);
  cs.quadraticCurveTo(0.16, -0.06, 0.147, -0.155);
  cs.quadraticCurveTo(0.13, -0.175, 0.085, -0.175);
  cs.lineTo(-0.085, -0.175);
  cs.quadraticCurveTo(-0.13, -0.175, -0.147, -0.155);
  cs.closePath();
  addMesh(group, extrudeCentered(cs, 0.535, 0.008, 2), cast, [0, 0, 0]);

  // Bedplate rails and cast-iron bearing bridges [P].
  addMesh(group, roundedBox(0.31, 0.015, 0.53, 0.004, 2), machined, [0, -0.166, 0]);
  const bridges = [];
  for (const z of [-0.224, -0.112, 0, 0.112, 0.224]) {
    bridges.push(xf(roundedBox(0.115, 0.036, 0.046, 0.006, 2), { p: [0, -0.05, z] }));
  }
  addMesh(group, merge(bridges), bearing, [0, 0, 0]);
  const capBolts = [];
  for (const z of [-0.224, -0.112, 0, 0.112, 0.224]) {
    for (const x of [-0.042, 0.042]) capBolts.push({ position: V(x, -0.072, z), quaternion: QFLIP });
  }
  group.add(boltField(capBolts, boltMat));

  // Two 90° banks with machined decks, liners and cooling ribs [P].
  e.bankRoots = {};
  for (const bank of BANKS) {
    const bankRoot = new THREE.Group();
    bankRoot.rotation.z = bank.rotZ;
    group.add(bankRoot);
    e.bankRoots[bank.id] = bankRoot;
    const ob = bank.outboardSign;
    const s = new THREE.Shape();
    s.moveTo(-0.064, 0.018);
    s.quadraticCurveTo(-0.09, 0.058, -0.105, 0.127);
    s.lineTo(-0.107, 0.223);
    s.quadraticCurveTo(-0.105, DIM.deckY, -0.089, DIM.deckY);
    s.lineTo(0.089, DIM.deckY);
    s.quadraticCurveTo(0.105, DIM.deckY, 0.107, 0.223);
    s.lineTo(0.105, 0.127);
    s.quadraticCurveTo(0.09, 0.058, 0.064, 0.018);
    s.closePath();
    addMesh(bankRoot, extrudeCentered(s, 0.526, 0.007, 2), cast, [0, 0, 0]);
    addMesh(bankRoot, roundedBox(0.19, 0.011, 0.53, 0.003, 2), machined, [0, DIM.deckY + 0.002, 0]);

    const ribs = [];
    for (let i = 0; i < 4; i += 1) {
      ribs.push(xf(roundedBox(0.011, 0.012, 0.492, 0.003, 2), {
        p: [ob * 0.103, 0.065 + i * 0.036, 0],
      }));
    }
    for (const z of [-0.224, -0.112, 0, 0.112, 0.224]) {
      ribs.push(xf(roundedBox(0.014, 0.09, 0.014, 0.003, 2), { p: [ob * 0.1035, 0.11, z] }));
      const plug = xf(zCyl(0.0125, 0.0125, 0.009, 18), { p: [ob * 0.106, 0.15, z], r: [0, Math.PI / 2, 0] });
      addMesh(bankRoot, plug, boltMat, [0, 0, 0]);
    }
    addMesh(bankRoot, merge(ribs), castDark, [0, 0, 0]);

    for (const cyl of CYLINDER_BY_BANK[bank.id]) {
      const sleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(DIM.bore / 2 + 0.0015, DIM.bore / 2 + 0.0015, 0.132, 40, 1, true),
        liner,
      );
      sleeve.position.set(0, 0.167, cyl.z);
      bankRoot.add(sleeve);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(DIM.bore / 2 + 0.001, 0.0025, 8, 40), machined);
      lip.rotation.x = Math.PI / 2;
      lip.position.set(0, DIM.deckY + 0.003, cyl.z);
      bankRoot.add(lip);
    }
    // Head studs along the deck.
    const studs = [];
    for (const x of [-0.075, 0.075]) {
      for (const z of [-0.252, -0.168, -0.056, 0.056, 0.168, 0.252]) {
        studs.push({ position: V(x, DIM.deckY + 0.006, z), scale: 1.05 });
      }
    }
    bankRoot.add(boltField(studs, boltMat));
  }

  // Dyno mounting arms land on the pads at x=±0.228, z=±0.08, y≈-0.01.
  const arms = [];
  for (const sx of [-1, 1]) {
    for (const z of [-0.08, 0.08]) {
      const sh = new THREE.Shape();
      const pts = [[0.10, 0.07], [0.185, 0.008], [0.255, -0.012], [0.255, -0.05], [0.188, -0.05], [0.10, -0.05]];
      const list = sx > 0 ? pts : pts.map(([x, y]) => [-x, y]).reverse();
      list.forEach(([x, y], i) => (i === 0 ? sh.moveTo(x, y) : sh.lineTo(x, y)));
      sh.closePath();
      const g = extrudeCentered(sh, 0.052, 0.003, 2);
      g.translate(0, 0, z);
      arms.push(g);
    }
  }
  addMesh(group, merge(arms), castDark, [0, 0, 0]);
  const padStuds = [];
  for (const sx of [-1, 1]) for (const z of [-0.08, 0.08]) padStuds.push({ position: V(sx * 0.228, -0.006, z), scale: 2.5 });
  group.add(boltField(padStuds, boltMat));

  // Front timing boss and rear bellhousing face.
  addMesh(group, xf(zCyl(0.048, 0.048, 0.012, 36), { p: [0, 0, -0.271] }), machined, [0, 0, 0]);
  const rear = new THREE.Shape();
  [[-0.15, -0.16], [0.15, -0.16], [0.152, 0.03], [0.13, 0.11], [-0.13, 0.11], [-0.152, 0.03]]
    .forEach(([x, y], i) => (i === 0 ? rear.moveTo(x, y) : rear.lineTo(x, y)));
  rear.closePath();
  const rg = extrudeCentered(rear, 0.014, 0.003, 2);
  rg.translate(0, 0, 0.275);
  addMesh(group, rg, cast, [0, 0, 0]);
  addMesh(group, xf(zCyl(0.062, 0.062, 0.012, 36), { p: [0, 0, 0.287] }), machined, [0, 0, 0]);
  const rearBolts = [];
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * TAU;
    rearBolts.push({ position: V(Math.cos(a) * 0.128, Math.sin(a) * 0.115, 0.283), quaternion: QFRONT });
  }
  group.add(boltField(rearBolts, boltMat));

  const part = e.registry.add('block', {
    name: 'Cylinder Block',
    subtitle: 'S85B50 · ALUSIL · 90° V10',
    description:
      'Alusil two-piece crankcase split at the crank axis with a bedplate and cast-iron bearing bridges. Five shared crankpins carry the 92 mm bores in two 90° banks; the four arms bolt to the dyno isolators.',
    specs: ['4,999 cc · 92 × 75.2 mm', '90° bank angle · 10 cylinders', 'Alusil block · bedplate', '5 main bearings'],
    group,
    explode: [0, 0, 0],
    shellMaterials: shell,
    anchor: [0.11, 0.04, 0],
  });
  e.blockGroup = group;
  e.blockPart = part;
}

export function buildPan(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const upper = m.castAluminum(0x9fa4a3);
  const lower = m.standard(0x858b8c, { roughness: 0.55, metalness: 0.78 });
  const boltMat = m.darkSteel(0x8a8e8e);
  const plug = m.chrome(0x7f8280);
  const shell = [upper, lower, boltMat, plug];

  const sh = new THREE.Shape();
  sh.moveTo(-0.145, -0.16);
  sh.lineTo(0.145, -0.16);
  sh.lineTo(0.128, -0.205);
  sh.quadraticCurveTo(0.105, -0.23, 0.068, -0.23);
  sh.lineTo(-0.068, -0.23);
  sh.quadraticCurveTo(-0.105, -0.23, -0.128, -0.205);
  sh.closePath();
  addMesh(group, extrudeCentered(sh, 0.52, 0.006, 2), upper, [0, 0, 0]);
  addMesh(group, roundedBox(0.29, 0.012, 0.522, 0.004, 2), upper, [0, -0.159, 0]);

  // Quasi-dry sump: two shallow sumps [P] and two electric scavenge pumps [P].
  for (const z of [-0.145, 0.145]) {
    const ls = new THREE.Shape();
    ls.moveTo(-0.112, -0.23);
    ls.lineTo(0.112, -0.23);
    ls.lineTo(0.088, -0.263);
    ls.lineTo(-0.088, -0.263);
    ls.closePath();
    const g = extrudeCentered(ls, 0.19, 0.004, 2);
    g.translate(0, 0, z);
    addMesh(group, g, lower, [0, 0, 0]);
    const pump = xf(zCyl(0.026, 0.026, 0.045, 20), { p: [0.108, -0.2, z], r: [0, Math.PI / 2, 0] });
    addMesh(group, pump, upper, [0, 0, 0]);
    const cover = xf(zCyl(0.019, 0.019, 0.006, 18), { p: [0.132, -0.2, z], r: [0, Math.PI / 2, 0] });
    addMesh(group, cover, boltMat, [0, 0, 0]);
  }
  const drain = xf(zCyl(0.009, 0.009, 0.012, 6), { p: [-0.08, -0.263, -0.145], r: [Math.PI / 2, 0, 0] });
  addMesh(group, drain, plug, [0, 0, 0]);
  const bolts = [];
  for (let i = 0; i < 12; i += 1) {
    const z = -0.248 + (i / 11) * 0.496;
    for (const sx of [-1, 1]) bolts.push({ position: V(sx * 0.133, -0.16, z), quaternion: QFLIP, scale: 1.2 });
  }
  group.add(boltField(bolts, boltMat));

  e.registry.add('oil-pan', {
    name: 'Quasi-Dry Sump',
    subtitle: 'TWO SUMP PANS · ELECTRIC SCAVENGE',
    description:
      'Two-stage dry-sump lubrication: a cast upper pan, two shallow sumps and twin electric scavenge pumps that activate under 0.8 g lateral load. 9.3 L of 10W-60 [BMW training PDF].',
    specs: ['9.3 L · 10W-60', 'Twin electric scavenge pumps', 'Two sump pans', '0.8 g activation'],
    group,
    explode: [0, -0.24, 0],
    shellMaterials: shell,
    anchor: [0, -0.2, 0],
  });
}

export function buildCrank(e) {
  const m = e.mats;
  const partGroup = new THREE.Group();
  e.root.add(partGroup);
  const rotor = new THREE.Group();
  partGroup.add(rotor);
  e.crankRotor = rotor;
  const steel = m.forgedSteel(0x777d82);
  const polished = m.machinedAluminum(0xb9bdbb);
  const dark = m.darkSteel(0x585e61);

  addMesh(rotor, zCyl(0.026, 0.026, 0.585, 28), steel, [0, 0, -0.01]);
  for (const z of [-0.224, -0.112, 0, 0.112, 0.224]) {
    addMesh(rotor, zCyl(0.031, 0.031, 0.032, 28), polished, [0, 0, z]);
  }

  // Web profile: heavy counterweight opposite the pin [P: forged, nitrided].
  const web = new THREE.Shape();
  web.moveTo(0.014, 0.037);
  web.lineTo(0.049, 0.03);
  web.quadraticCurveTo(0.058, 0.012, 0.055, -0.012);
  web.lineTo(0.014, -0.037);
  web.lineTo(-0.014, -0.044);
  web.quadraticCurveTo(-0.057, -0.06, -0.072, -0.036);
  web.quadraticCurveTo(-0.084, -0.006, -0.07, 0.026);
  web.quadraticCurveTo(-0.052, 0.052, -0.017, 0.045);
  web.closePath();
  const webGeo = extrudeCentered(web, 0.013, 0.002, 2, 12);

  for (let i = 0; i < 5; i += 1) {
    const throwGroup = new THREE.Group();
    throwGroup.position.z = DIM.cylZ[i];
    throwGroup.rotation.z = PIN_PHASES_DEG[i] * DEG;
    rotor.add(throwGroup);
    addMesh(throwGroup, zCyl(0.0205, 0.0205, 0.052, 26), polished, [DIM.crankRadius, 0, 0]);
    for (const z of [-0.024, 0.024]) {
      addMesh(throwGroup, webGeo, dark, [0, 0, z]);
      addMesh(throwGroup, zCyl(0.028, 0.028, 0.015, 24), steel, [0, 0, z]);
      addMesh(throwGroup, zCyl(0.024, 0.024, 0.015, 24), steel, [DIM.crankRadius, 0, z]);
    }
  }
  // Front snout and integrated primary-chain sprocket [P].
  addMesh(rotor, zCyl(0.028, 0.028, 0.11, 24), polished, [0, 0, -0.315]);
  addMesh(rotor, gearGeometry(0.045, 0.011, 30, 0.0038), dark, [0, 0, -0.285]);
  addMesh(rotor, zCyl(0.056, 0.056, 0.017, 36), steel, [0, 0, 0.272]);
  const flangeBolts = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU;
    flangeBolts.push({ position: V(Math.cos(a) * 0.042, Math.sin(a) * 0.042, 0.281), quaternion: QFRONT, scale: 1.1 });
  }
  rotor.add(boltField(flangeBolts, polished));

  e.registry.add('crankshaft', {
    name: 'Crankshaft',
    subtitle: 'FORGED · UNEVEN 90°/54° FIRING',
    description:
      'Forged, nitro-carburised five-throw crankshaft. The derived front-to-rear pin phases 0/72/288/144/216° — with 90° banks — produce the S85 firing order 1-6-5-10-2-7-3-8-4-9 at alternating 90° and 54° intervals.',
    specs: ['75.2 mm stroke', 'Pin phases 0/72/288/144/216°', 'Firing 90°/54° alternating', 'Integrated chain sprocket'],
    group: partGroup,
    explode: [0, 0, 0],
    shellMaterials: [],
    anchor: [0, 0, 0.1],
  });
}

function rodGeo() {
  const L = DIM.rodLength;
  const parts = [];
  const web = new THREE.Shape();
  web.moveTo(-0.0115, 0.028);
  web.lineTo(0.0115, 0.028);
  web.lineTo(0.0078, L - 0.012);
  web.lineTo(-0.0078, L - 0.012);
  web.closePath();
  parts.push(extrudeCentered(web, 0.006, 0.0008, 1));
  for (const sx of [-1, 1]) {
    const rail = new THREE.Shape();
    rail.moveTo(sx * 0.0115, 0.028);
    rail.lineTo(sx * 0.0078, L - 0.012);
    rail.lineTo(sx * 0.0048, L - 0.012);
    rail.lineTo(sx * 0.009, 0.028);
    rail.closePath();
    parts.push(extrudeCentered(rail, 0.016, 0.0008, 1));
  }
  // Cracked forged big end [P]; narrow 22 mm small end.
  parts.push(ringGeometry(0.0275, 0.021, 0.028, 0.0008));
  parts.push(xf(ringGeometry(0.0145, 0.011, 0.02, 0.0007), { p: [0, L, 0] }));
  return merge(parts);
}

function pistonGeo() {
  const profile = [
    [0, -0.03], [0.0405, -0.03], [0.0443, -0.026], [0.0453, -0.019], [0.0453, 0.02],
    [0.0444, 0.026], [0.0408, DIM.compressionHeight], [0, DIM.compressionHeight],
  ];
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 40);
}

export function buildPistons(e) {
  const m = e.mats;
  const partGroup = new THREE.Group();
  e.root.add(partGroup);
  const alu = m.machinedAluminum(0xcbcdca);
  const rodMat = m.forgedSteel(0x8f9497);
  const pinMat = m.chrome(0xb8bbb8);
  const ringMat = m.darkSteel(0x40454a);

  const pg = pistonGeo();
  const rg = rodGeo();
  const rings = merge([0.015, 0.02, 0.025].map((y) => {
    const g = new THREE.CylinderGeometry(0.0455, 0.0455, 0.0013, 36);
    g.translate(0, y, 0);
    return g;
  }));
  const pinGeo = zCyl(DIM.pinDiameter / 2, DIM.pinDiameter / 2, 0.066, 18);

  e.moving = e.moving ?? {};
  e.moving.pistons = [];
  e.moving.rods = [];
  for (const cyl of CYLINDERS) {
    const pg_ = new THREE.Group();
    pg_.rotation.z = cyl.rotZ;
    partGroup.add(pg_);
    const body = new THREE.Mesh(pg, alu);
    body.castShadow = true;
    const rg_ = new THREE.Mesh(rings, ringMat);
    const pin = new THREE.Mesh(pinGeo, pinMat);
    pg_.add(body, rg_, pin);
    e.moving.pistons.push({ cyl, group: pg_ });

    const rod = new THREE.Group();
    partGroup.add(rod);
    const beam = new THREE.Mesh(rg, rodMat);
    beam.castShadow = true;
    rod.add(beam);
    e.moving.rods.push({ cyl, group: rod });
  }
  e.registry.add('pistons', {
    name: 'Pistons & Connecting Rods',
    subtitle: '10 × 92 MM · CRACKED I-BEAM ROD',
    description:
      'Ten cast-aluminium pistons with 27.4 mm compression height and coated skirts [P], on asymmetrical cracked forged I-beam rods [P]. Rod length 140.7 mm is a secondary-source value [M].',
    specs: ['92 mm bore · 12.0:1 CR', '140.7 mm rod (medium confidence)', '22 mm pins', 'Two rods per crankpin'],
    group: partGroup,
    explode: [0, 0.18, 0],
    shellMaterials: [],
    anchor: [0, 0.24, 0],
  });
}

export function buildFlywheel(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const rotor = new THREE.Group();
  group.add(rotor);
  const steel = m.forgedSteel(0x858a8d);
  const dark = m.darkSteel(0x5a6063);
  const polished = m.machinedAluminum(0xbcc0bc);

  addMesh(rotor, zCyl(0.112, 0.112, 0.022, 48), steel, [0, 0, 0.292]);
  addMesh(rotor, gearGeometry(0.1135, 0.015, 104, 0.005), dark, [0, 0, 0.287]);
  addMesh(rotor, zCyl(0.098, 0.098, 0.004, 44), polished, [0, 0, 0.305]);
  addMesh(rotor, zCyl(0.042, 0.042, 0.032, 28), dark, [0, 0, 0.279]);
  const bolts = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU;
    bolts.push({ position: V(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.307), quaternion: QFRONT, scale: 1.1 });
  }
  rotor.add(boltField(bolts, m.darkSteel(0x969a99)));
  addMesh(rotor, roundedBox(0.004, 0.025, 0.002, 0.001, 1), m.chrome(0xd2d3ce), [0, 0.1, 0.311]);
  e.flywheelRotor = rotor;

  e.registry.add('flywheel', {
    name: 'Flywheel & Starter Ring',
    subtitle: 'STEEL · 104-TOOTH RING GEAR',
    description:
      'Lightweight steel flywheel with a pressed-on starter ring gear, bolted to the rear crank flange at the bellhousing face. Inertia smooths the V10’s uneven power pulses.',
    specs: ['104-tooth ring gear', '8 flange bolts', 'Turns at crank speed'],
    group,
    explode: [0, 0, 0.24],
    shellMaterials: [],
    anchor: [0, 0, 0.3],
  });

  const cg = new THREE.Group();
  e.root.add(cg);
  const crot = new THREE.Group();
  cg.add(crot);
  const shaftMat = m.forgedSteel(0x9ea3a6);
  const flangeMat = m.standard(0x3d4346, { roughness: 0.45, metalness: 0.9 });
  addMesh(crot, zCyl(0.024, 0.024, 0.14, 24), shaftMat, [0, 0, 0.36]);
  addMesh(crot, zCyl(0.052, 0.052, 0.02, 36), flangeMat, [0, 0, 0.43]);
  addMesh(crot, zCyl(0.034, 0.034, 0.022, 28), flangeMat, [0, 0, 0.41]);
  const nb = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU;
    nb.push({ position: V(Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0.44), quaternion: QFRONT, scale: 1.2 });
  }
  crot.add(boltField(nb, m.darkSteel(0xa0a4a6)));
  e.couplingRotor = crot;
  e.registry.add('dyno-coupling', {
    name: 'Dyno Coupling Shaft',
    subtitle: 'DRIVE STUB · FLEX FLANGE',
    description: 'Splined drive stub through the flywheel hub and the six-bolt flex flange coupling the V10 to the dynamometer.',
    specs: ['Ø 48 mm stub', '6-bolt flange', 'Crank speed'],
    group: cg,
    explode: [0, 0, 0.3],
    shellMaterials: [],
    anchor: [0, 0, 0.41],
  });
}

export function poseBottom(e, a) {
  if (e.crankRotor) e.crankRotor.rotation.z = a;
  if (e.flywheelRotor) e.flywheelRotor.rotation.z = a;
  if (e.couplingRotor) e.couplingRotor.rotation.z = a;
  for (const rec of e.moving.rods) {
    const k = pistonKinematics(rec.cyl, a);
    rec.group.position.copy(k.rodBigEnd);
    rec.group.quaternion.setFromUnitVectors(UP, k.rodDirection);
  }
  for (const rec of e.moving.pistons) {
    const k = pistonKinematics(rec.cyl, a);
    rec.group.position.set(k.wristPin.x, k.wristPin.y, rec.cyl.z);
  }
}
