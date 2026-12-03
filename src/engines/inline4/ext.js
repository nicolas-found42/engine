import * as THREE from 'three';
import {
  addMesh, roundedBox, extrudeCentered, boltField, gearGeometry, makeHose, ringGeometry,
} from '../../kit/geometry.js';
import { CYL } from './config.js';
import { TAU, V, xf, merge, zCyl, latheZ, circlesHull, loopBand, basisQuat } from './util.js';
import { plenumTexture, stickerTexture } from './labels.js';

const UPQ = (ang, axis = 'x') => new THREE.Quaternion().setFromAxisAngle(axis === 'x' ? V(1, 0, 0) : axis === 'z' ? V(0, 0, 1) : V(0, 1, 0), ang);
const Y = V(0, 1, 0);

function tube(points, radius, seg = 64, rad = 14) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.5), seg, radius, rad, false);
}

/** Aligned cylinder from point a to b. */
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
  const b = new THREE.Mesh(new THREE.BoxGeometry(r * 0.5, r * 0.5, r * 0.5), mat);
  b.position.copy(point).add(V(0, r * 1.15, 0));
  parent.add(b);
}

export function buildIntake(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const cast = m.castAluminum(0xc3c4c1);
  const machined = m.machinedAluminum(0xcfd0cc);
  const boltMat = m.forgedSteel(0xb3b6b8);
  const dark = m.plastic(0x16181a, 0.55);
  const stickerMat = new THREE.MeshStandardMaterial({ map: stickerTexture(['K20A  DOHC', 'i-VTEC  2.0L']), roughness: 0.55 });
  const plenumDecal = new THREE.MeshStandardMaterial({ map: plenumTexture(), transparent: true, roughness: 0.5, metalness: 0.6, depthWrite: false });

  // plenum chamber: elongated capsule lying along Z, beside the head
  const plenum = latheZ([[0, -0.19], [0.026, -0.192], [0.038, -0.185], [0.044, -0.17], [0.046, -0.15], [0.046, 0.15], [0.044, 0.17], [0.038, 0.185], [0.026, 0.192], [0, 0.19]], 48);
  plenum.scale(1.28, 0.98, 1);
  const px = 0.193;
  const py = 0.213;
  plenum.translate(px, py, 0);
  const parts = [plenum];
  // four curved runners from the head ports over the top of the plenum
  const rEnd = [];
  for (const c of CYL) {
    const pts = [V(0.092, 0.272, c.z), V(0.118, 0.286, c.z), V(0.148, 0.288, c.z), V(0.172, 0.268, c.z), V(0.184, 0.246, c.z)];
    const rt = tube(pts, 0.0185, 60, 16);
    rt.translate(0, 0, -c.z); rt.scale(1, 1, 1.4); rt.translate(0, 0, c.z);
    parts.push(rt);
    // head flange plate
    parts.push(xf(roundedBox(0.012, 0.058, 0.06, 0.004, 2), { p: [0.1, 0.272, c.z] }));
    rEnd.push(c.z);
  }
  // stiffening rail bridging the runners + plenum ribs
  parts.push(xf(roundedBox(0.012, 0.01, 0.36, 0.003, 2), { p: [0.146, 0.309, 0] }));
  for (let i = 0; i < 7; i += 1) parts.push(xf(roundedBox(0.012, 0.012, 0.01, 0.003, 1), { p: [0.2, py + 0.046, -0.155 + i * 0.0517] }));
  // bottom cast ribs
  for (let i = 0; i < 5; i += 1) parts.push(xf(roundedBox(0.075, 0.007, 0.01, 0.002, 1), { p: [px, py - 0.046, -0.16 + i * 0.08] }));
  addMesh(g, merge(parts), cast, [0, 0, 0]);
  // weld-seam bands on the plenum and a ribbed throttle flange
  const bands = [];
  for (const z of [-0.13, -0.045, 0.045, 0.13]) {
    const t = new THREE.TorusGeometry(0.0455, 0.0032, 8, 40);
    t.scale(1.28, 0.98, 1);
    t.translate(px, py, z);
    bands.push(t);
  }
  addMesh(g, merge(bands), machined, [0, 0, 0]);
  // manifold-to-head bolts (injector-rail side)
  const bolts = [];
  for (const c of CYL) {
    for (const dz of [-0.022, 0.022]) {
      for (const y of [0.252, 0.292]) bolts.push({ position: V(0.1065, y, c.z + dz), quaternion: UPQ(-Math.PI / 2, 'z'), scale: 1.1 });
    }
  }
  g.add(boltField(bolts, boltMat));
  // rear end plate with brake-booster / MAP fittings
  addMesh(g, xf(zCyl(0.012, 0.012, 0.03, 14), { p: [0.205, 0.235, 0.205] }), machined, [0, 0, 0]);
  addMesh(g, xf(zCyl(0.0075, 0.0075, 0.03, 14), { p: [0.18, 0.26, 0.2] }), machined, [0, 0, 0]);
  // MAP sensor + EVAP purge valve (black plastic) on top rear
  addMesh(g, roundedBox(0.03, 0.024, 0.04, 0.005, 2), dark, [0.215, 0.268, 0.12]);
  addMesh(g, roundedBox(0.026, 0.024, 0.026, 0.004, 2), dark, [0.205, 0.272, 0.08]);
  // decal on plenum top
  const decal = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.042), plenumDecal);
  decal.quaternion.copy(basisQuat(V(0, 0, -1), V(-1, 0, 0)));
  decal.position.set(px + 0.0, py + 0.0465, 0.0);
  decal.rotation.order = 'YXZ';
  g.add(decal);
  // sticker
  const sticker = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.025), stickerMat);
  sticker.quaternion.copy(basisQuat(V(0, 0, 1), V(0, 1, 0)));
  sticker.position.set(px + 0.0, py + 0.002, 0.193);
  sticker.visible = false;
  g.add(sticker);
  e.intakeMats = { cast, machined, boltMat, dark, stickerMat, plenumDecal };
  e.registry.add('intake-manifold', {
    name: 'Intake Manifold',
    subtitle: '4-RUNNER · CAST ALUMINIUM · TYPE R',
    description:
      'Long curved four-runner intake: each runner leaves the head port, arches over and joins a large side-mounted plenum. Tuned runner length supports the 8,000+ rpm power band.',
    specs: ['4 long curved runners', 'Cast aluminium plenum', 'MAP sensor + purge valve', '8 flange bolts per runner pair'],
    group: g,
    explode: [0.3, 0.1, 0],
    shellMaterials: [cast, machined, boltMat, dark, plenumDecal, stickerMat],
    anchor: [0.15, 0.25, 0],
  });

  // ------- throttle body + inlet duct
  const tg = new THREE.Group();
  e.root.add(tg);
  const tbMat = m.castAluminum(0xb8b9b6);
  const tbDark = m.plastic(0x1a1c1e, 0.5);
  const rubber = m.rubber(0x121315);
  const clampMat = m.stainless(0xb7b3a8);
  const tb = [];
  tb.push(xf(zCyl(0.0395, 0.0395, 0.05, 36), { p: [px, py + 0.003, -0.215] }));
  tb.push(xf(zCyl(0.047, 0.047, 0.012, 36), { p: [px, py + 0.003, -0.194] }));
  tb.push(xf(roundedBox(0.04, 0.036, 0.034, 0.006, 2), { p: [px + 0.05, py + 0.012, -0.216] }));
  addMesh(tg, merge(tb), tbMat, [0, 0, 0]);
  addMesh(tg, roundedBox(0.026, 0.026, 0.03, 0.005, 2), tbDark, [px + 0.075, py + 0.012, -0.216]);
  addMesh(tg, xf(zCyl(0.034, 0.034, 0.01, 30), { p: [px, py + 0.003, -0.243] }), tbMat, [0, 0, 0]);
  // black inlet tube with convolutions
  const ductPts = [V(px, py + 0.003, -0.248), V(px + 0.004, py + 0.01, -0.29), V(px + 0.04, py + 0.03, -0.335), V(px + 0.1, py + 0.03, -0.348)];
  const duct = new THREE.Mesh(tube(ductPts, 0.0335, 56, 20), rubber);
  duct.castShadow = true;
  tg.add(duct);
  const curve = new THREE.CatmullRomCurve3(ductPts, false, 'centripetal', 0.5);
  const rings = [];
  for (let i = 0; i < 9; i += 1) {
    const t = 0.15 + (i / 8) * 0.8;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t).normalize();
    const tor = new THREE.TorusGeometry(0.0335, 0.0042, 8, 28);
    tor.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), tan));
    tor.translate(p.x, p.y, p.z);
    rings.push(tor);
  }
  addMesh(tg, merge(rings), rubber, [0, 0, 0]);
  // open bell mouth at the end
  const end = ductPts[3];
  const bell = new THREE.Mesh(zCyl(0.044, 0.0335, 0.03, 28, true), tbDark);
  bell.material.side = THREE.DoubleSide;
  bell.position.copy(end).add(V(0, 0, -0.013));
  bell.quaternion.setFromUnitVectors(V(0, 0, 1), curve.getTangent(1).normalize());
  tg.add(bell);
  hoseClamp(curve.getPoint(0.04), curve.getTangent(0.04), 0.0335, clampMat, tg);
  e.tbMats = { tbMat, tbDark, rubber, clampMat };
  e.registry.add('throttle-body', {
    name: 'Throttle Body & Inlet Duct',
    subtitle: '64 mm DRIVE-BY-WIRE',
    description: 'Large drive-by-wire throttle body at the front of the plenum with a black convoluted inlet tube. The electronic throttle motor and position sensors sit on its side.',
    specs: ['Ø 64 mm bore', 'Drive-by-wire', 'Convoluted rubber inlet duct'],
    group: tg,
    explode: [0.1, 0.06, -0.2],
    shellMaterials: [tbMat, tbDark, rubber, clampMat],
    anchor: [px, py, -0.25],
  });

  // ------- fuel rail & injectors
  const fg = new THREE.Group();
  e.root.add(fg);
  const rail = m.machinedAluminum(0xc2c3c0);
  const inj = m.plastic(0x1a1c1e, 0.5);
  const tab = m.plastic(0xe8742a, 0.5);
  const fparts = [xf(roundedBox(0.016, 0.016, 0.33, 0.004, 2), { p: [0.118, 0.34, 0] })];
  const injParts = [];
  const tabs = [];
  for (const c of CYL) {
    injParts.push(cylBetween(V(0.115, 0.335, c.z), V(0.099, 0.297, c.z), 0.0072));
    injParts.push(xf(roundedBox(0.016, 0.012, 0.022, 0.003, 1), { p: [0.123, 0.332, c.z] }));
    tabs.push(xf(new THREE.BoxGeometry(0.006, 0.004, 0.012), { p: [0.123, 0.339, c.z] }));
  }
  addMesh(fg, merge(fparts), rail, [0, 0, 0]);
  addMesh(fg, merge(injParts), inj, [0, 0, 0]);
  addMesh(fg, merge(tabs), tab, [0, 0, 0]);
  addMesh(fg, xf(zCyl(0.0075, 0.0075, 0.04, 12), { p: [0.118, 0.34, 0.18] }), rail, [0, 0, 0]);
  e.registry.add('fuel-rail', {
    name: 'Fuel Rail & Injectors',
    subtitle: 'PORT INJECTION',
    description: 'Aluminium fuel rail feeding four multi-hole port injectors that spray at the back of the intake valves.',
    specs: ['4 port injectors', 'Aluminium rail', 'Return-less feed'],
    group: fg,
    explode: [0.22, 0.26, 0],
    shellMaterials: [rail, inj, tab],
    anchor: [0.118, 0.34, 0],
  });
}

export function buildExhaust(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const ss = m.stainless(0xb9b4a9);
  const ssHeat = m.stainless(0xa7a49d, true);
  const flangeMat = m.stainless(0xa9a69e, true);
  const nut = m.forgedSteel(0xb0b3b5);
  const dark = m.plastic(0x181a1c, 0.55);
  const o2 = m.darkSteel(0x8e9396);

  const A = (arr) => arr.map(([x, y, z]) => V(x, y, z));
  const prim = [];
  // 1 & 4 merge low in front of the 2 & 3 pair (4-2-1)
  const zs = [-0.141, -0.047, 0.047, 0.141];
  const shapes = {
    '-0.141': [[-0.093, 0.268, -0.141], [-0.128, 0.262, -0.141], [-0.168, 0.2, -0.131], [-0.198, 0.1, -0.08], [-0.204, 0.05, -0.03]],
    '0.141': [[-0.093, 0.268, 0.141], [-0.128, 0.262, 0.141], [-0.168, 0.2, 0.131], [-0.198, 0.1, 0.08], [-0.204, 0.05, 0.03]],
    '-0.047': [[-0.093, 0.268, -0.047], [-0.125, 0.25, -0.044], [-0.15, 0.17, -0.025], [-0.168, 0.105, -0.006], [-0.178, 0.085, 0.0]],
    '0.047': [[-0.093, 0.268, 0.047], [-0.125, 0.25, 0.044], [-0.15, 0.17, 0.025], [-0.168, 0.105, 0.006], [-0.178, 0.085, 0.0]],
  };
  for (const z of zs) prim.push(tube(A(shapes[String(z)]), 0.0205, 56, 16));
  // secondaries and collector
  const sec = [
    tube(A([[-0.204, 0.05, -0.03], [-0.21, 0.035, 0.0], [-0.208, 0.03, 0.04]]), 0.027, 24, 16),
    tube(A([[-0.204, 0.05, 0.03], [-0.21, 0.035, 0.0], [-0.208, 0.03, 0.04]]), 0.027, 24, 16),
    tube(A([[-0.178, 0.085, 0.0], [-0.19, 0.06, 0.02], [-0.208, 0.03, 0.045]]), 0.027, 24, 16),
    tube(A([[-0.208, 0.03, 0.03], [-0.208, 0.03, 0.12], [-0.208, 0.03, 0.2]]), 0.0335, 24, 18),
  ];
  addMesh(g, merge([...prim, ...sec]), ss, [0, 0, 0]);
  // collector flange facing the dyno extraction hose
  addMesh(g, xf(zCyl(0.048, 0.048, 0.009, 32), { p: [-0.208, 0.03, 0.2065] }), flangeMat, [0, 0, 0]);
  const fb = [];
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * TAU + Math.PI / 4;
    fb.push({ position: V(-0.208 + Math.cos(a) * 0.04, 0.03 + Math.sin(a) * 0.04, 0.211), quaternion: UPQ(Math.PI / 2), scale: 1.4 });
  }
  g.add(boltField(fb, nut));
  // head flange plate with per-port bosses
  const fl = [xf(roundedBox(0.008, 0.07, 0.37, 0.003, 2), { p: [-0.0975, 0.268, 0] })];
  for (const z of zs) fl.push(xf(roundedBox(0.01, 0.06, 0.07, 0.004, 2), { p: [-0.1, 0.268, z] }));
  addMesh(g, merge(fl), flangeMat, [0, 0, 0]);
  const hb = [];
  for (const z of zs) for (const dz of [-0.03, 0.03]) for (const y of [0.245, 0.291]) hb.push({ position: V(-0.1055, y, z + dz), quaternion: UPQ(Math.PI / 2, 'z'), scale: 1.2 });
  g.add(boltField(hb, nut));
  // heat shield
  const sh = new THREE.Shape();
  sh.moveTo(-0.13, 0.215);
  sh.lineTo(-0.175, 0.2);
  sh.lineTo(-0.222, 0.14);
  sh.lineTo(-0.232, 0.075);
  sh.lineTo(-0.226, 0.072);
  sh.lineTo(-0.216, 0.138);
  sh.lineTo(-0.172, 0.194);
  sh.lineTo(-0.13, 0.208);
  sh.closePath();
  const shield = extrudeCentered(sh, 0.2, 0.0015, 1, 4);
  addMesh(g, shield, ssHeat, [0, 0, 0.0]);
  const slots = [];
  for (let i = 0; i < 5; i += 1) {
    const t = i / 4;
    slots.push(xf(roundedBox(0.003, 0.0045, 0.1, 0.0015, 1), { p: [-0.2 - t * 0.02, 0.19 - t * 0.095, 0.0], r: [0, 0, -0.9 - t * 0.2] }));
  }
  addMesh(g, merge(slots), dark, [0, 0, 0]);
  const sb = [];
  for (const [x, y, z] of [[-0.19, 0.19, -0.085], [-0.19, 0.19, 0.085], [-0.226, 0.1, -0.085], [-0.226, 0.1, 0.085]]) sb.push({ position: V(x, y, z), quaternion: UPQ(Math.PI / 2, 'z'), scale: 1.2 });
  g.add(boltField(sb, nut));
  // upstream A/F sensor on the collector with a lead
  addMesh(g, cylBetween(V(-0.215, 0.05, 0.085), V(-0.245, 0.095, 0.092), 0.0085, 12), o2, [0, 0, 0]);
  const lead = new THREE.Mesh(tube([V(-0.245, 0.095, 0.092), V(-0.26, 0.12, 0.1), V(-0.2, 0.2, 0.19), V(-0.12, 0.3, 0.205)], 0.0024, 40, 6), dark.clone());
  lead.castShadow = true;
  g.add(lead);
  e.exhMats = { ss, ssHeat, flangeMat, nut, dark, o2 };
  e.registry.add('exhaust-manifold', {
    name: '4-2-1 Exhaust Manifold',
    subtitle: 'STAINLESS HEADER · HEAT SHIELD',
    description:
      'Stainless 4-2-1 header: cylinders 1 & 4 pair up, 2 & 3 pair up (180° apart in the firing order), then merge into one collector that exits toward the dyno extraction. A stamped stainless heat shield and the air-fuel sensor sit on top.',
    specs: ['4-2-1 stainless', 'Pairs 1+4 / 2+3', 'Stamped heat shield', 'A/F sensor on collector'],
    group: g,
    explode: [-0.3, 0.02, 0.1],
    shellMaterials: [ss, ssHeat, flangeMat, nut, dark, o2, lead.material],
    anchor: [-0.18, 0.15, 0.03],
  });
  e.collectorLocal = V(-0.208, 0.03, 0.211);
}

function pulleyGeo(rOuter, width, ribs = true) {
  const r = rOuter;
  const p = [[0, -width / 2], [r - 0.004, -width / 2], [r, -width / 2 + 0.002], [r, width / 2 - 0.002], [r - 0.004, width / 2], [r * 0.5, width / 2], [r * 0.5, width / 2 - 0.003], [0, width / 2 - 0.003]];
  const lathe = latheZ(p.map(([a, b]) => [a, b]), 40);
  const out = [lathe];
  if (ribs) {
    for (let i = 0; i < 6; i += 1) {
      const rim = zCyl(r + 0.0006, r + 0.0006, 0.0014, 40);
      rim.translate(0, 0, -width / 2 + 0.0045 + i * ((width - 0.009) / 5));
      out.push(rim);
    }
  }
  return merge(out);
}

export function buildFront(e) {
  const m = e.mats;
  const zb = -0.268;
  e.pulleys = [];
  const pulleyMat = m.standard(0x2a2c2e, { roughness: 0.55, metalness: 0.7 });
  const hubMat = m.machinedAluminum(0xbcbdb9);
  const darkSteel = m.darkSteel(0x3b3f42);
  const beltMat = m.rubber(0x0e0f10);
  const bolt = m.forgedSteel(0xb0b3b5);

  const sets = {
    crank: { x: 0, y: 0, r: 0.052 },
    ac: { x: -0.14, y: 0.032, r: 0.054 },
    wp: { x: 0, y: 0.172, r: 0.039 },
    alt: { x: 0.15, y: 0.1, r: 0.0265 },
  };
  // ---- belt + crank pulley / damper
  const bg = new THREE.Group();
  e.root.add(bg);
  const hull = circlesHull(Object.values(sets).map((s) => ({ x: s.x, y: s.y, r: s.r + 0.0008 })), 60);
  const belt = new THREE.Mesh(loopBand(hull, 0.022, 0.0034, (sh, w) => extrudeCentered(sh, w, 0.0004, 1, 4)), beltMat);
  belt.position.z = zb - 0.0005;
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
    const outer = new THREE.Mesh(zCyl(0.056, 0.056, 0.012, 48), darkSteel);
    outer.position.z = 0.0;
    const ring = new THREE.Mesh(zCyl(0.044, 0.044, 0.008, 40), darkSteel);
    ring.position.z = -0.011;
    const hub = new THREE.Mesh(zCyl(0.026, 0.026, 0.014, 28), hubMat);
    hub.position.z = -0.015;
    const b = new THREE.Mesh(zCyl(0.011, 0.011, 0.01, 6), bolt);
    b.position.z = -0.024;
    grp.add(outer, ring, hub, b);
    // timing mark notch
    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.012, 0.014), hubMat);
    notch.position.set(0, 0.05, 0);
    grp.add(notch);
  });
  mk(sets.wp, sets.crank.r / sets.wp.r, bg, (grp) => {
    const hub = new THREE.Mesh(zCyl(0.016, 0.016, 0.014, 20), hubMat);
    hub.position.z = -0.016;
    grp.add(hub);
  });

  // belt cover (black plastic) over water-pump pulley zone
  const cs = new THREE.Shape();
  cs.moveTo(-0.075, 0.115);
  cs.quadraticCurveTo(-0.085, 0.2, -0.04, 0.225);
  cs.quadraticCurveTo(0.0, 0.24, 0.045, 0.228);
  cs.quadraticCurveTo(0.09, 0.2, 0.082, 0.115);
  cs.closePath();
  const coverMat = m.plastic(0x141517, 0.62);
  const cover = new THREE.Mesh(extrudeCentered(cs, 0.012, 0.0025, 2), coverMat);
  cover.position.z = zb - 0.0245;
  cover.castShadow = true;
  bg.add(cover);
  const ribsG = [];
  for (let i = 0; i < 4; i += 1) ribsG.push(xf(roundedBox(0.1 - i * 0.012, 0.003, 0.004, 0.001, 1), { p: [0.003, 0.15 + i * 0.016, zb - 0.0325] }));
  addMesh(bg, merge(ribsG), coverMat, [0, 0, 0]);
  const cb = [];
  for (const [x, y] of [[-0.062, 0.14], [0.065, 0.14], [0.0, 0.222]]) cb.push({ position: V(x, y, zb - 0.0315), quaternion: UPQ(-Math.PI / 2), scale: 1.2 });
  bg.add(boltField(cb, bolt));
  e.beltGroup = bg;
  e.registry.add('belt-drive', {
    name: 'Crank Pulley, Belt & Cover',
    subtitle: 'SERPENTINE · 6-RIB',
    description:
      'The crank damper pulley drives a six-rib serpentine belt around the A/C compressor, the water-pump pulley and the alternator; a black plastic cover shields the upper run.',
    specs: ['6-rib serpentine', 'Damper pulley Ø 112 mm', 'Water pump + A/C + alternator', 'Plastic belt cover'],
    group: bg,
    explode: [0, 0, -0.26],
    shellMaterials: [coverMat],
    anchor: [0, 0.1, zb],
  });

  // ---- alternator
  const ag = new THREE.Group();
  e.root.add(ag);
  const altCast = m.castAluminum(0xb2b4b1);
  const altBlack = m.plastic(0x1a1b1d, 0.5);
  addMesh(ag, xf(zCyl(0.058, 0.058, 0.05, 36), { p: [sets.alt.x, sets.alt.y, zb + 0.032] }), altCast, [0, 0, 0]);
  addMesh(ag, xf(zCyl(0.056, 0.056, 0.026, 36), { p: [sets.alt.x, sets.alt.y, zb + 0.068] }), altBlack, [0, 0, 0]);
  const vents = [];
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * TAU;
    vents.push(xf(new THREE.BoxGeometry(0.014, 0.0035, 0.018), { p: [sets.alt.x + Math.cos(a) * 0.0585, sets.alt.y + Math.sin(a) * 0.0585, zb + 0.04], r: [0, 0, a + Math.PI / 2] }));
  }
  addMesh(ag, merge(vents), altBlack, [0, 0, 0]);
  addMesh(ag, roundedBox(0.04, 0.012, 0.05, 0.004, 2), altCast, [sets.alt.x - 0.06, sets.alt.y + 0.045, zb + 0.04], [0, 0, 0.6]);
  const altBracket = extrudeCentered(new THREE.Shape([
    new THREE.Vector2(0.09, 0.04), new THREE.Vector2(0.15, 0.04), new THREE.Vector2(0.16, 0.06), new THREE.Vector2(0.09, 0.09),
  ]), 0.012, 0.002, 1);
  altBracket.translate(0, 0, zb + 0.058);
  addMesh(ag, altBracket, altCast, [0, 0, 0]);
  const altPul = mk(sets.alt, sets.crank.r / sets.alt.r, ag, (grp) => {
    const nut = new THREE.Mesh(zCyl(0.011, 0.011, 0.01, 6), bolt);
    nut.position.z = -0.017;
    grp.add(nut);
  });
  e.registry.add('alternator', {
    name: 'Alternator',
    subtitle: '12 V · 90 A',
    description: 'Belt-driven alternator mounted high on the intake side of the timing cover; its small pulley spins about twice as fast as the crank.',
    specs: ['12 V · 90 A', 'Pulley ratio ≈ 2.0 : 1', 'Cast aluminium housing'],
    group: ag,
    explode: [0.2, 0.0, -0.16],
    shellMaterials: [altCast, altBlack],
    anchor: [sets.alt.x, sets.alt.y, zb + 0.03],
  });

  // ---- A/C compressor
  const cg = new THREE.Group();
  e.root.add(cg);
  const acBody = m.paint(0x23272b, { roughness: 0.5, clearcoat: 0.1, metalness: 0.45 });
  const acSilver = m.machinedAluminum(0xc2c3bf);
  addMesh(cg, xf(zCyl(0.049, 0.049, 0.075, 32), { p: [sets.ac.x, sets.ac.y, zb + 0.056] }), acBody, [0, 0, 0]);
  addMesh(cg, xf(zCyl(0.052, 0.052, 0.01, 32), { p: [sets.ac.x, sets.ac.y, zb + 0.012] }), acSilver, [0, 0, 0]);
  addMesh(cg, roundedBox(0.038, 0.05, 0.05, 0.008, 2), acSilver, [sets.ac.x - 0.03, sets.ac.y + 0.045, zb + 0.062]);
  mk(sets.ac, sets.crank.r / sets.ac.r, cg, (grp) => {
    const clutch = new THREE.Mesh(zCyl(0.044, 0.044, 0.01, 32), acSilver);
    clutch.position.z = -0.016;
    const cap = new THREE.Mesh(zCyl(0.018, 0.018, 0.01, 20), acBody);
    cap.position.z = -0.024;
    grp.add(clutch, cap);
  });
  const acLine = makeHose([V(sets.ac.x - 0.03, sets.ac.y + 0.07, zb + 0.062), V(-0.2, 0.15, zb + 0.07), V(-0.25, 0.14, zb - 0.01), V(-0.3, 0.1, zb - 0.07)], 0.0085, m.machinedAluminum(0xb0b2ae));
  cg.add(acLine);
  e.registry.add('ac-compressor', {
    name: 'A/C Compressor',
    subtitle: 'SWASH-PLATE · CLUTCH PULLEY',
    description: 'Belt-driven air-conditioning compressor low on the exhaust side with an electromagnetic clutch and an aluminium hard line.',
    specs: ['Electromagnetic clutch', 'Pulley ratio ≈ 0.96 : 1', 'Aluminium hard line'],
    group: cg,
    explode: [-0.22, 0.0, -0.16],
    shellMaterials: [acBody, acSilver],
    anchor: [sets.ac.x, sets.ac.y, zb + 0.05],
  });
}

export function buildFilter(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const can = m.paint(0x15171a, { roughness: 0.5, clearcoat: 0.15, metalness: 0.45 });
  const base = m.machinedAluminum(0xb5b7b3);
  const knurl = m.darkSteel(0x6b6f72);
  const adapter = m.castAluminum(0xaeb0ad);
  const parts = [
    xf(zCyl(0.037, 0.037, 0.085, 32), { r: [0, Math.PI / 2, 0], p: [0.158, -0.018, 0.0] }),
    xf(zCyl(0.0395, 0.0395, 0.006, 32), { r: [0, Math.PI / 2, 0], p: [0.114, -0.018, 0.0] }),
  ];
  parts.forEach((p) => p.rotateZ(0));
  addMesh(g, merge([parts[0]]), can, [0, 0, 0]);
  addMesh(g, parts[1], base, [0, 0, 0]);
  addMesh(g, xf(zCyl(0.047, 0.047, 0.012, 32), { r: [0, Math.PI / 2, 0], p: [0.106, -0.018, 0.0] }), adapter, [0, 0, 0]);
  const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.01, 6), knurl);
  hex.rotation.z = Math.PI / 2;
  hex.position.set(0.2, -0.018, 0);
  g.add(hex);
  e.registry.add('oil-filter', {
    name: 'Oil Filter',
    subtitle: 'SPIN-ON · BLOCK MOUNTED',
    description: 'Spin-on full-flow oil filter mounted low on the intake side of the block, bolted to an aluminium adaptor.',
    specs: ['Spin-on, full flow', 'Low-mount on block', 'Black steel can'],
    group: g,
    explode: [0.28, -0.04, 0],
    shellMaterials: [can, base, knurl, adapter],
    anchor: [0.16, -0.02, 0],
  });
}

export function buildPlumbing(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const hoseMat = m.rubber(0x111214);
  const clamp = m.stainless(0xb5b2a8);
  const cast = m.castAluminum(0xb8bab7);
  const loom = m.plastic(0x101112, 0.62);
  const conn = m.plastic(0x1b1c1e, 0.5);
  const tabOrange = m.plastic(0xe8742a, 0.5);
  const tabBlue = m.plastic(0x2c6fb5, 0.5);
  const white = m.plastic(0xd9d9d4, 0.6);

  // water neck / thermostat housing at the rear exhaust end of the head
  addMesh(g, roundedBox(0.06, 0.05, 0.034, 0.008, 2), cast, [-0.05, 0.285, 0.214]);
  addMesh(g, xf(zCyl(0.0165, 0.0165, 0.04, 20), { p: [-0.07, 0.31, 0.248] }), cast, [0, 0, 0]);
  const radHose = makeHose([V(-0.07, 0.31, 0.262), V(-0.1, 0.32, 0.32), V(-0.17, 0.3, 0.36), V(-0.22, 0.25, 0.4)], 0.0185, hoseMat);
  g.add(radHose);
  hoseClamp(V(-0.07, 0.31, 0.268), V(0, 0, 1), 0.0185, clamp, g);
  // heater hoses on intake side rear
  const h1 = makeHose([V(0.07, 0.33, 0.205), V(0.1, 0.38, 0.24), V(0.16, 0.39, 0.29), V(0.2, 0.36, 0.34)], 0.008, hoseMat);
  const h2 = makeHose([V(0.045, 0.31, 0.205), V(0.07, 0.36, 0.25), V(0.14, 0.36, 0.3), V(0.18, 0.33, 0.35)], 0.008, hoseMat);
  g.add(h1, h2);
  hoseClamp(V(0.07, 0.33, 0.212), V(0, 0, 1), 0.0105, clamp, g);
  hoseClamp(V(0.045, 0.31, 0.212), V(0, 0, 1), 0.0105, clamp, g);
  // PCV hose: cam cover breather over to the plenum
  const pcv = makeHose([V(0.06, 0.375, -0.2), V(0.1, 0.39, -0.22), V(0.16, 0.34, -0.205), V(0.19, 0.262, -0.178)], 0.0095, hoseMat);
  g.add(pcv);
  hoseClamp(V(0.064, 0.376, -0.2), V(1, 0, 0), 0.0095, clamp, g);
  // brake booster vacuum hose at the plenum rear
  const bb = makeHose([V(0.205, 0.235, 0.22), V(0.21, 0.25, 0.28), V(0.18, 0.32, 0.34), V(0.12, 0.37, 0.37)], 0.0105, hoseMat);
  g.add(bb);
  // thin vacuum lines
  const vac = [
    makeHose([V(0.2, 0.272, 0.08), V(0.15, 0.37, 0.08), V(0.1, 0.385, 0.0), V(0.04, 0.35, -0.1)], 0.003, hoseMat),
  ];
  vac.forEach((v) => g.add(v));

  // wiring harness: loom along the intake rail with injector connectors and orange/blue locks
  const loomPts = [V(0.13, 0.352, -0.2), V(0.13, 0.352, -0.1), V(0.13, 0.352, 0.1), V(0.13, 0.352, 0.2), V(0.14, 0.34, 0.26), V(0.2, 0.3, 0.34)];
  const loomMesh = new THREE.Mesh(tube(loomPts, 0.0065, 70, 10), loom);
  loomMesh.castShadow = true;
  g.add(loomMesh);
  const cparts = [];
  const tabs = [];
  for (const c of CYL) {
    cparts.push(xf(roundedBox(0.016, 0.012, 0.02, 0.003, 1), { p: [0.13, 0.352, c.z - 0.0] }));
    tabs.push(xf(new THREE.BoxGeometry(0.004, 0.003, 0.008), { p: [0.13, 0.359, c.z] }));
  }
  addMesh(g, merge(cparts), conn, [0, 0, 0]);
  addMesh(g, merge(tabs), tabOrange, [0, 0, 0]);
  // exhaust-side sensor loom (cam angle / knock / VTEC solenoid)
  const loom2 = new THREE.Mesh(tube([V(-0.075, 0.336, 0.19), V(-0.077, 0.338, 0.0), V(-0.08, 0.336, -0.12), V(-0.085, 0.31, -0.2), V(-0.12, 0.2, -0.205)], 0.0072, 60, 10), loom);
  loom2.castShadow = true;
  g.add(loom2);
  addMesh(g, roundedBox(0.026, 0.016, 0.03, 0.004, 2), conn, [-0.075, 0.338, 0.19]);
  addMesh(g, roundedBox(0.012, 0.006, 0.014, 0.002, 1), tabBlue, [-0.075, 0.349, 0.19]);
  // VTEC solenoid + connector on the intake side of the head front
  addMesh(g, xf(zCyl(0.0125, 0.0125, 0.05, 18), { p: [0.06, 0.335, -0.215] }), cast, [0, 0, 0]);
  addMesh(g, roundedBox(0.026, 0.02, 0.022, 0.004, 1), conn, [0.06, 0.348, -0.19]);
  // coolant temp sensor housing (white connector) and a small oil pressure switch
  addMesh(g, roundedBox(0.018, 0.02, 0.02, 0.004, 1), white, [-0.088, 0.31, 0.19]);
  addMesh(g, xf(zCyl(0.008, 0.008, 0.03, 12), { p: [-0.112, 0.06, -0.12], r: [0, 0, Math.PI / 2] }), cast, [0, 0, 0]);
  e.plumbMats = { hoseMat, clamp, cast, loom, conn, tabOrange, tabBlue, white };
  e.registry.add('hoses-harness', {
    name: 'Hoses & Wiring Harness',
    subtitle: 'COOLANT · PCV · VACUUM · LOOM',
    description:
      'Black rubber coolant, heater, PCV and vacuum hoses with worm-drive clamps; the injector loom with orange locking tabs and the sensor loom with the VTC/VTEC solenoid connectors.',
    specs: ['Coolant, heater, PCV, vacuum', 'Injector + sensor looms', 'Orange / blue connector locks'],
    group: g,
    explode: [0.22, 0.2, 0.12],
    shellMaterials: [hoseMat, clamp, cast, loom, conn, tabOrange, tabBlue, white],
    anchor: [0.1, 0.35, 0.1],
  });
}
