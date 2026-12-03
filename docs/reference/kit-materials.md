# Kit materials

PBR factories and procedural textures shared by all engines. Learn: [kit](learn.html#kit).

## makeLabelTexture()

```js
makeLabelTexture(lines, options = {});
```

Returns a canvas texture that renders `lines` as an engine label. Learn: [kit](learn.html#kit).

## makeGrimeTexture()

```js
makeGrimeTexture(seed = 3, size = 256);
```

Returns a deterministic grime texture for cast surfaces. Learn: [kit](learn.html#kit).

## Materials

```js
new Materials();
```

Owns the shared roughness, normal and label textures and creates per-part materials. Dark colours drop normal maps because they would render black. Learn: [kit](learn.html#kit).

### standard()

```js
materials.standard(color, options = {});
```

Returns a `MeshStandardMaterial`. Accepted options are `roughness`, `metalness`, `roughnessMap`, `normalMap`, `normalScale`, `map`, `envMapIntensity`, `side`, `emissive`, `emissiveIntensity`, `transparent`, `opacity` and `depthWrite`.

### castIron()

```js
materials.castIron(color = 0x3b3d3c);
```

Returns satin cast-iron material with the shared cast roughness map.

### castAluminum()

```js
materials.castAluminum(color = 0xa7a9a4);
```

Returns cast aluminium with moderate metalness and roughness variation.

### machinedAluminum()

```js
materials.machinedAluminum(color = 0xc9c9c3);
```

Returns brushed, highly metallic aluminium for machined faces.

### forgedSteel()

```js
materials.forgedSteel(color = 0x8f9499);
```

Returns polished steel for crankshafts, rods and fasteners.

### darkSteel()

```js
materials.darkSteel(color = 0x4e5357);
```

Returns dark steel with a softened normal response.

### chrome()

```js
materials.chrome(color = 0xe9e8e2);
```

Returns a low-roughness mirror finish.

### stainless()

```js
materials.stainless(color = 0xb8b3a8, heat = false);
```

Returns stainless steel; `heat` changes the roughness for exhaust parts.

### paint()

```js
materials.paint(color, options = {});
```

Returns a `MeshPhysicalMaterial` with clearcoat for painted covers.

### wrinkle()

```js
materials.wrinkle(color = 0x17191a);
```

Returns a black wrinkle-finish material for covers and brackets.

### rubber()

```js
materials.rubber(color = 0x111214);
```

Returns matte rubber with the shared rubber normal map.

### silicone()

```js
materials.silicone(color = 0xb84a20);
```

Returns a matte orange silicone material for hoses and gaskets.

### plastic()

```js
materials.plastic(color, roughness = 0.5);
```

Returns low-metalness plastic for intake chambers and covers.

### glass()

```js
materials.glass(color = 0x93b6be);
```

Returns transparent physical glass.

### liner()

```js
materials.liner();
```

Returns a translucent cylinder-liner material for cutaway views.

### emissive()

```js
materials.emissive(color, intensity = 2);
```

Returns an untonemapped emissive material for markers.

### hazardMaterial()

```js
materials.hazardMaterial();
```

Returns the workshop hazard-stripe material.

### screenshot()

```js
materials.screenshot();
```

Returns the dark material used for UI screens in the workshop.

## makeSurfaceHeight()

```js
makeSurfaceHeight({ seed: 1, size: 512, base: 145, blobs: 220, grit: 2000, streak: 0 });
```

Generates a height field used to build the normal maps. Learn: [kit](learn.html#kit).

## heightToNormal()

```js
heightToNormal(heightCanvas, strength = 2.2);
```

Converts a height field into a normal-map texture. Learn: [kit](learn.html#kit).

## mulberry32()

```js
mulberry32(seed);
```

Returns a deterministic pseudo-random generator. Learn: [kit](learn.html#kit).
