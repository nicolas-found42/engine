/** Engine module contract: meta + create() for the BMW N73 6.0 L 60° V12. */
import * as THREE from 'three';
import { Engine } from './Engine.js';
import { DIM, CYLINDERS, FIRING_ORDER, DEG, mod } from './config.js';
import { disposeObject } from '../../kit/geometry.js';

const TORQUE = [
  [0, 0], [550, 330], [1500, 470], [2500, 550], [3950, 600], [4800, 588],
  [6000, 535], [6500, 490], [7000, 420],
];
function torqueAt(rpm) {
  if (rpm <= 0) return 0;
  for (let i = 1; i < TORQUE.length; i += 1) {
    const [r1, t1] = TORQUE[i];
    if (rpm <= r1) {
      const [r0, t0] = TORQUE[i - 1];
      const k = (rpm - r0) / (r1 - r0);
      return t0 + (t1 - t0) * k;
    }
  }
  return 420;
}

export const meta = {
  id: 'v12',
  name: 'V12 60°',
  brand: 'N73',
  headline: 'BMW N73 6.0 V12',
  subtitle: '60° V12 · 5,972 CC · VALVETRONIC · DYNAMOMETER',
  pageTitle: 'BMW N73 V12 Dynamometer — Test Cell 07',
  summary:
    'BMW N73B60: 89 × 80 mm, 5,972 cc 60-degree V12 with a derived six-throw 0/120/240 crank, 48 valves (35/29 mm), variable 0.3–9.85 mm intake lift, twin separate plenums, two-belt front drive and even 60-degree firing at 1-7-5-11-3-9-6-12-2-8-4-10.',
  cardSpecs: [
    ['LAYOUT', '60° V12 · 5,972 CC'],
    ['VALVETRAIN', 'DOHC · 48V · VALVETRONIC'],
    ['FIRING', '1-7-5-11-3-9-6-12-2-8-4-10'],
    ['CYCLE', '4-stroke · 720°'],
  ],
  redline: DIM.redline,
  sliderMax: 7000,
  sliderStep: 10,
  rpmScale: [0, 2000, 4000, 6000, 7000],
  gaugeLabels: ['0', '3', '6.5'],
  firing: {
    label: '1—7—5—11—3—9—6—12—2—8—4—10',
    chips: FIRING_ORDER,
    caption: 'FIRING ORDER · 60° EVENTS',
  },
  camLabel: 'CAM SPEED',
  camRatio: 0.5,
  cycleDegrees: 720,
  cellPlate: ['PRECISION DYNAMICS', 'ENGINE DYNAMOMETER · CELL 07', '6500 RPM · 600 NM'],
  torque(rpm) {
    return torqueAt(rpm) * Math.min(1, rpm / 400);
  },
  torquePeak: 620,
  help: [],
};

const _p = new THREE.Vector3();
const _q = new THREE.Vector3();
const _w = new THREE.Vector3();
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function create(ctx) {
  const engine = new Engine(ctx);
  const { scene } = ctx;

  // One dyno extraction hose per bank, both terminating at the TestStand plenum.
  const outlets = ['left', 'right'].map((id) => {
    const c = engine.collectorLocal[id];
    const y0 = DIM.originY;
    const side = id === 'left' ? -1 : 1;
    return {
      points: [
        V(c.x, y0 + c.y, c.z),
        V(c.x * 1.04, y0 + c.y - 0.08, 0.55),
        V(c.x * 0.82, y0 + c.y - 0.25, 0.77),
        V(side * 0.14, 0.56, 0.92),
        V(-0.16 + (side > 0 ? 0.06 : 0), 0.47, 1.02),
      ],
    };
  });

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
    eventIndex: (crankDeg) => Math.floor(mod(crankDeg, 720) / 60) % 12,

    /**
     * Every row below is measured from the live world matrices of the posed
     * meshes. The incoming crank angle and Valvetronic setting are restored.
     */
    mechanismCheck(angleDeg) {
      const incoming = engine.crankAngle;
      const previousLock = engine.valvetronicLock;
      engine.valvetronicLock = 1; // worst-case (full) valve lift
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
      for (const cyl of CYLINDERS) {
        const rod = engine.moving.rods.find((r) => r.cylinder === cyl);
        const piston = engine.moving.pistons.find((p) => p.cylinder === cyl);
        rod.group.localToWorld(_p.set(0, DIM.rod, 0));
        piston.group.getWorldPosition(_q);
        small = Math.max(small, _p.distanceTo(_q));

        // Crank pin in the rotor frame (throw rotation is already baked in).
        _p.set(
          DIM.crankR * Math.cos(cyl.phase),
          DIM.crankR * Math.sin(cyl.phase),
          cyl.z + cyl.rodSide * DIM.rodZOffset,
        );
        engine.crankRotor.localToWorld(_p);
        rod.group.getWorldPosition(_q);
        big = Math.max(big, _p.distanceTo(_q));

        const crown = engine.alongBank(cyl, piston.group.getWorldPosition(_w)) + DIM.compHeight;
        for (const v of engine.valves[cyl.bank]) {
          if (v.cylinder !== cyl) continue;
          v.group.getWorldPosition(_q);
          clear = Math.max(clear, crown - engine.alongBank(cyl, _q));
        }
      }
      const flyErr = Math.abs(engine.flywheelRotor.rotation.z - engine.crankRotor.rotation.z) / DEG;
      let camErr = 0;
      for (const cam of engine.moving.cams) {
        camErr = Math.max(camErr, Math.abs(cam.group.rotation.z + engine.crankAngle / 2) / DEG);
      }

      set(0);
      const top = engine.alongBank(CYLINDERS[0], engine.moving.pistons[0].group.getWorldPosition(_w));
      set(180);
      const bottom = engine.alongBank(CYLINDERS[0], engine.moving.pistons[0].group.getWorldPosition(_w));

      engine.crankAngle = incoming;
      engine.update(0, 0);
      engine.root.updateWorldMatrix(true, true);
      engine.valvetronicLock = previousLock;
      return [
        { name: 'rod small end on piston pin (max error, mm)', value: small * 1000, limit: 0.05 },
        { name: 'rod big end on crank pin, 3D (max error, mm)', value: big * 1000, limit: 0.05 },
        { name: 'flywheel in phase with crank (error, deg)', value: flyErr, limit: 0.001 },
        { name: 'cam angle = crank/2 (error, deg)', value: camErr, limit: 0.01 },
        { name: 'valve face vs piston crown (mm; <= -0.5 means clear)', value: clear * 1000, limit: -0.5 },
        { name: 'piston stroke error vs 80 mm', value: Math.abs(Math.abs(top - bottom) * 1000 - 80), limit: 0.3 },
      ];
    },

    /**
     * Measure cylinder firing from piston TDC + both valve sets closed, using
     * world transforms sampled over the whole 720-degree cycle. Ends at 0 deg.
     */
    measureFiringOrder() {
      const incoming = engine.crankAngle;
      const previousLock = engine.valvetronicLock;
      engine.valvetronicLock = 1;
      const N = 720;
      const rec = CYLINDERS.map((cyl) => ({
        cyl,
        piston: engine.moving.pistons.find((p) => p.cylinder === cyl),
        valves: engine.valves[cyl.bank].filter((v) => v.cylinder === cyl),
        along: [],
        closed: [],
      }));
      for (let a = 0; a < N; a += 1) {
        engine.crankAngle = a * DEG;
        engine.update(0, 0);
        engine.root.updateWorldMatrix(true, true);
        for (const r of rec) {
          r.along.push(engine.alongBank(r.cyl, r.piston.group.getWorldPosition(_p)));
          let closed = true;
          for (const v of r.valves) {
            v.group.getWorldPosition(_p);
            v.group.parent.worldToLocal(_p);
            if (Math.abs(_p.y - v.baseY) > 1e-7) closed = false;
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
            fires.push({ n: r.cyl.number, a });
          }
        }
      }
      fires.sort((x, y) => x.a - y.a);
      const start = Math.max(0, fires.findIndex((f) => f.n === 1));
      const ordered = [...fires.slice(start), ...fires.slice(0, start)];
      const angles = ordered.map((f) => f.a);
      const intervals = angles.map((a, i) => mod(angles[(i + 1) % angles.length] - a, 720));
      engine.crankAngle = 0;
      engine.update(0, 0);
      engine.root.updateWorldMatrix(true, true);
      engine.valvetronicLock = previousLock;
      return { order: ordered.map((f) => String(f.n)), angles, intervals };
    },

    dispose() {
      scene.remove(engine.root);
      disposeObject(engine.root);
    },
  };
}
