import * as THREE from 'three';
import {
  addMesh, roundedBox, extrudeCentered, boltField, gearGeometry, makeSpringGeometry,
} from '../../kit/geometry.js';
import { makeLabelTexture } from '../../kit/materials.js';
import { DIM, CYL, BANKS, CAMSHAFT, intakePeakAngle, exhaustPeakAngle } from './config.js';
import { bankBasis, deckPoint, valveLift, lobePsi } from './kin.js';
import { DEG, TAU, V, xf, merge, zCyl, circlesHull, loopBand, basisQuat, bump } from './util.js';

const QZ = (a) => new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a);
const Y = V(0, 1, 0);

function lobeGeo(lift, half, width) {
  const pts = [];
  const N = 96;
  for (let i = 0; i < N; i += 1) {
    const t = (i / N) * TAU;
    const r = 0.0125 + lift * bump(t - Math.PI, half);
    pts.push(new THREE.Vector2(Math.cos(t) * r, Math.sin(t) * r));
  }
  return extrudeCentered(new THREE.Shape(pts), width, 0.0005, 1, 4);
}

export function buildHead(e) {
  const m = e.mats;
  const g = new THREE.Group();
  g.position.y = DIM.topShift;
  e.root.add(g);
  const head = m.castAluminum(0xb8bbb8);
  const machined = m.machinedAluminum(0xc6c8c4);
  const dark = m.darkSteel(0x6c7173);
  const bolt = m.forgedSteel(0xb0b3b3);

  // Single narrow shared head spanning both 15° banks.
  const s = new THREE.Shape();
  s.moveTo(-0.083, 0.209);
  s.lineTo(0.083, 0.209);
  s.lineTo(0.088, 0.242);
  s.lineTo(0.084, 0.294);
  s.lineTo(0.075, 0.307);
  s.lineTo(-0.075, 0.307);
  s.lineTo(-0.084, 0.294);
  s.lineTo(-0.088, 0.242);
  s.closePath();
  addMesh(g, extrudeCentered(s, 0.355, 0.005, 2), head, [0, 0, 0]);
  addMesh(g, roundedBox(0.166, 0.003, 0.357, 0.001, 1), dark, [0, 0.2105, 0]);

  // Cross-flow port pads: intake +X, exhaust -X, one row of each per bank.
  const pads = [];
  for (const side of [-1, 1]) {
    pads.push(xf(roundedBox(0.008, 0.062, 0.344, 0.002, 2), { p: [side * 0.089, 0.262, 0] }));
    for (const c of CYL) {
      pads.push(xf(roundedBox(0.011, 0.052, 0.046, 0.003, 2), { p: [side * 0.093, 0.262, c.z] }));
    }
    for (let i = 0; i < 11; i += 1) {
      pads.push(xf(roundedBox(0.005, 0.058, 0.008, 0.002, 1), {
        p: [side * 0.087, 0.27, -0.158 + i * 0.0316],
      }));
    }
  }
  addMesh(g, merge(pads), head, [0, 0, 0]);

  // Cam bearing saddles, head bolts and spark-plug wells.
  const caps = [];
  const bolts = [];
  for (const bank of BANKS) {
    for (const c of bank.cylinders) {
      caps.push(xf(roundedBox(0.03, 0.014, 0.019, 0.004, 2), {
        p: [c.sign * 0.052, 0.301, c.z], r: [0, 0, c.sign * DIM.bankHalf],
      }));
      for (const dz of [-0.011, 0.011]) {
        bolts.push({ position: V(c.sign * 0.052 + dz, 0.309, c.z), scale: 1.05 });
      }
      const tube = new THREE.CylinderGeometry(0.0125, 0.0125, 0.085, 20, 1, true);
      tube.translate(c.sign * 0.014, 0.258, c.z + 0.03);
      caps.push(tube);
    }
  }
  for (const z of [-0.166, -0.083, 0, 0.083, 0.166]) {
    for (const x of [-0.07, 0.07]) bolts.push({ position: V(x, 0.31, z), scale: 1.3 });
  }
  addMesh(g, merge(caps), machined, [0, 0, 0]);
  g.add(boltField(bolts, bolt));
  // End walls (chain side +Z).
  addMesh(g, roundedBox(0.14, 0.09, 0.012, 0.004, 2), head, [0, 0.263, 0.18]);

  e.headMats = { head, machined, dark, bolt };
  e.registry.add('head', {
    name: 'Shared Cylinder Head',
    subtitle: 'ALUMINIUM · 12 VALVE · CROSS-FLOW',
    description:
      'One narrow aluminium head spans both close banks: six angled bores, twelve valves (one intake and one exhaust per cylinder), two single-overhead cams and cross-flow ports. There is no conventional V-valley.',
    specs: ['39 mm IN / 34.3 mm EX valves', '1 cam per bank · 12 valves', '10.0:1 compression', 'Cross-flow ports'],
    group: g,
    explode: [0, 0.19, 0],
    shellMaterials: [head, machined, dark, bolt],
    anchor: [0, 0.27, 0],
  });
}

export function buildValvetrain(e) {
  const m = e.mats;
  const g = new THREE.Group();
  g.position.y = DIM.topShift;
  e.root.add(g);
  const vi = m.forgedSteel(0xb1b5b6);
  const ve = m.forgedSteel(0x94989a);
  const spring = m.forgedSteel(0xc0c3c4);
  const bucket = m.machinedAluminum(0xa8abab);
  const vt = { valves: [], springs: [], root: g };

  const valveGeo = (R) => new THREE.LatheGeometry([
    [0, 0], [R, 0], [R, 0.0016], [R * 0.56, 0.005], [0.003, 0.010],
    [0.003, 0.062], [0.0095, 0.063], [0.0095, 0.067], [0.003, 0.068], [0.003, 0.081], [0, 0.081],
  ].map(([r, y]) => new THREE.Vector2(r, y)), 26);
  const gi = valveGeo(DIM.intakeValve / 2);
  const ge = valveGeo(DIM.exhaustValve / 2);
  const gs = makeSpringGeometry(0.038, 0.0085, 6);

  for (const c of CYL) {
    const b = bankBasis(c.sign);
    const deck = deckPoint(c.sign);
    for (const kind of ['intake', 'exhaust']) {
      const side = kind === 'intake' ? 1 : -1;
      const ang = b.beta - side * (kind === 'intake' ? DIM.intakeValveTilt : DIM.exhaustValveTilt);
      const dir = V(Math.sin(ang), Math.cos(ang), 0).normalize();
      const base = V(deck.x + side * 0.0185, DIM.deckY - DIM.topShift + 0.010, c.z);
      const vg = new THREE.Group();
      vg.position.copy(base);
      vg.quaternion.setFromUnitVectors(Y, dir);
      const vm = new THREE.Mesh(kind === 'intake' ? gi : ge, kind === 'intake' ? vi : ve);
      vm.castShadow = true;
      vg.add(vm);
      const cap = new THREE.Mesh(zCyl(0.012, 0.012, 0.004, 20).rotateX(Math.PI / 2), bucket);
      cap.position.y = 0.081;
      vg.add(cap);
      g.add(vg);
      vt.valves.push({ cyl: c, kind, group: vg, base: base.clone(), dir: dir.clone(), lift: 0 });

      const sp = new THREE.Mesh(gs, spring);
      sp.position.copy(base).addScaledVector(dir, 0.013);
      sp.quaternion.copy(vg.quaternion);
      sp.castShadow = true;
      g.add(sp);
      vt.springs.push({ mesh: sp, valve: vt.valves[vt.valves.length - 1] });
    }
  }
  e.vt = vt;
  e.registry.add('valvetrain', {
    name: '12-Valve Gear',
    subtitle: 'DIRECT-ACTING BUCKETS · 10 mm LIFT',
    description:
      'One intake and one exhaust valve per cylinder in each narrow bank, opened by hydraulic bucket tappets directly under the individual bank camshaft. Exhaust opens 50° BBDC, intake closes 50° ABDC; both overlap across the gas-exchange TDC.',
    specs: ['39 mm intake · 34.3 mm exhaust', '~10 mm lift', '260° duration', '12 bucket tappets'],
    group: g,
    explode: [0, 0.1, 0],
    shellMaterials: [],
    anchor: [0, 0.27, 0],
  });
}

export function buildCams(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const camMat = m.forgedSteel(0x606568);
  const journalMat = m.forgedSteel(0xaeb1b2);
  const sprocketMat = m.darkSteel(0x8b9091);
  const cams = {};
  const half = (CAMSHAFT.intakeDuration / 4) * DEG;
  const li = lobeGeo(DIM.valveLift, half, 0.0095);
  const le = lobeGeo(DIM.valveLift, half, 0.0095);

  for (const bank of BANKS) {
    const cg = new THREE.Group();
    cg.position.set(bank.sign * 0.052, DIM.camY, 0);
    g.add(cg);
    const lobes = [];
    const journals = [];
    for (const c of bank.cylinders) {
      for (const [geo, peak] of [[li, intakePeakAngle(c)], [le, exhaustPeakAngle(c)]]) {
        const lobe = geo.clone();
        lobe.rotateZ(lobePsi(c, peak / DEG));
        lobe.translate(0, 0, c.z);
        lobes.push(lobe);
      }
    }
    for (const z of [-0.168, -0.084, 0, 0.084, 0.168]) {
      journals.push(xf(zCyl(0.0135, 0.0135, 0.014, 22), { p: [0, 0, z] }));
    }
    const lm = new THREE.Mesh(merge(lobes), camMat);
    const jm = new THREE.Mesh(merge(journals), journalMat);
    lm.castShadow = jm.castShadow = true;
    cg.add(lm, jm);
    const sprocket = new THREE.Mesh(gearGeometry(0.037, 0.01, 27, 0.0032), sprocketMat);
    sprocket.position.z = DIM.chainZ;
    cg.add(sprocket);
    const hub = new THREE.Mesh(zCyl(0.011, 0.011, 0.028, 18), journalMat);
    hub.position.z = DIM.chainZ + 0.014;
    cg.add(hub);
    cams[bank.id] = { group: cg, sign: bank.sign, sprocket };
  }
  e.cams = cams;

  // Two-stage chain on the transmission side: crank -> intermediate -> cams.
  const cg = new THREE.Group();
  e.root.add(cg);
  const chainMat = m.standard(0x3b3e40, { roughness: 0.58, metalness: 0.7, envMapIntensity: 0.8 });
  const guideMat = m.plastic(0x161819, 0.55);
  const crankSpr = new THREE.Mesh(gearGeometry(0.022, 0.011, 20, 0.003), sprocketMat);
  crankSpr.position.set(0, 0, DIM.chainZ);
  e.crankSprocket = crankSpr;
  cg.add(crankSpr);
  const idler = new THREE.Mesh(gearGeometry(0.043, 0.011, 40, 0.003), sprocketMat);
  idler.position.set(0.0, 0.103, DIM.chainZ + 0.002);
  cg.add(idler);
  e.intermediateRotor = idler;
  for (const [circles, z, thick] of [
    [[{ x: 0, y: 0, r: 0.024 }, { x: 0, y: 0.103, r: 0.045 }], DIM.chainZ, 0.0032],
    [[{ x: 0, y: 0.103, r: 0.044 }, { x: -0.052, y: DIM.camY, r: 0.04 }, { x: 0.052, y: DIM.camY, r: 0.04 }], DIM.chainZ - 0.002, 0.0032],
  ]) {
    const band = loopBand(circlesHull(circles, 44), 0.011, thick,
      (sh, w) => extrudeCentered(sh, w, 0.0005, 1, 4));
    const chain = new THREE.Mesh(band, chainMat);
    chain.position.z = z;
    chain.castShadow = true;
    cg.add(chain);
  }
  for (const sign of [-1, 1]) {
    const guide = new THREE.Mesh(extrudeCentered(new THREE.Shape([
      new THREE.Vector2(sign * 0.062, 0.13), new THREE.Vector2(sign * 0.068, 0.13),
      new THREE.Vector2(sign * 0.082, 0.33), new THREE.Vector2(sign * 0.075, 0.332),
    ]), 0.011, 0.0008, 1), guideMat);
    guide.position.z = DIM.chainZ - 0.002;
    cg.add(guide);
  }
  const tensioner = new THREE.Mesh(zCyl(0.012, 0.012, 0.028, 18), journalMat);
  tensioner.position.set(0.076, 0.23, DIM.chainZ - 0.006);
  cg.add(tensioner);
  e.chainGroup = cg;
  e.registry.add('timing-chain', {
    name: 'Two-Stage Timing Chain',
    subtitle: 'TRANSMISSION SIDE · 2:1',
    description:
      'A two-stage roller chain on the transmission end: crank sprocket to an intermediate shaft, then up to both 27-tooth cam sprockets. The chain is deliberately on +Z; the exposed -Z end carries only the accessory belt.',
    specs: ['Two-stage chain', '27T cam sprockets', 'Intermediate shaft', 'Hydraulic tensioner'],
    group: cg,
    explode: [0, 0, 0.15],
    shellMaterials: [],
    anchor: [0, 0.16, DIM.chainZ],
  });
  e.registry.add('camshafts', {
    name: 'Twin Camshafts',
    subtitle: 'SOHC · ONE PER BANK',
    description:
      'Two forged camshafts, one for each 3-cylinder bank, under the single shared cover. Six lobes per cam open the intake or exhaust buckets of that bank; each turns at exactly half crank speed.',
    specs: ['2 cams · 12 lobes total', 'Cam speed = ½ crank', 'Hydraulic bucket tappets', '27T sprockets'],
    group: g,
    explode: [0, 0.26, 0],
    shellMaterials: [],
    anchor: [0, DIM.camY, 0],
  });
}

export function buildCover(e) {
  const m = e.mats;
  const g = new THREE.Group();
  g.position.y = DIM.topShift;
  e.root.add(g);
  // Satin silver/grey cast cover of the 12V cars.
  const silver = m.standard(0xb9bcbb, {
    roughness: 0.44, metalness: 0.55, roughnessMap: m.castRoughness, envMapIntensity: 0.9,
  });
  const machined = m.machinedAluminum(0xcccecb);
  const dark = m.plastic(0x1a1c1d, 0.55);
  const bolt = m.forgedSteel(0xb4b7b6);
  const capMat = m.plastic(0x1c1e20, 0.5);
  const badgeTex = makeLabelTexture(['VR6  12V', '2.8 LITRE · 15° NARROW V'], {
    width: 512, height: 192, bg: '#1c1f21', fg: '#ebe8dc', accent: '#a52a2c', stripe: true, align: 'center',
  });
  const badgeMat = new THREE.MeshStandardMaterial({
    map: badgeTex, roughness: 0.46, metalness: 0.3, envMapIntensity: 0.6,
  });

  const s = new THREE.Shape();
  s.moveTo(-0.083, 0.307);
  s.lineTo(0.083, 0.307);
  s.lineTo(0.08, 0.333);
  s.lineTo(0.071, 0.347);
  s.lineTo(-0.071, 0.347);
  s.lineTo(-0.08, 0.333);
  s.closePath();
  addMesh(g, extrudeCentered(s, 0.354, 0.005, 2), silver, [0, 0, 0]);
  addMesh(g, roundedBox(0.028, 0.005, 0.33, 0.002, 2), machined, [0, 0.35, 0]);
  // Raised side ledges and six cast ribs per flank.
  const ribs = [];
  for (const sign of [-1, 1]) {
    ribs.push(xf(roundedBox(0.009, 0.008, 0.34, 0.002, 2), { p: [sign * 0.068, 0.35, 0] }));
    for (let i = 0; i < 6; i += 1) {
      ribs.push(xf(roundedBox(0.012, 0.004, 0.012, 0.0015, 1), {
        p: [sign * 0.079, 0.337, -0.14 + i * 0.056],
      }));
    }
  }
  addMesh(g, merge(ribs), silver, [0, 0, 0]);
  const bolts = [];
  for (let i = 0; i < 7; i += 1) {
    const z = -0.16 + (i / 6) * 0.32;
    bolts.push({ position: V(-0.071, 0.351, z), scale: 1.15 });
    bolts.push({ position: V(0.071, 0.351, z), scale: 1.15 });
  }
  g.add(boltField(bolts, bolt));
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.05), badgeMat);
  badge.rotation.x = -Math.PI / 2;
  badge.position.set(0, 0.3536, -0.035);
  g.add(badge);
  // Oil filler cap at the rear end; breather nipple at the other end.
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 28), capMat);
  cap.position.set(0.028, 0.354, 0.137);
  const capRim = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0022, 8, 28), machined);
  capRim.rotation.x = Math.PI / 2;
  capRim.position.set(0.028, 0.359, 0.137);
  g.add(cap, capRim);
  addMesh(g, xf(zCyl(0.008, 0.008, 0.028, 14), { p: [-0.055, 0.338, -0.175], r: [0, 0, 0] }), machined, [0, 0, 0]);

  e.coverMats = { silver, machined, dark, bolt, badgeMat, capMat };
  e.registry.add('cam-cover', {
    name: 'Long Cam Cover',
    subtitle: 'SATIN ALLOY · VR6 12V BADGE',
    description:
      'One long, narrow satin-alloy cover closes both banks, with a raised central spine, 14 perimeter bolts, the VR6 12V badge, an oil filler cap and a breather. Its single-piece shape is the defining VR6 silhouette.',
    specs: ['One shared narrow cover', 'VR6 12V badge', 'Oil filler + breather', '14 perimeter bolts'],
    group: g,
    explode: [0, 0.36, 0],
    shellMaterials: [silver, machined, dark, bolt, badgeMat, capMat],
    anchor: [0, 0.35, 0],
  });
}

export function buildChainCover(e) {
  const m = e.mats;
  const g = new THREE.Group();
  g.position.y = DIM.topShift;
  e.root.add(g);
  const cast = m.castAluminum(0xa8acab);
  const machined = m.machinedAluminum(0xc1c3bf);
  const bolt = m.forgedSteel(0xa9acab);
  const s = new THREE.Shape();
  [[-0.1, -0.075], [0.1, -0.075], [0.108, 0.02], [0.1, 0.11], [0.086, 0.21],
    [0.085, 0.306], [0.07, 0.325], [-0.07, 0.325], [-0.085, 0.306], [-0.085, 0.21],
    [-0.1, 0.11], [-0.108, 0.02]]
    .forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  addMesh(g, extrudeCentered(s, 0.032, 0.004, 2), cast, [0, 0, 0.232]);
  addMesh(g, roundedBox(0.16, 0.008, 0.011, 0.002, 2), machined, [0, 0.315, 0.25]);
  addMesh(g, xf(zCyl(0.038, 0.038, 0.01, 30), { p: [0, 0, 0.251] }), machined, [0, 0, 0]);
  const bolts = [];
  for (const x of [-0.088, 0.088]) for (const y of [-0.045, 0.04, 0.13, 0.23, 0.3]) {
    bolts.push({ position: V(x, y, 0.25), quaternion: QZ(-Math.PI / 2), scale: 1.2 });
  }
  for (const x of [-0.045, 0.045]) bolts.push({ position: V(x, 0.32, 0.25), quaternion: QZ(-Math.PI / 2), scale: 1.2 });
  g.add(boltField(bolts, bolt));
  e.registry.add('chain-cover', {
    name: 'Transmission-End Cover',
    subtitle: 'CAST ALLOY · CHAIN SIDE',
    description:
      'Cast cover sealing the two-stage timing chain on the transmission end of the engine. The dyno adapter and flywheel are on the opposite (+Z) face of the block behind this cover.',
    specs: ['Chain side +Z', 'Crank seal', 'Cast aluminium', '12 cover bolts'],
    group: g,
    explode: [0, 0, 0.18],
    shellMaterials: [cast, machined],
    anchor: [0, 0.14, 0.25],
  });
}

export function poseTop(e, a) {
  for (const key of ['A', 'B']) {
    const cam = e.cams[key];
    cam.group.rotation.z = cam.sign * DIM.bankHalf + a / 2;
  }
  if (e.crankSprocket) e.crankSprocket.rotation.z = a;
  if (e.intermediateRotor) e.intermediateRotor.rotation.z = -a / 2;
  for (const v of e.vt.valves) {
    const lv = valveLift(v.cyl, a);
    v.lift = v.kind === 'intake' ? lv.intake : lv.exhaust;
    v.group.position.copy(v.base).addScaledVector(v.dir, -v.lift);
  }
  for (const sp of e.vt.springs) {
    sp.mesh.scale.y = (0.038 - sp.valve.lift) / 0.038;
  }
}
