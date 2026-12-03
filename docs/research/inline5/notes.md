# Visual notes — Audi 2.5 TFSI inline-five (DAZA/DNWA)

Derived from the inspected shots listed in `screenshots.md`. These are visual-identification cues for a procedural model, not a substitute for the measured values in `refs.md`.

## Silhouette and layout
- One **long, narrow cylinder bank**: 5 bores on **88 mm pitch** → ≈352 mm between outer bore centres, whole engine **<500 mm** long (Audi) / 494 mm on the Gen-1 ATZ section. This is the defining silhouette: distinctly longer than the repo's inline-4 (4 × 94 mm) but much shorter than a V8.
- Mounted **transversely** in the car, so the head reads left-to-right in the bay; the crank axis is the long axis of the engine. In the Three.js frame used by `src/engines/inline4/config.js`, keep crank axis = Z, cylinders stacked along Z, cylinder 1 at the front (belt) end, cylinder axis = Y.
- **Front/accessory end:** large Ø161 mm damper + single ribbed Poly-V belt with coolant/alternator/A-C pulleys and tensioner in **one plane** (SSP p. 20). No external timing belt here.
- **Rear/gearbox end:** compact two-stage **chain** cover, cam adjusters and HP fuel pump drive; on the installed car this is the firewall/turbo side.
- **Exhaust/turbo side:** single turbo buried at the rear of the head under a dimpled/embossed silver heat shield; integrated twin-scroll manifold bolted to the head (EVO), close-coupled pre-cat immediately downstream. In shots 01–03 the intake and airbox are on the opposite, radiator side.
- **Intake side:** two-part aluminium manifold under a long plastic cover with **five ribs** and Audi rings / "TFSI" badge; large ribbed airbox and black charge hose with bellows + metal clamps crossing the top of the bay.

## Cylinder head / cover
- Long **single aluminium head casting** over all five bores; five exhaust/intake ports in a row at 88 mm pitch (SSP p. 10). DOHC, roller finger followers, 4 valves/cyl, cam adjusters at one end; small red sensor connectors on the head/coolant outlet (SSP p. 39).
- Cover variants:
  - 8J TT RS / early 8V: **black acoustic/plastic cover** with four rings + "TFSI", five triangular vents exposing a red cam cover beneath (shot 02).
  - 8V.5 / DAZA RS3: **red/orange "RS 3" cover** with a silver plaque reading "2.5 TFSI" and rings (shots 05–07).
  - Bare SSP engine: plain dark plastic cover, five coil caps, round oil-filler cap at one end, rectangular breather module at the other (shot 16).
- Five black coil tops / coil cover pads in a line are the quickest count cue in every installed photo.

## Materials / colours
- Crankcase: **silver-grey cast aluminium**, ribbed, with cross-bolted main caps; APS plasma-coated bores (rough grey surface, no liners). Magnesium upper pan + aluminium lower pan (two-piece, bolted flange).
- Head: light silver-grey cast/machined aluminium; cam cover: satin red or textured black plastic; intake plenum: grey/black textured plastic with silver trim/decals.
- Steel: dark forged crank and rods, bright machined journals; aluminium pistons with anti-friction coated skirts; silver hose clamps and small fasteners.
- Rubber/plastic: black ribbed intake hose, bellows, corrugated loom sleeves, coolant bottle (translucent white, blue caps), black serpentine belt.
- Accents: red cover / red sensor connectors, yellow dipstick ring, green electrical connector — useful small colour pops in an otherwise grey/black engine.

## Machine-derived checks for the model
- Firing interval 144°; per-cylinder pin phases in cylinder order 1..5 = 0°, 216°, 144°, 72°, 288° (so the physical throw order along the crank is 1, 4, 3, 2, 5 at 72° increments). Cylinders 1→2→4→5→3 fire at crank angles 0/144/288/432/576°.
- Rod 144 mm with 46.4 mm crank radius and 92.8 mm stroke; piston pin offset 0.5 mm from piston centre (SSP) — negligible visually but easy to include.
- Valve heads 33.85 mm intake / 28.0 mm exhaust; lift 10.7 / 10.0 mm; tilt not sourced — use the repo's existing ~22° valve tilt as an estimate, flagged unverified.
- Deck height 220 mm is inherited from Gen-1 EA855, not printed for DAZA; keep it flagged in code comments.

## Gaps
- No clean standalone bare-engine photograph from DAZA with all plumbing attached was found; SSP renders are the best substitute.
- No DAZA-specific width/height/pan-depth numbers; no source for valve-timing events on DAZA (only Gen-1 at 1 mm lift and DAZA AVS durations/phasers).
- Turbo maker not in Audi documents; aftermarket/OE-parts evidence points to BorgWarner B03G (conflict with a "Gen2 IHI" claim noted in `refs.md`).
- One secondary source claims an electronic wastegate on DAZA; Audi SSP661 describes a vacuum wastegate with N75. Model the vacuum actuator.
- Comparison shots 08–09 are old five-cylinder engines with 2 valves/cyl and a belt drive; do not copy their valvetrain or boost hardware.
