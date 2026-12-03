import * as THREE from 'three';
import { Engine } from './Engine.js';
import { DIM, DEG, BANKS, CYLINDERS, mod, pistonKinematics } from './config.js';
import { disposeObject } from '../../kit/geometry.js';

/**
 * Engine module contract (shared by every engine in src/engines/*):
 *
 *   meta   - static description used by the menu, HUD and dyno.
 *   create - builds the engine into `scene` and returns an instance:
 *              root, crankAngle, update(dt, rpm), eventIndex(crankDeg),
 *              exhaustOutlets, mechanismCheck(), dispose()
 */
export const meta = {
  id: 'v8',
  name: '90° V8',
  brand: 'V8',
  headline: 'CROSS-PLANE V8',
  subtitle: '90° V8 · 4.4 L · DOHC 32V · DYNAMOMETER',
  pageTitle: 'V8 Dynamometer — Test Cell 07',
  summary:
    '4.4 L (92 × 82 mm) cross-plane 90° V8, Coyote-style architecture: four chain-driven overhead cams, 32 valves, bare aluminium block and heads, composite cam covers and plenum. Four power strokes per bank, alternating banks.',
  cardSpecs: [
    ['LAYOUT', '90° V8'],
    ['VALVETRAIN', 'DOHC · 32V'],
    ['FIRING', '1-8-7-2-6-5-4-3'],
    ['CYCLE', '4-stroke · 720°'],
  ],
  redline: DIM.redline,
  sliderMax: 7000,
  sliderStep: 10,
  rpmScale: [0, 2000, 4000, 6000, 7000],
  gaugeLabels: ['0', '4', '7'],
  firing: {
    label: '1—8—7—2—6—5—4—3',
    chips: ['1', '8', '7', '2', '6', '5', '4', '3'],
    caption: 'FIRING ORDER',
  },
  camLabel: 'CAM SPEED',
  camRatio: 0.5,
  cycleDegrees: 720,
  cellPlate: ['PRECISION DYNAMICS', 'ENGINE DYNAMOMETER · CELL 07', '10,000 RPM'],
  torque(rpm) {
    // ~430 Nm peak near 4500 rpm, falling to ~330 Nm at the 7000 rpm redline.
    if (rpm <= 80) return 0;
    const lo = [[0, 0], [500, 250], [1500, 330], [3000, 395], [4500, 430], [5500, 410], [7000, 330]];
    const r = Math.min(rpm, 7500);
    let v = lo[lo.length - 1][1];
    for (let i = 1; i < lo.length; i += 1) {
      if (r <= lo[i][0]) {
        const [x0, y0] = lo[i - 1];
        const [x1, y1] = lo[i];
        const t = (r - x0) / (x1 - x0);
        v = y0 + (y1 - y0) * (t * t * (3 - 2 * t) * 0.35 + t * 0.65);
        break;
      }
    }
    return v * Math.min(1, rpm / 400);
  },
  torquePeak: 440,
  help: [],
};

const UP = new THREE.Vector3(0, 1, 0);
const _p = new THREE.Vector3();
const _q = new THREE.Vector3();

export function create(ctx) {
  const engine = new Engine(ctx);
  const scene = ctx.scene;

  // Dyno extraction hoses start at the header collector outlets.
  const outlets = [-1, 1].map((side) => ({
    points: [
      new THREE.Vector3(side * 0.345, 0.84, 0.61),
      new THREE.Vector3(side * 0.35, 0.72, 0.68),
      new THREE.Vector3(side * 0.33, 0.56, 0.8),
      new THREE.Vector3(side * 0.22, 0.47, 0.93),
      new THREE.Vector3(side * 0.16, 0.47, 1.02),
    ],
  }));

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
    eventIndex: (crankDeg) => Math.floor(mod(crankDeg - 45, 720) / 90),

    /** Measured from the live scene graph (not from the kinematics formulae). */
    mechanismCheck(angleDeg) {
      if (angleDeg !== undefined) {
        engine.crankAngle = angleDeg * DEG;
        engine.update(0, 0);
      }
      engine.root.updateWorldMatrix(true, true);
      const results = [];
      let worstSmall = 0;
      let worstBig = 0;
      for (const rod of engine.moving.rods) {
        const piston = engine.moving.pistons.find((p) => p.cylinder === rod.cylinder);
        const kin = pistonKinematics(rod.cylinder, engine.crankAngle);
        rod.group.localToWorld(_p.set(0, DIM.rodLength, 0));
        piston.group.getWorldPosition(_q);
        worstSmall = Math.max(worstSmall, _p.distanceTo(_q));
        // The big end must sit on the crank pin that is drawn on the rotating crankshaft.
        rod.group.getWorldPosition(_p);
        engine.crankRotor.updateWorldMatrix(true, false);
        // Pin position in the rotating crank frame, as modelled by the crank throw groups.
        const phase = DIM.pinPhases[rod.cylinder.index];
        engine.crankRotor.localToWorld(
          _q.set(Math.cos(phase) * DIM.crankRadius, Math.sin(phase) * DIM.crankRadius, 0),
        );
        _q.z = _p.z; // rods are offset along the pin; only the x/y position is checked
        worstBig = Math.max(worstBig, Math.hypot(_p.x - _q.x, _p.y - _q.y));
      }
      results.push({ name: 'rod small end on wrist pin (max error, mm)', value: worstSmall * 1000, limit: 0.5 });
      results.push({ name: 'rod big end on crank pin, xy (max error, mm)', value: worstBig * 1000, limit: 0.5 });
      return results;
    },

    /**
     * Firing order measured from the scene graph: piston TDC angles come from the
     * piston group positions, and the firing TDC is the one where both valves of
     * that cylinder are physically closed.
     */
    measureFiringOrder() {
      const rec = CYLINDERS.map((c) => ({
        c,
        piston: engine.moving.pistons.find((p) => p.cylinder === c),
        valves: BANKS.flatMap((b) => engine.heads[b.id].valves).filter((v) => v.cylinder === c),
        along: [],
        closed: [],
      }));
      const N = 720;
      for (let a = 0; a < N; a += 1) {
        engine.crankAngle = a * DEG;
        engine.update(0, 0);
        for (const r of rec) {
          const kin = pistonKinematics(r.c, a * DEG);
          r.along.push(r.piston.group.position.dot(kin.axis));
          r.closed.push(r.valves.every((v) => Math.abs(v.group.position.y - v.baseY) < 1e-7));
        }
      }
      const fires = [];
      for (const r of rec) {
        for (let a = 0; a < N; a += 1) {
          const prev = r.along[(a + N - 1) % N];
          const next = r.along[(a + 1) % N];
          if (r.along[a] > prev && r.along[a] >= next && r.closed[a]) fires.push({ cylinder: r.c.number, angle: a });
        }
      }
      fires.sort((x, y) => x.angle - y.angle);
      const start = fires.findIndex((f) => f.cylinder === 1);
      const ordered = [...fires.slice(start), ...fires.slice(0, start)];
      const angles = ordered.map((f) => f.angle);
      const intervals = angles.map((a, i) => mod(angles[(i + 1) % angles.length] - a, 720));
      engine.crankAngle = 0;
      engine.update(0, 0);
      return { order: ordered.map((f) => String(f.cylinder)), angles, intervals };
    },

    /** Per-cylinder piston stroke measured over a full 720° cycle (mm). */
    pistonTravel(step = 2) {
      const rows = CYLINDERS.map((c) => ({ cylinder: c.number, min: Infinity, max: -Infinity }));
      for (let a = 0; a <= 720; a += step) {
        for (const c of CYLINDERS) {
          const kin = pistonKinematics(c, a * DEG);
          const rec = rows.find((o) => o.cylinder === c.number);
          rec.min = Math.min(rec.min, kin.along);
          rec.max = Math.max(rec.max, kin.along);
        }
      }
      return rows.map((r) => ({ cylinder: r.cylinder, strokeMm: (r.max - r.min) * 1000 }));
    },

    dispose() {
      scene.remove(engine.root);
      disposeObject(engine.root);
    },
  };
}
