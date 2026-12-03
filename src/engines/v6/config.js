/**
 * Toyota 2GR-FE 3.5 L 60-degree V6 — dimensions in metres.
 *
 * Frame (shared with the other engines): crank axis = +Z through the root origin,
 * front/timing end at -Z, dyno/flywheel end at +Z, cylinder axes in the XY plane.
 * Bank 1 (cylinders 1,3,5) is tilted 30 degrees toward +X; bank 2 (2,4,6) is
 * tilted 30 degrees toward -X. The two rows are staggered 36.6 mm along Z.
 *
 * SOURCES (see docs/research/v6/refs.md for exact URLs):
 *  T  = Toyota 2006 RAV4 2GR-FE technical training document (primary)
 *  S  = 2GR-FE service data sheet
 *  A  = australiancar.reviews/2gr-fe-toyota-engine
 *  TAV = tavea.de/en/engine-encyclopedia/toyota-gr
 *  M  = Mosakowski (2014) split-pin V6 balancing paper
 *  HEN = Henchrods 2GR-FE 147.5 mm aftermarket rod listing
 * Other values are explicitly marked MODELLING APPROXIMATION.
 */

export const DEG = Math.PI / 180;
export const TAU = Math.PI * 2;

export const DIM = Object.freeze({
  originY: 1.035, // matches the other engines' dyno mount height

  bore: 0.094, // 94.0 mm — T, S, W (cast-in spiny iron liners)
  stroke: 0.083, // 83.0 mm — T, S, W
  crankR: 0.0415, // stroke / 2
  displacementCc: 3456, // 6 * pi/4 * 94^2 * 83 = 3456 cc — T, W
  compression: 10.8, // T, A, W

  rod: 0.1475, // 147.5 mm aftermarket rod — HEN; UNVERIFIED factory value
  deck: 0.215, // MODELLING APPROXIMATION (no authoritative deck height found)
  compHeight: 0.026, // MODELLING APPROXIMATION: deck - (crankR + rod)
  pin: 0.022, // MODELLING APPROXIMATION (service sheet gives no piston pin diameter)
  rodJournal: 0.053, // 52.992-53.000 mm — S
  mainJournal: 0.061, // ~60.99-61.00 mm — S
  rodBigEndBore: 0.056, // 56.000-56.024 mm — S

  pitch: 0.1055, // 105.5 mm bore pitch — T, A, TAV
  bankOffset: 0.0366, // 36.6 mm axial stagger between banks — T, A, TAV
  bankAngle: 30 * DEG, // half of the 60 degree included angle — T, W, A

  // Valvetrain — 4 cams, 24 valves, roller rockers, hydraulic lash adjusters (T, A, S)
  intakeValve: 0.038, // 38 mm head — A, TAV
  exhaustValve: 0.032, // 32 mm head — A, TAV
  intakeLift: 0.0109, // 10.9 mm at valve — A, TAV
  exhaustLift: 0.0107, // 10.7 mm at valve — A, TAV
  intakeLen: 0.10585, // service length — S
  exhaustLen: 0.1104, // service length — S
  valveStem: 0.00547, // stem diameter — S
  rockerRatio: 1.6, // MODELLING APPROXIMATION for the roller-follower visual

  // Cam drive — one primary roller chain + one short secondary chain per bank,
  // 9.525 mm pitch, 3 tensioners, VVT-i phasers on all four cams — T, A, CS
  chainPitch: 0.009525,
  camRatio: 0.5,
  vvtIntakeRange: 40 * DEG, // T, A, TAV
  vvtExhaustRange: 35 * DEG, // T, A, TAV

  redline: 6500, // approximate, application dependent — AOC, ENG, TAV; NOT a Toyota figure
  torquePeakRpm: 4700, // 333 Nm @ 4700 rpm (2006 RAV4) — T, A
  peakPowerRpm: 6200, // 201 kW @ 6200 rpm — T, A

  // Piston crown sits at crankR + rod + compHeight = deck at TDC.
});

export const BANKS = [
  {
    id: 'bank1',
    label: 'BANK 1 · FIREWALL SIDE',
    side: 1,
    axisAngle: 90 * DEG - DIM.bankAngle, // 60 deg from +X = 30 deg from +Y
    rotZ: -DIM.bankAngle, // local +Y rotated onto the bank axis
    numbers: [1, 3, 5],
    stagger: DIM.bankOffset / 2,
    pinPhases: [60 * DEG, 180 * DEG, 300 * DEG],
  },
  {
    id: 'bank2',
    label: 'BANK 2 · RADIATOR SIDE',
    side: -1,
    axisAngle: 90 * DEG + DIM.bankAngle, // 120 deg from +X
    rotZ: DIM.bankAngle,
    numbers: [2, 4, 6],
    stagger: -DIM.bankOffset / 2,
    pinPhases: [0, 120 * DEG, 240 * DEG], // 60 deg splay below bank 1's pin halves
  },
];

/**
 * Splayed split pins. Each shared throw has two pin halves 60 degrees apart:
 * phi_bank2 = phi_bank1 - (120 deg - bankAngle) = phi_bank1 - 60 deg.
 * Piston TDC occurs when a + phi = axisAngle, so the six TDCs fall at 0/120/
 * 240/360/480/600 degrees in the order 1-2-3-4-5-6 (alternating banks).
 * Source: M + OEIS (physics derivation consistent with Toyota's 4-journal /
 * 5-counterweight crank); Toyota literature does not state the splay angle.
 */
export const CYLINDERS = [];
for (const bank of BANKS) {
  bank.cylinders = [];
  for (let i = 0; i < 3; i += 1) {
    const c = {
      number: bank.numbers[i],
      index: i,
      bank: bank.id,
      bankLabel: bank.label,
      side: bank.side,
      axisAngle: bank.axisAngle,
      rotZ: bank.rotZ,
      z: (i - 1) * DIM.pitch + bank.stagger,
      throwZ: (i - 1) * DIM.pitch,
      pinPhase: bank.pinPhases[i],
      pinPhaseDeg: bank.pinPhases[i] / DEG,
      tdcDeg: ((bank.axisAngle / DEG - bank.pinPhases[i] / DEG) % 360 + 360) % 360,
    };
    CYLINDERS.push(c);
    bank.cylinders.push(c);
  }
}
CYLINDERS.sort((a, b) => a.number - b.number);

/** Firing TDC (crank degrees in 0..720), measured from cylinder 1. T, A, TOR, OL. */
export const FIRE = Object.freeze({ 1: 0, 2: 120, 3: 240, 4: 360, 5: 480, 6: 600 });
export const FIRING_ORDER = ['1', '2', '3', '4', '5', '6'];

/**
 * Valve events relative to each cylinder's firing TDC (720-degree cycle).
 * Intake: opens 3 deg BTDC of the gas-exchange TDC (cycle 357), duration 248.
 * Exhaust: opens 60 deg BBDC (cycle 120), duration 244, closes 4 deg ATDC.
 * Source T, A, TAV. The small 8-degree overlap is inside the quoted 1-76 range.
 */
export const VALVE_EVENTS = Object.freeze({
  intake: { open: 356, duration: 248, lift: DIM.intakeLift, head: DIM.intakeValve, len: DIM.intakeLen },
  exhaust: { open: 120, duration: 244, lift: DIM.exhaustLift, head: DIM.exhaustValve, len: DIM.exhaustLen },
});

export const CAM = Object.freeze({
  y: 0.312, // cam centre height above crank axis in bank-local coordinates
  intakeOffset: 0.023, // inboard from the bank centre plane
  exhaustOffset: -0.026, // outboard
  length: 0.38,
  radius: 0.015,
  base: 0.011,
});

export const VALVE = Object.freeze({
  // Valve stem seats in the pentroof chamber, in bank-local coordinates.
  seatY: DIM.deck + 0.013,
  seatX: 0.0185,
  halfAngle: 20 * DEG, // narrow included valve angle — T
  dz: 0.023,
});

export const ROCKER = Object.freeze({
  pivotX: 0.006,
  pivotY: 0.293,
  ratio: DIM.rockerRatio,
});
