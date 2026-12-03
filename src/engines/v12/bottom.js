/** N73 crankcase, sump, forged crank, 12 pistons/rods and flywheel. */
import * as THREE from 'three';
import { DIM, CYLINDERS, CYL_BY_BANK, BANKS, THROWS } from './config.js';
import { boltField, gearGeometry } from '../../kit/geometry.js';
import { addMesh, addBox, mergeShapes, roundedBox, zCylinder, ringZ, UP } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

function caseProfile() {
  const s = new THREE.Shape();
  s.moveTo(-0.145, -0.138);
  s.quadraticCurveTo(-0.162, -0.062, -0.158, 0.028);
  s.lineTo(-0.142, 0.094);
  s.quadraticCurveTo(-0.138, 0.112, -0.116, 0.116);
  s.lineTo(0.116, 0.116);
  s.quadraticCurveTo(0.138, 0.112, 0.142, 0.094);
  s.lineTo(0.158, 0.028);
  s.quadraticCurveTo(0.162, -0.062, 0.145, -0.138);
  s.quadraticCurveTo(0.132, -0.164, 0.087, -0.164);
  s.lineTo(-0.087, -0.164);
  s.quadraticCurveTo(-0.132, -0.164, -0.145, -0.138);
  return s;
}

function bankProfile() {
  const s = new THREE.Shape();
  s.moveTo(-0.072, 0.026);
  s.quadraticCurveTo(-0.101, 0.062, -0.103, 0.118);
  s.lineTo(-0.103, 0.204);
  s.quadraticCurveTo(-0.101, 0.212, -0.091, 0.212);
  s.lineTo(0.091, 0.212);
  s.quadraticCurveTo(0.101, 0.212, 0.103, 0.204);
  s.lineTo(0.103, 0.118);
  s.quadraticCurveTo(0.101, 0.062, 0.072, 0.026);
  s.closePath();
  return s;
}

function webProfile() {
  const s = new THREE.Shape();
  s.moveTo(0.022, 0.040);
  s.lineTo(0.055, 0.032);
  s.quadraticCurveTo(0.065, 0.012, 0.060, -0.014);
  s.quadraticCurveTo(0.051, -0.035, 0.026, -0.040);
  s.lineTo(-0.026, -0.049);
  s.quadraticCurveTo(-0.061, -0.062, -0.092, -0.043);
  s.quadraticCurveTo(-0.105, -0.018, -0.092, 0.018);
  s.quadraticCurveTo(-0.072, 0.052, -0.028, 0.054);
  s.lineTo(0.0, 0.048);
  s.closePath();
  return s;
}

export function buildBlock(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  e.blockGroup = group;

  const blockMat = m.castAluminum(0xa8adad);
  const ribMat = m.castAluminum(0x8e9495);
  const machined = m.machinedAluminum(0xc4c7c2);
  const linerMat = m.liner();
  const plugMat = m.standard(0x666d70, { roughness: 0.42, metalness: 0.85 });
  const boltMat = m.darkSteel(0x7b8082);
  const shell = [blockMat, ribMat, machined, linerMat, plugMat];

  addMesh(group, new THREE.ExtrudeGeometry(caseProfile(), {
    depth: 0.606, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.006,
    bevelSegments: 2, curveSegments: 18, steps: 1,
  }).translate(0, 0, -0.303), blockMat);
  // The extrude above returns a geometry; addMesh needs it explicitly (helper accepts geometry).

  const bankGeom = new THREE.ExtrudeGeometry(bankProfile(), {
    depth: 0.606, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.006,
    bevelSegments: 2, curveSegments: 18, steps: 1,
  });
  bankGeom.translate(0, 0, -0.303);
  bankGeom.computeVertexNormals();

  const ribGeos = [];
  const linerGeos = [];
  const lipGeos = [];
  const studTransforms = [];
  const deckGeos = [];
  for (const bank of BANKS) {
    const bankRoot = new THREE.Group();
    bankRoot.rotation.z = bank.rotZ;
    group.add(bankRoot);
    e.bankBlockRoots[bank.id] = bankRoot;
    addMesh(bankRoot, bankGeom, blockMat);
    deckGeos.push({ geometry: roundedBox(0.205, 0.011, 0.600, 0.003, 2), position: [0, 0.211, 0] });

    for (const cyl of CYL_BY_BANK[bank.id]) {
      linerGeos.push({
        geometry: new THREE.CylinderGeometry(DIM.linerRadius, DIM.linerRadius, 0.143, 32, 1, true),
        position: [0, 0.143, cyl.z],
      });
      lipGeos.push({
        geometry: new THREE.TorusGeometry(DIM.linerRadius - 0.001, 0.0025, 6, 32),
        position: [0, 0.2165, cyl.z],
        rotation: [Math.PI / 2, 0, 0],
      });
      for (const x of [-0.084, 0.084]) {
        studTransforms.push({ position: V(x, 0.219, cyl.z) });
      }
    }
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 4; i += 1) {
        ribGeos.push({ geometry: roundedBox(0.011, 0.010, 0.552, 0.003, 2), position: [sign * 0.103, 0.075 + i * 0.034, 0] });
      }
    }
    for (const z of [-0.294, -0.196, -0.098, 0, 0.098, 0.196, 0.294]) {
      ribGeos.push({ geometry: roundedBox(0.022, 0.052, 0.036, 0.005, 2), position: [bank.side * -0.103, 0.06, z] });
    }
    // Core plugs on the outer flank.
    for (const z of [-0.245, -0.049, 0.147]) {
      const plug = zCylinder(0.016, 0.016, 0.010, plugMat, 18);
      plug.rotation.z = Math.PI / 2;
      plug.position.set(bank.outboard * 0.105, 0.132, z);
      bankRoot.add(plug);
    }
  }
  addMesh(group, mergeShapes(deckGeos), machined);
  const linerMesh = new THREE.Mesh(mergeShapes(linerGeos), linerMat);
  linerMesh.castShadow = false;
  linerMesh.receiveShadow = false;
  group.add(linerMesh);
  group.add(new THREE.Mesh(mergeShapes(lipGeos), machined));
  group.add(new THREE.Mesh(mergeShapes(ribGeos), ribMat));
  group.add(boltField(studTransforms, boltMat));

  // Seven mains / six throws: the caps are visible in cutaway.
  const capGeos = [];
  for (const z of DIM.mainZ) {
    capGeos.push({ geometry: roundedBox(0.098, 0.030, 0.041, 0.007, 2), position: [0, -0.053, z] });
  }
  group.add(new THREE.Mesh(mergeShapes(capGeos), machined));
  const capBolts = [];
  for (const z of DIM.mainZ) for (const x of [-0.038, 0.038]) {
    capBolts.push({
      position: V(x, -0.073, z),
      quaternion: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI),
    });
  }
  group.add(boltField(capBolts, boltMat));

  // Four dyno mounting arms: pads at x = +/-0.228, z = +/-0.08, y ~ -0.01.
  for (const side of [-1, 1]) {
    for (const z of [-0.08, 0.08]) {
      const mount = new THREE.Group();
      group.add(mount);
      addBox(mount, m.darkSteel(0x545b5e), [0.15, 0.042, 0.15], [side * 0.178, -0.012, z], 0.009);
      addBox(mount, m.darkSteel(0x474e51), [0.076, 0.096, 0.17], [side * 0.16, -0.015, z], 0.008);
      addBox(mount, m.darkSteel(0x666d70), [0.072, 0.018, 0.16], [side * 0.228, -0.012, z], 0.005);
      // Drop the rubber isolator onto the dyno puck (world y 0.958 = local -0.077).
      addBox(mount, m.darkSteel(0x5a6164), [0.062, 0.052, 0.10], [side * 0.228, -0.042, z], 0.007);
      const isolator = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.026, 20), m.rubber(0x191b1c));
      isolator.position.set(side * 0.228, -0.064, z);
      mount.add(isolator);
      const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.080, 12), m.chrome(0xa7aaa6));
      stud.position.set(side * 0.228, -0.062, z);
      mount.add(stud);
    }
  }

  // Lifting eyes and front/rear face bolts.
  const eyeGeos = [];
  for (const z of [-0.298, 0.298]) {
    eyeGeos.push({ geometry: new THREE.TorusGeometry(0.023, 0.0055, 8, 20, Math.PI), position: [0, 0.119, z] });
  }
  group.add(new THREE.Mesh(mergeShapes(eyeGeos), boltMat));
  const faceBolts = [];
  for (const z of [-0.307, 0.307]) for (const x of [-0.125, -0.062, 0.062, 0.125]) {
    faceBolts.push({
      position: V(x, 0.102, z),
      quaternion: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), z < 0 ? -Math.PI / 2 : Math.PI / 2),
    });
  }
  group.add(boltField(faceBolts, boltMat));

  e.registry.add('block', {
    name: 'Alusil Crankcase',
    subtitle: 'OPEN-DECK · 60° V12',
    description:
      'One-piece open-deck aluminium-silicon crankcase with etched 89 mm bores, seven main bulkheads and a 60 degree bank split. Bronze liners and bank-specific pistons are exposed in cutaway.',
    specs: ['5,972 cc', '89 × 80 mm', '98 mm bore pitch', '60° bank angle', '7 main bearings'],
    group,
    explode: [0, 0, 0],
    shellMaterials: shell,
    anchor: [0, 0.02, 0.02],
  });
}

export function buildPan(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const panMat = m.castAluminum(0x9ba1a1);
  const railMat = m.machinedAluminum(0xa8abaa);
  const ribMat = m.castAluminum(0x888e8e);
  const boltMat = m.darkSteel(0x818687);

  const shape = new THREE.Shape();
  shape.moveTo(-0.146, 0);
  shape.lineTo(-0.144, -0.016);
  shape.lineTo(-0.122, -0.092);
  shape.quadraticCurveTo(-0.098, -0.120, -0.052, -0.126);
  shape.lineTo(0.052, -0.126);
  shape.quadraticCurveTo(0.098, -0.120, 0.122, -0.092);
  shape.lineTo(0.144, -0.016);
  shape.lineTo(0.146, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.600, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.006,
    bevelSegments: 2, curveSegments: 16, steps: 1,
  });
  geo.translate(0, 0, -0.300);
  addMesh(group, geo, panMat, [0, -0.164, 0]);
  addBox(group, railMat, [0.298, 0.013, 0.606], [0, -0.164, 0], 0.004);
  const ribs = [];
  for (const x of [-0.09, -0.045, 0, 0.045, 0.09]) {
    ribs.push({ geometry: roundedBox(0.008, 0.054, 0.48, 0.002, 2), position: [x, -0.211, 0] });
  }
  group.add(new THREE.Mesh(mergeShapes(ribs), ribMat));
  const drain = zCylinder(0.014, 0.014, 0.016, m.darkSteel(0x726b5d), 6);
  drain.rotation.x = Math.PI / 2;
  drain.position.set(-0.07, -0.286, 0.16);
  group.add(drain);
  const bolts = [];
  for (const z of [-0.29, 0.29]) for (const x of [-0.13, -0.065, 0.065, 0.13]) {
    bolts.push({
      position: V(x, -0.157, z),
      quaternion: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), z < 0 ? -Math.PI / 2 : Math.PI / 2),
    });
  }
  group.add(boltField(bolts, boltMat));

  e.registry.add('oil-pan', {
    name: 'Oil Sump',
    subtitle: 'CAST ALUMINIUM · 8.5 L',
    description:
      'Deep cast sump with internal baffles, windage ribs and a magnetic drain plug. 8.5 litres including the filter, per BMW service information.',
    specs: ['8.5 L oil capacity', 'Baffled windage tray', 'Magnetic drain plug'],
    group,
    explode: [0, -0.32, 0],
    shellMaterials: [panMat, railMat, ribMat],
    anchor: [0, -0.20, 0.06],
  });
}

export function buildCrank(e) {
  const m = e.mats;
  const part = new THREE.Group();
  e.root.add(part);
  const rotor = new THREE.Group();
  part.add(rotor);
  e.crankRotor = rotor;

  const steel = m.forgedSteel(0x81878b);
  const polished = m.machinedAluminum(0xc4c6c1);
  const dark = m.darkSteel(0x585e62);
  const shell = [];

  const shaft = zCylinder(0.032, 0.032, 0.646, steel, 30);
  shaft.position.z = 0;
  rotor.add(shaft);
  shell.push(steel, polished, dark);

  for (const z of DIM.mainZ) {
    const main = zCylinder(DIM.mainJournal, DIM.mainJournal, 0.037, polished, 32);
    main.position.z = z;
    rotor.add(main);
  }

  const webGeo = new THREE.ExtrudeGeometry(webProfile(), {
    depth: 0.018, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.0025,
    bevelSegments: 2, curveSegments: 14, steps: 1,
  });
  webGeo.translate(0, 0, -0.009);
  webGeo.computeVertexNormals();

  for (let i = 0; i < 6; i += 1) {
    const throwGroup = new THREE.Group();
    throwGroup.position.z = DIM.cylZ[i];
    throwGroup.rotation.z = THROWS[i];
    rotor.add(throwGroup);
    const pin = zCylinder(0.0265, 0.0265, 0.082, polished, 28);
    pin.position.x = DIM.crankR;
    throwGroup.add(pin);
    for (const side of [-1, 1]) {
      const web = new THREE.Mesh(webGeo, dark);
      web.position.z = side * 0.045;
      web.castShadow = true;
      throwGroup.add(web);
      const pinBoss = zCylinder(0.031, 0.031, 0.019, steel, 26);
      pinBoss.position.set(DIM.crankR, 0, side * 0.045);
      throwGroup.add(pinBoss);
    }
  }

  const flange = zCylinder(0.066, 0.062, 0.020, steel, 32);
  flange.position.z = 0.314;
  rotor.add(flange);
  const snout = zCylinder(0.030, 0.030, 0.120, polished, 26);
  snout.position.z = -0.350;
  rotor.add(snout);

  // Front two-track damper: 6-rib main belt + 4-rib A/C belt.
  const damper = zCylinder(0.078, 0.078, 0.031, dark, 40);
  damper.position.z = -0.365;
  rotor.add(damper);
  for (const [z, r] of [[-0.381, 0.073], [-0.365, 0.073], [-0.349, 0.061]]) {
    const groove = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0024, 6, 36), polished);
    groove.position.z = z;
    rotor.add(groove);
  }
  const hubBolts = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    hubBolts.push({
      position: V(Math.cos(a) * 0.046, Math.sin(a) * 0.046, -0.384),
      quaternion: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2),
    });
  }
  rotor.add(boltField(hubBolts, m.darkSteel(0x9b9e9d)));

  e.registry.add('crankshaft', {
    name: 'Forged Crankshaft',
    subtitle: '6 THROWS · 12 COUNTERWEIGHTS',
    description:
      'Forged steel crank with six shared pins, twelve counterweights (two per throw) and seven mains, number seven taking thrust. Throw phases are derived from the published firing order.',
    specs: ['80 mm stroke', '70 mm main journals', '54 mm big ends', '7 mains / 12 counterweights'],
    group: part,
    explode: [0, 0, 0],
    shellMaterials: shell,
    anchor: [0.09, 0.07, 0.1],
  });
}

export function buildPistons(e) {
  const m = e.mats;
  const part = new THREE.Group();
  e.root.add(part);

  const pistonMat = m.machinedAluminum(0xb8bcb9);
  const crownMat = m.standard(0x555a5c, { roughness: 0.65, metalness: 0.7 });
  const ringMat = m.darkSteel(0x414648);
  const pinMat = m.chrome(0xc5c7c3);
  const rodMat = m.forgedSteel(0x92979a);
  const rodDark = m.darkSteel(0x656b6d);
  const boltMat = m.darkSteel(0x9fa3a2);

  const pistonProfile = [
    new THREE.Vector2(0, -0.031),
    new THREE.Vector2(0.036, -0.031),
    new THREE.Vector2(DIM.pistonRadius - 0.001, -0.025),
    new THREE.Vector2(DIM.pistonRadius, 0.019),
    new THREE.Vector2(DIM.pistonRadius - 0.002, DIM.compHeight - 0.001),
    new THREE.Vector2(0, DIM.compHeight - 0.001),
  ];
  const pistonGeo = new THREE.LatheGeometry(pistonProfile, 36);
  const crownGeo = new THREE.CylinderGeometry(DIM.pistonRadius - 0.003, DIM.pistonRadius - 0.001, 0.002, 36);
  const reliefGeo = new THREE.CylinderGeometry(0.0115, 0.0115, 0.0018, 18);
  const ringGeo = new THREE.TorusGeometry(DIM.pistonRadius - 0.0004, 0.0013, 6, 36);
  const wristGeo = new THREE.CylinderGeometry(0.0115, 0.0115, 0.070, 18);
  wristGeo.rotateX(Math.PI / 2);

  const beam = new THREE.Shape();
  beam.moveTo(-0.014, 0.025);
  beam.quadraticCurveTo(-0.018, 0.072, -0.010, DIM.rod - 0.004);
  beam.lineTo(0.010, DIM.rod - 0.004);
  beam.quadraticCurveTo(0.018, 0.072, 0.014, 0.025);
  beam.closePath();
  const beamGeo = new THREE.ExtrudeGeometry(beam, {
    depth: 0.017, bevelEnabled: true, bevelThickness: 0.0025, bevelSize: 0.002,
    bevelSegments: 2, curveSegments: 10, steps: 1,
  });
  beamGeo.translate(0, 0, -0.0085);
  beamGeo.computeVertexNormals();

  for (const cyl of CYLINDERS) {
    const piston = new THREE.Group();
    piston.rotation.z = cyl.rotZ;
    part.add(piston);
    const body = new THREE.Mesh(pistonGeo, pistonMat);
    body.castShadow = true;
    piston.add(body);
    const crown = new THREE.Mesh(crownGeo, crownMat);
    crown.position.y = DIM.compHeight;
    piston.add(crown);
    for (const x of [-0.020, 0.020]) {
      const relief = new THREE.Mesh(reliefGeo, crownMat);
      relief.position.set(x, DIM.compHeight + 0.0012, 0);
      piston.add(relief);
    }
    for (const y of [0.017, 0.023, 0.029]) {
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      piston.add(ring);
    }
    const pin = new THREE.Mesh(wristGeo, pinMat);
    piston.add(pin);
    e.moving.pistons.push({ group: piston, cylinder: cyl });

    const rod = new THREE.Group();
    part.add(rod);
    const bigEnd = ringZ(0.0315, DIM.bigEnd, 0.026, rodMat);
    rod.add(bigEnd);
    const smallEnd = ringZ(0.0165, 0.0118, 0.023, rodMat);
    smallEnd.position.y = DIM.rod;
    rod.add(smallEnd);
    const rodBeam = new THREE.Mesh(beamGeo, rodMat);
    rodBeam.castShadow = true;
    rod.add(rodBeam);
    const capBolts = [];
    for (const x of [-0.020, 0.020]) {
      capBolts.push({
        position: V(x, -0.026, 0),
        quaternion: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI),
      });
    }
    rod.add(boltField(capBolts, boltMat));
    e.moving.rods.push({ group: rod, cylinder: cyl });
  }

  e.registry.add('pistons', {
    name: 'Pistons & Connecting Rods',
    subtitle: '12 IRON-COATED · CRACKED RODS',
    description:
      'Twelve bank-specific domed alloy pistons with valve reliefs and offset wrist pins, joined to the six shared throws by forged rods with 30 degree split big ends. The 135 mm centre-to-centre rod length is aftermarket-only, not a BMW published figure.',
    specs: ['89 mm pistons', '12 × 4-valve reliefs', '135 mm rods (aftermarket)', '30° big-end split'],
    group: part,
    explode: [0, 0, 0],
    shellMaterials: [],
    anchor: [0, 0.22, 0.05],
  });
}

export function buildFlywheel(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const rotor = new THREE.Group();
  group.add(rotor);
  e.flywheelRotor = rotor;

  const steel = m.forgedSteel(0x8f9396);
  const machined = m.machinedAluminum(0xc2c3bd);
  const dark = m.darkSteel(0x565b5e);
  const face = zCylinder(DIM.flywheelRadius, DIM.flywheelRadius, 0.024, steel, 52);
  face.position.z = 0.327;
  rotor.add(face);
  const friction = zCylinder(0.142, 0.142, 0.004, machined, 48);
  friction.position.z = 0.341;
  rotor.add(friction);
  const ring = new THREE.Mesh(gearGeometry(0.158, 0.020, 108, 0.0055), dark);
  ring.position.z = 0.327;
  ring.castShadow = true;
  rotor.add(ring);
  const hub = zCylinder(0.049, 0.049, 0.038, dark, 28);
  hub.position.z = 0.315;
  rotor.add(hub);
  const bolts = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    bolts.push({
      position: V(Math.cos(a) * 0.064, Math.sin(a) * 0.064, 0.345),
      quaternion: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2),
    });
  }
  rotor.add(boltField(bolts, m.darkSteel(0xa2a5a3)));
  addMesh(rotor, roundedBox(0.0035, 0.024, 0.002, 0.001, 1), m.chrome(0xbfc1bc), [0, 0.143, 0.347]);

  e.registry.add('flywheel', {
    name: 'Laminated Flywheel',
    subtitle: '320 MM · 108-TOOTH',
    description:
      'Lightweight laminated dual-mass flywheel. Its ring gear doubles as the crank position and misfire-monitoring wheel; an axial torsional damper is integral.',
    specs: ['320 mm diameter', '108-tooth incremental wheel', 'Crank position sensor target'],
    group,
    explode: [0, 0, 0.30],
    shellMaterials: [],
    anchor: [0, 0.12, 0.33],
  });
}
