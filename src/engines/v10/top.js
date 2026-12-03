import * as THREE from 'three';
import {
  addMesh, roundedBox, extrudeCentered, ringGeometry, boltField, gearGeometry,
  makeSpringGeometry, makeHose,
} from '../../kit/geometry.js';
import { makeLabelTexture } from '../../kit/materials.js';
import {
  DIM, BANKS, CYLINDER_BY_BANK, CAM, VALVE, CAMSHAFT, DEG, TAU,
  bankPoint, valvePeak, valveState,
} from './config.js';
import { V, xf, merge, zCyl, beltFromPoints, loopAround } from './util.js';

const UP = V(0, 1, 0);
const QFLIP = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI);
const QFACE = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2);

function lobeGeo(lift, half) {
  const pts = [];
  const N = 120;
  for (let i = 0; i < N; i += 1) {
    const a = (i / N) * TAU;
    let d = Math.abs(a + Math.PI / 2); // tip points down (-Y) at a = -π/2
    d = Math.min(d, TAU - d);
    let radial = 0;
    if (d < half) radial = lift * Math.cos((d / half) * Math.PI * 0.5) ** 2;
    const r = DIM.camBaseRadius + radial;
    pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
  }
  return extrudeCentered(new THREE.Shape(pts), CAM.lobeWidth, 0.0004, 1, 6);
}

function valveGeo(radius) {
  const R = radius;
  const profile = [
    [0, -0.004], [R, -0.004], [R * 1.03, -0.0024], [R * 0.62, 0.0035],
    [0.0029, 0.0095], [0.0029, VALVE.stemTopY - 0.004], [0.0088, VALVE.stemTopY - 0.004],
    [0.0088, VALVE.stemTopY], [0, VALVE.stemTopY],
  ];
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 24);
}

export function buildHeads(e) {
  const m = e.mats;
  e.valves = [];
  e.cams = {};
  e.heads = {};

  const headMat = m.castAluminum(0xb9bdb8);
  const machined = m.machinedAluminum(0xcbcbc5);
  const ribMat = m.castAluminum(0x9da19d);
  const portDark = m.standard(0x1c1e1f, { roughness: 0.75, metalness: 0.3, envMapIntensity: 0.4 });
  const gasket = m.rubber(0x242627);
  const boltMat = m.darkSteel(0x909492);
  const camMat = m.forgedSteel(0x666b6f);
  const camJournal = m.forgedSteel(0xaeb1ad);
  const springMat = m.standard(0x8b9297, { roughness: 0.28, metalness: 1, envMapIntensity: 1.3 });
  const valveIn = m.stainless(0xc7c5ba);
  const valveEx = m.standard(0x8b7563, { roughness: 0.36, metalness: 1, envMapIntensity: 1.1 });
  const bucketMat = m.darkSteel(0x4c5255);
  const coverMat = m.castAluminum(0xc4c6c2);
  const coverRib = m.machinedAluminum(0xd0d1cc);
  const coilMat = m.plastic(0x171a1c, 0.5);
  const brass = m.standard(0xb08a4e, { roughness: 0.35, metalness: 0.95, envMapIntensity: 1.1 });

  const gI = valveGeo(DIM.intakeValve / 2);
  const gE = valveGeo(DIM.exhaustValve / 2);
  const springGeo = makeSpringGeometry(0.034, 0.0085, 5);
  const lobeI = lobeGeo(DIM.intakeLift, CAM.halves.intake);
  const lobeE = lobeGeo(DIM.exhaustLift, CAM.halves.exhaust);

  for (const bank of BANKS) {
    const bankRoot = e.bankRoots[bank.id];
    const inboard = bank.inboardSign;
    const outboard = bank.outboardSign;
    const cylinders = CYLINDER_BY_BANK[bank.id];

    // ---- Head casting ---------------------------------------------------
    const headGroup = new THREE.Group();
    bankRoot.add(headGroup);
    e.heads[bank.id] = { group: headGroup, portPoints: { intake: [], exhaust: [] } };

    addMesh(headGroup, roundedBox(0.178, 0.083, 0.506, 0.011, 4), headMat, [0, 0.281, 0]);
    addMesh(headGroup, roundedBox(0.196, 0.012, 0.516, 0.003, 2), machined, [0, DIM.headBaseY + 0.002, 0]);
    addMesh(headGroup, roundedBox(0.168, 0.01, 0.5, 0.003, 2), machined, [0, DIM.headTopY, 0]);
    const ribs = [];
    for (const x of [-0.088, 0.088]) {
      for (let i = 0; i < 3; i += 1) {
        ribs.push(xf(roundedBox(0.012, 0.009, 0.47, 0.003, 2), { p: [x, 0.262 + i * 0.022, 0] }));
      }
    }
    addMesh(headGroup, merge(ribs), ribMat, [0, 0, 0]);

    const portBolts = [];
    for (const cyl of cylinders) {
      for (const kind of ['intake', 'exhaust']) {
        const sign = kind === 'intake' ? inboard : outboard;
        const x = sign * 0.094;
        const tube = xf(zCyl(0.024, 0.026, 0.034, 20), { p: [x, 0.278, cyl.z], r: [0, Math.PI / 2, 0] });
        addMesh(headGroup, tube, headMat, [0, 0, 0]);
        addMesh(headGroup, roundedBox(0.011, 0.058, 0.071, 0.004, 2), machined, [x + sign * 0.018, 0.278, cyl.z]);
        addMesh(headGroup, xf(zCyl(0.019, 0.019, 0.004, 20), {
          p: [x + sign * 0.025, 0.278, cyl.z], r: [0, Math.PI / 2, 0],
        }), portDark, [0, 0, 0]);
        for (const dz of [-0.024, 0.024]) {
          portBolts.push({
            position: V(x + sign * 0.03, 0.278, cyl.z + dz),
            quaternion: new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), sign * Math.PI / 2),
            scale: 0.9,
          });
        }
        const world = bankPoint(bank.side, x + sign * 0.026, 0.278, cyl.z);
        e.heads[bank.id].portPoints[kind].push({ point: world, cylinder: cyl });
      }
      // Central spark plug well and coil terminal.
      addMesh(headGroup, zCyl(0.0125, 0.0125, 0.028, 18), portDark, [0, 0.339, cyl.z]);
      addMesh(headGroup, new THREE.CylinderGeometry(0.0065, 0.0065, 0.022, 12), brass, [0, 0.352, cyl.z]);
    }
    const headBolts = [];
    for (const x of [-0.07, 0.07]) {
      for (const z of [-0.245, -0.147, -0.049, 0.049, 0.147, 0.245]) {
        headBolts.push({ position: V(x, 0.325, z), scale: 1.05 });
      }
    }
    headGroup.add(boltField([...portBolts, ...headBolts], boltMat));

    const headPart = e.registry.add(`head-${bank.id}`, {
      name: `Cylinder Head — ${bank.label.replace(' BANK', '')}`,
      subtitle: 'DOHC 40V · FOUR VALVES PER CYLINDER',
      description:
        'One-piece aluminium 40-valve head per bank with cross-flow ports, hydraulic bucket tappets, central plug wells and five main bearing caps per cam. Four valves per cylinder: two 35 mm intake, two 30.5 mm exhaust.',
      specs: ['20 valves per bank', '35 / 30.5 mm valve heads', '11.7 / 11.5 mm lift [M]', 'Hydraulic bucket tappets [P]'],
      group: headGroup,
      explode: [0, 0.16, 0],
      shellMaterials: [headMat, machined, ribMat, portDark, gasket, boltMat, valveIn, valveEx, bucketMat],
      anchor: [0, 0.29, 0],
    });
    e.heads[bank.id].part = headPart;

    // ---- Valves (40 total) ----------------------------------------------
    for (const cyl of cylinders) {
      for (const kind of ['intake', 'exhaust']) {
        const sign = kind === 'intake' ? inboard : outboard;
        for (const dz of [-VALVE.pairOffset, VALVE.pairOffset]) {
          const base = V(sign * CAM.xIntake, DIM.valveSeatY, cyl.z + dz);
          const vg = new THREE.Group();
          vg.position.copy(base);
          headGroup.add(vg);
          vg.add(new THREE.Mesh(kind === 'intake' ? gI : gE, kind === 'intake' ? valveIn : valveEx));
          const bucket = new THREE.Mesh(zCyl(0.0118, 0.0118, 0.013, 20), bucketMat);
          bucket.rotation.x = Math.PI / 2; // zCyl axis starts along Z; stand it up along local +Y
          bucket.position.y = VALVE.bucketY;
          vg.add(bucket);
          const spring = new THREE.Mesh(springGeo, springMat);
          spring.position.y = base.y + VALVE.springY;
          spring.castShadow = true;
          headGroup.add(spring);
          e.valves.push({
            cyl, kind, group: vg, base, spring,
            springBaseY: spring.position.y,
            peak: valvePeak(cyl, kind),
            halfDeg: (kind === 'intake' ? CAMSHAFT.intakeDuration : CAMSHAFT.exhaustDuration) / 2,
            maxLift: kind === 'intake' ? DIM.intakeLift : DIM.exhaustLift,
          });
        }
      }
    }

    // ---- Four camshafts (two per bank) with Double-VANOS phasers [P] ----
    const camRoot = new THREE.Group();
    bankRoot.add(camRoot);
    const cams = {};
    for (const kind of ['intake', 'exhaust']) {
      const sign = kind === 'intake' ? inboard : outboard;
      const g = new THREE.Group();
      g.position.set(sign * CAM.xIntake, DIM.camY, 0);
      camRoot.add(g);
      const shaft = zCyl(0.0105, 0.0105, CAM.length, 20);
      g.add(new THREE.Mesh(shaft, camMat));
      const journals = [];
      for (const z of [-0.252, -0.126, 0, 0.126, 0.252]) {
        journals.push(xf(zCyl(0.0132, 0.0132, 0.014, 24), { p: [0, 0, z] }));
      }
      g.add(new THREE.Mesh(merge(journals), camJournal));
      for (const cyl of cylinders) {
        for (const dz of [-VALVE.pairOffset, VALVE.pairOffset]) {
          const lobe = new THREE.Mesh(kind === 'intake' ? lobeI : lobeE, camMat);
          lobe.position.z = cyl.z + dz;
          // Tip points down at the cylinder's peak; cam turns at half crank speed.
          lobe.rotation.z = -(valvePeak(cyl, kind) * DEG) / 2;
          lobe.castShadow = true;
          g.add(lobe);
        }
      }
      // Cam sprocket and VANOS adjuster at the timing end.
      const spr = new THREE.Mesh(gearGeometry(CAM.sprocketRadius, 0.011, 34, 0.0032), m.darkSteel(0x7c8285));
      spr.position.z = -0.263;
      g.add(spr);
      const phaser = new THREE.Mesh(zCyl(0.042, 0.042, 0.014, 36), m.machinedAluminum(0xb7bab6));
      phaser.position.z = -0.279;
      g.add(phaser);
      const phaserRing = new THREE.Mesh(zCyl(0.034, 0.034, 0.005, 32), m.standard(0x25292b, { roughness: 0.5, metalness: 0.7 }));
      phaserRing.position.z = -0.287;
      g.add(phaserRing);
      const pb = [];
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * TAU + 0.4;
        pb.push({ position: V(Math.cos(a) * 0.027, Math.sin(a) * 0.027, -0.288), quaternion: QFACE, scale: 0.9 });
      }
      g.add(boltField(pb, boltMat));
      cams[kind] = g;
    }
    e.cams[bank.id] = cams;
    e.registry.add(`cams-${bank.id}`, {
      name: `Camshafts & Double-VANOS — ${bank.label.replace(' BANK', '')}`,
      subtitle: 'DOHC · TWO CAMS · VARIABLE TIMING',
      description:
        'Intake and exhaust camshafts per bank, each with ten lobe pairs acting on hydraulic bucket tappets. Two single-row chains [P] drive the intake sprockets; the exhaust cams are driven gear-to-gear from them. Double-VANOS changes both cam phases.',
      specs: ['2 cams per bank · 20 lobes', 'Cam speed = ½ crank', 'Intake 60° / exhaust 37° VANOS [P]', 'Hydraulic bucket tappets'],
      group: camRoot,
      explode: [0, 0.24, 0],
      shellMaterials: [],
      anchor: [0, DIM.camY, 0],
    });

    // ---- Two long silver cam covers, each with two cosmetic segments -----
    const coverGroup = new THREE.Group();
    bankRoot.add(coverGroup);
    for (const segZ of [-0.128, 0.128]) {
      const body = new THREE.Shape();
      const halfZ = 0.246;
      body.moveTo(-0.094, 0.324);
      body.lineTo(0.094, 0.324);
      body.lineTo(0.088, 0.375);
      body.quadraticCurveTo(0.073, 0.404, 0.058, 0.406);
      body.lineTo(-0.058, 0.406);
      body.quadraticCurveTo(-0.073, 0.404, -0.088, 0.375);
      body.closePath();
      const g = extrudeCentered(body, halfZ, 0.005, 2);
      g.translate(0, 0, segZ);
      addMesh(coverGroup, g, coverMat, [0, 0, 0]);
      const pad = [];
      for (const z of [-0.085, 0, 0.085]) {
        pad.push(xf(roundedBox(0.044, 0.006, 0.038, 0.008, 3), { p: [inboard * 0.03, 0.406, segZ + z] }));
        pad.push(xf(roundedBox(0.018, 0.007, 0.07, 0.003, 2), { p: [outboard * 0.048, 0.405, segZ + z] }));
      }
      pad.push(xf(roundedBox(0.014, 0.004, 0.228, 0.002, 2), { p: [0, 0.408, segZ] }));
      addMesh(coverGroup, merge(pad), coverRib, [0, 0, 0]);
    }
    const coverBolts = [];
    for (const x of [-0.08, 0.08]) {
      for (const z of [-0.24, -0.16, -0.08, 0, 0.08, 0.16, 0.24]) {
        coverBolts.push({ position: V(x, 0.404, z), scale: 1.05 });
      }
    }
    coverGroup.add(boltField(coverBolts, boltMat));
    // Coil-on-plug modules along the inner edge, with brass contacts [P].
    for (const cyl of cylinders) {
      const coil = new THREE.Group();
      coil.position.set(inboard * 0.062, 0.414, cyl.z);
      coverGroup.add(coil);
      const collar = new THREE.Mesh(zCyl(0.019, 0.019, 0.008, 22), machined);
      collar.rotation.x = Math.PI / 2;
      coil.add(collar);
      coil.add(new THREE.Mesh(roundedBox(0.019, 0.02, 0.037, 0.004, 2), m.standard(0x35393b, {
        roughness: 0.5, metalness: 0.2, envMapIntensity: 0.7,
      })));
      const contact = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.003, 0.008), brass);
      contact.position.set(inboard * 0.005, 0.012, 0);
      coil.add(contact);
      const plugHole = new THREE.Mesh(zCyl(0.011, 0.011, 0.004, 18), m.darkSteel(0x4a5053));
      plugHole.rotation.x = Math.PI / 2;
      plugHole.position.y = 0.013;
      coil.add(plugHole);
    }
    // Round oil filler cap [P] on the right cover only.
    if (bank.side === 1) {
      const cap = new THREE.Mesh(zCyl(0.02, 0.02, 0.012, 28), m.plastic(0x1b1d1e, 0.45));
      cap.rotation.x = Math.PI / 2;
      cap.position.set(0.035, 0.413, -0.21);
      coverGroup.add(cap);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.0025, 8, 28), m.chrome(0xb8bbb8));
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0.035, 0.419, -0.21);
      coverGroup.add(ring);
      const badgeTex = makeLabelTexture(['S85'], {
        width: 256, height: 128, bg: '#1b1e20', fg: '#d8d8d0', accent: '#4c91c8', stripe: false, align: 'center',
      });
      const badgeMat = m.standard(0xffffff, { roughness: 0.45, metalness: 0.25, map: badgeTex, envMapIntensity: 0.6 });
      const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.03), badgeMat);
      badge.rotation.x = -Math.PI / 2;
      badge.position.set(0, 0.411, 0.18);
      coverGroup.add(badge);
      e.coverBadgeMat = badgeMat;
    }
    e.registry.add(`cover-${bank.id}`, {
      name: `Cam Cover — ${bank.label.replace(' BANK', '')}`,
      subtitle: 'CAST ALUMINIUM · 2 SECTIONS',
      description:
        'One long cast-aluminium cylinder-head cover per bank, split visually into two ribbed sections with five coil modules, perimeter fasteners and (on the right bank) the oil filler. BMW documents two covers, four camshafts.',
      specs: ['2 physical covers · 4 cams', 'Five coil-on-plug modules', 'Ribbed cast aluminium', 'Oil filler cap'],
      group: coverGroup,
      explode: [0, 0.34, 0],
      shellMaterials: [coverMat, coverRib, coilMat, brass, ...(e.coverBadgeMat ? [e.coverBadgeMat] : [])],
      anchor: [0, 0.398, 0],
    });

    // Cam-to-cam chain inside the head (visible at the timing end).
    const chainMat = m.standard(0x565b5e, { roughness: 0.4, metalness: 0.7, envMapIntensity: 1.0 });
    const guides = [];
    for (const x of [-CAM.xIntake, CAM.xIntake]) {
      const guide = xf(roundedBox(0.011, 0.115, 0.011, 0.003, 2), { p: [x, DIM.camY - 0.055, -0.265] });
      guides.push(guide);
    }
    addMesh(headGroup, merge(guides), m.plastic(0x2a2d2f, 0.55), [0, 0, 0]);
    const localCamLoop = loopAround([
      { x: -CAM.xIntake, y: DIM.camY, r: CAM.chainRadius },
      { x: CAM.xIntake, y: DIM.camY, r: CAM.chainRadius },
    ], 16);
    const localChain = new THREE.Mesh(beltFromPoints(localCamLoop, 0.01, 0.0032, 140), chainMat);
    localChain.position.z = -0.264;
    headGroup.add(localChain);
  }

  // Primary chains, crank sprocket -> intake cam of each bank (root frame).
  const primaryChainMat = m.standard(0x5a6063, { roughness: 0.42, metalness: 0.7, envMapIntensity: 1 });
  for (const bank of BANKS) {
    const group = new THREE.Group();
    e.root.add(group);
    const camWorld = bankPoint(bank.side, bank.inboardSign * CAM.xIntake, DIM.camY, 0);
    const circles = [
      { x: 0, y: 0, r: 0.024 },
      { x: camWorld.x, y: camWorld.y, r: CAM.chainRadius },
    ];
    const chain = new THREE.Mesh(beltFromPoints(loopAround(circles, 20), 0.011, 0.0034, 180), primaryChainMat);
    chain.position.z = -0.266;
    chain.castShadow = true;
    group.add(chain);
    e.registry.add(`chain-${bank.id}`, {
      name: `Primary Timing Chain — ${bank.label.replace(' BANK', '')}`,
      subtitle: 'SINGLE ROW · TO INTAKE CAM',
      description:
        'Single-row primary chain from the crankshaft sprocket to the intake cam of this bank; a gear pair carries the motion to the exhaust cam. The chains are enclosed by the front cover and guides.',
      specs: ['1:2 crank-to-cam', 'Chain-driven intake cam', 'Gear-driven exhaust cam', 'Hydraulic tensioner'],
      group,
      explode: [0, 0, -0.12],
      shellMaterials: [],
      anchor: [camWorld.x * 0.5, camWorld.y * 0.5, -0.266],
    });
  }
}

export function poseTop(e, a) {
  const camAngle = a / 2;
  for (const bank of BANKS) {
    for (const kind of ['intake', 'exhaust']) {
      const g = e.cams[bank.id]?.[kind];
      if (g) g.rotation.z = camAngle;
    }
  }
  for (const v of e.valves) {
    const state = valveState(v.cyl, a);
    const lift = v.kind === 'intake' ? state.intakeLift : state.exhaustLift;
    v.lift = lift;
    v.group.position.y = v.base.y - lift;
    v.spring.scale.y = Math.max(0.4, (0.034 - lift) / 0.034);
  }
}
