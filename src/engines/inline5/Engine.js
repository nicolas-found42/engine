import * as THREE from 'three';
import { DIM } from './config.js';
import { buildBlock, buildPan, buildCrank, buildPistons, buildFlywheel, poseBottom } from './bottom.js';
import { buildHead, buildValvetrain, buildCams, buildCovers, buildChainCover, poseTop } from './top.js';
import { buildIntake, buildTurboExhaust, buildFrontDrive, buildIntercooler, buildPlumbing } from './ext.js';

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
    buildPistons(this);
    buildFlywheel(this);
    buildHead(this);
    buildValvetrain(this);
    buildCams(this);
    buildCovers(this);
    buildChainCover(this);
    buildIntake(this);
    buildTurboExhaust(this);
    buildFrontDrive(this);
    buildIntercooler(this);
    buildPlumbing(this);
    this.tuneMaterials();
    this.update(0, 0);
  }

  /** Satin down the kit's mirror metals: raw castings should not look chrome. */
  tuneMaterials() {
    const cast = this.mats.castRoughness;
    const brush = this.mats.brushRoughness;
    const seen = new Set();
    this.root.traverse((o) => {
      if (!o.material) return;
      for (const mm of Array.isArray(o.material) ? o.material : [o.material]) {
        if (seen.has(mm)) continue;
        seen.add(mm);
        if (mm.roughnessMap === cast && mm.metalness > 0.7) {
          mm.roughness = Math.min(1, mm.roughness * 1.35);
          mm.envMapIntensity = Math.min(mm.envMapIntensity, 0.8);
          mm.color.multiplyScalar(0.84);
        } else if (mm.roughnessMap === brush && mm.metalness > 0.9) {
          mm.roughness = Math.min(1, mm.roughness * 1.2);
          mm.color.multiplyScalar(0.9);
        }
      }
    });
  }

  pose() {
    const a = this.crankAngle;
    poseBottom(this, a);
    poseTop(this, a);
    for (const p of this.pulleys) p.group.rotation.z = a * p.ratio;
  }

  update(dt, rpm) {
    this.crankAngle += (rpm / 60) * Math.PI * 2 * dt;
    if (this.crankAngle > Math.PI * 2e6) this.crankAngle %= Math.PI * 4;
    this.pose();
    const intensity = Math.min(1, Math.max(0, rpm) / DIM.redline);
    const shake = intensity > 0.01 ? intensity * 0.0004 : 0;
    this.root.position.x = Math.sin(this.crankAngle * 2) * shake;
    this.root.position.y = DIM.originY + Math.sin(this.crankAngle * 4 + 1.3) * shake * 0.6;
  }
}
