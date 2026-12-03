# Notes — visual identification guide, decision rationale, evidence classes

## 1. Visual identification guide (from inspected PNGs)

**Overall silhouette.** One very long, narrow bank (6 cylinders in line) with a single continuous cam cover roughly five bore-pitches long. Cylinder axes at ~93 mm pitch → ~465 mm between cylinder 1 and 6 centres; with end margins the head is roughly 550–580 mm long. Viewed longitudinally in RWD cars: front/accessory end toward radiator, firewall at rear.

**Cam cover / valvetrain exterior.**
- Early non-VVT-i 2JZ-GTE (target): black/dark charcoal cast cover, raised longitudinal ribs, silver raised script **"3000 TWIN CAM 24 VALVES"** (shot-06, shot-07) or **"2JZ-GTE"** (shot-09); Toyota oval emblem near front; black oil-filler cap on one side; perimeter bolts. No VVT-i badge, no ETCS plaque on the early target.
- VVT-i variants: blue/teal metallic (**"3.0G VVTi TWIN CAM 24 VALVE"**, shot-01/03), silver (**"2500 TURBO" + red VVT-i** on 1JZ, shot-05), or silver "24 VALVE" NA covers (shot-08/12). These are distinct variants — don't mix.
- Under the cover (not visible in any downloaded shot): DOHC, two cams each on seven caps, 24 bucket-and-shim tappets, Ø~31 mm buckets; single valve springs; valve stems Ø~5.97 mm. The bare head deck (shot-21) confirms four seats per chamber, two large IN / two smaller EX, central plug, two rows of seven head-bolt holes.

**Materials/finishes.** Block and lower structure: dark rough cast iron, machined silver-grey deck and bearing saddles (shot-28/29). Head, plenum and many brackets: raw/as-cast aluminium, dull silver-grey. Cam cover: black textured powder coat or painted aluminium on early GTE; aftermarket can be blue/teal or polished. Turbine housings and exhaust manifolds: dark cast iron/steel with heat discolouration; compressor housings: bright silver cast aluminium. Hoses: black ribbed rubber or black corrugated vacuum line; aftermarket blue silicone is common but not stock. Belts: black multi-rib serpentine at front; toothed timing belt behind black plastic covers. Fasteners: silver/zinc or dark 12-point cap bolts; factory yellow/green/white paint index marks on main caps (shot-29).

**Distinctive shapes.**
- Six evenly spaced round intake runners from a long cast plenum on one side; throttle body at the front end, with a second small TRAC butterfly upstream on traction-control cars (shot-07).
- Two turbochargers low on the opposite side, one forward and one rearward, each fed by a 3-cylinder manifold; large ribbed charge-air hoses crossing to a side-mounted intercooler (shot-01/06/07).
- Two-piece oil pan (upper alloy + shallow steel lower), deep iron skirt, seven main caps along the bottom.
- Front: large six-hole harmonic damper/crank pulley, several smaller accessory pulleys, black plastic timing cover with circular cam-sprocket bulges. Shot-02 shows an exposed toothed cam pulley — the clearest belt-drive evidence.
- Crank: 12 counterweights in six pairs, seven main journals, six oil-drilled rod pins, bright ground journals vs dark forged webs (shot-22/23).
- Deck: narrow siamese lands between bores with elongated steam/vent slots and coolant holes (shot-28) — a key 2JZ recognition feature vs wider-pitch sixes.

**Accessory layout (front face, left→right varies by market/bay).** Crank damper low centre; alternator, A/C compressor, power-steering pump and idler/tensioner above/around it on one serpentine belt; water pump driven by the timing belt behind the covers. Oil filter on the side of the block with a water-jacketed cooler housing; dipstick near it. Coil packs/plug leads run along the cover; brake/clutch and power-steering reservoirs live on the firewall/strut tower, not on the engine.

## 2. Decision rationale (2JZ-GTE primary, 2JZ-GE fallback)

- Core geometry is exceptionally well sourced: factory 1997 Supra service-data PDF gives bore, valve/stem/lifter/cam/journal dimensions; two independent sources agree on 219 mm deck, 142 mm rods, 34 mm compression height; a 2026 instrumented teardown states 93 mm bore spacing and supplies a self-consistent wall-thickness table; a full crank photo confirms 7 mains/12 counterweights and 120° throw phasing.
- Turbo hardware is model *shape*, not fluid dynamics: two turbine housings, two compressor housings, two 3-into-1 manifolds, cross-over and charge pipes can be approximated from shots 01/06/07. It does not require modelling sequential valve timing internally.
- If the parent decides the sequential plumbing is too costly, the 2JZ-GE fallback keeps 100% of the researched bottom end/head geometry and only swaps pistons/CR, cams and intake/exhaust hardware — low rework. This is the NA DOHC 24v option the brief prefers when turbo hardware is unmodellable.

## 3. Evidence classification

**Tested / verified findings (claim — exact URL — observation — confidence)**
- 86×86 mm square, 2,997 cc, DOHC 24v, belt drive, cast-iron block/alloy head — `https://en.wikipedia.org/wiki/Toyota_JZ_engine`, `https://www.hpacademy.com/technical-articles/everything-about-2jz-gte/`, `https://toyota-global.com/company/history_of_toyota/75years/vehicle_lineage/car/id60006850` — repeated across independent sources — high.
- Deck 219 / rod 142 / compression height 34 mm — `https://engine-build.com/strokers/2jz`, `https://speedingparts.com/i/guides-and-information/model-specific-info/toyota-2jz-pistons.html` — two sources plus arithmetic 43+142+34=219 — medium-high.
- Bore pitch 93 mm, siamese bores ~7 mm land at 86 mm — `https://dsportmag.com/the-tech/dart-iron-eagle-2jz-vs-oem-2jz` §"As for the cylinder wall thickness…" — explicit statement plus measured wall table that recomputes to 93 mm at every bore size — medium-high.
- Factory valve/lifter/cam journal dimensions — `http://www.2jz.se/application/files/5314/3781/4824/Engine_Mechanical_Tolerances.pdf` §ENGINE MECHANICAL (2JZ–GTE), 1997 Supra RM502U — primary service data — high.
- 7 mains / 12 counterweights / 120° throw pairs — `https://motoiq.com/extreme-engine-tech-building-a-high-boost-2jz-with-brian-crower-and-je-pistons-part-1` + `https://photos.motoiq.com/MotoIQ/Tech/2JZ-Engine-Build/i-WWtPZq9/1/L/2JZenginebuild-5-L.jpg` — counted on the actual crank photo — high.
- Bare block 126 lb (57 kg), deck 0.370″ ≈ 9.4 mm — DSPORT Chart A image `https://dsportmag.com/wp-content/uploads/2026/01/block_specs_chart_a-1536x470.jpg` — transcribed from the chart — medium-high.

**Transferable methods (reusable for other research leaves)**
- Wikimedia `Special:FilePath/<File name>?width=1600` + `requests` gives stable, headless, reasonably sized originals when the category page lists exact filenames; always inspect the downloaded file because filenames/vision captions can be wrong.
- TinyFish `fetch_content(..., image_links=true)` on a technical article yields direct CDN image URLs that curl/requests can fetch; several Tomei images 403'd, so treat availability as a separate check.
- Resolve conflicts with arithmetic: bore pitch was settled by recomputing DSPORT's measured siamese-wall table (pitch − bore = wall) instead of trusting forum estimates or a vision model's invented "known" value.
- Always save fetched page text to `evidence/` so a long tool result can be re-parsed locally without re-requesting the API.

**Unverified leads (parent should check)**
- Timing belt tooth count / sprocket diameters / wrap path.
- Exact factory redline and complete-engine mass; overall dimensions conflict by ~200 mm in length.
- Stock valve timing events (single source: MVP FAQ); whether target is interference (MVP says no, meksta says yes).
- Exhaust/intake port sizes, runner lengths, exact accessory bracket geometry.
- 1JZ/2JZ visual substitutes in Commons: useful for JZ-family cues, never for 2JZ-specific measurements.

**Negative results / blockers**
- `speedingparts.com/i/guides-and-information/model-specific-info/toyota-2jz-bottom-end.html` → TinyFish `bot_blocked`; piston page from same host succeeded and carries the needed 219/142/34 numbers.
- `speedwaymotors.com/the-toolbox/2jz-swap-guide…` → `bot_blocked`; only a search snippet with conflicting dimensions survived.
- `toyota-supra.de/repair-manual/a80/2jz-gte-engine/cylinder-head` no longer resolves to the manual (forum homepage); use `2jz.se`'s mirrored factory PDF instead.
- Tomei cam/lobe images → HTTP 403 from direct requests; article text/spec table still usable.
- No authoritative source found listing a single unambiguous factory "engine L×W×H" or redline figure.
- Vision analysis produced two false positives (RB26 image filed as Supra, "piston" image actually rods, "block" image actually crank); all captions were corrected by re-opening the actual files. One vision model invented a 98 mm bore pitch — rejected.

## 4. Gaps in visual coverage

No downloaded image shows: (a) the valvetrain installed with cams and buckets visible; (b) a complete bare OEM block from the side with all seven saddles exposed; (c) an exposed timing belt with both cam sprockets and crank sprocket measurable; (d) the oil pan underside; (e) a true orthographic side/top silhouette of a bare long block. Those can be filled later with service-manual diagrams or a cutaway; current specs do not depend on them.
