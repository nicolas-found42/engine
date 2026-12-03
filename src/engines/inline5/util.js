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

/**
 * Closed belt/chain centreline wrapping EVERY circle in CCW order. Unlike a
 * convex hull this includes interior/small pulleys: each pair of circles is
 * joined by an external tangent and each circle by the intervening arc.
 * circles: [{x, y, r}]
 */
export function beltLoop(circles, steps = 14) {
  const cx = circles.reduce((s, c) => s + c.x, 0) / circles.length;
  const cy = circles.reduce((s, c) => s + c.y, 0) / circles.length;
  const ring = [...circles].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
  const n = ring.length;
  const normals = ring.map((c, i) => {
    const d = ring[(i + 1) % n];
    const dx = d.x - c.x;
    const dy = d.y - c.y;
    const L = Math.hypot(dx, dy) || 1;
    const ux = dx / L;
    const uy = dy / L;
    const k = (c.r - d.r) / L;
    const t = Math.sqrt(Math.max(0, 1 - k * k));
    // outward normal is to the right of each CCW-directed edge
    return { x: k * ux + t * uy, y: k * uy - t * ux };
  });
  const pts = [];
  for (let i = 0; i < n; i += 1) {
    const c = ring[i];
    const prev = Math.atan2(normals[(i + n - 1) % n].y, normals[(i + n - 1) % n].x);
    const next = Math.atan2(normals[i].y, normals[i].x);
    const span = mod(next - prev, TAU);
    for (let s = 0; s <= steps; s += 1) {
      const a = prev + (s / steps) * span;
      pts.push({ x: c.x + Math.cos(a) * c.r, y: c.y + Math.sin(a) * c.r });
    }
  }
  return pts;
}

/** Smooth cosine bump used for the cam-lobe lift profile (angle in cam radians). */
export function bump(delta, half) {
  const d = Math.abs(((delta + Math.PI) % TAU + TAU) % TAU - Math.PI);
  if (d >= half) return 0;
  return ((1 + Math.cos((Math.PI * d) / half)) / 2) ** 1.35;
}
