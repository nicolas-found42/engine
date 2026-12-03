import * as THREE from 'three';
import { DIM, CAM } from './config.js';
import { buildBlock, buildPan, buildCrank, buildPistons, buildFlywheel, poseBottom } from './bottom.js';
import { buildHead, buildValvetrain, buildCams, buildCovers, buildTimingCover, poseTop } from './top.js';
import { buildIntake, buildExhaust, buildFront, buildFilter, buildPlumbing } from './ext.js';

export class Engine {
  constructor({ scene, materials, registry }) {
    this.scene = scene;
    this.mats = materials;
    this.registry = registry;
    this.root = new THREE.Group();
    this.root.position.set(0, DIM.originY, 0);
    scene.add(this.root);
    this.crankAngle = 0;
    this.vtec = 0;
    this.vtecLock = null;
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
    buildTimingCover(this);
    buildIntake(this);
    buildExhaust(this);
    buildFront(this);
    buildFilter(this);
    buildPlumbing(this);
    this.tuneMaterials();
    this.update(0, 0);
  }

  /** Take the "glassy" edge off the shared kit metals: raw castings are satin, not mirror. */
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
          mm.roughness = Math.min(1, mm.roughness * 1.4);
          mm.envMapIntensity = Math.min(mm.envMapIntensity, 0.8);
          mm.color.multiplyScalar(0.8);
        } else if (mm.roughnessMap === brush && mm.metalness > 0.9) {
          mm.roughness = Math.min(1, mm.roughness * 1.25);
          mm.color.multiplyScalar(0.86);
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
    // VTEC changeover: oil pressure pins the rockers together above ~5,800 rpm (with hysteresis)
    if (this.vtecLock !== null) {
      this.vtec = this.vtecLock;
    } else {
      if (rpm > DIM.vtecRpm) this._vtecTarget = 1;
      else if (rpm < DIM.vtecRpm - 400) this._vtecTarget = 0;
      const target = this._vtecTarget ?? 0;
      this.vtec += (target - this.vtec) * (dt > 0 ? 1 - Math.exp(-dt / 0.1) : 0);
    }
    this.pose();
    const intensity = Math.min(1, Math.max(0, rpm) / DIM.redline);
    const shake = intensity > 0.01 ? intensity * 0.0004 : 0;
    this.root.position.x = Math.sin(this.crankAngle * 2) * shake;
    this.root.position.y = DIM.originY + Math.sin(this.crankAngle * 4 + 1.3) * shake * 0.6;
  }
}
