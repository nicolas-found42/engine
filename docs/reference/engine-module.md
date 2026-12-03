# Engine module

The contract every `src/engines/<id>/index.js` implements. Learn: [engine module](learn.html#engine-module).

## meta

```js
export const meta = { id, name, brand, redline, firing: { chips, intervals } };
```

Describes the menu card, HUD, redline, torque curve and firing chips. `firing.intervals` is required only for uneven-firing engines. Learn: [firing order](learn.html#firing-order).

## create()

```js
create({ scene, materials, registry });
```

Builds the engine into the scene and returns the live object below. Learn: [engine module](learn.html#engine-module).

## update()

```js
engine.update(dt, rpm);
```

Advances the crank by RPM and poses every moving part. Learn: [simulation clock](learn.html#simulation-clock).

## mechanismCheck()

```js
engine.mechanismCheck(angleDeg);
```

Returns `{ name, value, limit }[]` measured from live mesh world matrices at the given angle. Learn: [verification](learn.html#verification).

## measureFiringOrder()

```js
engine.measureFiringOrder();
```

Returns `{ order, angles, intervals }` derived from piston and valve state over 720 degrees. Learn: [firing order](learn.html#firing-order).

## eventIndex()

```js
engine.eventIndex(deg);
```

Returns the active firing-chip index at the given crank angle. Learn: [firing order](learn.html#firing-order).

## exhaustOutlets

```js
engine.exhaustOutlets;
```

World-space hose endpoints that connect the engine to the dyno collection plenum. Learn: [test cell](learn.html#the-test-cell-and-the-problem).

## dispose()

```js
engine.dispose();
```

Frees per-engine geometries and materials. Learn: [kit](learn.html#kit).
