import * as THREE from 'three';
import {
  addMesh, roundedBox, extrudeCentered, boltField, gearGeometry, ringGeometry,
} from '../../kit/geometry.js';
import { DIM, CYL } from './config.js';
import { pinLocal, pistonPose } from './kin.js';
import { DEG, TAU, V, xf, merge, zCyl, latheZ } from './util.js';

const QZ = (a) => new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a);
const QX = (a) => new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), a);
const MAINS = [-0.19, -0.115, -0.04, 0.035, 0.11, 0.185, 0.235];

export function buildBlock(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  // Cast iron: no normal map (dark + normal map renders black in this kit).
  const iron = m.standard(0x666b6b, { roughness: 0.68, metalness: 0.55, envMapIntensity: 0.75 });
  const ironDark = m.standard(0x55595a, { roughness: 0.72, metalness: 0.5, envMapIntensity: 0.7 });
  const machined = m.machinedAluminum(0xb9bbb7);
  const liner = m.liner();
  const boltMat = m.forgedSteel(0xa5a8a7);
  const plugMat = m.darkSteel(0x7f8385);
  const bracket = m.castAluminum(0x989c9b);

  // Deep-skirt crankcase in XY extruded along the crank (Z).
  const s = new THREE.Shape();
  s.moveTo(-0.094, -0.072);
  s.lineTo(-0.108, -0.035);
  s.lineTo(-0.112, 0.045);
  s.lineTo(-0.096, 0.105);
  s.lineTo(-0.083, 0.235);
  s.lineTo(0.083, 0.235);
  s.lineTo(0.096, 0.105);
  s.lineTo(0.112, 0.045);
  s.lineTo(0.108, -0.035);
  s.lineTo(0.094, -0.072);
  s.closePath();
  addMesh(g, extrudeCentered(s, 0.36, 0.005, 2), iron, [0, 0, 0]);

  // Machined deck with two narrow V decks and the central injector bosses.
  addMesh(g, roundedBox(0.164, 0.006, 0.362, 0.0015, 2), machined, [0, DIM.deckY - 0.001, 0]);
  const decks = [];
  for (const sign of [-1, 1]) {
    decks.push(xf(roundedBox(0.080, 0.004, 0.35, 0.001, 2), {
      p: [sign * 0.040, DIM.deckY + 0.0025, 0], r: [0, 0, sign * DIM.bankHalf],
    }));
    for (let i = 0; i < 10; i += 1) {
      decks.push(xf(roundedBox(0.005, 0.0045, 0.009, 0.0015, 1), {
        p: [sign * 0.079, DIM.deckY - 0.01, -0.163 + i * 0.036],
      }));
    }
  }
  addMesh(g, merge(decks), machined, [0, 0, 0]);

  // Main bearing bulkhead ribs + skirt bolts (7 mains, 6 individual pins).
  const ribs = [];
  const bolts = [];
  for (const sign of [-1, 1]) {
    for (const z of MAINS) {
      ribs.push(xf(roundedBox(0.014, 0.12, 0.013, 0.003, 2), { p: [sign * 0.109, 0.005, z] }));
      ribs.push(xf(roundedBox(0.009, 0.075, 0.011, 0.002, 2), { p: [sign * 0.097, 0.13, z] }));
    }
    ribs.push(xf(roundedBox(0.009, 0.011, 0.358, 0.002, 2), { p: [sign * 0.11, -0.03, 0] }));
    ribs.push(xf(roundedBox(0.007, 0.01, 0.358, 0.002, 2), { p: [sign * 0.105, 0.085, 0] }));
    for (const z of MAINS) {
      for (const y of [-0.028, 0.014]) {
        bolts.push({ position: V(sign * 0.114, y, z), quaternion: QZ(-sign * Math.PI / 2), scale: 1.5 });
      }
    }
  }
  addMesh(g, merge(ribs), iron, [0, 0, 0]);
  g.add(boltField(bolts, boltMat));

  // Main caps visible in cutaway.
  const caps = [];
  const capBolts = [];
  for (const z of MAINS) {
    caps.push(xf(roundedBox(0.14, 0.028, 0.039, 0.006, 2), { p: [0, -0.058, z] }));
    for (const x of [-0.054, -0.03, 0.03, 0.054]) {
      capBolts.push({ position: V(x, -0.075, z), quaternion: QX(Math.PI), scale: 1.4 });
    }
  }
  addMesh(g, merge(caps), ironDark, [0, 0, 0]);
  g.add(boltField(capBolts, boltMat));

  // Six angled cast-iron sleeves, alternating sides down the block.
  for (const c of CYL) {
    const b = Math.sign(c.sign) * DIM.bankHalf;
    const l = new THREE.Mesh(
      new THREE.CylinderGeometry(DIM.bore / 2 + 0.0008, DIM.bore / 2 + 0.0008, 0.16, 36, 1, true),
      liner,
    );
    l.rotation.z = b;
    l.position.set(c.sign * 0.020, 0.157, c.z);
    l.renderOrder = 0;
    g.add(l);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.041, 0.002, 7, 36), machined);
    lip.rotation.x = Math.PI / 2;
    lip.rotation.z = b;
    lip.position.set(c.sign * 0.035, DIM.deckY + 0.002, c.z);
    g.add(lip);
  }

  // Core plugs and coolant bosses on both flanks.
  const plugs = [];
  for (const sign of [-1, 1]) {
    for (const z of [-0.13, 0, 0.13]) {
      plugs.push(xf(zCyl(0.0105, 0.0105, 0.009, 18), {
        p: [sign * 0.0985, 0.14, z], r: [0, Math.PI / 2, 0],
      }));
    }
  }
  addMesh(g, merge(plugs), plugMat, [0, 0, 0]);

  // Bellhousing flange (+Z, dyno side) and front seal housing (-Z).
  const rear = new THREE.Shape();
  [[-0.11, -0.072], [0.11, -0.072], [0.112, 0.03], [0.096, 0.11], [0.068, 0.206],
    [-0.068, 0.206], [-0.096, 0.11], [-0.112, 0.03]]
    .forEach(([x, y], i) => (i ? rear.lineTo(x, y) : rear.moveTo(x, y)));
  rear.closePath();
  const rp = extrudeCentered(rear, 0.014, 0.0025, 2);
  rp.translate(0, 0, 0.181);
  addMesh(g, rp, iron, [0, 0, 0]);
  addMesh(g, xf(zCyl(0.062, 0.062, 0.01, 36), { p: [0, 0, 0.19] }), machined, [0, 0, 0]);
  const rb = [];
  for (const [x, y] of [[-0.096, 0.02], [0.096, 0.02], [-0.084, 0.11], [0.084, 0.11],
    [-0.055, 0.194], [0.055, 0.194], [-0.095, -0.045], [0.095, -0.045], [0, 0.196]]) {
    rb.push({ position: V(x, y, 0.1895), quaternion: QZ(Math.PI / 2), scale: 1.7 });
  }
  g.add(boltField(rb, boltMat));
  addMesh(g, xf(zCyl(0.04, 0.04, 0.012, 32), { p: [0, 0, -0.182] }), machined, [0, 0, 0]);

  // Four mount arms land on the dyno pads at x=±0.228, z=±0.08, y≈-0.01.
  const arms = [];
  for (const sign of [-1, 1]) {
    for (const z of [-0.08, 0.08]) {
      const sh = new THREE.Shape();
      const pts = [[0.086, 0.045], [0.17, 0.008], [0.24, -0.012], [0.24, -0.055],
        [0.18, -0.055], [0.086, -0.03]];
      const list = sign > 0 ? pts : pts.map(([x, y]) => [-x, y]).reverse();
      list.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
      sh.closePath();
      const gg = extrudeCentered(sh, 0.045, 0.003, 2);
      gg.translate(0, 0, z);
      arms.push(gg);
      for (const dz of [-0.018, 0.018]) {
        const gs = new THREE.Shape();
        const gp = [[0.09, 0.052], [0.19, 0.008], [0.19, -0.05], [0.09, -0.045]];
        const gl = sign > 0 ? gp : gp.map(([x, y]) => [-x, y]).reverse();
        gl.forEach(([x, y], i) => (i ? gs.lineTo(x, y) : gs.moveTo(x, y)));
        gs.closePath();
        const gus = extrudeCentered(gs, 0.005, 0.0015, 1);
        gus.translate(0, 0, z + dz);
        arms.push(gus);
      }
    }
  }
  addMesh(g, merge(arms), bracket, [0, 0, 0]);
  const studs = [];
  for (const sign of [-1, 1]) for (const z of [-0.08, 0.08]) {
    studs.push({ position: V(sign * 0.228, -0.008, z), scale: 2.5 });
  }
  g.add(boltField(studs, boltMat));
  // Rubber isolators and cap plates make the load path to the dyno pads readable.
  const iso = [];
  const isoCaps = [];
  for (const sign of [-1, 1]) {
    for (const z of [-0.08, 0.08]) {
      iso.push(xf(zCyl(0.024, 0.024, 0.011, 20), { p: [sign * 0.228, -0.026, z] }));
      isoCaps.push(xf(zCyl(0.027, 0.027, 0.004, 20), { p: [sign * 0.228, -0.019, z] }));
    }
  }
  const isoMat = m.rubber(0x181a1b);
  addMesh(g, merge(iso), isoMat, [0, 0, 0]);
  addMesh(g, merge(isoCaps), machined, [0, 0, 0]);

  // Dipstick tube + yellow loop (exhaust side).
  const dip = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      V(-0.096, -0.01, -0.12), V(-0.109, 0.075, -0.123), V(-0.114, 0.15, -0.12), V(-0.11, 0.215, -0.118),
    ]), 24, 0.0042, 8),
    m.chrome(0x9c9e9b),
  );
  g.add(dip);
  e.dipMat = dip.material;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.0033, 8, 18), m.plastic(0xd9a125, 0.45));
  handle.position.set(-0.11, 0.226, -0.118);
  handle.rotation.set(Math.PI / 2, 0, 0.4);
  g.add(handle);
  e.dipHandleMat = handle.material;

  e.blockMats = { iron, ironDark, machined, liner, boltMat, plugMat, bracket };
  e.registry.add('block', {
    name: 'Cylinder Block',
    subtitle: 'CAST IRON · 15° NARROW V6',
    description:
      'Cast-iron deep-skirt crankcase with seven main bearings and six individual rod journals. The 15° banks interleave under one deck; each bore axis is desaxe-offset 12.5 mm from the crank axis, in opposite directions.',
    specs: ['2,792 cc · 81 × 90.3 mm', '15° included · 12.5 mm desaxe', '7 mains · 6 separate pins', 'Cast iron / shared deck'],
    group: g,
    explode: [0, 0, 0],
    shellMaterials: [iron, ironDark, machined, liner, plugMat, bracket, isoMat, e.dipMat, e.dipHandleMat],
    anchor: [0.088, 0.09, 0],
  });
  e.blockGroup = g;
}

export function buildPan(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const upper = m.castAluminum(0xa6a9a7);
  const lower = m.standard(0x8b9090, { roughness: 0.56, metalness: 0.72, envMapIntensity: 0.9 });
  const bolt = m.forgedSteel(0x9a9d9d);
  const plug = m.chrome(0x707475);

  const sh = new THREE.Shape();
  [[-0.094, -0.07], [0.094, -0.07], [0.089, -0.105], [0.077, -0.123],
    [-0.077, -0.123], [-0.089, -0.105]]
    .forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  sh.closePath();
  addMesh(g, extrudeCentered(sh, 0.356, 0.004, 2), upper, [0, 0, 0]);
  // Finned aluminium sump walls (a VR6 family cue visible on display engines).
  const fins = [];
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 9; i += 1) {
      fins.push(xf(roundedBox(0.008, 0.034, 0.011, 0.002, 2), {
        p: [sign * 0.086, -0.09, -0.15 + i * 0.0375],
      }));
    }
  }
  addMesh(g, merge(fins), upper, [0, 0, 0]);
  const ls = new THREE.Shape();
  [[-0.078, -0.123], [0.078, -0.123], [0.067, -0.151], [-0.067, -0.151]]
    .forEach(([x, y], i) => (i ? ls.lineTo(x, y) : ls.moveTo(x, y)));
  ls.closePath();
  const lp = extrudeCentered(ls, 0.31, 0.0035, 2);
  lp.translate(0, 0, -0.022);
  addMesh(g, lp, lower, [0, 0, 0]);
  addMesh(g, xf(zCyl(0.009, 0.009, 0.01, 6), { p: [0, -0.15, 0.105] }), plug, [0, 0, 0]);
  const pbolts = [];
  for (let i = 0; i < 11; i += 1) {
    const z = -0.16 + (i / 10) * 0.32;
    for (const sign of [-1, 1]) pbolts.push({ position: V(sign * 0.081, -0.122, z), quaternion: QX(Math.PI), scale: 1.3 });
  }
  g.add(boltField(pbolts, bolt));
  e.registry.add('oil-pan', {
    name: 'Finned Oil Sump',
    subtitle: 'TWO-PIECE ALUMINIUM',
    description:
      'Ribbed cast-aluminium upper sump bolted to the iron skirt with a shallow stamped steel lower pan. External cooling fins help oil heat rejection in the tight transverse bay.',
    specs: ['Finned aluminium', 'Two-piece wet sump', 'M12 drain plug'],
    group: g,
    explode: [0, -0.23, 0],
    shellMaterials: [upper, lower, plug],
    anchor: [0, -0.12, 0.06],
  });
}

export function buildCrank(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const rotor = new THREE.Group();
  g.add(rotor);
  const steel = m.forgedSteel(0x767b80);
  const polished = m.forgedSteel(0xb7bab9);
  const dark = m.standard(0x4d5255, { roughness: 0.48, metalness: 0.7, envMapIntensity: 1.0 });

  // Counterweight web: heavy on -Y, pin boss on +Y; rotated into each phase.
  const webShape = new THREE.Shape();
  webShape.moveTo(0.015, 0.047);
  webShape.lineTo(0.036, 0.04);
  webShape.quadraticCurveTo(0.05, 0.01, 0.044, -0.012);
  webShape.lineTo(0.019, -0.05);
  webShape.quadraticCurveTo(-0.02, -0.057, -0.045, -0.048);
  webShape.quadraticCurveTo(-0.061, -0.022, -0.052, 0.012);
  webShape.quadraticCurveTo(-0.035, 0.045, -0.012, 0.049);
  webShape.closePath();
  const web = extrudeCentered(webShape, 0.014, 0.003, 1, 12);
  const forged = [];
  const pins = [];
  for (const c of CYL) {
    const p = pinLocal(c);
    for (const dz of [-0.017, 0.017]) {
      const w = web.clone();
      w.rotateZ(-c.phase);
      w.translate(0, 0, c.z + dz);
      forged.push(w);
    }
    const pin = zCyl(DIM.rodJournal / 2, DIM.rodJournal / 2, 0.02, 26);
    pin.translate(p.x, p.y, c.z);
    pins.push(pin);
  }
  // Seven main journals, snout and flywheel flange.
  for (const z of MAINS) pins.push(xf(zCyl(DIM.mainJournal / 2, DIM.mainJournal / 2, 0.026, 28), { p: [0, 0, z] }));
  forged.push(xf(zCyl(0.021, 0.021, 0.075, 24), { p: [0, 0, -0.223] }));
  forged.push(xf(zCyl(0.056, 0.056, 0.016, 34), { p: [0, 0, 0.199] }));
  forged.push(xf(zCyl(0.026, 0.026, 0.022, 24), { p: [0, 0, 0.214] }));
  const fw = new THREE.Mesh(merge(forged), steel);
  const jw = new THREE.Mesh(merge(pins), polished);
  fw.castShadow = jw.castShadow = true;
  rotor.add(fw, jw);
  const trigger = new THREE.Mesh(gearGeometry(0.036, 0.007, 36, 0.003), dark);
  trigger.position.z = -0.185;
  rotor.add(trigger);
  e.crankRotor = rotor;
  e.crankMats = { steel, polished, dark };
  e.registry.add('crankshaft', {
    name: 'Six-Pin Crankshaft',
    subtitle: 'FORGED · 21.86° SPLIT PINS',
    description:
      'Die-forged crank with seven mains and SIX separate rod journals. Pairs (1/6), (2/5), (3/4) share a nominal throw but their journals are split ±10.93°: the 21.86° total matches the published 22° and cancels the bank tilt plus both desaxe TDC shifts to give even 120° firing.',
    specs: ['90.3 mm effective stroke', '6 individual pins', '52 mm rod / 58 mm main journals', 'Split 21.86° ≈ 22° published'],
    group: g,
    explode: [0, 0, 0],
    shellMaterials: [],
    anchor: [0, 0.0, 0],
  });
}

function rodGeo() {
  const L = DIM.rod;
  const parts = [];
  const web = new THREE.Shape();
  web.moveTo(-0.0125, 0.028);
  web.lineTo(0.0125, 0.028);
  web.lineTo(0.0085, L - 0.012);
  web.lineTo(-0.0085, L - 0.012);
  web.closePath();
  parts.push(extrudeCentered(web, 0.006, 0.0009, 1));
  for (const s of [-1, 1]) {
    const rail = new THREE.Shape();
    rail.moveTo(s * 0.0125, 0.028);
    rail.lineTo(s * 0.0085, L - 0.012);
    rail.lineTo(s * 0.0058, L - 0.012);
    rail.lineTo(s * 0.0098, 0.028);
    rail.closePath();
    parts.push(extrudeCentered(rail, 0.016, 0.0009, 1));
  }
  parts.push(ringGeometry(0.033, 0.0262, 0.02, 0.001));
  const cap = new THREE.Shape();
  cap.absarc(0, 0, 0.033, Math.PI * 1.08, Math.PI * 1.92, false);
  cap.absarc(0, 0, 0.0262, Math.PI * 1.92, Math.PI * 1.08, true);
  parts.push(xf(extrudeCentered(cap, 0.022, 0.001, 1), { p: [0, -0.0015, 0] }));
  for (const s of [-1, 1]) {
    parts.push(xf(zCyl(0.0048, 0.0048, 0.028, 8), { p: [s * 0.028, -0.017, 0] }));
  }
  parts.push(xf(ringGeometry(0.0158, 0.0114, 0.02, 0.0008), { p: [0, L, 0] }));
  return merge(parts);
}

function pistonGeo() {
  const profile = [
    [0, -0.027], [0.0395, -0.027], [0.0405, -0.023], [0.0405, -0.017],
    [0.0405, 0.024], [0.0397, 0.0285], [0.034, DIM.pistonPinToCrown], [0, DIM.pistonPinToCrown],
  ];
  const lathe = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 36);
  // Bank-specific crowns are tilted with the bore; a shallow dish is cut in.
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.0012, 24));
  dish.rotation.x = Math.PI;
  dish.geometry.translate(0, DIM.pistonPinToCrown + 0.0004, 0);
  return merge([lathe, dish.geometry]);
}

export function buildPistonsAndRods(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const alu = m.machinedAluminum(0xc9cbca);
  const crownMat = m.standard(0x777b7d, { roughness: 0.52, metalness: 0.75, envMapIntensity: 0.9 });
  const ringMat = m.darkSteel(0x414649);
  const pinMat = m.chrome(0xb9bcba);
  const rodMat = m.forgedSteel(0x8f9497);
  const boltMat = m.darkSteel(0xa0a3a3);
  const pg = pistonGeo();
  const rg = rodGeo();
  const rings = merge([0.016, 0.0105, 0.005].map((y) => {
    const r = new THREE.CylinderGeometry(0.0408, 0.0408, 0.0012, 32);
    r.translate(0, y, 0);
    return r;
  }));
  e.moving = e.moving ?? {};
  e.moving.pistons = [];
  e.moving.rods = [];

  for (const c of CYL) {
    const pgGroup = new THREE.Group();
    const body = new THREE.Mesh(pg, alu);
    body.castShadow = true;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.0014, 28), crownMat);
    crown.position.y = DIM.pistonPinToCrown + 0.001;
    const rmesh = new THREE.Mesh(rings, ringMat);
    const pinMesh = new THREE.Mesh(zCyl(DIM.pin / 2, DIM.pin / 2, 0.062, 18), pinMat);
    pgGroup.add(body, crown, rmesh, pinMesh);
    g.add(pgGroup);
    e.moving.pistons.push({ cyl: c, group: pgGroup });

    const rodGroup = new THREE.Group();
    const rod = new THREE.Mesh(rg, rodMat);
    rod.castShadow = true;
    rodGroup.add(rod);
    const cb = [];
    for (const x of [-0.017, 0.017]) {
      cb.push({ position: V(x, -0.018, 0), quaternion: QX(Math.PI), scale: 1.2 });
    }
    rodGroup.add(boltField(cb, boltMat));
    g.add(rodGroup);
    e.moving.rods.push({ cyl: c, group: rodGroup });
  }
  e.registry.add('pistons', {
    name: 'Pistons & Connecting Rods',
    subtitle: 'BANK-SPECIFIC · 164 mm RODS',
    description:
      'Six tilted forged pistons on 164 mm I-beam rods. Each rod runs to its own crankpin; the desaxe-offset slider-crank is solved every frame so the small ends stay exactly on the wrist pins.',
    specs: ['81 mm bore · 10.0:1', '164 mm rod c-c', '22 mm floating pins', 'Offset slider-crank per bank'],
    group: g,
    explode: [0, 0.11, 0],
    shellMaterials: [],
    anchor: [0, 0.09, 0],
  });
}

export function buildFlywheel(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const rotor = new THREE.Group();
  g.add(rotor);
  const steel = m.forgedSteel(0x7d8285);
  const dark = m.darkSteel(0x5b6063);
  const face = new THREE.Mesh(zCyl(0.096, 0.096, 0.02, 44), steel);
  face.position.z = 0.229;
  const ring = new THREE.Mesh(gearGeometry(0.098, 0.016, 96, 0.004), dark);
  ring.position.z = 0.228;
  const hub = new THREE.Mesh(zCyl(0.04, 0.04, 0.03, 26), steel);
  hub.position.z = 0.245;
  rotor.add(face, ring, hub);
  const bolts = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU;
    bolts.push({ position: V(Math.cos(a) * 0.048, Math.sin(a) * 0.048, 0.242), quaternion: QZ(Math.PI / 2), scale: 1.5 });
  }
  rotor.add(boltField(bolts, m.forgedSteel(0xa8abaa)));
  e.flywheelRotor = rotor;
  e.registry.add('flywheel', {
    name: 'Flywheel & Ring Gear',
    subtitle: 'STEEL · 96-TOOTH STARTER',
    description: 'Steel flywheel bolted to the rear flange, with the starter ring gear and the six-bolt dyno coupling face. It turns at crank speed in phase with all six throws.',
    specs: ['96-tooth ring gear', '6 flange bolts', 'Crank speed'],
    group: g,
    explode: [0, 0, 0.19],
    shellMaterials: [],
    anchor: [0, 0, 0.235],
  });

  // Dyno drive stub.
  const cg = new THREE.Group();
  e.root.add(cg);
  const crot = new THREE.Group();
  cg.add(crot);
  const shaftMat = m.forgedSteel(0x9a9ea0);
  const flangeMat = m.standard(0x3e4446, { roughness: 0.44, metalness: 0.85, envMapIntensity: 0.9 });
  crot.add(xf0(new THREE.Mesh(zCyl(0.023, 0.023, 0.14, 22), shaftMat), [0, 0, 0.312]));
  crot.add(xf0(new THREE.Mesh(zCyl(0.049, 0.049, 0.018, 32), flangeMat), [0, 0, 0.383]));
  const fb = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU;
    fb.push({ position: V(Math.cos(a) * 0.038, Math.sin(a) * 0.038, 0.393), quaternion: QZ(Math.PI / 2), scale: 1.2 });
  }
  crot.add(boltField(fb, m.forgedSteel(0xa2a5a4)));
  e.couplingRotor = crot;
  e.registry.add('dyno-coupling', {
    name: 'Dyno Coupling',
    subtitle: 'SPLINED STUB · FLEX FLANGE',
    description: 'Splined drive stub and six-bolt flex flange coupling the VR6 rear flange to the dynamometer input shaft.',
    specs: ['Ø 46 mm stub', '6-bolt flange', 'Crank speed'],
    group: cg,
    explode: [0, 0, 0.3],
    shellMaterials: [],
    anchor: [0, 0, 0.36],
  });
}

function xf0(mesh, p) {
  mesh.position.set(p[0], p[1], p[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function poseBottom(e, a) {
  e.crankRotor.rotation.z = a;
  e.flywheelRotor.rotation.z = a;
  e.couplingRotor.rotation.z = a;
  for (const p of e.pulleys ?? []) p.group.rotation.z = a * p.ratio;
  for (const s of e.moving.pistons) {
    const k = pistonPose(s.cyl, a);
    s.group.position.set(k.wrist.x, k.wrist.y, s.cyl.z);
    s.group.rotation.z = s.cyl.sign * DIM.bankHalf;
  }
  for (const r of e.moving.rods) {
    const k = pistonPose(r.cyl, a);
    r.group.position.set(k.pin.x, k.pin.y, r.cyl.z);
    r.group.rotation.z = Math.atan2(-k.dir.x, k.dir.y);
  }
}
