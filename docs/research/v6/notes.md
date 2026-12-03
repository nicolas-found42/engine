# Visual ID guide — 2GR-FE for procedural Three.js modelling

Derived from the ten inspected images in `screenshots.md` plus Toyota's own 2GR-FE technical training document (https://www.rav4world.com/d1/attachments/pdf/2GR-FE.pdf). Shot numbers refer to `shot-NN-*.png` in this folder.

## Quick recognition checklist

1. **Narrow V6** — 60° banks, compact and wide rather than tall; cylinder rows staggered 36.6 mm (Toyota doc). Six bores at 105.5 mm pitch.
2. **Plenum in the valley, not on top of one bank** — one central black/dark plastic box with six separate curved runners sweeping down into the heads (shots 01, 02, 05, 06). On Toyota/Lexus passenger cars it is hidden under a broad **silver-grey six-rib appearance cover** reading "V6 DUAL VVT-i" (shots 03, 04) or Lexus "V6"/"L" (shots 09, 10); Lotus uses a matte-black "LOTUS" script cover instead (shot 05).
3. **Four camshafts, two per bank, under one long cover per bank** — the covers are ribbed cast aluminium on the bare/Lotus engine (shots 01, 02, 06), with black coil-on-plug connectors along the inner edge and a round black oil-filler cap. Under the dressed Toyota plenum cover they are mostly concealed.
4. **Chain drive, not a cambelt** — Toyota doc: crank → both intake cams via one primary roller chain (9.525 mm pitch), each exhaust cam driven by a short secondary chain off its intake cam; 3 tensioners, phasers on all four cams. The visible **belt** at the front is only the serpentine accessory belt (shots 02, 06, 08). **Correct the brief's "belt drive" assumption: model chains for cam timing and a separate serpentine belt for accessories.**
5. **Front accessory stack** (best seen in shots 02 and 06): large crank harmonic damper low-centre, grooved idler/tensioner pulleys above it, silver-case alternator and black A/C compressor, water pump and oil pump integrated into the cast timing cover. A single serpentine belt threads them. Toyota doc also notes an oil-filter housing integrated into the upper aluminium sump.
6. **Exhaust** — stainless tubular manifolds leave each bank low/outboard; on the Lotus bare engine the visible primary tubes merge into a 3-into-1 collector with strong gold/brown/purple heat tint and a stamped silver catalytic heat shield (shot 06). Production Toyotas integrate close-coupled catalysts into the manifold (Toyota doc).

## Colours and materials (PBR guidance)

- Block and heads: **bare as-cast / machined aluminium silver-grey**, sharp machined bore decks; thin dark iron liner rings at bore mouths. Crank and rods: dark forged steel, 5 balance weights, micro-grooved bearing surfaces.
- Cam covers: **ribbed silver cast aluminium** (bare/Lotus) or hidden beneath a metallic-silver plastic plenum cover (Toyota/Lexus). Bolts and oil cap black.
- Intake: **black/dark charcoal moulded plastic** runners and plenum; on dressed Toyota installations the plenum is masked by the light silver cover with red "DUAL VVT-i" or blue "LEXUS HYBRID DRIVE" lettering.
- Timing cover: cast aluminium with visible chain-tensioner pockets, oil-jet bosses and water-pump volute.
- Accessories: black rubber belt/pulleys, silver alternator case, black A/C compressor, silver coolant neck; red protective caps only appear on the Lotus display engine (shot 06), not a production feature.
- Exhaust: brushed/tarnish stainless with heat-discoloured headers; cats in stamped silver shields.
- Sump: cast aluminium upper pan + thin stamped steel lower pan (Toyota doc).
- Workshop scene: keep bay clutter (battery, strut towers, reservoirs, HV cables in shots 01/02/11) **out** of the engine mesh; it is installation-specific.

## Modelling implications (matching existing V8/I4 fidelity)

- Use the same contract: `meta`, `create`, `update(dt, rpm)`, `measureFiringOrder()`, `mechanismCheck(angleDeg)`, cutaway/exploded/inspection registry.
- Geometry scale: bore 94, stroke 83 (throw radius 41.5), rod c-c 147.5 (UNVERIFIED), bore pitch 105.5, bank offset 36.6, bank angle ±30° from vertical.
- Crank: 3 shared throws with **±60° splayed pin halves**, 4 mains, 5 counterweights; ensure each cylinder's piston/rod endpoints are solved from slider-crank geometry with the bank-axis offset, and that firing phases are 120° apart in order 1-2-3-4-5-6 (B1 1-3-5, B2 2-4-6). This is the main departure from the existing cross-plane V8 and inline-4 kinematics.
- Valvetrain: 4 cams turning exactly crank/2; 24 valves with roller followers and lash-adjuster pedestals; pentroof chambers with narrow included valve angle and central plugs. Valve heads 38.0/32.0 mm, peak lift 10.9/10.7 mm (secondary-sourced).
- Cam drive visual: model chain loops/tensioners rather than a toothed belt; add VVT phaser discs on all four cam noses. Serpentine belt is a separate front-plane detail.
- Optional dressing level: cutaway/bare engine by default (as existing engines), with a "dressed" shell set matching the six-rib silver "V6 DUAL VVT-i" cover from shots 03/04/09/10 for the exterior view.

## Gaps and cautions

- No authoritative **deck height** or **exact redline** found; no Toyota figure for **overall L×W×H** (one low-confidence secondary gives ~665 × 740 × 695 mm). Label these unverified in any UI copy.
- No Toyota primary text explicitly calls the 2GR-FE crankpins "split"; the ±60° splay is derived from V6 kinematics literature (Mosakowski 2014, https://combustion-engines.eu/pdf-116947-46153?filename=46153.pdf) and is consistent with 4 journals/5 balance weights. Treat as a well-founded modelling inference, not a quoted Toyota spec.
- Firing order 1-2-3-4-5-6 is corroborated by every source checked (Toyota training doc, AustralianCar.Reviews, TorqueSheet, Olathe Toyota, tavea.de, enginetechspecs, motorreviewer). TorqueSheet flags its own citation as "Awaiting specific citation", so the Toyota training document remains the primary evidence. Do not substitute the familiar GM 1-6-5-4-3-2 order (that is a different 60° V6 numbering scheme, https://oeis.org/A401139).
- Several reference shots show related but different engines: supercharged 2GR-FZE (shot 08), hybrid 2GR-FXE (shots 01, 02, 11), Lotus-specific dry-sump/FEAD. Use them for silhouette only.
- Wikimedia now rejects arbitrary thumbnail widths (HTTP 400/429); use the standard-width API `thumburl` (1,920 or 1,280 px) as done here. All images were inspected locally after download.
