import * as THREE from 'three';
import {
  addMesh, roundedBox, extrudeCentered, boltField, gearGeometry, makeSpringGeometry, ringGeometry,
} from '../../kit/geometry.js';
import { DIM, CYL, MAIN_Z, CAM, VALVE, LOBES, BELT, intakePeak, exhaustPeak, bump } from './config.js';
import { DEG, TAU, V, xf, merge, zCyl, circlesHull, loopBand, basisQuat } from './util.js';
import { coverScriptTexture, badgeTexture, plenumPlaque } from './labels.js';

const UPQ = (ang, axis = 'x') => new THREE.Quaternion().setFromAxisAngle(
  axis === 'x' ? V(1, 0, 0) : axis === 'z' ? V(0, 0, 1) : V(0, 1, 0), ang);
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

export function buildHead(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const head = m.castAluminum(0xb4b7b2);
  const machined = m.machinedAluminum(0xc5c8c3);
  const dark = m.standard(0x272a2b, { roughness: 0.65, metalness: 0.5 });
  const boltMat = m.forgedSteel(0xb0b4b5);
  const plugMat = m.ceramic ?? m.plastic(0xd6d2c5, 0.55);

  // Aluminium DOHC 24v casting: pent-roof head above the 219 mm deck.
  const s = new THREE.Shape();
  [[-0.101, 0.215], [0.101, 0.215], [0.106, 0.265], [0.1, 0.325],
    [0.091, 0.355], [-0.091, 0.355], [-0.1, 0.325], [-0.106, 0.265]]
    .forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  addMesh(group, extrudeCentered(s, DIM.blockLength, 0.004, 2), head, [0, 0, 0]);
  addMesh(group, roundedBox(0.204, 0.0035, 0.598, 0.001, 1), dark, [0, DIM.deck + 0.0025, 0]);

  // Intake / exhaust port flanges, six per side, plus the cast rail ribs.
  const pads = [];
  for (const sx of [-1, 1]) {
    pads.push(xf(roundedBox(0.009, 0.065, 0.57, 0.002, 2), { p: [sx * 0.1055, 0.272, 0] }));
    for (const c of CYL) {
      pads.push(xf(roundedBox(0.012, 0.054, 0.068, 0.004, 2), { p: [sx * 0.109, 0.272, c.z] }));
      // pent-roof chamber outline on the deck (four valve seats + central plug)
      for (const dz of [-VALVE.dz, VALVE.dz]) {
        const seat = new THREE.CylinderGeometry(0.017, 0.017, 0.0012, 20);
        seat.translate(sx * VALVE.seatX, DIM.deck + 0.0042, c.z + dz);
        pads.push(seat);
      }
    }
    for (let i = 0; i < 13; i += 1) {
      pads.push(xf(roundedBox(0.005, 0.058, 0.008, 0.002, 1),
        { p: [sx * 0.104, 0.308, -0.276 + i * 0.046] }));
    }
  }
  addMesh(group, merge(pads), head, [0, 0, 0]);

  // 14 head-bolt bosses (two rows of seven) and their exposed bolt heads.
  const bolts = [];
  const boss = [];
  for (const z of MAIN_Z) for (const sx of [-1, 1]) {
    boss.push(xf(zCyl(0.0105, 0.0105, 0.13, 14), { p: [sx * 0.081, 0.289, z] }));
    bolts.push({ position: V(sx * 0.081, 0.356, z), scale: 1.35 });
  }
  addMesh(group, merge(boss), machined, [0, 0, 0]);
  group.add(boltField(bolts, boltMat));

  // Seven cam bearing caps per cam (14 journals, unbushed heat-treated caps).
  const caps = [];
  const capBolts = [];
  for (const sx of [-1, 1]) {
    const x = sx > 0 ? CAM.xIntake : CAM.xExhaust;
    for (const z of MAIN_Z) {
      caps.push(xf(roundedBox(0.034, 0.017, 0.022, 0.004, 2), { p: [x, CAM.y + 0.018, z] }));
      for (const dx of [-0.019, 0.019]) {
        capBolts.push({ position: V(x + dx, CAM.y + 0.028, z), scale: 1.15 });
      }
    }
  }
  addMesh(group, merge(caps), machined, [0, 0, 0]);
  group.add(boltField(capBolts, boltMat));

  // Central plug wells and the six plugs (DOHC pent-roof, plug at the apex).
  const wells = [];
  for (const c of CYL) {
    wells.push(xf(new THREE.CylinderGeometry(0.0135, 0.0135, 0.12, 20, 1, true), { p: [0, 0.285, c.z] }));
    wells.push(xf(new THREE.CylinderGeometry(0.0155, 0.0155, 0.006, 20), { p: [0, 0.349, c.z] }));
  }
  const wm = new THREE.Mesh(merge(wells), plugMat);
  wm.material.side = THREE.DoubleSide;
  group.add(wm);
  const plugs = [];
  for (const c of CYL) {
    plugs.push(xf(new THREE.CylinderGeometry(0.007, 0.007, 0.045, 12), { p: [0, 0.307, c.z] }));
    plugs.push(xf(new THREE.CylinderGeometry(0.009, 0.009, 0.012, 6), { p: [0, 0.331, c.z] }));
  }
  addMesh(group, merge(plugs), machined, [0, 0, 0]);
  e.headMats = { head, machined, dark, boltMat, plugMat };
  e.registry.add('head', {
    name: 'Cylinder Head',
    subtitle: 'DOHC 24-VALVE · PENT-ROOF',
    description:
      'Raw-cast aluminium 24-valve head: six pent-roof chambers with four seats each (two 33.6 mm intake, two 29.0 mm exhaust) around a central spark plug, 14 head bolts and fourteen cam-bearing caps. Bucket-and-shim valvetrain, no phaser on this early non-VVT-i engine.',
    specs: ['24 valves · 4 per cylinder', '33.6 mm IN / 29.0 mm EX', '14 head bolts · 14 cam caps', '45° included valve angle'],
    group,
    explode: [0, 0.2, 0],
    shellMaterials: [head, machined, dark, boltMat, plugMat],
    anchor: [0, 0.28, 0],
  });
}

export function buildValvetrain(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const vi = m.forgedSteel(0xb2b6b8);
  const ve = m.forgedSteel(0x93989a);
  const springMat = m.forgedSteel(0xbfc3c5);
  const bucketMat = m.machinedAluminum(0xc1c4c2);

  const valveGeo = (R) => new THREE.LatheGeometry([
    [0, 0], [R, 0], [R, 0.0016], [R * 0.55, 0.005], [0.0029, 0.010],
    [0.0029, VALVE.stem - 0.014], [0.0105, VALVE.stem - 0.013],
    [0.0105, VALVE.stem - 0.009], [0.0029, VALVE.stem - 0.008],
    [0.0029, VALVE.stem], [0, VALVE.stem],
  ].map(([r, y]) => new THREE.Vector2(r, y)), 24);
  const gI = valveGeo(DIM.intakeValve / 2);
  const gE = valveGeo(DIM.exhaustValve / 2);
  const bucket = zCyl(0.0155, 0.0155, VALVE.bucketH, 24);
  bucket.rotateX(Math.PI / 2);
  bucket.translate(0, VALVE.stem + 0.002, 0);
  const shim = zCyl(0.0135, 0.0135, 0.0015, 20);
  shim.rotateX(Math.PI / 2);
  shim.translate(0, VALVE.bucketTop - 0.001, 0);
  const viB = merge([gI, bucket, shim]);
  const veB = merge([gE, bucket, shim]);
  const springGeo = makeSpringGeometry(0.056, 0.0098, 6);

  const vt = { valves: [], springs: [], group };
  for (const side of ['intake', 'exhaust']) {
    const isI = side === 'intake';
    const sx = isI ? 1 : -1;
    const dir = V(sx * Math.sin(VALVE.tilt), Math.cos(VALVE.tilt), 0);
    for (const c of CYL) for (const dz of [-VALVE.dz, VALVE.dz]) {
      const base = V(sx * VALVE.seatX, VALVE.seatY, c.z + dz);
      const vg = new THREE.Group();
      vg.position.copy(base);
      vg.quaternion.setFromUnitVectors(UPV, dir);
      const vm = new THREE.Mesh(isI ? viB : veB, isI ? vi : ve);
      vm.castShadow = true;
      vg.add(vm);
      group.add(vg);
      vt.valves.push({ cyl: c, side, group: vg, base: base.clone(), dir: dir.clone() });
      const sp = new THREE.Mesh(springGeo, springMat);
      sp.position.copy(base).addScaledVector(dir, 0.012);
      sp.quaternion.copy(vg.quaternion);
      sp.castShadow = true;
      group.add(sp);
      vt.springs.push({ mesh: sp, valve: vt.valves[vt.valves.length - 1] });
    }
  }
  e.vt = vt;
  e.valveMats = { vi, ve, springMat, bucketMat };
  e.registry.add('valvetrain', {
    name: 'Valves, Springs & Buckets',
    subtitle: '24 VALVES · BUCKET-AND-SHIM · 1:1',
    description:
      'Twenty-four direct-acting valves with single springs, 31 mm bucket-and-shim tappets and 2.50-3.30 mm shims. With no rocker the cam lift reaches the valve 1:1: 8.25 mm intake and 8.40 mm exhaust at the export non-VVT-i spec.',
    specs: ['24 valves · 2 IN + 2 EX per cyl', 'Ø 31 mm bucket tappets', 'Lift 8.25 / 8.40 mm', 'Cold lash 0.15-0.35 mm'],
    group,
    explode: [0, 0.08, 0],
    shellMaterials: [],
    anchor: [0, 0.3, 0],
  });
}

function buildCam(e, side, peakFn, lobe, parent) {
  const m = e.mats;
  const group = new THREE.Group();
  parent.add(group);
  const x = side === 'intake' ? CAM.xIntake : CAM.xExhaust;
  const rotor = new THREE.Group();
  rotor.position.set(x, CAM.y, 0);
  group.add(rotor);
  const camMat = m.forgedSteel(0x606569);
  const journalMat = m.forgedSteel(0xaeb2b4);
  const sprocketMat = m.darkSteel(0x74797c);

  const lobes = [];
  const shape = lobeGeo(lobe.lift, lobe.half, 0.0105);
  for (const c of CYL) {
    const p = -Math.PI / 2 - peakFn(c.number) / 2;
    for (const dz of [-VALVE.dz, VALVE.dz]) {
      const g = shape.clone();
      g.rotateZ(p);
      g.translate(0, 0, c.z + dz);
      lobes.push(g);
    }
  }
  const shaft = zCyl(0.0125, 0.0125, CAM.length, 24);
  lobes.push(shaft);
  const lm = new THREE.Mesh(merge(lobes), camMat);
  lm.castShadow = true;
  rotor.add(lm);
  const journals = [];
  for (const z of MAIN_Z) journals.push(xf(zCyl(CAM.capR, CAM.capR, 0.016, 24), { p: [0, 0, z] }));
  journals.push(xf(zCyl(0.016, 0.016, 0.015, 20), { p: [0, 0, -0.305] }));
  const jm = new THREE.Mesh(merge(journals), journalMat);
  jm.castShadow = true;
  rotor.add(jm);

  const spr = new THREE.Mesh(gearGeometry(BELT.camSprocket, 0.013, 36, 0.006), sprocketMat);
  spr.position.z = BELT.plane;
  spr.castShadow = true;
  rotor.add(spr);
  const hub = new THREE.Mesh(zCyl(0.019, 0.019, 0.026, 24), journalMat);
  hub.position.z = BELT.plane + 0.014;
  rotor.add(hub);
  const nut = new THREE.Mesh(zCyl(0.0105, 0.0105, 0.009, 6), journalMat);
  nut.position.z = BELT.plane - 0.011;
  rotor.add(nut);
  // Bright timing mark on the sprocket face (reference mark at No.1 firing).
  const mark = new THREE.Mesh(roundedBox(0.006, 0.014, 0.003, 0.001, 1), journalMat);
  mark.position.set(0, BELT.camSprocket - 0.011, BELT.plane - 0.009);
  rotor.add(mark);
  return { group, rotor, camMat, journalMat, sprocketMat };
}

export function buildCams(e) {
  const camRoot = new THREE.Group();
  e.root.add(camRoot);
  e.cams = {
    intake: buildCam(e, 'intake', intakePeak, LOBES.intake, camRoot),
    exhaust: buildCam(e, 'exhaust', exhaustPeak, LOBES.exhaust, camRoot),
  };
  const m = e.mats;
  const cg = new THREE.Group();
  e.root.add(cg);
  const beltMat = m.rubber(0x4a4e51);
  const toothMat = m.standard(0xb2b6b8, { roughness: 0.6, metalness: 0.3 });
  const sprocketMat = m.darkSteel(0x74797c);
  const tensionMat = m.forgedSteel(0xa5a9ab);

  // Crank sprocket (half the cam diameter) and the toothed belt loop.
  const crankSpr = new THREE.Mesh(gearGeometry(BELT.crankSprocket, 0.013, 24, 0.0038), sprocketMat);
  crankSpr.position.z = BELT.plane;
  crankSpr.castShadow = true;
  cg.add(crankSpr);
  e.crankSprocket = crankSpr;
  const circles = [
    { x: 0, y: 0, r: BELT.crankSprocket + 0.003 },
    { x: CAM.xIntake, y: CAM.y, r: BELT.camSprocket + 0.004 },
    { x: CAM.xExhaust, y: CAM.y, r: BELT.camSprocket + 0.004 },
  ];
  const outline = circlesHull(circles, 48);
  const band = loopBand(outline, BELT.width, 0.014,
    (sh, w) => extrudeCentered(sh, w, 0.0005, 1, 4));
  const belt = new THREE.Mesh(band, beltMat);
  belt.position.z = BELT.plane;
  belt.castShadow = true;
  cg.add(belt);
  // Belt teeth along the inside of the loop: one merged mesh, 72 blocks.
  const teeth = [];
  const n = outline.length;
  for (let i = 0; i < 72; i += 1) {
    const t = (i / 72) * n;
    const a = outline[Math.floor(t) % n];
    const b = outline[(Math.floor(t) + 1) % n];
    const k = t - Math.floor(t);
    const px = a.x + (b.x - a.x) * k;
    const py = a.y + (b.y - a.y) * k;
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    teeth.push(xf(new THREE.BoxGeometry(0.0055, 0.0032, BELT.width * 0.9), {
      p: [px, py, BELT.plane], r: [0, 0, ang],
    }));
  }
  const tm = new THREE.Mesh(merge(teeth), toothMat);
  tm.castShadow = true;
  cg.add(tm);
  // Hydraulic tensioner on the exhaust-side run.
  const tens = new THREE.Mesh(zCyl(0.027, 0.027, 0.016, 24), tensionMat);
  tens.position.set(-0.12, 0.18, BELT.plane - 0.012);
  cg.add(tens);
  const arm = new THREE.Mesh(roundedBox(0.08, 0.012, 0.011, 0.003, 2), tensionMat);
  arm.position.set(-0.083, 0.15, BELT.plane - 0.014);
  arm.rotation.z = -0.5;
  cg.add(arm);
  e.beltGroup = cg;
  e.registry.add('timing-belt', {
    name: 'Timing Belt & Sprockets',
    subtitle: 'TOOTHED BELT · 2:1 · HYDRAULIC TENSIONER',
    description:
      'A single toothed timing belt runs from the 24-tooth crank sprocket over both 42-tooth cam sprockets at half crank speed, with a hydraulic tensioner. Tooth counts and pulley diameters are visual approximations; exact factory values are not published.',
    specs: ['Crank : cam = 1 : 2', 'Toothed belt, hydraulic tensioner', '42 / 24 teeth (approx.)', 'Cams turn at 3,400 rpm at redline'],
    group: cg,
    explode: [0, 0, -0.13],
    shellMaterials: [],
    anchor: [0, 0.17, BELT.plane],
  });
  e.registry.add('camshafts', {
    name: 'Camshafts',
    subtitle: 'DOHC · 7 CAPS PER SHAFT',
    description:
      'Two forged DOHC camshafts, each on seven unbushed bearing caps, with two lobes per cylinder and no VVT-i phaser. Intake centres ~113.5° after overlap TDC, exhaust centres ~114° before it; peak lifts 8.25 and 8.40 mm.',
    specs: ['2 cams · 24 lobes', '7 journals per cam', 'Ø 29 mm journals', 'Cam speed = ½ crank'],
    group: camRoot,
    explode: [0, 0.3, 0],
    shellMaterials: [],
    anchor: [0, CAM.y, 0],
  });
}

export function buildCovers(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  // Early non-VVT-i cover: black wrinkle finish, silver raised script, no phaser badge.
  const black = m.standard(0x1d2022, { roughness: 0.68, metalness: 0.22, envMapIntensity: 0.55 });
  const rim = m.plastic(0x111314, 0.7);
  const silver = m.machinedAluminum(0xd0d3d0);
  const boltMat = m.forgedSteel(0xb2b5b7);
  const scriptMat = new THREE.MeshStandardMaterial({
    map: coverScriptTexture(), transparent: true, roughness: 0.45, metalness: 0.7, depthWrite: false,
  });
  const badgeMat = new THREE.MeshStandardMaterial({ map: badgeTexture(), roughness: 0.5, metalness: 0.3 });

  const s = new THREE.Shape();
  [[-0.1, 0.354], [0.1, 0.354], [0.098, 0.39], [0.085, 0.411],
    [0.068, 0.418], [-0.068, 0.418], [-0.085, 0.411], [-0.098, 0.39]]
    .forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  addMesh(g, extrudeCentered(s, 0.6, 0.005, 3), black, [0, 0, 0]);
  // Longitudinal cast ribs and the perimeter bolt rail.
  const ribs = [];
  for (const x of [-0.052, 0.0, 0.052]) ribs.push(xf(roundedBox(0.007, 0.005, 0.5, 0.0015, 1), { p: [x, 0.4215, 0] }));
  for (const sx of [-1, 1]) ribs.push(xf(roundedBox(0.008, 0.012, 0.59, 0.002, 2), { p: [sx * 0.095, 0.366, 0] }));
  addMesh(g, merge(ribs), rim, [0, 0, 0]);
  const bolts = [];
  for (let i = 0; i < 7; i += 1) {
    const z = -0.252 + i * 0.084;
    bolts.push({ position: V(-0.088, 0.4185, z), scale: 1.15 });
    bolts.push({ position: V(0.088, 0.4185, z), scale: 1.15 });
  }
  g.add(boltField(bolts, boltMat));
  // Raised silver script across the top face.
  const script = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.07), scriptMat);
  script.quaternion.copy(basisQuat(V(0, 0, -1), V(-1, 0, 0)));
  script.position.set(0, 0.4235, 0.0);
  g.add(script);
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.055, 0.034), badgeMat);
  badge.quaternion.copy(basisQuat(V(0, 0, -1), V(-1, 0, 0)));
  badge.position.set(0, 0.4237, -0.245);
  g.add(badge);
  // Side plaque on the intake-facing wall, readable from the hero camera.
  const sidePlaqueMat = new THREE.MeshStandardMaterial({
    map: plenumPlaque(), roughness: 0.5, metalness: 0.45,
  });
  const sidePlaque = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.055), sidePlaqueMat);
  sidePlaque.quaternion.copy(basisQuat(V(0, 0, -1), V(0, 1, 0)));
  sidePlaque.position.set(0.1015, 0.383, 0.02);
  g.add(sidePlaque);
  // Oil filler cap at the front-intake corner and a breather stub.
  const cap = new THREE.Mesh(zCyl(0.021, 0.021, 0.013, 28).rotateX(Math.PI / 2), rim);
  cap.position.set(0.058, 0.425, -0.205);
  const capRing = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0022, 8, 32).rotateX(Math.PI / 2), silver);
  capRing.position.set(0.058, 0.432, -0.205);
  g.add(cap, capRing);
  addMesh(g, xf(zCyl(0.009, 0.009, 0.027, 16), { p: [-0.06, 0.426, 0.235] }), rim, [0, 0, 0]);
  const gasket = addMesh(g, roundedBox(0.202, 0.004, 0.6, 0.001, 1), rim, [0, 0.353, 0]);
  gasket.castShadow = false;
  e.coverMats = { black, rim, silver, boltMat, scriptMat, badgeMat, sidePlaqueMat };
  e.registry.add('cam-cover', {
    name: 'Cam Cover',
    subtitle: 'BLACK · 2JZ-GTE TWIN CAM 24 VALVE',
    description:
      'Black wrinkle-finish early non-VVT-i cam cover with raised silver "2JZ-GTE TWIN CAM 24 VALVE" script, the oval TOYOTA badge, fourteen perimeter fasteners and the oil-filler cap. No VVT-i badge or phaser cover.',
    specs: ['Black wrinkle finish', 'Raised silver 24-valve script', 'Oil filler + breather', '14 cover bolts'],
    group: g,
    explode: [0, 0.44, 0],
    shellMaterials: [black, rim, silver, boltMat, scriptMat, badgeMat, sidePlaqueMat],
    anchor: [0, 0.42, 0],
  });
}

export function buildTimingCover(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const plastic = m.plastic(0x181a1c, 0.62);
  const cast = m.castAluminum(0x9da19d);
  const boltMat = m.forgedSteel(0xa8acad);
  const zb = BELT.plane - 0.028;

  // Black plastic front cover: a narrow perimeter frame with a full-height
  // inspection opening so both toothed cam sprockets and the belt read clearly
  // (the factory plastic lid would hide them, shot-02 shows the exposed drive).
  const s = new THREE.Shape();
  [[-0.12, -0.085], [0.12, -0.085], [0.122, 0.16], [0.112, 0.34],
    [0.096, 0.44], [-0.096, 0.44], [-0.112, 0.34], [-0.122, 0.16]]
    .forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-0.095, 0.014);
  hole.lineTo(0.095, 0.014);
  hole.lineTo(0.095, 0.422);
  hole.lineTo(-0.095, 0.422);
  hole.closePath();
  s.holes.push(hole);
  addMesh(g, extrudeCentered(s, 0.014, 0.002, 2), plastic, [0, 0, zb]);
  // Small cast pads on the frame beside each cam sprocket, with fasteners.
  const ringBolts = [];
  for (const sx of [-1, 1]) {
    for (const dy of [-0.035, 0.035]) {
      addMesh(g, roundedBox(0.012, 0.012, 0.014, 0.003, 2), cast,
        [sx * 0.103, CAM.y + dy, zb - 0.009]);
      ringBolts.push({ position: V(sx * 0.103, CAM.y + dy, zb - 0.017),
        quaternion: UPQ(-Math.PI / 2), scale: 1 });
    }
  }
  g.add(boltField(ringBolts, boltMat));
  addMesh(g, xf(zCyl(0.046, 0.046, 0.01, 36), { p: [0, 0, zb - 0.008] }), cast, [0, 0, 0]);
  addMesh(g, xf(zCyl(0.022, 0.022, 0.008, 24), { p: [0, 0, zb - 0.015] }), plastic, [0, 0, 0]);
  // Cast water-pump boss and upper cross rib.
  addMesh(g, xf(zCyl(0.038, 0.038, 0.012, 28), { p: [0.078, 0.145, zb - 0.008] }), cast, [0, 0, 0]);
  addMesh(g, roundedBox(0.2, 0.01, 0.011, 0.003, 2), plastic, [0, 0.272, zb - 0.009]);
  const bolts = [];
  for (const [x, y] of [[-0.1, 0.36], [0.1, 0.36], [-0.114, 0.18], [0.114, 0.18],
    [-0.115, -0.05], [0.115, -0.05], [-0.06, -0.075], [0.06, -0.075], [0, 0.432]]) {
    bolts.push({ position: V(x, y, zb - 0.012), quaternion: UPQ(-Math.PI / 2), scale: 1.2 });
  }
  g.add(boltField(bolts, boltMat));
  e.timingCoverMats = { plastic, cast, boltMat };
  e.registry.add('timing-cover', {
    name: 'Timing Belt Cover',
    subtitle: 'BLACK PLASTIC · INSPECTION WINDOW',
    description: 'Black plastic front timing cover reduced to a narrow perimeter frame with a full-height inspection opening, so the toothed cam sprockets, belt run and hydraulic tensioner stay visible. The water pump is timing-belt driven behind this cover.',
    specs: ['Open inspection frame', 'Crank oil seal', 'Toothed belt visible', 'Water-pump housing'],
    group: g,
    explode: [0, 0, -0.18],
    shellMaterials: [plastic, cast, boltMat],
    anchor: [0, 0.18, zb],
  });
}

// ---------------------------------------------------------------- pose
export function poseTop(e, a) {
  const aCam = a * 0.5;
  e.cams.intake.rotor.rotation.z = aCam;
  e.cams.exhaust.rotor.rotation.z = aCam;
  if (e.crankSprocket) e.crankSprocket.rotation.z = a;
  const lifts = { intake: [], exhaust: [] };
  for (const side of ['intake', 'exhaust']) {
    const peak = side === 'intake' ? intakePeak : exhaustPeak;
    const lobe = side === 'intake' ? LOBES.intake : LOBES.exhaust;
    for (const c of CYL) {
      // psi is the lobe orientation baked into the cam mesh at build time.
      const psi = -Math.PI / 2 - peak(c.number) / 2;
      const d = psi + aCam + Math.PI / 2;
      lifts[side][c.index] = bump(d, lobe.half) * lobe.lift;
    }
  }
  e.lifts = lifts;
  for (const v of e.vt.valves) {
    const lv = lifts[v.side][v.cyl.index];
    v.lift = lv;
    v.group.position.copy(v.base).addScaledVector(v.dir, -lv);
  }
  for (const sp of e.vt.springs) sp.mesh.scale.y = (0.056 - sp.valve.lift) / 0.056;
}
