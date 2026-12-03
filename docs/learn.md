# Learn

Learn is the first journey through the project. It names the problems, then teaches every concept in the order that makes the next one readable. Each concept has one home here: its `##` heading.

## The test cell and the problem

A static 3D model cannot show whether an engine works. A piston must reach the right place at the right crank angle, a cam must turn at half crank speed, and the same mechanism must stay connected at 8,000 rpm. Screenshots cannot prove that by themselves.

Test Cell 07 is a workshop scene with a dynamometer cradle. The app mounts one of thirteen engines into it and runs a smoothed speed setpoint. The problem it solves is comparison: put very different mechanisms in one frame, pose them from their own physics, and measure the result from the live scene.

:::aside
The thirteen layouts are listed in the [app quick start](quick-start-app.html). Their sourced dimensions live in `docs/research/new-engines.md` in the repository; the numbers are evidence, not a second home for the concept.
:::

## Engine module

An engine module solves the problem of variation. The app does not branch on engine type. It asks a module for a description and a factory, then drives the returned object.

[`meta`](reference/engine-module.html#meta) describes the menu card, HUD, redline and firing chips. [`create()`](reference/engine-module.html#create) builds the geometry and returns the live engine. [`ENGINES`](reference/engine-registry.html#engines) holds the modules in menu order, and [`getEngineModule`](reference/engine-registry.html#getenginemodule) resolves an id.

```js run
import { ENGINES, getEngineModule } from './src/engines/index.js';
const ids = ENGINES.map((mod) => mod.meta.id);
if (ids.length !== 13) throw new Error(`expected 13 engines, got ${ids.length}`);
if (getEngineModule('v10').meta.id !== 'v10') throw new Error('registry lookup failed');
console.log(ids.join(' '));
```

This unlocks a uniform [scene graph](#scene-graph): the app never needs to know how any one engine is built.

## Crank train

A crank train is the pistons, rods and crankshaft as one moving assembly. A rod stays attached only when its small end follows the piston pin and its big end follows the crank pin at the same instant. The two endpoints are solved from the same angle every frame.

```js run
import { pinXY, DIM } from './src/engines/inline4/config.js';
const pin = pinXY({ phase: 0 }, Math.PI / 2);
const r = Math.hypot(pin.x, pin.y);
if (Math.abs(r - DIM.crankR) > 1e-9) throw new Error('pin left its circle');
console.log(`crank radius ${(r * 1000).toFixed(1)} mm`);
```

Radial engines replace one slider-crank with a master rod and eight articulated rods. The VR6 uses staggered pins and a lateral offset. Both still obey the same rule: every pin is a live point in the [scene graph](#scene-graph).

## Firing order

Firing order is the sequence of power strokes over a 720-degree four-stroke cycle. Two engines can share a cylinder count and still sound different because their intervals differ. The S85 V10 fires at alternating 90 and 54 degrees; the Twin Cam 88 at 315 and 405.

```js run
import { FIRE, FIRING_ORDER } from './src/engines/inline4/config.js';
const angles = FIRING_ORDER.map((n) => FIRE[n]);
if (angles.join(',') !== '0,180,360,540') throw new Error('unexpected firing table');
console.log(FIRING_ORDER.join('-'));
```

Firing order drives the HUD chips and the valve events. It is measured back from the live scene by [`measureFiringOrder()`](reference/engine-module.html#measurefiringorder), not copied from the table that posed the model.

## Scene graph

A scene graph is the Three.js object tree. Its world matrices are the source of truth for motion. A group transform alone is not proof: moving geometry inside a group leaves the group unchanged.

```js run
import * as THREE from 'three';
const root = new THREE.Group();
root.position.set(1, 2, 3);
const child = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
child.position.set(0, 0.5, 0);
root.add(child);
root.updateWorldMatrix(true, true);
const world = child.getWorldPosition(new THREE.Vector3());
if (Math.abs(world.y - 2.5) > 1e-9) throw new Error('world matrix is stale');
console.log(`child at ${world.x},${world.y},${world.z}`);
```

[`mechanismCheck()`](reference/engine-module.html#mechanismcheck) reads these world matrices. That is why a broken rod is caught even when its group reports the expected angle.

## Kit

The kit is the shared material, geometry and part helpers in `src/kit/`. An engine module composes primitives instead of rebuilding bolts, hoses and PBR surfaces.

[`roundedBox`](reference/kit-geometry.html#roundedbox), [`boltField`](reference/kit-geometry.html#boltfield) and [`pipeGeometry`](reference/kit-geometry.html#pipegeometry) cover the repeated shapes. [`Materials`](reference/kit-materials.html#materials) owns the PBR library, and [`disposeObject`](reference/kit-geometry.html#disposeobject) releases per-engine geometry without freeing shared textures.

```js run
import { roundedBox } from './src/kit/geometry.js';
const g = roundedBox(0.1, 0.05, 0.2, 0.004, 2);
if (!g.attributes.position) throw new Error('geometry has no positions');
console.log(`${g.attributes.position.count} vertices`);
```

The kit keeps draw calls below budget and gives all thirteen engines one material language.

## Part registry and interaction

A part registry maps clickable components, exploded vectors and cutaway shells. It answers the question the kit cannot: which group is the piston, where does it move when exploded, and which materials become ghosted.

[`PartRegistry`](reference/kit-parts.html#partregistry) stores that state. [`add()`](reference/kit-parts.html#add) registers a group; [`finalize()`](reference/kit-parts.html#finalize) collects its materials and anchor; [`update()`](reference/kit-parts.html#update) animates explode and cutaway.

:::aside
Explode moves a registered group's position. Keep rotating parts in a child group, or the explode offset overwrites their motion.
:::

## Simulation clock

The simulation clock is the smoothed RPM integrator. A raw frame delta would let a slow frame jump the mechanism; the app smooths toward the setpoint and clamps each step. QA freezes this clock and advances it explicitly.

```js
engine.update(dt, rpm);
registry.update(dt, elapsed);
```

[`window.__QA`](reference/qa-api.html#window-qa) exposes the frozen clock, fixed crank angle and camera placement. [`step()`](reference/qa-api.html#step) advances deterministic frames. This is what makes screenshots repeatable.

## Verification

Verification is the set of checks that compare the model against its own claims. Four suites answer four different questions.

- [`qa:mechanism`](reference/package-scripts.html#npm-run-qa-mechanism) measures rods, cams, firing and cutaway from the live scene.
- [`qa:perf`](reference/package-scripts.html#npm-run-qa-perf) measures draw calls, triangles, render time and leaks.
- [`qa:visual`](reference/package-scripts.html#npm-run-qa-visual) compares fixed views with recorded baselines.
- [`qa:dogfood`](reference/package-scripts.html#npm-run-qa-dogfood) drives the real UI as a user would.

[`launch()`](reference/qa-lib.html#launch) starts Vite and headless Chrome. [`report()`](reference/qa-lib.html#report) prints a check table. A passing subset is not a passing suite; every row must pass.

## Deployment

Deployment turns a commit on `main` into a live site. The workflow builds Vite with the `/engine/` base path and publishes `dist/` to GitHub Pages.

```sh
npm run docs:check
npm run build -- --base=/engine/
```

[`deploy.yml`](reference/package-scripts.html#deploy-yml) is the hand-written entry for the workflow. The live app and these docs share one Pages site.
