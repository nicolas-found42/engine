import * as THREE from 'three';
import { DIM } from './config.js';
import { buildCase, buildSump, buildCrank, buildPistons, buildFlywheel, poseBottom } from './bottom.js';
import { buildBanks, buildValvetrain, buildCovers, poseTop } from './top.js';
import { buildFan, buildAccessories, buildIntake, buildExhaust, buildIgnition, buildCoolingTin, poseExt } from './ext.js';

export class Engine {
  constructor({ scene, materials, registry }) {
    this.scene = scene;
    this.mats = materials;
    this.registry = registry;
    this.root = new THREE.Group();
    this.root.position.set(0, DIM.originY, 0);
    scene.add(this.root);
    this.crankAngle = 0;
    this.moving = { pistons: [], rods: [] };

    buildCase(this);
    buildSump(this);
    buildCrank(this);
    buildPistons(this);
    buildFlywheel(this);
    buildBanks(this);
    buildValvetrain(this);
    buildCovers(this);
    buildFan(this);
    buildAccessories(this);
    buildIntake(this);
    buildExhaust(this);
    buildIgnition(this);
    buildCoolingTin(this);
    this.tuneMaterials();
    this.update(0, 0);
  }

  /** Raw castings are satin, not mirror-polished: take the glassy edge off the kit metals. */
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
          mm.envMapIntensity = Math.min(mm.envMapIntensity, 0.82);
          mm.color.multiplyScalar(0.82);
        } else if (mm.roughnessMap === brush && mm.metalness > 0.9) {
          mm.roughness = Math.min(1, mm.roughness * 1.22);
          mm.color.multiplyScalar(0.88);
        }
      }
    });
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
    const intensity = Math.min(1, Math.max(0, rpm) / DIM.redline);
    const shake = intensity > 0.01 ? intensity * 0.00035 : 0;
    this.root.position.x = Math.sin(this.crankAngle * 2) * shake;
    this.root.position.y = DIM.originY + Math.sin(this.crankAngle * 4 + 1.3) * shake * 0.6;
  }
}
