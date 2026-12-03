import * as THREE from 'three';
import { boxProjectUV } from '../../kit/geometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const toShape = (pts) => {
  const s = new THREE.Shape();
  pts.forEach((p, i) => (i === 0 ? s.moveTo(p[0], p[1]) : s.lineTo(p[0], p[1])));
  s.closePath();
  return s;
};
export const toPath = (pts) => {
  const s = new THREE.Path();
  pts.forEach((p, i) => (i === 0 ? s.moveTo(p[0], p[1]) : s.lineTo(p[0], p[1])));
  s.closePath();
  return s;
};
export const circlePts = (cx, cy, r, n = 20) => {
  const out = [];
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return out;
};

/** Extrude an outline (with holes) along Z between z0 and z1 (bevel keeps the exact z-range). */
export function extrudeBetween(outline, holes, z0, z1, bevel = 0.0007) {
  const shape = toShape(outline);
  for (const h of holes) shape.holes.push(toPath(h));
  const b = bevel;
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(1e-5, z1 - z0 - 2 * b),
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b * 0.7,
    bevelOffset: -b * 0.7,
    bevelSegments: 1,
    curveSegments: 1,
    steps: 1,
  });
  g.translate(0, 0, z0 + b);
  g.computeVertexNormals();
  boxProjectUV(g, 3);
  return g;
}

/** Equal-arc-length sample positions (with outward normals) on a closed polyline. */
export function arcSamples(pts, count, phase = 0) {
  const n = pts.length;
  const cum = [0];
  for (let i = 0; i < n; i += 1) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = cum[n];
  const out = [];
  let seg = 0;
  for (let k = 0; k < count; k += 1) {
    const d = ((k + phase) / count) * total;
    while (seg < n - 1 && cum[seg + 1] < d) seg += 1;
    const a = pts[seg];
    const b = pts[(seg + 1) % n];
    const u = (d - cum[seg]) / (cum[seg + 1] - cum[seg] || 1);
    const x = a[0] + (b[0] - a[0]) * u;
    const y = a[1] + (b[1] - a[1]) * u;
    const tx = b[0] - a[0];
    const ty = b[1] - a[1];
    const l = Math.hypot(tx, ty) || 1;
    out.push({ x, y, nx: ty / l, ny: -tx / l });
  }
  return out;
}

/** Cylinder along Z. */
export function zCyl(r0, r1, len, seg = 20) {
  const g = new THREE.CylinderGeometry(r0, r1, len, seg);
  g.rotateX(Math.PI / 2);
  return g;
}

export function mesh(geo, mat, x = 0, y = 0, z = 0, cast = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}

export function merged(list) {
  const norm = list.map((g) => {
    const c = g.index ? g.toNonIndexed() : g;
    if (!c.attributes.uv) c.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(c.attributes.position.count * 2), 2));
    return c;
  });
  return mergeGeometries(norm);
}

/** Tooth outline polyline (CCW). external: teeth point outward. */
export function toothOutline(teeth, pitchR, add, ded, phase = 0, internal = false) {
  const pts = [];
  const pa = (Math.PI * 2) / teeth;
  const tipR = internal ? pitchR - add : pitchR + add;
  const rootR = internal ? pitchR + ded : pitchR - ded;
  for (let i = 0; i < teeth; i += 1) {
    const a = phase + i * pa;
    const seq = [
      [-0.5, rootR],
      [-0.27, tipR],
      [0.27, tipR],
      [0.5, rootR],
    ];
    for (const [f, r] of seq) pts.push([Math.cos(a + f * pa) * r, Math.sin(a + f * pa) * r]);
  }
  return pts;
}

export const quatZ = (a) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a);

/** Tube along a polyline of Vector3 with rounded corners (Catmull). */
export function tube(points, r, mat, seg = 64, rs = 12) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.4);
  const g = new THREE.TubeGeometry(curve, seg, r, rs, false);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
