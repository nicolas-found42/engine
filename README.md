# Engine Dynamometer — Test Cell 07

A self-contained, real-time Three.js / WebGL simulation of thirteen engines on an industrial
dynamometer cradle, selectable from a main menu:

| Key | Engine | Reference | Notes |
| --- | --- | --- | --- |
| `1` | 90° cross-plane V8, 4.4 L, DOHC 32V | Ford Coyote (visual) | 92 × 82 mm, firing order 1-8-7-2-6-5-4-3, 7,000 rpm |
| `2` | Inline-4, 2.0 L, DOHC i-VTEC | Honda K20A2 / Type R | 86 × 86 mm, 1-3-4-2, flat-plane crank, 8,600 rpm |
| `3` | Twin-rotor Wankel, 2 × 654 cc | Mazda 13B-MSP Renesis | R 105 mm, e 15 mm, 3:1 shaft/rotor, 9,000 rpm |
| `4` | Inline-6, 3.0 L, DOHC 24V | Toyota 2JZ-GTE (naturally aspirated hardware silhouette) | 86 × 86 mm, 1-5-3-6-2-4, 93 mm pitch, 6,800 rpm |
| `5` | 60° V6, 3.5 L, DOHC 24V | Toyota 2GR-FE | 94 × 83 mm, 1-2-3-4-5-6, split pins, chains, 6,500 rpm |
| `6` | 90° V10, 5.0 L, DOHC 40V | BMW S85 | 92 × 75.2 mm, 1-6-5-10-2-7-3-8-4-9, uneven 90°/54°, 8,250 rpm |
| `7` | 60° V12, 6.0 L, DOHC 48V | BMW N73 | 89 × 80 mm, 1-7-5-11-3-9-6-12-2-8-4-10, 6,500 rpm |
| `8` | Air-cooled flat-6, 3.6 L, SOHC 12V | Porsche 993 M64 | 100 × 76.4 mm, 1-6-2-4-3-5, 1.6× cooling fan, 6,700 rpm |
| `9` | Boxer flat-4, 2.5 L, DOHC 16V | Subaru EJ257 | 99.5 × 79 mm, 1-3-2-4, belt-driven cams, 6,700 rpm |
| `0` | VR6, 2.8 L, SOHC 12V | Volkswagen AAA | 81 × 90.3 mm, 1-5-3-6-2-4, 15° bank, 6,500 rpm |
| `Shift+1` | Inline-5, 2.5 L, DOHC 20V turbo | Audi 2.5 TFSI (DAZA) | 82.5 × 92.8 mm, 1-2-4-5-3, twin-scroll turbo, 7,000 rpm |
| `Shift+2` | 45° V-twin, 1.45 L, OHV 4V | Harley-Davidson Twin Cam 88 | 95.25 × 101.6 mm, 1-2, uneven 315°/405°, 5,500 rpm |
| `Shift+3` | Nine-cylinder radial, 29.9 L | Wright R-1820 Cyclone | 155.6 × 174.6 mm, 1-3-5-7-9-2-4-6-8, master/articulated rods, 2,500 rpm |

All geometry is generated procedurally in the source; no engine model, video, or image is
loaded. Sourced research notes, reference-photo captions and model decisions are in
`docs/research/` (`new-engines.md` indexes the ten additions); the downloaded reference images
are local-only and not redistributed with the project.

## Run locally

Requires Node.js 20.19+ or 22.12+ (Vite 7).

```bash
npm install
npm run dev
```

Open the URL printed by Vite (usually <http://localhost:5173>).

For a production build:

```bash
npm run build
npm run preview
```

The `main` branch is deployed automatically to GitHub Pages by
`.github/workflows/deploy.yml` (Vite is built with the `/<repo>/` base path). The live site is
<https://nicolas-found42.github.io/engine/>, and the documentation site is
<https://nicolas-found42.github.io/engine/docs/>.

## Documentation

- [Docs home](https://nicolas-found42.github.io/engine/docs/) — quick starts, Learn, Guides and Reference.
- [`docs/GLOSSARY.md`](docs/GLOSSARY.md) fixes the vocabulary used across the site.
- [`docs/research/new-engines.md`](docs/research/new-engines.md) indexes the sourced dimensions and remaining approximations for the ten added layouts.

The static site is generated from the Markdown sources by `npm run docs:build` and verified by `npm run docs:check` in CI. Both run before every Pages deployment.

## Controls

| Action | Control |
| --- | --- |
| Start / stop engine | **START ENGINE** button or `Space` |
| Engine speed (up to the engine's redline) | **ENGINE SPEED** slider |
| Cutaway / x-ray exterior shells | **CUTAWAY** or `C` |
| Exploded view | **EXPLODED** or `E` |
| Reassemble | **ASSEMBLE** or `A` |
| Slow motion | **SLOW-MO** or `S` |
| Orbit camera | Drag with the left mouse button |
| Zoom | Mouse wheel |
| Walk around the cell | **WALK** or `V`; then `WASD`, mouse look, `Shift` to sprint |
| Return to orbit | `V` or **ORBIT** |
| Reset camera | **RESET CAMERA** or `R` |
| Engine menu | **ENGINES** or `M`; `1`–`9` load engines 1–9, `0` loads 10, `Shift+1`–`Shift+3` load 11–13; `Esc` resumes |
| Inspect a component | Click it on the engine; close the inspector with `×` |
| Keyboard help | `?` or `H` |

`A`, `S`, `C`, and `E` remain movement controls while walking; the orbit shortcuts are
inactive in walk mode. `Escape` releases the pointer lock / closes help.

## Technical notes

- **Crank train:** eight pistons, eight rods, one cross-plane crankshaft, and four
  chain-driven camshafts (two per bank, turning at exactly half crank speed). Piston pin
  positions and rod endpoints are solved from the slider-crank geometry every frame, so
  the rods stay attached through the full stroke.
- **Four-stroke cycle:** valve lift is derived from each cylinder's 720° cycle and firing
  phase; intake and exhaust events overlap around TDC. The firing order is
  1-8-7-2-6-5-4-3.
- **Layout diversity:** the catalogue spans inline-4/5/6, 60° V6, 90° V8/V10, 60° V12, a 15°
  narrow-angle VR6, two boxer layouts, a 45° V-twin and a nine-cylinder radial. Each engine
  solves its own slider-crank (or master/articulated-rod, or eccentric-rotor) geometry every
  frame; the V6 uses splayed split pins, the VR6 a staggered-pin/desaxe layout, and the radial a
  master rod with eight articulated rods. Valve events follow each engine's real 720° firing
  order, including the V10's 90°/54° and the V-twin's 315°/405° uneven intervals.
- **Frame pacing:** engine speed is smoothed toward the dialled setpoint, and the crank
  integrator is clamped so a background tab or a slow frame cannot jump the mechanism.
- **Cutaway:** exterior shells fade to a 0.115-opacity ghost while the pistons, rods,
  crankshaft, cams, valves, springs, and accessory drive stay solid. Shell depth writes
  and shadow casting are disabled during the transition and restored on exit.
- **Exploded view:** major assemblies move along per-part vectors; the moving crank train
  stays mechanically connected. All offsets and shell opacities animate with a
  frame-rate-independent exponential curve.
- **Performance:** a directional key shadow plus one overhead spot shadow, instanced fasteners, shared PBR materials,
  capped pixel ratio, and no post-processing pass. Measured per frame including shadow passes
  at 1440×900 (`npm run qa:perf`): V8 ≈ 3.0k draw calls / 880k triangles, inline-4 ≈ 1.5k / 760k,
  rotary ≈ 1.4k / 600k. The ten additions range from ≈1.1k / 350k (V-twin) to ≈2.5k / 1.17M
  (V10), all inside the 4,200-call / 1.4M-triangle budget.

## Adding or changing an engine

Each engine is a folder in `src/engines/<id>/` whose `index.js` exports `meta` (menu card, HUD,
redline, torque curve, firing chips) and `create({ scene, materials, registry })`, which builds
the engine and returns `{ root, crankAngle, update(dt, rpm), eventIndex(), exhaustOutlets,
mechanismCheck(angleDeg), measureFiringOrder(), dispose() }`. Register it in
`src/engines/index.js`. `mechanismCheck` and `measureFiringOrder` must measure the live scene
graph (world matrices of the real meshes), not re-evaluate the formulas used to pose them.
Engines with uneven firing publish their expected gaps in `meta.firing.intervals`; the mechanism
suite compares the measured gaps against that table instead of assuming even intervals.
`docs/research/new-engines.md` indexes the sourced dimensions and remaining approximations for
the ten added layouts.

## Source layout

```
src/
  main.js              scene wiring, engine loading/unloading, simulation clock, picking, keyboard
  engines/
    index.js           engine registry (menu order)
    v8/ inline4/ rotary/ inline6/ v6/ v10/ v12/ flat6/ flat4/ vr6/ inline5/ vtwin/ radial9/
      one folder per engine (kinematics + geometry + contract adapter)
  kit/
    materials.js       PBR material library, procedural textures, labels
    geometry.js        rounded boxes, bevels, hoses, bolts, disposeObject
    parts.js           exploded / cutaway / inspection registry
  scene/
    Workshop.js        room, lighting, workbench, props, dust
    TestStand.js       fabricated dyno cradle, mounts, extraction (hoses follow engine outlets)
  controls/CameraRig.js  orbit and first-person walk camera
  ui/UI.js, menuArt.js   control bindings, telemetry, engine menu
qa/                    automated checks (see below)
```

## QA

`npm run qa` runs everything; each suite also runs alone. Chrome is found automatically
(`CHROME_PATH` overrides). Output goes to `qa/out/` (git-ignored).

| Command | What it does |
| --- | --- |
| `npm run qa:mechanism` | Per engine, measures the scene graph over a full cycle: rods on pins, cam = crank/2, firing order and intervals derived from piston/valve/apex state, rotor/epitrochoid/gear constraints, crank speed vs setpoint, exploded round-trip, cutaway restore. |
| `npm run qa:perf` | Draw calls and triangles **including shadow passes**, GPU-drained render time, texture/geometry leak test over repeated engine switches, against `qa/budgets.json` and the recorded baseline. |
| `npm run qa:visual` | 10 fixed camera views × 13 engines, frozen time and crank angle, compared with `qa/baselines/` via pixelmatch. `npm run qa:visual:update` rewrites baselines (look at them first: `node qa/sheet.mjs <engine>`). Contact sheet: `qa/out/visual/index.html`. Headless review captures: `node qa/capture.mjs <id> --out=<dir> --view=hero,front,...`. |
| `npm run qa:dogfood` | Drives the app like a user (menu, every shortcut, slider, picking, walk mode, deep links, rapid engine switches, small/phone layouts) for all 13 engines and writes `qa/out/dogfood/report.md` with screenshots. |

Notes: `?qa=1` freezes simulation time and exposes `window.__QA` for the harness. In headless
Chrome rAF is throttled, so frame rate is reported as informational only.
`renderer.info` must be read with `autoReset = false` to include shadow passes; with the default
three.js reports only the last pass (the old README figure of 330k triangles was the main pass only).
