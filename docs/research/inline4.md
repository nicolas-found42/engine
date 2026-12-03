# Honda K20A (K20A / K20A2 / Type R) reference notes
Default reference engine retained: K20A. Honda K-series; 4-cyl DOHC 16v, aluminium block with cast-iron sleeves, chain-driven cams, i-VTEC.

## 1. Sources
- https://en.wikipedia.org/wiki/Honda_K_engine
- https://engine-build.com/strokers/honda-k  and https://engine-build.com/engines/honda/k-series/k20a-jdm-type-r
- https://www.k20a.org/threads/honda-bottom-end-dimensions.70447/
- https://www.nthefastlane.com/honda-k-series-engine-specs-info
- https://www.clubrsx.com/threads/does-anyone-really-know-type-r-cam-specs.162263/
- https://www.k20a.org/threads/collecting-info-on-oem-valve-sizes.71057/
- https://www.k20a.org/threads/k-series-cylinder-spacing.66915/ ; https://speed-talk.com/forum/viewtopic.php?t=8145
- Wikimedia Commons Category:Honda_K_engines https://commons.wikimedia.org/wiki/Category:Honda_K_engines

## 2. Dimensions (mm)
| Item | Value | Source / status |
|---|---|---|
| Bore x stroke | 86 x 86 (1998 cc, square) | Wikipedia K engine; engine-build |
| Deck height | 212 (K24: 231.5) | engine-build.com/strokers/honda-k; Wikipedia |
| Rod length c-c | 139 (R/S 1.62) | engine-build; k20a.org bottom-end thread |
| Piston compression height | 30 | engine-build.com/strokers/honda-k |
| Piston pin | 22 dia | k20a.org bottom-end thread |
| Rod big end bore | 51 | k20a.org bottom-end thread |
| Rod journal dia / width | 48 / 19.8 | k20a.org bottom-end thread (an eBay listing says 45 mm – conflicting, UNVERIFIED; use 48) |
| Bore spacing | 94 (K-series, Honda 94 mm family) | k20a.org cylinder-spacing thread snippet; speed-talk – treat as likely, medium confidence |
| Main journal | ~55 (snippet for F20C/H; UNVERIFIED for K20A) | honda-tech H24 thread snippet |
| Intake valve head | 35 (K20A2 PRB-A01; K24A2 TSX 36) | k20a.org valve-size thread |
| Exhaust valve head | ~30 (UNVERIFIED; K24Z2 31) | k20a.org valve-size thread |
| Valve lift (Type R, at valve) | Low-speed cam ~6.9 IN / 6.5 EX mm; VTEC 12.0–12.3 IN / 10.5–10.8 EX | clubrsx Type R cam thread (forum-quality) |
| Cam duration (Type R) | Intake VTEC mid 224 deg @0.050in /0.483in gross; Exh mid 219 @0.050in/0.422in; intake side lobes ~170-176 @0.050 | clubrsx thread (one of two data sets; forum-quality) |
| Valve lash (cold) | IN ~0.23, EX ~0.26 (Toda spec) | clubrsx thread; stock Honda spec ~0.21-0.25/0.25-0.29 UNVERIFIED |
| Rocker ratio | ~1.7-1.75 | clubrsx thread |
| Compression ratio | Type R 11.5:1; RSX-S 11.0:1; Civic Si/K20A3 9.8:1 | engine-build; honda-tech |
| Dry weight | 125 kg engine only; 183 kg with gearbox | Wikipedia K engine |
| Overall L x W x H | UNVERIFIED. Estimate for modelling: length (across transverse, belt to flange) ~620-650, width (front-back) ~500-520 incl. manifold/header, height sump-to-cover top ~ 590-620. Derived from 94*4 bore pitch + ends and deck 212; measure from shot-01/12. |
| Oil pan depth, mounts, bellhousing bolt pattern | NOT FOUND with citation. Pan is a two-piece: aluminium upper pan (bolted to the block, ladder/crank-case stiffener) + shallow stamped steel/alu lower pan, approx 70-90 mm deep (UNVERIFIED, visual). Mounts: transverse – RH (passenger side, intake/timing-chain end) engine mount on timing-cover-end bracket, LH on transmission case, rear torque mount on lower rear; ~3-4 mount points (visual, UNVERIFIED). Bellhousing: Honda K-series to K-trans pattern, ~6 bolts + dowels (UNVERIFIED). |

## 3. Firing order / phasing / VTEC
- Firing order 1-3-4-2 (standard Honda 4-cyl; cyl 1 at timing-chain (RH/passenger) end of the engine). Source basis: general inline-4; not individually cited – widely known.
- Flat-plane crank: throws 0/180/180/0 (1 & 4 up, 2 & 3 down), 720-deg cycle, 180-deg firing interval. K20A has 5 main bearings (UNVERIFIED count), 8 counterweights typical (UNVERIFIED).
- No balance shafts in K20A (K24 has; K20A none – UNVERIFIED, search snippets mention balance-shaft oil passages only on K24 blocks).
- i-VTEC: intake cam has VTC phasing (oil-pressure vane actuator, bolted at the intake cam sprocket) and 3-lobe-per-cylinder-pair VTEC rockers; exhaust has VTEC too on K20A2/Type R (K20A3 / Z3 only intake). 3 lobes on intake cam per cylinder (low, mid-lift, low) and on exhaust cam. Cam timing from clubrsx: exhaust opens ~45 BBDC, closes ~15 ATDC (their correction); intake VTEC open ATDC12 values not reliable. VTEC engage ~5,800-6,000 rpm (forum snippets), redline 8,400-8,600 rpm (hpacademy snippet https://www.hpacademy.com/technical-articles/honda-k20-history/). Tooth counts: cams on a single roller chain driven by crank sprocket (chain tensioner on the RH side; cam sprockets bigger = 2:1).

## 4. Visual identification guide (from shots)
- Cam cover (valve cover): glossy/wrinkle-finish RED crinkle paint on Type R / Type S (K20A2); black on K20Z3/Si; the cover is narrow, rectangular with cut-outs, a silver chrome/aluminium oil filler cap (black on some), silver metal strip across the front with several screws. Cast-in 'HONDA' on the cover face (top silver strip on JDM Type R). Plug-hole tops are covered.
- Coil-on-plug cover: a separate flat silver plastic cover over the 4 coils, embossed 'HONDA' in raised letters with a red/chrome 'i-VTEC' badge; has 3-4 dome-head fasteners, three raised ribs/lines across it; sits on the intake-side half of the cam cover.
- Intake manifold: 4 long curved runners, silver cast aluminium plenum + black plastic on RSX/Si; on Type R the manifold is a silver/aluminium plenum with big throttle body pointing front; runner pattern curved over the top. Throttle body ~60-64 mm (nthefastlane).
- Exhaust manifold: 4-2-1 stainless/cast, short; pointing to the rear of the car; catalyst wrapped in heat shield.
- Head: silver as-cast aluminium; 4 hollow cam-tower bolt columns visible with cams exposed when cover off; rocker arms in a row; chain/belt covers: left (timing chain) end of engine is a cast alu timing cover with the thermostat housing/ water pump housing; front shows black plastic belt cover and pulleys (crank pulley bottom, alternator, A/C compressor, PS pump, water pump).
- Block: silver die-cast with cast-iron sleeves, closed siamese deck on K20A (semi-open?), the lower block has deep skirt with ladder bearing cap; oil filter sits low at the front/rear, a black filter can; oil pan cast aluminium with ribs.
- Accessories: alternator on top-left, A/C compressor lower, oil cooler / dipstick on right side, black ribbed hoses to coolant and vacuum lines, orange/black connectors on the coil wiring harness, red Honda fuse boxes nearby; the engine typically carries a large black air intake pipe to the left.
- Finishes: red crinkle (cam cover) + raw cast silver (head, block, intake) + black rubber hose + black ribbed plastic.

## 5. Screenshot captions
- `/Users/nicolas/.hermes/cache/scratch/engine-research/inline4/shot-01-k20a-engine01.png` — https://commons.wikimedia.org/wiki/File:Honda_K20A_Engine_01.JPG — TOP/3-4 front-right: red wrinkle-finish cam cover, silver 'HONDA / i-VTEC' plastic coil cover, silver intake plenum + runners, hoses, bay context
- `/Users/nicolas/.hermes/cache/scratch/engine-research/inline4/shot-02-itr-engine.png` — https://commons.wikimedia.org/wiki/File:2006_Honda_Integra_Type_R_engine.jpg — Engine bay from intake/air-box side: black airbox, battery, red cam cover top – shows packaging only
- `/Users/nicolas/.hermes/cache/scratch/engine-research/inline4/shot-03-itr-bay.png` — https://commons.wikimedia.org/wiki/File:2006_Honda_Integra_Type_R_engine_bay.jpg — Full engine bay overview, transverse layout
- `/Users/nicolas/.hermes/cache/scratch/engine-research/inline4/shot-04-itr-side.png` — https://commons.wikimedia.org/wiki/File:2006_Honda_Integra_Type_R_engine_side.jpg — Side view in bay (belt/accessory or intake side)
- `/Users/nicolas/.hermes/cache/scratch/engine-research/inline4/shot-05-k20-head-ivtec.png` — https://commons.wikimedia.org/wiki/File:K20_head.jpg — Head close-up: cam towers, VTEC rocker arms, VTC area
- `/Users/nicolas/.hermes/cache/scratch/engine-research/inline4/shot-06-itr-mugen.png` — https://commons.wikimedia.org/wiki/File:Honda_Integra_Type_R_Mugen_Engine.jpg — Tuned K20A with Mugen parts: header/intake/cover variants
- `/Users/nicolas/.hermes/cache/scratch/engine-research/inline4/shot-07-civic-r-motor.png` — https://commons.wikimedia.org/wiki/File:Honda_Civic_R_Motor.JPG — EP3/FN2 Civic Type R engine, cover + manifold
- `/Users/nicolas/.hermes/cache/scratch/engine-research/inline4/shot-08-ivtec-motor.png` — https://commons.wikimedia.org/wiki/File:I-VTEC_Motor.jpg — i-VTEC engine overview
- `/Users/nicolas/.hermes/cache/scratch/engine-research/inline4/shot-09-k20z3.png` — https://commons.wikimedia.org/wiki/File:Honda_K20Z3_Engine.jpg — K20Z3 (Civic Si) – black cam cover variant for contrast, same architecture
- `/Users/nicolas/.hermes/cache/scratch/engine-research/inline4/shot-10-bare-block.png` — https://commons.wikimedia.org/wiki/File:Honda_Heritage_Museum_(Marysville,_Ohio)_-_Accord_2.4L_inline_4-cyl_aluminum_engine_block.jpg — Bare aluminium K-series blocks: bore spacing, siamese bores, open water jacket top, bolt bosses, finish (K24 deck; K20 is shorter)
- `/Users/nicolas/.hermes/cache/scratch/engine-research/inline4/shot-11-k24w1-rear.png` — https://commons.wikimedia.org/wiki/File:Honda_K24W1_engine_from_a_Honda_Accord,_rear.jpg — REAR/transmission flange side & exhaust (same K architecture)
- `/Users/nicolas/.hermes/cache/scratch/engine-research/inline4/shot-12-k24w1-front.png` — https://commons.wikimedia.org/wiki/File:Honda_K24W1_engine_from_a_Honda_Accord,_front_side.jpg — FRONT/accessory side: pulleys, covers
- `/Users/nicolas/.hermes/cache/scratch/engine-research/inline4/shot-13-k24a-01.png` — https://commons.wikimedia.org/wiki/File:Honda_K24A_Engine_01.JPG — 3/4 view, K24A bare-ish engine (no K20 difference outside deck height)
- `/Users/nicolas/.hermes/cache/scratch/engine-research/inline4/shot-14-k24a-02.png` — https://commons.wikimedia.org/wiki/File:Honda_K24A_Engine_02.JPG — Second 3/4 view
- `/Users/nicolas/.hermes/cache/scratch/engine-research/inline4/shot-15-ahresty-castings.png` — https://commons.wikimedia.org/wiki/File:Al_casting_parts_for_HONDA_engine_by_Ahresty.jpg — Cast head/block/cam cover/intake manifold/chain-cover raw castings: silver castings, red cam cover, 4-runner intake
- `/Users/nicolas/.hermes/cache/scratch/engine-research/inline4/shot-16-k-head-info-0.png` — https://iconicauto-design.com/pages/honda-k-series-cylinder-head-information — Head info page top (cam/lost-motion diagrams)
- `/Users/nicolas/.hermes/cache/scratch/engine-research/inline4/shot-17-k-head-info-900.png` — https://iconicauto-design.com/pages/honda-k-series-cylinder-head-information — Bare head: 4 tall hollow cam-tower bolt columns, rocker arms, cams
- `/Users/nicolas/.hermes/cache/scratch/engine-research/inline4/shot-18-k20a-shortblock-0.png` — https://www.speedfactoryracing.net/products/oem-honda-k20a-short-block-900hp-capable-built-by-speedfactory-racing — Short block/crank/pistons product page
- `/Users/nicolas/.hermes/cache/scratch/engine-research/inline4/shot-19-enginebuild-k20a-0.png` — https://engine-build.com/engines/honda/k-series/k20a-jdm-type-r — Spec page (text, not imagery)

Note: only shots 01-15 are direct photos; 16-19 are page captures. No Honda press cutaway diagram was captured (not reachable with usable image sources). No rear, exhaust-header close-up, piston/crank or oil pan images from K20A directly; K24W1 front/rear and K24A shots stand in (same architecture except deck height and balance shafts).
Visual descriptions above were derived from reading shot-01, -02, -10, -17 directly; other captions are by file title and should be re-verified on viewing. Several statements in section 4 are from general knowledge and flagged UNVERIFIED in tables where relevant.
