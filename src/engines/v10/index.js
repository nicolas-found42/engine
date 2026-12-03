import * as THREE from 'three';
import { Engine } from './Engine.js';
import {
  DIM, CYLINDERS, FIRING_SEQUENCE, FIRING_ORDER, BANKS, DEG, TAU, mod, bankAxisWorld,
} from './config.js';
import { disposeObject } from '../../kit/geometry.js';

/** BMW S85 torque curve: 520 N·m @ 6,100 rpm [P], 373 kW @ 7,750 rpm [P]. */
const TORQUE_TABLE = [
  [0, 0], [500, 105], [1000, 190], [2000, 285], [3000, 355], [4000, 415], [5000, 470],
  [5600, 500], [6100, 520], [6800, 512], [7500, 490], [7750, 470], [8250, 430], [9000, 350],
];
function torqueAt(rpm) {
  if (rpm <= 80) return 0;
  const r = Math.min(rpm, 9000);
  for (let i = 1; i < TORQUE_TABLE.length; i += 1) {
    if (r <= TORQUE_TABLE[i][0]) {
      const [x0, y0] = TORQUE_TABLE[i - 1];
      const [x1, y1] = TORQUE_TABLE[i];
      const t = (r - x0) / (x1 - x0);
      return y0 + (y1 - y0) * (t * t * (3 - 2 * t) * 0.3 + t * 0.7);
    }
  }
  return 350;
}

export const meta = {
  id: 'v10',
  name: 'V10 90°',
  brand: 'S85',
  headline: 'UNEVEN-FIRING 90° V10',
  subtitle: 'BMW S85 · 5.0 L · DOHC 40V · DYNAMOMETER',
  pageTitle: 'BMW S85 V10 Dynamometer — Test Cell 07',
  summary:
    'BMW S85B50: 92 × 75.2 mm, 4,999 cc, 90° V10 with ten individual throttles, DOHC 40 valves, Double-VANOS and 5-into-1 headers. Forged 0/72/288/144/216° crank gives the uneven 1-6-5-10-2-7-3-8-4-9 firing order at alternating 90°/54° intervals. 8,250 rpm redline.',
  cardSpecs: [
    ['LAYOUT', '90° V10'],
    ['VALVETRAIN', 'DOHC · 40V · VANOS'],
    ['FIRING', '1-6-5-10-2-7-3-8-4-9'],
    ['CYCLE', '4-stroke · 720°'],
  ],
  redline: DIM.redline,
  sliderMax: 9000,
  sliderStep: 10,
  rpmScale: [0, 2250, 4500, 6750, 9000],
  gaugeLabels: ['0', '4', '8'],
  firing: {
    label: '1—6—5—10—2—7—3—8—4—9',
    chips: FIRING_ORDER.map(String),
    caption: 'FIRING ORDER · 90°/54° UNEVEN',
    intervals: [...DIM.firingIntervals], // [H] published gaps starting at cylinder 1
  },
  camLabel: 'CAM SPEED',
  camRatio: 0.5,
  cycleDegrees: 720,
  cellPlate: ['PRECISION DYNAMICS', 'ENGINE DYNAMOMETER · CELL 07', '10,000 RPM'],
  torque(rpm) {
    return torqueAt(rpm) * Math.min(1, rpm / 500);
  },
  torquePeak: 540,
  help: [],
};

const _p = new THREE.Vector3();
const _q = new THREE.Vector3();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();

export function create(ctx) {
  const engine = new Engine(ctx);
  const { scene } = ctx;

  // Header collectors -> dyno extraction hoses, ending at the test-stand plenum.
  const exhaustOutlets = [-1, 1].map((side) => ({
    points: [
      new THREE.Vector3(side * 0.29, 0.885, 0.73),
      new THREE.Vector3(side * 0.3, 0.75, 0.8),
      new THREE.Vector3(side * 0.29, 0.59, 0.89),
      new THREE.Vector3(side * 0.2, 0.48, 0.97),
      new THREE.Vector3(-0.16, 0.47, 1.02),
    ],
  }));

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

    /** Index into the unequal firing table for HUD/stroke display. */
    eventIndex(crankDeg) {
      const d = mod(crankDeg, 720);
      let idx = FIRING_SEQUENCE.length - 1;
      for (let i = 0; i < FIRING_SEQUENCE.length; i += 1) {
        if (d < FIRING_SEQUENCE[i].powerAngle) {
          idx = (i + FIRING_SEQUENCE.length - 1) % FIRING_SEQUENCE.length;
          break;
        }
      }
      return idx;
    },

    /**
     * Every row below is measured from live world matrices of the posed meshes,
     * never from re-evaluating the slider-crank formula used to pose them.
     */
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
      let clearance = -Infinity;
      let camErr = 0;
      let flyErr = 0;
      for (const cyl of CYLINDERS) {
        const rod = engine.moving.rods.find((r) => r.cyl === cyl).group;
        const piston = engine.moving.pistons.find((r) => r.cyl === cyl).group;
        const axis = bankAxisWorld(cyl);

        // Small end sits on the wrist pin.
        rod.localToWorld(_p.set(0, DIM.rodLength, 0));
        piston.getWorldPosition(_q);
        small = Math.max(small, _p.distanceTo(_q));

        // Big end sits on the crank pin drawn on the rotating crankshaft.
        rod.getWorldPosition(_p);
        const ph = cyl.pinPhase;
        engine.crankRotor.localToWorld(_q.set(
          Math.cos(ph) * DIM.crankRadius,
          Math.sin(ph) * DIM.crankRadius,
          cyl.z + DIM.rodZOffset * cyl.side,
        ));
        big = Math.max(big, _p.distanceTo(_q));

        // Piston crown vs the lowest live valve face, along the bank axis.
        piston.getWorldPosition(_p).addScaledVector(axis, DIM.compressionHeight);
        for (const v of engine.valves) {
          if (v.cyl !== cyl) continue;
          v.group.getWorldPosition(_q);
          clearance = Math.max(clearance, _p.clone().sub(_q).dot(axis));
        }

        for (const kind of ['intake', 'exhaust']) {
          const cam = engine.cams[cyl.bank]?.[kind];
          if (cam) {
            const want = engine.crankAngle * 0.5;
            const err = Math.abs(mod(cam.rotation.z - want + Math.PI, TAU) - Math.PI) / DEG;
            camErr = Math.max(camErr, err);
          }
        }
      }
      flyErr = Math.abs(engine.flywheelRotor.rotation.z - engine.crankRotor.rotation.z) / DEG;

      // Stroke: two TDC/BDC extremes of one live piston projected on its axis.
      const c1 = CYLINDERS.find((c) => c.number === 1);
      const tdc = mod(c1.axisAngle / DEG - c1.pinPhaseDeg, 360);
      const piston1 = engine.moving.pistons.find((r) => r.cyl === c1).group;
      const axis1 = bankAxisWorld(c1);
      set(tdc);
      piston1.getWorldPosition(_a);
      const hi = _a.dot(axis1);
      set(tdc + 180);
      piston1.getWorldPosition(_b);
      const lo = _b.dot(axis1);
      const strokeMm = Math.abs(hi - lo) * 1000;

      if (angleDeg !== undefined) set(angleDeg);
      else {
        engine.crankAngle = incoming;
        engine.update(0, 0);
        engine.root.updateWorldMatrix(true, true);
      }

      return [
        { name: 'rod small end on piston pin (max error, mm)', value: small * 1000, limit: 0.05 },
        { name: 'rod big end on crank pin, 3D (max error, mm)', value: big * 1000, limit: 0.05 },
        { name: 'flywheel in phase with crank (deg)', value: flyErr, limit: 0.001 },
        { name: 'cam angle = crank/2 (max error, deg)', value: camErr, limit: 0.01 },
        { name: 'valve face vs piston crown (mm; <= -0.5 means clear)', value: clearance * 1000, limit: -0.5 },
        { name: `piston stroke error vs ${(DIM.stroke * 1000).toFixed(1)} mm`, value: Math.abs(strokeMm - DIM.stroke * 1000), limit: 0.3 },
      ];
    },

    /**
     * Derive firing order and gaps from the live scene graph: TDC comes from
     * piston world positions projected onto the bank axis, and the firing TDC
     * is the one where that cylinder's four valve groups are all at their base.
     */
    measureFiringOrder() {
      const incoming = engine.crankAngle;
      const N = 720;
      const rec = CYLINDERS.map((c) => ({
        c,
        piston: engine.moving.pistons.find((r) => r.cyl === c).group,
        valves: engine.valves.filter((v) => v.cyl === c),
        axis: bankAxisWorld(c),
        along: [],
        closed: [],
      }));
      for (let a = 0; a < N; a += 1) {
        engine.crankAngle = a * DEG;
        engine.update(0, 0);
        engine.root.updateWorldMatrix(true, true);
        for (const r of rec) {
          r.piston.getWorldPosition(_p);
          r.along.push(_p.dot(r.axis));
          let closed = true;
          for (const v of r.valves) {
            v.group.getWorldPosition(_q);
            v.group.parent.localToWorld(_a.copy(v.base));
            if (_q.distanceTo(_a) > 1e-7) {
              closed = false;
              break;
            }
          }
          r.closed.push(closed);
        }
      }
      const fires = [];
      for (const r of rec) {
        for (let a = 0; a < N; a += 1) {
          const prev = r.along[(a + N - 1) % N];
          const next = r.along[(a + 1) % N];
          if (r.along[a] > prev && r.along[a] >= next && r.closed[a]) {
            fires.push({ number: r.c.number, angle: a });
          }
        }
      }
      fires.sort((x, y) => x.angle - y.angle);
      const start = Math.max(0, fires.findIndex((f) => f.number === 1));
      const ordered = [...fires.slice(start), ...fires.slice(0, start)];
      const angles = ordered.map((f) => f.angle);
      const intervals = angles.map((a, i) => mod(angles[(i + 1) % angles.length] - a, 720));

      engine.crankAngle = 0;
      engine.update(0, 0);
      engine.root.updateWorldMatrix(true, true);
      void incoming;
      return { order: ordered.map((f) => String(f.number)), angles, intervals };
    },

    dispose() {
      scene.remove(engine.root);
      disposeObject(engine.root);
    },
  };
}
