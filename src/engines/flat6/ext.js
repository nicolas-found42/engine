import * as THREE from 'three';
import {
  addMesh, roundedBox, extrudeCentered, boltField, ringGeometry, pipeGeometry,
} from '../../kit/geometry.js';
import { makeLabelTexture } from '../../kit/materials.js';
import { DIM, CYL } from './config.js';
import { DEG, TAU, V, xf, merge, zCyl, circlesHull, loopBand } from './util.js';

const UPV = V(0, 1, 0);
const UPQ = (ang) => new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), ang);

/** Curved aluminium impeller: 12 scimitar vanes, Ø279 mm, in a ribbed dark shroud. */
export function buildFan(e) {
  const m = e.mats;
  const group = new THREE.Group();
  group.position.set(0, DIM.fanY, DIM.fanZ);
  e.root.add(group);
  const inner = new THREE.Group();
  group.add(inner);
  const alu = m.machinedAluminum(0xc2c6c4);
  const hubMat = m.forgedSteel(0x8f9496);
  const dark = m.plastic(0x1b1d1f, 0.58);
  const rubber = m.rubber(0x141516);
  const bolt = m.forgedSteel(0xa8acad);

  // One swept vane profile; 12 copies around the hub.
  const R0 = 0.038;
  const R1 = DIM.fanDiameter / 2 - 0.004;
  const vane = new THREE.Shape();
  const n = 16;
  const edgeA = [];
  const edgeB = [];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    const r = R0 + (R1 - R0) * t;
    const sweep = -0.78 * t ** 1.25;
    edgeA.push([Math.cos(sweep) * r, Math.sin(sweep) * r]);
    edgeB.push([Math.cos(sweep + 0.46 - 0.10 * t) * r, Math.sin(sweep + 0.46 - 0.10 * t) * r]);
  }
  [...edgeA, ...edgeB.reverse()].forEach(([x, y], i) => (i === 0 ? vane.moveTo(x, y) : vane.lineTo(x, y)));
  vane.closePath();
  const vaneGeo = extrudeCentered(vane, 0.005, 0.0006, 1, 8);
  const blades = [];
  for (let i = 0; i < DIM.fanVanes; i += 1) {
    const g = vaneGeo.clone();
    g.rotateZ((i / DIM.fanVanes) * TAU);
    blades.push(g);
  }
  const rotor = new THREE.Group();
  inner.add(rotor);
  e.fanRotor = rotor;
  rotor.add(new THREE.Mesh(merge(blades), alu));
  const hub = new THREE.Mesh(zCyl(0.031, 0.031, 0.026, 32), hubMat);
  hub.castShadow = true;
  rotor.add(hub);
  const nut = new THREE.Mesh(zCyl(0.017, 0.017, 0.012, 6), hubMat);
  nut.position.z = -0.019;
  rotor.add(nut);
  // Fan pulley: 45 mm = 72 mm crank / 1.6, with the V-belt in its groove.
  const pulley = new THREE.Mesh(zCyl(0.045, 0.045, 0.014, 36), m.darkSteel(0x4a4f52));
  pulley.position.z = 0.021;
  pulley.castShadow = true;
  rotor.add(pulley);
  rotor.add(new THREE.Mesh(zCyl(0.026, 0.026, 0.018, 28), hubMat));

  // Shroud: a deep ring, not a solid disc, so all 12 vanes remain visible.
  const sh = new THREE.Shape();
  sh.absarc(0, 0, 0.164, 0, TAU, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.145, 0, TAU, true);
  sh.holes.push(hole);
  const shroudGeo = extrudeCentered(sh, 0.082, 0.003, 2, 48);
  addMesh(group, shroudGeo, dark, [0, 0, -0.006]);
  // External stiffeners sit OUTSIDE the ring; putting them at blade radius
  // makes them read as a second, dark set of vanes across the fan face.
  const ribs = [];
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * TAU;
    ribs.push(xf(roundedBox(0.009, 0.014, 0.074, 0.002, 1), {
      p: [Math.cos(a) * 0.170, Math.sin(a) * 0.170, -0.006], r: [0, 0, a],
    }));
  }
  addMesh(group, merge(ribs), dark, [0, 0, 0]);
  const tabs = [];
  const tabBolts = [];
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * TAU + 0.35;
    const x = Math.cos(a) * 0.173;
    const y = Math.sin(a) * 0.173;
    tabs.push(xf(roundedBox(0.026, 0.018, 0.01, 0.003, 2), { p: [x, y, -0.04], r: [0, 0, a] }));
    tabBolts.push({ position: V(x, y, -0.047), quaternion: UPQ(-Math.PI / 2), scale: 1.1 });
  }
  addMesh(group, merge(tabs), dark, [0, 0, 0]);
  group.add(boltField(tabBolts, bolt));

  // Two brackets tie the shroud back to the front case face so the fan is not floating.
  const struts = [];
  const strut = (a, b) => {
    const dir = b.clone().sub(a);
    const g = new THREE.CylinderGeometry(0.008, 0.008, dir.length(), 12);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UPV, dir.clone().normalize()));
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    struts.push(g);
  };
  strut(V(0, -0.164, 0), V(0, -0.222, 0.10));
  strut(V(0.12, -0.11, 0), V(0.085, -0.125, 0.10));
  strut(V(-0.12, -0.11, 0), V(-0.085, -0.125, 0.10));
  addMesh(group, merge(struts), dark, [0, 0, 0]);

  // Separate fan V-belt (crank pulley <-> fan pulley), ratio locked by radii.
  const beltOutline = circlesHull([
    { x: 0, y: -DIM.fanY, r: DIM.crankPulleyR + 0.003 },
    { x: 0, y: 0, r: 0.045 + 0.003 },
  ], 40);
  const belt = new THREE.Mesh(
    loopBand(beltOutline, 0.012, 0.0032, (shape, w) => extrudeCentered(shape, w, 0.0004, 1, 4)),
    rubber,
  );
  belt.position.z = DIM.fanZ + 0.023;
  belt.castShadow = true;
  e.root.add(belt);
  // Idler on the fan belt gives the loop a visible tensioning point.
  const fidler = new THREE.Mesh(zCyl(0.021, 0.021, 0.012, 24), m.forgedSteel(0xa8acad));
  fidler.position.set(0.055, 0.075, DIM.fanZ + 0.023);
  e.root.add(fidler);

  e.registry.add('cooling-fan', {
    name: 'Cooling Fan & Shroud',
    subtitle: '12 VANES · Ø279 MM · 1.6 × CRANK',
    description:
      'Rear-mounted axial fan in a ribbed moulded shroud. Twelve curved aluminium vanes on a 279 mm rotor push air through the tin and over the finned barrels; a dedicated V-belt drives it at 1.6 times crank speed, independently of the alternator belt.',
    specs: ['12 curved vanes · Ø 279 mm', 'Fan:crank = 1.6 : 1', '1,010 L/s @ 6,100 rpm', 'Separate alternator belt'],
    group,
    explode: [0, 0, -0.34],
    shellMaterials: [dark, rubber],
    anchor: [0, 0.10, -0.03],
  });
  return group;
}

/** Crank pulley, alternator and separate accessory belt with a tensioner. */
export function buildAccessories(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const steel = m.forgedSteel(0x9da2a4);
  const dark = m.darkSteel(0x3f4447);
  const rubber = m.rubber(0x141516);
  const bolt = m.forgedSteel(0xa7abac);
  const alu = m.castAluminum(0xa9acaa);

  // Crank pulley, coaxial with the snout, keyed to crank speed.
  const cp = new THREE.Group();
  cp.position.set(0, 0, -0.279);
  group.add(cp);
  e.crankPulley = cp;
  cp.add(new THREE.Mesh(zCyl(DIM.crankPulleyR, DIM.crankPulleyR, 0.016, 48), dark));
  const cpRib = [];
  for (let i = 0; i < 2; i += 1) {
    cpRib.push(xf(ringGeometry(0.072, 0.064, 0.003, 0.0005), { p: [0, 0, -0.005 + i * 0.010] }));
  }
  cp.add(new THREE.Mesh(merge(cpRib), steel));
  cp.add(new THREE.Mesh(zCyl(0.026, 0.026, 0.024, 24), steel));

  // Alternator: finned body with its own small pulley on the second belt.
  const ag = new THREE.Group();
  ag.position.set(DIM.alternatorX, DIM.alternatorY, -0.25);
  group.add(ag);
  const ar = new THREE.Group();
  ag.add(ar);
  e.alternatorRotor = ar;
  ar.add(new THREE.Mesh(zCyl(0.041, 0.041, 0.104, 36), alu));
  const fins = [];
  for (let i = 0; i < 16; i += 1) {
    fins.push(xf(roundedBox(0.004, 0.084, 0.094, 0.001, 1), {
      p: [Math.cos((i / 16) * TAU) * 0.043, Math.sin((i / 16) * TAU) * 0.043, 0], r: [0, 0, (i / 16) * TAU],
    }));
  }
  ar.add(new THREE.Mesh(merge(fins), alu));
  const ap = new THREE.Mesh(zCyl(DIM.alternatorPulleyR, DIM.alternatorPulleyR, 0.012, 32), dark);
  ap.position.z = -0.062;
  ar.add(ap);
  ar.add(new THREE.Mesh(zCyl(0.013, 0.013, 0.018, 20), steel));
  // Mounting bracket back to the crankcase.
  const brk = [];
  brk.push(xf(roundedBox(0.085, 0.012, 0.02, 0.003, 2), { p: [0.082, 0.096, -0.232], r: [0, 0, 0.55] }));
  brk.push(xf(roundedBox(0.012, 0.05, 0.02, 0.003, 2), { p: [0.12, 0.11, -0.232] }));
  addMesh(group, merge(brk), alu, [0, 0, 0]);
  group.add(boltField([
    { position: V(0.125, 0.118, -0.245), scale: 1.2 },
    { position: V(0.09, 0.096, -0.245), scale: 1.2 },
  ], bolt));

  // Alternator belt: crank pulley -> alternator, around a small idler.
  const altOutline = circlesHull([
    { x: 0, y: 0, r: DIM.crankPulleyR + 0.003 },
    { x: DIM.alternatorX, y: DIM.alternatorY, r: DIM.alternatorPulleyR + 0.003 },
  ], 40);
  const belt2 = new THREE.Mesh(
    loopBand(altOutline, 0.011, 0.003, (shape, w) => extrudeCentered(shape, w, 0.0004, 1, 4)),
    rubber,
  );
  belt2.position.z = -0.31;
  belt2.castShadow = true;
  group.add(belt2);
  const idler = new THREE.Mesh(zCyl(0.019, 0.019, 0.012, 24), steel);
  idler.position.set(0.088, 0.175, -0.316);
  group.add(idler);
  addMesh(group, roundedBox(0.01, 0.04, 0.012, 0.002, 1), alu, [0.064, 0.16, -0.31]);

  e.registry.add('accessory-drive', {
    name: 'Accessory Drive',
    subtitle: 'TWO SEPARATE V-BELTS',
    description:
      'Crank pulley with two independent V-belts: the inner belt turns the fan at 1.6× crank; the outer belt drives the finned aluminium alternator through an idler. Separate belts mean fan speed is not tied to alternator load.',
    specs: ['72 mm crank pulley', '45 mm fan pulley', '38 mm alternator pulley', 'Steel idler/tensioner'],
    group,
    explode: [0, 0, -0.22],
    shellMaterials: [dark, rubber],
    anchor: [0.08, 0.08, -0.28],
  });
}

/** Black plastic plenum + curved runners per bank, and a ribbed airbox. */
export function buildIntake(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const plastic = m.plastic(0x1a1c1d, 0.62);
  const plastic2 = m.plastic(0x242628, 0.58);
  const rubber = m.rubber(0x151719);
  const clamp = m.chrome(0xb3b6b2);
  const brass = m.standard(0xb58f3e, { roughness: 0.4, metalness: 0.85, envMapIntensity: 1.0 });

  for (const sign of [-1, 1]) {
    // Moulded plenum with a ribbed/lattice top, as in the 993 photos.
    addMesh(group, roundedBox(0.046, 0.050, 0.312, 0.012, 3), plastic, [sign * 0.213, 0.126, 0]);
    const ribs = [];
    for (let i = 0; i < 7; i += 1) {
      ribs.push(xf(roundedBox(0.043, 0.009, 0.008, 0.002, 1), { p: [sign * 0.213, 0.153, -0.135 + i * 0.045] }));
    }
    addMesh(group, merge(ribs), plastic2, [0, 0, 0]);
    // Three curved runners per bank, with rubber couplers and band clamps.
    const runners = [];
    const couplers = [];
    const clamps = [];
    for (const c of CYL.filter((cc) => cc.sign === sign)) {
      const pts = [
        V(sign * 0.212, 0.096, c.z),
        V(sign * 0.235, 0.080, c.z),
        V(sign * 0.260, 0.055, c.z),
        V(sign * 0.264, 0.031, c.z),
      ];
      runners.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 34, 0.016, 14, false));
      // Moulded rubber coupler grips the head port; the clamp sits over it.
      couplers.push(xf(zCyl(0.020, 0.020, 0.013, 20), {
        p: [sign * 0.261, 0.033, c.z], r: [0, Math.PI / 2, 0],
      }));
      clamps.push(xf(new THREE.TorusGeometry(0.0205, 0.0022, 6, 18), {
        p: [sign * 0.264, 0.034, c.z], r: [Math.PI / 2, 0, 0],
      }));
      // intake flange bolts at the head port
      for (const dy of [-0.021, 0.021]) {
        clamps.push(xf(zCyl(0.0038, 0.0038, 0.006, 8), {
          p: [sign * 0.265, 0.031, c.z + dy], r: [0, Math.PI / 2, 0],
        }));
      }
    }
    addMesh(group, merge(runners), plastic, [0, 0, 0]);
    addMesh(group, merge(couplers), rubber, [0, 0, 0]);
    addMesh(group, merge(clamps), clamp, [0, 0, 0]);

    // Big rubber boot from the central airbox to this bank's plenum.
    const bootPts = [
      V(sign * 0.072, 0.19, -0.05),
      V(sign * 0.125, 0.178, -0.04),
      V(sign * 0.178, 0.145, -0.02),
      V(sign * 0.211, 0.124, 0),
    ];
    const boot = new THREE.Mesh(pipeGeometry(bootPts, 0.025, 14, 48), rubber);
    boot.castShadow = true;
    group.add(boot);
    for (const p of [bootPts[0], bootPts[3]]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.003, 6, 20), clamp);
      ring.position.copy(p);
      ring.rotation.set(Math.PI / 2, 0, 0);
      group.add(ring);
    }
  }

  // Airbox: matte ribbed plastic with two oval inlet mouths and a spec plate.
  addMesh(group, roundedBox(0.132, 0.074, 0.140, 0.016, 3), plastic, [0, 0.196, -0.05]);
  const lid = [];
  for (let i = 0; i < 7; i += 1) {
    lid.push(xf(roundedBox(0.112, 0.006, 0.006, 0.002, 1), { p: [0, 0.236, -0.106 + i * 0.019] }));
  }
  addMesh(group, merge(lid), plastic2, [0, 0, 0]);
  for (const z of [-0.078, -0.018]) {
    addMesh(group, xf(zCyl(0.023, 0.023, 0.014, 28), { p: [0.082, 0.196, z], r: [0, Math.PI / 2, 0] }), rubber, [0, 0, 0]);
  }
  const tex = makeLabelTexture(['PORSCHE', '3.6 AIR-COOLED', 'M64 / SOHC'], {
    width: 512, height: 256, bg: '#161819', fg: '#e4e0d2', accent: '#b23a24', stripe: true,
  });
  const labelMat = m.standard(0xffffff, { roughness: 0.5, metalness: 0.1, map: tex });
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.040), labelMat);
  label.rotation.x = -Math.PI / 2;
  label.position.set(0, 0.2385, -0.048);
  group.add(label);
  group.add(boltField([-1, 1].flatMap((sx) => [-1, 1].map((sz) => ({
    position: V(sx * 0.05, 0.2385, -0.05 + sz * 0.045), scale: 0.9,
  }))), brass));

  e.registry.add('intake', {
    name: 'Intake & Airbox',
    subtitle: 'BLACK PLASTIC · 2 × 3 RUNNERS',
    description:
      'The 993 intake is black moulded plastic composite, not magnesium: a ribbed plenum over each bank feeding three curved runners, joined by rubber boots to a ribbed airbox. The VarioRam variant adds aluminium upper pipes, which this pre-Vario 3.6 does not have.',
    specs: ['Black plastic composite', '3 runners per bank', 'Ribbed airbox + boots', 'Single throttle body'],
    group,
    explode: [0, 0.34, 0],
    shellMaterials: [plastic, plastic2, rubber, labelMat],
    anchor: [0, 0.15, 0],
  });
}

/** Three-into-one headers per bank, two collectors and the dyno outlet hose. */
export function buildExhaust(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const steel = m.stainless(0xa8a294, true);
  const heat = m.standard(0x8b816f, { roughness: 0.62, metalness: 0.68, envMapIntensity: 0.75 });
  const dark = m.darkSteel(0x5b6062);
  const bolt = m.darkSteel(0x8e9294);

  for (const sign of [-1, 1]) {
    const primaries = [];
    for (const c of CYL.filter((cc) => cc.sign === sign)) {
      const pts = [
        V(sign * 0.266, -0.030, c.z),
        V(sign * 0.294, -0.050, c.z),
        V(sign * 0.273, -0.100, c.z + 0.012),
        V(sign * 0.205, -0.145, c.z + 0.03),
        V(sign * 0.135, -0.166, 0.09),
      ];
      primaries.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 48, 0.0155, 12, false));
      // exhaust port flange with three studs
      primaries.push(xf(zCyl(0.026, 0.026, 0.006, 20), { p: [sign * 0.267, -0.031, c.z], r: [0, Math.PI / 2, 0] }));
    }
    addMesh(group, merge(primaries), steel, [0, 0, 0]);
    // Collector can and flange.
    addMesh(group, xf(zCyl(0.028, 0.028, 0.09, 28), { p: [sign * 0.128, -0.168, 0.125], r: [Math.PI / 2, 0, 0] }), steel, [0, 0, 0]);
    for (const z of [0.083, 0.167]) {
      addMesh(group, xf(new THREE.TorusGeometry(0.029, 0.0035, 6, 20), { p: [sign * 0.128, -0.168, z] }), dark, [0, 0, 0]);
    }
    // Stamped heat shield above the primaries (tan, heat stained, thin).
    addMesh(group, roundedBox(0.006, 0.078, 0.29, 0.002, 2), heat, [sign * 0.288, -0.088, 0]);
    group.add(boltField([
      V(sign * 0.293, -0.05, -0.11), V(sign * 0.293, -0.125, -0.11),
      V(sign * 0.293, -0.05, 0.11), V(sign * 0.293, -0.125, 0.11),
    ].map((p) => ({ position: p, scale: 0.85 })), bolt));
  }

  // Y-collector and the hose that reaches the dyno plenum at world (-0.16, 0.47, 1.02).
  const yPts = [
    V(0.128, -0.168, 0.165),
    V(0.070, -0.185, 0.215),
    V(-0.128, -0.168, 0.165),
    V(0, -0.205, 0.255),
  ];
  const mergePipe = new THREE.Mesh(pipeGeometry(yPts, 0.026, 12, 40), steel);
  mergePipe.castShadow = true;
  group.add(mergePipe);
  const outletPts = [
    V(0, -0.205, 0.255),
    V(-0.020, -0.275, 0.42),
    V(-0.060, -0.390, 0.66),
    V(-0.130, -0.500, 0.88),
    V(-0.160, -0.565, 1.02),
  ];
  const outlet = new THREE.Mesh(pipeGeometry(outletPts, 0.030, 12, 64), steel);
  outlet.castShadow = true;
  group.add(outlet);
  e.exhaustCollectorLocal = outletPts[0].clone();
  for (const p of [outletPts[1], outletPts[3]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.0035, 6, 20), dark);
    ring.position.copy(p);
    ring.rotation.set(Math.PI / 2, 0, 0);
    group.add(ring);
  }

  e.registry.add('exhaust', {
    name: 'Exhaust Headers & Collector',
    subtitle: '3-1 PER BANK · STAINLESS',
    description:
      'Three primary pipes per bank merge into collectors, then a Y-pipe and a stainless outlet down to the dynamometer extraction plenum. Stamped, heat-stained shields stand off the primaries; flange faces and clamps follow the stock underbody routing.',
    specs: ['3-1 headers × 2 banks', 'Stainless primaries + Y-pipe', 'Heat-stained tin shields', 'Ø 60 mm dyno outlet'],
    group,
    explode: [0, -0.22, 0.1],
    shellMaterials: [heat, steel],
    anchor: [0, -0.16, 0.16],
  });
}

/** Twin distributors, six towers each and twelve HT leads with ribbed boots. */
export function buildIgnition(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const cap = m.plastic(0x17191a, 0.55);
  const body = m.castAluminum(0x9da19e);
  const lead = m.rubber(0x1c1e20);
  const boot = m.plastic(0x9ea3a2, 0.72);
  const bolt = m.forgedSteel(0xa6aaab);

  for (const sign of [-1, 1]) {
    const dz = 0.164;
    const base = V(sign * 0.216, 0.094, dz);
    addMesh(group, xf(zCyl(0.030, 0.030, 0.043, 28), { p: [base.x, base.y - 0.040, dz] }), body, [0, 0, 0]);
    addMesh(group, xf(zCyl(0.038, 0.038, 0.034, 32), { p: [base.x, base.y, dz] }), cap, [0, 0, 0]);
    addMesh(group, xf(zCyl(0.040, 0.040, 0.004, 32), { p: [base.x, base.y, dz + 0.019] }), cap, [0, 0, 0]);
    // Drive sleeve down to the bank camshaft.
    addMesh(group, xf(new THREE.CylinderGeometry(0.011, 0.011, 0.048, 16), {
      p: [sign * 0.226, 0.068, dz],
    }), body, [0, 0, 0]);

    const towers = [];
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU;
      const x = base.x + Math.cos(a) * 0.032;
      const y = base.y + Math.sin(a) * 0.032;
      towers.push(xf(zCyl(0.008, 0.008, 0.014, 12), { p: [x, y, dz + 0.022] }));
    }
    addMesh(group, merge(towers), cap, [0, 0, 0]);
    group.add(boltField([
      { position: V(base.x - 0.03, base.y - 0.012, dz + 0.017), scale: 0.8 },
      { position: V(base.x + 0.03, base.y - 0.012, dz + 0.017), scale: 0.8 },
    ], bolt));

    // Six leads per bank: two plugs per cylinder, upper and lower rows.
    const wires = [];
    const boots = [];
    const terminals = [];
    const cylinders = CYL.filter((cc) => cc.sign === sign);
    for (let i = 0; i < 6; i += 1) {
      const c = cylinders[Math.floor(i / 2)];
      const upper = i % 2 === 0;
      const a = (i / 6) * TAU;
      const from = V(base.x + Math.cos(a) * 0.032, base.y + Math.sin(a) * 0.032, dz + 0.026);
      const to = V(sign * 0.269, upper ? 0.034 : -0.034, c.z);
      const mid = V(sign * 0.245, (from.y + to.y) / 2 + (upper ? 0.02 : -0.012), (from.z + to.z) / 2);
      wires.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([from, mid, to], false, 'centripetal'), 26, 0.0030, 8, false));
      boots.push(xf(zCyl(0.009, 0.0075, 0.018, 14), {
        p: [to.x, to.y, to.z], r: [0, Math.PI / 2, 0],
      }));
      terminals.push(xf(zCyl(0.0105, 0.0105, 0.011, 6), {
        p: [to.x + sign * 0.012, to.y, to.z], r: [0, Math.PI / 2, 0],
      }));
      boots.push(xf(new THREE.TorusGeometry(0.0085, 0.0016, 5, 12), {
        p: [to.x - sign * 0.006, to.y, to.z], r: [0, Math.PI / 2, 0],
      }));
    }
    addMesh(group, merge(wires), lead, [0, 0, 0]);
    addMesh(group, merge(boots), boot, [0, 0, 0]);
    addMesh(group, merge(terminals), m.forgedSteel(0xa7abac), [0, 0, 0]);
  }

  // Small toothed belt synchronising the two distributors.
  const sync = circlesHull([
    { x: -0.216, y: 0.094, r: 0.020 },
    { x: 0.216, y: 0.094, r: 0.020 },
  ], 28);
  const syncBelt = new THREE.Mesh(
    loopBand(sync, 0.008, 0.0022, (shape, w) => extrudeCentered(shape, w, 0.0004, 1, 4)), lead,
  );
  syncBelt.position.z = 0.149;
  group.add(syncBelt);

  e.registry.add('ignition', {
    name: 'Twin Distributors & Plug Leads',
    subtitle: '2 × 6-TOWER · 12 PLUGS',
    description:
      'Two six-tower distributors, one per bank, synchronised by a small toothed belt. Twelve thick HT leads with ribbed grey boots feed two spark plugs per cylinder — the 993 is twin-spark, unlike the single-plug 996.',
    specs: ['2 distributors · 6 towers each', '12 plugs / 12 HT leads', 'Grey ribbed boots', 'Sync belt between caps'],
    group,
    explode: [0, 0.24, 0.12],
    shellMaterials: [cap, boot],
    anchor: [0, 0.11, 0.16],
  });
}

/** Thin stamped cooling tin and the moulded ducts from the fan to both banks. */
export function buildCoolingTin(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const tin = m.standard(0x8f8875, { roughness: 0.68, metalness: 0.55, envMapIntensity: 0.6 });
  const duct = m.plastic(0x2a2c2d, 0.64);
  const bolt = m.forgedSteel(0x9a9e9f);

  for (const sign of [-1, 1]) {
    // Folded sheet-metal panels per cylinder, with open gaps between the fin packs.
    for (const c of CYL.filter((cc) => cc.sign === sign)) {
      addMesh(group, roundedBox(0.004, 0.086, 0.086, 0.002, 2), tin, [sign * 0.307, -0.004, c.z]);
      const slots = [];
      for (let i = 0; i < 2; i += 1) {
        slots.push(xf(roundedBox(0.005, 0.004, 0.072, 0.001, 1), { p: [sign * 0.310, -0.026 + i * 0.024, c.z] }));
      }
      addMesh(group, merge(slots), tin, [0, 0, 0]);
      group.add(boltField([-0.03, 0.03].map((dz) => ({
        position: V(sign * 0.312, 0.036, c.z + dz), scale: 0.8,
      })), bolt));
    }
    // Moulded duct from the fan housing to the bank, flattened and tapering.
    const pts = [
      V(sign * 0.106, DIM.fanY, DIM.fanZ + 0.03),
      V(sign * 0.165, 0.125, -0.245),
      V(sign * 0.235, 0.085, -0.185),
      V(sign * 0.255, 0.042, -0.14),
    ];
    const d = new THREE.Mesh(pipeGeometry(pts, 0.040, 12, 40), duct);
    d.castShadow = true;
    group.add(d);
  }

  e.registry.add('cooling-tin', {
    name: 'Cooling Tin & Ducts',
    subtitle: 'STAMPED STEEL · MOULDED DUCTS',
    description:
      'Layered stamped-steel panels and moulded black ducts channel the fan’s air across the finned barrels and heads. The tin is deliberately thin and panelled rather than one smooth shell, with slots, folded edges and fasteners.',
    specs: ['Stamped panel per bank', 'Moulded fan-to-bank ducts', 'Slotted stiffening ribs', 'Brass-coloured fasteners'],
    group,
    explode: [0, 0.30, -0.08],
    shellMaterials: [tin, duct],
    anchor: [0, 0.06, -0.14],
  });
}

/** Pose the belt-driven accessories from the live crank angle. */
export function poseExt(e, a) {
  if (e.fanRotor) e.fanRotor.rotation.z = a * DIM.fanRatio;
  if (e.crankPulley) e.crankPulley.rotation.z = a;
  if (e.alternatorRotor) e.alternatorRotor.rotation.z = a * (DIM.crankPulleyR / DIM.alternatorPulleyR);
}
