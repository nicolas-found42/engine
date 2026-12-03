import * as THREE from 'three';
import {
  addMesh, roundedBox, extrudeCentered, boltField, ringGeometry,
} from '../../kit/geometry.js';
import { DIM, CYL } from './config.js';
import { DEG, TAU, V, xf, merge, zCyl } from './util.js';

const Y = V(0, 1, 0);
const QXP = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -Math.PI / 2);
const QXN = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2);

/** Extrude a 2D shape along X (shape u -> -Z, shape v -> +Y). */
export function extrudeX(shape, depth, bevel = 0.002) {
  const g = extrudeCentered(shape, depth, bevel, 2);
  g.rotateY(Math.PI / 2);
  return g;
}

export function xCyl(r, len, seg = 32, open = false) {
  const g = zCyl(r, r, len, seg, open);
  g.rotateY(Math.PI / 2);
  return g;
}

function ringX(outer, inner, width) {
  const g = ringGeometry(outer, inner, width, 0.0008);
  g.rotateY(Math.PI / 2);
  return g;
}

function outline(points) {
  const s = new THREE.Shape();
  points.forEach(([u, v], i) => (i === 0 ? s.moveTo(u, v) : s.lineTo(u, v)));
  s.closePath();
  return s;
}

/** Dark cast crankcase, cam chest, sump and the four dyno adapter feet. */
export function buildCases(e) {
  const g = new THREE.Group();
  e.asm.add(g);
  const m = e.mats;
  const cast = m.wrinkle(0x24282a);
  cast.metalness = 0.52;
  cast.roughness = 0.72;
  const machined = m.castAluminum(0x8d9294);
  const dark = m.standard(0x191c1e, { roughness: 0.7, metalness: 0.6 });
  const bolt = m.forgedSteel(0xa9aeaf);
  const fin = m.castAluminum(0x363a3c);

  // main case: rounded billet around the single crank pin, extruded along X
  addMesh(g, extrudeX(outline([
    [-0.096, -0.062], [0.096, -0.062], [0.122, -0.018], [0.13, 0.032],
    [0.11, 0.094], [0.078, 0.113], [-0.078, 0.113], [-0.11, 0.094],
    [-0.13, 0.032], [-0.122, -0.018],
  ]), 0.194, 0.004), cast);
  // flywheel chambers
  for (const x of [-0.052, 0.052]) {
    addMesh(g, xCyl(0.088, 0.042, 44), cast, [x, -0.004, 0]);
    addMesh(g, xCyl(0.069, 0.0035, 44), machined, [x + Math.sign(x) * 0.023, -0.004, 0]);
  }
  // cam chest on the right (+X) and primary chaincase on the left (-X)
  addMesh(g, roundedBox(0.056, 0.148, 0.196, 0.014, 3), cast, [0.117, -0.035, 0]);
  addMesh(g, xCyl(0.094, 0.025, 44), cast, [-0.117, -0.012, 0]);
  addMesh(g, xCyl(0.082, 0.004, 44), machined, [-0.131, -0.012, 0]);
  // cam-support plate (inside the chest; revealed in cutaway)
  addMesh(g, xCyl(0.072, 0.007, 40), machined, [0.094, -0.037, 0]);

  // sump with cast cooling ribs and drain
  addMesh(g, extrudeX(outline([
    [-0.094, -0.058], [0.094, -0.058], [0.088, -0.104],
    [0.062, -0.126], [-0.062, -0.126], [-0.088, -0.104],
  ]), 0.182, 0.004), cast);
  const ribs = [];
  for (const y of [-0.076, -0.092, -0.108]) {
    ribs.push(xf(roundedBox(0.184, 0.004, 0.008, 0.0015, 1), { p: [0, y, 0.0] }));
  }
  for (const z of [-0.07, -0.035, 0, 0.035, 0.07]) {
    ribs.push(xf(roundedBox(0.18, 0.038, 0.004, 0.0015, 1), { p: [0, -0.095, z] }));
  }
  addMesh(g, merge(ribs), fin);
  addMesh(g, xCyl(0.009, 0.012, 6), bolt, [0.093, -0.113, 0.0]);

  // case seam bolts: both flywheel halves, cam plate and primary cover
  const bolts = [];
  for (const x of [-0.074, 0.074]) {
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * TAU;
      bolts.push({
        position: V(x, -0.004 + Math.cos(a) * 0.08, Math.sin(a) * 0.08),
        quaternion: x > 0 ? QXP : QXN, scale: 1.25,
      });
    }
  }
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * TAU;
    bolts.push({
      position: V(0.121, -0.035 + Math.cos(a) * 0.077, Math.sin(a) * 0.077),
      quaternion: QXP, scale: 1.1,
    });
  }
  g.add(boltField(bolts, bolt));

  // cylinder base pads / deck flanges (one per bank)
  for (const c of CYL) {
    const pad = xCyl(0.058, 0.016, 40);
    const q = new THREE.Quaternion().setFromUnitVectors(Y, V(0, Math.cos(DIM.bankAngle), c.sign * Math.sin(DIM.bankAngle)));
    const mesh = new THREE.Mesh(pad, machined);
    mesh.position.set(c.lane, Math.cos(DIM.bankAngle) * 0.118, c.sign * Math.sin(DIM.bankAngle) * 0.118);
    mesh.quaternion.copy(q);
    g.add(mesh);
  }

  e.caseMats = { cast, machined, dark, bolt, fin };
  e.registry.add('crankcase', {
    name: 'Crankcase & Cam Chest',
    subtitle: 'TWIN CAM 88 · CAST ALUMINIUM',
    description:
      'Dark wrinkle-finish crankcase with two flywheel chambers, the right-hand cam chest holding two chain-driven cams, and the left-hand primary chaincase. The finned wet sump hangs below the single shared crank pin.',
    specs: ['45 deg V-twin cases', 'Two cam chests, one per bank', 'Chain-driven 1/2-speed cams', 'Finned wet sump'],
    group: g,
    explode: [0, -0.11, 0],
    shellMaterials: [cast, machined, dark, fin, bolt],
    anchor: [0, -0.06, 0],
  });

  // Fabricated adapter brackets: engine root scale is 1.38, but the dyno pads
  // are at FIXED root coordinates x=+-0.228, z=+-0.08, y~-0.01.
  const bg = new THREE.Group();
  e.bracketRoot.add(bg);
  const bracketMat = m.darkSteel(0x40464a);
  const padMat = m.castAluminum(0x8a8e8c);
  const shapes = [];
  for (const sx of [-1, 1]) {
    const pts = [[0.098, 0.028], [0.152, -0.006], [0.238, -0.012], [0.238, -0.062], [0.158, -0.053], [0.096, -0.012]];
    const list = sx > 0 ? pts : pts.map(([x, y]) => [-x, y]).reverse();
    shapes.push(xf(extrudeX(outline(list), 0.048, 0.003), { p: [0, 0, 0] }));
    for (const z of [-0.08, 0.08]) {
      shapes.push(xf(roundedBox(0.11, 0.012, 0.072, 0.004, 2), { p: [sx * 0.196, -0.013, z] }));
    }
  }
  addMesh(bg, merge(shapes), bracketMat);
  const studs = [];
  for (const sx of [-1, 1]) for (const z of [-0.08, 0.08]) {
    studs.push({ position: V(sx * 0.228, -0.012, z), quaternion: QXN, scale: 2.4 });
  }
  bg.add(boltField(studs, bolt));
  e.registry.add('mount-adapters', {
    name: 'Dyno Adapter Brackets',
    subtitle: 'FABRICATED STEEL · 4-POINT',
    description:
      'Four fabricated steel adapter arms interface the motorcycle engine mounts to the dyno stand pads. They keep the engine at presentation scale without stretching real engine geometry.',
    specs: ['4 mount points', 'Pads x=+-228 mm, z=+-80 mm', 'Bolted rubber-isolated feet'],
    group: bg,
    explode: [0, -0.13, 0],
    shellMaterials: [bracketMat, padMat],
    anchor: [0.2, -0.02, 0],
  });
}

/** Single throw, two flywheels, one long crank pin, plus the dyno output stub. */
export function buildCrank(e) {
  const holder = new THREE.Group();
  e.asm.add(holder);
  const rotor = new THREE.Group();
  holder.add(rotor);
  const fly = new THREE.Group();
  holder.add(fly);
  const steel = e.mats.forgedSteel(0x777c80);
  const polished = e.mats.forgedSteel(0xb1b4b5);
  const dark = e.mats.darkSteel(0x4b5054);

  // flywheel discs and knife-edge counterweights opposite the pin
  for (const x of [-0.055, 0.055]) {
    fly.add(xf0(new THREE.Mesh(xCyl(0.083, 0.016, 48), steel), [x, 0, 0]));
    const cw = new THREE.Shape();
    const a0 = Math.PI * 0.58;
    cw.absarc(0, 0, 0.084, a0, a0 + Math.PI * 0.84, false);
    cw.lineTo(0, 0);
    cw.closePath();
    const cwg = extrudeX(cw, 0.012, 0.0015);
    cwg.rotateX(DIM.bankAngle); // counterweight opposite the +22.5 deg pin
    cwg.translate(x, 0, 0);
    fly.add(new THREE.Mesh(cwg, dark));
  }
  // main shaft, one pin, and marker objects for live scene-graph measurement
  const shaft = xCyl(0.0175, 0.35, 28);
  rotor.add(xf0(new THREE.Mesh(shaft, polished), [0, 0, 0]));
  const py = DIM.crankR * Math.cos(DIM.bankAngle);
  const pz = DIM.crankR * Math.sin(DIM.bankAngle);
  rotor.add(xf0(new THREE.Mesh(xCyl(DIM.pinRadius, 0.075, 28), polished), [0, py, pz]));
  rotor.add(xf0(new THREE.Mesh(xCyl(0.021, 0.007, 24), steel), [-0.038, py, pz]));
  rotor.add(xf0(new THREE.Mesh(xCyl(0.021, 0.007, 24), steel), [0.038, py, pz]));
  e.pinMarkers = CYL.map((c) => {
    const o = new THREE.Object3D();
    o.position.set(c.lane, py, pz);
    rotor.add(o);
    return o;
  });
  // output flange on the dyno side
  rotor.add(xf0(new THREE.Mesh(xCyl(0.045, 0.014, 36), dark), [-0.179, 0, 0]));
  rotor.add(xf0(new THREE.Mesh(xCyl(0.025, 0.07, 24), polished), [-0.21, 0, 0]));
  const ob = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU;
    ob.push({ position: V(-0.188, Math.cos(a) * 0.034, Math.sin(a) * 0.034), quaternion: QXN, scale: 1.15 });
  }
  rotor.add(boltField(ob, polished));

  e.crankRotor = rotor;
  e.flywheelRotor = fly;
  e.crankHolder = holder;
  e.registry.add('crankshaft', {
    name: 'Crankshaft & Flywheels',
    subtitle: 'ONE PIN · KNIFE-AND-FORK',
    description:
      'Pressed-together crank with two heavy flywheels and ONE 50.8 mm throw: both rods run on the same roller-bearing pin, each in its own axial lane. A single pin is what produces the characteristic 315/405 deg V-twin cadence.',
    specs: ['101.6 mm stroke · 50.8 mm throw', 'Single shared crank pin', 'Knife-and-fork rods', 'Half-speed cam drive'],
    group: holder,
    explode: [0, 0, 0],
    shellMaterials: [],
    anchor: [0, 0, 0],
  });
}

function rodGeometry(cyl) {
  const L = DIM.rod;
  const parts = [];
  // I-beam in the bank plane, extruded across X
  const beam = outline([
    [-0.009, 0.024], [0.009, 0.024], [0.006, L - 0.018], [-0.006, L - 0.018],
  ]);
  parts.push(extrudeX(beam, 0.010, 0.001));
  for (const s of [-1, 1]) {
    const rail = outline([
      [s * 0.009, 0.024], [s * 0.006, L - 0.018], [s * 0.0035, L - 0.018], [s * 0.0062, 0.024],
    ]);
    parts.push(extrudeX(rail, 0.019, 0.0008));
  }
  // blade rod: one central big-end ring. fork rod: two side cheeks on the SAME pin.
  if (cyl.number === 1) {
    for (const dx of [-0.012, 0.012]) parts.push(xf(ringX(0.028, DIM.pinRadius + 0.001, 0.006), { p: [dx, 0, 0] }));
    parts.push(xf(xCyl(0.022, 0.03, 20), { p: [0, 0, 0] }));
  } else {
    parts.push(xf(ringX(0.028, DIM.pinRadius + 0.001, 0.014), { p: [0, 0, 0] }));
  }
  parts.push(xf(ringX(0.014, 0.0075, 0.019), { p: [0, L, 0] }));
  return merge(parts);
}

function pistonGeometry() {
  const R = DIM.linerR - 0.0007;
  const h = DIM.compHeight;
  const profile = [
    [0, -0.036], [R * 0.88, -0.036], [R, -0.026], [R, h - 0.006],
    [R * 0.97, h], [R * 0.73, h + 0.0018], [0, h + 0.0018],
  ];
  const lathe = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 40);
  const rings = [];
  for (const y of [h - 0.009, h - 0.0145, h - 0.020]) {
    const ring = new THREE.CylinderGeometry(R + 0.0004, R + 0.0004, 0.0012, 40);
    ring.translate(0, y, 0);
    rings.push(ring);
  }
  // wrist-pin bosses
  for (const x of [-0.019, 0.019]) {
    const boss = xCyl(0.011, 0.014, 20);
    boss.translate(x, 0, 0);
    rings.push(boss);
  }
  return { body: lathe, trim: merge(rings) };
}

export function buildPistons(e) {
  const holder = new THREE.Group();
  e.asm.add(holder);
  const alu = e.mats.machinedAluminum(0xc2c5c2);
  const ringMat = e.mats.darkSteel(0x3b4044);
  const rodMat = e.mats.forgedSteel(0x868b8e);
  const pinMat = e.mats.forgedSteel(0xb5b8b9);
  const geo = pistonGeometry();
  e.moving = { pistons: [], rods: [] };
  for (const c of CYL) {
    const pg = new THREE.Group();
    const piston = new THREE.Mesh(geo.body, alu);
    piston.castShadow = true;
    pg.add(piston, new THREE.Mesh(geo.trim, ringMat));
    pg.add(xf0(new THREE.Mesh(xCyl(0.0075, 0.05, 18), pinMat), [0, 0, 0]));
    holder.add(pg);
    e.moving.pistons.push({ cyl: c, group: pg });

    const rg = new THREE.Group();
    const rod = new THREE.Mesh(rodGeometry(c), rodMat);
    rod.castShadow = true;
    rg.add(rod);
    holder.add(rg);
    e.moving.rods.push({ cyl: c, group: rg });
  }
  e.movingHolder = holder;
  e.registry.add('pistons-rods', {
    name: 'Pistons & Knife-and-Fork Rods',
    subtitle: '95.25 mm · 194.74 mm RODS',
    description:
      'Two 95.25 mm pistons with 22 mm wrist pins on 194.74 mm connecting rods. The rear rod is forked and the front rod is a blade: both big ends share the single crank pin but occupy different axial lanes.',
    specs: ['95.25 mm bore · 723.96 cc/cyl', '194.74 mm rod c-c', 'One common crank pin', '12 mm crown height (approx.)'],
    group: holder,
    explode: [0, 0.13, 0],
    shellMaterials: [],
    anchor: [0, 0.12, 0],
  });
}

function xf0(mesh, p) {
  mesh.position.set(p[0], p[1], p[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function poseBottom(e, a) {
  // Imported here to avoid a circular dependency on Engine.js.
  const { slider } = e.kin;
  e.crankRotor.rotation.x = a;
  e.flywheelRotor.rotation.x = a;
  for (let i = 0; i < CYL.length; i += 1) {
    const c = CYL[i];
    const k = slider(c, a);
    const pg = e.moving.pistons[i].group;
    pg.position.set(k.wrist.x, k.wrist.y, k.wrist.z);
    pg.quaternion.setFromUnitVectors(Y, V(k.axis.x, k.axis.y, k.axis.z));
    const rg = e.moving.rods[i].group;
    rg.position.set(k.pin.x, k.pin.y, k.pin.z);
    rg.quaternion.setFromUnitVectors(Y, V(k.dir.x, k.dir.y, k.dir.z));
  }
}