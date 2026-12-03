# Volkswagen 2.8 L 12V VR6 (AAA) — authoritative reference specs

Purpose: procedural Three.js model of a realistic narrow-angle VR6 at the fidelity of the repo's
existing V8 / inline-4 / Wankel engines. Route used: TinyFish MCP `search` then `fetch_content`
(pages listed below); web_search/web_extract was NOT needed. Wikimedia Commons API + curl/urllib
were used only to resolve and download the actual reference images in `screenshots.md`.

Confidence: **H** = multiple independent sources incl. reference/primary; **M** = one good source
or several secondary/enthusiast sources; **L** = single weak source / forum; **UNVERIFIED** = not
found or conflicting — label it as such in the model, do not present as fact.

## Core dimensions and mechanism

| Item | Value | Confidence | Exact source(s) |
|---|---|---|---|
| Engine code / family | AAA (2.8 L 12V); ABV = 2.9 L variant | H | https://en.wikipedia.org/wiki/VR6_engine ; https://rwcmotorsport.com/motors/vr6-12v.php |
| Bore | 81.0 mm (3.189 in) | H | https://en.wikipedia.org/wiki/VR6_engine ; https://mymotorlist.com/engines/volkswagen/ea360/aaa/ ; https://engine-build.com/charts/vr6-engine-specs |
| Stroke | 90.3 mm (3.555 in) | H | same as above; **conflict:** 90.0 mm quoted by https://vwvortex.com/threads/vr6-forum-faqs.736260 and mirrors — treat 90.3 as reference |
| Displacement | 2,792 cc (2.8 L / 170 cu in) | H | https://en.wikipedia.org/wiki/VR6_engine ; https://realenginesimulator.com/engines/vr6-2l8 ; https://rwcmotorsport.com/motors/vr6-12v.php |
| Crank radius (derived) | 45.15 mm | H (derived) | stroke/2 from the sources above |
| Connecting rod, centre-to-centre | 164 mm | M–H | https://rwcmotorsport.com/motors/vr6-12v.php ; https://realenginesimulator.com/engines/vr6-2l8 ; https://dynotech-performance.com/product/vr6-12v-engine-race-series-rods |
| Compression ratio | 10.0:1 | H | https://en.wikipedia.org/wiki/VR6_engine ; https://rwcmotorsport.com/motors/vr6-12v.php ; https://enginefinder.co.za/blog/volkswagen-vr6-engine-guide |
| Bank (included) angle | 15° for the 2.8/2.9 12V; 10.6° only for later 3.6 FSI | H | https://en.wikipedia.org/wiki/VR6_engine ; https://www.autozine.org/technical_school/engine/VW_VR6_W.html ; https://data.epo.org/publication-server/rest/v1.2/publication-dates/20000510/patents/EP0999356NWA2/document.html |
| Crankshaft | 6 **individual** rod journals (not three shared V6 pins), die-forged steel, 7 main bearings | H | https://www.autozine.org/technical_school/engine/VW_VR6_W.html ; https://en.wikipedia.org/wiki/VR6_engine ; https://rwcmotorsport.com/motors/vr6-12v.php |
| Rod-journal (crankpin) offset | 22° between the two banks' journals; gives even 120° firing | H | https://en.wikipedia.org/wiki/VR6_engine ; https://enginelabs.com/news/video-not-an-oxymoron-looking-at-the-vr6-inline-v6-engine ; https://jalopnik.com/volkswagens-vr6-engine-is-30-years-old-and-still-keepin-1848402145 |
| Desaxe / cylinder-axis offset | 12.5 mm; front bank offset one way, rear bank the other | M (reference + non-primary) | https://en.wikipedia.org/wiki/Desaxe ; https://en.wikipedia.org/wiki/VR6_engine ; corroborated in principle by https://data.epo.org/publication-server/rest/v1.2/publication-dates/20000510/patents/EP0999356NWA2/document.html |
| Firing order | **1-5-3-6-2-4**, 120° intervals | H | https://en.wikipedia.org/wiki/VR6_engine ; https://rwcmotorsport.com/motors/vr6-12v.php ; https://realenginesimulator.com/engines/vr6-2l8 |
| Firing TDC crank angles (0–720, derived from order) | 1=0°, 5=120°, 3=240°, 6=360°, 2=480°, 4=600° | H (derived) | from the firing-order sources above |
| Redline | ≈6,500 rpm | M | https://rwcmotorsport.com/motors/vr6-12v.php ; https://realenginesimulator.com/engines/vr6-2l8 (both quote ~6,500; no first-party VW sheet found) |
| Valve count / layout | 12 valves, 2 per cylinder (1 intake + 1 exhaust) | H | https://en.wikipedia.org/wiki/VR6_engine |
| Valvetrain type | SOHC **per bank** = two physical camshafts, one for each 3-cylinder bank, under one narrow head/cover; hydraulic lifters, no rockers on 12V | H | https://en.wikipedia.org/wiki/VR6_engine ; https://www.autozine.org/technical_school/engine/VW_VR6_W.html ; https://enginefinder.co.za/blog/volkswagen-vr6-engine-guide |
| **Conflict** — "single camshaft" | https://rwcmotorsport.com/motors/vr6-12v.php says "SOHC (single)" — contradicted by the three sources above; the cover on shot-02 even reads "VR6-DOHC". Resolve as **two cams, one per bank**; DOHC badge is 12V-era trim naming, not four cams | — | see above |
| Cam drive | **Timing chain, not belt**, on the transmission side. Two-stage: lower crank→intermediate shaft, upper intermediate shaft→both cam sprockets; cam sprockets 27 teeth (12V) | M–H | https://rwcmotorsport.com/motors/vr6-12v.php ; https://gruvenparts.com/12v-vr6-timing-chain-and-guides-replacement ; https://www.gruvenparts.com/12v-vr6-timing-chain-and-guides-replacement/?srsltid=AY6E9602faPUgscOuZtYzaVdJHA4pY48CDxxlVspYHA4zVjdHMuXwARd |
| Intake / exhaust valve head | 39.0 mm / 34.3 mm | H | https://en.wikipedia.org/wiki/VR6_engine ; https://rwcmotorsport.com/motors/vr6-12v.php |
| Valve lift | ≈10 mm both | M | https://rwcmotorsport.com/motors/vr6-12v.php (single source) |
| Main journal / rod journal diameter | 58.0 mm / 52.0 mm | L–M | https://rwcmotorsport.com/motors/vr6-12v.php (single source; no VW sheet found) |
| Piston pin diameter | 22 mm | M | https://rwcmotorsport.com/motors/vr6-12v.php |
| Piston crown | Tilted to match the narrow-V shared head; bank-specific pistons | M–H | https://en.wikipedia.org/wiki/VR6_engine ; https://rwcmotorsport.com/motors/vr6-12v.php |
| Block / head material | Cast-iron block, aluminium-alloy head, single shared head | M–H | https://rwcmotorsport.com/motors/vr6-12v.php ; https://mymotorlist.com/engines/volkswagen/ea360/aaa/ ; https://www.autozine.org/technical_school/engine/VW_VR6_W.html |
| Dry weight | 170 kg (bare engine) | L | https://mymotorlist.com/engines/volkswagen/ea360/aaa/ — single source, no first-party confirmation |
| Power / torque (AAA) | 128 kW / 174 PS @5,800 rpm; ~240–245 Nm @4,200 rpm | M–H | https://en.wikipedia.org/wiki/VR6_engine ; https://rwcmotorsport.com/motors/vr6-12v.php ; https://enginefinder.co.za/blog/volkswagen-vr6-engine-guide |
| Ignition | Early AAA/ABV distributor + plug leads; later AFP coil pack / wasted spark | M (variant-dependent) | https://motor-car.net/vw-engines/item/13797-vw-vr6-engine (Bosch distributor) vs https://rwcmotorsport.com/motors/vr6-12v.php (coil pack) |
| Overall engine L × W × H | **UNVERIFIED.** No authoritative engine-envelope figure found. Only a forum lists height 470 mm and lower length 335 mm: https://www.vwvortex.com/threads/vr6-engine-dimensions-can-anyone-take-some-measurements.7227476/ — forum only. Do NOT use car overall dimensions from auto-data/ultimatespecs as engine size. | UNVERIFIED | — |
| Bore pitch / axial stagger | **UNVERIFIED numerically.** Plan-view schematics show alternate-bank zig-zag at roughly half a bore pitch, but are not to scale: https://commons.wikimedia.org/wiki/File:Stand_VR6-motor.PNG ; https://commons.wikimedia.org/wiki/File:L_V_VR6_engines.svg | UNVERIFIED | — |
| Oil capacity / sump depth / mount positions / bellhousing bolt pattern | **UNVERIFIED** for visual modelling | UNVERIFIED | — |

## The exact offset/bank-angle trick for the slider-crank (flag for implementation)

Do **not** copy the V8's shared-crankpin + `rodZOffset` pattern unchanged. The V8 implementation in
this repo (`src/engines/v8/config.js`, `pistonKinematics()`) is the right *shape* of solver but the
VR6 differs in three independent ways:

1. **Six individual pins.** Base angular positions follow an inline-six: pairs (1,6), (2,5), (3,4)
   share a nominal throw angle (0°, 120°, 240° mod 360), but each pair is *split* so the two banks'
   journals differ by the quoted **22°**. Source: Wikipedia / EngineLabs / MotorcycleDaily
   (https://motorcycledaily.com/2012/03/the-new-horex-motorcycle-with-vr6-engine-a-technical-analysis).
   Wire the sign so firing TDCs land at 1=0, 5=120, 3=240, 6=360, 2=480, 4=600 in the 720° cycle.
2. **Bank tilt.** Each bank's bore axis is tilted ±7.5° about the crank axis (included angle 15°),
   with one single shared deck/head. `bankPoint()` in the V8 code can be reused with ±7.5° instead
   of ±45°; `bankRoot.rotation.z` becomes ±7.5°.
3. **Desaxe offset.** Each bank's bore axis is offset laterally from the crank axis by ±12.5 mm,
   opposite signs for the two banks. For an offset slider-crank with `r = 45.15 mm`,
   `L = 164 mm`, `e = 12.5 mm`, the TDC-shift is
   `asin`-class: δ = atan solution of `dy/dθ = 0`, numerically **3.426°**.

   **Derived check (not a quoted source value): 15° + 2 × 3.426° = 21.85° ≈ the published 22°.**
   That is the geometric reason for the split-pin offset: bank tilt + both desaxe TDC shifts.
   Use ±11° per bank as the working pin split; validate by checking firing intervals are exactly
   120° after the bank/desaxe transforms, and adjust the sign/assignment rather than the magnitude.

The axial zig-zag visible in plan view (alternating banks along the crank) is a *separate* packaging
stagger: give each bank three bore centres at a common pitch, offset the two rows by roughly half a
pitch along the crank axis, and keep the bores/narrow head visually interpenetrating. Its exact mm
value is UNVERIFIED — do not present it as 12.5 mm (that number is the lateral desaxe offset).

## Confidence summary / gaps

- Strong: bore, stroke, displacement, 15°, 12V SOHC-per-bank, firing order, 164 mm rod, 22° split, chain drive.
- Medium: redline ~6,500, weight 170 kg, cam sprocket tooth count, valve lift, journal diameters.
- Unverified: engine envelope L×W×H, bore pitch, exact axial stagger, mount locations, oil pan depth,
  first-party VW workshop-sheet confirmation of the 22° derivation, and any official statement that
  defines the direction/label of the 12.5 mm desaxe offset (Wikipedia Desaxe is the only source
  giving front/rear direction; the 22° match is this report's derivation, not a quoted claim).

## Files

- `refs.md` — this file
- `screenshots.md` — 15 downloaded reference shots with exact URLs and observed features
- `notes.md` — visual identification guide and modelling decision
- `sources.json`, `image_manifest.json`, `commons_images.json`, `fetch_*.json` — evidence ledger
- `images/shot-*.png` — actual downloaded reference images (inspected, not title-derived)
