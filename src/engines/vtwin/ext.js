import * as THREE from 'three';
import {
  addMesh, roundedBox, extrudeCentered, boltField, makeHose, ringGeometry,
} from '../../kit/geometry.js';
import { DIM, CYL, TAU } from './config.js';
import { V, xf, merge, zCyl, basisQuat } from './util.js';
import { xCyl } from './bottom.js';
import { airCleanerBadge, twinCamPlate } from './labels.js';

const Y = V(0, 1, 0);
const QXP = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -Math.PI / 2);

function tube(points, radius = 0.016, seg = 64, rad = 14) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.5), seg, radius, rad, false);
}

function cylBetween(a, b, r, seg = 14) {
  const d = b.clone().sub(a);
  const g = new THREE.CylinderGeometry(r, r, d.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d.clone().normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
}

function hoseClamp(p, dir, r, mat, parent) {
  const t = new THREE.Mesh(new THREE.TorusGeometry(r * 1.08, r * 0.13, 6, 20), mat);
  t.position.copy(p);
  t.quaternion.setFromUnitVectors(V(0, 0, 1), dir.clone().normalize());
  t.castShadow = true;
  parent.add(t);
}

/** EFI throttle body in the V, two short runners, and the oval TWIN CAM 88 cover. */
export function buildIntake(e) {
  const g = new THREE.Group();
  e.asm.add(g);
  const m = e.mats;
  const cast = m.castAluminum(0x929796);
  const chrome = m.chrome(0xe3e5e1);
  const rubber = m.rubber(0x121416);
  const bolt = m.forgedSteel(0xb9bcbb);
  const dark = m.plastic(0x181b1d, 0.5);
  const badgeTex = airCleanerBadge();
  const badgeMat = m.standard(0xffffff, {
    roughness: 0.3, metalness: 0.7, map: badgeTex, transparent: true,
    side: THREE.DoubleSide, depthWrite: false,
  });

  // throttle body: bore along X in the V, with a visible butterfly shaft
  addMesh(g, xCyl(0.036, 0.05, 40), cast, [0.055, 0.305, 0]);
  addMesh(g, xCyl(0.043, 0.008, 40), cast, [0.046, 0.305, 0]);
  addMesh(g, xCyl(0.032, 0.004, 40), dark, [0.082, 0.305, 0]);
  const butterfly = new THREE.Mesh(roundedBox(0.002, 0.056, 0.055, 0.001, 1), chrome);
  butterfly.position.set(0.081, 0.305, 0);
  butterfly.rotation.z = 0.35;
  g.add(butterfly);
  addMesh(g, xCyl(0.037, 0.006, 40), chrome, [0.087, 0.305, 0]);

  // two short cast intake runners into the inner faces of the heads
  const runners = [];
  for (const c of CYL) {
    const start = V(0.03, 0.307, c.sign * 0.018);
    const end = V(c.lane + 0.004, 0.303 * Math.cos(DIM.bankAngle), c.sign * (0.303 * Math.sin(DIM.bankAngle) + 0.028));
    runners.push(tube([start, V(0.02, 0.312, c.sign * 0.046), V(c.lane + 0.004, 0.31, c.sign * 0.07), end], 0.017, 48, 16));
    const flange = xCyl(0.024, 0.008, 24);
    flange.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, end.clone().sub(start).normalize()));
    flange.translate(...end.toArray());
    runners.push(flange);
  }
  addMesh(g, merge(runners), cast);

  // oval chrome air-cleaner cover on the right (+X) face of the throttle body
  const ac = new THREE.Mesh(xCyl(0.09, 0.014, 56), chrome);
  ac.position.set(0.12, 0.305, 0);
  ac.scale.set(1, 0.78, 1.18);
  ac.castShadow = true;
  g.add(ac);
  const rim = new THREE.Mesh(xCyl(0.094, 0.007, 56), cast);
  rim.position.set(0.114, 0.305, 0);
  rim.scale.set(1, 0.8, 1.2);
  g.add(rim);
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13), badgeMat);
  badge.position.set(0.1285, 0.305, 0);
  badge.quaternion.setFromUnitVectors(V(0, 0, 1), V(1, 0, 0));
  g.add(badge);
  const centreBolt = new THREE.Mesh(xCyl(0.008, 0.008, 12), chrome);
  centreBolt.position.set(0.132, 0.305, 0);
  g.add(centreBolt);
  const acBolts = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU + 0.2;
    acBolts.push({
      position: V(0.129, 0.305 + Math.cos(a) * 0.062, Math.sin(a) * 0.089),
      quaternion: QXP, scale: 0.95,
    });
  }
  g.add(boltField(acBolts, bolt));

  // cast support bracket from the throttle body down to the cam chest
  addMesh(g, cylBetween(V(0.05, 0.305, 0), V(0.09, 0.115, 0), 0.009, 14), cast);
  addMesh(g, roundedBox(0.024, 0.016, 0.03, 0.004, 2), cast, [0.093, 0.116, 0]);

  // breather hose from the rear rocker box to the intake, with a clamp
  const breath = makeHose([
    V(0.07, 0.39, 0.105), V(0.13, 0.41, 0.09), V(0.155, 0.36, 0.05), V(0.115, 0.35, 0.026),
  ], 0.007, rubber);
  g.add(breath);
  hoseClamp(V(0.13, 0.41, 0.09), V(0.03, -0.03, -0.04), 0.007, bolt, g);

  e.intakeMats = { cast, chrome, rubber, bolt, dark, badgeMat };
  e.registry.add('intake-air-cleaner', {
    name: 'EFI Intake & Air Cleaner',
    subtitle: 'TWIN CAM 88 · 40 mm BODY',
    description:
      'Sequential-port-injection throttle body in the V with a butterfly plate and two short runners. The oval chrome cover carries the TWIN CAM 88 medallion; a breather hose links the rear rocker box to the intake.',
    specs: ['40 mm throttle body (approx.)', 'Two intake runners', 'TWIN CAM 88 badge', 'Breather with clamp'],
    group: g,
    explode: [0.24, 0.1, 0],
    shellMaterials: [cast, chrome, rubber, bolt, dark, badgeMat],
    anchor: [0.12, 0.305, 0],
  });
}

/** Two chrome headers sweeping out of the V to a rear collector and dyno outlet. */
export function buildExhaust(e) {
  const g = new THREE.Group();
  e.asm.add(g);
  const m = e.mats;
  const chrome = m.chrome(0xdaddd9);
  const heat = m.stainless(0xb6b3aa, true);
  const flange = m.stainless(0xa7a59e);
  const bolt = m.forgedSteel(0xb2b6b6);
  const clampMat = m.chrome(0xaeb2b0);
  const o2 = m.darkSteel(0x8d9294);

  const shapes = {
    1: [
      V(-0.005, 0.301, 0.177), V(0.005, 0.27, 0.215), V(-0.038, 0.205, 0.238),
      V(-0.098, 0.13, 0.231), V(-0.118, -0.088, 0.203),
    ],
    2: [
      V(-0.005, 0.301, -0.177), V(0.008, 0.255, -0.206), V(-0.058, 0.16, -0.202),
      V(-0.112, 0.005, -0.11), V(-0.133, -0.108, 0.03), V(-0.118, -0.088, 0.203),
    ],
  };
  const pipes = [];
  for (const c of CYL) pipes.push(tube(shapes[c.number], 0.0215, 80, 16));
  pipes.push(tube([
    V(-0.118, -0.088, 0.203), V(-0.118, -0.104, 0.235), V(-0.118, -0.11, 0.255),
  ], 0.029, 32, 18));
  addMesh(g, merge(pipes), chrome);

  // head flanges and collector ring with bolts
  const flanges = [];
  for (const c of CYL) {
    const p = shapes[c.number][0];
    const f = xCyl(0.03, 0.009, 28);
    f.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, shapes[c.number][1].clone().sub(p).normalize()));
    f.translate(...p.toArray());
    flanges.push(f);
  }
  flanges.push(xCyl(0.039, 0.01, 32));
  flanges[2].translate(-0.118, -0.11, 0.258);
  addMesh(g, merge(flanges), flange);
  const fb = [];
  for (const c of CYL) {
    const p = shapes[c.number][0];
    for (const dz of [-0.023, 0.023]) {
      fb.push({
        position: V(p.x - 0.008, p.y + dz, p.z - c.sign * 0.012),
        quaternion: QXP, scale: 1.2,
      });
    }
  }
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU;
    fb.push({
      position: V(-0.125, -0.11 + Math.cos(a) * 0.031, 0.261 + Math.sin(a) * 0.031),
      quaternion: QXP, scale: 1.1,
    });
  }
  g.add(boltField(fb, bolt));

  // heat shields clamped over each header
  for (const c of CYL) {
    const pts = shapes[c.number];
    const shield = tube(pts, 0.0245, 64, 14);
    addMesh(g, shield, heat);
    for (const [i, j] of [[1, 2], [3, 4]]) {
      hoseClamp(pts[i], pts[j].clone().sub(pts[i]), 0.0245, clampMat, g);
    }
  }
  // O2 sensor on the collector
  const sensor = new THREE.Mesh(xCyl(0.007, 0.022, 12), o2);
  sensor.position.set(-0.142, -0.106, 0.235);
  sensor.rotation.z = 0.5;
  g.add(sensor);

  e.exhaustMats = { chrome, heat, flange, bolt, clampMat, o2 };
  e.registry.add('exhaust', {
    name: '2-into-1 Chrome Exhaust',
    subtitle: 'OUTWARD PORTS · REAR COLLECTOR',
    description:
      'Two large-diameter chrome headers leave the outer face of each head, sweep down past the cam chest and merge into a single collector at the rear. Heat shields, clamps, head flanges and an O2 sensor are modelled.',
    specs: ['2-into-1 collector', 'Outward head ports', 'Chrome heat shields', 'O2 bung'],
    group: g,
    explode: [-0.3, -0.08, 0.1],
    shellMaterials: [chrome, heat, flange, bolt, clampMat, o2],
    anchor: [-0.118, -0.09, 0.2],
  });
  // Collector position in assembly coordinates; index.js applies rootScale.
  e.collectorLocal = V(-0.118, -0.11, 0.258);
}

/** Spin-on oil filter, twin coils, oil lines and the cast identification plate. */
export function buildAccessories(e) {
  const g = new THREE.Group();
  e.asm.add(g);
  const m = e.mats;
  const filter = m.standard(0x191c1e, { roughness: 0.6, metalness: 0.45 });
  const chrome = m.chrome(0xc8ccca);
  const bolt = m.forgedSteel(0xaeb2b2);
  const rubber = m.rubber(0x121416);
  const coil = m.plastic(0x1c1f21, 0.5);
  const dark = m.darkSteel(0x51575a);

  // spin-on oil filter on the front-right of the cases
  addMesh(g, xCyl(0.038, 0.052, 36), filter, [0.165, -0.055, 0.105]);
  addMesh(g, xCyl(0.04, 0.006, 36), chrome, [0.19, -0.055, 0.105]);
  addMesh(g, xCyl(0.02, 0.012, 24), dark, [0.137, -0.055, 0.105]);
  const rib = [];
  for (let i = 0; i < 18; i += 1) {
    const a = (i / 18) * TAU;
    rib.push(xf(roundedBox(0.046, 0.0025, 0.003, 0.0008, 1), {
      p: [0.165, -0.055 + Math.cos(a) * 0.0385, 0.105 + Math.sin(a) * 0.0385], r: [a, 0, 0],
    }));
  }
  addMesh(g, merge(rib), filter);
  const oil = makeHose([
    V(0.135, -0.055, 0.105), V(0.122, -0.02, 0.13), V(0.09, 0.0, 0.14),
  ], 0.0055, rubber);
  g.add(oil);
  hoseClamp(V(0.122, -0.02, 0.13), V(-0.03, 0.03, 0.01), 0.0055, bolt, g);

  // dual coils (no wasted spark) behind the rear cylinder
  for (const x of [-0.085, 0.085]) {
    addMesh(g, roundedBox(0.05, 0.11, 0.032, 0.006, 2), coil, [x, 0.15, 0.155]);
    for (const y of [0.105, 0.19]) {
      addMesh(g, xCyl(0.009, 0.014, 14), dark, [x, y, 0.155]);
    }
  }
  // plug leads
  const leads = [];
  for (const c of CYL) {
    const start = V(c.lane > 0 ? 0.085 : -0.085, 0.19, 0.155);
    const end = V(c.lane + 0.027, 0.337 * Math.cos(DIM.bankAngle), c.sign * 0.337 * Math.sin(DIM.bankAngle));
    leads.push(tube([start, V(start.x, 0.36, 0.11), V(end.x, 0.39, end.z * 0.6), end], 0.0038, 40, 8));
  }
  addMesh(g, merge(leads), rubber);

  // identification plate on the cam chest, facing +X
  const plateTex = twinCamPlate();
  const plateMat = m.standard(0xffffff, { roughness: 0.6, metalness: 0.15, map: plateTex });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.062, 0.031), plateMat);
  plate.position.set(0.147, -0.118, -0.052);
  plate.quaternion.setFromUnitVectors(V(0, 0, 1), V(1, 0, 0));
  g.add(plate);

  e.accessoryMats = { filter, chrome, bolt, rubber, coil, dark, plateMat };
  e.registry.add('oil-filter-electrics', {
    name: 'Oil Filter & Ignition',
    subtitle: 'SPIN-ON FILTER · DUAL COILS',
    description:
      'Black spin-on oil filter on the right-hand case with an oil line and clamp, twin coils (one per cylinder, no wasted spark), HT leads, and a cast TWIN CAM 88 identification plate.',
    specs: ['Spin-on oil filter', 'Dual coils · 12 mm plugs', 'Braided oil feed', 'ID plate'],
    group: g,
    explode: [0.18, -0.03, 0.1],
    shellMaterials: [filter, chrome, bolt, rubber, coil, dark, plateMat],
    anchor: [0.16, -0.05, 0.1],
  });
}