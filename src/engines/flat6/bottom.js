import * as THREE from 'three';
import {
  addMesh, roundedBox, extrudeCentered, boltField, gearGeometry, ringGeometry,
} from '../../kit/geometry.js';
import { DIM, CYL, pinXY, slider } from './config.js';
import { DEG, TAU, V, xf, merge, zCyl, xCyl } from './util.js';

const UPQ = (ang, axis = 'x') => new THREE.Quaternion().setFromAxisAngle(
  axis === 'x' ? V(1, 0, 0) : axis === 'z' ? V(0, 0, 1) : V(0, 1, 0), ang,
);

/** Central dry-sump crankcase: a cast spine with the two bank flanges and dyno pads. */
export function buildCase(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const cast = m.castAluminum(0x969a97);
  const machined = m.machinedAluminum(0xb5b8b4);
  const dark = m.darkSteel(0x63686a);
  const bolt = m.forgedSteel(0x9fa3a4);
  const liner = m.liner();

  // Case barrel, extruded along Z with the crank axis through the origin.
  const s = new THREE.Shape();
  [[-0.086, -0.055], [-0.091, 0.012], [-0.081, 0.055], [-0.058, 0.077],
    [0.058, 0.077], [0.081, 0.055], [0.091, 0.012], [0.086, -0.055],
    [0.061, -0.071], [-0.061, -0.071]]
    .forEach(([x, y], i) => (i === 0 ? s.moveTo(x, y) : s.lineTo(x, y)));
  s.closePath();
  addMesh(group, extrudeCentered(s, 0.402, 0.004, 2), cast, [0, 0, 0]);

  // Crankcase parting line: through-bolt flange at the crank centreline (8 mains).
  addMesh(group, roundedBox(0.205, 0.009, 0.408, 0.002, 2), machined, [0, -0.002, 0]);
  const through = [];
  const MAIN_Z = [-0.178, -0.145, -0.112, -0.045, 0.045, 0.112, 0.145, 0.178];
  for (const z of MAIN_Z) {
    for (const x of [-0.096, 0.096]) {
      through.push({ position: V(x, -0.002, z), quaternion: UPQ(-Math.PI / 2, 'z'), scale: 1.35 });
    }
  }
  group.add(boltField(through, bolt));

  // Bearing bulkhead ribs on the flanks + cast-in reinforcing belts.
  const ribs = [];
  for (const sx of [-1, 1]) {
    for (const z of MAIN_Z) {
      ribs.push(xf(roundedBox(0.013, 0.116, 0.011, 0.002, 2), { p: [sx * 0.0905, 0.004, z] }));
      ribs.push(xf(roundedBox(0.009, 0.05, 0.009, 0.002, 2), { p: [sx * 0.086, 0.060, z] }));
    }
    ribs.push(xf(roundedBox(0.007, 0.009, 0.386, 0.002, 2), { p: [sx * 0.09, 0.043, 0] }));
  }
  addMesh(group, merge(ribs), cast, [0, 0, 0]);

  // Cylinder-barrel mounting register faces on both sides (bank flanges).
  const flanges = [];
  for (const sx of [-1, 1]) {
    flanges.push(xf(roundedBox(0.010, 0.116, 0.366, 0.003, 2), { p: [sx * 0.078, 0, 0] }));
    for (const c of CYL.filter((cc) => cc.sign === sx)) {
      const ring = ringGeometry(0.058, 0.049, 0.006, 0.001);
      ring.rotateY(Math.PI / 2);
      ring.translate(sx * 0.083, 0, c.z);
      flanges.push(ring);
      for (const a of [0, 90, 180, 270]) {
        const r = a * DEG;
        flanges.push(xf(zCyl(0.0045, 0.0045, 0.009, 10), {
          p: [sx * 0.085, Math.sin(r) * 0.053, c.z + Math.cos(r) * 0.053], r: [0, Math.PI / 2, 0],
        }));
      }
    }
  }
  addMesh(group, merge(flanges), machined, [0, 0, 0]);

  // Nikasil/Alusil liners stay faintly visible through the ghosted barrels in cutaway.
  for (const c of CYL) {
    const l = new THREE.Mesh(xCyl(0.0502, 0.0502, 0.118, 40, true), liner);
    l.position.set(c.sign * 0.139, 0, c.z);
    group.add(l);
  }

  // Engine-mount arms: run below the barrels at z=+/-0.04, then out to the four
  // dyno pads at x=+/-0.228, z=+/-0.08, y ~ -0.01 (world y ~1.025).
  const arms = [];
  for (const sx of [-1, 1]) {
    for (const z of [-0.04, 0.04]) {
      const sh = new THREE.Shape();
      const pts = [[0.07, -0.05], [0.14, -0.082], [0.228, -0.082], [0.25, -0.05],
        [0.25, -0.014], [0.205, -0.014], [0.14, -0.042], [0.07, -0.018]];
      const L = sx > 0 ? pts : pts.map(([x, y]) => [-x, y]).reverse();
      L.forEach(([x, y], i) => (i === 0 ? sh.moveTo(x, y) : sh.lineTo(x, y)));
      sh.closePath();
      const g = extrudeCentered(sh, 0.022, 0.002, 2);
      g.translate(0, 0, z);
      arms.push(g);
      // cross member carrying the pad at z=+/-0.08
      arms.push(xf(roundedBox(0.05, 0.016, 0.084, 0.003, 2), { p: [sx * 0.228, -0.02, z + (z > 0 ? 0.04 : -0.04)] }));
      // gussets on the arm
      for (const dz of [-0.012, 0.012]) {
        const gs = new THREE.Shape();
        const gp = [[0.105, -0.054], [0.19, -0.077], [0.19, -0.061], [0.105, -0.038]];
        const gl = sx > 0 ? gp : gp.map(([x, y]) => [-x, y]).reverse();
        gl.forEach(([x, y], i) => (i === 0 ? gs.moveTo(x, y) : gs.lineTo(x, y)));
        gs.closePath();
        const gg = extrudeCentered(gs, 0.005, 0.001, 1);
        gg.translate(0, 0, z + dz);
        arms.push(gg);
      }
    }
  }
  addMesh(group, merge(arms), cast, [0, 0, 0]);
  const studs = [];
  for (const sx of [-1, 1]) for (const z of [-0.08, 0.08]) {
    studs.push({ position: V(sx * 0.228, -0.012, z), scale: 2.3 });
  }
  group.add(boltField(studs, bolt));

  // Elastomer isolators bridge the arms down to the dyno cradle pucks.
  const bushes = [];
  for (const sx of [-1, 1]) for (const z of [-0.08, 0.08]) {
    bushes.push(xf(new THREE.CylinderGeometry(0.026, 0.028, 0.045, 20), { p: [sx * 0.228, -0.036, z] }));
  }
  addMesh(group, merge(bushes), m.rubber(0x191b1c), [0, 0, 0]);

  // Front (fan/accessory) and rear (flywheel) case faces.
  addMesh(group, xf(zCyl(0.052, 0.052, 0.014, 40), { p: [0, 0, -0.205] }), machined, [0, 0, 0]);
  addMesh(group, xf(zCyl(0.054, 0.054, 0.016, 40), { p: [0, 0, 0.207] }), machined, [0, 0, 0]);
  const rearBolts = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU;
    rearBolts.push({ position: V(Math.cos(a) * 0.068, Math.sin(a) * 0.068, 0.216), quaternion: UPQ(Math.PI / 2), scale: 1.1 });
  }
  group.add(boltField(rearBolts, bolt));

  // Oil filler / breather neck on the top of the case (993 dry-sump).
  addMesh(group, xf(zCyl(0.014, 0.014, 0.035, 20), { p: [0.045, 0.09, -0.15] }), cast, [0, 0, 0]);
  const cap = new THREE.Mesh(zCyl(0.02, 0.02, 0.012, 28), m.plastic(0x151718, 0.5));
  cap.position.set(0.045, 0.112, -0.15);
  group.add(cap);

  e.registry.add('crankcase', {
    name: 'Crankcase',
    subtitle: 'M64 · 8-MAIN CAST ALUMINIUM',
    description:
      'Stiffened dry-sump crankcase of the 993 M64: eight main bearings, a through-bolted parting line, register faces for the two horizontally opposed three-cylinder banks and fabricated arms landing on the dyno pads. Bore pitch is modelled at 96 mm.',
    specs: ['8 main bearings', 'Dry sump · 11.5 L system', '100 × 76.4 mm · 3,600 cc', '232 kg complete engine'],
    group,
    explode: [0, 0, 0],
    shellMaterials: [cast, machined, dark, bolt],
    anchor: [0.09, 0.04, 0],
  });
}

/** Shallow finned dry-sump pan (the tank is remote on the 993). */
export function buildSump(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const cast = m.castAluminum(0x999d99);
  const lower = m.standard(0x7d8280, { roughness: 0.56, metalness: 0.78 });
  const bolt = m.darkSteel(0x8e9293);
  const plug = m.chrome(0x9a9e9c);

  const s = new THREE.Shape();
  [[-0.09, -0.068], [0.09, -0.068], [0.096, -0.105], [0.078, -0.121],
    [-0.078, -0.121], [-0.096, -0.105]]
    .forEach(([x, y], i) => (i === 0 ? s.moveTo(x, y) : s.lineTo(x, y)));
  s.closePath();
  addMesh(group, extrudeCentered(s, 0.388, 0.003, 2), cast, [0, 0, 0]);
  const ls = new THREE.Shape();
  [[-0.078, -0.121], [0.078, -0.121], [0.064, -0.156], [-0.064, -0.156]]
    .forEach(([x, y], i) => (i === 0 ? ls.moveTo(x, y) : ls.lineTo(x, y)));
  ls.closePath();
  addMesh(group, extrudeCentered(ls, 0.33, 0.003, 2), lower, [0, 0, 0]);

  // Cast cooling/stiffening fins along the shallow sump.
  const fins = [];
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 10; i += 1) {
      fins.push(xf(roundedBox(0.011, 0.036, 0.010, 0.002, 2), { p: [sx * 0.091, -0.093, -0.18 + i * 0.04] }));
    }
    fins.push(xf(roundedBox(0.006, 0.008, 0.376, 0.002, 2), { p: [sx * 0.09, -0.108, 0] }));
  }
  addMesh(group, merge(fins), cast, [0, 0, 0]);
  addMesh(group, xf(zCyl(0.011, 0.011, 0.014, 6), { p: [0, -0.158, 0.12], r: [Math.PI / 2, 0, 0] }), plug, [0, 0, 0]);

  const bolts = [];
  for (let i = 0; i < 13; i += 1) {
    const z = -0.188 + i * 0.0313;
    for (const sx of [-1, 1]) bolts.push({ position: V(sx * 0.088, -0.069, z), quaternion: UPQ(Math.PI), scale: 1.25 });
  }
  group.add(boltField(bolts, bolt));

  e.registry.add('dry-sump', {
    name: 'Dry-Sump Pan',
    subtitle: 'SHALLOW FINNED ALUMINIUM',
    description:
      'The 993 is dry-sumped: this shallow ribbed pan scavenges oil to a separate tank in the rear fender. Cast fins stiffen the pan and help reject heat; the drain plug sits at the lowest point.',
    specs: ['Shallow finned pan', 'Remote 11.5 L oil tank', 'Two oil filters', 'M12 drain plug'],
    group,
    explode: [0, -0.24, 0],
    shellMaterials: [cast, lower, bolt, plug],
    anchor: [0, -0.12, 0],
  });
}

function webGeo() {
  const R = 0.068;
  const s = new THREE.Shape();
  const a0 = 208 * DEG;
  s.moveTo(Math.cos(a0) * R, Math.sin(a0) * R);
  s.absarc(0, 0, R, a0, 332 * DEG, false);
  s.lineTo(0.026, 0);
  s.absarc(0, 0, 0.028, 0, Math.PI, false);
  s.lineTo(-0.026, 0);
  s.closePath();
  return extrudeCentered(s, 0.013, 0.0012, 1, 24);
}

/** Six separate boxer pins: opposed pins are 180 deg apart but share outward phase. */
export function buildCrank(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const inner = new THREE.Group();
  group.add(inner);
  e.crankRotor = inner;
  const steel = m.forgedSteel(0x73787c);
  const polished = m.forgedSteel(0xb4b8ba);

  const web = webGeo();
  const forged = [];
  const journals = [];
  for (const c of CYL) {
    for (const dz of [-0.017, 0.017]) {
      const w = web.clone();
      w.rotateZ(c.pinPhase);
      w.translate(0, 0, c.z + dz);
      forged.push(w);
    }
    const t = c.pinPhase;
    const pin = zCyl(DIM.rodJournal / 2, DIM.rodJournal / 2, 0.0196, 28);
    pin.translate(Math.cos(t) * DIM.crankR, Math.sin(t) * DIM.crankR, c.z);
    journals.push(pin);
  }
  // Eight main journals (factory specification), between/outside the throws.
  for (const z of [-0.178, -0.145, -0.112, -0.045, 0.045, 0.112, 0.145, 0.178]) {
    journals.push(xf(zCyl(0.031, 0.031, z === -0.045 || z === 0.045 ? 0.035 : 0.024, 28), { p: [0, 0, z] }));
  }
  // Fan-belt snout, cam-drive sprocket land and rear flywheel flange.
  forged.push(xf(zCyl(0.021, 0.021, 0.09, 24), { p: [0, 0, -0.245] }));
  forged.push(xf(zCyl(0.023, 0.023, 0.014, 24), { p: [0, 0, -0.203] }));
  forged.push(xf(zCyl(0.052, 0.052, 0.016, 36), { p: [0, 0, 0.222] }));
  forged.push(xf(zCyl(0.027, 0.027, 0.022, 24), { p: [0, 0, 0.239] }));
  const f1 = new THREE.Mesh(merge(forged), steel);
  const f2 = new THREE.Mesh(merge(journals), polished);
  f1.castShadow = f2.castShadow = true;
  inner.add(f1, f2);

  const fb = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU;
    fb.push({ position: V(Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0.232), quaternion: UPQ(Math.PI / 2), scale: 1.05 });
  }
  inner.add(boltField(fb, polished));

  e.registry.add('crankshaft', {
    name: 'Crankshaft',
    subtitle: 'FORGED · 8 MAINS · 6 BOXER PINS',
    description:
      'Forged eight-main crankshaft with six separate rod journals: each opposed pair uses pins 180 deg apart so the boxer pistons reach outward TDC together. Pair phases 0/120/240 deg give an even 120 deg firing interval in the order 1-6-2-4-3-5.',
    specs: ['76.4 mm stroke · 58 mm pins', '8 main bearings', 'Pairs (1,4)/(2,5)/(3,6)', 'Firing 1-6-2-4-3-5'],
    group,
    explode: [0, 0, -0.16],
    shellMaterials: [],
    anchor: [0, 0, 0],
  });
}

function pistonGeo() {
  const R = DIM.bore / 2 - 0.0007;
  const H = DIM.compHeight;
  const profile = [
    [0, -0.034], [R * 0.9, -0.034], [R, -0.029], [R, H - 0.008],
    [R * 0.985, H - 0.002], [R * 0.93, H], [0, H],
  ];
  const lathe = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 40);
  const bosses = [];
  for (const sz of [-1, 1]) bosses.push(xf(zCyl(0.014, 0.014, 0.010, 16), { p: [0, 0, sz * 0.024] }));
  return merge([lathe, ...bosses]);
}

function rodGeo() {
  const L = DIM.rod;
  const parts = [];
  const web = new THREE.Shape();
  web.moveTo(-0.011, 0.031);
  web.lineTo(0.011, 0.031);
  web.lineTo(0.008, L - 0.016);
  web.lineTo(-0.008, L - 0.016);
  web.closePath();
  parts.push(extrudeCentered(web, 0.006, 0.0008, 1));
  for (const sx of [-1, 1]) {
    const rail = new THREE.Shape();
    rail.moveTo(sx * 0.011, 0.031);
    rail.lineTo(sx * 0.008, L - 0.016);
    rail.lineTo(sx * 0.005, L - 0.016);
    rail.lineTo(sx * 0.0095, 0.031);
    rail.closePath();
    parts.push(extrudeCentered(rail, 0.0155, 0.0008, 1));
  }
  parts.push(ringGeometry(0.0335, DIM.rodJournal / 2, 0.0196, 0.0008));
  parts.push(xf(ringGeometry(0.0165, DIM.pin / 2, 0.0196, 0.0008), { p: [0, L, 0] }));
  for (const sx of [-1, 1]) {
    parts.push(xf(zCyl(0.005, 0.005, 0.026, 8), { p: [sx * 0.028, -0.017, 0] }));
  }
  return merge(parts);
}

export function buildPistons(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const inner = new THREE.Group();
  group.add(inner);
  const alu = m.machinedAluminum(0xcbd0cc);
  const steel = m.forgedSteel(0x9fa4a6);
  const rodSteel = m.forgedSteel(0x84898d);
  const ringMat = m.darkSteel(0x3b4043);
  const pg = pistonGeo();
  const rg = rodGeo();
  const ringG = merge([0.026, 0.020, 0.013].map((y) => {
    const g = new THREE.CylinderGeometry(DIM.bore / 2 - 0.0003, DIM.bore / 2 - 0.0003, 0.0013, 36);
    g.translate(0, y, 0);
    return g;
  }));
  e.moving = e.moving ?? { pistons: [], rods: [] };
  for (const c of CYL) {
    const pg_ = new THREE.Group();
    const piston = new THREE.Mesh(pg, alu);
    piston.castShadow = true;
    const rings = new THREE.Mesh(ringG, ringMat);
    const pin = new THREE.Mesh(zCyl(DIM.pin / 2, DIM.pin / 2, 0.062, 18), steel);
    pg_.add(piston, rings, pin);
    inner.add(pg_);
    e.moving.pistons.push({ cyl: c, group: pg_ });

    const rg_ = new THREE.Group();
    const rod = new THREE.Mesh(rg, rodSteel);
    rod.castShadow = true;
    rg_.add(rod);
    inner.add(rg_);
    e.moving.rods.push({ cyl: c, group: rg_ });
  }
  e.registry.add('pistons', {
    name: 'Pistons & Connecting Rods',
    subtitle: '6 × 100 MM · 127 MM RODS',
    description:
      'Six forged pistons with 23 mm floating pins on 127 mm steel I-beam rods (rod/stroke 1.66). Each piston runs in a Nikasil/Alusil bore; opposed pistons move out and in together on their own crank pins.',
    specs: ['100 mm bore · 11.3:1 CR', '127 mm rods · 23 mm pins', '6 pistons / 6 rods', 'Opposed pairs in phase'],
    group,
    explode: [0, 0.26, 0],
    shellMaterials: [],
    anchor: [0, 0.08, 0],
  });
}

function xf0(mesh, p) {
  mesh.position.set(p[0], p[1], p[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildFlywheel(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const rotor = new THREE.Group();
  group.add(rotor);
  e.flywheelRotor = rotor;
  const fw = m.forgedSteel(0x7c8185);
  const ring = m.darkSteel(0x555b5f);
  const hub = m.forgedSteel(0xa6aaac);
  const bolt = m.darkSteel(0x929697);

  rotor.add(xf0(new THREE.Mesh(zCyl(0.105, 0.105, 0.022, 48), fw), [0, 0, 0.259]));
  rotor.add(xf0(new THREE.Mesh(gearGeometry(0.1055, 0.013, 112, 0.0042), ring), [0, 0, 0.246]));
  rotor.add(xf0(new THREE.Mesh(zCyl(0.046, 0.046, 0.014, 32), hub), [0, 0, 0.244]));
  const cb = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU + 0.2;
    cb.push({ position: V(Math.cos(a) * 0.041, Math.sin(a) * 0.041, 0.273), quaternion: UPQ(Math.PI / 2), scale: 1.15 });
  }
  rotor.add(boltField(cb, bolt));
  e.registry.add('flywheel', {
    name: 'Flywheel & Ring Gear',
    subtitle: 'STEEL · SINGLE-MASS',
    description:
      'Steel flywheel with a 112-tooth starter ring gear, bolted to the rear flange of the crank. It turns at crank speed and carries the dyno coupling stub on its face.',
    specs: ['Ø 210 mm', '112-tooth ring gear', '8 flange bolts', 'Crank speed'],
    group,
    explode: [0, 0, 0.22],
    shellMaterials: [],
    anchor: [0, 0, 0.27],
  });

  const cg = new THREE.Group();
  e.root.add(cg);
  const crot = new THREE.Group();
  cg.add(crot);
  e.couplingRotor = crot;
  const shaft = m.forgedSteel(0x9aa0a3);
  const flange = m.standard(0x3d4346, { roughness: 0.45, metalness: 0.9 });
  crot.add(xf0(new THREE.Mesh(zCyl(0.024, 0.024, 0.15, 24), shaft), [0, 0, 0.34]));
  crot.add(xf0(new THREE.Mesh(zCyl(0.052, 0.052, 0.02, 36), flange), [0, 0, 0.405]));
  crot.add(xf0(new THREE.Mesh(zCyl(0.034, 0.034, 0.022, 28), flange), [0, 0, 0.385]));
  const nb = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU;
    nb.push({ position: V(Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0.415), quaternion: UPQ(Math.PI / 2), scale: 1.1 });
  }
  crot.add(boltField(nb, bolt));
  e.registry.add('dyno-coupling', {
    name: 'Dyno Coupling',
    subtitle: 'SPLINED STUB · FLEX FLANGE',
    description: 'Splined drive stub and six-bolt flex flange that connect the flywheel face to the dynamometer.',
    specs: ['Ø 48 mm stub', '6-bolt flange', 'Crank speed'],
    group: cg,
    explode: [0, 0, 0.3],
    shellMaterials: [],
    anchor: [0, 0, 0.38],
  });
}

/** Pose every bottom-end part from the LIVE crank angle. */
export function poseBottom(e, a) {
  e.crankRotor.rotation.z = a;
  e.flywheelRotor.rotation.z = a;
  e.couplingRotor.rotation.z = a;
  for (let i = 0; i < CYL.length; i += 1) {
    const c = CYL[i];
    const { pin, wrist } = slider(c, a);
    const dx = wrist.x - pin.x;
    const dy = wrist.y - pin.y;
    const pist = e.moving.pistons[i].group;
    pist.position.set(wrist.x, wrist.y, c.z);
    pist.rotation.set(0, 0, c.sign > 0 ? -Math.PI / 2 : Math.PI / 2);
    const rod = e.moving.rods[i].group;
    rod.position.set(pin.x, pin.y, c.z);
    rod.rotation.set(0, 0, Math.atan2(-dx, dy));
  }
}

/** Expected crank-pin world point, for the mechanism check (geometry-local). */
export function crankPinLocal(c) {
  return V(Math.cos(c.pinPhase) * DIM.crankR, Math.sin(c.pinPhase) * DIM.crankR, c.z);
}

export { pinXY };
