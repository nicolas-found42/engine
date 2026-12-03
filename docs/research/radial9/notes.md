# Visual ID notes — Wright R-1820 procedural model

Based on the 14 inspected shots in `screenshots.md` plus primary text in `refs.md`. All observations below are visual; scale numbers come from specs, not from pixel measurement.

## Silhouette / identity

- **Nine finned cylinders, one row, 40° apart.** Cylinder 1 at 12 o'clock; one at 6 o'clock. Fins are dense, thin annular ribs perpendicular to each cylinder axis; heads are bulkier with coarser/deeper fins near the combustion chamber. Overall diameter 1,378 mm (shot 06/13/14 give the cleanest circle; shot 09 is occluded and ambiguous).
- **Open air gaps** between adjacent cylinders are a defining feature — the background is visible through them. Also gaps between pushrod tubes and barrel fins; these must not be filled with a solid disc. G-series literature cites ~2,800 in² of fin area per engine.
- **Rocker covers** at every cylinder tip: chunky rounded/rectangular castings with raised rim and perimeter bolts. Colour varies by exhibit: brilliant red (shot 01), glossy black (02/03/05/08), light silver-grey (04/14), dark with brass tags (08). Treat colour as a per-variant material, not fixed.
- **Pushrod tubes:** paired slender tubes per cylinder (intake/exhaust), running from the front cam-ring/tappet area out to the rocker boxes. Finish ranges mirror-chrome (01), silver (02/03/04), brass/gold (05/06/13) and tan/braided leads mixed in (07/08/14). Small collars/clamps at both ends; gentle S-curves near the crankcase.
- **Ignition leads:** braided silver or brass/gold loops from rear magnetos to two plugs per cylinder head (clearest in 03 and 14). Thin relative to pushrods.
- **Exhaust collector:** thick radial manifold encircling the case just inside/below the cylinder heads, with one branch per cylinder; often blackened/sooty (03/04/08/10) but pale silver on some museum engines (02). Some preserved examples have only stubs / open ports, no complete ring (05/06) — model the full collector as the "operational" variant.
- **Reduction gear / prop shaft:** smooth domed or conical nose case, bolt circle around its flange, small data plates and inspection covers. Centred splined steel prop shaft with brass/bronze retaining nut and hollow bore (01/13/14), sometimes capped by a plate (11/12) or a wooden/tan display hub (02/03). Shot 12's plaque confirms the prop-mount end. Geared GR variants reduce prop speed to 0.5625 × crank (1.778:1); direct-drive variants exist.
- **Rear accessory section:** irregular cluster of black housings, carburettor, magnetos, pumps, round bolted covers and curved tubes (best in 08/10). Not visible head-on. Include a simplified rear bulge so side views read correctly.
- **Crankcase:** central round forged case with a cylinder pad per station; narrow gaps where barrels bolt on.

## Colours / materials palette observed

- Cylinders/heads: blackened or dark graphite metal, worn silver fin edges (all shots).
- Rocker covers: variant-dependent red / glossy black / natural silver aluminium.
- Pushrod tubes: polished chrome, silver steel, or brass/gold; clamps darker.
- Gear nose case: blue-grey, slate-green, or natural silver-grey cast alloy (variant/restoration dependent).
- Exhaust: sooty black-brown steel, or pale silver when new/replaced.
- Fasteners/plates: bright steel bolts, brass plaques, black plates with white stencils.
- Brass pitch-change oil tubing looped over the gear-case cover (11/12).
- Museum context (stands, pallets, placards) is **not** part of the engine — exclude from the model.

## Gaps and occlusions to preserve

- Inter-cylinder airflow slots; fin-to-fin dark valleys.
- Space between pushrod tubes and barrel fins; between collector branches.
- Annular gap around the nose-case flange and around the prop-shaft collar.
- Open rear accessory cavities rather than a sealed blob.
- Do not add a cowling, spinner (unless modelling shot 04's installed-prop variant), or solid disc behind the cylinders.

## Modelling decision (matches existing engine fidelity)

- SI units/metres; pure kinematic module like `src/engines/rotary/kin.js`; config constants like `src/engines/v8/config.js`; Three.js assembly like the other engines. No repo edits were made in this research pass.
- Cylinder mesh: tapered barrel with ~24–40 thin fin rings (fin count is a visual choice, unverified), larger finned head casting, separate rocker-cover mesh, two pushrod tubes as thin cylinders/curves, plug bosses and leads.
- Mechanism: single crank throw, one master rod + eight articulated rods. Use `refs.md` §"Articulated-rod kinematics" — knuckle pins ride the swinging master-rod flange (`Ki = C + rk_i(e cos δ_i + t sin δ_i)`), and each piston is the outward line–circle intersection (`s_i = K_i·u_i + √(ℓ_i² − |K_i|² + (K_i·u_i)²)`). Calibrate each link rod to the master TDC height. Never drive all nine pistons with one slider-crank formula.
- Firing helper: FIRE = {1:0, 3:80, 5:160, 7:240, 9:320, 2:400, 4:480, 6:560, 8:640} degrees of crank (mod 720); complementary TDC +360° is gas exchange. Cam ring at −φ/8 for the 4-lobe nine-cylinder case.
- Gear toggle: `propAngle = φ * 0.5625` (GR/-82) or `propAngle = φ` (direct drive). rpm display cap 2,800 (published takeoff rating of late variants, not an explicitly published redline).

## Open questions for the parent

1. Choose a target variant (G2 1,000 hp/2,200 rpm/537 kg vs -82 1,525 hp/2,800 rpm/666 kg) before fixing mass/dimensions label text.
2. No published rod c-c or knuckle geometry was found; either accept the labelled estimate in `refs.md` or locate an overhaul manual drawing (AirCorps Library / FAA TCDS) under a different route.
3. Decide whether the hero view includes a propeller (shot 04) or is bare (most NASM shots).
4. If more Commons angles are wanted, retry after the CDN's `Retry-After: 600` window; the Smithsonian IDs images already cover most views.
