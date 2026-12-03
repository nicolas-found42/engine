import * as THREE from 'three';
import {
  addMesh, roundedBox, extrudeCentered, ringGeometry, boltField, gearGeometry,
} from '../../kit/geometry.js';
import { DIM, CYL } from './config.js';
import { pistonState } from './kin.js';
import { DEG, TAU, V, xf, merge, zCyl, xCyl } from './util.js';

const UP = V(0, 1, 0);
const BANKQ = (s) => new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -s * Math.PI / 2);
const MAINS = [-0.16, -0.08, 0, 0.08, 0.16];

export function buildBlock(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const cast = m.castAluminum(0xa9adaa);
  const castDark = m.castAluminum(0x8f9491);
  const machined = m.machinedAluminum(0xc4c6c1);
  const liner = m.liner();
  const dark = m.standard(0x585e61, { roughness: 0.5, metalness: 0.6, envMapIntensity: 0.8 });
  const bolt = m.darkSteel(0x909493);

  // Central crankcase, extruded in Z (crank axis). Wide in Y, narrow in X.
  const cs = new THREE.Shape();
  cs.moveTo(-0.116, -0.052);
  cs.quadraticCurveTo(-0.121, 0.012, -0.114, 0.062);
  cs.lineTo(-0.093, 0.088);
  cs.lineTo(0.093, 0.088);
  cs.lineTo(0.114, 0.062);
  cs.quadraticCurveTo(0.121, 0.012, 0.116, -0.052);
  cs.lineTo(0.094, -0.088);
  cs.lineTo(-0.094, -0.088);
  cs.closePath();
  addMesh(group, extrudeCentered(cs, 0.332, 0.006, 2), cast, [0, 0, 0]);
  // Case halves: parting flange and vertical rib stack.
  const ribs = [];
  for (const s of [-1, 1]) {
    for (const z of MAINS) {
      ribs.push(xf(roundedBox(0.010, 0.115, 0.014, 0.003, 2), { p: [s * 0.119, 0.003, z] }));
      ribs.push(xf(roundedBox(0.008, 0.052, 0.012, 0.002, 2), { p: [s * 0.100, 0.068, z] }));
    }
    ribs.push(xf(roundedBox(0.008, 0.010, 0.330, 0.002, 2), { p: [s * 0.120, -0.048, 0] }));
    ribs.push(xf(roundedBox(0.007, 0.009, 0.330, 0.002, 2), { p: [s * 0.103, 0.062, 0] }));
  }
  addMesh(group, merge(ribs), castDark, [0, 0, 0]);

  // Main bearing ladder (five mains) and cap fasteners, visible in cutaway.
  const caps = [];
  const capBolts = [];
  for (const z of MAINS) {
    caps.push(xf(roundedBox(0.18, 0.022, 0.040, 0.006, 2), { p: [0, -0.078, z] }));
    for (const x of [-0.052, 0.052]) capBolts.push({ position: V(x, -0.092, z), scale: 1.4 });
  }
  addMesh(group, merge(caps), dark, [0, 0, 0]);
  group.add(boltField(capBolts, bolt));

  // Two opposed barrels. The bore is a real hollow liner so the cutaway reads.
  const barrels = [];
  const flanges = [];
  const deckBolts = [];
  for (const c of CYL.filter((c) => c.index === 0 || c.index === 2)) {
    for (const s of [-1, 1]) {
      const xMid = s * 0.1455;
      barrels.push(xf(xCyl(0.0585, 0.0585, 0.112, 36), { p: [xMid, 0, c.z] }));
      // Bore register lip at the deck face.
      flanges.push(xf(xCyl(0.0575, 0.0575, 0.007, 36), { p: [s * 0.2005, 0, c.z] }));
      for (const y of [-0.052, 0.052]) {
        flanges.push(xf(roundedBox(0.010, 0.016, 0.108, 0.003, 2), { p: [s * 0.201, y, c.z] }));
      }
      // Water-jacket ribs on the barrel crown and belly.
      for (const y of [-0.046, 0.046]) {
        for (let i = 0; i < 4; i += 1) {
          barrels.push(xf(roundedBox(0.100, 0.008, 0.009, 0.002, 2), {
            p: [s * 0.148, y, c.z - 0.042 + i * 0.028],
          }));
        }
      }
      for (const dy of [-1, 1]) {
        deckBolts.push({
          position: V(s * 0.2045, dy * 0.064, c.z - 0.035),
          quaternion: BANKQ(s), scale: 1.15,
        });
        deckBolts.push({
          position: V(s * 0.2045, dy * 0.064, c.z + 0.035),
          quaternion: BANKQ(s), scale: 1.15,
        });
      }
    }
  }
  addMesh(group, merge(barrels), cast, [0, 0, 0]);
  addMesh(group, merge(flanges), machined, [0, 0, 0]);
  group.add(boltField(deckBolts, bolt));
  // Glass liners (ghosted with the block in cutaway).
  for (const c of CYL.filter((c) => c.index === 0 || c.index === 2)) {
    for (const s of [-1, 1]) {
      const l = new THREE.Mesh(xCyl(DIM.bore / 2, DIM.bore / 2, 0.112, 40, true), liner);
      l.position.set(s * 0.145, 0, c.z);
      group.add(l);
    }
  }

  // Bellhousing face and rear main seal boss.
  const rear = new THREE.Shape();
  [[-0.103, -0.084], [0.103, -0.084], [0.11, 0.05], [0.079, 0.087], [-0.079, 0.087], [-0.11, 0.05]]
    .forEach(([x, y], i) => (i === 0 ? rear.moveTo(x, y) : rear.lineTo(x, y)));
  rear.closePath();
  addMesh(group, xf(extrudeCentered(rear, 0.014, 0.003, 2), { p: [0, 0, 0.174] }), cast, [0, 0, 0]);
  addMesh(group, xf(zCyl(0.047, 0.047, 0.012, 32), { p: [0, 0, 0.183] }), machined, [0, 0, 0]);
  const rb = [];
  for (const [x, y] of [[-0.088, -0.05], [0.088, -0.05], [-0.094, 0.04], [0.094, 0.04], [-0.061, 0.08], [0.061, 0.08]]) {
    rb.push({ position: V(x, y, 0.1835), quaternion: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2), scale: 1.5 });
  }
  group.add(boltField(rb, bolt));
  addMesh(group, xf(zCyl(0.044, 0.044, 0.010, 32), { p: [0, 0, -0.171] }), machined, [0, 0, 0]);

  // Mount arms land on the dyno pads at local x = +/-0.228, z = +/-0.08, y ~ -0.01.
  const arms = [];
  for (const s of [-1, 1]) {
    for (const z of [-0.08, 0.08]) {
      const sh = new THREE.Shape();
      const pts = [[0.105, 0.045], [0.168, 0.005], [0.243, -0.010], [0.243, -0.052], [0.17, -0.052], [0.105, -0.041]];
      const list = s > 0 ? pts : pts.map(([x, y]) => [-x, y]).reverse();
      list.forEach(([x, y], i) => (i === 0 ? sh.moveTo(x, y) : sh.lineTo(x, y)));
      sh.closePath();
      arms.push(xf(extrudeCentered(sh, 0.048, 0.003, 2), { p: [0, 0, z] }));
      for (const dz of [-0.022, 0.022]) {
        const gs = new THREE.Shape();
        const gp = [[0.11, 0.05], [0.175, 0.006], [0.175, -0.048], [0.11, -0.04]];
        const gl = s > 0 ? gp : gp.map(([x, y]) => [-x, y]).reverse();
        gl.forEach(([x, y], i) => (i === 0 ? gs.moveTo(x, y) : gs.lineTo(x, y)));
        gs.closePath();
        arms.push(xf(extrudeCentered(gs, 0.006, 0.0015, 1), { p: [0, 0, z + dz] }));
      }
    }
  }
  addMesh(group, merge(arms), castDark, [0, 0, 0]);
  const studs = [];
  for (const s of [-1, 1]) for (const z of [-0.08, 0.08]) {
    studs.push({ position: V(s * 0.228, -0.008, z), scale: 2.4 });
  }
  group.add(boltField(studs, bolt));

  // Dipstick tube and yellow loop handle on the -X bank, ahead of the case.
  const dip = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      V(-0.116, -0.045, -0.125), V(-0.148, 0.02, -0.135),
      V(-0.162, 0.098, -0.13), V(-0.158, 0.15, -0.122),
    ]), 28, 0.005, 8), m.chrome(0x9c9e9b),
  );
  dip.castShadow = true;
  group.add(dip);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0035, 8, 20), m.plastic(0xd9a125, 0.45));
  handle.position.set(-0.158, 0.164, -0.12);
  handle.rotation.set(Math.PI / 2, 0, 0.35);
  group.add(handle);
  e.yellowCapMat = handle.material;
  e.blockMats = { cast, castDark, machined, liner, dark, bolt };
  e.blockGroup = group;
  e.registry.add('block', {
    name: 'Crankcase & Cylinder Block',
    subtitle: 'EJ25 · 99.5 MM BORE · 113 MM PITCH',
    description:
      'Closed-deck aluminium crankcase with two horizontally opposed two-cylinder banks, pressed-in liners, five main bearings and four mount arms landing on the dyno pads. Opposed cylinders share a Z station with crankpins 180 degrees apart, so paired pistons move in and out together.',
    specs: ['2,457 cc · 99.5 × 79 mm', '113 mm bore pitch', '201 mm deck height', '5 main bearings'],
    group,
    explode: [0, 0, 0],
    shellMaterials: [cast, castDark, machined, liner, dark, bolt],
    anchor: [0.11, 0.06, 0],
  });
}

export function buildPan(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const pan = m.castAluminum(0x9ba09e);
  const lowerMat = m.standard(0x777c7d, { roughness: 0.58, metalness: 0.72, envMapIntensity: 0.7 });
  const ribMat = m.castAluminum(0x878c8b);
  const bolt = m.darkSteel(0x8c9091);
  const plug = m.chrome(0x8a8e8c);

  const s = new THREE.Shape();
  s.moveTo(-0.111, -0.086);
  s.lineTo(0.111, -0.086);
  s.lineTo(0.107, -0.124);
  s.lineTo(0.085, -0.146);
  s.lineTo(-0.085, -0.146);
  s.lineTo(-0.107, -0.124);
  s.closePath();
  addMesh(group, extrudeCentered(s, 0.332, 0.005, 2), pan, [0, 0, 0]);
  const ls = new THREE.Shape();
  [[-0.085, -0.146], [0.085, -0.146], [0.072, -0.168], [-0.072, -0.168]]
    .forEach(([x, y], i) => (i === 0 ? ls.moveTo(x, y) : ls.lineTo(x, y)));
  ls.closePath();
  addMesh(group, xf(extrudeCentered(ls, 0.27, 0.004, 2), { p: [0, 0, -0.02] }), lowerMat, [0, 0, 0]);
  const ribs = [];
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 8; i += 1) ribs.push(xf(roundedBox(0.007, 0.039, 0.011, 0.002, 2), { p: [sx * 0.106, -0.108, -0.145 + i * 0.0415] }));
    ribs.push(xf(roundedBox(0.006, 0.008, 0.330, 0.002, 2), { p: [sx * 0.106, -0.124, 0] }));
  }
  addMesh(group, merge(ribs), ribMat, [0, 0, 0]);
  addMesh(group, xf(zCyl(0.010, 0.010, 0.014, 6), { p: [0.0, -0.168, 0.085], r: [Math.PI / 2, 0, 0] }), plug, [0, 0, 0]);
  addMesh(group, roundedBox(0.037, 0.006, 0.046, 0.002, 2), ribMat, [0, -0.171, 0.085]);
  const bolts = [];
  for (let i = 0; i < 11; i += 1) {
    const z = -0.153 + (i / 10) * 0.306;
    for (const sx of [-1, 1]) bolts.push({ position: V(sx * 0.102, -0.146, z), quaternion: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI), scale: 1.25 });
  }
  group.add(boltField(bolts, bolt));
  e.registry.add('oil-pan', {
    name: 'Oil Pan',
    subtitle: 'TWO-PIECE WET SUMP',
    description: 'Cast aluminium upper pan with a shallow stamped steel lower pan, cooling ribs and a magnetic drain plug. The wide, shallow profile keeps the flat-four centre of gravity low.',
    specs: ['~5.1 L wet sump', 'Cast + stamped two-piece', 'Magnetic drain plug'],
    group,
    explode: [0, -0.30, 0],
    shellMaterials: [pan, lowerMat, ribMat, bolt, plug],
    anchor: [0, -0.13, 0.05],
  });
}

function webGeo() {
  const s = new THREE.Shape();
  s.moveTo(0.017, 0.037);
  s.lineTo(0.048, 0.03);
  s.quadraticCurveTo(0.061, 0.012, 0.058, -0.012);
  s.quadraticCurveTo(0.052, -0.032, 0.029, -0.037);
  s.lineTo(-0.017, -0.045);
  s.quadraticCurveTo(-0.053, -0.058, -0.075, -0.04);
  s.quadraticCurveTo(-0.087, -0.017, -0.074, 0.012);
  s.quadraticCurveTo(-0.06, 0.046, -0.027, 0.05);
  s.lineTo(0.0, 0.046);
  s.closePath();
  return extrudeCentered(s, 0.014, 0.002, 2, 12);
}

export function buildCrank(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const rotor = new THREE.Group();
  group.add(rotor);
  e.crankRotor = rotor;
  const steel = m.forgedSteel(0x777c80);
  const polished = m.machinedAluminum(0xc3c5c0);
  const dark = m.standard(0x4c5155, { roughness: 0.5, metalness: 0.62, envMapIntensity: 0.8 });

  rotor.add(xf(new THREE.Mesh(zCyl(0.025, 0.025, 0.49, 28), steel), { p: [0, 0, 0] }));
  for (const z of MAINS) {
    rotor.add(xf(new THREE.Mesh(zCyl(0.029, 0.029, 0.030, 28), polished), { p: [0, 0, z] }));
  }
  const web = webGeo();
  for (const c of CYL) {
    // Pin sits at (cos phase * R, sin phase * R) in the rotor's local frame.
    rotor.add(xf(new THREE.Mesh(zCyl(DIM.rodJournal / 2, DIM.rodJournal / 2, 0.022, 28), polished), {
      p: [Math.cos(c.phase) * DIM.crankR, Math.sin(c.phase) * DIM.crankR, c.z],
    }));
    for (const dz of [-0.015, 0.015]) {
      rotor.add(xf(new THREE.Mesh(web, dark), {
        p: [0, 0, c.z + dz], r: [0, 0, c.phase],
      }));
      rotor.add(xf(new THREE.Mesh(zCyl(0.029, 0.029, 0.015, 24), steel), { p: [0, 0, c.z + dz] }));
      rotor.add(xf(new THREE.Mesh(zCyl(0.026, 0.026, 0.015, 24), steel), {
        p: [Math.cos(c.phase) * DIM.crankR, Math.sin(c.phase) * DIM.crankR, c.z + dz],
      }));
    }
  }
  // Timing sprocket and front damper.
  rotor.add(xf(new THREE.Mesh(zCyl(0.022, 0.022, 0.10, 24), polished), { p: [0, 0, -0.21] }));
  const sprocket = new THREE.Mesh(gearGeometry(0.023, 0.010, 24, 0.0035), dark);
  sprocket.position.z = -0.204;
  rotor.add(sprocket);
  e.crankSprocket = sprocket;
  rotor.add(xf(new THREE.Mesh(zCyl(0.067, 0.067, 0.026, 40), dark), { p: [0, 0, -0.262] }));
  for (const z of [-0.276, -0.262, -0.248]) {
    const g = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.0028, 6, 40), steel);
    g.position.z = z;
    rotor.add(g);
  }
  rotor.add(xf(new THREE.Mesh(zCyl(0.060, 0.060, 0.005, 40), m.paint(0x53595c, { roughness: 0.5, metalness: 0.5 })), { p: [0, 0, -0.279] }));
  const hubBolts = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU;
    hubBolts.push({ position: V(Math.cos(a) * 0.043, Math.sin(a) * 0.043, -0.2825), quaternion: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2), scale: 1.2 });
  }
  rotor.add(boltField(hubBolts, polished));
  // Rear flange.
  rotor.add(xf(new THREE.Mesh(zCyl(0.054, 0.054, 0.016, 32), steel), { p: [0, 0, 0.191] }));
  const flangeBolts = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU;
    flangeBolts.push({ position: V(Math.cos(a) * 0.040, Math.sin(a) * 0.040, 0.2), quaternion: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2), scale: 1.1 });
  }
  rotor.add(boltField(flangeBolts, polished));
  e.crankMats = { steel, polished, dark };
  e.registry.add('crankshaft', {
    name: 'Crankshaft',
    subtitle: 'FORGED · FOUR THROWS · 5 MAINS',
    description: 'Five-main forged crankshaft. The two front pins are 180 degrees apart physically, as are the two rear pins, and the rear pair is phased 180 degrees from the front pair. Opposed pistons therefore travel outboard together and fire 360 degrees apart within each pair.',
    specs: ['79 mm stroke · 4 throws', 'Opposed pins 180° apart', '24-tooth timing sprocket', 'Firing 1-3-2-4'],
    group,
    explode: [0, 0, 0],
    shellMaterials: [],
    anchor: [0, 0, 0.05],
  });
}

function rodGeo() {
  const L = DIM.rod;
  const parts = [];
  const web = new THREE.Shape();
  web.moveTo(-0.013, 0.028);
  web.lineTo(0.013, 0.028);
  web.lineTo(0.0085, L - 0.014);
  web.lineTo(-0.0085, L - 0.014);
  web.closePath();
  parts.push(extrudeCentered(web, 0.0065, 0.0008, 1));
  for (const s of [-1, 1]) {
    const rail = new THREE.Shape();
    rail.moveTo(s * 0.013, 0.028);
    rail.lineTo(s * 0.0085, L - 0.014);
    rail.lineTo(s * 0.0058, L - 0.014);
    rail.lineTo(s * 0.0098, 0.028);
    rail.closePath();
    parts.push(extrudeCentered(rail, 0.0155, 0.0008, 1));
  }
  parts.push(ringGeometry(0.0315, DIM.rodJournal / 2, 0.022, 0.0009));
  parts.push(xf(ringGeometry(0.017, DIM.pin / 2, 0.021, 0.0008), { p: [0, L, 0] }));
  for (const s of [-1, 1]) parts.push(xf(zCyl(0.0048, 0.0048, 0.029, 8), { p: [s * 0.0265, -0.017, 0] }));
  return merge(parts);
}

function pistonGeo() {
  const R = DIM.bore / 2;
  const h = DIM.compHeight;
  const profile = [
    [0, -0.033], [R - 0.005, -0.033], [R - 0.001, -0.027], [R, -0.019],
    [R, h - 0.006], [R - 0.0025, h - 0.001], [R - 0.008, h], [0, h],
  ];
  const lathe = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 40);
  const bosses = [];
  for (const s of [-1, 1]) bosses.push(xf(zCyl(0.0115, 0.0115, 0.012, 16), { p: [0, -0.004, s * 0.023] }));
  return merge([lathe, ...bosses]);
}

export function buildPistons(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const alu = m.machinedAluminum(0xc8cbc8);
  const ringMat = m.darkSteel(0x3f4447);
  const rodMat = m.forgedSteel(0x8b9093);
  const pinMat = m.chrome(0xb9bcb9);
  const pg = pistonGeo();
  const rg = rodGeo();
  const ringG = merge([0.017, 0.0118, 0.0066].map((y) => {
    const g = new THREE.CylinderGeometry(DIM.bore / 2 - 0.0006, DIM.bore / 2 - 0.0006, 0.0013, 36);
    g.translate(0, y, 0);
    return g;
  }));
  e.moving = e.moving ?? {};
  e.moving.pistons = [];
  e.moving.rods = [];
  for (const c of CYL) {
    const pg_ = new THREE.Group();
    pg_.rotation.z = -c.side * Math.PI / 2;
    const body = new THREE.Mesh(pg, alu);
    body.castShadow = true;
    const rings = new THREE.Mesh(ringG, ringMat);
    const pin = new THREE.Mesh(zCyl(DIM.pin / 2, DIM.pin / 2, 0.066, 18), pinMat);
    pg_.add(body, rings, pin);
    group.add(pg_);
    e.moving.pistons.push({ cyl: c, group: pg_ });

    const rg_ = new THREE.Group();
    const rod = new THREE.Mesh(rg, rodMat);
    rod.castShadow = true;
    rg_.add(rod);
    group.add(rg_);
    e.moving.rods.push({ cyl: c, group: rg_ });
  }
  e.registry.add('pistons', {
    name: 'Pistons & Connecting Rods',
    subtitle: 'FORGED · 130.4 MM RODS',
    description: 'Four forged pistons with a 30.7 mm compression height and 22 mm full-floating pins on 130.4 mm I-beam rods. Each opposed pair shares a crank station with pins 180 degrees apart, so the two pistons travel outboard together.',
    specs: ['99.5 mm pistons · 3-ring pack', '130.4 mm rod c-c (1.65 ratio)', '22 mm pins', '30.7 mm compression height'],
    group,
    explode: [0, 0, 0.20],
    shellMaterials: [],
    anchor: [0, 0.13, 0],
  });
}

export function buildFlywheel(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const rotor = new THREE.Group();
  group.add(rotor);
  e.flywheelRotor = rotor;
  const steel = m.forgedSteel(0x84898c);
  const gear = m.darkSteel(0x52575a);
  const face = m.machinedAluminum(0xb9bbb6);
  rotor.add(xf(new THREE.Mesh(zCyl(0.096, 0.096, 0.020, 44), steel), { p: [0, 0, 0.208] }));
  rotor.add(xf(new THREE.Mesh(zCyl(0.083, 0.083, 0.004, 44), face), { p: [0, 0, 0.220] }));
  const ring = new THREE.Mesh(gearGeometry(0.100, 0.017, 96, 0.004), gear);
  ring.position.z = 0.208;
  rotor.add(ring);
  const bolts = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU;
    bolts.push({ position: V(Math.cos(a) * 0.060, Math.sin(a) * 0.060, 0.222), quaternion: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2), scale: 1.1 });
  }
  rotor.add(boltField(bolts, gear));
  e.registry.add('flywheel', {
    name: 'Flywheel',
    subtitle: 'STEEL · 96-TOOTH RING GEAR',
    description: 'Steel flywheel and starter ring gear on the rear flange; it carries the dyno input face and turns at crank speed.',
    specs: ['Ø 200 mm', '96-tooth ring gear', '8 flange bolts'],
    group,
    explode: [0, 0, 0.28],
    shellMaterials: [],
    anchor: [0, 0, 0.21],
  });

  const cg = new THREE.Group();
  e.root.add(cg);
  const crot = new THREE.Group();
  cg.add(crot);
  e.couplingRotor = crot;
  const shaftMat = m.forgedSteel(0x9a9fa3);
  const flangeMat = m.standard(0x3d4346, { roughness: 0.45, metalness: 0.9 });
  crot.add(xf(new THREE.Mesh(zCyl(0.022, 0.022, 0.13, 24), shaftMat), { p: [0, 0, 0.29] }));
  crot.add(xf(new THREE.Mesh(zCyl(0.048, 0.048, 0.018, 32), flangeMat), { p: [0, 0, 0.355] }));
  const nb = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU;
    nb.push({ position: V(Math.cos(a) * 0.037, Math.sin(a) * 0.037, 0.366), quaternion: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2), scale: 1.1 });
  }
  crot.add(boltField(nb, m.darkSteel(0xa0a4a6)));
  e.registry.add('dyno-coupling', {
    name: 'Dyno Coupling',
    subtitle: 'SPLINED SHAFT · FLEX FLANGE',
    description: 'Six-bolt flex flange and splined stub that transmit crank torque to the dynamometer.',
    specs: ['Ø 44 mm stub', '6-bolt flange', 'Crank speed'],
    group: cg,
    explode: [0, 0, 0.38],
    shellMaterials: [],
    anchor: [0, 0, 0.35],
  });
}

export function poseBottom(e, a) {
  e.crankRotor.rotation.z = a;
  e.flywheelRotor.rotation.z = a;
  e.couplingRotor.rotation.z = a;
  for (let i = 0; i < CYL.length; i += 1) {
    const c = CYL[i];
    const k = pistonState(c, a);
    const p = e.moving.pistons[i].group;
    p.position.set(k.wrist.x, 0, c.z);
    const r = e.moving.rods[i].group;
    r.position.set(k.pin.x, k.pin.y, c.z);
    r.quaternion.setFromUnitVectors(UP, V(k.rod.x, k.rod.y, 0).normalize());
  }
}
