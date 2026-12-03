# Twin Cam 88 — authoritative specs for procedural Three.js model

Scope: Harley-Davidson **Twin Cam 88 / 88A** (1999–2006), the non-counterbalanced Touring/Dyna engine. The counterbalanced **88B** (Softail, 2000–2006) shares bore, stroke, rod and valve-train architecture but adds twin chain-driven balance shafts. Do not mix in 96/103/110 geometry.

Retrieval route (as briefed): **TinyFish MCP `search` / `fetch_content` first** for all spec discovery and page reading; `web_extract` used once as authorized fallback where TinyFish extraction returned only a page header (FASTTUNES rod-length table). Commons media enumerated/downloaded directly via public Commons API + Python/urllib (images only). No GUI browser, no `npm run dev`, no repo writes.

Confidence key: **H** = first-party/primary or multiple independent sources agree; **M** = reputable secondary, single source; **L** = forum/aftermarket/inferred; **U** = unverified, do not present as fact.

## Core geometry

| Parameter | Value | Confidence | Source / note |
|---|---|---|---|
| Configuration | 45° air-cooled OHV V-twin, 2 valves/cyl, pushrods, hydraulic lifters | H | https://en.wikipedia.org/wiki/Harley-Davidson_Twin_Cam_engine ; https://www.harley-davidson.com/us/en/content/expert-advice/history-harley-davidson-engine-types.html ; https://motogallery.com/blogs/harley-davidson-resource-guide/1999-harley-davidson-twin-cam-touring |
| Bank angle | 45° included; cylinders at ±22.5° from vertical in the fore-aft plane | H | Wikipedia (above); Cycle World 1998 quote "45-degree, air-cooled V-Twin" https://magazine.cycleworld.com/article/1998/8/1/twin-cam-88 |
| Bore | 3.75 in = 95.25 mm (often rounded 95.3 mm) | H | https://craigtouchton.com/harley-davidson/engines/twin-cam.html ; https://specs.motorcycles/1998-2006-harley-davidson-touring-twin-cam-88-flhrci-road-king-classic ; https://www.fasttunes.com/harley-crankshaft-guide |
| Stroke | 4.00 in = 101.6 mm | H | same |
| Displacement, nominal | 88 cu in / 1,449–1,450 cc | H | Wikipedia; Harley-Davidson history page |
| Displacement, computed | π/4 × 95.25² × 101.6 = **723.96 cc/cyl**, **1,447.9 cc / 88.36 cu in** total. Sources quoting 1,450 cc are rounding 95.3 mm bore. | H (computed) | arithmetic from the H bore/stroke above; cross-check https://www.fasttunes.com/harley-crankshaft-guide ("88.4 / 1,448") |
| Connecting rod c-c | **7.667 in = 194.74 mm**; rod ratio L/stroke = 1.92 | M | https://www.fasttunes.com/harley-crankshaft-guide (explicit table + "Rod length is center to center"); cross-check M aftermarket rod listing https://shop.motorcyclestorehouse.com/product/912998 |
| Crank pin arrangement | **One common crank pin**, both rods on it in a **knife-and-fork** pair, sandwiched between two flywheels; rods on roller bearings; crank is pressed together | H | https://en.wikipedia.org/wiki/Harley-Davidson_Twin_Cam_engine ; https://www.fasttunes.com/harley-crankshaft-guide ("Both rods ride on that pin on roller bearings"); cycleworld 1998 ("Knife-and-fork connecting rods ... would stay") |
| Crank throw | 2.00 in = 50.8 mm (half of 4.00 in stroke); a single throw, no split pin, no 360°/270° offsets | H (derived) | stroke/2 from H stroke above |
| Compression ratio | 8.9:1 claimed (forum says ~9:1) | H (claimed) / L (forum) | https://craigtouchton.com/harley-davidson/engines/twin-cam.html ; https://harley-davidsonforums.com/threads/twin-cam-engine-specs.49599 |
| Claimed output | 67 hp @ 5,200 rpm, 86 lb-ft @ 3,500 rpm (2001 Dyna); contemporary road test >65 hp @ 5,000, 79.9 lb-ft @ 3,500 | M | craigtouchton; http://baggersmag.com/tech/0205hrb_hot_head |
| Redline | **5,500 rpm** ("3500-rpm torque peak to the 5500-rpm redline") | M | https://magazine.cycleworld.com/article/1998/8/1/twin-cam-88 ; forum recall of stock limiter ≈5,500 (L) https://reddit.com/r/Harley/comments/1eih3qr/88_twin_cams |

## Firing order / intervals

| Parameter | Value | Confidence | Source / note |
|---|---|---|---|
| Cylinder convention | Rear cylinder is traditionally No. 1 (convention; **U** which cylinder a given ECU calls #1 — not needed for the model) | U | — |
| Firing order | Only two cylinders: rear/front alternate continuously. No multi-cylinder order to encode. | H (derived) | 2-cylinder 4-stroke |
| Firing intervals | Alternating **315° / 405°** crank rotation (360 − 45 and 360 + 45); this is *the* Harley 45° single-pin "potato" cadence | H | https://ridermagazine.com/motorhead-memo-v-twin-vibe-angles/ ("Harley's 45-degree V-Twins ... 315 degrees and 405 degrees", plus formula `360 − V` / `360 + V`); https://en.wikipedia.org/wiki/Big-bang_firing_order (table row: 45° V-twin, 360° crank → 315-405, "Most Harley-Davidson models") |
| Phase / which interval first | With a single pin the two crank-axis TDCs are 45° apart; if rear fires first, rear→front = 405° and front→rear = 315° (derived from 45° bank + 720° cycle). Which cylinder fires first is a calibration/convention detail, **U** from primary evidence. | M/H intervals, U phase assignment | derived from the H bank angle + H crank arrangement; do not claim a factory statement |

## Valve train

| Parameter | Value | Confidence | Source / note |
|---|---|---|---|
| Layout | Pushrod OHV, **2 valves per cylinder** (1 intake + 1 exhaust), rocker boxes on heads, hydraulic self-adjusting lifters in cam chest; "bathtub" combustion chamber | H | Wikipedia; https://motogallery.com/blogs/harley-davidson-resource-guide/1999-harley-davidson-twin-cam-touring ; https://craigtouchton.com/harley-davidson/engines/twin-cam.html |
| Camshafts | **Two cams**, one behind each cylinder, directly under its pushrods, **2 lobes each**; cams at half crank speed (4-stroke; half-speed is standard inference, **M**) | H layout / M half-speed | Wikipedia ("One per cylinder, each with 2 lobes"); craigtouchton; https://www.hdforums.com/articles/harley-davidson-twin-cam-8888b-engine-overview-and-specs/ |
| Cam drive | **Silent chain**: primary chain crank→rear cam, secondary chain rear→front cam, inside cam chest with spring-loaded tensioner shoes (known 1999–2006 wear/failure item); aftermarket gear drives exist | H | https://magazine.cycleworld.com/article/1998/8/1/twin-cam-88 ("A single camchain would drive from the crank to the rear cam, while another chain would drive from that cam to the second"); Wikipedia; craigtouchton |
| Ignition | Dual coils, no wasted spark, 12 mm plugs (Evo: single coil, wasted spark, 14 mm) | H | Wikipedia; hdforums |
| Intake | 1999–2006: constant-velocity carburettor **or** early EFI depending on model code (I suffix = injected); 40 mm carb cited for early Twin Cam 88 | M | https://motogallery.com/blogs/harley-davidson-resource-guide/1999-harley-davidson-twin-cam-touring ; https://motor1.com/news/97775/harley-davidson-big-twin-history |
| Stock valve lift | **0.473 in = 12.0 mm**, intake = exhaust | M | http://nightrider.com/biketech/hdcam_twincam_bydur_ql_old.htm (stock HD carb "A" and injected "B" rows); https://harley-davidsonforums.com/threads/twin-cam-engine-specs.49599 |
| Stock cam timing (Nightrider table) | Carb A: intake opens 38° BTDC / closes 36° ABDC, exhaust 4° BBDC / 216° duration shown ... duration column 216 int / 220 exh advertised(?), lobe centres 110/106, LSA 108.0; injected B: 34/36, 4/..., 216/220, LC 106/106, LSA 106.0, lift @TDC 0.072 carb / 0.087 EFI. **Basis of duration figures unverified (advertised vs .050)** | M / U basis | Nightrider URL above; forum corroboration of 0.473 and the carb/EFI split |
| Stock valve head diameter | **Intake ≈ 1.84–1.86 in (46.7–47.2 mm); exhaust ≈ 1.565–1.60 in (39.75–40.6 mm)**. KPMI stock-replacement valve kit: intake 46.74 mm/1.840", exhaust 39.75 mm/1.565"; period Hot Rod Bikes: "1.86-inch intake ... 1.60-inch exhaust". Treat as ±0.02 in, not a factory drawing. | M (two independent sources, one aftermarket) | https://shop.kpmi.us/products/valve-kit-black-diamond-stainless-std-in-ex-hd-twin-cam-88-1999-2004 ; http://baggersmag.com/tech/0205hrb_hot_head |
| Valve stem | 5/16 in (7.9 mm) 1999–2004; 7 mm stems + beehive springs from 2005 | L (forum) + M (KPMI 7.9 mm) | https://harley-davidsonforums.com/threads/twin-cam-engine-specs.49599 ; KPMI URL above |
| Cylinder head / rocker geometry | Cast-aluminium heads with deep horizontal fins; separate bolted upper/lower rocker boxes with angled split lines (two-piece covers, new for 1998); two-pushrod tubes per cylinder, chrome or black | H (design change) | https://magazine.cycleworld.com/article/1998/8/1/twin-cam-88 ; shot-02, shot-05, shot-06 (screenshots.md) |

## Physical size / mass

| Parameter | Value | Confidence | Source / note |
|---|---|---|---|
| Overall engine-only L × W × H | **U — no authoritative engine-only envelope obtained.** Visual blockout from the near-orthographic museum right-side view (shot-05, 1280×853 crop): engine ≈ x 315–1010 px, y 45–775 px; cam-cover radius ≈ 90–95 px; throttle-body centre ≈ (650,190); head tops ≈ (450,110) and (830,110); head bases ≈ (540,420) and (740,420). Use these only as relative proportions. | U | shot-05 in screenshots.md |
| Dry engine mass | **U — not found in an authoritative source.** One AI-generated encyclopedia gives 129–165 lb (long block, no ancillaries) and +14–20 lb for 88B; treat as an uncorroborated estimate, not a spec. Bike-level dry weights (e.g. 731 lb Road Glide, 628.6 lb Softail Standard) are whole motorcycles, not engines. | U | https://grokipedia.com/page/Harley-Davidson_Twin_Cam_engine ; https://specs.motorcycles/1999-2006-harley-davidson-touring-twin-cam-88-fltr-road-glide ; https://motorcyclespecifications.com/harley-davidson-fxst-softail-standard-1999-00-specs |
| Cylinder bore spacing / deck height / piston compression height | **U** — not obtained; model from bore + fin proportions rather than claiming a number. | U | — |

## Decision: realistic procedural V-twin at the existing engines' fidelity

**Recommendation: build the 1999–2006 Twin Cam 88 (88A, carb or early EFI — pick one and label it) as a fully procedural fifth engine, matching the current V8 / inline-4 / rotary approach: real slider-crank kinematics, live scene-graph mechanism checks, per-part exploded/cutaway registry, shared PBR material library, and ~1–1.5k draw-call budget.** Do not fake the motion with keyframes.

Why it fits the existing bar: README/README technical notes define the contract (`meta`, `create()` returning `crankAngle`, `update(dt, rpm)`, `mechanismCheck`, `measureFiringOrder`, etc.) and `qa:mechanism` verifies rods stay on pins and cams turn at crank/2 by reading world matrices. The Twin Cam's two cams, 4 pushrods, 4 rocker arms and 4 valves give a richer but still tractable mechanism than the V8's 8-cylinder train.

### Keeping both rods attached with the shared crank pin (the important bit)

Real architecture: **one pin, two rods, knife-and-fork**. A forked (big-end split into two side cheeks) rod and a blade rod between them both run on the same roller-bearing pin at crank radius **50.8 mm**. Do **not** invent two phase-shifted pins: that would give a different firing cadence and break the known 315/405 pattern.

Concrete Three.js implementation:

1. Crank group rotates about its shaft axis. Put one pin mesh at radius `r = stroke/2 = 50.8 mm` (scene units consistent with the rest of the engine). The pin is a cylinder along the crank axis, long enough to span both rod big ends.
2. Give the two rods **axial lane offsets along the crank axis** (the "fork"): e.g. front/blade rod at `x = 0`, rear/fork rod big end as two cheek meshes at `x = ±w`, with a tiny clearance gap. In the simplest visually honest version, model each rod as a single mesh with a small lateral offset (`x = -8 mm` front, `x = +8 mm` rear) — they share the same pin *centre*, just different rollers on its length. This is exactly the physical trick: same crank angle, different axial lane, no interpenetration.
3. For each cylinder `i`, its cylinder axis is a fixed direction `u_i` at `±22.5°` from vertical. Each frame, take the **same** pin position `P` (only its x-lane changes), and solve the slider-crank: project `P` onto the cylinder axis to get the wrist-pin coordinate `s_i`, then fix the rod length `L = 194.74 mm` by solving `|P - (A_i + s_i·u_i)| = L`, where `A_i` is the cylinder-axis origin. Use the existing V8 `solveRod`/slider-crank pattern; keep the rod endpoints as actual child meshes so `mechanismCheck` measures real world matrices.
4. Piston pin height is implicit in `s_i` (no need for a factory compression-height number). Both pistons reach TDC at crank angles 45° apart purely from the shared pin and the 45° bank — this is the correct, self-consistent result; don't add an artificial phase offset.
5. Firing events: schedule the two combustion events at alternating **315° / 405°** with a 720° cycle (rear-first convention gives rear→front 405, front→rear 315), and drive valve lift from a half-speed cam per cylinder with the 0.473 in (12 mm) peak lift and the 1999–2006 pushrod-EVO/PO valve timing. Dual coils, no wasted spark.
6. Visual layers: finned barrels/heads (≈12–15 thin barrel fins, ≈10–12 thicker head fins), two-piece ribbed rocker boxes with chrome/black variants, four external pushrod tubes with rubber boots, oval/round air-cleaner in the V (carb or SPI), outward-sweeping headers, round cam cover with perimeter bolts and medallion, oil filter on the front/right, finned sump, ~60% counterweighting visible on the flywheels in cutaway. Keep the cam-chain tensioners visible in cutaway — they are the defining Twin Cam detail.
7. If a split-pin look is desired for an aftermarket "twingle" variant, that is a *different* engine (XR-750 style) and must be labelled as such; do not use it for the Twin Cam 88.

## Gaps left open

- Factory service-manual pages for valves/rods were not accessible as citable text (H-D SIP pages fetched were parts catalogues; the 1999–05 Dyna service manual PDF was located but not parsed). Rod length therefore rests on FASTTUNES + an aftermarket rod listing, not on a factory drawing.
- No engine-only dimensions or mass from a first-party source; no bore spacing, deck height or compression height.
- No cutaway photo of the Twin Cam knife-and-fork rods or the twin cam chest; the mechanism description comes from text sources only.
- Valve diameters come from aftermarket stock-replacement parts and a period magazine, not Harley drawing callouts; duration basis (advertised vs .050) unverified.
- Exactly which cylinder the factory ECU calls #1, and whether the 88A's stock rev limiter is 5,500 or ~5,600 rpm, is not settled by the sources read.
