import * as THREE from 'three';
import {
  addMesh, roundedBox, extrudeCentered, boltField, makeSpringGeometry,
} from '../../kit/geometry.js';
import { makeLabelTexture } from '../../kit/materials.js';
import { DIM, CYL, LOBES, intakePeak, exhaustPeak, bump } from './config.js';
import { DEG, TAU, V, xf, merge, zCyl, xCyl, basisQuat } from './util.js';

const UPV = V(0, 1, 0);
const MAIN_Z = [-0.178, -0.112, -0.045, 0.045, 0.112, 0.178];

function finStack(e, group, sign, c) {
  const cast = e.bankMats.cast;
  const headMat = e.bankMats.head;
  const barrelFins = [];
  const headFins = [];
  // Dense, thin, integral-looking fins: 22 on the barrel, 14 on the head.
  for (let i = 0; i < 22; i += 1) {
    const x = 0.085 + i * 0.0052;
    const r = 0.055 + (i > 17 ? 0.001 : 0);
    barrelFins.push(xf(xCyl(r, r, 0.0024, 40), { p: [sign * x, 0, c.z] }));
  }
  for (let i = 0; i < 14; i += 1) {
    const x = 0.204 + i * 0.0041;
    headFins.push(xf(xCyl(0.0555, 0.0555, 0.0022, 40), { p: [sign * x, 0, c.z] }));
  }
  addMesh(group, merge(barrelFins), cast, [0, 0, 0]);
  addMesh(group, merge(headFins), headMat, [0, 0, 0]);
}

/** Two banks of three finned barrels and heads, plus exposed pushrod tubes. */
export function buildBanks(e) {
  const m = e.mats;
  const cast = m.castAluminum(0xb4b7b2);
  const head = m.castAluminum(0xb8bbb6);
  const machined = m.machinedAluminum(0xc8cbc5);
  const bolt = m.forgedSteel(0xa9adab);
  const tube = m.forgedSteel(0x8f9493);
  const heat = m.standard(0x8f7b5c, { roughness: 0.66, metalness: 0.62, envMapIntensity: 0.7 });
  e.bankMats = { cast, head, machined, bolt, tube, heat };

  for (const sign of [-1, 1]) {
    const group = new THREE.Group();
    e.root.add(group);
    const bodies = [];
    const detail = [];
    for (const c of CYL.filter((cc) => cc.sign === sign)) {
      // Barrel casting and head casting, with a gasket line between them.
      bodies.push(xf(xCyl(0.053, 0.053, 0.118, 40), { p: [sign * 0.139, 0, c.z] }));
      bodies.push(xf(xCyl(0.058, 0.058, 0.052, 40), { p: [sign * 0.227, 0, c.z] }));
      detail.push(xf(xCyl(0.0595, 0.0595, 0.0024, 40), { p: [sign * 0.202, 0, c.z] }));
      // Barrel base flange bolts and head nuts.
      for (const a of [0, 90, 180, 270]) {
        const r = a * DEG;
        detail.push(xf(zCyl(0.0042, 0.0042, 0.008, 10), {
          p: [sign * 0.083, Math.sin(r) * 0.053, c.z + Math.cos(r) * 0.053], r: [0, Math.PI / 2, 0],
        }));
        detail.push(xf(zCyl(0.0046, 0.0046, 0.008, 6), {
          p: [sign * 0.254, Math.sin(r) * 0.048, c.z + Math.cos(r) * 0.048], r: [0, Math.PI / 2, 0],
        }));
      }
      finStack(e, group, sign, c);
    }
    addMesh(group, merge(bodies), cast, [0, 0, 0]);
    addMesh(group, merge(detail), machined, [0, 0, 0]);

    // Exposed pushrod tubes running from the case to each head (two per cylinder).
    const tubes = [];
    for (const c of CYL.filter((cc) => cc.sign === sign)) {
      for (const yy of [-1, 1]) {
        const a = V(sign * 0.084, yy * 0.042, c.z - 0.016);
        const b = V(sign * 0.207, yy * 0.037, c.z - 0.016);
        const dir = b.clone().sub(a);
        const len = dir.length();
        const g = new THREE.CylinderGeometry(0.0052, 0.0052, len, 14);
        const q = new THREE.Quaternion().setFromUnitVectors(UPV, dir.clone().normalize());
        g.applyQuaternion(q);
        g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
        tubes.push(g);
        tubes.push(xf(zCyl(0.0085, 0.0085, 0.008, 16), { p: [sign * 0.09, yy * 0.042, c.z - 0.016], r: [0, Math.PI / 2, 0] }));
      }
    }
    addMesh(group, merge(tubes), tube, [0, 0, 0]);

    e.registry.add(`bank-${sign < 0 ? 'left' : 'right'}`, {
      name: `${sign < 0 ? 'Left' : 'Right'} Cylinder Bank`,
      subtitle: '3 × 100 MM · DENSE CAST FINS',
      description:
        `Three horizontally opposed air-cooled cylinders with integral cast cooling fins on both barrel and head, Nikasil/Alusil bores and exposed pushrod tubes. Cylinders ${sign < 0 ? '1–3' : '4–6'}.`,
      specs: ['100 × 76.4 mm · 360 cc/cyl', '22 barrel + 14 head fins', 'Nikasil / Alusil bore', '2 pushrod tubes/cyl'],
      group,
      explode: [sign * 0.34, 0, 0],
      shellMaterials: [cast, head, machined, tube, heat],
      anchor: [sign * 0.2, 0, 0],
    });
  }
}

function valveGeo(headR) {
  const R = headR;
  return new THREE.LatheGeometry([
    [0, 0], [R, 0], [R, 0.0016], [R * 0.55, 0.0055], [0.004, 0.010],
    [0.004, 0.071], [0.0095, 0.072], [0.0095, 0.0765], [0.004, 0.0775],
    [0.004, 0.082], [0, 0.082],
  ].map(([r, y]) => new THREE.Vector2(r, y)), 30);
}

function lobeGeo(lift, half, width) {
  const pts = [];
  const N = 128;
  const base = 0.013;
  for (let i = 0; i < N; i += 1) {
    const th = (i / N) * TAU;
    const d = Math.min(th, TAU - th);
    const r = base + (d >= half ? 0 : lift * ((1 + Math.cos((Math.PI * d) / half)) / 2) ** 1.35);
    pts.push(new THREE.Vector2(Math.cos(th) * r, Math.sin(th) * r));
  }
  return extrudeCentered(new THREE.Shape(pts), width, 0.0005, 1, 6);
}

/** Twelve valves (2/cyl), their springs/finger followers and one SOHC per bank. */
export function buildValvetrain(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const vi = m.forgedSteel(0xb2b6b6);
  const ve = m.forgedSteel(0x8d9194);
  const spring = m.forgedSteel(0xc3c6c5);
  const rocker = m.castAluminum(0xa2a6a4);
  const camMat = m.forgedSteel(0x5c6063);
  const journal = m.forgedSteel(0xb0b4b4);
  const sprocket = m.darkSteel(0x7a7f81);

  const vt = { valves: [], springs: [], rockers: [], cams: {}, group };
  const camGroup = new THREE.Group();
  e.root.add(camGroup);
  const gI = valveGeo(DIM.intakeValve / 2);
  const gE = valveGeo(DIM.exhaustValve / 2);
  const springGeo = makeSpringGeometry(0.030, 0.0078, 5);
  const rockerGeo = extrudeCentered(new THREE.Shape([
    [-0.005, 0.002], [0.006, 0.002], [0.009, 0.016], [0.004, 0.059],
    [-0.004, 0.059], [-0.008, 0.016],
  ].map(([x, y]) => new THREE.Vector2(x, y))), 0.006, 0.0008, 1, 8);

  for (const sign of [-1, 1]) {
    const cg = new THREE.Group();
    cg.position.set(sign * 0.226, 0.064, 0);
    camGroup.add(cg);
    vt.cams[sign] = { group: cg, lobes: [] };
    const shaft = zCyl(0.011, 0.011, 0.362, 24);
    cg.add(new THREE.Mesh(shaft, journal));
    const jgs = [];
    for (const z of MAIN_Z) jgs.push(xf(zCyl(0.014, 0.014, 0.014, 24), { p: [0, 0, z] }));
    cg.add(new THREE.Mesh(merge(jgs), journal));
    // Half-speed chain sprocket at the fan end of each bank.
    const spr = new THREE.Mesh(extrudeCentered(new THREE.Shape(
      Array.from({ length: 96 }, (_, i) => {
        const a = (i / 96) * TAU;
        const r = i % 4 < 2 ? 0.034 : 0.037;
        return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
      }),
    ), 0.010, 0.0008, 1, 2), sprocket);
    spr.position.z = -0.196;
    cg.add(spr);

    for (const c of CYL.filter((cc) => cc.sign === sign)) {
      for (const kind of ['intake', 'exhaust']) {
        const yy = kind === 'intake' ? 1 : -1;
        const dir = V(sign * Math.cos(DIM.valveTilt), yy * Math.sin(DIM.valveTilt), 0).normalize();
        const base = V(sign * 0.214, yy * 0.025, c.z);
        const vg = new THREE.Group();
        vg.position.copy(base);
        vg.quaternion.setFromUnitVectors(UPV, dir);
        const vm = new THREE.Mesh(kind === 'intake' ? gI : gE, kind === 'intake' ? vi : ve);
        vm.castShadow = true;
        vg.add(vm);
        group.add(vg);
        const v = { cyl: c, side: kind, group: vg, base: base.clone(), dir, lift: 0 };
        vt.valves.push(v);

        const sp = new THREE.Mesh(springGeo, spring);
        sp.position.copy(base).addScaledVector(dir, 0.020);
        sp.quaternion.copy(vg.quaternion);
        sp.castShadow = true;
        group.add(sp);
        vt.springs.push({ mesh: sp, valve: v, rest: 0.030 });

        // Finger follower: sits under the cam, reaches the valve stem tip.
        const rg = new THREE.Group();
        rg.position.set(sign * 0.226, 0.064, c.z);
        rg.rotation.z = yy > 0 ? Math.PI * 0.98 : Math.PI * 1.02;
        const rm = new THREE.Mesh(rockerGeo, rocker);
        rm.castShadow = true;
        rg.add(rm);
        group.add(rg);
        vt.rockers.push({ valve: v, group: rg, yy });

        // Cam lobe: tip at local +X; rotate so it points down at peak lift.
        const cfg = kind === 'intake' ? LOBES.intake : LOBES.exhaust;
        const peak = kind === 'intake' ? intakePeak(c.number) : exhaustPeak(c.number);
        const p = -Math.PI / 2 - peak / 2;
        // Cam lobes repeat every 360 deg of CAM (= 720 deg crank): use half the
        // crank duration angle for the lobe's angular width on the cam.
        const lg = lobeGeo(cfg.lift, cfg.half / 2, 0.009);
        lg.rotateZ(p);
        lg.translate(0, 0, c.z + (kind === 'intake' ? -0.011 : 0.011));
        const lm = new THREE.Mesh(lg, camMat);
        lm.castShadow = true;
        cg.add(lm);
        vt.cams[sign].lobes.push({ kind, peak, half: cfg.half, lift: cfg.lift });
      }
    }
  }
  e.vt = vt;

  e.registry.add('valvetrain', {
    name: 'Valves & Finger Followers',
    subtitle: 'SOHC · 12 VALVES · 45° SEATS',
    description:
      'Twelve valves — one 49 mm intake and one 42.5 mm exhaust per cylinder — on 45 degree seats with 8 mm stems. A single chain-driven cam per bank works both valves through finger followers; hydraulic lash adjusters remove manual valve adjustment.',
    specs: ['12 valves · 2 per cylinder', 'IN 49 / EX 42.5 mm', '12 mm / 11 mm lift', 'IVO 1° BTDC · EVO 45° BBDC'],
    group,
    explode: [0, 0.22, 0],
    shellMaterials: [],
    anchor: [0, 0.07, 0],
  });
  e.registry.add('camshafts', {
    name: 'Camshafts (1 per bank)',
    subtitle: 'SOHC · CHAIN DRIVE · ½ CRANK',
    description:
      'Two single-overhead camshafts, one for each three-cylinder bank, driven by chains at half crank speed. Each carries three intake and three exhaust lobes. This is the air-cooled 993 layout — not the 24-valve DOHC head of the later 996.',
    specs: ['2 cams · 6 lobes each', 'Cam speed = ½ crank', '12 valves total', 'Hydraulic lifters'],
    group: camGroup,
    explode: [0, 0.28, 0],
    shellMaterials: [],
    anchor: [0, 0.07, 0],
  });
}

/** Ribbed alloy valve covers with brass-coloured fasteners and a spec plate. */
export function buildCovers(e) {
  const m = e.mats;
  for (const sign of [-1, 1]) {
    const group = new THREE.Group();
    e.root.add(group);
    const cover = m.castAluminum(0x9da19e);
    const machined = m.machinedAluminum(0xc3c6c1);
    const brass = m.standard(0xb08b3f, { roughness: 0.38, metalness: 0.9, envMapIntensity: 1.1 });
    const gasket = m.plastic(0x242628, 0.62);
    const covers = [];
    const gaskets = [];
    const ribs = [];
    const bolts = [];
    const cylinders = CYL.filter((cc) => cc.sign === sign);

    // One ribbed cover per cylinder, with open gaps exposing the cast head fins.
    for (const c of cylinders) {
      covers.push(xf(roundedBox(0.034, 0.104, 0.082, 0.007, 3), { p: [sign * 0.276, 0, c.z] }));
      gaskets.push(xf(roundedBox(0.003, 0.098, 0.08, 0.001, 1), { p: [sign * 0.257, 0, c.z] }));
      for (let i = 0; i < 3; i += 1) {
        ribs.push(xf(roundedBox(0.004, 0.086, 0.007, 0.0015, 1), { p: [sign * 0.295, 0, c.z - 0.024 + i * 0.024] }));
      }
      for (const dz of [-0.032, 0.032]) {
        for (const y of [-0.042, 0.042]) {
          bolts.push({
            position: V(sign * 0.295, y, c.z + dz),
            quaternion: new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), sign > 0 ? Math.PI / 2 : -Math.PI / 2),
            scale: 1.05,
          });
        }
      }
    }
    addMesh(group, merge(covers), cover, [0, 0, 0]);
    addMesh(group, merge(gaskets), gasket, [0, 0, 0]);
    addMesh(group, merge(ribs), machined, [0, 0, 0]);
    group.add(boltField(bolts, brass));

    // One small spec plate per bank, on the middle cover.
    const tex = makeLabelTexture(['M64 / 3.6', 'SOHC · 12V', 'AIR COOLED'], {
      width: 512, height: 256, bg: '#c8c6b6', accent: '#9d2a1e', fg: '#171817',
    });
    const plateMat = m.standard(0xffffff, { roughness: 0.45, metalness: 0.25, map: tex });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.035), plateMat);
    plate.quaternion.copy(basisQuat(V(0, sign, 0), V(0, 0, 1)));
    plate.position.set(sign * 0.298, 0, 0);
    group.add(plate);

    e.registry.add(`cover-${sign < 0 ? 'left' : 'right'}`, {
      name: `${sign < 0 ? 'Left' : 'Right'} Valve Cover`,
      subtitle: 'RIBBED CAST ALLOY · BRASS FASTENERS',
      description:
        'Ribbed cast-aluminium valve cover sealing the single cam and finger followers, with brass-coloured hex fasteners and a small specification plate. The ribbed finish mirrors the factory 993 covers.',
      specs: ['Ribbed alloy casting', 'Brass hex fasteners', 'Spec plate', 'One cam per bank'],
      group,
      explode: [sign * 0.16, 0.12, 0],
      shellMaterials: [cover, machined, gasket, plateMat, brass],
      anchor: [sign * 0.29, 0, 0],
    });
  }
}

/** Pose cams, valves, springs and followers from crank angle. */
export function poseTop(e, a) {
  const v = e.vt;
  for (const sign of [-1, 1]) {
    const cam = v.cams[sign];
    cam.group.rotation.z = a * DIM.camRatio;
  }
  for (const vv of v.valves) {
    const cfg = vv.side === 'intake' ? LOBES.intake : LOBES.exhaust;
    const peak = vv.side === 'intake' ? intakePeak(vv.cyl.number) : exhaustPeak(vv.cyl.number);
    const l = bump(a - peak, cfg.half) * cfg.lift;
    vv.lift = l;
    vv.group.position.copy(vv.base).addScaledVector(vv.dir, -l); // open = inward
  }
  for (const sp of v.springs) sp.mesh.scale.y = (sp.rest - sp.valve.lift) / sp.rest;
  for (const r of v.rockers) {
    r.group.rotation.z = (r.yy > 0 ? Math.PI * 0.98 : Math.PI * 1.02) - (r.valve.lift / 0.05) * r.yy * 0.18;
  }
}
