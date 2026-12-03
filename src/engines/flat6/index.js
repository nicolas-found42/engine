import * as THREE from 'three';
import { Engine } from './Engine.js';
import { DIM, CYL } from './config.js';
import { DEG, mod, wrapPi, V } from './util.js';
import { disposeObject } from '../../kit/geometry.js';

/** 993 Carrera torque shape: 330 Nm @5,000 (pre-Vario) with the VarioRam 340 Nm @5,250 step. */
const TORQUE_TABLE = [
  [0, 0], [500, 70], [1000, 130], [1500, 190], [2000, 240], [2500, 280],
  [3000, 305], [4000, 325], [5000, 330], [5250, 340], [6000, 330],
  [6500, 305], [6700, 280], [7200, 210],
];

function torqueAt(rpm) {
  if (rpm <= 0) return 0;
  for (let i = 1; i < TORQUE_TABLE.length; i += 1) {
    const [r1, t1] = TORQUE_TABLE[i];
    if (rpm <= r1) {
      const [r0, t0] = TORQUE_TABLE[i - 1];
      return t0 + (t1 - t0) * ((rpm - r0) / (r1 - r0));
    }
  }
  return 0;
}

export const meta = {
  id: 'flat6',
  name: 'Flat-6',
  brand: 'M64 3.6',
  headline: 'AIR-COOLED SOHC FLAT-SIX',
  subtitle: 'PORSCHE 993 M64 · 3.6 L · AIR-COOLED FLAT-SIX · DYNAMOMETER',
  pageTitle: 'Porsche 993 M64 Flat-Six Dynamometer — Test Cell 07',
  summary:
    'Porsche 993 M64: 100 × 76.4 mm air-cooled boxer-six, 3,600 cc, one chain-driven cam per bank and 12 valves. Even 120° firing in the order 1-6-2-4-3-5, twin distributors, and a 12-vane fan driven at 1.6 × crank.',
  cardSpecs: [
    ['LAYOUT', 'FLAT-6 · 180° OPPOSSED'],
    ['VALVETRAIN', 'SOHC · 12V'],
    ['FIRING', '1-6-2-4-3-5'],
    ['CYCLE', '4-stroke · 720°'],
  ],
  redline: DIM.redline,
  sliderMax: 7200,
  sliderStep: 10,
  rpmScale: [0, 2400, 4800, 7200],
  gaugeLabels: ['0', '3.4', '6.7'],
  firing: {
    label: '1—6—2—4—3—5',
    chips: ['1', '6', '2', '4', '3', '5'],
    caption: 'FIRING ORDER',
  },
  camLabel: 'CAM SPEED',
  camRatio: DIM.camRatio, // 0.5 — SOHC, one cam per bank
  cycleDegrees: 720,
  cellPlate: ['PRECISION DYNAMICS', 'ENGINE DYNAMOMETER · CELL 07', '3,600 CC · 6,700 RPM'],
  torque(rpm) {
    return torqueAt(rpm) * Math.min(1, rpm / 700);
  },
  torquePeak: DIM.torquePeak,
  help: [],
};

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();

export function create(ctx) {
  const engine = new Engine(ctx);
  const { scene } = ctx;
  const y0 = DIM.originY;
  const c0 = engine.exhaustCollectorLocal;

  // Y-collector outlet -> dyno extraction plenum inlet (world space).
  const exhaustOutlets = [{
    points: [
      new THREE.Vector3(c0.x, y0 + c0.y, c0.z),
      new THREE.Vector3(-0.02, y0 - 0.275, 0.42),
      new THREE.Vector3(-0.06, y0 - 0.39, 0.66),
      new THREE.Vector3(-0.13, y0 - 0.50, 0.88),
      new THREE.Vector3(-0.16, 0.47, 1.02),
    ],
  }];

  const setAngle = (deg) => {
    engine.crankAngle = deg * DEG;
    engine.update(0, 0);
    engine.root.updateWorldMatrix(true, true);
  };

  /** All measurements below read world matrices of the live, posed meshes. */
  function mechanismCheck(angleDeg) {
    const incoming = engine.crankAngle;
    if (angleDeg !== undefined) setAngle(angleDeg);
    else engine.root.updateWorldMatrix(true, true);

    const out = [];
    let small = 0;
    let big = 0;
    let clear = Infinity;
    let opposed = 0;
    const byNumber = Object.fromEntries(CYL.map((c, i) => [c.number, i]));

    for (let i = 0; i < CYL.length; i += 1) {
      const c = CYL[i];
      const rod = engine.moving.rods[i].group;
      const pist = engine.moving.pistons[i].group;
      rod.localToWorld(_a.set(0, DIM.rod, 0)); // small end -> piston pin
      pist.getWorldPosition(_b);
      small = Math.max(small, _a.distanceTo(_b));

      const pinLocal = V(
        Math.cos(c.pinPhase) * DIM.crankR,
        Math.sin(c.pinPhase) * DIM.crankR,
        c.z,
      );
      engine.crankRotor.localToWorld(_c.copy(pinLocal)); // big end -> crank pin
      rod.getWorldPosition(_a);
      big = Math.max(big, _a.distanceTo(_c));

      const crown = pist.localToWorld(_b.set(0, DIM.compHeight, 0));
      for (const v of engine.vt.valves) {
        if (v.cyl !== c) continue;
        v.group.getWorldPosition(_a); // valve face
        clear = Math.min(clear, _a.distanceTo(crown));
      }
    }
    // Opposed partners share an outward phase, so their wrist pins mirror exactly.
    const l1 = engine.moving.pistons[byNumber[1]].group.getWorldPosition(_a).x;
    const l4 = engine.moving.pistons[byNumber[4]].group.getWorldPosition(_b).x;
    opposed = Math.abs(l1 + l4);

    out.push({ name: 'rod small end on piston pin (max error, mm)', value: small * 1000, limit: 0.05 });
    out.push({ name: 'rod big end on crank pin, 3D (max error, mm)', value: big * 1000, limit: 0.05 });
    out.push({
      name: 'opposed pair (1,4) pistons in phase (error, mm)',
      value: opposed * 1000,
      limit: 0.05,
    });
    out.push({
      name: 'flywheel in phase with crank (deg)',
      value: Math.abs(wrapPi(engine.flywheelRotor.rotation.z - engine.crankAngle)) / DEG,
      limit: 0.001,
    });
    const camErr = Math.abs(wrapPi(engine.vt.cams[-1].group.rotation.z - engine.crankAngle * DIM.camRatio)) / DEG;
    out.push({ name: 'cam angle = crank/2, SOHC (error, deg)', value: camErr, limit: 0.01 });
    const fanErr = Math.abs(wrapPi(engine.fanRotor.rotation.z - engine.crankAngle * DIM.fanRatio)) / DEG;
    out.push({ name: 'cooling fan ratio = 1.6 × crank (error, deg)', value: fanErr, limit: 0.01 });
    out.push({
      name: 'valve face vs piston crown (mm; <= -0.5 means clear)',
      value: -clear * 1000,
      limit: -0.5,
    });

    // Stroke from two measured piston positions, not from DIM.stroke.
    const a0 = engine.crankAngle;
    setAngle(0);
    const x0 = engine.moving.pistons[byNumber[1]].group.getWorldPosition(_a).x;
    setAngle(180);
    const x180 = engine.moving.pistons[byNumber[1]].group.getWorldPosition(_a).x;
    const strokeError = Math.abs(Math.abs(x0 - x180) * 1000 - DIM.stroke * 1000);
    engine.crankAngle = a0;
    engine.update(0, 0);
    engine.root.updateWorldMatrix(true, true);
    out.push({ name: 'piston stroke error vs 76.4 mm', value: strokeError, limit: 0.3 });
    return out;
  }

  /**
   * Detect firing from piston TDC maxima in the live scene graph. A boxer has
   * two outward TDCs per cylinder in 720 deg; the overlap one is rejected by
   * measuring valve lift 30 deg later (valves opening after overlap, shut after
   * firing). Leaves the engine posed at 0 deg.
   */
  function measureFiringOrder() {
    const N = 720;
    const rec = CYL.map((c) => ({ c, outward: [] }));
    for (let a = 0; a < N; a += 1) {
      setAngle(a);
      for (const r of rec) {
        engine.moving.pistons[CYL.indexOf(r.c)].group.getWorldPosition(_a);
        r.outward.push(r.c.sign * _a.x);
      }
    }
    const valvesOpenLater = (c, a) => {
      setAngle(mod(a + 30, 720));
      let lift = 0;
      for (const v of engine.vt.valves) {
        if (v.cyl !== c) continue;
        v.group.getWorldPosition(_a);
        v.group.parent.localToWorld(_b.copy(v.base));
        lift = Math.max(lift, _a.distanceTo(_b));
      }
      return lift;
    };
    const fires = [];
    for (const r of rec) {
      for (let a = 0; a < N; a += 1) {
        const prev = r.outward[(a + N - 1) % N];
        const here = r.outward[a];
        const next = r.outward[(a + 1) % N];
        if (here > prev && here >= next && valvesOpenLater(r.c, a) < 0.0002) {
          fires.push({ n: r.c.number, a });
        }
      }
    }
    fires.sort((x, y) => x.a - y.a);
    const first = Math.max(0, fires.findIndex((f) => f.n === 1));
    const ordered = [...fires.slice(first), ...fires.slice(0, first)];
    const angles = ordered.map((f) => f.a);
    const intervals = angles.map((x, i) => mod(angles[(i + 1) % angles.length] - x, 720));
    engine.crankAngle = 0;
    engine.update(0, 0);
    engine.root.updateWorldMatrix(true, true);
    return { order: ordered.map((f) => String(f.n)), angles, intervals };
  }

  return {
    meta,
    root: engine.root,
    raw: engine,
    exhaustOutlets,
    get crankAngle() {
      return engine.crankAngle;
    },
    set crankAngle(v) {
      engine.crankAngle = v;
    },
    update: (dt, rpm) => engine.update(dt, rpm),
    eventIndex: (crankDeg) => mod(Math.floor(mod(crankDeg, 720) / 120), 6),
    mechanismCheck,
    measureFiringOrder,
    dispose() {
      scene.remove(engine.root);
      disposeObject(engine.root);
    },
  };
}
