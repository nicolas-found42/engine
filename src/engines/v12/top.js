/** N73 cylinder heads, DOHC/Valvetronic valvetrain, 48 valves and cam covers. */
import * as THREE from 'three';
import { DIM, CAMS, BANKS, CYL_BY_BANK, DEG, mod, bankPoint } from './config.js';
import { valveLift } from './kin.js';
import { boltField, makeSpringGeometry } from '../../kit/geometry.js';
import { makeLabelTexture } from '../../kit/materials.js';
import { addMesh, addBox, mergeShapes, roundedBox, zCylinder, beltFromPoints, loopAround, UP } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const springGeo = makeSpringGeometry(0.034, 0.0082, 4.5);

function lobeGeometry(base = 0.0135, tip = 0.0225) {
  const s = new THREE.Shape();
  const count = 96;
  const half = 1.18;
  for (let i = 0; i <= count; i += 1) {
    const a = (i / count) * Math.PI * 2;
    let d = Math.abs(a - Math.PI * 1.5);
    if (d > Math.PI) d = Math.PI * 2 - d;
    let bump = 0;
    if (d < half) bump = Math.cos((d / half) * Math.PI * 0.5) ** 2;
    const r = base + (tip - base) * bump;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.011, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.0009,
    bevelSegments: 1, curveSegments: 6, steps: 1,
  });
  g.translate(0, 0, -0.0055);
  g.computeVertexNormals();
  return g;
}
const LOBE = lobeGeometry();

function valveFaceGeometry(radius) {
  const p = [
    new THREE.Vector2(0, -0.0035),
    new THREE.Vector2(radius * 0.9, -0.0035),
    new THREE.Vector2(radius, -0.0018),
    new THREE.Vector2(radius * 0.88, 0.0002),
    new THREE.Vector2(0.0034, 0.0028),
    new THREE.Vector2(0.0034, 0.007),
  ];
  return new THREE.LatheGeometry(p, 24);
}

export function buildHead(e, bank) {
  const m = e.mats;
  const bankRoot = new THREE.Group();
  bankRoot.rotation.z = bank.rotZ;
  e.root.add(bankRoot);
  e.bankRoots[bank.id] = bankRoot;

  const headMat = m.castAluminum(0xb7bbb6);
  const machined = m.machinedAluminum(0xcfd0c9);
  const ribMat = m.castAluminum(0x9ca19f);
  const portDark = m.standard(0x1b1e20, { roughness: 0.72, metalness: 0.3 });
  const gasket = m.rubber(0x262829);
  const boltMat = m.darkSteel(0x7d8284);
  const camMat = m.forgedSteel(0x83898d);
  const camDark = m.darkSteel(0x565c60);
  const valveIntake = m.stainless(0xc9c7bc);
  const valveExhaust = m.standard(0x837260, { roughness: 0.36, metalness: 1, envMapIntensity: 1.1 });
  const springMat = m.standard(0x8b949b, { roughness: 0.26, metalness: 1, envMapIntensity: 1.35 });
  const shell = [headMat, machined, ribMat, portDark, gasket];

  // ---- Cast head, ports and plugs -----------------------------------------
  const head = new THREE.Group();
  bankRoot.add(head);
  addBox(head, headMat, [0.198, 0.084, 0.604], [0, 0.258, 0], 0.010);
  addBox(head, machined, [0.202, 0.006, 0.608], [0, 0.216, 0], 0.002);
  addBox(head, machined, [0.186, 0.010, 0.598], [0, 0.302, 0], 0.003);
  const ribs = [];
  const portGeos = [];
  const flangeGeos = [];
  const throttleGeos = [];
  const plugGeos = [];
  const studs = [];
  for (const cyl of CYL_BY_BANK[bank.id]) {
    for (const sign of [-1, 1]) {
      portGeos.push({
        geometry: new THREE.CylinderGeometry(0.0215, 0.0245, 0.034, 18),
        position: [sign * 0.111, 0.269, cyl.z],
        rotation: [0, 0, Math.PI / 2],
      });
      flangeGeos.push({
        geometry: roundedBox(0.011, 0.060, 0.080, 0.004, 2),
        position: [sign * 0.131, 0.269, cyl.z],
      });
      throttleGeos.push({
        geometry: new THREE.CylinderGeometry(0.018, 0.018, 0.002, 18),
        position: [sign * 0.1375, 0.269, cyl.z],
        rotation: [0, 0, Math.PI / 2],
      });
      for (const dz of [-0.026, 0.026]) {
        studs.push({ position: V(sign * 0.141, 0.269, cyl.z + dz) });
      }
    }
    plugGeos.push({ geometry: new THREE.CylinderGeometry(0.009, 0.009, 0.012, 6), position: [0, 0.309, cyl.z] });
    plugGeos.push({ geometry: new THREE.CylinderGeometry(0.0061, 0.0070, 0.022, 14), position: [0, 0.326, cyl.z] });
    for (const x of [-0.084, 0.084]) studs.push({ position: V(x, 0.309, cyl.z) });
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 3; i += 1) {
      ribs.push({ geometry: roundedBox(0.011, 0.008, 0.56, 0.002, 2), position: [sign * 0.097, 0.238 + i * 0.021, 0] });
    }
  }
  head.add(new THREE.Mesh(mergeShapes(ribs), ribMat));
  head.add(new THREE.Mesh(mergeShapes(portGeos), headMat));
  head.add(new THREE.Mesh(mergeShapes(flangeGeos), machined));
  head.add(new THREE.Mesh(mergeShapes(throttleGeos), portDark));
  head.add(new THREE.Mesh(mergeShapes(plugGeos), m.standard(0xe9e5d7, { roughness: 0.3, metalness: 0.1 })));
  head.add(boltField(studs, boltMat));

  const towers = [];
  for (const x of [-0.047, 0.047]) {
    for (const z of DIM.mainZ) {
      towers.push({ geometry: roundedBox(0.039, 0.026, 0.031, 0.004, 2), position: [x, 0.310, z] });
      towers.push({ geometry: new THREE.CylinderGeometry(0.015, 0.015, 0.027, 16), position: [x, 0.310, z], rotation: [0, 0, Math.PI / 2] });
    }
  }
  head.add(new THREE.Mesh(mergeShapes(towers), headMat));

  e.registry.add(`head-${bank.id}`, {
    name: `Cylinder Head — ${bank.label}`,
    subtitle: 'DOHC · 24 VALVES · ALUMINIUM',
    description:
      'Gravity die-cast aluminium 24-valve head with cross-flow ports, four-valve combustion chambers, split big-end clearance and a bridge supporting the intake cam and Valvetronic eccentric. Injectors enter from the intake side.',
    specs: ['24 valves', '35 / 29 mm valve heads', 'Bi-VANOS', 'Direct injection ports'],
    group: head,
    explode: [bank.side * 0.20, 0.27, 0],
    shellMaterials: shell,
    anchor: [0, 0.27, 0.05],
  });

  // ---- Cams, VANOS phasers, chains ----------------------------------------
  const cams = [];
  for (const [kind, x] of [['intake', bank.inboard * 0.047], ['exhaust', bank.outboard * 0.047]]) {
    const cam = new THREE.Group();
    cam.position.set(x, DIM.camY, 0);
    head.add(cam);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0102, 0.0102, 0.592, 20), camMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.castShadow = true;
    cam.add(shaft);
    const journals = DIM.mainZ.map((z) => ({
      geometry: new THREE.CylinderGeometry(0.014, 0.014, 0.014, 18),
      position: [0, 0, z],
      rotation: [Math.PI / 2, 0, 0],
    }));
    cam.add(new THREE.Mesh(mergeShapes(journals), machined));

    const peak = kind === 'intake' ? CAMS.intakePeak : CAMS.exhaustPeak;
    const lobes = [];
    for (const cyl of CYL_BY_BANK[bank.id]) {
      // Four valves per cylinder, one lobe per valve; lobe peak is at +270 deg.
      const delta = ((cyl.powerDeg + peak) / 2) * DEG;
      for (const dz of [-DIM.valveDZ, DIM.valveDZ]) {
        lobes.push({ geometry: LOBE, position: [0, 0, cyl.z + dz], rotation: [0, 0, delta] });
      }
    }
    cam.add(new THREE.Mesh(mergeShapes(lobes), camMat));

    const sprocket = zCylinder(0.034, 0.034, 0.012, camDark, 30);
    sprocket.position.z = -0.315;
    cam.add(sprocket);
    const phaser = zCylinder(0.028, 0.028, 0.016, machined, 26);
    phaser.position.z = -0.327;
    cam.add(phaser);
    const phaserBolts = [];
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + 0.35;
      phaserBolts.push({
        position: V(Math.cos(a) * 0.019, Math.sin(a) * 0.019, -0.338),
        quaternion: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2),
      });
    }
    cam.add(boltField(phaserBolts, boltMat));
    cams.push({ group: cam, kind });
    e.moving.cams.push({ group: cam, kind, bank: bank.id });
  }

  const chainMat = m.standard(0x4a5054, { roughness: 0.40, metalness: 0.85, envMapIntensity: 1.0 });
  const guideMat = m.plastic(0x282c2f, 0.56);
  const cxs = [-0.047, 0.047].sort((a, b) => a - b);
  const loop = loopAround([{ x: cxs[0], y: DIM.camY, r: 0.035 }, { x: cxs[1], y: DIM.camY, r: 0.035 }], 16);
  const chain = new THREE.Mesh(beltFromPoints(loop, 0.009, 0.0032, 160, 0.36), chainMat);
  chain.position.z = -0.317;
  chain.castShadow = true;
  head.add(chain);
  for (const x of cxs) {
    addBox(head, chainMat, [0.004, 0.075, 0.010], [x, DIM.camY - 0.050, -0.317], 0.002);
  }
  const guide = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.0038, 6, 28, Math.PI), guideMat);
  guide.position.set(0, DIM.camY + 0.002, -0.311);
  head.add(guide);
  const tenBody = zCylinder(0.012, 0.012, 0.024, machined, 16);
  tenBody.rotation.x = Math.PI / 2;
  tenBody.position.set(bank.outboard * 0.062, 0.270, -0.321);
  head.add(tenBody);

  // ---- 48 valves, springs, intermediate levers ----------------------------
  const valves = [];
  const exhaustFace = valveFaceGeometry(0.0145);
  const intakeFace = valveFaceGeometry(0.0175);
  const stemGeo = new THREE.CylinderGeometry(0.0031, 0.0031, 0.062, 12);
  stemGeo.translate(0, 0.030, 0);
  const capGeo = new THREE.CylinderGeometry(0.0102, 0.0081, 0.005, 16);
  capGeo.translate(0, 0.067, 0);
  const bucketGeo = new THREE.CylinderGeometry(0.0105, 0.0105, 0.013, 18);
  bucketGeo.translate(0, 0.061, 0);

  for (const cyl of CYL_BY_BANK[bank.id]) {
    for (const kind of ['intake', 'exhaust']) {
      const x = kind === 'intake' ? bank.inboard * 0.024 : bank.outboard * 0.024;
      for (const dz of [-DIM.valveDZ, DIM.valveDZ]) {
        const group = new THREE.Group();
        group.position.set(x, DIM.valveBaseY, cyl.z + dz);
        head.add(group);
        const mat = kind === 'intake' ? valveIntake : valveExhaust;
        const face = new THREE.Mesh(kind === 'intake' ? intakeFace : exhaustFace, mat);
        face.castShadow = true;
        group.add(face);
        const stem = new THREE.Mesh(stemGeo, mat);
        group.add(stem);
        const headHardware = new THREE.Mesh(mergeShapes([
          { geometry: capGeo }, { geometry: bucketGeo },
        ]), camDark);
        group.add(headHardware);

        const spring = new THREE.Mesh(springGeo, springMat);
        spring.position.set(x, DIM.valveBaseY + 0.032, cyl.z + dz);
        spring.castShadow = true;
        head.add(spring);

        valves.push({ group, spring, baseY: DIM.valveBaseY, cylinder: cyl, kind, x, z: cyl.z + dz });
      }
    }
  }
  e.valves[bank.id] = valves;
  e.heads[bank.id] = { valves, cams, head };

  // ---- Valvetronic eccentric shaft + intermediate levers ------------------
  const ecc = new THREE.Group();
  ecc.position.set(bank.inboard * 0.055, 0.344, 0);
  head.add(ecc);
  const eccShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.57, 16), camMat);
  eccShaft.rotation.x = Math.PI / 2;
  ecc.add(eccShaft);
  for (const cyl of CYL_BY_BANK[bank.id]) {
    addMesh(ecc, roundedBox(0.006, 0.014, 0.018, 0.002, 2), m.machinedAluminum(0xb5b8b3), [0, 0, cyl.z]);
  }
  e.moving.eccentrics.push({ group: ecc, bank: bank.id });
  const motor = new THREE.Group();
  motor.position.set(bank.outboard * 0.088, 0.348, -0.268);
  head.add(motor);
  const motorBody = zCylinder(0.026, 0.026, 0.048, m.plastic(0x252a2d, 0.42), 24);
  motor.add(motorBody);
  const gearCover = zCylinder(0.021, 0.021, 0.008, m.machinedAluminum(0xa9adaa), 20);
  gearCover.position.z = -0.028;
  motor.add(gearCover);

  // ---- Plastic cam cover with six coil wells and BMW script ---------------
  const cover = new THREE.Group();
  bankRoot.add(cover);
  const coverMat = m.standard(0xa9ada8, { roughness: 0.38, metalness: 0.22, envMapIntensity: 0.95 });
  const coverTrim = m.standard(0x25292c, { roughness: 0.42, metalness: 0.08, envMapIntensity: 0.6 });
  const coverShell = [coverMat, coverTrim];
  addBox(cover, coverMat, [0.190, 0.061, 0.610], [0, 0.356, 0], 0.016);
  addBox(cover, coverTrim, [0.198, 0.009, 0.614], [0, 0.324, 0], 0.003);
  addBox(cover, coverMat, [0.164, 0.010, 0.578], [0, 0.391, 0], 0.005);
  const coverRibs = [];
  for (const x of [-0.058, -0.032, 0.032, 0.058]) {
    coverRibs.push({ geometry: roundedBox(0.0028, 0.0035, 0.55, 0.0012, 2), position: [x, 0.397, 0] });
  }
  cover.add(new THREE.Mesh(mergeShapes(coverRibs), coverTrim));

  const coilMat = m.plastic(0x24282b, 0.42);
  const coilGeos = [];
  const coilTops = [];
  const coilRings = [];
  const coilConnectors = [];
  for (const cyl of CYL_BY_BANK[bank.id]) {
    coilGeos.push({ geometry: new THREE.CylinderGeometry(0.0108, 0.0132, 0.028, 16), position: [0, 0.407, cyl.z] });
    coilTops.push({ geometry: new THREE.CylinderGeometry(0.0098, 0.0098, 0.004, 16), position: [0, 0.423, cyl.z] });
    coilRings.push({ geometry: new THREE.TorusGeometry(0.0172, 0.0035, 6, 22), position: [0, 0.391, cyl.z], rotation: [Math.PI / 2, 0, 0] });
    coilConnectors.push({
      geometry: roundedBox(0.016, 0.012, 0.012, 0.002, 2),
      position: [bank.outboard * 0.013, 0.418, cyl.z],
    });
  }
  cover.add(new THREE.Mesh(mergeShapes(coilGeos), coilMat));
  cover.add(new THREE.Mesh(mergeShapes(coilTops), coverMat));
  cover.add(new THREE.Mesh(mergeShapes(coilRings), coverTrim));
  cover.add(new THREE.Mesh(mergeShapes(coilConnectors), coverTrim));
  coverShell.push(coilMat);

  const cap = new THREE.Group();
  cap.position.set(bank.inboard * 0.062, 0.400, 0.270);
  cover.add(cap);
  const capBody = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.021, 0.014, 22), coverTrim);
  cap.add(capBody);
  cap.add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.004, 18), coverMat));

  const labelTex = makeLabelTexture([bank.id === 'left' ? 'BMW  V12  6.0' : 'N73  VALVETRONIC'], {
    width: 512, height: 128, bg: '#1a1d1f', fg: '#d5d7d0', accent: '#4a6fa8', stripe: false, align: 'center',
  });
  const labelMat = new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.52, metalness: 0.06, envMapIntensity: 0.45 });
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.132, 0.033), labelMat);
  label.rotation.set(-Math.PI / 2, 0, Math.PI);
  label.position.set(0, 0.4025, 0.02);
  cover.add(label);
  coverShell.push(labelMat);

  // Loom along the cover with a branch to each coil.
  const loom = m.standard(0x212528, { roughness: 0.72, metalness: 0.08 });
  addBox(cover, loom, [0.009, 0.009, 0.56], [bank.outboard * 0.074, 0.411, 0], 0.004);
  const coverBolts = [];
  for (const x of [-0.084, 0.084]) for (const z of [-0.28, -0.196, -0.098, 0, 0.098, 0.196, 0.28]) {
    coverBolts.push({ position: V(x, 0.388, z) });
  }
  cover.add(boltField(coverBolts, boltMat));

  e.registry.add(`cover-${bank.id}`, {
    name: `Cam Cover — ${bank.label}`,
    subtitle: 'VALVETRONIC · COIL-ON-PLUG',
    description:
      'Moulded composite cover with six coil wells, sensor bosses, the Valvetronic motor cutout and a BMW script badge. Comes off to reveal the DOHC chain, VANOS units and eccentric shaft.',
    specs: ['6 coil-on-plug wells', 'Valvetronic motor', 'Cam sensor bosses', 'Rubber-gasketed seal'],
    group: cover,
    explode: [bank.side * 0.12, 0.40, 0],
    shellMaterials: coverShell,
    anchor: [0, 0.37, 0.02],
  });
}

export function updateValvetrain(e, crankAngle) {
  const camAngle = -crankAngle / 2;
  for (const cam of e.moving.cams) cam.group.rotation.z = camAngle;
  for (const ecc of e.moving.eccentrics) ecc.group.rotation.z = -crankAngle / 2 * 0.42;
  for (const bank of BANKS) {
    for (const v of e.valves[bank.id]) {
      const lift = valveLift(v.cylinder, crankAngle, v.kind, e.valvetronic);
      v.group.position.y = v.baseY - lift;
      v.spring.scale.y = Math.max(0.55, (0.034 - lift) / 0.034);
    }
  }
}
