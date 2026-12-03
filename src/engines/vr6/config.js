import { DEG } from './util.js';

/**
 * Volkswagen 2.8 L 12V VR6 (AAA), dimensions in METRES.
 *
 * Frame: crank axis = +Z through the root origin. Cylinders 1..6 are staggered
 * along Z (cylinder 1 at the accessory end, -Z; cylinder 6 at the transmission
 * end, +Z). Intake side = +X, exhaust side = -X. Root sits at y = 1.035 m.
 *
 * SOURCED (refs.md): bore 81.0, stroke 90.3 mm, 2792 cc, 15° included bank
 * angle, 164 mm rods, 12.5 mm lateral desaxe, six individual crankpins split
 * 22° between banks, firing order 1-5-3-6-2-4 at even 120°, SOHC per bank
 * (two cams, 12 valves), 39/34.3 mm valves, ~6500 rpm.
 *
 * DERIVED / MODELLING APPROXIMATIONS are flagged inline.
 */
export const DIM = Object.freeze({
  originY: 1.035,
  bore: 0.081,
  stroke: 0.0903,
  crankR: 0.04500787357887383,
  rod: 0.164,
  desaxe: 0.0125,
  bankHalf: 7.5 * DEG,
  // Derived: half of (15° + 2·asin(e/(L+r))) = 10.9287°, i.e. 21.857° total,
  // the published 22° split to the precision the sources quote.
  pinSplit: (15 * DEG + 2 * Math.asin(0.0125 / (0.164 + 0.04500787357887383))) / 2,
  tdcShift: Math.asin(0.0125 / (0.164 + 0.04500787357887383)),
  deckY: 0.237,           // derived from wrist-pin TDC height + 31 mm compression height
  topShift: 0.0235,       // vertical offset applied to the head/valve/cover/accessory groups
  headTopY: 0.3305,
  coverTopY: 0.3705,
  camY: 0.3355,
  borePitch: 0.058,        // UNSOURCED axial stagger: modelling approximation
  pistonPinToCrown: 0.031,
  pin: 0.022,              // 22 mm piston pin (source)
  rodJournal: 0.052,       // 52 mm (single secondary source)
  mainJournal: 0.058,      // 58 mm (single secondary source)
  intakeValve: 0.039,
  exhaustValve: 0.0343,
  valveLift: 0.010,        // ~10 mm (single secondary source)
  intakeValveTilt: 13 * DEG,
  exhaustValveTilt: 13 * DEG,
  redline: 6500,
  chainZ: 0.195,           // transmission side (+Z)
  beltZ: -0.232,           // accessory end (-Z)
  crankZFront: -0.19,
  crankZRear: 0.19,
});

/** Pairs (1,6) / (2,5) / (3,4) share a nominal inline-six throw angle. */
export const NOMINAL_THROW = { 1: 0, 6: 0, 2: 120, 5: 120, 3: 240, 4: 240 };

/** Firing TDC crank angles over 720° (derived from the sourced firing order). */
export const FIRE = Object.freeze({ 1: 0, 5: 120, 3: 240, 6: 360, 2: 480, 4: 600 });
export const FIRING_ORDER = ['1', '5', '3', '6', '2', '4'];

/**
 * sign +1 = bank A (cylinders 1,3,5), axis tilted +7.5°, desaxe +12.5 mm.
 * sign -1 = bank B (cylinders 2,4,6), axis tilted -7.5°, desaxe -12.5 mm.
 * Each bank's 6-lobe cam turns at half crank speed; the 22° pin split cancels
 * the bank tilt + both desaxe TDC shifts, so paired cylinders reach TDC at the
 * same crank angle and the firing passes land exactly 120° apart.
 */
export const CYL = [
  { number: 1, bank: 'A', sign: 1, nominal: NOMINAL_THROW[1], z: (1 - 3.5) * DIM.borePitch, fire: FIRE[1] },
  { number: 2, bank: 'B', sign: -1, nominal: NOMINAL_THROW[2], z: (2 - 3.5) * DIM.borePitch, fire: FIRE[2] },
  { number: 3, bank: 'A', sign: 1, nominal: NOMINAL_THROW[3], z: (3 - 3.5) * DIM.borePitch, fire: FIRE[3] },
  { number: 4, bank: 'B', sign: -1, nominal: NOMINAL_THROW[4], z: (4 - 3.5) * DIM.borePitch, fire: FIRE[4] },
  { number: 5, bank: 'A', sign: 1, nominal: NOMINAL_THROW[5], z: (5 - 3.5) * DIM.borePitch, fire: FIRE[5] },
  { number: 6, bank: 'B', sign: -1, nominal: NOMINAL_THROW[6], z: (6 - 3.5) * DIM.borePitch, fire: FIRE[6] },
].map((c, i) => ({
  ...c,
  index: i,
  // + for bank A, - for bank B: physical 21.857° journal split.
  phase: c.nominal * DEG + c.sign * DIM.pinSplit,
}));

export const BANKS = [
  { id: 'A', sign: 1, label: 'FRONT', cylinders: CYL.filter((c) => c.bank === 'A') },
  { id: 'B', sign: -1, label: 'REAR', cylinders: CYL.filter((c) => c.bank === 'B') },
];

/** Cam events, crank degrees after that cylinder's firing TDC. */
export const CAMSHAFT = Object.freeze({
  exhaustOpen: 120, exhaustDuration: 260, exhaustPeak: 250,
  intakeOpen: 330, intakeDuration: 260, intakePeak: 460,
});

/** Crank angles (rad) at which this cylinder's intake / exhaust valve peaks. */
export const intakePeakAngle = (c) => (c.fire + CAMSHAFT.intakePeak) * DEG;
export const exhaustPeakAngle = (c) => (c.fire + CAMSHAFT.exhaustPeak) * DEG;
