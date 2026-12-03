# Kit part registry

Click targets, exploded offsets and cutaway shells. Learn: [part registry](learn.html#part-registry-and-interaction).

## PartRegistry

```js
new PartRegistry();
```

Holds the registered parts, the selected part, and animated explode and cutaway factors. Learn: [part registry](learn.html#part-registry-and-interaction).

### add()

```js
registry.add(id, options);
```

Registers a group with `name`, `subtitle`, `description`, `specs`, `group`, `explode`, `shellMaterials`, `anchor` and `category`.

### finalize()

```js
registry.finalize();
```

Collects each part's renderable materials, shell meshes and click anchor after the engine is built.

### update()

```js
registry.update(dt, elapsed);
```

Advances explode and cutaway with a frame-rate-independent curve and pulses the selected part.

### partForObject()

```js
registry.partForObject(object);
```

Walks up the scene graph from a picked mesh to its registered part.

### get()

```js
registry.get(id);
```

Returns a part by id, or `null`.

### setSelected()

```js
registry.setSelected(part);
```

Highlights one part with an emissive pulse and clears the previous selection.

### setExploded()

```js
registry.setExploded(flag);
```

Sets the exploded-view target.

### setCutaway()

```js
registry.setCutaway(flag);
```

Sets the cutaway target; exterior shells fade to 0.115 opacity.

### selectedAnchorWorld

```js
registry.selectedAnchorWorld;
```

Returns the selected part's anchor in world space, or `null`.
