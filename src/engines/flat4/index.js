import * as THREE from 'three';
import { Engine } from './Engine.js';
import { DIM, CYL } from './config.js';
import { DEG, mod } from './util.js';
import { eventIndex } from './kin.js';
import { disposeObject } from '../../kit/geometry.js';

/** EJ257-flavoured torque curve: low-end turbo shove, peak near 4,000 rpm. */
const TORQUE_TABLE = [
  [0, 0], [500, 80], [1000, 150], [1500, 220], [2000, 280], [2500, 330],
  [3000, 365], [3500, 390], [4000, 405], [4500, 400], [5000, 385],
  [5500, 365], [6000, 340], [6500, 305], [6700, 285], [7500, 230], [8000, 180],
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
  return 180;
}

export const meta = {
  id: 'flat4',
  name: 'Flat-4',
  brand: 'EJ25',
  headline: 'DOHC TURBO BOXER-FOUR',
  subtitle: 'SUBARU EJ257 · 2.5 L · DOHC 16V · DYNAMOMETER',
  pageTitle: 'Subaru EJ257 Boxer-Four Dynamometer — Test Cell 07',
  summary:
    'Subaru EJ257: 99.5 × 79 mm (2,457 cc) horizontally opposed four with 113 mm bore pitch, 130.4 mm rods and 201 mm deck height. Four belt-driven DOHC cams run at half crank speed; even 180° firing in the order 1-3-2-4 and a 6,700 rpm redline.',
  cardSpecs: [
    ['LAYOUT', 'FLAT-4 · BOXER'],
    ['VALVETRAIN', 'DOHC · 16V'],
    ['FIRING', '1-3-2-4'],
    ['CYCLE', '4-stroke · 720°'],
  ],
  redline: DIM.redline,
  sliderMax: 8000,
  sliderStep: 10,
  rpmScale: [0, 2000, 4000, 6000, 8000],
  gaugeLabels: ['0', '4', '8'],
  firing: { label: '1—3—2—4', chips: ['1', '3', '2', '4'], caption: 'FIRING ORDER' },
  camLabel: 'CAM SPEED',
  camRatio: 0.5,
  cycleDegrees: 720,
  cellPlate: ['PRECISION DYNAMICS', 'ENGINE DYNAMOMETER · CELL 07', '410 Nm · 8,000 RPM'],
  torque(rpm) {
    return torqueAt(rpm) * Math.min(1, rpm / 700);
  },
  torquePeak: 410,
  help: [],
};

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();

export function create(ctx) {
  const engine = new Engine(ctx);
  const { scene } = ctx;
  const c = engine.collectorLocal;
  const y0 = DIM.originY;
  const outlets = [
    {
      points: [
        new THREE.Vector3(c.x, y0 + c.y, c.z),
        new THREE.Vector3(c.x - 0.002, y0 + c.y - 0.03, 0.98),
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
    eventIndex,

    /** All checks read world matrices of the live meshes, not the pose maths. */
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
      let pair = 0;
      let camErr = 0;
      let clear = -Infinity;
      for (let i = 0; i < CYL.length; i += 1) {
        const cyl = CYL[i];
        const rod = engine.moving.rods[i].group;
        const piston = engine.moving.pistons[i].group;
        rod.localToWorld(_a.set(0, DIM.rod, 0));
        piston.getWorldPosition(_b);
        small = Math.max(small, _a.distanceTo(_b));
        engine.crankRotor.localToWorld(
          _b.set(Math.cos(cyl.phase) * DIM.crankR, Math.sin(cyl.phase) * DIM.crankR, cyl.z),
        );
        rod.getWorldPosition(_a);
        big = Math.max(big, _a.distanceTo(_b));
      }
      // Opposed pistons at each station travel outboard together.
      for (const [i, j] of [[0, 1], [2, 3]]) {
        engine.moving.pistons[i].group.getWorldPosition(_a);
        engine.moving.pistons[j].group.getWorldPosition(_b);
        pair = Math.max(pair, Math.abs(CYL[i].side * _a.x - CYL[j].side * _b.x));
      }
      for (const c of engine.cams) {
        const d = Math.abs(mod(c.group.rotation.z - engine.crankAngle * 0.5 + Math.PI, Math.PI * 2) - Math.PI);
        camErr = Math.max(camErr, d / DEG);
      }
      for (const v of engine.vt.valves) {
        const piston = engine.moving.pistons[v.cyl.index].group;
        piston.getWorldPosition(_a);
        const crownAlong = v.cyl.side * _a.x + DIM.compHeight;
        v.group.getWorldPosition(_b);
        const valveAlong = v.cyl.side * _b.x;
        clear = Math.max(clear, crownAlong - valveAlong);
      }
      out.push({ name: 'rod small end on piston pin (max error, mm)', value: small * 1000, limit: 0.05 });
      out.push({ name: 'rod big end on crank pin, 3D (max error, mm)', value: big * 1000, limit: 0.05 });
      out.push({ name: 'opposed pistons travel together (max differ, mm)', value: pair * 1000, limit: 0.05 });
      out.push({ name: 'cam angle = crank/2 (max error, deg)', value: camErr, limit: 0.001 });
      out.push({ name: 'valve face vs piston crown (mm; <= -0.5 means clear)', value: clear * 1000, limit: -0.5 });
      const p0 = engine.moving.accessoryPulleys[0];
      const pulleyErr = Math.abs(mod(p0.group.rotation.z - engine.crankAngle + Math.PI, Math.PI * 2) - Math.PI) / DEG;
      out.push({ name: 'accessory crank pulley in phase (deg)', value: pulleyErr, limit: 0.001 });

      const ys = [];
      for (const d of [0, 180]) {
        set(d);
        engine.moving.pistons[0].group.getWorldPosition(_a);
        ys.push(CYL[0].side * _a.x);
      }
      out.push({ name: 'piston stroke error vs 79 mm', value: Math.abs(Math.abs(ys[0] - ys[1]) * 1000 - 79), limit: 0.3 });

      engine.crankAngle = incoming;
      engine.update(0, 0);
      engine.root.updateWorldMatrix(true, true);
      return out;
    },

    /** Firing events derived from piston TDC maxima with all valves closed. */
    measureFiringOrder() {
      const N = 720;
      const rec = CYL.map((c) => ({ c, along: [], closed: [] }));
      for (let a = 0; a < N; a += 1) {
        engine.crankAngle = a * DEG;
        engine.update(0, 0);
        engine.root.updateWorldMatrix(true, true);
        for (const r of rec) {
          engine.moving.pistons[r.c.index].group.getWorldPosition(_a);
          r.along.push(r.c.side * _a.x);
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
          const p = r.along[(a + N - 1) % N];
          const n = r.along[(a + 1) % N];
          if (r.along[a] > p && r.along[a] >= n && r.closed[a]) fires.push({ n: r.c.number, a });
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
