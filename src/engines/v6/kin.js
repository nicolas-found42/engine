/**
 * Pure slider-crank / valvetrain mathematics for the 2GR-FE.
 * No THREE objects here — every function takes and returns plain numbers.
 */

import { DEG, TAU, DIM, CYLINDERS, FIRE, VALVE_EVENTS } from './config.js';

export { DEG, TAU };
export const mod = (a, n) => ((a % n) + n) % n;

/**
 * Slider-crank solved in the cylinder's bank plane at its own Z (bank stagger).
 * `a` is crank angle in radians; the rotor spins about +Z.
 * The pin is at R*(cos(a+phi), sin(a+phi)) where phi is this rod's half of the
 * split pin. TDC is when that pin lines up with the bank axis.
 */
export function slider(cyl, a) {
  const t = a + cyl.pinPhase;
  const px = Math.cos(t) * DIM.crankR;
  const py = Math.sin(t) * DIM.crankR;
  const ax = Math.cos(cyl.axisAngle);
  const ay = Math.sin(cyl.axisAngle);
  const alongAxis = px * ax + py * ay;
  const perp = -px * ay + py * ax;
  const L2 = DIM.rod * DIM.rod - perp * perp;
  const along = alongAxis + Math.sqrt(Math.max(1e-8, L2));
  const wx = ax * along;
  const wy = ay * along;
  return {
    pinX: px,
    pinY: py,
    wristX: wx,
    wristY: wy,
    along,
    axisX: ax,
    axisY: ay,
    // Rod group's local +Y maps to (-sin(rot), cos(rot)); solve for the
    // direction from the big end to the wrist pin.
    rodRotation: Math.atan2(-(wx - px), wy - py),
  };
}

/** Smooth lift profile with zero velocity/acceleration at the event edges. */
export function bump(phaseDeg, durationDeg) {
  const d = mod(phaseDeg, 720);
  if (d >= durationDeg) return 0;
  return Math.sin((Math.PI * d) / durationDeg) ** 2;
}

/** Valve-state for one cylinder at crank angle `a` (radians). */
export function valveState(cyl, a) {
  const cycle = mod(a / DEG - FIRE[cyl.number], 720);
  const int = VALVE_EVENTS.intake;
  const exh = VALVE_EVENTS.exhaust;
  return {
    cycle,
    intake: bump(cycle - int.open, int.duration) * int.lift,
    exhaust: bump(cycle - exh.open, exh.duration) * exh.lift,
    intakeClosed: bump(cycle - int.open, int.duration) === 0,
    exhaustClosed: bump(cycle - exh.open, exh.duration) === 0,
    stroke: cycle < 180 ? 'POWER' : cycle < 360 ? 'EXHAUST' : cycle < 540 ? 'INTAKE' : 'COMPRESSION',
  };
}

/** True when the cylinder is on its compression TDC (both valves seated). */
export function firingClosed(cyl, a) {
  const s = valveState(cyl, a);
  // Within 15 degrees of either TDC and both valves shut = compression TDC.
  const tdcDist = Math.min(s.cycle, Math.abs(s.cycle - 360), Math.abs(s.cycle - 720));
  return tdcDist < 15 && s.intakeClosed && s.exhaustClosed;
}

/** Crank TDC angles in radians for every cylinder (two per 720 degrees). */
export function tdcAngles(cyl) {
  const t = cyl.tdcDeg * DEG;
  return [mod(t, TAU), mod(t + Math.PI, TAU)];
}

/** Sanity helper: throws have 60-degree splay and fire every 120 degrees. */
export function firingIntervals() {
  const angles = CYLINDERS.map((c) => FIRE[c.number]).sort((x, y) => x - y);
  return angles.map((a, i) => mod(angles[(i + 1) % angles.length] - a, 720));
}
