/**
 * Pure slider-crank and valvetrain maths for the 180-degree opposed banks.
 * No THREE scene objects live here; builders and mechanismCheck consume it.
 */
import { DIM, CYL, intakePeak, exhaustPeak, LOBES, bump } from './config.js';
import { DEG, TAU } from './util.js';

const R = DIM.crankR;
const L = DIM.rod;

/** Crankpin position for a cylinder at crank angle a (radians). */
export function pinXY(cyl, a) {
  const t = a + cyl.phase;
  return { x: Math.cos(t) * R, y: Math.sin(t) * R };
}

/**
 * Solve the bank-plane slider-crank. The piston slides along +/-X at y=0;
 * the rod big end rides the crankpin. The rod length is exact by construction.
 */
export function pistonState(cyl, a) {
  const pin = pinXY(cyl, a);
  const root = Math.sqrt(Math.max(1e-9, L * L - pin.y * pin.y));
  const along = cyl.side * pin.x + root; // distance outboard from crank axis
  return {
    along,
    pin: { x: pin.x, y: pin.y, z: cyl.z },
    wrist: { x: cyl.side * along, y: 0, z: cyl.z },
    rod: {
      x: cyl.side * root,
      y: -pin.y,
      z: 0,
    },
  };
}

/** Valve stem unit direction: intake points inboard/up, exhaust outboard/up. */
export function valveDir(side, kind) {
  const t = DIM.valveTilt;
  return kind === 'intake'
    ? { x: -side * Math.sin(t), y: Math.cos(t), z: 0 }
    : { x: side * Math.sin(t), y: Math.cos(t), z: 0 };
}

/** Cam lobe local angle that puts peak lift at the given crank angle. */
export function lobePhase(peakRad) {
  return -Math.PI / 2 - peakRad / 2;
}

/** Lift of one valve at crank angle a (metres). */
export function valveLift(kind, cylinderNumber, a) {
  const peak = kind === 'intake' ? intakePeak(cylinderNumber) : exhaustPeak(cylinderNumber);
  const d = lobePhase(peak) + a * 0.5 + Math.PI / 2;
  return LOBES[kind].lift * bump(d, LOBES[kind].half);
}

/** Valve base (closed seat) position, world-root local coordinates. */
export function valveSeat(cyl, kind, dz) {
  return { x: cyl.side * DIM.valveSeatX, y: 0, z: cyl.z + dz };
}

/** Firing index (0..3) for a crank angle in degrees. */
export function eventIndex(crankDeg) {
  return Math.floor((((crankDeg % 720) + 720) % 720) / 180) % 4;
}

/** Crank phase of cylinder n at its power TDC (radians). */
export function powerAngle(n) {
  return CYL.find((c) => c.number === n).fire * DEG;
}

export { DEG, TAU };
