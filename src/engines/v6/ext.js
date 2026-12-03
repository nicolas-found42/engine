/** 2GR-FE externals: plastic plenum + six runners, headers/cats, FEAD, hoses. */
import * as THREE from 'three';
import {
  addMesh, roundedBox, extrudeCentered, boltField, ringGeometry, gearGeometry,
  makeHose, pipeGeometry,
} from '../../kit/geometry.js';
import { makeLabelTexture } from '../../kit/materials.js';
import { DIM, BANKS, CYLINDERS, DEG, TAU } from './config.js';
import { chainBand } from './top.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const QZ = (a) => new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a);
const QX = (a) => new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), a);
function zcyl(r, len, seg = 24) {
  const g = new THREE.CylinderGeometry(r, r, len, seg, 1);
  g.rotateX(Math.PI / 2);
  return g;
}
function bankLocal(bank, x, y, z) {
  const c = Math.cos(bank.rotZ); const s = Math.sin(bank.rotZ);
  return V(x * c - y * s, x * s + y * c, z);
}
const inboardSign = (b) => (b.side === 1 ? -1 : 1);

/** Applied "V6 DUAL VVT-i" graphic on the silver appearance cover fascia. */
function badgeTexture(materials) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 384;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#b7bdbe';
  ctx.fillRect(0, 0, 1024, 384);
  const grad = ctx.createLinearGradient(0, 0, 0, 384);
  grad.addColorStop(0, 'rgba(255,255,255,0.28)');
  grad.addColorStop(1, 'rgba(40,45,48,0.16)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 384);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.font = '700 158px "Helvetica Neue", Arial, sans-serif';
  ctx.fillStyle = '#22262a';
  ctx.fillText('V6', 232, 150);
  ctx.font = '700 96px "Helvetica Neue", Arial, sans-serif';
  ctx.fillStyle = '#c4102d';
  ctx.fillText('DUAL VVT-i', 660, 150);
  // Toyota-like oval medallion, purely geometric (no trademark artwork).
  ctx.strokeStyle = '#d9dcdb';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.ellipse(512, 288, 92, 45, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#b4142c';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(512, 288, 79, 34, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#b4142c';
  ctx.font = '600 30px Arial';
  ctx.fillText('TOYOTA', 512, 289);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = materials.anisotropy;
  return tex;
}

export function buildIntake(e) {
  const m = e.mats;
  const holder = new THREE.Group();
  e.root.add(holder);
  const plastic = m.plastic(0x202426, 0.66);
  const runnerMat = m.plastic(0x25292b, 0.58);
  const silver = m.plastic(0xa7acaf, 0.46);
  const ribMat = m.plastic(0xb9bdbe, 0.42);
  const bolts = m.darkSteel(0x898f91);
  const flange = m.machinedAluminum(0xb9bcb8);

  // Central plenum chamber in the valley, with the throttle at the front end.
  addMesh(holder, roundedBox(0.168, 0.084, 0.352, 0.014, 4), plastic, [0, 0.28, 0]);
  addMesh(holder, roundedBox(0.152, 0.006, 0.34, 0.002, 2), runnerMat, [0, 0.323, 0]);
  const throttle = new THREE.Mesh(zcyl(0.041, 0.032, 32), flange);
  throttle.position.set(0.0, 0.28, -0.2);
  holder.add(throttle);
  const tbBolts = [];
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * TAU + Math.PI / 4;
    tbBolts.push({ position: V(Math.cos(a) * 0.032, 0.28 + Math.sin(a) * 0.032, -0.217), quaternion: QX(Math.PI / 2), scale: 1.3 });
  }
  holder.add(boltField(tbBolts, bolts));

  // Six separate curved runners sweeping down into the siamese head ports.
  for (const bank of BANKS) {
    const inb = inboardSign(bank);
    for (const c of bank.cylinders) {
      const port = bankLocal(bank, inb * 0.079, 0.238, c.z);
      const start = V(inb * 0.076, 0.298, c.z + 0.006);
      const mid = V(inb * 0.121, 0.342, c.z + 0.014);
      const end = port.clone().addScaledVector(V(Math.cos(bank.rotZ), Math.sin(bank.rotZ), 0), 0.014);
      const tube = new THREE.Mesh(pipeGeometry([start, mid, end], 0.0185, 12, 42), runnerMat);
      tube.castShadow = true;
      holder.add(tube);
      // Bolted rectangular flange at the head port.
      const fl = new THREE.Mesh(roundedBox(0.012, 0.043, 0.055, 0.002, 2), flange);
      fl.position.copy(end).addScaledVector(V(Math.cos(bank.rotZ), Math.sin(bank.rotZ), 0), 0.002);
      fl.rotation.z = bank.rotZ;
      holder.add(fl);
      const fb = [];
      for (const dz of [-0.02, 0.02]) {
        fb.push({
          position: fl.position.clone().add(V(-Math.sin(bank.rotZ) * 0.004, Math.cos(bank.rotZ) * 0.004, dz)),
          quaternion: QZ(bank.rotZ), scale: 1.15,
        });
      }
      holder.add(boltField(fb, bolts));
    }
  }

  // Dressed look: six-rib silver "V6 DUAL VVT-i" appearance cover over the plenum.
  addMesh(holder, roundedBox(0.152, 0.038, 0.36, 0.01, 4), silver, [0, 0.334, 0.006]);
  const ribs = [];
  for (let i = 0; i < 6; i += 1) {
    ribs.push(roundedBox(0.013, 0.008, 0.298, 0.003, 2).translate(-0.057 + i * 0.0228, 0.355, 0.014));
  }
  addMesh(holder, mergeGeos(ribs), ribMat, [0, 0, 0]);
  const fascia = new THREE.Mesh(
    new THREE.PlaneGeometry(0.138, 0.033),
    new THREE.MeshStandardMaterial({ map: badgeTexture(m), roughness: 0.5, metalness: 0.05 }),
  );
  fascia.position.set(0, 0.335, -0.177);
  fascia.rotation.y = Math.PI; // face the front (-Z) camera
  holder.add(fascia);
  // Small cast spec plate, using the shared label helper like the other engines.
  const plateMat = new THREE.MeshStandardMaterial({
    map: makeLabelTexture(['2GR-FE', '3,456 cc · 60° V6', 'DUAL VVT-i'], {
      bg: '#c5c8c4', fg: '#1c2022', accent: '#b4142c', stripe: true,
    }),
    roughness: 0.55, metalness: 0.1,
  });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.076, 0.038), plateMat);
  plate.position.set(0.102, 0.352, 0.02);
  plate.rotation.y = Math.PI / 2;
  holder.add(plate);
  // Oil-filler neck peeking out at the cover's left shoulder.
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.023, 0.011, 20), m.plastic(0x161819, 0.5));
  cap.position.set(-0.112, 0.369, -0.08);
  holder.add(cap);
  holder.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  e.registry.add('intake', {
    name: 'Plenum & Six Runners',
    subtitle: 'PLASTIC CHAMBER · ACIS · 6 PORTS',
    description:
      'Moulded plastic intake chamber in the 60° valley feeding six curved runners into siamese upright head ports. ACIS two-stage control valve sits in the plenum bulkhead; the satin six-rib cover carries the V6 DUAL VVT-i badge.',
    specs: ['3,456 cc displacement', 'Six individual curved runners', 'ACIS two-stage intake', 'Six-rib silver appearance cover'],
    group: holder,
    explode: [0, 0.26, 0],
    shellMaterials: [plastic, runnerMat, silver, ribMat, flange, bolts],
    anchor: [0, 0.33, 0],
  });
}

function catShield(m) {
  const s = new THREE.Shape();
  const p = [[-0.062, -0.045], [0.062, -0.045], [0.074, 0.04], [0.045, 0.058],
    [-0.045, 0.058], [-0.074, 0.04]];
  p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return extrudeCentered(s, 0.14, 0.003, 2);
}

export function buildExhaust(e) {
  const m = e.mats;
  const stainless = m.stainless(0xbdbab2);
  const heat = m.stainless(0xb2a89b);
  const shield = m.stainless(0xbcc0bc);
  const bolts = m.darkSteel(0x8c9193);

  for (const bank of BANKS) {
    const holder = new THREE.Group();
    e.root.add(holder);
    const outb = -inboardSign(bank);
    const primaries = [];
    for (const c of bank.cylinders) {
      const port = bankLocal(bank, outb * 0.081, 0.243, c.z);
      const p1 = port.clone().addScaledVector(V(Math.cos(bank.rotZ), Math.sin(bank.rotZ), 0), 0.012);
      const p2 = V(bank.side * 0.195, 0.148, c.z + 0.004);
      const p3 = V(bank.side * 0.266, 0.055, 0.082 + (c.index - 1) * 0.011);
      primaries.push(pipeGeometry([p1, p2, p3], 0.0105, 12, 44));
      const fl = new THREE.Mesh(roundedBox(0.013, 0.044, 0.053, 0.002, 2), stainless);
      fl.position.copy(port);
      fl.rotation.z = bank.rotZ;
      holder.add(fl);
      holder.add(boltField([-0.019, 0.019].map((dz) => ({
        position: port.clone().add(V(-Math.sin(bank.rotZ) * 0.004, Math.cos(bank.rotZ) * 0.004, dz)),
        quaternion: QZ(bank.rotZ), scale: 1.1,
      })), bolts));
    }
    addMesh(holder, mergeGeos(primaries), heat, [0, 0, 0]);

    // 3-into-1 collector and close-coupled catalyst in a stamped heat shield.
    const collector = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.019, 0.06, 20), heat);
    collector.position.set(bank.side * 0.282, 0.018, 0.082);
    collector.rotation.z = bank.side * -0.42;
    holder.add(collector);
    const cat = new THREE.Mesh(zcyl(0.049, 0.118, 32), shield);
    cat.position.set(bank.side * 0.299, -0.04, 0.14);
    holder.add(cat);
    const catShieldMesh = new THREE.Mesh(catShield(m), shield);
    catShieldMesh.position.copy(cat.position);
    holder.add(catShieldMesh);
    const outlet = new THREE.Mesh(zcyl(0.036, 0.012, 28), stainless);
    outlet.position.set(bank.side * 0.299, -0.05, 0.204);
    holder.add(outlet);
    holder.add(boltField([-0.024, 0.024].map((dx) => ({
      position: outlet.position.clone().add(V(dx, 0, 0.008)), quaternion: QX(Math.PI / 2), scale: 1.2,
    })), bolts));
    holder.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

    e.registry.add(`headers-${bank.id}`, {
      name: `${bank.id === 'bank1' ? 'Rear' : 'Front'} Header & Catalyst`,
      subtitle: 'STAINLESS 3-INTO-1 · CLOSE-COUPLED TWC',
      description:
        'Three stainless primaries per bank sweeping low and outboard into a 3-into-1 collector with a close-coupled three-way catalytic converter inside a stamped, embossed heat shield.',
      specs: ['3 primary pipes per bank', 'Heat-tinted stainless collector', 'Close-coupled TWC', 'Stamped heat shield'],
      group: holder,
      explode: [bank.side * 0.24, -0.12, 0],
      shellMaterials: [shield, bolts],
      anchor: [bank.side * 0.28, 0.0, 0.13],
    });
  }
}

export function buildFront(e) {
  const m = e.mats;
  const holder = new THREE.Group();
  e.root.add(holder);
  const steel = m.forgedSteel(0x74797d);
  const dark = m.standard(0x414649, { roughness: 0.46, metalness: 0.68 });
  const rubber = m.rubber(0x151719);
  const alu = m.castAluminum(0xa9ada9);
  const bolts = m.darkSteel(0x8b9092);
  e.pulleys = [];

  // Crank damper on the snout, three grooves, centre bolt and timing dot.
  const damper = new THREE.Mesh(zcyl(0.075, 0.036, 48), dark);
  damper.position.z = -0.3;
  holder.add(damper);
  const damperFace = new THREE.Mesh(zcyl(0.059, 0.005, 40), steel);
  damperFace.position.z = -0.321;
  holder.add(damperFace);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.018, 6), m.chrome(0xc7cbc9));
  hub.rotation.x = Math.PI / 2;
  hub.position.z = -0.328;
  holder.add(hub);
  const grooves = [];
  for (const z of [-0.286, -0.3, -0.314]) {
    grooves.push(new THREE.TorusGeometry(0.074, 0.0026, 6, 48).translate(0, 0, z));
  }
  addMesh(holder, mergeGeos(grooves), rubber, [0, 0, 0]);
  holder.add(boltField([...Array(6)].map((_, i) => {
    const a = (i / 6) * TAU;
    return { position: V(Math.cos(a) * 0.043, Math.sin(a) * 0.043, -0.324), quaternion: QX(Math.PI / 2), scale: 1.1 };
  }), bolts));

  // Accessory positions around the crank, all in a single front plane.
  const acc = [
    { id: 'alternator', x: 0.163, y: 0.137, r: 0.046, kind: 'alt' },
    { id: 'ac', x: -0.166, y: 0.042, r: 0.053, kind: 'ac' },
    { id: 'water', x: 0.035, y: 0.253, r: 0.03, kind: 'water' },
    { id: 'idler', x: -0.084, y: 0.213, r: 0.026, kind: 'idler' },
    { id: 'tensioner', x: -0.159, y: 0.172, r: 0.025, kind: 'tensioner' },
  ];
  for (const a of acc) {
    const g = new THREE.Group();
    g.position.set(a.x, a.y, -0.283);
    holder.add(g);
    const pulley = new THREE.Mesh(zcyl(a.r, 0.014, 32), a.kind === 'idler' || a.kind === 'tensioner' ? steel : dark);
    pulley.castShadow = true;
    g.add(pulley);
    const lip = new THREE.Mesh(ringGeometry(a.r + 0.003, a.r - 0.002, 0.003, 0.0005), steel);
    lip.position.z = -0.009;
    g.add(lip);
    const faceRing = new THREE.Mesh(ringGeometry(a.r * 0.76, a.r * 0.52, 0.002, 0.0005), steel);
    faceRing.position.z = -0.010;
    g.add(faceRing);
    const boss = new THREE.Mesh(zcyl(0.008, 0.02, 16), m.chrome(0xb5b9b8));
    boss.position.z = -0.012;
    g.add(boss);

    // Cast housings behind their pulleys, bolted to the front cover.
    if (a.kind === 'alt') {
      const body = new THREE.Mesh(zcyl(0.055, 0.085, 28), alu);
      body.position.z = 0.05;
      g.add(body);
      const end = new THREE.Mesh(zcyl(0.05, 0.008, 28), steel);
      end.position.z = 0.095;
      g.add(end);
    } else if (a.kind === 'ac') {
      const body = new THREE.Mesh(roundedBox(0.104, 0.105, 0.09, 0.012, 3), m.plastic(0x1b1e20, 0.55));
      body.position.z = 0.046;
      g.add(body);
      const band = new THREE.Mesh(roundedBox(0.108, 0.018, 0.092, 0.005, 2), alu);
      band.position.z = 0.046;
      g.add(band);
    } else if (a.kind === 'water') {
      const pump = new THREE.Mesh(zcyl(0.048, 0.035, 28), alu);
      pump.position.z = 0.026;
      g.add(pump);
    } else if (a.kind === 'tensioner') {
      const arm = new THREE.Mesh(roundedBox(0.072, 0.013, 0.01, 0.004, 2), steel);
      arm.position.set(0.03, -0.012, 0.016);
      arm.rotation.z = -0.3;
      g.add(arm);
    }
    e.pulleys.push({ group: g, ratio: a.kind === 'alt' ? 2.4 : a.kind === 'ac' ? 1.3 : 1 });
  }

  // Continuous serpentine belt linking crank, alternator, A/C and idlers.
  const beltCircles = [
    { x: 0, y: 0, r: 0.074 },
    { x: 0.163, y: 0.137, r: 0.046 },
    { x: 0.035, y: 0.253, r: 0.03 },
    { x: -0.084, y: 0.213, r: 0.026 },
    { x: -0.159, y: 0.172, r: 0.025 },
    { x: -0.166, y: 0.042, r: 0.053 },
  ];
  addMesh(holder, chainBand(beltCircles, 0.0085, 0.018, -0.295), rubber, [0, 0, 0]);

  holder.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  e.registry.add('front-drive', {
    name: 'Serpentine Accessory Drive',
    subtitle: '6-RIB BELT · 5 PULLEYS · ALTERNATOR / A/C',
    description:
      'Front-only serpentine belt driving the alternator, A/C compressor, water pump, idler and spring tensioner from the crank damper. The cam timing is driven by chains behind this cover, not by this belt.',
    specs: ['6-rib serpentine belt', 'Ø 150 mm crank damper', '100/150 A alternator', 'Auto tensioner + idler'],
    group: holder,
    explode: [0, 0, -0.3],
    shellMaterials: [alu, bolts, steel],
    anchor: [0, 0.12, -0.3],
  });
}

export function buildPlumbing(e) {
  const m = e.mats;
  const holder = new THREE.Group();
  e.root.add(holder);
  const rubber = m.rubber(0x17191a);
  const clamp = m.chrome(0xa9adac);

  // Corrugated intake hose off the throttle body, arcing outboard.
  const hose = makeHose([
    V(0, 0.285, -0.216), V(0.035, 0.29, -0.245), V(0.105, 0.27, -0.238),
    V(0.155, 0.2, -0.19), V(0.17, 0.115, -0.13),
  ], 0.026, rubber);
  holder.add(hose);
  const corr = [];
  for (let i = 0; i < 8; i += 1) {
    const t = i / 7;
    const x = 0.035 + t * 0.12;
    corr.push(new THREE.TorusGeometry(0.0265, 0.0018, 6, 20).translate(x, 0.29 - t * 0.09, -0.244 + t * 0.11));
  }
  // Simple parallel ring details on the straight part of the intake duct.
  addMesh(holder, mergeGeos(corr), rubber, [0, 0, 0]);
  for (const p of [V(0.035, 0.29, -0.245), V(0.15, 0.215, -0.19)]) {
    const c = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.0022, 6, 24), clamp);
    c.position.copy(p);
    c.quaternion.setFromUnitVectors(V(0, 0, 1), V(0.5, -0.3, -0.8).normalize());
    holder.add(c);
  }
  // Breather from the rear cam cover to the plenum, small coolant bypass.
  holder.add(makeHose([
    V(0.142, 0.345, 0.075), V(0.155, 0.337, 0.02), V(0.135, 0.314, -0.055),
    V(0.086, 0.302, -0.105),
  ], 0.008, rubber));
  holder.add(makeHose([
    V(-0.09, 0.19, -0.245), V(-0.125, 0.2, -0.22), V(-0.14, 0.23, -0.16),
    V(-0.13, 0.27, -0.11),
  ], 0.009, rubber));
  // Dipstick tube and yellow loop on the front of the block.
  const dip = makeHose([
    V(0.1, -0.01, -0.16), V(0.11, 0.09, -0.172), V(0.108, 0.2, -0.165),
  ], 0.0045, clamp);
  holder.add(dip);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.003, 8, 20), m.plastic(0xd9a42a, 0.5));
  loop.position.set(0.108, 0.213, -0.165);
  loop.rotation.x = Math.PI / 2;
  holder.add(loop);
  holder.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  e.registry.add('plumbing', {
    name: 'Hoses & Breathers',
    subtitle: 'INTAKE DUCT · PCV · COOLANT BYPASS',
    description:
      'Moulded ribbed intake duct with band clamps, a PCV breather from the rear cam cover into the plenum, a coolant bypass around the timing cover, and the dipstick tube with its yellow pull ring.',
    specs: ['Ribbed intake duct', 'Two stainless clamps', 'PCV breather hose', 'Coolant bypass loop'],
    group: holder,
    explode: [0.16, 0.08, -0.1],
    shellMaterials: [rubber, clamp],
    anchor: [0.12, 0.25, -0.18],
  });
}

// Local merge of position/normal/uv-only geometries.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
function mergeGeos(list) {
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
