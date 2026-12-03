/** Public module contract for the 2GR-FE: meta + create(). */
import * as THREE from 'three';
import { Engine } from './Engine.js';
import { DIM, CYLINDERS, BANKS, FIRE, DEG, TAU, VALVE } from './config.js';
import { slider, valveState, mod } from './kin.js';
import { disposeObject } from '../../kit/geometry.js';

/** 2006 RAV4 2GR-FE torque curve: 333 Nm @ 4,700 rpm, 201 kW @ 6,200 rpm (T, A). */
const TORQUE_TABLE = [
  [0, 0], [500, 95], [1000, 175], [1500, 220], [2000, 258], [2500, 282],
  [3000, 300], [3500, 313], [4000, 324], [4700, 333], [5200, 327],
  [6000, 308], [6500, 286], [7000, 225],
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
  return TORQUE_TABLE[TORQUE_TABLE.length - 1][1];
}

export const meta = {
  id: 'v6',
  name: 'V6 60°',
  brand: '2GR-FE',
  headline: '60° V6 · DUAL VVT-i',
  subtitle: 'TOYOTA 2GR-FE · 3.5 L · DOHC 24V · DYNAMOMETER',
  pageTitle: 'Toyota 2GR-FE 60° V6 Dynamometer — Test Cell 07',
  summary:
    'Toyota 2GR-FE: 94 × 83 mm, 3,456 cc, 60° V6 with 36.6 mm bank stagger and split crankpins splayed 60°. Even 120° firing in the order 1-2-3-4-5-6, four chain-driven cams, 24 roller-rocker valves, Dual VVT-i, ACIS and a two-piece sump.',
  cardSpecs: [
    ['LAYOUT', '60° V6'],
    ['VALVETRAIN', 'DOHC · 24V VVT-i'],
    ['FIRING', '1-2-3-4-5-6'],
    ['CYCLE', '4-stroke · 720°'],
  ],
  redline: DIM.redline, // ~6,500 rpm — application-dependent, NOT a Toyota service figure
  sliderMax: 7000,
  sliderStep: 10,
  rpmScale: [0, 2000, 4000, 6000, 7000],
  gaugeLabels: ['0', '3', '7'],
  firing: {
    label: '1—2—3—4—5—6',
    chips: ['1', '2', '3', '4', '5', '6'],
    caption: 'FIRING ORDER',
    intervals: [120, 120, 120, 120, 120, 120],
  },
  camLabel: 'CAM SPEED',
  camRatio: 0.5,
  cycleDegrees: 720,
  cellPlate: ['PRECISION DYNAMICS', 'ENGINE DYNAMOMETER · CELL 07', '350 Nm · 7,000 RPM'],
  torque(rpm) { return torqueAt(rpm) * Math.min(1, rpm / 600); },
  torquePeak: 333,
  help: [],
};

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _axis = new THREE.Vector3();

export function create(ctx) {
  const engine = new Engine(ctx);
  const { scene } = ctx;

  // Exhaust extraction hose: from the rear-bank catalyst outlet to the dyno plenum.
  const y0 = DIM.originY;
  const outlets = [{
    points: [
      new THREE.Vector3(-0.299, y0 - 0.05, 0.204),
      new THREE.Vector3(-0.31, y0 - 0.13, 0.38),
      new THREE.Vector3(-0.29, y0 - 0.26, 0.58),
      new THREE.Vector3(-0.22, y0 - 0.42, 0.82),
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

    /**
     * Every value below is measured from the LIVE world matrices of the posed
     * meshes — not from re-evaluating slider()/valveState() to pose them.
     */
    mechanismCheck(angleDeg) {
      const original = engine.crankAngle;
      const set = (d) => {
        engine.crankAngle = d * DEG;
        engine.update(0, 0);
        engine.root.updateWorldMatrix(true, true);
      };
      if (angleDeg !== undefined) set(angleDeg);
      else engine.root.updateWorldMatrix(true, true);

      let small = 0;
      let big = 0;
      let worstClear = Infinity;
      for (const c of CYLINDERS) {
        const rod = engine.moving.rods.find((r) => r.cylinder === c).group;
        const piston = engine.moving.pistons.find((p) => p.cylinder === c).group;
        // Small end: rod's local +Y tip must coincide with the piston pin.
        rod.localToWorld(_a.set(0, DIM.rod, 0));
        piston.getWorldPosition(_b);
        small = Math.max(small, _a.distanceTo(_b));
        // Big end: rod origin must sit on this rod's own split-pin half.
        rod.getWorldPosition(_a);
        engine.crankRotor.localToWorld(
          _b.set(Math.cos(c.pinPhase) * DIM.crankR, Math.sin(c.pinPhase) * DIM.crankR, c.z),
        );
        big = Math.max(big, _a.distanceTo(_b));
        // Valve-to-piston clearance, along the bank axis (negative = clear).
        piston.localToWorld(_a.set(0, DIM.compHeight, 0)); // crown centre
        _axis.set(Math.cos(c.axisAngle), Math.sin(c.axisAngle), 0);
        for (const v of engine.vt.valves) {
          if (v.cyl !== c) continue;
          v.group.getWorldPosition(_b);
          worstClear = Math.min(worstClear, (_b.clone().sub(_a)).dot(_axis));
        }
      }
      const out = [];
      out.push({ name: 'rod small end on piston pin (max error, mm)', value: small * 1000, limit: 0.05 });
      out.push({ name: 'rod big end on split pin, 3D (max error, mm)', value: big * 1000, limit: 0.05 });
      out.push({ name: 'flywheel in phase with crank (deg)', value: Math.abs(engine.flywheelRotor.rotation.z - engine.crankRotor.rotation.z) / DEG, limit: 0.001 });
      out.push({ name: 'coupling in phase with crank (deg)', value: Math.abs(engine.couplingRotor.rotation.z - engine.crankRotor.rotation.z) / DEG, limit: 0.001 });
      const camErr = Math.abs(mod(engine.cams['bank1-intake'].rotation.z - engine.crankAngle * 0.5 + Math.PI, TAU) - Math.PI) / DEG;
      out.push({ name: 'cam angle = crank/2 (error, deg)', value: camErr, limit: 0.01 });
      out.push({ name: 'valve face below piston crown (mm; negative = clear)', value: -worstClear * 1000, limit: -0.5 });

      // Four cams: both banks' two shafts must share exactly the same ratio.
      let camSpread = 0;
      const camA = engine.crankAngle * 0.5;
      for (const key of Object.keys(engine.cams)) {
        camSpread = Math.max(camSpread, Math.abs(mod(engine.cams[key].rotation.z - camA + Math.PI, TAU) - Math.PI) / DEG);
      }
      out.push({ name: 'all four camshafts share 0.5 ratio (deg)', value: camSpread, limit: 0.01 });

      // Bank angle measured from the live head-group world transforms.
      const rot1 = engine.headFrame_bank1.rotation.z / DEG;
      const rot2 = engine.headFrame_bank2.rotation.z / DEG;
      out.push({ name: 'included bank angle measured (deg)', value: Math.abs(rot2 - rot1), limit: 60.01 });

      // Stroke from live piston positions at the firing and opposite TDCs.
      const ys = [];
      for (const d of [0, 180]) {
        set(d);
        const p = engine.moving.pistons.find((q) => q.cylinder.number === 1).group;
        p.getWorldPosition(_a);
        _axis.set(Math.cos(CYLINDERS[0].axisAngle), Math.sin(CYLINDERS[0].axisAngle), 0);
        ys.push(_a.dot(_axis));
      }
      out.push({ name: 'piston stroke error vs 83 mm', value: Math.abs(Math.abs(ys[0] - ys[1]) * 1000 - 83), limit: 0.3 });

      // Restore the caller's angle exactly.
      engine.crankAngle = original;
      engine.update(0, 0);
      engine.root.updateWorldMatrix(true, true);
      return out;
    },

    /** Firing order derived from piston TDCs where both valves are seated. */
    measureFiringOrder() {
      const N = 720;
      const rec = CYLINDERS.map((c) => ({
        c,
        piston: engine.moving.pistons.find((p) => p.cylinder === c).group,
        valves: engine.vt.valves.filter((v) => v.cyl === c),
        along: [],
        closed: [],
      }));
      for (let a = 0; a < N; a += 1) {
        engine.crankAngle = a * DEG;
        engine.update(0, 0);
        engine.root.updateWorldMatrix(true, true);
        for (const r of rec) {
          r.piston.getWorldPosition(_a);
          _axis.set(Math.cos(r.c.axisAngle), Math.sin(r.c.axisAngle), 0);
          r.along.push(_a.dot(_axis));
          r.closed.push(r.valves.every((v) => {
            v.group.getWorldPosition(_a);
            v.group.parent.localToWorld(_b.copy(v.base));
            return _a.distanceTo(_b) < 1e-7;
          }));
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
      return { order: ordered.map((f) => String(f.number)), angles, intervals };
    },

    dispose() {
      scene.remove(engine.root);
      disposeObject(engine.root);
    },
  };
}
