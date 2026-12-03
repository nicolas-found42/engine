# Visual identification notes — Twin Cam 88 (for procedural geometry)

Built from inspected local screenshots (see `screenshots.md`) plus the 1998 Cycle World launch article. These are *visual* rules for the Three.js model, not measured engineering drawings.

## Instant recognition checklist

1. **Finned heads and cylinders.** Two bank axes 45° apart in the fore-aft plane; barrels carry ~12–15 thin, closely spaced horizontal fins; heads carry ~10–12 thicker fins; fin edges are machined/bright, fin gaps dark. Air-cooled — **no radiator, no water jacket**. Cycle World 1998: "enlarged cylinder and head finning" and "meatily finned cylinders and heads fill up the frames more thoroughly". Cylinders are iron-lined aluminium with "Spinolock" ribbing tying liner to casting (magazine.cycleworld.com 1998).
2. **Rocker boxes.** Two-piece covers per head (upper + lower) with the angled split lines introduced on the 1998 redesign. Top covers are elongated rounded rectangles with ribs/louvres and perimeter bolt heads; gloss black or polished chrome depending on trim; chrome acorn nuts common. Seen clearly on shot-05 (gloss black), shot-02/shot-15/shot-16 (chrome).
3. **Pushrod tubes.** **Four** external tubes, two per cylinder, running from the lifter/cam area up to the rocker boxes roughly parallel to each bank axis. Chrome or black with polished collars; black rubber accordion boots where they meet the rocker boxes. Stock 1999–2006 tubes are non-adjustable (hydraulic self-adjusting lifters); threaded adjuster collars in shots 11/13/16 are aftermarket. **Two valves per cylinder** — exactly one intake and one exhaust pushrod each.
4. **Intake in the V.** Either a Keihin CV carburettor (early, carb model codes) or an EFI throttle body; hidden in most bike photos by a big oval/round chrome air-cleaner with a domed centre held by one screw. Badges are the best model identifier: "TWIN CAM 88", "TWIN CAM 88 / SUPER GLIDE", "SEQUENTIAL PORT INJECTION / DYNA SUPER GLIDE (CUSTOM)", 96/103 on later engines. On the bare museum engine (shot-05/06) the air cleaner is removed and the throttle body bore with its butterfly plate is exposed.
5. **Exhaust.** Two headers exit the **outer** side of each head (not the V) and sweep forward/down/rearward. Stock: chrome with heat shields, often 2-into-1 or dual with a crossover/balance pipe. Custom: wrapped grey fibreglass (shot-10/20) or heat-blued chrome (shot-13). Keep the port axis roughly normal to the outer head face.
6. **Cam cover / cases.** Defining right-side feature: a large circular/oval cam cover with a ring of perimeter bolts and a circular medallion or Bar & Shield badge; it hides the two cams, cam support plate and timing chains. Crankcase is rounded cast aluminium with bolt bosses, cast ribs and gasket seams. Left side instead has the primary chaincase/derby cover (five bolts) and ribbed transmission cover. Oil filter is a black cylinder protruding on the front/right (shot-05). Flywheel mass is large — this is a big, slow-revving twin, not a compact high-rev engine.
7. **Small details worth geometry:** 12 mm spark plugs in the heads; dual coils (no wasted spark); finned sump/oil pan with mounting ears; braided hose/cable runs; bracket/sensor details only on one side; asymmetric front vs rear runner routing.

## Colours / materials palette observed

- **Natural/satin cast aluminium:** shot-02, shot-09, shot-11, shot-15, shot-16 — silver-grey castings, machined fin edges, visible casting texture.
- **Black / dark graphite wrinkle paint:** shot-04, shot-05, shot-06, shot-10, shot-20/21 — heads, barrels and cases dark; fin shadows deep.
- **Chrome / mirror polish:** rocker boxes, pushrod tubes, air-cleaner covers, cam-cover rings, exhaust, fasteners. Needs metalness ≈1, low roughness, environment reflections — the screenshots show sharp reflections of buildings, sky and the photographer.
- **Gloss black enamel:** later rocker covers, oil filter, some pushrod tubes (shot-01/05/06).
- **Rubber / fabric:** pushrod boots, grips, footpegs, grey exhaust wrap (rough, fibrous).
- **Aftermarket accents:** S&S/JIMS badges, red-anodized fittings, heat bluing (blue/gold/purple) near headers.

## Modelling proportions from the cleanest view (shot-05, 1280×853)

Right-side near-orthographic museum engine, no air cleaner or exhaust:
- engine bounding box ≈ x 315–1010, y 45–775 px
- cam-cover centre ≈ (640, 560), radius ≈ 90–95 px
- throttle-body centre ≈ (650, 190), bore radius ≈ 55 px
- head tops ≈ (450, 110) rear and (830, 110) front; head bases ≈ (540, 420) and (740, 420)
- oil-filter centre ≈ (835, 515), radius ≈ 50–55 px
- bottom mounting foot ≈ x 560–700, y 700–775

Use as *relative* placement only (no absolute millimetres; see refs.md gaps). Keep the two banks mirrored in shape but the assembly asymmetric: filter front/right, intake runner routing, exhaust stubs pointing outward in opposite directions, one-sided brackets.

## Gaps / what the photos cannot tell us

- **Crank internals:** no photo of the single pin, knife-and-fork rods, flywheels or roller bearings. Mechanism must follow the text sources in refs.md, not visual inference.
- **Cam chest:** no cutaway of the two cams, silent chains, sprockets or tensioner shoes; only the cover is visible externally.
- **Head internals:** no view of the actual 2-valve layout, valve seat, "bathtub" chamber, springs or rocker arms (all enclosed).
- **Bottom end:** no isolated oil pan or rear/bellhousing view of a Twin Cam 88.
- **Badge variability:** many photos are 96/103 or custom overrides; only shots 02/03/04/07/09/15/16/20 carry explicit 88 evidence. Do not copy later-model blacked-out parts into an 88 without labelling the choice.
- **Exact dimensions:** photos were taken at unknown focal length/perspective; the pixel landmarks above are not a dimensional drawing.

## Decision (kept here for quick reference)

Build a **realistic procedural 1999–2006 Twin Cam 88 (88A)**, single shared crank pin with knife-and-fork rods in two axial lanes, 50.8 mm throw, 194.74 mm rod c-c, 45° banks, two half-speed cams (0.473 in / 12 mm lift), four pushrods/rockers/valves, firing every 315°/405°, redline 5,500 rpm. Match the repo's existing engine contract and QA (scene-graph `mechanismCheck`, exploded/cutaway registry, shared PBR materials, no external model assets). See refs.md for sources, confidence and the exact kinematic recipe.
