# Wright R-1820 Cyclone 9 — authoritative reference specs (research leaf)

Skill read: `/Users/nicolas/Documents/github/skills/skills/research/SKILL.md` (canonical, loaded first). Evidence boundary: public URLs only; read-only on `/Users/nicolas/Documents/github/engine`; outputs only in `/Users/nicolas/.hermes/cache/scratch/engine-research/radial9/`.
Route used: TinyFish MCP `search` + `fetch_content` first for all discovery/page reading; `web_search`/`web_extract` were authorized as fallback but were **not needed**. Image bytes fetched headlessly with `curl`; no GUI browser, no `npm run dev`.

## Verified specifications

| Item | Value | Primary source (exact URL) | Confidence / note |
|---|---|---|---|
| Configuration | 9-cylinder, single-row, air-cooled radial; four-stroke | https://en.wikipedia.org/wiki/Wright_R-1820_Cyclone ; https://avpreservation.si.edu/object/nasm_A19490007000 | High |
| Bore | 6.125 in = 155.6 mm | https://en.wikipedia.org/wiki/Wright_R-1820_Cyclone ; https://aviation-history.com/engines/cyclone1820.htm ; https://airandspace.si.edu/collection-objects/wright-cyclone-r-1820-97-studebaker-radial-9-engine/nasm_A19660459000 | High. NASM rounds to 156 mm. |
| Stroke | 6.875 in = 174.6 mm | same three as bore | High. NASM rounds to 174 mm. |
| Displacement | 1,823 in³ = 29.87 L | same three as bore | High. Check: 9·(π/4)·0.1556²·0.1746 = 0.02989 m³. |
| Crank radius | stroke/2 = 0.0873 m (3.4375 in) | derived from stroke above | High (arithmetic) |
| Cylinder angular pitch | 360/9 = 40° | https://aircraftsystemstech.com/reciprocating-engine-valve-operating-mechanism ; https://mechsimulator.com/tools/radial-engine?view=3d | High |
| Firing order | 1-3-5-7-9-2-4-6-8 (odds then evens), 720/9 = 80° between firings | https://aircraftsystemstech.com/reciprocating-engine-firing-order ; https://mechsimulator.com/tools/radial-engine?view=3d ; https://d34w7g4gy10iej.cloudfront.net/pubs/pdf_71724.pdf (9-cyl engine manual: "Ignition firing order 1-3-5-7-9-2-4-6-8") | High |
| Valves | 2 overhead valves per cylinder (1 intake + 1 sodium-cooled exhaust) = 18 total; two spark plugs per cylinder | https://en.wikipedia.org/wiki/Wright_R-1820_Cyclone ; https://enginehistory.org/Piston/Wright/WrightR-1820.pdf ; https://mechsimulator.com/tools/radial-engine?view=3d | High (2 valves); medium (plugs, one secondary source) |
| Valve train | Single-row radial: one cam ring with two tracks (intake/exhaust), 4 lobes typical on a 9-cyl ring, driven at 1/8 crank speed **opposite** crank rotation; tappets/rollers → hollow push rods in pushrod tubes → rocker arms under rocker covers; oil fed through hollow pushrods | https://aircraftsystemstech.com/reciprocating-engine-valve-operating-mechanism ; https://enginehistory.org/Piston/Wright/WrightR-1820.pdf ; https://mechsimulator.com/tools/radial-engine?view=3d | High for mechanism; medium for exact 4-lobe/1:8 choice (typical, variant-dependent) |
| Rods | One master rod on the single crankpin + 8 articulated (link) rods on knuckle pins; knuckle-pin centres do **not** coincide with crankpin centre and trace non-circular (approximately elliptical) paths; pin radii are deliberately non-uniform to reduce TDC/stroke variation | https://aircraftsystemstech.com/aircraft-reciprocating-engine-connecting-rods ; https://mechsimulator.com/tools/radial-engine?view=3d ; https://radialengine.co.uk/master-and-articulated-rods | High |
| Propeller reduction | Geared GR variants: reduction gearing between crankshaft and propeller gives lower prop rpm (NASM); R-1820-82 lists `Reduction Gear Ratio: 0.5625:1` (prop/crank ⇒ 1.778:1 reduction). Direct-drive counterparts existed; B-17 installations also cited as 3:2 in one secondary source — ratio is variant-dependent. | https://enginehistory.org/Piston/Wright/WrightR-1820.pdf ; https://avpreservation.si.edu/object/nasm_A19490007000 ; https://aviation-history.com/engines/cyclone1820.htm ; https://aerovintage.com/2024/07/17/superchargers-engines-and-the-b-17 | High that variants differ; medium for 0.5625 exact definition |
| Rated rpm (not a published "redline") | 2,200 rpm takeoff (GR-1820-G2); 2,500 rpm (R-1820-97); 2,800 rpm (R-1820-82/84 final series) | https://en.wikipedia.org/wiki/Wright_R-1820_Cyclone ; https://airandspace.si.edu/collection-objects/wright-cyclone-r-1820-97-studebaker-radial-9-engine/nasm_A19660459000 ; https://enginehistory.org/Piston/Wright/WrightR-1820.pdf | High; use 2,800 rpm as display max, label as rating not redline |
| Power | 1,000 hp @ 2,200 rpm (G2); 1,200 hp @ 2,500 rpm (-97); 1,525 hp @ 2,800 rpm (-82) | https://en.wikipedia.org/wiki/Wright_R-1820_Cyclone ; https://airandspace.si.edu/.../nasm_A19660459000 ; https://enginehistory.org/Piston/Wright/WrightR-1820.pdf | High |
| Overall length / diameter | 47.76 in (1,213 mm) / 54.25 in (1,378 mm), GR-1820-G2; other sources 43¼ in length, 54¼ in diameter | https://en.wikipedia.org/wiki/Wright_R-1820_Cyclone ; https://aviation-history.com/engines/cyclone1820.htm | Medium (variant-dependent) |
| Dry weight | 1,184 lb (537 kg) G2; 1,310 lb (595 kg) -97; 1,469 lb (666 kg) -82. NASM on-stand envelope 121.9 × 139.7 × 167.6 cm, 596.5 kg | https://en.wikipedia.org/wiki/Wright_R-1820_Cyclone ; https://airandspace.si.edu/.../nasm_A19660459000 ; https://enginehistory.org/Piston/Wright/WrightR-1820.pdf | High |
| Construction cues | Steel barrels with machined fins shrunk into aluminum heads; cast rocker housings; forged crankcase; magnesium nose case with multi-pinion planetary reduction gear and cam ring; pendulum torsional damper; ~2,800 in² cooling fin area on G series | https://enginehistory.org/Piston/Wright/WrightR-1820.pdf ; https://aviation-history.com/engines/cyclone1820.htm | High |

## Unverified / modelling choices (must be labelled as such in code comments)

- **Connecting-rod centre-to-centre length:** no authoritative R-1820 value was found in the reviewed sources (searches included `R-1820 master rod length`, rod ratio, Grabcad assembly, FAA-type docs). Suggested procedural values: master rod `Lm = 0.350 m` (13.78 in), giving `Lm/r = 4.01`, crank radius 0.0873 m; knuckle-pin radius `rk ≈ 0.050 m` (2 in); articulated rods `ℓi` derived from equal-TDC calibration below. These are **engineering estimates chosen to fit the 1.378 m outside diameter**, not published specifications.
- Fin count/pitch, rocker ratio, valve lift/duration/overlap, exact cam-lobe profile, exact knuckle-pin angular offsets and per-pin radii, paint scheme: not verified; treat as tunable visual parameters. Real engines deliberately vary knuckle-pin radii, so a symmetric `rk` is an approximation.
- Reduction ratio and rpm are variant-specific; a single model must choose a variant (recommend GR-1820-G2/-82 family with a direct-drive toggle).

## Decision

Build a **realistic procedural 9-cylinder single-row radial** matching the existing engines' fidelity (metres, pure kinematic functions, per-part meshes): `src/engines/radial9/config.js` (DIM, CYL, FIRE, gear), `kin.js` (pure functions, node-testable like `rotary/kin.js`), `Engine.js` (Three.js assembly), following the `v8`/`inline4` pattern. Include finned barrels + heads, rocker covers, paired pushrod tubes, cam ring, radial exhaust collector, magnesium-style nose case with reduction gear and splined prop shaft, rear accessory housing, master rod + 8 link rods, pistons, and animated valves. Do **not** approximate the articulated pistons with a simple slider-crank — use the formula below.

## Articulated-rod kinematics (the formula needed for rods to stay on their pins)

Work in the cylinder plane (2D, metres), crank axis at origin O. Cylinder *i* has fixed axis unit vector `u_i`; cylinder 1 is the master (`u_0`). Let crank angle `φ` (rad), crank radius `r = stroke/2`, master rod c-c `Lm`, knuckle-pin radius `rk_i`, fixed pin angle `δ_i` in the master-rod flange frame, and link rod c-c `ℓ_i`.

1. Crankpin: `C(φ) = r (cos φ, sin φ)`.
2. Master piston (exact slider-crank, outward root):
   `s0 = C·u0 + sqrt(Lm² − |C|² + (C·u0)²)`; `P0 = s0 u0`.
   With `α = φ − angle(u0)`: `s0 = r cos α + sqrt(Lm² − r² sin² α)`.
3. Master-rod unit vector from big end to small end: `e = (P0 − C)/Lm`; perpendicular in the crank's positive rotation sense: `t = perp(e)` (e.g. `t = (−e_y, e_x)` for CCW).
4. Knuckle pin for cylinder i (rigidly attached to the master-rod flange):
   `K_i(φ) = C + rk_i (e cos δ_i + t sin δ_i)`.
   Symmetric first approximation: `δ_i = angle(u_i) − angle(u0)`; real engines tune `rk_i`, `δ_i`.
5. Articulated piston (outward intersection of cylinder axis with circle radius `ℓ_i` about `K_i`):
   `s_i = K_i·u_i + sqrt(ℓ_i² − |K_i|² + (K_i·u_i)²)`; `P_i = s_i u_i`.
   Keep the radicand ≥ 0 for all φ; choose `ℓ_i > max_φ |K_i − (K_i·u_i)u_i|`.
6. Rod placement: big end at C (master) or `K_i` (link), small end at `P0` or `P_i`; orient each rod mesh along `(small − big)` and scale its c-c length. Piston crowns/pin bosses are offset along `u_i` from `P_i`.
7. Calibrate each link rod to the master's TDC height: at the crank angle where cylinder i is at TDC (`φ = angle(u_i)`), set target `sTDC = r + Lm` and
   `ℓ_i = | sTDC·u_i − K_i(φ) |`.
   This matches the published approach ("each link rod is cut to bring its piston to the master's TDC height") and leaves the real residual stroke/TDC spread (≈1–1.5 mm stroke difference and a few degrees TDC offset) instead of faking identical motion.

Supporting sources for the formula: https://radialengine.co.uk/master-and-articulated-rods (explicit `s = K·u + √(L² − |K|² + (K·u)²)` and `Ki = C + ri(e cos δi + t sin δi)`), https://makarovphysics.com/modules/radial-engine (`si = qi·ui + √(li² − (qi×ui)²)`), https://mechsimulator.com/tools/radial-engine?view=3d (R-1820 preset uses exact linkage, equal-TDC link rods), https://aircraftsystemstech.com/aircraft-reciprocating-engine-connecting-rods (knuckle pins not concentric with crankpin; elliptical paths; unequal pin radii).

Animation helpers:
- Cylinder angles `θ_i = (i−1)·40°` from cylinder 1 (top); crank TDC for cylinder i at `φ = θ_i`.
- Firing crank angles: `#1 0°, #3 80°, #5 160°, #7 240°, #9 320°, #2 400°, #4 480°, #6 560°, #8 640°` (mod 720); the complementary TDC at +360° is gas exchange.
- Cam ring: `camAngle = −φ/8` for the 4-lobe, 9-cylinder case (opposite rotation); drive pushrods/rockers from lobes, not from piston position.
- Propeller: `propAngle = φ · 0.5625` for GR/-82 geared variant; `propAngle = φ` for direct-drive toggle.

## Tools used / gaps

Tools: TinyFish MCP `search` (7 queries) and `fetch_content` (5 batches + 2 single-page passes); `curl` + `sips` for headless image download/conversion; `vision_analyze` on 14 saved PNGs; local `read_file` for repository context. No `web_search`/`web_extract` fallback, no GUI browser, no repo writes.

Gaps: no published R-1820 rod c-c / knuckle geometry / valve-lift numbers; no FAA TCDS page text retrieved (only a search snippet of a maintenance manual with firing order); Commons thumbnail host returned HTTP 400 and upload host HTTP 429 with `Retry-After: 600`, so only 4 of 16 Commons candidates were downloaded; the remaining 10 screenshots are Smithsonian IDs images from the NASM object gallery. One NASM image (shot-09) is visually ambiguous about cylinder count and is marked lower confidence.
