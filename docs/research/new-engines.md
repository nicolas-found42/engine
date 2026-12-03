# Reference research for the ten additional engines

Date 2026-12-03. Ten parallel research leaves read the canonical research skill, used TinyFish
`search`/`fetch_content` as the primary retrieval route (generic search/extract only as declared
fallbacks), downloaded 170+ real reference images headlessly, and inspected each image before
captioning it. The full per-engine notes are in `docs/research/<id>/{refs,screenshots,notes}.md`.
The image files themselves stay outside the repo, in
`/Users/nicolas/.hermes/cache/scratch/engine-research/<id>/` — they are local visual references and
are **not** redistributable with the project. Model decisions below distinguish sourced numbers
from derived or unverified modelling values.

| id | Target and decision | Core sourced numbers | Primary source | Gaps carried into the model |
| --- | --- | --- | --- | --- |
| `inline6` | Toyota 2JZ-GTE, early non-VVT-i. Same block/head as 2JZ-GE, so turbo hardware is a silhouette only. | 86 × 86 mm, 2,997 cc, 93 mm pitch, 219 mm deck, 142 mm rods, throws 0/120/240/240/120/0, firing 1-5-3-6-2-4, DOHC 24v belt, 33.6/29.0 mm valves | Toyota mechanical-tolerances PDF (http://www.2jz.se/application/files/5314/3781/4824/Engine_Mechanical_Tolerances.pdf); https://en.wikipedia.org/wiki/Toyota_JZ_engine | Redline 6,800–7,200 conflicting; overall dimensions and weight unresolved; belt tooth counts |
| `v6` | Toyota 2GR-FE 60° V6. Split pins, Dual VVT-i, 4 cams, chains not belts. | 94 × 83 mm, 3,456 cc, 60° bank, 36.6 mm bank offset, firing 1-2-3-4-5-6, 105.5 mm pitch, 38/32 mm valves, 10.9/10.7 mm lift | Toyota 2GR-FE training doc (https://www.rav4world.com/d1/attachments/pdf/2GR-FE.pdf); crankpin derivation https://combustion-engines.eu/pdf-116947-46153?filename=46153.pdf | Deck height unsourced; rod 147.5 mm aftermarket-only; redline approximate |
| `v10` | BMW S85 5.0 L 90° V10. Ten ITBs, two long cam covers, chain + gear drive. | 92 × 75.2 mm, 4,999 cc, 8,250 rpm, 90° bank, firing 1-6-5-10-2-7-3-8-4-9 with 90°/54° alternating gaps; phases [0,72,288,144,216] | BMW M-Engines training PDF (https://shiftbmw.com/wp-content/uploads/2022/11/03_M-Engines.pdf) | Rod 140.7 mm, valve sizes/lift secondary-only; phasing derived and independently verified by the leaf's `phasing3.py` |
| `v12` | BMW N73 6.0 L 60° V12. Magnesium twin-plenum intake, Valvetronic, two-belt front drive. | 89 × 80 mm, 5,972 cc, 98 mm pitch, 60°, 48 valves, 35/29 mm, firing 1-7-5-11-3-9-6-12-2-8-4-10, 6,500 rpm, 280 kg | BMW N73 workbook p.4/p.38 (https://ia800902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST047%202003%20System%20Diagnosis/1%20N73%20Engine.pdf) | Rod c-c unsourced (135 mm aftermarket lead), envelope and bank stagger unsourced; throw phasing derived |
| `flat6` | Porsche 993 M64 air-cooled 3.6. **Corrected brief: SOHC 12-valve, black composite intake, not DOHC/magnesium.** Finned barrels, 1.6× cooling fan, twin distributors. | 100 × 76.4 mm, 3,600 cc, rod 127 mm, firing 1-6-2-4-3-5, 6,700 rpm limiter, valve 49/42.5 mm, fan Ø279 mm | Porsche 993 Technical Specification Booklet (https://raw.githubusercontent.com/anstack/anstack.github.io/master/static/993/Technical%20-%20993%20Technical%20Specification%20Booklet.pdf); https://www.pca.org/tech/1996-993-engine-specifications | Deck height, rocker ratio and factory max lift unsourced |
| `flat4` | Subaru EJ257-style DOHC 16V boxer-four, belt-driven cams, EJ25 geometry. | 99.5 × 79 mm, 2,457 cc, rod ≈130.4 mm, 113 mm pitch, firing 1-3-2-4, 36/32 mm valves, ~6,700 rpm | https://en.wikipedia.org/wiki/Subaru_EJ_engine; https://thinktuning.com/subaru-ej25-engine/ | Overall dimensions, DOHC lift/timing and journals unsourced; several Commons files mis-categorised and excluded |
| `vr6` | VW 2.8 12V VR6 (AAA), narrow-angle six under one head/cover, chain on transmission side. | 81 × 90.3 mm, 2,792 cc, 15° bank, 164 mm rods, firing 1-5-3-6-2-4 at 120°, 39/34.3 mm valves, ~6,500 rpm | https://en.wikipedia.org/wiki/VR6_engine; https://www.autozine.org/technical_school/engine/VW_VR6_W.html; desaxe derivation from the published 22° journal split | Bore pitch, axial stagger in mm and envelope unsourced; rod offset/tilt signs must be validated against firing TDCs |
| `inline5` | Audi 2.5 TFSI DAZA, 20V DOHC, twin-scroll turbo, 144° firing. | 82.5 × 92.8 mm, 2,480 cc, 88 mm pitch, firing 1-2-4-5-3, pin phases 0/216/144/72/288, 7,000 rpm, valve 33.85/28 mm | Audi SSP 661 (http://superetka.com/ssp/pdf/661_en.pdf); https://www.audi-technology-portal.de/en/drivetrain/engine-efficiency-technologies/audi-tt-rs-coupe-and-roadster-2.5-tfsi-powertrain | Rod length and primary valve table medium confidence; primary width/height unsourced |
| `vtwin` | Harley-Davidson Twin Cam 88, 45° OHV V-twin, knife-and-fork rods on one crank pin. | 95.25 × 101.6 mm, 1,448 cc computed, rod 194.74 mm, 45°, alternating 315°/405° firing, two half-speed cams, 5,500 rpm | https://en.wikipedia.org/wiki/Harley-Davidson_Twin_Cam_engine; https://magazine.cycleworld.com/article/1998/8/1/twin-cam-88 | No factory dimensions/mass, bore spacing or deck; valve sizes from replacement parts |
| `radial9` | Wright R-1820 Cyclone, single-row nine, master + 8 articulated rods, cam ring ~1/8 crank. | 155.6 × 174.6 mm, 29.87 L, 40° spacing, firing 1-3-5-7-9-2-4-6-8 at 80°, 2 valves/cyl, prop gear 0.5625 on -82 | https://en.wikipedia.org/wiki/Wright_R-1820_Cyclone; https://www.williammaloney.com/Aviation/MidAtlanticAirMuseum/AircraftEngines/pages/03WrightCycloneR1820Radial.htm; articulated-rod method https://radialengine.co.uk/master-and-articulated-rods | Rod c-c/knuckle geometry and valve lift unpublished; master rod length is an explicit modelling estimate |

## How these numbers are used

- Every engine uses a `config.js` with a sourced `DIM`, `CYL` and firing table; derived quantities
  (rod length where only aftermarket sources exist, deck height where none exists) are commented
  as modelling approximations, never presented as factory values.
- Uneven-firing engines (`v10`: 90°/54°; `vtwin`: 315°/405°) publish their expected interval table
  in `meta.firing.intervals`; `qa/mechanism.mjs` measures the live scene graph against that table
  instead of assuming even intervals.
- `measureFiringOrder()` must derive firing from piston/valve world transforms, not from the
  phase table used to pose them. The QA suite compares it to the HUD chips for all 13 engines.
- Screenshots were inspected individually by the research leaves; captions in each
  `screenshots.md` name the exact source URL and the visual feature each shot establishes.
  Sources that were bot-blocked, mislabelled or ambiguous were excluded rather than cited.
