import * as THREE from 'three';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas2d(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d', { willReadFrequently: true }) };
}

function toTexture(canvas, { srgb = false, repeat = 1, anisotropy = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = anisotropy;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function heightToNormal(heightCanvas, strength = 2.2) {
  const size = heightCanvas.width;
  const src = heightCanvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, size, size).data;
  const { canvas, ctx } = canvas2d(size);
  const out = ctx.createImageData(size, size);
  const h = (x, y) => {
    const xi = (x + size) % size;
    const yi = (y + size) % size;
    return src[(yi * size + xi) * 4] / 255;
  };
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (h(x + 1, y) - h(x - 1, y)) * strength;
      const dy = (h(x, y + 1) - h(x, y - 1)) * strength;
      const len = Math.sqrt(dx * dx + dy * dy + 1);
      const i = (y * size + x) * 4;
      out.data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
      out.data[i + 1] = ((-dy / len) * 0.5 + 0.5) * 255;
      out.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      out.data[i + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  return canvas;
}

function makeSurfaceHeight({ seed = 1, size = 512, base = 145, blobs = 220, grit = 2000, streak = 0 }) {
  const { canvas, ctx } = canvas2d(size);
  const rng = mulberry32(seed);
  ctx.fillStyle = `rgb(${base},${base},${base})`;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < blobs; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 4 + rng() * 52;
    const v = base + (rng() - 0.5) * 54;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${v},${v},${v},${0.06 + rng() * 0.12})`);
    g.addColorStop(1, `rgba(${v},${v},${v},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (streak > 0) {
    ctx.globalAlpha = 0.11;
    for (let i = 0; i < 600; i += 1) {
      const y = rng() * size;
      const x = rng() * size;
      const len = 20 + rng() * 180;
      const v = base + (rng() - 0.5) * streak;
      ctx.strokeStyle = `rgb(${v},${v},${v})`;
      ctx.lineWidth = 0.6 + rng() * 1.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y + (rng() - 0.5) * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  for (let i = 0; i < grit; i += 1) {
    const v = 80 + rng() * 150;
    ctx.fillStyle = `rgba(${v},${v},${v},${0.12 + rng() * 0.25})`;
    ctx.fillRect(rng() * size, rng() * size, 1 + rng() * 1.4, 1 + rng() * 1.4);
  }
  return canvas;
}

function makeConcreteMaps(anisotropy) {
  const size = 1024;
  const { canvas, ctx } = canvas2d(size);
  const rng = mulberry32(77);
  ctx.fillStyle = '#898780';
  ctx.fillRect(0, 0, size, size);

  // Broad tonal clouds.
  for (let i = 0; i < 80; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 80 + rng() * 320;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    const warm = rng() > 0.5;
    grad.addColorStop(0, warm ? 'rgba(78,74,66,0.055)' : 'rgba(214,208,194,0.05)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Fine aggregate.
  for (let i = 0; i < 24000; i += 1) {
    const v = 70 + rng() * 150;
    ctx.fillStyle = `rgba(${v},${v - 2},${v - 5},${0.08 + rng() * 0.22})`;
    ctx.fillRect(rng() * size, rng() * size, 0.6 + rng() * 1.5, 0.6 + rng() * 1.5);
  }

  // Saw-cut expansion joints.
  ctx.strokeStyle = 'rgba(36,35,33,0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(225,220,208,0.09)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, size / 2 + 3);
  ctx.lineTo(size, size / 2 + 3);
  ctx.moveTo(size / 2 + 3, 0);
  ctx.lineTo(size / 2 + 3, size);
  ctx.stroke();

  // Hairline cracks.
  for (let i = 0; i < 5; i += 1) {
    let x = rng() * size;
    let y = rng() * size;
    ctx.strokeStyle = `rgba(58,56,52,${0.12 + rng() * 0.15})`;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let j = 0; j < 26; j += 1) {
      x += (rng() - 0.5) * 34;
      y += (rng() - 0.3) * 26;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Scuffed tyre marks, very subtle.
  const rough = makeSurfaceHeight({ seed: 9, base: 152, blobs: 160, grit: 9000, streak: 0 });
  const color = toTexture(canvas, { srgb: true, repeat: 5, anisotropy });
  const roughness = toTexture(rough, { repeat: 5, anisotropy });

  // Soft normal detail.
  const normal = toTexture(heightToNormal(rough, 0.9), { repeat: 5, anisotropy });
  return { color, roughness, normal };
}

function makeStripeTexture() {
  const { canvas, ctx } = canvas2d(256);
  ctx.fillStyle = '#d59a20';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#20211f';
  ctx.lineWidth = 34;
  for (let x = -256; x < 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 256, 256);
    ctx.stroke();
  }
  // Wear.
  const rng = mulberry32(4);
  for (let i = 0; i < 500; i += 1) {
    ctx.fillStyle = `rgba(50,45,35,${rng() * 0.12})`;
    ctx.fillRect(rng() * 256, rng() * 256, rng() * 9, rng() * 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function makeLabelTexture(lines, options = {}) {
  const {
    width = 512,
    height = 256,
    bg = '#d7cfb8',
    fg = '#171817',
    accent = '#c4551e',
    stripe = true,
    align = 'left',
  } = options;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  if (stripe) {
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, width, Math.max(10, height * 0.055));
  }
  const padding = width * 0.055;
  ctx.textBaseline = 'middle';
  let y = padding + height * 0.12;
  lines.forEach((line, index) => {
    const big = index === 0;
    const size = big ? height * 0.18 : height * 0.092;
    ctx.font = `${big ? '700' : '500'} ${size}px "Helvetica Neue", Arial, sans-serif`;
    ctx.fillStyle = index === 0 ? fg : '#3a3a37';
    ctx.textAlign = align;
    const x = align === 'center' ? width / 2 : padding;
    ctx.fillText(line, x, y);
    y += size * (big ? 1.55 : 1.5);
  });
  const rng = mulberry32(22);
  for (let i = 0; i < 500; i += 1) {
    ctx.fillStyle = `rgba(40,38,32,${rng() * 0.04})`;
    ctx.fillRect(rng() * width, rng() * height, rng() * 8, rng() * 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function makeGrimeTexture(seed = 3, size = 256) {
  const height = makeSurfaceHeight({ seed, size, base: 180, blobs: 120, grit: 5000 });
  return height;
}

export class Materials {
  constructor(renderer) {
    this.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const cast = makeSurfaceHeight({ seed: 2, base: 140, blobs: 280, grit: 3200 });
    const brush = makeSurfaceHeight({ seed: 8, base: 140, blobs: 40, grit: 900, streak: 74 });
    const rubberHeight = makeSurfaceHeight({ seed: 31, base: 132, blobs: 30, grit: 6000 });

    this.castRoughness = toTexture(cast, { repeat: 2, anisotropy: this.anisotropy });
    this.castNormal = toTexture(heightToNormal(cast, 1.35), { repeat: 2, anisotropy: this.anisotropy });
    this.brushRoughness = toTexture(brush, { repeat: 2, anisotropy: this.anisotropy });
    this.brushNormal = toTexture(heightToNormal(brush, 0.8), { repeat: 2, anisotropy: this.anisotropy });
    this.rubberRoughness = toTexture(rubberHeight, { repeat: 3, anisotropy: this.anisotropy });
    this.rubberNormal = toTexture(heightToNormal(rubberHeight, 1.5), { repeat: 3, anisotropy: this.anisotropy });
    this.hazard = makeStripeTexture();
    this.hazard.repeat.set(5, 1);
    this.concrete = makeConcreteMaps(this.anisotropy);
    this.floorColor = this.concrete.color;
    this.floorColor.repeat.set(10, 9);
    this.concrete.roughness.repeat.set(10, 9);
    this.concrete.normal.repeat.set(10, 9);

    // Library textures are reused by every engine; disposeObject() must not free them.
    for (const value of Object.values(this)) {
      const list = value && value.isTexture ? [value] : value && typeof value === 'object' ? Object.values(value) : [];
      for (const tex of list) if (tex && tex.isTexture) tex.userData.shared = true;
    }
  }

  standard(color, options = {}) {
    const {
      roughness = 0.5,
      metalness = 0,
      roughnessMap = null,
      normalMap = null,
      normalScale = 1,
      map = null,
      envMapIntensity = 0.9,
      side = THREE.FrontSide,
      emissive = 0x000000,
      emissiveIntensity = 0,
      transparent = false,
      opacity = 1,
      depthWrite = true,
    } = options;
    // A normal map on a very dark, non-metallic surface renders pure black (the
    // perturbed normals leave only a sliver of diffuse light). Dark parts keep
    // their roughness variation but go without the normal map.
    const lum = new THREE.Color(color).getHSL({}).l;
    const useNormal = normalMap && lum > 0.2;
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      map,
      roughnessMap,
      normalMap: useNormal ? normalMap : null,
      envMapIntensity,
      side,
      emissive,
      emissiveIntensity,
      transparent,
      opacity,
      depthWrite,
      dithering: true,
    });
    if (useNormal) {
      mat.normalScale.set(normalScale, normalScale);
    }
    return mat;
  }

  castIron(color = 0x3b3d3c) {
    return this.standard(color, {
      roughness: 0.66,
      metalness: 0.62,
      roughnessMap: this.castRoughness,
      normalMap: this.castNormal,
      normalScale: 0.55,
      envMapIntensity: 0.75,
    });
  }

  castAluminum(color = 0xa7a9a4) {
    return this.standard(color, {
      roughness: 0.42,
      metalness: 0.83,
      roughnessMap: this.castRoughness,
      normalMap: this.castNormal,
      normalScale: 0.3,
      envMapIntensity: 1.05,
    });
  }

  machinedAluminum(color = 0xc9c9c3) {
    return this.standard(color, {
      roughness: 0.27,
      metalness: 0.96,
      roughnessMap: this.brushRoughness,
      normalMap: this.brushNormal,
      normalScale: 0.22,
      envMapIntensity: 1.25,
    });
  }

  forgedSteel(color = 0x8f9499) {
    return this.standard(color, {
      roughness: 0.33,
      metalness: 1,
      roughnessMap: this.brushRoughness,
      normalMap: this.brushNormal,
      normalScale: 0.18,
      envMapIntensity: 1.2,
    });
  }

  darkSteel(color = 0x4e5357) {
    return this.standard(color, {
      roughness: 0.48,
      metalness: 0.95,
      roughnessMap: this.castRoughness,
      normalMap: this.castNormal,
      normalScale: 0.25,
      envMapIntensity: 0.85,
    });
  }

  chrome(color = 0xe9e8e2) {
    return this.standard(color, {
      roughness: 0.12,
      metalness: 1,
      envMapIntensity: 1.5,
    });
  }

  stainless(color = 0xb8b3a8, heat = false) {
    return this.standard(color, {
      roughness: heat ? 0.36 : 0.24,
      metalness: 1,
      roughnessMap: this.brushRoughness,
      normalMap: this.brushNormal,
      normalScale: 0.13,
      envMapIntensity: 1.28,
    });
  }

  paint(color, options = {}) {
    const {
      roughness = 0.42,
      clearcoat = 0.45,
      clearcoatRoughness = 0.24,
      metalness = 0.15,
      envMapIntensity = 0.85,
      emissive = 0x000000,
      emissiveIntensity = 0,
    } = options;
    return new THREE.MeshPhysicalMaterial({
      color,
      roughness,
      metalness,
      clearcoat,
      clearcoatRoughness,
      envMapIntensity,
      emissive,
      emissiveIntensity,
      dithering: true,
    });
  }

  wrinkle(color = 0x17191a) {
    return new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.82,
      metalness: 0.34,
      roughnessMap: this.castRoughness,
      clearcoat: 0.08,
      clearcoatRoughness: 0.7,
      envMapIntensity: 0.55,
      dithering: true,
    });
  }

  rubber(color = 0x111214) {
    return this.standard(color, {
      roughness: 0.88,
      metalness: 0,
      roughnessMap: this.rubberRoughness,
      normalMap: this.rubberNormal,
      normalScale: 0.5,
      envMapIntensity: 0.35,
    });
  }

  silicone(color = 0xb84a20) {
    return this.standard(color, {
      roughness: 0.64,
      metalness: 0.04,
      roughnessMap: this.rubberRoughness,
      envMapIntensity: 0.45,
    });
  }

  plastic(color, roughness = 0.5) {
    return this.standard(color, { roughness, metalness: 0.03, envMapIntensity: 0.5 });
  }

  glass(color = 0x93b6be) {
    return new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.06,
      metalness: 0,
      transmission: 0.0,
      transparent: true,
      opacity: 0.22,
      envMapIntensity: 1.4,
      side: THREE.DoubleSide,
      depthWrite: false,
      dithering: true,
    });
  }

  liner() {
    return new THREE.MeshPhysicalMaterial({
      color: 0x596166,
      roughness: 0.2,
      metalness: 0.95,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
      envMapIntensity: 1.2,
      dithering: true,
    });
  }

  emissive(color, intensity = 2) {
    return new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: intensity,
      roughness: 0.4,
      metalness: 0.1,
      toneMapped: false,
    });
  }

  hazardMaterial() {
    return this.standard(0xffffff, {
      roughness: 0.67,
      metalness: 0.05,
      map: this.hazard,
      envMapIntensity: 0.45,
    });
  }

  screenshot() {
    return this.standard(0x0b1012, { roughness: 0.18, metalness: 0.2, envMapIntensity: 0.4 });
  }
}

export { makeSurfaceHeight, heightToNormal, mulberry32 };
