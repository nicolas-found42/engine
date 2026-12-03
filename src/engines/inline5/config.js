import { DEG } from './util.js';

/**
 * Audi 2.5 TFSI (EA855 EVO, DAZA) — all dimensions in metres.
 *
 * Frame: crank axis = +Z through the root origin; cylinders stacked along Z,
 * cylinder 1 at the FRONT (-Z, Poly-V belt end). Cylinder axis = +Y.
 * Intake = +X (hero camera side), exhaust/turbo = -X, dyno/gearbox = +Z.
 *
 * Primary source: Audi Self-Study Programme 661 (661_en.pdf) and
 * https://www.audi-technology-portal.de/en/drivetrain/engine-efficiency-technologies/audi-tt-rs-coupe-and-roadster-2.5-tfsi-powertrain
 * See docs/research/inline5/refs.md for the full evidence table.
 */
export const DIM = {
  originY: 1.04, // mounting height chosen to land the arms on the dyno pads
  bore: 0.0825, // SSP661: 82.5 mm
  stroke: 0.0928, // SSP661: 92.8 mm
  crankR: 0.0464, // stroke / 2
  rod: 0.144, // 144 mm — ATZ EA855 Gen-1 table + DAZA aftermarket piston listing (medium-high)
  deck: 0.220, // crank axis -> deck; Gen-1 EA855 value INHERITED, not printed for DAZA
  compHeight: 0.030, // modelling approximation (piston pin to crown)
  pin: 0.022, // modelling approximation (22 mm pin)
  rodJournal: 0.0478, // 47.8 mm — Gen-1 EA855; DAZA value unverified
  mainJournal: 0.052, // SSP661: 52 mm main bearing (down from 58 mm)
  pitch: 0.088, // SSP661: cylinder spacing 88 mm
  redline: 7000, // Audi published power band ends at 7,000 rpm
  // Valve heads: EA855 family data (Gen-1 ATZ + DAZA aftermarket listing, medium-high)
  intakeValve: 0.03385, // 33.85 mm
  exhaustValve: 0.028, // 28.0 mm
  intakeLift: 0.0107, // 10.7 mm
  exhaustLift: 0.010, // 10.0 mm; AVS changes duration, not lift
  rocker: 1.75, // roller-finger-follower ratio — modelling approximation
};

/** Firing TDC in crank degrees over the 720° cycle. Audi: 1-2-4-5-3 at even 144°. */
export const FIRE = { 1: 0, 2: 144, 4: 288, 5: 432, 3: 576 };
export const FIRING_ORDER = ['1', '2', '4', '5', '3'];
export const FIRING_INTERVAL = 720 / 5; // 144°

/**
 * Crank-pin phases in cylinder order 1..5 = 0/216/144/72/288°.
 * Derived from the firing order: a piston reaches firing TDC at crank angle
 * FIRE[n], so its pin phase is -FIRE[n] (mod 360). Not printed in the SSP.
 */
export const CYL = [1, 2, 3, 4, 5].map((number, index) => ({
  number,
  index,
  z: (index - 2) * DIM.pitch,
  fire: FIRE[number],
  phase: ((720 - FIRE[number]) % 360) * DEG,
}));

/** Six main bearings at half-pitch stations between/outside the five throws. */
export const MAINS = [-0.22, -0.132, -0.044, 0.044, 0.132, 0.22];

/** Crank angle (rad) of gas-exchange TDC and cam-lobe peaks for cylinder n. */
export const exchangeTDC = (n) => ((FIRE[n] + 360) % 720) * DEG;
export const intakePeak = (n) => exchangeTDC(n) + 110 * DEG;
export const exhaustPeak = (n) => exchangeTDC(n) - 110 * DEG;

/**
 * Cam lobes. Half-widths are in CAM radians (crank duration / 2):
 * intake ~250° CA, exhaust AVS high 270° / low 200° CA (SSP661 AVS section).
 */
export const LOBES = {
  intake: { lift: DIM.intakeLift / DIM.rocker, half: 62.5 * DEG },
  exhaustHigh: { lift: DIM.exhaustLift / DIM.rocker, half: 67.5 * DEG },
  exhaustLow: { lift: DIM.exhaustLift / DIM.rocker, half: 50 * DEG },
};

export const CAM = {
  base: 0.0125,
  y: 0.34,
  xIntake: 0.034,
  xExhaust: -0.034,
  length: 0.49,
};

export const VALVE = {
  tilt: 22 * DEG, // modelling approximation — not sourced for DAZA
  seatX: 0.021,
  seatY: DIM.deck + 0.0065,
  stem: 0.088,
  dz: 0.0185, // half-spacing of the paired valves along the bank
};

export const ROCKER = { pivotX: 0.008, pivotY: 0.309 };

/** Crank pin (x,y) for a cylinder at crank angle a, rotor spinning about +Z. */
export function pinXY(cyl, a) {
  const t = a + cyl.phase;
  return { x: -Math.sin(t) * DIM.crankR, y: Math.cos(t) * DIM.crankR };
}

/** Piston-pin height above the crank axis for a slider-crank at crank angle a. */
export function pistonY(cyl, a) {
  const pin = pinXY(cyl, a);
  return pin.y + Math.sqrt(DIM.rod * DIM.rod - pin.x * pin.x);
}
