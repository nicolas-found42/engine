/** N73 twin plenums, 12 runners, twin-belt accessory drive and exhausts. */
import * as THREE from 'three';
import { DIM, CYL_BY_BANK, BANKS, bankPoint } from './config.js';
import { boltField, pipeGeometry, makeHose } from '../../kit/geometry.js';
import { makeLabelTexture } from '../../kit/materials.js';
import { addMesh, addBox, mergeShapes, roundedBox, zCylinder, beltFromPoints, V } from './util.js';

const VEC = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildIntake(e) {
  const m = e.mats;
  const plenumMat = m.standard(0x2b3033, { roughness: 0.48, metalness: 0.09, envMapIntensity: 0.75 });
  const plenumTop = m.standard(0x22272a, { roughness: 0.60, metalness: 0.05, envMapIntensity: 0.55 });
  const alu = m.castAluminum(0xb6bab8);
  const dark = m.darkSteel(0x5d6365);
  const rubber = m.rubber(0x151719);
  const clampMat = m.chrome(0xb2b5b2);
  const shell = [plenumMat, plenumTop, alu, rubber, clampMat];

  e.collectorLocal = {};

  for (const bank of BANKS) {
    const group = new THREE.Group();
    group.rotation.z = bank.rotZ;
    e.root.add(group);
    const inb = bank.inboard;
    const px = inb * 0.165;
    const py = 0.405;

    // Separate magnesium-shell plenum per bank: long rounded log + ribbed top.
    const log = zCylinder(0.056, 0.056, 0.555, plenumMat, 32);
    log.position.set(px, py, 0.005);
    log.scale.set(1.04, 0.90, 1);
    group.add(log);
    for (const z of [-0.275, 0.275]) {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.056, 20, 14), plenumMat);
      dome.scale.set(1.04, 0.90, 0.55);
      dome.position.set(px, py, z);
      group.add(dome);
    }
    const top = new THREE.Group();
    top.position.set(px, py + 0.046, 0.005);
    group.add(top);
    addBox(top, plenumTop, [0.100, 0.012, 0.500], [0, 0, 0], 0.004);
    const ribs = [];
    for (const x of [-0.032, -0.016, 0, 0.016, 0.032]) {
      ribs.push({ geometry: roundedBox(0.0035, 0.004, 0.47, 0.0015, 2), position: [x, 0.008, 0] });
    }
    top.add(new THREE.Mesh(mergeShapes(ribs), alu));

    // Six cast runners per bank, from the plenum into the head's intake ports.
    const runnerGeos = [];
    const runnerFlanges = [];
    const runnerStuds = [];
    for (const cyl of CYL_BY_BANK[bank.id]) {
      runnerGeos.push(new pipeGeometry([
        VEC(px, py - 0.045, cyl.z),
        VEC(px - inb * 0.006, py - 0.080, cyl.z),
        VEC(inb * 0.152, 0.316, cyl.z),
        VEC(inb * 0.139, 0.276, cyl.z),
      ], 0.0215, 12, 34));
      runnerFlanges.push({
        geometry: new THREE.CylinderGeometry(0.032, 0.032, 0.010, 18),
        position: [inb * 0.138, 0.269, cyl.z],
        rotation: [0, 0, Math.PI / 2],
      });
      runnerStuds.push({ position: VEC(inb * 0.144, 0.269, cyl.z + 0.024) });
      runnerStuds.push({ position: VEC(inb * 0.144, 0.269, cyl.z - 0.024) });
      // Silver oval caps on the plenum top are the most recognisable N73 cue.
      addMesh(top, new THREE.CylinderGeometry(0.020, 0.022, 0.005, 20), alu, [0, 0.009, cyl.z]);
    }
    group.add(new THREE.Mesh(mergeShapes(runnerGeos), alu));
    group.add(new THREE.Mesh(mergeShapes(runnerFlanges), alu));
    group.add(boltField(runnerStuds, dark));

    // Twin throttle bodies at the rear of the plenums, each with its own duct.
    const throttle = new THREE.Group();
    throttle.position.set(px, py, 0.315);
    group.add(throttle);
    const tb = zCylinder(0.051, 0.051, 0.060, alu, 30);
    throttle.add(tb);
    const tbRing = zCylinder(0.055, 0.055, 0.010, dark, 30);
    tbRing.position.z = 0.031;
    throttle.add(tbRing);
    const butterfly = zCylinder(0.046, 0.046, 0.002, dark, 28);
    butterfly.position.z = -0.026;
    throttle.add(butterfly);
    const motor = new THREE.Group();
    motor.position.set(inb * 0.052, 0.035, 0.012);
    throttle.add(motor);
    motor.add(new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.040, 18), m.plastic(0x1e2224, 0.36)));

    // Large corrugated intake hose from the throttle to the side airbox.
    const airbox = bankPoint(bank, inb * 0.33, 0.37, 0.49);
    const tbWorld = bankPoint(bank, px, py, 0.37);
    const hosePoints = [
      VEC(tbWorld.x, tbWorld.y, tbWorld.z),
      VEC(tbWorld.x + bank.side * 0.10, tbWorld.y + 0.01, 0.47),
      VEC(airbox.x, airbox.y, airbox.z),
    ];
    group.parent.add(makeHose(hosePoints, 0.038, rubber)); // root-space hose
    for (const t of [0.12, 0.88]) {
      const p = hosePoints[0].clone().lerp(hosePoints[2], t);
      const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.039, 0.0032, 6, 24), clampMat);
      clamp.position.copy(p);
      group.parent.add(clamp);
    }
    // Airbox with a ribbed lid, on the outer side of the bay.
    const box = new THREE.Group();
    box.position.set(airbox.x, airbox.y, airbox.z);
    e.root.add(box);
    addBox(box, plenumMat, [0.115, 0.115, 0.140], [0, 0, 0], 0.016);
    addBox(box, alu, [0.118, 0.008, 0.142], [0, 0.061, 0], 0.003);
    const boxRibs = [];
    for (let i = 0; i < 3; i += 1) {
      boxRibs.push({ geometry: roundedBox(0.10, 0.004, 0.010, 0.002, 2), position: [0, 0.067, -0.040 + i * 0.040] });
    }
    box.add(new THREE.Mesh(mergeShapes(boxRibs), plenumTop));

    // Direct-injection rail and six injectors, tucked under the plenum.
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.56, 14), alu);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(inb * 0.132, 0.305, 0);
    group.add(rail);
    const injGeos = [];
    for (const cyl of CYL_BY_BANK[bank.id]) {
      injGeos.push({ geometry: new THREE.CylinderGeometry(0.007, 0.007, 0.047, 12), position: [inb * 0.134, 0.284, cyl.z] });
    }
    group.add(new THREE.Mesh(mergeShapes(injGeos), dark));

    const labelTex = makeLabelTexture([bank.id === 'left' ? 'BMW  N73  6.0' : 'V12  48V'], {
      width: 512, height: 160, bg: '#262b2e', fg: '#d9dcd5', accent: '#3f668f', stripe: false, align: 'center',
    });
    const labelMat = new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.55, metalness: 0.05, envMapIntensity: 0.5 });
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.130, 0.040), labelMat);
    label.rotation.set(-Math.PI / 2, 0, Math.PI);
    label.position.set(px, py + 0.054, -0.15);
    group.add(label);
    shell.push(labelMat);

    const boltTransforms = [];
    for (const z of [-0.22, -0.10, 0.02, 0.14, 0.24]) {
      for (const x of [px - 0.040, px + 0.040]) boltTransforms.push({ position: VEC(x, py + 0.054, z) });
    }
    group.add(boltField(boltTransforms, dark));

    e.registry.add(`intake-${bank.id}`, {
      name: `Intake Plenum — ${bank.label}`,
      subtitle: 'MAGNESIUM SHELL · 6 RUNNERS',
      description:
        'One of two completely separate magnesium intake chambers, each with its own throttle valve, air cleaner, pressure sensor and resonance chamber. Six curved cast runners feed one bank.',
      specs: ['10.5 L chamber', 'Six tuned runners', 'Independent throttle', 'Resonance pipe'],
      group,
      explode: [bank.side * 0.24, 0.42, 0],
      shellMaterials: shell,
      anchor: [px, py, 0.02],
    });
  }

  // Black ribbed spine over the V valley, with the BMW badge between the two plenums.
  const bridge = new THREE.Group();
  e.root.add(bridge);
  addBox(bridge, plenumTop, [0.052, 0.024, 0.500], [0, 0.476, 0], 0.010);
  addBox(bridge, alu, [0.054, 0.004, 0.500], [0, 0.490, 0], 0.002);
  const bridgeBolts = [];
  for (const z of [-0.20, -0.10, 0, 0.10, 0.20]) {
    bridgeBolts.push({ position: VEC(0, 0.494, z) });
  }
  bridge.add(boltField(bridgeBolts, dark));
  e.registry.add('valley-cover', {
    name: 'Valley Cover',
    subtitle: 'BMW · TWIN-PLENUM SPINE',
    description:
      'Moulded centre cover spanning the V between the two separate intake chambers, carrying the engine badge and the breather outlet.',
    specs: ['Between two plenums', 'Badge plate', 'Breather port'],
    group: bridge,
    explode: [0, 0.50, 0],
    shellMaterials: [plenumTop, alu],
    anchor: [0, 0.48, 0],
  });

  // Resonance link between the two chambers (BMW training pp.6-9).
  const link = makeHose([
    VEC(-0.10, 0.44, 0.30), VEC(-0.05, 0.49, 0.34), VEC(0.05, 0.49, 0.34), VEC(0.10, 0.44, 0.30),
  ], 0.018, rubber);
  e.root.add(link);
}

export function buildExhaust(e) {
  const m = e.mats;
  const manifold = m.stainless(0xa9a397, true);
  const heat = m.standard(0x8f8d86, { roughness: 0.34, metalness: 1, envMapIntensity: 1.15 });
  const dark = m.darkSteel(0x54585a);
  const sensor = m.plastic(0x24282a, 0.4);

  for (const bank of BANKS) {
    const group = new THREE.Group();
    group.rotation.z = bank.rotZ;
    e.root.add(group);
    const outb = bank.outboard;
    const primaries = [];
    for (const cyl of CYL_BY_BANK[bank.id]) {
      primaries.push(new pipeGeometry([
        VEC(outb * 0.142, 0.269, cyl.z),
        VEC(outb * 0.176, 0.240, cyl.z),
        VEC(outb * 0.198, 0.164, cyl.z * 0.80 + 0.03),
        VEC(outb * 0.214, 0.083, 0.125),
      ], 0.017, 10, 34));
    }
    const merged = mergeShapes(primaries);
    group.add(new THREE.Mesh(merged, manifold));

    // Cast collector cone closes the six primaries into the catalyst inlet.
    const cone = zCylinder(0.049, 0.031, 0.072, manifold, 24);
    cone.position.set(outb * 0.216, 0.074, 0.160);
    group.add(cone);
    // Long outlet spool carries the exhaust rearward to the dyno extraction hose.
    const outletPipe = zCylinder(0.032, 0.032, 0.260, heat, 24);
    outletPipe.position.set(outb * 0.226, 0.060, 0.370);
    group.add(outletPipe);

    // Close-coupled catalyst, its heat shield and the O2 sensor boss.
    const cat = zCylinder(0.061, 0.054, 0.142, heat, 30);
    cat.position.set(outb * 0.222, 0.062, 0.215);
    group.add(cat);
    const bands = [];
    for (let i = 0; i < 5; i += 1) {
      bands.push({ geometry: new THREE.TorusGeometry(0.061 - i * 0.001, 0.0026, 6, 28), position: [outb * 0.222, 0.062, 0.157 + i * 0.029] });
    }
    group.add(new THREE.Mesh(mergeShapes(bands), dark));
    const oxy = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.030, 12), sensor);
    oxy.position.set(outb * 0.230, 0.110, 0.170);
    oxy.rotation.z = outb * 0.45;
    group.add(oxy);

    const outletLocal = bankPoint(bank, outb * 0.226, 0.060, 0.492);
    e.collectorLocal[bank.id] = outletLocal;
    const flange = zCylinder(0.050, 0.050, 0.010, dark, 24);
    flange.position.set(outb * 0.226, 0.060, 0.492);
    group.add(flange);

    e.registry.add(`exhaust-${bank.id}`, {
      name: `Exhaust Manifold — ${bank.label}`,
      subtitle: '6-INTO-1 · CLOSE-CAT',
      description:
        'Six equal-length primaries sweep into a cast collector with a close-coupled catalytic converter and shielded oxygen sensor, one assembly per bank. No central crossover.',
      specs: ['6-into-1 per bank', 'Close-coupled catalyst', 'Heat-stained stainless', 'O2 sensor'],
      group,
      explode: [bank.side * 0.30, -0.12, 0.06],
      shellMaterials: [manifold, heat, dark, sensor],
      anchor: [outb * 0.21, 0.10, 0.30],
    });
  }
}

function pulley(e, parent, x, y, z, radius, ratio, material, ribs = 4) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  const disc = zCylinder(radius, radius, 0.026, material, 28);
  g.add(disc);
  const grooves = [];
  for (let i = 0; i < ribs; i += 1) {
    grooves.push({ geometry: new THREE.TorusGeometry(radius - 0.004, 0.0016, 5, 26), position: [0, 0, -0.014 + i * 0.007] });
  }
  g.add(new THREE.Mesh(mergeShapes(grooves), e.mats.darkSteel(0x4b5053)));
  e.moving.accessoryPulleys.push({ group: g, ratio });
  return g;
}

export function buildFrontDrive(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const coverMat = m.castAluminum(0xaeb2b0);
  const machined = m.machinedAluminum(0xc5c7c2);
  const dark = m.darkSteel(0x5c6163);
  const pulleyMat = m.paint(0x343a3e, { roughness: 0.46, metalness: 0.35, clearcoat: 0.2 });
  const rubber = m.rubber(0x121416);
  const shell = [coverMat, machined, pulleyMat, rubber];

  const shape = new THREE.Shape();
  shape.moveTo(-0.165, -0.156);
  shape.lineTo(-0.178, -0.050);
  shape.quadraticCurveTo(-0.176, 0.106, -0.140, 0.196);
  shape.quadraticCurveTo(-0.124, 0.226, -0.087, 0.222);
  shape.lineTo(-0.038, 0.146);
  shape.quadraticCurveTo(0, 0.106, 0.038, 0.146);
  shape.lineTo(0.087, 0.222);
  shape.quadraticCurveTo(0.124, 0.226, 0.140, 0.196);
  shape.quadraticCurveTo(0.176, 0.106, 0.178, -0.050);
  shape.lineTo(0.165, -0.156);
  shape.quadraticCurveTo(0.145, -0.185, 0.090, -0.190);
  shape.lineTo(-0.090, -0.190);
  shape.quadraticCurveTo(-0.145, -0.185, -0.165, -0.156);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.034, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.004,
    bevelSegments: 2, curveSegments: 20, steps: 1,
  });
  geo.translate(0, 0, -0.319);
  addMesh(group, geo, coverMat);
  addBox(group, machined, [0.28, 0.012, 0.010], [0, -0.180, -0.338], 0.003);
  for (const s of [-1, 1]) {
    const rib = addBox(group, machined, [0.14, 0.011, 0.010], [s * 0.078, 0.174, -0.337], 0.003);
    rib.rotation.z = -s * 0.60;
    addBox(group, machined, [0.010, 0.17, 0.010], [s * 0.163, -0.045, -0.337], 0.003);
  }
  const coverBolts = [];
  const quat = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2);
  for (const x of [-0.156, 0.156]) for (const y of [-0.13, -0.06, 0.01, 0.08, 0.15]) {
    coverBolts.push({ position: V(x, y, -0.339), quaternion: quat });
  }
  group.add(boltField(coverBolts, m.darkSteel(0x929595)));

  // Six-rib main drive: water pump, alternator, deflector, PS pump, tensioner.
  const water = new THREE.Group();
  water.position.set(0.015, 0.170, -0.355);
  group.add(water);
  const waterBody = zCylinder(0.068, 0.068, 0.050, coverMat, 30);
  water.add(waterBody);
  for (let i = 0; i < 4; i += 1) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.066 - i * 0.004, 0.0022, 5, 28), machined);
    ring.position.z = 0.030 - i * 0.007;
    water.add(ring);
  }
  pulley(e, water, 0, 0, -0.047, 0.054, 1.16, pulleyMat, 6);

  const alternator = new THREE.Group();
  alternator.position.set(0.205, 0.055, -0.372);
  group.add(alternator);
  const altBody = zCylinder(0.052, 0.052, 0.108, m.castAluminum(0x7c8283), 28);
  alternator.add(altBody);
  const fins = [];
  for (let i = 0; i < 9; i += 1) fins.push({ geometry: new THREE.TorusGeometry(0.053, 0.0028, 5, 28), position: [0, 0, -0.048 + i * 0.011] });
  alternator.add(new THREE.Mesh(mergeShapes(fins), machined));
  addBox(alternator, dark, [0.11, 0.034, 0.14], [-0.045, -0.018, 0.020], 0.006);
  pulley(e, alternator, 0, 0, -0.062, 0.041, 2.7, pulleyMat, 6);

  const ps = new THREE.Group();
  ps.position.set(-0.205, 0.075, -0.365);
  group.add(ps);
  const psBody = zCylinder(0.046, 0.046, 0.085, coverMat, 26);
  ps.add(psBody);
  pulley(e, ps, 0, 0, -0.050, 0.038, 1.45, pulleyMat, 6);

  for (const [x, y] of [[0.128, -0.072], [-0.125, -0.108]]) {
    const body = new THREE.Group();
    body.position.set(x, y, -0.378);
    group.add(body);
    body.add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.030, 14), dark).rotateX(Math.PI / 2));
    pulley(e, body, 0, 0, -0.018, 0.032, 1.05, pulleyMat, 4);
    addBox(body, machined, [0.080, 0.022, 0.012], [0.030, 0.010, 0.006], 0.004);
  }

  // A/C compressor and its own tensioner on the 4-rib belt.
  const ac = new THREE.Group();
  ac.position.set(-0.180, -0.098, -0.403);
  group.add(ac);
  const acBody = zCylinder(0.050, 0.050, 0.098, m.castAluminum(0x8b9192), 28);
  ac.add(acBody);
  const acRibs = [];
  for (let i = 0; i < 6; i += 1) acRibs.push({ geometry: new THREE.TorusGeometry(0.051, 0.0025, 5, 26), position: [0, 0, -0.045 + i * 0.016] });
  ac.add(new THREE.Mesh(mergeShapes(acRibs), machined));
  pulley(e, ac, 0, 0, -0.058, 0.039, 2.2, pulleyMat, 4);
  pulley(e, group, -0.112, 0.020, -0.425, 0.030, 1.10, pulleyMat, 4);

  // Main 6-rib belt (red in the BMW workbook) and A/C 4-rib belt (blue).
  // Each belt is a merge of narrow ribbons so the multi-rib section reads up close.
  const mainControl = [
    V(0, -0.126, 0), V(0.10, -0.120, 0), V(0.205, -0.010, 0), V(0.205, 0.098, 0),
    V(0.128, 0.215, 0), V(0.015, 0.226, 0), V(-0.14, 0.165, 0), V(-0.205, 0.117, 0),
    V(-0.205, 0.033, 0), V(-0.125, -0.140, 0),
  ];
  const mainRibs = [];
  for (let i = 0; i < 6; i += 1) {
    mainRibs.push({
      geometry: beltFromPoints(mainControl, 0.0047, 0.006, 180, 0.4),
      position: [0, 0, (i - 2.5) * 0.0049],
    });
  }
  const main = new THREE.Mesh(mergeShapes(mainRibs), rubber);
  main.position.z = -0.427;
  main.castShadow = true;
  group.add(main);
  const acControl = [
    V(0.002, -0.107, 0), V(-0.09, -0.140, 0), V(-0.180, -0.140, 0),
    V(-0.219, -0.098, 0), V(-0.180, -0.057, 0), V(-0.112, 0.010, 0),
  ];
  const acBeltRibs = [];
  for (let i = 0; i < 4; i += 1) {
    acBeltRibs.push({
      geometry: beltFromPoints(acControl, 0.0045, 0.005, 140, 0.4),
      position: [0, 0, (i - 1.5) * 0.0047],
    });
  }
  const acMesh = new THREE.Mesh(mergeShapes(acBeltRibs), rubber);
  acMesh.position.z = -0.446;
  acMesh.castShadow = true;
  group.add(acMesh);

  e.registry.add('front-drive', {
    name: 'Two-Belt Accessory Drive',
    subtitle: '6-RIB MAIN · 4-RIB A/C',
    description:
      'Split front drive off the crank damper: the six-rib belt runs water pump, 180 A liquid-cooled alternator, deflection pulley, power steering pump and main tensioner; a separate four-rib belt runs the A/C compressor and its own tensioner.',
    specs: ['6-rib main belt', '4-rib A/C belt', '180 A alternator', 'Two tensioners'],
    group,
    explode: [0, 0.06, -0.38],
    shellMaterials: shell,
    anchor: [0, 0.16, -0.36],
  });
}

export function buildDetails(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);

  // Oil filter on the right flank, with a cast housing and hex drain.
  const filter = new THREE.Group();
  filter.position.set(0.155, -0.115, -0.19);
  filter.rotation.z = -Math.PI / 2;
  group.add(filter);
  const can = zCylinder(0.038, 0.038, 0.086, m.paint(0x25292b, { roughness: 0.48, metalness: 0.35 }), 24);
  filter.add(can);
  const base = zCylinder(0.039, 0.039, 0.010, m.machinedAluminum(0xa9adab), 22);
  base.position.z = 0.046;
  filter.add(base);

  // Coolant bridge, breather hoses and a ground strap.
  const hose = m.rubber(0x1c2023);
  group.add(makeHose([
    V(0.0, 0.212, -0.315), V(-0.070, 0.250, -0.360), V(-0.145, 0.230, -0.390),
  ], 0.013, hose));
  group.add(makeHose([
    V(0.125, -0.135, -0.320), V(0.205, -0.185, -0.372), V(0.255, -0.125, -0.390),
  ], 0.014, hose));
  group.add(makeHose([
    V(-0.140, -0.090, 0.210), V(-0.205, -0.155, 0.240), V(-0.270, -0.245, 0.210),
  ], 0.0055, m.standard(0x9d7441, { roughness: 0.48, metalness: 0.85 })));
  addMesh(group, new THREE.CylinderGeometry(0.023, 0.023, 0.048, 18), m.castAluminum(0xb0b5b4), [0, 0.205, -0.300], [Math.PI / 2, 0, 0]);
  for (const x of [-0.16, 0.16]) {
    addMesh(group, new THREE.CylinderGeometry(0.008, 0.008, 0.027, 12), m.plastic(0x30363a, 0.45), [x, 0.075, -0.335], [Math.PI / 2, 0, 0]);
  }

  e.registry.add('ancillaries', {
    name: 'Service Ancillaries',
    subtitle: 'FILTER · HOSES · SENSORS',
    description:
      'Oil filter housing, coolant bridge and return hoses, crankcase breather, ground strap and knock/coolant sensors. All are ghosted in cutaway so the crank train can be inspected.',
    specs: ['Spin-on oil filter', 'Coolant bridge', 'Breather line', 'Knock sensors'],
    group,
    explode: [0.10, -0.10, -0.12],
    shellMaterials: [],
    anchor: [0.15, -0.10, -0.30],
  });
}
