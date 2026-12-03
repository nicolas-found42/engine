import * as THREE from 'three';
import { Engine } from './Engine.js';
import { DIM, CYL, FIRING_ORDER, pinLocal } from './config.js';
import { DEG, mod } from './util.js';
import { disposeObject } from '../../kit/geometry.js';

/** 2JZ-GTE torque shape (stock export): ~450 Nm from 2,500-5,000 rpm. */
const TORQUE_TABLE = [
  [0, 0], [500, 80], [1000, 170], [1500, 280], [2000, 360], [2500, 415],
  [3000, 445], [3500, 458], [4000, 464], [4500, 458], [5000, 440],
  [5500, 415], [6000, 382], [6500, 345], [6800, 322], [7200, 285],
];
function torqueAt(rpm) {
  if (rpm <= 0) return 0;
  for (let i = 1; i < TORQUE_TABLE.length; i += 1) {
    const [r1, t1] = TORQUE_TABLE[i];
    if (rpm <= r1) {
      const [r0, t0] = TORQUE_TABLE[i - 1];
      const k = (rpm - r0) / (r1 - r0);
      return t0 + (t1 - t0) * k;
    }
  }
  return 285;
}

export const meta = {
  id: 'inline6',
  name: 'Inline-6',
  brand: '2JZ-GTE',
  headline: 'TWIN-TURBO DOHC INLINE-6',
  subtitle: 'TOYOTA 2JZ-GTE · 3.0 L · 24-VALVE · DYNAMOMETER',
  pageTitle: 'Toyota 2JZ-GTE Inline-6 Dynamometer — Test Cell 07',
  summary:
    'Toyota 2JZ-GTE, early non-VVT-i: 86 × 86 mm square 2,997 cc, 93 mm siamese bore pitch, 219 mm deck and a forged 7-main crank. Belt-driven DOHC 24-valve bucket-and-shim head, 1-5-3-6-2-4 firing at even 120° intervals and an approximate 6,800 rpm redline.',
  cardSpecs: [
    ['LAYOUT', 'INLINE-6'],
    ['VALVETRAIN', 'DOHC · 24V BELT'],
    ['FIRING', '1-5-3-6-2-4'],
    ['CYCLE', '4-stroke · 720°'],
  ],
  redline: DIM.redline,
  sliderMax: 7400,
  sliderStep: 10,
  rpmScale: [0, 2500, 5000, 7500],
  gaugeLabels: ['0', '4', '7'],
  firing: {
    label: '1—5—3—6—2—4',
    chips: FIRING_ORDER,
    caption: 'FIRING ORDER · 120° INTERVALS',
  },
  camLabel: 'CAM SPEED',
  camRatio: 0.5,
  cycleDegrees: 720,
  cellPlate: ['PRECISION DYNAMICS', 'ENGINE DYNAMOMETER · CELL 07', '500 Nm · 8,000 RPM'],
  torque(rpm) {
    return torqueAt(rpm) * Math.min(1, rpm / 700);
  },
  torquePeak: 470,
  help: [],
};

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();

export function create(ctx) {
  const engine = new Engine(ctx);
  const { scene } = ctx;
  const y0 = DIM.originY;
  const c = engine.collectorLocal;

  // Exhaust collector -> TestStand extraction plenum inlet (world space).
  const outlets = [{
    points: [
      new THREE.Vector3(c.x, y0 + c.y, c.z + 0.008),
      new THREE.Vector3(c.x - 0.01, y0 + c.y - 0.04, 0.4),
      new THREE.Vector3(c.x - 0.03, y0 + c.y - 0.18, 0.6),
      new THREE.Vector3(c.x - 0.04, 0.66, 0.82),
      new THREE.Vector3(-0.16, 0.47, 1.02),
    ],
  }];

  return {
    meta,
    root: engine.root,
    raw: engine,
    exhaustOutlets: outlets,
    get crankAngle() { return engine.crankAngle; },
    set crankAngle(v) { engine.crankAngle = v; },
    update: (dt, rpm) => engine.update(dt, rpm),
    eventIndex: (crankDeg) => Math.floor(mod(crankDeg, 720) / 120) % 6,

    /** All values below are measured from the live meshes' world matrices. */
    mechanismCheck(angleDeg) {
      const incoming = engine.crankAngle;
      const set = (d) => {
        engine.crankAngle = d * DEG;
        engine.update(0, 0);
        engine.root.updateWorldMatrix(true, true);
      };
      if (angleDeg !== undefined) set(angleDeg);
      else engine.root.updateWorldMatrix(true, true);

      const out = [];
      let small = 0;
      let big = 0;
      let clear = -Infinity;
      for (let i = 0; i < CYL.length; i += 1) {
        const cyl = CYL[i];
        const rod = engine.moving.rods[i].group;
        const pist = engine.moving.pistons[i].group;
        rod.localToWorld(_a.set(0, DIM.rod, 0));
        pist.getWorldPosition(_b);
        small = Math.max(small, _a.distanceTo(_b));
        const pin = pinLocal(cyl);
        engine.crankRotor.localToWorld(_b.set(pin.x, pin.y, cyl.z));
        rod.getWorldPosition(_a);
        big = Math.max(big, _a.distanceTo(_b));
        const crownY = pist.getWorldPosition(new THREE.Vector3()).y + DIM.compHeight;
        for (const v of engine.vt.valves) {
          if (v.cyl !== cyl) continue;
          v.group.getWorldPosition(_a); // valve face is the local origin of the valve group
          clear = Math.max(clear, crownY - _a.y);
        }
      }
      out.push({ name: 'rod small end on piston pin (max error, mm)', value: small * 1000, limit: 0.05 });
      out.push({ name: 'rod big end on crank pin, 3D (max error, mm)', value: big * 1000, limit: 0.05 });
      out.push({ name: 'flywheel in phase with crank (deg)',
        value: Math.abs(engine.flywheelRotor.rotation.z - engine.crankRotor.rotation.z) / DEG, limit: 0.001 });
      const camDiff = mod(engine.cams.intake.rotor.rotation.z - engine.crankAngle * 0.5 + Math.PI, Math.PI * 2) - Math.PI;
      out.push({ name: 'cam angle = crank/2 (error, deg)', value: Math.abs(camDiff) / DEG, limit: 0.01 });
      out.push({ name: 'valve face vs piston crown (mm; <= -0.5 means clear)', value: clear * 1000, limit: -0.5 });

      const ys = [];
      for (const d of [0, 180]) {
        set(d);
        engine.moving.pistons[0].group.getWorldPosition(_a);
        ys.push(_a.y);
      }
      out.push({ name: 'piston stroke error vs 86 mm',
        value: Math.abs(Math.abs(ys[0] - ys[1]) * 1000 - 86), limit: 0.3 });
      // Damper and crank sprocket must track the crank exactly.
      let pulleyErr = 0;
      for (const p of engine.pulleys) {
        pulleyErr = Math.max(pulleyErr, Math.abs(p.group.rotation.z - engine.crankAngle * p.ratio));
      }
      out.push({ name: 'accessory pulley ratio error (rad)', value: pulleyErr, limit: 0.02 });

      engine.crankAngle = incoming;
      engine.update(0, 0);
      engine.root.updateWorldMatrix(true, true);
      return out;
    },

    /** Firing order measured from piston TDCs with all valves shut, over 720°. */
    measureFiringOrder() {
      const N = 720;
      const rec = CYL.map((c, i) => ({ c, i, y: [], closed: [] }));
      for (let a = 0; a < N; a += 1) {
        engine.crankAngle = a * DEG;
        engine.update(0, 0);
        engine.root.updateWorldMatrix(true, true);
        for (const r of rec) {
          engine.moving.pistons[r.i].group.getWorldPosition(_a);
          r.y.push(_a.y);
          let closed = true;
          for (const v of engine.vt.valves) {
            if (v.cyl !== r.c) continue;
            v.group.getWorldPosition(_b);
            v.group.parent.localToWorld(_a.copy(v.base));
            if (_b.distanceTo(_a) > 1e-7) closed = false;
          }
          r.closed.push(closed);
        }
      }
      const fires = [];
      for (const r of rec) {
        for (let a = 0; a < N; a += 1) {
          const p = r.y[(a + N - 1) % N];
          const n = r.y[(a + 1) % N];
          if (r.y[a] > p && r.y[a] >= n && r.closed[a]) fires.push({ n: r.c.number, a });
        }
      }
      fires.sort((x, y) => x.a - y.a);
      const s = Math.max(0, fires.findIndex((f) => f.n === 1));
      const ordered = [...fires.slice(s), ...fires.slice(0, s)];
      const angles = ordered.map((f) => f.a);
      const intervals = angles.map((x, i) => mod(angles[(i + 1) % angles.length] - x, 720));
      engine.crankAngle = 0;
      engine.update(0, 0);
      engine.root.updateWorldMatrix(true, true);
      return { order: ordered.map((f) => String(f.n)), angles, intervals };
    },

    dispose() {
      scene.remove(engine.root);
      disposeObject(engine.root);
    },
  };
}
