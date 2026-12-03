import * as THREE from 'three';
import { addMesh, roundedBox, extrudeCentered, boltField, gearGeometry, ringGeometry } from '../../kit/geometry.js';
import { DIM, CYL, pinXY } from './config.js';
import { DEG, TAU, V, xf, merge, zCyl } from './util.js';

const UPQ = (ang, axis = 'x') => new THREE.Quaternion().setFromAxisAngle(axis === 'x' ? V(1, 0, 0) : axis === 'z' ? V(0, 0, 1) : V(0, 1, 0), ang);

export function buildBlock(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const block = m.castAluminum(0xb7b9b6);
  const machined = m.machinedAluminum(0xc6c7c3);
  const dark = m.darkSteel(0x6d7174);
  const liner = m.liner();
  const boltMat = m.darkSteel(0x8b8f91);
  const bracket = m.castAluminum(0x9fa2a0);
  const plugMat = m.castAluminum(0x8f9391);

  // Main casting: closed-deck, deep-skirt silhouette in XY, extruded along the bank (Z).
  const s = new THREE.Shape();
  s.moveTo(-0.099, -0.064);
  s.lineTo(-0.108, -0.034);
  s.lineTo(-0.109, 0.012);
  s.lineTo(-0.098, 0.052);
  s.lineTo(-0.088, 0.088);
  s.lineTo(-0.084, 0.21);
  s.lineTo(0.084, 0.21);
  s.lineTo(0.088, 0.088);
  s.lineTo(0.098, 0.052);
  s.lineTo(0.109, 0.012);
  s.lineTo(0.108, -0.034);
  s.lineTo(0.099, -0.064);
  s.closePath();
  addMesh(group, extrudeCentered(s, 0.384, 0.004, 2), block, [0, 0, 0]);

  // closed machined deck face
  addMesh(group, roundedBox(0.166, 0.004, 0.392, 0.0015, 2), machined, [0, 0.2105, 0]);

  // vertical bearing-wall ribs and water-jacket bosses on both flanks
  const ribs = [];
  const mains = [-0.188, -0.094, 0, 0.094, 0.188];
  for (const sx of [-1, 1]) {
    for (const z of mains) {
      ribs.push(xf(roundedBox(0.012, 0.112, 0.014, 0.003, 2), { p: [sx * 0.1065, -0.002, z] }));
      ribs.push(xf(roundedBox(0.01, 0.07, 0.01, 0.003, 2), { p: [sx * 0.0925, 0.115, z] }));
    }
    // horizontal reinforcing belt at crank centreline
    ribs.push(xf(roundedBox(0.008, 0.012, 0.384, 0.003, 2), { p: [sx * 0.1085, -0.012, 0] }));
    ribs.push(xf(roundedBox(0.007, 0.01, 0.384, 0.003, 2), { p: [sx * 0.1005, 0.075, 0] }));
  }
  addMesh(group, merge(ribs), block, [0, 0, 0]);

  // triangular gusset ribs under each bearing wall
  const gus = [];
  for (const sx of [-1, 1]) {
    for (const z of mains) {
      const gs = new THREE.Shape();
      const pts = [[0.1, 0.03], [0.118, 0.012], [0.118, -0.05], [0.099, -0.064], [0.1, -0.064]];
      const L = sx > 0 ? pts : pts.map(([x, y]) => [-x, y]).reverse();
      L.forEach(([x, y], i) => (i === 0 ? gs.moveTo(x, y) : gs.lineTo(x, y)));
      gs.closePath();
      const gg = extrudeCentered(gs, 0.011, 0.0015, 1);
      gg.translate(0, 0, z);
      gus.push(gg);
    }
  }
  addMesh(group, merge(gus), block, [0, 0, 0]);
  // bearing-cap side bolts and bosses on the skirt flanks
  const sideBolts = [];
  for (const sx of [-1, 1]) {
    for (const z of mains) {
      for (const y of [-0.035, 0.0]) sideBolts.push({ position: V(sx * 0.1135, y, z + 0.0), quaternion: UPQ(-sx * Math.PI / 2, 'z'), scale: 1.7 });
    }
  }
  group.add(boltField(sideBolts, boltMat));
  // core plugs (exhaust side, 3) and a coolant drain boss
  const plugs = [];
  for (const z of [-0.141, 0, 0.141]) plugs.push(xf(zCyl(0.011, 0.011, 0.01, 18), { p: [-0.0865, 0.145, z], r: [0, Math.PI / 2, 0] }));
  for (const z of [-0.094, 0.094]) plugs.push(xf(zCyl(0.0085, 0.0085, 0.01, 18), { p: [0.0905, 0.15, z], r: [0, Math.PI / 2, 0] }));
  addMesh(group, merge(plugs), plugMat, [0, 0, 0]);

  // cast-iron sleeves seen through the ghosted block + main bearing caps / ladder (cutaway)
  for (const c of CYL) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.0436, 0.0436, 0.135, 40, 1, true), liner);
    l.position.set(0, 0.1425, c.z);
    l.renderOrder = 0;
    group.add(l);
  }
  const caps = [];
  const capBolts = [];
  for (const z of mains) {
    caps.push(xf(roundedBox(0.17, 0.03, 0.046, 0.006, 2), { p: [0, -0.052, z] }));
    for (const x of [-0.055, -0.03, 0.03, 0.055]) {
      capBolts.push({ position: V(x, -0.068, z), quaternion: UPQ(Math.PI), scale: 1.6 });
    }
  }
  addMesh(group, merge(caps), dark, [0, 0, 0]);
  group.add(boltField(capBolts, boltMat));

  // bellhousing flange / rear block plate with rear-main seal housing
  const rear = new THREE.Shape();
  rear.moveTo(-0.11, -0.064);
  rear.lineTo(0.11, -0.064);
  rear.lineTo(0.112, 0.02);
  rear.lineTo(0.1, 0.1);
  rear.lineTo(0.07, 0.205);
  rear.lineTo(-0.07, 0.205);
  rear.lineTo(-0.1, 0.1);
  rear.lineTo(-0.112, 0.02);
  rear.closePath();
  const rearPlate = extrudeCentered(rear, 0.016, 0.003, 2);
  rearPlate.translate(0, 0, 0.2055);
  addMesh(group, rearPlate, block, [0, 0, 0]);
  addMesh(group, xf(zCyl(0.06, 0.06, 0.012, 40), { p: [0, 0, 0.221] }), machined, [0, 0, 0]);
  // bellhousing bolts + dowels around the flange
  const rb = [];
  const spots = [[-0.095, 0.0], [0.095, 0.0], [-0.09, 0.085], [0.09, 0.085], [-0.055, 0.19], [0.055, 0.19], [-0.095, -0.05], [0.095, -0.05], [0, 0.19]];
  for (const [x, y] of spots) rb.push({ position: V(x, y, 0.2135), quaternion: UPQ(Math.PI / 2), scale: 1.7 });
  group.add(boltField(rb, boltMat));
  for (const [x, y] of [[-0.06, 0.15], [0.06, -0.04]]) {
    addMesh(group, zCyl(0.005, 0.005, 0.02, 12), machined, [x, y, 0.22]);
  }

  // front: crank-end face of block carries the timing-cover dowels and oil pump boss
  addMesh(group, xf(zCyl(0.045, 0.045, 0.012, 36), { p: [0, 0, -0.2] }), machined, [0, 0, 0]);

  // engine mount brackets landing on the dyno pads (x=+-0.228, z=+-0.08)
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
      // stiffening gussets either side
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
  for (const sx of [-1, 1]) for (const z of [-0.08, 0.08]) studs.push({ position: V(sx * 0.228, -0.0075, z), scale: 2.6 });
  group.add(boltField(studs, boltMat));

  // dipstick tube + yellow loop handle (exhaust-side front)
  const dip = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.098, 0.0, -0.13), V(-0.108, 0.07, -0.135), V(-0.112, 0.14, -0.13), V(-0.108, 0.215, -0.125)]), 24, 0.0045, 8),
    m.chrome(0x9c9e9b),
  );
  dip.castShadow = true;
  e.dipstickChrome = dip.material;
  group.add(dip);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0035, 8, 20), m.plastic(0xd9a125, 0.45));
  handle.position.set(-0.108, 0.226, -0.125);
  handle.rotation.set(Math.PI / 2, 0, 0.4);
  group.add(handle);
  e.dipHandleMat = handle.material;

  e.blockMats = { block, machined, dark, liner, boltMat, bracket, plugMat };
  const part = e.registry.add('block', {
    name: 'Cylinder Block',
    subtitle: 'K20A · ALUMINIUM CLOSED-DECK',
    description:
      'Die-cast aluminium cylinder block with pressed-in cast-iron sleeves, closed deck, deep skirt and a ladder-style main bearing support for five mains. 94 mm bore pitch, 212 mm deck height; the right-hand mount arms land on the dyno pads.',
    specs: ['2.0 L · 86 × 86 mm square', '94 mm bore pitch', '212 mm deck height', 'Cast-iron sleeves · 5 mains'],
    group,
    explode: [0, 0, 0],
    shellMaterials: [block, machined, dark, liner, boltMat, bracket, plugMat, e.dipstickChrome, e.dipHandleMat],
    anchor: [0.09, 0.08, 0],
  });
  e.blockGroup = group;
  return part;
}

export function buildPan(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const upper = m.castAluminum(0xa8abaa);
  const lower = m.standard(0x8e9393, { roughness: 0.55, metalness: 0.75 });
  const boltMat = m.darkSteel(0x8b8f91);
  const plug = m.chrome(0x6c6f70);

  // upper pan: aluminium casting with a stepped sump to the front
  const s = new THREE.Shape();
  s.moveTo(-0.099, -0.063);
  s.lineTo(0.099, -0.063);
  s.lineTo(0.093, -0.1);
  s.lineTo(0.086, -0.118);
  s.lineTo(-0.086, -0.118);
  s.lineTo(-0.093, -0.1);
  s.closePath();
  addMesh(group, extrudeCentered(s, 0.388, 0.004, 2), upper, [0, 0, 0]);
  // cooling / stiffening ribs
  const ribs = [];
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 9; i += 1) ribs.push(xf(roundedBox(0.007, 0.04, 0.012, 0.002, 2), { p: [sx * 0.0925, -0.092, -0.17 + i * 0.0425] }));
    ribs.push(xf(roundedBox(0.006, 0.008, 0.388, 0.002, 2), { p: [sx * 0.092, -0.1, 0] }));
  }
  addMesh(group, merge(ribs), upper, [0, 0, 0]);
  // lower stamped pan with drain plug and flange
  const ls = new THREE.Shape();
  ls.moveTo(-0.088, -0.118);
  ls.lineTo(0.088, -0.118);
  ls.lineTo(0.074, -0.15);
  ls.lineTo(-0.074, -0.15);
  ls.closePath();
  const lp = extrudeCentered(ls, 0.33, 0.004, 2);
  lp.translate(0, 0, -0.03);
  addMesh(group, lp, lower, [0, 0, 0]);
  addMesh(group, xf(zCyl(0.01, 0.01, 0.012, 6), { p: [0.0, -0.15, 0.11], r: [Math.PI / 2, 0, 0] }), plug, [0, 0, 0]);
  addMesh(group, roundedBox(0.04, 0.007, 0.05, 0.002, 2), upper, [0, -0.152, 0.11]);
  // pan flange bolts
  const bolts = [];
  for (let i = 0; i < 12; i += 1) {
    const z = -0.172 + (i / 11) * 0.344;
    for (const sx of [-1, 1]) bolts.push({ position: V(sx * 0.0875, -0.118, z), quaternion: UPQ(Math.PI), scale: 1.4 });
  }
  group.add(boltField(bolts, boltMat));
  const bolts2 = [];
  for (let i = 0; i < 13; i += 1) {
    const z = -0.18 + (i / 12) * 0.36;
    for (const sx of [-1, 1]) bolts2.push({ position: V(sx * 0.092, -0.063, z), quaternion: UPQ(Math.PI), scale: 1.2 });
  }
  group.add(boltField(bolts2, boltMat));

  e.registry.add('oil-pan', {
    name: 'Oil Pan',
    subtitle: 'TWO-PIECE · ALUMINIUM + STAMPED STEEL',
    description:
      'Two-piece sump: a ribbed aluminium upper pan bolted to the block skirt and a shallow stamped lower pan with the drain plug. Wet sump with baffled windage control.',
    specs: ['Upper alu pan + stamped steel lower', '~4.0 L wet sump', 'M12 drain plug'],
    group,
    explode: [0, -0.2, 0],
    shellMaterials: [upper, lower, boltMat, plug],
    anchor: [0, -0.12, 0.05],
  });
}

function webGeo() {
  const R = 0.072;
  const s = new THREE.Shape();
  const a0 = 205 * DEG;
  s.moveTo(Math.cos(a0) * R, Math.sin(a0) * R);
  s.absarc(0, 0, R, a0, 335 * DEG, false);
  s.lineTo(0.028, 0.0);
  s.lineTo(0.03, 0.043);
  s.absarc(0, 0.043, 0.03, 0, Math.PI, false);
  s.lineTo(-0.028, 0.0);
  s.closePath();
  return extrudeCentered(s, 0.016, 0.0015, 1, 24);
}

export function buildCrank(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const rotor = new THREE.Group();
  group.add(rotor);
  const steel = m.forgedSteel(0x6f7479);
  const polished = m.forgedSteel(0xb8bbbd);

  const web = webGeo();
  const forged = [];
  const journals = [];
  for (const c of CYL) {
    for (const dz of [-0.0178, 0.0178]) {
      const w = web.clone();
      w.rotateZ(c.phase);
      w.translate(0, 0, c.z + dz);
      forged.push(w);
    }
    // rod pin (48 mm x 19.8 mm)
    const pin = zCyl(DIM.rodJournal / 2, DIM.rodJournal / 2, 0.0198, 28);
    pin.rotateZ(0);
    pin.translate(-Math.sin(c.phase) * 0, Math.cos(c.phase) * DIM.crankR, c.z);
    journals.push(pin);
  }
  // main journals (ϕ52) fill the gaps between throws
  for (const z of [-0.094, 0, 0.094]) journals.push(xf(zCyl(0.026, 0.026, 0.058, 28), { p: [0, 0, z] }));
  journals.push(xf(zCyl(0.026, 0.026, 0.064, 28), { p: [0, 0, -0.185] })); // front main
  journals.push(xf(zCyl(0.026, 0.026, 0.064, 28), { p: [0, 0, 0.185] })); // rear main
  // snout for sprocket + pulley, and the rear flywheel flange
  forged.push(xf(zCyl(0.0215, 0.0215, 0.09, 24), { p: [0, 0, -0.245] }));
  forged.push(xf(zCyl(0.0235, 0.0235, 0.014, 24), { p: [0, 0, -0.2] }));
  forged.push(xf(zCyl(0.052, 0.052, 0.016, 36), { p: [0, 0, 0.2175] }));
  forged.push(xf(zCyl(0.026, 0.026, 0.02, 24), { p: [0, 0, 0.235] }));
  const f1 = new THREE.Mesh(merge(forged), steel);
  const f2 = new THREE.Mesh(merge(journals), polished);
  f1.castShadow = f2.castShadow = true;
  rotor.add(f1, f2);
  // flange bolt heads
  const fb = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU;
    fb.push({ position: V(Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0.2255), quaternion: UPQ(Math.PI / 2), scale: 1.1 });
  }
  rotor.add(boltField(fb, polished));
  e.crankRotor = rotor;
  e.crankMats = { steel, polished };
  e.registry.add('crankshaft', {
    name: 'Crankshaft',
    subtitle: 'FORGED STEEL · FLAT-PLANE',
    description:
      'Five-main, four-throw forged crankshaft with eight counterweights. Flat-plane throws 0/180/180/0 give even 180° firing intervals; rod journals are 48 mm. The chain drives both cams at half crank speed.',
    specs: ['86 mm stroke · 48 mm pins', '5 main bearings', 'Throws 0/180/180/0', 'Firing 1-3-4-2'],
    group,
    explode: [0, 0, 0],
    shellMaterials: [],
    anchor: [0, 0, 0],
  });
}

function rodGeo() {
  const L = DIM.rod;
  const parts = [];
  // I-beam: tapered web + two flange rails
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
  // big end (51 mm bore) with cap, small end (22 mm pin bore)
  parts.push(ringGeometry(0.0335, 0.0255, 0.0198, 0.0008));
  const cap = new THREE.Shape();
  cap.absarc(0, 0, 0.0335, Math.PI * 1.08, Math.PI * 1.92, false);
  cap.absarc(0, 0, 0.0255, Math.PI * 1.92, Math.PI * 1.08, true);
  parts.push(xf(extrudeCentered(cap, 0.0225, 0.001, 1), { p: [0, -0.0016, 0] }));
  for (const sx of [-1, 1]) parts.push(xf(zCyl(0.0052, 0.0052, 0.03, 8), { p: [sx * 0.0285, -0.018, 0], r: [0, 0, 0] }));
  parts.push(xf(ringGeometry(0.0155, 0.0112, 0.0215, 0.0008), { p: [0, L, 0] }));
  return merge(parts);
}

function pistonGeo() {
  const profile = [
    [0, -0.026], [0.0405, -0.026], [0.0424, -0.0235], [0.0428, -0.018], [0.0428, 0.0225],
    [0.0424, 0.0272], [0.0392, 0.0302], [0.0, 0.0302],
  ];
  const lathe = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 40);
  // pin bosses (two lugs inside the skirt, visible as shadows through windows) and valve reliefs
  const bosses = [];
  for (const sz of [-1, 1]) bosses.push(xf(zCyl(0.0125, 0.0125, 0.012, 16), { p: [0, 0, sz * 0.0235] }));
  return merge([lathe, ...bosses]);
}

export function buildPistons(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const alu = m.machinedAluminum(0xcfd1d0);
  const steel = m.forgedSteel(0x9a9ea1);
  const rodSteel = m.forgedSteel(0x8a8e92);
  const ringMat = m.darkSteel(0x40454a);
  const pg = pistonGeo();
  const rg = rodGeo();
  const ringG = merge([0.0214, 0.0166, 0.0118].map((y) => {
    const g = new THREE.CylinderGeometry(0.0431, 0.0431, 0.0013, 36);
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
  e.registry.add('pistons', {
    name: 'Pistons & Connecting Rods',
    subtitle: 'FORGED · 11.5:1 · I-BEAM ROD',
    description:
      'Four lightweight pistons (30 mm compression height, 22 mm pins) on 139 mm I-beam steel rods; rod ratio 1.62. They run in the sleeves 180° out of phase in pairs, 1 & 4 against 2 & 3.',
    specs: ['86 mm bore · 11.5:1 CR', '139 mm rod c-c (1.62)', '22 mm full-floating pin', '30 mm compression height'],
    group,
    explode: [0, 0.1, 0],
    shellMaterials: [],
    anchor: [0, 0.1, 0],
  });
}

export function buildFlywheel(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const rotor = new THREE.Group();
  group.add(rotor);
  const fw = m.forgedSteel(0x7d8286);
  const ring = m.darkSteel(0x555a5e);
  const cover = m.standard(0x6b6f70, { roughness: 0.55, metalness: 0.85 });
  const hubMat = m.forgedSteel(0xa4a7a9);
  const bolt = m.darkSteel(0x94989a);

  const z0 = 0.2565;
  // flywheel disc with machined friction face
  rotor.add(xf0(new THREE.Mesh(zCyl(0.104, 0.104, 0.022, 48), fw), [0, 0, z0]));
  rotor.add(xf0(new THREE.Mesh(zCyl(0.045, 0.045, 0.012, 32), hubMat), [0, 0, z0 - 0.015]));
  const gear = gearGeometry(0.1045, 0.014, 112, 0.0042);
  rotor.add(xf0(new THREE.Mesh(gear, ring), [0, 0, z0 - 0.003]));
  // clutch cover (pressure plate assembly): stamped pot with diaphragm spring fingers
  const potProfile = [
    [0.042, 0.002], [0.044, 0.03], [0.07, 0.036], [0.098, 0.033], [0.1, 0.03], [0.1, 0.0], [0.092, 0.0], [0.092, 0.026], [0.07, 0.029], [0.052, 0.024], [0.05, 0.002],
  ];
  const pot = new THREE.Mesh(
    new THREE.LatheGeometry(potProfile.map(([r, z]) => new THREE.Vector2(r, z)), 56).rotateX(Math.PI / 2),
    cover,
  );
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
    cb.push({ position: V(Math.cos(a) * 0.094, Math.sin(a) * 0.094, z0 + 0.0415 - 0.0), quaternion: UPQ(Math.PI / 2), scale: 1.5 });
  }
  rotor.add(boltField(cb, bolt));
  e.flywheelRotor = rotor;
  e.registry.add('flywheel', {
    name: 'Flywheel & Clutch Cover',
    subtitle: 'STEEL · 112-TOOTH RING GEAR',
    description:
      'Lightweight steel flywheel with a pressed-on starter ring gear, the clutch pressure-plate cover and diaphragm spring. It bolts to the crankshaft rear flange at the bellhousing face.',
    specs: ['Ø 209 mm ring gear', 'Diaphragm clutch cover', '8 flange bolts'],
    group,
    explode: [0, 0, 0.2],
    shellMaterials: [],
    anchor: [0, 0, 0.27],
  });

  // dyno drive-shaft stub + coupling flange (spins with the crank)
  const cg = new THREE.Group();
  e.root.add(cg);
  const crot = new THREE.Group();
  cg.add(crot);
  const shaftMat = m.forgedSteel(0x9a9fa3);
  const flangeMat = m.standard(0x3d4346, { roughness: 0.45, metalness: 0.9 });
  const cb2 = m.darkSteel(0xa0a4a6);
  crot.add(xf0(new THREE.Mesh(zCyl(0.024, 0.024, 0.15, 24), shaftMat), [0, 0, 0.34]));
  crot.add(xf0(new THREE.Mesh(zCyl(0.052, 0.052, 0.02, 36), flangeMat), [0, 0, 0.405]));
  crot.add(xf0(new THREE.Mesh(zCyl(0.034, 0.034, 0.022, 28), flangeMat), [0, 0, 0.385]));
  const nb = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU;
    nb.push({ position: V(Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0.415), quaternion: UPQ(Math.PI / 2), scale: 1.2 });
  }
  crot.add(boltField(nb, cb2));
  e.couplingRotor = crot;
  e.registry.add('dyno-coupling', {
    name: 'Dyno Coupling Shaft',
    subtitle: 'DRIVE STUB · FLEX FLANGE',
    description: 'Splined drive stub through the clutch hub with the six-bolt flex flange that couples the engine to the dynamometer.',
    specs: ['Ø 48 mm stub shaft', '6-bolt flange', 'Turns at crank speed'],
    group: cg,
    explode: [0, 0, 0.3],
    shellMaterials: [],
    anchor: [0, 0, 0.38],
  });
}

function xf0(mesh, p) {
  mesh.position.set(p[0], p[1], p[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
export { xf0 };

export function poseBottom(e, a) {
  e.crankRotor.rotation.z = a;
  e.flywheelRotor.rotation.z = a;
  e.couplingRotor.rotation.z = a;
  const L = DIM.rod;
  for (let i = 0; i < 4; i += 1) {
    const c = CYL[i];
    const pin = pinXY(c, a);
    const dy = Math.sqrt(L * L - pin.x * pin.x);
    const topY = pin.y + dy;
    e.moving.pistons[i].group.position.set(0, topY, c.z);
    const rod = e.moving.rods[i].group;
    rod.position.set(pin.x, pin.y, c.z);
    rod.rotation.set(0, 0, Math.atan2(-(0 - pin.x), dy)); // up-vector tilts toward x=0 (piston axis)
  }
}
