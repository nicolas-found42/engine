import * as THREE from 'three';
import { DIM, CYLINDERS, mod } from './config.js';
import { buildBlock, buildPan, buildCrank, buildPistons, buildFlywheel, poseBottom } from './bottom.js';
import { buildHeads, poseTop } from './top.js';
import { buildIntake, buildExhaust, buildFrontDrive, buildDetails, poseExt } from './ext.js';

export class Engine {
  constructor({ scene, materials, registry }) {
    this.scene = scene;
    // The kit's darkSteel is almost black under the dim studio environment;
    // lift it and reduce metalness so chains, brackets and caps stay readable.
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
    this.root.position.set(0, DIM.originY, 0);
    scene.add(this.root);
    this.crankAngle = 0;
    this.valves = [];
    this.cams = {};
    this.moving = { pistons: [], rods: [] };

    buildBlock(this);
    buildPan(this);
    buildCrank(this);
    buildPistons(this);
    buildFlywheel(this);
    buildHeads(this);
    buildIntake(this);
    buildExhaust(this);
    buildFrontDrive(this);
    buildDetails(this);
    this.update(0, 0);
  }

  pose() {
    const a = this.crankAngle;
    poseBottom(this, a);
    poseTop(this, a);
    poseExt(this, a);
  }

  update(dt, rpm) {
    this.crankAngle += (rpm / 60) * Math.PI * 2 * dt;
    if (this.crankAngle > Math.PI * 2e6) this.crankAngle %= Math.PI * 4;
    this.pose();
    // A whisper of vibration through the dyno isolators.
    const intensity = Math.min(1, Math.max(0, rpm) / DIM.redline);
    const shake = intensity > 0.01 ? intensity * 0.00042 : 0;
    this.root.position.x = Math.sin(this.crankAngle * 9) * shake;
    this.root.position.y = DIM.originY + Math.sin(this.crankAngle * 13 + 1.3) * shake * 0.55;
  }
}
