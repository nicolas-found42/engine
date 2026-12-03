import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const polar = (r, theta, z = 0) => V(r * Math.cos(theta), r * Math.sin(theta), z);

/** Clone and transform a geometry (position / euler / scale). */
export function xf(geo, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] } = {}) {
  const g = geo.clone();
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...p),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
    new THREE.Vector3(...s),
  );
  g.applyMatrix4(m);
  return g;
}

/** Merge any mix of indexed / non-indexed geometries (position + normal + uv). */
export function merge(list) {
  const prepared = list.map((g) => {
    const n = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(n.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'uv') n.deleteAttribute(k);
    }
    if (!n.attributes.normal) n.computeVertexNormals();
    if (!n.attributes.uv) n.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
    return n;
  });
  return mergeGeometries(prepared);
}

/** Cylinder with its axis on local +Y (radial direction of a cylinder group). */
export function radialCyl(r1, r2, length, seg = 24, open = false) {
  return new THREE.CylinderGeometry(r1, r2, length, seg, 1, open);
}

/** Cylinder with its axis on local +Z (crank axis direction). */
export function zCyl(r1, r2, length, seg = 24, open = false) {
  const g = new THREE.CylinderGeometry(r1, r2, length, seg, 1, open);
  g.rotateX(Math.PI / 2);
  return g;
}

/** Lathe profile [[r, z], ...] revolved about Z. */
export function latheZ(points, seg = 40) {
  const g = new THREE.LatheGeometry(points.map(([r, z]) => new THREE.Vector2(r, z)), seg);
  g.rotateX(Math.PI / 2);
  return g;
}

/** Thin annular cooling fin in the cylinder's local frame (axis +Y). */
export function fin(rOuter, rInner, thickness, seg = 32) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, rOuter, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, rInner, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: true, bevelThickness: thickness * 0.22, bevelSize: thickness * 0.18, bevelSegments: 1, curveSegments: seg });
  g.rotateX(Math.PI / 2); // extrusion now along -Y
  g.translate(0, thickness / 2, 0);
  return g;
}

/** Tube through a set of world/root-space points. */
export function tube(points, radius = 0.01, radial = 8, tubular = 32) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.5);
  return new THREE.TubeGeometry(curve, tubular, radius, radial, false);
}

/** Placement quaternion for a cylinder group: local +Y -> radial unit vector. */
export const radialQuat = (theta) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), theta - Math.PI / 2);

/** Ring of fastener transforms on a Z-facing flange. */
export function boltCircle(radius, count, z, { phase = 0, scale = 1.6, axis = 'z' } = {}) {
  const out = [];
  const q = axis === 'z'
    ? new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2)
    : new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -Math.PI / 2);
  for (let i = 0; i < count; i += 1) {
    const a = phase + (i / count) * Math.PI * 2;
    out.push({ position: V(radius * Math.cos(a), radius * Math.sin(a), z), quaternion: q, scale });
  }
  return out;
}
