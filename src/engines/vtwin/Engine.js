import * as THREE from 'three';
import { DIM, CYL } from './config.js';
import * as kin from './kin.js';
import { buildCases, buildCrank, buildPistons, poseBottom } from './bottom.js';
import { buildHeads, buildValvetrain, buildCams, buildCamCover, poseTop } from './top.js';
import { buildIntake, buildExhaust, buildAccessories } from './ext.js';

/**
 * Twin Cam 88 assembly. The root is scaled for presentation (1.38x) while the
 * fabricated dyno adapters live in an inverse-scaled child, so the four mount
 * pads stay at root coordinates x=+-0.228, z=+-0.08, y=-0.01 as the contract
 * requires. Engine dimensions themselves remain true to the sourced mm values.
 */
export class Engine {
  constructor({ scene, materials, registry }) {
    this.scene = scene;
    this.mats = materials;
    this.registry = registry;
    this.kin = kin;
    this.root = new THREE.Group();
    this.root.position.set(0, DIM.originY, 0);
    this.root.scale.setScalar(DIM.rootScale);
    scene.add(this.root);
    this.asm = new THREE.Group();
    // Present the fore-aft V at 35 deg so the dyno hero/front cameras see both
    // banks; the dyno pads stay unrotated in bracketRoot.
    this.asm.rotation.y = 35 * Math.PI / 180;
    this.root.add(this.asm);
    this.bracketRoot = new THREE.Group();
    this.bracketRoot.scale.setScalar(1 / DIM.rootScale);
    this.root.add(this.bracketRoot);
    this.crankAngle = 0;

    buildCases(this);
    buildCrank(this);
    buildPistons(this);
    buildHeads(this);
    buildValvetrain(this);
    buildCams(this);
    buildCamCover(this);
    buildIntake(this);
    buildExhaust(this);
    buildAccessories(this);
    this.update(0, 0);
  }

  pose() {
    poseBottom(this, this.crankAngle);
    poseTop(this, this.crankAngle);
  }

  update(dt, rpm) {
    this.crankAngle += (rpm / 60) * Math.PI * 2 * dt;
    this.pose();
    const intensity = Math.min(1, Math.max(0, rpm) / DIM.redline);
    const shake = intensity > 0.01 ? intensity * 0.00022 : 0;
    this.root.position.x = Math.sin(this.crankAngle * 2) * shake;
    this.root.position.y = DIM.originY + Math.sin(this.crankAngle * 4 + 1.3) * shake * 0.6;
  }
}
