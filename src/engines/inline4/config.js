import { DEG, TAU } from './util.js';

/**
 * Honda K20A (K20A2 / Type R) dimensions, metres.
 * Frame: crank axis = +Z through the root origin; cylinders stacked along Z, cylinder 1 at the
 * FRONT (-Z, timing-chain / belt end). Cylinder axis = +Y. Intake side = +X (hero camera side),
 * exhaust side = -X. Flywheel / dyno end = +Z.
 */
export const DIM = {
  originY: 1.035,
  bore: 0.086,
  stroke: 0.086,
  crankR: 0.043,
  rod: 0.139,
  deck: 0.212, // crank axis -> deck
  compHeight: 0.03,
  pin: 0.022,
  rodJournal: 0.048,
  pitch: 0.094,
  redline: 8600,
  vtecRpm: 5800,
  // valvetrain
  intakeValve: 0.035,
  exhaustValve: 0.03,
  intakeLift: 0.012,
  exhaustLift: 0.0106,
  lowIntakeLift: 0.0069,
  lowExhaustLift: 0.0065,
  rocker: 1.75,
};

export const CYL = [1, 2, 3, 4].map((n, i) => ({
  number: n,
  index: i,
  z: (i - 1.5) * DIM.pitch,
  // throws 0/180/180/0 : cylinders 1 & 4 up together, 2 & 3 down together
  phase: n === 1 || n === 4 ? 0 : Math.PI,
}));

/** Firing TDC (crank deg, 0..720) per cylinder: firing order 1-3-4-2, 180 deg apart. */
export const FIRE = { 1: 0, 3: 180, 4: 360, 2: 540 };
export const FIRING_ORDER = ['1', '3', '4', '2'];

/** Crank angle (rad) at which cylinder n has its overlap (gas-exchange) TDC. */
export const exchangeTDC = (n) => ((FIRE[n] + 360) % 720) * DEG;
/** Cam-lobe peak crank angles (rad): intake centred 110 deg after exchange TDC, exhaust 110 before. */
export const intakePeak = (n) => exchangeTDC(n) + 110 * DEG;
export const exhaustPeak = (n) => exchangeTDC(n) - 110 * DEG;

/** Crank pin position (x,y) for a cylinder at crank angle a (rotor spins about +Z). */
export function pinXY(cyl, a) {
  const t = a + cyl.phase;
  return { x: -Math.sin(t) * DIM.crankR, y: Math.cos(t) * DIM.crankR };
}

/** Lobe lift profile: 0 beyond +-half, smooth bump inside. */
export function bump(delta, half) {
  const d = Math.abs(((delta + Math.PI) % TAU + TAU) % TAU - Math.PI);
  if (d >= half) return 0;
  return ((1 + Math.cos((Math.PI * d) / half)) / 2) ** 1.35;
}

/** Lobe catalogue: cam-side lift (valve lift / rocker ratio) and duration in CAM radians (half-angle). */
export const LOBES = {
  intakeMid: { lift: DIM.intakeLift / DIM.rocker, half: 115 * DEG * 0.5 },
  intakeLow: { lift: DIM.lowIntakeLift / DIM.rocker, half: 95 * DEG * 0.5 },
  exhaustMid: { lift: DIM.exhaustLift / DIM.rocker, half: 115 * DEG * 0.5 },
  exhaustLow: { lift: DIM.lowExhaustLift / DIM.rocker, half: 95 * DEG * 0.5 },
};

export const CAM = {
  base: 0.0125,
  y: 0.337,
  xIntake: 0.033,
  xExhaust: -0.033,
  length: 0.43,
};

export const VALVE = {
  tilt: 22 * DEG,
  // chamber point (x of the seat) and stem length
  seatX: 0.022,
  seatY: DIM.deck + 0.0065,
  stem: 0.088,
  dz: 0.0185,
};

// rocker pivot positions relative to the cylinder centreline (intake side; exhaust mirrored)
export const ROCKER = { pivotX: 0.008, pivotY: 0.3085 };
