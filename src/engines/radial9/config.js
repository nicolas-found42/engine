/**
 * Wright R-1820 Cyclone 9 — dimensions and phase tables, SI units (metres).
 *
 * Coordinate frame: the cylinder circle lies in XY, crank axis = +Z through the
 * root origin. Cylinder 1 is at +Y (12 o'clock) and cylinders are numbered
 * counter-clockwise at 40 deg pitch. Front (reduction gear / prop) = -Z, rear
 * accessory section = +Z. The root sits at y = 1.035 like the other engines.
 *
 * Sources are noted per value. Values explicitly marked MODELLING ESTIMATE are
 * chosen to fit the published envelope; no published R-1820 drawing gave them.
 */
export const DEG = Math.PI / 180;
export const TAU = Math.PI * 2;
export const mod = (a, n) => ((a % n) + n) % n;
export const wrapPi = (a) => mod(a + Math.PI, TAU) - Math.PI;
/** Wrap into [-period/2, period/2). */
export const wrap = (a, period) => mod(a + period / 2, period) - period / 2;

export const DIM = {
  originY: 1.035, // matches dyno stand pad height convention of the other engines

  // Verified published geometry: 6.125 x 6.875 in = 155.6 x 174.6 mm.
  bore: 0.1556,
  stroke: 0.1746,
  crankR: 0.0873, // stroke / 2
  displacement: 0.02987, // 1,823 in^3

  // MODELLING ESTIMATE: master rod c-c = 0.350 m (Lm/r = 4.01). Chosen to fit
  // the published 1.378 m outside diameter; no authoritative value was found.
  rodMaster: 0.350,
  // MODELLING ESTIMATE: knuckle-pin circle radius on the master-rod flange.
  knuckleR: 0.050,

  pitch: 40 * DEG, // 360 / 9, verified
  nCyl: 9,
  outsideDiameter: 1.378, // verified, GR-1820-G2
  length: 1.213, // verified, GR-1820-G2
  dryMass: 537, // kg, lightest verified G2 figure

  compressionHeight: 0.025, // MODELLING ESTIMATE: pin centre -> crown
  pistonSkirt: 0.072,
  barrelInner: 0.0778, // bore/2
  barrelOuter: 0.086,
  finOuter: 0.109,
  finPitch: 0.0102,
  finThickness: 0.0032,
  headStart: 0.485, // radial distance from crank axis to head casting
  headEnd: 0.605,
  rockerInner: 0.605,
  rockerOuter: 0.688, // ~ half the published 1.378 m outside diameter

  // Cam ring: single-row radials turn the cam ring opposite the crank at 1/8
  // crank speed, with four lobes per track (verified mechanism, lobe count
  // typical for this family). Peak timing is modelled from standard radial
  // valve events; exact lift/duration is a MODELLING ESTIMATE.
  camRatio: 0.125,
  camLobes: 4,
  valveHalfCam: 16 * DEG, // cam-side half duration => 256 deg crank duration
  intakePeakCam: 70 * DEG, // cam-phase of intake lobe peak (derived, see kin.js)
  exhaustPeakCam: 42.5 * DEG,
  valveLift: 0.014, // MODELLING ESTIMATE: valve lift at the head
  rockerRatio: 1.45,

  // Geared -82 variant: prop turns 0.5625 x crank.
  propRatio: 0.5625,

  redline: 2500, // R-1820-97 rating used as display redline (published rating)
  ratedMax: 2800, // R-1820-82/-84 final-series rating
};

/**
 * Cylinder geometry and firing phase. Crank TDC for cylinder i occurs at
 * theta_i (or theta_i + 360 for the complementary gas-exchange stroke).
 * Odd-numbered cylinders fire on their first TDC, evens on the second:
 * #1 90°, #3 170°, #5 250°, #7 330°, #9 410°, #2 490°, #4 570°, #6 650°,
 * #8 730° — nine pulses at a verified even 80° spacing.
 */
export const CYL = Array.from({ length: DIM.nCyl }, (_, i) => {
  const theta = Math.PI / 2 + i * DIM.pitch;
  return {
    number: i + 1,
    index: i,
    theta,
    u: [Math.cos(theta), Math.sin(theta)],
    fireDeg: mod(90 + i * 40 + (i % 2 ? 360 : 0), 720),
    // Knuckle angle in the master-rod flange frame: measured from cylinder 1.
    delta: wrapPi(theta - Math.PI / 2),
  };
});

/** Firing TDC crank angle (deg, mod 720) by cylinder number. */
export const FIRE = Object.fromEntries(CYL.map((c) => [c.number, c.fireDeg]));
export const FIRING_ORDER = ['1', '3', '5', '7', '9', '2', '4', '6', '8'];

/** Crank angle (rad) of the compression TDC of cylinder n. */
export const fireRad = (n) => FIRE[n] * DEG;

/** Intake / exhaust lobe peak crank angle for cylinder n (rad, 0..4pi). */
export const intakePeakDeg = (n) => mod(FIRE[n] + 470, 720); // 110 deg after gas-exchange TDC
export const exhaustPeakDeg = (n) => mod(FIRE[n] + 250, 720); // 110 deg before gas-exchange TDC

/** Radial valve seat distance: out near the head, beyond the piston at TDC. */
export const VALVE_SEAT_R = 0.552;

export const MOUNT_PADS = [-0.228, 0.228].flatMap((x) => [-0.08, 0.08].map((z) => [x, z]));
