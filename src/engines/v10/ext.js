import * as THREE from 'three';
import {
  addMesh, roundedBox, extrudeCentered, ringGeometry, boltField, gearGeometry,
  makeHose, pipeGeometry,
} from '../../kit/geometry.js';
import { makeLabelTexture } from '../../kit/materials.js';
import { DIM, BANKS, CYLINDER_BY_BANK, DEG, TAU, bankPoint } from './config.js';
import { V, xf, merge, zCyl, latheZ, beltFromPoints, basisQuat } from './util.js';

const UP = V(0, 1, 0);
const QFRONT = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2);
const QBACK = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2);

function orient(geo, point, dir) {
  const g = geo.clone();
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize()));
  g.translate(point.x, point.y, point.z);
  return g;
}

/** Coarse pebbled finish, as observed on the S85 intake covers [U: material unverified]. */
function compositeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#7e8285';
  ctx.fillRect(0, 0, 256, 256);
  let seed = 17;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 9000; i += 1) {
    const v = 70 + Math.floor(rnd() * 70);
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 4},${0.18 + rnd() * 0.35})`;
    const r = 0.6 + rnd() * 1.8;
    ctx.fillRect(rnd() * 256, rnd() * 256, r, r);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildIntake(e) {
  const m = e.mats;

  // ---- Ten individual throttle bodies + velocity stacks [P] --------------
  const itbGroup = new THREE.Group();
  e.root.add(itbGroup);
  const alu = m.castAluminum(0xb6bab8);
  const machined = m.machinedAluminum(0xc9cbc6);
  const dark = m.standard(0x1c1f21, { roughness: 0.6, metalness: 0.12, envMapIntensity: 0.45 });
  const rubber = m.rubber(0x161819);
  const boltMat = m.darkSteel(0x989c9a);
  const brass = m.standard(0xb28a4a, { roughness: 0.36, metalness: 0.95, envMapIntensity: 1.1 });
  const itbShell = [alu, machined, dark, rubber, boltMat, brass];

  for (const bank of BANKS) {
    for (const cyl of CYLINDER_BY_BANK[bank.id]) {
      const base = bankPoint(bank.side, bank.inboardSign * 0.11, 0.288, cyl.z);
      const axis = V(bank.side * 0.36, 0.933, 0).normalize();

      // Cast throttle housing, machined bore and butterfly on its cross-shaft.
      const body = orient(zCyl(DIM.itbBore / 2 + 0.008, DIM.itbBore / 2 + 0.008, 0.072, 28), base.clone().addScaledVector(axis, 0.036), axis);
      addMesh(itbGroup, body, alu, [0, 0, 0]);
      addMesh(itbGroup, orient(ringGeometry(0.039, 0.029, 0.009), base, axis), machined, [0, 0, 0]);
      addMesh(itbGroup, orient(zCyl(0.028, 0.028, 0.0025, 28), base.clone().addScaledVector(axis, 0.044), axis), dark, [0, 0, 0]);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.078, 10), boltMat);
      shaft.rotation.x = Math.PI / 2; // across the bore, along Z
      shaft.position.copy(base).addScaledVector(axis, 0.044);
      itbGroup.add(shaft);
      const lever = new THREE.Mesh(roundedBox(0.006, 0.022, 0.004, 0.001, 1), machined);
      lever.position.copy(base).addScaledVector(axis, 0.044).add(V(0, 0, 0.041));
      itbGroup.add(lever);

      // Flared black bellmouth, hollow (DoubleSide) with a machined lip [P].
      const profile = [
        [0.023, 0], [0.023, 0.05], [0.028, 0.082], [DIM.trumpetLipRadius, 0.098],
        [0.0335, 0.099], [0.0255, 0.076], [0.021, 0.04], [0.021, 0],
      ];
      const bell = new THREE.Mesh(latheZ(profile, 36), dark);
      bell.material.side = THREE.DoubleSide;
      const mouthBase = base.clone().addScaledVector(axis, 0.08);
      bell.quaternion.setFromUnitVectors(V(0, 0, 1), axis); // latheZ profile revolves about Z
      bell.position.copy(mouthBase);
      bell.castShadow = true;
      itbGroup.add(bell);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(DIM.trumpetLipRadius, 0.0025, 8, 36), m.standard(0x51575a, {
        roughness: 0.35, metalness: 0.8, envMapIntensity: 1,
      }));
      lip.quaternion.setFromUnitVectors(V(0, 0, 1), axis);
      lip.position.copy(mouthBase).addScaledVector(axis, 0.099);
      itbGroup.add(lip);

      const throat = new THREE.Mesh(zCyl(0.0215, 0.0215, 0.002, 24), dark);
      throat.quaternion.setFromUnitVectors(V(0, 0, 1), axis);
      throat.position.copy(mouthBase).addScaledVector(axis, 0.014);
      itbGroup.add(throat);

      // Short ribbed boot from stack mouth up to the bank plenum.
      const mouth = mouthBase.clone().addScaledVector(axis, 0.10);
      const plenumPort = V(bank.side * 0.118, 0.482, cyl.z);
      const boot = makeHose([mouth, mouth.clone().lerp(plenumPort, 0.5).add(V(0, 0.014, 0)), plenumPort], 0.031, rubber);
      itbGroup.add(boot);
      for (const t of [0.25, 0.5, 0.75]) {
        const p = mouth.clone().lerp(plenumPort, t);
        const rib = new THREE.Mesh(new THREE.TorusGeometry(0.0325, 0.0032, 6, 28), rubber);
        rib.position.copy(p);
        rib.lookAt(p.clone().add(V(0, 1, 0)));
        itbGroup.add(rib);
      }
      const bolts = [];
      for (const off of [-0.034, 0.034]) {
        bolts.push({
          position: base.clone().addScaledVector(axis, 0.004).add(V(0, 0, off)),
          quaternion: new THREE.Quaternion().setFromUnitVectors(UP, axis),
          scale: 0.9,
        });
      }
      itbGroup.add(boltField(bolts, boltMat));
    }

    // Port fuel rail and five injectors [P] between the throttles and the head.
    const fuelRail = new THREE.Mesh(zCyl(0.008, 0.008, 0.46, 16), machined);
    fuelRail.position.set(bank.side * 0.146, 0.392, 0);
    itbGroup.add(fuelRail);
    for (const cyl of CYLINDER_BY_BANK[bank.id]) {
      const inj = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.042, 12), m.plastic(0x262a2c, 0.45));
      inj.position.set(bank.side * 0.139, 0.368, cyl.z);
      inj.rotation.z = bank.side * 0.22;
      itbGroup.add(inj);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.01, 12), m.plastic(0x2f3538, 0.45));
      cap.position.set(bank.side * 0.145, 0.401, cyl.z);
      itbGroup.add(cap);
    }

    // Slim electronically actuated linkage rail [P] with five short arms.
    const railY = 0.338;
    const rail = new THREE.Mesh(zCyl(0.0045, 0.0045, 0.46, 14), machined);
    rail.position.set(bank.side * 0.155, railY, 0);
    itbGroup.add(rail);
    for (const cyl of CYLINDER_BY_BANK[bank.id]) {
      const a = V(bank.side * 0.155, railY, cyl.z);
      const b = V(bank.side * 0.119, 0.322, cyl.z + 0.041);
      itbGroup.add(makeHose([a, a.clone().lerp(b, 0.5), b], 0.003, machined));
      const pivot = new THREE.Mesh(new THREE.SphereGeometry(0.006, 12, 8), brass);
      pivot.position.copy(a);
      itbGroup.add(pivot);
    }
    const actuator = new THREE.Mesh(roundedBox(0.038, 0.036, 0.052, 0.006, 2), dark);
    actuator.position.set(bank.side * 0.155, railY, -0.248);
    itbGroup.add(actuator);
    const actuatorPlate = new THREE.Mesh(roundedBox(0.027, 0.004, 0.033, 0.001, 1), brass);
    actuatorPlate.position.set(bank.side * 0.155, railY + 0.02, -0.248);
    itbGroup.add(actuatorPlate);
  }
  e.registry.add('itbs', {
    name: 'Ten Individual Throttle Bodies',
    subtitle: 'ELECTRONIC · ONE PER CYLINDER',
    description:
      'Ten individual electronically actuated throttle bodies [P] — five per bank — each with a butterfly, cross-shaft, flared velocity stack and a short rubber boot to its plenum. Two slim linkage rails carry the actuator motion.',
    specs: ['10 throttles · 2 actuators', '58 mm throttle bore [A]', 'Flared velocity stacks', 'Per-bank linkage rail'],
    group: itbGroup,
    explode: [0, 0.26, 0],
    shellMaterials: itbShell,
    anchor: [0, 0.4, 0],
  });

  // ---- Two separate textured black plenums [P] ----------------------------
  const plenumGroup = new THREE.Group();
  e.root.add(plenumGroup);
  const tex = compositeTexture();
  const shell = m.standard(0x14171a, { roughness: 0.78, metalness: 0.02, map: tex, envMapIntensity: 0.25 });
  const trim = m.standard(0x222629, { roughness: 0.5, metalness: 0.08, envMapIntensity: 0.7 });
  const clampMat = m.chrome(0xa8abaa);
  const shellMats = [shell, trim, clampMat];
  for (const bank of BANKS) {
    const s = bank.side;
    const body = new THREE.Mesh(roundedBox(0.096, 0.064, 0.5, 0.02, 5), shell);
    body.position.set(s * 0.055, 0.5, 0.004);
    body.castShadow = true;
    plenumGroup.add(body);
    for (const z of [-0.224, -0.112, 0, 0.112, 0.224]) {
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.063, 24, 14), shell);
      lobe.scale.set(0.7, 0.52, 0.78);
      lobe.position.set(s * 0.055, 0.512, z);
      lobe.castShadow = true;
      plenumGroup.add(lobe);
    }
    const rail = new THREE.Mesh(roundedBox(0.102, 0.012, 0.49, 0.005, 2), trim);
    rail.position.set(s * 0.055, 0.534, 0.004);
    plenumGroup.add(rail);
    const bolts = [];
    for (const x of [-0.033, 0.033]) {
      for (const z of [-0.216, -0.108, 0, 0.108, 0.216]) {
        bolts.push({ position: V(s * 0.055 + x, 0.54, z), scale: 0.85 });
      }
    }
    plenumGroup.add(boltField(bolts, clampMat));

    // Cast stubs tying each plenum shell to the cam carrier (no floating cover).
    for (const z of [-0.19, 0.19]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.13, 14), m.castAluminum(0x9ea2a1));
      post.position.set(s * 0.075, 0.437, z);
      post.rotation.z = -s * 0.1;
      plenumGroup.add(post);
      const shoe = new THREE.Mesh(roundedBox(0.04, 0.008, 0.026, 0.002, 2), m.castAluminum(0x9ea2a1));
      shoe.position.set(s * 0.085, 0.4, z);
      plenumGroup.add(shoe);
    }

    // Corrugated outer intake duct with clamps [P].
    const duct = [
      V(s * 0.053, 0.502, -0.246), V(s * 0.14, 0.485, -0.31),
      V(s * 0.23, 0.455, -0.35), V(s * 0.278, 0.415, -0.36),
    ];
    plenumGroup.add(makeHose(duct, 0.026, trim));
    for (let i = 0; i < 5; i += 1) {
      const t = (i + 0.5) / 5.5;
      const p = duct[0].clone().lerp(duct[1], Math.min(1, t * 2));
      if (t > 0.5) p.copy(duct[1]).lerp(duct[2], (t - 0.5) * 2);
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.0275, 0.0026, 6, 28), trim);
      rib.position.copy(p);
      rib.lookAt(p.clone().add(V(0, 0, 1)));
      plenumGroup.add(rib);
    }
    for (const p of [duct[0], duct[3]]) {
      const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.0275, 0.0034, 8, 30), clampMat);
      clamp.position.copy(p);
      clamp.lookAt(p.clone().add(V(0, 0, 1)));
      plenumGroup.add(clamp);
    }

    // Badges: ///M on one cover, V10 script on the other [P].
    const label = makeLabelTexture([s === 1 ? '///M' : 'V10'], {
      width: 512, height: 192, bg: '#1a1c1e', fg: '#dedbd1', accent: s === 1 ? '#4f8fc2' : '#b9b7ae',
      stripe: false, align: 'center',
    });
    const badgeMat = m.standard(0xffffff, { roughness: 0.4, metalness: 0.18, map: label, envMapIntensity: 0.7 });
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.078, 0.03), badgeMat);
    badge.rotation.x = -Math.PI / 2;
    badge.position.set(s * 0.055, 0.541, 0.005);
    plenumGroup.add(badge);
    shellMats.push(badgeMat);
  }
  e.registry.add('plenums', {
    name: 'Twin Intake Plenums',
    subtitle: 'TWO BANKS · FIVE LOBES EACH',
    description:
      'Two separate sculpted intake plenums, one per five-cylinder bank, with a coarse textured composite finish [U: exact material unverified], five lobes each, ribbed outer ducts and the ///M and V10 badges.',
    specs: ['2 × 5-lobe plenums', 'Textured composite shell', 'Ribbed intake ducts', 'M / V10 badges'],
    group: plenumGroup,
    explode: [0, 0.42, 0],
    shellMaterials: shellMats,
    anchor: [0, 0.56, 0],
  });
}

export function buildExhaust(e) {
  const m = e.mats;
  const brass = m.standard(0xb08a4e, { roughness: 0.36, metalness: 0.95, envMapIntensity: 1.1 });
  for (const bank of BANKS) {
    const group = new THREE.Group();
    e.root.add(group);
    const s = bank.side;
    const pipe = m.standard(0xa3a9a8, {
      roughness: 0.34, metalness: 1, roughnessMap: m.brushRoughness, envMapIntensity: 0.95,
    });
    const heat = m.standard(0xa49a8a, { roughness: 0.35, metalness: 1, envMapIntensity: 1.2 });
    const flange = m.machinedAluminum(0xa5a9a5);
    const dark = m.darkSteel(0x5d6365);
    const shell = [pipe, heat, flange];
    const normal = bankPoint(s, bank.outboardSign, 0, 0).normalize();
    const collector = V(s * 0.328, -0.082, 0.35);

    CYLINDER_BY_BANK[bank.id].forEach((cyl, i) => {
      const p0 = e.heads[bank.id].portPoints.exhaust.find((p) => p.cylinder === cyl).point.clone();
      const p1 = p0.clone().addScaledVector(normal, 0.058).add(V(0, -0.024, 0));
      const p2 = V(s * (0.318 + i * 0.005), 0.008 - i * 0.005, cyl.z + 0.03);
      const p3 = V(s * (0.35 + i * 0.003), -0.065 - i * 0.003, cyl.z + 0.105 + Math.abs(i - 2) * 0.012);
      const p4 = collector.clone().add(V(0, 0.004 + i * 0.003, -0.045 + i * 0.014));
      const tube = new THREE.Mesh(pipeGeometry([p0, p1, p2, p3, p4], 0.0175, 14, 60), pipe);
      tube.castShadow = true;
      group.add(tube);
      const fl = new THREE.Mesh(zCyl(0.034, 0.034, 0.012, 20), flange);
      fl.quaternion.setFromUnitVectors(V(0, 0, 1), normal);
      fl.position.copy(p0).addScaledVector(normal, 0.004);
      group.add(fl);
      const gasket = new THREE.Mesh(zCyl(0.028, 0.028, 0.003, 20), m.rubber(0x242120));
      gasket.quaternion.copy(fl.quaternion);
      gasket.position.copy(p0).addScaledVector(normal, 0.012);
      group.add(gasket);
      const tangent = V(0, 1, 0).cross(normal).normalize();
      const studs = [];
      for (const off of [-0.024, 0.024]) {
        studs.push({
          position: p0.clone().addScaledVector(normal, 0.018).addScaledVector(tangent, off),
          quaternion: new THREE.Quaternion().setFromUnitVectors(UP, normal),
          scale: 0.9,
        });
      }
      group.add(boltField(studs, dark));
      // Heat tint near the flange [P: stainless hydroformed manifold].
      const dir = p1.clone().sub(p0).normalize();
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.019, 0.046, 16), heat);
      collar.quaternion.setFromUnitVectors(UP, dir);
      collar.position.copy(p0).addScaledVector(dir, 0.032);
      group.add(collar);
    });

    // 5-into-1 collector and near-engine catalyst [P].
    const cone = new THREE.Mesh(latheZ([
      [0.026, 0], [0.034, 0.03], [0.044, 0.075], [0.05, 0.12], [0.05, 0.0],
    ], 32), pipe);
    cone.position.set(collector.x, collector.y, collector.z + 0.02);
    cone.material.side = THREE.DoubleSide;
    cone.castShadow = true;
    group.add(cone);
    const cat = new THREE.Mesh(zCyl(0.049, 0.049, 0.13, 32), m.standard(0x8d8d88, {
      roughness: 0.42, metalness: 0.85, envMapIntensity: 0.9,
    }));
    cat.position.set(collector.x, collector.y, collector.z + 0.205);
    cat.castShadow = true;
    group.add(cat);
    const catBand = new THREE.Mesh(new THREE.TorusGeometry(0.0505, 0.004, 8, 32), dark);
    catBand.position.copy(cat.position);
    group.add(catBand);
    const tail = new THREE.Mesh(pipeGeometry([
      V(collector.x, collector.y, collector.z + 0.27),
      V(collector.x, collector.y - 0.035, collector.z + 0.34),
      V(s * 0.29, -0.15, 0.73),
    ], 0.041, 16, 32), m.standard(0x353b3d, { roughness: 0.6, metalness: 0.7, envMapIntensity: 0.6 }));
    tail.castShadow = true;
    group.add(tail);
    shell.push(tail.material);
    const o2 = new THREE.Mesh(zCyl(0.009, 0.009, 0.04, 12), brass);
    o2.rotation.z = Math.PI / 2;
    o2.position.set(collector.x + s * 0.03, collector.y, collector.z + 0.02);
    group.add(o2);

    e.registry.add(`header-${bank.id}`, {
      name: `5-into-1 Header — ${bank.label.replace(' BANK', '')}`,
      subtitle: 'HYDROFORMED STAINLESS · NEAR-ENGINE CAT',
      description:
        'Five equal-length stainless primaries swept into one collector [P], feeding a near-engine catalyst. Mandrel bends, port flanges and heat-tinted collars at the exhaust ports.',
      specs: ['5-into-1 per bank', '0.8 mm wall [P]', 'Near-engine catalyst', 'Heat-tinted primaries'],
      group,
      explode: [s * 0.34, 0.1, 0.03],
      shellMaterials: shell,
      anchor: [s * 0.33, -0.06, 0.3],
    });
  }
}

export function buildFrontDrive(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const cover = m.castAluminum(0xadb1af);
  const machined = m.machinedAluminum(0xc4c6c0);
  const dark = m.standard(0x42484b, { roughness: 0.5, metalness: 0.6, envMapIntensity: 0.9 });
  const rubber = m.rubber(0x121416);
  const boltMat = m.darkSteel(0x969a98);
  const shell = [cover, machined, dark, rubber];
  e.pulleys = [];

  // V-shaped aluminium front/timing cover; chain upper runs remain visible.
  const cs = new THREE.Shape();
  cs.moveTo(-0.178, -0.162);
  cs.lineTo(-0.183, -0.05);
  cs.quadraticCurveTo(-0.182, 0.08, -0.16, 0.17);
  cs.quadraticCurveTo(-0.139, 0.216, -0.098, 0.213);
  cs.quadraticCurveTo(-0.058, 0.209, -0.033, 0.162);
  cs.quadraticCurveTo(0, 0.115, 0.033, 0.162);
  cs.quadraticCurveTo(0.058, 0.209, 0.098, 0.213);
  cs.quadraticCurveTo(0.139, 0.216, 0.16, 0.17);
  cs.quadraticCurveTo(0.182, 0.08, 0.183, -0.05);
  cs.lineTo(0.178, -0.162);
  cs.quadraticCurveTo(0.16, -0.192, 0.1, -0.194);
  cs.lineTo(-0.1, -0.194);
  cs.quadraticCurveTo(-0.16, -0.192, -0.178, -0.162);
  cs.closePath();
  addMesh(group, extrudeCentered(cs, 0.036, 0.005, 2), cover, [0, 0, -0.288]);
  addMesh(group, roundedBox(0.296, 0.012, 0.01, 0.004, 2), machined, [0, -0.18, -0.309]);
  for (const s of [-1, 1]) {
    const rib = new THREE.Mesh(roundedBox(0.15, 0.013, 0.009, 0.004, 2), machined);
    rib.position.set(s * 0.079, 0.175, -0.311);
    rib.rotation.z = -s * 0.65;
    group.add(rib);
    for (const x of [0.07, 0.125]) addMesh(group, roundedBox(0.01, 0.16, 0.009, 0.003, 2), machined, [s * x, -0.03, -0.311]);
  }
  const coverBolts = [];
  for (const x of [-0.16, 0.16]) for (const y of [-0.13, -0.06, 0.01, 0.08, 0.15]) {
    coverBolts.push({ position: V(x, y, -0.309), quaternion: QBACK, scale: 1 });
  }
  for (const x of [-0.1, -0.045, 0.045, 0.1]) {
    coverBolts.push({ position: V(x, 0.202, -0.309), quaternion: QBACK, scale: 1 });
    coverBolts.push({ position: V(x, -0.18, -0.309), quaternion: QBACK, scale: 1 });
  }
  group.add(boltField(coverBolts, boltMat));

  // Double-VANOS solenoids and cam sensors at the front of each head [P].
  for (const s of [-1, 1]) {
    const sol = new THREE.Mesh(roundedBox(0.026, 0.032, 0.045, 0.005, 2), m.plastic(0x24282a, 0.45));
    sol.position.set(s * 0.153, 0.172, -0.316);
    group.add(sol);
    const cap = new THREE.Mesh(zCyl(0.012, 0.012, 0.009, 18), machined);
    cap.position.set(s * 0.153, 0.172, -0.343);
    group.add(cap);
    const sensor = new THREE.Mesh(zCyl(0.009, 0.009, 0.024, 14), m.plastic(0x30363a, 0.45));
    sensor.position.set(s * 0.116, 0.213, -0.319);
    group.add(sensor);
  }

  function pulley(x, y, z, radius, ratio, mat = dark, grooves = 3) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    group.add(g);
    const wheel = new THREE.Mesh(zCyl(radius, radius, 0.028, 30), mat);
    g.add(wheel);
    for (let i = 0; i < grooves; i += 1) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.003, 0.002, 6, 32), m.standard(0x282c2e, {
        roughness: 0.7, metalness: 0.4, envMapIntensity: 0.6,
      }));
      ring.position.z = -0.014 + (i / Math.max(1, grooves - 1)) * 0.028;
      g.add(ring);
    }
    const hub = new THREE.Mesh(zCyl(radius * 0.32, radius * 0.32, 0.036, 20), machined);
    g.add(hub);
    e.pulleys.push({ group: g, ratio });
    return g;
  }

  // Crank damper, water pump, alternator, A/C compressor, idlers and tensioner.
  pulley(0, 0, -0.365, 0.082, 1, m.forgedSteel(0x555b5e), 4);
  addMesh(group, zCyl(0.062, 0.062, 0.012, 40), m.paint(0x292d30, { roughness: 0.5, metalness: 0.4 }), [0, 0, -0.385]);
  const damperBolts = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU;
    damperBolts.push({ position: V(Math.cos(a) * 0.045, Math.sin(a) * 0.045, -0.392), quaternion: QFRONT });
  }
  group.add(boltField(damperBolts, boltMat));

  const wp = pulley(0, 0.163, -0.36, 0.05, 1.22, cover, 3);
  wp.add(new THREE.Mesh(zCyl(0.062, 0.062, 0.04, 28), cover));
  const alt = new THREE.Group();
  alt.position.set(0.244, 0.026, -0.33);
  group.add(alt);
  alt.add(new THREE.Mesh(zCyl(0.052, 0.052, 0.105, 30), m.castAluminum(0x777d7e)));
  const fins = [];
  for (let i = 0; i < 10; i += 1) {
    fins.push(xf(new THREE.TorusGeometry(0.054, 0.0028, 6, 30), { p: [0, 0, -0.042 + i * 0.009] }));
  }
  alt.add(new THREE.Mesh(merge(fins), machined));
  addMesh(alt, roundedBox(0.115, 0.03, 0.16, 0.007, 2), dark, [-0.04, -0.028, 0.04]);
  const altP = pulley(0.244, 0.026, -0.392, 0.042, 2.45, dark, 3);
  altP.position.z = -0.392;
  const ac = pulley(-0.23, 0.07, -0.362, 0.046, 1.55, m.castAluminum(0x858b8c), 3);
  ac.add(new THREE.Mesh(zCyl(0.053, 0.053, 0.05, 26), m.castAluminum(0x7b8081)));
  pulley(0.116, 0.205, -0.352, 0.023, 1.8, machined, 1);
  pulley(-0.112, -0.074, -0.355, 0.028, 1.5, machined, 1);
  const tens = pulley(0.145, -0.108, -0.356, 0.026, 1.6, machined, 1);
  const arm = new THREE.Mesh(roundedBox(0.082, 0.016, 0.018, 0.004, 2), dark);
  arm.position.set(0.105, -0.13, -0.342);
  arm.rotation.z = 0.35;
  group.add(arm);

  // Single serpentine belt routed over the accessory pulleys [P].
  const beltPts = [
    V(0.0, -0.085, 0), V(0.09, -0.095, 0), V(0.145, -0.108, 0), V(0.245, -0.019, 0),
    V(0.24, 0.07, 0), V(0.116, 0.205, 0), V(0.0, 0.215, 0), V(-0.115, 0.205, 0),
    V(-0.23, 0.116, 0), V(-0.256, 0.02, 0), V(-0.112, -0.074, 0),
  ];
  const belt = new THREE.Mesh(beltFromPoints(beltPts, 0.022, 0.008, 220), rubber);
  belt.position.z = -0.411;
  belt.castShadow = true;
  group.add(belt);
  for (const [x, y] of [[0.14, -0.108], [-0.11, -0.074]]) {
    const cls = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.0035, 6, 24), m.chrome(0xb1b4b0));
    cls.position.set(x, y, -0.411);
    group.add(cls);
  }

  e.registry.add('front-drive', {
    name: 'Front Accessory Drive',
    subtitle: 'COVERED CHAINS · SERPENTINE BELT',
    description:
      'Cast front cover enclosing the two primary chains, with an exposed crank sprocket detail. External serpentine belt drives the damper, water pump, alternator, A/C compressor, idlers and automatic tensioner.',
    specs: ['Serpentine accessory belt', 'Viscous crank damper', 'Finned alternator', 'Automatic tensioner'],
    group,
    explode: [0, 0.02, -0.33],
    shellMaterials: shell,
    anchor: [0, 0.16, -0.31],
  });
}

export function buildDetails(e) {
  const m = e.mats;
  const group = new THREE.Group();
  e.root.add(group);
  const hose = m.rubber(0x202429);
  const clamp = m.chrome(0xa9acab);
  const alu = m.castAluminum(0xa8acaa);
  const shell = [hose, clamp, alu];

  // Dipstick [P] on the right of the crankcase.
  group.add(makeHose([
    V(0.15, -0.02, -0.14), V(0.17, 0.07, -0.148), V(0.173, 0.16, -0.142), V(0.17, 0.215, -0.135),
  ], 0.0055, clamp));
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.004, 8, 20, Math.PI * 1.6), m.plastic(0xd2a02c, 0.45));
  handle.position.set(0.17, 0.225, -0.132);
  handle.rotation.set(Math.PI / 2, 0.2, 0.4);
  group.add(handle);

  // Oil filter housing and canister.
  addMesh(group, roundedBox(0.082, 0.05, 0.052, 0.01, 2), alu, [0.155, -0.105, -0.288]);
  const filter = new THREE.Mesh(zCyl(0.035, 0.035, 0.085, 24), m.paint(0x26292b, { roughness: 0.5, metalness: 0.35 }));
  filter.rotation.x = Math.PI / 2;
  filter.position.set(0.155, -0.16, -0.3);
  filter.castShadow = true;
  group.add(filter);
  for (let i = 0; i < 7; i += 1) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0355, 0.0025, 6, 28), m.darkSteel(0x696d6b));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0.155, -0.13 - i * 0.01, -0.3);
    group.add(ring);
  }

  // Coolant and breather hoses with clamps.
  const hoses = [
    [V(0, 0.2, -0.302), V(-0.08, 0.245, -0.34), V(-0.18, 0.235, -0.36), V(-0.25, 0.17, -0.36)],
    [V(0.05, -0.15, -0.3), V(0.16, -0.2, -0.35), V(0.25, -0.16, -0.37)],
    [V(-0.05, 0.18, -0.31), V(-0.14, 0.28, -0.33), V(-0.2, 0.35, -0.31)],
  ];
  for (const pts of hoses) {
    group.add(makeHose(pts, 0.013, hose));
    for (const p of [pts[0], pts[pts.length - 1]]) {
      const c = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0026, 6, 20), clamp);
      c.position.copy(p);
      c.lookAt(p.clone().add(V(0, 0, 1)));
      group.add(c);
    }
  }
  // Wiring harness loom over the front of each bank.
  for (const bank of BANKS) {
    const pts = [V(bank.side * 0.21, 0.29, -0.245), V(bank.side * 0.235, 0.3, -0.1), V(bank.side * 0.24, 0.3, 0.16)];
    group.add(makeHose(pts, 0.006, m.plastic(0x1d2022, 0.5)));
  }
  const ecu = new THREE.Mesh(roundedBox(0.055, 0.02, 0.08, 0.004, 2), m.plastic(0x202427, 0.45));
  ecu.position.set(0.22, 0.305, -0.2);
  group.add(ecu);
  const pcb = new THREE.Mesh(roundedBox(0.043, 0.003, 0.067, 0.001, 1), m.standard(0x1f6b49, {
    roughness: 0.6, metalness: 0.15, envMapIntensity: 0.5,
  }));
  pcb.position.set(0.22, 0.316, -0.2);
  group.add(pcb);

  e.registry.add('details', {
    name: 'Service & Wiring Details',
    subtitle: 'HOSES · CLAMPS · ECU · DIPSTICK',
    description:
      'Coolant and breather hoses with stainless clamps, the oil filter canister, dipstick, coil wiring looms and a small exposed ECU module with green PCB, matching the dyno test-stand references.',
    specs: ['Stainless hose clamps', '10W-60 dipstick', 'Finned oil filter', 'Siemens MSS65-style ECU [P]'],
    group,
    explode: [0, 0.1, -0.1],
    shellMaterials: shell,
    anchor: [0.17, -0.05, -0.25],
  });
}

export function poseExt(e, a) {
  for (const p of e.pulleys) p.group.rotation.z = a * p.ratio;
}
