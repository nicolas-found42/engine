# Visual ID notes — BMW S85B50 for procedural Three.js modelling

Decision supported: **mechanically accurate, high-fidelity procedural V10** in the style of
`src/engines/v8/` and `src/engines/inline4/` (single `config.js` of physical constants +
geometry builders + `index.js` meta). All geometry generated in code; no image textures
loaded (in-memory procedural noise for the plenum texture only, if needed).

## 1. Instant visual identifiers (what a viewer must recognise)

1. **Ten individual throttle bodies / trumpets.** Five per bank, in the valley, sitting on
   silver ITB housings with a per-bank actuator/linkage rail. Best references:
   `shot-14` (head-on, ten black bellmouths), `shot-15` (one bank cover-off, five silver
   bodies), `shot-17` (plan view, two rows of five, brass/gold trumpets), `shot-22` (black
   trumpets cascading in V). Colour of trumpets varies between photos: black in shots
   14/15/16/22, gold/brass in shot-17 — likely lighting/finish variation; model black with
   metallic rims as the safer default. **10 ITBs is the single most important cue.**
2. **Two separate bank plenums, not one central manifold.** Sculpted shell-like covers over
   each five-cylinder bank with a narrow central gap; each has an outer ribbed intake hose
   and a metal clamp. Textured matte black in the in-car shots (01, 03, 05, 06), glossy
   black in display engines (04, 05). M badge on one, silver *V10* script on the other,
   BMW roundel on some variants. "Carbon-fibre-looking": the coarse pebbled finish reads
   like CFRP in shots 01/03/10/23, but the actual material is **unverified** (secondary
   sources alternately say carbon-fibre-reinforced plastic or magnesium). Model as a dark
   textured composite surface; do not assert a material in UI copy.
3. **Cam covers and the "4 cam covers" phrase.** Mechanically the S85 has **4 camshafts**
   (2 per bank) but **2 long cast-aluminium cam covers**, one per bank (BMW PDF "Cylinder
   Head Cover"). Several photos show four distinct *cover-like zones* because each bank's
   cover has separate ribbed/coil sections, but that is not four covers. Recommendation:
   model two long silver covers with two cam lobes per cylinder under each; if the brief's
   "4 cam covers" must be honoured visually, split each bank cover into two cosmetic
   segments while keeping 2 physical head covers — record this as a stylisation.
4. **Belt vs chain.** Two internal single-row timing chains drive the intake cams; exhaust
   cams are gear-driven from the intake sprockets (first-party BMW PDF). Externally only a
   **serpentine accessory belt** is visible: large crank damper low/centre, multiple idlers
   and tensioners, finned alternator, A/C compressor, water pump. Visible in shots 04, 10,
   11, 12, 18, 20, 21; the only chain view is `shot-02` upper-right (front cover off,
   central crank sprocket + chains). Model: covered chains with a small exposed sprocket
   detail at the timing end, plus a full front belt routing.
5. **5-into-1 stainless headers**, one per bank, polished/silver, sweeping down and back
   into a collector and near-engine catalyst (`shot-05`, `shot-12`, `shot-13`, `shot-16`,
   `shot-20`). Heat-tinted/orange when hot on the dyno (`shot-19`).

## 2. Colour palette (procedural materials)

- **Matte dark charcoal / black** — intake plenums, hoses, coil modules, belts, pulleys,
  trumpets (usually), wiring looms.
- **Natural silver / light grey aluminium** — block, heads, cam covers, ITB housings,
  linkage rails, brackets, fasteners, alternator.
- **Polished stainless** — exhaust primaries and collectors.
- **Warm gold/bronze tint** on bare aluminium under show lighting (`shot-04`, `shot-05`);
  brass/gold trumpets in `shot-17`; brass coil contacts in `shot-14`/`shot-16`.
- **Accents:** BMW M tricolour (blue/pale-blue + red) and silver *M* badge, chrome *V10*
  script, blue/white roundel, blue/white oil cap, small green/teal tensioner ring
  (`shot-04`), green PCB on the exposed ECU module (`shot-16`), yellow caps, red jump-start
  terminal in-car.

## 3. Proportions and placement cues

- Broad, compact V: roughly 749 mm long × 686 mm wide × 686 mm high (unverified owner
  measurements, refs.md). Front accessory end visually dense; rear/clutch end relatively
  plain.
- Banks at ±45° from vertical; front-to-rear cylinder pitch governed by bore 92 mm and
  narrow asymmetric rods; five bores per bank.
- Intake trumpet mouths sit high in the valley, slightly inboard of the cam covers, and are
  staggered front-to-rear so a head-on view shows a cascade rather than one straight row.
- Cam covers sit outboard and low relative to the plenums; plug coils on the cover's inner
  edge; oil filler on one cover.
- No visible balance shaft; uneven 90/54 firing is a signature but cannot be "seen" —
  represent it in the firing chips/HUD and in crank phasing, not in geometry.

## 4. Mapping to the repo's existing engines

Keep the `v8` architecture: `config.js` exports `DIM`, `BANKS`, `CYLINDERS`, `FIRING_SEQUENCE`,
`valveState`, `pistonKinematics`, `bankPoint`, `bankQuaternion`. Differences for V10:

- 5 cylinders per bank, `cylZ` five stations; `pinPhases` = `[0,72,288,144,216]°` per
  bank index (derived — refs.md §4), `crankRadius = 0.0376`, `rodLength = 0.1407`,
  `bankAngle = 45°`, `redline = 8250`, `firingOrder = [1,6,5,10,2,7,3,8,4,9]`.
- `powerAngle` per cylinder from refs.md §4, sorted into `FIRING_SEQUENCE`; unequal gaps
  are intentional, so HUD firing chips must not assume a constant 72° interval.
- Cam event durations/lift: use 268/260° and 11.7/11.5 mm (medium confidence) with
  Double-VANOS represented as a small phase offset on both cams.
- Extra geometry modules: 10 ITBs + linkage rails, two textured plenums with badges, four
  cams under two covers, two 5-into-1 headers, front serpentine belt with idlers.

## 5. Gaps / cautions

- No factory cutaway of pistons/rods/crank; the derived front-to-rear crank throw order is
  mathematically forced by the published firing order + 90/54 intervals + sequential
  numbering, but no source states it verbatim — label as derived.
- Plenum material, overall dimensions, rod length and stock valve lift are secondary-source
  only.
- `shot-08` (Commons "BMW M6 engine") does not look like an S85 — excluded.
- Do not claim a balance shaft; do not claim Valvetronic (S85 has none); do not call the
  plenums a single intake manifold.
