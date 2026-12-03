// Pure Wankel kinematics + profile math (metres). No THREE dependency so it can be tested in node.
export const R = 0.105; // generating radius (rotor centre -> apex)
export const E = 0.015; // eccentricity
export const B = 0.08; // rotor / housing width
export const K = R / E;
export const DEG = Math.PI / 180;
export const TAU = Math.PI * 2;
export const GEAR = { rotorTeeth: 51, statTeeth: 34, rotorPitch: 3 * E, statPitch: 2 * E };
export const CHAMBER_CC = 3 * Math.sqrt(3) * E * R * B * 1e6; // 654.7
export const CR = 10;
export const FLANK_MID = 0.0746; // flank apex-arc mid radius from rotor centre (R-2e = 0.075 theoretical)
export const NBORE = 720;

export const mod = (a, n) => ((a % n) + n) % n;
export const wrapPi = (a) => mod(a + Math.PI, TAU) - Math.PI;

export function housingPoint(t) {
  return [R * Math.cos(t) + E * Math.cos(3 * t), R * Math.sin(t) + E * Math.sin(3 * t)];
}

/** Closed epitrochoid (apex path), CCW, sample j <-> t = 2*pi*j/n. */
export function borePolyline(n = NBORE) {
  const pts = [];
  for (let j = 0; j < n; j += 1) pts.push(housingPoint((TAU * j) / n));
  return pts;
}

/** Offset a closed CCW polyline outward by d(i) along its normal. */
export function offsetPolyline(pts, d) {
  const n = pts.length;
  return pts.map((p, i) => {
    const a = pts[(i + n - 1) % n];
    const b = pts[(i + 1) % n];
    let tx = b[0] - a[0];
    let ty = b[1] - a[1];
    const l = Math.hypot(tx, ty) || 1;
    tx /= l;
    ty /= l;
    const dd = typeof d === 'function' ? d(i, p) : d;
    return [p[0] + ty * dd, p[1] - tx * dd];
  });
}

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Rotor flank k (between apex k and k+1) in the rotor frame, apex0 on +x.
 * pocket = depth (m) of the combustion recess in the flank centre.
 */
export function flankPoints(k, pocket = 0, n = 40, mid = FLANK_MID) {
  const a0 = (TAU * k) / 3;
  const am = a0 + Math.PI / 3;
  const h = R * Math.sin(Math.PI / 3);
  const d0 = R * Math.cos(Math.PI / 3);
  const s = mid - d0;
  const rho = (h * h + s * s) / (2 * s);
  const cd = mid - rho; // circle centre distance along bisector
  const cx = Math.cos(am) * cd;
  const cy = Math.sin(am) * cd;
  const half = Math.asin(h / rho);
  const pts = [];
  for (let i = 0; i <= n; i += 1) {
    const u = i / n;
    const ang = am - half + 2 * half * u;
    const w = smooth(0.1, 0.26, u) * smooth(0.9, 0.74, u);
    const rr = rho - pocket * w;
    pts.push([cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr]);
  }
  return pts;
}

/** Full closed rotor outline (CCW, rotor frame) with pocket, no duplicate end points. */
export function rotorOutline(pocket, n = 40) {
  const out = [];
  for (let k = 0; k < 3; k += 1) {
    const f = flankPoints(k, pocket, n);
    for (let i = 0; i < f.length - 1; i += 1) out.push(f[i]);
  }
  return out;
}

function shoelace(p) {
  let a = 0;
  for (let i = 0; i < p.length; i += 1) {
    const q = p[(i + 1) % p.length];
    a += p[i][0] * q[1] - q[0] * p[i][1];
  }
  return Math.abs(a) / 2;
}

/** Chamber area for face k of a rotor at world centre c, rotor angle phi (apex path param t_k = phi + 2pi k/3). */
export function chamberAreaFormula(c, phi, k, pocket) {
  const cs = Math.cos(phi);
  const sn = Math.sin(phi);
  const poly = flankPoints(k, pocket, 40).map(([x, y]) => [c[0] + x * cs - y * sn, c[1] + x * sn + y * cs]);
  const t0 = phi + (TAU * k) / 3;
  for (let i = 40; i >= 0; i -= 1) poly.push(housingPoint(t0 + ((TAU / 3) * i) / 40));
  return shoelace(poly);
}

/** Solve the recess depth so that the minimum chamber volume gives compression ratio CR. */
export function solvePocket() {
  const vmin = (CHAMBER_CC * 1e-6) / (CR - 1);
  const targetA = vmin / B;
  // TDC at the top minor axis: theta = 90 deg, face 0.
  const th = Math.PI / 2;
  const c = [E * Math.cos(th), E * Math.sin(th)];
  let lo = 0;
  let hi = 0.01;
  for (let i = 0; i < 60; i += 1) {
    const m = (lo + hi) / 2;
    const a = chamberAreaFormula(c, th / 3, 0, m);
    if (a < targetA) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}
export const POCKET = solvePocket();

export { shoelace };

/** Rotor pose: centre + rotation for shaft angle theta; rotor index 0 / 1 (second rotor lobe 180 deg later). */
export function rotorPose(theta, idx) {
  const th = theta + (idx === 1 ? Math.PI : 0);
  return { cx: E * Math.cos(th), cy: E * Math.sin(th), phi: th / 3 };
}

/** Shaft angle (mod 1080) at which face k of rotor idx has its ignition TDC at the top minor axis. */
export function igniteAngle(idx, k) {
  const off = idx === 1 ? Math.PI : 0;
  return mod(Math.PI / 2 - off - TAU * k, 6 * Math.PI);
}

/**
 * Face letters in order of reaching the power stroke (documented in meta): rotor 1: A=k0, B=k2, C=k1;
 * rotor 2: A=k2, B=k1, C=k0.
 */
export const FACE_OF = { '1A': [0, 0], '2A': [1, 2], '1B': [0, 2], '2B': [1, 1], '1C': [0, 1], '2C': [1, 0] };
export const CHIPS = ['1A', '2A', '1B', '2B', '1C', '2C'];
