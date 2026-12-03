import * as THREE from 'three';
import { addMesh, roundedBox, extrudeCentered, boltField, gearGeometry, ringGeometry } from '../../kit/geometry.js';
import { DIM, CYL, MAINS, pinXY } from './config.js';
import { DEG, TAU, V, xf, merge, zCyl } from './util.js';

const UPQ = (ang, axis = 'x') => new THREE.Quaternion().setFromAxisAngle(axis === 'x' ? V(1, 0, 0) : axis === 'z' ? V(0, 0, 1) : V(0, 1, 0), ang);

export function buildBlock(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const block = m.castAluminum(0xb4b7b4); // aluminium crankcase, SSP661
  const machined = m.machinedAluminum(0xc8c9c5);
  const dark = m.darkSteel(0x767b7e);
  const liner = m.liner(); // APS plasma-sprayed bores: a thin ghost surface, NOT a cast sleeve
  const boltMat = m.darkSteel(0x929699);
  const bracket = m.castAluminum(0xa3a6a4);
  const plugMat = m.castAluminum(0x929694);

  // Aluminium crankcase: deep-skirt silhouette extruded along the five-cylinder bank.
  const s = new THREE.Shape();
  s.moveTo(-0.101, -0.065);
  s.lineTo(-0.111, -0.034);
  s.lineTo(-0.112, 0.01);
  s.lineTo(-0.10, 0.055);
  s.lineTo(-0.09, 0.09);
  s.lineTo(-0.085, DIM.deck);
  s.lineTo(0.085, DIM.deck);
  s.lineTo(0.09, 0.09);
  s.lineTo(0.10, 0.055);
  s.lineTo(0.112, 0.01);
  s.lineTo(0.111, -0.034);
  s.lineTo(0.101, -0.065);
  s.closePath();
  addMesh(group, extrudeCentered(s, 0.49, 0.004, 2), block, [0, 0, 0]);
  // machined closed deck face
  addMesh(group, roundedBox(0.17, 0.004, 0.494, 0.0015, 2), machined, [0, DIM.deck + 0.0005, 0]);

  // Vertical bearing-wall ribs and water-jacket bosses (six cross-bolted mains).
  const ribs = [];
  for (const sx of [-1, 1]) {
    for (const z of MAINS) {
      ribs.push(xf(roundedBox(0.012, 0.118, 0.014, 0.003, 2), { p: [sx * 0.1085, -0.002, z] }));
      ribs.push(xf(roundedBox(0.01, 0.072, 0.01, 0.003, 2), { p: [sx * 0.0945, 0.118, z] }));
    }
    ribs.push(xf(roundedBox(0.008, 0.012, 0.486, 0.003, 2), { p: [sx * 0.1095, -0.014, 0] }));
    ribs.push(xf(roundedBox(0.007, 0.01, 0.486, 0.003, 2), { p: [sx * 0.1015, 0.078, 0] }));
  }
  addMesh(group, merge(ribs), block, [0, 0, 0]);

  // Triangular gussets below each main bearing wall.
  const gus = [];
  for (const sx of [-1, 1]) {
    for (const z of MAINS) {
      const gs = new THREE.Shape();
      const pts = [[0.1, 0.03], [0.119, 0.012], [0.119, -0.052], [0.099, -0.065], [0.1, -0.065]];
      const L = sx > 0 ? pts : pts.map(([x, y]) => [-x, y]).reverse();
      L.forEach(([x, y], i) => (i === 0 ? gs.moveTo(x, y) : gs.lineTo(x, y)));
      gs.closePath();
      const gg = extrudeCentered(gs, 0.011, 0.0015, 1);
      gg.translate(0, 0, z);
      gus.push(gg);
    }
  }
  addMesh(group, merge(gus), block, [0, 0, 0]);

  // Cross-bolt fasteners on the skirt and laser-structured main caps.
  const sideBolts = [];
  for (const sx of [-1, 1]) {
    for (const z of MAINS) {
      for (const y of [-0.036, 0.001]) sideBolts.push({ position: V(sx * 0.115, y, z), quaternion: UPQ(-sx * Math.PI / 2, 'z'), scale: 1.7 });
    }
  }
  group.add(boltField(sideBolts, boltMat));

  // Core plugs / coolant bosses on both flanks.
  const plugs = [];
  for (const z of [-0.176, 0, 0.176]) plugs.push(xf(zCyl(0.011, 0.011, 0.01, 18), { p: [-0.0875, 0.148, z], r: [0, Math.PI / 2, 0] }));
  for (const z of [-0.088, 0.088]) plugs.push(xf(zCyl(0.0085, 0.0085, 0.01, 18), { p: [0.0915, 0.152, z], r: [0, Math.PI / 2, 0] }));
  addMesh(group, merge(plugs), plugMat, [0, 0, 0]);

  // Plasma-coated bore surfaces (five, 82.5 mm), visible through the ghosted casting.
  for (const c of CYL) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(DIM.bore / 2 + 0.0006, DIM.bore / 2 + 0.0006, 0.14, 40, 1, true), liner);
    l.position.set(0, 0.143, c.z);
    l.renderOrder = 0;
    group.add(l);
  }
  const caps = [];
  const capBolts = [];
  for (const z of MAINS) {
    caps.push(xf(roundedBox(0.17, 0.03, 0.044, 0.006, 2), { p: [0, -0.052, z] }));
    for (const x of [-0.058, -0.03, 0.03, 0.058]) capBolts.push({ position: V(x, -0.068, z), quaternion: UPQ(Math.PI), scale: 1.6 });
  }
  addMesh(group, merge(caps), dark, [0, 0, 0]);
  group.add(boltField(capBolts, boltMat));

  // Bellhousing flange at the chain end (+Z) and rear-main seal boss.
  const rear = new THREE.Shape();
  rear.moveTo(-0.112, -0.065);
  rear.lineTo(0.112, -0.065);
  rear.lineTo(0.114, 0.02);
  rear.lineTo(0.101, 0.1);
  rear.lineTo(0.072, 0.205);
  rear.lineTo(-0.072, 0.205);
  rear.lineTo(-0.101, 0.1);
  rear.lineTo(-0.114, 0.02);
  rear.closePath();
  const rearPlate = extrudeCentered(rear, 0.016, 0.003, 2);
  rearPlate.translate(0, 0, 0.253);
  addMesh(group, rearPlate, block, [0, 0, 0]);
  addMesh(group, xf(zCyl(0.06, 0.06, 0.012, 40), { p: [0, 0, 0.268] }), machined, [0, 0, 0]);
  const rb = [];
  for (const [x, y] of [[-0.096, 0.0], [0.096, 0.0], [-0.092, 0.085], [0.092, 0.085], [-0.056, 0.19], [0.056, 0.19], [-0.096, -0.05], [0.096, -0.05], [0, 0.19]]) {
    rb.push({ position: V(x, y, 0.262), quaternion: UPQ(Math.PI / 2), scale: 1.7 });
  }
  group.add(boltField(rb, boltMat));
  for (const [x, y] of [[-0.06, 0.15], [0.06, -0.04]]) addMesh(group, zCyl(0.005, 0.005, 0.02, 12), machined, [x, y, 0.27]);
  // Front (belt-end) crank nose boss.
  addMesh(group, xf(zCyl(0.045, 0.045, 0.012, 36), { p: [0, 0, -0.25] }), machined, [0, 0, 0]);

  // Engine mount arms land exactly on the dyno pads: x = ±0.228, z = ±0.08.
  const brk = [];
  for (const sx of [-1, 1]) {
    for (const z of [-0.08, 0.08]) {
      const sh = new THREE.Shape();
      const pts = [[0.09, 0.04], [0.19, 0.002], [0.256, -0.014], [0.256, -0.06], [0.2, -0.06], [0.09, -0.04]];
      const list = sx > 0 ? pts : pts.map(([x, y]) => [-x, y]).reverse();
      list.forEach(([x, y], i) => (i === 0 ? sh.moveTo(x, y) : sh.lineTo(x, y)));
      sh.closePath();
      const g = extrudeCentered(sh, 0.05, 0.003, 2);
      g.translate(0, 0, z);
      brk.push(g);
      for (const dz of [-0.021, 0.021]) {
        const gs = new THREE.Shape();
        const gp = [[0.09, 0.06], [0.19, 0.012], [0.19, -0.05], [0.09, -0.05]];
        const gl = sx > 0 ? gp : gp.map(([x, y]) => [-x, y]).reverse();
        gl.forEach(([x, y], i) => (i === 0 ? gs.moveTo(x, y) : gs.lineTo(x, y)));
        gs.closePath();
        const gg = extrudeCentered(gs, 0.006, 0.0015, 1);
        gg.translate(0, 0, z + dz);
        brk.push(gg);
      }
    }
  }
  addMesh(group, merge(brk), bracket, [0, 0, 0]);
  const studs = [];
  for (const sx of [-1, 1]) for (const z of [-0.08, 0.08]) studs.push({ position: V(sx * 0.228, -0.008, z), scale: 2.6 });
  group.add(boltField(studs, boltMat));

  // Dipstick tube + yellow ring on the exhaust (turbo) side at the belt end.
  const dip = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      V(-0.098, 0.0, -0.155), V(-0.11, 0.07, -0.16), V(-0.114, 0.14, -0.155), V(-0.11, 0.215, -0.15),
    ]), 24, 0.0045, 8),
    m.chrome(0x9c9e9b),
  );
  dip.castShadow = true;
  e.dipstickChrome = dip.material;
  group.add(dip);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0035, 8, 20), m.plastic(0xd9a125, 0.45));
  handle.position.set(-0.11, 0.227, -0.15);
  handle.rotation.set(Math.PI / 2, 0, 0.4);
  group.add(handle);
  e.dipHandleMat = handle.material;

  e.blockMats = { block, machined, dark, liner, boltMat, bracket, plugMat };
  e.registry.add('block', {
    name: 'Aluminium Crankcase',
    subtitle: 'DAZA · APS COATED BORES · 6 MAINS',
    description:
      'AlSi7Mg0.3 deep-skirt aluminium crankcase with cross-bolted, laser-structured main-bearing caps and five plasma-sprayed (APS) bores with no iron liners. 82.5 mm bore on an 88 mm pitch; the four arms land on the dyno pads.',
    specs: ['82.5 mm bore · 88 mm pitch', '220 mm deck height (inherited)', 'APS plasma-coated bores', 'Six 52 mm mains'],
    group,
    explode: [0, 0, 0],
    shellMaterials: [block, machined, dark, liner, boltMat, bracket, plugMat, e.dipstickChrome, e.dipHandleMat],
    anchor: [0.1, 0.08, 0],
  });
  e.blockGroup = group;
}

export function buildPan(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  // SSP661: magnesium upper pan + aluminium lower pan (two-piece).
  const upper = m.standard(0x9ea3a3, { roughness: 0.5, metalness: 0.68, roughnessMap: m.castRoughness, envMapIntensity: 0.75 });
  const lower = m.castAluminum(0x909594);
  const boltMat = m.darkSteel(0x8b8f91);
  const plug = m.chrome(0x6c6f70);

  const s = new THREE.Shape();
  s.moveTo(-0.101, -0.064);
  s.lineTo(0.101, -0.064);
  s.lineTo(0.095, -0.105);
  s.lineTo(0.087, -0.122);
  s.lineTo(-0.087, -0.122);
  s.lineTo(-0.095, -0.105);
  s.closePath();
  addMesh(group, extrudeCentered(s, 0.49, 0.004, 2), upper, [0, 0, 0]);
  const ribs = [];
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 11; i += 1) ribs.push(xf(roundedBox(0.007, 0.042, 0.012, 0.002, 2), { p: [sx * 0.0935, -0.096, -0.21 + i * 0.042] }));
    ribs.push(xf(roundedBox(0.006, 0.008, 0.486, 0.002, 2), { p: [sx * 0.093, -0.104, 0] }));
  }
  addMesh(group, merge(ribs), upper, [0, 0, 0]);

  const ls = new THREE.Shape();
  ls.moveTo(-0.089, -0.122);
  ls.lineTo(0.089, -0.122);
  ls.lineTo(0.075, -0.156);
  ls.lineTo(-0.075, -0.156);
  ls.closePath();
  const lp = extrudeCentered(ls, 0.42, 0.004, 2);
  lp.translate(0, 0, -0.035);
  addMesh(group, lp, lower, [0, 0, 0]);
  addMesh(group, xf(zCyl(0.01, 0.01, 0.012, 6), { p: [0, -0.156, 0.12], r: [Math.PI / 2, 0, 0] }), plug, [0, 0, 0]);
  addMesh(group, roundedBox(0.04, 0.007, 0.05, 0.002, 2), upper, [0, -0.158, 0.12]);
  const bolts = [];
  for (let i = 0; i < 14; i += 1) {
    const z = -0.215 + (i / 13) * 0.43;
    for (const sx of [-1, 1]) bolts.push({ position: V(sx * 0.0885, -0.122, z), quaternion: UPQ(Math.PI), scale: 1.4 });
  }
  group.add(boltField(bolts, boltMat));
  const bolts2 = [];
  for (let i = 0; i < 15; i += 1) {
    const z = -0.22 + (i / 14) * 0.44;
    for (const sx of [-1, 1]) bolts2.push({ position: V(sx * 0.093, -0.064, z), quaternion: UPQ(Math.PI), scale: 1.2 });
  }
  group.add(boltField(bolts2, boltMat));

  e.registry.add('oil-pan', {
    name: 'Two-Piece Oil Pan',
    subtitle: 'MAGNESIUM UPPER · ALUMINIUM LOWER',
    description:
      ' magnesium-alloy (MgAlRE-2) upper pan bolted to the deep crankcase skirt and a lighter aluminium lower section with the drain plug. The split casting saved about 2.9 kg versus the previous engine.',
    specs: ['MgAlRE upper section', 'Aluminium lower section', 'Ribbed windage tray'],
    group,
    explode: [0, -0.2, 0],
    shellMaterials: [upper, lower, boltMat, plug],
    anchor: [0, -0.12, 0.05],
  });
}

function webGeo() {
  const R = 0.073;
  const s = new THREE.Shape();
  const a0 = 205 * DEG;
  s.moveTo(Math.cos(a0) * R, Math.sin(a0) * R);
  s.absarc(0, 0, R, a0, 335 * DEG, false);
  s.lineTo(0.028, 0.0);
  s.lineTo(0.03, DIM.crankR);
  s.absarc(0, 0, DIM.crankR, 0, Math.PI, false);
  s.lineTo(-0.028, 0.0);
  s.closePath();
  return extrudeCentered(s, 0.015, 0.0015, 1, 24);
}

export function buildCrank(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const rotor = new THREE.Group();
  group.add(rotor);
  // SSP661: forged/tempered 42CrMoS4 with drilled webs and a 52 mm main journal.
  const steel = m.forgedSteel(0x767b80);
  const polished = m.forgedSteel(0xb9bcbe);
  const drill = m.standard(0x2b2f31, { roughness: 0.7, metalness: 0.6 });

  const web = webGeo();
  const forged = [];
  const journals = [];
  const drills = [];
  for (const c of CYL) {
    for (const dz of [-0.0155, 0.0155]) {
      const w = web.clone();
      w.rotateZ(c.phase);
      w.translate(0, 0, c.z + dz);
      forged.push(w);
    }
    const pin = zCyl(DIM.rodJournal / 2, DIM.rodJournal / 2, 0.0205, 28);
    pin.translate(-Math.sin(c.phase) * 0, Math.cos(c.phase) * DIM.crankR, c.z);
    journals.push(pin);
    // Lightening drillings through the counterweight webs (SSP661).
    for (const dz of [-0.0155, 0.0155]) {
      const t = c.phase + Math.PI;
      drills.push(xf(zCyl(0.007, 0.007, 0.016, 14), { p: [Math.cos(t) * 0.047, Math.sin(t) * 0.047, c.z + dz] }));
    }
  }
  for (const z of MAINS) journals.push(xf(zCyl(DIM.mainJournal / 2, DIM.mainJournal / 2, 0.043, 28), { p: [0, 0, z] }));
  forged.push(xf(zCyl(0.0215, 0.0215, 0.095, 24), { p: [0, 0, -0.285] }));
  forged.push(xf(zCyl(0.024, 0.024, 0.014, 24), { p: [0, 0, -0.246] }));
  forged.push(xf(zCyl(0.052, 0.052, 0.016, 36), { p: [0, 0, 0.275] }));
  forged.push(xf(zCyl(0.027, 0.027, 0.022, 24), { p: [0, 0, 0.291] }));
  const f1 = new THREE.Mesh(merge(forged), steel);
  const f2 = new THREE.Mesh(merge(journals), polished);
  const f3 = new THREE.Mesh(merge(drills), drill);
  f1.castShadow = f2.castShadow = true;
  rotor.add(f1, f2, f3);
  const fb = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU;
    fb.push({ position: V(Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0.2845), quaternion: UPQ(Math.PI / 2), scale: 1.1 });
  }
  rotor.add(boltField(fb, polished));
  e.crankRotor = rotor;
  e.crankMats = { steel, polished, drill };
  e.registry.add('crankshaft', {
    name: 'Forged Crankshaft',
    subtitle: '5 THROWS · 6 MAINS · 42CrMoS4',
    description:
      'Forged and tempered 42CrMoS4 crank with five throws phased 0/216/144/72/288° in cylinder order, six 52 mm main journals, drilled counterweights and the axial thrust bearing at main 5. 1.5 kg lighter than its predecessor.',
    specs: ['92.8 mm stroke · 47.8 mm pins', '52 mm main journals', 'Phases 0/216/144/72/288°', 'Even 144° firing'],
    group,
    explode: [0, 0, 0],
    shellMaterials: [],
    anchor: [0, 0, 0],
  });
}

function rodGeo() {
  const L = DIM.rod;
  const parts = [];
  const web = new THREE.Shape();
  web.moveTo(-0.0125, 0.03);
  web.lineTo(0.0125, 0.03);
  web.lineTo(0.0085, L - 0.013);
  web.lineTo(-0.0085, L - 0.013);
  web.closePath();
  parts.push(extrudeCentered(web, 0.0065, 0.0008, 1));
  for (const sx of [-1, 1]) {
    const rail = new THREE.Shape();
    rail.moveTo(sx * 0.0125, 0.03);
    rail.lineTo(sx * 0.0085, L - 0.013);
    rail.lineTo(sx * 0.0058, L - 0.013);
    rail.lineTo(sx * 0.0098, 0.03);
    rail.closePath();
    parts.push(extrudeCentered(rail, 0.0165, 0.0008, 1));
  }
  parts.push(ringGeometry(DIM.rodJournal / 2 + 0.006, DIM.rodJournal / 2, 0.0205, 0.0008));
  const cap = new THREE.Shape();
  cap.absarc(0, 0, DIM.rodJournal / 2 + 0.006, Math.PI * 1.08, Math.PI * 1.92, false);
  cap.absarc(0, 0, DIM.rodJournal / 2, Math.PI * 1.92, Math.PI * 1.08, true);
  parts.push(xf(extrudeCentered(cap, 0.0225, 0.001, 1), { p: [0, -0.0015, 0] }));
  for (const sx of [-1, 1]) parts.push(xf(zCyl(0.005, 0.005, 0.03, 8), { p: [sx * 0.0265, -0.017, 0] }));
  parts.push(xf(ringGeometry(0.0155, DIM.pin / 2, 0.0215, 0.0008), { p: [0, L, 0] }));
  return merge(parts);
}

function pistonGeo() {
  const R = DIM.bore / 2 - 0.0012;
  const h = DIM.compHeight;
  const profile = [
    [0, -0.026], [R - 0.002, -0.026], [R, -0.023], [R, h - 0.006],
    [R - 0.0015, h - 0.001], [R - 0.005, h], [0, h],
  ];
  const lathe = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 40);
  const bosses = [];
  for (const sz of [-1, 1]) bosses.push(xf(zCyl(0.0122, 0.0122, 0.012, 16), { p: [0, 0, sz * 0.023] }));
  return merge([lathe, ...bosses]);
}

export function buildPistons(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const alu = m.machinedAluminum(0xd0d2d1);
  const steel = m.forgedSteel(0x9a9ea1);
  const rodSteel = m.forgedSteel(0x8d9195);
  const ringMat = m.darkSteel(0x42474b);
  const pg = pistonGeo();
  const rg = rodGeo();
  const R = DIM.bore / 2;
  const ringG = merge([0.021, 0.0158, 0.0106].map((y) => {
    const g = new THREE.CylinderGeometry(R + 0.0004, R + 0.0004, 0.0013, 36);
    g.translate(0, y, 0);
    return g;
  }));
  e.moving = e.moving ?? {};
  e.moving.pistons = [];
  e.moving.rods = [];
  for (const c of CYL) {
    const pg_ = new THREE.Group();
    const piston = new THREE.Mesh(pg, alu);
    piston.castShadow = true;
    const rings = new THREE.Mesh(ringG, ringMat);
    const pin = new THREE.Mesh(zCyl(DIM.pin / 2, DIM.pin / 2, 0.068, 18), steel);
    pg_.add(piston, rings, pin);
    group.add(pg_);
    e.moving.pistons.push({ cyl: c, group: pg_ });

    const rg_ = new THREE.Group();
    const rod = new THREE.Mesh(rg, rodSteel);
    rod.castShadow = true;
    rg_.add(rod);
    group.add(rg_);
    e.moving.rods.push({ cyl: c, group: rg_ });
    pg_.position.set(0, 0, c.z);
    rg_.position.set(0, 0, c.z);
  }
  e.registry.add('pistons-rods', {
    name: 'Pistons & Conrods',
    subtitle: 'FIVE · CRACKED FORGED RODS',
    description:
      'Five coated-skirt aluminium pistons on 144 mm fracture-split (cracked) forged conrods, 0.5 mm pin offset. The throws are 72° apart physically but fire at even 144° intervals with the 1-2-4-5-3 ignition sequence.',
    specs: ['82.5 mm pistons · 10.0:1 CR', '144 mm rods (ratio 1.55)', '22 mm pins', 'Cracked forged conrods'],
    group,
    explode: [0, 0.1, 0],
    shellMaterials: [],
    anchor: [0, 0.1, 0],
  });
}

function xf0(mesh, p) {
  mesh.position.set(p[0], p[1], p[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
export { xf0 };

export function buildFlywheel(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const rotor = new THREE.Group();
  group.add(rotor);
  const fw = m.forgedSteel(0x82878a);
  const ring = m.darkSteel(0x565b5e);
  const cover = m.standard(0x6d7172, { roughness: 0.55, metalness: 0.85 });
  const hubMat = m.forgedSteel(0xa4a7a9);
  const bolt = m.darkSteel(0x94989a);

  const z0 = 0.305;
  rotor.add(xf0(new THREE.Mesh(zCyl(0.105, 0.105, 0.022, 48), fw), [0, 0, z0]));
  rotor.add(xf0(new THREE.Mesh(zCyl(0.045, 0.045, 0.012, 32), hubMat), [0, 0, z0 - 0.015]));
  rotor.add(xf0(new THREE.Mesh(gearGeometry(0.1055, 0.014, 112, 0.0042), ring), [0, 0, z0 - 0.003]));
  const potProfile = [
    [0.042, 0.002], [0.044, 0.03], [0.07, 0.036], [0.098, 0.033], [0.1, 0.03], [0.1, 0.0],
    [0.092, 0.0], [0.092, 0.026], [0.07, 0.029], [0.052, 0.024], [0.05, 0.002],
  ];
  const pot = new THREE.Mesh(new THREE.LatheGeometry(potProfile.map(([r, z]) => new THREE.Vector2(r, z)), 56).rotateX(Math.PI / 2), cover);
  pot.position.z = z0 + 0.011;
  rotor.add(pot);
  const fingers = [];
  for (let i = 0; i < 18; i += 1) {
    const a = (i / 18) * TAU;
    fingers.push(xf(roundedBox(0.03, 0.007, 0.004, 0.001, 1), { p: [Math.cos(a) * 0.058, Math.sin(a) * 0.058, z0 + 0.037], r: [0, 0, a] }));
  }
  rotor.add(xf0(new THREE.Mesh(merge(fingers), hubMat), [0, 0, 0]));
  rotor.add(xf0(new THREE.Mesh(zCyl(0.028, 0.028, 0.026, 28), hubMat), [0, 0, z0 + 0.038]));
  const cb = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU + 0.26;
    cb.push({ position: V(Math.cos(a) * 0.094, Math.sin(a) * 0.094, z0 + 0.0415), quaternion: UPQ(Math.PI / 2), scale: 1.5 });
  }
  rotor.add(boltField(cb, bolt));
  e.flywheelRotor = rotor;
  e.registry.add('flywheel', {
    name: 'Flywheel & Clutch',
    subtitle: 'STEEL · 112-TOOTH RING GEAR',
    description: 'Lightweight steel flywheel with a pressed-on starter ring gear and the clutch pressure-plate cover; it bolts to the crank rear flange at the chain end.',
    specs: ['Ø 210 mm ring gear', 'Diaphragm clutch cover', '8 flange bolts'],
    group,
    explode: [0, 0, 0.2],
    shellMaterials: [],
    anchor: [0, 0, 0.32],
  });

  const cg = new THREE.Group();
  e.root.add(cg);
  const crot = new THREE.Group();
  cg.add(crot);
  const shaftMat = m.forgedSteel(0x9a9fa3);
  const flangeMat = m.standard(0x3d4346, { roughness: 0.45, metalness: 0.9 });
  const cb2 = m.darkSteel(0xa0a4a6);
  crot.add(xf0(new THREE.Mesh(zCyl(0.024, 0.024, 0.15, 24), shaftMat), [0, 0, 0.38]));
  crot.add(xf0(new THREE.Mesh(zCyl(0.052, 0.052, 0.02, 36), flangeMat), [0, 0, 0.445]));
  crot.add(xf0(new THREE.Mesh(zCyl(0.034, 0.034, 0.022, 28), flangeMat), [0, 0, 0.425]));
  const nb = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU;
    nb.push({ position: V(Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0.455), quaternion: UPQ(Math.PI / 2), scale: 1.2 });
  }
  crot.add(boltField(nb, cb2));
  e.couplingRotor = crot;
  e.registry.add('dyno-coupling', {
    name: 'Dyno Coupling Shaft',
    subtitle: 'DRIVE STUB · FLEX FLANGE',
    description: 'Splined drive stub through the clutch hub with the six-bolt flex flange coupling the engine to the dynamometer.',
    specs: ['Ø 48 mm stub', '6-bolt flex flange', 'Turns at crank speed'],
    group: cg,
    explode: [0, 0, 0.3],
    shellMaterials: [],
    anchor: [0, 0, 0.42],
  });
}

export function poseBottom(e, a) {
  e.crankRotor.rotation.z = a;
  e.flywheelRotor.rotation.z = a;
  e.couplingRotor.rotation.z = a;
  const L = DIM.rod;
  for (let i = 0; i < CYL.length; i += 1) {
    const c = CYL[i];
    const pin = pinXY(c, a);
    const dy = Math.sqrt(L * L - pin.x * pin.x);
    const topY = pin.y + dy;
    e.moving.pistons[i].group.position.set(0, topY, c.z);
    const rod = e.moving.rods[i].group;
    rod.position.set(pin.x, pin.y, c.z);
    rod.rotation.set(0, 0, Math.atan2(pin.x, dy));
  }
}
