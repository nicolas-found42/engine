import { DIM, CAMSHAFT } from './config.js';
import { DEG, mod, liftEvent } from './util.js';

/**
 * Pure VR6 slider-crank math. No Three.js objects live here: the scene code
 * poses meshes from these numbers, and mechanismCheck re-measures the meshes.
 *
 * Bank basis: u = bore axis in XY, n = perpendicular, p0 = foot of the bore
 * axis on the crank plane displaced by the lateral desaxe offset e.
 * A pin at angle theta = phase - crankAngle; rod small end solves
 *   |p0 + s·u - pin| = L  =>  s = proj + sqrt(L² - perp²).
 */
export function bankBasis(sign) {
  const beta = sign * DIM.bankHalf;
  const u = { x: Math.sin(beta), y: Math.cos(beta) };
  const n = { x: Math.cos(beta), y: -Math.sin(beta) };
  const e = sign * DIM.desaxe;
  return { beta, u, n, e, p0: { x: e * n.x, y: e * n.y } };
}

/** Crankpin centre in root-local XY; rotor meshes use the same phase. */
export function pinXY(cyl, a) {
  const theta = cyl.phase - a;
  return { x: DIM.crankR * Math.sin(theta), y: DIM.crankR * Math.cos(theta) };
}

/** Local crank-pin position baked into the rotating crank mesh. */
export function pinLocal(cyl) {
  return { x: DIM.crankR * Math.sin(cyl.phase), y: DIM.crankR * Math.cos(cyl.phase) };
}

export function pistonPose(cyl, a) {
  const b = bankBasis(cyl.sign);
  const pin = pinXY(cyl, a);
  const dx = pin.x - b.p0.x;
  const dy = pin.y - b.p0.y;
  const proj = dx * b.u.x + dy * b.u.y;
  const perp = dx * b.n.x + dy * b.n.y;
  const along = proj + Math.sqrt(Math.max(1e-7, DIM.rod * DIM.rod - perp * perp));
  const wrist = { x: b.p0.x + along * b.u.x, y: b.p0.y + along * b.u.y };
  const rx = wrist.x - pin.x;
  const ry = wrist.y - pin.y;
  const len = Math.hypot(rx, ry);
  return { pin, wrist, along, basis: b, dir: { x: rx / len, y: ry / len } };
}

/** Local XY bore-centre line at the deck (for liners, ports and valves). */
export function deckPoint(sign, y = DIM.deckY) {
  const b = bankBasis(sign);
  const s = (y - b.p0.y) / b.u.y;
  return { x: b.p0.x + s * b.u.x, y, s };
}

/** Valve state for one cylinder, in crank degrees relative to its firing TDC. */
export function valveLift(cyl, a) {
  const cycle = mod(a / DEG - cyl.fire, 720);
  return {
    cycle,
    intake: liftEvent(cycle, CAMSHAFT.intakeOpen, CAMSHAFT.intakeDuration) * DIM.valveLift,
    exhaust: liftEvent(cycle, CAMSHAFT.exhaustOpen, CAMSHAFT.exhaustDuration) * DIM.valveLift,
  };
}

/** Lobe tip angle in the cam's local XY, so the tip faces the tappet at peak. */
export function lobePsi(cyl, peakDeg) {
  return Math.PI - ((cyl.fire + peakDeg) * DEG) / 2;
}
