/** 2GR-FE bottom end: block, sump, split-pin crank, six pistons/rods, flywheel. */
import * as THREE from 'three';
import {
  addMesh, roundedBox, extrudeCentered, boltField, ringGeometry, gearGeometry,
} from '../../kit/geometry.js';
import { DIM, BANKS, CYLINDERS, DEG, TAU } from './config.js';
import { slider } from './kin.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Q = (ang, axis = 'z') => new THREE.Quaternion().setFromAxisAngle(
  axis === 'z' ? V(0, 0, 1) : axis === 'x' ? V(1, 0, 0) : V(0, 1, 0), ang,
);
/** Cylinder whose axis runs along Z (the crankshaft axis). */
function zcyl(r, len, seg = 24, open = false) {
  const g = new THREE.CylinderGeometry(r, r, len, seg, 1, open);
  g.rotateX(Math.PI / 2);
  return g;
}
function xf(g, p, r) {
  const h = g.clone();
  if (r) h.rotateZ(r);
  h.translate(...p);
  return h;
}
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
function merge(list) {
  const prepared = list.map((g) => {
    const n = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(n.attributes)) {
      if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k);
    }
    if (!n.attributes.normal) n.computeVertexNormals();
    if (!n.attributes.uv) n.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
    return n;
  });
  return mergeGeometries(prepared);
}

export function buildBlock(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const alu = m.castAluminum(0xb4b7b3);
  const machined = m.machinedAluminum(0xc6c9c4);
  const dark = m.darkSteel(0x5c6165);
  const bolts = m.darkSteel(0x8f9496);
  const liner = m.liner();
  const bracket = m.castAluminum(0xa2a6a2);

  // Die-cast aluminium block: deep-skirt crankcase with a narrow valley.
  const cs = new THREE.Shape();
  const outline = [
    [-0.105, -0.072], [-0.111, -0.03], [-0.112, 0.015], [-0.097, 0.065],
    [-0.072, 0.135], [-0.042, 0.152], [-0.012, 0.112], [0.012, 0.112],
    [0.042, 0.152], [0.072, 0.135], [0.097, 0.065], [0.112, 0.015],
    [0.111, -0.03], [0.105, -0.072],
  ];
  outline.forEach(([x, y], i) => (i ? cs.lineTo(x, y) : cs.moveTo(x, y)));
  cs.closePath();
  addMesh(g, extrudeCentered(cs, 0.404, 0.004, 2), alu, [0, 0, 0]);

  // Sloped deck pads: one along each 60-degree bank, with machined faces.
  const decks = [];
  const deckFaces = [];
  for (const b of BANKS) {
    decks.push(xf(roundedBox(0.148, 0.024, 0.398, 0.004, 2), [0, 0, 0], b.rotZ).translate(
      Math.sin(DIM.bankAngle) * b.side * 0.19, Math.cos(DIM.bankAngle) * 0.19, 0,
    ));
    deckFaces.push(xf(roundedBox(0.145, 0.003, 0.39, 0.001, 2), [0, 0, 0], b.rotZ).translate(
      Math.sin(DIM.bankAngle) * b.side * 0.203, Math.cos(DIM.bankAngle) * 0.203, 0,
    ));
  }
  addMesh(g, merge(decks), alu, [0, 0, 0]);
  addMesh(g, merge(deckFaces), machined, [0, 0, 0]);

  // Cast-in spiny iron liners, one per cylinder, visible through the ghosted block.
  for (const c of CYLINDERS) {
    const linerMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(DIM.bore / 2 + 0.0012, DIM.bore / 2 + 0.0012, 0.128, 36, 1, true),
      liner,
    );
    const ax = Math.cos(c.axisAngle); const ay = Math.sin(c.axisAngle);
    linerMesh.position.set(ax * 0.143, ay * 0.143, c.z);
    linerMesh.rotation.z = c.rotZ;
    linerMesh.renderOrder = 0;
    g.add(linerMesh);
    // Sharp machined bore mouth at the deck.
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(DIM.bore / 2 + 0.0015, 0.0018, 6, 40), machined);
    mouth.position.set(ax * 0.207, ay * 0.207, c.z);
    mouth.quaternion.setFromUnitVectors(V(0, 0, 1), V(ax, ay, 0));
    g.add(mouth);
  }

  // Four main bearing webs / caps and their side bolts (Toyota: 4 journals).
  const caps = [];
  const capBolts = [];
  const mains = [-0.158, -0.0527, 0.0527, 0.158];
  for (const z of mains) {
    caps.push(xf(roundedBox(0.177, 0.032, 0.045, 0.005, 2), [0, -0.066, z]));
    for (const x of [-0.058, -0.033, 0.033, 0.058]) {
      capBolts.push({ position: V(x, -0.084, z), quaternion: Q(Math.PI, 'x'), scale: 1.5 });
    }
  }
  addMesh(g, merge(caps), dark, [0, 0, 0]);
  g.add(boltField(capBolts, bolts));

  // Bearing-wall ribs along both flanks.
  const ribs = [];
  for (const sx of [-1, 1]) {
    for (const z of mains) {
      ribs.push(xf(roundedBox(0.012, 0.105, 0.019, 0.003, 2), [sx * 0.109, 0.002, z]));
    }
    ribs.push(xf(roundedBox(0.009, 0.011, 0.384, 0.003, 2), [sx * 0.111, -0.016, 0]));
    ribs.push(xf(roundedBox(0.008, 0.01, 0.36, 0.002, 2), [sx * 0.099, 0.068, 0]));
  }
  addMesh(g, merge(ribs), alu, [0, 0, 0]);

  // Mounting arms land exactly on the dyno pads at (±0.228, -0.01, ±0.08).
  const arms = [];
  for (const sx of [-1, 1]) {
    for (const z of [-0.08, 0.08]) {
      const sh = new THREE.Shape();
      const pts = [[0.098, 0.03], [0.19, 0.006], [0.253, -0.008], [0.253, -0.05],
        [0.19, -0.05], [0.098, -0.036]];
      const list = sx > 0 ? pts : pts.map(([x, y]) => [-x, y]).reverse();
      list.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
      sh.closePath();
      const gg = extrudeCentered(sh, 0.05, 0.003, 2);
      gg.translate(0, 0, z);
      arms.push(gg);
    }
  }
  addMesh(g, merge(arms), bracket, [0, 0, 0]);
  const studs = [];
  for (const sx of [-1, 1]) for (const z of [-0.08, 0.08]) {
    studs.push({ position: V(sx * 0.228, -0.0075, z), quaternion: Q(0, 'x'), scale: 2.5 });
  }
  g.add(boltField(studs, bolts));

  // Rear bellhousing face + front timing-cover register.
  const rear = new THREE.Shape();
  const rp = [[-0.108, -0.072], [0.108, -0.072], [0.112, 0.015], [0.09, 0.09],
    [0.048, 0.15], [-0.048, 0.15], [-0.09, 0.09], [-0.112, 0.015]];
  rp.forEach(([x, y], i) => (i ? rear.lineTo(x, y) : rear.moveTo(x, y)));
  rear.closePath();
  const rearGeo = extrudeCentered(rear, 0.016, 0.003, 2);
  rearGeo.translate(0, 0, 0.211);
  addMesh(g, rearGeo, alu, [0, 0, 0]);
  addMesh(g, xf(zcyl(0.062, 0.012, 40), [0, 0, 0.222]), machined, [0, 0, 0]);
  addMesh(g, xf(zcyl(0.046, 0.012, 36), [0, 0, -0.209]), machined, [0, 0, 0]);
  const rb = [];
  for (const [x, y] of [[-0.095, 0], [0.095, 0], [-0.082, 0.08], [0.082, 0.08],
    [-0.046, 0.14], [0.046, 0.14], [-0.095, -0.05], [0.095, -0.05]]) {
    rb.push({ position: V(x, y, 0.221), quaternion: Q(Math.PI / 2, 'x'), scale: 1.6 });
  }
  g.add(boltField(rb, bolts));

  // Core plugs and oil-jet bosses (T: oil-jet lubricated chains).
  const plugs = [];
  for (const z of [-0.1055, 0, 0.1055]) {
    plugs.push(xf(zcyl(0.011, 0.009, 16).rotateY(Math.PI / 2), [0.101, 0.05, z]));
  }
  addMesh(g, merge(plugs), machined, [0, 0, 0]);

  e.blockMats = { alu, machined, dark, bolts, liner, bracket };
  e.blockGroup = g;
  e.registry.add('block', {
    name: 'Cylinder Block',
    subtitle: '2GR-FE · DIE-CAST ALUMINIUM · 60° V6',
    description:
      'Open-deck die-cast aluminium V6 block with cast-in spiny iron liners, four main bearings, 105.5 mm bore pitch and a 36.6 mm axial bank stagger. The ten mount bolts land on the dyno pads.',
    specs: [
      '94 × 83 mm · 3,456 cc · 10.8:1',
      '60° bank angle · 36.6 mm bank offset',
      '105.5 mm bore pitch · 4 main journals',
      'Cast-in iron liners · 163 kg dressed',
    ],
    group: g,
    explode: [0, 0, 0],
    shellMaterials: [alu, machined, dark, bolts, liner, bracket],
    anchor: [0.09, 0.08, 0],
  });
}

export function buildPan(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const upper = m.castAluminum(0xa9adab);
  const lower = m.standard(0x8e9395, { roughness: 0.56, metalness: 0.76, envMapIntensity: 0.85 });
  const bolts = m.darkSteel(0x8b9092);
  const drain = m.chrome(0x777b7d);

  // Upper No.1 aluminium pan bracing the transmission, lower No.2 stamped pan.
  const us = new THREE.Shape();
  const up = [[-0.104, -0.069], [0.104, -0.069], [0.098, -0.103],
    [0.085, -0.121], [-0.085, -0.121], [-0.098, -0.103]];
  up.forEach(([x, y], i) => (i ? us.lineTo(x, y) : us.moveTo(x, y)));
  us.closePath();
  addMesh(g, extrudeCentered(us, 0.39, 0.0035, 2), upper, [0, 0, 0]);
  const ls = new THREE.Shape();
  const lp = [[-0.085, -0.12], [0.085, -0.12], [0.072, -0.154], [-0.072, -0.154]];
  lp.forEach(([x, y], i) => (i ? ls.lineTo(x, y) : ls.moveTo(x, y)));
  ls.closePath();
  addMesh(g, extrudeCentered(ls, 0.338, 0.003, 2), lower, [0, 0, 0]);

  // Sump ribs, filter housing integrated into the upper pan, drain plug.
  const ribs = [];
  for (const sx of [-1, 1]) {
    ribs.push(xf(roundedBox(0.007, 0.008, 0.37, 0.002, 2), [sx * 0.091, -0.101, 0]));
    for (let i = 0; i < 8; i += 1) {
      ribs.push(xf(roundedBox(0.008, 0.037, 0.012, 0.002, 2), [sx * 0.089, -0.091, -0.16 + i * 0.046]));
    }
  }
  addMesh(g, merge(ribs), upper, [0, 0, 0]);
  addMesh(g, roundedBox(0.055, 0.039, 0.072, 0.006, 3), upper, [-0.082, -0.09, 0.118]);
  addMesh(g, xf(zcyl(0.024, 0.006, 24), [-0.082, -0.112, 0.118]), upper, [0, 0, 0]);
  addMesh(g, xf(zcyl(0.0105, 0.012, 6), [0.06, -0.153, 0.1]), drain, [0, 0, 0]);

  const flange = [];
  for (let i = 0; i < 12; i += 1) {
    const z = -0.174 + (i / 11) * 0.348;
    for (const sx of [-1, 1]) {
      flange.push({ position: V(sx * 0.087, -0.121, z), quaternion: Q(Math.PI, 'x'), scale: 1.4 });
      flange.push({ position: V(sx * 0.098, -0.07, z), quaternion: Q(Math.PI, 'x'), scale: 1.3 });
    }
  }
  g.add(boltField(flange, bolts));
  e.registry.add('oil-pan', {
    name: 'Two-Piece Oil Sump',
    subtitle: 'ALUMINIUM UPPER · STAMPED LOWER',
    description:
      'Two-piece wet sump: a ribbed cast-aluminium No.1 upper pan that also braces the transmission bellhousing, with a replaceable-element filter housing integrated into it, and a stamped-steel No.2 lower pan. 6.1 L with filter.',
    specs: ['No.1 cast aluminium / No.2 stamped steel', '6.1 L with filter', 'Integrated element filter', 'M12 drain plug'],
    group: g,
    explode: [0, -0.22, 0],
    shellMaterials: [upper, lower, bolts, drain],
    anchor: [0, -0.125, 0.05],
  });
}

function counterweightGeo() {
  const s = new THREE.Shape();
  s.moveTo(0.018, 0.031);
  s.lineTo(0.047, 0.022);
  s.quadraticCurveTo(0.058, 0.0, 0.05, -0.023);
  s.quadraticCurveTo(0.04, -0.038, 0.014, -0.04);
  s.lineTo(-0.022, -0.049);
  s.quadraticCurveTo(-0.054, -0.055, -0.068, -0.032);
  s.quadraticCurveTo(-0.077, -0.008, -0.07, 0.018);
  s.quadraticCurveTo(-0.058, 0.048, -0.02, 0.05);
  s.closePath();
  return extrudeCentered(s, 0.014, 0.002, 2, 14);
}

export function buildCrank(e) {
  const m = e.mats;
  const holder = new THREE.Group();
  e.root.add(holder);
  const rotor = new THREE.Group();
  holder.add(rotor);
  e.crankRotor = rotor;

  const steel = m.forgedSteel(0x767b80);
  const polished = m.forgedSteel(0xbcc0c1);
  const weight = m.darkSteel(0x54595d);

  // Continuous forged centreline (4 mains at -0.158/-0.053/+0.053/+0.158).
  const shaft = zcyl(DIM.mainJournal / 2 - 0.004, 0.53, 30);
  rotor.add(new THREE.Mesh(xf(shaft, [0, 0, 0]), steel));
  const mains = [];
  for (const z of [-0.158, -0.0527, 0.0527, 0.158]) {
    mains.push(xf(zcyl(DIM.mainJournal / 2, 0.04, 32), [0, 0, z]));
  }
  mains.push(xf(zcyl(0.032, 0.085, 24), [0, 0, -0.273])); // front snout
  mains.push(xf(zcyl(0.063, 0.02, 36), [0, 0, 0.255])); // rear flange
  rotor.add(new THREE.Mesh(merge(mains), polished));

  // Six split-pin halves: each throw carries two pin faces 60 degrees apart,
  // one for each bank, axially separated by the 36.6 mm bank stagger.
  const webGeo = counterweightGeo();
  const forged = [];
  const pinHalves = [];
  for (const c of CYLINDERS) {
    const half = new THREE.Group();
    half.rotation.z = c.pinPhase;
    half.position.z = c.z;
    rotor.add(half);
    const pin = new THREE.Mesh(zcyl(DIM.rodJournal / 2, 0.030, 26), polished);
    pin.position.set(DIM.crankR, 0, 0);
    pin.castShadow = true;
    half.add(pin);
    const boss = new THREE.Mesh(zcyl(0.033, 0.018, 24), steel);
    boss.position.set(DIM.crankR, 0, 0.014);
    half.add(boss);
    // Heavy web opposite this bank's pin, in the rotor frame.
    const w = webGeo.clone();
    w.rotateZ(c.pinPhase + Math.PI);
    w.translate(0, 0, c.z);
    forged.push(w);
  }
  // Five counterweights (Toyota: 4 journals / 5 weights).
  for (const z of [-0.205, -0.1055, 0, 0.1055, 0.205]) {
    const w = webGeo.clone();
    w.translate(0, 0, z);
    forged.push(w);
  }
  rotor.add(new THREE.Mesh(merge(forged), weight));

  // Crank trigger wheel and flywheel-side bolts.
  const trigger = new THREE.Mesh(gearGeometry(0.055, 0.007, 24, 0.004), weight);
  trigger.position.z = -0.295;
  rotor.add(trigger);
  const bolts = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU;
    bolts.push({
      position: V(Math.cos(a) * 0.046, Math.sin(a) * 0.046, 0.267),
      quaternion: Q(Math.PI / 2, 'x'), scale: 1.3,
    });
  }
  rotor.add(boltField(bolts, polished));
  rotor.traverse((o) => { if (o.isMesh) o.castShadow = true; });

  e.crankMats = { steel, polished, weight };
  e.registry.add('crankshaft', {
    name: 'Split-Pin Crankshaft',
    subtitle: 'FORGED STEEL · 3 THROWS · 5 WEIGHTS',
    description:
      'Forged steel crank with four main journals, five counterweights and three shared throws. Each throw has two pin faces splayed ±60 degrees (physics-derived from the 60° V and even firing) so the rods on a throw fire 120 degrees apart.',
    specs: ['83 mm stroke · 53 mm rod pins', '4 mains · 5 balance weights', 'Split pins splayed 60°', 'Even 120° firing intervals'],
    group: holder,
    explode: [0, 0, 0],
    shellMaterials: [],
    anchor: [0.08, 0.05, 0.1],
  });
}

function pistonGeometry() {
  const profile = [
    [0, -0.03], [0.0395, -0.03], [0.0455, -0.024], [0.0466, -0.013],
    [0.0466, 0.019], [0.0458, 0.025], [0.041, 0.028], [0, 0.028],
  ];
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 36);
}
function rodGeometry() {
  const L = DIM.rod;
  const beam = new THREE.Shape();
  beam.moveTo(-0.0135, 0.028);
  beam.lineTo(0.0135, 0.028);
  beam.quadraticCurveTo(0.017, 0.085, 0.0105, L - 0.016);
  beam.lineTo(-0.0105, L - 0.016);
  beam.quadraticCurveTo(-0.017, 0.085, -0.0135, 0.028);
  beam.closePath();
  return merge([
    extrudeCentered(beam, 0.016, 0.002, 2, 10),
    xf(ringGeometry(0.0335, DIM.rodBigEndBore / 2, 0.029, 0.0015), [0, 0, 0]),
    xf(ringGeometry(0.0155, DIM.pin / 2, 0.025, 0.0012), [0, L, 0]),
  ]);
}

export function buildPistons(e) {
  const m = e.mats;
  const holder = new THREE.Group();
  e.root.add(holder);
  const alu = m.machinedAluminum(0xc8cbc8);
  const rings = m.darkSteel(0x424649);
  const pinMat = m.chrome(0xbcc0c0);
  const rodMat = m.forgedSteel(0x8d9295);
  const rodBolts = m.darkSteel(0xa4a8a8);
  const pg = pistonGeometry();
  const rg = rodGeometry();
  const ringGeo = new THREE.TorusGeometry(0.0463, 0.0013, 6, 40);
  const pinGeo = zcyl(DIM.pin / 2, 0.072, 18);

  e.moving = { pistons: [], rods: [] };
  for (const c of CYLINDERS) {
    const piston = new THREE.Group();
    piston.rotation.z = c.rotZ;
    holder.add(piston);
    const body = new THREE.Mesh(pg, alu);
    body.castShadow = true;
    piston.add(body);
    for (const y of [0.011, 0.0175, 0.024]) {
      const r = new THREE.Mesh(ringGeo, rings);
      r.rotation.x = Math.PI / 2;
      r.position.y = y;
      piston.add(r);
    }
    const pin = new THREE.Mesh(pinGeo, pinMat);
    piston.add(pin);
    e.moving.pistons.push({ cylinder: c, group: piston });

    const rod = new THREE.Group();
    holder.add(rod);
    const beam = new THREE.Mesh(rg, rodMat);
    beam.castShadow = true;
    rod.add(beam);
    rod.add(boltField([
      { position: V(-0.019, -0.024, 0), quaternion: Q(Math.PI, 'x'), scale: 1.3 },
      { position: V(0.019, -0.024, 0), quaternion: Q(Math.PI, 'x'), scale: 1.3 },
    ], rodBolts));
    e.moving.rods.push({ cylinder: c, group: rod });
  }
  e.registry.add('pistons', {
    name: 'Pistons & Roller Rods',
    subtitle: 'FORGED ALUMINIUM · I-BEAM STEEL',
    description:
      'Six forged pistons with three-ring packs and full-floating pins. Each rod runs on one half of a split crankpin; its own 60-degree pin phase and the bank stagger are folded into the slider-crank solution.',
    specs: ['94 mm pistons · 10.8:1 CR', '147.5 mm rod c-c (aftermarket spec)', '53 mm rod journals', 'Six individual pin phases'],
    group: holder,
    explode: [0, 0.12, 0],
    shellMaterials: [],
    anchor: [0, 0.15, 0],
  });
}

export function buildFlywheel(e) {
  const m = e.mats;
  const holder = new THREE.Group();
  e.root.add(holder);
  const rotor = new THREE.Group();
  holder.add(rotor);
  e.flywheelRotor = rotor;
  const steel = m.forgedSteel(0x81868a);
  const ring = m.darkSteel(0x5b6064);
  const face = m.standard(0x6d7273, { roughness: 0.5, metalness: 0.9 });

  const disc = new THREE.Mesh(zcyl(0.101, 0.022, 48), steel);
  disc.position.z = 0.268;
  disc.castShadow = true;
  rotor.add(disc);
  const rg = new THREE.Mesh(gearGeometry(0.1015, 0.014, 112, 0.004), ring);
  rg.position.z = 0.256;
  rotor.add(rg);
  const hub = new THREE.Mesh(zcyl(0.044, 0.012, 30), face);
  hub.position.z = 0.281;
  rotor.add(hub);
  const bolts = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU;
    bolts.push({ position: V(Math.cos(a) * 0.072, Math.sin(a) * 0.072, 0.281), quaternion: Q(Math.PI / 2, 'x'), scale: 1.4 });
  }
  rotor.add(boltField(bolts, steel));

  e.registry.add('flywheel', {
    name: 'Flywheel & Ring Gear',
    subtitle: 'STEEL · 112-TOOTH STARTER RING',
    description:
      'Steel flywheel on the rear main flange with a pressed-on starter ring gear, eight crank bolts and a machined clutch face. It turns at exactly crank speed.',
    specs: ['Ø 203 mm disc', '112-tooth ring gear', '8 flange bolts'],
    group: holder,
    explode: [0, 0, 0.21],
    shellMaterials: [],
    anchor: [0, 0, 0.28],
  });

  // Dyno coupling (a separate registered part) spins with the crank too.
  const cg = new THREE.Group();
  e.root.add(cg);
  const crot = new THREE.Group();
  cg.add(crot);
  e.couplingRotor = crot;
  const shaft = new THREE.Mesh(zcyl(0.024, 0.15, 24), m.forgedSteel(0x9ca1a4));
  shaft.position.z = 0.345;
  const flange = new THREE.Mesh(zcyl(0.052, 0.02, 36), m.darkSteel(0x474c4f));
  flange.position.z = 0.41;
  crot.add(shaft, flange);
  crot.add(boltField([...Array(6)].map((_, i) => {
    const a = (i / 6) * TAU;
    return { position: V(Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0.422), quaternion: Q(Math.PI / 2, 'x'), scale: 1.2 };
  }), m.darkSteel(0xa3a7a7)));
  e.registry.add('dyno-coupling', {
    name: 'Dyno Coupling Shaft',
    subtitle: 'SPLINED STUB · 6-BOLT FLANGE',
    description: 'Splined drive stub and six-bolt flex flange coupling the crankshaft to the dynamometer. Rotates in phase with the crank at all speeds.',
    specs: ['Ø 48 mm stub', '6-bolt flex flange', 'Crank-speed rotation'],
    group: cg,
    explode: [0, 0, 0.32],
    shellMaterials: [],
    anchor: [0, 0, 0.38],
  });
}

export function poseBottom(e, a) {
  e.crankRotor.rotation.z = a;
  e.flywheelRotor.rotation.z = a;
  e.couplingRotor.rotation.z = a;
  for (const p of e.moving.pistons) {
    const s = slider(p.cylinder, a);
    p.group.position.set(s.wristX, s.wristY, p.cylinder.z);
  }
  for (const r of e.moving.rods) {
    const s = slider(r.cylinder, a);
    r.group.position.set(s.pinX, s.pinY, r.cylinder.z);
    r.group.rotation.z = s.rodRotation;
  }
}
