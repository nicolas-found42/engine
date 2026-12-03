import * as THREE from 'three';
import {
  roundedBox,
  addMesh,
  boltField,
  makeHose,
} from '../kit/geometry.js';
import { makeLabelTexture, mulberry32 } from '../kit/materials.js';

function toTexture(canvas, repeatX = 1, repeatY = 1, srgb = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMetalPanels() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#687175';
  ctx.fillRect(0, 0, 1024, 512);
  const rng = mulberry32(12);
  for (let i = 0; i < 900; i += 1) {
    const v = 60 + rng() * 60;
    ctx.fillStyle = `rgba(${v},${v + 4},${v + 5},${rng() * 0.08})`;
    ctx.fillRect(0, rng() * 512, 1024, 1 + rng() * 2);
  }
  ctx.strokeStyle = 'rgba(21,24,26,0.5)';
  ctx.lineWidth = 3;
  for (let x = 0; x <= 1024; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(160,165,168,0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 4, 0);
    ctx.lineTo(x + 4, 512);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(21,24,26,0.5)';
    ctx.lineWidth = 3;
  }
  for (const y of [128, 384]) {
    ctx.strokeStyle = 'rgba(24,27,29,0.36)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }
  // Scuffs near the bottom.
  for (let i = 0; i < 70; i += 1) {
    const x = rng() * 1024;
    const y = 380 + rng() * 120;
    ctx.strokeStyle = `rgba(20,22,23,${rng() * 0.14})`;
    ctx.lineWidth = 0.8 + rng() * 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + rng() * 70, y + (rng() - 0.5) * 5);
    ctx.stroke();
  }
  return canvas;
}

function makeWoodTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#78603f';
  ctx.fillRect(0, 0, 1024, 512);
  const rng = mulberry32(41);
  for (let p = 0; p < 4; p += 1) {
    const y = p * 128;
    const base = 96 + rng() * 34;
    ctx.fillStyle = `rgb(${base + 20},${base - 8},${base - 42})`;
    ctx.fillRect(0, y + 2, 1024, 124);
    for (let i = 0; i < 90; i += 1) {
      const yy = y + rng() * 124;
      ctx.strokeStyle = `rgba(45,31,18,${0.05 + rng() * 0.18})`;
      ctx.lineWidth = 0.6 + rng() * 2;
      ctx.beginPath();
      ctx.moveTo(0, yy);
      for (let x = 0; x <= 1024; x += 42) {
        ctx.lineTo(x, yy + Math.sin(x * 0.014 + i) * 2.2);
      }
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(25,20,14,0.5)';
    ctx.fillRect(0, y, 1024, 2);
  }
  // Scratches and oil stains.
  for (let i = 0; i < 80; i += 1) {
    const x = rng() * 1024;
    const y = rng() * 512;
    ctx.strokeStyle = `rgba(40,31,22,${rng() * 0.2})`;
    ctx.lineWidth = 0.6 + rng();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 10 + rng() * 60, y + (rng() - 0.5) * 8);
    ctx.stroke();
  }
  const grad = ctx.createRadialGradient(680, 240, 0, 680, 240, 90);
  grad.addColorStop(0, 'rgba(38,28,18,0.16)');
  grad.addColorStop(1, 'rgba(38,28,18,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);
  return canvas;
}

function makePegboardTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#343a39';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 14; y < 512; y += 24) {
    for (let x = 14; x < 512; x += 24) {
      ctx.fillStyle = 'rgba(10,12,12,0.55)';
      ctx.beginPath();
      ctx.arc(x, y, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(150,155,150,0.07)';
      ctx.beginPath();
      ctx.arc(x - 0.6, y - 0.7, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return canvas;
}

function makeWindowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, '#cfdfe4');
  sky.addColorStop(0.42, '#a7c5d1');
  sky.addColorStop(0.7, '#7f9aa5');
  sky.addColorStop(1, '#536c75');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 512);
  // Distant industrial silhouettes.
  ctx.fillStyle = 'rgba(30,40,44,0.6)';
  const rng = mulberry32(6);
  for (let i = 0; i < 20; i += 1) {
    const w = 30 + rng() * 90;
    const h = 40 + rng() * 150;
    ctx.fillRect(i * 53, 512 - h - 70, w, h);
  }
  ctx.fillStyle = 'rgba(230,241,243,0.32)';
  for (let i = 0; i < 8; i += 1) {
    ctx.fillRect(rng() * 1024, 300 + rng() * 90, 50 + rng() * 140, 2);
  }
  ctx.fillStyle = 'rgba(15,21,23,0.4)';
  ctx.fillRect(0, 0, 1024, 48);
  return canvas;
}

function makeCardboard() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#9b7f58';
  ctx.fillRect(0, 0, 512, 512);
  const rng = mulberry32(17);
  for (let i = 0; i < 2000; i += 1) {
    const v = 85 + rng() * 70;
    ctx.fillStyle = `rgba(${v},${v - 20},${v - 45},${rng() * 0.12})`;
    ctx.fillRect(rng() * 512, rng() * 512, 1 + rng() * 3, 1);
  }
  ctx.strokeStyle = 'rgba(60,44,26,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.stroke();
  return canvas;
}

function makeRadialShadow() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 125);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.45, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

export class Workshop {
  constructor({ scene, materials }) {
    this.scene = scene;
    this.mats = materials;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.colliders = [];
    this.dust = null;
    this.buildTextures();
    this.buildShell();
    this.buildCeiling();
    this.buildLights();
    this.buildMarkings();
    this.buildWorkbench();
    this.buildToolChest();
    this.buildStorage();
    this.buildWallDetails();
    this.buildCellBackdrop();
    this.buildHoist();
    this.buildDust();
  }

  buildTextures() {
    this.metalPanels = toTexture(makeMetalPanels(), 10, 2.2);
    this.metalPanelsRough = toTexture(makeMetalPanels(), 10, 2.2, false);
    this.wood = toTexture(makeWoodTexture(), 1, 1);
    this.pegboard = toTexture(makePegboardTexture(), 2.4, 1.6);
    this.windowView = toTexture(makeWindowTexture(), 1, 1);
    this.wallPanels = toTexture(makeMetalPanels(), 6, 2.0);
    this.cardboard = toTexture(makeCardboard(), 1, 1);
    this.contactShadow = makeRadialShadow();
  }

  shadowDecal(x, z, sx, sz, opacity = 0.55, y = 0.004) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: this.contactShadow,
        transparent: true,
        depthWrite: false,
        opacity,
      }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sz, 1);
    mesh.renderOrder = 1;
    this.root.add(mesh);
    return mesh;
  }

  buildShell() {
    const m = this.mats;
    const floorMat = new THREE.MeshPhysicalMaterial({
      color: 0x6f6c65,
      map: m.floorColor,
      roughnessMap: m.concrete.roughness,
      normalMap: m.concrete.normal,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: 0.52,
      metalness: 0.03,
      clearcoat: 0.18,
      clearcoatRoughness: 0.38,
      envMapIntensity: 0.36,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 22, 1, 1), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.root.add(floor);
    this.floor = floor;

    const wallPaint = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.wallPanels,
      roughness: 0.62,
      metalness: 0.22,
      envMapIntensity: 0.45,
    });
    const wainscot = m.standard(0x3b4447, {
      roughness: 0.58,
      metalness: 0.25,
      roughnessMap: m.castRoughness,
      envMapIntensity: 0.4,
    });
    const panelMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.metalPanels,
      roughness: 0.59,
      metalness: 0.52,
      roughnessMap: this.metalPanelsRough,
      envMapIntensity: 0.5,
    });
    const ceilingMat = m.standard(0x2b3134, {
      roughness: 0.86,
      metalness: 0.1,
      envMapIntensity: 0.2,
    });
    const trim = m.darkSteel(0x333b3d);

    const wallH = 5.5;
    // Back wall (+Z).
    addMesh(this.root, new THREE.BoxGeometry(18.4, wallH, 0.24), wallPaint, [0, wallH / 2, 6.4]);
    addMesh(this.root, new THREE.BoxGeometry(18.4, 1.7, 0.1), wainscot, [0, 0.85, 6.25]);
    addMesh(this.root, new THREE.BoxGeometry(18.4, 0.06, 0.26), trim, [0, 1.71, 6.24]);
    addMesh(this.root, new THREE.BoxGeometry(18.4, 0.05, 0.12), m.paint(0xb98526, { roughness: 0.5, metalness: 0.2 }), [0, 1.28, 6.19]);

    // Side walls.
    addMesh(this.root, new THREE.BoxGeometry(0.24, wallH, 14.4), wallPaint, [-8.6, wallH / 2, -0.1]);
    addMesh(this.root, new THREE.BoxGeometry(0.24, wallH, 14.4), wallPaint, [8.6, wallH / 2, -0.1]);
    addMesh(this.root, new THREE.BoxGeometry(0.24, 1.7, 14.4), wainscot, [-8.45, 0.85, -0.1]);
    addMesh(this.root, new THREE.BoxGeometry(0.24, 1.7, 14.4), wainscot, [8.45, 0.85, -0.1]);
    // Front wall behind the start camera.
    addMesh(this.root, new THREE.BoxGeometry(18.4, wallH, 0.24), wallPaint, [0, wallH / 2, -6.7]);

    // Riveted wall panel bands.
    addMesh(this.root, new THREE.BoxGeometry(18.4, 2.1, 0.04), panelMat, [0, 3.15, 6.33]);
    addMesh(this.root, new THREE.BoxGeometry(0.04, 2.1, 14.4), panelMat, [-8.42, 3.15, -0.1]);
    addMesh(this.root, new THREE.BoxGeometry(0.04, 2.1, 14.4), panelMat, [8.42, 3.15, -0.1]);

    // Ceiling plane.
    const ceiling = addMesh(this.root, new THREE.BoxGeometry(18.4, 0.2, 14.4), ceilingMat, [0, 5.55, -0.1]);
    ceiling.castShadow = false;

    // Wall girts and columns.
    for (const z of [-6.0, -2.8, 0.4, 3.6, 6.2]) {
      for (const x of [-8.34, 8.34]) {
        const col = new THREE.Group();
        addMesh(col, new THREE.BoxGeometry(0.09, 4.6, 0.24), trim, [0, 2.6, 0]);
        addMesh(col, new THREE.BoxGeometry(0.24, 4.6, 0.07), trim, [0, 2.6, 0]);
        col.position.set(x, 0, z);
        this.root.add(col);
      }
    }
    for (const y of [2.0, 4.25]) {
      addMesh(this.root, new THREE.BoxGeometry(18.35, 0.12, 0.28), trim, [0, y, 6.16]);
      addMesh(this.root, new THREE.BoxGeometry(0.28, 0.12, 14.3), trim, [-8.3, y, -0.1]);
      addMesh(this.root, new THREE.BoxGeometry(0.28, 0.12, 14.3), trim, [8.3, y, -0.1]);
    }

    // Observation window on the rear wall.
    addMesh(this.root, new THREE.BoxGeometry(4.3, 1.9, 0.1), m.standard(0x14191b, { roughness: 0.2, metalness: 0.5 }), [2.5, 3.58, 6.32]);
    const view = new THREE.Mesh(new THREE.PlaneGeometry(4.05, 1.65), new THREE.MeshBasicMaterial({
      map: this.windowView,
      toneMapped: true,
      color: 0xa8c0c9,
    }));
    view.position.set(2.5, 3.58, 6.265);
    view.rotation.y = Math.PI;
    this.root.add(view);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xa4c3cc,
      roughness: 0.04,
      metalness: 0.0,
      transparent: true,
      opacity: 0.14,
      envMapIntensity: 0.7,
      depthWrite: false,
    });
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(4.05, 1.65), glassMat);
    glass.position.set(2.5, 3.58, 6.22);
    this.root.add(glass);
    for (const x of [0.45, 1.475, 2.5, 3.525, 4.55]) {
      addMesh(this.root, roundedBox(0.09, 1.86, 0.13, 0.01, 2), trim, [x, 3.58, 6.24]);
    }
    for (const y of [2.68, 3.58, 4.48]) {
      addMesh(this.root, roundedBox(4.22, 0.075, 0.13, 0.01, 2), trim, [2.5, y, 6.24]);
    }
    for (const [x, y] of [
      [0.3, 2.5], [4.7, 2.5], [0.3, 4.65], [4.7, 4.65],
    ]) {
      addMesh(this.root, new THREE.CylinderGeometry(0.07, 0.07, 0.18, 6), m.darkSteel(0x474d4f), [x, y, 6.25], [Math.PI / 2, 0, 0]);
    }

    // Rear wall signage.
    const signMat = new THREE.MeshStandardMaterial({
      map: makeLabelTexture(['TEST CELL 07', 'PRECISION DYNAMICS · V8 DYNAMOMETER', 'MAX 4000 RPM · 600 kW'], {
        width: 1024,
        height: 320,
        bg: '#202729',
        fg: '#e0d9c8',
        accent: '#c69a34',
        stripe: true,
      }),
      roughness: 0.5,
      metalness: 0.55,
      envMapIntensity: 0.5,
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.06), signMat);
    sign.position.set(-3.4, 4.25, 6.305);
    sign.rotation.y = Math.PI;
    this.root.add(sign);
    addMesh(this.root, roundedBox(3.55, 1.2, 0.04, 0.015, 2), trim, [-3.4, 4.25, 6.32]);
    // sign sits just in front of its backing plate
    sign.position.z = 6.292;

    // Large roller door on the left wall.
    addMesh(this.root, new THREE.BoxGeometry(0.06, 4.3, 3.8), m.standard(0x353d40, { roughness: 0.55, metalness: 0.55 }), [-8.43, 2.15, -1.5]);
    for (let i = 0; i < 24; i += 1) {
      addMesh(this.root, roundedBox(0.04, 0.14, 3.76, 0.02, 2), m.darkSteel(i % 2 ? 0x4d575b : 0x444d50), [-8.39, 0.12 + i * 0.174, -1.5]);
    }
    addMesh(this.root, roundedBox(0.05, 0.14, 4.02, 0.02, 2), m.paint(0xc3942d, { roughness: 0.5, metalness: 0.2 }), [-8.36, 4.32, -1.5]);
    for (const z of [-3.45, 0.45]) {
      addMesh(this.root, roundedBox(0.06, 4.34, 0.12, 0.02, 2), m.paint(0xc3942d, { roughness: 0.5, metalness: 0.2 }), [-8.36, 2.17, z]);
    }
    addMesh(this.root, new THREE.BoxGeometry(0.08, 0.22, 0.5), m.darkSteel(0x3e4548), [-8.34, 1.3, 0.1]);

    // Exit sign above the rear door.
    const exitSign = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.2), new THREE.MeshBasicMaterial({
      map: makeLabelTexture(['EXIT'], {
        width: 256,
        height: 96,
        bg: '#0d2b21',
        fg: '#8df0b8',
        accent: '#0d2b21',
        stripe: false,
        align: 'center',
      }),
      toneMapped: false,
    }));
    exitSign.position.set(-8.35, 3.7, -1.5);
    exitSign.rotation.y = Math.PI / 2;
    this.root.add(exitSign);

    // Right-wall electrical cabinets.
    this.buildElectricalCabinets();

    // Collision bounds for the room are handled by the camera rig.
    this.colliders.push(
      { minX: -8.4, maxX: -7.8, minZ: -7, maxZ: 6.2 },
      { minX: 7.8, maxX: 8.6, minZ: -7, maxZ: 6.2 },
      { minX: -8.4, maxX: 8.6, minZ: 6.0, maxZ: 6.7 },
      { minX: -8.4, maxX: 8.6, minZ: -6.9, maxZ: -6.3 },
    );

    // Dark anti-slip cell mat and painted boundary around the test stand.
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0x1d2224,
      roughness: 0.92,
      metalness: 0.06,
      clearcoat: 0.0,
      envMapIntensity: 0.3,
    });
    addMesh(this.root, new THREE.BoxGeometry(2.25, 0.008, 3.5), mat, [0, 0.007, 0.35]);
    this.shadowDecal(0, 0.28, 2.5, 3.3, 0.55, 0.013);
    const boundary = m.paint(0xd0a02c, { roughness: 0.62, metalness: 0.06, envMapIntensity: 0.35 });
    for (const [x, z, sx, sz] of [
      [0, -1.46, 2.35, 0.035],
      [0, 2.14, 2.35, 0.035],
      [-1.15, 0.34, 0.035, 3.55],
      [1.15, 0.34, 0.035, 3.55],
    ]) {
      addMesh(this.root, new THREE.BoxGeometry(sx, 0.006, sz), boundary, [x, 0.013, z]);
    }
  }

  buildElectricalCabinets() {
    const m = this.mats;
    const group = new THREE.Group();
    group.position.set(8.33, 0, 2.2);
    this.root.add(group);
    const cabMat = m.standard(0x5e6668, { roughness: 0.5, metalness: 0.5 });
    const dark = m.darkSteel(0x33393b);
    const hazard = m.hazardMaterial();
    for (let i = 0; i < 3; i += 1) {
      const z = -1.05 + i * 1.05;
      addMesh(group, roundedBox(0.36, 1.8, 0.92, 0.022, 3), cabMat, [0, 1.12, z]);
      addMesh(group, roundedBox(0.012, 0.3, 0.72, 0.01, 2), dark, [-0.19, 1.35, z]);
      for (let v = 0; v < 7; v += 1) {
        addMesh(group, roundedBox(0.008, 0.012, 0.62, 0.004, 1), m.standard(0x141718, { roughness: 0.8 }), [-0.2, 1.25 + v * 0.03, z]);
      }
      addMesh(group, roundedBox(0.01, 0.38, 0.04, 0.005, 2), m.chrome(0x9b9d98), [-0.2, 1.2, z + 0.4]);
      addMesh(group, new THREE.CylinderGeometry(0.018, 0.018, 0.01, 12), m.paint(0xd44e24, { roughness: 0.4 }), [-0.195, 1.9, z + 0.32], [0, 0, Math.PI / 2]);
      addMesh(group, roundedBox(0.015, 0.13, 0.28, 0.004, 2), hazard, [-0.2, 0.64, z]);
    }
    addMesh(group, new THREE.BoxGeometry(0.1, 0.24, 3.2), dark, [0.08, 0.12, 0]);
    this.colliders.push({ minX: 7.6, maxX: 8.6, minZ: 0.2, maxZ: 4.2 });
  }

  buildCeiling() {
    const m = this.mats;
    const steel = m.darkSteel(0x262c2f);
    const steelLight = m.darkSteel(0x333a3e);
    const group = new THREE.Group();
    this.root.add(group);

    // Transverse roof trusses.
    for (const z of [-5.2, -2.2, 0.8, 3.8]) {
      const truss = new THREE.Group();
      truss.position.z = z;
      group.add(truss);
      addMesh(truss, new THREE.BoxGeometry(17.2, 0.16, 0.3), steel, [0, 5.0, 0]);
      addMesh(truss, new THREE.BoxGeometry(17.2, 0.1, 0.16), steelLight, [0, 5.25, 0]);
      const count = 11;
      for (let i = 0; i <= count; i += 1) {
        const x = -7.8 + (i / count) * 15.6;
        addMesh(truss, new THREE.BoxGeometry(0.06, 0.3, 0.06), steelLight, [x, 5.12, 0]);
      }
      for (let i = 0; i < count; i += 1) {
        const x = -7.8 + ((i + 0.5) / count) * 15.6;
        const brace = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 0.04), steelLight);
        brace.position.set(x, 5.12, 0);
        brace.rotation.z = i % 2 ? 0.62 : -0.62;
        truss.add(brace);
      }
    }
    // Longitudinal purlins.
    for (const x of [-6.8, -4.2, -1.4, 1.4, 4.2, 6.8]) {
      addMesh(group, new THREE.BoxGeometry(0.12, 0.14, 13.8), steel, [x, 5.3, -0.1]);
    }

    // Hanging LED high bays.
    this.fixtures = [];
    const fixturePositions = [
      [-1.7, 0.8, 0.35],
      [1.8, 0.9, 0.35],
      [0.0, -2.45, 0.45],
    ];
    for (const [x, z, scale] of fixturePositions) {
      const housing = new THREE.Group();
      housing.position.set(x, 4.62, z);
      group.add(housing);
      addMesh(housing, roundedBox(1.15 * scale, 0.12, 0.38, 0.03, 3), m.standard(0x1a1e20, { roughness: 0.5, metalness: 0.7 }), [0, 0, 0]);
      addMesh(housing, roundedBox(1.03 * scale, 0.026, 0.3, 0.008, 2), new THREE.MeshBasicMaterial({
        color: 0xfff3da,
        toneMapped: false,
      }), [0, -0.066, 0]);
      addMesh(housing, roundedBox(1.17 * scale, 0.035, 0.4, 0.01, 2), m.darkSteel(0x3b4245), [0, 0.066, 0]);
      for (const xr of [-0.45, 0.45]) {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.82, 8), steelLight);
        rod.position.set(xr, 0.44, 0);
        housing.add(rod);
      }
      this.fixtures.push(housing);
    }

    // Linear wall-wash strips.
    for (const x of [-6.2, -3.1, 3.1, 6.2]) {
      addMesh(group, new THREE.BoxGeometry(0.72, 0.035, 0.07), new THREE.MeshBasicMaterial({
        color: 0xffe8c8,
        toneMapped: false,
      }), [x, 4.42, 6.06]);
    }

    // Fire sprinkler main and drains.
    const redPipe = m.paint(0x7c2a21, { roughness: 0.5, metalness: 0.4 });
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 17, 16), redPipe);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(0, 5.05, 2.7);
    group.add(pipe);
    for (const x of [-6.5, -3.2, 0, 3.2, 6.5]) {
      const drop = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 10), redPipe);
      drop.position.set(x, 4.96, 2.7);
      group.add(drop);
      const sprinkler = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.05, 8), m.chrome(0x9c7a4c));
      sprinkler.position.set(x, 4.85, 2.7);
      sprinkler.rotation.z = Math.PI;
      group.add(sprinkler);
    }
    // Cable tray.
    for (const x of [-7.2, 7.2]) {
      addMesh(group, new THREE.BoxGeometry(0.32, 0.06, 13.6), m.darkSteel(0x4a5052), [x, 4.78, -0.1]);
    }
  }

  buildLights() {
    const lights = new THREE.Group();
    this.root.add(lights);
    this.lightGroup = lights;

    const hemi = new THREE.HemisphereLight(0xc5dae4, 0x3b342b, 0.42);
    lights.add(hemi);

    const key = new THREE.DirectionalLight(0xffeed9, 2.75);
    key.position.set(4.6, 7.2, -3.6);
    key.target.position.set(0, 1.0, 0.2);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -4.2;
    key.shadow.camera.right = 4.2;
    key.shadow.camera.top = 4.2;
    key.shadow.camera.bottom = -3.2;
    key.shadow.camera.near = 1.0;
    key.shadow.camera.far = 18;
    key.shadow.bias = -0.00012;
    key.shadow.normalBias = 0.018;
    key.shadow.radius = 2.5;
    lights.add(key);
    lights.add(key.target);
    this.keyLight = key;

    const rim = new THREE.DirectionalLight(0x93b7cf, 0.9);
    rim.position.set(-5.5, 4.0, 4.2);
    rim.target.position.set(0, 1.2, 0);
    lights.add(rim);
    lights.add(rim.target);

    const overhead = new THREE.SpotLight(0xffe8cc, 42, 11, 0.68, 0.94, 2);
    overhead.position.set(0.2, 4.5, 0.4);
    overhead.target.position.set(0, 1.05, 0.1);
    overhead.castShadow = true;
    overhead.shadow.mapSize.set(1024, 1024);
    overhead.shadow.camera.near = 0.5;
    overhead.shadow.camera.far = 10;
    overhead.shadow.bias = -0.00015;
    overhead.shadow.normalBias = 0.018;
    lights.add(overhead);
    lights.add(overhead.target);
    this.overheadLight = overhead;

    const coolFill = new THREE.SpotLight(0x9ec4d8, 28, 12, 0.7, 0.9, 2);
    coolFill.position.set(-3.6, 4.2, -2.6);
    coolFill.target.position.set(-0.2, 1.2, 0.2);
    lights.add(coolFill);
    lights.add(coolFill.target);

    const windowGlow = new THREE.PointLight(0xadcbd8, 16, 10, 2);
    windowGlow.position.set(2.5, 3.4, 5.9);
    lights.add(windowGlow);

    const workbenchLight = new THREE.PointLight(0xffdcae, 8, 6, 2);
    workbenchLight.position.set(-2.8, 2.4, 5.2);
    lights.add(workbenchLight);

    const frontFill = new THREE.SpotLight(0xdce8f1, 32, 10, 0.6, 0.9, 2);
    frontFill.position.set(3.4, 2.6, -3.6);
    frontFill.target.position.set(0, 1.05, 0.1);
    lights.add(frontFill);
    lights.add(frontFill.target);

    const windowFill = new THREE.DirectionalLight(0xbfd9e4, 0.7);
    windowFill.position.set(-2.5, 4.0, 6.0);
    windowFill.target.position.set(0, 1.0, 0);
    lights.add(windowFill);
    lights.add(windowFill.target);

    const warmRim = new THREE.DirectionalLight(0xffc793, 1.15);
    warmRim.position.set(-4.0, 3.0, 2.8);
    warmRim.target.position.set(0.2, 1.15, 0);
    lights.add(warmRim);
    lights.add(warmRim.target);

    const coolRim = new THREE.DirectionalLight(0xa8cee0, 0.55);
    coolRim.position.set(4.0, 2.5, -2.0);
    coolRim.target.position.set(0, 1.0, 0);
    lights.add(coolRim);
    lights.add(coolRim.target);

    const consoleGlow = new THREE.PointLight(0x6fd5c1, 2.2, 2.2, 2);
    consoleGlow.position.set(1.55, 1.25, 0.85);
    lights.add(consoleGlow);
    this.consoleGlow = consoleGlow;

    // Large-format soft sources give the metals broad, readable highlights.
    const topSoft = new THREE.RectAreaLight(0xfff2df, 4.1, 3.2, 2.0);
    topSoft.position.set(0.1, 3.9, 0.15);
    topSoft.lookAt(0, 1.15, 0);
    lights.add(topSoft);
    const cameraSoft = new THREE.RectAreaLight(0xbcd6e4, 2.8, 2.4, 2.4);
    cameraSoft.position.set(1.2, 2.0, -3.0);
    cameraSoft.lookAt(0, 1.15, 0);
    lights.add(cameraSoft);
    const rimSoft = new THREE.RectAreaLight(0xffd6a6, 2.4, 2.0, 1.6);
    rimSoft.position.set(-1.9, 2.4, 1.7);
    rimSoft.lookAt(0, 1.15, 0);
    lights.add(rimSoft);
    this.areaLights = [topSoft, cameraSoft, rimSoft];
  }

  buildMarkings() {
    const paint = this.mats.standard(0xd0a02c, {
      roughness: 0.66,
      metalness: 0.03,
      envMapIntensity: 0.3,
    });
    const white = this.mats.standard(0xc8c4b6, {
      roughness: 0.7,
      metalness: 0.02,
      envMapIntensity: 0.25,
    });
    const group = new THREE.Group();
    group.position.y = 0.006;
    this.root.add(group);
    const strip = (w, d, x, z, mat = paint) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, 0, z);
      mesh.renderOrder = 2;
      group.add(mesh);
    };
    // Engine cell safety rectangle.
    strip(3.2, 0.055, 0, -1.62);
    strip(3.2, 0.055, 0, 2.12);
    strip(0.055, 3.8, -1.6, 0.25);
    strip(0.055, 3.8, 1.6, 0.25);
    // Corner ticks.
    for (const [x, z] of [
      [-1.6, -1.62], [1.6, -1.62], [-1.6, 2.12], [1.6, 2.12],
    ]) {
      strip(0.35, 0.055, x, z + (z < 0 ? 0.28 : -0.28));
      strip(0.055, 0.35, x + (x < 0 ? 0.28 : -0.28), z);
    }
    // Dashed walkway to the exit.
    for (let z = -5.2; z < 5.3; z += 1.0) {
      strip(0.05, 0.48, 4.9, z, white);
    }
    for (let x = 1.4; x < 7.8; x += 0.95) {
      strip(0.5, 0.05, x, 5.2, white);
    }
    // Stencilled cell number.
    const stencil = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75), new THREE.MeshBasicMaterial({
      map: makeLabelTexture(['07'], {
        width: 256,
        height: 256,
        bg: '#8c887f',
        fg: '#b9a25f',
        accent: '#8c887f',
        stripe: false,
        align: 'center',
      }),
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      toneMapped: true,
    }));
    stencil.rotation.x = -Math.PI / 2;
    stencil.rotation.z = 0.25;
    stencil.position.set(-2.2, 0.008, -2.2);
    this.root.add(stencil);

    // Floor drain.
    addMesh(group, new THREE.BoxGeometry(0.85, 0.02, 0.55), this.mats.darkSteel(0x2a2e30), [3.3, 0.01, -1.5]);
    for (let i = 0; i < 8; i += 1) {
      addMesh(group, new THREE.BoxGeometry(0.72, 0.012, 0.035), this.mats.darkSteel(0x5a6062), [3.3, 0.022, -1.7 + i * 0.055]);
    }
  }

  buildWorkbench() {
    const m = this.mats;
    const group = new THREE.Group();
    group.position.set(-2.95, 0, 5.0);
    this.root.add(group);
    this.workbenchGroup = group;
    const steel = m.darkSteel(0x3c4346);
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.wood,
      roughness: 0.66,
      metalness: 0.02,
      envMapIntensity: 0.25,
    });
    const peg = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.pegboard,
      roughness: 0.8,
      metalness: 0.05,
    });
    const accent = m.paint(0xb27828, { roughness: 0.55, metalness: 0.15 });
    const dark = m.standard(0x232829, { roughness: 0.55, metalness: 0.4 });

    // Legs and lower shelf.
    for (const x of [-1.0, 1.0]) {
      for (const z of [-0.38, 0.38]) {
        addMesh(group, roundedBox(0.07, 0.92, 0.07, 0.008, 2), steel, [x, 0.46, z]);
      }
    }
    addMesh(group, roundedBox(2.3, 0.06, 0.88, 0.01, 2), steel, [0, 0.24, 0]);
    // Wooden top.
    addMesh(group, roundedBox(2.4, 0.085, 1.02, 0.018, 4), woodMat, [0, 0.93, 0]);
    addMesh(group, roundedBox(2.44, 0.04, 1.06, 0.008, 2), m.darkSteel(0x4c5253), [0, 0.885, 0]);
    // Backsplash.
    addMesh(group, roundedBox(2.4, 0.1, 0.05, 0.01, 2), steel, [0, 1.01, 0.48]);

    // Pegboard with hanging tools, mounted on a dark steel back panel.
    addMesh(group, roundedBox(2.55, 1.85, 0.035, 0.012, 3), m.standard(0x252b2c, { roughness: 0.6, metalness: 0.5 }), [0, 1.98, 0.56]);
    addMesh(group, roundedBox(2.1, 1.35, 0.035, 0.01, 2), m.standard(0x2c3334, { roughness: 0.8, metalness: 0.1 }), [0, 1.98, 0.52]);
    const pegFace = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 1.29), peg);
    pegFace.position.set(0, 1.98, 0.5015);
    pegFace.rotation.y = Math.PI;
    pegFace.scale.x = -1;
    group.add(pegFace);
    for (const x of [-0.98, 0.98]) {
      addMesh(group, roundedBox(0.05, 1.4, 0.06, 0.005, 2), steel, [x, 1.98, 0.51]);
    }
    for (const y of [1.30, 2.66]) {
      addMesh(group, roundedBox(2.12, 0.05, 0.06, 0.005, 2), steel, [0, y, 0.51]);
    }
    const tools = new THREE.Group();
    group.add(tools);
    const toolMat = m.forgedSteel(0x7f8587);
    const blackTool = m.standard(0x1e2223, { roughness: 0.58, metalness: 0.3 });
    // Hammers.
    for (const x of [-0.7, -0.15, 0.45, 0.75]) {
      addMesh(tools, new THREE.CylinderGeometry(0.012, 0.013, 0.26, 10), blackTool, [x, 1.82, 0.45], [0, 0, 0.06]);
      addMesh(tools, roundedBox(0.11, 0.035, 0.03, 0.006, 2), toolMat, [x + 0.01, 1.96, 0.45], [0, 0, 0.06]);
    }
    // Wrenches.
    for (let i = 0; i < 4; i += 1) {
      const x = -0.92 + i * 0.14;
      addMesh(tools, roundedBox(0.018, 0.25, 0.012, 0.004, 2), toolMat, [x, 1.50, 0.45], [0, 0, 0.29]);
      addMesh(tools, new THREE.TorusGeometry(0.025, 0.008, 6, 12, Math.PI * 1.4), toolMat, [x - 0.055, 1.36, 0.45], [0, 0, 0.29]);
    }
    // Socket rail.
    addMesh(tools, roundedBox(0.62, 0.02, 0.035, 0.006, 2), toolMat, [0.45, 1.48, 0.45]);
    for (let i = 0; i < 8; i += 1) {
      addMesh(tools, new THREE.CylinderGeometry(0.016 + i * 0.001, 0.016 + i * 0.001, 0.035, 10), m.chrome(0xaeb0ab), [0.24 + i * 0.06, 1.44, 0.425], [0, 0, 0]);
    }
    // Screwdrivers, pliers, hacksaw, pry bars and clipboard for a lived-in board.
    const handleColors = [0xa5372b, 0x2f4d55, 0xbf7a24, 0x313536, 0x7d2921];
    for (let i = 0; i < 5; i += 1) {
      const x = -0.84 + i * 0.085;
      addMesh(tools, new THREE.CylinderGeometry(0.0045, 0.0045, 0.15, 8), toolMat, [x, 2.2, 0.45]);
      addMesh(tools, new THREE.CylinderGeometry(0.014, 0.012, 0.07, 10), m.plastic(handleColors[i], 0.45), [x, 2.31, 0.45]);
    }
    for (const s of [-1, 1]) {
      addMesh(tools, new THREE.CylinderGeometry(0.006, 0.006, 0.25, 8), toolMat, [0.18 + s * 0.035, 2.02, 0.45], [0, 0, s * 0.22]);
      addMesh(tools, new THREE.CylinderGeometry(0.011, 0.009, 0.09, 8), blackTool, [0.18 + s * 0.075, 1.9, 0.45], [0, 0, s * 0.22]);
    }
    addMesh(tools, roundedBox(0.4, 0.022, 0.02, 0.005, 2), blackTool, [0.62, 2.14, 0.45], [0, 0, -0.12]);
    addMesh(tools, roundedBox(0.44, 0.008, 0.014, 0.003, 2), m.forgedSteel(0x9aa0a1), [0.64, 2.07, 0.45], [0, 0, -0.12]);
    addMesh(tools, roundedBox(0.035, 0.13, 0.035, 0.008, 2), blackTool, [0.42, 2.1, 0.45], [0, 0, -0.12]);
    for (let i = 0; i < 3; i += 1) {
      const x = 0.83 + i * 0.055;
      addMesh(tools, new THREE.CylinderGeometry(0.007, 0.007, 0.38, 8), m.forgedSteel(0x5f6667), [x, 1.58, 0.45], [0, 0, 0.03 * (i - 1)]);
      addMesh(tools, new THREE.TorusGeometry(0.018, 0.005, 5, 10, Math.PI * 1.1), m.forgedSteel(0x5f6667), [x + 0.018, 1.39, 0.45], [0, 0, 0.2]);
    }
    // Clipboard and work order.
    addMesh(tools, roundedBox(0.2, 0.28, 0.012, 0.004, 2), m.standard(0x2a2f30, { roughness: 0.6, metalness: 0.3 }), [-0.13, 1.47, 0.45]);
    addMesh(tools, roundedBox(0.17, 0.23, 0.002, 0.001, 1), m.standard(0xd2c9b3, { roughness: 0.85 }), [-0.13, 1.47, 0.458]);
    addMesh(tools, new THREE.BoxGeometry(0.09, 0.02, 0.012), m.chrome(0x9a9d98), [-0.13, 1.61, 0.462]);

    // Workshop identity sign above the pegboard.
    addMesh(group, roundedBox(1.9, 0.2, 0.035, 0.008, 2), m.standard(0x141819, { roughness: 0.5, metalness: 0.3 }), [0, 2.78, 0.545]);
    addMesh(group, roundedBox(0.035, 0.2, 0.038, 0.004, 2), accent, [-0.92, 2.78, 0.565]);
    const signMat = new THREE.MeshStandardMaterial({
      map: makeLabelTexture(['PRECISION DYNAMICS', 'ENGINE BUILD BAY 07'], {
        width: 1024, height: 160, bg: '#141819', fg: '#ddd7c7', accent: '#c26b27', stripe: true, align: 'left',
      }),
      roughness: 0.48,
      metalness: 0.25,
      emissive: new THREE.Color(0x14100a),
      emissiveIntensity: 0.35,
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.155), signMat);
    sign.position.set(0, 2.78, 0.564);
    sign.rotation.y = Math.PI;
    sign.scale.x = -1;
    group.add(sign);

    // Fluorescent fixture above the pegboard.
    addMesh(group, roundedBox(1.76, 0.06, 0.1, 0.008, 2), m.standard(0x252a2b, { roughness: 0.5, metalness: 0.4 }), [0, 2.64, 0.42]);

    // Pegboard light.
    addMesh(group, roundedBox(1.7, 0.035, 0.08, 0.01, 2), new THREE.MeshBasicMaterial({ color: 0xffe4bd, toneMapped: false }), [0, 2.58, 0.47]);

    // Vise.
    const vise = new THREE.Group();
    vise.position.set(0.88, 1.04, 0.18);
    group.add(vise);
    addMesh(vise, roundedBox(0.28, 0.11, 0.17, 0.012, 2), m.paint(0x4f5b5e, { roughness: 0.5, metalness: 0.4 }), [0, 0.05, 0]);
    addMesh(vise, roundedBox(0.2, 0.07, 0.08, 0.008, 2), m.darkSteel(0x6d7475), [0, 0.14, 0]);
    addMesh(vise, new THREE.CylinderGeometry(0.014, 0.014, 0.27, 12), m.chrome(0x9b9c96), [0.15, 0.1, 0], [0, 0, Math.PI / 2]);
    addMesh(vise, new THREE.CylinderGeometry(0.025, 0.025, 0.025, 12), blackTool, [0.3, 0.1, 0], [0, 0, Math.PI / 2]);

    // Torque wrench and parts tray.
    addMesh(group, roundedBox(0.55, 0.025, 0.08, 0.008, 2), m.forgedSteel(0xa3a6a1), [0.3, 0.99, 0.25], [0, 0.3, 0]);
    addMesh(group, new THREE.CylinderGeometry(0.022, 0.022, 0.32, 10), dark, [-0.5, 0.99, 0.22], [0.2, 0, Math.PI / 2]);
    addMesh(group, roundedBox(0.4, 0.06, 0.26, 0.012, 2), m.plastic(0x2f4849, 0.6), [-0.55, 1.0, 0.18]);
    for (let i = 0; i < 3; i += 1) {
      addMesh(group, new THREE.CylinderGeometry(0.018, 0.018, 0.035, 10), m.machinedAluminum(0xb8b9b3), [-0.66 + i * 0.1, 1.035, 0.16]);
    }
    // Shop manual.
    addMesh(group, roundedBox(0.31, 0.035, 0.22, 0.006, 2), m.paint(0x9e3d27, { roughness: 0.6, metalness: 0.05 }), [1.0, 0.99, 0.13], [0, 0.15, 0]);
    addMesh(group, roundedBox(0.25, 0.002, 0.17, 0.002, 1), m.standard(0xd3cab4, { roughness: 0.8 }), [1.0, 1.012, 0.13], [0, 0.15, 0]);

    // Open laptop with a live cell display.
    const laptop = new THREE.Group();
    laptop.position.set(0.36, 1.0, 0.03);
    laptop.rotation.y = -0.22;
    group.add(laptop);
    addMesh(laptop, roundedBox(0.36, 0.018, 0.25, 0.006, 3), m.standard(0x222728, { roughness: 0.45, metalness: 0.5 }), [0, 0, 0]);
    addMesh(laptop, roundedBox(0.3, 0.006, 0.17, 0.004, 2), m.standard(0x111314, { roughness: 0.6 }), [0, 0.012, 0.01]);
    const lid = new THREE.Group();
    lid.position.set(0, 0.01, -0.125);
    lid.rotation.x = -0.28;
    laptop.add(lid);
    addMesh(lid, roundedBox(0.37, 0.24, 0.014, 0.007, 3), m.standard(0x2a3031, { roughness: 0.42, metalness: 0.45 }), [0, 0.12, 0]);
    const screenMat = new THREE.MeshBasicMaterial({
      map: makeLabelTexture(['CELL 07 / RUN', 'TARGET 0900 RPM', 'OIL 88 °C   AFR 12.6'], {
        width: 512, height: 320, bg: '#09201e', fg: '#7fe4c4', accent: '#d6a13a', stripe: true,
      }),
      toneMapped: false,
    });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.335, 0.207), screenMat);
    screen.position.set(0, 0.12, 0.008);
    lid.add(screen);
    addMesh(laptop, roundedBox(0.05, 0.008, 0.03, 0.002, 2), m.chrome(0x8d918d), [0.12, 0.005, 0.1]);

    // Red portable toolbox.
    addMesh(group, roundedBox(0.36, 0.16, 0.22, 0.012, 2), m.paint(0xa83725, { roughness: 0.42, metalness: 0.25 }), [-0.78, 1.05, 0.15]);
    addMesh(group, new THREE.BoxGeometry(0.2, 0.03, 0.025), dark, [-0.78, 1.14, 0.27]);
    addMesh(group, roundedBox(0.06, 0.03, 0.26, 0.006, 2), m.darkSteel(0x3f4748), [-0.6, 1.02, 0.15]);

    // Right-angle drill.
    const drill = new THREE.Group();
    drill.position.set(-0.12, 1.03, 0.22);
    drill.rotation.y = 0.25;
    group.add(drill);
    addMesh(drill, new THREE.CylinderGeometry(0.045, 0.05, 0.17, 16), m.paint(0x2b4c52, { roughness: 0.5, metalness: 0.25 }), [0, 0.04, 0], [0, 0, Math.PI / 2]);
    addMesh(drill, new THREE.CylinderGeometry(0.055, 0.055, 0.07, 16), m.darkSteel(0x373c3e), [0.1, 0.04, 0], [0, 0, Math.PI / 2]);
    addMesh(drill, new THREE.CylinderGeometry(0.012, 0.012, 0.12, 10), m.chrome(0xa0a39e), [0.18, 0.04, 0], [0, 0, Math.PI / 2]);
    addMesh(drill, roundedBox(0.1, 0.15, 0.06, 0.012, 2), m.paint(0x1f2425, { roughness: 0.6 }), [-0.05, -0.07, 0]);

    // Under-bench drawer unit.
    addMesh(group, roundedBox(0.72, 0.54, 0.44, 0.014, 3), m.standard(0x2b3133, { roughness: 0.55, metalness: 0.45 }), [-0.62, 0.43, 0.23]);
    for (let i = 0; i < 3; i += 1) {
      addMesh(group, roundedBox(0.62, 0.12, 0.02, 0.006, 2), m.paint(0xb76522, { roughness: 0.5, metalness: 0.2 }), [-0.62, 0.27 + i * 0.15, -0.46]);
      addMesh(group, new THREE.BoxGeometry(0.24, 0.014, 0.014), m.chrome(0x9b9d98), [-0.62, 0.29 + i * 0.15, -0.475]);
    }
    addMesh(group, roundedBox(0.68, 0.02, 0.42, 0.006, 2), m.standard(0xc0b89f, { roughness: 0.7 }), [-0.62, 0.71, -0.23]);

    // Coffee mug.
    addMesh(group, new THREE.CylinderGeometry(0.032, 0.029, 0.075, 16), m.standard(0xc8c0ab, { roughness: 0.6 }), [0.86, 1.01, 0.28]);
    addMesh(group, new THREE.TorusGeometry(0.023, 0.006, 6, 14, Math.PI), m.standard(0xc8c0ab, { roughness: 0.6 }), [0.89, 1.01, 0.28], [0, 0, -Math.PI / 2]);

    // Large hanging breaker bar and hacksaw on the board.
    addMesh(tools, roundedBox(0.035, 0.52, 0.02, 0.004, 2), m.forgedSteel(0x969b9b), [0.48, 2.06, 0.44], [0, 0, 0.08]);
    addMesh(tools, new THREE.TorusGeometry(0.04, 0.012, 6, 14, Math.PI * 1.6), m.forgedSteel(0x969b9b), [0.05, 2.33, 0.44], [0, 0, 0.2]);
    addMesh(tools, roundedBox(0.03, 0.22, 0.02, 0.004, 2), m.standard(0x7b2d24, { roughness: 0.5 }), [0.55, 1.82, 0.44], [0, 0, -0.18]);

    // Wooden stool.
    addMesh(group, new THREE.CylinderGeometry(0.2, 0.23, 0.05, 20), woodMat, [0.1, 0.47, -0.9]);
    this.colliders.push({ minX: -4.35, maxX: -1.55, minZ: 4.4, maxZ: 5.65 });
    this.shadowDecal(-2.95, 5.0, 2.8, 1.5, 0.35);
  }

  buildToolChest() {
    const m = this.mats;
    const group = new THREE.Group();
    group.position.set(-4.35, 0, 2.65);
    this.root.add(group);
    this.toolChestGroup = group;
    group.rotation.y = Math.PI;
    const paint = m.paint(0x2f3537, {
      roughness: 0.5,
      clearcoat: 0.28,
      clearcoatRoughness: 0.3,
      metalness: 0.4,
      envMapIntensity: 0.7,
    });
    const drawerPaint = m.paint(0xb96822, {
      roughness: 0.42,
      clearcoat: 0.4,
      clearcoatRoughness: 0.26,
      metalness: 0.28,
      envMapIntensity: 0.85,
    });
    const dark = m.darkSteel(0x303638);
    const chrome = m.chrome(0xa9aaa4);
    const rubber = m.rubber(0x141617);

    for (const x of [-0.37, 0.37]) {
      for (const z of [-0.26, 0.26]) {
        addMesh(group, new THREE.CylinderGeometry(0.035, 0.035, 0.08, 14), rubber, [x, 0.045, z], [Math.PI / 2, 0, 0]);
      }
    }
    addMesh(group, roundedBox(0.82, 1.0, 0.58, 0.025, 3), paint, [0, 0.57, 0]);
    addMesh(group, roundedBox(0.85, 0.035, 0.61, 0.008, 2), dark, [0, 1.085, 0]);
    addMesh(group, roundedBox(0.84, 0.028, 0.6, 0.006, 2), dark, [0, 0.075, 0]);
    for (let i = 0; i < 5; i += 1) {
      const y = 0.24 + i * 0.16;
      addMesh(group, roundedBox(0.74, 0.13, 0.02, 0.006, 2), paint, [0, y, 0.295]);
      addMesh(group, new THREE.BoxGeometry(0.3, 0.018, 0.018), chrome, [0, y + 0.015, 0.315]);
      addMesh(group, roundedBox(0.016, 0.05, 0.012, 0.003, 1), dark, [0.27, y, 0.312]);
      addMesh(group, new THREE.BoxGeometry(0.3, 0.018, 0.018), chrome, [0, y + 0.015, 0.315]);
      addMesh(group, roundedBox(0.7, 0.006, 0.006, 0.002, 1), dark, [0, y - 0.058, 0.307]);
    }
    // Top chest.
    addMesh(group, roundedBox(0.54, 0.23, 0.38, 0.016, 3), paint, [-0.05, 1.22, 0]);
    addMesh(group, roundedBox(0.47, 0.05, 0.025, 0.006, 2), drawerPaint, [-0.05, 1.22, 0.195]);
    addMesh(group, new THREE.BoxGeometry(0.22, 0.018, 0.018), chrome, [-0.05, 1.23, 0.21]);
    addMesh(group, roundedBox(0.46, 0.014, 0.32, 0.005, 2), dark, [-0.05, 1.34, 0]);
    for (let i = 0; i < 2; i += 1) {
      addMesh(group, new THREE.BoxGeometry(0.22, 0.018, 0.018), chrome, [-0.05, 1.18 + i * 0.07, 0.2]);
    }
    // Tool tray, oil bottles and mug on top.
    addMesh(group, roundedBox(0.4, 0.03, 0.24, 0.008, 2), m.standard(0x1b1f20, { roughness: 0.7 }), [-0.2, 1.37, 0.02]);
    for (let i = 0; i < 4; i += 1) {
      addMesh(group, new THREE.CylinderGeometry(0.011, 0.013, 0.065, 10), m.darkSteel(0x3d4345), [-0.32 + i * 0.08, 1.39, 0.02]);
      addMesh(group, new THREE.CylinderGeometry(0.012, 0.012, 0.008, 6), m.chrome(0x9a9d98), [-0.32 + i * 0.08, 1.425, 0.02]);
    }
    for (const [x, z, color, h] of [[0.18, 0.06, 0x8a5a25, 0.17], [0.26, 0.0, 0x272b2c, 0.2]]) {
      addMesh(group, new THREE.CylinderGeometry(0.035, 0.037, h, 16), m.plastic(color, 0.45), [x, 1.37 + h / 2, z]);
      addMesh(group, new THREE.CylinderGeometry(0.014, 0.014, 0.03, 10), m.darkSteel(0x282d2e), [x, 1.49 + h / 2, z]);
    }
    addMesh(group, new THREE.CylinderGeometry(0.035, 0.032, 0.07, 16), m.standard(0xd4d1c4, { roughness: 0.5 }), [0.02, 1.405, 0.17]);
    addMesh(group, new THREE.TorusGeometry(0.025, 0.006, 6, 14, Math.PI), m.standard(0xd4d1c4, { roughness: 0.5 }), [0.055, 1.405, 0.17], [0, 0, -Math.PI / 2]);
    // Side handle.
    addMesh(group, roundedBox(0.05, 0.02, 0.28, 0.008, 2), chrome, [0.42, 0.82, 0]);
    addMesh(group, roundedBox(0.035, 0.16, 0.02, 0.006, 2), dark, [0.4, 0.74, -0.11]);
    addMesh(group, roundedBox(0.035, 0.16, 0.02, 0.006, 2), dark, [0.4, 0.74, 0.11]);
    // Nameplate.
    const chestPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.08), new THREE.MeshStandardMaterial({
      map: makeLabelTexture(['PRECISION', 'TOOLING'], {
        width: 512, height: 160, bg: '#1d2223', fg: '#d8d2c2', accent: '#c66a23',
      }),
      roughness: 0.45, metalness: 0.5,
    }));
    chestPlate.position.set(0.0, 0.98, 0.296);
    group.add(chestPlate);

    // Casters.
    for (const x of [-0.37, 0.37]) {
      for (const z of [-0.26, 0.26]) {
        addMesh(group, new THREE.CylinderGeometry(0.05, 0.05, 0.03, 12), dark, [x, 0.05, z], [0, 0, Math.PI / 2]);
      }
    }
    this.colliders.push({ minX: -4.95, maxX: -3.75, minZ: 2.1, maxZ: 3.2 });
    this.shadowDecal(-4.35, 2.65, 1.5, 1.2, 0.42);
  }

  buildStorage() {
    const m = this.mats;
    const group = new THREE.Group();
    this.root.add(group);

    // Pallet and crates.
    const palletMat = m.standard(0x6c5738, { roughness: 0.8, metalness: 0.02 });
    addMesh(group, roundedBox(1.35, 0.14, 1.0, 0.02, 2), palletMat, [4.4, 0.09, 4.3]);
    for (let i = 0; i < 6; i += 1) {
      addMesh(group, roundedBox(0.1, 0.1, 1.02, 0.015, 2), palletMat, [3.9 + i * 0.2, 0.05, 4.3]);
    }
    const cardboard = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.cardboard,
      roughness: 0.85,
      metalness: 0.02,
    });
    addMesh(group, roundedBox(0.8, 0.6, 0.68, 0.02, 3), cardboard, [4.25, 0.47, 4.28], [0, 0.08, 0]);
    addMesh(group, roundedBox(0.62, 0.44, 0.52, 0.02, 3), cardboard, [4.25, 0.99, 4.3], [0, -0.16, 0]);
    addMesh(group, roundedBox(0.36, 0.3, 0.4, 0.015, 3), cardboard, [4.8, 0.31, 4.5], [0, 0.3, 0]);
    for (const [x, y] of [[3.95, 0.45], [4.55, 1.0]]) {
      addMesh(group, new THREE.PlaneGeometry(0.22, 0.1), new THREE.MeshStandardMaterial({
        map: makeLabelTexture(['FRAGILE', 'THIS SIDE UP'], {
          width: 256,
          height: 128,
          bg: '#b9a178',
          fg: '#302a20',
          accent: '#8d4c25',
          stripe: false,
        }),
        roughness: 0.8,
      }), [x, y, 4.64], [0, 0, 0]);
    }
    this.colliders.push({ minX: 3.6, maxX: 5.1, minZ: 3.65, maxZ: 4.95 });
    this.shadowDecal(4.35, 4.3, 2.2, 1.5, 0.36);

    // Waste-oil drum.
    const drumGroup = new THREE.Group();
    drumGroup.position.set(3.8, 0, 2.0);
    group.add(drumGroup);
    const drumMat = m.standard(0x243f47, { roughness: 0.48, metalness: 0.65, envMapIntensity: 0.8 });
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.9, 32), drumMat);
    drum.position.y = 0.45;
    drum.castShadow = true;
    drumGroup.add(drum);
    for (const y of [0.16, 0.45, 0.74]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.293, 0.014, 8, 32), m.darkSteel(0x333f42));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      drumGroup.add(ring);
    }
    addMesh(drumGroup, new THREE.CylinderGeometry(0.295, 0.295, 0.02, 32), m.darkSteel(0x3e4d50), [0, 0.905, 0]);
    addMesh(drumGroup, new THREE.CylinderGeometry(0.045, 0.045, 0.025, 12), m.chrome(0x8f918c), [0.09, 0.918, 0.05]);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.4), new THREE.MeshStandardMaterial({
      map: makeLabelTexture(['WASTE OIL', 'DO NOT MIX', 'CELL 07'], {
        width: 256,
        height: 320,
        bg: '#d7ceb4',
        fg: '#22231f',
        accent: '#8f3a1c',
      }),
      roughness: 0.7,
      metalness: 0.05,
    }));
    label.position.set(0.0, 0.48, 0.292);
    drumGroup.add(label);
    this.colliders.push({ minX: 3.4, maxX: 4.2, minZ: 1.65, maxZ: 2.4 });
    this.shadowDecal(3.8, 2.0, 1.0, 1.0, 0.42);
  }

  buildWallDetails() {
    const m = this.mats;

    // Fire extinguisher on the rear wall.
    const ext = new THREE.Group();
    ext.position.set(5.5, 0, 5.9);
    this.root.add(ext);
    const red = m.paint(0x9e2a1e, { roughness: 0.4, clearcoat: 0.4, metalness: 0.2 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.48, 24), red);
    body.position.y = 1.2;
    body.castShadow = true;
    ext.add(body);
    addMesh(ext, new THREE.SphereGeometry(0.105, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), red, [0, 1.44, 0]);
    addMesh(ext, new THREE.CylinderGeometry(0.015, 0.015, 0.1, 8), m.darkSteel(0x5e6260), [0, 1.56, 0]);
    addMesh(ext, new THREE.BoxGeometry(0.18, 0.04, 0.05), m.darkSteel(0x2b2f2e), [0, 1.62, 0]);
    addMesh(ext, new THREE.TorusGeometry(0.05, 0.011, 6, 16), m.rubber(0x181a1a), [0, 1.55, 0], [Math.PI / 2, 0, 0]);
    addMesh(ext, new THREE.BoxGeometry(0.2, 0.08, 0.06), m.paint(0xc5ad32, { roughness: 0.6 }), [0, 1.2, 0.102]);
    addMesh(ext, roundedBox(0.26, 0.04, 0.08, 0.005, 2), m.darkSteel(0x303636), [0, 1.0, 0]);

    // Wall-mounted hose reel.
    const reel = new THREE.Group();
    reel.position.set(-8.24, 2.4, 2.9);
    reel.rotation.z = Math.PI / 2;
    this.root.add(reel);
    const reelBody = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.22, 28), m.paint(0x6e3224, { roughness: 0.55, metalness: 0.3 }));
    reelBody.rotation.x = Math.PI / 2;
    reel.add(reelBody);
    for (const z of [-0.11, 0.11]) {
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.025, 28), m.darkSteel(0x393f40));
      flange.rotation.x = Math.PI / 2;
      flange.position.z = z;
      reel.add(flange);
    }
    for (let i = 0; i < 4; i += 1) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.022, 8, 28), m.rubber(0x17191a));
      ring.position.z = -0.075 + i * 0.05;
      ring.rotation.x = Math.PI / 2;
      reel.add(ring);
    }
    const hose = makeHose(
      [
        new THREE.Vector3(-8.1, 2.3, 2.95),
        new THREE.Vector3(-7.8, 2.0, 3.1),
        new THREE.Vector3(-7.5, 1.3, 3.1),
        new THREE.Vector3(-7.2, 0.15, 2.9),
      ],
      0.025,
      m.rubber(0x141617),
    );
    this.root.add(hose);

    // Exposed conduit and a wall disconnect near the build bay.
    for (const x of [-1.45, 3.0]) {
      addMesh(this.root, new THREE.CylinderGeometry(0.018, 0.018, 2.5, 10), m.darkSteel(0x4a5152), [x, 1.35, 6.23]);
      addMesh(this.root, roundedBox(0.17, 0.22, 0.08, 0.01, 2), m.standard(0x3c4445, { roughness: 0.55, metalness: 0.4 }), [x, 1.85, 6.2]);
      addMesh(this.root, roundedBox(0.08, 0.11, 0.02, 0.006, 2), m.paint(0xb98526, { roughness: 0.5, metalness: 0.2 }), [x, 1.85, 6.15]);
    }
    const wallExt = new THREE.Group();
    wallExt.position.set(-4.7, 0.85, 6.18);
    this.root.add(wallExt);
    const wallRed = m.paint(0x9e2a1e, { roughness: 0.4, clearcoat: 0.4, metalness: 0.2 });
    addMesh(wallExt, new THREE.CylinderGeometry(0.085, 0.095, 0.42, 20), wallRed, [0, 0.3, 0]);
    addMesh(wallExt, new THREE.CylinderGeometry(0.085, 0.085, 0.03, 20), wallRed, [0, 0.51, 0]);
    addMesh(wallExt, new THREE.CylinderGeometry(0.012, 0.012, 0.09, 8), m.darkSteel(0x4f5553), [0, 0.56, 0]);
    addMesh(wallExt, new THREE.BoxGeometry(0.16, 0.035, 0.04), m.darkSteel(0x2b2f2e), [0, 0.6, 0]);
    addMesh(wallExt, new THREE.BoxGeometry(0.18, 0.06, 0.05), m.paint(0xc5ad32, { roughness: 0.6 }), [0, 0.3, 0.092]);
    addMesh(wallExt, roundedBox(0.24, 0.035, 0.07, 0.005, 2), m.darkSteel(0x303636), [0, 0.06, 0]);

    // Wall clock.
    const clock = new THREE.Group();
    clock.position.set(6.5, 4.3, 6.3);
    clock.rotation.y = Math.PI;
    this.root.add(clock);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.32, 40), m.standard(0xd9d4c4, { roughness: 0.5, metalness: 0.1 }));
    clock.add(face);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 10, 40), m.darkSteel(0x2d3233));
    clock.add(rim);
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      addMesh(clock, new THREE.BoxGeometry(0.014, 0.055, 0.01), m.standard(0x222624, { roughness: 0.5 }), [Math.sin(a) * 0.26, Math.cos(a) * 0.26, 0.012], [0, 0, -a]);
    }
    addMesh(clock, new THREE.BoxGeometry(0.018, 0.19, 0.008), m.darkSteel(0x242827), [0, 0.07, 0.018], [0, 0, -0.5]);
    addMesh(clock, new THREE.BoxGeometry(0.014, 0.26, 0.008), m.darkSteel(0x242827), [0.035, 0.05, 0.02], [0, 0, 0.95]);

    // A-frame parts cart with a spare valve cover.
    const cart = new THREE.Group();
    cart.position.set(-6.4, 0, -0.8);
    this.root.add(cart);
    const cartMat = m.paint(0x344446, { roughness: 0.5, metalness: 0.3 });
    addMesh(cart, roundedBox(0.8, 0.76, 0.55, 0.02, 3), cartMat, [0, 0.46, 0]);
    for (let i = 0; i < 3; i += 1) {
      addMesh(cart, roundedBox(0.72, 0.02, 0.45, 0.006, 2), m.darkSteel(0x5c6465), [0, 0.2 + i * 0.22, 0.25]);
    }
    for (const [x, z] of [[-0.33, -0.2], [0.33, -0.2], [-0.33, 0.2], [0.33, 0.2]]) {
      addMesh(cart, new THREE.CylinderGeometry(0.06, 0.06, 0.04, 12), m.rubber(0x161819), [x, 0.06, z], [0, 0, Math.PI / 2]);
    }
    this.colliders.push({ minX: -6.9, maxX: -5.9, minZ: -1.15, maxZ: -0.4 });
    this.shadowDecal(-6.4, -0.8, 1.2, 1.0, 0.3);
  }

  buildCellBackdrop() {
    const m = this.mats;
    const group = new THREE.Group();
    this.root.add(group);
    const trim = m.darkSteel(0x2a3133);
    const steel = m.standard(0x4a5254, { roughness: 0.55, metalness: 0.5, envMapIntensity: 0.6 });

    // Observation window into the adjacent control room.
    const wx = -5.35;
    const wy = 1.72;
    const wz = 6.23;
    const ww = 2.55;
    const wh = 1.18;
    addMesh(group, new THREE.BoxGeometry(ww + 0.16, wh + 0.16, 0.09), trim, [wx, wy, wz + 0.02]);
    const view = new THREE.Mesh(
      new THREE.PlaneGeometry(ww, wh),
      new THREE.MeshBasicMaterial({ map: this.windowView, color: 0xbacfd6, toneMapped: true }),
    );
    view.position.set(wx, wy, wz - 0.032);
    view.rotation.y = Math.PI;
    group.add(view);
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(ww, wh),
      new THREE.MeshPhysicalMaterial({
        color: 0xaac6ce, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.12, envMapIntensity: 0.8, depthWrite: false,
      }),
    );
    glass.position.set(wx, wy, wz - 0.05);
    group.add(glass);
    for (const x of [wx - ww / 2, wx, wx + ww / 2]) {
      addMesh(group, roundedBox(0.055, wh + 0.16, 0.07, 0.008, 2), trim, [x, wy, wz - 0.06]);
    }
    for (const y of [wy - wh / 2, wy, wy + wh / 2]) {
      addMesh(group, roundedBox(ww + 0.16, 0.05, 0.07, 0.006, 2), trim, [wx, y, wz - 0.06]);
    }
    addMesh(group, roundedBox(ww + 0.3, 0.07, 0.26, 0.012, 2), steel, [wx, wy - wh / 2 - 0.08, wz - 0.12]);

    // Low steel storage credenza beneath the window.
    addMesh(group, roundedBox(2.35, 0.86, 0.48, 0.016, 3), m.standard(0x353d3f, { roughness: 0.55, metalness: 0.45 }), [wx, 0.47, wz - 0.36]);
    addMesh(group, roundedBox(2.4, 0.045, 0.52, 0.008, 2), m.standard(0x5a6263, { roughness: 0.5, metalness: 0.5 }), [wx, 0.91, wz - 0.36]);
    for (const x of [wx - 0.58, wx + 0.58]) {
      addMesh(group, roundedBox(1.05, 0.66, 0.025, 0.005, 2), m.paint(0x8a5a2a, { roughness: 0.55, metalness: 0.2 }), [x, 0.55, wz - 0.625]);
      addMesh(group, new THREE.BoxGeometry(0.32, 0.018, 0.018), m.chrome(0x9a9d98), [x, 0.7, wz - 0.645]);
    }
    // Wall clock above the bench.
    const clock = new THREE.Group();
    clock.position.set(-1.85, 2.28, 6.24);
    clock.rotation.y = Math.PI;
    group.add(clock);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.22, 32), m.standard(0xd9d4c4, { roughness: 0.5, metalness: 0.1 }));
    clock.add(face);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 8, 32), trim);
    clock.add(rim);
    addMesh(clock, new THREE.BoxGeometry(0.012, 0.13, 0.008), m.darkSteel(0x242827), [0, 0.045, 0.018], [0, 0, -0.5]);
    addMesh(clock, new THREE.BoxGeometry(0.01, 0.17, 0.008), m.darkSteel(0x242827), [0.025, 0.035, 0.02], [0, 0, 0.95]);
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      addMesh(clock, new THREE.BoxGeometry(0.01, 0.035, 0.008), m.standard(0x222624, { roughness: 0.5 }), [Math.sin(a) * 0.18, Math.cos(a) * 0.18, 0.012], [0, 0, -a]);
    }

    // Soft window and wall-wash sources.
    const windowLight = new THREE.RectAreaLight(0xcfe6ee, 3.0, 2.5, 1.3);
    windowLight.position.set(wx, 1.85, 5.9);
    windowLight.lookAt(wx, 1.55, 0);
    group.add(windowLight);
    const wallWash = new THREE.RectAreaLight(0xd7e2e2, 2.0, 4.2, 2.2);
    wallWash.position.set(-3.2, 2.6, 4.7);
    wallWash.lookAt(-3.5, 1.9, 6.3);
    group.add(wallWash);
    this.backdropLights = [windowLight, wallWash];

    // A pair of oil drums in the back corner.
    for (const [x, z, color] of [[-6.35, 2.2, 0x27434a], [-6.35, 3.0, 0x6c3524]]) {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.88, 28), m.standard(color, { roughness: 0.55, metalness: 0.55 }));
      drum.position.set(x, 0.44, z);
      drum.castShadow = true;
      group.add(drum);
      for (const y of [0.15, 0.44, 0.73]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.273, 0.012, 6, 28), m.darkSteel(0x333b3d));
        ring.rotation.x = Math.PI / 2;
        ring.position.set(x, y, z);
        group.add(ring);
      }
      addMesh(group, new THREE.CylinderGeometry(0.04, 0.04, 0.025, 12), m.chrome(0x969993), [x + 0.08, 0.9, z + 0.05]);
    }
    this.colliders.push({ minX: -6.7, maxX: -6.0, minZ: 1.85, maxZ: 3.35 });
  }

  buildHoist() {
    const m = this.mats;
    const group = new THREE.Group();
    this.root.add(group);
    const beamMat = m.darkSteel(0x3d4446);
    const beam = new THREE.Group();
    beam.position.set(0, 4.25, 2.15);
    group.add(beam);
    addMesh(beam, new THREE.BoxGeometry(9.8, 0.09, 0.34), beamMat, [0, 0.1, 0]);
    addMesh(beam, new THREE.BoxGeometry(9.8, 0.26, 0.045), beamMat, [0, 0, 0]);
    addMesh(beam, new THREE.BoxGeometry(9.8, 0.09, 0.34), beamMat, [0, -0.1, 0]);
    for (const x of [-4.8, 4.8]) {
      addMesh(beam, new THREE.BoxGeometry(0.05, 0.42, 0.05), m.darkSteel(0x4e5658), [x, 0.42, 0]);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.55, 8), m.darkSteel(0x717777));
      rod.position.set(x, 0.55, 0);
      beam.add(rod);
    }
    const trolley = new THREE.Group();
    trolley.position.set(0.9, 4.18, 2.15);
    group.add(trolley);
    addMesh(trolley, roundedBox(0.3, 0.16, 0.27, 0.03, 2), m.paint(0xc79a24, { roughness: 0.45, metalness: 0.4 }), [0, 0, 0]);
    addMesh(trolley, new THREE.CylinderGeometry(0.04, 0.04, 0.3, 12), m.darkSteel(0x50595b), [0, 0.22, 0], [0, 0, Math.PI / 2]);
    const chain = new THREE.Group();
    chain.position.set(0, -0.08, 0);
    group.add(chain);
    for (let i = 0; i < 24; i += 1) {
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.0075, 5, 12), m.darkSteel(0x777c7b));
      link.position.set(0.9, 4.1 - i * 0.05, 2.15);
      link.rotation.y = i % 2 ? Math.PI / 2 : 0;
      link.rotation.x = Math.PI / 2;
      group.add(link);
    }
    const hook = new THREE.Group();
    hook.position.set(0.9, 2.78, 2.15);
    group.add(hook);
    addMesh(hook, new THREE.BoxGeometry(0.11, 0.13, 0.09), m.darkSteel(0x646a69), [0, 0, 0]);
    addMesh(hook, new THREE.TorusGeometry(0.08, 0.022, 7, 16, Math.PI * 1.55), m.chrome(0x92948f), [0, -0.12, 0], [0, 0, 0.4]);
  }

  buildDust() {
    const count = 120;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const rng = mulberry32(123);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (rng() - 0.5) * 12;
      positions[i * 3 + 1] = 0.25 + rng() * 4.2;
      positions[i * 3 + 2] = -3.5 + rng() * 9;
      phases[i] = rng() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffe8c8,
      size: 0.01,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    this.dust = new THREE.Points(geo, mat);
    this.dust.frustumCulled = false;
    this.dustPhases = phases;
    this.dustBase = positions.slice();
    this.root.add(this.dust);
  }

  update(dt, elapsed, state) {
    if (this.dust) {
      const positions = this.dust.geometry.attributes.position.array;
      for (let i = 0; i < positions.length / 3; i += 1) {
        const phase = this.dustPhases[i];
        positions[i * 3] = this.dustBase[i * 3] + Math.sin(elapsed * 0.07 + phase) * 0.28;
        positions[i * 3 + 1] = this.dustBase[i * 3 + 1] + Math.sin(elapsed * 0.05 + phase * 1.7) * 0.16;
        positions[i * 3 + 2] = this.dustBase[i * 3 + 2] + Math.cos(elapsed * 0.06 + phase) * 0.22;
      }
      this.dust.geometry.attributes.position.needsUpdate = true;
    }
    if (this.consoleGlow) {
      this.consoleGlow.intensity = state.running ? 3.2 : 1.2;
    }
  }
}
