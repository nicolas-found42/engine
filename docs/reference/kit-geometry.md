# Kit geometry

Primitives shared by every engine module. Learn: [kit](learn.html#kit).

## roundedBox()

```js
roundedBox(width, height, depth, radius = 0.006, segments = 3);
```

Returns a beveled box geometry with rounded edges. Learn: [kit](learn.html#kit).

## roundedRectShape()

```js
roundedRectShape(width, height, radius);
```

Returns the 2D shape used by `extrudeCentered()`. Learn: [kit](learn.html#kit).

## extrudeCentered()

```js
extrudeCentered(shape, depth, bevel = 0.003, bevelSegments = 2, curveSegments = 20);
```

Extrudes a shape about the XY origin and projects side-wall UVs. Learn: [kit](learn.html#kit).

## boxProjectUV()

```js
boxProjectUV(geometry, scale = 3);
```

Rewrites UVs on extruded side walls so normal maps do not render black. Learn: [kit](learn.html#kit).

## ringGeometry()

```js
ringGeometry(outerRadius, innerRadius, depth, bevel = 0.001);
```

Returns an annular, beveled geometry for washers and sealing rings. Learn: [kit](learn.html#kit).

## cylinderBetween()

```js
cylinderBetween(a, b, radius, material, segments = 16);
```

Returns a mesh whose cylinder axis runs from point `a` to point `b`. Learn: [scene graph](learn.html#scene-graph).

## pipeGeometry()

```js
pipeGeometry(points, radius = 0.02, radialSegments = 14, tubularSegments = 56);
```

Returns a tube geometry along a Catmull-Rom curve through `points`. Learn: [kit](learn.html#kit).

## gearGeometry()

```js
gearGeometry(radius, depth, teeth, toothDepth = 0.006);
```

Returns an extruded spur-gear geometry with `teeth` teeth. Learn: [crank train](learn.html#crank-train).

## boltGeometry()

```js
boltGeometry();
```

Returns the shared hex-head bolt geometry used by `boltField()`. Learn: [kit](learn.html#kit).

## boltField()

```js
boltField(transforms, material);
```

Returns one instanced mesh for all bolt transforms. Learn: [kit](learn.html#kit).

## boltTransformsOnGrid()

```js
boltTransformsOnGrid({ x: 0, y: 0, zStart, zEnd, count, axis: 'y', quaternion: null });
```

Builds bolt transforms evenly spaced along one axis. Learn: [kit](learn.html#kit).

## addMesh()

```js
addMesh(parent, geometry, material, position, rotation = null);
```

Adds a shadow-casting mesh to `parent` and returns it. Learn: [scene graph](learn.html#scene-graph).

## addBox()

```js
addBox(parent, material, [w, h, d], [x, y, z], radius = 0.004, rotation = null);
```

Adds a rounded box mesh to `parent`. Learn: [scene graph](learn.html#scene-graph).

## makeSpringGeometry()

```js
makeSpringGeometry(height = 0.034, radius = 0.0082, turns = 4.5);
```

Returns a helical valve-spring geometry. Learn: [kit](learn.html#kit).

## makeHose()

```js
makeHose(points, radius = 0.012, material);
```

Returns a rubber hose mesh along a curve. Learn: [kit](learn.html#kit).

## setShadows()

```js
setShadows(object, cast = true, receive = true);
```

Sets shadow flags on an object and its descendants. Learn: [scene graph](learn.html#scene-graph).

## disposeObject()

```js
disposeObject(root);
```

Frees geometries and non-shared textures below `root`. Learn: [kit](learn.html#kit).
