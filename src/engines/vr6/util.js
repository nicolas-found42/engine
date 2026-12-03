import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const DEG = Math.PI / 180;
export const TAU = Math.PI * 2;
export const mod = (a, n) => ((a % n) + n) % n;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Clone + transform a geometry (position, euler rotation, scale). */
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

/** Merge any mix of indexed / non-indexed geometries (position+normal+uv only). */
export function merge(list) {
  const prepared = list.map((g) => {
    const n = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(n.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'uv') n.deleteAttribute(k);
    }
    if (!n.attributes.normal) n.computeVertexNormals();
    if (!n.attributes.uv) {
      n.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
    }
    return n;
  });
  return mergeGeometries(prepared);
}

/** Cylinder whose axis runs along Z. */
export function zCyl(r1, r2, len, seg = 24, open = false) {
  const g = new THREE.CylinderGeometry(r1, r2, len, seg, 1, open);
  g.rotateX(Math.PI / 2);
  return g;
}

/** Lathe profile [[r, z], ...] revolved about the Z axis. */
export function latheZ(points, seg = 40) {
  const g = new THREE.LatheGeometry(points.map(([r, z]) => new THREE.Vector2(r, z)), seg);
  g.rotateX(Math.PI / 2);
  return g;
}

/** Convex hull (monotone chain) of 2D points [{x,y}], counter-clockwise. */
export function hull2(points) {
  const pts = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper = [];
  for (const p of [...pts].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

/** Hull outline around circles [{x,y,r}] sampled to a smooth closed loop of THREE.Vector2. */
export function circlesHull(circles, perCircle = 48) {
  const pts = [];
  for (const c of circles) {
    for (let i = 0; i < perCircle; i += 1) {
      const a = (i / perCircle) * TAU;
      pts.push({ x: c.x + Math.cos(a) * c.r, y: c.y + Math.sin(a) * c.r });
    }
  }
  return hull2(pts);
}

/** A closed rubber-belt / chain loop (flat ring) extruded along Z. */
export function loopBand(points2, width, thickness, extrude) {
  const n = points2.length;
  const outer = [];
  const inner = [];
  for (let i = 0; i < n; i += 1) {
    const p = points2[i];
    const a = points2[(i + n - 1) % n];
    const b = points2[(i + 1) % n];
    const tx = b.x - a.x;
    const ty = b.y - a.y;
    const l = Math.hypot(tx, ty) || 1;
    const nx = ty / l;
    const ny = -tx / l;
    outer.push({ x: p.x + nx * thickness, y: p.y + ny * thickness });
    inner.push({ x: p.x, y: p.y });
  }
  const shape = new THREE.Shape();
  outer.forEach((p, i) => (i === 0 ? shape.moveTo(p.x, p.y) : shape.lineTo(p.x, p.y)));
  shape.closePath();
  const hole = new THREE.Path();
  [...inner].reverse().forEach((p, i) => (i === 0 ? hole.moveTo(p.x, p.y) : hole.lineTo(p.x, p.y)));
  hole.closePath();
  shape.holes.push(hole);
  return extrude(shape, width);
}

export function basisQuat(ax, ay) {
  const az = new THREE.Vector3().crossVectors(ax, ay).normalize();
  const m = new THREE.Matrix4().makeBasis(ax.clone().normalize(), ay.clone().normalize(), az);
  return new THREE.Quaternion().setFromRotationMatrix(m);
}

export function tube(points, radius = 0.02, seg = 64, rad = 14) {
  return new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : V(...p))), false, 'centripetal', 0.5),
    seg, radius, rad, false,
  );
}

/** Aligned cylinder from point a to point b, as a geometry. */
export function cylBetween(a, b, r, seg = 12) {
  const d = new THREE.Vector3().subVectors(b, a);
  const g = new THREE.CylinderGeometry(r, r, d.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
}

/** Smooth lobe-lift shape, zero outside [open, open+duration] in crank degrees. */
export function liftEvent(cycleDeg, open, duration) {
  const local = mod(cycleDeg - open, 720);
  if (local >= duration) return 0;
  return Math.sin((Math.PI * local) / duration) ** 2;
}

/** Smooth cam bump in CAM radians (half-angle). */
export function bump(delta, half) {
  const d = Math.abs(mod(delta + Math.PI, TAU) - Math.PI);
  if (d >= half) return 0;
  return ((1 + Math.cos((Math.PI * d) / half)) / 2) ** 1.35;
}
