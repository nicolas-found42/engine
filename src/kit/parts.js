import * as THREE from 'three';

/**
 * Central registry for clickable components, exploded-view offsets and the
 * transparent-shell cutaway state. Every registered group carries a part id
 * which picking resolves by walking up the scene graph.
 */
export class PartRegistry {
  constructor() {
    this.parts = new Map();
    this.list = [];
    this.selected = null;
    this.explodeTarget = 0;
    this.explodeFactor = 0;
    this.cutawayTarget = 0;
    this.cutawayFactor = 0;
    this._cutawayEnabled = false;
    this._tempBox = new THREE.Box3();
    this._highlightOriginals = new Map();
    this._accent = new THREE.Color(0xff8a3d);
  }

  add(id, options) {
    const {
      name,
      subtitle = '',
      description = '',
      specs = [],
      group,
      explode = [0, 0, 0],
      shellMaterials = [],
      anchor = null,
      category = 'ENGINE',
    } = options;
    const part = {
      id,
      name,
      subtitle,
      description,
      specs,
      category,
      group,
      basePosition: group.position.clone(),
      explode: new THREE.Vector3(...explode),
      shellMaterials: [...new Set(shellMaterials)],
      materials: [],
      shellMeshes: [],
      anchor: anchor ? new THREE.Vector3(...anchor) : new THREE.Vector3(),
      selected: false,
      _baseEmissive: new Map(),
    };
    group.userData.partId = id;
    group.userData.part = part;
    this.parts.set(id, part);
    this.list.push(part);
    return part;
  }

  /** Gather renderable materials, anchor points and shell meshes. */
  finalize() {
    for (const part of this.list) {
      const materials = new Set();
      const shells = new Set(part.shellMaterials);
      part.group.traverse((obj) => {
        if (!obj.isMesh && !obj.isInstancedMesh) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!m) continue;
          materials.add(m);
          if (shells.has(m)) {
            part.shellMeshes.push(obj);
            m.userData.baseOpacity = m.opacity;
            m.userData.baseTransparent = m.transparent;
            m.userData.baseDepthWrite = m.depthWrite;
          }
        }
      });
      part.materials = [...materials];

      if (part.anchor.lengthSq() === 0) {
        part.group.updateWorldMatrix(true, true);
        this._tempBox.setFromObject(part.group);
        if (!this._tempBox.isEmpty()) {
          const center = this._tempBox.getCenter(new THREE.Vector3());
          part.group.worldToLocal(center);
          part.anchor.copy(center);
        }
      }
    }
  }

  partForObject(object) {
    let node = object;
    while (node) {
      if (node.userData?.part) return node.userData.part;
      node = node.parent;
    }
    return null;
  }

  get(id) {
    return this.parts.get(id) ?? null;
  }

  setSelected(part) {
    if (this.selected === part) return;
    if (this.selected) {
      const prev = this.selected;
      for (const [material, original] of prev._baseEmissive) {
        material.emissive.copy(original.color);
        material.emissiveIntensity = original.intensity;
      }
      prev._baseEmissive.clear();
      prev.selected = false;
    }
    this.selected = part;
    if (!part) return;
    part.selected = true;
    for (const material of part.materials) {
      if (!material || !material.emissive) continue;
      part._baseEmissive.set(material, {
        color: material.emissive.clone(),
        intensity: material.emissiveIntensity,
      });
      material.emissive.copy(this._accent);
      material.emissiveIntensity = 0.32;
    }
  }

  setExploded(flag) {
    this.explodeTarget = flag ? 1 : 0;
  }

  setCutaway(flag) {
    this.cutawayTarget = flag ? 1 : 0;
  }

  update(dt, elapsed) {
    const k = 1 - Math.exp(-dt * (1 / 0.28));
    this.explodeFactor += (this.explodeTarget - this.explodeFactor) * k;
    this.cutawayFactor += (this.cutawayTarget - this.cutawayFactor) * k;
    if (Math.abs(this.explodeTarget - this.explodeFactor) < 0.0005) {
      this.explodeFactor = this.explodeTarget;
    }
    if (Math.abs(this.cutawayTarget - this.cutawayFactor) < 0.0005) {
      this.cutawayFactor = this.cutawayTarget;
    }

    const f = this.explodeFactor;
    for (const part of this.list) {
      if (part.explode.lengthSq() > 0) {
        part.group.position.copy(part.basePosition).addScaledVector(part.explode, f);
      }
    }

    const cut = this.cutawayFactor;
    const enabled = cut > 0.002;
    if (enabled !== this._cutawayEnabled) {
      this._cutawayEnabled = enabled;
      for (const part of this.list) {
        for (const mesh of part.shellMeshes) mesh.castShadow = !enabled;
      }
    }
    const opacity = 0.115;
    for (const part of this.list) {
      for (const m of part.shellMaterials) {
        if (!m) continue;
        const base = m.userData.baseOpacity ?? 1;
        const value = base * (1 - cut) + opacity * cut;
        if (Math.abs(m.opacity - value) > 0.0008) m.opacity = value;
        const wantTransparent = enabled ? true : (m.userData.baseTransparent ?? false);
        if (m.transparent !== wantTransparent) {
          m.transparent = wantTransparent;
          m.needsUpdate = true;
        }
        const wantDepth = enabled ? false : (m.userData.baseDepthWrite ?? true);
        if (m.depthWrite !== wantDepth) m.depthWrite = wantDepth;
      }
    }

    if (this.selected) {
      const pulse = 0.3 + Math.sin(elapsed * 3.4) * 0.11;
      for (const material of this.selected._baseEmissive.keys()) {
        material.emissiveIntensity = pulse;
      }
    }
  }

  get selectedAnchorWorld() {
    if (!this.selected) return null;
    this.selected.group.updateWorldMatrix(true, false);
    return this.selected.group.localToWorld(this.selected.anchor.clone());
  }
}
