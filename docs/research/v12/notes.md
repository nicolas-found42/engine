# Visual identification notes — BMW N73 V12 (for procedural Three.js modelling)

Scope: decision = build a realistic procedural 60° V12 at the repo's existing fidelity bar (`src/engines/*`, `qa/` mechanism/visual checks). Research only; no repo edits. Route: TinyFish MCP search/fetch_content first; no fallback used. All images inspected headlessly with `vision_analyze`; 23 PNGs stored beside this note (see `screenshots.md`).

## Instant visual ID (what makes an N73 an N73)

1. **Two long cam covers, one per bank, 6 cylinders each.** On the BMW E65/E66 N73B60 the covers are black plastic with integrated ignition-coil sleeves and sensor bosses (BMW workbook p.16, shot-18); on Rolls-Royce N73B68 derivatives they appear as long satin-silver cast covers with ROLLS-ROYCE script (shots 04–11). Under the cosmetic pieces each head has two cams + an eccentric shaft, four valve stems/coil wells per cylinder.
2. **Twin intake plenums, not one.** BMW training p.8: "separate manifold chambers for each cylinder bank", magnesium shell, one throttle valve and one air cleaner (≈10.5 L) per bank, each with a pressure sensor and a resonance chamber connected by a pipe. Photos show six runner caps per bank and two big ribbed intake hoses to side airboxes (shots 01–03, 05–08, 13). This is the strongest silhouette cue versus the repo's V8.
3. **Two-belt front accessory drive off the crank pulley** (BMW training p.14, shot-16): 6-rib main belt around water pump, alternator (180 A, liquid-cooled), deflection pulley, power-steering/dynamic-drive pump and a tensioner; separate 4-rib A/C belt around compressor + its tensioner. In photos the red/blue belt pair and the two tensioner hex recesses read clearly (shots 06, 07, 10, 13).
4. **60° V with narrow valley, 12 exhaust outlets** — cast manifolds with the catalytic converters integrated close to the heads, one manifold per bank (cylinders 1–6 and 7–12), visible as stainless/cast logs along the outer faces (shot-03 bare engine, shot-13). No central exhaust; no turbochargers (that is the N74 successor).
5. **Bottom end** (BMW training p.38, shot-22): forged crank with 6 throws, 2 counterweights each (12), 7 mains, big ends split by the cracked process and angled 30° into the V; domed iron-coated alloy pistons with valve reliefs and a mixture-directing recess, bank-specific with wrist-pin offset.
6. **Valvetrain internals** (training pp.19–23, shots 19–21): Valvetronic eccentric shaft and intermediate levers per head, intake and exhaust VANOS vane units on the cam noses, one roller chain per bank, cam sensors through the cover, HP fuel pump driven from each exhaust cam.

## Materials and finish

- Open-deck Alusil crankcase, etched bores (bare silver-grey cast finish); gravity die-cast aluminium heads; forged steel crank and rods (training pp.15, 37–38; australiancar.reviews).
- Magnesium intake shell, dip-coated against corrosion; black ribbed rubber hoses with stainless clamps; plastic cam covers with rubber-gasketed coil sleeves (training pp.8, 16).
- BMW N73B60 presentation: silver cast intake plenums with BMW lettering, black ribbed centre cover with roundel, satin alloy bits, black plastic ancillaries (shots 01–03).
- Rolls-Royce N73B68 presentation: black composite plenum with three silver stripes and "V12 6.75 LITRE" badge, silver cam covers with RR script, polished alloy runners and hoses, heat-tinted exhaust (shots 04–13).
- Hydrogen 7 N73 derivative: heavily shrouded silver cover with BMW roundel, black ducts, blue accent (shot-12). Useful only for cosmetic-cover silhouette.

## Geometry anchors for the model

- Bore 89, stroke 80, bore pitch 98 mm; bank angle 60°; crank centre to deck must accommodate rod + piston compression height — **rod c-c unverified** (one aftermarket 135 mm lead, OE 11247589533); do not assert it as BMW spec.
- Six throws at inline-six phases 0/120/240/0/120/240°, each shared by a bank pair 60° apart in cycle; firing order 1-7-5-11-3-9-6-12-2-8-4-10 (derived phasing, confidence medium — see `refs.md`).
- Overall engine L×W×H **unverified**; do not reuse E65 car dimensions. Estimate from bore pitch, 60° head/inclination and measured 320 mm flywheel diameter, and label as an estimate.
- Bank-side rod stagger / crankpin offset **unverified**; the 30° big-end angle from BMW training is the only sourced rod-angle fact.

## Gaps and cautions

- No true cutaway of a running N73, no isolated oil-pan photo, no bare-block/deck photo, no high-resolution standalone crank photo beyond BMW workbook p.38. Intake-runner internals and combustion-chamber shape are not photographed here.
- Shots 01 and 02 are the same source image (crop/rotate pair); shots 04–11 and 13–14 are N73B68 (6.75 L) or N73-derived, sharing architecture but not the 5,972 cc B60 spec.
- Automated vision mislabels: shot-03 was read as an E38 bay though Commons metadata says a 2005 E66 760Li engine; one BaT gallery image was read as "V10 FSI" and was excluded rather than captioned as N73. Trust source captions/badges over visual guesses.
- Press.bmwgroup.com press release T0015098 redirected to a generic newsroom landing page; it was not used as evidence.
- Two online weight figures conflict: BMW training + australiancar.reviews + ia-euro say 280 kg; mymotorlist says 230 kg without citation — use 280 kg.
- Power figures conflict across BMW documents (320 kW / 438 hp training vs 327 kW / 445 hp emissions sheet); both reflect the same engine's documentation history.

## Decision

Proceed with a realistic procedural 60° V12 at the existing repository fidelity bar: 89 × 80 mm, 98 mm pitch, 48 valves, DOHC per bank, twin plenums, two-belt accessory drive, chain-driven cams with VANOS/Valvetronic hardware, and correct 12-event firing phases. Carry rod length, overall envelope and rod stagger as explicitly flagged approximations; keep the same procedural-geometry/no-asset-loading approach and mechanism-measurement QA contract as the V8.
