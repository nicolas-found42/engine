import * as THREE from 'three';
import { DIM } from './config.js';
import { buildBlock, buildPan, buildCrank, buildPistons, buildFlywheel, poseBottom } from './bottom.js';
import {
  buildHeads, buildValvetrain, buildCams, buildTimingDrive,
  buildTimingCovers, buildCamCovers, poseTop,
} from './top.js';
import { buildIntake, buildIntercooler, buildExhaust, buildAccessories, buildPlumbing } from './ext.js';
import { TAU } from './util.js';

export class Engine {
  constructor({ scene, materials, registry }) {
    this.scene = scene;
    // The kit's darkSteel is near-black under the studio environment; lift it
    // slightly for visible fasteners and pulley hubs (this engine only).
    this.mats = Object.create(materials);
    this.mats.darkSteel = (color = 0x4e5357) => {
      const c = new THREE.Color(color).multiplyScalar(1.32);
      return materials.standard(c.getHex(), {
        roughness: 0.52,
        metalness: 0.62,
        roughnessMap: materials.castRoughness,
        envMapIntensity: 1.05,
      });
    };
    this.registry = registry;
    this.root = new THREE.Group();
    this.root.position.set(0, DIM.originY, 0);
    scene.add(this.root);
    this.crankAngle = 0;
    this.moving = {};

    buildBlock(this);
    buildPan(this);
    buildCrank(this);
    buildPistons(this);
    buildFlywheel(this);
    buildHeads(this);
    buildValvetrain(this);
    buildCams(this);
    buildTimingDrive(this);
    buildTimingCovers(this);
    buildCamCovers(this);
    buildIntake(this);
    buildIntercooler(this);
    buildExhaust(this);
    buildAccessories(this);
    buildPlumbing(this);
    this.update(0, 0);
  }

  pose() {
    poseBottom(this, this.crankAngle);
    poseTop(this, this.crankAngle);
  }

  update(dt, rpm) {
    this.crankAngle += (rpm / 60) * TAU * dt;
    if (this.crankAngle > Math.PI * 2e6) this.crankAngle %= TAU;
    this.pose();
    const intensity = Math.min(1, Math.max(0, rpm) / DIM.redline);
    const shake = intensity > 0.01 ? intensity * 0.0004 : 0;
    this.root.position.x = Math.sin(this.crankAngle * 2) * shake;
    this.root.position.y = DIM.originY + Math.sin(this.crankAngle * 4 + 1.3) * shake * 0.6;
  }
}
