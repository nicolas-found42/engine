import * as THREE from 'three';

/** Flat ribbon swept along a closed curve in the XY plane (width along Z). */
export function beltFromPoints(controlPoints, width = 0.016, thickness = 0.0065, samples = 220, tension = 0.45) {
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

/** Closed stadium-ish loop around circles (cx,cy,r) in order (convex hull winding). */
export function loopAround(circles, steps = 14) {
  const pts = [];
  const n = circles.length;
  // Wrap the chain around each circle on its outer half, circles given left-to-right.
  const [c0, c1] = circles;
  const dx = c1.x - c0.x;
  const dy = c1.y - c0.y;
  const ang = Math.atan2(dy, dx);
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
