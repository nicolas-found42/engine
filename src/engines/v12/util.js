/** Geometry helpers for the N73 module (kept inside the engine folder). */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const UP = new THREE.Vector3(0, 1, 0);
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function roundedBox(w, h, d, radius = 0.006, segments = 3) {
  return new RoundedBoxGeometry(w, h, d, segments, Math.min(radius, Math.min(w, h, d) / 2.05));
}

/**
 * Merge many transformed geometries into ONE draw call. All inputs are
 * converted to non-indexed first: ExtrudeGeometry (non-indexed) and the
 * primitive geometries (indexed) otherwise cannot share a merged buffer.
 */
export function mergeShapes(items) {
  const geos = items.map((item) => {
    const opts = item.geometry ? item : {};
    const source = opts.geometry ?? item;
    let geo = source.clone();
    if (geo.index) geo = geo.toNonIndexed();
    const matrix = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    if (opts.rotation) q.setFromEuler(new THREE.Euler(...opts.rotation));
    matrix.compose(
      new THREE.Vector3(...(opts.position ?? [0, 0, 0])),
      opts.quaternion ?? q,
      new THREE.Vector3(...(opts.scale ?? [1, 1, 1])),
    );
    geo.applyMatrix4(matrix);
    // A consistent UV set gives every material a valid tangent frame.
    if (!geo.attributes.uv) {
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    }
    return geo;
  });
  const merged = mergeGeometries(geos, false);
  geos.forEach((g) => g.dispose());
  return merged;
}

export function addMesh(parent, geometry, material, position, rotation = null) {
  const mesh = new THREE.Mesh(geometry, material);
  if (position) mesh.position.set(...position);
  if (rotation) mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function addBox(parent, material, size, position, radius = 0.004, rotation = null) {
  return addMesh(parent, roundedBox(...size, radius), material, position, rotation);
}

/** Cylinder whose axis is +Z (for pulleys, journals, flywheels). */
export function zCylinder(radiusTop, radiusBottom, length, material, segments = 24) {
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, length, segments);
  geo.rotateX(Math.PI / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function ringZ(outer, inner, depth, material, segments = 32) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outer, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, inner, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.001,
    bevelSegments: 2, curveSegments: segments, steps: 1,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

/** Flat ribbon swept along a CLOSED polyline in the XY plane (width along Z). */
export function beltFromPoints(controlPoints, width = 0.012, thickness = 0.005, samples = 180, tension = 0.45) {
  const curve = new THREE.CatmullRomCurve3(controlPoints, true, 'centripetal', tension);
  const pos = [];
  const idx = [];
  const hw = width / 2;
  const ht = thickness / 2;
  for (let i = 0; i < samples; i += 1) {
    const t = i / samples;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t).normalize();
    const n = new THREE.Vector3(-tan.y, tan.x, 0).normalize();
    for (const [o, z] of [[ht, hw], [ht, -hw], [-ht, -hw], [-ht, hw]]) {
      pos.push(p.x + n.x * o, p.y + n.y * o, z);
    }
  }
  for (let i = 0; i < samples; i += 1) {
    const j = (i + 1) % samples;
    for (let k = 0; k < 4; k += 1) {
      const k2 = (k + 1) % 4;
      idx.push(i * 4 + k, j * 4 + k, j * 4 + k2, i * 4 + k, j * 4 + k2, i * 4 + k2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** Two-pulley chain/belt loop around circles in left-to-right order. */
export function loopAround(circles, steps = 14) {
  const pts = [];
  const [c0, c1] = circles;
  const ang = Math.atan2(c1.y - c0.y, c1.x - c0.x);
  for (let i = 0; i <= steps; i += 1) {
    const a = ang - Math.PI / 2 + (i / steps) * Math.PI;
    pts.push(new THREE.Vector3(c1.x + Math.cos(a) * c1.r, c1.y + Math.sin(a) * c1.r, 0));
  }
  for (let i = 0; i <= steps; i += 1) {
    const a = ang + Math.PI / 2 + (i / steps) * Math.PI;
    pts.push(new THREE.Vector3(c0.x + Math.cos(a) * c0.r, c0.y + Math.sin(a) * c0.r, 0));
  }
  return pts;
}
