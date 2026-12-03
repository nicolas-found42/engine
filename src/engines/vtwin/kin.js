/** Pure slider-crank / cam-lift math for the Twin Cam 88. No Three.js, no state. */
import { DEG, DIM, CYL, axisOf, perpOf, pinAngle, mod, TAU } from './config.js';

/**
 * Both rods ride on ONE crank pin at r = stroke/2 = 50.8 mm.
 * The rods occupy separate axial lanes (knife-and-fork); each cylinder axis is
 * offset by the same lane so the rod stays planar and the small end is exactly
 * on the wrist pin in 3D. No split pin and no artificial phase offset.
 */
export function slider(cyl, crankAngle) {
  const axis = axisOf(cyl);
  const perp = perpOf(cyl);
  const th = pinAngle(crankAngle);
  const pin = {
    x: cyl.lane,
    y: DIM.crankR * Math.cos(th),
    z: DIM.crankR * Math.sin(th),
  };
  const proj = pin.y * axis.y + pin.z * axis.z;
  const lateral = pin.y * perp.y + pin.z * perp.z;
  const along = proj + Math.sqrt(Math.max(1e-9, DIM.rod ** 2 - lateral ** 2));
  const wrist = { x: cyl.lane, y: along * axis.y, z: along * axis.z };
  const dir = {
    x: 0,
    y: wrist.y - pin.y,
    z: wrist.z - pin.z,
  };
  const len = Math.hypot(dir.y, dir.z);
  dir.y /= len;
  dir.z /= len;
  return { pin, wrist, along, axis, perp, dir };
}

/** Smooth bump: zero outside +-half, peak 1 at zero. delta and half in radians. */
export function bump(delta, half) {
  const d = Math.abs(mod(delta + Math.PI, TAU) - Math.PI);
  if (d >= half) return 0;
  return ((1 + Math.cos((Math.PI * d) / half)) / 2) ** 1.35;
}

/** Cam lobe azimuths in the cam's local frame, measured from +Y toward +Z. */
export const LOBE_AZIMUTH = {
  intake: -(DIM.intakePeakCrank / 2) * DEG,
  exhaust: -(DIM.exhaustPeakCrank / 2) * DEG,
};

/** Half-durations on the cam (half-speed), radians. */
export const LOBE_HALF = {
  intake: (DIM.intakeHalfCrank / 2) * DEG,
  exhaust: (DIM.exhaustHalfCrank / 2) * DEG,
};

/**
 * Valve lift from an OBSERVED cam rotation about X, not from the crank angle.
 * The cam nose is at azimuth LOBE_AZIMUTH[kind]; the lifter contact direction is
 * +Y. Each cam turns at crank/2 with a cylinder-specific phase.
 */
export function liftFromCam(rotationX, kind) {
  const delta = rotationX + LOBE_AZIMUTH[kind];
  return DIM.valveLift * bump(delta, LOBE_HALF[kind]);
}

/** Crank angle (rad) of every TDC of a cylinder, used only for documentation/tests. */
export function tdcAngles(cyl) {
  const beta = DIM.bankAngle;
  return [cyl.sign * beta, cyl.sign * beta + Math.PI].map((theta) => mod(theta - beta, TAU));
}

export const CYL_BY_NUMBER = Object.fromEntries(CYL.map((c) => [c.number, c]));
