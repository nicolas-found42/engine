import * as THREE from 'three';
import {
  addMesh, roundedBox, extrudeCentered, boltField, makeHose, ringGeometry,
} from '../../kit/geometry.js';
import { CYL } from './config.js';
import { TAU, V, xf, merge, zCyl, latheZ, beltLoop, loopBand, basisQuat } from './util.js';
import { plenumBadgeTexture, castMarkTexture } from './labels.js';
import { xf0 } from './bottom.js';

const UPQ = (ang, axis = 'x') => new THREE.Quaternion().setFromAxisAngle(axis === 'x' ? V(1, 0, 0) : axis === 'z' ? V(0, 0, 1) : V(0, 1, 0), ang);

function tube(points, radius, seg = 64, rad = 14) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.5), seg, radius, rad, false);
}

function cylBetween(a, b, r, seg = 12) {
  const d = new THREE.Vector3().subVectors(b, a);
  const g = new THREE.CylinderGeometry(r, r, d.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
}

function hoseClamp(point, dir, r, mat, parent) {
  const t = new THREE.Mesh(new THREE.TorusGeometry(r * 1.06, r * 0.12, 6, 20), mat);
  t.position.copy(point);
  t.quaternion.setFromUnitVectors(V(0, 0, 1), dir.clone().normalize());
  t.castShadow = true;
  parent.add(t);
}

/** Corrugated section of a charge-air hose, as a merged set of toroidal ripples. */
function bellows(points, radius, from, to, count, mat, parent) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.5);
  const rings = [];
  for (let i = 0; i < count; i += 1) {
    const t = from + (i / (count - 1)) * (to - from);
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t).normalize();
    const g = new THREE.TorusGeometry(radius, radius * 0.13, 6, 22);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), tan));
    g.translate(p.x, p.y, p.z);
    rings.push(g);
  }
  addMesh(parent, merge(rings), mat, [0, 0, 0]);
}

export function buildIntake(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const cast = m.castAluminum(0xc4c6c2);
  const machined = m.machinedAluminum(0xd0d1cd);
  const boltMat = m.forgedSteel(0xb4b7b9);
  const dark = m.standard(0x26292b, { roughness: 0.6, metalness: 0.2, envMapIntensity: 0.5 });
  const rubber = m.rubber(0x141517);
  const clamp = m.stainless(0xb7b3a8);
  const badgeTex = plenumBadgeTexture();
  const badgeMat = new THREE.MeshStandardMaterial({ map: badgeTex, transparent: true, roughness: 0.55, metalness: 0.45 });

  // Two-part sand-cast intake: upper header/plenum + five separate lower runners.
  const plenum = latheZ([
    [0, -0.225], [0.026, -0.228], [0.034, -0.218], [0.038, -0.2], [0.039, -0.18],
    [0.039, 0.18], [0.038, 0.2], [0.034, 0.218], [0.026, 0.228], [0, 0.225],
  ], 48);
  plenum.scale(1.28, 1, 1);
  plenum.translate(0.215, 0.25, 0);
  const parts = [plenum];
  for (const c of CYL) {
    // short direct cast runner from the head port up and over into the header
    const pts = [
      V(0.095, 0.271, c.z), V(0.123, 0.296, c.z), V(0.155, 0.315, c.z),
      V(0.19, 0.299, c.z), V(0.211, 0.258, c.z),
    ];
    const rt = tube(pts, 0.0195, 56, 16);
    parts.push(rt);
    parts.push(xf(roundedBox(0.012, 0.058, 0.062, 0.004, 2), { p: [0.101, 0.27, c.z] }));
  }
  // parting rail and the five cover ribs along the upper plenum
  parts.push(xf(roundedBox(0.014, 0.011, 0.44, 0.003, 2), { p: [0.145, 0.302, 0] }));
  for (let i = 0; i < 5; i += 1) parts.push(xf(roundedBox(0.012, 0.012, 0.012, 0.003, 1), { p: [0.219, 0.291, -0.176 + i * 0.088] }));
  for (let i = 0; i < 5; i += 1) parts.push(xf(roundedBox(0.073, 0.007, 0.011, 0.002, 1), { p: [0.213, 0.211, -0.176 + i * 0.088] }));
  addMesh(g, merge(parts), cast, [0, 0, 0]);

  // Weld-seam bands and machined port flanges.
  const bands = [];
  for (const z of [-0.15, -0.044, 0.044, 0.15]) {
    const t = new THREE.TorusGeometry(0.0395, 0.0032, 8, 40);
    t.scale(1.28, 1, 1);
    t.translate(0.215, 0.25, z);
    bands.push(t);
  }
  addMesh(g, merge(bands), machined, [0, 0, 0]);
  const bolts = [];
  for (const c of CYL) {
    for (const dz of [-0.022, 0.022]) {
      for (const y of [0.25, 0.29]) bolts.push({ position: V(0.108, y, c.z + dz), quaternion: UPQ(-Math.PI / 2, 'z'), scale: 1.1 });
    }
  }
  g.add(boltField(bolts, boltMat));

  // Cast TFSI badge on the ribbed plenum cover (shot-01).
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.05), badgeMat);
  badge.quaternion.copy(basisQuat(V(0, 0, -1), V(-1, 0, 0)));
  badge.position.set(0.219, 0.291, 0);
  g.add(badge);
  // MPI rail and five injectors in the runners (SSP661 p.42).
  const injParts = [xf(roundedBox(0.015, 0.014, 0.37, 0.004, 2), { p: [0.145, 0.327, 0] })];
  for (const c of CYL) injParts.push(cylBetween(V(0.145, 0.325, c.z), V(0.128, 0.292, c.z), 0.0065));
  addMesh(g, merge(injParts), machined, [0, 0, 0]);
  const injDark = [];
  for (const c of CYL) injDark.push(xf(roundedBox(0.015, 0.011, 0.02, 0.003, 1), { p: [0.145, 0.334, c.z] }));
  addMesh(g, merge(injDark), dark, [0, 0, 0]);
  // orange MPI injector connector locks, visible above the runners
  const injTabs = [];
  for (const c of CYL) injTabs.push(xf(new THREE.BoxGeometry(0.006, 0.004, 0.01), { p: [0.145, 0.342, c.z] }));
  addMesh(g, merge(injTabs), m.plastic(0xe8742a, 0.5), [0, 0, 0]);
  // Tumble-flap vacuum actuator on the upper manifold (N316 + G336).
  addMesh(g, xf(zCyl(0.024, 0.024, 0.014, 24).rotateX(Math.PI / 2), { p: [0.2, 0.307, 0.19] }), dark, [0, 0, 0]);
  addMesh(g, roundedBox(0.024, 0.018, 0.022, 0.004, 2), dark, [0.21, 0.307, 0.19]);
  addMesh(g, roundedBox(0.012, 0.006, 0.014, 0.002, 1), m.plastic(0x2c8bbf, 0.5), [0.222, 0.307, 0.19]);
  // G31 charge-pressure sensor boss.
  addMesh(g, roundedBox(0.02, 0.016, 0.022, 0.003, 1), dark, [0.216, 0.272, -0.19]);

  e.intakeMats = { cast, machined, boltMat, dark, rubber, clamp, badgeMat };
  e.registry.add('intake-manifold', {
    name: 'Five-Runner Intake Manifold',
    subtitle: 'TWO-PIECE CAST · TUMBLE FLAPS · MPI',
    description:
      'Two-part sand-cast aluminium intake: a header-style upper plenum with five separate lower runners, pneumatic tumble flaps (N316), a low-pressure MPI rail with five injectors and G31/G42/G71 charge sensors. The badge follows the ribbed TFSI cover.',
    specs: ['5 individual runners · 88 mm pitch', 'Header-style upper plenum', 'Tumble flaps + MPI injectors', 'Rings / TFSI plenum badge'],
    group: g,
    explode: [0.3, 0.1, 0],
    shellMaterials: [cast, machined, boltMat, dark, rubber, clamp, badgeMat],
    anchor: [0.19, 0.27, 0],
  });

  // ---- electronic throttle body J338 at the front of the header.
  const tg = new THREE.Group();
  e.root.add(tg);
  const tbMat = m.castAluminum(0xbcbeba);
  const tbDark = m.plastic(0x1c1e20, 0.55);
  const tb = [
    xf(zCyl(0.036, 0.036, 0.05, 36), { p: [0.215, 0.25, -0.253] }),
    xf(zCyl(0.044, 0.044, 0.012, 36), { p: [0.215, 0.25, -0.231] }),
    xf(roundedBox(0.038, 0.032, 0.03, 0.006, 2), { p: [0.265, 0.263, -0.253] }),
  ];
  addMesh(tg, merge(tb), tbMat, [0, 0, 0]);
  addMesh(tg, roundedBox(0.024, 0.024, 0.026, 0.004, 2), tbDark, [0.29, 0.263, -0.253]);
  addMesh(tg, xf(ringGeometry(0.038, 0.029, 0.007, 0.001), { p: [0.215, 0.25, -0.279] }), machined, [0, 0, 0]);
  // short ribbed charge hose from the throttle to the intercooler return
  // short coupler joining the J338 flange to the intercooler return pipe
  const ductPts = [V(0.215, 0.25, -0.276), V(0.215, 0.25, -0.284), V(0.215, 0.25, -0.294), V(0.215, 0.25, -0.303)];
  addMesh(tg, tube(ductPts, 0.032, 24, 18), rubber, [0, 0, 0]);
  bellows(ductPts, 0.032, 0.2, 0.95, 4, rubber, tg);
  hoseClamp(ductPts[0], V(0, 0, 1), 0.032, clamp, tg);
  e.registry.add('throttle-body', {
    name: 'Electronic Throttle Body',
    subtitle: 'J338 · DRIVE-BY-WIRE',
    description:
      'Drive-by-wire throttle valve control unit J338 bolted to the front of the intake header, with the G42/G71 sensors downstream and a short ribbed charge hose toward the intercooler.',
    specs: ['J338 electronic throttle', 'G42 / G71 sensors', 'Ribbed charge hose + clamps'],
    group: tg,
    explode: [0.16, 0.06, -0.18],
    shellMaterials: [tbMat, tbDark, rubber, machined, clamp],
    anchor: [0.215, 0.25, -0.26],
  });
}

export function buildTurboExhaust(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const ss = m.stainless(0xb6b1a6, true);
  const ssHeat = m.stainless(0xa8a69f, true);
  const flange = m.stainless(0xa9a69e, true);
  const nut = m.forgedSteel(0xb0b3b5);
  const cast = m.castAluminum(0xa9acaa);
  const dark = m.standard(0x222527, { roughness: 0.62, metalness: 0.28 });
  const heat = m.castAluminum(0xc2c5c1); // dimpled silver heat shield, not black
  const o2 = m.darkSteel(0x8e9396);

  // Integrated twin-scroll manifold: five primaries split across two scrolls.
  const prim = [];
  const scrollA = [1, 2, 3];
  for (const c of CYL) {
    const zEnd = scrollA.includes(c.number) ? 0.205 : 0.245;
    const pts = [
      V(-0.097, 0.271, c.z), V(-0.126, 0.262, c.z),
      V(-0.155, 0.234, c.z * 0.55 + zEnd * 0.45),
      V(-0.178, 0.204, c.z * 0.2 + zEnd * 0.8),
      V(-0.188, 0.178, zEnd),
    ];
    prim.push(tube(pts, 0.019, 56, 14));
  }
  addMesh(g, merge(prim), ss, [0, 0, 0]);
  // exhaust port flange pads and studs
  const fl = [xf(roundedBox(0.009, 0.07, 0.475, 0.003, 2), { p: [-0.099, 0.268, 0] })];
  for (const c of CYL) fl.push(xf(roundedBox(0.011, 0.06, 0.062, 0.004, 2), { p: [-0.102, 0.268, c.z] }));
  addMesh(g, merge(fl), flange, [0, 0, 0]);
  const hb = [];
  for (const c of CYL) for (const dz of [-0.03, 0.03]) for (const y of [0.246, 0.29]) {
    hb.push({ position: V(-0.108, y, c.z + dz), quaternion: UPQ(Math.PI / 2, 'z'), scale: 1.2 });
  }
  g.add(boltField(hb, nut));

  // BorgWarner B03G-style turbo, axis along X: turbine (-X) and compressor (+X).
  const turbo = new THREE.Group();
  g.add(turbo);
  const turbine = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.021, 14, 40), cast);
  turbine.quaternion.setFromUnitVectors(V(0, 0, 1), V(1, 0, 0));
  turbine.position.set(-0.198, 0.172, 0.225);
  turbine.castShadow = true;
  turbo.add(turbine);
  turbo.add(xf0(new THREE.Mesh(zCyl(0.043, 0.043, 0.038, 32).rotateY(Math.PI / 2), cast), [-0.2, 0.172, 0.225]));
  const compressor = new THREE.Mesh(new THREE.TorusGeometry(0.041, 0.018, 14, 40), m.castAluminum(0xb5b8b5));
  compressor.quaternion.setFromUnitVectors(V(0, 0, 1), V(1, 0, 0));
  compressor.position.set(-0.115, 0.172, 0.225);
  compressor.castShadow = true;
  turbo.add(compressor);
  turbo.add(xf0(new THREE.Mesh(zCyl(0.036, 0.036, 0.032, 32).rotateY(Math.PI / 2), m.castAluminum(0xb5b8b5)), [-0.112, 0.172, 0.225]));
  turbo.add(xf0(new THREE.Mesh(zCyl(0.012, 0.012, 0.09, 20).rotateY(Math.PI / 2), m.forgedSteel(0x74797d)), [-0.158, 0.172, 0.225]));
  // axial compressor inlet bell facing +X
  turbo.add(xf0(new THREE.Mesh(zCyl(0.035, 0.04, 0.022, 32, true).rotateY(Math.PI / 2), dark), [-0.09, 0.172, 0.225]));
  // tangential compressor discharge boss (to charge pipe)
  turbo.add(xf0(new THREE.Mesh(zCyl(0.024, 0.024, 0.034, 24), cast), [-0.119, 0.212, 0.225]));

  // Dimpled/embossed silver heat shield wrapping the turbo (shot-03).
  const shieldShape = new THREE.Shape();
  [[-0.232, 0.235], [-0.16, 0.24], [-0.075, 0.22], [-0.066, 0.12], [-0.13, 0.105], [-0.225, 0.12]]
    .forEach(([x, y], i) => (i === 0 ? shieldShape.moveTo(x, y) : shieldShape.lineTo(x, y)));
  shieldShape.closePath();
  addMesh(g, extrudeCentered(shieldShape, 0.11, 0.0015, 1, 4), heat, [0, 0, 0.225]);
  const dimples = [];
  for (let iz = 0; iz < 5; iz += 1) {
    for (let ix = 0; ix < 6; ix += 1) {
      const sx = -0.215 + ix * 0.027;
      const sy = 0.147 + (ix % 2) * 0.012 + iz * 0.017;
      if (sy > 0.225) continue;
      dimples.push(xf(new THREE.SphereGeometry(0.004, 8, 6, 0, TAU, 0, Math.PI / 2), { p: [sx, sy, 0.225 - 0.052 + iz * 0.026], s: [1, 1, 0.6] }));
    }
  }
  addMesh(g, merge(dimples), heat, [0, 0, 0]);

  // Close-coupled pre-catalyst + downpipe stub with upstream A/F sensor.
  addMesh(g, tube([
    V(-0.2, 0.172, 0.225), V(-0.213, 0.12, 0.263), V(-0.199, 0.07, 0.285), V(-0.186, 0.038, 0.305),
  ], 0.027, 48, 16), ssHeat, [0, 0, 0]);
  addMesh(g, xf(zCyl(0.042, 0.042, 0.075, 32), { p: [-0.192, 0.052, 0.298] }), ssHeat, [0, 0, 0]);
  addMesh(g, xf(zCyl(0.03, 0.03, 0.04, 28), { p: [-0.186, 0.038, 0.333] }), ssHeat, [0, 0, 0]);
  addMesh(g, xf(zCyl(0.038, 0.038, 0.008, 32), { p: [-0.186, 0.038, 0.353] }), flange, [0, 0, 0]);
  const fb = [];
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * TAU + Math.PI / 4;
    fb.push({ position: V(-0.186 + Math.cos(a) * 0.031, 0.038 + Math.sin(a) * 0.031, 0.358), quaternion: UPQ(Math.PI / 2), scale: 1.3 });
  }
  g.add(boltField(fb, nut));
  const sensor = new THREE.Mesh(cylBetween(V(-0.215, 0.095, 0.273), V(-0.245, 0.135, 0.28), 0.008), o2);
  g.add(sensor);
  g.add(makeHose([V(-0.245, 0.135, 0.28), V(-0.26, 0.18, 0.29), V(-0.2, 0.26, 0.31)], 0.0026, dark));

  // Vacuum wastegate can + N75 solenoid + N249 diverter (SSP661 p.45).
  const wg = new THREE.Mesh(zCyl(0.027, 0.027, 0.014, 28), dark);
  wg.position.set(-0.245, 0.215, 0.225);
  turbo.add(wg);
  const wgRod = new THREE.Mesh(cylBetween(V(-0.245, 0.215, 0.225), V(-0.208, 0.19, 0.225), 0.0035), nut);
  turbo.add(wgRod);
  const n75 = new THREE.Mesh(roundedBox(0.026, 0.02, 0.03, 0.004, 2), dark);
  n75.position.set(-0.07, 0.31, 0.215);
  g.add(n75);
  const green = new THREE.Mesh(roundedBox(0.013, 0.007, 0.012, 0.002, 1), m.plastic(0x2f8f5b, 0.5));
  green.position.set(-0.07, 0.323, 0.215);
  g.add(green);
  g.add(makeHose([V(-0.07, 0.3, 0.215), V(-0.1, 0.28, 0.23), V(-0.19, 0.25, 0.225), V(-0.245, 0.22, 0.225)], 0.0028, dark));

  e.exhMats = { ss, ssHeat, flange, nut, cast, dark, heat, o2 };
  e.registry.add('turbo-exhaust', {
    name: 'Twin-Scroll Turbo & Manifold',
    subtitle: 'B03G · CLOSE-COUPLED PRE-CAT',
    description:
      'Integrated twin-scroll exhaust manifold feeding a BorgWarner B03G turbo (OE-supplied on DAZA/DNWA), with a dimpled silver heat shield, close-coupled pre-catalyst, upstream wideband sensor, vacuum wastegate can, N75 solenoid and N249 diverter valve.',
    specs: ['Twin-scroll · even 144° pulses', 'B03G turbocharger', '2.35 bar absolute boost', 'Pre-cat + heat shield'],
    group: g,
    explode: [-0.3, 0.02, 0.1],
    shellMaterials: [ss, ssHeat, flange, nut, cast, dark, heat, o2],
    anchor: [-0.18, 0.17, 0.22],
  });
  e.turboGroup = turbo;
  e.exhaustGroup = g;
  e.collectorLocal = V(-0.186, 0.038, 0.353);
}

function pulleyGeo(rOuter, width, ribs = true) {
  const p = [
    [0, -width / 2], [rOuter - 0.004, -width / 2], [rOuter, -width / 2 + 0.002],
    [rOuter, width / 2 - 0.002], [rOuter - 0.004, width / 2], [rOuter * 0.5, width / 2],
    [rOuter * 0.5, width / 2 - 0.003], [0, width / 2 - 0.003],
  ];
  const out = [latheZ(p, 40)];
  if (ribs) {
    for (let i = 0; i < 6; i += 1) {
      const rim = zCyl(rOuter + 0.0006, rOuter + 0.0006, 0.0014, 40);
      rim.translate(0, 0, -width / 2 + 0.0045 + i * ((width - 0.009) / 5));
      out.push(rim);
    }
  }
  return merge(out);
}

export function buildFrontDrive(e) {
  const m = e.mats;
  const zb = -0.288;
  e.pulleys = [];
  const pulleyMat = m.standard(0x2b2d2f, { roughness: 0.58, metalness: 0.66, envMapIntensity: 0.7 });
  const hubMat = m.machinedAluminum(0xc0c1bd);
  const darkSteel = m.darkSteel(0x42474a);
  const beltMat = m.rubber(0x101112);
  const bolt = m.forgedSteel(0xb0b3b5);
  const cast = m.castAluminum(0xb0b3b0);
  const altBody = m.castAluminum(0xb8bab7);
  const altDark = m.plastic(0x1c1d1f, 0.5);

  // SSP661 p.20: one Poly-V belt plane, diameters damper 161, coolant 113,
  // alternator 65, tensioner 65, deflector 70, A/C 122 mm.
  const sets = {
    // Crank damper sits on the outside of the belt loop, as in SSP661 p.20.
    crank: { x: 0, y: 0, r: 0.0805 },
    tensioner: { x: -0.14, y: 0.05, r: 0.0325 },
    coolant: { x: -0.12, y: 0.17, r: 0.0565 },
    alt: { x: 0.09, y: 0.2, r: 0.0325 },
    deflector: { x: 0.175, y: 0.135, r: 0.035 },
    ac: { x: 0.16, y: 0.01, r: 0.061 },
  };
  const bg = new THREE.Group();
  e.root.add(bg);
  const path = beltLoop(Object.values(sets).map((s) => ({ x: s.x, y: s.y, r: s.r + 0.0008 })));
  const belt = new THREE.Mesh(loopBand(path, 0.029, 0.0046, (sh, w) => extrudeCentered(sh, w, 0.0004, 1, 4)), beltMat);
  belt.position.z = zb - 0.001;
  belt.castShadow = true;
  bg.add(belt);
  const mk = (s, ratio, parent, extras) => {
    const grp = new THREE.Group();
    grp.position.set(s.x, s.y, zb);
    const body = new THREE.Mesh(pulleyGeo(s.r, 0.026), pulleyMat);
    body.castShadow = true;
    grp.add(body);
    if (extras) extras(grp);
    parent.add(grp);
    e.pulleys.push({ group: grp, ratio });
    return grp;
  };
  mk(sets.crank, 1, bg, (grp) => {
    const outer = new THREE.Mesh(zCyl(0.0805, 0.0805, 0.012, 56), darkSteel);
    const ring = new THREE.Mesh(zCyl(0.064, 0.064, 0.008, 40), darkSteel);
    ring.position.z = -0.011;
    const hub = new THREE.Mesh(zCyl(0.027, 0.027, 0.014, 28), hubMat);
    hub.position.z = -0.016;
    const b = new THREE.Mesh(zCyl(0.011, 0.011, 0.01, 6), bolt);
    b.position.z = -0.024;
    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.012, 0.014), hubMat);
    notch.position.set(0, 0.074, 0);
    grp.add(outer, ring, hub, b, notch);
  });
  mk(sets.coolant, sets.crank.r / sets.coolant.r, bg, (grp) => {
    const hub = new THREE.Mesh(zCyl(0.018, 0.018, 0.014, 20), hubMat);
    hub.position.z = -0.016;
    grp.add(hub);
  });
  mk(sets.tensioner, -sets.crank.r / sets.tensioner.r, bg, (grp) => {
    const arm = new THREE.Mesh(roundedBox(0.06, 0.01, 0.012, 0.003, 1), cast);
    arm.position.set(0.018, -0.014, 0.018);
    arm.rotation.z = -0.6;
    grp.add(arm);
  });
  mk(sets.deflector, -sets.crank.r / sets.deflector.r, bg, (grp) => {
    const smooth = new THREE.Mesh(zCyl(0.035, 0.035, 0.012, 32), darkSteel);
    grp.add(smooth);
  });
  // coolant pump housing behind its pulley
  addMesh(bg, xf(zCyl(0.056, 0.056, 0.04, 32), { p: [sets.coolant.x, sets.coolant.y, zb + 0.03] }), cast, [0, 0, 0]);
  // alternator housing and mount
  const ag = new THREE.Group();
  e.root.add(ag);
  addMesh(ag, xf(zCyl(0.048, 0.048, 0.05, 32), { p: [sets.alt.x, sets.alt.y, zb + 0.032] }), altBody, [0, 0, 0]);
  addMesh(ag, xf(zCyl(0.046, 0.046, 0.026, 32), { p: [sets.alt.x, sets.alt.y, zb + 0.068] }), altDark, [0, 0, 0]);
  const vents = [];
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * TAU;
    vents.push(xf(new THREE.BoxGeometry(0.013, 0.003, 0.018), {
      p: [sets.alt.x + Math.cos(a) * 0.0485, sets.alt.y + Math.sin(a) * 0.0485, zb + 0.042], r: [0, 0, a + Math.PI / 2],
    }));
  }
  addMesh(ag, merge(vents), altDark, [0, 0, 0]);
  const altBracket = extrudeCentered(new THREE.Shape([
    V(0.045, 0.12), V(0.115, 0.12), V(0.13, 0.16), V(0.045, 0.18),
  ]), 0.012, 0.002, 1);
  altBracket.translate(0, 0, zb + 0.06);
  addMesh(ag, altBracket, cast, [0, 0, 0]);
  mk(sets.alt, sets.crank.r / sets.alt.r, ag, (grp) => {
    const nut = new THREE.Mesh(zCyl(0.011, 0.011, 0.01, 6), bolt);
    nut.position.z = -0.017;
    grp.add(nut);
  });
  e.registry.add('alternator', {
    name: 'Alternator',
    subtitle: '12 V · SINGLE-BELT DRIVE',
    description: 'Aluminium-housing alternator high on the intake side of the front cover, driven by the single Poly-V belt at about 2.5× crank speed.',
    specs: ['Ø 65 mm pulley', 'Cast aluminium case', 'Ventilated end cover'],
    group: ag,
    explode: [0.2, 0, -0.16],
    shellMaterials: [altBody, altDark, cast],
    anchor: [sets.alt.x, sets.alt.y, zb + 0.04],
  });

  // A/C compressor, Ø122 mm clutch pulley.
  const cg = new THREE.Group();
  e.root.add(cg);
  const acBody = m.paint(0x24282c, { roughness: 0.5, clearcoat: 0.12, metalness: 0.45 });
  const acSilver = m.machinedAluminum(0xc0c1bd);
  addMesh(cg, xf(zCyl(0.05, 0.05, 0.072, 32), { p: [sets.ac.x, sets.ac.y, zb + 0.055] }), acBody, [0, 0, 0]);
  addMesh(cg, xf(zCyl(0.052, 0.052, 0.01, 32), { p: [sets.ac.x, sets.ac.y, zb + 0.014] }), acSilver, [0, 0, 0]);
  addMesh(cg, roundedBox(0.034, 0.045, 0.046, 0.008, 2), acSilver, [sets.ac.x + 0.035, sets.ac.y + 0.045, zb + 0.06]);
  mk(sets.ac, sets.crank.r / sets.ac.r, cg, (grp) => {
    const clutch = new THREE.Mesh(zCyl(0.055, 0.055, 0.01, 32), acSilver);
    clutch.position.z = -0.016;
    const cap = new THREE.Mesh(zCyl(0.018, 0.018, 0.01, 20), acBody);
    cap.position.z = -0.024;
    grp.add(clutch, cap);
  });
  cg.add(makeHose([
    V(sets.ac.x + 0.035, sets.ac.y + 0.07, zb + 0.06), V(0.24, 0.04, zb + 0.08), V(0.34, -0.01, -0.08),
  ], 0.008, acSilver));
  e.registry.add('ac-compressor', {
    name: 'A/C Compressor',
    subtitle: 'Ø122 mm CLUTCH PULLEY',
    description: 'Air-conditioning compressor low on the accessory side with an electromagnetic clutch and an aluminium hard line; one of six pulleys in the single belt plane.',
    specs: ['Ø 122 mm clutch pulley', 'Electromagnetic clutch', 'Aluminium hard line'],
    group: cg,
    explode: [0.22, 0, -0.16],
    shellMaterials: [acBody, acSilver],
    anchor: [sets.ac.x, sets.ac.y, zb + 0.05],
  });
  e.beltGroup = bg;
  e.registry.add('polyv-belt', {
    name: 'Poly-V Belt & Damper',
    subtitle: 'SINGLE-TRACK · SIX PULLEYS',
    description:
      'Single-track Poly-V belt around the Ø161 aluminium hydraulic vibration damper, Ø113 coolant pump, Ø65 alternator, Ø65 tensioner, Ø70 deflector and Ø122 A/C compressor. One belt plane keeps the installed length short.',
    specs: ['Ø 161 mm crank damper', 'Six pulleys · one belt', 'Hydraulic damper', 'Automatic tensioner'],
    group: bg,
    explode: [0, 0, -0.26],
    shellMaterials: [beltMat, pulleyMat, hubMat, darkSteel, cast, bolt],
    anchor: [0, 0.08, zb],
  });
}

export function buildIntercooler(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const alu = m.castAluminum(0x9fa3a2);
  const tank = m.machinedAluminum(0xb8bab6);
  const pipe = m.stainless(0xb5b5b0);
  const rubber = m.rubber(0x131416);
  const clamp = m.stainless(0xb9b6ac);
  const dark = m.plastic(0x1b1d1f, 0.55);

  // Air-to-air charge cooler: dense finned core with cast end tanks, mounted
  // outboard of the accessory end on two brackets (car-level position implied).
  const cx = 0.365;
  const cy = -0.012;
  const fins = [];
  for (let i = 0; i < 29; i += 1) {
    const z = -0.13 + (i / 28) * 0.26;
    fins.push(xf(roundedBox(0.033, 0.106, 0.0022, 0.0006, 1), { p: [cx, cy, z] }));
  }
  addMesh(g, merge(fins), alu, [0, 0, 0]);
  addMesh(g, roundedBox(0.04, 0.112, 0.026, 0.006, 2), tank, [cx, cy, -0.146]);
  addMesh(g, roundedBox(0.04, 0.112, 0.026, 0.006, 2), tank, [cx, cy, 0.146]);
  // end-tank outlets
  addMesh(g, xf(zCyl(0.021, 0.021, 0.035, 24), { p: [cx, cy, -0.176] }), tank, [0, 0, 0]);
  addMesh(g, xf(zCyl(0.021, 0.021, 0.035, 24), { p: [cx, cy, 0.176] }), tank, [0, 0, 0]);
  // two mounting brackets back to the crankcase skirt
  const br = [];
  for (const z of [-0.115, 0.115]) {
    br.push(cylBetween(V(0.11, -0.02, z), V(cx - 0.024, cy, z), 0.006));
    br.push(xf(roundedBox(0.055, 0.009, 0.024, 0.002, 1), { p: [0.115, -0.02, z] }));
  }
  addMesh(g, merge(br), alu, [0, 0, 0]);
  // neon-free, understated charge pipes: compressor -> cooler -> throttle.
  const hot = [
    V(-0.119, 0.212, 0.225), V(-0.06, 0.255, 0.26), V(0.09, 0.283, 0.282),
    V(0.27, 0.235, 0.284), V(0.36, 0.115, 0.24), V(cx, cy, 0.183),
  ];
  const cold = [
    V(cx, cy, -0.183), V(0.365, 0.035, -0.25), V(0.315, 0.155, -0.33),
    V(0.26, 0.215, -0.335), V(0.215, 0.25, -0.3),
  ];
  g.add(makeHose(hot, 0.0235, pipe));
  g.add(makeHose(cold, 0.0305, rubber));
  bellows(cold, 0.0305, 0.18, 0.8, 7, rubber, g);
  const curve = new THREE.CatmullRomCurve3(hot, false, 'centripetal', 0.5);
  hoseClamp(V(-0.119, 0.212, 0.225), V(0, 1, 0), 0.0235, clamp, g);
  for (const t of [0.05, 0.93]) hoseClamp(curve.getPoint(t), curve.getTangent(t).normalize(), 0.0235, clamp, g);
  const cc = new THREE.CatmullRomCurve3(cold, false, 'centripetal', 0.5);
  for (const t of [0.06, 0.94]) hoseClamp(cc.getPoint(t), cc.getTangent(t).normalize(), 0.0305, clamp, g);
  // diverter valve N249 on the charge pipe
  addMesh(g, xf(zCyl(0.017, 0.017, 0.02, 20).rotateX(Math.PI / 2), { p: [-0.04, 0.265, 0.252] }), dark, [0, 0, 0]);
  addMesh(g, roundedBox(0.018, 0.01, 0.014, 0.002, 1), m.plastic(0x2f8f5b, 0.5), [-0.04, 0.279, 0.252]);

  e.registry.add('intercooler', {
    name: 'Intercooler & Charge Pipes',
    subtitle: 'AIR-TO-AIR · FRONT-MOUNTED',
    description:
      'Air-to-air charge-air cooler with a dense finned core, cast end tanks and the two charge pipes: compressor outlet to the cooler and cooler to the J338 throttle. N249 diverter and G31 sensor sit on the boost pipe.',
    specs: ['Finned air-to-air core', 'Two charge pipes + clamps', 'Bellows hose section', 'N249 diverter valve'],
    group: g,
    explode: [0.35, 0.02, 0],
    shellMaterials: [alu, tank, pipe, rubber, clamp, dark],
    anchor: [cx, cy, 0],
  });
}

export function buildPlumbing(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const hoseMat = m.rubber(0x131416);
  const clamp = m.stainless(0xb5b2a8);
  const cast = m.castAluminum(0xb8bab7);
  const loom = m.plastic(0x121315, 0.62);
  const conn = m.plastic(0x1c1d1f, 0.5);
  const orange = m.plastic(0xe8742a, 0.5);
  const blue = m.plastic(0x2c6fb5, 0.5);
  const white = m.plastic(0xdadbd5, 0.6);

  // Coolant neck/outlet at the chain end with red sensor connectors.
  addMesh(g, roundedBox(0.06, 0.05, 0.034, 0.008, 2), cast, [-0.048, 0.29, 0.258]);
  addMesh(g, xf(zCyl(0.017, 0.017, 0.04, 20), { p: [-0.07, 0.315, 0.282] }), cast, [0, 0, 0]);
  g.add(makeHose([V(-0.07, 0.315, 0.298), V(-0.11, 0.33, 0.36), V(-0.18, 0.31, 0.4)], 0.018, hoseMat));
  hoseClamp(V(-0.07, 0.315, 0.303), V(0, 0, 1), 0.018, clamp, g);
  // radiator-side stub fitting so the hose does not end in mid-air
  addMesh(g, xf(zCyl(0.021, 0.021, 0.014, 20), { p: [-0.18, 0.31, 0.402], r: [Math.PI / 2, 0, 0] }), cast, [0, 0, 0]);
  hoseClamp(V(-0.18, 0.31, 0.392), V(0, 0, 1), 0.018, clamp, g);
  addMesh(g, roundedBox(0.018, 0.016, 0.018, 0.003, 1), m.plastic(0xc4262e, 0.5), [-0.08, 0.322, 0.264]);

  // Breather/PCV hose from the cover to the intake plenum, with an orange collar.
  const pcv = [V(0.055, 0.406, -0.205), V(0.11, 0.395, -0.235), V(0.17, 0.34, -0.215), V(0.198, 0.293, -0.19)];
  g.add(makeHose(pcv, 0.0095, hoseMat));
  hoseClamp(pcv[0], V(1, 0, 0), 0.0095, clamp, g);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0028, 8, 18), orange);
  collar.position.copy(pcv[1]);
  collar.quaternion.setFromUnitVectors(V(0, 0, 1), V(0.8, -0.2, -0.3).normalize());
  g.add(collar);

  // Ignition coil / injector loom across all five coil tops.
  const loomPts = CYL.map((c) => V(0.02, 0.428, c.z));
  const lm = new THREE.Mesh(tube([V(0.02, 0.428, -0.215), ...loomPts, V(0.02, 0.428, 0.215)], 0.006, 90, 10), loom);
  lm.castShadow = true;
  g.add(lm);
  const plugs = [];
  const tabs = [];
  for (const c of CYL) {
    plugs.push(xf(roundedBox(0.018, 0.009, 0.021, 0.003, 1), { p: [0.02, 0.433, c.z] }));
    tabs.push(xf(new THREE.BoxGeometry(0.005, 0.003, 0.008), { p: [0.02, 0.439, c.z] }));
  }
  addMesh(g, merge(plugs), conn, [0, 0, 0]);
  addMesh(g, merge(tabs), blue, [0, 0, 0]);
  // Exhaust-side cam/sensor loom + green N75 connector.
  const loom2 = new THREE.Mesh(tube([
    V(-0.075, 0.34, 0.21), V(-0.079, 0.34, 0.0), V(-0.082, 0.34, -0.14), V(-0.09, 0.3, -0.215),
  ], 0.0068, 70, 10), loom);
  loom2.castShadow = true;
  g.add(loom2);
  addMesh(g, roundedBox(0.026, 0.017, 0.028, 0.004, 1), conn, [-0.075, 0.34, 0.21]);
  addMesh(g, roundedBox(0.012, 0.006, 0.014, 0.002, 1), blue, [-0.075, 0.352, 0.21]);
  // Coolant temperature sensor, oil pressure switch, yellow dipstick already on the block.
  addMesh(g, roundedBox(0.018, 0.02, 0.02, 0.004, 1), white, [-0.088, 0.315, 0.198]);
  addMesh(g, xf(zCyl(0.008, 0.008, 0.03, 12), { p: [-0.114, 0.06, -0.13], r: [0, 0, Math.PI / 2] }), cast, [0, 0, 0]);
  g.add(makeHose([V(0.216, 0.272, -0.19), V(0.16, 0.36, -0.21), V(0.02, 0.415, -0.205)], 0.003, hoseMat));

  e.plumbMats = { hoseMat, clamp, cast, loom, conn, orange, blue, white };
  e.registry.add('hoses-harness', {
    name: 'Hoses, Sensors & Harness',
    subtitle: 'COOLANT · PCV · BOOST CONTROL · LOOM',
    description:
      'Black coolant and breather hoses with worm-drive clamps, the five-way coil/injector loom with blue locks, the exhaust-side cam-sensor loom, green N75 connector, red coolant sensor plug and orange PCV collar.',
    specs: ['Coolant + PCV hoses', 'Five-way coil loom', 'Red / green / orange connectors', 'Hose clamps + sensor plugs'],
    group: g,
    explode: [0.22, 0.2, 0.12],
    shellMaterials: [hoseMat, clamp, cast, loom, conn, orange, blue, white],
    anchor: [0.1, 0.36, 0.1],
  });
}
