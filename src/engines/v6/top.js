/** 2GR-FE top end: 4 valves/cylinder, roller rockers, 4 cams, chain drive, covers. */
import * as THREE from 'three';
import {
  addMesh, roundedBox, extrudeCentered, boltField, ringGeometry, gearGeometry,
  makeSpringGeometry,
} from '../../kit/geometry.js';
import { DIM, BANKS, CYLINDERS, DEG, TAU, CAM, VALVE, VALVE_EVENTS, ROCKER, FIRE } from './config.js';
import { valveState, slider } from './kin.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Q = (ang) => new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), ang);
const QX = (ang) => new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), ang);
function zcyl(r, len, seg = 24) {
  const g = new THREE.CylinderGeometry(r, r, len, seg, 1);
  g.rotateX(Math.PI / 2);
  return g;
}
function xf(g, p, r = 0) {
  const h = g.clone();
  if (r) h.rotateZ(r);
  h.translate(...p);
  return h;
}
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
function merge(list) {
  const p = list.map((g) => {
    const n = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(n.attributes)) {
      if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k);
    }
    if (!n.attributes.normal) n.computeVertexNormals();
    if (!n.attributes.uv) n.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
    return n;
  });
  return mergeGeometries(p);
}

// Convex hull + band helpers for the three roller-chain loops.
function hull2(points) {
  const pts = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower = [];
  for (const p of pts) { while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop(); lower.push(p); }
  const upper = [];
  for (const p of [...pts].reverse()) { while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop(); upper.push(p); }
  upper.pop(); lower.pop();
  return lower.concat(upper);
}
function circlesHull(circles, per = 48) {
  const pts = [];
  for (const c of circles) for (let i = 0; i < per; i += 1) {
    const a = (i / per) * TAU;
    pts.push({ x: c.x + Math.cos(a) * c.r, y: c.y + Math.sin(a) * c.r });
  }
  return hull2(pts);
}
export function chainBand(circles, thickness, width, z) {
  const pts = circlesHull(circles);
  const n = pts.length;
  const outer = [];
  for (let i = 0; i < n; i += 1) {
    const a = pts[(i + n - 1) % n]; const b = pts[(i + 1) % n]; const p = pts[i];
    const tx = b.x - a.x; const ty = b.y - a.y; const l = Math.hypot(tx, ty) || 1;
    outer.push({ x: p.x + (ty / l) * thickness, y: p.y - (tx / l) * thickness });
  }
  const shape = new THREE.Shape();
  outer.forEach((p, i) => (i ? shape.lineTo(p.x, p.y) : shape.moveTo(p.x, p.y)));
  shape.closePath();
  const hole = new THREE.Path();
  [...pts].reverse().forEach((p, i) => (i ? hole.lineTo(p.x, p.y) : hole.moveTo(p.x, p.y)));
  hole.closePath();
  shape.holes.push(hole);
  const geo = extrudeCentered(shape, width, 0.0008, 1, 4);
  geo.translate(0, 0, z);
  return geo;
}

const bankLocal = (bank, x, y, z) => {
  const c = Math.cos(bank.rotZ); const s = Math.sin(bank.rotZ);
  return V(x * c - y * s, x * s + y * c, z);
};
const inboardSign = (bank) => (bank.side === 1 ? -1 : 1);

export function buildHeads(e) {
  const m = e.mats;
  const alu = m.castAluminum(0xb0b3af);
  const mach = m.machinedAluminum(0xc4c8c3);
  const chamber = m.standard(0x63676a, { roughness: 0.42, metalness: 0.75 });
  const bolts = m.darkSteel(0x8e9395);
  const plugCeramic = m.plastic(0xd6d0bc, 0.45);

  for (const bank of BANKS) {
    const holder = new THREE.Group();
    holder.rotation.z = bank.rotZ;
    e.root.add(holder);
    const head = new THREE.Group();
    holder.add(head);
    e[`head_${bank.id}`] = head;
    e[`headFrame_${bank.id}`] = holder;

    // Aluminium head casting, three pieces per bank (head, cam carrier, cover).
    addMesh(head, roundedBox(0.146, 0.076, 0.384, 0.005, 3), alu, [0, 0.252, 0]);
    addMesh(head, roundedBox(0.144, 0.004, 0.384, 0.001, 2), mach, [0, 0.2145, 0]);
    addMesh(head, roundedBox(0.128, 0.014, 0.374, 0.003, 2), alu, [0, 0.296, 0]);

    // Narrow-angle pentroof chambers, central plugs and bore shims.
    const pent = [];
    const plugs = [];
    for (const c of bank.cylinders) {
      const roof = new THREE.CylinderGeometry(0.047, 0.039, 0.009, 28, 1, true);
      roof.translate(0, 0.221, c.z);
      pent.push(roof);
      const plug = new THREE.Mesh(zcyl(0.007, 0.062, 12), plugCeramic);
      plug.position.set(0, 0.25, c.z);
      plug.rotation.x = Math.PI / 2; // lay the plug across the chamber toward the centre
      head.add(plug);
      const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.008, 6), bolts);
      hex.position.set(0, 0.28, c.z);
      head.add(hex);
    }
    addMesh(head, merge(pent), chamber, [0, 0, 0]);

    // Head-bolt field along both rails.
    const hb = [];
    for (const x of [-0.06, 0.06]) for (let i = 0; i < 7; i += 1) {
      hb.push({ position: V(x, 0.291, -0.17 + (i / 6) * 0.34), quaternion: Q(0), scale: 1.4 });
    }
    head.add(boltField(hb, bolts));
    head.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

    e.registry.add(`head-${bank.id}`, {
      name: `${bank.id === 'bank1' ? 'Rear' : 'Front'} Cylinder Head`,
      subtitle: 'ALUMINIUM · 24-VALVE DOHC · PENTROOF',
      description:
        'Three-piece aluminium cylinder head: pentroof chamber, central plug, taper squish, narrow included valve angle and a separate camshaft housing. Steel-laminate gasket with bore shims.',
      specs: ['4 valves per cylinder · 24 total', '38 mm intake / 32 mm exhaust heads', '10.8:1 compression', 'Central iridium plug'],
      group: holder,
      explode: [inboardSign(bank) * 0.14, 0.16, bank.side * 0.03],
      shellMaterials: [alu, mach, chamber, plugCeramic, bolts],
      anchor: [0, 0.27, 0],
    });
  }
}

export function buildValvetrain(e) {
  const m = e.mats;
  const alu = m.castAluminum(0xb0b3af);
  const steel = m.forgedSteel(0x878c8f);
  const valveMat = m.chrome(0xaeb3b4);
  const springMat = m.darkSteel(0x767b7e);
  const rockerMat = m.standard(0x9a9e9d, { roughness: 0.4, metalness: 0.86 });
  const lashMat = m.darkSteel(0x4b5052);
  const rollerMat = m.chrome(0xc0c3c1);

  e.vt = { valves: [], rockers: [] };
  for (const bank of BANKS) {
    const holder = new THREE.Group();
    holder.rotation.z = bank.rotZ;
    e.root.add(holder);
    const inb = inboardSign(bank);
    const stemGeo = new THREE.CylinderGeometry(DIM.valveStem / 2, DIM.valveStem / 2, 0.098, 10);
    const headGeoInt = new THREE.CylinderGeometry(DIM.intakeValve / 2, DIM.intakeValve / 2 - 0.002, 0.0035, 24);
    const headGeoExh = new THREE.CylinderGeometry(DIM.exhaustValve / 2, DIM.exhaustValve / 2 - 0.002, 0.0035, 24);
    const springGeo = makeSpringGeometry(0.032, 0.0105, 5);

    for (const c of bank.cylinders) {
      for (const kind of ['intake', 'exhaust']) {
        const data = VALVE_EVENTS[kind];
        const x = (kind === 'intake' ? inb : -inb) * VALVE.seatX;
        for (const dz of [-VALVE.dz, VALVE.dz]) {
          const g = new THREE.Group();
          g.position.set(x, VALVE.seatY, c.z + dz);
          g.rotation.z = (kind === 'intake' ? 1 : -1) * inb * VALVE.halfAngle;
          holder.add(g);
          const stem = new THREE.Mesh(stemGeo, valveMat);
          stem.position.y = 0.049;
          g.add(stem);
          const hv = new THREE.Mesh(kind === 'intake' ? headGeoInt : headGeoExh, valveMat);
          hv.position.y = 0.0015;
          g.add(hv);
          const spring = new THREE.Mesh(springGeo, springMat);
          spring.position.y = 0.019;
          g.add(spring);
          const retainer = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.003, 16), steel);
          retainer.position.y = 0.052;
          g.add(retainer);
          g.traverse((o) => { if (o.isMesh) o.castShadow = true; });

          e.vt.valves.push({
            cyl: c, kind, group: g, base: g.position.clone(), spring,
            maxLift: data.lift,
            localAxis: V(Math.sin(-g.rotation.z), Math.cos(g.rotation.z), 0),
          });

          // Roller rocker + hydraulic lash adjuster pedestal on the cam side.
          const rx = x + (kind === 'intake' ? inb : -inb) * 0.011;
          const rocker = new THREE.Group();
          rocker.position.set(rx, ROCKER.pivotY, c.z + dz);
          holder.add(rocker);
          rocker.add(new THREE.Mesh(roundedBox(0.028, 0.007, 0.013, 0.002, 2), rockerMat));
          const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.011, 16), rollerMat);
          roller.rotation.z = Math.PI / 2;
          roller.position.set((kind === 'intake' ? -inb : inb) * 0.012, 0.008, 0);
          rocker.add(roller);
          const lash = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.034, 14), lashMat);
          lash.position.set((kind === 'intake' ? inb : -inb) * 0.014, -0.019, 0);
          rocker.add(lash);
          e.vt.rockers.push({ cyl: c, group: rocker, kind });
        }
      }
    }
    holder.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    e.registry.add(`valvetrain-${bank.id}`, {
      name: `${bank.id === 'bank1' ? 'Rear' : 'Front'} Valvetrain`,
      subtitle: '24 VALVES · ROLLER ROCKERS · HLA',
      description:
        'Two intake and two exhaust valves per cylinder, each on a needle-bearing roller rocker with a hydraulic lash adjuster. Peak valve lift is 10.9 mm intake / 10.7 mm exhaust; the cam turns at half crank speed.',
      specs: ['38/32 mm valve heads', '10.9/10.7 mm peak lift', '248° / 244° duration', '4 cams · 24 valves'],
      group: holder,
      explode: [inboardSign(bank) * 0.06, 0.22, 0],
      shellMaterials: [alu, steel, valveMat, springMat, rockerMat, lashMat, rollerMat],
      anchor: [0, 0.31, 0],
    });
  }
}

export function buildCams(e) {
  const m = e.mats;
  const steel = m.forgedSteel(0x858a8d);
  const lobeMat = m.darkSteel(0x666b6e);
  const phaserMat = m.forgedSteel(0xa1a5a6);
  const boltMat = m.darkSteel(0x8f9496);
  e.cams = {};

  for (const bank of BANKS) {
    const holder = new THREE.Group();
    holder.rotation.z = bank.rotZ;
    e.root.add(holder);
    const inb = inboardSign(bank);
    for (const kind of ['intake', 'exhaust']) {
      const rotor = new THREE.Group();
      holder.add(rotor);
      rotor.position.set((kind === 'intake' ? inb : -inb) * (kind === 'intake' ? 0.023 : 0.026), CAM.y, 0);
      const shaft = new THREE.Mesh(zcyl(CAM.radius, CAM.length, 24), steel);
      shaft.castShadow = true;
      rotor.add(shaft);

      // Journal collars and three cam lobes, one per cylinder in this bank.
      const collars = [];
      for (const z of [-0.17, -0.058, 0.058, 0.17]) collars.push(xf(zcyl(0.019, 0.012, 20), [0, 0, z]));
      rotor.add(new THREE.Mesh(merge(collars), steel));
      const event = VALVE_EVENTS[kind];
      for (const c of bank.cylinders) {
        const lobe = new THREE.Group();
        lobe.position.z = c.z;
        const camPeakDeg = (FIRE[c.number] + event.open + event.duration / 2) / 2;
        lobe.rotation.z = -camPeakDeg * DEG;
        // Base circle + eccentric nose (the "indent R" flanks are simplified).
        const base = new THREE.Mesh(zcyl(0.021, 0.013, 22), lobeMat);
        const nose = new THREE.Mesh(zcyl(0.0245, 0.012, 22), lobeMat);
        nose.position.y = 0.006;
        lobe.add(base, nose);
        rotor.add(lobe);
      }

      // VVT-i phaser boss at the front cam nose (3-vane intake, 4-vane exhaust).
      const phaser = new THREE.Mesh(zcyl(0.034, 0.014, 28), phaserMat);
      phaser.position.z = -0.194;
      rotor.add(phaser);
      const vanes = [];
      const count = kind === 'intake' ? 3 : 4;
      for (let i = 0; i < count; i += 1) {
        const a = (i / count) * TAU;
        vanes.push(xf(roundedBox(0.011, 0.018, 0.013, 0.002, 2), [Math.cos(a) * 0.021, Math.sin(a) * 0.021, -0.194], a));
      }
      rotor.add(new THREE.Mesh(merge(vanes), phaserMat));
      const camBolt = new THREE.Mesh(zcyl(0.014, 0.016, 20), boltMat);
      camBolt.position.z = -0.203;
      rotor.add(camBolt);

      e.cams[`${bank.id}-${kind}`] = rotor;
      rotor.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    }
    e.registry.add(`cams-${bank.id}`, {
      name: `${bank.id === 'bank1' ? 'Rear' : 'Front'} Camshafts`,
      subtitle: 'DUAL VVT-i · CHAIN DRIVEN · 4 CAMS',
      description:
        'Two hollow cast camshafts per bank turning at exactly half crank speed. Three-vane intake and four-vane exhaust VVT-i phasers give 40° / 35° of crank-angle authority; each cam carries three lift lobes.',
      specs: ['4 cams · 24 lobes', 'Cam ratio 0.5', '3-vane / 4-vane phasers', '40° intake / 35° exhaust authority'],
      group: holder,
      explode: [inboardSign(bank) * 0.05, 0.28, 0],
      shellMaterials: [steel, lobeMat, phaserMat, boltMat],
      anchor: [0, CAM.y, 0],
    });
  }
}

export function buildCovers(e) {
  const m = e.mats;
  const alu = m.castAluminum(0xb9bcb8);
  const ribsMat = m.machinedAluminum(0xc9ccc7);
  const bolts = m.darkSteel(0x82878a);
  const black = m.plastic(0x1d1f20, 0.5);
  const capMat = m.plastic(0x141618, 0.42);

  for (const bank of BANKS) {
    const holder = new THREE.Group();
    holder.rotation.z = bank.rotZ;
    e.root.add(holder);
    const inb = inboardSign(bank);
    addMesh(holder, roundedBox(0.138, 0.052, 0.382, 0.007, 3), alu, [0, 0.341, 0]);
    addMesh(holder, roundedBox(0.144, 0.009, 0.389, 0.003, 2), ribsMat, [0, 0.313, 0]);
    // Six longitudinal ribs on each cover, as in the bare-engine references.
    const ribs = [];
    for (let i = 0; i < 6; i += 1) {
      ribs.push(xf(roundedBox(0.012, 0.012, 0.344, 0.004, 2), [-0.055 + i * 0.022, 0.369, 0]));
    }
    addMesh(holder, merge(ribs), ribsMat, [0, 0, 0]);
    // Coil-on-plug connectors along the inner edge.
    const coils = [];
    for (const c of bank.cylinders) {
      const coil = new THREE.Mesh(roundedBox(0.017, 0.021, 0.026, 0.003, 2), black);
      coil.position.set(inb * 0.066, 0.354, c.z);
      holder.add(coil);
      coils.push(coil);
    }
    // Black oil-filler cap on the rear bank.
    if (bank.id === 'bank1') {
      const neck = new THREE.Mesh(zcyl(0.026, 0.01, 24), alu);
      neck.position.set(-0.034, 0.369, 0.145);
      neck.rotation.x = Math.PI / 2;
      holder.add(neck);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.027, 0.014, 24), capMat);
      cap.position.set(-0.034, 0.378, 0.145);
      holder.add(cap);
      const grip = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.0025, 6, 24), capMat);
      grip.position.copy(cap.position);
      grip.position.y += 0.008;
      holder.add(grip);
    }
    const cb = [];
    for (let i = 0; i < 10; i += 1) {
      const z = -0.178 + (i / 9) * 0.356;
      cb.push({ position: V(-0.06, 0.315, z), quaternion: Q(Math.PI), scale: 1.35 });
      cb.push({ position: V(0.06, 0.315, z), quaternion: Q(Math.PI), scale: 1.35 });
    }
    holder.add(boltField(cb, bolts));
    holder.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    e.registry.add(`cam-cover-${bank.id}`, {
      name: `${bank.id === 'bank1' ? 'Rear' : 'Front'} Cam Cover`,
      subtitle: 'RIBBED CAST ALUMINIUM · COIL-ON-PLUG',
      description:
        'Long ribbed aluminium camshaft cover with integral coil-on-plug connectors, a machined rail and ten perimeter fasteners. The rear cover carries the black oil-filler cap.',
      specs: ['Six longitudinal ribs', 'Six coil-on-plug caps', 'Cast aluminium', '10 perimeter bolts'],
      group: holder,
      explode: [inboardSign(bank) * 0.16, 0.3, 0],
      shellMaterials: [alu, ribsMat, bolts, black, capMat],
      anchor: [0, 0.35, 0],
    });
  }
}

export function buildChains(e) {
  const m = e.mats;
  const holder = new THREE.Group();
  e.root.add(holder);
  const chain = m.darkSteel(0x474c4f);
  const cover = m.castAluminum(0xa7abaa);
  const sprocket = m.darkSteel(0x64696c);
  const bolts = m.darkSteel(0x8a8f91);
  const seam = m.standard(0x24282a, { roughness: 0.7, metalness: 0.4 });

  // Cast timing cover behind the visible chain runs (water pump/oil pump bosses).
  const cs = new THREE.Shape();
  const pts = [[-0.10, -0.085], [0.10, -0.085], [0.155, 0.02], [0.19, 0.235],
    [0.13, 0.335], [-0.13, 0.335], [-0.19, 0.235], [-0.155, 0.02]];
  pts.forEach(([x, y], i) => (i ? cs.lineTo(x, y) : cs.moveTo(x, y)));
  cs.closePath();
  const plate = extrudeCentered(cs, 0.014, 0.003, 2);
  plate.translate(0, 0, -0.226);
  // Thin dark parting line around the cover perimeter.
  const gasket = plate.clone();
  gasket.scale(1.025, 1.025, 0.16);
  gasket.translate(0, 0, -0.0085);
  addMesh(holder, gasket, seam, [0, 0, 0]);
  addMesh(holder, plate, cover, [0, 0, 0]);
  // Radiating casting ribs and bosses break up the otherwise flat front face.
  const faceRibs = [];
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 6) * Math.PI - Math.PI / 2;
    const rib = roundedBox(0.008, 0.09, 0.006, 0.002, 2);
    rib.rotateZ(a - Math.PI / 2);
    rib.translate(Math.cos(a) * 0.115, 0.035 + Math.sin(a) * 0.105, -0.234);
    faceRibs.push(rib);
  }
  faceRibs.push(xf(roundedBox(0.012, 0.22, 0.006, 0.003, 2), [-0.116, 0.105, -0.234]));
  faceRibs.push(xf(roundedBox(0.012, 0.22, 0.006, 0.003, 2), [0.116, 0.105, -0.234]));
  addMesh(holder, merge(faceRibs), cover, [0, 0, 0]);
  // Thermostat neck and cam-position / crank sensors.
  const neck = new THREE.Mesh(zcyl(0.026, 0.022, 24), cover);
  neck.position.set(0.056, 0.086, -0.247);
  holder.add(neck);
  const sensor = new THREE.Mesh(roundedBox(0.014, 0.026, 0.012, 0.002, 2), seam);
  sensor.position.set(-0.086, -0.055, -0.243);
  holder.add(sensor);
  addMesh(holder, xf(zcyl(0.048, 0.012, 32), [0.0, 0.055, -0.238]), cover, [0, 0, 0]); // water pump volute
  addMesh(holder, xf(zcyl(0.031, 0.012, 26), [-0.088, -0.035, -0.238]), cover, [0, 0, 0]); // oil pump boss
  const cb = [];
  for (const [x, y] of [[-0.13, 0.29], [0, 0.32], [0.13, 0.29], [-0.16, 0.09], [0.16, 0.09],
    [-0.095, -0.07], [0.095, -0.07], [-0.17, 0.2], [0.17, 0.2]]) {
    cb.push({ position: V(x, y, -0.244), quaternion: QX(Math.PI / 2), scale: 1.3 });
  }
  holder.add(boltField(cb, bolts));

  // Cam sprocket centres in world XY (bank groups are rotated about Z).
  const centre = {};
  for (const bank of BANKS) {
    const inb = inboardSign(bank);
    for (const kind of ['intake', 'exhaust']) {
      const x = (kind === 'intake' ? inb * 0.023 : -inb * 0.026);
      centre[`${bank.id}-${kind}`] = bankLocal(bank, x, CAM.y, 0);
    }
  }

  // Primary chain: crank -> both intake cam sprockets. One loop, three wheels.
  const primaryCircles = [
    { x: 0, y: 0, r: 0.044 },
    { x: centre['bank1-intake'].x, y: centre['bank1-intake'].y, r: 0.031 },
    { x: centre['bank2-intake'].x, y: centre['bank2-intake'].y, r: 0.031 },
  ];
  addMesh(holder, chainBand(primaryCircles, 0.009, 0.014, -0.246), chain, [0, 0, 0]);
  // Individual chain rollers along the primary loop, so the chain reads as a
  // physical roller chain rather than a thin line.
  const rollers = circlesHull(primaryCircles, 22).filter((_, i) => i % 2 === 0);
  const rollerMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.0028, 0.0028, 0.015, 6).rotateX(Math.PI / 2),
    m.forgedSteel(0x8f9496), rollers.length,
  );
  const mtx = new THREE.Matrix4();
  rollers.forEach((p, i) => {
    mtx.makeTranslation(p.x, p.y, -0.253);
    rollerMesh.setMatrixAt(i, mtx);
  });
  rollerMesh.instanceMatrix.needsUpdate = true;
  holder.add(rollerMesh);

  // Two short secondary chains: intake -> exhaust on each bank.
  for (const bank of BANKS) {
    const a = centre[`${bank.id}-intake`]; const b = centre[`${bank.id}-exhaust`];
    const loops = [
      { x: a.x, y: a.y, r: 0.029 }, { x: b.x, y: b.y, r: 0.026 },
    ];
    addMesh(holder, chainBand(loops, 0.007, 0.012, bank.side * 0.004 - 0.246), chain, [0, 0, 0]);
    // Chain tensioner / slipper pocket.
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const slipper = new THREE.Mesh(roundedBox(0.01, 0.032, 0.011, 0.003, 2), m.plastic(0x242729, 0.6));
    slipper.position.set(mid.x + bank.side * 0.031, mid.y - 0.005, -0.246);
    slipper.rotation.z = bank.rotZ;
    holder.add(slipper);
  }

  // Sprockets and a primary tensioner on the visible face.
  for (const [key, r] of [['bank1-intake', 0.03], ['bank2-intake', 0.03]]) {
    const c = centre[key];
    const sp = new THREE.Mesh(gearGeometry(r, 0.008, 30, 0.003), sprocket);
    sp.position.set(c.x, c.y, -0.254);
    holder.add(sp);
  }
  const crankSprocket = new THREE.Mesh(gearGeometry(0.043, 0.009, 38, 0.0035), sprocket);
  crankSprocket.position.z = -0.254;
  holder.add(crankSprocket);
  const tensioner = new THREE.Mesh(gearGeometry(0.019, 0.008, 18, 0.003), sprocket);
  tensioner.position.set(0.085, 0.14, -0.254);
  holder.add(tensioner);

  holder.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  e.registry.add('chain-drive', {
    name: 'Timing Chains & Covers',
    subtitle: '1 PRIMARY + 2 SECONDARY · 9.525 mm PITCH',
    description:
      'Roller-chain cam drive, not a cambelt: one primary chain from the crank to both intake cams and a short secondary chain per bank driving each exhaust cam. Three tensioners, oil-jet lubrication and a cast timing cover with water/oil pump bosses.',
    specs: ['9.525 mm roller-chain pitch', '1 primary + 2 secondary loops', '3 chain tensioners', 'Dual VVT-i phasers'],
    group: holder,
    explode: [0, 0, -0.26],
    shellMaterials: [cover, bolts, seam],
    anchor: [0, 0.12, -0.24],
  });
}

export function poseTop(e, a) {
  const camA = a * 0.5;
  for (const key of Object.keys(e.cams)) e.cams[key].rotation.z = camA;
  for (const v of e.vt.valves) {
    const st = valveState(v.cyl, a);
    const lift = st[v.kind];
    v.group.position.copy(v.base);
    v.group.position.y -= lift;
    v.spring.scale.y = Math.max(0.35, 1 - lift / 0.045);
    // Roller rocker tilts proportional to valve lift.
    const rocker = e.vt.rockers.find((r) => r.cyl === v.cyl && r.kind === v.kind && Math.abs(r.group.position.z - v.group.position.z) < 0.001);
    if (rocker) rocker.group.rotation.z = -lift * 9 * Math.sign(v.group.position.x || 1);
  }
}
