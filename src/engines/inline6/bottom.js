import * as THREE from 'three';
import { addMesh, roundedBox, extrudeCentered, boltField, ringGeometry, gearGeometry } from '../../kit/geometry.js';
import { DIM, CYL, MAIN_Z, pinXY, pinLocal } from './config.js';
import { DEG, TAU, V, xf, merge, zCyl } from './util.js';

const UPQ = (ang, axis = 'x') => new THREE.Quaternion().setFromAxisAngle(
  axis === 'x' ? V(1, 0, 0) : axis === 'z' ? V(0, 0, 1) : V(0, 1, 0), ang);

function xf0(mesh, p) {
  mesh.position.set(p[0], p[1], p[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildBlock(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);

  // Rough as-cast iron: closed deck, deep skirt, seven saddle bulkheads.
  const iron = m.castIron(0x565955);
  const deckMat = m.standard(0xa9aca7, {
    roughness: 0.36, metalness: 0.9, roughnessMap: m.brushRoughness, envMapIntensity: 1.05,
  });
  const dark = m.standard(0x282b2c, { roughness: 0.62, metalness: 0.55 });
  const liner = m.liner();
  const boltMat = m.darkSteel(0x909593);
  const bracket = m.castIron(0x656863);
  const plugMat = m.standard(0x828683, { roughness: 0.4, metalness: 0.9 });

  const s = new THREE.Shape();
  [[-0.112, -0.103], [-0.116, -0.05], [-0.118, 0.012], [-0.111, 0.09],
    [-0.104, 0.215], [0.104, 0.215], [0.111, 0.09], [0.118, 0.012],
    [0.116, -0.05], [0.112, -0.103]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  addMesh(group, extrudeCentered(s, DIM.blockLength, 0.004, 2), iron, [0, 0, 0]);

  // Machined closed deck, siamese bores, steam slots and head-bolt holes.
  addMesh(group, roundedBox(0.208, 0.004, 0.598, 0.0015, 2), deckMat, [0, DIM.deck + 0.001, 0]);
  const boreMouths = [];
  const steam = [];
  const boltHoles = [];
  for (const c of CYL) {
    const mouth = new THREE.CylinderGeometry(0.0432, 0.0432, 0.0016, 40);
    mouth.translate(0, DIM.deck + 0.0039, c.z);
    boreMouths.push(mouth);
    // Steam/vent slots either side of each siamese land (shot-28).
    for (const sx of [-1, 1]) steam.push(xf(roundedBox(0.004, 0.0012, 0.014, 0.0005, 1),
      { p: [sx * 0.049, DIM.deck + 0.0042, c.z] }));
  }
  addMesh(group, merge(boreMouths), dark, [0, 0, 0]);
  addMesh(group, merge(steam), dark, [0, 0, 0]);
  for (const z of MAIN_Z) for (const sx of [-1, 1]) {
    const h = new THREE.CylinderGeometry(0.0075, 0.0075, 0.0014, 16);
    h.translate(sx * 0.081, DIM.deck + 0.004, z);
    boltHoles.push(h);
  }
  addMesh(group, merge(boltHoles), dark, [0, 0, 0]);

  // Honed liners visible through the ghosted block in cutaway.
  for (const c of CYL) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.0435, 0.0435, 0.145, 40, 1, true), liner);
    l.position.set(0, 0.146, c.z);
    l.renderOrder = 0;
    group.add(l);
  }

  // External ribs + main bearing bulkheads, and the deep-skirt side rails.
  const ribs = [];
  for (const sx of [-1, 1]) {
    for (const z of MAIN_Z) {
      ribs.push(xf(roundedBox(0.014, 0.15, 0.017, 0.003, 2), { p: [sx * 0.1175, 0.055, z] }));
      ribs.push(xf(roundedBox(0.013, 0.09, 0.012, 0.002, 2), { p: [sx * 0.106, 0.16, z] }));
    }
    ribs.push(xf(roundedBox(0.009, 0.011, 0.59, 0.003, 2), { p: [sx * 0.1175, -0.04, 0] }));
    ribs.push(xf(roundedBox(0.008, 0.009, 0.59, 0.002, 2), { p: [sx * 0.108, 0.09, 0] }));
  }
  addMesh(group, merge(ribs), iron, [0, 0, 0]);

  // Seven saddle caps with two 12-point bolts each (shot-29), in two rows.
  const caps = [];
  const capBolts = [];
  for (const z of MAIN_Z) {
    caps.push(xf(roundedBox(0.145, 0.033, 0.049, 0.005, 2), { p: [0, -0.049, z] }));
    for (const sx of [-1, 1]) capBolts.push({ position: V(sx * 0.056, -0.068, z), quaternion: UPQ(Math.PI), scale: 1.8 });
  }
  addMesh(group, merge(caps), dark, [0, 0, 0]);
  group.add(boltField(capBolts, boltMat));
  // index paint marks on the caps (yellow / green factory assembly codes)
  const marks = [];
  MAIN_Z.forEach((z, i) => {
    const color = i % 3 === 0 ? 0xb9a228 : i % 3 === 1 ? 0x5f8f5c : 0xd0cbb2;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.0012, 0.004), m.plastic(color, 0.8));
    mesh.position.set(-0.02, -0.0322, z);
    group.add(mesh);
    marks.push(mesh.material);
  });
  e.capPaintMats = marks;

  // Core plugs on the exhaust flank and lower oil-gallery plugs.
  const plugs = [];
  for (const z of [-0.196, -0.093, 0, 0.093, 0.196]) {
    plugs.push(xf(zCyl(0.012, 0.012, 0.009, 18), { p: [-0.111, 0.145, z], r: [0, Math.PI / 2, 0] }));
  }
  addMesh(group, merge(plugs), plugMat, [0, 0, 0]);

  // Bellhousing plate + rear main seal housing.
  const rear = new THREE.Shape();
  [[-0.115, -0.103], [0.115, -0.103], [0.117, 0.0], [0.105, 0.11], [0.075, 0.215],
    [-0.075, 0.215], [-0.105, 0.11], [-0.117, 0.0]]
    .forEach(([x, y], i) => (i ? rear.lineTo(x, y) : rear.moveTo(x, y)));
  rear.closePath();
  const rp = extrudeCentered(rear, 0.016, 0.003, 2);
  rp.translate(0, 0, 0.308);
  addMesh(group, rp, iron, [0, 0, 0]);
  addMesh(group, xf(zCyl(0.066, 0.066, 0.012, 40), { p: [0, 0, 0.319] }), deckMat, [0, 0, 0]);
  const rb = [];
  for (const [x, y] of [[-0.1, 0.0], [0.1, 0.0], [-0.09, 0.1], [0.09, 0.1], [-0.06, 0.205], [0.06, 0.205], [-0.1, -0.07], [0.1, -0.07]]) {
    rb.push({ position: V(x, y, 0.317), quaternion: UPQ(Math.PI / 2), scale: 1.7 });
  }
  group.add(boltField(rb, boltMat));
  // Front face: crank seal boss and oil-pump drive housing.
  addMesh(group, xf(zCyl(0.05, 0.05, 0.014, 36), { p: [0, 0, -0.307] }), deckMat, [0, 0, 0]);
  addMesh(group, xf(zCyl(0.024, 0.024, 0.02, 24), { p: [0.04, -0.045, -0.312] }), plugMat, [0, 0, 0]);

  // Mount arms land on the dyno pads at local x = +-0.228, z = +-0.08, y ~= -0.01.
  const brk = [];
  for (const sx of [-1, 1]) for (const z of [-0.08, 0.08]) {
    const pts = [[0.1, 0.05], [0.19, 0.004], [0.256, -0.014], [0.256, -0.062], [0.2, -0.062], [0.1, -0.042]];
    const sh = new THREE.Shape();
    (sx > 0 ? pts : pts.map(([x, y]) => [-x, y]).reverse())
      .forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
    sh.closePath();
    const g = extrudeCentered(sh, 0.05, 0.003, 2);
    g.translate(0, 0, z);
    brk.push(g);
    for (const dz of [-0.022, 0.022]) {
      const gs = new THREE.Shape();
      const gp = [[0.1, 0.07], [0.19, 0.012], [0.19, -0.052], [0.1, -0.052]];
      (sx > 0 ? gp : gp.map(([x, y]) => [-x, y]).reverse())
        .forEach(([x, y], i) => (i ? gs.lineTo(x, y) : gs.moveTo(x, y)));
      gs.closePath();
      const gg = extrudeCentered(gs, 0.006, 0.0015, 1);
      gg.translate(0, 0, z + dz);
      brk.push(gg);
    }
  }
  addMesh(group, merge(brk), bracket, [0, 0, 0]);
  const studs = [];
  for (const sx of [-1, 1]) for (const z of [-0.08, 0.08]) {
    studs.push({ position: V(sx * 0.228, -0.0085, z), scale: 2.7 });
  }
  group.add(boltField(studs, boltMat));

  // Oil dipstick: long tube on the exhaust side with a yellow loop handle.
  const dip = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    V(-0.112, 0.0, -0.19), V(-0.126, 0.075, -0.195), V(-0.13, 0.15, -0.19), V(-0.124, 0.225, -0.185),
  ]), 24, 0.0048, 8), m.chrome(0xa6a9a5));
  dip.castShadow = true;
  group.add(dip);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.0032, 8, 20), m.plastic(0xd8a52a, 0.45));
  handle.position.set(-0.124, 0.238, -0.185);
  handle.rotation.set(Math.PI / 2, 0, 0.3);
  group.add(handle);
  e.dipMats = [dip.material, handle.material];

  e.blockMats = { iron, deckMat, dark, liner, boltMat, bracket, plugMat };
  const part = e.registry.add('block', {
    name: 'Cylinder Block',
    subtitle: '2JZ-GTE · CAST IRON · CLOSED DECK',
    description:
      'Deep-skirt cast-iron block with siamese bores: six 86 mm cylinders on a 93 mm pitch with a ~7 mm land and the OEM steam-relief slots visible on the machined deck. Seven two-bolt main saddles, 219 mm deck height and mount arms that land on the dyno pads.',
    specs: ['2,997 cc · 86 × 86 mm square', '93 mm siamese bore pitch', '219 mm deck · closed deck', '7 mains · 2-bolt caps'],
    group,
    explode: [0, 0, 0],
    shellMaterials: [iron, deckMat, dark, boltMat, bracket, plugMat, ...e.dipMats],
    anchor: [0.1, 0.1, 0],
  });
  e.blockGroup = group;
  return part;
}

export function buildPan(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const upper = m.castAluminum(0xa6a9a5);
  const lower = m.standard(0x767b7b, { roughness: 0.58, metalness: 0.82 });
  const boltMat = m.darkSteel(0x8c908e);
  const plug = m.chrome(0x929694);

  const s = new THREE.Shape();
  [[-0.113, -0.101], [0.113, -0.101], [0.106, -0.145], [0.093, -0.163],
    [-0.093, -0.163], [-0.106, -0.145]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  addMesh(group, extrudeCentered(s, 0.598, 0.004, 2), upper, [0, 0, 0]);
  const ribs = [];
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 11; i += 1) ribs.push(xf(roundedBox(0.008, 0.043, 0.011, 0.002, 2),
      { p: [sx * 0.107, -0.132, -0.24 + i * 0.048] }));
    ribs.push(xf(roundedBox(0.007, 0.008, 0.58, 0.002, 2), { p: [sx * 0.099, -0.163, 0] }));
  }
  addMesh(group, merge(ribs), upper, [0, 0, 0]);
  // Shallow stamped lower pan (two-piece wet sump).
  const ls = new THREE.Shape();
  [[-0.095, -0.162], [0.095, -0.162], [0.082, -0.194], [-0.082, -0.194]]
    .forEach(([x, y], i) => (i ? ls.lineTo(x, y) : ls.moveTo(x, y)));
  ls.closePath();
  addMesh(group, extrudeCentered(ls, 0.53, 0.004, 2), lower, [0, 0, 0]);
  addMesh(group, xf(zCyl(0.011, 0.011, 0.012, 6), { p: [-0.04, -0.196, 0.17], r: [Math.PI / 2, 0, 0] }), plug, [0, 0, 0]);
  const bolts = [];
  for (let i = 0; i < 14; i += 1) {
    const z = -0.275 + (i / 13) * 0.55;
    for (const sx of [-1, 1]) {
      bolts.push({ position: V(sx * 0.096, -0.166, z), quaternion: UPQ(Math.PI), scale: 1.4 });
      bolts.push({ position: V(sx * 0.112, -0.102, z), quaternion: UPQ(Math.PI), scale: 1.25 });
    }
  }
  group.add(boltField(bolts, boltMat));
  e.registry.add('oil-pan', {
    name: 'Oil Pan',
    subtitle: 'TWO-PIECE · WET SUMP',
    description: 'Two-piece wet sump: a ribbed aluminium upper pan bolted to the deep iron skirt and a shallow stamped steel lower pan with a drain plug. Wet-sump capacity 5.3-5.6 L.',
    specs: ['Aluminium upper + steel lower', '~5.5 L wet sump', 'M12 drain plug', 'Two-row flange bolts'],
    group,
    explode: [0, -0.24, 0],
    shellMaterials: [upper, lower, boltMat, plug],
    anchor: [0, -0.15, 0.05],
  });
}

function webGeo() {
  const R = 0.086;
  const s = new THREE.Shape();
  const a0 = 203 * DEG;
  s.moveTo(Math.cos(a0) * R, Math.sin(a0) * R);
  s.absarc(0, 0, R, a0, 337 * DEG, false);
  s.lineTo(0.034, 0.0);
  s.lineTo(0.036, DIM.crankR);
  s.absarc(0, DIM.crankR, 0.036, 0, Math.PI, false);
  s.lineTo(-0.034, 0.0);
  s.closePath();
  return extrudeCentered(s, 0.019, 0.0015, 1, 24);
}

export function buildCrank(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const rotor = new THREE.Group();
  group.add(rotor);
  const forged = m.forgedSteel(0x666b70);    // as-forged dark webs, shot-22/23
  const polished = m.forgedSteel(0xb9bdbf);  // ground journals

  const web = webGeo();
  const webs = [];
  const journals = [];
  for (const c of CYL) {
    for (const dz of [-0.021, 0.021]) {
      const w = web.clone();
      w.rotateZ(-c.phase);
      w.translate(0, 0, c.z + dz);
      webs.push(w);
    }
    const p = pinLocal(c);
    const pin = zCyl(DIM.rodJournal / 2, DIM.rodJournal / 2, 0.027, 30);
    pin.translate(p.x, p.y, c.z);
    journals.push(pin);
    // oil feed hole in each crankpin (a small dark drilling on the pin end face)
    for (const dz of [-0.0138, 0.0138]) {
      const hole = zCyl(0.0032, 0.0032, 0.0012, 10);
      hole.translate(p.x, p.y, c.z + dz);
      webs.push(hole);
    }
  }
  for (const z of MAIN_Z) journals.push(xf(zCyl(DIM.mainJournal / 2, DIM.mainJournal / 2, 0.044, 32), { p: [0, 0, z] }));
  // Snout, front oil-pump drive, rear flange and pilot.
  journals.push(xf(zCyl(0.028, 0.028, 0.125, 28), { p: [0, 0, -0.348] }));
  journals.push(xf(zCyl(0.049, 0.049, 0.014, 32), { p: [0, 0, -0.296] }));
  webs.push(xf(zCyl(0.066, 0.066, 0.017, 40), { p: [0, 0, 0.317] }));
  webs.push(xf(zCyl(0.031, 0.031, 0.02, 28), { p: [0, 0, 0.337] }));
  const f1 = new THREE.Mesh(merge(webs), forged);
  const f2 = new THREE.Mesh(merge(journals), polished);
  f1.castShadow = f2.castShadow = true;
  rotor.add(f1, f2);
  const fb = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU;
    fb.push({ position: V(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.327), quaternion: UPQ(Math.PI / 2), scale: 1.3 });
  }
  rotor.add(boltField(fb, polished));
  e.crankRotor = rotor;
  e.crankMats = { forged, polished };
  e.registry.add('crankshaft', {
    name: 'Crankshaft',
    subtitle: 'FORGED STEEL · 12 COUNTERWEIGHTS',
    description: 'Forged seven-main crank with twelve integral counterweights and six oil-drilled 52 mm rod pins. Throws are paired 1+6 / 2+5 / 3+4 at 0°/120°/240°, giving perfectly even 120° firing and complete primary and secondary balance.',
    specs: ['86 mm stroke · Ø52 mm pins', '7 mains · Ø62 mm', 'Throws 0/120/240/240/120/0', '12 counterweights'],
    group,
    explode: [0, -0.1, 0],
    shellMaterials: [],
    anchor: [0, 0, 0],
  });
}

function rodGeo() {
  const L = DIM.rod;
  const parts = [];
  const web = new THREE.Shape();
  web.moveTo(-0.0135, 0.035);
  web.lineTo(0.0135, 0.035);
  web.lineTo(0.009, L - 0.014);
  web.lineTo(-0.009, L - 0.014);
  web.closePath();
  parts.push(extrudeCentered(web, 0.007, 0.001, 1));
  for (const sx of [-1, 1]) {
    const rail = new THREE.Shape();
    rail.moveTo(sx * 0.0135, 0.035);
    rail.lineTo(sx * 0.009, L - 0.014);
    rail.lineTo(sx * 0.0058, L - 0.014);
    rail.lineTo(sx * 0.0105, 0.035);
    rail.closePath();
    parts.push(extrudeCentered(rail, 0.019, 0.001, 1));
  }
  parts.push(ringGeometry(0.0355, DIM.rodJournal / 2, 0.027, 0.001));
  const cap = new THREE.Shape();
  cap.absarc(0, 0, 0.0355, Math.PI * 1.08, Math.PI * 1.92, false);
  cap.absarc(0, 0, DIM.rodJournal / 2, Math.PI * 1.92, Math.PI * 1.08, true);
  parts.push(xf(extrudeCentered(cap, 0.024, 0.001, 1), { p: [0, -0.0018, 0] }));
  for (const sx of [-1, 1]) parts.push(xf(zCyl(0.0055, 0.0055, 0.031, 8), { p: [sx * 0.031, -0.019, 0] }));
  parts.push(xf(ringGeometry(0.0165, DIM.pin / 2, 0.024, 0.0008), { p: [0, L, 0] }));
  return merge(parts);
}

function pistonGeo() {
  // GTE dished crown; pin axis along Z. Compression height = 34 mm.
  const profile = [
    [0, -0.03], [0.0415, -0.03], [0.043, -0.026], [0.043, 0.021],
    [0.0425, 0.03], [0.0405, 0.034], [0.032, 0.034], [0.028, 0.0295], [0, 0.0295],
  ];
  const lathe = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 40);
  const bosses = [];
  for (const sz of [-1, 1]) bosses.push(xf(zCyl(0.013, 0.013, 0.012, 16), { p: [0, 0, sz * 0.024] }));
  return merge([lathe, ...bosses]);
}

export function buildPistons(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const alu = m.machinedAluminum(0xcbd0cd);
  const steel = m.forgedSteel(0xa8acae);
  const rodSteel = m.forgedSteel(0x8a8f92);
  const ringMat = m.darkSteel(0x3b4044);
  const pg = pistonGeo();
  const rg = rodGeo();
  const ringG = merge([0.0275, 0.0215, 0.0155].map((y) => {
    const g = new THREE.CylinderGeometry(0.0431, 0.0431, 0.0014, 36);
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
    const pin = new THREE.Mesh(zCyl(DIM.pin / 2, DIM.pin / 2, 0.072, 18), steel);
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
    name: 'Pistons & Connecting Rods',
    subtitle: 'DISHED GTE · I-BEAM RODS',
    description: 'Six dished 86 mm aluminium pistons on 142 mm I-beam steel rods (rod ratio 1.65). 34 mm compression height puts the crown at the 219 mm deck at TDC. Paired throws 1+6 / 2+5 / 3+4 set the 1-5-3-6-2-4 firing sequence.',
    specs: ['6 × 86 mm · 13 cc dish', '142 mm rods (1.65 ratio)', '22 mm wrist pins', '34 mm compression height'],
    group,
    explode: [0, 0.13, 0],
    shellMaterials: [],
    anchor: [0, 0.12, 0],
  });
}

export function buildFlywheel(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const rotor = new THREE.Group();
  group.add(rotor);
  const fw = m.forgedSteel(0x82878a);
  const ring = m.darkSteel(0x555a5d);
  const hub = m.forgedSteel(0xa5a9ab);
  const bolt = m.darkSteel(0x9ba0a2);
  const z0 = 0.348;
  rotor.add(xf0(new THREE.Mesh(zCyl(0.112, 0.112, 0.023, 48), fw), [0, 0, z0]));
  rotor.add(xf0(new THREE.Mesh(zCyl(0.045, 0.045, 0.014, 32), hub), [0, 0, z0 - 0.016]));
  rotor.add(xf0(new THREE.Mesh(gearGeometry(0.113, 0.015, 110, 0.004), ring), [0, 0, z0 - 0.004]));
  const fb = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU;
    fb.push({ position: V(Math.cos(a) * 0.05, Math.sin(a) * 0.05, z0 + 0.013), quaternion: UPQ(Math.PI / 2), scale: 1.35 });
  }
  rotor.add(boltField(fb, bolt));
  e.flywheelRotor = rotor;
  e.registry.add('flywheel', {
    name: 'Flywheel & Ring Gear',
    subtitle: 'STEEL · 110-TOOTH STARTER GEAR',
    description: 'Steel flywheel bolted to the eight-bolt rear crank flange with a pressed-on starter ring gear; its friction face couples to the dyno drive stub.',
    specs: ['Ø 226 mm flywheel', '110-tooth ring gear', '8 flange bolts'],
    group,
    explode: [0, 0, 0.22],
    shellMaterials: [],
    anchor: [0, 0, z0],
  });
  // Dyno drive shaft stub + flex flange, spinning with the crank.
  const cg = new THREE.Group();
  e.root.add(cg);
  const crot = new THREE.Group();
  cg.add(crot);
  const shaftMat = m.forgedSteel(0x9ba0a3);
  const flangeMat = m.standard(0x3c4144, { roughness: 0.45, metalness: 0.9 });
  crot.add(xf0(new THREE.Mesh(zCyl(0.026, 0.026, 0.15, 24), shaftMat), [0, 0, 0.425]));
  crot.add(xf0(new THREE.Mesh(zCyl(0.055, 0.055, 0.02, 36), flangeMat), [0, 0, 0.495]));
  const cb = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU;
    cb.push({ position: V(Math.cos(a) * 0.042, Math.sin(a) * 0.042, 0.507), quaternion: UPQ(Math.PI / 2), scale: 1.25 });
  }
  crot.add(boltField(cb, bolt));
  e.couplingRotor = crot;
  e.registry.add('dyno-coupling', {
    name: 'Dyno Coupling',
    subtitle: 'DRIVE STUB · FLEX FLANGE',
    description: 'Splined drive stub and six-bolt flex flange coupling the crankshaft to the dynamometer absorption unit.',
    specs: ['Ø 52 mm stub', '6-bolt flex flange', 'Turns at crank speed'],
    group: cg,
    explode: [0, 0, 0.3],
    shellMaterials: [],
    anchor: [0, 0, 0.46],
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
    e.moving.pistons[i].group.position.set(0, pin.y + dy, c.z);
    const rod = e.moving.rods[i].group;
    rod.position.set(pin.x, pin.y, c.z);
    rod.rotation.z = Math.atan2(pin.x, dy);
  }
}
