# Visual identification notes — Subaru EJ25 boxer-four

## Route and method

- Canonical skill read: `/Users/nicolas/Documents/github/skills/skills/research/SKILL.md` (+ its `references/research-subagent.md`). Repo read-only; all writes in `/Users/nicolas/.hermes/cache/scratch/engine-research/flat4/`.
- Retrieval: TinyFish MCP `search` then `fetch_content` for all spec pages and Commons file pages; no web fallback used. Public URLs only.
- Images: Commons preferred; downloaded with Python `urllib` as serial 960 px thumbnails (approved sizes only — originals and non-standard sizes returned HTTP 429/400), converted PNG with `sips`, inspected with `vision_analyze`. No GUI browser, no focus-taking apps, no `npm run dev`.

## What the photos actually show (visual ID for the procedural model)

- **Wide, low flat layout:** two horizontal cylinder banks extend left and right of a central crank; from the front/narrow end the engine reads as two mirrored halves with a central intake valley. Bore centres on an ≈113 mm pitch; four bores per family, not a long inline row. Opposed pairs sit outboard; the crank axis runs across the car.
- **Plastic intake manifold:** EJ251/EJ253/EJ255 show a large matte black/grey moulded-plastic plenum with a recessed rectangular lid or ribbed/SUBARU-badged cover, plus thick curved runners arcing down/out to each bank (shot-02, -03, -13, -16). EJ257 STI showroom examples use a **red** plenum/manifold with silver throttle body and fuel rail (shot-04, -14, -15, -10). Turbo cars add a **silver finned top-mount intercooler** spanning the rear of the plenum (shot-04, -05, -13, -14, -15, -17).
- **Timing/belt end:** at the narrow front face sit **two large black plastic timing-belt covers**, one per bank, each with a round circular access lid; the crank pulley sits centrally between/below them (shot-04, -09, -10, -11, -14). Belts and sprockets are usually hidden; one cover may have a small inspection window (shot-04). This is a belt drive, not the K20's exposed chain.
- **Alternator/accessory placement:** NA bay photos show a silver finned **alternator low and slightly right of centre** at the belt end, with A/C compressor and power-steering pump nearby (shot-02, -03, -16). The EJ257 stand photo shows alternator upper left, PS pump upper right, A/C lower right (shot-04); on other shots accessories/pulleys are stripped off (shot-10) or partly hidden by the plenum/airbox (shot-05, -15). Treat placement as variant-dependent but always clustered at the timing/front face.
- **Cam/valve covers:** black or dark-grey composite on EJ251/EJ253/EJ255; ribbed red covers on STI/EJ257. On the bare stand engines the covers are partially absent, exposing aluminium heads and fuel rail/injectors (shot-09, -10, -11).
- **Colours and materials:** raw cast silver aluminium block/heads and bolt bosses; dark cast sump; black/charcoal textured plastic plenum and belt covers; black rubber hoses, bellows intake tube with silver clamps, braided lines; silver steel pulleys/fasteners; yellow oil-filler/dipstick/reservoir caps; red STI accents; blue workshop stands/hoists in the stripped-engine photos. Show cars add yellow-capped fluid bottles and blue/red battery terminals — useful distractors, not part of the engine.
- **Silhouette:** overall engine is much wider than tall; the bank/head assemblies project far beyond the narrow block; the accessory/belt face is compact and busy with pulleys. A dyno-cradle model should read as a low, flat "T" from above rather than the tall inline-four profile.

## Decision

Build a **realistic procedural EJ257-style DOHC 16V turbo boxer-four** that matches the existing engines' fidelity contract in `src/engines/<id>/` (procedural geometry only, no loaded images/models):

- Kinematics: 99.5 mm bore, 79 mm stroke, ≈113 mm bore pitch, 201 mm deck, ≈130.4 mm rod c-c; four throws 180° apart in firing phase, opposed-pair pistons reaching TDC together; slider-crank solved every frame so rods stay attached; firing order **1-3-2-4** with 180° intervals.
- Valvetrain: four cams (two per bank) turning at exactly crank/2 via a **toothed belt** (cams + water pump), DOHC 16V, valve heads ≈36 mm IN / 32 mm EX, stock lift ~9.5–9.8 mm (low-confidence; visual default only). Redline 6,700 rpm for the STI variant.
- Exterior: twin black timing covers with round lids, black/red plastic plenum with four curved runners, silver top-mount intercooler for turbo, cast-aluminium heads/block, belt-end alternator/A-C/PS cluster, black hoses and yellow caps.
- Integration: follow the repo contract (`meta`, `create()` returning root/crankAngle/update/eventIndex/exhaustOutlets/mechanismCheck/measureFiringOrder/dispose); measure firing order and cam speed from the live scene graph; support cutaway ghosting, exploded offsets and clickable inspection like the V8/inline-4. Performance target: stay near the existing inline-4 envelope (~1.5k draw calls / 760k triangles incl. shadows) — reuse shared materials, instanced fasteners, capped pixel ratio.
- Register in `src/engines/index.js` as a fourth engine slot; this leaf made **no repo changes**.

## Gaps / cautions

- Overall L×W×H, mount positions, oil-pan depth, journal diameters and timing tooth counts are UNVERIFIED — do not encode them as authoritative; use the derived/visual estimates and mark them in code comments.
- Three Commons files in the EJ25 category are mis-categorised (Mazda diesel cutaway, Audi V8 belt, ambiguous switched-rocker cutaway); one "EJ251" bay photo looks like an EG33 flat-six. These are listed in `screenshots.md` as negative evidence.
- Reference set mixes SOHC and DOHC, NA and turbo; choose DOHC turbo cues for the EJ257 model and flag SOHC-only valve numbers if reused.
- No authoritative DOHC lift/timing event numbers were found; the forum figure is low confidence.
