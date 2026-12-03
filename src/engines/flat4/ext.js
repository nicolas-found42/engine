import * as THREE from 'three';
import {
  addMesh, roundedBox, extrudeCentered, boltField, ringGeometry,
  makeHose, pipeGeometry, gearGeometry, cylinderBetween,
} from '../../kit/geometry.js';
import { makeLabelTexture } from '../../kit/materials.js';
import { DIM, CYL } from './config.js';
import { DEG, TAU, V, xf, merge, zCyl, circlesHull, loopBand } from './util.js';

const UP = V(0, 1, 0);
const XQ = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -Math.PI / 2);

export function buildIntake(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const plastic = m.standard(0x3b4145, { roughness: 0.62, metalness: 0.03, envMapIntensity: 0.58 });
  const ribMat = m.standard(0x4a5054, { roughness: 0.56, metalness: 0.05, envMapIntensity: 0.62 });
  const alu = m.machinedAluminum(0xb9bcb9);
  const dark = m.darkSteel(0x5c6163);
  const rubber = m.rubber(0x15171a);
  const bolt = m.darkSteel(0x929697);
  const shell = [plastic, ribMat, alu, dark, rubber];

  // Central ribbed plastic plenum in the valley between the banks.
  addMesh(group, roundedBox(0.192, 0.082, 0.294, 0.018, 4), plastic, [0, 0.246, 0.006]);
  addMesh(group, roundedBox(0.148, 0.005, 0.228, 0.006, 3), ribMat, [0, 0.289, 0.006]);
  const ribs = [];
  for (let i = 0; i < 9; i += 1) {
    ribs.push(xf(roundedBox(0.170, 0.007, 0.007, 0.002, 2), { p: [0, 0.291, -0.112 + i * 0.029] }));
  }
  for (const s of [-1, 1]) {
    ribs.push(xf(roundedBox(0.008, 0.056, 0.268, 0.003, 2), { p: [s * 0.098, 0.248, 0.006] }));
  }
  addMesh(group, merge(ribs), ribMat, [0, 0, 0]);
  addMesh(group, roundedBox(0.176, 0.010, 0.28, 0.004, 2), plastic, [0, 0.202, 0.006]);

  // Four swept runners to the inboard intake ports.
  for (const c of CYL) {
    const s = c.side;
    const pts = [
      V(s * 0.088, 0.243, c.z),
      V(s * 0.122, 0.232, c.z),
      V(s * 0.163, 0.187, c.z),
      V(s * 0.187, 0.119, c.z),
      V(s * 0.201, 0.071, c.z),
    ];
    const runner = new THREE.Mesh(pipeGeometry(pts, 0.0245, 14, 52), plastic);
    runner.castShadow = true;
    group.add(runner);
    const flange = new THREE.Mesh(zCyl(0.033, 0.033, 0.009, 20), alu);
    flange.quaternion.copy(XQ);
    flange.position.set(s * 0.204, 0.068, c.z);
    group.add(flange);
    const studs = [];
    for (const dy of [-0.022, 0.022]) {
      studs.push({ position: V(s * 0.208, 0.068 + dy, c.z), quaternion: XQ, scale: 1.0 });
    }
    group.add(boltField(studs, bolt));
    // Injector into the runner, fed by the bank fuel rail.
    const inj = new THREE.Mesh(zCyl(0.0085, 0.0085, 0.032, 12), dark);
    inj.position.set(s * 0.174, 0.157, c.z);
    inj.rotation.z = -s * 0.4;
    group.add(inj);
    const connector = new THREE.Mesh(zCyl(0.010, 0.010, 0.014, 10), m.plastic(0x1d2022, 0.42));
    connector.position.set(s * 0.181, 0.178, c.z);
    group.add(connector);
  }
  for (const s of [-1, 1]) {
    const rail = new THREE.Mesh(zCyl(0.010, 0.010, 0.246, 16), alu);
    rail.position.set(s * 0.166, 0.188, 0);
    group.add(rail);
    const feed = makeHose([
      V(s * 0.166, 0.188, 0.12), V(s * 0.19, 0.235, 0.17),
      V(s * 0.14, 0.285, 0.15), V(s * 0.05, 0.29, 0.115),
    ], 0.0065, rubber);
    group.add(feed);
  }

  // Electronic throttle body and ribbed intake boot at the front of the plenum.
  const tb = new THREE.Mesh(zCyl(0.047, 0.047, 0.058, 32), alu);
  tb.position.set(0, 0.246, -0.176);
  group.add(tb);
  addMesh(group, xf(zCyl(0.051, 0.051, 0.010, 32), { p: [0, 0.246, -0.208] }), dark, [0, 0, 0]);
  // Visible bore and throttle plate so the inlet does not read as a blank disc.
  addMesh(group, xf(zCyl(0.040, 0.040, 0.014, 32), { p: [0, 0.246, -0.215] }), m.standard(0x15181a, { roughness: 0.72, metalness: 0.1 }), [0, 0, 0]);
  addMesh(group, xf(zCyl(0.039, 0.039, 0.002, 32), { p: [0, 0.246, -0.211] }), alu, [0, 0, 0]);
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.036, 16), m.plastic(0x1a1c1e, 0.4));
  motor.rotation.z = Math.PI / 2;
  motor.position.set(0.056, 0.270, -0.176);
  group.add(motor);
  const boot = new THREE.Mesh(zCyl(0.051, 0.051, 0.052, 32), rubber);
  boot.position.set(0, 0.246, -0.240);
  group.add(boot);
  for (let i = 0; i < 4; i += 1) {
    const b = new THREE.Mesh(new THREE.TorusGeometry(0.0525, 0.0042, 6, 32), rubber);
    b.position.set(0, 0.246, -0.262 - i * 0.011);
    group.add(b);
  }
  for (const z of [-0.222, -0.296]) {
    const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.0535, 0.0035, 6, 32), m.chrome(0xa9acab));
    clamp.position.set(0, 0.246, z);
    group.add(clamp);
  }

  // Displacement/brand plate on the plenum lid.
  const tex = makeLabelTexture(['EJ25  DOHC', '2.5 L  TURBO  ·  16 VALVE'], {
    width: 512, height: 192, bg: '#1c1f21', fg: '#dcd9ce', accent: '#a8171e', stripe: true, align: 'center',
  });
  const labelMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.08, envMapIntensity: 0.5 });
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.140, 0.052), labelMat);
  label.rotation.set(-Math.PI / 2, 0, Math.PI);
  label.position.set(0, 0.2955, 0.006);
  group.add(label);
  e.labelMat = labelMat;
  shell.push(labelMat);
  const plenumBolts = [];
  for (const x of [-0.069, 0.069]) {
    for (const z of [-0.096, 0.008, 0.112]) plenumBolts.push({ position: V(x, 0.296, z) });
  }
  group.add(boltField(plenumBolts, bolt));

  e.registry.add('intake', {
    name: 'Intake Manifold',
    subtitle: 'RIBBED COMPOSITE PLENUM · 4 RUNNERS',
    description: 'Matte black ribbed plastic plenum in the central valley with four curved runners feeding the inboard intake ports, a drive-by-wire throttle body, ribbed intake boot with clamps and a bank fuel rail with four injectors.',
    specs: ['4 tuned runners', 'Electronic throttle', 'Port injection', 'Ribbed intake boot'],
    group,
    explode: [0, 0.42, -0.02],
    shellMaterials: shell,
    anchor: [0, 0.27, 0],
  });
}

export function buildIntercooler(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const alu = m.castAluminum(0xb4b8b6);
  const finMat = m.machinedAluminum(0xc4c7c3);
  const tank = m.standard(0x2b3033, { roughness: 0.55, metalness: 0.25, envMapIntensity: 0.6 });
  const bolt = m.darkSteel(0x8e9293);
  addMesh(group, roundedBox(0.300, 0.050, 0.230, 0.009, 3), alu, [0, 0.365, 0.050]);
  const fins = [];
  for (let i = 0; i < 15; i += 1) {
    fins.push(xf(roundedBox(0.276, 0.010, 0.006, 0.002, 2), { p: [0, 0.392, -0.050 + i * 0.0145] }));
  }
  addMesh(group, merge(fins), finMat, [0, 0, 0]);
  for (const s of [-1, 1]) {
    addMesh(group, roundedBox(0.020, 0.058, 0.236, 0.006, 2), tank, [s * 0.154, 0.365, 0.050]);
    // Four rubber-isolated struts tie the core down to the plenum lid.
    for (const dz of [-0.075, 0.075]) {
      const a = V(s * 0.072, 0.292, dz);
      const b = V(s * 0.130, 0.341, 0.050 + dz);
      const strut = cylinderBetween(a, b, 0.006, bolt, 12);
      strut.castShadow = true;
      group.add(strut);
      const foot = new THREE.Mesh(zCyl(0.011, 0.011, 0.009, 14), tank);
      foot.position.copy(b);
      group.add(foot);
    }
    // Rear brace ties the core back to the plenum so neither end floats.
    const brace = cylinderBetween(
      V(s * 0.070, 0.290, 0.118), V(s * 0.154, 0.360, 0.158), 0.005, bolt, 12,
    );
    brace.castShadow = true;
    group.add(brace);
    const bolts = [];
    for (const z of [-0.035, 0.050, 0.135]) bolts.push({ position: V(s * 0.166, 0.365, z), quaternion: new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -s * Math.PI / 2) });
    group.add(boltField(bolts, bolt));
  }
  e.registry.add('intercooler', {
    name: 'Top-Mount Intercooler',
    subtitle: 'AIR-TO-AIR · FINNED ALUMINIUM',
    description: 'Wide finned aluminium air-to-air intercooler mounted above the plenum, with molded end tanks. Charge air from the turbo compressor crosses the core before entering the throttle body.',
    specs: ['Top-mount layout', 'Finned aluminium core', 'Black end tanks', 'Charge-air piping'],
    group,
    explode: [0, 0.62, 0.02],
    shellMaterials: [alu, finMat, tank, bolt],
    anchor: [0, 0.39, 0.05],
  });
}

export function buildExhaust(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const pipe = m.stainless(0xa9a69c, false);
  const heat = m.standard(0x918d83, { roughness: 0.38, metalness: 1, envMapIntensity: 1.1 });
  const turbine = m.castIron(0x626360);
  const compressor = m.castAluminum(0xa8aaa6);
  const shield = m.standard(0x9c9e9a, { roughness: 0.42, metalness: 0.78, envMapIntensity: 0.9 });
  const down = m.standard(0x484c4e, { roughness: 0.58, metalness: 0.72, envMapIntensity: 0.7 });
  const bolt = m.darkSteel(0x8b8e8d);
  const shell = [pipe, heat, turbine, compressor, shield, down];
  const collector = V(-0.076, -0.193, 0.264);

  // Four equal-ish primaries from the outboard exhaust ports down to the collector.
  for (const c of CYL) {
    const s = c.side;
    const p0 = V(s * 0.301, 0.012, c.z);
    const pts = [
      p0,
      V(s * 0.330, -0.008, c.z),
      V(s * 0.346, -0.070, c.z + 0.018 * s),
      V(s * 0.292, -0.137, 0.132 + c.z * 0.42),
      V(s * 0.140, -0.176, 0.220 + c.z * 0.16),
      collector.clone().add(V(0, 0.002 * c.index, -0.012 + c.index * 0.008)),
    ];
    const pr = new THREE.Mesh(pipeGeometry(pts, 0.0175, 14, 64), pipe);
    pr.castShadow = true;
    group.add(pr);
    const flange = new THREE.Mesh(zCyl(0.032, 0.032, 0.010, 20), heat);
    flange.quaternion.copy(XQ);
    flange.position.copy(p0).add(V(s * 0.006, 0, 0));
    group.add(flange);
    const studs = [];
    for (const dy of [-0.021, 0.021]) {
      studs.push({ position: V(s * 0.310, 0.012 + dy, c.z), quaternion: XQ, scale: 1.0 });
    }
    group.add(boltField(studs, bolt));
    // Heat tint collar just off the port.
    const dir = pts[1].clone().sub(p0).normalize();
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0205, 0.019, 0.042, 16), heat);
    collar.quaternion.setFromUnitVectors(UP, dir);
    collar.position.copy(p0).addScaledVector(dir, 0.030);
    group.add(collar);
  }
  // Twin-scroll collector and turbine inlet.
  const coll = new THREE.Mesh(zCyl(0.038, 0.052, 0.090, 28), heat);
  coll.position.copy(collector).add(V(0, 0, 0.040));
  group.add(coll);
  const o2 = new THREE.Mesh(zCyl(0.009, 0.009, 0.038, 12), m.standard(0xb48a52, { roughness: 0.38, metalness: 1 }));
  o2.rotation.z = Math.PI / 2;
  o2.position.copy(collector).add(V(-0.030, -0.006, 0.060));
  group.add(o2);

  // Turbo tucked low on the -X side of the rear valley.
  const tc = V(-0.113, -0.207, 0.340);
  const turbineGeo = new THREE.TorusGeometry(0.045, 0.021, 12, 32);
  const turb = new THREE.Mesh(turbineGeo, turbine);
  turb.position.copy(tc);
  group.add(turb);
  const tsnout = new THREE.Mesh(zCyl(0.031, 0.031, 0.058, 24), turbine);
  tsnout.position.copy(tc).add(V(0, 0, 0.048));
  group.add(tsnout);
  const chra = new THREE.Mesh(zCyl(0.024, 0.024, 0.070, 22), m.forgedSteel(0x8d9193));
  chra.position.copy(tc).add(V(-0.050, 0, 0.030));
  chra.rotation.y = Math.PI / 2;
  group.add(chra);
  const comp = new THREE.Mesh(new THREE.TorusGeometry(0.041, 0.018, 12, 30), compressor);
  comp.position.copy(tc).add(V(-0.105, 0, 0.035));
  comp.rotation.y = Math.PI / 2;
  group.add(comp);
  const inlet = new THREE.Mesh(zCyl(0.032, 0.032, 0.042, 24), compressor);
  inlet.position.copy(tc).add(V(-0.143, 0, 0.035));
  inlet.rotation.z = Math.PI / 2;
  group.add(inlet);
  // Perforated heat shield over the turbine.
  const sh = roundedBox(0.125, 0.105, 0.125, 0.012, 3);
  addMesh(group, sh, shield, tc.clone().add(V(0.006, 0.058, 0)).toArray());
  const slots = [];
  for (let i = 0; i < 4; i += 1) {
    slots.push(xf(roundedBox(0.088, 0.006, 0.010, 0.002, 2), { p: [tc.x + 0.006, tc.y + 0.112, tc.z - 0.036 + i * 0.024] }));
  }
  addMesh(group, merge(slots), turbine, [0, 0, 0]);
  const shieldBolts = [];
  for (const dx of [-0.048, 0.048]) for (const dz of [-0.046, 0.046]) {
    shieldBolts.push({ position: V(tc.x + dx, tc.y + 0.112, tc.z + dz), scale: 0.95 });
  }
  group.add(boltField(shieldBolts, bolt));

  // Charge air: compressor -> intercooler -> throttle body.
  const charge = makeHose([
    V(-0.255, -0.185, 0.375), V(-0.275, -0.050, 0.330),
    V(-0.250, 0.150, 0.250), V(-0.188, 0.320, 0.160), V(-0.150, 0.365, 0.100),
  ], 0.022, m.rubber(0x17191c));
  group.add(charge);
  const toTb = makeHose([
    V(0.018, 0.365, -0.058), V(0.020, 0.314, -0.120),
    V(0.010, 0.262, -0.170), V(0, 0.246, -0.208),
  ], 0.021, m.rubber(0x17191c));
  group.add(toTb);
  for (const p of [V(-0.188, 0.320, 0.160), V(0.010, 0.262, -0.170)]) {
    const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.0032, 6, 22), m.chrome(0xa9acab));
    clamp.position.copy(p);
    clamp.lookAt(p.x + 0.002, p.y - 0.5, p.z);
    group.add(clamp);
  }

  // Downpipe to the dyno plenum inlet (world end is -0.16, 0.47, 1.02).
  const dp = makeHose([
    V(-0.124, -0.235, 0.410), V(-0.135, -0.320, 0.560),
    V(-0.150, -0.430, 0.780), V(-0.160, -0.530, 0.960), V(-0.160, -0.550, 1.020),
  ], 0.032, down);
  dp.castShadow = true;
  group.add(dp);
  // Bolted flange at the dyno interface so the pipe terminates deliberately.
  const outletFlange = new THREE.Mesh(zCyl(0.046, 0.046, 0.010, 24), m.darkSteel(0x7d8284));
  outletFlange.position.set(-0.160, -0.550, 1.020);
  group.add(outletFlange);
  const outletBolts = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU;
    outletBolts.push({
      position: V(-0.160 + Math.cos(a) * 0.036, -0.550 + Math.sin(a) * 0.036, 1.026),
      quaternion: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2), scale: 1.0,
    });
  }
  group.add(boltField(outletBolts, bolt));
  for (const z of [0.560, 0.790]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.033, 0.0042, 6, 24), bolt);
    band.position.set(z > 0.7 ? -0.150 : -0.135, z > 0.7 ? -0.430 : -0.320, z);
    band.rotation.x = Math.PI / 2;
    group.add(band);
  }
  e.collectorLocal = V(-0.155, -0.520, 0.935);
  e.registry.add('exhaust-turbo', {
    name: 'Headers, Turbo & Downpipe',
    subtitle: '4 PRIMARIES · TURBO · HEAT SHIELD',
    description: 'Four stainless primaries sweep down from the outboard exhaust ports into a twin-scroll collector feeding a turbo tucked into the rear valley. A perforated heat shield wraps the turbine, and the downpipe runs back to the dyno plenum inlet.',
    specs: ['4 exhaust primaries', 'Turbo with heat shield', 'Intercooler charge piping', 'Ø 64 mm downpipe'],
    group,
    explode: [-0.26, -0.16, 0.18],
    shellMaterials: shell,
    anchor: [-0.12, -0.16, 0.28],
  });
}

export function buildAccessories(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const shell = [];
  const alu = m.castAluminum(0x929897);
  const machined = m.machinedAluminum(0xc6c8c5);
  const dark = m.standard(0x5c6266, { roughness: 0.48, metalness: 0.72, envMapIntensity: 1.0 });
  const rubber = m.rubber(0x131517);
  const bolt = m.darkSteel(0x8e9293);
  e.moving.accessoryPulleys = e.moving.accessoryPulleys ?? [];

  const pulley = (x, y, z, r, ratio, grooves = 3) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    group.add(g);
    const body = new THREE.Mesh(zCyl(r, r, 0.026, 26), dark);
    body.castShadow = true;
    g.add(body);
    for (let i = 0; i < grooves; i += 1) {
      const gr = new THREE.Mesh(new THREE.TorusGeometry(r - 0.0035, 0.0019, 5, 28), machined);
      gr.position.z = -0.010 + i * (0.020 / Math.max(1, grooves - 1));
      g.add(gr);
    }
    const hub = new THREE.Mesh(zCyl(0.009, 0.009, 0.032, 14), machined);
    g.add(hub);
    e.moving.accessoryPulleys.push({ group: g, ratio });
    return g;
  };
  // Crank-driven accessory pulley, alternator, A/C compressor, PS pump.
  pulley(0, 0, -0.312, 0.076, 1, 4);
  pulley(0.252, 0.058, -0.318, 0.043, 2.4);
  pulley(-0.251, -0.020, -0.318, 0.046, 1.35);
  pulley(-0.214, 0.138, -0.320, 0.036, 1.1);
  pulley(0.070, 0.175, -0.320, 0.028, 1.0, 2);
  pulley(0.176, -0.025, -0.320, 0.024, 1.0, 2);
  shell.push(alu, machined, dark, rubber, bolt);

  // Alternator body with cooling fins behind its pulley.
  addMesh(group, xf(zCyl(0.049, 0.049, 0.092, 28), { p: [0.252, 0.058, -0.270] }), alu, [0, 0, 0]);
  const fins = [];
  for (let i = 0; i < 9; i += 1) {
    fins.push(xf(zCyl(0.051, 0.051, 0.0035, 28), { p: [0.252, 0.058, -0.312 + i * 0.010] }));
  }
  addMesh(group, merge(fins), machined, [0, 0, 0]);
  addMesh(group, roundedBox(0.032, 0.028, 0.040, 0.006, 2), dark, [0.252, 0.058, -0.226]);
  // A/C compressor and PS pump bodies with brackets.
  addMesh(group, xf(zCyl(0.055, 0.055, 0.070, 26), { p: [-0.251, -0.020, -0.276] }), dark, [0, 0, 0]);
  addMesh(group, xf(zCyl(0.046, 0.046, 0.062, 24), { p: [-0.214, 0.138, -0.280] }), alu, [0, 0, 0]);
  addMesh(group, roundedBox(0.104, 0.016, 0.116, 0.006, 2), dark, [-0.235, -0.060, -0.275]);
  addMesh(group, roundedBox(0.090, 0.014, 0.096, 0.006, 2), dark, [0.216, -0.060, -0.272]);
  const bracketBolts = [];
  for (const [x, y] of [[0.252, 0.058], [-0.251, -0.020], [-0.214, 0.138]]) {
    for (const dy of [-0.030, 0.030]) {
      bracketBolts.push({ position: V(x, y + dy, -0.232), quaternion: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2), scale: 1.1 });
    }
  }
  group.add(boltField(bracketBolts, bolt));

  // Serpentine belt around the accessory pulleys.
  const circles = [
    { x: 0, y: 0, r: 0.079 },
    { x: 0.252, y: 0.058, r: 0.046 },
    { x: -0.251, y: -0.020, r: 0.049 },
    { x: -0.214, y: 0.138, r: 0.039 },
    { x: 0.070, y: 0.175, r: 0.031 },
  ];
  const outline = circlesHull(circles, 40);
  const belt = new THREE.Mesh(loopBand(outline, 0.018, 0.0032, (sh, w) => extrudeCentered(sh, w, 0.0005, 1, 4)), rubber);
  belt.position.z = -0.314;
  belt.castShadow = true;
  group.add(belt);
  // A second narrow rib makes the belt read as a ribbed drive, not a strap.
  const rib = new THREE.Mesh(loopBand(outline, 0.004, 0.0022, (sh, w) => extrudeCentered(sh, w, 0.0004, 1, 4)), dark);
  rib.position.z = -0.324;
  group.add(rib);
  e.registry.add('accessories', {
    name: 'Front Accessory Drive',
    subtitle: 'ALTERNATOR · A/C · P/S · SERPENTINE',
    description: 'Crank-driven serpentine belt running the alternator, A/C compressor, power-steering pump, idlers and tensioner, clustered at the narrow timing end of the flat-four as on the EJ25.',
    specs: ['Serpentine belt', 'Alternator + A/C + P/S', '2 idlers / tensioner', 'Cast mounting brackets'],
    group,
    explode: [0, 0.02, -0.44],
    shellMaterials: shell,
    anchor: [0, 0.05, -0.30],
  });
}

export function buildPlumbing(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const hose = m.rubber(0x1a1d20);
  const clamp = m.chrome(0xa9acab);
  const loom = m.standard(0x24272a, { roughness: 0.72, metalness: 0.02, envMapIntensity: 0.4 });
  const shell = [hose, loom];
  // Upper radiator hose and lower return around the front face.
  const upper = [
    V(0.070, 0.088, -0.296), V(-0.040, 0.140, -0.336),
    V(-0.190, 0.158, -0.360), V(-0.288, 0.108, -0.365),
  ];
  group.add(makeHose(upper, 0.0145, hose));
  const lower = [
    V(0.100, -0.086, -0.296), V(0.180, -0.126, -0.340), V(0.264, -0.094, -0.360),
  ];
  group.add(makeHose(lower, 0.0165, hose));
  for (const p of [upper[0], upper[3], lower[0], lower[2]]) {
    const c = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0028, 6, 18), clamp);
    c.position.copy(p);
    c.lookAt(p.x + 0.001, p.y - 0.5, p.z);
    group.add(c);
  }
  // Fittings at the free hose ends so nothing terminates in mid-air.
  for (const p of [upper[3], lower[2]]) {
    const nip = new THREE.Mesh(zCyl(0.011, 0.011, 0.022, 14), m.castAluminum(0xaeb2b0));
    nip.position.copy(p).add(V(p.x > 0 ? 0.008 : -0.008, 0, 0.006));
    nip.rotation.z = Math.PI / 2;
    group.add(nip);
  }
  addMesh(group, zCyl(0.026, 0.026, 0.050, 18), m.castAluminum(0xb2b6b6), [0.070, 0.088, -0.290], [Math.PI / 2, 0, 0]);
  // Breather from the left cam cover to the intake boot, and vacuum lines.
  group.add(makeHose([
    V(-0.238, 0.158, 0.098), V(-0.210, 0.230, 0.070),
    V(-0.120, 0.276, -0.020), V(-0.045, 0.268, -0.160),
  ], 0.0085, hose));
  for (const s of [-1, 1]) {
    group.add(makeHose([
      V(s * 0.168, 0.292, 0.06), V(s * 0.175, 0.328, 0.015), V(s * 0.120, 0.352, -0.030),
    ], 0.0055, hose));
  }
  // Wiring loom across the rear of the intake valley with small connectors.
  group.add(makeHose([
    V(0.150, 0.300, 0.130), V(0.080, 0.322, 0.155),
    V(-0.060, 0.325, 0.155), V(-0.165, 0.300, 0.120),
  ], 0.0075, loom));
  for (const x of [0.12, 0.03, -0.09]) {
    addMesh(group, roundedBox(0.020, 0.014, 0.024, 0.004, 2), m.plastic(0x1c1f21, 0.45), [x, 0.326, 0.155]);
  }
  // Ground strap from the block to the mount pad.
  const strap = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    V(0.118, -0.060, 0.140), V(0.190, -0.110, 0.150), V(0.232, -0.058, 0.080),
  ]), 22, 0.005, 8), m.standard(0xa27342, { roughness: 0.5, metalness: 0.9 }));
  group.add(strap);
  shell.push(strap.material);
  e.registry.add('plumbing', {
    name: 'Hoses & Wiring',
    subtitle: 'COOLANT · BREATHER · HARNESS',
    description: 'Upper and lower coolant hoses with stainless clamps, a breather to the intake boot, vacuum lines, a wiring loom with connectors and the block ground strap. Routed around the compact front face and central valley.',
    specs: ['Coolant hoses + clamps', 'PCV breather line', 'Vacuum lines', 'Wiring loom'],
    group,
    explode: [0, 0.16, -0.18],
    shellMaterials: shell,
    anchor: [0, 0.20, -0.10],
  });
}
