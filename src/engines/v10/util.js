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

/** Hull outline around circles [{x,y,r}] sampled to a smooth closed loop. */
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

/** Plane-oriented quaternion: local x -> ax, local y -> ay. */
export function basisQuat(ax, ay) {
  const az = new THREE.Vector3().crossVectors(ax, ay).normalize();
  const m = new THREE.Matrix4().makeBasis(ax.clone().normalize(), ay.clone().normalize(), az);
  return new THREE.Quaternion().setFromRotationMatrix(m);
}

/** Flat ribbon swept along a closed XY curve, ribbon width along Z. */
export function beltFromPoints(controlPoints, width = 0.016, thickness = 0.0065, samples = 220) {
  const curve = new THREE.CatmullRomCurve3(controlPoints, true, 'centripetal', 0.45);
  const pos = [];
  const idx = [];
  const hw = width / 2;
  const ht = thickness / 2;
  for (let i = 0; i < samples; i += 1) {
    const t = i / samples;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t).normalize();
    const n = V(-tan.y, tan.x, 0).normalize();
    for (const [o, z] of [[ht, hw], [ht, -hw], [-ht, -hw], [-ht, hw]]) {
      pos.push(p.x + n.x * o, p.y + n.y * o, z);
    }
  }
  for (let i = 0; i < samples; i += 1) {
    const j = (i + 1) % samples;
    for (let k = 0; k < 4; k += 1) {
      const k2 = (k + 1) % 4;
      const a = i * 4 + k;
      const b = i * 4 + k2;
      const c = j * 4 + k2;
      const d = j * 4 + k;
      idx.push(a, d, c, a, c, b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** Closed chain/belt outline around circles [{x,y,r}] sorted left-to-right. */
export function loopAround(circles, steps = 18) {
  const pts = [];
  const [c0, c1] = [...circles].sort((p, q) => p.x - q.x);
  const ang = Math.atan2(c1.y - c0.y, c1.x - c0.x);
  for (let i = 0; i <= steps; i += 1) {
    const a = ang - Math.PI / 2 + (i / steps) * Math.PI;
    pts.push(V(c1.x + Math.cos(a) * c1.r, c1.y + Math.sin(a) * c1.r, 0));
  }
  for (let i = 0; i <= steps; i += 1) {
    const a = ang + Math.PI / 2 + (i / steps) * Math.PI;
    pts.push(V(c0.x + Math.cos(a) * c0.r, c0.y + Math.sin(a) * c0.r, 0));
  }
  return pts;
}
