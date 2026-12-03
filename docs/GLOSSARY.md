# Glossary

Use these terms with exactly these meanings and this casing.

- **Test Cell 07** — the workshop scene and dynamometer cradle that holds an engine.
- **engine module** — a folder under `src/engines/<id>/` that exports `meta` and `create()`.
- **meta** — the object an engine module exports to describe its menu card, HUD and limits.
- **create()** — the factory an engine module exports; it builds the engine into a Three.js scene.
- **crank train** — pistons, connecting rods and crankshaft as one moving assembly.
- **firing order** — the sequence of power strokes over a 720-degree four-stroke cycle.
- **scene graph** — the Three.js object tree whose world matrices are the source of truth for motion.
- **kit** — the shared PBR material, geometry and part-registry helpers in `src/kit/`.
- **part registry** — the map of clickable parts that also owns cutaway and exploded-view state.
- **cutaway** — a view that ghosts exterior shell materials to 0.115 opacity.
- **exploded view** — a view that offsets registered parts along their stored vectors.
- **simulation clock** — the smoothed RPM integrator and its frozen-time QA mode.
- **mechanism check** — a measurement of live mesh world transforms over a full cycle.
- **visual baseline** — a frozen-time, fixed-angle screenshot used for pixel comparison.
- **mode** — a distinct way to use the project: the browser app or an embedded engine module.
- **entry** — the Reference heading for one public export; its anchor is the export name.
- **concept** — an idea a reader must hold to use the project; its home is a heading in Learn.
