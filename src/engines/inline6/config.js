import { DEG, mod } from './util.js';

/**
 * Toyota 2JZ-GTE, early non-VVT-i (1991-1996), all dimensions in metres.
 *
 * Frame: crank axis = +Z through root origin; cylinders stacked along Z with
 * cylinder 1 at the FRONT (-Z, timing-belt / accessory end). Cylinder axis = +Y.
 * Intake = +X (hero camera side), exhaust/turbo side = -X. Flywheel = +Z.
 *
 * SOURCES (see docs/research/inline6/refs.md for the full table):
 *  - Bore/stroke 86 x 86 mm, 2,997 cc: Toyota factory service-data excerpt
 *    http://www.2jz.se/application/files/5314/3781/4824/Engine_Mechanical_Tolerances.pdf
 *    and https://en.wikipedia.org/wiki/Toyota_JZ_engine
 *  - Deck 219 mm, rod 142 mm c-c, compression height 34 mm: engine-build.com/strokers/2jz
 *    and speedingparts.com 2JZ piston guide. 43 + 142 + 34 = 219 closes geometrically.
 *  - Bore pitch 93 mm, siamese bores with ~7 mm land: DSPORT 2JZ teardown
 *    https://dsportmag.com/the-tech/dart-iron-eagle-2jz-vs-oem-2jz
 *  - 7 mains / 12 counterweights / throw pairs 1+6, 2+5, 3+4: MotoIQ crank photo
 *    shot-22, https://photos.motoiq.com/MotoIQ/Tech/2JZ-Engine-Build/i-WWtPZq9/1/L/2JZenginebuild-5-L.jpg
 *  - Valve heads 33.6/29.0 mm, lift 8.25/8.40 mm, bucket-and-shim 1:1, 24v:
 *    engine-specs.net + factory PDF + MVP FAQ (see refs.md).
 *  - Firing 1-5-3-6-2-4 at 120 deg: engine-specs.net, MVP FAQ, meksta.
 *
 * UNVERIFIED / MODELLING APPROXIMATIONS are marked in comments below. The
 * twin turbochargers are a silhouette only: internal turbine wheels, wastegate
 * sequencing and the full intercooler charge plumbing are out of scope.
 */
export const DIM = Object.freeze({
  originY: 1.035,
  bore: 0.086,
  stroke: 0.086,
  crankR: 0.043,
  rod: 0.142,
  deck: 0.219,
  compHeight: 0.034,
  pin: 0.022,
  rodJournal: 0.052,     // factory 51.982-52.000 mm
  mainJournal: 0.062,    // factory 61.984-62.000 mm
  pitch: 0.093,
  blockLength: 0.60,     // modelled end margins ~67 mm each side of first/last bore
  redline: 6800,         // brief: published range 6800-7200, approximate
  intakeValve: 0.0336,
  exhaustValve: 0.0290,
  intakeLift: 0.00825,
  exhaustLift: 0.00840,
});

/** Cylinders front (-Z) to rear (+Z). phase = crank angle (deg) of firing TDC. */
export const CYL = [1, 2, 3, 4, 5, 6].map((n, i) => ({
  number: n,
  index: i,
  z: (i - 2.5) * DIM.pitch,
  phaseDeg: [0, 120, 240, 240, 120, 0][i],
  phase: [0, 120, 240, 240, 120, 0][i] * DEG,
}));

/** Firing TDC (crank deg over 720). 1-5-3-6-2-4, even 120 deg intervals. */
export const FIRE = { 1: 0, 5: 120, 3: 240, 6: 360, 2: 480, 4: 600 };
export const FIRING_ORDER = ['1', '5', '3', '6', '2', '4'];

export const MAIN_Z = [-0.279, -0.186, -0.093, 0, 0.093, 0.186, 0.279]; // 7 mains

export const exchangeTDC = (n) => mod(FIRE[n] + 360, 720) * DEG;
/** Stock export cam centreline: IN 3 BTDC / 50 ABDC (233 deg), EX 52 BBDC / 4 ATDC (236 deg).
 *  Exact events are a single secondary source (MVP FAQ) - modelled approximation. */
export const intakePeak = (n) => mod((FIRE[n] + 360 + 113.5), 720) * DEG;
export const exhaustPeak = (n) => mod((FIRE[n] + 360 - 114), 720) * DEG;

/**
 * Crank pin (x,y) for cylinder c at crank angle a (rad). Rotor spins about +Z.
 * phase is the firing TDC angle, so the pin is at +Y when a === phase.
 */
export function pinXY(c, a) {
  const t = a - c.phase;
  return { x: -Math.sin(t) * DIM.crankR, y: Math.cos(t) * DIM.crankR };
}

/** Pin location in the unrotated crank rotor's local frame (a = 0). */
export function pinLocal(c) {
  return { x: Math.sin(c.phase) * DIM.crankR, y: Math.cos(c.phase) * DIM.crankR };
}

/** Smooth bump: 0 beyond +-half, 1 at the peak. delta/half in cam radians. */
export function bump(delta, half) {
  const d = mod(delta + Math.PI, Math.PI * 2) - Math.PI;
  if (Math.abs(d) >= half) return 0;
  return ((1 + Math.cos((Math.PI * d) / half)) / 2) ** 1.35;
}

/** Lobe half-widths are cam radians (half the crank duration). */
export const LOBES = {
  intake: { lift: DIM.intakeLift, half: 116.5 * DEG * 0.5 },
  exhaust: { lift: DIM.exhaustLift, half: 118 * DEG * 0.5 },
};

/** Direct-acting bucket-and-shim: no rocker, ratio 1:1. */
export const VALVE = Object.freeze({
  tilt: 22.5 * DEG,       // 45 deg included angle between IN and EX valves
  seatX: 0.0245,
  seatY: DIM.deck + 0.010, // pent-roof chamber depth, modelled approximation
  stem: 0.098,            // factory overall length 98.29-99.34 mm
  dz: 0.0205,             // two valves of each kind per cylinder, 41 mm apart
  bucketH: 0.016,         // bucket OD ~31 mm (factory 30.966-30.976 mm)
  bucketTop: 0.108,       // stem tip + shim/bucket crown, local to valve group
});

/** Cam axes derived from the tilted valve tips + cam base circle. */
export const CAM = Object.freeze({
  base: 0.018,            // ~36 mm base circle (Tomei reference cam)
  xIntake: VALVE.seatX + Math.sin(VALVE.tilt) * VALVE.bucketTop,
  xExhaust: -(VALVE.seatX + Math.sin(VALVE.tilt) * VALVE.bucketTop),
  y: VALVE.seatY + Math.cos(VALVE.tilt) * VALVE.bucketTop + 0.018,
  length: 0.59,
  capR: 0.0145,           // factory journal 28.949-28.965 mm
});

/** Belt/sprocket sizes are UNVERIFIED - visual approximations from shot-02. */
export const BELT = Object.freeze({
  crankSprocket: 0.031,
  camSprocket: 0.054,
  plane: -0.328,
  width: 0.024,
  accessoryPlane: -0.392,
  damperR: 0.096,
});
