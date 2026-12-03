import * as THREE from 'three';
import { roundedBox, addMesh, boltField, makeHose } from '../kit/geometry.js';
import { makeLabelTexture } from '../kit/materials.js';

function beamBetween(a, b, width, depth, material) {
  const direction = new THREE.Vector3().subVectors(b, a);
  const length = direction.length();
  const mesh = new THREE.Mesh(roundedBox(width, length, depth, 0.006, 2), material);
  mesh.position.copy(a).addScaledVector(direction, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export class TestStand {
  constructor({ scene, materials, registry, outlets = [], plate = null }) {
    this.mats = materials;
    this.registry = registry;
    this.outlets = outlets;
    this.plate = plate ?? ['PRECISION DYNAMICS', 'ENGINE DYNAMOMETER · CELL 07', '900 Nm · 10,000 RPM'];
    this.root = new THREE.Group();
    scene.add(this.root);
    this.buildFrame();
    this.buildExtraction();
  }

  buildFrame() {
    const m = this.mats;
    const group = new THREE.Group();
    this.root.add(group);

    const orange = m.paint(0xc25f1f, {
      roughness: 0.46,
      clearcoat: 0.3,
      clearcoatRoughness: 0.32,
      metalness: 0.32,
      envMapIntensity: 0.8,
    });
    const frame = m.paint(0x343b3e, {
      roughness: 0.5,
      metalness: 0.55,
      clearcoat: 0.18,
      clearcoatRoughness: 0.4,
      envMapIntensity: 0.6,
    });
    const steel = m.darkSteel(0x4a5154);
    const dark = m.standard(0x252b2d, { roughness: 0.58, metalness: 0.7, envMapIntensity: 0.55 });
    const rubber = m.rubber(0x151718);
    const chrome = m.chrome(0xaeb0aa);
    const hazard = m.hazardMaterial();
    hazard.map.repeat.set(3, 1);

    // Anchored skid base.
    for (const x of [-0.52, 0.52]) {
      addMesh(group, roundedBox(0.15, 0.17, 2.3, 0.018, 3), frame, [x, 0.1, 0.35]);
      addMesh(group, roundedBox(0.17, 0.025, 2.34, 0.008, 2), dark, [x, 0.017, 0.35]);
      for (const z of [-0.68, 0.35, 1.38]) {
        addMesh(group, new THREE.CylinderGeometry(0.045, 0.055, 0.05, 14), chrome, [x, 0.028, z]);
        const anchors = [];
        for (const dx of [-0.045, 0.045]) {
          for (const dz of [-0.045, 0.045]) {
            anchors.push({ position: new THREE.Vector3(x + dx, 0.19, z + dz) });
          }
        }
        group.add(boltField(anchors, m.darkSteel(0x929694)));
      }
    }
    for (const z of [-0.77, 0.35, 1.47]) {
      addMesh(group, roundedBox(1.1, 0.14, 0.14, 0.014, 2), steel, [0, 0.1, z]);
    }
    addMesh(group, roundedBox(1.24, 0.13, 0.018, 0.004, 2), hazard, [0, 0.112, -0.854]);
    addMesh(group, roundedBox(1.24, 0.13, 0.018, 0.004, 2), hazard, [0, 0.112, 1.554]);

    // Two fabricated side pedestals.
    for (const x of [-1, 1]) {
      const px = x * 0.52;
      addMesh(group, roundedBox(0.17, 0.62, 0.28, 0.016, 3), frame, [px, 0.5, 0.33]);
      addMesh(group, roundedBox(0.2, 0.04, 0.32, 0.008, 2), dark, [px, 0.2, 0.33]);
      addMesh(group, roundedBox(0.012, 0.36, 0.2, 0.004, 2), orange, [px + Math.sign(x) * 0.088, 0.5, 0.33]);
      // Gusset from pedestal to skid.
      group.add(
        beamBetween(
          new THREE.Vector3(px, 0.22, 0.54),
          new THREE.Vector3(px, 0.48, 0.33),
          0.055,
          0.05,
          frame,
        ),
      );
      // Longitudinal support beam.
      addMesh(group, roundedBox(0.11, 0.1, 0.78, 0.01, 2), frame, [px, 0.84, 0.05]);
      // Front stabilizer post and diagonal brace (keeps the cradle open).
      addMesh(group, roundedBox(0.115, 0.66, 0.115, 0.012, 3), frame, [px, 0.49, -0.18]);
      addMesh(group, roundedBox(0.19, 0.035, 0.19, 0.008, 2), dark, [px, 0.185, -0.18]);
      addMesh(group, roundedBox(0.16, 0.025, 0.16, 0.006, 2), orange, [px, 0.826, -0.18]);
      addMesh(group, roundedBox(0.05, 0.09, 0.025, 0.004, 2), hazard, [px, 0.3, -0.241]);
      group.add(
        beamBetween(
          new THREE.Vector3(px, 0.2, -0.62),
          new THREE.Vector3(px, 0.7, -0.23),
          0.06,
          0.05,
          frame,
        ),
      );
      for (const dz of [-0.06, 0.06]) {
        addMesh(group, new THREE.CylinderGeometry(0.022, 0.022, 0.012, 12), chrome, [px, 0.205, -0.18 + dz], [Math.PI / 2, 0, 0]);
      }
      // Four arm supports to the engine brackets.
      for (const z of [-0.08, 0.08]) {
        group.add(
          beamBetween(
            new THREE.Vector3(px, 0.885, z),
            new THREE.Vector3(x * 0.228, 0.93, z),
            0.07,
            0.062,
            steel,
          ),
        );
        addMesh(group, roundedBox(0.105, 0.035, 0.13, 0.008, 2), dark, [x * 0.228, 0.944, z]);
        const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.055, 0.03, 20), rubber);
        puck.position.set(x * 0.228, 0.958, z);
        puck.castShadow = true;
        group.add(puck);
        addMesh(group, new THREE.CylinderGeometry(0.024, 0.024, 0.045, 12), chrome, [x * 0.228, 0.972, z]);
      }
      // Pedestal nameplate and lifting eye.
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.07), new THREE.MeshStandardMaterial({
        map: makeLabelTexture(['CELL 07', 'DYNO CRADLE'], {
          width: 512, height: 192, bg: '#202627', fg: '#d8d2c0', accent: '#c25f1f', stripe: false,
        }),
        roughness: 0.45,
        metalness: 0.45,
      }));
      plate.position.set(px - x * 0.086, 0.62, 0.33);
      plate.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2;
      plate.scale.x = -1;
      group.add(plate);
      const eye = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.012, 8, 20, Math.PI * 1.55), steel);
      eye.rotation.y = Math.PI / 2;
      eye.position.set(px + x * 0.06, 0.72, 0.18);
      group.add(eye);
    }

    // Cell data plate on the front crossbar.
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.11), new THREE.MeshStandardMaterial({
      map: makeLabelTexture(this.plate, {
        width: 512, height: 160, bg: '#202627', fg: '#d8d2c0', accent: '#c25f1f', stripe: true,
      }),
      roughness: 0.45,
      metalness: 0.5,
    }));
    plate.position.set(0, 0.12, -0.861);
    plate.rotation.y = Math.PI;
    plate.scale.x = -1;
    group.add(plate);

    // Rotating machinery warning.
    const warning = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.15), new THREE.MeshStandardMaterial({
      map: makeLabelTexture(['DANGER', 'ROTATING MACHINERY', 'KEEP CLEAR'], {
        width: 512, height: 256, bg: '#d9d3bd', fg: '#171818', accent: '#a93e1c',
      }),
      roughness: 0.6,
      metalness: 0.12,
    }));
    warning.position.set(0.34, 0.36, 1.56);
    warning.rotation.y = Math.PI;
    group.add(warning);

    this.registry.add('test-stand', {
      name: 'Engine Test Stand',
      subtitle: 'FABRICATED STEEL · CELL 07',
      description:
        'Anchored dyno cradle with two fabricated pedestals, four elastomer engine mounts and an open front for service access. The skid is rated for 900 Nm of reaction torque.',
      specs: ['900 Nm rated', '4-point isolation', 'Anchored skid', 'Safety-orange finish'],
      group,
      explode: [0, 0, 0],
      shellMaterials: [],
      anchor: [-0.4, 0.75, -0.55],
      category: 'TEST CELL',
    });
  }

  buildExtraction() {
    const m = this.mats;
    const group = new THREE.Group();
    this.root.add(group);
    const dark = m.darkSteel(0x4c5152);

    // Collection plenum under the headers.
    addMesh(group, roundedBox(0.98, 0.34, 0.48, 0.03, 3), dark, [0, 0.4, 1.02]);
    addMesh(group, roundedBox(1.0, 0.035, 0.5, 0.01, 2), m.darkSteel(0x5e6465), [0, 0.585, 1.02]);
    for (const x of [-0.4, -0.14, 0.14, 0.4]) {
      addMesh(group, roundedBox(0.02, 0.25, 0.5, 0.005, 2), m.darkSteel(0x5a6061), [x, 0.44, 1.02]);
    }

    // Flexible inlet hoses from the engine's exhaust outlets (world-space paths).
    for (const outlet of this.outlets) {
      const points = outlet.points;
      const hoseMat = m.standard(0x343a3b, { roughness: 0.72, metalness: 0.45 });
      const duct = new THREE.Mesh(makeHose(points, 0.036, hoseMat, 64).geometry, hoseMat);
      duct.castShadow = true;
      group.add(duct);
      const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
      for (let i = 0; i < 16; i += 1) {
        const p = curve.getPoint(i / 15);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.0038, 5, 16), m.darkSteel(0x545a5b));
        ring.position.copy(p);
        ring.rotation.x = Math.PI / 2;
        group.add(ring);
      }
      const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.041, 0.005, 6, 20), m.chrome(0xa8aaa5));
      clamp.position.copy(points[0]);
      clamp.rotation.x = 0.6;
      group.add(clamp);
    }
    this.extractionGroup = group;
  }

  update() {}
}
