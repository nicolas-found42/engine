# Add an engine

End result: a new engine module mounted in the [engine registry](reference/engine-registry.html#engines) with passing mechanism checks and recorded visual baselines.

## What it assumes

- [engine module](learn.html#engine-module) and [crank train](learn.html#crank-train).
- [scene graph](learn.html#scene-graph) and [part registry](learn.html#part-registry-and-interaction).

## Steps

1. Create `src/engines/<id>/` with `config.js`, `kin.js`, `bottom.js`, `top.js`, `ext.js`, `Engine.js`, `index.js`. Put every sourced dimension in `config.js`; mark inferred values as modelling approximations.
2. Export [`meta`](reference/engine-module.html#meta) and [`create()`](reference/engine-module.html#create) from `index.js`. Return `root`, `update(dt, rpm)`, `mechanismCheck(angleDeg)` and [`measureFiringOrder()`](reference/engine-module.html#measurefiringorder).
3. Register the module in `src/engines/index.js` by adding it to [`ENGINES`](reference/engine-registry.html#engines).
4. Add a layout diagram to `menuArt.js`. The generic layout helper takes a cylinder count, bank angle and radial flag.
5. Run the checks and review the renders.

```sh
npm run build
node qa/mechanism.mjs --engine=<id>
node qa/capture.mjs <id> --out=qa/out/review/<id> --view=hero,front,closeup,cutaway,exploded
node qa/visual.mjs --engine=<id> --update
```

## Complete result

A module that measures its own [firing order](learn.html#firing-order) from live meshes, survives cutaway and explode, and appears in the engine menu.

```js
import { getEngineModule } from './src/engines/index.js';
const mod = getEngineModule('<id>');
if (!mod) throw new Error('module not registered');
console.log(mod.meta.id, mod.meta.firing.chips.join('-'));
```

The [visual review guide](guides/verify-a-model-visually.html) covers the screenshot loop in detail.
