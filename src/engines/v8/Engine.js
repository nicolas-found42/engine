import * as THREE from 'three';
import {
  DIM,
  BANKS,
  CYLINDER_BY_BANK,
  DEG,
  bankPoint,
  pistonKinematics,
  mod,
} from './config.js';
import {
  addMesh,
  roundedBox,
  roundedRectShape,
  extrudeCentered,
  ringGeometry,
  boltField,
  gearGeometry,
  makeHose,
  pipeGeometry,
} from '../../kit/geometry.js';
import { beltFromPoints } from './geom.js';
import { buildHeadAssembly, updateValvetrain } from './head.js';
import { makeLabelTexture } from '../../kit/materials.js';

const UP = new THREE.Vector3(0, 1, 0);

function zCylinder(radiusTop, radiusBottom, length, material, segments = 24) {
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, length, segments);
  geo.rotateX(Math.PI / 2);
  return new THREE.Mesh(geo, material);
}

function latheZ(points, material, segments = 40) {
  const geo = new THREE.LatheGeometry(points, segments);
  geo.rotateX(Math.PI / 2);
  return new THREE.Mesh(geo, material);
}

export class Engine {
  constructor({ scene, materials, registry }) {
    this.scene = scene;
    // Dark steel on the kit renders near-black under the dim studio environment
    // (metalness ~0.95 reflecting dark surroundings). Lift it and cut metalness.
    this.mats = Object.create(materials);
    this.mats.darkSteel = (color = 0x4e5357) => {
      const c = new THREE.Color(color);
      c.multiplyScalar(1.35);
      return materials.standard(c.getHex(), {
        roughness: 0.5,
        metalness: 0.55,
        roughnessMap: materials.castRoughness,
        envMapIntensity: 1.1,
      });
    };
    this.registry = registry;
    this.root = new THREE.Group();
    this.root.position.set(0, DIM.engineOriginY, 0);
    scene.add(this.root);

    this.crankAngle = 0;
    this.moving = {
      pistons: [],
      rods: [],
      flywheel: null,
      accessoryPulleys: [],
      cams: [],
    };

    this._buildBlock();
    this._buildCrankshaft();
    this._buildPistonsAndRods();
    this._buildFlywheel();
    this._buildTopEnds();
    this._buildIntake();
    this._buildExhaust();
    this._buildFrontDrive();
    this._buildDetails();
    this.update(0, 0);
  }

  // -------------------------------------------------------------------------
  // Block & oil pan
  // -------------------------------------------------------------------------
  _buildBlock() {
    const m = this.mats;
    const group = new THREE.Group();
    this.root.add(group);
    this.blockGroup = group;

    const blockMat = m.castAluminum(0xa4a8a8);
    const ribMat = m.castAluminum(0x8d9292);
    const machined = m.machinedAluminum(0xc2c3be);
    const linerMat = m.liner();
    const plugMat = m.darkSteel(0x686d6f);
    const bearingMat = m.darkSteel(0x595e61);

    // Crankcase silhouette.
    const caseShape = new THREE.Shape();
    caseShape.moveTo(-0.146, -0.13);
    caseShape.quadraticCurveTo(-0.158, -0.055, -0.155, 0.03);
    caseShape.lineTo(-0.14, 0.088);
    caseShape.lineTo(-0.118, 0.105);
    caseShape.lineTo(0.118, 0.105);
    caseShape.lineTo(0.14, 0.088);
    caseShape.lineTo(0.155, 0.03);
    caseShape.quadraticCurveTo(0.158, -0.055, 0.146, -0.13);
    caseShape.quadraticCurveTo(0.13, -0.158, 0.088, -0.158);
    caseShape.lineTo(-0.088, -0.158);
    caseShape.quadraticCurveTo(-0.13, -0.158, -0.146, -0.13);
    const crankcase = addMesh(
      group,
      extrudeCentered(caseShape, 0.505, 0.009, 2),
      blockMat,
      [0, 0, 0],
    );

    // Crankcase ribs and main cap bosses.
    for (const x of [-1, 1]) {
      for (let i = 0; i < 7; i += 1) {
        const z = -0.225 + i * 0.075;
        addMesh(
          group,
          roundedBox(0.009, 0.13, 0.011, 0.003, 2),
          ribMat,
          [x * 0.151, -0.018, z],
        );
      }
      for (const z of [-0.225, -0.112, 0, 0.112, 0.225]) {
        addMesh(
          group,
          roundedBox(0.018, 0.062, 0.054, 0.006, 2),
          ribMat,
          [x * 0.142, -0.065, z],
        );
      }
    }

    // Main bearing caps (visible in cutaway).
    for (const z of [-0.225, -0.112, 0, 0.112, 0.225]) {
      addMesh(group, roundedBox(0.095, 0.028, 0.045, 0.008, 2), bearingMat, [0, -0.047, z]);
      const bolts = [];
      for (const x of [-0.036, 0.036]) {
        bolts.push({
          position: new THREE.Vector3(x, -0.066, z),
          quaternion: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI),
        });
      }
      group.add(boltField(bolts, m.darkSteel(0x85888a)));
    }

    // Two banks of four cylinders.
    for (const bank of BANKS) {
      const bankGroup = new THREE.Group();
      bankGroup.rotation.z = bank.rotZ;
      group.add(bankGroup);
      const outboard = bank.side === 1 ? 1 : -1;

      const shape = new THREE.Shape();
      shape.moveTo(-0.06, 0.02);
      shape.quadraticCurveTo(-0.086, 0.055, -0.101, 0.12);
      shape.lineTo(-0.104, 0.218);
      shape.quadraticCurveTo(-0.103, 0.233, -0.088, 0.236);
      shape.lineTo(0.088, 0.236);
      shape.quadraticCurveTo(0.103, 0.233, 0.104, 0.218);
      shape.lineTo(0.101, 0.12);
      shape.quadraticCurveTo(0.086, 0.055, 0.06, 0.02);
      shape.lineTo(-0.06, 0.02);
      addMesh(bankGroup, extrudeCentered(shape, 0.493, 0.009, 2), blockMat, [0, 0, 0]);

      // Machined deck.
      addMesh(
        bankGroup,
        roundedBox(0.198, 0.011, 0.503, 0.003, 2),
        machined,
        [0, 0.2335, 0],
      );

      // Cooling ribs follow the outside of the V.
      for (let i = 0; i < 4; i += 1) {
        addMesh(
          bankGroup,
          roundedBox(0.012, 0.012, 0.46, 0.003, 2),
          ribMat,
          [outboard * 0.0995, 0.083 + i * 0.037, 0],
        );
      }

      // Core plugs.
      for (const z of [-0.19, -0.064, 0.064, 0.19]) {
        const plug = zCylinder(0.0175, 0.0175, 0.01, plugMat, 20);
        plug.rotation.z = Math.PI / 2;
        plug.position.set(outboard * 0.1035, 0.135, z);
        plug.castShadow = true;
        bankGroup.add(plug);
        const dot = zCylinder(0.0065, 0.0065, 0.012, m.chrome(0x8f9292), 14);
        dot.rotation.z = Math.PI / 2;
        dot.position.set(outboard * 0.105, 0.135, z);
        bankGroup.add(dot);
      }

      // Cylinder liners and deck registers.
      for (const cyl of CYLINDER_BY_BANK[bank.id]) {
        const liner = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0476, 0.0476, 0.125, 40, 1, true),
          linerMat,
        );
        liner.position.set(0, 0.171, cyl.z);
        liner.castShadow = false;
        liner.receiveShadow = false;
        bankGroup.add(liner);

        const topLip = new THREE.Mesh(new THREE.TorusGeometry(0.0473, 0.0028, 8, 40), machined);
        topLip.rotation.x = Math.PI / 2;
        topLip.position.set(0, 0.2335, cyl.z);
        topLip.castShadow = true;
        bankGroup.add(topLip);

        for (const x of [-1, 1]) {
          addMesh(
            bankGroup,
            roundedBox(0.016, 0.012, 0.516, 0.003, 2),
            ribMat,
            [x * 0.089, 0.222, 0],
          );
        }
      }

    }

    // External engine mounts, aligned to the dyno cradle isolators.
    for (const side of [-1, 1]) {
      for (const z of [-0.08, 0.08]) {
        const mount = new THREE.Group();
        group.add(mount);
        addMesh(
          mount,
          roundedBox(0.15, 0.045, 0.15, 0.01, 2),
          m.darkSteel(0x50575a),
          [side * 0.187, -0.012, z],
        );
        addMesh(
          mount,
          roundedBox(0.045, 0.11, 0.18, 0.008, 2),
          m.darkSteel(0x434a4d),
          [side * 0.15, -0.005, z],
        );
        addMesh(
          mount,
          roundedBox(0.07, 0.02, 0.19, 0.006, 2),
          m.darkSteel(0x5b6264),
          [side * 0.227, -0.035, z],
        );
        const isolator = new THREE.Mesh(
          new THREE.CylinderGeometry(0.052, 0.052, 0.026, 20),
          m.rubber(0x181a1b),
        );
        isolator.position.set(side * 0.227, -0.053, z);
        isolator.castShadow = true;
        mount.add(isolator);
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.075, 10), m.chrome(0xa5a6a1));
        bolt.position.set(side * 0.227, -0.05, z);
        mount.add(bolt);
      }
    }

    // Oil filter, mounted on the right side of the crankcase.
    const filter = new THREE.Group();
    filter.position.set(0.12, -0.115, -0.318);
    filter.rotation.z = -Math.PI / 2;
    group.add(filter);
    const filterBody = zCylinder(0.037, 0.037, 0.09, m.paint(0x23272a, {
      roughness: 0.5,
      clearcoat: 0.2,
      metalness: 0.4,
    }), 24);
    filterBody.rotation.z = Math.PI / 2;
    filterBody.castShadow = true;
    filter.add(filterBody);
    const filterBase = zCylinder(0.038, 0.038, 0.012, m.machinedAluminum(0x9ca0a0), 20);
    filterBase.rotation.z = Math.PI / 2;
    filterBase.position.x = -0.05;
    filter.add(filterBase);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.0035, 0.004), m.darkSteel(0x5f5048));
      rib.position.set(0, Math.cos(a) * 0.036, Math.sin(a) * 0.036);
      rib.rotation.x = -a;
      filter.add(rib);
    }

    // Dipstick tube and handle.
    const dipPoints = [
      new THREE.Vector3(-0.16, -0.03, -0.13),
      new THREE.Vector3(-0.19, 0.04, -0.12),
      new THREE.Vector3(-0.2, 0.13, -0.1),
      new THREE.Vector3(-0.205, 0.185, -0.085),
    ];
    group.add(makeHose(dipPoints, 0.0055, m.chrome(0x9c9e9b)));
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0055, 8, 20, Math.PI * 1.5), m.plastic(0xd9a125, 0.45));
    handle.position.set(-0.205, 0.197, -0.083);
    handle.rotation.set(Math.PI / 2, 0.2, 0.4);
    group.add(handle);

    // Lifting eyes.
    for (const z of [-0.234, 0.234]) {
      const eye = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.006, 8, 20, Math.PI), m.darkSteel(0x5f6467));
      eye.rotation.y = Math.PI / 2;
      eye.rotation.z = Math.PI / 2;
      eye.position.set(0.0, 0.22, z);
      group.add(eye);
    }

    const bolts = [];
    for (const z of [-0.238, 0.238]) {
      for (const x of [-0.12, -0.04, 0.04, 0.12]) {
        bolts.push({ position: new THREE.Vector3(x, 0.108, z) });
      }
    }
    group.add(boltField(bolts, m.darkSteel(0x7e8283)));

    this.blockPart = this.registry.add('block', {
      name: 'Cylinder Block',
      subtitle: '90° V8 · CROSS-PLANE',
      description:
        'Deep-skirt as-cast aluminium block with four-bolt main bearing caps, siamesed cylinder bores and a 90 degree bank angle. The crankcase is overbuilt for sustained dyno pulls.',
      specs: ['4.4 L displacement (4,361 cc)', '92 mm bore × 82 mm stroke', '90° bank angle', 'Cross-plane crank'],
      group,
      explode: [0, 0, 0],
      shellMaterials: [blockMat, ribMat, machined, linerMat, plugMat],
      anchor: [0, 0.012, 0.02],
    });

    this._buildOilPan();
  }

  _buildOilPan() {
    const m = this.mats;
    const group = new THREE.Group();
    this.root.add(group);
    const panMat = m.castAluminum(0x9a9fa0);
    const railMat = m.machinedAluminum(0x9a9c98);
    const ribMat = m.castAluminum(0x868b8c);
    const boltMat = m.darkSteel(0x777b7c);

    const shape = new THREE.Shape();
    shape.moveTo(-0.142, 0);
    shape.lineTo(-0.142, -0.012);
    shape.lineTo(-0.123, -0.085);
    shape.quadraticCurveTo(-0.105, -0.112, -0.06, -0.118);
    shape.lineTo(0.06, -0.118);
    shape.quadraticCurveTo(0.105, -0.112, 0.123, -0.085);
    shape.lineTo(0.142, -0.012);
    shape.lineTo(0.142, 0);
    shape.closePath();
    const pan = addMesh(group, extrudeCentered(shape, 0.48, 0.008, 2), panMat, [0, -0.146, 0]);
    addMesh(group, roundedBox(0.294, 0.013, 0.49, 0.004, 2), railMat, [0, -0.146, 0]);

    for (let i = 0; i < 3; i += 1) {
      addMesh(
        group,
        roundedBox(0.008, 0.055, 0.34, 0.002, 2),
        ribMat,
        [-0.06 + i * 0.06, -0.19 - Math.abs(i - 1) * 0.012, 0],
      );
    }
    addMesh(group, roundedBox(0.008, 0.08, 0.42, 0.002, 2), ribMat, [-0.14, -0.175, 0]);

    const drain = zCylinder(0.014, 0.014, 0.014, m.darkSteel(0x7a6e56), 6);
    drain.rotation.x = Math.PI / 2;
    drain.rotation.z = 0;
    drain.position.set(-0.09, -0.264, 0.12);
    group.add(drain);

    const panBolts = [];
    for (const x of [-0.13, -0.065, 0.065, 0.13]) {
      panBolts.push({
        position: new THREE.Vector3(x, -0.139, -0.244),
        quaternion: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2),
      });
    }
    group.add(boltField(panBolts, boltMat));

    // Oil temperature sensor.
    const sensor = zCylinder(0.009, 0.009, 0.035, m.standard(0x272b2c, { roughness: 0.5 }), 12);
    sensor.rotation.z = Math.PI / 2;
    sensor.position.set(-0.17, -0.21, -0.11);
    group.add(sensor);

    this.oilPanPart = this.registry.add('oil-pan', {
      name: 'Oil Pan',
      subtitle: 'CAST ALUMINUM SUMP',
      description:
        'Structural wet sump with windage tray, integrated oil temperature sensor and a reusable gasket rail. Deep enough for sustained high-rpm lubrication.',
      specs: ['6.5 L capacity', 'Windage tray', 'Magnetic drain plug'],
      group,
      explode: [0, -0.31, 0],
      shellMaterials: [panMat, railMat, ribMat],
      anchor: [0, -0.18, 0.06],
    });
  }

  // -------------------------------------------------------------------------
  // Crankshaft
  // -------------------------------------------------------------------------
  _buildCrankshaft() {
    const m = this.mats;
    const partGroup = new THREE.Group();
    this.root.add(partGroup);
    const rotor = new THREE.Group();
    partGroup.add(rotor);
    this.crankRotor = rotor;

    const steel = m.forgedSteel(0x777d82);
    const polished = m.machinedAluminum(0xc2c3be);
    const dark = m.darkSteel(0x4c5256);
    const gearMat = m.darkSteel(0x646a6d);

    // Continuous centreline.
    const shaft = zCylinder(0.027, 0.027, 0.56, steel, 28);
    shaft.position.z = -0.015;
    shaft.castShadow = true;
    rotor.add(shaft);

    for (const z of [-0.238, -0.112, 0, 0.112, 0.238]) {
      const main = zCylinder(0.032, 0.032, 0.036, polished, 32);
      main.position.z = z;
      main.castShadow = true;
      rotor.add(main);
      // Oil hole.
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.0045, 10), m.standard(0x0a0b0b));
      hole.position.set(0.021, 0.021, z + 0.0185);
      rotor.add(hole);
    }

    // Web outline is a heavy counterweight on one side and a pin boss on the other.
    const webShape = new THREE.Shape();
    webShape.moveTo(0.018, 0.0385);
    webShape.lineTo(0.05, 0.031);
    webShape.quadraticCurveTo(0.061, 0.014, 0.058, -0.012);
    webShape.quadraticCurveTo(0.054, -0.033, 0.03, -0.0385);
    webShape.lineTo(-0.018, -0.047);
    webShape.quadraticCurveTo(-0.054, -0.061, -0.077, -0.043);
    webShape.quadraticCurveTo(-0.089, -0.02, -0.077, 0.013);
    webShape.quadraticCurveTo(-0.064, 0.048, -0.028, 0.052);
    webShape.lineTo(0.0, 0.047);
    webShape.closePath();
    const webGeo = extrudeCentered(webShape, 0.016, 0.004, 2, 12);

    for (let i = 0; i < 4; i += 1) {
      const throwGroup = new THREE.Group();
      throwGroup.position.z = DIM.cylZ[i];
      throwGroup.rotation.z = DIM.pinPhases[i];
      rotor.add(throwGroup);

      const pin = zCylinder(0.024, 0.024, 0.074, polished, 28);
      pin.position.x = DIM.crankRadius;
      pin.castShadow = true;
      throwGroup.add(pin);

      for (const side of [-1, 1]) {
        const web = new THREE.Mesh(webGeo, dark);
        web.position.z = side * 0.037;
        web.castShadow = true;
        throwGroup.add(web);
        const boss = zCylinder(0.033, 0.033, 0.018, steel, 26);
        boss.position.set(0, 0, side * 0.037);
        boss.castShadow = true;
        throwGroup.add(boss);
        const pinBoss = zCylinder(0.0285, 0.0285, 0.018, steel, 24);
        pinBoss.position.set(DIM.crankRadius, 0, side * 0.037);
        pinBoss.castShadow = true;
        throwGroup.add(pinBoss);
      }
    }

    // Rear crankshaft flange.
    const flange = zCylinder(0.064, 0.06, 0.02, steel, 30);
    flange.position.z = 0.252;
    rotor.add(flange);

    // Front snout and damper / crank pulley.
    const snout = zCylinder(0.03, 0.03, 0.12, polished, 24);
    snout.position.z = -0.325;
    rotor.add(snout);

    const damperProfile = [
      new THREE.Vector2(0.0, -0.052),
      new THREE.Vector2(0.032, -0.052),
      new THREE.Vector2(0.037, -0.046),
      new THREE.Vector2(0.056, -0.046),
      new THREE.Vector2(0.062, -0.038),
      new THREE.Vector2(0.075, -0.036),
      new THREE.Vector2(0.078, -0.028),
      new THREE.Vector2(0.077, 0.01),
      new THREE.Vector2(0.075, 0.028),
      new THREE.Vector2(0.065, 0.033),
      new THREE.Vector2(0.038, 0.033),
      new THREE.Vector2(0.032, 0.039),
      new THREE.Vector2(0.0, 0.039),
    ];
    const damper = latheZ(damperProfile, m.forgedSteel(0x5c6265), 48);
    damper.position.z = -0.355;
    damper.castShadow = true;
    rotor.add(damper);

    for (const z of [-0.369, -0.354, -0.339]) {
      const beltGroove = new THREE.Mesh(new THREE.TorusGeometry(0.0705, 0.0031, 6, 48), dark);
      beltGroove.position.z = z;
      rotor.add(beltGroove);
    }
    const elastomer = new THREE.Mesh(new THREE.TorusGeometry(0.0728, 0.0065, 8, 48), m.rubber(0x151718));
    elastomer.position.z = -0.356;
    rotor.add(elastomer);
    const damperFace = zCylinder(0.0615, 0.0615, 0.005, m.paint(0x2b2f32, { roughness: 0.5, metalness: 0.4 }), 48);
    damperFace.position.z = -0.409;
    rotor.add(damperFace);
    const damperRim = new THREE.Mesh(new THREE.TorusGeometry(0.0685, 0.0045, 8, 48), m.paint(0x2a2d30, { roughness: 0.45, metalness: 0.4 }));
    damperRim.position.z = -0.409;
    rotor.add(damperRim);
    const faceBolts = [];
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      faceBolts.push({
        position: new THREE.Vector3(Math.cos(a) * 0.045, Math.sin(a) * 0.045, -0.4115),
        quaternion: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2),
      });
    }
    rotor.add(boltField(faceBolts, m.darkSteel(0x4a4f51)));
    const timingDot = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.003, 10), m.paint(0xe9e7dc, { roughness: 0.4, metalness: 0.2 }));
    timingDot.rotation.x = Math.PI / 2;
    timingDot.position.set(0.052, 0.0, -0.412);
    rotor.add(timingDot);
    const damperBolts = [];
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      damperBolts.push({
        position: new THREE.Vector3(Math.cos(a) * 0.048, Math.sin(a) * 0.048, -0.384),
        quaternion: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2),
      });
    }
    rotor.add(boltField(damperBolts, m.darkSteel(0x6b7072)));

    const damperHub = zCylinder(0.032, 0.034, 0.012, m.darkSteel(0x2c3031), 24);
    damperHub.position.z = -0.4105;
    rotor.add(damperHub);
    const damperBolt = zCylinder(0.013, 0.013, 0.018, m.chrome(0xd0d1ca), 6);
    damperBolt.position.z = -0.416;
    rotor.add(damperBolt);
    const timingMark = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.016, 0.004), m.paint(0xe9e7dc, { roughness: 0.4, metalness: 0.3 }));
    timingMark.position.set(0.045, 0.045, -0.386);
    timingMark.rotation.z = -Math.PI / 4;
    rotor.add(timingMark);

    const triggerWheel = new THREE.Mesh(gearGeometry(0.055, 0.007, 24, 0.004), gearMat);
    triggerWheel.position.z = -0.291;
    rotor.add(triggerWheel);

    const crankBolts = [];
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      crankBolts.push({
        position: new THREE.Vector3(Math.cos(a) * 0.041, Math.sin(a) * 0.041, 0.263),
        quaternion: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2),
      });
    }
    rotor.add(boltField(crankBolts, m.darkSteel(0x8b8e8e)));

    const part = this.registry.add('crankshaft', {
      name: 'Crankshaft',
      subtitle: 'FORGED STEEL · CROSS-PLANE',
      description:
        'Four-throw cross-plane crankshaft with counterweighted webs, polished journals and a tuned viscous damper. Camshafts are driven at exactly half crank speed.',
      specs: ['82 mm stroke', 'Five main bearings', 'Viscous damper', '90° firing intervals'],
      group: partGroup,
      explode: [0, 0, 0],
      shellMaterials: [],
      anchor: [0.13, 0.075, 0.12],
    });
    this.crankPart = part;
  }

  // -------------------------------------------------------------------------
  // Pistons and connecting rods
  // -------------------------------------------------------------------------
  _buildPistonsAndRods() {
    const m = this.mats;
    const partGroup = new THREE.Group();
    this.root.add(partGroup);

    const pistonMat = m.machinedAluminum(0xb3b5b1);
    const skirtMat = m.standard(0x8a8d8a, {
      roughness: 0.38,
      metalness: 0.9,
      roughnessMap: m.brushRoughness,
      normalMap: m.brushNormal,
      normalScale: 0.2,
      envMapIntensity: 1.1,
    });
    const crownMat = m.standard(0x4f5050, { roughness: 0.68, metalness: 0.65 });
    const ringMat = m.darkSteel(0x3c3f41);
    const pinMat = m.chrome(0xc2c4c1);
    const rodMat = m.forgedSteel(0x8b9094);
    const rodDark = m.darkSteel(0x5f656a);
    const boltMat = m.darkSteel(0xa0a3a2);

    const pistonProfile = [
      new THREE.Vector2(0, -0.03),
      new THREE.Vector2(0.037, -0.03),
      new THREE.Vector2(0.0445, -0.025),
      new THREE.Vector2(0.0453, 0.022),
      new THREE.Vector2(0.045, 0.032),
      new THREE.Vector2(0.0415, 0.0355),
      new THREE.Vector2(0.0, 0.0355),
    ];
    const pistonGeo = new THREE.LatheGeometry(pistonProfile, 40);

    const ringGeo = new THREE.TorusGeometry(0.0449, 0.00135, 6, 44);
    const wristPinGeo = new THREE.CylinderGeometry(0.0118, 0.0118, 0.066, 20);
    wristPinGeo.rotateX(Math.PI / 2);

    const beamShape = new THREE.Shape();
    beamShape.moveTo(-0.0145, 0.026);
    beamShape.quadraticCurveTo(-0.018, 0.08, -0.011, 0.132);
    beamShape.lineTo(0.011, 0.132);
    beamShape.quadraticCurveTo(0.018, 0.08, 0.0145, 0.026);
    beamShape.closePath();
    const beamGeo = extrudeCentered(beamShape, 0.017, 0.0025, 2, 10);
    const bigEndGeo = ringGeometry(0.031, 0.0235, 0.027, 0.0018);
    const smallEndGeo = ringGeometry(0.0165, 0.0118, 0.025, 0.0014);

    const cylinderRecords = [...CYLINDER_BY_BANK.left, ...CYLINDER_BY_BANK.right];
    for (const cyl of cylinderRecords) {
      const pistonGroup = new THREE.Group();
      pistonGroup.rotation.z = cyl.rotZ;
      partGroup.add(pistonGroup);

      const body = new THREE.Mesh(pistonGeo, pistonMat);
      body.castShadow = true;
      body.receiveShadow = true;
      pistonGroup.add(body);

      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.0428, 0.0444, 0.0022, 36), crownMat);
      crown.position.y = 0.0355;
      crown.castShadow = true;
      pistonGroup.add(crown);

      // Valve reliefs.
      for (const x of [-0.021, 0.021]) {
        const relief = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 0.0018, 20), crownMat);
        relief.position.set(x, 0.0362, 0);
        pistonGroup.add(relief);
      }

      for (const [y, mat] of [
        [0.018, ringMat],
        [0.0235, ringMat],
        [0.029, ringMat],
      ]) {
        const ring = new THREE.Mesh(ringGeo, mat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = y;
        pistonGroup.add(ring);
      }

      const pin = new THREE.Mesh(wristPinGeo, pinMat);
      pin.castShadow = true;
      pistonGroup.add(pin);

      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.0449, 0.043, 0.013, 28, 1, true), skirtMat);
      skirt.position.y = -0.0225;
      skirt.castShadow = true;
      pistonGroup.add(skirt);

      partGroup.add(pistonGroup);
      this.moving.pistons.push({ group: pistonGroup, cylinder: cyl });

      const rodGroup = new THREE.Group();
      partGroup.add(rodGroup);
      const bigEnd = new THREE.Mesh(bigEndGeo, rodMat);
      bigEnd.castShadow = true;
      rodGroup.add(bigEnd);
      const smallEnd = new THREE.Mesh(smallEndGeo, rodMat);
      smallEnd.position.y = DIM.rodLength;
      smallEnd.castShadow = true;
      rodGroup.add(smallEnd);
      const beam = new THREE.Mesh(beamGeo, rodMat);
      beam.castShadow = true;
      rodGroup.add(beam);
      for (const z of [-0.0105, 0.0105]) {
        const flange = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.096, 0.0035), rodDark);
        flange.position.set(0, 0.073, z);
        rodGroup.add(flange);
      }
      const capBolts = [];
      for (const x of [-0.019, 0.019]) {
        capBolts.push({
          position: new THREE.Vector3(x, -0.024, 0),
          quaternion: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI),
        });
      }
      rodGroup.add(boltField(capBolts, boltMat));

      this.moving.rods.push({ group: rodGroup, cylinder: cyl });
    }

    const part = this.registry.add('pistons', {
      name: 'Pistons & Connecting Rods',
      subtitle: 'FORGED 2618 ALUMINUM / STEEL',
      description:
        'Eight forged pistons with three-ring packs and full-floating wrist pins, linked to the crank by shot-peened I-beam rods. Slider-crank geometry is solved every frame.',
      specs: ['92 mm forged pistons', 'Full-floating pins', 'I-beam rods', 'FEA-optimized caps'],
      group: partGroup,
      explode: [0, 0, 0],
      shellMaterials: [],
      anchor: [0.0, 0.25, 0.02],
    });
    this.pistonsPart = part;
  }

  // -------------------------------------------------------------------------
  // Flywheel
  // -------------------------------------------------------------------------
  _buildFlywheel() {
    const m = this.mats;
    const group = new THREE.Group();
    this.root.add(group);
    const rotor = new THREE.Group();
    group.add(rotor);
    this.moving.flywheel = rotor;

    const steel = m.forgedSteel(0x8b8f92);
    const dark = m.darkSteel(0x5b5f62);
    const gear = m.darkSteel(0x4e5356);
    const chrome = m.chrome(0xaeb0ad);

    const face = zCylinder(0.118, 0.118, 0.024, steel, 48);
    face.position.z = 0.262;
    face.castShadow = true;
    rotor.add(face);
    const machinedFace = zCylinder(0.103, 0.103, 0.004, m.machinedAluminum(0xc1c0ba), 44);
    machinedFace.position.z = 0.276;
    rotor.add(machinedFace);

    const ring = new THREE.Mesh(gearGeometry(0.121, 0.021, 88, 0.006), gear);
    ring.position.z = 0.262;
    ring.castShadow = true;
    rotor.add(ring);

    const hub = zCylinder(0.045, 0.045, 0.035, dark, 28);
    hub.position.z = 0.252;
    rotor.add(hub);

    const bolts = [];
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      bolts.push({
        position: new THREE.Vector3(Math.cos(a) * 0.052, Math.sin(a) * 0.052, 0.281),
        quaternion: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2),
      });
    }
    rotor.add(boltField(bolts, m.darkSteel(0x939695)));

    // Timing mark.
    addMesh(rotor, roundedBox(0.0035, 0.026, 0.002, 0.001, 1), chrome, [0, 0.096, 0.2805]);

    this.registry.add('flywheel', {
      name: 'Flywheel',
      subtitle: 'BILLET STEEL · 88-TOOTH RING GEAR',
      description:
        'Machined steel flywheel carrying the starter ring gear and dyno coupling face. Its inertia smooths each power pulse at the dyno input.',
      specs: ['11.2 kg', '88-tooth ring gear', 'SFI-rated', 'Zero-balance'],
      group,
      explode: [0, 0, 0.29],
      shellMaterials: [],
      anchor: [0.0, 0.1, 0.26],
    });
  }

  // -------------------------------------------------------------------------
  // Cylinder heads, cam covers, valvetrain
  // -------------------------------------------------------------------------
  _buildTopEnds() {
    const m = this.mats;
    this.heads = {};
    this.bankRoots = {};
    this.portLocations = {};

    for (const bank of BANKS) {
      const bankRoot = new THREE.Group();
      bankRoot.rotation.z = bank.rotZ;
      this.root.add(bankRoot);
      this.bankRoots[bank.id] = bankRoot;

      const head = buildHeadAssembly({
        materials: m,
        bank,
        cylinders: CYLINDER_BY_BANK[bank.id],
        registry: this.registry,
        bankRoot,
      });
      this.heads[bank.id] = head;
      this.moving.cams.push(...head.camGroups.map((cam) => ({ ...cam, bank: bank.id })));

      const inboard = bank.side === 1 ? -1 : 1;
      const outboard = -inboard;
      const ports = (head.portPoints = {
        intake: [],
        exhaust: [],
      });
      for (const cyl of CYLINDER_BY_BANK[bank.id]) {
        const intake = bankPoint(bank.side, inboard * 0.134, 0.285, cyl.z);
        const exhaust = bankPoint(bank.side, outboard * 0.134, 0.285, cyl.z);
        ports.intake.push({ point: intake, cylinder: cyl });
        ports.exhaust.push({ point: exhaust, cylinder: cyl });
      }
    }
  }

  // -------------------------------------------------------------------------
  // Intake manifold
  // -------------------------------------------------------------------------
  _buildIntake() {
    const m = this.mats;
    const group = new THREE.Group();
    this.root.add(group);
    const shell = [];

    const cast = m.standard(0x25292c, { roughness: 0.42, metalness: 0.08, envMapIntensity: 0.75 }); // black composite
    const satin = m.standard(0x2d3235, { roughness: 0.34, metalness: 0.1, envMapIntensity: 0.85 }); // satin composite trim
    const alu = m.castAluminum(0xb5b8b7);
    const dark = m.darkSteel(0x5b6062);
    const rubber = m.rubber(0x131517);
    const brass = m.standard(0xb78b45, { roughness: 0.32, metalness: 1, envMapIntensity: 1.3 });
    const orange = m.plastic(0x1d2022, 0.4);
    const boltMat = m.darkSteel(0x898d8e);
    shell.push(cast, satin, alu);

    // Cast log plenum with a composite top spine.
    const log = zCylinder(0.062, 0.062, 0.3, cast, 36);
    log.position.set(0, 0.412, 0.035);
    log.scale.set(1.4, 0.82, 1);
    group.add(log);
    for (const z of [-0.115, 0.185]) {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.062, 24, 16), cast);
      dome.scale.set(1.4, 0.82, 0.52);
      dome.position.set(0, 0.412, z);
      group.add(dome);
    }
    for (const z of [-0.095, -0.035, 0.025, 0.085, 0.145]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.0035, 6, 36), satin);
      band.scale.set(1.4, 0.82, 1);
      band.rotation.x = Math.PI / 2;
      band.position.set(0, 0.412, z);
      group.add(band);
    }
    const plenumTopMat = m.standard(0x23272a, { roughness: 0.62, metalness: 0.04, envMapIntensity: 0.4 });
    shell.push(plenumTopMat);
    addMesh(group, roundedBox(0.17, 0.02, 0.272, 0.01, 4), plenumTopMat, [0, 0.4605, 0.035]);
    for (const x of [-0.05, 0.05]) {
      addMesh(group, roundedBox(0.006, 0.005, 0.258, 0.002, 2), satin, [x * 1.5, 0.4725, 0.035]);
    }
    for (const z of [-0.098, 0.168]) {
      addMesh(group, roundedBox(0.152, 0.005, 0.01, 0.002, 2), satin, [0, 0.4725, z]);
    }
    addMesh(group, roundedBox(0.16, 0.014, 0.31, 0.006, 3), satin, [0, 0.352, 0.035]);

    // Throttle body and intake boot.
    const throttle = new THREE.Group();
    throttle.position.set(0, 0.425, -0.152);
    group.add(throttle);
    const tb = zCylinder(0.056, 0.056, 0.06, alu, 32);
    tb.castShadow = true;
    throttle.add(tb);
    const tbRing = zCylinder(0.06, 0.06, 0.009, dark, 32);
    tbRing.position.z = 0.025;
    throttle.add(tbRing);
    const butterfly = zCylinder(0.049, 0.049, 0.002, m.darkSteel(0x2b3031), 28);
    butterfly.position.z = -0.026;
    throttle.add(butterfly);
    const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.09, 10), dark);
    spindle.rotation.z = Math.PI / 2;
    spindle.position.set(0, 0, -0.026);
    throttle.add(spindle);
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.045, 20), m.plastic(0x1a1c1d, 0.34));
    motor.rotation.z = Math.PI / 2;
    motor.position.set(0.055, 0.028, 0.005);
    throttle.add(motor);

    // Black intake duct: smooth throat, corrugated bellows, aluminium bellmouth.
    const ductGroup = new THREE.Group();
    ductGroup.position.set(0, 0.425, -0.185);
    group.add(ductGroup);
    const ductMat = m.standard(0x2a2e31, { roughness: 0.75, metalness: 0.0, envMapIntensity: 0.4 });
    const throat = zCylinder(0.0525, 0.0525, 0.05, ductMat, 32);
    ductGroup.add(throat);
    for (let i = 0; i < 4; i += 1) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0555, 0.0042, 8, 36), ductMat);
      ring.position.z = -0.036 - i * 0.0105;
      ductGroup.add(ring);
    }
    const bellows = zCylinder(0.0535, 0.0535, 0.045, ductMat, 32);
    bellows.position.z = -0.045;
    ductGroup.add(bellows);
    const bell = latheZ(
      [
        new THREE.Vector2(0.052, 0.0),
        new THREE.Vector2(0.056, -0.012),
        new THREE.Vector2(0.059, -0.014),
        new THREE.Vector2(0.062, -0.02),
        new THREE.Vector2(0.0605, -0.02),
        new THREE.Vector2(0.0535, -0.0),
      ],
      m.standard(0x3a3f43, { roughness: 0.5, metalness: 0.1, envMapIntensity: 0.7 }),
      40,
    );
    bell.position.z = -0.068;
    bell.material.side = THREE.DoubleSide;
    ductGroup.add(bell);
    for (const z of [0.022, -0.06]) {
      const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.0575, 0.0035, 6, 36), m.chrome(0xa9acab));
      clamp.position.z = z;
      ductGroup.add(clamp);
    }

    // Runners, paired to the intake ports of each head.
    for (const bank of BANKS) {
      const head = this.heads[bank.id];
      head.portPoints.intake.forEach(({ point, cylinder }, i) => {
        const normal = bankPoint(bank.side, (bank.side === 1 ? -1 : 1) * 1, 0, 0).normalize();
        const centerX = bank.side * 0.055;
        const points = [
          new THREE.Vector3(centerX, 0.386, cylinder.z),
          new THREE.Vector3(bank.side * 0.09, 0.372, cylinder.z),
          new THREE.Vector3(bank.side * 0.13, 0.325, cylinder.z),
          point.clone().addScaledVector(normal, 0.045),
          point.clone(),
        ];
        const runner = new THREE.Mesh(pipeGeometry(points, 0.0205, 16, 52), cast);
        runner.castShadow = true;
        group.add(runner);

        const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.012, 20), cast);
        flange.quaternion.setFromUnitVectors(UP, normal);
        flange.position.copy(point).addScaledVector(normal, 0.006);
        flange.castShadow = true;
        group.add(flange);
        const studs = [];
        for (const offset of [-0.022, 0.022]) {
          const tangent = new THREE.Vector3(0, 1, 0).cross(normal).normalize();
          studs.push({
            position: point.clone().addScaledVector(normal, 0.016).addScaledVector(tangent, offset),
            quaternion: new THREE.Quaternion().setFromUnitVectors(UP, normal),
          });
        }
        group.add(boltField(studs, boltMat));

        // Injector boss and fuel rail feed.
        const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.032, 12), satin);
        boss.position.copy(points[2]).add(new THREE.Vector3(0, 0.023, 0));
        boss.quaternion.setFromUnitVectors(UP, new THREE.Vector3(0.35, 0.9, 0).normalize());
        group.add(boss);
      });
    }

    // Fuel rails and injectors.
    for (const bank of BANKS) {
      const railGroup = new THREE.Group();
      group.add(railGroup);
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.425, 16), alu);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(bank.side * 0.1, 0.345, 0.0);
      rail.castShadow = true;
      railGroup.add(rail);
      for (const cyl of CYLINDER_BY_BANK[bank.id]) {
        const connector = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.026, 12), orange);
        connector.position.set(bank.side * 0.1, 0.363, cyl.z + 0.032);
        railGroup.add(connector);
        const injector = new THREE.Mesh(new THREE.CylinderGeometry(0.0072, 0.0072, 0.05, 10), dark);
        injector.position.set(bank.side * 0.102, 0.323, cyl.z + 0.032);
        injector.rotation.z = bank.side * 0.28;
        railGroup.add(injector);
      }
      const feed = makeHose(
        [
          new THREE.Vector3(bank.side * 0.1, 0.345, 0.2),
          new THREE.Vector3(bank.side * 0.15, 0.36, 0.29),
          new THREE.Vector3(bank.side * 0.13, 0.43, 0.25),
          new THREE.Vector3(bank.side * 0.055, 0.44, 0.15),
        ],
        0.0075,
        m.standard(0x2a2d2e, { roughness: 0.7, metalness: 0.15 }),
      );
      group.add(feed);
    }

    // Vacuum block and MAP sensor.
    addMesh(group, roundedBox(0.05, 0.03, 0.055, 0.007, 2), m.plastic(0x30353a, 0.4), [0, 0.43, 0.19]);
    const mapSensor = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.02, 14), m.plastic(0x1d2021, 0.3));
    mapSensor.rotation.x = Math.PI / 2;
    mapSensor.position.set(0.04, 0.45, 0.19);
    group.add(mapSensor);

    const plenumBolts = [];
    for (const x of [-0.06, 0.06]) {
      for (const z of [-0.085, 0.035, 0.155]) {
        plenumBolts.push({ position: new THREE.Vector3(x * 1.4, 0.4715, z) });
      }
    }
    group.add(boltField(plenumBolts, boltMat));

    // Machined displacement badge.
    const badgeTex = makeLabelTexture(['4.4 V8'], {
      width: 512,
      height: 192,
      bg: '#1a1c1d',
      fg: '#ddd8c9',
      accent: '#c75d24',
      stripe: false,
      align: 'center',
    });
    const badgeMat = new THREE.MeshStandardMaterial({
      map: badgeTex,
      roughness: 0.55,
      metalness: 0.05,
      envMapIntensity: 0.4,
    });
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.045), badgeMat);
    badge.rotation.set(-Math.PI / 2, 0, Math.PI);
    badge.position.set(0, 0.4735, -0.045);
    group.add(badge);
    shell.push(badgeMat);

    const part = this.registry.add('intake', {
      name: 'Intake Manifold',
      subtitle: 'COMPOSITE · 8 RUNNERS',
      description:
        'Black glass-filled composite intake with a central plenum, port-matched runners, electronic throttle body and eight fuel injectors. The cone filter feeds cool air from the front of the cell.',
      specs: ['8 tuned runners', 'Electronic throttle', 'Port injection', 'Cone filter'],
      group,
      explode: [0, 0.42, -0.03],
      shellMaterials: shell,
      anchor: [0, 0.43, 0.03],
    });
    this.intakePart = part;
  }

  // -------------------------------------------------------------------------
  // Exhaust headers
  // -------------------------------------------------------------------------
  _buildExhaust() {
    const m = this.mats;
    this.headers = {};

    for (const bank of BANKS) {
      const group = new THREE.Group();
      this.root.add(group);
      const side = bank.side;
      const pipeMat = m.stainless(0xb6b0a5);
      const heatMat = m.standard(0x9a9488, {
        roughness: 0.34,
        metalness: 1,
        envMapIntensity: 1.2,
      });
      const flangeMat = m.machinedAluminum(0xa8a9a3);
      const dark = m.darkSteel(0x606568);
      const boltMat = m.darkSteel(0x8b8e8c);
      const shell = [pipeMat, heatMat, flangeMat];

      const head = this.heads[bank.id];
      const outboard = bank.side === 1 ? 1 : -1;
      const normal = bankPoint(side, outboard * 1, 0, 0).normalize();
      const collector = new THREE.Vector3(side * 0.318, -0.058, 0.405);

      head.portPoints.exhaust.forEach(({ point, cylinder }, i) => {
        const p0 = point.clone();
        const p1 = point.clone().addScaledVector(normal, 0.055).add(new THREE.Vector3(0, -0.032, 0));
        const p2 = new THREE.Vector3(
          side * (0.278 + i * 0.006),
          -0.005 - i * 0.003,
          cylinder.z + 0.038,
        );
        const p3 = new THREE.Vector3(
          side * (0.302 + i * 0.004),
          -0.04 - i * 0.003,
          cylinder.z + 0.115 + Math.abs(cylinder.index - 1.5) * 0.015,
        );
        const p4 = collector.clone().add(new THREE.Vector3(0, 0.004 + i * 0.003, -0.04 + i * 0.01));
        const points = [p0, p1, p2, p3, p4];
        const pipe = new THREE.Mesh(pipeGeometry(points, 0.0185, 14, 64), pipeMat);
        pipe.castShadow = true;
        group.add(pipe);

        // Port flange and gasket.
        const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.011, 20), flangeMat);
        flange.quaternion.setFromUnitVectors(UP, normal);
        flange.position.copy(p0).addScaledVector(normal, 0.004);
        flange.castShadow = true;
        group.add(flange);
        const gasket = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.003, 20), m.rubber(0x222120));
        gasket.quaternion.setFromUnitVectors(UP, normal);
        gasket.position.copy(p0).addScaledVector(normal, 0.0105);
        group.add(gasket);

        const tangent = new THREE.Vector3(0, 1, 0).cross(normal).normalize();
        const studs = [];
        for (const offset of [-0.023, 0.023]) {
          studs.push({
            position: p0.clone().addScaledVector(normal, 0.018).addScaledVector(tangent, offset),
            quaternion: new THREE.Quaternion().setFromUnitVectors(UP, normal),
          });
        }
        group.add(boltField(studs, boltMat));

        // Heat-tinted collar just off the port.
        const collarDir = p1.clone().sub(p0).normalize();
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0225, 0.0205, 0.05, 16), heatMat);
        collar.quaternion.setFromUnitVectors(UP, collarDir);
        collar.position.copy(p0).addScaledVector(collarDir, 0.035);
        group.add(collar);
      });

      const collectorMesh = zCylinder(0.034, 0.057, 0.17, pipeMat, 30);
      collectorMesh.position.copy(collector).add(new THREE.Vector3(0, 0, 0.085));
      collectorMesh.castShadow = true;
      group.add(collectorMesh);

      const outletMat = m.standard(0x343a3b, {
        roughness: 0.62,
        metalness: 0.72,
        envMapIntensity: 0.55,
      });
      const tailPoints = [
        collector.clone().add(new THREE.Vector3(0, 0, 0.155)),
        new THREE.Vector3(side * 0.34, -0.12, 0.55),
        new THREE.Vector3(side * 0.345, -0.21, 0.6),
      ];
      const tail = new THREE.Mesh(pipeGeometry(tailPoints, 0.032, 16, 36), outletMat);
      tail.castShadow = true;
      group.add(tail);
      const clampBand = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.0045, 6, 22), dark);
      clampBand.position.set(side * 0.34, -0.113, 0.553);
      clampBand.rotation.x = 0.5;
      group.add(clampBand);
      shell.push(outletMat);

      const o2 = zCylinder(0.0095, 0.0095, 0.04, m.standard(0xb48a52, { roughness: 0.38, metalness: 1 }), 12);
      o2.rotation.z = Math.PI / 2;
      o2.position.set(collector.x + side * 0.022, collector.y, collector.z + 0.09);
      group.add(o2);

      const spring = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0022, 5, 16), dark);
      spring.position.copy(collector).add(new THREE.Vector3(0, 0.055, 0.03));
      spring.rotation.x = Math.PI / 2;
      group.add(spring);

      const part = this.registry.add(`header-${bank.id}`, {
        name: `Exhaust Header — ${bank.label.replace(' BANK', '')}`,
        subtitle: 'TIG-WELDED STAINLESS',
        description:
          'Four-into-one stainless header with equal-length primaries, mandrel bends and a merged collector. Heat discoloration near the flange is from dyno break-in.',
        specs: ['Equal-length primaries', 'Stainless steel', 'O2 sensor boss', 'Heat-tinted'],
        group,
        explode: [side * 0.38, 0.12, 0.03],
        shellMaterials: shell,
        anchor: [side * 0.32, -0.02, 0.15],
      });
      this.headers[bank.id] = { part, group };
    }
  }

  // -------------------------------------------------------------------------
  // Front accessory drive and timing cover
  // -------------------------------------------------------------------------
  _buildFrontDrive() {
    const m = this.mats;
    const group = new THREE.Group();
    this.root.add(group);
    const shell = [];

    const coverMat = m.castAluminum(0xaeb2b2);
    const machined = m.machinedAluminum(0xc6c7c2);
    const dark = m.darkSteel(0x5a5f61);
    const pulleyMat = m.paint(0x3d4247, { roughness: 0.48, metalness: 0.3, clearcoat: 0.2 });
    const rubber = m.rubber(0x111315);
    const boltMat = m.darkSteel(0x9a9d9c);
    shell.push(coverMat, machined);

    // One-piece V-shaped timing cover.
    const coverShape = new THREE.Shape();
    coverShape.moveTo(-0.175, -0.155);
    coverShape.lineTo(-0.182, -0.055);
    coverShape.quadraticCurveTo(-0.184, 0.11, -0.163, 0.19);
    coverShape.quadraticCurveTo(-0.151, 0.232, -0.105, 0.243);
    coverShape.quadraticCurveTo(-0.062, 0.251, -0.038, 0.216);
    coverShape.lineTo(-0.015, 0.148);
    coverShape.quadraticCurveTo(0, 0.126, 0.015, 0.148);
    coverShape.lineTo(0.038, 0.216);
    coverShape.quadraticCurveTo(0.062, 0.251, 0.105, 0.243);
    coverShape.quadraticCurveTo(0.151, 0.232, 0.163, 0.19);
    coverShape.quadraticCurveTo(0.184, 0.11, 0.182, -0.055);
    coverShape.lineTo(0.175, -0.155);
    coverShape.quadraticCurveTo(0.163, -0.188, 0.103, -0.193);
    coverShape.lineTo(-0.103, -0.193);
    coverShape.quadraticCurveTo(-0.163, -0.188, -0.175, -0.155);
    coverShape.closePath();
    addMesh(
      group,
      extrudeCentered(coverShape, 0.036, 0.005, 2, 28),
      coverMat,
      [0, 0, -0.27],
    );
    // Machined perimeter segments and ribs.
    addMesh(group, roundedBox(0.3, 0.013, 0.012, 0.004, 2), machined, [0, -0.182, -0.289]);
    addMesh(group, roundedBox(0.013, 0.18, 0.012, 0.004, 2), machined, [-0.169, -0.08, -0.289]);
    addMesh(group, roundedBox(0.013, 0.18, 0.012, 0.004, 2), machined, [0.169, -0.08, -0.289]);
    for (const s of [-1, 1]) {
      const rib = addMesh(
        group,
        roundedBox(0.17, 0.015, 0.01, 0.004, 2),
        machined,
        [s * 0.083, 0.184, -0.29],
      );
      rib.rotation.z = -s * 0.64;
      for (const x of [0.075, 0.125]) {
        addMesh(group, roundedBox(0.011, 0.16, 0.01, 0.003, 2), machined, [s * x, -0.03, -0.289]);
      }
    }
    addMesh(group, roundedBox(0.25, 0.01, 0.012, 0.003, 2), machined, [0, -0.095, -0.291]);

    const coverBolts = [];
    const boltQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
    for (const x of [-0.158, 0.158]) {
      for (const y of [-0.13, -0.06, 0.01, 0.08, 0.15]) {
        coverBolts.push({ position: new THREE.Vector3(x, y, -0.291), quaternion: boltQuat });
      }
    }
    for (const x of [-0.10, -0.045, 0.045, 0.10]) {
      coverBolts.push({ position: new THREE.Vector3(x, 0.225, -0.291), quaternion: boltQuat });
      coverBolts.push({ position: new THREE.Vector3(x, -0.175, -0.291), quaternion: boltQuat });
    }
    group.add(boltField(coverBolts, boltMat));

    // Cast-in inspection plate on the lower cover (bare aluminium).
    addMesh(group, roundedBox(0.165, 0.055, 0.012, 0.004, 2), machined, [0, -0.142, -0.293]);
    for (const x of [-0.071, 0.071]) {
      for (const y of [-0.162, -0.122]) {
        addMesh(group, new THREE.CylinderGeometry(0.006, 0.006, 0.008, 10), boltMat, [x, y, -0.299], [Math.PI / 2, 0, 0]);
      }
    }

    // Water pump housing and rotating pulley.
    const pumpBody = zCylinder(0.071, 0.071, 0.055, coverMat, 32);
    pumpBody.position.set(0, 0.155, -0.302);
    pumpBody.castShadow = true;
    group.add(pumpBody);
    for (let i = 0; i < 5; i += 1) {
      const r = 0.073 - i * 0.004;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0024, 5, 32), machined);
      ring.position.set(0, 0.155, -0.278 - i * 0.007);
      group.add(ring);
    }
    const pumpPulleyGroup = new THREE.Group();
    pumpPulleyGroup.position.set(0, 0.155, -0.362);
    group.add(pumpPulleyGroup);
    const pumpPulley = zCylinder(0.052, 0.052, 0.034, pulleyMat, 32);
    pumpPulley.castShadow = true;
    pumpPulleyGroup.add(pumpPulley);
    for (const z of [-0.378, -0.362, -0.346]) {
      const groove = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.0022, 5, 32), dark);
      groove.position.z = z + 0.362;
      pumpPulleyGroup.add(groove);
    }
    this.moving.accessoryPulleys.push({ group: pumpPulleyGroup, ratio: 1.18 });

    // Alternator with fins.
    const altGroup = new THREE.Group();
    altGroup.position.set(0.245, 0.005, -0.325);
    group.add(altGroup);
    const altBody = zCylinder(0.055, 0.055, 0.10, m.castAluminum(0x73797a), 32);
    altBody.castShadow = true;
    altGroup.add(altBody);
    for (let i = 0; i < 9; i += 1) {
      const fin = new THREE.Mesh(new THREE.TorusGeometry(0.057, 0.003, 5, 32), machined);
      fin.position.z = -0.038 + i * 0.0095;
      altGroup.add(fin);
    }
    addMesh(altGroup, roundedBox(0.13, 0.035, 0.2, 0.008, 2), dark, [-0.04, -0.03, 0.035]);
    const altPulleyGroup = new THREE.Group();
    altPulleyGroup.position.set(0, 0, -0.045);
    altGroup.add(altPulleyGroup);
    const altPulley = zCylinder(0.043, 0.043, 0.03, pulleyMat, 28);
    altPulleyGroup.add(altPulley);
    for (const z of [-0.014, 0, 0.014]) {
      const groove = new THREE.Mesh(new THREE.TorusGeometry(0.039, 0.0018, 5, 28), dark);
      groove.position.z = z;
      altPulleyGroup.add(groove);
    }
    this.moving.accessoryPulleys.push({ group: altPulleyGroup, ratio: 2.4 });

    // Tensioner.
    const tensioner = new THREE.Group();
    tensioner.position.set(-0.12, -0.035, -0.338);
    group.add(tensioner);
    const tensBody = zCylinder(0.04, 0.04, 0.026, dark, 28);
    tensioner.add(tensBody);
    addMesh(tensioner, roundedBox(0.1, 0.026, 0.014, 0.006, 2), machined, [0.04, 0.01, 0]);

    // Flat serpentine belt.
    const beltPoints = [
      new THREE.Vector3(0.0, -0.082, 0),
      new THREE.Vector3(0.12, -0.07, 0),
      new THREE.Vector3(0.245, -0.052, 0),
      new THREE.Vector3(0.3, 0.005, 0),
      new THREE.Vector3(0.245, 0.061, 0),
      new THREE.Vector3(0.19, 0.115, 0),
      new THREE.Vector3(0.058, 0.19, 0),
      new THREE.Vector3(0.0, 0.208, 0),
      new THREE.Vector3(-0.058, 0.19, 0),
      new THREE.Vector3(-0.08, 0.07, 0),
      new THREE.Vector3(-0.08, 0.0, 0),
    ].map((p) => p.clone().setZ(0));
    const belt = new THREE.Mesh(beltFromPoints(beltPoints, 0.014, 0.006), rubber);
    belt.position.z = -0.369;
    belt.castShadow = true;
    group.add(belt);

    // Belt guard bracket.
    addMesh(group, roundedBox(0.02, 0.25, 0.035, 0.004, 2), dark, [0.33, 0.04, -0.34]);

    const part = this.registry.add('front-drive', {
      name: 'Front Accessory Drive',
      subtitle: 'TIMING COVER · SERPENTINE',
      description:
        'Cast timing cover with crank-driven water pump, 180 A alternator and automatic tensioner. A single serpentine belt runs the accessory drive.',
      specs: ['Serpentine belt', '180 A alternator', 'Water pump', 'Automatic tensioner'],
      group,
      explode: [0, 0.04, -0.36],
      shellMaterials: shell,
      anchor: [0, 0.18, -0.29],
    });
    this.frontDrivePart = part;
  }

  // -------------------------------------------------------------------------
  // Loose details
  // -------------------------------------------------------------------------
  _buildDetails() {
    const m = this.mats;
    const group = new THREE.Group();
    this.root.add(group);

    // Ground strap from block to stand.
    const strapMat = m.standard(0x9a6d3d, {
      roughness: 0.5,
      metalness: 0.9,
      envMapIntensity: 0.9,
    });
    const strapPoints = [
      new THREE.Vector3(0.17, -0.113, 0.17),
      new THREE.Vector3(0.23, -0.18, 0.2),
      new THREE.Vector3(0.31, -0.28, 0.19),
    ];
    group.add(makeHose(strapPoints, 0.006, strapMat));

    // Capped engine coolant ports for dyno service.
    for (const x of [-0.19, 0.19]) {
      addMesh(group, new THREE.CylinderGeometry(0.021, 0.021, 0.055, 14), m.darkSteel(0x34393a), [x, -0.005, -0.31], [Math.PI / 2, 0, 0]);
      addMesh(group, new THREE.CylinderGeometry(0.026, 0.026, 0.012, 14), m.paint(0x2a2e31, { roughness: 0.45, metalness: 0.3 }), [x, -0.005, -0.335], [Math.PI / 2, 0, 0]);
    }

    // Oil filter housing boss (cast aluminium) on the lower front cover.
    addMesh(group, roundedBox(0.09, 0.05, 0.05, 0.01, 3), m.castAluminum(0xaeb2b2), [0.12, -0.105, -0.31]);
    addMesh(group, new THREE.CylinderGeometry(0.02, 0.02, 0.03, 18), m.machinedAluminum(0xc8c9c4), [0.12, -0.135, -0.318]);

    // Coolant hoses: thermostat neck on top of the front cover to the radiator port, and a lower return.
    const hoseMat = m.rubber(0x20242a);
    const clampMat = m.chrome(0xa9acab);
    const upper = [
      new THREE.Vector3(0.0, 0.215, -0.30),
      new THREE.Vector3(-0.07, 0.262, -0.33),
      new THREE.Vector3(-0.16, 0.255, -0.36),
      new THREE.Vector3(-0.235, 0.18, -0.36),
    ];
    group.add(makeHose(upper, 0.014, hoseMat));
    const lower = [
      new THREE.Vector3(0.115, -0.17, -0.31),
      new THREE.Vector3(0.2, -0.2, -0.36),
      new THREE.Vector3(0.27, -0.14, -0.37),
    ];
    group.add(makeHose(lower, 0.0165, hoseMat));
    for (const p of [upper[0], upper[3], lower[0], lower[2]]) {
      const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.0205, 0.0028, 6, 18), clampMat);
      clamp.position.copy(p);
      clamp.lookAt(p.x + 0.001, p.y - 0.5, p.z);
      group.add(clamp);
    }
    // Thermostat neck casting.
    addMesh(group, new THREE.CylinderGeometry(0.026, 0.026, 0.05, 20), m.castAluminum(0xb2b6b6), [0.0, 0.205, -0.285]);
    // Knock/coolant temperature sensors (black body, grey tip).
    for (const [x, y, z] of [[-0.152, 0.07, -0.265], [0.152, 0.07, -0.265]]) {
      addMesh(group, new THREE.CylinderGeometry(0.0085, 0.0085, 0.028, 12), m.plastic(0x30353a, 0.5), [x, y, z - 0.02], [Math.PI / 2, 0, 0]);
    }
    this.detailGroup = group;
  }

  update(dt, rpm) {
    const motion = (rpm / 60) * Math.PI * 2 * dt;
    this.crankAngle += motion;
    if (this.crankAngle > Math.PI * 1e6) this.crankAngle %= Math.PI * 2;

    this.crankRotor.rotation.z = this.crankAngle;
    if (this.moving.flywheel) this.moving.flywheel.rotation.z = this.crankAngle;
    for (const pulley of this.moving.accessoryPulleys) {
      pulley.group.rotation.z = this.crankAngle * pulley.ratio;
    }

    for (const rod of this.moving.rods) {
      const kin = pistonKinematics(rod.cylinder, this.crankAngle);
      rod.group.position.copy(kin.rodBigEnd);
      rod.group.quaternion.setFromUnitVectors(UP, kin.rodDirection);
    }
    for (const piston of this.moving.pistons) {
      const kin = pistonKinematics(piston.cylinder, this.crankAngle);
      piston.group.position.copy(kin.wristPin);
    }
    for (const bank of BANKS) {
      updateValvetrain(this.heads[bank.id], this.crankAngle);
    }

    // A whisper of engine shake, isolated by the rubber mounts.
    const intensity = Math.min(1, Math.max(0, rpm) / DIM.redline);
    const shake = intensity > 0.01 ? intensity * 0.00045 : 0;
    this.root.position.x = Math.sin(this.crankAngle * 11) * shake;
    this.root.position.y = DIM.engineOriginY + Math.sin(this.crankAngle * 17 + 1.3) * shake * 0.55;
    this.root.rotation.z = Math.sin(this.crankAngle * 9) * shake * 0.18;
  }
}
