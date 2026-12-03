import * as THREE from 'three';
import {
  addMesh, roundedBox, extrudeCentered, boltField, gearGeometry, makeSpringGeometry, ringGeometry,
} from '../../kit/geometry.js';
import {
  DIM, CYL, MAINS, CAM, VALVE, ROCKER, LOBES, intakePeak, exhaustPeak,
} from './config.js';
import { DEG, TAU, V, xf, merge, zCyl, beltLoop, loopBand, basisQuat, bump } from './util.js';
import { coverPlaqueTexture, castMarkTexture } from './labels.js';
import { xf0 } from './bottom.js';

const UPQ = (ang) => new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), ang);
const UPV = V(0, 1, 0);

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

/** One camshaft: five paired lobes, six journals and a front phaser/adjustment wheel. */
function buildCam(e, side, cfg, peakFn) {
  const psi = [];
  const parts = [];
  const lobe = lobeGeo(cfg.lift, cfg.half, 0.0095);
  for (const c of CYL) {
    const p = -Math.PI / 2 - peakFn(c.number) / 2;
    psi.push(p);
    for (const dz of [-VALVE.dz, VALVE.dz]) {
      const gg = lobe.clone();
      gg.rotateZ(p);
      gg.translate(0, 0, c.z + dz);
      parts.push(gg);
    }
  }
  const shaft = zCyl(0.0105, 0.0105, CAM.length, 20);
  const journals = [];
  for (const z of MAINS) journals.push(xf(zCyl(0.0122, 0.0122, 0.015, 24), { p: [0, 0, z] }));
  journals.push(xf(zCyl(0.0125, 0.0125, 0.01, 20), { p: [0, 0, CAM.length / 2 + 0.003] }));
  return { psi, lobes: merge([...parts, shaft]), journals: merge(journals) };
}

export function buildHead(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const head = m.castAluminum(0xc2c4c1);
  const machined = m.machinedAluminum(0xcacbc7);
  const dark = m.darkSteel(0x75797c);
  const boltMat = m.forgedSteel(0xb0b3b5);

  // Single long aluminium DOHC head casting, one port per cylinder per side.
  const s = new THREE.Shape();
  s.moveTo(-0.087, DIM.deck);
  s.lineTo(0.087, DIM.deck);
  s.lineTo(0.09, 0.265);
  s.lineTo(0.084, 0.337);
  s.lineTo(-0.084, 0.337);
  s.lineTo(-0.09, 0.265);
  s.closePath();
  addMesh(group, extrudeCentered(s, 0.492, 0.004, 2), head, [0, 0, 0]);
  // five-ply head gasket line
  addMesh(group, roundedBox(0.174, 0.003, 0.494, 0.001, 1), dark, [0, DIM.deck + 0.0015, 0]);

  const pads = [];
  for (const sx of [-1, 1]) {
    pads.push(xf(roundedBox(0.008, 0.064, 0.475, 0.002, 2), { p: [sx * 0.0905, 0.268, 0] }));
    for (const c of CYL) pads.push(xf(roundedBox(0.012, 0.052, 0.052, 0.004, 2), { p: [sx * 0.093, 0.268, c.z] }));
    for (let i = 0; i < 11; i += 1) pads.push(xf(roundedBox(0.005, 0.068, 0.008, 0.002, 1), { p: [sx * 0.0885, 0.297, -0.22 + i * 0.044] }));
  }
  addMesh(group, merge(pads), head, [0, 0, 0]);
  // rear chain-end boss and front cam-adjuster face
  addMesh(group, roundedBox(0.12, 0.09, 0.014, 0.004, 2), head, [0, 0.29, 0.252]);
  addMesh(group, roundedBox(0.12, 0.08, 0.014, 0.004, 2), head, [0, 0.29, -0.252]);
  const caps = [];
  const capBolts = [];
  for (const sx of [-1, 1]) {
    for (const z of MAINS) {
      caps.push(xf(roundedBox(0.034, 0.016, 0.02, 0.004, 2), { p: [sx * CAM.xIntake, CAM.y + 0.008, z] }));
      for (const dx of [-0.0185, 0.0185]) capBolts.push({ position: V(sx * CAM.xIntake + dx * sx, CAM.y + 0.015, z), scale: 1.2 });
    }
  }
  addMesh(group, merge(caps), machined, [0, 0, 0]);
  group.add(boltField(capBolts, boltMat));
  // head-bolt columns through the cam towers
  const cols = [];
  for (const z of MAINS) for (const sx of [-1, 1]) {
    const g = new THREE.CylinderGeometry(0.0062, 0.0062, 0.12, 12);
    g.translate(sx * 0.056, 0.292, z);
    cols.push(g);
  }
  group.add(new THREE.Mesh(merge(cols), m.forgedSteel(0x8a8d90)));

  e.headMats = { head, machined, dark, boltMat };
  e.headGroup = group;
  e.registry.add('head', {
    name: 'DOHC 20-Valve Head',
    subtitle: 'ALUMINIUM · AVS EXHAUST CAMS',
    description:
      'Long sand-cast aluminium head: five exhaust and five intake ports on 88 mm centres, two overhead camshafts, four valves per cylinder and roller-type finger followers. A five-ply head gasket and ultra-high-strength bolts handle the higher peak pressures.',
    specs: ['20 valves · DOHC', '33.85 mm IN / 28 mm EX', 'AVS on exhaust side', 'Five-ply head gasket'],
    group,
    explode: [0, 0.16, 0],
    shellMaterials: [head, machined, dark, boltMat],
    anchor: [0, 0.28, 0],
  });
}

export function buildValvetrain(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const valveMatI = m.forgedSteel(0xb0b4b7);
  const valveMatE = m.forgedSteel(0x929699);
  const spring = m.forgedSteel(0xc1c4c6);
  const rockerMat = m.castAluminum(0xa8abac);
  const shaftMat = m.forgedSteel(0x717579);
  const plugTube = m.forgedSteel(0xa8abac);

  const vt = { valves: [], rockers: [], springs: [], root: group };
  const dirI = V(Math.sin(VALVE.tilt), Math.cos(VALVE.tilt), 0);
  const dirE = V(-Math.sin(VALVE.tilt), Math.cos(VALVE.tilt), 0);
  const valveGeo = (R) => new THREE.LatheGeometry(
    [
      [0, 0], [R, 0], [R, 0.0015], [R * 0.55, 0.0045], [0.0029, 0.0095], [0.0029, 0.066],
      [0.0105, 0.067], [0.0105, 0.0715], [0.0029, 0.0725], [0.0029, 0.0865], [0.0044, 0.0866], [0.0044, 0.088], [0, 0.088],
    ].map(([r, y]) => new THREE.Vector2(r, y)),
    28,
  );
  const gI = valveGeo(DIM.intakeValve / 2);
  const gE = valveGeo(DIM.exhaustValve / 2);
  const springGeo = makeSpringGeometry(0.052, 0.0098, 7);

  const hole = () => { const h = new THREE.Path(); h.absarc(0, 0, 0.0052, 0, TAU, true); return h; };
  const priShape = new THREE.Shape([
    [-0.006, 0.007], [0.005, 0.0155], [0.024, 0.0165], [0.034, 0.0148], [0.049, -0.0045],
    [0.0515, -0.0095], [0.0435, -0.0122], [0.03, -0.0005], [0.01, -0.0045], [0.0, -0.0092], [-0.007, -0.004],
  ].map(([x, y]) => new THREE.Vector2(x, y)));
  priShape.holes.push(hole());
  const priGeo = extrudeCentered(priShape, 0.0072, 0.0008, 1, 10);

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

        const sp = new THREE.Mesh(springGeo, spring);
        sp.position.copy(pivot).addScaledVector(dir, 0.012);
        sp.quaternion.copy(vg.quaternion);
        sp.castShadow = true;
        group.add(sp);
        vt.springs.push({ mesh: sp, valve: vt.valves[vt.valves.length - 1] });

        const rg = new THREE.Group();
        rg.position.set(sx * ROCKER.pivotX, ROCKER.pivotY, c.z + dz);
        rg.scale.x = sx;
        const rm = new THREE.Mesh(priGeo, rockerMat);
        rm.castShadow = true;
        rg.add(rm);
        group.add(rg);
        vt.rockers.push({ cyl: c, side: sideName, mesh: rm, sx });
      }
    }
    const rs = new THREE.Mesh(zCyl(0.0052, 0.0052, 0.48, 14), shaftMat);
    rs.position.set(sx * ROCKER.pivotX, ROCKER.pivotY, 0);
    group.add(rs);
  }

  // Spark-plug tubes down the centre of each pent-roof chamber.
  const tubes = [];
  for (const c of CYL) {
    const t = new THREE.CylinderGeometry(0.0135, 0.0135, 0.12, 24, 1, true);
    t.translate(0, 0.29, c.z);
    tubes.push(t);
    const ring = new THREE.CylinderGeometry(0.0155, 0.0155, 0.006, 24);
    ring.translate(0, 0.352, c.z);
    tubes.push(ring);
  }
  const tm = new THREE.Mesh(merge(tubes), plugTube);
  tm.material.side = THREE.DoubleSide;
  group.add(tm);

  vt.group = group;
  e.vt = vt;
  e.registry.add('valvetrain', {
    name: 'Valves, Springs & Followers',
    subtitle: '20 VALVES · ROLLER FINGER FOLLOWERS',
    description:
      'Twenty sodium-filled valves (two intake and two exhaust per cylinder) with roller-type cam followers, springs and support elements. Exhaust followers carry the switchable AVS elements for the part-throttle and power cam profiles.',
    specs: ['IN 33.85 / EX 28 mm', 'Lift 10.7 / 10.0 mm', 'AVS 200° / 270° exhaust duration', '20 valves · 4 per cylinder'],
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
  const camMat = m.forgedSteel(0x5b5e60);
  const journalMat = m.forgedSteel(0xafb2b4);
  const sprocketMat = m.darkSteel(0x81868a);
  const phaserMat = m.machinedAluminum(0xc0c2bf);
  const phaserDark = m.standard(0x9ba0a3, { roughness: 0.52, metalness: 0.75 });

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
    // Front cam adjuster / phaser on each shaft.
    const zS = -0.255;
    const spr = new THREE.Mesh(gearGeometry(key === 'intake' ? 0.032 : 0.031, 0.011, key === 'intake' ? 30 : 28, 0.0032), sprocketMat);
    spr.position.z = zS;
    g.add(spr);
    const hub = new THREE.Mesh(zCyl(0.0115, 0.0115, 0.04, 20), journalMat);
    hub.position.z = -0.247;
    g.add(hub);
    const phaser = new THREE.Mesh(zCyl(0.034, 0.034, 0.014, 40), phaserMat);
    phaser.position.z = zS - 0.014;
    const face = new THREE.Mesh(zCyl(0.029, 0.029, 0.005, 36), phaserDark);
    face.position.z = zS - 0.022;
    const bolt = new THREE.Mesh(zCyl(0.01, 0.01, 0.008, 6), journalMat);
    bolt.position.z = zS - 0.027;
    g.add(phaser, face, bolt);
    const pb = [];
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * TAU;
      pb.push({
        position: new THREE.Vector3(Math.cos(a) * 0.022, Math.sin(a) * 0.022, -0.283),
        quaternion: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2),
        scale: 0.9,
      });
    }
    g.add(boltField(pb, journalMat));
    cams[key] = { group: g, psi: b.psi };
  };
  build('intake', CAM.xIntake, LOBES.intake, intakePeak);
  build('exhaust', CAM.xExhaust, LOBES.exhaustHigh, exhaustPeak);
  e.cams = cams;

  // AVS sliding cam elements on the exhaust shaft (cylinders 3/4/5 actuators).
  const avs = new THREE.Group();
  e.root.add(avs);
  const avsMat = m.machinedAluminum(0xb6b9ba);
  const elements = [];
  for (const c of CYL.filter((cc) => cc.number >= 3)) {
    for (const dz of [-VALVE.dz - 0.012, VALVE.dz + 0.012]) {
      elements.push(xf(zCyl(0.016, 0.016, 0.007, 24), { p: [CAM.xExhaust, CAM.y, c.z + dz] }));
    }
  }
  addMesh(avs, merge(elements), avsMat, [0, 0, 0]);
  e.registry.add('avs-cam-elements', {
    name: 'AVS Exhaust Cam Elements',
    subtitle: 'TWO-PROFILE · N595 / N603 / N611',
    description:
      'Sliding splined cam elements on the exhaust shaft switch between a 200° part-throttle profile and a 270° power profile; hydraulically actuated by N595, N603 and N611 on cylinders 3, 4 and 5. Lift stays at 10 mm.',
    specs: ['200° / 270° duration', 'Exhaust side only', '3 cam actuators', '50° IN / 42° EX phasing'],
    group: avs,
    explode: [-0.12, 0.24, 0],
    shellMaterials: [avsMat],
    anchor: [CAM.xExhaust, CAM.y, 0.1],
  });

  // Two-stage rear chain drive: primary crank -> intermediate shaft, secondary -> both cams.
  const cg = new THREE.Group();
  e.root.add(cg);
  const chainMat = m.darkSteel(0x3e4144);
  const guideMat = m.plastic(0x17191a, 0.55);
  const crankSpr = new THREE.Mesh(gearGeometry(0.0185, 0.011, 24, 0.0035), sprocketMat);
  crankSpr.position.z = 0.286;
  e.crankSprocket = crankSpr;
  const idlerX = -0.072;
  const idlerY = 0.188;
  const primary = new THREE.Mesh(
    loopBand(beltLoop([
      { x: 0, y: 0, r: 0.0205 }, { x: idlerX, y: idlerY, r: 0.026 },
    ]), 0.011, 0.0032, (sh, w) => extrudeCentered(sh, w, 0.0005, 1, 4)),
    chainMat,
  );
  primary.position.z = 0.286;
  const idler = new THREE.Mesh(gearGeometry(0.025, 0.011, 32, 0.0032), sprocketMat);
  idler.position.set(idlerX, idlerY, 0.286);
  e.chainIdler = idler;
  const secondary = new THREE.Mesh(
    loopBand(beltLoop([
      { x: idlerX, y: idlerY, r: 0.027 },
      { x: CAM.xExhaust, y: CAM.y, r: 0.034 },
      { x: CAM.xIntake, y: CAM.y, r: 0.034 },
    ]), 0.011, 0.0032, (sh, w) => extrudeCentered(sh, w, 0.0005, 1, 4)),
    chainMat,
  );
  secondary.position.z = 0.3035;
  const guide = new THREE.Mesh(extrudeCentered(new THREE.Shape([
    new THREE.Vector2(0.051, 0.045), new THREE.Vector2(0.057, 0.045),
    new THREE.Vector2(0.061, 0.28), new THREE.Vector2(0.055, 0.285),
  ]), 0.011, 0.0008, 1), guideMat);
  guide.position.z = 0.3035;
  guide.castShadow = true;
  const tensioner = new THREE.Mesh(zCyl(0.011, 0.011, 0.03, 18), journalMat);
  tensioner.position.set(0.062, 0.2, 0.3035);
  cg.add(primary, secondary, idler, crankSpr, guide, tensioner);
  e.chainGroup = cg;
  e.registry.add('timing-drive', {
    name: 'Two-Stage Rear Chain Drive',
    subtitle: 'TOOTHED PRIMARY · ROLLER SECONDARY',
    description:
      'Compact two-stage chain drive at the gearbox end: a toothed primary chain from the crank to an intermediate shaft driving the high-pressure fuel pump, then a roller secondary chain to both camshafts. Both cams turn at half crank speed.',
    specs: ['Crank : cam = 1 : 2', 'Toothed primary + roller secondary', 'HP pump on intermediate shaft', 'Hydraulic tensioner'],
    group: cg,
    explode: [0, 0, 0.16],
    shellMaterials: [],
    anchor: [0, 0.17, 0.3],
  });
  e.registry.add('camshafts', {
    name: 'Camshafts & Phasers',
    subtitle: 'DOHC · 2:1 · CAM ADJUSTERS',
    description:
      'Two forged overhead shafts with paired lobes for twenty valves, six journals each and oil-vane adjusters at the front. Intake phasing reaches 50° CA, exhaust 42° CA; the cam drive runs at exactly half crank speed.',
    specs: ['Cam speed = ½ crank', 'Intake 250° CA duration', '50° IN / 42° EX phasing', 'Six journals per cam'],
    group,
    explode: [0, 0.28, 0],
    shellMaterials: [],
    anchor: [0, CAM.y, 0],
  });
}

export function buildCovers(e) {
  const m = e.mats;
  // Satin-red five-cylinder cam cover with five individual coils and a silver 2.5 TFSI plaque.
  const g1 = new THREE.Group();
  e.root.add(g1);
  const red = m.paint(0xb00d18, { roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.28, metalness: 0.12 });
  const darkRed = m.paint(0x7c0b12, { roughness: 0.55, clearcoat: 0.3, metalness: 0.12 });
  const brightRed = m.paint(0xc1101c, { roughness: 0.45, clearcoat: 0.45, metalness: 0.12 });
  const machined = m.machinedAluminum(0xd0d2ce);
  const capMat = m.standard(0x1c1e20, { roughness: 0.48, metalness: 0.2 });
  const coilMat = m.standard(0x222427, { roughness: 0.62, metalness: 0.12 });
  const boltMat = m.forgedSteel(0xc0c3c5);
  const plaqueTex = coverPlaqueTexture();
  const plaqueMat = m.standard(0xffffff, { roughness: 0.3, metalness: 0.72, map: plaqueTex, envMapIntensity: 0.9 });

  const s = new THREE.Shape();
  s.moveTo(-0.082, 0.334);
  s.lineTo(0.082, 0.334);
  s.lineTo(0.086, 0.364);
  s.lineTo(0.069, 0.399);
  s.lineTo(0.057, 0.405);
  s.lineTo(-0.057, 0.405);
  s.lineTo(-0.069, 0.399);
  s.lineTo(-0.086, 0.364);
  s.closePath();
  addMesh(g1, extrudeCentered(s, 0.492, 0.006, 3), red, [0, 0, 0]);
  // raised coil wells
  const wells = [];
  for (const c of CYL) {
    wells.push(xf(roundedBox(0.078, 0.006, 0.074, 0.006, 2), { p: [0, 0.407, c.z] }));
    wells.push(xf(roundedBox(0.084, 0.004, 0.009, 0.002, 1), { p: [0, 0.405, c.z - 0.037] }));
  }
  addMesh(g1, merge(wells), darkRed, [0, 0, 0]);
  // moulded longitudinal ribs between the coil wells
  const coverRibs = [];
  for (const sx of [-1, 1]) coverRibs.push(xf(roundedBox(0.004, 0.003, 0.44, 0.001, 1), { p: [sx * 0.05, 0.408, 0] }));
  addMesh(g1, merge(coverRibs), brightRed, [0, 0, 0]);
  // five black individual coil tops on the wells
  const coils = [];
  for (const c of CYL) {
    coils.push(xf(roundedBox(0.056, 0.012, 0.057, 0.005, 2), { p: [0, 0.414, c.z] }));
    coils.push(xf(roundedBox(0.024, 0.004, 0.024, 0.002, 1), { p: [0, 0.4215, c.z] }));
  }
  addMesh(g1, merge(coils), coilMat, [0, 0, 0]);
  // perimeter bolts
  const bolts = [];
  for (let i = 0; i < 7; i += 1) {
    const z = -0.2 + (i / 6) * 0.4;
    bolts.push({ position: V(-0.071, 0.401, z), scale: 1.1 });
    bolts.push({ position: V(0.071, 0.401, z), scale: 1.1 });
  }
  g1.add(boltField(bolts, boltMat));

  // Silver plaque on the intake-facing flank: four rings + "2.5 TFSI".
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.07), plaqueMat);
  plaque.quaternion.copy(basisQuat(V(0, 0, -1), V(0, 1, 0))); // normal +X
  plaque.position.set(0.0865, 0.374, -0.02);
  g1.add(plaque);
  // matching smaller badge on top for top/hero views
  const plaqueTop = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.062), plaqueMat);
  plaqueTop.rotation.x = -Math.PI / 2;
  plaqueTop.position.set(0, 0.4095, -0.21);
  g1.add(plaqueTop);

  // Oil filler cap at the rear, breather module at the front.
  const cap = new THREE.Mesh(zCyl(0.018, 0.018, 0.012, 32).rotateX(Math.PI / 2), capMat);
  cap.position.set(-0.042, 0.409, 0.18);
  const capR = new THREE.Mesh(new THREE.TorusGeometry(0.0183, 0.0022, 10, 36).rotateX(Math.PI / 2), machined);
  capR.position.set(-0.042, 0.414, 0.18);
  g1.add(cap, capR);
  const breather = new THREE.Mesh(roundedBox(0.072, 0.02, 0.05, 0.006, 2), capMat);
  breather.position.set(0.02, 0.409, -0.205);
  g1.add(breather);
  const castMarkMat = new THREE.MeshStandardMaterial({ map: castMarkTexture('AVS'), transparent: true, roughness: 0.6 });
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.052, 0.013), castMarkMat);
  mark.quaternion.copy(basisQuat(V(0, 0, 1), V(0, 1, 0))); // normal -X, exhaust flank
  mark.position.set(-0.0865, 0.368, 0.15);
  g1.add(mark);

  // Front cam-adjuster frame: two machined rings and a small cast bridge, so the
  // phasers read as mounted hardware instead of loose discs.
  const frontFrame = [];
  for (const sx of [-1, 1]) {
    frontFrame.push(xf(ringGeometry(0.038, 0.031, 0.008, 0.001), { p: [sx * CAM.xIntake, CAM.y, -0.29] }));
  }
  frontFrame.push(xf(roundedBox(0.18, 0.035, 0.012, 0.004, 2), { p: [0, CAM.y - 0.062, -0.29] }));
  addMesh(g1, merge(frontFrame), machined, [0, 0, 0]);
  const frameBolts = [];
  for (const sx of [-1, 1]) for (const a of [0.4, 2.2, 3.6, 5.4]) {
    frameBolts.push({
      position: V(sx * CAM.xIntake + Math.cos(a) * 0.036, CAM.y + Math.sin(a) * 0.036, -0.295),
      quaternion: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2),
      scale: 1.0,
    });
  }
  g1.add(boltField(frameBolts, boltMat));

  e.coverMats = { red, darkRed, brightRed, machined, capMat, coilMat, boltMat, plaqueMat, castMarkMat };
  e.registry.add('cam-cover', {
    name: 'Red Cam Cover & Coils',
    subtitle: 'SATIN RED · 5 COIL PADS · 2.5 TFSI',
    description:
      'Satin-red long five-cylinder cover with five individual black coil tops, the silver four-rings "2.5 TFSI" plaque, an oil filler cap and the front breather module. The exposed AVS hardware sits under the exhaust-side edge.',
    specs: ['Five coil-on-plug tops', 'Silver 2.5 TFSI plaque', 'Round oil filler cap', '14 perimeter bolts'],
    group: g1,
    explode: [0, 0.4, 0],
    shellMaterials: [red, darkRed, brightRed, machined, capMat, coilMat, boltMat, plaqueMat, castMarkMat],
    anchor: [0, 0.41, 0],
  });
}

export function buildChainCover(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const cast = m.castAluminum(0xb8bab7);
  const machined = m.machinedAluminum(0xc7c9c5);
  const dark = m.darkSteel(0x6f7376);
  const boltMat = m.forgedSteel(0xb4b7b9);

  // Compact gearbox-end chain casing: small, unlike an external timing belt cover.
  const s = new THREE.Shape();
  s.moveTo(-0.1, -0.065);
  s.lineTo(0.1, -0.065);
  s.lineTo(0.11, 0.012);
  s.lineTo(0.1, 0.1);
  s.lineTo(0.086, 0.215);
  s.lineTo(0.083, 0.352);
  s.lineTo(0.07, 0.378);
  s.lineTo(-0.07, 0.378);
  s.lineTo(-0.083, 0.352);
  s.lineTo(-0.086, 0.215);
  s.lineTo(-0.1, 0.1);
  s.lineTo(-0.11, 0.012);
  s.closePath();
  addMesh(group, extrudeCentered(s, 0.042, 0.004, 2), cast, [0, 0, 0.314]);
  addMesh(group, xf(zCyl(0.052, 0.052, 0.014, 40), { p: [0, 0, 0.337] }), machined, [0, 0, 0]);
  addMesh(group, xf(zCyl(0.02, 0.02, 0.012, 24), { p: [0, 0, 0.345] }), dark, [0, 0, 0]);
  // high-pressure pump boss driven from the chain end (SSP661)
  addMesh(group, xf(zCyl(0.026, 0.026, 0.04, 24), { p: [-0.072, 0.188, 0.337], r: [0, Math.PI / 2, 0] }), machined, [0, 0, 0]);
  addMesh(group, roundedBox(0.044, 0.05, 0.018, 0.006, 2), cast, [-0.072, 0.188, 0.348]);
  const bolts = [];
  const pts = [[-0.09, 0.36], [0.09, 0.36], [-0.086, 0.28], [0.086, 0.28], [-0.092, 0.12], [0.092, 0.12], [-0.102, 0.01], [0.102, 0.01], [-0.09, -0.055], [0.09, -0.055], [-0.04, -0.058], [0.04, -0.058]];
  for (const [x, y] of pts) bolts.push({ position: V(x, y, 0.339), quaternion: UPQ(-Math.PI / 2), scale: 1.25 });
  group.add(boltField(bolts, boltMat));
  e.registry.add('chain-cover', {
    name: 'Rear Chain Cover',
    subtitle: 'COMPACT MAGNESIUM-END CASING',
    description:
      'Short cast-aluminium casing closing the two-stage rear chain drive. It carries the crankshaft seal and the relocated high-pressure fuel-pump drive, keeping the installed length under 500 mm.',
    specs: ['Compact chain-end casing', 'HP pump drive boss', 'Crank rear seal', '12 perimeter bolts'],
    group,
    explode: [0, 0, 0.18],
    shellMaterials: [cast, machined, dark, boltMat],
    anchor: [0, 0.16, 0.335],
  });
}

export function poseTop(e, a) {
  e.cams.intake.group.rotation.z = a * 0.5;
  e.cams.exhaust.group.rotation.z = a * 0.5;
  if (e.crankSprocket) e.crankSprocket.rotation.z = a;
  if (e.chainIdler) e.chainIdler.rotation.z = -a * (0.0185 / 0.025);
  const aI = e.cams.intake.group.rotation.z;
  const aE = e.cams.exhaust.group.rotation.z;
  const camLift = (kind, ci) => {
    const psi = (kind === 'intake' ? e.cams.intake : e.cams.exhaust).psi[ci];
    const rot = kind === 'intake' ? aI : aE;
    const d = psi + rot + Math.PI / 2;
    const cfg = kind === 'intake' ? LOBES.intake : LOBES.exhaustHigh;
    return cfg.lift * bump(d, cfg.half);
  };
  const lifts = { intake: [], exhaust: [] };
  for (const k of ['intake', 'exhaust']) for (let i = 0; i < CYL.length; i += 1) lifts[k].push(camLift(k, i));
  e.lifts = lifts;
  const pivotToCam = 0.0268;
  for (const vv of e.vt.valves) {
    const lv = lifts[vv.side][vv.cyl.index] * DIM.rocker;
    vv.lift = lv;
    vv.group.position.copy(vv.base).addScaledVector(vv.dir, -lv);
  }
  for (const sp of e.vt.springs) sp.mesh.scale.y = (0.056 - sp.valve.lift) / 0.056;
  for (const r of e.vt.rockers) r.mesh.rotation.z = -(lifts[r.side][r.cyl.index] / pivotToCam);
}
