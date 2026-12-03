import { DEG } from './util.js';

/**
 * Subaru EJ257 / EJ25-family 2.5 L DOHC 16V turbo boxer-four. All lengths metres.
 *
 * Frame: crank axis = +Z through the root origin. Cylinder banks lie on +/-X
 * (180 degrees opposed). Cylinder 1 is at the front (-Z) on the +X bank, its
 * opposed partner 2 at the same Z station on -X; cylinder 3 is at the rear on
 * +X and 4 opposite it on -X. Timing/accessory face is -Z; dyno end +Z.
 *
 * Sourced numbers (docs/research/flat4/refs.md):
 *   99.5 x 79 mm bore/stroke, 2457 cc, ~130.4 mm rod c-c, 113 mm bore pitch,
 *   201 mm deck height, 30.7 mm compression height, firing 1-3-2-4 with even
 *   180 degree intervals, belt-driven DOHC 16V, 36/32 mm valve heads,
 *   6700 rpm redline (EJ257).
 * Modelling approximations (NOT sourced service-manual values): rod journal
 * diameter, cam base-circle/lift/duration, valve angle, head/cover envelope,
 * overall package, mount positions, sprocket tooth counts, turbo envelope.
 */
export const DIM = Object.freeze({
  originY: 1.02,
  bore: 0.0995,
  stroke: 0.079,
  crankR: 0.0395, // stroke / 2
  rod: 0.1304,
  pitch: 0.113,
  deck: 0.201, // crank axis -> deck face; == 39.5 + 130.4 + 30.7 mm at TDC
  compHeight: 0.0307,
  pin: 0.022,
  rodJournal: 0.048, // approximation (family figure, not an EJ257 parts sheet)
  zStations: [-0.0565, 0.0565],
  redline: 6700,
  // valvetrain (approximations: no authoritative DOHC lift/events found)
  intakeValve: 0.036,
  exhaustValve: 0.032,
  intakeLift: 0.0096,
  exhaustLift: 0.0098,
  valveTilt: 25 * DEG, // from vertical; pent-roof included angle ~50 deg
  valveSeatX: 0.235,
  valveDz: 0.0165,
  valveStem: 0.075,
  camBase: 0.0125,
  camY: 0.068,
  camXIntake: 0.203,
  camXExhaust: 0.267,
  camHalf: 115 * DEG * 0.5, // cam-side half duration (~230 crank deg)
});

/**
 * Opposed cylinders at each station reach TDC together; each pair is 360 deg
 * apart in the four-stroke cycle. Front station fires 1 @0 / 2 @360,
 * rear station fires 3 @180 / 4 @540 -> 1-3-2-4 at even 180 deg intervals.
 */
export const CYL = Object.freeze([
  { number: 1, index: 0, side: 1, z: DIM.zStations[0], phase: 0, fire: 0, station: 'front' },
  { number: 2, index: 1, side: -1, z: DIM.zStations[0], phase: Math.PI, fire: 360, station: 'front' },
  { number: 3, index: 2, side: 1, z: DIM.zStations[1], phase: Math.PI, fire: 180, station: 'rear' },
  { number: 4, index: 3, side: -1, z: DIM.zStations[1], phase: 0, fire: 540, station: 'rear' },
]);

export const FIRE = Object.freeze({ 1: 0, 3: 180, 2: 360, 4: 540 });
export const FIRING_ORDER = ['1', '3', '2', '4'];

/** Crank angle (rad) of the gas-exchange TDC and the two lobe peaks. */
export const exchangeTDC = (n) => ((FIRE[n] + 360) % 720) * DEG;
export const intakePeak = (n) => exchangeTDC(n) + 110 * DEG;
export const exhaustPeak = (n) => exchangeTDC(n) - 110 * DEG;

/** Smooth bump: zero outside +/-half, unity at zero. */
export function bump(delta, half) {
  const d = Math.abs(((delta + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI);
  if (d >= half) return 0;
  return ((1 + Math.cos((Math.PI * d) / half)) / 2) ** 1.35;
}

export const LOBES = Object.freeze({
  intake: { lift: DIM.intakeLift, half: DIM.camHalf },
  exhaust: { lift: DIM.exhaustLift, half: DIM.camHalf },
});
