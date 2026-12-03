# Visual identification / modelling notes — VW 2.8 L 12V VR6 (AAA)

Derived from the 15 inspected images in `screenshots.md` plus the specs in `refs.md`.
Items marked UNVERIFIED are visual inference or single-source, not first-party fact.

## 1. The silhouette: one narrow head and one narrow cover

- The defining VR6 cue is a **single long, narrow cam/valve cover** spanning both close banks, not two
  separate V6 covers and not the wide flat cover of an inline-6. In plan view the engine reads as one
  row of six, but the bores alternate side to side (shots 3-7).
- Inside that one head there are **two camshafts on the 12V**, one per three-cylinder bank — SOHC per
  bank, not one cam in total and not four. A secondary source calling it a single cam is contradicted
  by Wikipedia, AutoZine and the 12V valve schematic (shot-03); the "VR6-DOHC" lettering on the
  period cover (shot-02, shot-11) is trim naming, not a four-cam head.
- Cover finish on the 2.8/2.9-era 12V cars: **satin silver / light-grey cast alloy** with a raised
  central spine or stepped lip, perimeter bolts, VW roundel, "VR6" / "VR6-DOHC" script, and a round
  oil-filler cap at one end (shots 1, 2, 11). Some later cars use black plastic covers (shot-13).
  The R32/24V and 3.6 FSI covers are black plastic with silver ribs and badges (shots 9, 10, 12, 14-16)
  — family resemblance but wrong variant for the target.

## 2. The distinctive staggered six (geometry to model)

- Six bores in **two banks of three**, included angle **15°**; banks share a single deck plane and head.
- The two rows are **staggered along the crankshaft**: plan-view bores alternate left-right, roughly
  half a bore pitch apart axially (schematic shots 5-7). Exact axial stagger in mm is UNVERIFIED.
- Separately, each bank's bore axis is **desaxe-offset 12.5 mm** laterally from the crank axis, front
  and rear banks in opposite directions (Wikipedia Desaxe; direction wording is not from a VW sheet).
- Crank has **six separate rods/journals**, not the V6's three shared pins; the paired journals
  (1/6, 2/5, 3/4) are split by **22°** to keep 120° firing. Numerical check from the verified
  15°, 81×90.3 mm, 164 mm rod and 12.5 mm offset: 15° + 2 × 3.426° = **21.85° ≈ 22°** — this is a
  derived explanation, not a published formula. See `refs.md` for the implementation recipe.
- Firing order **1-5-3-6-2-4**, which alternates banks evenly.

## 3. Intake and exhaust side

- Cross-flow single head: **intake on one side, exhaust on the other** of the one narrow head, with
  unequal port lengths compensating via runner length / cam profile (shot-04 shows blue intake arrows
  one side, red exhaust the other).
- 12V 2.9 ABV (Corrado): **raw cast-aluminium six-runner upper intake**, broad ribbed runners, bolt
  bosses and a round throttle/idle housing at one end (shot-02). The 2.8 L OBD1 upper manifold is
  also commonly gloss-black powder-coated — variant/age dependent (single-source observation).
- Stock transverse installations feed it through a **black ribbed airbox + large corrugated rubber
  hose** with metal clamps (shots 9, 10, 13, 15). On 12V cars with a distributor, red plug leads run
  over/around the cover (shots 11, 13); later 24V has red coil tops (shots 9, 15).
- Avoid modelling a large central V-valley plenum — that is a conventional V6 cue the VR6 does not have.

## 4. Belt / chain side and accessories

- **Cam drive is a chain on the transmission side**, two-stage via an intermediate shaft (lower
  crank→intermediate, upper intermediate→both cam sprockets). This is the *hidden* end of a transverse
  installation; do not put a timing belt on the exposed pulley end.
- The exposed accessory end carries the **crank damper/pulley, multi-rib serpentine belt, idlers and
  alternator/A-C/PS pumps**; best reference is the display 3.6 FSI engine (shot-12): glossy black
  damper, black multi-rib belt crossing diagonally, several small black idlers, silver finned
  accessory housing, and a finned aluminium sump below. Variant differs, layout cue is valid.
- Cast-iron block + aluminium head; early covers satin silver alloy, later black plastic. Palette:
  silver/grey castings, glossy black pulleys, matte black belt/hoses/plastic, bright steel fasteners,
  occasional red leads and yellow dipstick loop.

## 5. Decision

Build a **realistic procedural narrow-angle VR6** at the same fidelity as the existing V8/inline-4:
single narrow head and one long cover, two close banks at 15°, six staggered bores/rods/pins, 12V
SOHC-per-bank internals with chain drive on the transmission end, cast-iron block with aluminium
head, correct intake cross-flow and accessory belt end. Use the repo's `kit/geometry.js` /
`kit/materials.js` style and the existing `pistonKinematics()` pattern, but with the VR6-specific
pin split, bank tilt and desaxe offset flagged in `refs.md`. Do **not** use the 24 V / 3.6 / R32
imagery as the visual target beyond family-level cues.

## 6. Gaps / cautions

- No authoritative engine envelope (L×W×H), bore pitch, axial stagger, mount locations, sump depth or
  first-party VW drawing was retrieved. Mark derived/model-only dimensions clearly.
- No bare 2.8 12V cutaway, crank/piston close-up, or chain-side photo in the Commons set; shot-01's
  filename overstates what the image shows.
- The 22° explanation is a derivation from sourced numbers, not a quoted source; validate it against
  the firing-order check in code before treating it as exact.
- Conflicting sources: stroke 90.0 vs 90.3 mm (use 90.3); cam count "single" vs two per-bank cams
  (use two); ignition distributor vs coil pack (variant-dependent). Recorded in `refs.md`.
