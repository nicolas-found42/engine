import * as THREE from 'three';
import { Engine } from './Engine.js';
import { DIM, CYL, DEG, TAU, mod } from './config.js';
import { firingIntervals } from './config.js';
import { disposeObject } from '../../kit/geometry.js';

const TORQUE_TABLE = [
  [0, 0], [500, 52], [1000, 78], [1500, 96], [2000, 106], [2500, 113],
  [3000, 117], [3500, 117], [4000, 112], [4500, 105], [5000, 97],
  [5200, 92], [5500, 86], [6000, 72],
];
function torqueAt(rpm) {
  if (rpm <= 0) return 0;
  for (let i = 1; i < TORQUE_TABLE.length; i += 1) {
    const [r1, t1] = TORQUE_TABLE[i];
    if (rpm <= r1) {
      const [r0, t0] = TORQUE_TABLE[i - 1];
      return t0 + ((t1 - t0) * (rpm - r0)) / (r1 - r0);
    }
  }
  return 60;
}

export const meta = {
  id: 'vtwin',
  name: 'V-Twin 45°',
  brand: 'TWIN CAM 88',
  headline: 'HARLEY-DAVIDSON 45° V-TWIN',
  subtitle: 'TWIN CAM 88A · 1,448 cc · PUSHROD OHV · DYNAMOMETER',
  pageTitle: 'Harley-Davidson Twin Cam 88 Dynamometer — Test Cell 07',
  summary:
    'Harley-Davidson Twin Cam 88: 95.25 x 101.6 mm, 45 deg V-twin with ONE shared crank pin and knife-and-fork rods. Two half-speed chain-driven cams, four pushrods, 12 mm valve lift and the famous uneven 315/405 deg firing cadence.',
  cardSpecs: [
    ['LAYOUT', '45° V-TWIN'],
    ['VALVETRAIN', 'PUSHROD · 4 VALVES'],
    ['FIRING', '1—2 · 315°/405°'],
    ['CYCLE', '4-stroke · 720°'],
  ],
  redline: DIM.redline,
  sliderMax: 6000,
  sliderStep: 10,
  rpmScale: [0, 2000, 4000, 5500],
  gaugeLabels: ['0', '2', '5.5'],
  firing: {
    label: '1—2',
    chips: ['1', '2'],
    caption: '315° / 405° UNEVEN FIRING',
    intervals: firingIntervals(1), // [315, 405], measured from cylinder 1
  },
  camLabel: 'CAM SPEED',
  camRatio: 0.5,
  cycleDegrees: 720,
  cellPlate: ['PRECISION DYNAMICS', 'ENGINE DYNAMOMETER · CELL 07', '120 Nm · 6,000 RPM'],
  torque(rpm) {
    return torqueAt(rpm) * Math.min(1, rpm / 650);
  },
  torquePeak: 118,
  help: [],
};

const _p = new THREE.Vector3();
const _q = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _quatAsm = new THREE.Quaternion();
const _quatRel = new THREE.Quaternion();
const _euler = new THREE.Euler();

/** Bank axis read from the live piston's world quaternion (includes presentation rotation). */
function liveAxis(pistonGroup) {
  pistonGroup.getWorldQuaternion(_quat);
  return new THREE.Vector3(0, 1, 0).applyQuaternion(_quat).normalize();
}

/** x-axis rotation of a live mesh, wrapped to [-PI,PI]. */
function camRotation(mesh, asm) {
  // Both quaternions come from live world matrices; remove the presentation
  // yaw of the assembly so the cam's own X-axis rotation is measured.
  mesh.getWorldQuaternion(_quat);
  asm.getWorldQuaternion(_quatAsm);
  _quatRel.copy(_quatAsm).invert().multiply(_quat);
  _euler.setFromQuaternion(_quatRel, 'XYZ');
  return Math.atan2(Math.sin(_euler.x), Math.cos(_euler.x));
}

function wrapPi(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

export function create(ctx) {
  const engine = new Engine(ctx);
  const { scene } = ctx;
  const S = DIM.rootScale;

  // 2-into-1 collector -> dyno extraction plenum (world space). The assembly is
  // rotated for presentation, so apply that transform before the root scale.
  const c = new THREE.Vector3(engine.collectorLocal.x, engine.collectorLocal.y, engine.collectorLocal.z)
    .applyEuler(engine.asm.rotation).multiplyScalar(S);
  const cx = c.x;
  const cy = DIM.originY + c.y;
  const cz = c.z;
  const outlets = [
    {
      points: [
        new THREE.Vector3(cx, cy, cz),
        new THREE.Vector3(cx - 0.002, cy - 0.06, cz + 0.1),
        new THREE.Vector3(cx - 0.006, cy - 0.17, cz + 0.26),
        new THREE.Vector3(cx - 0.012, cy - 0.31, cz + 0.44),
        new THREE.Vector3(-0.16, 0.58, 0.83),
        new THREE.Vector3(-0.16, 0.47, 1.02),
      ],
    },
  ];

  /** Pose the engine at an angle, measuring only live scene-graph state. */
  function setAngle(deg) {
    engine.crankAngle = deg * DEG;
    engine.update(0, 0);
    engine.root.updateWorldMatrix(true, true);
  }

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
    eventIndex(crankDeg) {
      const d = mod(crankDeg, 720);
      const d0 = Math.min(d, 720 - d);
      const d1 = Math.abs(mod(d - 315, 720));
      return d0 <= d1 ? 0 : 1;
    },

    /**
     * Every row below is measured from world matrices of the live meshes after
     * posing the engine. World distances are divided by the presentation scale
     * so the reported millimetres are true engine dimensions.
     */
    mechanismCheck(angleDeg) {
      const incoming = engine.crankAngle;
      if (angleDeg !== undefined) setAngle(angleDeg);
      else engine.root.updateWorldMatrix(true, true);

      let small = 0;
      let big = 0;
      let camErr = 0;
      let clearance = -Infinity;
      for (let i = 0; i < CYL.length; i += 1) {
        const cyl = CYL[i];
        const rod = engine.moving.rods[i].group;
        const piston = engine.moving.pistons[i].group;
        rod.localToWorld(_p.set(0, DIM.rod, 0));
        piston.getWorldPosition(_q);
        small = Math.max(small, _p.distanceTo(_q) / S);
        rod.getWorldPosition(_p);
        engine.pinMarkers[i].getWorldPosition(_q);
        big = Math.max(big, _p.distanceTo(_q) / S);

        const cam = engine.cams[cyl.number];
        const observed = camRotation(cam.rotor.children[0], engine.asm);
        const expected = engine.crankAngle * DIM.camRatio + cyl.camPhase;
        camErr = Math.max(camErr, Math.abs(wrapPi(observed - expected)) / DEG);

        const axis = liveAxis(piston);
        const crown = piston.getWorldPosition(_p).sub(engine.root.position).divideScalar(S).dot(axis) + DIM.compHeight;
        for (const v of engine.vt.valves) {
          if (v.cyl !== cyl) continue;
          const face = v.group.getWorldPosition(_q).sub(engine.root.position).divideScalar(S).dot(axis);
          clearance = Math.max(clearance, crown - face);
        }
      }
      const flyErr = Math.abs(engine.flywheelRotor.rotation.x - engine.crankRotor.rotation.x) / DEG;

      // Stroke from the live piston world transform at its two TDC/BDC passes.
      setAngle(0);
      const t0 = engine.moving.pistons[0].group.getWorldPosition(_p).clone().sub(engine.root.position).divideScalar(S);
      setAngle(180);
      const t1 = engine.moving.pistons[0].group.getWorldPosition(_q).clone().sub(engine.root.position).divideScalar(S);
      const ax = liveAxis(engine.moving.pistons[0].group);
      const stroke = Math.abs(t0.clone().sub(t1).dot(ax));

      engine.crankAngle = incoming;
      engine.update(0, 0);
      engine.root.updateWorldMatrix(true, true);
      return [
        { name: 'rod small end on piston pin (max error, mm)', value: small * 1000, limit: 0.05 },
        { name: 'rod big end on shared crank pin, 3D (max error, mm)', value: big * 1000, limit: 0.05 },
        { name: 'flywheel in phase with crank (deg)', value: flyErr, limit: 0.001 },
        { name: 'both cams at crank/2 (max error, deg)', value: camErr, limit: 0.01 },
        { name: 'valve face vs piston crown (mm; negative = clear)', value: clearance * 1000, limit: -0.5 },
        { name: 'piston stroke error vs 101.6 mm', value: Math.abs(stroke * 1000 - 101.6), limit: 0.3 },
      ];
    },

    /**
     * Firing events are recovered from piston world transforms (top of travel
     * along each bank axis) and valve world positions (both valves shut), not
     * from the firing table.
     */
    measureFiringOrder() {
      const N = 720;
      const rec = CYL.map((c) => ({ c, along: [], closed: [] }));
      for (let a = 0; a < N; a += 1) {
        setAngle(a);
        for (const r of rec) {
          const piston = engine.moving.pistons[r.c.index].group;
          const axis = liveAxis(piston);
          r.along.push(piston.getWorldPosition(_p).sub(engine.root.position).divideScalar(S).dot(axis));
          let closed = true;
          for (const v of engine.vt.valves) {
            if (v.cyl !== r.c) continue;
            v.group.getWorldPosition(_p);
            v.group.parent.localToWorld(_q.copy(v.base));
            if (_p.distanceTo(_q) > 1e-7) closed = false;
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
      setAngle(0); // contract: leave the engine posed at 0 deg
      return { order: ordered.map((f) => String(f.number)), angles, intervals };
    },

    dispose() {
      scene.remove(engine.root);
      disposeObject(engine.root);
    },
  };
}