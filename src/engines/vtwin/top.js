import * as THREE from 'three';
import {
  addMesh, roundedBox, extrudeCentered, boltField, ringGeometry, gearGeometry,
} from '../../kit/geometry.js';
import { DIM, CYL, DEG, TAU } from './config.js';
import { V, xf, merge, zCyl, circlesHull, loopBand } from './util.js';
import { extrudeX, xCyl } from './bottom.js';
import { LOBE_AZIMUTH, LOBE_HALF, bump, liftFromCam } from './kin.js';
import { camMedallion } from './labels.js';

const Y = V(0, 1, 0);
const QXP = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -Math.PI / 2);

export function bankQuat(c) {
  const b = DIM.bankAngle;
  return new THREE.Quaternion().setFromUnitVectors(Y, V(0, Math.cos(b), c.sign * Math.sin(b)));
}

function bankPoint(c, t, x = 0) {
  const b = DIM.bankAngle;
  return V(c.lane + x, t * Math.cos(b), t * c.sign * Math.sin(b));
}

/** Partial annular cooling fin, truncated on the side facing the V. */
function finGeo(c, r, thickness, cut = 0.86) {
  const start = c.sign > 0 ? Math.PI + cut : cut;
  const g = new THREE.CylinderGeometry(r, r, thickness, 54, 1, false, start, TAU - 2 * cut);
  g.applyQuaternion(bankQuat(c));
  return g;
}

/** Barrel + head castings, dense fin stacks, iron liners and two-piece rocker boxes. */
export function buildHeads(e) {
  const holder = new THREE.Group();
  e.asm.add(holder);
  const m = e.mats;
  const paint = m.wrinkle(0x303537); // dark finned heads, per reference shots 02/05/10
  paint.metalness = 0.55;
  paint.roughness = 0.68;
  const bright = m.castAluminum(0x9ba19f); // machined fin edges
  const cover = m.chrome(0xd6d9d7);
  const coverDark = m.wrinkle(0x191b1d);
  const bolt = m.forgedSteel(0xb9bdbd);
  const liner = m.liner();
  const boot = m.rubber(0x121416);
  const gasket = m.darkSteel(0x555b5e);

  const finMats = { paint, bright, cover, coverDark, bolt, liner, boot, gasket };
  e.headMats = finMats;
  e.heads = {};

  for (const c of CYL) {
    const bank = new THREE.Group();
    holder.add(bank);
    const q = bankQuat(c);

    // finned iron-lined barrel
    const core = new THREE.CylinderGeometry(DIM.barrelR, DIM.barrelR, 0.165, 48, 1);
    core.applyQuaternion(q);
    core.translate(...bankPoint(c, 0.196).toArray());
    addMesh(bank, core, paint);

    const sleeve = new THREE.CylinderGeometry(DIM.linerR, DIM.linerR, 0.17, 40, 1, true);
    sleeve.applyQuaternion(q);
    sleeve.translate(...bankPoint(c, 0.196).toArray());
    const sleeveMesh = new THREE.Mesh(sleeve, liner);
    sleeveMesh.renderOrder = 1;
    bank.add(sleeveMesh);

    const finsDark = [];
    const finsBright = [];
    for (let i = 0; i < 11; i += 1) {
      const t = 0.13 + i * 0.0128;
      const base = finGeo(c, DIM.finR, 0.0064, 1.02);
      base.translate(...bankPoint(c, t).toArray());
      finsDark.push(base);
      const edge = finGeo(c, DIM.finR + 0.001, 0.0022, 1.02);
      edge.translate(...bankPoint(c, t).toArray());
      finsBright.push(edge);
    }
    addMesh(bank, merge(finsDark), paint);
    addMesh(bank, merge(finsBright), bright);

    // head casting with thicker fin stack
    const headCore = new THREE.CylinderGeometry(DIM.headR, DIM.barrelR, 0.078, 48, 1);
    headCore.applyQuaternion(q);
    headCore.translate(...bankPoint(c, 0.307).toArray());
    addMesh(bank, headCore, paint);
    for (let i = 0; i < 7; i += 1) {
      const t = 0.276 + i * 0.0105;
      const g = finGeo(c, DIM.headR + 0.005, 0.0052, 0.92);
      g.translate(...bankPoint(c, t).toArray());
      finsDark.push(g);
    }
    addMesh(bank, merge(finsDark.slice(11)), paint);

    // deck ring, gasket, spark-plug boss, intake/exhaust port flanges
    const deck = ringGeometry(DIM.barrelR + 0.006, DIM.linerR + 0.002, 0.004);
    deck.applyQuaternion(q);
    deck.translate(...bankPoint(c, DIM.deckT).toArray());
    addMesh(bank, deck, gasket);
    const plug = xCyl(0.009, 0.02, 18);
    plug.applyQuaternion(q);
    plug.translate(...bankPoint(c, 0.337, 0.027).toArray());
    addMesh(bank, plug, bolt);
    for (const side of [-1, 1]) {
      const boss = xCyl(0.019, 0.012, 24);
      boss.applyQuaternion(q);
      boss.translate(...bankPoint(c, 0.306, side * 0.056).toArray());
      addMesh(bank, boss, bright);
    }

    // two-piece rocker box: lower casting + ribbed upper cover + acorn fasteners
    const lower = new THREE.Mesh(roundedBox(0.168, 0.032, 0.092, 0.008, 3), coverDark);
    lower.position.copy(bankPoint(c, 0.36));
    lower.quaternion.copy(q);
    bank.add(lower);
    const upper = new THREE.Mesh(roundedBox(0.172, 0.03, 0.094, 0.008, 3), cover);
    upper.position.copy(bankPoint(c, 0.39));
    upper.quaternion.copy(q);
    bank.add(upper);
    const ribs = [];
    for (let i = -2; i <= 2; i += 1) {
      ribs.push(xf(roundedBox(0.15, 0.0035, 0.006, 0.001, 1), { p: [0, 0.0162, i * 0.014] }));
    }
    const ribMesh = new THREE.Mesh(merge(ribs), cover);
    ribMesh.position.copy(bankPoint(c, 0.39));
    ribMesh.quaternion.copy(q);
    bank.add(ribMesh);
    const rb = [];
    for (const x of [-0.065, 0.065]) for (const z of [-0.032, 0.032]) {
      rb.push({
        position: bankPoint(c, 0.408).add(V(x, 0, z).applyQuaternion(q)),
        quaternion: q, scale: 1.2,
      });
    }
    bank.add(boltField(rb, bolt));

    // four external chrome pushrod tubes with rubber boots (two per cylinder)
    const tubes = [];
    const boots = [];
    for (const side of [-1, 1]) {
      const x = c.lane + side * 0.082;
      const p0 = V(x, 0.038 * Math.cos(DIM.bankAngle), 0.038 * c.sign * Math.sin(DIM.bankAngle));
      const p1 = bankPoint(c, 0.345, side * 0.082);
      const d = p1.clone().sub(p0);
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, d.length(), 16), cover);
      tube.position.copy(p0).addScaledVector(d, 0.5);
      tube.quaternion.setFromUnitVectors(Y, d.clone().normalize());
      tube.castShadow = true;
      bank.add(tube);
      const bootMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.0118, 0.0095, 0.036, 16), boot);
      bootMesh.position.copy(p1).addScaledVector(d.clone().normalize(), -0.018);
      bootMesh.quaternion.copy(tube.quaternion);
      bank.add(bootMesh);
      const collar = xCyl(0.0095, 0.008, 16);
      collar.applyQuaternion(q);
      collar.translate(...bankPoint(c, 0.322, side * 0.082).toArray());
      tubes.push(collar);
    }
    addMesh(bank, merge(tubes), cover);
    for (const side of [-1, 1]) {
      const tappet = xCyl(0.013, 0.022, 20);
      const base = V(c.lane + side * 0.082, 0.045 * Math.cos(DIM.bankAngle), 0.045 * c.sign * Math.sin(DIM.bankAngle));
      tappet.translate(...base.toArray());
      addMesh(bank, tappet, cover);
    }

    e.heads[c.number] = { group: bank, quat: q };
  }

  e.registry.add('cylinders-heads', {
    name: 'Finned Cylinders & Heads',
    subtitle: 'AIR-COOLED · 95.25 mm BORE',
    description:
      'Two 45 deg finned iron-lined aluminium barrels with dense horizontal cooling fins, bathtub-style two-valve heads, visible cylinder liners in cutaway, and dark two-piece rocker boxes. The fins are truncated on the V side to clear the intake.',
    specs: ['95.25 x 101.6 mm · 723.96 cc/cyl', '45 deg bank angle', '~11 barrel + 7 head fins', 'Iron liners · 2 valves/cyl'],
    group: holder,
    explode: [0, 0.17, 0],
    shellMaterials: [paint, bright, cover, coverDark, bolt, boot, gasket],
    anchor: [0, 0.3, 0],
  });
}

/** Four poppet valves, springs and rocker arms, posed from the live cam rotation. */
export function buildValvetrain(e) {
  const holder = new THREE.Group();
  e.asm.add(holder);
  const vi = e.mats.forgedSteel(0xb1b5b6);
  const ve = e.mats.forgedSteel(0x92979a);
  const spring = e.mats.forgedSteel(0xb9bcbc);
  const rocker = e.mats.castAluminum(0x8d9393);
  const lifterMat = e.mats.forgedSteel(0xa3a7a8);
  const valveGeo = (R) => new THREE.LatheGeometry([
    [0, 0], [R, 0], [R, 0.002], [R * 0.55, 0.006], [DIM.valveStem, 0.012],
    [DIM.valveStem, DIM.valveStemLength - 0.007], [0.0075, DIM.valveStemLength - 0.006],
    [0.0075, DIM.valveStemLength], [0, DIM.valveStemLength],
  ].map(([r, y]) => new THREE.Vector2(r, y)), 28);
  const gI = valveGeo(DIM.intakeValve / 2);
  const gE = valveGeo(DIM.exhaustValve / 2);
  const springGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
    Array.from({ length: 61 }, (_, i) => {
      const t = i / 60;
      const a = t * TAU * 5.5;
      return V(Math.cos(a) * 0.0105, t * 0.036, Math.sin(a) * 0.0105);
    }), false, 'centripetal'), 86, 0.0013, 6, false,
  );

  const vt = { valves: [], rockers: [], lifters: [] };
  for (const c of CYL) {
    const q = bankQuat(c);
    for (const kind of ['intake', 'exhaust']) {
      const side = kind === 'intake' ? 1 : -1;
      const base = bankPoint(c, DIM.valveSeatT, side * 0.0235);
      const vg = new THREE.Group();
      vg.position.copy(base);
      vg.quaternion.copy(q);
      const vmesh = new THREE.Mesh(kind === 'intake' ? gI : gE, kind === 'intake' ? vi : ve);
      vmesh.castShadow = true;
      vg.add(vmesh);
      holder.add(vg);
      vt.valves.push({ cyl: c, kind, group: vg, base: base.clone(), lift: 0 });
      // spring seat at the top of the head
      const sp = new THREE.Mesh(springGeo, spring);
      sp.position.copy(base).addScaledVector(V(0, Math.cos(DIM.bankAngle), c.sign * Math.sin(DIM.bankAngle)), 0.042);
      sp.quaternion.copy(q);
      holder.add(sp);
      vt.springs = vt.springs || [];
      vt.springs.push({ mesh: sp, valve: vt.valves[vt.valves.length - 1] });
      // rocker arm, pivoting in the rocker box
      const rg = new THREE.Group();
      rg.position.copy(bankPoint(c, 0.389, side * 0.052));
      rg.quaternion.copy(q);
      const arm = new THREE.Mesh(roundedBox(0.036, 0.007, 0.012, 0.003, 2), rocker);
      arm.position.x = -side * 0.017;
      rg.add(arm);
      holder.add(rg);
      vt.rockers.push({ group: rg, kind, cyl: c, side });
      // hydraulic lifter / tappet on the cam lobe, animated by measured cam lift
      const lg = new THREE.Group();
      lg.position.set(c.lane + side * 0.022, DIM.camY + DIM.camR + 0.012, c.sign * DIM.camZ);
      const lifter = new THREE.Mesh(xCyl(0.0105, 0.017, 18), lifterMat);
      lg.add(lifter);
      holder.add(lg);
      vt.lifters.push({ group: lg, kind, cyl: c, base: lg.position.clone() });
    }
  }
  e.vt = vt;
  e.registry.add('valvetrain', {
    name: 'Valves, Springs & Rockers',
    subtitle: '2 VALVES/CYL · PUSHROD OHV',
    description:
      'One 46.74 mm intake and one 39.75 mm exhaust valve per cylinder, with single springs, rocker arms in the two-piece boxes, hydraulic lifters and four external pushrods. Peak valve lift is 0.473 in (12 mm).',
    specs: ['12.0 mm valve lift', 'IN 46.74 / EX 39.75 mm', '1 intake + 1 exhaust per cyl', 'Rocker ratio ~1.55 (approx.)'],
    group: holder,
    explode: [0, 0.26, 0],
    shellMaterials: [],
    anchor: [0, 0.33, 0],
  });
}

function lobeGeometry(kind, axialWidth = 0.011) {
  const pts = [];
  const alpha = LOBE_AZIMUTH[kind];
  const half = LOBE_HALF[kind];
  const height = DIM.valveLift / DIM.rockerRatio;
  for (let i = 0; i < 140; i += 1) {
    const th = (i / 140) * TAU;
    const r = DIM.camBaseR + height * bump(th - alpha, half);
    // shape plane (u,v) -> world (-Z,+Y), extrusion -> +X
    pts.push(new THREE.Vector2(-Math.sin(th) * r, Math.cos(th) * r));
  }
  const g = extrudeCentered(new THREE.Shape(pts), axialWidth, 0.0004, 1, 4);
  g.rotateY(Math.PI / 2);
  return g;
}

/** Two half-speed cams, their sprockets and both silent chains in the cam chest. */
export function buildCams(e) {
  const holder = new THREE.Group();
  e.asm.add(holder);
  const camMat = e.mats.forgedSteel(0x666b6e);
  const journal = e.mats.forgedSteel(0xa9adad);
  const sprocket = e.mats.darkSteel(0x777d80);
  const chainMat = e.mats.standard(0xa2a7a8, { roughness: 0.32, metalness: 1, envMapIntensity: 1.1 });
  const guideMat = e.mats.plastic(0x151719, 0.55);

  e.cams = {};
  for (const c of CYL) {
    const rotor = new THREE.Group();
    rotor.position.set(0, DIM.camY, c.sign * DIM.camZ);
    holder.add(rotor);
    const lobes = [];
    for (const kind of ['intake', 'exhaust']) {
      const g = lobeGeometry(kind);
      g.translate(kind === 'intake' ? -0.021 : 0.021, 0, 0);
      lobes.push(g);
    }
    lobes.push(xCyl(DIM.camR * 0.75, 0.13, 24));
    for (const x of [-0.054, 0.054]) lobes.push(xCyl(DIM.camR + 0.002, 0.011, 24));
    rotor.add(new THREE.Mesh(merge(lobes), camMat));
    const sprGeo = gearGeometry(DIM.camSprocketR, 0.008, 36, 0.0028).clone();
    sprGeo.rotateY(Math.PI / 2);
    const spr = new THREE.Mesh(sprGeo, sprocket);
    spr.position.x = 0.085;
    rotor.add(spr);
    const hub = new THREE.Mesh(xCyl(0.009, 0.024, 20), journal);
    hub.position.x = 0.083;
    rotor.add(hub);
    e.cams[c.number] = { rotor, cyl: c, lift: { intake: 0, exhaust: 0 } };
  }

  // crank sprocket turns with the crank; both chains lie in the YZ plane at x=-0.075
  const csGeo = gearGeometry(DIM.crankSprocketR, 0.008, 20, 0.0025).clone();
  csGeo.rotateY(Math.PI / 2);
  const cs = new THREE.Mesh(csGeo, sprocket);
  cs.position.x = 0.085;
  e.crankRotor.add(cs);
  e.crankSprocket = cs;

  const chainGroup = new THREE.Group();
  holder.add(chainGroup);
  const chainAt = (circles) => {
    // local x' = -world Z, local y' = world Y, extrusion local z' -> world X
    const local = circles.map((q) => ({ x: -q.z, y: q.y, r: q.r }));
    const outline2 = circlesHull(local, 40);
    const band = loopBand(outline2, DIM.chainWidth * 1.3, 0.0035, (sh, w) => extrudeCentered(sh, w, 0.0004, 1, 3));
    band.rotateY(Math.PI / 2);
    band.translate(0.085, 0, 0);
    return band;
  };
  const rear = CYL[0];
  const front = CYL[1];
  const circlesA = [
    { y: 0, z: 0, r: DIM.crankSprocketR + 0.002 },
    { y: DIM.camY, z: rear.sign * DIM.camZ, r: DIM.camSprocketR * 2 + 0.002 },
  ];
  const circlesB = [
    { y: DIM.camY, z: rear.sign * DIM.camZ, r: DIM.camSprocketR * 2 + 0.002 },
    { y: DIM.camY, z: front.sign * DIM.camZ, r: DIM.camSprocketR * 2 + 0.002 },
  ];
  addMesh(chainGroup, chainAt(circlesA), chainMat);
  addMesh(chainGroup, chainAt(circlesB), chainMat);
  // spring-loaded tensioner shoes, a defining Twin Cam detail (visible in cutaway)
  for (const z of [0.034, -0.034]) {
    const shoe = new THREE.Mesh(roundedBox(0.008, 0.045, 0.011, 0.002, 2), guideMat);
    shoe.position.set(0.085, -0.074, z);
    chainGroup.add(shoe);
  }
  for (const z of [0.03, -0.03]) {
    const body = new THREE.Mesh(xCyl(0.009, 0.018, 16), journal);
    body.position.set(0.098, -0.093, z);
    chainGroup.add(body);
  }

  e.camHolder = holder;
  e.chainGroup = chainGroup;
  e.registry.add('camshafts-chains', {
    name: 'Twin Cams & Silent Chains',
    subtitle: '2 CAMS · HALF CRANK SPEED',
    description:
      'Two chain-driven camshafts, one behind each cylinder. A primary silent chain runs from the crank to the rear cam and a second chain drives the front cam; spring-loaded tensioner shoes take up slack. Each cam carries an intake and an exhaust lobe with 12 mm of valve lift.',
    specs: ['Cam speed = 1/2 crank', '2 cams · 4 lobes', 'Two silent chains', '12.0 mm peak lift'],
    group: holder,
    explode: [-0.22, -0.09, 0],
    shellMaterials: [],
    anchor: [0, DIM.camY, 0],
  });
}

/** Round right-side cam cover with perimeter bolts and the TWIN CAM 88 badge. */
export function buildCamCover(e) {
  const g = new THREE.Group();
  e.asm.add(g);
  const paint = e.mats.wrinkle(0x202426);
  paint.metalness = 0.6;
  paint.roughness = 0.65;
  const chrome = e.mats.chrome(0xdadcd9);
  const bolt = e.mats.forgedSteel(0xc0c3c2);
  addMesh(g, xCyl(0.079, 0.013, 52), paint, [0.137, DIM.camY, 0]);
  addMesh(g, xCyl(0.075, 0.004, 52), chrome, [0.145, DIM.camY, 0]);
  addMesh(g, xCyl(0.048, 0.005, 48), paint, [0.148, DIM.camY, 0]);
  const bolts = [];
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * TAU + 0.12;
    bolts.push({
      position: V(0.146, DIM.camY + Math.cos(a) * 0.071, Math.sin(a) * 0.071),
      quaternion: QXP, scale: 1.15,
    });
  }
  g.add(boltField(bolts, bolt));
  const badgeTex = camMedallion();
  const badgeMat = e.mats.standard(0xffffff, {
    roughness: 0.28, metalness: 0.65, map: badgeTex, transparent: true,
    side: THREE.DoubleSide, depthWrite: false,
  });
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.086, 0.086), badgeMat);
  badge.position.set(0.1525, DIM.camY, 0);
  badge.quaternion.setFromUnitVectors(V(0, 0, 1), V(1, 0, 0));
  g.add(badge);
  e.camCoverMats = { paint, chrome, bolt, badgeMat };
  e.registry.add('cam-cover', {
    name: 'Cam Cover & Badge',
    subtitle: 'ROUND · 12-BOLT · TWIN CAM 88',
    description:
      'Round right-side cam cover sealing the twin cams and chains, with a twelve-bolt perimeter and the TWIN CAM 88 medallion. It is a shell in cutaway so the cam chest internals remain visible.',
    specs: ['12 perimeter bolts', 'Cam chest access', 'TWIN CAM 88 medallion', 'Black wrinkle finish'],
    group: g,
    explode: [0.22, 0, 0],
    shellMaterials: [paint, chrome, bolt, badgeMat],
    anchor: [0.15, DIM.camY, 0],
  });
}

export function poseTop(e, a) {
  for (const c of CYL) {
    const cam = e.cams[c.number];
    // Half crank speed; phase sets the physical lobe events for this cylinder.
    cam.rotor.rotation.x = a * DIM.camRatio + c.camPhase;
    for (const kind of ['intake', 'exhaust']) {
      cam.lift[kind] = liftFromCam(cam.rotor.rotation.x, kind);
    }
  }
  for (const v of e.vt.valves) {
    const lift = e.cams[v.cyl.number].lift[v.kind];
    v.lift = lift;
    const u = V(0, Math.cos(DIM.bankAngle), v.cyl.sign * Math.sin(DIM.bankAngle));
    v.group.position.copy(v.base).addScaledVector(u, -lift);
  }
  for (const s of e.vt.springs) {
    s.mesh.scale.y = Math.max(0.1, 1 - s.valve.lift / 0.036);
  }
  for (const r of e.vt.rockers) {
    const lift = e.cams[r.cyl.number].lift[r.kind];
    // rocker arms pivot about the cam axis (local X) as the pushrod lifts them
    r.group.rotation.x = -r.side * (lift / DIM.valveLift) * 0.13;
  }
  for (const l of e.vt.lifters) {
    const lift = e.cams[l.cyl.number].lift[l.kind];
    l.group.position.copy(l.base).addScaledVector(Y, -lift / DIM.rockerRatio);
  }
  if (e.crankSprocket) e.crankSprocket.rotation.x = a;
}