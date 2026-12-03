import * as THREE from 'three';
import { DIM } from './config.js';
import { buildBlock, buildPan, buildCrank, buildPistonsAndRods, buildFlywheel, poseBottom } from './bottom.js';
import { buildHead, buildValvetrain, buildCams, buildCover, buildChainCover, poseTop } from './top.js';
import { buildIntake, buildExhaust, buildFrontDrive, buildPlumbing } from './ext.js';

export class Engine {
  constructor({ scene, materials, registry }) {
    this.scene = scene;
    this.mats = materials;
    this.registry = registry;
    this.root = new THREE.Group();
    this.root.position.set(0, DIM.originY, 0);
    scene.add(this.root);
    this.crankAngle = 0;
    this.moving = {};

    buildBlock(this);
    buildPan(this);
    buildCrank(this);
    buildPistonsAndRods(this);
    buildFlywheel(this);
    buildHead(this);
    buildValvetrain(this);
    buildCams(this);
    buildCover(this);
    buildChainCover(this);
    buildIntake(this);
    buildExhaust(this);
    buildFrontDrive(this);
    buildPlumbing(this);
    this.update(0, 0);
  }

  pose() {
    poseBottom(this, this.crankAngle);
    poseTop(this, this.crankAngle);
  }

  update(dt, rpm) {
    this.crankAngle += (rpm / 60) * Math.PI * 2 * dt;
    if (this.crankAngle > Math.PI * 4e5) this.crankAngle %= Math.PI * 4;
    this.pose();
    const intensity = Math.min(1, Math.max(0, rpm) / DIM.redline);
    const shake = intensity > 0.01 ? intensity * 0.0004 : 0;
    this.root.position.x = Math.sin(this.crankAngle * 6) * shake;
    this.root.position.y = DIM.originY + Math.sin(this.crankAngle * 11 + 1.3) * shake * 0.55;
  }
}
