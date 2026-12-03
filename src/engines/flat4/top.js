import * as THREE from 'three';
import {
  addMesh, roundedBox, roundedRectShape, extrudeCentered, ringGeometry,
  boltField, gearGeometry, makeSpringGeometry,
} from '../../kit/geometry.js';
import { DIM, CYL, intakePeak, exhaustPeak, LOBES, bump } from './config.js';
import { valveDir, valveSeat, valveLift, lobePhase } from './kin.js';
import { DEG, TAU, V, xf, merge, zCyl, circlesHull, loopBand } from './util.js';
import { makeLabelTexture } from '../../kit/materials.js';

const UP = V(0, 1, 0);
const ZQ = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2);

export function buildHeads(e) {
  const m = e.mats;
  for (const s of [-1, 1]) {
    const group = new THREE.Group();
    e.root.add(group);
    const head = m.castAluminum(0xb6bab7);
    const machined = m.machinedAluminum(0xc2c4bf);
    const dark = m.standard(0x44494b, { roughness: 0.52, metalness: 0.55, envMapIntensity: 0.75 });
    const bolt = m.forgedSteel(0xa6a9ab);
    const plugMat = m.chrome(0xa3a6a3);

    // Low, wide head casting lying along X, with a pent-roof chamber boss.
    addMesh(group, roundedBox(0.094, 0.164, 0.286, 0.012, 3), head, [s * 0.248, 0.014, 0]);
    addMesh(group, roundedBox(0.004, 0.122, 0.272, 0.001, 2), dark, [s * 0.2025, 0.014, 0]);
    addMesh(group, roundedBox(0.008, 0.150, 0.276, 0.002, 2), machined, [s * 0.296, 0.014, 0]);
    const details = [];
    const bolts = [];
    for (const c of CYL.filter((c) => c.side === s)) {
      // Intake pad inboard/top, exhaust pad outboard/lower.
      details.push(xf(roundedBox(0.012, 0.050, 0.066, 0.004, 2), { p: [s * 0.202, 0.068, c.z] }));
      details.push(xf(roundedBox(0.013, 0.046, 0.064, 0.004, 2), { p: [s * 0.299, 0.012, c.z] }));
      // Combustion-chamber dome and spark-plug well.
      details.push(xf(zCyl(0.021, 0.021, 0.014, 24), { p: [s * 0.218, 0.082, c.z] }));
      for (const dy of [-1, 1]) {
        for (const dz of [-0.093, 0.093]) {
          bolts.push({ position: V(s * 0.2045, 0.014 + dy * 0.063, c.z + dz), quaternion: ZQ, scale: 1.1 });
        }
      }
    }
    // Cast cooling fins across the outer face and cam towers.
    for (let i = 0; i < 7; i += 1) {
      details.push(xf(roundedBox(0.009, 0.130, 0.008, 0.002, 2), { p: [s * 0.2965, 0.014, -0.126 + i * 0.042] }));
    }
    for (const x of [DIM.camXIntake, DIM.camXExhaust]) {
      for (const z of [-0.12, -0.0565, 0.0565, 0.12]) {
        details.push(xf(roundedBox(0.024, 0.020, 0.018, 0.004, 2), { p: [s * x, 0.101, z] }));
      }
    }
    addMesh(group, merge(details), head, [0, 0, 0]);
    group.add(boltField(bolts, bolt));
    // Cam-end wall, front and rear.
    addMesh(group, roundedBox(0.096, 0.15, 0.010, 0.003, 2), head, [s * 0.248, 0.012, -0.148]);
    addMesh(group, roundedBox(0.096, 0.15, 0.010, 0.003, 2), head, [s * 0.248, 0.012, 0.148]);
    e.registry.add(s < 0 ? 'head-left' : 'head-right', {
      name: `Cylinder Head — ${s < 0 ? 'Left' : 'Right'} Bank`,
      subtitle: 'DOHC 16V · ALUMINIUM',
      description: 'Raw-cast aluminium DOHC head with a pent-roof chamber, central spark plug, two intake and two exhaust valves per cylinder, inboard intake ports and outboard exhaust ports. Two camshafts run in bearing towers along the head.',
      specs: ['4 valves per cylinder', '36 mm IN / 32 mm EX', 'Belt-driven DOHC', 'Crossflow ports'],
      group,
      explode: [s * 0.26, 0.06, 0],
      shellMaterials: [head, machined, dark, bolt, plugMat],
      anchor: [s * 0.25, 0.06, 0],
    });
  }
}

export function buildValvetrain(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const valveI = m.forgedSteel(0xb2b6b9);
  const valveE = m.forgedSteel(0x929699);
  const springMat = m.forgedSteel(0xb9bcbe);
  const bucketMat = m.machinedAluminum(0xb7bab7);
  const plugMat = m.chrome(0xa6a9a6);
  const vt = { valves: [], springs: [], buckets: [], root: group };
  e.vt = vt;

  const valveGeo = (r) => new THREE.LatheGeometry([
    [0, 0], [r, 0], [r, 0.0016], [r * 0.52, 0.005], [0.003, 0.010],
    [0.003, DIM.valveStem - 0.010], [0.0092, DIM.valveStem - 0.009],
    [0.0092, DIM.valveStem - 0.005], [0.003, DIM.valveStem - 0.004],
    [0.003, DIM.valveStem], [0, DIM.valveStem],
  ].map(([x, y]) => new THREE.Vector2(x, y)), 24);
  const gI = valveGeo(DIM.intakeValve / 2);
  const gE = valveGeo(DIM.exhaustValve / 2);
  const springGeo = makeSpringGeometry(DIM.valveStem * 0.66, 0.0105, 7);
  const bucketGeo = zCyl(0.0145, 0.0145, 0.011, 20);

  for (const c of CYL) {
    for (const kind of ['intake', 'exhaust']) {
      const dir = valveDir(c.side, kind);
      const dirV = V(dir.x, dir.y, 0);
      const quat = new THREE.Quaternion().setFromUnitVectors(UP, dirV);
      for (const dz of [-DIM.valveDz, DIM.valveDz]) {
        const seat = valveSeat(c, kind, dz);
        const base = V(seat.x, seat.y, seat.z);
        const vg = new THREE.Group();
        vg.position.copy(base);
        vg.quaternion.copy(quat);
        const vm = new THREE.Mesh(kind === 'intake' ? gI : gE, kind === 'intake' ? valveI : valveE);
        vm.castShadow = true;
        vg.add(vm);
        group.add(vg);
        const rec = { cyl: c, kind, group: vg, base, dir: dirV, lift: 0 };
        vt.valves.push(rec);

        const sp = new THREE.Mesh(springGeo, springMat);
        sp.position.copy(base).addScaledVector(dirV, 0.016);
        sp.quaternion.copy(quat);
        sp.castShadow = true;
        group.add(sp);
        vt.springs.push({ mesh: sp, valve: rec });

        const bk = new THREE.Mesh(bucketGeo, bucketMat);
        bk.position.copy(base).addScaledVector(dirV, DIM.valveStem - 0.002);
        bk.quaternion.copy(quat);
        group.add(bk);
        vt.buckets.push({ mesh: bk, valve: rec });
      }
    }
    // Central spark plug with a small hex and ceramic nose.
    const plug = new THREE.Mesh(zCyl(0.0075, 0.0075, 0.052, 14), plugMat);
    plug.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(UP, V(0, 1, 0)));
    plug.position.set(c.side * 0.222, 0.090, c.z);
    group.add(plug);
    const hex = new THREE.Mesh(zCyl(0.0105, 0.0105, 0.008, 6), valveE);
    hex.position.set(c.side * 0.222, 0.104, c.z);
    group.add(hex);
  }
  e.registry.add('valvetrain', {
    name: 'Valves & Springs',
    subtitle: '16V DOHC · BUCKET TAPPETS',
    description: 'Sixteen valves in a 50-degree pent-roof included angle, each on a single valve spring under a direct-acting bucket tappet. The four belt-driven camshafts open them at exactly half crank speed.',
    specs: ['36 mm intake / 32 mm exhaust heads', '~9.6 / 9.8 mm lift (approx.)', 'Direct-acting buckets', '4 valves per cylinder'],
    group,
    explode: [0, 0.18, 0],
    shellMaterials: [],
    anchor: [0, 0.10, 0],
  });
}

function lobeGeo(kind) {
  const cfg = LOBES[kind];
  const pts = [];
  const N = 144;
  for (let i = 0; i < N; i += 1) {
    const th = (i / N) * TAU;
    const d = Math.min(th, TAU - th);
    const r = DIM.camBase + cfg.lift * bump(d, cfg.half);
    pts.push(new THREE.Vector2(Math.cos(th) * r, Math.sin(th) * r));
  }
  return extrudeCentered(new THREE.Shape(pts), 0.0095, 0.0005, 1, 6);
}

export function buildCams(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const camMat = m.forgedSteel(0x606467);
  const journalMat = m.machinedAluminum(0xb0b3b0);
  const sprocketMat = m.darkSteel(0x74797c);
  const cams = [];
  const shaftLen = 0.292;
  const glI = lobeGeo('intake');
  const glE = lobeGeo('exhaust');

  for (const s of [-1, 1]) {
    for (const kind of ['intake', 'exhaust']) {
      const g = new THREE.Group();
      const cx = kind === 'intake' ? DIM.camXIntake : DIM.camXExhaust;
      g.position.set(s * cx, DIM.camY, 0);
      group.add(g);
      const lobes = [];
      for (const c of CYL.filter((c) => c.side === s)) {
        const peak = kind === 'intake' ? intakePeak(c.number) : exhaustPeak(c.number);
        const psi = lobePhase(peak);
        for (const dz of [-DIM.valveDz, DIM.valveDz]) {
          lobes.push(xf(kind === 'intake' ? glI : glE, { p: [0, 0, c.z + dz], r: [0, 0, psi] }));
        }
      }
      const lm = new THREE.Mesh(merge(lobes), camMat);
      lm.castShadow = true;
      g.add(lm);
      const shaft = new THREE.Mesh(zCyl(0.0105, 0.0105, shaftLen, 22), camMat);
      g.add(shaft);
      const journals = [];
      for (const z of [-0.13, -0.065, 0, 0.065, 0.13]) {
        journals.push(xf(zCyl(0.0125, 0.0125, 0.016, 22), { p: [0, 0, z] }));
      }
      const jm = new THREE.Mesh(merge(journals), journalMat);
      jm.castShadow = true;
      g.add(jm);
      // 48-tooth sprocket: exactly twice the 24-tooth crank sprocket.
      const spr = new THREE.Mesh(gearGeometry(0.046, 0.011, 48, 0.0038), sprocketMat);
      spr.position.z = -0.204;
      g.add(spr);
      const hub = new THREE.Mesh(zCyl(0.013, 0.013, 0.031, 18), journalMat);
      hub.position.z = -0.196;
      g.add(hub);
      const bolt = new THREE.Mesh(zCyl(0.008, 0.008, 0.012, 6), journalMat);
      bolt.position.z = -0.216;
      g.add(bolt);
      cams.push({ side: s, kind, group: g });
    }
  }
  e.cams = cams;
  e.registry.add('camshafts', {
    name: 'Camshafts & Sprockets',
    subtitle: '4 CAMS · BELT DRIVE · 2:1',
    description: 'Four forged DOHC camshafts, one intake and one exhaust per bank, each carrying lobe pairs for the two cylinders on that bank. Their 48-tooth sprockets are driven by the crank\'s 24-tooth sprocket, so cam speed is exactly half crank speed.',
    specs: ['Cam speed = ½ crank', '48T cam / 24T crank', '4 sprockets + tensioners', '~230° duration (approx.)'],
    group,
    explode: [0, 0.30, 0],
    shellMaterials: [],
    anchor: [0, 0.09, 0],
  });
}

export function buildTimingDrive(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const beltMat = m.standard(0x3d4246, { roughness: 0.72, metalness: 0.04, envMapIntensity: 0.55 });
  const pulleyMat = m.forgedSteel(0x929697);
  const tensionMat = m.forgedSteel(0x9ea1a0);
  for (const s of [-1, 1]) {
    const circles = [
      { x: 0, y: 0, r: 0.0265 },
      { x: s * DIM.camXIntake, y: DIM.camY, r: 0.049 },
      { x: s * DIM.camXExhaust, y: DIM.camY, r: 0.049 },
    ];
    const outline = circlesHull(circles, 34);
    const band = loopBand(outline, 0.011, 0.0032, (sh, w) => extrudeCentered(sh, w, 0.0006, 1, 4));
    const belt = new THREE.Mesh(band, beltMat);
    belt.position.z = -0.204;
    belt.castShadow = true;
    group.add(belt);
    // Idler on the inboard run, hydraulic tensioner on the outboard run.
    for (const [x, y] of [[s * 0.055, -0.008], [s * 0.303, 0.020]]) {
      const idler = new THREE.Mesh(zCyl(0.018, 0.018, 0.013, 22), pulleyMat);
      idler.position.set(x, y, -0.204);
      group.add(idler);
      const cap = new THREE.Mesh(zCyl(0.007, 0.007, 0.016, 12), tensionMat);
      cap.position.set(x, y, -0.214);
      group.add(cap);
    }
    const arm = new THREE.Mesh(roundedBox(0.042, 0.012, 0.010, 0.003, 2), tensionMat);
    arm.position.set(s * 0.283, -0.010, -0.215);
    arm.rotation.z = -s * 0.45;
    group.add(arm);
    const water = new THREE.Mesh(zCyl(0.031, 0.031, 0.024, 26), pulleyMat);
    water.position.set(s * 0.082, -0.052, -0.204);
    group.add(water);
  }
  e.registry.add('timing-drive', {
    name: 'Timing Belts & Tensioners',
    subtitle: 'TWIN TOOTHED BELTS · 2:1',
    description: 'Two toothed belts, one per bank, each wrapping the central crank sprocket and that bank\'s intake and exhaust cam sprockets. Spring-loaded tensioners and idlers keep both belts taut; the water pumps are belt-driven.',
    specs: ['2 timing belts', '24T crank → 48T cams', 'Hydraulic tensioners', 'Belt-driven water pumps'],
    group,
    explode: [0, 0.02, -0.22],
    shellMaterials: [],
    anchor: [0, 0.05, -0.204],
  });
}

export function buildTimingCovers(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  // Dark plastics deliberately use standard() without a normal map: a normal
  // map on a near-black surface renders black under the studio environment.
  // Mid-charcoal plastics: near-black filled plastic loses all form under the
  // studio environment, so keep them dark but lift value and lower metalness.
  const cover = m.standard(0x3a3f43, { roughness: 0.62, metalness: 0.03, envMapIntensity: 0.6 });
  const lidMat = m.standard(0x4a5054, { roughness: 0.54, metalness: 0.06, envMapIntensity: 0.7 });
  const gasket = m.standard(0x202427, { roughness: 0.7, metalness: 0.02, envMapIntensity: 0.4 });
  const bolt = m.darkSteel(0x9da1a2);
  const labelTex = makeLabelTexture(['EJ25 DOHC', '2.5 L TURBO'], {
    width: 384, height: 160, bg: '#222628', fg: '#dcd9ce', accent: '#a8171e', stripe: true, align: 'center',
  });
  const labelMat = new THREE.MeshStandardMaterial({
    map: labelTex, color: 0xffffff, roughness: 0.7, metalness: 0.04,
  });
  const shell = [cover, lidMat, gasket, bolt, labelMat];
  for (const s of [-1, 1]) {
    // Build one contour for both banks and mirror the mesh, so the pair is
    // geometrically identical (mirroring coordinates reverses winding).
    const shape = new THREE.Shape();
    const contour = [
      [-0.070, -0.118], [-0.086, -0.074], [-0.088, 0.010], [-0.079, 0.064],
      [-0.062, 0.104], [-0.035, 0.121], [-0.008, 0.112], [0.019, 0.122],
      [0.051, 0.112], [0.076, 0.070], [0.086, 0.006], [0.080, -0.078], [0.066, -0.118],
    ];
    contour.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
    shape.closePath();
    // Dark gasket flange behind the moulded cover gives a visible parting line.
    const flangeMesh = addMesh(group, extrudeCentered(shape, 0.034, 0.005, 2), gasket, [s * 0.232, 0.032, -0.257]);
    const shellMesh = addMesh(group, extrudeCentered(shape, 0.030, 0.004, 3), cover, [s * 0.232, 0.032, -0.268]);
    flangeMesh.scale.x = shellMesh.scale.x = s;
    // Raised circular access lids over the two cam sprockets (DOHC).
    for (const kind of ['intake', 'exhaust']) {
      const cx = kind === 'intake' ? DIM.camXIntake : DIM.camXExhaust;
      addMesh(group, xf(zCyl(0.046, 0.046, 0.010, 36), { p: [s * cx, DIM.camY, -0.287] }), lidMat, [0, 0, 0]);
      addMesh(group, xf(zCyl(0.038, 0.038, 0.004, 36), { p: [s * cx, DIM.camY, -0.294] }), cover, [0, 0, 0]);
      addMesh(group, xf(zCyl(0.013, 0.013, 0.009, 18), { p: [s * cx, DIM.camY, -0.298] }), bolt, [0, 0, 0]);
      const ringBolts = [];
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * TAU + 0.3;
        ringBolts.push({ position: V(s * cx + Math.cos(a) * 0.0385, DIM.camY + Math.sin(a) * 0.0385, -0.296), quaternion: ZQ, scale: 0.95 });
      }
      group.add(boltField(ringBolts, bolt));
    }
    // Crank access boss and lower moulded ribs.
    addMesh(group, xf(zCyl(0.034, 0.034, 0.010, 30), { p: [s * 0.145, -0.038, -0.286] }), lidMat, [0, 0, 0]);
    addMesh(group, xf(zCyl(0.006, 0.006, 0.012, 12), { p: [s * 0.145, -0.038, -0.293] }), bolt, [0, 0, 0]);
    const ribs = [];
    for (let i = 0; i < 4; i += 1) {
      ribs.push(xf(roundedBox(0.125, 0.008, 0.010, 0.002, 2), { p: [s * 0.253, -0.075 + i * 0.013, -0.285] }));
    }
    addMesh(group, merge(ribs), lidMat, [0, 0, 0]);
    const perimeter = [];
    for (const dx of [-0.066, 0.066]) {
      for (const dy of [-0.090, -0.045, 0.085, 0.100]) {
        perimeter.push({ position: V(s * 0.232 + dx, 0.032 + dy, -0.286), quaternion: ZQ, scale: 1.0 });
      }
    }
    group.add(boltField(perimeter, bolt));
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.036, 0.013), labelMat);
    badge.position.set(s * 0.232, -0.050, -0.2835);
    group.add(badge);
  }
  e.registry.add('timing-covers', {
    name: 'Timing Belt Covers',
    subtitle: 'TWIN MOULDED BLACK PLASTIC',
    description: 'Two black moulded plastic covers, one per bank, with a pair of round access lids over the DOHC cam sprockets, a crank inspection boss, moulded cooling ribs and perimeter fasteners. In cutaway they ghost to reveal the belt drive.',
    specs: ['2 covers · 4 cam lids', 'Moulded ribs and bosses', 'Crank access ports', 'Cutaway ghost shell'],
    group,
    explode: [0, 0.08, -0.38],
    shellMaterials: shell,
    anchor: [0, 0.03, -0.28],
  });
}

export function buildCamCovers(e) {
  const m = e.mats;
  for (const s of [-1, 1]) {
    const group = new THREE.Group();
    e.root.add(group);
    // Ribbed black plastic cam cover, low and long, following the horizontal bank.
    const plastic = m.standard(0x383d41, { roughness: 0.58, metalness: 0.05, envMapIntensity: 0.6 });
    const ribMat = m.standard(0x4b5155, { roughness: 0.53, metalness: 0.07, envMapIntensity: 0.65 });
    const bolt = m.forgedSteel(0xa8abac);
    const accent = m.paint(0x9d141b, { roughness: 0.42, clearcoat: 0.4, metalness: 0.12 });
    const shape = new THREE.Shape();
    const pts = [
      [0.198, 0.080], [0.291, 0.080], [0.296, 0.105], [0.292, 0.134],
      [0.278, 0.145], [0.210, 0.145], [0.198, 0.126],
    ];
    const list = s > 0 ? pts : pts.map(([x, y]) => [-x, y]).reverse();
    list.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
    shape.closePath();
    addMesh(group, extrudeCentered(shape, 0.290, 0.005, 3), plastic, [0, 0, 0]);
    // Longitudinal ribs running front-to-back, plus a red STI-style insert.
    const ribs = [];
    for (let i = 0; i < 9; i += 1) {
      const z = -0.126 + i * 0.0315;
      ribs.push(xf(roundedBox(0.082, 0.006, 0.007, 0.002, 2), { p: [s * 0.246, 0.146, z] }));
    }
    addMesh(group, merge(ribs), ribMat, [0, 0, 0]);
    addMesh(group, roundedBox(0.012, 0.004, 0.236, 0.002, 2), accent, [s * 0.212, 0.150, 0]);
    const bolts = [];
    for (let i = 0; i < 6; i += 1) {
      const z = -0.125 + (i / 5) * 0.25;
      bolts.push({ position: V(s * 0.208, 0.1485, z) });
      bolts.push({ position: V(s * 0.282, 0.1485, z) });
    }
    group.add(boltField(bolts, bolt));
    // Oil filler on the -X cover; breather boss on the other.
    if (s < 0) {
      const cap = new THREE.Mesh(zCyl(0.020, 0.020, 0.012, 24), m.plastic(0x191b1d, 0.45));
      cap.position.set(-0.238, 0.156, 0.098);
      group.add(cap);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0025, 8, 28), bolt);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(-0.238, 0.163, 0.098);
      group.add(ring);
      e.oilCapMat = cap.material;
    } else {
      addMesh(group, zCyl(0.015, 0.015, 0.014, 18), m.plastic(0x191b1d, 0.45), [0.258, 0.154, -0.092]);
    }
    e.registry.add(s < 0 ? 'cam-cover-left' : 'cam-cover-right', {
      name: `Cam Cover — ${s < 0 ? 'Left' : 'Right'} Bank`,
      subtitle: 'RIBBED BLACK COMPOSITE',
      description: 'Low ribbed composite cam cover sealing the DOHC valvetrain, with perimeter bolts, a red STI-style inset strip, the oil filler on the left bank and a breather on the right. The covers sit outboard of the central intake valley.',
      specs: ['Ribbed composite', 'Red inset strip', 'Oil filler / breather', '12 perimeter bolts'],
      group,
      explode: [s * 0.28, 0.36, 0],
      shellMaterials: [plastic, ribMat, accent, bolt],
      anchor: [s * 0.25, 0.14, 0],
    });
  }
}

export function poseTop(e, a) {
  for (const c of e.cams) c.group.rotation.z = a * 0.5;
  if (e.crankSprocket) e.crankSprocket.rotation.z = a;
  for (const v of e.vt.valves) {
    v.lift = valveLift(v.kind, v.cyl.number, a);
    v.group.position.copy(v.base).addScaledVector(v.dir, -v.lift);
  }
  const springFree = DIM.valveStem * 0.66;
  for (const sp of e.vt.springs) sp.mesh.scale.y = (springFree - sp.valve.lift) / springFree;
  for (const bk of e.vt.buckets) {
    bk.mesh.position.copy(bk.valve.base).addScaledVector(bk.valve.dir, DIM.valveStem - 0.002 - bk.valve.lift);
  }
  for (const p of e.moving.accessoryPulleys) p.group.rotation.z = a * p.ratio;
}
