/** Pure slider-crank and valve math for the N73 V12 — no scene graph access. */
import { DIM, CAMS, DEG, mod } from './config.js';

const EFFECTIVE_ROD = Math.sqrt(DIM.rod ** 2 - DIM.rodZOffset ** 2);

/** Crank pin centre for a throw at crank angle `a` (radians). */
export function pinXY(cyl, a) {
  const beta = cyl.phase + DIM.crankOffset - a;
  return {
    x: Math.cos(beta) * DIM.crankR,
    y: Math.sin(beta) * DIM.crankR,
    z: cyl.z,
  };
}

/**
 * Solve the bank-plane slider-crank, folding the lateral two-rod offset into
 * the effective rod length so the 3D small end lands exactly on the pin centre
 * of the piston. Shared crankpin, two side-by-side rods per throw.
 */
export function pistonKinematics(cyl, a) {
  const pin = pinXY(cyl, a);
  const rel = cyl.phase + DIM.crankOffset - a - cyl.axisAngle;
  const proj = DIM.crankR * Math.cos(rel);
  const perp = DIM.crankR * Math.sin(rel);
  const along = proj + Math.sqrt(Math.max(1e-8, EFFECTIVE_ROD ** 2 - perp ** 2));
  const ax = Math.cos(cyl.axisAngle);
  const ay = Math.sin(cyl.axisAngle);
  const big = { x: pin.x, y: pin.y, z: cyl.z + cyl.rodSide * DIM.rodZOffset };
  const small = { x: ax * along, y: ay * along, z: cyl.z };
  const dx = small.x - big.x;
  const dy = small.y - big.y;
  const dz = small.z - big.z;
  const len = Math.hypot(dx, dy, dz);
  return {
    pin,
    big,
    small,
    along,
    axis: { x: ax, y: ay },
    dir: { x: dx / len, y: dy / len, z: dz / len },
  };
}

/** Crank degrees into the 720-degree four-stroke cycle for one cylinder. */
export function cycleDeg(cyl, crankAngle) {
  return mod(crankAngle / DEG - cyl.powerDeg, 720);
}

/** Normalised 0..1 lift for one valve event. */
export function eventLift(cycle, open, duration) {
  const local = mod(cycle - open, 720);
  if (local >= duration) return 0;
  return Math.sin((Math.PI * local) / duration) ** 2;
}

/** Intake lift uses the simplified Valvetronic scale (0.3-9.85 mm). */
export function valveLift(cyl, crankAngle, kind, valvetronic = 1) {
  const cycle = cycleDeg(cyl, crankAngle);
  if (kind === 'intake') {
    const full = eventLift(cycle, CAMS.intakeOpen, CAMS.intakeDuration);
    const travel = DIM.minIntakeLift + (DIM.maxIntakeLift - DIM.minIntakeLift) * valvetronic;
    return full * travel;
  }
  return eventLift(cycle, CAMS.exhaustOpen, CAMS.exhaustDuration) * DIM.maxExhaustLift;
}
