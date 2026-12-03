import * as THREE from 'three';

const defaultPosition = new THREE.Vector3(1.02, 1.92, -1.86);
const defaultTarget = new THREE.Vector3(0, 1.23, 0.03);

function shortestAngle(delta) {
  return Math.atan2(Math.sin(delta), Math.cos(delta));
}

export class CameraRig {
  constructor(camera, domElement, options = {}) {
    this.camera = camera;
    this.domElement = domElement;
    this.colliders = options.colliders ?? [];
    this.bounds = options.bounds ?? { minX: -7.5, maxX: 7.5, minZ: -6.1, maxZ: 5.85 };
    this.onModeChange = options.onModeChange ?? (() => {});
    this.onLockChange = options.onLockChange ?? (() => {});
    this.onInteract = options.onInteract ?? (() => {});
    this.mode = 'orbit';
    this.enabled = true;
    this.pointerLocked = false;
    this.justLocked = false;

    this.defaultPosition = defaultPosition.clone();
    this.defaultTarget = defaultTarget.clone();
    this.target = this.defaultTarget.clone();
    this.goalTarget = this.defaultTarget.clone();
    this.spherical = new THREE.Spherical();
    this.goalSpherical = new THREE.Spherical();
    this.setOrbitFromCamera();

    this.dragging = false;
    this.dragButton = -1;
    this.dragMoved = 0;
    this.lastPointer = new THREE.Vector2();
    this.dragStart = new THREE.Vector2();
    this.lastInteractionTime = 0;

    this.keys = new Set();
    this.walkYaw = 0;
    this.walkPitch = 0;
    this.walkTargetYaw = 0;
    this.walkTargetPitch = 0;
    this.walkPosition = new THREE.Vector3();
    this.walkVelocity = new THREE.Vector3();
    this.walkSpeed = 0;
    this.bobTime = 0;

    this._bind();
    this.updateCameraFromOrbit();
  }

  setOrbitFromCamera() {
    const offset = this.camera.position.clone().sub(this.target);
    this.spherical.setFromVector3(offset);
    this.spherical.phi = THREE.MathUtils.clamp(this.spherical.phi, 0.12, 1.535);
    this.spherical.radius = THREE.MathUtils.clamp(this.spherical.radius, 0.45, 10);
    this.goalSpherical.copy(this.spherical);
    this.goalTarget.copy(this.target);
  }

  _bind() {
    this._onPointerDown = this.onPointerDown.bind(this);
    this._onPointerMove = this.onPointerMove.bind(this);
    this._onPointerUp = this.onPointerUp.bind(this);
    this._onWheel = this.onWheel.bind(this);
    this._onKeyDown = this.onKeyDown.bind(this);
    this._onKeyUp = this.onKeyUp.bind(this);
    this._onLockChange = this.onLockChange.bind(this);
    this._onBlur = this.onBlur.bind(this);

    this.domElement.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    this.domElement.addEventListener('wheel', this._onWheel, { passive: false });
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    document.addEventListener('pointerlockchange', this._onLockChange);
    window.addEventListener('blur', this._onBlur);
    this.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  setMode(mode) {
    if (mode === this.mode) return;
    if (mode === 'walk') {
      this.enterWalk();
    } else {
      this.exitWalk();
    }
  }

  enterWalk() {
    this.mode = 'walk';
    this.keys.clear();
    this.onModeChange('walk');
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    this.walkYaw = Math.atan2(-dir.x, -dir.z);
    this.walkPitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.95, 0.95));
    this.walkTargetYaw = this.walkYaw;
    this.walkTargetPitch = this.walkPitch;
    const start = this.camera.position.clone();
    start.y = 1.63;
    // Keep the player just outside the test cell if the orbit camera is inside it.
    this.resolveCollisions(start, true);
    start.x = THREE.MathUtils.clamp(start.x, this.bounds.minX, this.bounds.maxX);
    start.z = THREE.MathUtils.clamp(start.z, this.bounds.minZ, this.bounds.maxZ);
    this.walkPosition.copy(start);
    this.walkVelocity.set(0, 0, 0);
    this.camera.rotation.order = 'YXZ';
    this.requestLock();
    this.domElement.classList.add('walking');
    this.onInteract();
  }

  exitWalk() {
    this.mode = 'orbit';
    this.keys.clear();
    this.domElement.classList.remove('walking');
    if (document.pointerLockElement === this.domElement) document.exitPointerLock();
    this.onModeChange('orbit');
    this.target.copy(this.defaultTarget);
    this.goalTarget.copy(this.target);
    const offset = this.camera.position.clone().sub(this.target);
    this.spherical.setFromVector3(offset);
    this.spherical.radius = THREE.MathUtils.clamp(this.spherical.radius, 0.45, 10);
    this.spherical.phi = THREE.MathUtils.clamp(this.spherical.phi, 0.12, 1.535);
    this.goalSpherical.copy(this.spherical);
    this.updateCameraFromOrbit();
  }

  requestLock() {
    if (document.pointerLockElement === this.domElement) return;
    this.justLocked = true;
    const promise = this.domElement.requestPointerLock?.();
    if (promise?.catch) promise.catch(() => {});
    window.setTimeout(() => {
      this.justLocked = false;
    }, 180);
  }

  onLockChange() {
    this.pointerLocked = document.pointerLockElement === this.domElement;
    this.onLockChange(this.pointerLocked);
  }

  onPointerDown(event) {
    if (!this.enabled) return;
    this.justLocked = false;
    this.dragStart.set(event.clientX, event.clientY);
    this.lastPointer.set(event.clientX, event.clientY);
    this.dragMoved = 0;

    if (this.mode === 'walk') {
      if (document.pointerLockElement !== this.domElement) this.requestLock();
      return;
    }

    if (event.button === 0 || event.button === 2 || event.button === 1) {
      this.dragging = true;
      this.dragButton = event.button;
      this.domElement.setPointerCapture?.(event.pointerId);
      this.domElement.classList.add('dragging');
      this.onInteract();
    }
  }

  onPointerMove(event) {
    if (this.mode === 'orbit') {
      if (this.dragging) {
        const dx = event.clientX - this.lastPointer.x;
        const dy = event.clientY - this.lastPointer.y;
        this.dragMoved += Math.abs(dx) + Math.abs(dy);
        this.lastPointer.set(event.clientX, event.clientY);
        if (this.dragButton === 0) {
          this.goalSpherical.theta -= dx * 0.0042;
          this.goalSpherical.phi = THREE.MathUtils.clamp(
            this.goalSpherical.phi - dy * 0.0036,
            0.1,
            1.535,
          );
        } else {
          const scale = this.goalSpherical.radius * 0.0016;
          const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 0);
          const up = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 1);
          this.goalTarget.addScaledVector(right, -dx * scale);
          this.goalTarget.addScaledVector(up, dy * scale);
          this.goalTarget.x = THREE.MathUtils.clamp(this.goalTarget.x, -2.8, 2.8);
          this.goalTarget.y = THREE.MathUtils.clamp(this.goalTarget.y, 0.25, 2.6);
          this.goalTarget.z = THREE.MathUtils.clamp(this.goalTarget.z, -2.6, 2.8);
        }
      }
      return;
    }

    if (this.mode === 'walk') {
      if (document.pointerLockElement === this.domElement) {
        this.walkTargetYaw -= event.movementX * 0.0021;
        this.walkTargetPitch = THREE.MathUtils.clamp(
          this.walkTargetPitch - event.movementY * 0.0019,
          -1.38,
          1.38,
        );
      } else if (this.dragging) {
        // Click-drag fallback if pointer lock is unavailable.
        const dx = event.clientX - this.lastPointer.x;
        const dy = event.clientY - this.lastPointer.y;
        this.lastPointer.set(event.clientX, event.clientY);
        this.walkTargetYaw -= dx * 0.0035;
        this.walkTargetPitch = THREE.MathUtils.clamp(this.walkTargetPitch - dy * 0.003, -1.38, 1.38);
      }
    }
  }

  onPointerUp(event) {
    if (this.dragging) {
      this.domElement.releasePointerCapture?.(event.pointerId);
      this.dragging = false;
      this.dragButton = -1;
      this.domElement.classList.remove('dragging');
    }
  }

  onWheel(event) {
    if (!this.enabled || this.mode !== 'orbit') return;
    event.preventDefault();
    this.onInteract();
    const factor = Math.exp(Math.sign(event.deltaY) * Math.min(0.28, Math.abs(event.deltaY) * 0.0012));
    this.goalSpherical.radius = THREE.MathUtils.clamp(
      this.goalSpherical.radius * factor,
      0.45,
      9.5,
    );
  }

  onKeyDown(event) {
    const tag = event.target?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || event.target?.isContentEditable) return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(event.code)) {
      this.keys.add(event.code);
      if (this.mode === 'walk') event.preventDefault();
    }
  }

  onKeyUp(event) {
    this.keys.delete(event.code);
  }

  onBlur() {
    this.keys.clear();
    this.dragging = false;
  }

  update(dt) {
    if (!this.enabled) return;
    if (this.mode === 'orbit') {
      const k = 1 - Math.exp(-dt * 11);
      this.spherical.theta += shortestAngle(this.goalSpherical.theta - this.spherical.theta) * k;
      this.spherical.phi += (this.goalSpherical.phi - this.spherical.phi) * k;
      this.spherical.radius += (this.goalSpherical.radius - this.spherical.radius) * k;
      this.target.lerp(this.goalTarget, 1 - Math.exp(-dt * 9));
      this.updateCameraFromOrbit();
    } else {
      this.updateWalk(dt);
    }
  }

  updateCameraFromOrbit() {
    const offset = new THREE.Vector3().setFromSpherical(this.spherical);
    this.camera.position.copy(this.target).add(offset);
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(this.target);
    if (this.camera.position.y < 0.2) this.camera.position.y = 0.2;
  }

  updateWalk(dt) {
    const k = 1 - Math.exp(-dt * 24);
    this.walkYaw += shortestAngle(this.walkTargetYaw - this.walkYaw) * k;
    this.walkPitch += (this.walkTargetPitch - this.walkPitch) * k;

    let forwardInput = 0;
    let strafeInput = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forwardInput += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forwardInput -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafeInput += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafeInput -= 1;

    const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const speed = sprint ? 2.55 : 1.5;
    const forward = new THREE.Vector3(-Math.sin(this.walkYaw), 0, -Math.cos(this.walkYaw));
    const right = new THREE.Vector3(Math.cos(this.walkYaw), 0, -Math.sin(this.walkYaw));
    const desired = new THREE.Vector3()
      .addScaledVector(forward, forwardInput)
      .addScaledVector(right, strafeInput);
    if (desired.lengthSq() > 1) desired.normalize();
    desired.multiplyScalar(speed);

    this.walkVelocity.lerp(desired, 1 - Math.exp(-dt * 10));
    const move = this.walkVelocity.clone().multiplyScalar(dt);
    this.walkPosition.add(move);
    this.resolveCollisions(this.walkPosition, false);
    this.walkPosition.x = THREE.MathUtils.clamp(this.walkPosition.x, this.bounds.minX, this.bounds.maxX);
    this.walkPosition.z = THREE.MathUtils.clamp(this.walkPosition.z, this.bounds.minZ, this.bounds.maxZ);

    this.walkSpeed = Math.hypot(this.walkVelocity.x, this.walkVelocity.z);
    if (this.walkSpeed > 0.12) this.bobTime += dt * this.walkSpeed * 5.6;
    const bob = this.walkSpeed > 0.12 ? Math.sin(this.bobTime) * 0.012 * Math.min(1, this.walkSpeed / 1.5) : 0;
    this.camera.position.set(this.walkPosition.x, 1.63 + bob, this.walkPosition.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(this.walkPitch, this.walkYaw, 0);
  }

  resolveCollisions(position, resetOnly = false) {
    const radius = 0.3;
    for (const box of this.colliders) {
      const minX = box.minX - radius;
      const maxX = box.maxX + radius;
      const minZ = box.minZ - radius;
      const maxZ = box.maxZ + radius;
      if (position.x > minX && position.x < maxX && position.z > minZ && position.z < maxZ) {
        if (resetOnly) {
          // Push to the nearest outside edge when entering walk mode.
          const left = position.x - minX;
          const right = maxX - position.x;
          const near = position.z - minZ;
          const far = maxZ - position.z;
          const m = Math.min(left, right, near, far);
          if (m === left) position.x = minX - 0.02;
          else if (m === right) position.x = maxX + 0.02;
          else if (m === near) position.z = minZ - 0.02;
          else position.z = maxZ + 0.02;
        } else {
          if (position.y < 5.0) {
            const left = position.x - minX;
            const right = maxX - position.x;
            const near = position.z - minZ;
            const far = maxZ - position.z;
            const m = Math.min(left, right, near, far);
            if (m === left) position.x = minX - 0.001;
            else if (m === right) position.x = maxX + 0.001;
            else if (m === near) position.z = minZ - 0.001;
            else position.z = maxZ + 0.001;
          }
        }
      }
    }
  }

  resetCamera() {
    if (this.mode === 'walk') {
      this.exitWalk();
    }
    this.target.copy(this.defaultTarget);
    this.goalTarget.copy(this.defaultTarget);
    const offset = this.camera.position.clone().sub(this.target);
    this.spherical.setFromVector3(offset);
    this.spherical.phi = THREE.MathUtils.clamp(this.spherical.phi, 0.12, 1.535);
    this.spherical.radius = THREE.MathUtils.clamp(this.spherical.radius, 1.1, 9.5);
    this.goalSpherical.set(
      new THREE.Vector3().subVectors(this.defaultPosition, this.defaultTarget).length(),
      1.397,
      2.506,
    );
    // Derive the exact default spherical.
    const defOffset = this.defaultPosition.clone().sub(this.defaultTarget);
    this.goalSpherical.setFromVector3(defOffset);
    this.spherical.theta = this.goalSpherical.theta + shortestAngle(this.spherical.theta - this.goalSpherical.theta);
    this.onInteract();
  }

  /** Snap the orbit camera to an exact pose (used for close-ups and QA captures). */
  setView(position, target) {
    if (this.mode === 'walk') this.exitWalk();
    this.target.set(...target);
    this.goalTarget.set(...target);
    const offset = new THREE.Vector3(...position).sub(this.target);
    this.spherical.setFromVector3(offset);
    this.goalSpherical.copy(this.spherical);
    this.updateCameraFromOrbit();
  }

  addCollider(box) {
    this.colliders.push(box);
  }

  get isDragging() {
    return this.dragging && this.dragMoved > 5;
  }
}

export { defaultPosition as DEFAULT_CAMERA_POSITION, defaultTarget as DEFAULT_CAMERA_TARGET };
