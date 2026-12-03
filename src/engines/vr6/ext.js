import * as THREE from 'three';
import {
  addMesh, roundedBox, extrudeCentered, boltField, gearGeometry, makeHose, pipeGeometry,
} from '../../kit/geometry.js';
import { makeLabelTexture } from '../../kit/materials.js';
import { DIM, CYL } from './config.js';
import { DEG, TAU, V, xf, merge, zCyl, latheZ, circlesHull, loopBand, basisQuat, tube, cylBetween } from './util.js';

const QX = (a) => new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), a);
const QZ = (a) => new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a);
const Y = V(0, 1, 0);

function clampAt(point, dir, r, mat, parent) {
  const t = new THREE.Mesh(new THREE.TorusGeometry(r * 1.05, r * 0.12, 6, 18), mat);
  t.position.copy(point);
  t.quaternion.setFromUnitVectors(V(0, 0, 1), dir.clone().normalize());
  t.castShadow = true;
  parent.add(t);
}

export function buildIntake(e) {
  const m = e.mats;
  const g = new THREE.Group();
  g.position.y = DIM.topShift;
  e.root.add(g);
  const cast = m.castAluminum(0xb9bbba);
  const satin = m.standard(0xb7bab9, {
    roughness: 0.49, metalness: 0.5, roughnessMap: m.castRoughness, envMapIntensity: 0.9,
  });
  const machined = m.machinedAluminum(0xc6c8c5);
  const dark = m.plastic(0x17191a, 0.55);
  const bolt = m.forgedSteel(0xb0b3b3);
  const rubber = m.rubber(0x151719);
  const clampMat = m.stainless(0xb0aea7);
  const label = makeLabelTexture(['VR6', '2.8 L  ·  12 VALVE'], {
    width: 512, height: 192, bg: '#bfc2c0', fg: '#232627', accent: '#7f8789', stripe: false, align: 'center',
  });
  const labelMat = new THREE.MeshStandardMaterial({ map: label, roughness: 0.5, metalness: 0.25, envMapIntensity: 0.6 });

  // Long cast plenum on the intake (+X) side, with six broad ribbed runners.
  const plenum = latheZ([
    [0, -0.19], [0.028, -0.19], [0.038, -0.182], [0.042, -0.164],
    [0.042, 0.164], [0.038, 0.182], [0.028, 0.19], [0, 0.19],
  ], 42);
  plenum.scale(1.3, 1, 1);
  plenum.translate(0.198, 0.254, 0);
  const parts = [plenum];
  for (const c of CYL) {
    const pts = [
      V(0.094, 0.264, c.z), V(0.124, 0.283, c.z), V(0.158, 0.286, c.z),
      V(0.183, 0.27, c.z), V(0.198, 0.252, c.z),
    ];
    parts.push(tube(pts, 0.0185, 42, 14));
    parts.push(xf(roundedBox(0.011, 0.054, 0.052, 0.003, 2), { p: [0.097, 0.264, c.z] }));
  }
  // Six ribs over the runners: the ribbed cover seen on the 12V manifold.
  for (let i = 0; i < 6; i += 1) {
    const z = -0.142 + i * 0.0568;
    parts.push(xf(roundedBox(0.046, 0.012, 0.03, 0.003, 2), { p: [0.163, 0.297, z], r: [0, 0, -0.22] }));
  }
  parts.push(xf(roundedBox(0.013, 0.009, 0.33, 0.002, 2), { p: [0.163, 0.295, 0] }));
  addMesh(g, merge(parts), cast, [0, 0, 0]);
  const bands = [];
  for (const z of [-0.132, -0.044, 0.044, 0.132]) {
    const t = new THREE.TorusGeometry(0.0426, 0.0028, 7, 36);
    t.scale(1.3, 1, 1);
    t.translate(0.198, 0.254, z);
    bands.push(t);
  }
  addMesh(g, merge(bands), machined, [0, 0, 0]);
  const bolts = [];
  for (const c of CYL) for (const dz of [-0.022, 0.022]) {
    bolts.push({ position: V(0.104, 0.264 + dz, c.z), quaternion: QZ(-Math.PI / 2), scale: 1.1 });
  }
  g.add(boltField(bolts, bolt));
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.037), labelMat);
  badge.quaternion.copy(basisQuat(V(0, 0, -1), V(-1, 0, 0)));
  badge.position.set(0.198, 0.2978, 0);
  g.add(badge);
  // Idle / MAP hardware.
  addMesh(g, roundedBox(0.026, 0.024, 0.034, 0.005, 2), dark, [0.225, 0.27, 0.135]);
  addMesh(g, xf(zCyl(0.008, 0.008, 0.028, 14), { p: [0.213, 0.288, -0.145] }), machined, [0, 0, 0]);

  e.intakeMats = { cast, satin, machined, dark, bolt, labelMat };
  e.registry.add('intake-manifold', {
    name: 'Upper Intake Manifold',
    subtitle: 'SIX RIBBED RUNNERS · CAST ALLOY',
    description:
      'Cross-flow upper intake: six broad cast runners leave the intake side of the single head and feed a long side plenum. Raised ribs and the VR6 2.8 L badge echo the 12V ABV manifold.',
    specs: ['6 tuned runners', 'Ribbed cast-alloy cover', 'Side plenum', 'MAP + idle hardware'],
    group: g,
    explode: [0.3, 0.12, 0],
    shellMaterials: [cast, satin, machined, dark, labelMat],
    anchor: [0.17, 0.27, 0],
  });

  // Throttle body + large corrugated inlet hose (intake end, -Z).
  const tg = new THREE.Group();
  tg.position.y = DIM.topShift;
  e.root.add(tg);
  const tbMat = m.castAluminum(0xb5b8b6);
  const tbParts = [
    xf(zCyl(0.039, 0.039, 0.05, 32), { p: [0.198, 0.254, -0.211] }),
    xf(zCyl(0.046, 0.046, 0.01, 32), { p: [0.198, 0.254, -0.184] }),
    xf(zCyl(0.047, 0.047, 0.01, 32), { p: [0.198, 0.254, -0.238] }),
  ];
  addMesh(tg, merge(tbParts), tbMat, [0, 0, 0]);
  const motor = new THREE.Mesh(roundedBox(0.03, 0.03, 0.034, 0.005, 2), dark);
  motor.position.set(0.243, 0.267, -0.214);
  tg.add(motor);
  const ductPts = [
    V(0.198, 0.254, -0.245), V(0.2, 0.254, -0.29), V(0.232, 0.265, -0.335), V(0.29, 0.274, -0.35),
  ];
  const duct = new THREE.Mesh(tube(ductPts, 0.033, 54, 18), rubber);
  duct.castShadow = true;
  tg.add(duct);
  const curve = new THREE.CatmullRomCurve3(ductPts, false, 'centripetal', 0.5);
  const rings = [];
  for (let i = 0; i < 8; i += 1) {
    const t = 0.14 + (i / 7) * 0.8;
    const tor = new THREE.TorusGeometry(0.0335, 0.004, 7, 24);
    tor.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), curve.getTangent(t)));
    const p = curve.getPoint(t);
    tor.translate(p.x, p.y, p.z);
    rings.push(tor);
  }
  addMesh(tg, merge(rings), rubber, [0, 0, 0]);
  clampAt(curve.getPoint(0.03), curve.getTangent(0.03), 0.0335, clampMat, tg);
  // Closed ribbed airbox / filter cap so the inlet does not end as an open tube.
  const endP = curve.getPoint(1);
  const tangent = curve.getTangent(1).normalize();
  const filter = new THREE.Mesh(zCyl(0.043, 0.043, 0.04, 28), dark);
  filter.quaternion.setFromUnitVectors(V(0, 0, 1), tangent);
  filter.position.copy(endP).addScaledVector(tangent, 0.018);
  filter.castShadow = true;
  tg.add(filter);
  const filterRibs = [];
  for (let i = 0; i < 4; i += 1) {
    const r = new THREE.TorusGeometry(0.0435, 0.0022, 6, 26);
    r.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), tangent));
    const p = endP.clone().addScaledVector(tangent, 0.004 + i * 0.010);
    r.translate(p.x, p.y, p.z);
    filterRibs.push(r);
  }
  addMesh(tg, merge(filterRibs), dark, [0, 0, 0]);
  e.registry.add('throttle-intake-duct', {
    name: 'Throttle Body & Inlet Hose',
    subtitle: '60 mm · CORRUGATED DUCT',
    description: 'Side-mounted throttle body with a ribbed rubber inlet hose and metal worm-drive clamp, feeding the long VR6 plenum.',
    specs: ['Ø 60 mm throttle', 'Corrugated inlet hose', 'Worm-drive clamps'],
    group: tg,
    explode: [0.14, 0.1, -0.22],
    shellMaterials: [tbMat, dark, rubber],
    anchor: [0.2, 0.254, -0.26],
  });
}

export function buildExhaust(e) {
  const m = e.mats;
  const g = new THREE.Group();
  g.position.y = DIM.topShift;
  e.root.add(g);
  const ss = m.stainless(0xb7b2a7);
  const heat = m.stainless(0xa29c90, true);
  const flange = m.machinedAluminum(0xa9aaa5);
  const bolt = m.forgedSteel(0xa9acab);
  const dark = m.plastic(0x1a1c1d, 0.55);
  const collector = V(-0.189, -0.002, 0.237);
  const prim = [];
  for (const c of CYL) {
    const p0 = V(-0.095, 0.264, c.z);
    const p1 = V(-0.126, 0.256, c.z);
    const p2 = V(-0.16, 0.17, c.z * 0.72);
    const p3 = V(-0.185, 0.07, c.z * 0.35 + 0.07);
    prim.push(tube([p0, p1, p2, p3, collector.clone().add(V(0, 0.006 + c.index * 0.0015, -0.03 + c.index * 0.011))],
      0.018, 52, 14));
  }
  prim.push(tube([
    collector.clone().add(V(0, 0.006, -0.03)), collector.clone().add(V(0, 0, 0.01)),
    collector.clone().add(V(0, 0, 0.075)),
  ], 0.031, 26, 16));
  addMesh(g, merge(prim), ss, [0, 0, 0]);
  const flangeParts = [xf(roundedBox(0.008, 0.068, 0.345, 0.003, 2), { p: [-0.099, 0.264, 0] })];
  for (const c of CYL) flangeParts.push(xf(roundedBox(0.011, 0.055, 0.05, 0.003, 2), { p: [-0.102, 0.264, c.z] }));
  addMesh(g, merge(flangeParts), flange, [0, 0, 0]);
  const hb = [];
  for (const c of CYL) for (const dz of [-0.019, 0.019]) {
    hb.push({ position: V(-0.108, 0.264 + dz, c.z), quaternion: QZ(Math.PI / 2), scale: 1.15 });
  }
  g.add(boltField(hb, bolt));
  const cb = [];
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * TAU + Math.PI / 4;
    cb.push({ position: V(collector.x + Math.cos(a) * 0.033, collector.y + Math.sin(a) * 0.033, collector.z + 0.08),
      quaternion: QZ(Math.PI / 2), scale: 1.25 });
  }
  g.add(boltField(cb, bolt));
  addMesh(g, xf(zCyl(0.043, 0.043, 0.009, 30), { p: [collector.x, collector.y, collector.z + 0.078] }), flange, [0, 0, 0]);
  // Stamped heat shield with three slots.
  const sh = new THREE.Shape();
  [[-0.128, 0.22], [-0.18, 0.16], [-0.221, 0.055], [-0.228, 0.02], [-0.215, 0.018],
    [-0.208, 0.052], [-0.17, 0.152], [-0.124, 0.208]]
    .forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  sh.closePath();
  const shield = extrudeCentered(sh, 0.26, 0.0015, 1, 4);
  addMesh(g, shield, heat, [0, 0, 0]);
  const slots = [];
  for (let i = 0; i < 4; i += 1) {
    const t = i / 3;
    slots.push(xf(roundedBox(0.003, 0.004, 0.09, 0.0012, 1), {
      p: [-0.201 - t * 0.016, 0.155 - t * 0.11, 0], r: [0, 0, -0.8 - t * 0.2],
    }));
  }
  addMesh(g, merge(slots), dark, [0, 0, 0]);
  // O2 sensor and lead.
  addMesh(g, cylBetween(V(-0.2, 0.01, 0.24), V(-0.235, 0.055, 0.255), 0.0088, 12), m.darkSteel(0x8f9395), [0, 0, 0]);
  const lead = new THREE.Mesh(tube([
    V(-0.235, 0.055, 0.255), V(-0.248, 0.09, 0.27), V(-0.19, 0.19, 0.32), V(-0.12, 0.29, 0.32),
  ], 0.0023, 34, 6), dark.clone());
  g.add(lead);
  e.exhMats = { ss, heat, flange, bolt, dark, leadMat: lead.material };
  e.registry.add('exhaust-manifold', {
    name: 'Six-into-One Header',
    subtitle: 'STAINLESS · CROSS-FLOW',
    description:
      'Six equal-ish stainless primaries leave the exhaust side of the shared head and merge into one collector on the rear side. A stamped heat shield and upstream oxygen sensor sit over the bank of pipes.',
    specs: ['6-into-1 stainless', 'Cross-flow exhaust side', 'Stamped heat shield', 'Upstream O2 sensor'],
    group: g,
    explode: [-0.32, 0.04, 0.1],
    shellMaterials: [ss, heat, flange, bolt, dark, lead.material],
    anchor: [-0.18, 0.13, 0.1],
  });
  e.collectorLocal = collector.clone().add(V(0, 0, 0.08));
}

function pulleyGeo(rOuter, width) {
  const p = [
    [0, -width / 2], [rOuter - 0.004, -width / 2], [rOuter, -width / 2 + 0.002],
    [rOuter, width / 2 - 0.002], [rOuter - 0.004, width / 2], [rOuter * 0.5, width / 2],
    [rOuter * 0.5, width / 2 - 0.003], [0, width / 2 - 0.003],
  ];
  const out = [latheZ(p, 36)];
  for (let i = 0; i < 6; i += 1) {
    const rim = zCyl(rOuter + 0.0006, rOuter + 0.0006, 0.0012, 36);
    rim.translate(0, 0, -width / 2 + 0.0045 + i * ((width - 0.009) / 5));
    out.push(rim);
  }
  return merge(out);
}

export function buildFrontDrive(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const zb = DIM.beltZ - 0.024;
  const pulleyMat = m.standard(0x303335, { roughness: 0.54, metalness: 0.65, envMapIntensity: 0.8 });
  const hubMat = m.machinedAluminum(0xb6b8b5);
  const beltMat = m.rubber(0x111315);
  const cast = m.castAluminum(0xa8acab);
  const bolt = m.forgedSteel(0xa8abaa);
  const dark = m.plastic(0x1b1d1f, 0.5);
  e.pulleys = [];

  const sets = {
    crank: { x: 0, y: 0, r: 0.057 },
    ps: { x: -0.142, y: 0.052, r: 0.047 },
    alt: { x: 0.143, y: 0.069, r: 0.034 },
    idler: { x: 0.014, y: 0.169, r: 0.024 },
    tension: { x: -0.118, y: -0.05, r: 0.025 },
  };
  const hull = circlesHull(Object.values(sets).map((s) => ({ x: s.x, y: s.y, r: s.r + 0.001 })), 56);
  const belt = new THREE.Mesh(loopBand(hull, 0.02, 0.0045,
    (sh, w) => extrudeCentered(sh, w, 0.0004, 1, 4)), beltMat);
  belt.position.z = zb;
  belt.castShadow = true;
  g.add(belt);

  const mk = (s, ratio, parent, extra) => {
    const pg = new THREE.Group();
    pg.position.set(s.x, s.y, zb);
    const body = new THREE.Mesh(pulleyGeo(s.r, 0.024), pulleyMat);
    body.castShadow = true;
    pg.add(body);
    if (extra) extra(pg);
    parent.add(pg);
    e.pulleys.push({ group: pg, ratio });
    return pg;
  };
  mk(sets.crank, 1, g, (pg) => {
    const outer = new THREE.Mesh(zCyl(0.061, 0.061, 0.012, 44), m.standard(0x24272a, {
      roughness: 0.5, metalness: 0.55, envMapIntensity: 0.85,
    }));
    const ring = new THREE.Mesh(zCyl(0.045, 0.045, 0.01, 36), m.standard(0x303437, {
      roughness: 0.55, metalness: 0.6, envMapIntensity: 0.9,
    }));
    ring.position.z = -0.011;
    const hub = new THREE.Mesh(zCyl(0.024, 0.024, 0.014, 26), hubMat);
    hub.position.z = -0.016;
    const center = new THREE.Mesh(zCyl(0.01, 0.01, 0.01, 6), bolt);
    center.position.z = -0.024;
    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.011, 0.012), hubMat);
    notch.position.set(0, 0.054, 0);
    pg.add(outer, ring, hub, center, notch);
  });
  const hubDetail = (pg, r) => {
    const hub = new THREE.Mesh(zCyl(r * 0.34, r * 0.34, 0.016, 18), hubMat);
    hub.position.z = -0.016;
    const nut = new THREE.Mesh(zCyl(0.006, 0.006, 0.01, 6), bolt);
    nut.position.z = -0.026;
    pg.add(hub, nut);
  };
  mk(sets.idler, sets.crank.r / sets.idler.r, g, (pg) => hubDetail(pg, sets.idler.r));
  mk(sets.tension, sets.crank.r / sets.tension.r, g, (pg) => hubDetail(pg, sets.tension.r));
  // Spring tensioner arm and its pivot bolt.
  addMesh(g, cylBetween(V(-0.086, -0.124, zb), V(-0.118, -0.05, zb), 0.007, 12), cast, [0, 0, 0]);
  addMesh(g, xf(zCyl(0.011, 0.011, 0.02, 18), { p: [-0.086, -0.124, zb] }), bolt, [0, 0, 0]);

  // Alternator with finned housing and bracket.
  const ag = new THREE.Group();
  e.root.add(ag);
  addMesh(ag, xf(zCyl(0.055, 0.055, 0.052, 32), { p: [sets.alt.x, sets.alt.y, zb + 0.038] }), cast, [0, 0, 0]);
  addMesh(ag, xf(zCyl(0.052, 0.052, 0.022, 32), { p: [sets.alt.x, sets.alt.y, zb + 0.067] }), dark, [0, 0, 0]);
  const vents = [];
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * TAU;
    vents.push(xf(new THREE.BoxGeometry(0.013, 0.003, 0.016), {
      p: [sets.alt.x + Math.cos(a) * 0.056, sets.alt.y + Math.sin(a) * 0.056, zb + 0.044],
      r: [0, 0, a + Math.PI / 2],
    }));
  }
  addMesh(ag, merge(vents), dark, [0, 0, 0]);
  mk(sets.alt, sets.crank.r / sets.alt.r, ag);

  // Power steering pump low on the exhaust side.
  const pg = new THREE.Group();
  e.root.add(pg);
  addMesh(pg, xf(zCyl(0.054, 0.054, 0.058, 30), { p: [sets.ps.x, sets.ps.y, zb + 0.043] }), cast, [0, 0, 0]);
  for (let i = 0; i < 8; i += 1) {
    const t = i / 7;
    addMesh(pg, roundedBox(0.008, 0.048, 0.006, 0.002, 1),
      m.machinedAluminum(0xc0c2bd), [sets.ps.x - 0.03 + t * 0.06, sets.ps.y, zb + 0.073]);
  }
  mk(sets.ps, sets.crank.r / sets.ps.r, pg);

  // Black plastic belt guard over the upper run.
  const cs = new THREE.Shape();
  cs.moveTo(-0.088, 0.11);
  cs.quadraticCurveTo(-0.06, 0.208, 0.016, 0.202);
  cs.quadraticCurveTo(0.08, 0.198, 0.084, 0.11);
  cs.closePath();
  const coverMat = m.plastic(0x17191a, 0.6);
  const cover = new THREE.Mesh(extrudeCentered(cs, 0.014, 0.002, 2), coverMat);
  cover.position.z = zb - 0.024;
  g.add(cover);
  const ribsG = [];
  for (let i = 0; i < 4; i += 1) {
    ribsG.push(xf(roundedBox(0.1 - i * 0.012, 0.003, 0.004, 0.001, 1),
      { p: [0, 0.135 + i * 0.016, zb - 0.032] }));
  }
  addMesh(g, merge(ribsG), coverMat, [0, 0, 0]);
  const gb = [];
  for (const [x, y] of [[-0.07, 0.13], [0.07, 0.13], [0, 0.195]]) {
    gb.push({ position: V(x, y, zb - 0.032), quaternion: QX(-Math.PI / 2), scale: 1.1 });
  }
  g.add(boltField(gb, bolt));

  e.registry.add('accessory-drive', {
    name: 'Accessory Belt Drive',
    subtitle: '6-RIB SERPENTINE · ACCESSORY END',
    description:
      'The exposed end of the VR6 carries a six-rib serpentine belt around the crank damper, water pump, alternator, power-steering pump and spring tensioner. The cam chain is on the opposite, transmission end.',
    specs: ['6-rib serpentine belt', 'Crank damper Ø 122 mm', 'Alternator + PS pump', 'Plastic belt guard'],
    group: g,
    explode: [0, 0, -0.25],
    shellMaterials: [coverMat],
    anchor: [0, 0.09, zb],
  });
  e.registry.add('alternator', {
    name: 'Alternator',
    subtitle: '12 V · FINNED HOUSING',
    description: 'Finned aluminium alternator high on the intake side of the accessory end, spun by the serpentine belt at about 1.7× crank speed.',
    specs: ['12 V charging', 'Finned case', 'Belt ratio ≈ 1.7 : 1'],
    group: ag,
    explode: [0.18, 0.05, -0.18],
    shellMaterials: [cast, dark],
    anchor: [sets.alt.x, sets.alt.y, zb + 0.04],
  });
  e.registry.add('power-steering-pump', {
    name: 'Power Steering Pump',
    subtitle: 'BELT-DRIVEN · CAST ALLOY',
    description: 'Cast power-steering pump low on the exhaust side, sharing the crank damper belt with the alternator.',
    specs: ['Hydraulic pump', 'Belt driven', 'Cast housing'],
    group: pg,
    explode: [-0.2, -0.03, -0.18],
    shellMaterials: [cast],
    anchor: [sets.ps.x, sets.ps.y, zb + 0.04],
  });
}

export function buildPlumbing(e) {
  const m = e.mats;
  const g = new THREE.Group();
  g.position.y = DIM.topShift;
  e.root.add(g);
  const hose = m.rubber(0x141719);
  const clamp = m.stainless(0xb1afa8);
  const cast = m.castAluminum(0xb0b3b1);
  const loom = m.plastic(0x121416, 0.6);
  const red = m.silicone(0xb02326);
  const black = m.plastic(0x1b1d1f, 0.5);

  // Thermostat neck and upper radiator hose at the chain (+Z) end.
  addMesh(g, roundedBox(0.052, 0.038, 0.03, 0.006, 2), cast, [-0.072, 0.286, 0.19]);
  addMesh(g, xf(zCyl(0.015, 0.015, 0.034, 18), { p: [-0.086, 0.308, 0.216] }), cast, [0, 0, 0]);
  const rad = makeHose([
    V(-0.086, 0.308, 0.229), V(-0.11, 0.32, 0.29), V(-0.18, 0.3, 0.35), V(-0.245, 0.25, 0.39),
  ], 0.0165, hose);
  g.add(rad);
  clampAt(V(-0.086, 0.308, 0.233), V(0, 0, 1), 0.0165, clamp, g);
  // PCV breather to the intake plenum.
  const pcv = makeHose([
    V(-0.055, 0.338, -0.175), V(-0.04, 0.371, -0.21), V(0.08, 0.37, -0.213), V(0.183, 0.274, -0.17),
  ], 0.0088, hose);
  g.add(pcv);
  clampAt(V(-0.055, 0.338, -0.177), V(-1, 0, 0), 0.0088, clamp, g);
  // Heater hoses (two small lines crossing the rear of the head).
  g.add(makeHose([
    V(0.084, 0.3, 0.176), V(0.12, 0.35, 0.22), V(0.18, 0.35, 0.28), V(0.235, 0.31, 0.32),
  ], 0.0075, hose));
  g.add(makeHose([
    V(-0.084, 0.298, 0.176), V(-0.1, 0.34, 0.23), V(-0.16, 0.35, 0.29), V(-0.22, 0.31, 0.33),
  ], 0.0075, hose));
  // Red plug leads arcing over the cover (a strong 12V visual cue).
  for (const c of CYL) {
    const lead = new THREE.Mesh(tube([
      V(0.087, 0.332, c.z), V(0.075, 0.355, c.z + 0.008), V(0.02, 0.359, c.z + 0.018),
      V(-0.045, 0.352, c.z + 0.02), V(-0.085, 0.333, c.z + 0.015),
    ], 0.0032, 38, 7), red);
    lead.castShadow = true;
    g.add(lead);
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.007, 0.015, 12), red);
    boot.position.set(-0.085, 0.331, c.z + 0.015);
    g.add(boot);
  }
  // Main harness and connector blocks along the intake rail.
  const mainLoom = new THREE.Mesh(tube([
    V(0.106, 0.312, -0.19), V(0.118, 0.306, -0.09), V(0.118, 0.306, 0.09),
    V(0.118, 0.306, 0.19), V(0.15, 0.29, 0.25),
  ], 0.0055, 60, 8), loom);
  mainLoom.castShadow = true;
  g.add(mainLoom);
  const connectors = [];
  for (const c of CYL) connectors.push(xf(roundedBox(0.013, 0.011, 0.018, 0.002, 1), { p: [0.112, 0.313, c.z] }));
  addMesh(g, merge(connectors), black, [0, 0, 0]);
  // Coil / distributor pack on the transmission end of the cover.
  addMesh(g, roundedBox(0.048, 0.03, 0.06, 0.006, 2), black, [0.0, 0.362, 0.176]);
  // Coolant temperature and oil pressure senders.
  addMesh(g, xf(zCyl(0.008, 0.008, 0.026, 12), { p: [-0.099, 0.3, 0.12] }), black, [0, 0, 0]);
  addMesh(g, xf(zCyl(0.007, 0.007, 0.022, 12), { p: [-0.105, 0.0, -0.11], r: [0, 0, Math.PI / 2] }), cast, [0, 0, 0]);
  // Ground strap.
  g.add(makeHose([
    V(0.09, -0.05, 0.16), V(0.16, -0.12, 0.2), V(0.26, -0.22, 0.19),
  ], 0.005, m.standard(0xa27645, { roughness: 0.48, metalness: 0.85, envMapIntensity: 0.9 })));

  e.plumbMats = { hose, clamp, cast, loom, red, black };
  e.registry.add('hoses-and-leads', {
    name: 'Hoses & Ignition Leads',
    subtitle: 'COOLANT · PCV · RED PLUG LEADS',
    description:
      'Radiator and heater hoses with worm-drive clamps, a PCV breather hose, the main injector loom and six red plug leads looping over the single narrow cover to the distributor on the transmission end.',
    specs: ['Red 12V plug leads', 'Coolant + PCV hoses', 'Injector harness', 'Distributor pack'],
    group: g,
    explode: [0.16, 0.19, 0.13],
    shellMaterials: [hose, clamp, cast, loom, red, black],
    anchor: [0.1, 0.33, 0.08],
  });
}
