import * as THREE from 'three';

export const DEG = Math.PI / 180;

/** Physical dimensions in metres (a 4.4 L (92 x 82 mm) DOHC V8). */
export const DIM = Object.freeze({
  bore: 0.092,
  pistonRadius: 0.0453,
  stroke: 0.082,
  crankRadius: 0.041,
  rodLength: 0.145,
  rodZOffset: 0.0143,
  bankAngle: 45 * DEG,
  deckY: 0.235,
  headBaseY: 0.239,
  headTopY: 0.319,
  coverBottomY: 0.322,
  coverTopY: 0.382,
  camY: 0.312,
  valveSeatY: 0.243,
  valveX: 0.0475,
  maxValveLift: 0.0105,
  cylZ: [-0.168, -0.056, 0.056, 0.168],
  pinPhases: [0, 180, 90, 270].map((d) => d * DEG),
  engineOriginY: 1.035,
  firingOrder: [1, 8, 7, 2, 6, 5, 4, 3],
  redline: 7000,
});

/**
 * Cross-plane crank phasing. Each bank uses the same four throws. The bank
 * angle turns a shared throw into a 90 degree firing offset, and assigning
 * which of the two TDC passes fires gives an even 90 degree firing interval.
 */
export const BANKS = [
  {
    id: 'left',
    side: -1,
    rotZ: 45 * DEG,
    axisAngle: 135 * DEG,
    label: 'LEFT BANK',
    cylinderNumbers: [8, 2, 6, 4],
    powerAngles: [135, 315, 405, 585],
  },
  {
    id: 'right',
    side: 1,
    rotZ: -45 * DEG,
    axisAngle: 45 * DEG,
    label: 'RIGHT BANK',
    cylinderNumbers: [1, 7, 3, 5],
    powerAngles: [45, 225, 675, 495],
  },
];

export const CYLINDERS = [];
for (const bank of BANKS) {
  for (let i = 0; i < 4; i += 1) {
    const pinPhase = DIM.pinPhases[i];
    const tdcAngle = ((bank.axisAngle / DEG - pinPhase / DEG) % 360 + 360) % 360;
    CYLINDERS.push({
      bank: bank.id,
      bankLabel: bank.label,
      side: bank.side,
      rotZ: bank.rotZ,
      axisAngle: bank.axisAngle,
      index: i,
      z: DIM.cylZ[i],
      pinPhase,
      pinPhaseDeg: pinPhase / DEG,
      tdcAngle,
      powerAngle: bank.powerAngles[i],
      number: bank.cylinderNumbers[i],
      inboardSign: bank.side === 1 ? -1 : 1,
      outboardSign: bank.side === 1 ? 1 : -1,
    });
  }
}
CYLINDERS.sort((a, b) => a.number - b.number);

export const CYLINDER_BY_BANK = {
  left: CYLINDERS.filter((c) => c.bank === 'left').sort((a, b) => a.index - b.index),
  right: CYLINDERS.filter((c) => c.bank === 'right').sort((a, b) => a.index - b.index),
};

/** Firing sequence sorted by physical power stroke. */
export const FIRING_SEQUENCE = [...CYLINDERS].sort((a, b) => a.powerAngle - b.powerAngle);

export const CAMSHAFT = Object.freeze({
  exhaustOpen: 140,
  exhaustDuration: 240,
  exhaustPeak: 260,
  intakeOpen: 340,
  intakeDuration: 240,
  intakePeak: 460,
});

export function mod(value, m) {
  return ((value % m) + m) % m;
}

function lift(cycleDeg, open, duration) {
  const local = mod(cycleDeg - open, 720);
  if (local >= duration) return 0;
  const t = local / duration;
  // Smooth, dwell-less valve event. sin^2 has zero velocity at both ends.
  return Math.sin(Math.PI * t) ** 2;
}

/** Valve state for one cylinder at a given crank angle in radians. */
export function valveState(cylinder, crankAngle) {
  const crankDeg = mod((crankAngle / DEG), 720);
  const cycle = mod(crankDeg - cylinder.powerAngle, 720);
  return {
    cycle,
    intakeLift: lift(cycle, CAMSHAFT.intakeOpen, CAMSHAFT.intakeDuration) * DIM.maxValveLift,
    exhaustLift: lift(cycle, CAMSHAFT.exhaustOpen, CAMSHAFT.exhaustDuration) * DIM.maxValveLift,
    stroke:
      cycle < 180 ? 'POWER' : cycle < 360 ? 'EXHAUST' : cycle < 540 ? 'INTAKE' : 'COMPRESSION',
  };
}

/**
 * Slider-crank solution in the bank plane. The small lateral offset between
 * the two rods on a shared crankpin is folded into the effective rod length so
 * the small end lands exactly on the wrist pin in 3D.
 */
export function pistonKinematics(cylinder, crankAngle) {
  const axis = new THREE.Vector3(Math.cos(cylinder.axisAngle), Math.sin(cylinder.axisAngle), 0);
  const pinAngle = crankAngle + cylinder.pinPhase;
  const pin = new THREE.Vector3(
    Math.cos(pinAngle) * DIM.crankRadius,
    Math.sin(pinAngle) * DIM.crankRadius,
    cylinder.z,
  );
  const rel = pinAngle - cylinder.axisAngle;
  const proj = DIM.crankRadius * Math.cos(rel);
  const perp = DIM.crankRadius * Math.sin(rel);
  const effective = Math.sqrt(DIM.rodLength ** 2 - DIM.rodZOffset ** 2);
  const along = proj + Math.sqrt(Math.max(0.0001, effective ** 2 - perp ** 2));
  const wristPin = new THREE.Vector3(axis.x * along, axis.y * along, cylinder.z);
  const rodBigEnd = new THREE.Vector3(pin.x, pin.y, cylinder.z + DIM.rodZOffset * cylinder.side);
  return {
    pin,
    wristPin,
    rodBigEnd,
    along,
    axis,
    rodDirection: wristPin.clone().sub(rodBigEnd).normalize(),
  };
}

/** Transform a point from a bank's local frame to engine-root space. */
export function bankPoint(side, x, y, z, target = new THREE.Vector3()) {
  const angle = side === 1 ? -45 * DEG : 45 * DEG;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return target.set(x * c - y * s, x * s + y * c, z);
}

export function bankQuaternion(side) {
  return new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 0, 1),
    side === 1 ? -45 * DEG : 45 * DEG,
  );
}
