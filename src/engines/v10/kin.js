/**
 * Pure kinematic helpers for the BMW S85 V10 — no THREE, no scene graph.
 *
 * All crank angles are in DEGREES here; config.js converts to radians when it
 * poses meshes. The model follows the repo's V8 convention: crank axis +Z,
 * cylinder 1 at the front (-Z), pin position = (cos(a+phase), sin(a+phase))·r,
 * bank-local +Y is the cylinder axis.
 */
export const DEG = Math.PI / 180;
export const TAU = Math.PI * 2;
export const mod = (a, m) => ((a % m) + m) % m;

/** First crank angle after 0 where a shared throw points up its bank axis. */
export function tdcDeg(axisDeg, pinPhaseDeg) {
  return mod(axisDeg - pinPhaseDeg, 360);
}

/** Durations/lifts are medium-confidence secondary-source figures (see config.js). */
export function bump(deltaCamRad, halfCamRad) {
  const d = Math.abs(deltaCamRad);
  if (d >= halfCamRad) return 0;
  const u = (d / halfCamRad) * Math.PI * 0.5;
  return Math.cos(u) ** 2;
}

/** Sin² valve event in crank degrees, zero outside the window. */
export function liftEvent(crankDeg, peakDeg, durationDeg, maxLift) {
  const delta = mod(crankDeg - peakDeg + 360, 720) - 360;
  const half = durationDeg / 2;
  if (Math.abs(delta) >= half) return 0;
  return Math.sin((Math.PI * (delta + half)) / durationDeg) ** 2 * maxLift;
}

/**
 * Slider-crank with the two rods of a bank sitting side-by-side on a shared
 * crankpin. The Z stagger is folded into an effective rod length so the small
 * end lands exactly on the wrist pin in 3D.
 */
export function sliderCrank({ axisDeg, pinPhaseDeg, crankRadius, rodLength, rodZOffset, side }) {
  return (crankAngleRad) => {
    const axis = (axisDeg * Math.PI) / 180;
    const pinAngle = crankAngleRad + pinPhaseDeg * DEG;
    const px = Math.cos(pinAngle) * crankRadius;
    const py = Math.sin(pinAngle) * crankRadius;
    const rel = pinAngle - axis;
    const proj = crankRadius * Math.cos(rel);
    const perp = crankRadius * Math.sin(rel);
    const effective = Math.sqrt(rodLength * rodLength - rodZOffset * rodZOffset);
    const along = proj + Math.sqrt(Math.max(1e-8, effective * effective - perp * perp));
    return {
      pin: [px, py],
      bigEnd: [px, py],
      wrist: [Math.cos(axis) * along, Math.sin(axis) * along],
      along,
      axis: [Math.cos(axis), Math.sin(axis)],
    };
  };
}

/** Firing gaps from an ordered list of power angles over a 720° cycle. */
export function firingIntervals(angles) {
  return angles.map((a, i) => mod(angles[(i + 1) % angles.length] - a, 720));
}
