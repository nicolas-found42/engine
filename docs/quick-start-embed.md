# Quick start · embed

End result: one engine mounted in a Three.js scene you own, with no dyno stand and no app UI.

## Install

```sh
npm install three
```

The engine modules import `three` directly. Copy `src/engines/<id>/`, `src/kit/` and the `index.html` shaders into your project, or keep this repository as the dependency.

## Mount the module

```js
import * as THREE from 'three';
import { Materials } from './src/kit/materials.js';
import { PartRegistry } from './src/kit/parts.js';
import { getEngineModule } from './src/engines/index.js';

const scene = new THREE.Scene();
const materials = new Materials();
const registry = new PartRegistry();

const mod = getEngineModule('inline6');
const engine = mod.create({ scene, materials, registry });
registry.finalize();

scene.add(engine.root);
engine.update(1 / 60, 3000);
```

[`Materials`](reference/kit-materials.html#materials) owns the PBR library. [`PartRegistry`](reference/kit-parts.html#partregistry) owns click targets, cutaway and explode state. [`getEngineModule`](reference/engine-registry.html#getenginemodule) resolves an id, and [`create()`](reference/engine-module.html#create) builds the engine into your [scene graph](learn.html#scene-graph).

Call [`registry.finalize()`](reference/kit-parts.html#finalize) after creation so part materials and anchors are collected.

## Advance the engine

```js
let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  engine.update(dt, 3000);
  registry.update(dt, now / 1000);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
```

[`create()`](reference/engine-module.html#create) returns the live engine object. Its `update(dt, rpm)` method advances the [simulation clock](learn.html#simulation-clock) and poses the mechanism. [`PartRegistry.update()`](reference/kit-parts.html#update) animates cutaway and exploded transitions.

## Dispose

```js
engine.dispose();
scene.remove(engine.root);
```

Dispose before mounting another module. Shared kit textures are flagged and survive disposal.

## Next

- [Learn](learn.html) starts with the problem this project solves.
- [Reference](reference/index.html) has an entry for each export used above.
