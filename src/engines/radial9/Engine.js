import * as THREE from 'three';
import { disposeObject } from '../../kit/geometry.js';
import { DIM, CYL, TAU } from './config.js';
import { solve, valveLift, camAngle, propAngle, LINKS } from './kin.js';
import { buildCrankcase, buildReciprocating, buildMounts, buildRear } from './bottom.js';
import { buildCylinders, buildValveGear, buildCamRing, buildPushrods } from './top.js';
import { buildNose, buildExhaust, buildIntake, buildIgnition } from './ext.js';

export class Radial9Engine {
  constructor({ scene, materials, registry }) {
    this.scene = scene;
    this.mats = materials;
    this.registry = registry;
    this.root = new THREE.Group();
    this.root.position.set(0, DIM.originY, 0);
    scene.add(this.root);
    this.crankAngle = 0;
    this.links = [...LINKS];
    this.valves = [];
    this.moving = {};

    buildCrankcase(this);
    buildReciprocating(this);
    buildMounts(this);
    buildRear(this);
    buildCylinders(this);
    buildValveGear(this);
    buildCamRing(this);
    buildPushrods(this);
    buildNose(this);
    buildExhaust(this);
    buildIntake(this);
    buildIgnition(this);
    this.update(0, 0);
  }

  update(dt, rpm) {
    this.crankAngle += (rpm / 60) * TAU * dt;
    if (this.crankAngle > Math.PI * 2e6) this.crankAngle %= TAU * 2;
    this.pose();
  }

  pose() {
    const phi = this.crankAngle;
    const poses = solve(phi, this.links);

    // Crankpin: the crank rotor's local +X point at radius r is the pin centre.
    this.crankRotor.rotation.z = phi;

    // Master rod: local +Y points from crankpin to master piston.
    const p0 = poses[0];
    const eAng = Math.atan2(p0.e[1], p0.e[0]);
    this.masterRod.position.set(p0.C[0], p0.C[1], 0);
    this.masterRod.rotation.z = eAng - Math.PI / 2;

    // Link rods: local +Y points from knuckle pin to piston pin.
    for (let i = 0; i < CYL.length; i += 1) {
      const p = poses[i];
      const rod = this.moving.rods[i];
      if (i === 0) {
        // The master rod is already drawn by masterRod; keep a hidden proxy for QA.
        rod.position.set(p.C[0], p.C[1], 0);
        rod.rotation.z = eAng - Math.PI / 2;
      } else {
        rod.position.set(p.K[0], p.K[1], 0);
        rod.rotation.z = Math.atan2(p.P[1] - p.K[1], p.P[0] - p.K[0]) - Math.PI / 2;
      }
      const piston = this.moving.pistons[i];
      piston.position.set(p.P[0], p.P[1], 0);
    }

    // Cam ring: reverse, one-eighth crank speed. Prop: geared 0.5625 x crank.
    this.camRing.rotation.z = camAngle(phi);
    this.propRotor.rotation.z = propAngle(phi);

    // Valve lift comes from the cam ring, never from piston position.
    for (const v of this.valves) {
      if (v.kind !== 'intake' && v.kind !== 'exhaust') continue;
      const lift = valveLift(v.cylinder, v.kind, phi) * DIM.valveLift;
      v.group.position.set(v.base.x - v.u[0] * lift, v.base.y - v.u[1] * lift, v.base.z);
    }
    for (const v of this.valves) {
      if (v.kind !== 'rocker') continue;
      const lift = Math.max(
        valveLift(v.cylinder, 'intake', phi),
        valveLift(v.cylinder, 'exhaust', phi),
      );
      v.group.rotation.z = (CYL[v.cylinder - 1].theta - Math.PI / 2) - lift * 0.17;
    }
  }

  dispose() {
    this.scene.remove(this.root);
    disposeObject(this.root);
  }
}
