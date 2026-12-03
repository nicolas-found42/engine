import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function roundedBox(width, height, depth, radius = 0.006, segments = 3) {
  const r = Math.min(radius, Math.min(width, height, depth) / 2.05);
  return new RoundedBoxGeometry(width, height, depth, segments, r);
}

export function roundedRectShape(width, height, radius) {
  const w = width / 2;
  const h = height / 2;
  const r = Math.min(radius, Math.min(w, h) * 0.98);
  const shape = new THREE.Shape();
  shape.moveTo(-w + r, -h);
  shape.lineTo(w - r, -h);
  shape.quadraticCurveTo(w, -h, w, -h + r);
  shape.lineTo(w, h - r);
  shape.quadraticCurveTo(w, h, w - r, h);
  shape.lineTo(-w + r, h);
  shape.quadraticCurveTo(-w, h, -w, h - r);
  shape.lineTo(-w, -h + r);
  shape.quadraticCurveTo(-w, -h, -w + r, -h);
  return shape;
}

/** Extrude a 2D shape along Z, centred on Z=0 and gently beveled. */
export function extrudeCentered(shape, depth, bevel = 0.003, bevelSegments = 2, curveSegments = 20) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments,
    curveSegments,
    steps: 1,
  });
  geometry.translate(0, 0, -depth / 2 + bevel * 0.0);
  geometry.computeVertexNormals();
  boxProjectUV(geometry);
  return geometry;
}

/**
 * ExtrudeGeometry's default UVs collapse on its side walls, which makes any
 * material with a normal map render pure black (degenerate tangent frame).
 * Re-project UVs from world-space position along each face's dominant axis.
 * The geometry is non-indexed, so every triangle owns its vertices.
 */
export function boxProjectUV(geometry, scale = 3) {
  const pos = geometry.attributes.position;
  const nor = geometry.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i += 1) {
    const nx = Math.abs(nor.getX(i));
    const ny = Math.abs(nor.getY(i));
    const nz = Math.abs(nor.getZ(i));
    const x = pos.getX(i) * scale;
    const y = pos.getY(i) * scale;
    const z = pos.getZ(i) * scale;
    let u;
    let v;
    if (nz >= nx && nz >= ny) {
      u = x;
      v = y;
    } else if (nx >= ny) {
      u = z;
      v = y;
    } else {
      u = x;
      v = z;
    }
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}

/** A thick washer / ring extruded along Z. */
export function ringGeometry(outerRadius, innerRadius, depth, bevel = 0.001) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerRadius, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerRadius, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  return extrudeCentered(shape, depth, bevel, 2, 32);
}

export function cylinderBetween(a, b, radius, material, segments = 16) {
  const direction = new THREE.Vector3().subVectors(b, a);
  const length = direction.length();
  const geometry = new THREE.CylinderGeometry(radius, radius, length, segments);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(a).addScaledVector(direction, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  return mesh;
}

export function pipeGeometry(points, radius = 0.02, radialSegments = 14, tubularSegments = 56) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.5);
  return new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
}

const gearCache = new Map();
export function gearGeometry(radius, depth, teeth, toothDepth = 0.006) {
  const key = `${radius}|${depth}|${teeth}|${toothDepth}`;
  if (gearCache.has(key)) return gearCache.get(key);
  const shape = new THREE.Shape();
  const inner = radius;
  const outer = radius + toothDepth;
  const roots = teeth;
  for (let i = 0; i <= roots * 4; i += 1) {
    const angle = (i / (roots * 4)) * Math.PI * 2;
    const phase = i % 4;
    const r = phase === 0 || phase === 1 ? inner : outer;
    const a = angle;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else if (phase === 0) shape.lineTo(Math.cos(a) * inner, Math.sin(a) * inner);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  const geo = extrudeCentered(shape, depth, 0.0012, 1, 4);
  gearCache.set(key, geo);
  return geo;
}

let boltGeometryCache = null;
export function boltGeometry() {
  if (boltGeometryCache) return boltGeometryCache;
  const washer = new THREE.CylinderGeometry(0.0061, 0.0061, 0.0013, 12);
  washer.translate(0, 0.00065, 0);
  const head = new THREE.CylinderGeometry(0.0041, 0.0043, 0.0043, 6);
  head.translate(0, 0.0034, 0);
  const topChamfer = new THREE.CylinderGeometry(0.0031, 0.0042, 0.0011, 6);
  topChamfer.translate(0, 0.0061, 0);
  boltGeometryCache = mergeGeometries([washer, head, topChamfer]);
  return boltGeometryCache;
}

/**
 * One instanced draw call for every fastener on a component.
 * transforms: [{ position: Vector3, quaternion?: Quaternion, scale?: number }]
 */
export function boltField(transforms, material) {
  const geo = boltGeometry();
  const mesh = new THREE.InstancedMesh(geo, material, transforms.length);
  const matrix = new THREE.Matrix4();
  const scale = new THREE.Vector3();
  transforms.forEach((t, i) => {
    const s = t.scale ?? 1;
    scale.set(s, s, s);
    matrix.compose(t.position, t.quaternion ?? new THREE.Quaternion(), scale);
    mesh.setMatrixAt(i, matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

export function boltTransformsOnGrid({ x = 0, y = 0, zStart, zEnd, count, axis = 'y', quaternion = null }) {
  const result = [];
  for (let i = 0; i < count; i += 1) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const z = THREE.MathUtils.lerp(zStart, zEnd, t);
    result.push({
      position: new THREE.Vector3(x, y, z),
      quaternion: quaternion ?? new THREE.Quaternion(),
    });
  }
  return result;
}

export function addMesh(parent, geometry, material, position, rotation = null) {
  const mesh = new THREE.Mesh(geometry, material);
  if (position) mesh.position.set(position[0], position[1], position[2]);
  if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function addBox(parent, material, [w, h, d], [x, y, z], radius = 0.004, rotation = null) {
  return addMesh(parent, roundedBox(w, h, d, radius), material, [x, y, z], rotation);
}

export function makeSpringGeometry(height = 0.034, radius = 0.0082, turns = 4.5) {
  const points = [];
  const steps = 72;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const a = t * Math.PI * 2 * turns;
    points.push(new THREE.Vector3(Math.cos(a) * radius, t * height, Math.sin(a) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  return new THREE.TubeGeometry(curve, 120, 0.00115, 5, false);
}

export function makeHose(points, radius = 0.012, material) {
  const mesh = new THREE.Mesh(pipeGeometry(points, radius, 10, 72), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function setShadows(object, cast = true, receive = true) {
  object.traverse((o) => {
    if (o.isMesh || o.isInstancedMesh) {
      o.castShadow = cast;
      o.receiveShadow = receive;
    }
  });
  return object;
}

const TEXTURE_SLOTS = [
  'map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'bumpMap', 'emissiveMap',
  'alphaMap', 'envMap', 'clearcoatMap', 'clearcoatNormalMap', 'clearcoatRoughnessMap',
];

/**
 * Release GPU resources owned by an object tree. Textures flagged
 * `userData.shared` (the Materials library's procedural maps) are kept alive
 * because other objects and the next engine still use them.
 */
export function disposeObject(root) {
  const seen = new Set();
  root.traverse((o) => {
    if (o.geometry && !seen.has(o.geometry)) {
      seen.add(o.geometry);
      o.geometry.dispose();
    }
    if (o.dispose && o.isInstancedMesh) o.dispose();
    if (!o.material) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (!m || seen.has(m)) continue;
      seen.add(m);
      for (const slot of TEXTURE_SLOTS) {
        const tex = m[slot];
        if (tex && !tex.userData?.shared && !seen.has(tex)) {
          seen.add(tex);
          tex.dispose();
        }
      }
      m.dispose?.();
    }
  });
}
