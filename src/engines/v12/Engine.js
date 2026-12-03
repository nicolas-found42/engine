/** Scene assembly and per-frame posing for the BMW N73 V12. */
import * as THREE from 'three';
import { DIM, BANKS } from './config.js';
import { pistonKinematics } from './kin.js';
import { UP, V } from './util.js';
import { buildBlock, buildPan, buildCrank, buildPistons, buildFlywheel } from './bottom.js';
import { buildHead, updateValvetrain } from './top.js';
import { buildIntake, buildExhaust, buildFrontDrive, buildDetails } from './ext.js';

const _dir = new THREE.Vector3();
const _axis = new THREE.Vector3();

export class Engine {
  constructor({ scene, materials, registry }) {
    this.scene = scene;
    this.registry = registry;
    // Brighten the kit's near-black steel: under this studio it would otherwise
    // reflect almost nothing. Keep the maps for the cast surface variation.
    this.mats = Object.create(materials);
    this.mats.darkSteel = (color = 0x54595c) => materials.standard(
      new THREE.Color(color).multiplyScalar(1.32).getHex(),
      { roughness: 0.5, metalness: 0.56, roughnessMap: materials.castRoughness, envMapIntensity: 1.1 },
    );

    this.root = new THREE.Group();
    this.root.position.set(0, DIM.originY, 0);
    scene.add(this.root);
    this.crankAngle = 0;
    this.valvetronic = 0.55; // simple Valvetronic scale; 0.3-9.85 mm intake lift
    this.valvetronicLock = null;
    this.moving = { pistons: [], rods: [], cams: [], eccentrics: [], accessoryPulleys: [] };
    this.valves = {};
    this.heads = {};
    this.bankRoots = {};
    this.bankBlockRoots = {};

    buildBlock(this);
    buildPan(this);
    buildCrank(this);
    buildPistons(this);
    buildFlywheel(this);
    for (const bank of BANKS) buildHead(this, bank);
    buildIntake(this);
    buildExhaust(this);
    buildFrontDrive(this);
    buildDetails(this);
    this.update(0, 0);
  }

  pose() {
    const a = this.crankAngle;
    // Clockwise from the flywheel end; 120 deg reference puts cyl 1 at firing TDC at a=0.
    const rotor = DIM.crankOffset - a;
    this.crankRotor.rotation.z = rotor;
    this.flywheelRotor.rotation.z = rotor;
    for (const p of this.moving.accessoryPulleys) p.group.rotation.z = -a * p.ratio;

    for (const rod of this.moving.rods) {
      const kin = pistonKinematics(rod.cylinder, a);
      rod.group.position.set(kin.big.x, kin.big.y, kin.big.z);
      _dir.set(kin.dir.x, kin.dir.y, kin.dir.z);
      rod.group.quaternion.setFromUnitVectors(UP, _dir);
    }
    for (const piston of this.moving.pistons) {
      const kin = pistonKinematics(piston.cylinder, a);
      piston.group.position.set(kin.small.x, kin.small.y, kin.small.z);
    }
    updateValvetrain(this, a);
  }

  update(dt, rpm) {
    this.crankAngle += (rpm / 60) * Math.PI * 2 * dt;
    if (this.crankAngle > Math.PI * 2e6) this.crankAngle %= Math.PI * 4;
    if (this.valvetronicLock !== null) {
      this.valvetronic = this.valvetronicLock;
    } else if (dt > 0) {
      // Valvetronic ramps from part lift at idle to full lift by 3,500 rpm.
      const target = Math.min(1, 0.38 + (Math.max(0, rpm) / 3500) * 0.62);
      this.valvetronic += (target - this.valvetronic) * (1 - Math.exp(-dt / 0.12));
    }
    this.pose();
    const intensity = Math.min(1, Math.max(0, rpm) / DIM.redline);
    const shake = intensity > 0.01 ? intensity * 0.0004 : 0;
    this.root.position.x = Math.sin(this.crankAngle * 7) * shake;
    this.root.position.y = DIM.originY + Math.sin(this.crankAngle * 11 + 1.3) * shake * 0.55;
  }

  /** Signed distance of a world point along a cylinder bank axis, in root space. */
  alongBank(cyl, worldPoint) {
    _axis.set(-Math.sin(cyl.rotZ), Math.cos(cyl.rotZ), 0);
    const root = this.root.position;
    return (worldPoint.x - root.x) * _axis.x + (worldPoint.y - root.y) * _axis.y;
  }
}
