import * as THREE from 'three';
import { Radial9Engine } from './Engine.js';
import { DIM, CYL, FIRE, FIRING_ORDER, DEG, mod, wrapPi } from './config.js';
import { camAngle, propAngle, valveLift } from './kin.js';
import { disposeObject } from '../../kit/geometry.js';

/** R-1820-82 class torque: ~1,525 hp at 2,800 rpm, broad radial low-end. */
const TORQUE_TABLE = [
  [0, 0], [600, 1750], [1000, 2550], [1500, 3050], [2000, 3330],
  [2200, 3430], [2500, 3520], [2800, 3480],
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
  return TORQUE_TABLE[TORQUE_TABLE.length - 1][1];
}

export const meta = {
  id: 'radial9',
  name: 'Radial-9',
  brand: 'R-1820',
  headline: 'WRIGHT R-1820 CYCLONE',
  subtitle: 'NINE-CYLINDER RADIAL · MASTER + 8 ARTICULATED RODS · DYNAMOMETER',
  pageTitle: 'Wright R-1820 Cyclone Dynamometer — Test Cell 07',
  summary:
    'Wright R-1820 Cyclone: 1,823 in³ (29.87 L) nine-cylinder single-row radial, 155.6 × 174.6 mm bore and stroke, one master rod with eight articulated rods, a reverse-rotating 1/8-speed cam ring and even 80° firing at 1-3-5-7-9-2-4-6-8.',
  cardSpecs: [
    ['LAYOUT', '9-CYL SINGLE-ROW RADIAL'],
    ['DISPLACEMENT', '1,823 in³ · 29.87 L'],
    ['FIRING', '1-3-5-7-9-2-4-6-8'],
    ['VALVETRAIN', 'CAM RING · 18 VALVES'],
  ],
  redline: DIM.redline,
  sliderMax: DIM.ratedMax,
  sliderStep: 10,
  rpmScale: [0, 700, 1400, 2100, 2800],
  gaugeLabels: ['0', '1.4', '2.8'],
  firing: {
    label: '1—3—5—7—9—2—4—6—8',
    chips: [...FIRING_ORDER],
    caption: 'FIRING ORDER · 80°',
    intervals: Array(9).fill(80),
  },
  camLabel: 'CAM RING',
  camRatio: DIM.camRatio,
  cycleDegrees: 720,
  cellPlate: ['PRECISION DYNAMICS', 'ENGINE DYNAMOMETER · CELL 07', '3,600 Nm · 2,800 RPM'],
  torque(rpm) {
    return torqueAt(rpm) * Math.min(1, rpm / 500);
  },
  torquePeak: 3600,
  help: [
    { title: 'MASTER ROD', body: 'One rod rides the single crankpin; eight link rods pivot on knuckle pins bolted to its flange.' },
    { title: 'CAM RING', body: 'The ring turns opposite the crank at 1/8 speed: one intake and one exhaust event per cylinder every 720°.' },
    { title: 'GEARED PROP', body: 'On the -82 variant the propeller shaft turns at 0.5625 × crank speed.' },
  ],
};

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _p = new THREE.Vector3();

export function create(ctx) {
  const engine = new Radial9Engine(ctx);
  const { scene } = ctx;

  // Collector elbow -> dyno extraction plenum inlet (world-space metres).
  const outlet = engine.exhaustLocal;
  const exhaustOutlets = [{
    points: [
      new THREE.Vector3(outlet.x, DIM.originY + outlet.y, outlet.z),
      new THREE.Vector3(-0.14, 0.44, 0.42),
      new THREE.Vector3(-0.19, 0.42, 0.70),
      new THREE.Vector3(-0.16, 0.47, 1.02),
    ],
  }];

  const setAngle = (deg) => {
    engine.crankAngle = deg * DEG;
    engine.update(0, 0);
    engine.root.updateWorldMatrix(true, true);
  };
  const toRoot = (world) => engine.root.worldToLocal(world.clone());
  const pinPoint = () => {
    engine.crankRotor.localToWorld(_p.set(DIM.crankR, 0, 0));
    return toRoot(_p);
  };
  const valvesClosed = (cylNumber) => engine.valves
    .filter((v) => v.kind === 'intake' || v.kind === 'exhaust')
    .filter((v) => v.cylinder === cylNumber)
    .every((v) => {
      v.group.getWorldPosition(_a);
      engine.root.localToWorld(_b.copy(v.base));
      return _a.distanceTo(_b) < 1e-6;
    });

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
    eventIndex: (crankDeg) => mod(Math.floor(mod(crankDeg - FIRE[1], 720) / 80), 9),

    /** All values measured from the live world matrices of the posed meshes. */
    mechanismCheck(angleDeg) {
      const saved = engine.crankAngle;
      if (angleDeg !== undefined) setAngle(angleDeg);
      else engine.root.updateWorldMatrix(true, true);

      let smallErr = 0;
      let bigErr = 0;
      let knuckleErr = 0;
      let axisErr = 0;
      let valveClear = -Infinity;
      for (let i = 0; i < CYL.length; i += 1) {
        const c = CYL[i];
        const rod = i === 0 ? engine.masterRod : engine.moving.rods[i];
        const piston = engine.moving.pistons[i];
        piston.getWorldPosition(_b);
        rod.localToWorld(_a.set(0, rod.userData.length, 0));
        smallErr = Math.max(smallErr, _a.distanceTo(_b));

        // Big end: master on crank pin, links on their master-flange knuckles.
        if (i === 0) {
          engine.crankRotor.localToWorld(_a.set(DIM.crankR, 0, 0));
        } else {
          engine.knuckles[i - 1].getWorldPosition(_a);
        }
        rod.getWorldPosition(_b);
        bigErr = Math.max(bigErr, _a.distanceTo(_b));

        // Knuckle pins are carried by the master flange, not posed from the link solve.
        if (i > 0) {
          const d = c.delta;
          engine.masterRod.localToWorld(_a.set(-DIM.knuckleR * Math.sin(d), DIM.knuckleR * Math.cos(d), 0));
          engine.knuckles[i - 1].getWorldPosition(_b);
          knuckleErr = Math.max(knuckleErr, _a.distanceTo(_b));
        }

        // Piston pin stays on its cylinder axis in the crank plane.
        const local = toRoot(piston.getWorldPosition(_a));
        const radial = local.x * c.u[0] + local.y * c.u[1];
        axisErr = Math.max(axisErr, Math.hypot(local.x - radial * c.u[0], local.y - radial * c.u[1]));

        // Valve head must be radially outside the piston crown at all angles.
        for (const v of engine.valves) {
          if (v.cylinder !== c.number || (v.kind !== 'intake' && v.kind !== 'exhaust')) continue;
          v.group.getWorldPosition(_a);
          const vLocal = toRoot(_a);
          const vRad = vLocal.x * c.u[0] + vLocal.y * c.u[1];
          const crownRad = radial + DIM.compressionHeight;
          valveClear = Math.max(valveClear, crownRad - vRad);
        }
      }

      // Stroke of the master piston, measured at its two crank-aligned extremes.
      const ys = [];
      for (const d of [90, 270]) {
        setAngle(d);
        engine.moving.pistons[0].getWorldPosition(_a);
        const l = toRoot(_a);
        ys.push(l.x * CYL[0].u[0] + l.y * CYL[0].u[1]);
      }
      const strokeErr = Math.abs(Math.abs(ys[0] - ys[1]) - DIM.stroke);

      // TDC height spread of all nine pistons at their cylinder TDC angles.
      const heights = [];
      for (const c of CYL) {
        setAngle(c.theta / DEG);
        engine.moving.pistons[c.index].getWorldPosition(_a);
        const l = toRoot(_a);
        heights.push(l.x * c.u[0] + l.y * c.u[1]);
      }
      const tdcSpread = Math.max(...heights) - Math.min(...heights);

      const camErr = Math.abs(wrapPi(engine.camRing.rotation.z - camAngle(engine.crankAngle))) / DEG;
      const propErr = Math.abs(wrapPi(engine.propRotor.rotation.z - propAngle(engine.crankAngle))) / DEG;

      engine.crankAngle = saved;
      engine.update(0, 0);
      engine.root.updateWorldMatrix(true, true);
      return [
        { name: 'rod small end on piston pin (max error, mm)', value: smallErr * 1000, limit: 0.05 },
        { name: 'rod big end on crank / knuckle pin (max, mm)', value: bigErr * 1000, limit: 0.05 },
        { name: 'knuckles stay on master flange ring (max, mm)', value: knuckleErr * 1000, limit: 0.05 },
        { name: 'piston pin on cylinder axis (max lateral, mm)', value: axisErr * 1000, limit: 0.05 },
        { name: 'valve head outside piston crown (mm; < -0.5 = clear)', value: valveClear * 1000, limit: -0.5 },
        { name: 'master piston stroke error vs 174.6 mm', value: strokeErr * 1000, limit: 0.3 },
        { name: 'piston TDC spread at cylinder TDC (max, mm)', value: tdcSpread * 1000, limit: 0.5 },
        { name: 'cam ring angle = -crank/8 (error, deg)', value: camErr, limit: 0.01 },
        { name: 'prop angle = 0.5625 x crank (error, deg)', value: propErr, limit: 0.01 },
      ];
    },

    /**
     * Firing is read from the live crankpin direction and the measured valve
     * positions: a cylinder fires at the TDC where both valves are shut, not
     * at the overlap TDC 360° later.
     */
    measureFiringOrder() {
      const events = [];
      for (let a = 0; a < 720; a += 1) {
        setAngle(a);
        const pin = pinPoint();
        const pinAngle = Math.atan2(pin.y, pin.x);
        for (const c of CYL) {
          if (Math.abs(wrapPi(pinAngle - c.theta)) > 0.5 * DEG) continue;
          if (!valvesClosed(c.number)) continue;
          events.push({ n: String(c.number), a });
        }
      }
      events.sort((x, y) => x.a - y.a);
      const k = Math.max(0, events.findIndex((e) => e.n === '1'));
      const ordered = [...events.slice(k), ...events.slice(0, k)];
      const angles = ordered.map((e) => e.a);
      const intervals = angles.map((v, i) => mod(angles[(i + 1) % angles.length] - v, 720));
      // The contract requires firing measurement to leave the engine at 0°.
      engine.crankAngle = 0;
      engine.update(0, 0);
      engine.root.updateWorldMatrix(true, true);
      return { order: ordered.map((e) => e.n), angles, intervals };
    },

    dispose() {
      scene.remove(engine.root);
      disposeObject(engine.root);
    },
  };
}
