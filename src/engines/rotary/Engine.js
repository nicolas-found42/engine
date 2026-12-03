import * as THREE from 'three';
import { PartRegistry } from '../../kit/parts.js';
import { boltField, disposeObject, roundedBox } from '../../kit/geometry.js';
import {
  R, E, B, DEG, TAU, GEAR, POCKET, NBORE, mod, wrapPi, borePolyline, offsetPolyline, rotorOutline, flankPoints,
  rotorPose, igniteAngle, FACE_OF, CHIPS,
} from './kin.js';
import {
  extrudeBetween, circlePts, arcSamples, zCyl, mesh, merged, toothOutline, tube, toShape, toPath,
} from './helpers.js';
import { buildPlumbing } from './plumbing.js';
import { buildFront, buildRear } from './ends.js';
import { buildExtras } from './extras.js';

// ---- stack layout along Z (metres). Front (belt end) = -Z, flywheel end = +Z.
export const Z = {
  fc0: -0.1575, fc1: -0.1275, fh0: -0.1275, fh1: -0.0925, r1a: -0.0925, r1b: -0.0125,
  ih0: -0.0125, ih1: 0.0125, r2a: 0.0125, r2b: 0.0925, rh0: 0.0925, rh1: 0.1275, rc0: 0.1275, rc1: 0.1575,
};
export const ROTOR_Z = [-0.0525, 0.0525];
export const ROTOR_T = 0.077; // rotor thickness (housing 0.080)
export const GAP = 0.0004;
export const WALL = (i, n = NBORE) => 0.0305 + 0.0035 * Math.cos((4 * Math.PI * i) / n);

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export class RotaryEngine {
  constructor({ scene, materials: m, registry }) {
    this.scene = scene;
    this.m = m;
    this.registry = registry ?? new PartRegistry();
    this.root = new THREE.Group();
    this.root.position.set(0, 1.035, 0);
    scene.add(this.root);
    this.crankAngle = 0;
    this.spinners = [];
    this.rotors = [];
    this.statGears = [];
    this.glow = [];
    this.bore = borePolyline(NBORE);
    this.boreOuter = offsetPolyline(this.bore, (i) => WALL(i));
    this.rhOutline = offsetPolyline(this.bore, (i) => WALL(i) - 0.0022);
    this.sideOutline = offsetPolyline(this.bore, (i) => WALL(i) + 0.0012);
    this.boreAng = this.bore.map((p) => Math.atan2(p[1], p[0]));
    this.partsList = [];
    this.plugs = [];
    this.build();
    this.update(0, 0);
  }

  /** bore radius (to the epitrochoid) at world polar angle a */
  boreRadius(a) {
    let best = 1e9;
    let r = 0;
    for (let i = 0; i < NBORE; i += 12) {
      const d = Math.abs(wrapPi(this.boreAng[i] - a));
      if (d < best) {
        best = d;
        r = Math.hypot(this.bore[i][0], this.bore[i][1]);
      }
    }
    return r;
  }

  part(id, opts) {
    const g = opts.group;
    this.root.add(g);
    this.registry.add(id, opts);
    this.partsList.push(id);
    return g;
  }

  build() {
    const { m } = this;
    const alu = (c, rough = 0.52) => m.standard(c, {
      roughness: rough, metalness: 0.72, roughnessMap: m.castRoughness, normalMap: m.castNormal, normalScale: 0.5, envMapIntensity: 0.7,
    });
    this.alu = alu;
    this.mat = {
      cover: alu(0xa6a9a8),
      fh: alu(0xb3b5b4),
      rh: alu(0x4f5357, 0.58),
      liner: m.chrome(0xdcc88c),
      ih: alu(0xa9abab),
      rear: alu(0xb3b5b4),
      rcover: alu(0xa6a9a8),
      gasketF: m.rubber(0x202122), gasketR1: m.rubber(0x202122), gasketI: m.rubber(0x202122),
      gasketR2: m.rubber(0x202122), gasketRe: m.rubber(0x202122), gasketRC: m.rubber(0x202122),
      port: m.plastic(0x0e0f10, 0.8),
      rotor: m.castIron(0x9a9ea1),
      seal: m.forgedSteel(0xb9bcbf),
      sealRing: m.stainless(0xd0d0cc),
      gear: m.forgedSteel(0xa8adb0),
      gearR: m.forgedSteel(0xb5b9bc),
      bearing: m.darkSteel(0x3e4144),
      shaft: m.forgedSteel(0x8d9296),
      lobe: m.forgedSteel(0x9a9fa3),
      weight: m.darkSteel(0x5a5f63),
      chrome: m.chrome(0xd6d6d0),
      stud: m.stainless(0xc3c3be),
      pan: m.wrinkle(0x1a1c1e),
      panFlange: m.castAluminum(0x9c9f9f),
      mount: m.darkSteel(0x4a5054),
      isolator: m.rubber(0x1a1b1c),
    };
    this.buildHousings();
    this.buildRotors();
    this.buildShaftAndGears();
    this.buildStuds();
    this.buildMounts();
    this.buildPan();
    buildFront(this);
    buildRear(this);
    buildPlumbing(this);
    buildExtras(this);
  }

  // ------------------------------------------------------------------ housings
  housingOutline() {
    return this.boreOuter;
  }

  coolantHoles(rotor) {
    const holes = [];
    const cool = offsetPolyline(this.bore, 0.0105);
    for (const s of arcSamples(cool, 22, 0.5)) holes.push(circlePts(s.x, s.y, 0.0045, 12));
    const stud = offsetPolyline(this.bore, 0.0185);
    this.studPos = arcSamples(stud, 16, 0);
    for (const s of this.studPos) holes.push(circlePts(s.x, s.y, 0.0048, 10));
    return holes;
  }

  studBosses(z0, z1) {
    const list = this.studPos.map((p) => {
      const c = zCyl(0.0112, 0.0112, z1 - z0, 16);
      c.translate(p.x, p.y, (z0 + z1) / 2);
      return c;
    });
    return merged(list);
  }

  buildHousings() {
    const { mat } = this;
    const outline = this.housingOutline();
    const linerIn = this.bore;
    const linerOut = offsetPolyline(this.bore, 0.0022);
    const shellsCommon = (g) => g;
    const specs = {
      front: ['front-housing', 'Front side housing', Z.fh0, Z.fh1, mat.fh, mat.gasketF, [0, 0, -0.2]],
      ih: ['intermediate-housing', 'Intermediate housing', Z.ih0, Z.ih1, mat.ih, mat.gasketI, [0, 0, 0]],
      rear: ['rear-housing', 'Rear side housing', Z.rh0, Z.rh1, mat.rear, mat.gasketRe, [0, 0, 0.2]],
    };
    this.housingGroups = {};
    // side / intermediate housings
    for (const key of ['front', 'ih', 'rear']) {
      const [id, name, z0, z1, material, gasket, expl] = specs[key];
      const g = new THREE.Group();
      const holes = [];
      for (const s of this.coolantHoles()) holes.push(s);
      const geo = extrudeBetween(key === 'ih' ? outline : this.sideOutline, holes.slice(22), z0 + GAP, z1 - GAP, 0.0008);
      g.add(mesh(geo, material));
      // gasket plates
      const inset = offsetPolyline(outline, -0.0012);
      const zs = key === 'front' ? [Z.fh1] : key === 'ih' ? [Z.ih0, Z.ih1] : [Z.rh0];
      for (const zz of zs) g.add(mesh(extrudeBetween(inset, [], zz - GAP, zz + GAP, 0), gasket));
      // central bearing boss (outer face) and cast ribs
      const outerZ = key === 'front' ? z0 : key === 'rear' ? z1 : null;
      g.add(mesh(this.studBosses(z0 + GAP, z1 - GAP), material));
      g.userData.mats = [material, gasket];
      this.housingGroups[key] = g;
      const part = this.part(id, {
        name,
        subtitle: key === 'ih' ? 'Cast aluminium, twin side-port plate' : 'Cast aluminium, stationary gear + side ports',
        description: key === 'ih'
          ? 'The intermediate housing separates the two rotor chambers and carries the shaft main bearing, rotor-facing intake and exhaust side ports for both rotors.'
          : 'Side housing closes the rotor chamber. It carries the main bearing, the stationary gear, the oil seal contact faces and (Renesis) the side exhaust ports.',
        specs: [['MATERIAL', 'ALUMINIUM'], ['THICKNESS', key === 'ih' ? '25 mm' : '35 mm'], ['PORTS', '2 EXHAUST + INTAKE']],
        group: g,
        explode: expl,
        shellMaterials: [material, gasket],
        category: 'HOUSING',
      });
    }
    // rotor housings
    [[Z.r1a, Z.r1b, 'rotor-housing-1', 'Rotor housing 1', mat.rh, mat.gasketR1], [Z.r2a, Z.r2b, 'rotor-housing-2', 'Rotor housing 2', null, mat.gasketR2]].forEach(([z0, z1, id, name, mt, gk], idx) => {
      const material = mt ?? this.alu(0x4f5357, 0.58);
      (this.rhMats ||= [])[idx] = material;
      const linerMat = idx === 0 ? mat.liner : this.m.chrome(0xdcc88c);
      const g = new THREE.Group();
      const holes = [circlePts(0, 0, 0.001, 3)];
      const bh = offsetPolyline(this.bore, 0.0021);
      const all = [bh, ...this.coolantHoles()];
      const geo = extrudeBetween(this.rhOutline, all, z0 + GAP, z1 - GAP, 0.0008);
      g.add(mesh(geo, material));
      g.add(mesh(this.studBosses(z0 + GAP, z1 - GAP), material));
      // chrome trochoid wall: ring from epitrochoid out to +2.2 mm
      const wall = extrudeBetween(linerOut, [linerIn], z0 + GAP * 1.4, z1 - GAP * 1.4, 0);
      const wm = mesh(wall, linerMat, 0, 0, 0, false);
      wm.userData.isLiner = true;
      g.add(wm);
      const liner = { mesh: wm, pts: new Float32Array(this.bore.flat()) };
      if (idx === 0) this.liner = liner;
      // gasket plates between rotor housing and neighbours
      this.housingGroups[idx === 0 ? 'rh1' : 'rh2'] = g;
      const cx = this.chamberGlowBuild(g, idx);
      this.part(id, {
        name,
        subtitle: 'Epitrochoid bore, 80 mm wide',
        description: 'Aluminium rotor housing with the chrome-plated epitrochoid wall the three apex seals sweep. Coolant passages run through the casting; two spark plugs (leading and trailing) screw in near the minor axis.',
        specs: [['BORE CURVE', 'EPITROCHOID'], ['WIDTH', '80 mm'], ['R / e', '105 / 15 mm']],
        group: g,
        explode: [0, 0, idx === 0 ? -0.09 : 0.09],
        shellMaterials: [material, linerMat, gk],
        category: 'HOUSING',
      });
    });
    this.buildPorts();
  }

  /** dark port windows on the rotor-facing faces of the side / intermediate housings */
  buildPorts() {
    const { mat } = this;
    const faces = [
      ['front', Z.fh1 - 0.0005, 1],
      ['ih', Z.ih0 + 0.0005, -1],
      ['ih', Z.ih1 - 0.0005, 1],
      ['rear', Z.rh0 + 0.0005, -1],
    ];
    const slot = (cx, cy, w, h, ang, rot) => {
      const s = new THREE.Shape();
      const r = Math.min(w, h) / 2.2;
      s.moveTo(-w / 2 + r, -h / 2);
      s.lineTo(w / 2 - r, -h / 2);
      s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
      s.lineTo(w / 2, h / 2 - r);
      s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
      s.lineTo(-w / 2 + r, h / 2);
      s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
      s.lineTo(-w / 2, -h / 2 + r);
      s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
      const g = new THREE.ShapeGeometry(s, 4);
      g.rotateZ(ang);
      g.translate(cx, cy, 0);
      return g;
    };
    const defs = [
      // exhaust (low left side), 2 slots per face
      { a: 205, ro: 0.026, w: 0.024, h: 0.030 },
      { a: 232, ro: 0.027, w: 0.024, h: 0.030 },
      // intake (low right side)
      { a: 322, ro: 0.026, w: 0.030, h: 0.020 },
      { a: 296, ro: 0.027, w: 0.030, h: 0.020 },
    ];
    for (const [key, z, dir] of faces) {
      const geos = defs.map((d) => {
        const a = d.a * DEG;
        const r = this.boreRadius(a) - d.ro;
        return slot(Math.cos(a) * r, Math.sin(a) * r, d.w, d.h, a - Math.PI / 2);
      });
      const g = merged(geos);
      if (dir < 0) g.rotateY(Math.PI);
      const mm = mesh(g, mat.port, 0, 0, z, false);
      this.housingGroups[key].add(mm);
    }
  }

  chamberGlowBuild(group, idx) {
    // three chamber glow fans per rotor, rebuilt each frame (6 materials in total)
    const zc = ROTOR_Z[idx];
    for (let k = 0; k < 3; k += 1) {
      const mt = new THREE.MeshBasicMaterial({
        color: 0xff7a1f, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      });
      const geo = new THREE.BufferGeometry();
      const n = 41 + 41;
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      const idxs = [];
      for (let i = 1; i < n - 1; i += 1) idxs.push(0, i, i + 1);
      geo.setIndex(idxs);
      const mh = new THREE.Mesh(geo, mt);
      mh.frustumCulled = false;
      mh.renderOrder = 5;
      mh.position.z = zc + (idx === 0 ? 0 : 0) - 0; // local to the housing group's frame (group at origin)
      group.add(mh);
      this.glow.push({ idx, k, mesh: mh, mat: mt });
    }
  }

  // ------------------------------------------------------------------ rotors
  buildRotors() {
    const { mat } = this;
    const outline = rotorOutline(POCKET, 40);
    this.rotorOutlinePts = outline;
    const ring = offsetPolyline(outline, -0.0024);
    const ring2 = offsetPolyline(outline, -0.0052);
    for (let idx = 0; idx < 2; idx += 1) {
      const holder = new THREE.Group();
      holder.position.z = ROTOR_Z[idx];
      const pivot = new THREE.Group();
      holder.add(pivot);
      const half = ROTOR_T / 2;
      const body = mesh(extrudeBetween(outline, [circlePts(0, 0, 0.0482, 64)], -half, half, 0.0012), mat.rotor);
      pivot.add(body);
      // raised side-seal rails + oil seal rings on both faces
      const rails = [];
      for (const s of [-1, 1]) {
        rails.push(extrudeBetween(ring, [ring2], s > 0 ? half - 0.0002 : -half - 0.0008, s > 0 ? half + 0.0008 : -half + 0.0002, 0));
        rails.push(extrudeBetween(circlePts(0, 0, 0.0545, 64), [circlePts(0, 0, 0.0515, 64)], s > 0 ? half - 0.0002 : -half - 0.0008, s > 0 ? half + 0.0008 : -half + 0.0002, 0));
      }
      pivot.add(mesh(merged(rails), mat.sealRing));
      // corner seals (6) as merged cylinders
      const corners = [];
      for (let k = 0; k < 3; k += 1) {
        const a = (TAU * k) / 3;
        const c = zCyl(0.0042, 0.0042, ROTOR_T + 0.0006, 12);
        c.translate(Math.cos(a) * (R - 0.0072), Math.sin(a) * (R - 0.0072), 0);
        corners.push(c);
      }
      pivot.add(mesh(merged(corners), mat.seal));
      // apex seals (3, individually posed)
      const seals = [];
      for (let k = 0; k < 3; k += 1) {
        const g = new THREE.BoxGeometry(0.0056, 0.0034, ROTOR_T - 0.0008);
        g.translate(-0.0028, 0, 0); // tip at x = 0 (local), radial outwards
        const s = mesh(g, mat.seal);
        const a = (TAU * k) / 3;
        s.position.set(Math.cos(a) * R, Math.sin(a) * R, 0);
        s.rotation.z = a;
        s.userData.tip = new THREE.Vector3(0, 0, 0);
        pivot.add(s);
        seals.push(s);
      }
      // internal gear ring on the face toward the stationary gear
      const side = idx === 0 ? -1 : 1;
      const th0 = idx === 1 ? Math.PI : 0;
      const psi0 = th0 + Math.PI; // pitch point world angle at theta = 0
      const phi0 = th0 / 3;
      const delta = psi0 - phi0 - Math.PI / GEAR.rotorTeeth;
      const add = 0.00176;
      const ded = 0.0022;
      const gz0 = side < 0 ? -half : half - 0.0121;
      const gearGeo = extrudeBetween(circlePts(0, 0, 0.0505, 64), [toothOutline(GEAR.rotorTeeth, GEAR.rotorPitch, add, ded, delta, true)], gz0, gz0 + 0.0121, 0.0003);
      const gearMesh = mesh(gearGeo, mat.gearR);
      gearMesh.userData.teeth = { n: GEAR.rotorTeeth, phase: delta, pitch: GEAR.rotorPitch };
      pivot.add(gearMesh);
      // lobe bearing sleeve (dark ring between lobe and rotor)
      pivot.add(mesh(extrudeBetween(circlePts(0, 0, 0.0482, 48), [circlePts(0, 0, 0.0456, 48)], -0.0265, 0.0265, 0), mat.bearing, 0, 0, 0, false));
      // pocket highlight is part of the outline; ids for checks
      pivot.userData.idx = idx;
      this.rotors.push({ idx, holder, pivot, body, seals, gear: gearMesh, profile: outline, delta });
      this.part(`rotor-${idx + 1}`, {
        name: `Rotor ${idx + 1}`,
        subtitle: 'Triangular rotor, 3 apex seals, internal gear',
        description: 'Three-flank rotor orbiting on the eccentric lobe at one third of shaft speed. Each flank carries a combustion recess; apex, side and corner seals ride the housing, and the internal ring gear walks around the stationary gear.',
        specs: [['FACES', '3 (A/B/C)'], ['ROTATION', 'SHAFT / 3'], ['SEALS', '3 APEX · 3 SIDE · 3 CORNER'], ['CHAMBER', '654.7 cc']],
        group: holder,
        explode: [0, 0, idx === 0 ? -0.17 : 0.17],
        shellMaterials: [],
        category: 'ROTOR',
      });
    }
  }

  // ------------------------------------------------------------------ shaft + stationary gears
  buildShaftAndGears() {
    const { mat } = this;
    const g = new THREE.Group();
    const spin = new THREE.Group();
    g.add(spin);
    this.shaftSpin = spin;
    // main journal
    spin.add(mesh(zCyl(0.0235, 0.0235, 0.30, 32), mat.shaft, 0, 0, 0.0));
    spin.add(mesh(zCyl(0.021, 0.021, 0.10, 24), mat.shaft, 0, 0, -0.205));
    // lobes
    this.lobes = [];
    ROTOR_Z.forEach((zc, idx) => {
      const lx = idx === 0 ? E : -E;
      const lobe = mesh(zCyl(0.0455, 0.0455, 0.052, 48), mat.lobe, lx, 0, zc);
      lobe.userData.centre = new THREE.Vector3(0, 0, 0);
      spin.add(lobe);
      this.lobes.push(lobe);
      // oil-hole accent
      spin.add(mesh(zCyl(0.0467, 0.0467, 0.004, 48), mat.bearing, lx, 0, zc - 0.0278, false));
      spin.add(mesh(zCyl(0.0467, 0.0467, 0.004, 48), mat.bearing, lx, 0, zc + 0.0278, false));
      // counterweights (balance) outboard of each rotor
      const zw = idx === 0 ? -0.1105 : 0.1105;
      const w = mesh(zCyl(0.052, 0.052, 0.014, 40), mat.weight, -lx * 0.55, 0, zw);
      spin.add(w);
      const web = mesh(zCyl(0.04, 0.04, 0.03, 32), mat.weight, lx * 0.0, 0, idx === 0 ? -0.075 : 0.075);
      void web;
    });
    // middle web between lobes
    spin.add(mesh(zCyl(0.034, 0.034, 0.03, 28), mat.weight, 0, 0, 0));
    this.part('eccentric-shaft', {
      name: 'Eccentric shaft',
      subtitle: 'Two lobes 180° apart, counterweights',
      description: 'The output shaft of the Wankel. Each rotor rides a lobe offset 15 mm from the shaft axis; the two lobes sit 180° apart so one combustion occurs every 180° of shaft rotation. The shaft turns three times per rotor revolution.',
      specs: [['LOBES', '2 · 180° APART'], ['ECCENTRICITY', '15 mm'], ['RATIO', '3 : 1 TO ROTOR']],
      group: g,
      explode: [0, 0, 0],
      shellMaterials: [],
      category: 'CRANK',
    });
    this.spinners.push(spin);
    // stationary gears
    [-1, 1].forEach((side) => {
      const sg = new THREE.Group();
      const zFace = side < 0 ? Z.fh1 - GAP : Z.rh0 + GAP;
      const z0 = side < 0 ? zFace : zFace - 0.0121;
      const geo = extrudeBetween(toothOutline(GEAR.statTeeth, GEAR.statPitch, 0.00176, 0.0022, 0, false), [circlePts(0, 0, 0.0245, 40)], z0, z0 + 0.0121, 0.0003);
      const gm = mesh(geo, mat.gear);
      gm.userData.teeth = { n: GEAR.statTeeth, phase: 0, pitch: GEAR.statPitch };
      sg.add(gm);
      const hubZ = side < 0 ? zFace - 0.002 : zFace + 0.002;
      sg.add(mesh(zCyl(0.036, 0.036, 0.004, 40), mat.bearing, 0, 0, hubZ));
      this.statGears.push({ side, mesh: gm });
      this.part(side < 0 ? 'stationary-gear-front' : 'stationary-gear-rear', {
        name: side < 0 ? 'Stationary gear (front)' : 'Stationary gear (rear)',
        subtitle: '34 teeth, pitch radius 30 mm',
        description: 'Fixed external gear bolted to the side housing, concentric with the shaft. The rotor internal gear (51 teeth, pitch radius 45 mm) rolls around it, fixing rotor phase at exactly one third of shaft speed.',
        specs: [['TEETH', '34 : 51'], ['PITCH RADII', '30 / 45 mm'], ['RATIO', '2 : 3']],
        group: sg,
        explode: [0, 0, side < 0 ? -0.2 : 0.2],
        shellMaterials: [],
        category: 'GEARS',
      });
    });
  }

  // ------------------------------------------------------------------ studs
  buildStuds() {
    const { mat } = this;
    const g = new THREE.Group();
    const len = Z.rc1 - Z.fc0 + 0.012;
    const rodGeo = zCyl(0.0048, 0.0048, len, 10);
    const rods = new THREE.InstancedMesh(rodGeo, mat.stud, this.studPos.length);
    const mtx = new THREE.Matrix4();
    this.studPos.forEach((s, i) => rods.setMatrixAt(i, mtx.makeTranslation(s.x, s.y, (Z.fc0 + Z.rc1) / 2)));
    rods.castShadow = true;
    g.add(rods);
    // nuts on both ends
    const nutTf = [];
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
    const qb = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
    this.studPos.forEach((s) => {
      nutTf.push({ position: V3(s.x, s.y, Z.fc0 - 0.001), quaternion: q, scale: 1.25 });
      nutTf.push({ position: V3(s.x, s.y, Z.rc1 + 0.001), quaternion: qb, scale: 1.25 });
    });
    g.add(boltField(nutTf, mat.chrome));
    this.part('tie-rods', {
      name: 'Tie rods & nuts',
      subtitle: '16 through-studs clamp the stack',
      description: 'A ring of long through-studs runs the full length of the housing stack, clamping the covers, side housings, rotor housings and intermediate housing together.',
      specs: [['COUNT', '16'], ['LENGTH', '315 mm'], ['FINISH', 'ZINC-NICKEL']],
      group: g,
      explode: [0, 0, 0],
      shellMaterials: [],
      category: 'FASTENERS',
    });
  }

  // ------------------------------------------------------------------ mounts
  buildMounts() {
    const { mat } = this;
    const g = new THREE.Group();
    for (const side of [-1, 1]) {
      for (const z of [-0.08, 0.08]) {
        const mnt = new THREE.Group();
        g.add(mnt);
        mnt.add(mesh(roundedBox(0.1, 0.022, 0.12, 0.006, 2), mat.mount, side * 0.2375, -0.035, z));
        const gp = [[0.13, 0.035], [0.152, 0.035], [0.27, -0.024], [0.27, -0.046], [0.13, -0.046]].map(([x, y]) => [side * x, y]);
        if (side < 0) gp.reverse();
        mnt.add(mesh(extrudeBetween(gp, [], z - 0.008, z + 0.008, 0.002), mat.mount));
        mnt.add(mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.026, 20), mat.isolator, side * 0.227, -0.053, z));
        mnt.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.075, 10), mat.chrome, side * 0.227, -0.05, z));
      }
    }
    this.part('mounts', {
      name: 'Engine mounts',
      subtitle: 'Cast brackets + rubber isolators',
      description: 'Four cast arms bolted to the rotor housings land on the dyno cradle isolators.',
      specs: [['COUNT', '4'], ['ISOLATOR', 'RUBBER PUCK'], ['PADS', '± 228 mm · ± 80 mm']],
      group: g,
      explode: [0, -0.06, 0],
      shellMaterials: [],
      category: 'MOUNT',
    });
  }

  // ------------------------------------------------------------------ oil pan
  buildPan() {
    const { mat } = this;
    const g = new THREE.Group();
    const w = 0.22;
    const d = 0.30;
    const shape = new THREE.Shape();
    const r = 0.03;
    shape.moveTo(-w / 2 + r, -d / 2);
    shape.lineTo(w / 2 - r, -d / 2);
    shape.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r);
    shape.lineTo(w / 2, d / 2 - r);
    shape.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2);
    shape.lineTo(-w / 2 + r, d / 2);
    shape.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r);
    shape.lineTo(-w / 2, -d / 2 + r);
    shape.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 6 });
    geo.rotateX(Math.PI / 2); // extrude toward -y after rotation => y in [-depth, 0]
    geo.translate(0, -0.088, 0);
    geo.computeVertexNormals();
    g.add(mesh(geo, mat.pan));
    // top flange
    g.add(mesh(roundedBox(0.235, 0.012, 0.315, 0.004, 2), mat.panFlange, 0, -0.078, 0));
    // deeper sump pocket + cast ribs along the pan sides
    g.add(mesh(roundedBox(0.2, 0.05, 0.12, 0.014, 3), mat.pan, 0.0, -0.17, -0.06));
    const ribG = [];
    for (let i = 0; i < 6; i += 1) ribG.push(roundedBox(0.003, 0.05, 0.02, 0.001, 1).translate(i % 2 ? 0.1105 : -0.1105, -0.125, -0.11 + i * 0.045));
    g.add(mesh(merged(ribG), mat.panFlange));
    // drain plug
    g.add(mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.01, 6), mat.chrome, 0.06, -0.182, 0.06));
    this.part('oil-pan', {
      name: 'Oil pan',
      subtitle: 'Stamped steel sump',
      description: 'Wet sump below the housing stack; the engine oil also feeds the oil metering pump that injects oil into the combustion chambers.',
      specs: [['TYPE', 'WET SUMP'], ['CAPACITY', '≈ 4.7 L']],
      group: g,
      explode: [0, -0.12, 0],
      shellMaterials: [mat.pan, mat.panFlange],
      category: 'LUBRICATION',
    });
  }

  // ------------------------------------------------------------------ update
  update(dt, rpm) {
    this.crankAngle += (rpm / 60) * TAU * dt;
    this.pose();
  }

  pose() {
    const th = this.crankAngle;
    this.shaftSpin.rotation.z = th;
    for (const s of this.spinners) s.rotation.z = th;
    for (const d of this.driven || []) d.o.rotation.z = th * d.k;
    for (const r of this.rotors) {
      const p = rotorPose(th, r.idx);
      r.pivot.position.set(p.cx, p.cy, 0);
      r.pivot.rotation.z = p.phi;
    }
    this.poseGlow();
  }

  poseGlow() {
    const th = this.crankAngle;
    for (const gl of this.glow) {
      const p = rotorPose(th, gl.idx);
      const k = gl.k;
      const cs = Math.cos(p.phi);
      const sn = Math.sin(p.phi);
      const fl = flankPoints(k, POCKET, 40);
      const pos = gl.mesh.geometry.attributes.position;
      let n = 0;
      for (let i = 0; i < fl.length; i += 1) {
        pos.setXYZ(n, p.cx + fl[i][0] * cs - fl[i][1] * sn, p.cy + fl[i][0] * sn + fl[i][1] * cs, 0);
        n += 1;
      }
      const t0 = p.phi + (TAU * k) / 3;
      for (let i = 40; i >= 0; i -= 1) {
        const tt = t0 + ((TAU / 3) * i) / 40;
        pos.setXYZ(n, R * Math.cos(tt) + E * Math.cos(3 * tt), R * Math.sin(tt) + E * Math.sin(3 * tt), 0);
        n += 1;
      }
      pos.needsUpdate = true;
      gl.mesh.position.z = ROTOR_Z[gl.idx];
      // time since ignition of this face (shaft deg), power stroke = first 270 deg
      const chip = CHIPS.find((c) => FACE_OF[c][0] === gl.idx && FACE_OF[c][1] === k);
      const ign = igniteAngle(gl.idx, k);
      const tau = mod(th - ign, 6 * Math.PI) / DEG;
      let a = 0;
      if (tau < 270) a = Math.min(1, tau / 12) * Math.exp(-tau / 95);
      const comp = tau > 1000 || tau < 0 ? 0 : 0;
      void chip; void comp;
      gl.mat.opacity = 0.55 * a;
      gl.mat.color.setHSL(0.06 + 0.035 * (1 - a), 1, 0.52);
    }
  }

  dispose() {
    this.scene.remove(this.root);
    disposeObject(this.root);
  }
}
