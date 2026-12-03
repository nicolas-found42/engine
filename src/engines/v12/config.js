/**
 * BMW N73B60 — 6.0 L, 60-degree V12. All dimensions in metres, angles in radians
 * unless a name ends in `Deg`. Z is the crank axis: cylinder 1 at the FRONT (-Z),
 * flywheel / dyno coupling at the REAR (+Z). X+ is the cylinder 7-12 bank, X- is
 * the cylinder 1-6 bank. Each bank's local +Y is its cylinder axis.
 *
 * Primary source: BMW Group technical training, N73 Engine (ST047, 2003 System
 * Diagnosis), printed pp. 4, 14-23, 38-39. See docs/research/v12/refs.md.
 */
export const DEG = Math.PI / 180;

export function mod(value, m) {
  return ((value % m) + m) % m;
}

export const DIM = Object.freeze({
  originY: 1.035, // engine sits on the dyno cradle at y ~ 1.0-1.05
  bore: 0.089, // BMW training p.4: 89 mm
  stroke: 0.080, // BMW training p.4: 80 mm
  crankR: 0.040, // half of stroke
  pitch: 0.098, // BMW training p.4: 98 mm bore spacing
  rod: 0.135, // NOT a BMW spec: aftermarket 135 mm c-c listing only, modelling placeholder
  rodZOffset: 0.0115, // modelling approximation: side-by-side rods on a shared pin
  compHeight: 0.032, // modelling approximation: pin centre to crown
  pistonRadius: 0.0444,
  linerRadius: 0.0462,
  deckY: 0.212, // crank axis to deck, derived: 40 + 135 + 32 mm + clearance
  headBaseY: 0.215,
  headTopY: 0.302,
  camY: 0.314,
  eccentricY: 0.333, // Valvetronic eccentric shaft above the intake cam
  valveBaseY: 0.222, // closed valve face; 15 mm above a TDC crown (valve pockets modelled)
  valveSeatY: 0.216,
  intakeValve: 0.035, // BMW training p.4: 35 mm
  exhaustValve: 0.029, // BMW training p.4: 29 mm
  maxIntakeLift: 0.00985, // BMW training p.4: Valvetronic 0.30-9.85 mm
  minIntakeLift: 0.0003,
  maxExhaustLift: 0.0097, // BMW training p.4: 9.7 mm
  valveDZ: 0.0175, // pair of intake/exhaust valves per cylinder, z stagger
  mainJournal: 0.035, // BMW training p.4: 70 mm mains
  bigEnd: 0.027, // BMW training p.4: 54 mm big-end bore (modelled radius ~27 mm)
  bankAngle: 60 * DEG, // BMW training p.4: 12 cyl V / 60 degrees
  crankOffset: 120 * DEG, // reference rotation so cyl 1 fires at crankAngle = 0
  cylZ: [-0.245, -0.147, -0.049, 0.049, 0.147, 0.245],
  mainZ: [-0.294, -0.196, -0.098, 0, 0.098, 0.196, 0.294],
  throwPhasesDeg: [0, 120, 240, 0, 120, 240], // DERIVED from firing order + 6 shared pins
  redline: 6500, // BMW training p.4: maximum engine speed 6500 rpm
  flywheelRadius: 0.160, // BMW training p.39: 320 mm diameter
});

/**
 * DERIVED crank phasing (BMW does not publish throw phases): the firing order
 * pairs 1&7, 5&11, 3&9, 6&12, 2&8, 4&10 onto six shared pins in classic
 * inline-six throw order 1-5-3-6-2-4. With a 60-degree bank and reversed
 * (clockwise-from-rear) crank rotation, six throws at 0/120/240/0/120/240 deg
 * and the 120-degree reference above produce exactly the published 12 events
 * at even 60-degree intervals. The chirality is a modelling choice; the set of
 * phases and the firing order are fixed by the workbook.
 */
export const THROWS = DIM.throwPhasesDeg.map((d) => d * DEG);

/** Cylinder numbering: bank 1-6 sits at X- (left), bank 7-12 at X+ (right). */
export const BANKS = [
  {
    id: 'left',
    side: -1,
    label: 'BANK 1–6',
    rotZ: 30 * DEG,
    axisAngle: 120 * DEG, // bankPoint rotation of local +Y
    inboard: 1, // toward the V valley, in bank-local X
    outboard: -1,
    cylinders: [1, 5, 3, 6, 2, 4], // in crank-throw order (not numerical order)
    powerDeg: [0, 120, 240, 360, 480, 600],
  },
  {
    id: 'right',
    side: 1,
    label: 'BANK 7–12',
    rotZ: -30 * DEG,
    axisAngle: 60 * DEG,
    inboard: -1,
    outboard: 1,
    cylinders: [7, 11, 9, 12, 8, 10],
    powerDeg: [60, 180, 300, 420, 540, 660],
  },
];

export const FIRING_ORDER = ['1', '7', '5', '11', '3', '9', '6', '12', '2', '8', '4', '10'];

export const CYLINDERS = [];
for (const bank of BANKS) {
  bank.cylinders.forEach((number, index) => {
    CYLINDERS.push({
      number,
      index, // throw index 0..5
      bank: bank.id,
      bankLabel: bank.label,
      side: bank.side,
      rotZ: bank.rotZ,
      axisAngle: bank.axisAngle,
      z: DIM.cylZ[index],
      phase: THROWS[index],
      phaseDeg: DIM.throwPhasesDeg[index],
      powerAngle: bank.powerDeg[index] * DEG,
      powerDeg: bank.powerDeg[index],
      rodSide: bank.side, // bank's rod sits on its own side of the shared pin
      inboard: bank.side === 1 ? -1 : 1, // toward the V valley, in bank-local X
      outboard: bank.side === 1 ? 1 : -1,
    });
  });
}
CYLINDERS.sort((a, b) => a.number - b.number);

export const CYL_BY_BANK = {
  left: CYLINDERS.filter((c) => c.bank === 'left').sort((a, b) => a.index - b.index),
  right: CYLINDERS.filter((c) => c.bank === 'right').sort((a, b) => a.index - b.index),
};

/** Valve timing after each cylinder's power TDC, crank degrees. VANOS range
 *  63 deg intake / 60 deg exhaust (training p.23); these mid settings and the
 *  248 degree duration are modelling approximations, not published N73 data. */
export const CAMS = Object.freeze({
  intakeOpen: 336,
  intakeDuration: 248,
  exhaustOpen: 132,
  exhaustDuration: 248,
  intakePeak: 336 + 248 / 2,
  exhaustPeak: 132 + 248 / 2,
});

export const BANK_BY_ID = Object.fromEntries(BANKS.map((b) => [b.id, b]));

/** Transform a bank-local point (x,y,z) into engine-root space. */
export function bankPoint(bank, x, y, z, target = { x: 0, y: 0, z: 0 }) {
  const c = Math.cos(bank.rotZ);
  const s = Math.sin(bank.rotZ);
  target.x = x * c - y * s;
  target.y = x * s + y * c;
  target.z = z;
  return target;
}
