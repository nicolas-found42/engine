/** Engine instance for the Toyota 2GR-FE 60-degree V6. */
import * as THREE from 'three';
import { DIM } from './config.js';
import {
  buildBlock, buildPan, buildCrank, buildPistons, buildFlywheel, poseBottom,
} from './bottom.js';
import {
  buildHeads, buildValvetrain, buildCams, buildCovers, buildChains, poseTop,
} from './top.js';
import { buildIntake, buildExhaust, buildFront, buildPlumbing } from './ext.js';

export class Engine {
  constructor({ scene, materials, registry }) {
    this.scene = scene;
    this.mats = materials;
    this.registry = registry;
    this.root = new THREE.Group();
    this.root.position.set(0, DIM.originY, 0);
    scene.add(this.root);
    this.crankAngle = 0;
    this.vvt = 0;

    buildBlock(this);
    buildPan(this);
    buildCrank(this);
    buildPistons(this);
    buildFlywheel(this);
    buildHeads(this);
    buildValvetrain(this);
    buildCams(this);
    buildCovers(this);
    buildChains(this);
    buildIntake(this);
    buildExhaust(this);
    buildFront(this);
    buildPlumbing(this);
    this.tuneMaterials();
    this.update(0, 0);
  }

  /** Satin down the kit's glassy castings: the 2GR is raw as-cast aluminium. */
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
          mm.envMapIntensity = Math.min(mm.envMapIntensity, 0.85);
          mm.color.multiplyScalar(0.84);
        } else if (mm.roughnessMap === brush && mm.metalness > 0.9) {
          mm.roughness = Math.min(1, mm.roughness * 1.2);
          mm.color.multiplyScalar(0.88);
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
    // Dual VVT-i: advance the intake phasers a little with rpm (visual only).
    const target = Math.min(1, Math.max(0, rpm) / 3500);
    this.vvt += (target - this.vvt) * (dt > 0 ? 1 - Math.exp(-dt / 0.2) : 0);
    this.pose();
    const intensity = Math.min(1, Math.max(0, rpm) / DIM.redline);
    const shake = intensity > 0.01 ? intensity * 0.00035 : 0;
    this.root.position.x = Math.sin(this.crankAngle * 2) * shake;
    this.root.position.y = DIM.originY + Math.sin(this.crankAngle * 4 + 1.3) * shake * 0.6;
  }
}
