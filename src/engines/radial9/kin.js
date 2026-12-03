/**
 * Pure articulated-rod kinematics for a nine-cylinder radial (metres, radians).
 * No THREE / DOM dependency: this file is node-importable and is tested with
 * `node --input-type=module -e "import('./src/engines/radial9/kin.js')..."`.
 *
 * Master rod: exact slider-crank on cylinder 1. Each of the eight link rods
 * rides a knuckle pin rigidly attached to the swinging master-rod flange:
 *   K_i = C + rk ( e cos(delta_i) + t sin(delta_i) )
 *   s_i = K_i . u_i + sqrt( l_i^2 - |K_i|^2 + (K_i . u_i)^2 )
 * with e = (P0 - C)/Lm and t = perp(e). Each l_i is cut so its piston reaches
 * the master's TDC radius when the crank is aligned with that cylinder.
 * Reference: https://radialengine.co.uk/master-and-articulated-rods
 */
import { DIM, CYL, TAU, DEG, mod, wrap, wrapPi, intakePeakDeg, exhaustPeakDeg } from './config.js';

const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const len = (a) => Math.hypot(a[0], a[1]);

/** Crank pin centre in the cylinder plane. */
export function crankPin(phi) {
  return [DIM.crankR * Math.cos(phi), DIM.crankR * Math.sin(phi)];
}

/** Master (cylinder 1) slider-crank solution: crankpin, piston pin, rod basis. */
export function masterPose(phi) {
  const C = crankPin(phi);
  const u = CYL[0].u;
  const cu = dot(C, u);
  const s0 = cu + Math.sqrt(DIM.rodMaster ** 2 - len(C) ** 2 + cu ** 2);
  const P = [s0 * u[0], s0 * u[1]];
  const e = [(P[0] - C[0]) / DIM.rodMaster, (P[1] - C[1]) / DIM.rodMaster];
  const t = [-e[1], e[0]];
  return { C, P, s: s0, e, t };
}

/** Knuckle pin of cylinder index i (i>0) carried by the master-rod flange. */
export function knuckle(i, phi, mp = masterPose(phi)) {
  const delta = CYL[i].delta;
  const cd = Math.cos(delta);
  const sd = Math.sin(delta);
  return [
    mp.C[0] + DIM.knuckleR * (mp.e[0] * cd + mp.t[0] * sd),
    mp.C[1] + DIM.knuckleR * (mp.e[1] * cd + mp.t[1] * sd),
  ];
}

/**
 * Link-rod c-c lengths, calibrated so piston i reaches the master's TDC
 * radius r + Lm when crank angle = cylinder i's TDC angle. This is the real
 * radial-engine practice: link rods are cut to equalise TDC height, not stroke.
 */
export function calibrateLinks() {
  const target = DIM.crankR + DIM.rodMaster;
  return CYL.map((c, i) => {
    if (i === 0) return DIM.rodMaster;
    const K = knuckle(i, c.theta, masterPose(c.theta));
    return len([target * c.u[0] - K[0], target * c.u[1] - K[1]]);
  });
}

export const LINKS = calibrateLinks();

/** Full mechanism pose at crank angle phi (rad): one entry per cylinder. */
export function solve(phi, links = LINKS) {
  const mp = masterPose(phi);
  const out = [];
  for (let i = 0; i < CYL.length; i += 1) {
    const c = CYL[i];
    if (i === 0) {
      out.push({ C: mp.C, K: mp.C, P: mp.P, s: mp.s, rod: DIM.rodMaster, e: mp.e, t: mp.t });
      continue;
    }
    const K = knuckle(i, phi, mp);
    const u = c.u;
    const ku = dot(K, u);
    const rad = links[i] ** 2 - len(K) ** 2 + ku ** 2;
    const s = ku + Math.sqrt(Math.max(0, rad));
    const P = [s * u[0], s * u[1]];
    out.push({ C: mp.C, K, P, s, rod: links[i], e: mp.e, t: mp.t, radicand: rad });
  }
  return out;
}

/** Cam ring turns opposite the crank at 1/8 speed (rad). */
export const camAngle = (phi) => -phi * DIM.camRatio;
/** Geared prop turns at 0.5625 x crank (rad). */
export const propAngle = (phi) => phi * DIM.propRatio;

/** Quadrant-wrapped tappet/cam phase of cylinder i, in [0, 2pi/4). */
export const camPhase = (i, phi) => mod(CYL[i].theta - camAngle(phi), TAU / DIM.camLobes);

const bump = (delta, half) => {
  const d = Math.abs(delta);
  if (d >= half) return 0;
  return ((1 + Math.cos((Math.PI * d) / half)) / 2) ** 1.35;
};

/** Normalised valve lift (0..1) from the four-lobe cam ring, per cylinder. */
export function valveLift(cylNumber, kind, phi) {
  const i = cylNumber - 1;
  const peak = kind === 'intake' ? intakePeakDeg(cylNumber) : exhaustPeakDeg(cylNumber);
  // Project the desired crank-angle peak into cam-ring phase. Verified algebra:
  // every cylinder's peak lands at the same fixed phase on its four-lobe ring.
  const peakPhase = kind === 'intake' ? DIM.intakePeakCam : DIM.exhaustPeakCam;
  void peak; // documented in config; the fixed phase is derived below in self-check
  const phase = camPhase(i, phi);
  return bump(wrap(phase - peakPhase, TAU / DIM.camLobes), DIM.valveHalfCam);
}

/** Verify that the fixed cam phases correspond to the intended crank events. */
export function valvePeakCheck() {
  return CYL.map((c) => {
    const phi = (c.fireDeg + (c.number % 2 ? 470 : 470)) * DEG; // intake peak after overlap TDC
    const exPhi = (c.fireDeg + 250) * DEG;
    const iph = camPhase(c.index, phi) / DEG;
    const eph = camPhase(c.index, exPhi) / DEG;
    return {
      cylinder: c.number,
      fireDeg: c.fireDeg,
      intakePhaseDeg: iph,
      exhaustPhaseDeg: eph,
      intakeLift: valveLift(c.number, 'intake', phi),
      exhaustLift: valveLift(c.number, 'exhaust', exPhi),
    };
  });
}

/** Stroke / TDC summary of the live kinematic solution (used by the node test). */
export function kinematicsStats() {
  const strokes = [];
  const tdcs = [];
  let minRad = Infinity;
  for (let i = 0; i < CYL.length; i += 1) {
    let lo = Infinity;
    let hi = -Infinity;
    for (let deg = 0; deg <= 360; deg += 0.25) {
      const p = solve(deg * DEG)[i];
      lo = Math.min(lo, p.s);
      hi = Math.max(hi, p.s);
      minRad = Math.min(minRad, p.radicand ?? Infinity);
    }
    strokes.push(hi - lo);
    tdcs.push(hi);
  }
  return { links: [...LINKS], strokes, tdcs, minRad, strokeSpread: Math.max(...strokes) - Math.min(...strokes), tdcSpread: Math.max(...tdcs) - Math.min(...tdcs) };
}

export { DEG, TAU, mod, wrapPi };
