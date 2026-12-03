import * as THREE from 'three';
import { DEG, TAU, mod, tdcDeg, liftEvent, sliderCrank } from './kin.js';

/**
 * BMW S85B50 — 5.0 L 90° V10, dimensions in metres.
 *
 * Source key (see docs/research/v10/refs.md for exact URLs):
 *  [P] BMW "M-Engines" training PDF (shiftbmw.com/.../03_M-Engines.pdf)
 *  [H] multiple independent secondary sources (Wikipedia, australiancar.reviews, BMWBlog)
 *  [M] single secondary source (mywikimotors / enginedna) — medium confidence
 *  [D] mathematically derived from published firing order + 90/54 intervals
 *  [A] modelling approximation for parts the sources do not dimension
 *
 * Frame: crank axis = +Z through root origin; cylinder 1 = FRONT (-Z);
 * cylinder axis +Y in each bank's local frame. Right bank (1-5) is +45°
 * from vertical, left bank (6-10) is +135° (90° included angle).
 */
export const DIM = Object.freeze({
  originY: 1.035, // [A] dyno pad height, same as the other repo engines

  bore: 0.092, // [P] 92.0 mm
  stroke: 0.0752, // [P] 75.2 mm
  crankRadius: 0.0376, // [P] stroke / 2
  displacementCc: 4999, // [P] 4,999 cc; 10 × π/4 · 92² · 75.2 = 4,998.9 cc
  rodLength: 0.1407, // [M] 140.7 mm centre-to-centre, NOT in the BMW PDF
  rodZOffset: 0.014, // [A] side-by-side rods on a shared pin; cracked narrow big ends [P]
  pinDiameter: 0.022, // [A]
  compressionHeight: 0.0274, // [M] 27.4 mm
  cylinderPitch: 0.112, // [A] 5 bores of 92 mm plus web gaps; ~560 mm bank length
  cylZ: [-0.224, -0.112, 0, 0.112, 0.224], // [A] front to rear

  bankAngle: 45 * DEG, // [P] 90° included
  deckY: 0.236, // [A] crank axis -> deck
  headBaseY: 0.239, // [A]
  headTopY: 0.323, // [A]
  camY: 0.35, // [A] two cams per bank
  valveSeatY: 0.247, // [A]
  intakeValve: 0.035, // [M] 35.0 mm
  exhaustValve: 0.0305, // [M] 30.5 mm
  intakeLift: 0.0117, // [M] 11.7 mm stock lift
  exhaustLift: 0.0115, // [M] 11.5 mm stock lift
  camBaseRadius: 0.012, // [A] bucket-tappet follower [P]

  itbBore: 0.058, // [A] individual throttle body, one per cylinder [P]
  trumpetLipRadius: 0.036, // [A] flared velocity stack
  redline: 8250, // [P] maximum engine RPM 8250
  firingOrder: [1, 6, 5, 10, 2, 7, 3, 8, 4, 9], // [H]
  firingIntervals: [90, 54, 90, 54, 90, 54, 90, 54, 90, 54], // [H] sum = 720°
});

/**
 * Crankpin phases front-to-rear, [D] uniquely forced by the published firing
 * order, the alternating 90°/54° gaps and sequential cylinder numbering.
 * The SET {0,72,144,216,288} matches BMW's "pins 72° apart" [P]; the
 * front-to-rear order is derived, not stated verbatim in any source.
 */
export const PIN_PHASES_DEG = [0, 72, 288, 144, 216]; // [D]

/**
 * Power (firing) TDC in the 720° cycle. [D] Sorted, these reproduce the
 * published firing order exactly and give the 90/54 alternation.
 */
export const BANKS = [
  {
    id: 'right',
    side: 1,
    rotZ: -45 * DEG,
    axisAngle: 45 * DEG,
    label: 'RIGHT BANK',
    inboardSign: -1,
    outboardSign: 1,
    cylinderNumbers: [1, 2, 3, 4, 5],
    powerAngles: [45, 333, 477, 621, 189], // [D]
  },
  {
    id: 'left',
    side: -1,
    rotZ: 45 * DEG,
    axisAngle: 135 * DEG,
    label: 'LEFT BANK',
    inboardSign: 1,
    outboardSign: -1,
    cylinderNumbers: [6, 7, 8, 9, 10],
    powerAngles: [135, 423, 567, 711, 279], // [D]
  },
];

export const CYLINDERS = [];
for (const bank of BANKS) {
  for (let i = 0; i < 5; i += 1) {
    const pinPhase = PIN_PHASES_DEG[i] * DEG;
    CYLINDERS.push({
      bank: bank.id,
      bankLabel: bank.label,
      side: bank.side,
      rotZ: bank.rotZ,
      axisAngle: bank.axisAngle,
      index: i,
      z: DIM.cylZ[i],
      pinPhase,
      pinPhaseDeg: PIN_PHASES_DEG[i],
      tdcDeg: tdcDeg(bank.axisAngle / DEG, PIN_PHASES_DEG[i]),
      powerAngle: bank.powerAngles[i],
      number: bank.cylinderNumbers[i],
      inboardSign: bank.side === 1 ? -1 : 1,
      outboardSign: bank.side === 1 ? 1 : -1,
    });
  }
}
CYLINDERS.sort((a, b) => a.number - b.number);

export const CYLINDER_BY_BANK = {
  right: CYLINDERS.filter((c) => c.bank === 'right').sort((a, b) => a.index - b.index),
  left: CYLINDERS.filter((c) => c.bank === 'left').sort((a, b) => a.index - b.index),
};
export const CYLINDER_BY_NUMBER = Object.fromEntries(CYLINDERS.map((c) => [c.number, c]));

/** [D] Physical power-stroke order. */
export const FIRING_SEQUENCE = [...CYLINDERS].sort((a, b) => a.powerAngle - b.powerAngle);

/** [H] Published order, identical to the angle-sorted FIRING_SEQUENCE. */
export const FIRING_ORDER = [...DIM.firingOrder];

/**
 * Valve events relative to that cylinder's firing TDC. Durations 268°/260°
 * and lifts are [M]; the static midpoints below are [A] — Double-VANOS [P]
 * is shown as fixed ± a few crank degrees at the modelled operating point,
 * since no live control input exists in the dyno UI.
 */
export const CAMSHAFT = Object.freeze({
  intakeOpen: 330, // [A] crank degrees after firing TDC
  intakeDuration: 268, // [M]
  intakePeak: 464, // [A] 330 + 268/2
  exhaustOpen: 130, // [A]
  exhaustDuration: 260, // [M]
  exhaustPeak: 260, // [A] 130 + 260/2
  vanosIntakeDeg: 8, // [A] representative advance
  vanosExhaustDeg: -5, // [A] representative retard
});

export const VALVE = Object.freeze({
  pairOffset: 0.016, // [A] two valves per port, staggered along Z
  stemTopY: 0.089, // [A] seat -> bucket contact face
  bucketY: 0.0875, // [A]
  springY: 0.061, // [A]
});

export const CAM = Object.freeze({
  halves: { intake: (CAMSHAFT.intakeDuration / 4) * DEG, exhaust: (CAMSHAFT.exhaustDuration / 4) * DEG },
  lobeWidth: 0.009, // [A]
  xIntake: 0.048, // [A] inboard cam
  xExhaust: 0.048, // [A] outboard cam
  length: 0.502, // [A]
  sprocketRadius: 0.034, // [A]
  chainRadius: 0.0365, // [A]
});

/** Peak crank angle of a valve event for one cylinder, including VANOS offset. */
export function valvePeak(cylinder, kind) {
  return (
    cylinder.powerAngle +
    (kind === 'intake' ? CAMSHAFT.intakePeak + CAMSHAFT.vanosIntakeDeg : CAMSHAFT.exhaustPeak + CAMSHAFT.vanosExhaustDeg)
  );
}

/** Valve state at a crank angle in radians (or degrees if `degrees = true`). */
export function valveState(cylinder, crankAngle, degrees = false) {
  const crankDeg = mod(crankAngle / (degrees ? 1 : DEG), 720);
  const cycle = mod(crankDeg - cylinder.powerAngle, 720);
  const iPeak = CAMSHAFT.intakePeak + CAMSHAFT.vanosIntakeDeg;
  const ePeak = CAMSHAFT.exhaustPeak + CAMSHAFT.vanosExhaustDeg;
  const intakeLift = liftEvent(crankDeg, cylinder.powerAngle + iPeak, CAMSHAFT.intakeDuration, DIM.intakeLift);
  const exhaustLift = liftEvent(crankDeg, cylinder.powerAngle + ePeak, CAMSHAFT.exhaustDuration, DIM.exhaustLift);
  return {
    cycle,
    intakeLift,
    exhaustLift,
    closed: intakeLift === 0 && exhaustLift === 0,
    stroke: cycle < 180 ? 'POWER' : cycle < 360 ? 'EXHAUST' : cycle < 540 ? 'INTAKE' : 'COMPRESSION',
  };
}

const _solvers = new Map();
for (const c of CYLINDERS) {
  _solvers.set(
    c.number,
    sliderCrank({
      axisDeg: c.axisAngle / DEG,
      pinPhaseDeg: c.pinPhaseDeg,
      crankRadius: DIM.crankRadius,
      rodLength: DIM.rodLength,
      rodZOffset: DIM.rodZOffset,
      side: c.side,
    }),
  );
}

/** Slider-crank solution in metres; rod big end is staggered along the pin. */
export function pistonKinematics(cylinder, crankAngle) {
  const s = _solvers.get(cylinder.number)(crankAngle);
  const pin = new THREE.Vector3(s.pin[0], s.pin[1], cylinder.z);
  const wristPin = new THREE.Vector3(s.wrist[0], s.wrist[1], cylinder.z);
  const rodBigEnd = new THREE.Vector3(s.bigEnd[0], s.bigEnd[1], cylinder.z + DIM.rodZOffset * cylinder.side);
  return {
    pin,
    wristPin,
    rodBigEnd,
    along: s.along,
    axis: new THREE.Vector3(s.axis[0], s.axis[1], 0),
    rodDirection: wristPin.clone().sub(rodBigEnd).normalize(),
  };
}

/** Bank-local (x,y,z) -> engine-root space. */
export function bankPoint(side, x, y, z, target = new THREE.Vector3()) {
  const angle = side === 1 ? -45 * DEG : 45 * DEG;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return target.set(x * c - y * s, x * s + y * c, z);
}

export function bankQuaternion(side) {
  return new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 0, 1),
    side === 1 ? -45 * DEG : 45 * DEG,
  );
}

export function bankAxisWorld(cylinder) {
  return new THREE.Vector3(Math.cos(cylinder.axisAngle), Math.sin(cylinder.axisAngle), 0);
}

export { DEG, TAU, mod };
