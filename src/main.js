import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { Materials } from './kit/materials.js';
import { PartRegistry } from './kit/parts.js';
import { disposeObject } from './kit/geometry.js';
import { ENGINES, getEngineModule, DEFAULT_ENGINE_ID } from './engines/index.js';
import { buildMenuArt } from './ui/menuArt.js';
import { TestStand } from './scene/TestStand.js';
import { Workshop } from './scene/Workshop.js';
import { CameraRig } from './controls/CameraRig.js';
import { UI } from './ui/UI.js';
import './style.css';

const canvas = document.getElementById('viewport');
const app = document.getElementById('app');

function fatal(message, error) {
  console.error(error ?? message);
  const overlay = document.createElement('div');
  overlay.style.cssText =
    'position:absolute;inset:0;z-index:100;display:grid;place-items:center;background:#080a0b;color:#efe9dd;font-family:Helvetica,Arial,sans-serif;text-align:center;padding:32px;';
  overlay.innerHTML = `<div style="max-width:520px"><div style="font-family:monospace;font-size:10px;letter-spacing:.24em;color:#ff8a3d;margin-bottom:18px">CELL 07 / RENDER FAILURE</div><h1 style="font-size:26px;font-weight:400;margin:0 0 12px">WebGL could not start.</h1><p style="font-size:13px;line-height:1.7;color:#9aa1a1">${message}</p><p style="font-family:monospace;font-size:10px;color:#5f696a;margin-top:18px">Open this project in a current desktop browser with hardware acceleration enabled.</p></div>`;
  app.appendChild(overlay);
}

let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    stencil: false,
  });
} catch (error) {
  fatal('The browser refused to create a WebGL 2 context.', error);
  throw error;
}

const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.8);
renderer.setPixelRatio(pixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.84;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

RectAreaLightUniformsLib.init();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x121719);
scene.fog = new THREE.Fog(0x171d1f, 17, 44);

const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.03, 60);
camera.position.set(1.02, 1.92, -1.86);

// Image-based lighting: a neutral studio environment gives the metals
// readable reflections while the practical lights shape the room.
const pmrem = new THREE.PMREMGenerator(renderer);
pmrem.compileEquirectangularShader?.();
const roomEnvironment = new RoomEnvironment();
const envMap = pmrem.fromScene(roomEnvironment, 0.035).texture;
scene.environment = envMap;
scene.environmentIntensity = 0.52;
roomEnvironment.dispose?.();
pmrem.dispose();

const materials = new Materials(renderer);
const workshop = new Workshop({ scene, materials });

// The mounted engine, its dyno stand and the part registry are rebuilt whenever
// a different engine is picked from the main menu.
let registry = new PartRegistry();
let engine = null;
let stand = null;
let currentMeta = null;

const cameraRig = new CameraRig(camera, canvas, {
  colliders: [
    ...workshop.colliders,
    { minX: -0.86, maxX: 0.86, minZ: -0.92, maxZ: 1.52 },
    { minX: -0.75, maxX: 0.75, minZ: 1.0, maxZ: 1.8 },
    { minX: 3.35, maxX: 4.95, minZ: 3.55, maxZ: 5.0 },
  ],
  bounds: { minX: -7.55, maxX: 7.55, minZ: -6.15, maxZ: 5.9 },
  onModeChange: (mode) => {
    ui.setCameraMode(mode, document.pointerLockElement === canvas);
    ui.showHover(null);
    if (mode === 'walk') {
      ui.toast('WALK MODE · CLICK TO CAPTURE MOUSE · V TO ORBIT', 2600);
    }
  },
  onLockChange: (locked) => {
    ui.setLocked(locked);
  },
  onInteract: () => {
    hideWelcomeHint();
  },
});

const state = {
  engineId: null,
  running: false,
  setpoint: 900,
  rpm: 0,
  torque: 0,
  load: 0,
  slowmo: false,
  timeScale: 1,
  cutaway: false,
  exploded: false,
};

const ui = new UI({
  onToggleEngine: toggleEngine,
  onRpmChange: (value) => {
    state.setpoint = value;
    if (state.running && value === 0) {
      // The engine is still enabled but at zero target speed.
    }
    ui.setRpm(value, state.rpm);
  },
  onToggleCutaway: toggleCutaway,
  onToggleExplode: toggleExplode,
  onAssemble: assemble,
  onToggleSlowmo: toggleSlowmo,
  onCameraMode: (mode) => {
    cameraRig.setMode(mode);
  },
  onResetCamera: () => resetCamera(),
  onClearSelection: clearSelection,
  onOpenMenu: () => openMenu(),
  onResumeMenu: () => closeMenu(),
});

// ------------------------------------------------------------ Engine loading

ui.buildMenu(ENGINES, (id) => selectEngine(id));
for (const mod of ENGINES) ui.setMenuArt(mod.meta.id, buildMenuArt(mod.meta.id));

function unloadEngine() {
  if (!engine) return;
  registry.setSelected(null);
  ui.hideInspector();
  engine.dispose();
  if (stand) {
    scene.remove(stand.root);
    disposeObject(stand.root);
  }
  engine = null;
  stand = null;
}

function loadEngine(id) {
  const mod = getEngineModule(id) ?? getEngineModule(DEFAULT_ENGINE_ID);
  unloadEngine();
  registry = new PartRegistry();
  engine = mod.create({ scene, materials, registry });
  stand = new TestStand({
    scene,
    materials,
    registry,
    outlets: engine.exhaustOutlets,
    plate: mod.meta.cellPlate,
  });
  registry.finalize();
  registry.setCutaway(state.cutaway);
  registry.setExploded(state.exploded);
  pickRoots.length = 0;
  pickRoots.push(engine.root, stand.root);

  currentMeta = mod.meta;
  state.engineId = mod.meta.id;
  state.running = false;
  state.rpm = 0;
  state.torque = 0;
  state.load = 0;
  state.setpoint = Math.min(900, mod.meta.sliderMax);
  ui.setEngine(mod.meta);
  ui.setSliderFill(state.setpoint);
  ui.el.rpmSetpoint.textContent = String(state.setpoint);
  ui.setRunning(false, state.timeScale);
  ui.setMenuCurrent(mod.meta.id);
  lastRunning = null;
  const url = new URL(window.location.href);
  url.searchParams.set('engine', mod.meta.id);
  window.history.replaceState(null, '', url);
  return mod.meta;
}

function selectEngine(id) {
  if (id === state.engineId && engine) {
    closeMenu();
    return;
  }
  const mod = getEngineModule(id);
  if (!mod) return;
  ui.setLoading(`BUILDING ${mod.meta.name.toUpperCase()}`);
  // Let the loading label paint before the (synchronous) procedural build.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      loadEngine(id);
      ui.setLoading(null);
      closeMenu();
      resetCamera(true);
      ui.toast(`${mod.meta.name.toUpperCase()} MOUNTED · CELL 07`, 2200);
    }),
  );
}

function openMenu() {
  if (cameraRig.mode === 'walk') cameraRig.setMode('orbit');
  ui.showMenu(true);
}

function closeMenu() {
  if (!engine) return;
  ui.showMenu(false);
}

function hideWelcomeHint() {
  // Reserved for future onboarding; the hint bar is deliberately always present.
}

function setRunning(running) {
  state.running = running;
  if (running && state.setpoint < 100) {
    state.setpoint = 900;
    ui.setSliderFill(900);
    ui.el.rpmSetpoint.textContent = '900';
  }
  ui.setRunning(running, state.timeScale);
  ui.toast(running ? 'IGNITION ON · ENGINE ENABLED' : 'ENGINE STOPPED', 1800);
}

function toggleEngine() {
  setRunning(!state.running);
}

function toggleCutaway() {
  state.cutaway = !state.cutaway;
  registry.setCutaway(state.cutaway);
  ui.setCutaway(state.cutaway);
  ui.showHover(null);
  ui.toast(state.cutaway ? 'CUTAWAY · EXTERIOR SHELLS TRANSPARENT' : 'CUTAWAY OFF', 2000);
}

function toggleExplode() {
  state.exploded = !state.exploded;
  registry.setExploded(state.exploded);
  ui.setExploded(state.exploded);
  ui.showHover(null);
  ui.toast(state.exploded ? 'EXPLODED VIEW · COMPONENTS SEPARATED' : 'ASSEMBLING COMPONENTS', 2100);
}

function assemble() {
  if (!state.exploded && registry.explodeFactor < 0.01) {
    ui.toast('ALL COMPONENTS ALREADY ASSEMBLED', 1500);
    return;
  }
  state.exploded = false;
  registry.setExploded(false);
  ui.setExploded(false);
  ui.toast('ASSEMBLING · TORQUE SEQUENCE COMPLETE', 1900);
}

function toggleSlowmo() {
  state.slowmo = !state.slowmo;
  ui.setSlowmo(state.slowmo);
  ui.toast(state.slowmo ? 'SLOW MOTION · 0.12× SIMULATION' : 'REALTIME SIMULATION', 1700);
}

function resetCamera(silent = false) {
  cameraRig.resetCamera();
  ui.setCameraMode('orbit', false);
  if (!silent) ui.toast('CAMERA RESET', 1200);
}

function clearSelection() {
  registry.setSelected(null);
  ui.hideInspector();
  ui.showHover(null);
}

// ---------------------------------------------------------------- Picking

const raycaster = new THREE.Raycaster();
raycaster.params.Line.threshold = 0.02;
const pointer = { x: 0, y: 0, ndc: new THREE.Vector2(), inside: false };
let hoverDirty = false;
let lastHoverCheck = 0;
let pointerDown = null;

const pickRoots = [];

function isShellHit(object, part) {
  if (!part || registry.cutawayFactor < 0.32) return false;
  const mats = Array.isArray(object.material) ? object.material : [object.material];
  return mats.some((m) => part.shellMaterials.includes(m)) || part.shellMeshes.includes(object);
}

function pickAt(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  pointer.ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointer.ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer.ndc, camera);
  const hits = raycaster.intersectObjects(pickRoots, true);
  for (const hit of hits) {
    if (!hit.object.visible) continue;
    const part = registry.partForObject(hit.object);
    if (!part) continue;
    if (isShellHit(hit.object, part)) continue;
    return part;
  }
  return null;
}

function selectAt(clientX, clientY) {
  const part = pickAt(clientX, clientY);
  if (!part) {
    clearSelection();
    return;
  }
  registry.setSelected(part);
  const index = registry.list.indexOf(part);
  ui.showInspector(part, index);
  ui.showHover(null);
  ui.toast(`INSPECT · ${part.name.toUpperCase()}`, 1500);
}

function updateHover(now) {
  if (cameraRig.mode !== 'orbit' || cameraRig.dragging || !pointer.inside) {
    ui.showHover(null);
    return;
  }
  if (!hoverDirty || now - lastHoverCheck < 55) return;
  hoverDirty = false;
  lastHoverCheck = now;
  const part = pickAt(pointer.x, pointer.y);
  if (part) {
    ui.showHover(part.name, pointer.x, pointer.y);
  } else {
    ui.showHover(null);
  }
}

canvas.addEventListener('pointermove', (event) => {
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  pointer.inside = true;
  hoverDirty = true;
});
canvas.addEventListener('pointerleave', () => {
  pointer.inside = false;
  ui.showHover(null);
});
canvas.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  pointerDown = { x: event.clientX, y: event.clientY, time: performance.now() };
});
canvas.addEventListener('pointerup', (event) => {
  if (!pointerDown || event.button !== 0) return;
  const dist = Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y);
  const elapsed = performance.now() - pointerDown.time;
  const moved = cameraRig.dragMoved > 6;
  pointerDown = null;
  if (dist > 6 || elapsed > 650 || moved) return;
  if (cameraRig.justLocked) return;
  if (cameraRig.mode === 'walk') {
    if (document.pointerLockElement !== canvas) return;
    selectAt(window.innerWidth / 2, window.innerHeight / 2);
  } else {
    selectAt(event.clientX, event.clientY);
  }
});

// -------------------------------------------------------------- Simulation

function updateSimulation(dt) {
  if (!engine) return { crankDeg: 0, eventIndex: -1 };
  const targetRpm = state.running ? state.setpoint : 0;
  const inertia = state.running ? 0.5 : 0.68;
  state.rpm += (targetRpm - state.rpm) * (1 - Math.exp(-dt / inertia));
  if (!state.running && state.rpm < 0.35) state.rpm = 0;
  if (state.running && state.rpm < 0.2 && state.setpoint > 0) state.rpm = 0.2;

  const targetScale = state.slowmo ? 0.12 : 1;
  state.timeScale += (targetScale - state.timeScale) * (1 - Math.exp(-dt / 0.28));

  const simDt = dt * state.timeScale;
  engine.update(simDt, state.rpm);

  state.torque = currentMeta.torque(state.rpm);
  state.load = state.rpm > 80
    ? Math.min(
        100,
        Math.max(0, (state.torque / currentMeta.torquePeak) * 72 + (state.rpm / currentMeta.sliderMax) * 22),
      )
    : 0;

  const crankDeg = engine.crankAngle / (Math.PI / 180);
  const eventIndex = state.rpm > 40 && state.running ? engine.eventIndex(crankDeg) : -1;
  return { crankDeg, eventIndex };
}

let lastUiUpdate = 0;
let lastTimeScaleLabel = -1;
let lastRunning = null;
const clock = new THREE.Clock();
let elapsed = 0;

function updateUI(now, crankDeg, eventIndex) {
  const timeScaleRounded = Math.round(state.timeScale * 100) / 100;
  if (timeScaleRounded !== lastTimeScaleLabel) {
    lastTimeScaleLabel = timeScaleRounded;
    ui.setTimeScale(timeScaleRounded);
  }
  if (lastRunning !== state.running) {
    lastRunning = state.running;
    ui.setRunning(state.running, state.timeScale);
  }
  if (!engine || now - lastUiUpdate < 85) return;
  lastUiUpdate = now;
  ui.setTelemetry({
    rpm: state.rpm,
    setpoint: state.setpoint,
    torque: state.torque,
    cam: state.rpm * (currentMeta?.camRatio ?? 0.5),
    crank: crankDeg,
    load: state.load,
    firingIndex: eventIndex,
  });
}

function updateCallout() {
  if (!registry.selected) {
    ui.hideCallout();
    return;
  }
  const world = registry.selectedAnchorWorld;
  if (!world) return;
  const projected = world.clone().project(camera);
  if (projected.z < -1 || projected.z > 1) {
    ui.hideCallout();
    return;
  }
  const x = (projected.x * 0.5 + 0.5) * window.innerWidth;
  const y = (-projected.y * 0.5 + 0.5) * window.innerHeight;
  if (x < 40 || x > window.innerWidth - 40 || y < 70 || y > window.innerHeight - 50) {
    ui.hideCallout();
    return;
  }
  const flip = x > window.innerWidth * 0.57;
  ui.showCallout(registry.selected.name, x, y, flip);
}

// ---------------------------------------------------------------- Resize

window.addEventListener('resize', () => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  const pr = Math.min(window.devicePixelRatio || 1, 1.8);
  renderer.setPixelRatio(pr);
  renderer.setSize(width, height);
});

// -------------------------------------------------------------- Keyboard

function isEditableTarget(target) {
  if (!target) return false;
  const tag = target.tagName?.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
}

window.addEventListener('keydown', (event) => {
  if (isEditableTarget(event.target)) return;
  const walkMode = cameraRig.mode === 'walk';

  if (ui.isMenuOpen()) {
    if (event.code === 'Escape') closeMenu();
    else {
      // 1-9 select engines 1-9, 0 selects 10, Shift+1..3 select 11-13.
      const digit = /^(?:Digit|Numpad)([0-9])$/.exec(event.code);
      let index = null;
      if (digit) {
        const n = Number(digit[1]);
        index = n === 0 ? (event.shiftKey ? 12 : 9) : event.shiftKey ? 9 + n : n - 1;
      }
      const mod = index === null ? null : ENGINES[index];
      if (mod) selectEngine(mod.meta.id);
    }
    return;
  }

  if (event.code === 'Escape') {
    if (ui.isHelpOpen()) ui.toggleHelp(false);
    else if (walkMode && document.pointerLockElement !== canvas) cameraRig.setMode('orbit');
    return;
  }
  if (event.repeat) return;
  switch (event.code) {
    case 'Space':
      if (event.target?.tagName === 'BUTTON') return;
      event.preventDefault();
      toggleEngine();
      break;
    case 'KeyC':
      if (walkMode) break;
      toggleCutaway();
      break;
    case 'KeyE':
      if (walkMode) break;
      toggleExplode();
      break;
    case 'KeyA':
      if (walkMode) break;
      assemble();
      break;
    case 'KeyS':
      if (walkMode) break;
      toggleSlowmo();
      break;
    case 'KeyV':
      cameraRig.setMode(walkMode ? 'orbit' : 'walk');
      break;
    case 'KeyR':
      resetCamera();
      break;
    case 'KeyH':
      ui.toggleHelp();
      break;
    case 'KeyM':
      openMenu();
      break;
    default:
      break;
  }
});

// --------------------------------------------------------------- Fine-tune

ui.setRunning(false, 1);
ui.setExploded(false);
ui.setCutaway(false);
ui.setCameraMode('orbit', false);

// ---------------------------------------------------------------- Main loop

// QA mode (?qa=1) freezes simulation time so screenshots are reproducible; the
// harness advances time explicitly through window.__QA.step().
const qaMode = new URLSearchParams(window.location.search).has('qa');
let qaFrozen = qaMode;

function frame(dt) {
  elapsed += dt;
  const { crankDeg, eventIndex } = updateSimulation(dt);

  registry.update(dt, elapsed);
  cameraRig.update(dt);
  workshop.update(dt, elapsed, state);
  stand?.update(
    {
      rpm: state.rpm,
      targetRpm: state.setpoint,
      running: state.running,
      torque: state.torque,
      slowmo: state.slowmo,
      load: state.load / 100,
    },
    dt,
    elapsed,
  );

  updateHover(performance.now());
  updateCallout();
  updateUI(performance.now(), crankDeg, eventIndex);

  renderer.render(scene, camera);
}

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (qaFrozen) {
    // Keep the camera/UI responsive but do not advance the simulation clock.
    cameraRig.update(dt);
    renderer.render(scene, camera);
    return;
  }
  frame(dt);
});

/**
 * Automation surface used by qa/*.mjs. Everything here drives the same code
 * paths as the UI; nothing is mocked.
 */
window.__QA = {
  engines: ENGINES.map((m) => m.meta.id),
  get engine() {
    return engine;
  },
  get state() {
    return state;
  },
  scene,
  camera,
  renderer,
  registry: () => registry,
  cameraRig,
  ui,
  loadEngine(id) {
    ui.showMenu(false);
    const meta = loadEngine(id);
    resetCamera(true);
    return meta.id;
  },
  freeze(flag = true) {
    qaFrozen = flag;
  },
  /** Advance the simulation by `seconds` in fixed steps and render. */
  step(seconds = 0, hz = 60) {
    const dt = 1 / hz;
    const n = Math.max(1, Math.round(seconds * hz));
    for (let i = 0; i < n; i += 1) frame(dt);
    return state.rpm;
  },
  setCrank(deg) {
    engine.crankAngle = (deg * Math.PI) / 180;
    engine.update(0, 0);
  },
  setRpm(rpm, running = true) {
    state.running = running;
    state.setpoint = rpm;
    state.rpm = running ? rpm : 0;
    ui.setRunning(running, state.timeScale);
  },
  setView({ cutaway, exploded, slowmo, hideUI } = {}) {
    if (cutaway !== undefined && cutaway !== state.cutaway) toggleCutaway();
    if (exploded !== undefined && exploded !== state.exploded) toggleExplode();
    if (slowmo !== undefined && slowmo !== state.slowmo) toggleSlowmo();
    if (hideUI !== undefined) document.body.classList.toggle('qa-hide-ui', hideUI);
  },
  /** Place the orbit camera exactly (metres, world space). */
  setCamera(position, target) {
    cameraRig.setView(position, target);
  },
  info() {
    const i = renderer.info;
    return {
      calls: i.render.calls,
      triangles: i.render.triangles,
      geometries: i.memory.geometries,
      textures: i.memory.textures,
      programs: i.programs?.length ?? 0,
    };
  },
  render() {
    renderer.render(scene, camera);
  },
};
window.__V8 = window.__QA; // legacy handle

// ------------------------------------------------------------------- Boot

window.addEventListener('load', () => {
  document.body.classList.add('ready');
});

const requested = new URLSearchParams(window.location.search).get('engine');
if (requested && getEngineModule(requested)) {
  loadEngine(requested);
  ui.showMenu(false);
} else {
  // First visit: show the main menu over a quiet, empty test cell.
  ui.setEngine(getEngineModule(DEFAULT_ENGINE_ID).meta);
  ui.showMenu(true);
}
window.__QA.ready = true;
