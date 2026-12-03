import * as THREE from 'three';
import { Engine } from './Engine.js';
import { DIM, CYL, FIRING_ORDER } from './config.js';
import { pinLocal, bankBasis, valveLift } from './kin.js';
import { DEG, TAU, mod } from './util.js';
import { disposeObject } from '../../kit/geometry.js';

/**
 * AAA 2.8 L 12V VR6 torque shape: ~240 Nm at 4,200 rpm, tapering through the
 * 6,500 rpm redline. Sources quote 240–245 Nm @ 4,200 rpm and 128 kW @ 5,800.
 */
const TORQUE_TABLE = [
  [0, 0], [500, 70], [1000, 120], [2000, 175], [3000, 210], [4200, 240],
  [5000, 232], [5800, 220], [6500, 196], [7000, 168],
];
function torqueAt(rpm) {
  if (rpm <= 80) return 0;
  const r = Math.min(rpm, 7000);
  for (let i = 1; i < TORQUE_TABLE.length; i += 1) {
    if (r <= TORQUE_TABLE[i][0]) {
      const [r0, t0] = TORQUE_TABLE[i - 1];
      const [r1, t1] = TORQUE_TABLE[i];
      const t = (r - r0) / (r1 - r0);
      return t0 + (t1 - t0) * (t * 0.82 + (t * t * (3 - 2 * t)) * 0.18);
    }
  }
  return TORQUE_TABLE[TORQUE_TABLE.length - 1][1];
}

export const meta = {
  id: 'vr6',
  name: 'VR6 15°',
  brand: 'VR6 12V',
  headline: 'NARROW-ANGLE 12V VR6',
  subtitle: 'VOLKSWAGEN AAA · 2.8 L · 15° VR6 · DYNAMOMETER',
  pageTitle: 'Volkswagen 2.8 L 12V VR6 — Test Cell 07',
  summary:
    'Volkswagen AAA: 81 × 90.3 mm, 2,792 cc, a 15° narrow V under ONE head and ONE long cam cover. Six individual crankpins split 21.86°, 12.5 mm desaxe per bank and even 120° firing in the order 1-5-3-6-2-4. Two SOHC cams, 12 valves and a transmission-side timing chain.',
  cardSpecs: [
    ['LAYOUT', '15° VR6 · NARROW V'],
    ['VALVETRAIN', 'SOHC · 12V · 2 CAMS'],
    ['FIRING', '1-5-3-6-2-4'],
    ['CYCLE', '4-stroke · 720°'],
  ],
  redline: DIM.redline,
  sliderMax: 7000,
  sliderStep: 10,
  rpmScale: [0, 2000, 4000, 6000, 7000],
  gaugeLabels: ['0', '3', '6'],
  firing: {
    label: '1—5—3—6—2—4',
    chips: FIRING_ORDER,
    caption: 'FIRING ORDER · 120° EVEN',
    intervals: [120, 120, 120, 120, 120, 120],
  },
  camLabel: 'CAM SPEED',
  camRatio: 0.5,
  cycleDegrees: 720,
  cellPlate: ['PRECISION DYNAMICS', 'ENGINE DYNAMOMETER · CELL 07', '240 Nm · 6,500 RPM'],
  torque: torqueAt,
  torquePeak: 245,
  help: [],
};

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();
const _euler = new THREE.Euler();

function worldZ(group) {
  _euler.setFromRotationMatrix(group.matrixWorld, 'XYZ');
  return _euler.z;
}

function phaseErrorDeg(actual, expected) {
  return Math.abs(mod(actual - expected + Math.PI, TAU) - Math.PI) / DEG;
}

export function create(ctx) {
  const engine = new Engine(ctx);
  const c = engine.collectorLocal;
  const y0 = DIM.originY + DIM.topShift;

  // One dyno extraction hose from the six-into-one collector to the plenum.
  const outlets = [{
    points: [
      new THREE.Vector3(c.x, y0 + c.y, c.z),
      new THREE.Vector3(c.x - 0.01, y0 + c.y - 0.04, 0.4),
      new THREE.Vector3(c.x - 0.02, y0 + c.y - 0.16, 0.56),
      new THREE.Vector3(c.x - 0.01, 0.63, 0.8),
      new THREE.Vector3(-0.16, 0.47, 1.02),
    ],
  }];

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
    eventIndex: (crankDeg) => Math.floor(mod(crankDeg, 720) / 120) % 6,

    /** All values below are measured from live world matrices of posed meshes. */
    mechanismCheck(angleDeg) {
      const incoming = engine.crankAngle;
      const set = (deg) => {
        engine.crankAngle = deg * DEG;
        engine.update(0, 0);
        engine.root.updateWorldMatrix(true, true);
      };
      if (angleDeg !== undefined) set(angleDeg);
      else engine.root.updateWorldMatrix(true, true);

      let small = 0;
      let big = 0;
      let clear = -Infinity;
      for (const rod of engine.moving.rods) {
        const piston = engine.moving.pistons.find((p) => p.cyl === rod.cyl);
        rod.group.localToWorld(_a.set(0, DIM.rod, 0));
        piston.group.getWorldPosition(_b);
        small = Math.max(small, _a.distanceTo(_b));
        rod.group.getWorldPosition(_a);
        const p = pinLocal(rod.cyl);
        engine.crankRotor.localToWorld(_b.set(p.x, p.y, rod.cyl.z));
        big = Math.max(big, _a.distanceTo(_b));
        piston.group.localToWorld(_c.set(0, DIM.pistonPinToCrown + 0.001, 0));
        for (const v of engine.vt.valves) {
          if (v.cyl !== rod.cyl) continue;
          v.group.getWorldPosition(_a);
          clear = Math.max(clear, _c.y - _a.y);
        }
      }
      const out = [];
      out.push({ name: 'rod small end on piston pin (max error, mm)', value: small * 1000, limit: 0.05 });
      out.push({ name: 'rod big end on its own crank pin, 3D (max error, mm)', value: big * 1000, limit: 0.05 });
      out.push({
        name: 'flywheel in phase with crank (deg)',
        value: phaseErrorDeg(worldZ(engine.flywheelRotor), worldZ(engine.crankRotor)),
        limit: 0.001,
      });
      let camErr = 0;
      for (const key of ['A', 'B']) {
        const cam = engine.cams[key];
        camErr = Math.max(camErr, phaseErrorDeg(worldZ(cam.group),
          cam.sign * DIM.bankHalf + engine.crankAngle / 2));
      }
      out.push({ name: 'each cam angle = crank/2 (max error, deg)', value: camErr, limit: 0.01 });
      out.push({
        name: 'valve face vs piston crown (mm; <= -0.5 means clear)',
        value: clear * 1000,
        limit: -0.5,
      });

      // Effective desaxe stroke measured from the posed piston meshes.
      const c1 = CYL[0];
      const u = bankBasis(c1.sign).u;
      const axis = new THREE.Vector3(u.x, u.y, 0);
      set(0);
      engine.moving.pistons[0].group.getWorldPosition(_a);
      const top = _a.dot(axis);
      set(180);
      engine.moving.pistons[0].group.getWorldPosition(_a);
      const bottom = _a.dot(axis);
      out.push({
        name: 'piston stroke error vs 90.3 mm (mm)',
        value: Math.abs(Math.abs(top - bottom) * 1000 - 90.3),
        limit: 0.3,
      });

      engine.crankAngle = incoming;
      engine.update(0, 0);
      engine.root.updateWorldMatrix(true, true);
      return out;
    },

    /**
     * Firing order measured from live piston/valve transforms over 720°.
     * A firing TDC is a piston apex with both valves shut; the overlap TDC has
     * the intake and exhaust buckets lifted.
     */
    measureFiringOrder() {
      const N = 720;
      const rec = CYL.map((c) => {
        const u = bankBasis(c.sign).u;
        return { c, axis: new THREE.Vector3(u.x, u.y, 0), s: [], closed: [] };
      });
      for (let deg = 0; deg < N; deg += 1) {
        engine.crankAngle = deg * DEG;
        engine.update(0, 0);
        engine.root.updateWorldMatrix(true, true);
        for (const r of rec) {
          const piston = engine.moving.pistons[r.c.index].group;
          piston.getWorldPosition(_a);
          r.s.push(_a.dot(r.axis));
          let closed = true;
          for (const v of engine.vt.valves) {
            if (v.cyl !== r.c) continue;
            v.group.getWorldPosition(_a);
            v.group.parent.localToWorld(_b.copy(v.base));
            if (_a.distanceTo(_b) > 1e-7) closed = false;
          }
          r.closed.push(closed);
        }
      }
      const fires = [];
      for (const r of rec) {
        for (let a = 0; a < N; a += 1) {
          const prev = r.s[(a + N - 1) % N];
          const next = r.s[(a + 1) % N];
          if (r.s[a] > prev && r.s[a] >= next && r.closed[a]) {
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
    },

    dispose() {
      ctx.scene.remove(engine.root);
      disposeObject(engine.root);
    },
  };
}
