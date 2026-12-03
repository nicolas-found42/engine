# 2GR-FE 3.5 L 60-degree V6 — specification table (research leaf, v6)

Route used: **TinyFish MCP search + fetch_content** for all web discovery/page reading. Public URLs only.
Fallback actually used once: `web_extract` for the Wikimedia thumbnail-size policy page (`https://w.wiki/GHai` → `https://www.mediawiki.org/wiki/Common_thumbnail_sizes`); images were downloaded with the Wikimedia API + Python/curl. No GUI browser, no `npm run dev`, no repo edits.

Confidence: **HIGH** = Toyota primary training/service data; **MED** = two+ independent secondary sources; **LOW** = single secondary or physics-derived inference; **UNVERIFIED** = no source found in this run.

## Source key (exact URLs)

| Key | URL |
|---|---|
| T | https://www.rav4world.com/d1/attachments/pdf/2GR-FE.pdf (Toyota 2006 RAV4 "NEW MODEL OUTLINE / ENGINE – 2GR-FE ENGINE" technical training document, pp. EG-68–EG-98) |
| S | https://toyotaspace.com/wp-content/uploads/2024/12/2GR-FE-service-data-sheet.pdf (2GR-FE engine mechanical service specifications) |
| W | https://en.wikipedia.org/wiki/Toyota_GR_engine |
| A | https://australiancar.reviews/2gr-fe-toyota-engine |
| TAV | https://tavea.de/en/engine-encyclopedia/toyota-gr |
| TOR | https://torquesheet.com/specs/toyota/2gr-fe/firing-order |
| OL | https://parts.olathetoyota.com/gr-series-engine |
| CS | https://carspecmn.com/toyota-and-lexus-3-5l-v6-2gr-fe-engine-timing |
| M | https://combustion-engines.eu/pdf-116947-46153?filename=46153.pdf (Mosakowski 2014, split-pin V6 balancing) |
| OEIS | https://oeis.org/A401139 (60-degree V6 splayed crankpins / even firing) |
| HEN | https://henchrods.com/shop/2gr-i-beam-forged-connecting-rods-for-toyota-2gr-fe-2gr-147-5mm-one-set/ |
| MR2 | https://mr2oc.com/threads/2grfe-cam-piston-specifications.333424 |
| ENG | https://enginetechspecs.com/toyota_2gr_fe_technical_data.html |
| TC | https://toyota-club.net/files/faq/13-11-10_faq_gr-engine_eng.htm |
| AOC | https://aboutthecars.com/toyota/engine-toyota-2gr-fe-35l-v6 |

## Spec table

| Parameter | Value | Confidence | Source | Notes for the Three.js model |
|---|---|---|---|---|
| Configuration | 6-cylinder 60° V, naturally aspirated (FE), transverse in most applications | HIGH | T, W, A | Bank axes ±30° from vertical if the crank axis is the model X axis. |
| Bore | 94.0 mm (service range 94.000–94.012; max 94.200) | HIGH | T, S, W | Use 94 mm. Cast-in "spiny" thin iron liners; block is NOT reborable. |
| Stroke | 83.0 mm | HIGH | T, S, W | Crank throw radius = 41.5 mm. |
| Displacement | 3,456 cc (210.9 cu in) | HIGH | T, W, A | Cross-check: 6 × π/4 × 94² × 83 = 3,456 cc (computed). |
| Compression ratio | 10.8:1 | HIGH | T, A, W | Pentroof chamber, central plug, taper squish. |
| Peak power / torque | 201 kW @ 6,200 rpm; 333 N·m @ 4,700 rpm (2006 RAV4 rating; vehicle-dependent 200–204 kW) | HIGH | T, A | Torque curve for HUD can peak at 4,700. |
| Connecting rod c-c | **147.5 mm** (aftermarket 2GR rod advert; forum says ~147 mm, rod/stroke 1.77) | LOW / UNVERIFIED for factory spec | HEN, MR2 | Toyota training/service sheets reviewed do not state rod c-c. Use 147.5 mm as a modelling placeholder and label UNVERIFIED. |
| Deck height (crank axis → deck face) | **UNVERIFIED** — no authoritative value found | UNVERIFIED | — | Placeholder ≈220 mm only if needed; derived from stroke/rod/assumed compression height, not sourced. Do not present as a Toyota figure. |
| Bore pitch (adjacent bores, same bank) | 105.5 mm (4.15 in) | HIGH | T, A, TAV | Leaves 11.5 mm land between 94 mm bores. |
| Bank offset | 36.6 mm (1.441 in), left/right banks axially staggered | HIGH | T, A, TAV | Offset the two bank cylinder rows by 36.6 mm along crank axis; visible in top view. |
| Bank angle | 60° | HIGH | T, W, A | Model exactly 60°, not 90°. |
| Crank pin phasing | Split-pin / splayed-journal crank: for γ = 60°, halves of each pin are staggered δ = |120° − γ| = **60° in opposite directions**, giving even 120° firing; 4 main journals, 5 balance weights, 3 throws shared by 6 rods | MED (physics + secondary; Toyota doc confirms 4 journals/5 weights but not the split angle explicitly for 2GR-FE) | M, OEIS, T, A, TC | **Model split pins with ±60° splay on each shared throw** (quirkiest 2GR-FE feature). Firing alternates banks. |
| Firing order | **1-2-3-4-5-6** | HIGH | T, A, TOR, OL, TAV | Bank 1 (firewall/rear on transverse installs) = 1,3,5; Bank 2 (radiator/front) = 2,4,6; numbering runs timing-drive end → transmission. Events alternate B1/B2/B1/B2… at 120° crank intervals. |
| Redline | **UNVERIFIED / application-dependent**: ~6,500 rpm commonly cited; fuel cut ~6,700 rpm; Lotus Evora 2GR-FE 6,600 continuous / 6,800 transient / 7,200 with Sport; Toyota training doc only states peak at 6,200 | LOW | AOC, ENG, TAV | Use **6,500 rpm** HUD redline as a defensible procedural choice, labelled approximate. Not a Toyota service-manual figure in this run. |
| Cam drive | **Timing chain, not belt**: primary roller chain (9.525 mm / 0.375 in pitch) from crank to both intake cams; a short secondary roller chain per bank drives each exhaust cam from its intake cam; 1 primary + 2 secondary tensioners; oil-jet lubrication. A separate serpentine belt drives accessories only. | HIGH | T, A, CS, TAV, W | Model 4 cams at crank/2 speed, 3 chain loops, tensioner/slipper pockets, VVT phaser bosses on all 4 cam ends. Do NOT model a cambelt. |
| Valves | 24 total: 2 intake + 2 exhaust per cylinder, 4 cams (DOHC per bank); roller rocker arms with needle bearings; hydraulic lash adjusters; narrow included valve angle; concave ("indented R") cam flanks | HIGH | T, A, S | Model 24 valve stems/springs, roller followers, and lash-adjuster pedestals; lobe lift profile can be simple but lift numbers below. |
| Valve head diameter — intake | 38.0 mm | MED | A, TAV | Two independent secondary sources agree. |
| Valve head diameter — exhaust | 32.0 mm | MED | A, TAV | Same. |
| Valve lift — intake / exhaust | 10.9 mm / 10.7 mm | MED | A, TAV | Use as peak lift at valve. |
| Valve overall length (service) | Intake 105.85 mm standard (min 105.35); exhaust 110.40 mm (min 109.90); stem Ø ~5.47–5.485 / 5.465–5.480 mm | HIGH | S | Useful for valve/spring proportions. |
| Valve timing / VVT | Intake opens −3° to 37° BTDC, closes 71° to 31° ABDC; exhaust opens 60° to 25° BBDC, closes 4° to 39° ATDC. Duration 248° int / 244° exh; overlap 1–76°. Dual VVT-i range **40° intake / 35° exhaust** (crank degrees). 3-vane intake phaser, 4-vane exhaust phaser. | HIGH | T, A, TAV | Animate phaser rotation if fidelity permits; at minimum include the hardware. |
| Crank / rod journals (service) | Crank pin Ø 52.992–53.000 mm; main journal Ø ≈60.99–61.00 mm; rod big-end bore 56.000–56.024 mm; rod bolt Ø 7.2–7.3 mm; rod thrust clearance 0.15–0.40 mm | HIGH | S | Sets rod-beam and journal visual scale. |
| Block / head materials | Die-cast aluminium open-deck block with cast-in spiny iron liners; aluminium heads in 3 pieces (head, camshaft housing, polymer/alloy cover); steel-laminate head gasket with bore shims; forged steel crank and rods; aluminium main/rod bearings | HIGH | T, A, W, TC | As-cast silver-grey PBR for block/head; darker liner rings at bore mouths. |
| Oil pan / filter | Upper pan No. 1 aluminium (also braces transmission), lower pan No. 2 stamped steel; replaceable-element filter integrated into upper pan; 6.1 L with filter | HIGH | T | Two-tone pan: cast upper, thin stamped lower. |
| Intake system | Plastic intake air chamber ("plenum") with 6 curved runners into siamese upright ports; ACIS two-stage intake-air-control valve in the plenum bulkhead; aluminium lower manifold; linkless electronic throttle; plastic fuel rail with 12-hole injectors | HIGH | T, A, W | Central box plenum in the V with 6 arched runners; small ACIS actuator on the plenum; throttle at one end. |
| Exhaust | Stainless manifold with integrated close-coupled TWC catalyst per bank; outward-facing ports | HIGH | T, A | Two tubular manifolds exiting below/outboard of each bank. |
| Ignition / accessories | DIS coil-on-plug (6 coils), long-reach iridium plugs; serpentine belt with auto tensioner; water pump + oil pump integrated into timing cover; alternator 100/150 A; A/C compressor | HIGH | T, A, TC, CS | Belt drive at the front face only, with crank damper, tensioner, alternator, A/C, water pump. |
| Overall L × W × H | ≈665 × 740 × 695 mm (one secondary page); **UNVERIFIED** — no Toyota figure found | LOW | ENG | Use only as a rough bounding-box sanity check. |
| Service weight | 163 kg (359 lb) **with oil and coolant fully filled** | HIGH | T, W, A | Dry ≈175 kg (ENG) is LOW confidence. |

## Decision — what to model in the procedural engine

Match the existing V8/I4 fidelity: full slider-crank kinematics, cam speed = crank/2, per-cylinder 720° valve events, cutaway/exploded/inspection contract.

**Model these 2GR-FE quirks:**
1. **60° bank angle** with **36.6 mm bank offset** and **105.5 mm bore pitch** (all Toyota-sourced) — distinctive narrow V.
2. **Split/splayed crankpins (±60° between the two halves of each shared throw)**, 3 throws, 4 mains, 5 counterweights — this is what makes 1-2-3-4-5-6 fire evenly every 120°; physics-derived, not Toyota-stated for this engine (label as inference).
3. **4 cams, 24 valves**, roller rockers + hydraulic lash adjusters, narrow-angle pentroof chambers, central plugs.
4. **Chain drive (primary + 2 secondary, 9.525 mm pitch), VVT-i phasers on all four cams**; serpentine **accessory** belt separately — no timing belt.
5. Bare as-cast aluminium surfaces for the cutaway; optional dressed silhouette with the **six-rib silver "V6 DUAL VVT-i" plenum cover** (shots 03/04/09/10) and ribbed aluminium cam covers under it (shot 06).
6. 94 × 83 mm / 3,456 cc, 10.8:1, firing 1-2-3-4-5-6, power peak 6,200 rpm, torque peak 4,700 rpm, HUD redline ≈6,500 rpm (approximate).
7. Front accessory stack: crank damper, tensioner, alternator, A/C compressor, water pump in the timing cover; two outward stainless manifolds with close-coupled cats; two-piece pan with filter housing.

**Do not model (out of scope / variant-specific):**
- Supercharged 2GR-FZE (orange blower in shot 08), D-4S direct injection of 2GR-FSE/FKS, hybrid Atkinson 2GR-FXE (shot 11), Lotus-specific dry-sump and HV wiring (shots 01/02).
- Cosmetic hood/bay clutter (battery, strut towers) belongs to the workshop scene, not the engine mesh.

## Tested vs unverified

- **Tested from primary Toyota document (T/S):** bore, stroke, displacement, CR, power/torque, bank angle, bank offset, bore pitch, firing order, valve count/mechanism, chain architecture and pitch, cam timing range, materials, weight, journal diameters, valve lengths, oil capacity.
- **Tested from two secondary sources:** valve head diameters and lift (A + TAV), rod c-c (HEN + MR2, both non-primary), dimensions (single source only).
- **Unverified:** deck height, exact factory redline, exact overall dimensions, and whether Toyota's own literature calls the 2GR-FE crankpins "split" (the 60° splay is derived from V6 kinematics literature M/OEIS and the observed 4-journal/5-weight crank).
