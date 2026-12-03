import { DEG, TAU, mod } from './util.js';

/**
 * Porsche 993 air-cooled 3.6 L flat-six (M64). All dimensions are metres,
 * angles radians unless marked _DEG. Engine frame follows the repo convention:
 *   crank axis = +Z (flywheel / dyno end +Z, fan/accessory end -Z)
 *   cylinder banks lie on +/-X, three cylinders per bank stacked along Z
 *   cylinder 1 at -Z on the -X bank; 2,3 follow; 4,5,6 mirror on +X
 *
 * PRIMARY SOURCE (verified): Porsche "Technical Specifications 993" factory
 * booklet, https://raw.githubusercontent.com/anstack/anstack.github.io/master/
 * static/993/Technical%20-%20993%20Technical%20Specification%20Booklet.pdf
 * Cross-check: https://www.pca.org/tech/1996-993-engine-specifications
 * Local research: docs/research/flat6/{refs,notes,screenshots}.md
 *
 * IMPORTANT: the 993 is SOHC with ONE cam per bank and 12 valves total, not
 * DOHC 24V (that is the water-cooled 996). The intake is black plastic
 * composite, not magnesium. Both brief claims are contradicted by the sources.
 */
export const DIM = Object.freeze({
  originY: 1.035, // dyno pad height convention used by every engine in this repo
  bore: 0.100, // 100.0 mm — factory booklet
  stroke: 0.0764, // 76.4 mm — factory booklet
  crankR: 0.0382, // stroke / 2
  rod: 0.127, // 127.0 mm c-c — Pauter "stock 964/993", lnengineering (M confidence)
  rodJournal: 0.058, // 58.0 mm big-end journal, aftermarket replica of stock (M)
  pin: 0.023, // 23.0 mm wrist pin — same sources (M)
  pitch: 0.122, // modelled cylinder pitch; fins are kept just under this so the three cylinders read separately (approximation)
  deck: 0.201, // crank axis -> barrel/head parting face (modelling approximation)
  compHeight: 0.034, // wrist pin -> piston crown (modelling approximation)
  mains: 8, // eight main bearings — factory-derived / tavea.de (V/M)
  redline: 6700, // 6700 +/- 20 rpm rev limiter — factory booklet, PCA
  tachRedline: 6800, // VDO tach marking (not used as the limiter)
  // Valve heads, factory booklet "Measuring the Valves" (V)
  intakeValve: 0.049, // 49.0 +/- 0.1 mm; VarioRam 50 mm
  exhaustValve: 0.0425, // 42.5 +/- 0.1 mm; VarioRam 43.5 mm
  valveStem: 0.008, // 7.92-7.97 mm measured, 8 mm nominal
  valveTilt: 22 * DEG, // included angle ~44 deg; modelled from the 45 deg seat V
  seatAngle: 45 * DEG, // factory booklet
  intakeLift: 0.012, // ~12 mm stock (Pelican 993 RS thread, M)
  exhaustLift: 0.011, // ~11 mm stock (same source, M)
  camRatio: 0.5, // SOHC: one cam per bank, chain driven at half crank (V)
  // Valve events at 1 mm lift, crank degrees after that cylinder's firing TDC:
  // IVO 1 deg BTDC (359), IVC 60 deg ABDC (600); EVO 45 BBDC (135), EVC 5 ATDC (365)
  intakeOpenDEG: 359,
  intakeCloseDEG: 600,
  exhaustOpenDEG: 135,
  exhaustCloseDEG: 365,
  // Cooling fan (factory booklet + Porsche AfterSales Training, V/V-M)
  fanRatio: 1.6, // crank -> fan = 1 : 1.60
  fanVanes: 12, // 12 curved vanes
  fanDiameter: 0.279, // 279 mm
  fanY: 0.160, // fan centre above crank axis: packaging approximation so a real belt is visible
  fanZ: -0.300, // front/accessory end (car-rear end, dyno-front end)
  crankPulleyR: 0.072, // 72 mm; / 1.6 = 45 mm fan pulley
  alternatorY: 0.135,
  alternatorX: 0.150,
  alternatorPulleyR: 0.038,
  powerKW: 210, // 210 kW VarioRam (my96+), factory-derived
  torquePeak: 340, // 340 Nm at 5250 rpm (VarioRam)
  massKg: 232, // factory booklet, Tiptronic
  combustionCC: 3600, // 6 x pi/4 x 100^2 x 76.4 = 3600.5 cc
});

/** Pair phases: cylinders (1,4), (2,5), (3,6) reach outward TDC together. */
export const PAIR_PHASE_DEG = [0, 120, 240];

/**
 * Crank phasing, from the boxer TDC analysis in refs.md §2:
 * opposed pins are 180 deg apart spatially but share the same outward phase.
 * At crank angle a, pin angle t = a + pinPhase; a right-bank piston is outward
 * at t=0, a left-bank piston at t=pi, so a pair's outward TDC is a = -phase.
 * Pair TDCs therefore land at 0/240/120 deg (mod 360), matching the firing
 * table below once the 4-stroke partner is chosen.
 */
export const CYL = [
  { number: 1, index: 0, bank: 'left', sign: -1, z: -DIM.pitch, pair: 0, fire: 0 },
  { number: 2, index: 1, bank: 'left', sign: -1, z: 0, pair: 1, fire: 240 },
  { number: 3, index: 2, bank: 'left', sign: -1, z: DIM.pitch, pair: 2, fire: 480 },
  { number: 4, index: 0, bank: 'right', sign: 1, z: -DIM.pitch, pair: 0, fire: 360 },
  { number: 5, index: 1, bank: 'right', sign: 1, z: 0, pair: 1, fire: 600 },
  { number: 6, index: 2, bank: 'right', sign: 1, z: DIM.pitch, pair: 2, fire: 120 },
].map((c) => ({
  ...c,
  phase: PAIR_PHASE_DEG[c.pair] * DEG,
  // right-bank pin at +cos(phase), left-bank pin at -cos(phase) at a=0
  pinPhase: PAIR_PHASE_DEG[c.pair] * DEG + (c.sign < 0 ? Math.PI : 0),
}));

export const CYL_BY_NUMBER = Object.fromEntries(CYL.map((c) => [c.number, c]));

/** Firing order 1-6-2-4-3-5, even 120 deg crank intervals (factory-derived). */
export const FIRE = { 1: 0, 6: 120, 2: 240, 4: 360, 3: 480, 5: 600 };
export const FIRING_ORDER = ['1', '6', '2', '4', '3', '5'];

export const intakePeak = (n) => (FIRE[n] + 479.5) * DEG; // mid of IVO 359 / IVC 600
export const exhaustPeak = (n) => (FIRE[n] + 250) * DEG; // mid of EVO 135 / EVC 365
export const INTAKE_HALF = ((DIM.intakeCloseDEG - DIM.intakeOpenDEG) / 2) * DEG; // 120.5 deg
export const EXHAUST_HALF = ((DIM.exhaustCloseDEG - DIM.exhaustOpenDEG) / 2) * DEG; // 115 deg

/**
 * Smooth finite-duration lobe bump for a FOUR-STROKE cycle: delta and half are
 * crank radians, wrapped over 720 deg (not 360 — a 241 deg intake event must
 * not reappear 360 deg later during the power stroke).
 */
export function bump(delta, half) {
  const cycle = 2 * TAU;
  const d = Math.abs(mod(delta + Math.PI, cycle) - Math.PI);
  if (d >= half) return 0;
  return ((1 + Math.cos((Math.PI * d) / half)) / 2) ** 1.35;
}

/** Crank pin position x,y for cylinder c at crank angle a (radians, +Z spin). */
export function pinXY(c, a) {
  const t = a + c.pinPhase; // spatial angle from +X
  return { x: Math.cos(t) * DIM.crankR, y: Math.sin(t) * DIM.crankR, t };
}

/**
 * Slider-crank along the bank axis +/-X. tOut is the pin angle measured from
 * this bank's outward direction: a + pair phase for both banks (the left pin is
 * physically 180 deg away, which is exactly the sign flip of the outward axis).
 * outward distance = r*cos(tOut) + sqrt(L^2 - (r*sin(tOut))^2)
 */
export function slider(c, a) {
  const { x, y } = pinXY(c, a);
  const tOut = a + c.phase;
  const perp = DIM.crankR * Math.sin(tOut);
  const along = DIM.crankR * Math.cos(tOut) + Math.sqrt(Math.max(1e-9, DIM.rod ** 2 - perp ** 2));
  return {
    pin: { x, y },
    wrist: { x: c.sign * along, y: 0 },
    along,
  };
}

/** Cam-side lobe catalogue. Rocker ratio is not published for the 993: use 1:1 finger followers. */
export const LOBES = {
  intake: { lift: DIM.intakeLift, half: INTAKE_HALF },
  exhaust: { lift: DIM.exhaustLift, half: EXHAUST_HALF },
};
