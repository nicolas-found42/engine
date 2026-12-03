import * as THREE from 'three';
import {
  addMesh, roundedBox, extrudeCentered, boltField, gearGeometry, makeSpringGeometry,
} from '../../kit/geometry.js';
import {
  DIM, CYL, CAM, VALVE, ROCKER, LOBES, intakePeak, exhaustPeak, bump,
} from './config.js';
import { DEG, TAU, V, xf, merge, zCyl, circlesHull, loopBand, basisQuat } from './util.js';
import { coilCoverTextures, hondaStripTexture } from './labels.js';
import { xf0 } from './bottom.js';

function wrinkleBump() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#808080';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i += 1) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 1.5 + Math.random() * 4;
    const v = 70 + Math.random() * 120;
    g.strokeStyle = `rgba(${v},${v},${v},0.55)`;
    g.lineWidth = 1 + Math.random() * 1.6;
    g.beginPath();
    g.arc(x, y, r, Math.random() * 6, Math.random() * 6 + 2.2);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(5, 5);
  return t;
}

const UPQ = (ang) => new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), ang);
const UPV = V(0, 1, 0);
const MAINS = [-0.188, -0.094, 0, 0.094, 0.188];

function lobeGeo(lift, half, width) {
  const pts = [];
  const N = 120;
  for (let i = 0; i < N; i += 1) {
    const th = (i / N) * TAU;
    const d = Math.min(th, TAU - th);
    const r = CAM.base + lift * (d >= half ? 0 : ((1 + Math.cos((Math.PI * d) / half)) / 2) ** 1.35);
    pts.push(new THREE.Vector2(Math.cos(th) * r, Math.sin(th) * r));
  }
  return extrudeCentered(new THREE.Shape(pts), width, 0.0005, 1, 6);
}

function buildCam(e, side, lobesCfg, peakFn) {
  const psi = [];
  const parts = [];
  const mid = lobesCfg.mid;
  const low = lobesCfg.low;
  const lobeMid = lobeGeo(mid.lift, mid.half, 0.0095);
  const lobeLow = lobeGeo(low.lift, low.half, 0.0075);
  for (const c of CYL) {
    const p = -Math.PI / 2 - peakFn(c.number) / 2;
    psi.push(p);
    for (const [g, dz] of [[lobeLow, -VALVE.dz], [lobeMid, 0], [lobeLow, VALVE.dz]]) {
      const gg = g.clone();
      gg.rotateZ(p);
      gg.translate(0, 0, c.z + dz);
      parts.push(gg);
    }
  }
  const journals = [];
  const shaft = zCyl(0.0105, 0.0105, CAM.length, 20);
  for (const z of MAINS) journals.push(xf(zCyl(0.0122, 0.0122, 0.015, 24), { p: [0, 0, z] }));
  journals.push(xf(zCyl(0.0125, 0.0125, 0.01, 20), { p: [0, 0, CAM.length / 2 + 0.003] }));
  return { psi, lobes: merge([...parts, shaft]), journals: merge(journals) };
}

export function buildHead(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const head = m.castAluminum(0xc0c2bf);
  const machined = m.machinedAluminum(0xc9cac6);
  const dark = m.darkSteel(0x6d7174);
  const boltMat = m.forgedSteel(0xb0b3b5);
  const plugCover = m.plastic(0x15171a, 0.6);

  // cylinder head casting
  const s = new THREE.Shape();
  s.moveTo(-0.085, 0.212);
  s.lineTo(0.085, 0.212);
  s.lineTo(0.0885, 0.26);
  s.lineTo(0.083, 0.33);
  s.lineTo(-0.083, 0.33);
  s.lineTo(-0.0885, 0.26);
  s.closePath();
  addMesh(group, extrudeCentered(s, 0.392, 0.004, 2), head, [0, 0, 0]);

  // gasket line + intake / exhaust flange pads with stud bolts
  addMesh(group, roundedBox(0.17, 0.003, 0.394, 0.001, 1), dark, [0, 0.2125, 0]);
  const pads = [];
  for (const sx of [-1, 1]) {
    pads.push(xf(roundedBox(0.008, 0.062, 0.37, 0.002, 2), { p: [sx * 0.0875, 0.268, 0] }));
    for (const c of CYL) pads.push(xf(roundedBox(0.012, 0.05, 0.05, 0.004, 2), { p: [sx * 0.09, 0.268, c.z] }));
    // casting ribs on the vertical head walls
    for (let i = 0; i < 9; i += 1) pads.push(xf(roundedBox(0.005, 0.07, 0.008, 0.002, 1), { p: [sx * 0.0865, 0.296, -0.178 + i * 0.0445] }));
  }
  addMesh(group, merge(pads), head, [0, 0, 0]);
  // end bosses (chain cover and rear)
  addMesh(group, roundedBox(0.12, 0.09, 0.012, 0.004, 2), head, [0, 0.285, 0.2]);

  // cam bearing caps (aluminium) with hex bolts
  const caps = [];
  const bolts = [];
  for (const sx of [-1, 1]) {
    for (const z of MAINS) {
      caps.push(xf(roundedBox(0.034, 0.016, 0.02, 0.004, 2), { p: [sx * CAM.xIntake, 0.3475, z] }));
      for (const dx of [-0.0185, 0.0185]) bolts.push({ position: V(sx * CAM.xIntake + dx * sx, 0.354, z), scale: 1.2 });
    }
  }
  addMesh(group, merge(caps), machined, [0, 0, 0]);
  group.add(boltField(bolts, boltMat));

  // 16 cam-tower bolts (hollow columns) between the cams, at the plug wells
  e.headMats = { head, machined, dark, boltMat, plugCover };
  e.headGroup = group;
  e.registry.add('head', {
    name: 'Cylinder Head',
    subtitle: 'DOHC 16-VALVE · PENT-ROOF',
    description:
      'Raw-cast aluminium DOHC head, four valves per cylinder (35 mm intake, ~30 mm exhaust) in a pent-roof chamber. Cam bearing caps, the intake and exhaust port flanges and the central plug wells are cast in.',
    specs: ['16 valves · DOHC', '35 mm IN / ~30 mm EX', '11.5:1 compression', 'Chain-driven cams'],
    group,
    explode: [0, 0.16, 0],
    shellMaterials: [head, machined, dark, boltMat, plugCover],
    anchor: [0, 0.27, 0],
  });
}

export function buildValvetrain(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const valveMatI = m.forgedSteel(0xaeb2b5);
  const valveMatE = m.forgedSteel(0x8f9396);
  const spring = m.forgedSteel(0xc1c4c6);
  const rockerMat = m.castAluminum(0xa4a7a8);
  const midMat = m.machinedAluminum(0xd3d5d4);
  const shaftMat = m.forgedSteel(0x6e7276);
  const towerMat = m.forgedSteel(0x8a8d90);
  const plugTube = m.forgedSteel(0xa8abac);

  const vt = { valves: [], rockers: [], springs: [], root: group };
  const dirI = V(Math.sin(VALVE.tilt), Math.cos(VALVE.tilt), 0);
  const dirE = V(-Math.sin(VALVE.tilt), Math.cos(VALVE.tilt), 0);
  const valveGeo = (R) => new THREE.LatheGeometry(
    [[0, 0], [R, 0], [R, 0.0015], [R * 0.55, 0.0045], [0.0029, 0.0095], [0.0029, 0.066], [0.0105, 0.067], [0.0105, 0.0715], [0.0029, 0.0725], [0.0029, 0.0865], [0.0044, 0.0866], [0.0044, 0.088], [0, 0.088]]
      .map(([r, y]) => new THREE.Vector2(r, y)),
    28,
  );
  const gI = valveGeo(DIM.intakeValve / 2);
  const gE = valveGeo(DIM.exhaustValve / 2);
  const springGeo = makeSpringGeometry(0.052, 0.0098, 7);

  // rocker outlines (intake side, pivot at origin)
  const hole = () => { const h = new THREE.Path(); h.absarc(0, 0, 0.0052, 0, TAU, true); return h; };
  const priShape = new THREE.Shape([
    [-0.006, 0.007], [0.005, 0.0155], [0.024, 0.0165], [0.034, 0.0148], [0.049, -0.0045], [0.0515, -0.0095], [0.0435, -0.0122], [0.03, -0.0005], [0.01, -0.0045], [0.0, -0.0092], [-0.007, -0.004],
  ].map(([x, y]) => new THREE.Vector2(x, y)));
  priShape.holes.push(hole());
  const midShape = new THREE.Shape([
    [-0.006, 0.007], [0.005, 0.0158], [0.024, 0.0165], [0.037, 0.0125], [0.04, 0.0], [0.02, -0.0045], [0.0, -0.0092], [-0.007, -0.004],
  ].map(([x, y]) => new THREE.Vector2(x, y)));
  midShape.holes.push(hole());
  const priGeo = extrudeCentered(priShape, 0.0072, 0.0008, 1, 10);
  const midGeo = extrudeCentered(midShape, 0.0092, 0.0008, 1, 10);

  for (const sideName of ['intake', 'exhaust']) {
    const isI = sideName === 'intake';
    const sx = isI ? 1 : -1;
    const dir = isI ? dirI : dirE;
    for (const c of CYL) {
      for (const dz of [-VALVE.dz, VALVE.dz]) {
        const pivot = V(sx * VALVE.seatX, VALVE.seatY, c.z + dz);
        const vg = new THREE.Group();
        vg.position.copy(pivot);
        vg.quaternion.setFromUnitVectors(UPV, dir);
        const vm = new THREE.Mesh(isI ? gI : gE, isI ? valveMatI : valveMatE);
        vm.castShadow = true;
        vg.add(vm);
        group.add(vg);
        vt.valves.push({ cyl: c, side: sideName, group: vg, base: pivot.clone(), dir: dir.clone() });

        // coil spring fixed to the head, compresses with the retainer
        const sp = new THREE.Mesh(springGeo, spring);
        sp.position.copy(pivot).addScaledVector(dir, 0.012);
        sp.quaternion.copy(vg.quaternion);
        sp.castShadow = true;
        group.add(sp);
        vt.springs.push({ mesh: sp, valve: vt.valves[vt.valves.length - 1] });

        // primary rocker (a mirror group for the exhaust side)
        const rg = new THREE.Group();
        rg.position.set(sx * ROCKER.pivotX, ROCKER.pivotY, c.z + dz);
        rg.scale.x = sx;
        const rm = new THREE.Mesh(priGeo, isI ? rockerMat : rockerMat);
        rm.castShadow = true;
        rg.add(rm);
        group.add(rg);
        vt.rockers.push({ cyl: c, side: sideName, mesh: rm, kind: 'pri', sx });
      }
      // middle (VTEC) rocker
      const rg = new THREE.Group();
      rg.position.set(sx * ROCKER.pivotX, ROCKER.pivotY, c.z);
      rg.scale.x = sx;
      const rm = new THREE.Mesh(midGeo, midMat);
      rm.castShadow = true;
      rg.add(rm);
      group.add(rg);
      vt.rockers.push({ cyl: c, side: sideName, mesh: rm, kind: 'mid', sx });
    }
    // rocker shaft
    const rs = new THREE.Mesh(zCyl(0.0052, 0.0052, 0.4, 14), shaftMat);
    rs.position.set(sx * ROCKER.pivotX, ROCKER.pivotY, 0);
    group.add(rs);
  }
  // spark plug tubes (hollow) and head-bolt columns in the cam towers
  const tubes = [];
  for (const c of CYL) {
    const t = new THREE.CylinderGeometry(0.0145, 0.0145, 0.13, 24, 1, true);
    t.translate(0, 0.287, c.z);
    tubes.push(t);
    const ring = new THREE.CylinderGeometry(0.0165, 0.0165, 0.006, 24);
    ring.translate(0, 0.349, c.z);
    tubes.push(ring);
  }
  const tm = new THREE.Mesh(merge(tubes), plugTube);
  tm.material.side = THREE.DoubleSide;
  group.add(tm);
  const cols = [];
  for (const z of MAINS) for (const sx of [-1, 1]) {
    const g = new THREE.CylinderGeometry(0.0062, 0.0062, 0.12, 12);
    g.translate(sx * 0.058, 0.29, z);
    cols.push(g);
  }
  group.add(new THREE.Mesh(merge(cols), towerMat));

  vt.group = group;
  e.vt = vt;
  e.registry.add('valvetrain', {
    name: 'Valves, Springs & VTEC Rockers',
    subtitle: '16 VALVES · i-VTEC ROCKER ARMS',
    description:
      'Sixteen valves in a 22° tilt with dual-rate springs, driven through roller rocker arms. Per cylinder pair a primary rocker sits on each low-lift lobe and a middle rocker on the high-lift lobe; above 5,800 rpm oil pressure pins all three together so the valves follow the wild cam.',
    specs: ['IN 35 mm · EX ~30 mm', 'Lift 12.0 mm (VTEC) / 6.9 mm', 'Rocker ratio ≈1.75', 'VTEC step ≈5,800 rpm'],
    group,
    explode: [0, 0.07, 0],
    shellMaterials: [],
    anchor: [0, 0.28, 0],
  });
}

export function buildCams(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const camMat = m.forgedSteel(0x57595b);
  const journalMat = m.forgedSteel(0xaeb1b3);
  const sprocketMat = m.darkSteel(0x7e8386);
  const vtcMat = m.machinedAluminum(0xb9bbb9);
  const vtcDark = m.standard(0x23272a, { roughness: 0.5, metalness: 0.8 });

  const cams = {};
  const build = (key, sx, cfg, peak) => {
    const g = new THREE.Group();
    g.position.set(sx, CAM.y, 0);
    group.add(g);
    const b = buildCam(e, key, cfg, peak);
    const lm = new THREE.Mesh(b.lobes, camMat);
    const jm = new THREE.Mesh(b.journals, journalMat);
    lm.castShadow = jm.castShadow = true;
    g.add(lm, jm);
    // cam sprocket (+ VTC phaser on the intake cam)
    const zS = -0.2225;
    const spr = new THREE.Mesh(gearGeometry(sx > 0 ? 0.0455 : 0.0425, 0.011, sx > 0 ? 38 : 36, 0.0035), sprocketMat);
    spr.position.z = zS;
    g.add(spr);
    const hub = new THREE.Mesh(zCyl(0.0115, 0.0115, 0.04, 20), journalMat);
    hub.position.z = -0.215;
    g.add(hub);
    if (sx > 0) {
      const vtc = new THREE.Mesh(zCyl(0.0485, 0.0485, 0.0145, 40), vtcMat);
      vtc.position.z = zS - 0.0125;
      const ring = new THREE.Mesh(zCyl(0.0425, 0.0425, 0.005, 36), vtcDark);
      ring.position.z = zS - 0.021;
      const bolt = new THREE.Mesh(zCyl(0.01, 0.01, 0.008, 6), journalMat);
      bolt.position.z = zS - 0.0255;
      g.add(vtc, ring, bolt);
    } else {
      const cap = new THREE.Mesh(zCyl(0.014, 0.014, 0.006, 6), journalMat);
      cap.position.z = zS - 0.012;
      g.add(cap);
    }
    cams[key] = { group: g, psi: b.psi };
  };
  build('intake', CAM.xIntake, { mid: LOBES.intakeMid, low: LOBES.intakeLow }, intakePeak);
  build('exhaust', CAM.xExhaust, { mid: LOBES.exhaustMid, low: LOBES.exhaustLow }, exhaustPeak);
  e.cams = cams;

  // timing chain: single roller chain on crank sprocket -> exhaust cam -> intake cam
  const cg = new THREE.Group();
  e.root.add(cg);
  const chainMat = m.darkSteel(0x3a3d40);
  const guideMat = m.plastic(0x141516, 0.55);
  const crankSpr = new THREE.Mesh(gearGeometry(0.0185, 0.011, 24, 0.0035), sprocketMat);
  crankSpr.position.z = -0.2225;
  e.crankSprocket = crankSpr;
  const circles = [
    { x: 0, y: 0, r: 0.0205 },
    { x: CAM.xExhaust, y: CAM.y, r: 0.0445 },
    { x: CAM.xIntake, y: CAM.y, r: 0.0475 },
  ];
  const outline = circlesHull(circles, 48);
  const band = loopBand(outline, 0.011, 0.0034, (sh, w) => extrudeCentered(sh, w, 0.0005, 1, 4));
  const chain = new THREE.Mesh(band, chainMat);
  chain.position.z = -0.2225;
  chain.castShadow = true;
  cg.add(chain);
  // chain guide blade (right/tension side) and tensioner
  const guide = new THREE.Mesh(extrudeCentered(new THREE.Shape([
    new THREE.Vector2(0.026, 0.035), new THREE.Vector2(0.032, 0.036), new THREE.Vector2(0.056, 0.28), new THREE.Vector2(0.05, 0.285),
  ]), 0.012, 0.0008, 1), guideMat);
  guide.position.z = -0.2225;
  cg.add(guide);
  const guide2 = new THREE.Mesh(extrudeCentered(new THREE.Shape([
    new THREE.Vector2(-0.024, 0.04), new THREE.Vector2(-0.03, 0.04), new THREE.Vector2(-0.056, 0.285), new THREE.Vector2(-0.05, 0.29),
  ]), 0.012, 0.0008, 1), guideMat);
  guide2.position.z = -0.2225;
  cg.add(guide2);
  const tens = new THREE.Mesh(zCyl(0.011, 0.011, 0.03, 18), journalMat);
  tens.position.set(0.07, 0.19, -0.2225);
  tens.rotation.set(0, 0, 0);
  cg.add(tens);
  cg.add(crankSpr);
  e.chainGroup = cg;
  e.registry.add('timing-chain', {
    name: 'Timing Chain & Sprockets',
    subtitle: 'SINGLE ROLLER CHAIN · 2:1',
    description:
      'A maintenance-free single roller chain runs from the crank sprocket over both cam sprockets, with a spring tensioner and plastic guide blades. The cam sprockets have twice the crank sprocket\'s teeth, so cams turn at half crank speed.',
    specs: ['Crank : cam = 1 : 2', 'Single roller chain', 'Hydraulic tensioner'],
    group: cg,
    explode: [0, 0, -0.1],
    shellMaterials: [],
    anchor: [0, 0.17, -0.2225],
  });
  e.registry.add('camshafts', {
    name: 'Camshafts & VTC Phaser',
    subtitle: '3-LOBE i-VTEC · VTC OIL-VANE',
    description:
      'Two forged camshafts, each with low–mid–low lobe triplets per cylinder. The intake cam carries the VTC oil-vane phaser behind the sprocket that advances cam timing continuously with load. Both turn at half crank speed.',
    specs: ['Cam speed = ½ crank', 'IN duration ≈224° (VTEC)', 'VTC on intake cam', '5 journals each'],
    group,
    explode: [0, 0.28, 0],
    shellMaterials: [],
    anchor: [0, 0.337, 0],
  });
}

export function buildCovers(e) {
  const m = e.mats;
  // ---- red wrinkle-finish cam cover
  const g1 = new THREE.Group();
  e.root.add(g1);
  const red = m.wrinkle(0x8a0b12);
  red.roughness = 0.7;
  red.metalness = 0.1;
  red.clearcoat = 0.18;
  red.clearcoatRoughness = 0.55;
  red.bumpMap = wrinkleBump();
  red.bumpScale = 1.4;
  const silver = m.machinedAluminum(0xd6d8d6);
  const stripTex = hondaStripTexture();
  const stripMat = m.standard(0xffffff, { roughness: 0.28, metalness: 0.85, map: stripTex });
  const capMat = m.standard(0x1b1d1f, { roughness: 0.45, metalness: 0.2 });
  const capRing = m.chrome(0xc7c9c8);
  const boltMat = m.forgedSteel(0xbfc2c4);

  const s = new THREE.Shape();
  s.moveTo(-0.087, 0.331);
  s.lineTo(0.087, 0.331);
  s.lineTo(0.083, 0.372);
  s.lineTo(0.07, 0.4);
  s.lineTo(0.06, 0.4035);
  s.lineTo(-0.06, 0.4035);
  s.lineTo(-0.07, 0.4);
  s.lineTo(-0.083, 0.372);
  s.closePath();
  addMesh(g1, extrudeCentered(s, 0.384, 0.006, 3), red, [0, 0, 0]);
  // raised rim bosses for the bolts and the end walls
  const bolts = [];
  for (let i = 0; i < 6; i += 1) {
    const z = -0.17 + (i / 5) * 0.34;
    bolts.push({ position: V(-0.064, 0.4035, z), scale: 1.1 });
    bolts.push({ position: V(0.064, 0.4035, z), scale: 1.1 });
  }
  g1.add(boltField(bolts, boltMat));
  // silver HONDA strip along the exhaust half
  const strip = new THREE.Mesh(roundedBox(0.028, 0.0035, 0.29, 0.0008, 1), stripMat);
  strip.position.set(-0.0485, 0.4055, -0.02);
  g1.add(strip);
  const stripFace = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.027), new THREE.MeshStandardMaterial({ map: stripTex, roughness: 0.28, metalness: 0.85 }));
  stripFace.quaternion.copy(basisQuat(V(0, 0, -1), V(-1, 0, 0)));
  stripFace.position.set(-0.0485, 0.4076, -0.02);
  g1.add(stripFace);
  const sb = [];
  for (let i = 0; i < 6; i += 1) sb.push({ position: V(-0.0485, 0.4073, -0.145 + i * 0.058), scale: 0.5 });
  g1.add(boltField(sb, boltMat));
  // oil filler cap + black fill-port plug + breather
  const cap = new THREE.Mesh(zCyl(0.0185, 0.0185, 0.012, 32).rotateX(Math.PI / 2), capMat);
  cap.position.set(-0.04, 0.409, 0.152);
  const capR = new THREE.Mesh(new THREE.TorusGeometry(0.0188, 0.0022, 10, 36).rotateX(Math.PI / 2), capRing);
  capR.position.set(-0.04, 0.4135, 0.152);
  const capKnurl = [];
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * TAU;
    capKnurl.push(xf(new THREE.BoxGeometry(0.0035, 0.004, 0.012), { p: [Math.cos(a) * 0.0185, 0.0415 - 0.0, Math.sin(a) * 0.0185], r: [0, -a, 0] }));
  }
  const knurl = new THREE.Mesh(merge(capKnurl), capMat);
  knurl.position.set(-0.04, 0.37, 0.152);
  g1.add(cap, capR);
  const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.014, 18), capMat);
  plug.position.set(-0.04, 0.4105, -0.152);
  g1.add(plug);
  e.coverMats = { red, silver, stripMat, capMat, capRing, boltMat };
  e.registry.add('cam-cover', {
    name: 'Cam Cover (Valve Cover)',
    subtitle: 'RED WRINKLE-FINISH · TYPE R',
    description:
      'Cast cam cover finished in Honda\'s red wrinkle paint, carrying the silver HONDA strip, the oil filler cap and the PCV breather. It seals the oil-wetted camshafts and VTEC rockers.',
    specs: ['Red crinkle finish', 'Silver HONDA strip', 'Oil filler cap', '12 perimeter bolts'],
    group: g1,
    explode: [0, 0.4, 0],
    shellMaterials: [red, stripMat, capMat, capRing, boltMat],
    anchor: [0, 0.4, 0],
  });
  g1.userData.stripFaceMat = stripFace.material;
  e.registry.parts.get('cam-cover').shellMaterials.push(stripFace.material);

  // ---- silver coil cover (HONDA / i-VTEC)
  const g2 = new THREE.Group();
  e.root.add(g2);
  const tex = coilCoverTextures();
  const coil = m.standard(0x8e9190, { roughness: 0.5, metalness: 0.45, envMapIntensity: 0.5 });
  const coilTop = new THREE.MeshStandardMaterial({ map: tex.map, bumpMap: tex.bump, bumpScale: 1.6, roughness: 0.6, metalness: 0.12, envMapIntensity: 0.35 });
  const dome = m.chrome(0xd2d4d3);
  const cs = new THREE.Shape();
  [[-0.03, 0.4025], [-0.03, 0.4255], [0.058, 0.4125], [0.074, 0.4045], [0.09, 0.385], [0.0915, 0.356], [0.0855, 0.356], [0.0865, 0.372], [0.0725, 0.4], [0.06, 0.4045]]
    .forEach(([x, y], i) => (i === 0 ? cs.moveTo(x, y) : cs.lineTo(x, y)));
  cs.closePath();
  const csGeo = extrudeCentered(cs, 0.31, 0.004, 2);
  addMesh(g2, csGeo, coil, [0, 0, 0]);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.082), coilTop);
  label.quaternion.copy(basisQuat(V(0, 0, -1), V(-0.9898, 0.1428, 0)));
  label.position.set(0.016, 0.4225, 0);
  g2.add(label);
  // four dome fasteners
  for (const [x, z] of [[0.07, -0.13], [0.07, 0.13], [-0.02, -0.13], [-0.02, 0.13]]) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.0086, 18, 10, 0, TAU, 0, Math.PI / 2), dome);
    d.position.set(x, x > 0 ? 0.4085 : 0.4262, z);
    d.scale.y = 0.75;
    g2.add(d);
  }
  coilTop.color.set(0xa9aaaa);
  e.coilTopMat = coilTop;
  e.registry.add('coil-cover', {
    name: 'Coil-on-Plug Cover',
    subtitle: 'SILVER · RAISED HONDA / i-VTEC',
    description:
      'Satin-silver cover over the four direct-ignition coils, with raised HONDA lettering, the red i-VTEC badge, three sculpted ribs and four dome-head fasteners.',
    specs: ['Raised HONDA lettering', 'i-VTEC badge', '4 dome fasteners', '4 coil-on-plug units beneath'],
    group: g2,
    explode: [0, 0.54, 0],
    shellMaterials: [coil, coilTop, dome],
    anchor: [0.01, 0.415, 0],
  });
}

export function buildTimingCover(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const cast = m.castAluminum(0xb9bbb8);
  const machined = m.machinedAluminum(0xc9cac6);
  const dark = m.darkSteel(0x6d7174);
  const boltMat = m.forgedSteel(0xb4b7b9);
  const s = new THREE.Shape();
  s.moveTo(-0.1, -0.063);
  s.lineTo(0.1, -0.063);
  s.lineTo(0.108, 0.012);
  s.lineTo(0.098, 0.1);
  s.lineTo(0.09, 0.215);
  s.lineTo(0.09, 0.378);
  s.lineTo(0.076, 0.4);
  s.lineTo(-0.076, 0.4);
  s.lineTo(-0.09, 0.378);
  s.lineTo(-0.09, 0.215);
  s.lineTo(-0.098, 0.1);
  s.lineTo(-0.108, 0.012);
  s.closePath();
  addMesh(group, extrudeCentered(s, 0.046, 0.004, 2), cast, [0, 0, -0.223]);
  // stepped relief: rear flange rim and a raised front pocket
  const rim = new THREE.Shape();
  [[-0.104, -0.067], [0.104, -0.067], [0.113, 0.012], [0.103, 0.1], [0.095, 0.215], [0.095, 0.38], [0.08, 0.405], [-0.08, 0.405], [-0.095, 0.38], [-0.095, 0.215], [-0.103, 0.1], [-0.113, 0.012]]
    .forEach(([x, y], i) => (i === 0 ? rim.moveTo(x, y) : rim.lineTo(x, y)));
  rim.closePath();
  addMesh(group, extrudeCentered(rim, 0.012, 0.002, 1), cast, [0, 0, -0.205]);
  const pocket = new THREE.Shape();
  [[-0.075, 0.0], [0.075, 0.0], [0.082, 0.1], [0.075, 0.22], [0.08, 0.37], [0.065, 0.392], [-0.065, 0.392], [-0.08, 0.37], [-0.075, 0.22], [-0.082, 0.1]]
    .forEach(([x, y], i) => (i === 0 ? pocket.moveTo(x, y) : pocket.lineTo(x, y)));
  pocket.closePath();
  addMesh(group, extrudeCentered(pocket, 0.006, 0.002, 1), cast, [0, 0, -0.2455]);
  for (const sx of [-1, 1]) for (const y of [0.05, 0.12, 0.28]) addMesh(group, roundedBox(0.008, 0.012, 0.016, 0.002, 1), cast, [sx * 0.1, y, -0.215]);
  // front-face casting details: cam sprocket bosses, crank seal, water pump housing
  for (const sx of [-1, 1]) {
    addMesh(group, xf(zCyl(0.056, 0.056, 0.012, 44), { p: [sx * 0.033, 0.337, -0.249] }), cast, [0, 0, 0]);
  }
  addMesh(group, xf(zCyl(0.04, 0.04, 0.008, 36), { p: [0.033, 0.337, -0.2575] }), machined, [0, 0, 0]);
  addMesh(group, roundedBox(0.11, 0.1, 0.01, 0.004, 2), cast, [0, 0.19, -0.246]);
  addMesh(group, xf(zCyl(0.052, 0.052, 0.014, 40), { p: [0, 0.172, -0.25] }), machined, [0, 0, 0]);
  addMesh(group, xf(zCyl(0.04, 0.04, 0.012, 36), { p: [0, 0, -0.248] }), machined, [0, 0, 0]);
  addMesh(group, xf(zCyl(0.0165, 0.0165, 0.01, 20), { p: [0, 0, -0.254] }), dark, [0, 0, 0]);
  // thermostat / VTC solenoid fittings
  addMesh(group, xf(zCyl(0.014, 0.014, 0.04, 16), { p: [0.062, 0.31, -0.255], r: [0, 0, 0] }), machined, [0, 0, 0]);
  // cast cross ribs, VTC cover bolt rings, sensors
  for (const y of [0.075, 0.275]) addMesh(group, roundedBox(0.17, 0.007, 0.008, 0.002, 1), cast, [0, y, -0.25]);
  const ringBolts = [];
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * TAU + 0.2;
      ringBolts.push({ position: V(sx * 0.033 + Math.cos(a) * 0.047, 0.337 + Math.sin(a) * 0.047, -0.2555), quaternion: UPQ(-Math.PI / 2), scale: 1.0 });
    }
  }
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU;
    ringBolts.push({ position: V(Math.cos(a) * 0.044, 0.172 + Math.sin(a) * 0.044, -0.2585), quaternion: UPQ(-Math.PI / 2), scale: 1.0 });
  }
  group.add(boltField(ringBolts, boltMat));
  addMesh(group, roundedBox(0.022, 0.018, 0.026, 0.004, 1), m.plastic(0x1b1c1e, 0.5), [-0.064, 0.05, -0.262]);
  addMesh(group, roundedBox(0.008, 0.006, 0.012, 0.002, 1), m.plastic(0x2c6fb5, 0.5), [-0.064, 0.062, -0.262]);
  addMesh(group, xf(zCyl(0.011, 0.011, 0.02, 14), { p: [0.07, 0.1, -0.256] }), machined, [0, 0, 0]);
  addMesh(group, xf(zCyl(0.02, 0.02, 0.03, 18), { p: [-0.07, 0.24, -0.262] }), machined, [0, 0, 0]);
  // perimeter bolts
  const bolts = [];
  const bp = [[-0.086, 0.37], [0.086, 0.37], [-0.086, 0.26], [0.086, 0.26], [-0.092, 0.12], [0.092, 0.12], [-0.098, 0.03], [0.098, 0.03], [-0.088, -0.055], [0.088, -0.055], [0.0, -0.058], [-0.045, -0.058], [0.045, -0.058], [0, 0.395], [-0.05, 0.395], [0.05, 0.395], [-0.04, 0.215], [0.04, 0.215], [-0.03, 0.12], [0.03, 0.12]];
  for (const [x, y] of bp) bolts.push({ position: V(x, y, -0.246), quaternion: UPQ(-Math.PI / 2), scale: 1.3 });
  group.add(boltField(bolts, boltMat));
  e.timingMats = { cast, machined, dark, boltMat };
  e.timingCoverGroup = group;
  e.registry.add('timing-cover', {
    name: 'Timing Chain Cover',
    subtitle: 'CAST ALUMINIUM · FRONT END',
    description:
      'The cast aluminium front cover seals the timing chain, houses the crank seal and carries the water-pump housing, the oil pump bolts on behind it. Accessory brackets bolt to its face.',
    specs: ['Cast aluminium', 'Water pump housing', 'Crank oil seal', '20 perimeter bolts'],
    group,
    explode: [0, 0, -0.14],
    shellMaterials: [cast, machined, dark, boltMat],
    anchor: [0, 0.15, -0.25],
  });
}

// ------------------------------------------------------------------------------------------------
// pose
// ------------------------------------------------------------------------------------------------
export function poseTop(e, a) {
  e.cams.intake.group.rotation.z = a * 0.5;
  e.cams.exhaust.group.rotation.z = a * 0.5;
  if (e.crankSprocket) e.crankSprocket.rotation.z = a;
  const v = e.vtec;
  const aI = e.cams.intake.group.rotation.z;
  const aE = e.cams.exhaust.group.rotation.z;
  const camLift = (kind, ci) => {
    const psi = (kind === 'intake' ? e.cams.intake : e.cams.exhaust).psi[ci];
    const rot = kind === 'intake' ? aI : aE;
    const d = psi + rot + Math.PI / 2; // lobe tip direction relative to the "down" contact direction
    const lm = kind === 'intake' ? LOBES.intakeMid : LOBES.exhaustMid;
    const ll = kind === 'intake' ? LOBES.intakeLow : LOBES.exhaustLow;
    const lowL = ll.lift * bump(d, ll.half);
    const midL = lm.lift * bump(d, lm.half);
    return { low: lowL, mid: midL };
  };
  const lifts = { intake: [], exhaust: [] };
  for (const k of ['intake', 'exhaust']) for (let i = 0; i < 4; i += 1) lifts[k].push(camLift(k, i));
  e.lifts = lifts;
  const pivotToTip = 0.0478;
  const pivotToCam = 0.0268;
  for (const vv of e.vt.valves) {
    const l = lifts[vv.side][vv.cyl.index];
    const lc = l.low * (1 - v) + l.mid * v;
    const lv = lc * DIM.rocker;
    vv.lift = lv;
    vv.group.position.copy(vv.base).addScaledVector(vv.dir, -lv);
  }
  for (const sp of e.vt.springs) {
    sp.mesh.scale.y = (0.056 - sp.valve.lift) / 0.056 + 0.0;
  }
  for (const r of e.vt.rockers) {
    const l = lifts[r.side][r.cyl.index];
    const lc = r.kind === 'mid' ? l.mid : l.low * (1 - v) + l.mid * v;
    const delta = lc / pivotToCam;
    r.mesh.rotation.z = -delta;
  }
}
