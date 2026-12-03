import * as THREE from 'three';
import {
  addMesh, roundedBox, extrudeCentered, boltField, makeHose, ringGeometry,
} from '../../kit/geometry.js';
import { CYL, DIM, BELT } from './config.js';
import { TAU, V, xf, merge, zCyl, latheZ, circlesHull, loopBand, basisQuat } from './util.js';
import { plenumPlaque } from './labels.js';

const UPQ = (ang, axis = 'x') => new THREE.Quaternion().setFromAxisAngle(
  axis === 'x' ? V(1, 0, 0) : axis === 'z' ? V(0, 0, 1) : V(0, 1, 0), ang);
const Y = V(0, 1, 0);

function tube(points, radius, seg = 56, rad = 14) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.5), seg, radius, rad, false);
}

function cylBetween(a, b, r, seg = 12) {
  const d = new THREE.Vector3().subVectors(b, a);
  const g = new THREE.CylinderGeometry(r, r, d.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d.clone().normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
}

function hoseClamp(point, dir, r, mat, parent) {
  const t = new THREE.Mesh(new THREE.TorusGeometry(r * 1.07, r * 0.13, 6, 20), mat);
  t.position.copy(point);
  t.quaternion.setFromUnitVectors(V(0, 0, 1), dir.clone().normalize());
  t.castShadow = true;
  parent.add(t);
  const b = new THREE.Mesh(new THREE.BoxGeometry(r * 0.55, r * 0.5, r * 0.5), mat);
  b.position.copy(point).add(V(0, r * 1.18, 0));
  parent.add(b);
}

export function buildIntake(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const cast = m.castAluminum(0xc1c3bf);
  const machined = m.machinedAluminum(0xd0d2ce);
  const boltMat = m.forgedSteel(0xb4b7b8);
  const dark = m.plastic(0x17191b, 0.55);
  const plaqueMat = new THREE.MeshStandardMaterial({ map: plenumPlaque(), roughness: 0.5, metalness: 0.55 });

  // Six-runner cast log plenum on the intake (+X) side, as in shot-06/07.
  const px = 0.255;
  const py = 0.266;
  const plenum = latheZ([
    [0, -0.275], [0.027, -0.279], [0.039, -0.269], [0.044, -0.25], [0.044, 0.25],
    [0.039, 0.269], [0.027, 0.279], [0, 0.275],
  ], 44);
  plenum.scale(1.25, 1.0, 1);
  plenum.translate(px, py, 0);
  const parts = [plenum];
  for (const c of CYL) {
    // Each runner leaves the head port, arches over, then drops into the log.
    parts.push(tube([
      V(0.111, 0.274, c.z),      V(0.139, 0.293, c.z), V(0.17, 0.297, c.z),
      V(0.194, 0.283, c.z), V(0.202, 0.268, c.z),
    ], 0.0185, 56, 16));
    parts.push(xf(roundedBox(0.012, 0.06, 0.07, 0.004, 2), { p: [0.113, 0.274, c.z] }));
  }
  // Raised top spine, bearing caps and casting ribs along the plenum.
  parts.push(xf(roundedBox(0.05, 0.024, 0.52, 0.007, 2), { p: [px, py + 0.05, 0] }));
  for (let i = 0; i < 7; i += 1) {
    parts.push(xf(roundedBox(0.013, 0.014, 0.012, 0.003, 1), { p: [px, py + 0.067, -0.225 + i * 0.075] }));
    parts.push(xf(roundedBox(0.07, 0.008, 0.01, 0.002, 1), { p: [px, py - 0.048, -0.21 + i * 0.07] }));
  }
  addMesh(g, merge(parts), cast, [0, 0, 0]);
  // Machined seam bands at the throttle end and each runner boss.
  const bands = [];
  for (const z of [-0.25, 0.25]) {
    const t = new THREE.TorusGeometry(0.045, 0.0035, 8, 36);
    t.scale(1.25, 1.0, 1);
    t.translate(px, py, z);
    bands.push(t);
  }
  addMesh(g, merge(bands), machined, [0, 0, 0]);
  const bolts = [];
  for (const c of CYL) for (const dz of [-0.028, 0.028]) for (const y of [0.251, 0.298]) {
    bolts.push({ position: V(0.121, y, c.z + dz), quaternion: UPQ(-Math.PI / 2, 'z'), scale: 1.15 });
  }
  g.add(boltField(bolts, boltMat));
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.023), plaqueMat);
  plaque.quaternion.copy(basisQuat(V(0, 0, -1), V(-1, 0, 0)));
  plaque.position.set(px, py + 0.065, 0.15);
  g.add(plaque);
  // MAP sensor and TRAC solenoid at the rear of the log.
  addMesh(g, roundedBox(0.03, 0.025, 0.042, 0.005, 2), dark, [px + 0.015, py + 0.065, 0.225]);
  addMesh(g, roundedBox(0.022, 0.02, 0.026, 0.004, 2), dark, [px - 0.03, py + 0.062, 0.205]);
  e.intakeMats = { cast, machined, boltMat, dark, plaqueMat };
  e.registry.add('intake-manifold', {
    name: 'Intake Manifold',
    subtitle: '6-RUNNER · CAST ALUMINIUM PLENUM',
    description:
      'Long cast-aluminium log plenum with six separate curved runners feeding the 24-valve head, a raised spine with cast-in 2JZ-GTE plaque, and the MAP/TRAC fittings. Throttle body sits at the front (timing) end.',
    specs: ['6 individual runners', 'Log plenum, cast aluminium', 'MAP + TRAC sensors', '24 flange bolts'],
    group: g,
    explode: [0.36, 0.1, 0],
    shellMaterials: [cast, machined, boltMat, dark, plaqueMat],
    anchor: [px, py, 0],
  });

  // Throttle body, sub-throttle (TRAC) and ribbed charge-air inlet hose.
  const tg = new THREE.Group();
  e.root.add(tg);
  const tbMat = m.castAluminum(0xb9bbb7);
  const tbDark = m.plastic(0x1b1d1f, 0.5);
  const rubber = m.rubber(0x121315);
  const clampMat = m.stainless(0xb8b4aa);
  const tz = -0.294;
  const tb = [
    xf(zCyl(0.0405, 0.0405, 0.062, 36), { p: [px, py, tz] }),
    xf(zCyl(0.048, 0.048, 0.012, 36), { p: [px, py, tz + 0.034] }),
    xf(zCyl(0.044, 0.044, 0.01, 32), { p: [px, py, tz - 0.037] }),
    xf(roundedBox(0.038, 0.034, 0.036, 0.006, 2), { p: [px + 0.055, py + 0.011, tz] }),
  ];
  addMesh(tg, merge(tb), tbMat, [0, 0, 0]);
  addMesh(tg, roundedBox(0.026, 0.026, 0.03, 0.005, 2), tbDark, [px + 0.081, py + 0.011, tz]);
  const ductPts = [
    V(px, py, tz - 0.046), V(px + 0.008, py + 0.005, -0.35),
    V(px + 0.05, py - 0.03, -0.397), V(px + 0.12, py - 0.062, -0.408),
  ];
  const duct = new THREE.Mesh(tube(ductPts, 0.0345, 56, 20), rubber);
  duct.castShadow = true;
  tg.add(duct);
  const curve = new THREE.CatmullRomCurve3(ductPts, false, 'centripetal', 0.5);
  const rings = [];
  for (let i = 0; i < 9; i += 1) {
    const t = 0.13 + (i / 8) * 0.82;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t).normalize();
    const tor = new THREE.TorusGeometry(0.0345, 0.0042, 8, 28);
    tor.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), tan));
    tor.translate(p.x, p.y, p.z);
    rings.push(tor);
  }
  addMesh(tg, merge(rings), rubber, [0, 0, 0]);
  hoseClamp(curve.getPoint(0.03), curve.getTangent(0.03), 0.0345, clampMat, tg);
  e.tbMats = { tbMat, tbDark, rubber, clampMat };
  e.registry.add('throttle-body', {
    name: 'Throttle Body & Inlet',
    subtitle: 'TRAC SUB-THROTTLE · CHARGE HOSE',
    description: 'Front-mounted cast throttle body with the traction-control sub-throttle and a large ribbed black charge-air hose linking the intercooler to the plenum.',
    specs: ['Ø 60 mm throttle bore', 'TRAC sub-throttle', 'Ribbed 68 mm charge hose', 'Worm-drive clamps'],
    group: tg,
    explode: [0.12, 0.03, -0.22],
    shellMaterials: [tbMat, tbDark, rubber, clampMat],
    anchor: [px, py, tz],
  });

  // Fuel rail and six port injectors.
  const fg = new THREE.Group();
  e.root.add(fg);
  const rail = m.machinedAluminum(0xc5c7c3);
  const inj = m.plastic(0x1c1e20, 0.5);
  const tabs = m.plastic(0xd8a52c, 0.5);
  const fparts = [
    xf(roundedBox(0.017, 0.017, 0.52, 0.004, 2), { p: [0.158, 0.354, 0] }),
    xf(zCyl(0.008, 0.008, 0.05, 14), { p: [0.158, 0.354, 0.27] }),
  ];
  const injParts = [];
  const tabParts = [];
  for (const c of CYL) {
    // Injector tip ends inside the runner wall; the machined boss makes the
    // port visible even when the front runner is hidden by the timing cover.
    injParts.push(cylBetween(V(0.153, 0.351, c.z), V(0.141, 0.294, c.z), 0.008));
    injParts.push(xf(roundedBox(0.017, 0.012, 0.022, 0.003, 1), { p: [0.16, 0.35, c.z] }));
    tabParts.push(xf(new THREE.BoxGeometry(0.005, 0.004, 0.012), { p: [0.16, 0.359, c.z] }));
    fparts.push(cylBetween(V(0.146, 0.302, c.z), V(0.134, 0.288, c.z), 0.0125, 14));
  }
  addMesh(fg, merge(fparts), rail, [0, 0, 0]);
  addMesh(fg, merge(injParts), inj, [0, 0, 0]);
  addMesh(fg, merge(tabParts), tabs, [0, 0, 0]);
  e.registry.add('fuel-rail', {
    name: 'Fuel Rail & Injectors',
    subtitle: 'PORT INJECTION · 6 INJECTORS',
    description: 'Aluminium rail above the intake runners feeding six port injectors at the back of the intake valves.',
    specs: ['6 port injectors', 'Aluminium rail', 'Yellow connector locks'],
    group: fg,
    explode: [0.24, 0.26, 0],
    shellMaterials: [rail, inj, tabs],
    anchor: [0.158, 0.354, 0],
  });
}

export function buildExhaust(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const iron = m.castIron(0x4a4440);
  const heat = m.castIron(0x554b44);
  const flange = m.standard(0x8d857c, { roughness: 0.55, metalness: 0.85 });
  const turbine = m.castIron(0x504642);
  const comp = m.castAluminum(0xc4c7c2);
  const charge = m.stainless(0xaaa69e, true);
  const dark = m.plastic(0x18191b, 0.6);
  const sensor = m.darkSteel(0x8f9496);

  // Two cast 3-into-1 manifolds: cylinders 1-3 and 4-6 (shot-06/07).
  const groups = [
    { cyl: [0, 1, 2], tz: -0.19 },
    { cyl: [3, 4, 5], tz: 0.19 },
  ];
  const primaries = [];
  for (const grp of groups) {
    for (const i of grp.cyl) {
      const c = CYL[i];
      const t = (c.z - grp.tz) / 0.24;
      primaries.push(tube([
        V(-0.112, 0.275, c.z), V(-0.143, 0.272, c.z),
        V(-0.18, 0.237, c.z + t * 0.025), V(-0.217, 0.18, grp.tz + t * 0.035),
        V(-0.252, 0.142, grp.tz),
      ], 0.0175, 52, 14));
    }
  }
  addMesh(g, merge(primaries), iron, [0, 0, 0]);
  // Manifold flange and per-port bosses with studs.
  const fl = [xf(roundedBox(0.009, 0.068, 0.575, 0.003, 2), { p: [-0.115, 0.274, 0] })];
  for (const c of CYL) fl.push(xf(roundedBox(0.012, 0.056, 0.068, 0.004, 2), { p: [-0.118, 0.274, c.z] }));
  addMesh(g, merge(fl), flange, [0, 0, 0]);
  const hb = [];
  for (const c of CYL) for (const dz of [-0.028, 0.028]) for (const y of [0.252, 0.298]) {
    hb.push({ position: V(-0.124, y, c.z + dz), quaternion: UPQ(Math.PI / 2, 'z'), scale: 1.2 });
  }
  g.add(boltField(hb, flange));

  // Twin turbo SILHOUETTE: cast turbine volutes + bright compressor covers.
  // Internal turbine wheels, wastegate sequencing and full intercooler plumbing
  // are deliberately out of scope; only the external shape is modelled.
  const volutes = [];
  const compressors = [];
  const hubs = [];
  const inlets = [];
  for (const grp of groups) {
    const tz = grp.tz;
    // Volute planes face the exhaust side (axis X), so the snail shape reads
    // clearly from the left/low camera instead of appearing edge-on.
    const tv = new THREE.TorusGeometry(0.052, 0.024, 10, 32);
    tv.rotateY(Math.PI / 2);
    tv.translate(-0.268, 0.128, tz);
    volutes.push(tv);
    volutes.push(xf(zCyl(0.038, 0.038, 0.066, 28), {
      p: [-0.268, 0.128, tz], r: [0, Math.PI / 2, 0],
    }));
    volutes.push(xf(zCyl(0.038, 0.038, 0.009, 28), {
      p: [-0.304, 0.128, tz], r: [0, Math.PI / 2, 0],
    }));
    volutes.push(xf(zCyl(0.013, 0.013, 0.012, 6), {
      p: [-0.311, 0.128, tz], r: [0, Math.PI / 2, 0],
    }));
    // turbine discharge stub down toward the collector
    volutes.push(xf(zCyl(0.023, 0.027, 0.07, 20), { p: [-0.268, 0.068, tz] }));
    // flanged turbine outlet on the outboard face
    volutes.push(xf(zCyl(0.024, 0.024, 0.042, 20), {
      p: [-0.324, 0.115, tz], r: [0, Math.PI / 2, 0],
    }));
    volutes.push(xf(zCyl(0.034, 0.034, 0.008, 24), {
      p: [-0.348, 0.115, tz], r: [0, Math.PI / 2, 0],
    }));
    const cv = new THREE.TorusGeometry(0.046, 0.022, 10, 32);
    cv.rotateY(Math.PI / 2);
    cv.translate(-0.268, 0.128, tz + 0.09);
    compressors.push(cv);
    compressors.push(xf(zCyl(0.034, 0.034, 0.055, 28), {
      p: [-0.268, 0.128, tz + 0.09], r: [0, Math.PI / 2, 0],
    }));
    compressors.push(xf(zCyl(0.034, 0.034, 0.008, 28), {
      p: [-0.299, 0.128, tz + 0.09], r: [0, Math.PI / 2, 0],
    }));
    hubs.push(xf(zCyl(0.012, 0.012, 0.11, 16), {
      p: [-0.268, 0.128, tz + 0.045], r: [0, Math.PI / 2, 0],
    }));
    // Compressor inlet bell facing outboard (-X).
    inlets.push(xf(zCyl(0.032, 0.023, 0.034, 24, true), {
      p: [-0.32, 0.128, tz + 0.09], r: [0, Math.PI / 2, 0],
    }));
    // Wastegate actuator can with rod.
    hubs.push(xf(zCyl(0.016, 0.016, 0.022, 18), { p: [-0.222, 0.202, tz + 0.035] }));
  }
  addMesh(g, merge(volutes), turbine, [0, 0, 0]);
  addMesh(g, merge(compressors), comp, [0, 0, 0]);
  addMesh(g, merge(hubs), heat, [0, 0, 0]);
  const inletMesh = new THREE.Mesh(merge(inlets), comp);
  inletMesh.material.side = THREE.DoubleSide;
  g.add(inletMesh);
  // Charge-air stubs: silhouette only, no intercooler core.
  const chargePipes = [];
  for (const grp of groups) {
    // Compressor outlet -> forward intercooler stub -> throttle inlet duct.
    // Full charge plumbing is out of scope; both stubs terminate at the same
    // coupler next to the throttle hose so nothing ends in mid-air.
    const tz = grp.tz;
    chargePipes.push(tube([
      V(-0.298, 0.177, tz + 0.1), V(-0.322, 0.235, tz + 0.12),
      V(-0.335, 0.29, -0.32), V(-0.12, 0.31, -0.445),
      V(0.19, 0.255, -0.45), V(0.36, 0.208, -0.412),
    ], 0.021, 64, 14));
  }
  addMesh(g, merge(chargePipes), charge, [0, 0, 0]);
  // Coupler where both charge stubs meet the throttle inlet duct.
  addMesh(g, xf(zCyl(0.036, 0.036, 0.058, 24), {
    p: [0.367, 0.206, -0.412], r: [0, Math.PI / 2, 0],
  }), dark, [0, 0, 0]);
  const couplerClamps = [];
  for (const x of [0.345, 0.39]) {
    const t = new THREE.TorusGeometry(0.037, 0.003, 6, 20);
    t.rotateY(Math.PI / 2);
    t.translate(x, 0.206, -0.412);
    couplerClamps.push(t);
  }
  addMesh(g, merge(couplerClamps), charge, [0, 0, 0]);
  const chargeClamps = [];
  for (const grp of groups) {
    const t = new THREE.TorusGeometry(0.022, 0.003, 6, 20);
    t.rotateY(Math.PI / 2);
    t.translate(-0.307, 0.177, grp.tz + 0.1);
    chargeClamps.push(t);
  }
  addMesh(g, merge(chargeClamps), dark, [0, 0, 0]);
  // Downpipes into a common collector near the rear of the block.
  const down = [];
  for (const grp of groups) {
    down.push(tube([
      V(-0.255, 0.075, grp.tz), V(-0.268, 0.025, grp.tz + 0.06),
      V(-0.272, 0.005, 0.25),
    ], 0.024, 40, 14));
  }
  down.push(xf(zCyl(0.031, 0.031, 0.024, 26), { p: [-0.272, 0.005, 0.263] }));
  addMesh(g, merge(down), heat, [0, 0, 0]);
  const cb = [];
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * TAU + Math.PI / 4;
    cb.push({ position: V(-0.272 + Math.cos(a) * 0.024, 0.005 + Math.sin(a) * 0.024, 0.276),
      quaternion: UPQ(Math.PI / 2), scale: 1.3 });
  }
  g.add(boltField(cb, flange));
  // Oxygen sensor at the merge.
  addMesh(g, cylBetween(V(-0.27, 0.02, 0.21), V(-0.3, 0.075, 0.22), 0.0085, 12), sensor, [0, 0, 0]);
  const lead = new THREE.Mesh(tube([
    V(-0.3, 0.075, 0.22), V(-0.32, 0.12, 0.24), V(-0.24, 0.24, 0.28), V(-0.1, 0.35, 0.27),
  ], 0.0024, 40, 6), dark);
  lead.castShadow = true;
  g.add(lead);
  e.exhMats = { iron, heat, flange, turbine, comp, charge, dark, sensor };
  e.collectorLocal = V(-0.272, 0.005, 0.276);
  e.registry.add('twin-turbo-manifolds', {
    name: 'Twin Turbo Manifolds & Turbo Silhouettes',
    subtitle: '3-INTO-1 × 2 · TWIN-TURBO SILHOUETTE',
    description:
      'Two cast-iron 3-into-1 manifolds (cylinders 1-3 and 4-6) feeding a pair of turbine housings and bright compressor covers in the factory sequential layout. TURBO HARDWARE IS A SILHOUETTE ONLY: turbine wheels, wastegate sequencing, boost control and the full intercooler charge plumbing are out of scope for this bare-engine model.',
    specs: ['3-into-1 × 2 · cylinders 1-3 / 4-6', 'Two turbine + compressor housings', 'Silhouette hardware only', 'Shared exhaust collector'],
    group: g,
    explode: [-0.34, 0.02, 0.1],
    shellMaterials: [iron, heat, flange, turbine, comp, charge, dark, sensor],
    anchor: [-0.24, 0.14, 0],
  });
}

function pulleyGeo(rOuter, width, ribs = true) {
  const p = [
    [0, -width / 2], [rOuter - 0.004, -width / 2], [rOuter, -width / 2 + 0.002],
    [rOuter, width / 2 - 0.002], [rOuter - 0.004, width / 2],
    [rOuter * 0.55, width / 2], [rOuter * 0.55, width / 2 - 0.003], [0, width / 2 - 0.003],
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

export function buildFront(e) {
  const m = e.mats;
  const zb = BELT.accessoryPlane;
  e.pulleys = [];
  const pulleyMat = m.standard(0x2a2c2e, { roughness: 0.56, metalness: 0.7 });
  const hubMat = m.machinedAluminum(0xbdbfba);
  const darkSteel = m.darkSteel(0x3d4245);
  const beltMat = m.rubber(0x0e0f10);
  const bolt = m.forgedSteel(0xb1b4b5);
  const sets = {
    crank: { x: 0, y: 0, r: BELT.damperR },
    ac: { x: -0.185, y: 0.055, r: 0.055 },
    ps: { x: -0.166, y: 0.232, r: 0.044 },
    wp: { x: 0, y: 0.17, r: 0.047 },
    idler: { x: 0.108, y: 0.258, r: 0.03 },
    alt: { x: 0.196, y: 0.108, r: 0.039 },
    tens: { x: 0.12, y: -0.012, r: 0.027 },
  };

  const bg = new THREE.Group();
  e.root.add(bg);
  const hull = circlesHull(Object.values(sets).map((s) => ({ x: s.x, y: s.y, r: s.r + 0.0008 })), 60);
  const belt = new THREE.Mesh(loopBand(hull, 0.023, 0.0036,
    (sh, w) => extrudeCentered(sh, w, 0.0004, 1, 4)), beltMat);
  belt.position.z = zb - 0.0006;
  belt.castShadow = true;
  bg.add(belt);
  const mk = (s, ratio, parent, extras) => {
    const grp = new THREE.Group();
    grp.position.set(s.x, s.y, zb);
    const body = new THREE.Mesh(pulleyGeo(s.r, 0.027), pulleyMat);
    body.castShadow = true;
    grp.add(body);
    if (extras) extras(grp);
    parent.add(grp);
    e.pulleys.push({ group: grp, ratio });
    return grp;
  };
  // Six-hole harmonic damper on the crank nose.
  mk(sets.crank, 1, bg, (grp) => {
    const outer = new THREE.Mesh(zCyl(0.1, 0.1, 0.012, 48), darkSteel);
    const ring = new THREE.Mesh(zCyl(0.081, 0.081, 0.009, 40), darkSteel);
    ring.position.z = -0.011;
    const hub = new THREE.Mesh(zCyl(0.03, 0.03, 0.016, 28), hubMat);
    hub.position.z = -0.018;
    const nut = new THREE.Mesh(zCyl(0.012, 0.012, 0.011, 6), bolt);
    nut.position.z = -0.027;
    const holes = [];
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU;
      const h = zCyl(0.0075, 0.0075, 0.013, 12);
      h.translate(Math.cos(a) * 0.062, Math.sin(a) * 0.062, -0.001);
      holes.push(h);
    }
    const darkHoles = new THREE.Mesh(merge(holes), m.plastic(0x0d0f10, 0.7));
    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.014, 0.014), hubMat);
    notch.position.set(0, 0.092, -0.006);
    grp.add(outer, ring, hub, nut, darkHoles, notch);
  });
  mk(sets.wp, sets.crank.r / sets.wp.r, bg, (grp) => {
    const hub = new THREE.Mesh(zCyl(0.017, 0.017, 0.014, 20), hubMat);
    hub.position.z = -0.016;
    grp.add(hub);
  });
  mk(sets.idler, -sets.crank.r / sets.idler.r, bg);
  mk(sets.tens, -sets.crank.r / sets.tens.r, bg);
  mk(sets.ps, sets.crank.r / sets.ps.r, bg);

  e.beltGroup = bg;
  e.registry.add('serpentine-belt', {
    name: 'Serpentine Belt & Damper',
    subtitle: '6-RIB · MULTI-ACCESSORY DRIVE',
    description:
      'Six-rib serpentine belt wrapping the large harmonic damper, water pump, power-steering pump, idler, tensioner and alternator. The A/C compressor shares the same belt; accessory pulley sizes are visual approximations.',
    specs: ['6-rib serpentine belt', 'Ø 192 mm crank damper', 'Water pump + PS + A/C + alternator', 'Spring tensioner + idler'],
    group: bg,
    explode: [0, 0, -0.28],
    shellMaterials: [beltMat],
    anchor: [0, 0.11, zb],
  });

  // Alternator on the intake side, high.
  const ag = new THREE.Group();
  e.root.add(ag);
  const altCast = m.castAluminum(0xb4b6b2);
  const altBlack = m.plastic(0x1b1d1f, 0.5);
  addMesh(ag, xf(zCyl(0.056, 0.056, 0.062, 32), { p: [sets.alt.x, sets.alt.y, zb + 0.04] }), altCast, [0, 0, 0]);
  addMesh(ag, xf(zCyl(0.054, 0.054, 0.022, 32), { p: [sets.alt.x, sets.alt.y, zb + 0.073] }), altBlack, [0, 0, 0]);
  const vents = [];
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * TAU;
    vents.push(xf(new THREE.BoxGeometry(0.014, 0.0035, 0.018), {
      p: [sets.alt.x + Math.cos(a) * 0.0565, sets.alt.y + Math.sin(a) * 0.0565, zb + 0.05], r: [0, 0, a + Math.PI / 2],
    }));
  }
  addMesh(ag, merge(vents), altBlack, [0, 0, 0]);
  const bracket = extrudeCentered(new THREE.Shape([
    V(0.11, 0.055), V(0.19, 0.055), V(0.205, 0.08), V(0.11, 0.105),
  ]), 0.014, 0.002, 1);
  bracket.translate(0, 0, zb + 0.064);
  addMesh(ag, bracket, altCast, [0, 0, 0]);
  mk(sets.alt, sets.crank.r / sets.alt.r, ag, (grp) => {
    const nut = new THREE.Mesh(zCyl(0.011, 0.011, 0.01, 6), bolt);
    nut.position.z = -0.018;
    grp.add(nut);
  });
  e.registry.add('alternator', {
    name: 'Alternator',
    subtitle: '12 V · FRONT INTAKE SIDE',
    description: 'Belt-driven cast-aluminium alternator with a vented rear cover, mounted high on the intake side of the block.',
    specs: ['12 V charging', 'Vented housing', 'Pulley turns ≈2.5× crank'],
    group: ag,
    explode: [0.22, 0.02, -0.18],
    shellMaterials: [altCast, altBlack],
    anchor: [sets.alt.x, sets.alt.y, zb + 0.04],
  });

  // A/C compressor low on the exhaust side, with a hard line.
  const cg = new THREE.Group();
  e.root.add(cg);
  const acBody = m.paint(0x24282b, { roughness: 0.52, clearcoat: 0.12, metalness: 0.45 });
  const acSilver = m.machinedAluminum(0xc0c3bf);
  addMesh(cg, xf(zCyl(0.05, 0.05, 0.082, 32), { p: [sets.ac.x, sets.ac.y, zb + 0.055] }), acBody, [0, 0, 0]);
  addMesh(cg, xf(zCyl(0.052, 0.052, 0.011, 32), { p: [sets.ac.x, sets.ac.y, zb + 0.014] }), acSilver, [0, 0, 0]);
  addMesh(cg, roundedBox(0.04, 0.05, 0.052, 0.008, 2), acSilver, [sets.ac.x - 0.035, sets.ac.y + 0.046, zb + 0.062]);
  mk(sets.ac, sets.crank.r / sets.ac.r, cg, (grp) => {
    const clutch = new THREE.Mesh(zCyl(0.044, 0.044, 0.01, 32), acSilver);
    clutch.position.z = -0.016;
    const cap = new THREE.Mesh(zCyl(0.018, 0.018, 0.01, 20), acBody);
    cap.position.z = -0.024;
    grp.add(clutch, cap);
  });
  const acLine = makeHose([
    V(sets.ac.x - 0.04, sets.ac.y + 0.075, zb + 0.062), V(-0.23, 0.17, zb + 0.08),
    V(-0.28, 0.15, zb + 0.01), V(-0.31, 0.1, zb - 0.08),
  ], 0.0085, m.machinedAluminum(0xb2b4b0));
  cg.add(acLine);
  e.registry.add('ac-compressor', {
    name: 'A/C Compressor',
    subtitle: 'CLUTCH PULLEY · HARD LINE',
    description: 'Belt-driven air-conditioning compressor low on the exhaust side with an electromagnetic clutch and an aluminium hard line.',
    specs: ['Electromagnetic clutch', 'Pulley ≈1.75× crank speed', 'Aluminium hard line'],
    group: cg,
    explode: [-0.24, 0, -0.18],
    shellMaterials: [acBody, acSilver],
    anchor: [sets.ac.x, sets.ac.y, zb + 0.05],
  });

  // Power-steering pump above the A/C.
  const pg = new THREE.Group();
  e.root.add(pg);
  const psBody = m.castAluminum(0xb0b3af);
  addMesh(pg, xf(zCyl(0.048, 0.048, 0.06, 30), { p: [sets.ps.x, sets.ps.y, zb + 0.045] }), psBody, [0, 0, 0]);
  addMesh(pg, xf(zCyl(0.017, 0.017, 0.03, 18), { p: [sets.ps.x + 0.025, sets.ps.y + 0.038, zb + 0.05], r: [0, 0, 0.8] }), psBody, [0, 0, 0]);
  mk(sets.ps, sets.crank.r / sets.ps.r, pg);
  e.registry.add('power-steering-pump', {
    name: 'Power Steering Pump',
    subtitle: 'BELT-DRIVEN · CAST ALUMINIUM',
    description: 'Cast power-steering pump mounted above the A/C compressor on the exhaust side of the front cover.',
    specs: ['Cast aluminium housing', 'Remote reservoir (not fitted)', 'Pulley ≈2.2× crank speed'],
    group: pg,
    explode: [-0.22, 0.08, -0.18],
    shellMaterials: [psBody],
    anchor: [sets.ps.x, sets.ps.y, zb + 0.04],
  });
}

export function buildFilter(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const can = m.paint(0x17191b, { roughness: 0.5, clearcoat: 0.14, metalness: 0.45 });
  const base = m.machinedAluminum(0xb6b8b4);
  const adapter = m.castAluminum(0xaeb1ad);
  const knurl = m.darkSteel(0x707476);
  const rubber = m.rubber(0x121315);
  const parts = [
    xf(zCyl(0.038, 0.038, 0.088, 32), { r: [0, Math.PI / 2, 0], p: [0.176, -0.012, 0.145] }),
    xf(zCyl(0.039, 0.039, 0.006, 32), { r: [0, Math.PI / 2, 0], p: [0.132, -0.012, 0.145] }),
    xf(zCyl(0.048, 0.048, 0.013, 32), { r: [0, Math.PI / 2, 0], p: [0.122, -0.012, 0.145] }),
  ];
  addMesh(g, parts[0], can, [0, 0, 0]);
  addMesh(g, parts[1], base, [0, 0, 0]);
  addMesh(g, parts[2], adapter, [0, 0, 0]);
  const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.011, 6), knurl);
  hex.rotation.z = Math.PI / 2;
  hex.position.set(0.223, -0.012, 0.145);
  g.add(hex);
  // Water-jacketed oil-cooler sandwich plate and two short hoses.
  const hoses = [
    makeHose([V(0.14, 0.01, 0.145), V(0.16, 0.075, 0.17), V(0.21, 0.1, 0.205), V(0.235, 0.085, 0.235)], 0.008, rubber),
    makeHose([V(0.14, -0.04, 0.145), V(0.17, -0.09, 0.17), V(0.22, -0.09, 0.21), V(0.24, -0.055, 0.24)], 0.008, rubber),
  ];
  g.add(...hoses);
  e.registry.add('oil-filter-cooler', {
    name: 'Oil Filter & Cooler',
    subtitle: 'SPIN-ON · WATER-JACKETED COOLER',
    description: 'Spin-on full-flow oil filter on the intake side of the iron block with the factory water-jacketed cooler sandwich plate and two coolant hoses.',
    specs: ['Spin-on full-flow filter', 'Water-jacketed cooler', 'Two coolant hoses'],
    group: g,
    explode: [0.3, -0.04, 0],
    shellMaterials: [can, base, adapter, knurl, rubber],
    anchor: [0.18, -0.012, 0.145],
  });
}

export function buildPlumbing(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const hoseMat = m.rubber(0x111214);
  const clamp = m.stainless(0xb6b2a8);
  const cast = m.castAluminum(0xafb2ae);
  const loom = m.plastic(0x101112, 0.62);
  const conn = m.plastic(0x1c1e20, 0.5);
  const tab = m.plastic(0xd8a52c, 0.5);
  const white = m.plastic(0xd9d9d4, 0.6);

  // Water neck at the rear exhaust end and the upper radiator hose.
  addMesh(g, roundedBox(0.06, 0.052, 0.036, 0.008, 2), cast, [-0.062, 0.296, 0.214]);
  addMesh(g, xf(zCyl(0.017, 0.017, 0.044, 20), { p: [-0.079, 0.325, 0.248] }), cast, [0, 0, 0]);
  const radHose = makeHose([
    V(-0.079, 0.325, 0.264), V(-0.107, 0.335, 0.32), V(-0.17, 0.315, 0.37), V(-0.22, 0.26, 0.42),
  ], 0.019, hoseMat);
  g.add(radHose);
  hoseClamp(V(-0.079, 0.325, 0.27), V(0, 0, 1), 0.019, clamp, g);
  // Heater hoses on the intake side, rear.
  g.add(makeHose([V(0.085, 0.325, 0.22), V(0.12, 0.385, 0.25), V(0.19, 0.4, 0.3), V(0.23, 0.37, 0.35)], 0.008, hoseMat));
  g.add(makeHose([V(0.05, 0.305, 0.218), V(0.08, 0.36, 0.26), V(0.15, 0.37, 0.31), V(0.19, 0.34, 0.36)], 0.008, hoseMat));
  // PCV / breather from the cover to the plenum, and a booster vacuum line.
  const pcv = makeHose([
    V(0.065, 0.43, 0.232), V(0.12, 0.45, 0.235), V(0.2, 0.37, 0.225), V(0.24, 0.28, 0.215),
  ], 0.0095, hoseMat);
  g.add(pcv);
  hoseClamp(V(0.065, 0.43, 0.232), V(1, 0, 0), 0.0095, clamp, g);
  g.add(makeHose([
    V(0.268, 0.258, 0.24), V(0.28, 0.28, 0.3), V(0.24, 0.35, 0.35), V(0.16, 0.39, 0.38),
  ], 0.0105, hoseMat));
  // Thin vacuum/boost lines to the turbo actuators.
  g.add(makeHose([
    V(0.2, 0.3, -0.2), V(0.05, 0.4, -0.22), V(-0.14, 0.3, -0.24), V(-0.215, 0.21, -0.19),
  ], 0.0032, hoseMat));
  g.add(makeHose([
    V(0.2, 0.3, 0.18), V(0.05, 0.4, 0.2), V(-0.14, 0.3, 0.22), V(-0.215, 0.21, 0.19),
  ], 0.0032, hoseMat));

  // Injector wiring loom along the plenum with yellow locks.
  const loomPts = [V(0.18, 0.37, -0.25), V(0.18, 0.37, -0.1), V(0.18, 0.37, 0.1), V(0.18, 0.37, 0.25), V(0.2, 0.32, 0.34)];
  const loomMesh = new THREE.Mesh(tube(loomPts, 0.0065, 70, 10), loom);
  loomMesh.castShadow = true;
  g.add(loomMesh);
  const connParts = [];
  const tabs = [];
  for (const c of CYL) {
    connParts.push(xf(roundedBox(0.016, 0.012, 0.02, 0.003, 1), { p: [0.18, 0.371, c.z] }));
    tabs.push(xf(new THREE.BoxGeometry(0.004, 0.003, 0.008), { p: [0.18, 0.379, c.z] }));
  }
  addMesh(g, merge(connParts), conn, [0, 0, 0]);
  addMesh(g, merge(tabs), tab, [0, 0, 0]);
  // Ignition: three twin-lead coil packs on the early GTE cover, with leads.
  const coilMat = m.plastic(0x202325, 0.6);
  const coils = [];
  const leads = [];
  for (let i = 0; i < 3; i += 1) {
    const z = -0.16 + i * 0.16;
    coils.push(xf(roundedBox(0.05, 0.038, 0.072, 0.006, 2), { p: [0.038, 0.442, z] }));
    for (const dz of [-0.022, 0.022]) coils.push(xf(zCyl(0.011, 0.011, 0.018, 14), { p: [0.038, 0.466, z + dz] }));
    for (const dz of [-0.022, 0.022]) {
      const cz = z + dz;
      const nearest = CYL.reduce((a, b) => (Math.abs(b.z - cz) < Math.abs(a.z - cz) ? b : a));
      leads.push(tube([
        V(0.038, 0.476, cz), V(0.07, 0.485, cz), V(0.06, 0.42, nearest.z),
        V(0.02, 0.36, nearest.z),
      ], 0.0036, 32, 6));
    }
  }
  addMesh(g, merge(coils), coilMat, [0, 0, 0]);
  addMesh(g, merge(leads), hoseMat, [0, 0, 0]);
  addMesh(g, roundedBox(0.026, 0.018, 0.03, 0.004, 2), conn, [-0.055, 0.43, 0.2]);
  addMesh(g, roundedBox(0.018, 0.02, 0.02, 0.004, 1), white, [-0.09, 0.31, 0.19]);
  e.plumbMats = { hoseMat, clamp, cast, loom, conn, tab, white, coilMat };
  e.registry.add('hoses-ignition-harness', {
    name: 'Hoses, Coils & Wiring',
    subtitle: 'COOLANT · PCV · VACUUM · DIS IGNITION',
    description:
      'Black coolant, heater, PCV and vacuum hoses with worm-drive clamps; six injector connectors on the loom; three twin-lead DIS coil packs with leads to the central plugs (non-VVT-i ignition).',
    specs: ['Coolant + heater + PCV hoses', '3 twin-lead DIS coil packs', '6 injector connectors', 'Worm-drive clamps'],
    group: g,
    explode: [0.22, 0.2, 0.12],
    shellMaterials: [hoseMat, clamp, cast, loom, conn, tab, white, coilMat],
    anchor: [0.15, 0.36, 0.1],
  });
}
