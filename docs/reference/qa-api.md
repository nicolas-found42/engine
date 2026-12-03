# QA automation API

`window.__QA` is the frozen-time browser surface used by the QA suites. It drives the same code paths as the UI. Learn: [simulation clock](learn.html#simulation-clock).

## window.__QA

```js
window.__QA;
```

The automation object. It exists only in the browser, after `window.__QA.ready` is true. Learn: [verification](learn.html#verification).

## engines

```js
window.__QA.engines;
```

Ids in menu order. Learn: [engine module](learn.html#engine-module).

## engine

```js
window.__QA.engine;
```

The mounted engine object returned by [`create()`](reference/engine-module.html#create). Learn: [engine module](learn.html#engine-module).

## state

```js
window.__QA.state;
```

Live app state: engine id, running flag, RPM, setpoint and view flags. Learn: [simulation clock](learn.html#simulation-clock).

## scene

```js
window.__QA.scene;
```

The Three.js scene. Learn: [scene graph](learn.html#scene-graph).

## camera

```js
window.__QA.camera;
```

The active camera. Learn: [scene graph](learn.html#scene-graph).

## renderer

```js
window.__QA.renderer;
```

The WebGL renderer. Learn: [verification](learn.html#verification).

## registry()

```js
window.__QA.registry();
```

Returns the current [`PartRegistry`](reference/kit-parts.html#partregistry). Learn: [part registry](learn.html#part-registry-and-interaction).

## cameraRig

```js
window.__QA.cameraRig;
```

The orbit and first-person camera controller. Learn: [scene graph](learn.html#scene-graph).

## ui

```js
window.__QA.ui;
```

The UI controller and its current `meta`. Learn: [test cell](learn.html#the-test-cell-and-the-problem).

## loadEngine()

```js
window.__QA.loadEngine(id);
```

Mounts an engine without the menu animation and returns its id. Learn: [engine module](learn.html#engine-module).

## freeze()

```js
window.__QA.freeze(flag = true);
```

Freezes or releases simulation time. Learn: [simulation clock](learn.html#simulation-clock).

## step()

```js
window.__QA.step(seconds = 0, hz = 60);
```

Advances the simulation in fixed steps and renders. Learn: [simulation clock](learn.html#simulation-clock).

## setCrank()

```js
window.__QA.setCrank(deg);
```

Sets the crank angle and poses the engine at zero RPM. Learn: [crank train](learn.html#crank-train).

## setRpm()

```js
window.__QA.setRpm(rpm, running = true);
```

Sets the setpoint and running flag. Learn: [simulation clock](learn.html#simulation-clock).

## setView()

```js
window.__QA.setView({ cutaway, exploded, slowmo, hideUI } = {});
```

Sets cutaway, exploded, slow-motion and UI visibility. Learn: [part registry](learn.html#part-registry-and-interaction).

## setCamera()

```js
window.__QA.setCamera(position, target);
```

Places the orbit camera in world-space metres. Learn: [scene graph](learn.html#scene-graph).

## info()

```js
window.__QA.info();
```

Returns renderer counters for draw calls, triangles, geometries, textures and programs. Learn: [verification](learn.html#verification).

## render()

```js
window.__QA.render();
```

Renders one frame without advancing time. Learn: [verification](learn.html#verification).

## ready

```js
window.__QA.ready;
```

True once boot has finished. Learn: [verification](learn.html#verification).
