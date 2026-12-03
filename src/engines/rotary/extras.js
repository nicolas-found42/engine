import * as THREE from 'three';
import { boltField, roundedBox } from '../../kit/geometry.js';
import { zCyl, mesh, tube } from './helpers.js';
import { makeLabelTexture } from '../../kit/materials.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

function clamp(group, p, tan, r, mat) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r + 0.0012, 0.0018, 6, 20), mat);
  m.position.copy(p);
  m.quaternion.setFromUnitVectors(V3(0, 0, 1), tan.clone().normalize());
  group.add(m);
}

export function buildExtras(eng) {
  const { m, mat } = eng;
  // ---------------- coolant circuit: pump outlet hose, thermostat neck, rear heater/return hose
  const cg = new THREE.Group();
  const hoseMat = m.rubber(0x111214);
  const clampMat = m.stainless(0xb8b8b2);
  const neck = m.castAluminum(0xa3a6a5);
  // thermostat housing on top front-right of the stack
  cg.add(mesh(zCyl(0.027, 0.027, 0.045, 24), neck, 0.052, 0.134, -0.138));
  cg.add(mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.04, 20), neck, 0.052, 0.165, -0.13));
  // hose 1: pump (front right) -> thermostat neck
  const h1 = [V3(0.118, 0.13, -0.19), V3(0.12, 0.15, -0.19), V3(0.09, 0.16, -0.165), V3(0.056, 0.166, -0.138)];
  cg.add(tube(h1, 0.0135, hoseMat, 36, 12));
  h1.slice(1, 3).forEach((p, i) => clamp(cg, p, V3(0, 0.3, 0.6), 0.0135, clampMat));
  // hose 2: thermostat neck -> dyno radiator hose stub (up and forward)
  const h2 = [V3(0.052, 0.185, -0.13), V3(0.05, 0.2, -0.17), V3(0.04, 0.2, -0.24), V3(0.03, 0.18, -0.3)];
  cg.add(tube(h2, 0.0165, hoseMat, 40, 12));
  // hose 3: rear water outlet on top-rear -> heater loop
  const h3 = [V3(-0.06, 0.11, 0.12), V3(-0.09, 0.15, 0.15), V3(-0.12, 0.17, 0.25), V3(-0.12, 0.12, 0.33)];
  cg.add(tube(h3, 0.012, hoseMat, 36, 12));
  cg.add(mesh(zCyl(0.02, 0.02, 0.04, 20), neck, -0.06, 0.108, 0.115));
  // coolant reservoir (RX-8 style cream tank, yellow cap)
  const tankMat = m.standard(0xbab48f, { roughness: 0.55, metalness: 0, envMapIntensity: 0.35 });
  const tank = mesh(roundedBox(0.06, 0.08, 0.075, 0.01, 3), tankMat, -0.205, 0.165, -0.215);
  cg.add(tank);
  cg.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.016, 20), m.plastic(0xc9a21a, 0.5), -0.205, 0.215, -0.215));
  cg.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 16), m.plastic(0xd8d2b6, 0.45), -0.205, 0.208, -0.215));
  cg.add(tube([V3(-0.205, 0.125, -0.215), V3(-0.16, 0.15, -0.215), V3(-0.06, 0.205, -0.2), V3(0.04, 0.2, -0.15), V3(0.052, 0.185, -0.13)], 0.0095, hoseMat, 40, 10));
  eng.part('cooling', {
    name: 'Coolant plumbing',
    subtitle: 'Thermostat housing, hoses, clamps',
    description: 'Coolant leaves the belt-driven pump, flows through the passages cast around each rotor housing and returns via the thermostat housing on top of the stack.',
    specs: [['PUMP', 'BELT DRIVEN'], ['HOSES', 'EPDM · CLAMPED'], ['PASSAGES', 'THROUGH ROTOR HOUSINGS']],
    group: cg,
    explode: [0.1, 0.1, -0.14],
    shellMaterials: [neck, tankMat],
    category: 'COOLING',
  });

  // ---------------- oil filter, oil cooler lines, wiring
  const og = new THREE.Group();
  const filt = mesh(zCyl(0.03, 0.03, 0.08, 28), m.paint(0x23314f, { roughness: 0.55, clearcoat: 0.15, metalness: 0.2 }), 0.13, -0.082, -0.21);
  og.add(filt);
  og.add(mesh(zCyl(0.034, 0.034, 0.012, 24), m.castAluminum(0xb0b2b0), 0.13, -0.082, -0.172));
  og.add(mesh(zCyl(0.026, 0.026, 0.006, 20), m.darkSteel(0x30343a), 0.13, -0.082, -0.252));
  // oil lines: oil metering pump -> intake side + tank return (rubber/braided)
  const lines = [
    [V3(-0.1, -0.1, -0.2), V3(-0.12, -0.12, -0.17), V3(-0.13, -0.11, -0.1), V3(-0.125, -0.1, -0.06)],
    [V3(-0.04, -0.06, -0.205), V3(0.02, -0.11, -0.19), V3(0.09, -0.115, -0.17), V3(0.12, -0.095, -0.17)],
  ];
  lines.forEach((p) => og.add(tube(p, 0.0045, m.plastic(0x15161a, 0.5), 30, 8)));
  // wiring loom across the top toward the rear connector
  const loom = m.rubber(0x0d0d0f);
  const wires = [
    [V3(-0.01, 0.2, -0.1), V3(-0.045, 0.195, -0.03), V3(-0.05, 0.19, 0.06), V3(-0.04, 0.18, 0.14), V3(-0.03, 0.165, 0.2)],
    [V3(0.02, 0.198, -0.1), V3(0.0, 0.205, -0.01), V3(-0.01, 0.2, 0.08), V3(-0.02, 0.185, 0.15), V3(-0.03, 0.17, 0.2)],
  ];
  wires.forEach((p) => og.add(tube(p, 0.0052, loom, 40, 8)));
  og.add(mesh(new THREE.BoxGeometry(0.04, 0.022, 0.03), m.plastic(0x1a1b1d, 0.5), -0.03, 0.165, 0.2));
  // dipstick tube + handle, lifting eyes, ID plate
  const tubeMat = m.stainless(0xb7b6b0);
  og.add(tube([V3(-0.085, -0.08, 0.03), V3(-0.112, -0.05, 0.03), V3(-0.15, 0.0, 0.03), V3(-0.158, 0.045, 0.034)], 0.0045, tubeMat, 30, 8));
  og.add(mesh(new THREE.TorusGeometry(0.0085, 0.0022, 8, 20), m.plastic(0xd9a722, 0.4), -0.158, 0.056, 0.034));
  const eyeMat = m.darkSteel(0x4a4f52);
  [[0.02, 0.127, -0.14], [-0.02, 0.127, 0.145]].forEach(([x, y, z]) => {
    og.add(mesh(new THREE.TorusGeometry(0.012, 0.0032, 8, 24), eyeMat, x, y + 0.013, z));
    og.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.01, 8), eyeMat, x, y + 0.003, z));
  });
  const plateTex = makeLabelTexture(['13B-MSP', 'RENESIS · 2 × 654 cc', 'MAZDA MOTOR CORP.'], { width: 512, height: 192, stripe: false, bg: '#c9c5b8' });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.019), new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.5, metalness: 0.5 }));
  plate.position.set(0.075, -0.078, -0.1585);
  plate.rotation.y = Math.PI;
  og.add(plate);
  eng.part('oil-system', {
    name: 'Oil filter & lines',
    subtitle: 'Spin-on filter, oil metering lines, harness',
    description: 'Full-flow oil filter on the front housing, oil lines from the metering pump, and the ignition wiring harness.',
    specs: [['FILTER', 'SPIN-ON'], ['METERING', 'ECU-CONTROLLED']],
    group: og,
    explode: [0.14, -0.06, -0.2],
    shellMaterials: [],
    category: 'LUBRICATION',
  });
}
