import * as THREE from 'three';
import { Engine } from './Engine.js';
import { DIM, CYL } from './config.js';
import { DEG, mod } from './util.js';
import { disposeObject } from '../../kit/geometry.js';

/** Honda K20A2 (Type R) torque shape: broad low end, VTEC step near 5,800 rpm, plateau ~206 Nm. */
const TORQUE_TABLE = [
  [0, 0], [500, 60], [1000, 100], [2000, 138], [3000, 160], [4000, 176], [5000, 186], [5750, 190],
  [5900, 202], [6500, 207], [7000, 205], [8000, 192], [8600, 172], [9000, 148],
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
  return 140;
}

export const meta = {
  id: 'inline4',
  name: 'Inline-4',
  brand: 'K20',
  headline: 'DOHC i-VTEC INLINE-4',
  subtitle: 'HONDA K20A · 2.0 L · DOHC i-VTEC · DYNAMOMETER',
  pageTitle: 'Honda K20A i-VTEC Dynamometer — Test Cell 07',
  summary:
    'Honda K20A Type R: 86 × 86 mm square 2.0 L, flat-plane crank, chain-driven DOHC 16-valve head with i-VTEC. Even 180° firing, a VTEC step near 5,800 rpm and an 8,600 rpm redline.',
  cardSpecs: [
    ['LAYOUT', 'INLINE-4'],
    ['VALVETRAIN', 'DOHC · 16V i-VTEC'],
    ['FIRING', '1-3-4-2'],
    ['CYCLE', '4-stroke · 720°'],
  ],
  redline: DIM.redline,
  sliderMax: 9000,
  sliderStep: 10,
  rpmScale: [0, 3000, 6000, 9000],
  gaugeLabels: ['0', '4', '9'],
  firing: { label: '1—3—4—2', chips: ['1', '3', '4', '2'], caption: 'FIRING ORDER' },
  camLabel: 'CAM SPEED',
  camRatio: 0.5,
  cycleDegrees: 720,
  cellPlate: ['PRECISION DYNAMICS', 'ENGINE DYNAMOMETER · CELL 07', '900 Nm · 10,000 RPM'],
  torque(rpm) {
    return torqueAt(rpm) * Math.min(1, rpm / 700);
  },
  torquePeak: 215,
  help: [],
};

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();

export function create(ctx) {
  const engine = new Engine(ctx);
  const { scene } = ctx;

  // 4-2-1 collector outlet -> dyno plenum inlet (world space)
  const c = engine.collectorLocal;
  const y0 = DIM.originY;
  const outlets = [
    {
      points: [
        new THREE.Vector3(c.x, y0 + c.y, c.z + 0.004),
        new THREE.Vector3(c.x - 0.002, y0 + c.y - 0.01, 0.3),
        new THREE.Vector3(c.x - 0.01, y0 + c.y - 0.1, 0.42),
        new THREE.Vector3(c.x - 0.03, y0 + c.y - 0.3, 0.58),
        new THREE.Vector3(c.x - 0.02, 0.62, 0.8),
        new THREE.Vector3(-0.16, 0.47, 1.02),
      ],
    },
  ];

  return {
    meta,
    root: engine.root,
    raw: engine,
    exhaustOutlets: outlets,
    get crankAngle() {
      return engine.crankAngle;
    },
    set crankAngle(v) {
      engine.crankAngle = v;
    },
    update: (dt, rpm) => engine.update(dt, rpm),
    eventIndex: (crankDeg) => Math.floor(mod(crankDeg, 720) / 180) % 4,

    /** Everything below measures world matrices of the live meshes. */
    mechanismCheck(angleDeg) {
      const prevLock = engine.vtecLock;
      engine.vtecLock = 1;
      const set = (d) => {
        engine.crankAngle = d * DEG;
        engine.update(0, 0);
        engine.root.updateWorldMatrix(true, true);
      };
      if (angleDeg !== undefined) set(angleDeg);
      engine.root.updateWorldMatrix(true, true);
      const out = [];
      let small = 0;
      let big = 0;
      let clear = -Infinity;
      for (let i = 0; i < 4; i += 1) {
        const cyl = CYL[i];
        const rod = engine.moving.rods[i].group;
        const pist = engine.moving.pistons[i].group;
        rod.localToWorld(_a.set(0, DIM.rod, 0));
        pist.getWorldPosition(_b);
        small = Math.max(small, _a.distanceTo(_b));
        engine.crankRotor.localToWorld(_b.set(-Math.sin(cyl.phase) * DIM.crankR, Math.cos(cyl.phase) * DIM.crankR, cyl.z));
        rod.getWorldPosition(_a);
        big = Math.max(big, _a.distanceTo(_b));
        const crown = pist.getWorldPosition(new THREE.Vector3()).y + DIM.compHeight;
        for (const v of engine.vt.valves) {
          if (v.cyl !== cyl) continue;
          v.group.getWorldPosition(_a);
          clear = Math.max(clear, crown - _a.y);
        }
      }
      out.push({ name: 'rod small end on piston pin (max error, mm)', value: small * 1000, limit: 0.05 });
      out.push({ name: 'rod big end on crank pin, 3D (max error, mm)', value: big * 1000, limit: 0.05 });
      out.push({ name: 'flywheel in phase with crank (deg)', value: Math.abs(engine.flywheelRotor.rotation.z - engine.crankRotor.rotation.z) / DEG, limit: 0.001 });
      const camErr = Math.abs((((engine.cams.intake.group.rotation.z - engine.crankAngle * 0.5) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI) / DEG;
      out.push({ name: 'cam angle = crank/2 (error, deg)', value: camErr, limit: 0.01 });
      out.push({ name: 'valve face vs piston crown (mm; <= -0.5 means clear)', value: clear * 1000, limit: -0.5 });
      const a0 = engine.crankAngle;
      const ys = [];
      for (const d of [0, 180]) {
        set(d);
        engine.moving.pistons[0].group.getWorldPosition(_a);
        ys.push(_a.y);
      }
      engine.crankAngle = a0;
      engine.update(0, 0);
      engine.root.updateWorldMatrix(true, true);
      out.push({ name: 'piston stroke error vs 86 mm', value: Math.abs(Math.abs(ys[0] - ys[1]) * 1000 - 86), limit: 0.3 });
      engine.vtecLock = prevLock;
      return out;
    },

    measureFiringOrder() {
      const prevLock = engine.vtecLock;
      engine.vtecLock = 1;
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
      engine.vtecLock = prevLock;
      engine.crankAngle = 0;
      engine.update(0, 0);
      return { order: ordered.map((f) => String(f.n)), angles, intervals };
    },

    dispose() {
      scene.remove(engine.root);
      disposeObject(engine.root);
    },
  };
}
