import * as THREE from 'three';
import { Engine } from './Engine.js';
import { DIM, CYL, FIRING_ORDER, FIRING_INTERVAL } from './config.js';
import { mod, DEG } from './util.js';
import { disposeObject } from '../../kit/geometry.js';

/** DAZA torque curve: 480 Nm from 1,700–5,850 rpm,400 PS from 5,850–7,000 (SSP661). */
const TORQUE_TABLE = [
  [0, 0], [500, 180], [1000, 330], [1700, 480], [3000, 480], [4500, 480],
  [5850, 480], [6400, 462], [7000, 430],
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
  return 430;
}

export const meta = {
  id: 'inline5',
  name: 'Inline-5',
  brand: '2.5 TFSI',
  headline: 'TURBO DOHC INLINE-5',
  subtitle: 'AUDI DAZA · 2.5 L · DOHC 20V · TWIN-SCROLL TURBO',
  pageTitle: 'Audi 2.5 TFSI Inline-5 Dynamometer — Test Cell 07',
  summary:
    'Audi EA855 EVO (DAZA): 82.5 × 92.8 mm, 2,480 cc, 88 mm bore pitch, aluminium crankcase with plasma-coated bores, six mains and a DOHC 20-valve head with exhaust AVS. Five even 144° firing intervals in the order 1-2-4-5-3, a twin-scroll B03G turbo and a 7,000 rpm ceiling.',
  cardSpecs: [
    ['LAYOUT', 'INLINE-5'],
    ['VALVETRAIN', 'DOHC · 20V AVS'],
    ['FIRING', '1-2-4-5-3'],
    ['ASPIRATION', 'TWIN-SCROLL TURBO'],
  ],
  redline: DIM.redline,
  sliderMax: 7000,
  sliderStep: 10,
  rpmScale: [0, 2000, 4000, 6000, 7000],
  gaugeLabels: ['0', '4', '7'],
  firing: {
    label: '1—2—4—5—3',
    chips: FIRING_ORDER,
    caption: 'FIRING ORDER · 144°',
    intervals: [144, 144, 144, 144, 144],
  },
  camLabel: 'CAM SPEED',
  camRatio: 0.5,
  cycleDegrees: 720,
  cellPlate: ['PRECISION DYNAMICS', 'ENGINE DYNAMOMETER · CELL 07', '480 Nm · 7,000 RPM'],
  torque(rpm) {
    return torqueAt(rpm) * Math.min(1, rpm / 600);
  },
  torquePeak: 485,
  help: [],
};

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();

export function create(ctx) {
  const engine = new Engine(ctx);
  const { scene } = ctx;

  // Turbo downpipe -> dyno extraction plenum inlet (world-space hose).
  const c = engine.collectorLocal;
  const y0 = DIM.originY;
  const outlets = [{
    points: [
      new THREE.Vector3(c.x, y0 + c.y, c.z),
      new THREE.Vector3(c.x - 0.004, y0 + c.y - 0.02, c.z + 0.08),
      new THREE.Vector3(c.x - 0.012, y0 + c.y - 0.12, 0.46),
      new THREE.Vector3(c.x - 0.028, y0 + c.y - 0.32, 0.64),
      new THREE.Vector3(-0.19, 0.58, 0.84),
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
    eventIndex: (crankDeg) => Math.floor(mod(crankDeg, 720) / FIRING_INTERVAL) % CYL.length,

    /** All values below are measured from world matrices of the live meshes. */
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
        engine.crankRotor.localToWorld(
          _b.set(-Math.sin(cyl.phase) * DIM.crankR, Math.cos(cyl.phase) * DIM.crankR, cyl.z),
        );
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

      // Stroke measured from the live piston meshes at the two extremes.
      const a0 = engine.crankAngle;
      const ys = [];
      for (const d of [0, 180]) {
        set(d);
        engine.moving.pistons[0].group.getWorldPosition(_a);
        ys.push(_a.y);
      }
      out.push({ name: 'piston stroke error vs 92.8 mm', value: Math.abs(Math.abs(ys[0] - ys[1]) * 1000 - DIM.stroke * 1000), limit: 0.3 });

      engine.crankAngle = incoming;
      engine.update(0, 0);
      engine.root.updateWorldMatrix(true, true);
      return out;
    },

    /** Firing order derived from piston TDCs where all valves are shut. */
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
