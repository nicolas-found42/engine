/**
 * Harley-Davidson Twin Cam 88 (1999-2006, 88A), all dimensions in METRES unless
 * marked. Coordinate frame: crank axis = +X, banks splay +/-22.5 deg from +Y in
 * the YZ plane (front toward -Z, rear toward +Z). This is the motorcycle frame:
 * crank transverse, cylinders fore/aft; the QA cameras see the V from -Z/+X.
 *
 * Sources (full confidence table in docs/research/vtwin/refs.md):
 *  - bore/stroke 95.25 x 101.6 mm, 45 deg V, single shared crank pin,
 *    knife-and-fork rods: Wikipedia "Harley-Davidson Twin Cam engine" and
 *    Cycle World 8/1998 "Twin Cam 88".
 *  - rod 7.667 in = 194.74 mm c-c: FASTTUNES crankshaft guide.
 *  - valve lift 0.473 in = 12.0 mm, valve heads 46.74/39.75 mm: KPMI / Nightrider.
 *  - redline 5,500 rpm: Cycle World 1998.
 *  - 315/405 deg firing: Rider Magazine "Motorhead Memo" + Wikipedia Big-bang
 *    firing order. Which cylinder fires first is a modelling convention; rear
 *    (#1) is taken as first, as in the research note.
 *
 * Anything marked APPROX is an inferred modelling value, not a factory dimension:
 * no authoritative engine-only envelope, deck height, compression height,
 * cam-centre distance or valve-event durations were available.
 */
export const DEG = Math.PI / 180;
export const TAU = Math.PI * 2;
export const mod = (a, n) => ((a % n) + n) % n;

export const DIM = Object.freeze({
  originY: 1.04,
  rootScale: 1.38, // APPROX: presentation scale; pads stay at fixed root coordinates
  bankAngle: 22.5 * DEG, // half of the 45 deg included angle [H]
  bore: 0.09525, // 3.75 in [H]
  stroke: 0.1016, // 4.00 in [H]
  crankR: 0.0508, // stroke / 2, ONE throw [H derived]
  rod: 0.19474, // 7.667 in c-c [M]
  lane: 0.0115, // APPROX: axial lane of each rod on the shared pin (knife & fork)
  pinRadius: 0.0175, // APPROX roller-bearing pin OD
  compHeight: 0.022, // APPROX wrist pin -> crown
  deckT: 0.269, // APPROX crank axis -> deck along bank axis
  barrelStartT: 0.112,
  headEndT: 0.346,
  rockerEndT: 0.402,
  barrelR: 0.0545, // APPROX cylinder outside radius
  finR: 0.0765, // APPROX fin tip radius
  headR: 0.0705,
  linerR: 0.047625, // bore / 2
  valveLift: 0.012, // 0.473 in [M]
  intakeValve: 0.04674, // 1.840 in [M]
  exhaustValve: 0.03975, // 1.565 in [M]
  valveStem: 0.004, // 5/16 in ~ 7.9 mm [M/L]; rounded
  valveSeatT: 0.278, // APPROX seat position along bank axis
  valveStemLength: 0.098, // APPROX
  rockerRatio: 1.55, // APPROX Twin Cam rocker ratio
  redline: 5500, // [M]
  camRatio: 0.5, // four-stroke half-speed [M]
  // Valve-event centres and half-durations in CRANK degrees, chosen to reproduce
  // the published 38 BTDC / 36 ABDC intake and ~4 BBDC exhaust opening [M], with
  // durations adjusted so the event is physically open at overlap TDC. APPROX.
  intakePeakCrank: 449,
  intakeHalfCrank: 127,
  exhaustPeakCrank: 273,
  exhaustHalfCrank: 97,
  camBaseR: 0.0135, // APPROX
  camCentreR: 0.066, // APPROX distance of each cam from crank axis
  camY: -0.037,
  camZ: 0.071,
  camR: 0.014,
  camSprocketR: 0.029,
  crankSprocketR: 0.0145,
  chainWidth: 0.008,
});

/**
 * Rear cylinder is #1 by the traditional Harley convention (the exact ECU
 * convention is unverified). Rear fires at 0 deg, front at 315 deg, so the
 * measured intervals starting from #1 are [315, 405] in a 720 deg cycle.
 */
export const CYL = Object.freeze([
  {
    index: 0,
    number: 1,
    name: 'REAR',
    sign: 1, // bank leans toward +Z
    lane: DIM.lane,
    fire: 0,
    camPhase: 0,
  },
  {
    index: 1,
    number: 2,
    name: 'FRONT',
    sign: -1, // bank leans toward -Z
    lane: -DIM.lane,
    fire: 315,
    camPhase: -157.5 * DEG, // -(fire/2); half-speed cam
  },
]);

/** Bank unit vector, crank centre -> head, in engine-local coordinates. */
export function axisOf(cyl) {
  return { x: 0, y: Math.cos(DIM.bankAngle), z: cyl.sign * Math.sin(DIM.bankAngle) };
}

/** Unit vector in the bank plane, perpendicular to the cylinder axis. */
export function perpOf(cyl) {
  return { x: 0, y: -cyl.sign * Math.sin(DIM.bankAngle), z: Math.cos(DIM.bankAngle) };
}

/** Crank-pin angle (rad) measured from +Y toward +Z. Pin local angle is +22.5 deg. */
export function pinAngle(a) {
  return a + DIM.bankAngle;
}

export function firingIntervals(fromNumber = 1) {
  const start = CYL.find((c) => c.number === fromNumber);
  const fires = CYL.map((c) => c.fire).sort((x, y) => x - y);
  const s = fires.indexOf(start.fire);
  const ordered = [...fires.slice(s), ...fires.slice(0, s)];
  return ordered.map((f, i) => mod(fires[(i + 1) % fires.length] - f, 720));
}
