import * as THREE from 'three';
import {
  DIM,
  CAMSHAFT,
  DEG,
  bankPoint,
  bankQuaternion,
  mod,
} from './config.js';
import {
  roundedBox,
  addMesh,
  boltField,
  extrudeCentered,
  ringGeometry,
  makeSpringGeometry,
  pipeGeometry,
} from '../../kit/geometry.js';
import { makeLabelTexture } from '../../kit/materials.js';
import { makeHose } from '../../kit/geometry.js';
import { beltFromPoints, loopAround } from './geom.js';

const springGeometry = makeSpringGeometry(0.034, 0.0082, 4.6);

function camLobeShape(base = 0.0146, tip = 0.0236) {
  const shape = new THREE.Shape();
  const points = [];
  const count = 120;
  const halfWidth = 1.22;
  for (let i = 0; i <= count; i += 1) {
    const a = (i / count) * Math.PI * 2;
    let d = Math.abs(a - (Math.PI * 1.5));
    if (d > Math.PI) d = Math.PI * 2 - d;
    let bump = 0;
    if (d < halfWidth) {
      const t = Math.cos((d / halfWidth) * Math.PI * 0.5);
      bump = t * t;
    }
    const r = base + (tip - base) * bump;
    points.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
  }
  shape.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) shape.lineTo(points[i].x, points[i].y);
  shape.closePath();
  return shape;
}

const lobeGeo = extrudeCentered(camLobeShape(), 0.0135, 0.0012, 1, 8);

function valveHeadGeometry() {
  const points = [
    new THREE.Vector2(0, -0.004),
    new THREE.Vector2(0.0152, -0.004),
    new THREE.Vector2(0.0165, -0.0024),
    new THREE.Vector2(0.0145, -0.0004),
    new THREE.Vector2(0.0062, 0.0012),
    new THREE.Vector2(0.0032, 0.0028),
    new THREE.Vector2(0.0032, 0.006),
  ];
  return new THREE.LatheGeometry(points, 24);
}

export function buildHeadAssembly({ materials, bank, cylinders, registry, bankRoot, numberLabel }) {
  const m = materials;
  const headMat = m.castAluminum(0xb9bbb5);
  const machined = m.machinedAluminum(0xd2d1ca);
  const ribMat = m.castAluminum(0x9c9f9a);
  const portDark = m.standard(0x1a1c1d, { roughness: 0.72, metalness: 0.35 });
  const gasket = m.rubber(0x242628);
  const boltMat = m.darkSteel(0x777b7d);
  const camMat = m.forgedSteel(0x7b8085);
  const camDark = m.darkSteel(0x50565b);
  const valveIntakeMat = m.stainless(0xc8c5ba);
  const valveExhaustMat = m.standard(0x7b6a5c, {
    roughness: 0.36,
    metalness: 1,
    envMapIntensity: 1.1,
  });
  const springMat = m.standard(0x7f8991, {
    roughness: 0.25,
    metalness: 1,
    envMapIntensity: 1.4,
  });
  const ceramic = m.standard(0xe8e3d2, { roughness: 0.3, metalness: 0.1 });
  const coverMat = m.standard(0x23272a, { roughness: 0.38, metalness: 0.08, envMapIntensity: 0.8 }); // gloss black composite
  const coverTrim = m.standard(0x3a4044, { roughness: 0.36, metalness: 0.15, envMapIntensity: 0.9 });
  const coverBoltMat = m.darkSteel(0x9b9b96);
  const accentMat = m.paint(0x60676b, { roughness: 0.42, clearcoat: 0.3 });

  const inboard = bank.side === 1 ? -1 : 1;
  const outboard = -inboard;

  // ---- Cylinder head ------------------------------------------------------
  const headGroup = new THREE.Group();
  bankRoot.add(headGroup);

  const headShellMats = [headMat, machined, ribMat, portDark, gasket];

  addMesh(headGroup, roundedBox(0.176, 0.083, 0.494, 0.012, 4), headMat, [0, 0.2795, 0]);
  addMesh(headGroup, roundedBox(0.194, 0.013, 0.504, 0.004, 2), machined, [0, 0.2395, 0]);
  addMesh(headGroup, roundedBox(0.168, 0.01, 0.49, 0.003, 2), machined, [0, 0.321, 0]);

  // External longitudinal ribs and bolt bosses.
  for (const xSign of [inboard, outboard]) {
    for (let i = 0; i < 3; i += 1) {
      addMesh(
        headGroup,
        roundedBox(0.013, 0.009, 0.45, 0.0032, 2),
        ribMat,
        [xSign * 0.0885, 0.265 + i * 0.021, 0],
      );
    }
    for (const z of [-0.195, 0.195]) {
      addMesh(
        headGroup,
        roundedBox(0.026, 0.058, 0.034, 0.006, 2),
        ribMat,
        [xSign * 0.086, 0.278, z],
      );
    }
  }

  // Intake / exhaust port castings and flanges.
  for (const cyl of cylinders) {
    for (const kind of ['intake', 'exhaust']) {
      const sign = kind === 'intake' ? inboard : outboard;
      const portGroup = new THREE.Group();
      portGroup.position.set(sign * 0.092, 0.285, cyl.z);
      headGroup.add(portGroup);
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.0225, 0.0255, 0.036, 20), headMat);
      tube.rotation.z = Math.PI / 2;
      tube.position.x = sign * 0.014;
      tube.castShadow = true;
      tube.receiveShadow = true;
      portGroup.add(tube);
      const flange = new THREE.Mesh(roundedBox(0.012, 0.061, 0.076, 0.004, 2), machined);
      flange.position.x = sign * 0.033;
      flange.castShadow = true;
      portGroup.add(flange);
      const throat = new THREE.Mesh(new THREE.CylinderGeometry(0.0186, 0.0186, 0.004, 20), portDark);
      throat.rotation.z = Math.PI / 2;
      throat.position.x = sign * 0.0395;
      portGroup.add(throat);
      for (const dz of [-0.026, 0.026]) {
        const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.0037, 0.0037, 0.014, 8), boltMat);
        stud.rotation.z = Math.PI / 2;
        stud.position.set(sign * 0.043, 0, dz);
        stud.castShadow = true;
        portGroup.add(stud);
      }
    }

    // Spark plug set into the combustion chamber.
    const plug = new THREE.Group();
    plug.position.set(0, 0.322, cyl.z);
    headGroup.add(plug);
    const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.013, 6), m.darkSteel(0x777a7b));
    hex.position.y = 0.004;
    hex.castShadow = true;
    plug.add(hex);
    const insulator = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0072, 0.022, 16), ceramic);
    insulator.position.y = 0.021;
    insulator.castShadow = true;
    plug.add(insulator);
    const terminal = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.007, 8), m.chrome());
    terminal.position.y = 0.035;
    plug.add(terminal);
  }

  // Head fasteners around the perimeter.
  const headBolts = [];
  for (const x of [-0.068, 0.068]) {
    for (const z of [-0.21, -0.126, -0.042, 0.042, 0.126, 0.21]) {
      headBolts.push({ position: new THREE.Vector3(x, 0.328, z) });
    }
  }
  headGroup.add(boltField(headBolts, boltMat));

  // Cam bearing towers.
  for (const x of [-0.048, 0.048]) {
    for (const z of [-0.211, -0.105, 0, 0.105, 0.211]) {
      addMesh(
        headGroup,
        roundedBox(0.041, 0.029, 0.032, 0.004, 2),
        headMat,
        [x, 0.329, z],
      );
      addMesh(
        headGroup,
        new THREE.CylinderGeometry(0.016, 0.016, 0.029, 18),
        machined,
        [x, 0.326, z],
      );
    }
  }

  const headPart = registry.add(`head-${bank.id}`, {
    name: `Cylinder Head — ${bank.label.replace(' BANK', '')}`,
    subtitle: 'DOHC · 16 VALVE · BARE ALUMINIUM',
    description:
      'Machined aluminum four-valve cylinder head. Twin chain-driven camshafts act on bucket tappets; intake and exhaust ports are flow-tested castings with separate valve seats.',
    specs: ['16 valves', 'Dual overhead cams', 'Cross-flow ports', '10.5 mm max lift'],
    group: headGroup,
    explode: [0, 0.24, 0],
    shellMaterials: headShellMats,
    anchor: [0, 0.285, 0.05],
  });

  // ---- Valvetrain ---------------------------------------------------------
  const camGroups = [];
  const valves = [];

  const camSpec = [
    { kind: 'intake', x: inboard * DIM.valveX },
    { kind: 'exhaust', x: outboard * DIM.valveX },
  ];

  for (const spec of camSpec) {
    const camGroup = new THREE.Group();
    camGroup.position.set(spec.x, DIM.camY, 0);
    headGroup.add(camGroup);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.47, 20), camMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.castShadow = true;
    camGroup.add(shaft);

    for (const z of [-0.222, -0.111, 0, 0.111, 0.222]) {
      const journal = new THREE.Mesh(new THREE.CylinderGeometry(0.0142, 0.0142, 0.014, 22), machined);
      journal.rotation.x = Math.PI / 2;
      journal.position.z = z;
      journal.castShadow = true;
      camGroup.add(journal);
    }

    for (const cyl of cylinders) {
      const lobe = new THREE.Mesh(lobeGeo, camMat);
      lobe.position.z = cyl.z;
      const peak =
        spec.kind === 'intake' ? CAMSHAFT.intakePeak : CAMSHAFT.exhaustPeak;
      lobe.rotation.z = -((cyl.powerAngle + peak) * DEG) / 2;
      lobe.castShadow = true;
      camGroup.add(lobe);
    }

    // Camshaft sprocket at the front of the engine.
    const sprocket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.033, 0.033, 0.012, 28),
      camDark,
    );
    sprocket.rotation.x = Math.PI / 2;
    sprocket.position.z = -0.242;
    sprocket.castShadow = true;
    camGroup.add(sprocket);
    const sprocketHub = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.018, 16), machined);
    sprocketHub.rotation.x = Math.PI / 2;
    sprocketHub.position.z = -0.252;
    camGroup.add(sprocketHub);
    // VCT phaser look: stepped body, ring and four bolts (rotates with the cam).
    const phaser = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.014, 24), machined);
    phaser.rotation.x = Math.PI / 2;
    phaser.position.z = -0.258;
    camGroup.add(phaser);
    const phaserBolts = [];
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      phaserBolts.push({
        position: new THREE.Vector3(Math.cos(a) * 0.019, Math.sin(a) * 0.019, -0.2665),
        quaternion: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2),
      });
    }
    camGroup.add(boltField(phaserBolts, boltMat));

    camGroups.push({ group: camGroup, kind: spec.kind });
  }

  // Timing chain around the two cam sprockets, plastic guides and tensioner (front of head).
  const chainMat = m.standard(0x474c50, { roughness: 0.4, metalness: 0.85, envMapIntensity: 1.0 });
  const guideMat = m.standard(0x2a2e31, { roughness: 0.55, metalness: 0.05 });
  const chainLoop = loopAround(
    [
      { x: camSpec[0].x, y: DIM.camY, r: 0.0345 },
      { x: camSpec[1].x, y: DIM.camY, r: 0.0345 },
    ].sort((p, q) => p.x - q.x),
  );
  const chain = new THREE.Mesh(beltFromPoints(chainLoop, 0.011, 0.0035, 160, 0.3), chainMat);
  chain.position.z = -0.241;
  chain.castShadow = true;
  headGroup.add(chain);
  // Chain run down towards the crank (two strands) – hidden by the front cover below the head.
  for (const side of [-1, 1]) {
    const strand = new THREE.Mesh(new THREE.BoxGeometry(0.0036, 0.07, 0.011), chainMat);
    strand.position.set(side * 0.0345 + (side < 0 ? camSpec.map((c) => c.x).sort((p, q) => p - q)[0] : camSpec.map((c) => c.x).sort((p, q) => p - q)[1]), DIM.camY - 0.035, -0.241);
    headGroup.add(strand);
  }
  const guideArc = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.0042, 8, 30, Math.PI), guideMat);
  guideArc.position.set(0, DIM.camY + 0.002, -0.236);
  guideArc.rotation.z = 0;
  headGroup.add(guideArc);
  const tensionerPocket = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 0.03, 18), machined);
  tensionerPocket.rotation.x = Math.PI / 2;
  tensionerPocket.position.set(outboard * 0.055, 0.255, -0.243);
  headGroup.add(tensionerPocket);
  const tensionerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.01, 16), m.chrome(0xa7aaa8));
  tensionerCap.rotation.x = Math.PI / 2;
  tensionerCap.position.set(outboard * 0.055, 0.255, -0.261);
  headGroup.add(tensionerCap);

  const headGeometry = valveHeadGeometry();
  for (const cyl of cylinders) {
    for (const kind of ['intake', 'exhaust']) {
      const x = kind === 'intake' ? inboard * DIM.valveX : outboard * DIM.valveX;
      const valveGroup = new THREE.Group();
      valveGroup.position.set(x, 0.239, cyl.z);
      headGroup.add(valveGroup);

      const mat = kind === 'intake' ? valveIntakeMat : valveExhaustMat;
      const headMesh = new THREE.Mesh(headGeometry, mat);
      headMesh.castShadow = true;
      valveGroup.add(headMesh);

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.058, 12), mat);
      stem.position.y = 0.033;
      stem.castShadow = true;
      valveGroup.add(stem);

      const retainer = new THREE.Mesh(new THREE.CylinderGeometry(0.0092, 0.0071, 0.0055, 16), chromeLike(m));
      retainer.position.y = 0.057;
      retainer.castShadow = true;
      valveGroup.add(retainer);

      const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.013, 20), camDark);
      bucket.position.y = 0.052;
      bucket.castShadow = true;
      valveGroup.add(bucket);

      const springSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.004, 16), camDark);
      springSeat.position.set(x, 0.254, cyl.z);
      headGroup.add(springSeat);

      const springMesh = new THREE.Mesh(springGeometry, springMat);
      springMesh.position.set(x, 0.256, cyl.z);
      springMesh.castShadow = true;
      springMesh.userData.baseScale = 1;
      headGroup.add(springMesh);

      valves.push({
        group: valveGroup,
        spring: springMesh,
        baseY: 0.239,
        cylinder: cyl,
        kind,
        x,
        z: cyl.z,
      });
    }
  }

  // ---- Cam cover ----------------------------------------------------------
  const coverGroup = new THREE.Group();
  bankRoot.add(coverGroup);

  addMesh(coverGroup, roundedBox(0.19, 0.058, 0.474, 0.016, 5), coverMat, [0, 0.353, 0]);
  addMesh(coverGroup, roundedBox(0.196, 0.008, 0.482, 0.003, 2), coverTrim, [0, 0.326, 0]);
  addMesh(coverGroup, roundedBox(0.16, 0.011, 0.442, 0.006, 3), coverMat, [0, 0.385, 0]);
  for (const x of [-0.061, -0.036, 0.036, 0.061]) {
    addMesh(coverGroup, roundedBox(0.006, 0.005, 0.43, 0.002, 2), coverTrim, [x, 0.39, 0]);
  }
  addMesh(coverGroup, roundedBox(0.004, 0.003, 0.37, 0.001, 1), accentMat, [0, 0.394, 0.005]);
  addMesh(coverGroup, roundedBox(0.08, 0.004, 0.028, 0.002, 2), coverTrim, [0, 0.3935, -0.18]);
  // Small machined emblem recess.
  addMesh(coverGroup, roundedBox(0.054, 0.002, 0.022, 0.001, 1), accentMat, [0, 0.3955, -0.18]);

  // Oil filler cap.
  const oilCap = new THREE.Group();
  oilCap.position.set(0.052, 0.397, -0.205);
  coverGroup.add(oilCap);
  const capBody = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.021, 0.012, 24), coverMat);
  capBody.castShadow = true;
  oilCap.add(capBody);
  for (let i = 0; i < 20; i += 1) {
    const a = (i / 20) * Math.PI * 2;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 0.009, 0.004), coverTrim);
    tooth.position.set(Math.cos(a) * 0.021, 0, Math.sin(a) * 0.021);
    tooth.rotation.y = -a;
    oilCap.add(tooth);
  }
  addMesh(oilCap, new THREE.CylinderGeometry(0.012, 0.012, 0.004, 18), accentMat, [0, 0.008, 0]);

  // Satin badge on the cover.
  const badgeTexture = makeLabelTexture(['4.4 DOHC 32V'], {
    width: 256,
    height: 128,
    bg: '#141719',
    fg: '#d4d1c6',
    accent: '#c75d24',
    stripe: false,
    align: 'center',
  });
  const badgeMat = new THREE.MeshStandardMaterial({
    map: badgeTexture,
    roughness: 0.55,
    metalness: 0.05,
    envMapIntensity: 0.4,
  });
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.042), badgeMat);
  badge.rotation.x = -Math.PI / 2;
  badge.position.set(0.0, 0.3968, -0.11);
  coverGroup.add(badge);

  // Coil-on-plug caps live on the cover.
  for (const cyl of cylinders) {
    const coil = new THREE.Group();
    coil.position.set(0, 0.399, cyl.z);
    coverGroup.add(coil);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0158, 0.034, 18), coverMat);
    body.position.y = 0.006;
    body.castShadow = true;
    coil.add(body);
    const well = new THREE.Mesh(new THREE.TorusGeometry(0.0215, 0.0045, 8, 24), coverTrim);
    well.rotation.x = Math.PI / 2;
    well.position.y = -0.007;
    coil.add(well);
    const conn = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.016, 0.014), m.standard(0x34393c, { roughness: 0.5, metalness: 0.05 }));
    conn.position.set(0.012, 0.016, 0);
    coil.add(conn);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0086, 0.0086, 0.005, 18), camDark);
    cap.position.y = 0.015;
    coil.add(cap);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0013, 5, 18), accentMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.016;
    coil.add(ring);
  }

  // Wiring harness along the cover: black loom with a branch to each coil connector.
  const loomMat = m.standard(0x2a2d30, { roughness: 0.7, metalness: 0.1 });
  coverGroup.add(
    makeHose(
      [
        new THREE.Vector3(0.026, 0.417, -0.23),
        new THREE.Vector3(0.026, 0.416, -0.1),
        new THREE.Vector3(0.026, 0.416, 0.1),
        new THREE.Vector3(0.026, 0.417, 0.235),
      ],
      0.0055,
      loomMat,
    ),
  );

  const coverBolts = [];
  for (const x of [-0.086, 0.086]) {
    for (const z of [-0.216, -0.108, 0, 0.108, 0.216]) {
      coverBolts.push({ position: new THREE.Vector3(x, 0.383, z) });
    }
  }
  coverGroup.add(boltField(coverBolts, coverBoltMat));

  const coverPart = registry.add(`cover-${bank.id}`, {
    name: `Cam Cover — ${bank.label.replace(' BANK', '')}`,
    subtitle: 'BLACK COMPOSITE',
    description:
      'Moulded composite cam cover with plug-tube wells for coil-on-plug and an oil filler. A segmented gasket seals the valvetrain from oil mist.',
    specs: ['Coil-on-plug ignition', 'Glass-filled nylon moulding', '10 fasteners'],
    group: coverGroup,
    explode: [0, 0.38, 0],
    shellMaterials: [coverMat, coverTrim, accentMat, badgeMat],
    anchor: [0, 0.355, 0.02],
  });

  return {
    headPart,
    coverPart,
    camGroups,
    valves,
    headGroup,
    coverGroup,
    portPoints: {
      intake: bankPoint(bank.side, inboard * 0.13, 0.285, 0),
      exhaust: bankPoint(bank.side, outboard * 0.13, 0.285, 0),
    },
  };
}

function chromeLike(m) {
  return m.chrome(0xd8d9d5);
}

export function updateValvetrain(entry, crankAngle) {
  // Camshafts turn at exactly half crankshaft speed.
  entry.camGroups.forEach((cam) => {
    cam.group.rotation.z = crankAngle / 2;
  });

  for (const valve of entry.valves) {
    const cyl = valve.cylinder;
    const crankDeg = mod(crankAngle / DEG, 720);
    const cycle = mod(crankDeg - cyl.powerAngle, 720);
    const open = valve.kind === 'intake' ? CAMSHAFT.intakeOpen : CAMSHAFT.exhaustOpen;
    const duration =
      valve.kind === 'intake' ? CAMSHAFT.intakeDuration : CAMSHAFT.exhaustDuration;
    let local = mod(cycle - open, 720);
    let lift = 0;
    if (local < duration) lift = Math.sin((Math.PI * local) / duration) ** 2 * DIM.maxValveLift;
    valve.group.position.y = valve.baseY - lift;
    const baseHeight = 0.034;
    valve.spring.scale.y = Math.max(0.52, (baseHeight - lift) / baseHeight);
    valve.spring.position.y = 0.256;
  }
}
