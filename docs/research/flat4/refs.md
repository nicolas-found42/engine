# Subaru EJ25 2.5 L DOHC boxer-four — reference specs

Route (per Worker brief): **TinyFish MCP `search` + `fetch_content` first and for all page reading**; no `web_search`/`web_extract` fallback was needed. Public URLs only. Canonical skill read from `/Users/nicolas/Documents/github/skills/skills/research/SKILL.md`. Evidence boundary: `/Users/nicolas/Documents/github/engine` read-only (README + engine contract inspected), writes only to this scratch folder. Headless only; no GUI browser and no `npm run dev`.

Target for the model: **EJ257 / DOHC 16V turbo boxer-four** (EJ25 family). EJ25 family also includes SOHC EJ251/252/253 and DOHC EJ254/EJ255; variant differences are called out below.

## Numeric / mechanical reference

| Item | Value | Confidence | Exact source / note |
|---|---|---|---|
| Configuration | Horizontally opposed flat-four, 4-stroke; 4 valves/cylinder on DOHC variants (EJ25D/EJ254/EJ255/EJ257); SOHC EJ251/252/253 | High | https://en.wikipedia.org/wiki/Subaru_EJ_engine (EJ25 section, "Other Data"); https://mymotorlist.com/engines/subaru/ej25/ (Features) |
| Displacement | 2,457 cc (2.5 L; 149.9 cu in) | High | https://en.wikipedia.org/wiki/Subaru_EJ_engine § EJ25; https://thinktuning.com/subaru-ej25-engine/ § EJ25 Engine Specs |
| Bore × stroke | 99.5 × 79.0 mm (3.92 × 3.11 in) | High | Wikipedia § EJ25; ThinkTuning; https://www.motorreviewer.com/engine.php?engine_id=53; https://mywikimotors.com/subaru-ej25/ |
| Swept volume per cylinder | 614.25 cc (Wikipedia table) | Medium-high | Wikipedia § Other Data, EJ255 column; arithmetic check π/4 × 99.5² × 79 = 614.3 cc |
| Rod length c-c | 130.43 mm (EJ20/EJ family figure; EJ25 rod-to-stroke ratio 1.65 → ≈130.4 mm with 79 mm stroke) | Medium-high, **not a direct EJ257 parts-sheet citation** | Wikipedia § Other Data (Rod Length 130.43 in EJ205 column; Rod-to-Stroke 1.65 in EJ255 column); https://mywikimotors.com/subaru-ej25/ ("rod length remained the same 130.5 mm"); motorreviewer ("Connecting rods length is the same") |
| Piston compression height | 30.7 mm (EJ25; EJ20 32.7 mm) | Medium | motorreviewer; mywikimotors |
| Deck height | 201 mm block deck height (EJ20/EJ25 share block) | Medium-high | Wikipedia § Other Data; mymotorlist; mywikimotors |
| Bore pitch (cylinder centre spacing) | 113 mm EJ/FB family figure | Medium | https://en.wikipedia.org/wiki/List_of_Subaru_engines § FB/CB comparison ("bore pitch … decreased from 113.0 to 98.6 mm"); inferred applicable to EJ (FB derived from EJ), not an EJ25-specific callout |
| Crank / opposed throws | Four separate crankpins, opposed-pair pistons reach TDC together (true boxer, not shared-pin 180° V); pairs phased 180° in the four-stroke cycle. Five main bearings on EJ family. | High for boxer principle, medium for EJ-specific pin geometry | https://en.wikipedia.org/wiki/Flat_engine (boxer vs 180-degree V); https://en.wikipedia.org/wiki/Flat-four_engine (bank firing and 180° intervals); https://en.wikipedia.org/wiki/List_of_Subaru_engines § Subaru EJ engine ("five main crankshaft bearings") |
| Firing order | **1-3-2-4**, even 180° firing intervals; unequal runner lengths on banks 2/4 give the boxer rumble | High | Wikipedia § Other Data; ThinkTuning § EJ25 Engine Specs; https://low-offset.com/subaru/ej25-engine |
| Cam drive | Timing **belt**, not chain; single belt drives cams + water pump; oil pump crank-driven. DOHC = four camshafts (two per bank) at half crank speed. | High | Wikipedia § Other Data + § EJ20X/Y; mymotorlist ("Timing drive: belt"); motorreviewer ("Camshafts are driven by timing belt"); https://en.wikipedia.org/wiki/List_of_Subaru_engines § EJ ("one timing belt") |
| Redline | EJ257: **6,700 rpm** (Wikipedia, low-offset); EJ255 ~6,500 rpm (ThinkTuning; autoindustriya search snippet, page text not usable); NA EJ25D ~6,000–6,500 rpm (UNVERIFIED for exact limit) | Medium-high for 6,700 EJ257; low for NA | Wikipedia § EJ257; low-offset § EJ25 specs; ThinkTuning § EJ255 |
| Valve heads (DOHC EJ257/EJ255) | Intake 36 mm, exhaust 32 mm ("STD" replacement valve diameters) | Medium (aftermarket vendor, not factory service sheet) | https://power-division.com/collections/subaru-ej257?page=1 (GSC2012 intake 36.00 mm, GSC2011 exhaust 32.00 mm) |
| Valve heads (SOHC proxy only) | Intake 1.420 in ≈ 36 mm, exhaust 1.240 in ≈ 31.5 mm; separate EJ22 listing 36 / 31.65 mm | Medium-low; **SOHC only, not DOHC** | https://speedsterowners.com/topic/stock-engine-sheet-for-ej25-25l-subaru-engine; Wikipedia § EJ22 Specifications |
| Valve lift | DOHC stock ~9.6 mm intake / ~9.8 mm exhaust reported by a forum user who measured 06–07 EJ255/EJ257 cams — **UNVERIFIED, low confidence**. SOHC 0.375 in (9.53 mm) IN / 0.310 in (7.87 mm) EX from a forum dyno-sheet thread — SOHC only. | Low / UNVERIFIED | https://forums.nasioc.com/forums/showthread.php?t=1762511 (search snippet only, not fetched); speedsterowners (SOHC) |
| Compression ratio | 9.5–10.1 NA; 8.0–8.4 turbo (8.2 EJ257) | Medium-high | Wikipedia § EJ25; mymotorlist; https://wrenchmastersauto.com/blog/subaru-ej257-engine-specs-power-and-reliability/ |
| Power/torque (EJ257 STI) | 300–310 hp at 6,000 rpm; 393–407 N·m (290–300 lb-ft) at 4,000 rpm | Medium | Wikipedia § EJ257; wrenchmastersauto |
| Dry weight | 130 kg EJ25D/EJ251; 135 kg EJ253/EJ254; 170 kg EJ255; 175 kg EJ257 (another source: 135 kg / 298 lb generic EJ25; Wikipedia EJ22 120 kg) | Medium (variant-dependent) | mymotorlist; motorreviewer; Wikipedia § EJ22 |
| Overall L × W × H | **NOT FOUND / UNVERIFIED.** No authoritative overall envelope was retrieved. Modelling estimate only: bore-centre span 3 × 113 = 339 mm; block ~440–480 mm along crank axis; with heads/intake ~600–700 mm long, ~700–800 mm wide across banks, ~400–500 mm high. Do not present as a sourced spec. | UNVERIFIED estimate | Derived from 113 mm pitch + visual proportions in `screenshots.md`; no service-manual dimension found |
| Oil pan depth, mount locations, bellhousing pattern | NOT FOUND with citation | UNVERIFIED | — |
| Main journal / rod journal diameters, timing tooth counts | NOT FOUND with reliable citation | UNVERIFIED | Wikipedia § Other Data gives no journal diameters or tooth counts |

## Decision inputs

- Use a **realistic procedural EJ257-style DOHC 16V boxer-four**: 99.5 mm bore, 79 mm stroke, 113 mm bore pitch, 201 mm deck, ≈130.4 mm rod c-c, 4 throws phased 180°, firing order 1-3-2-4, four cams at crank/2 driven by a **toothed belt** (not chain/geometry-free).
- Redline 6,700 rpm for the STI-flavoured variant; torque curve should peak low (≈4,000 rpm) rather than emulate the K20's 8,600 rpm character.
- Visual cue set: low wide mirrored heads, black/grey plastic central plenum with four runners, twin black timing-belt covers at the narrow front face, silver finned top-mount intercooler and red valve covers for the STI/EJ257 variant; raw cast-aluminium block/heads, black rubber hoses, yellow-capped reservoirs.

## Tested / negative results

- Fetched Tomei EJ25 technical report for an independent rod-length source: **404 page_not_found** (https://tomeiusa.com/news/Report-EJ25-V1.html). Not usable.
- Commons `Category:Subaru EJ25 engine` contains mis-categorised photos: `Cut-away engine (3287653772).jpg` is a Mazda SKYACTIV-D diesel, `EJ Timing Belt (6821058083).jpg` is an Audi V8 belt, `SUBARU EJ25 i-AVLS.jpg` could not be visually confirmed as Subaru (sign only reads 可変ロッカアーム "variable rocker arm"). Do not use these as EJ25 geometry evidence.
- `File:Subaru EJ251 Engine.JPG` is described by Commons as an EJ251 in an Outback, but visual inspection counted what appear to be six runners/two banks of three, suggesting an EG33 flat-six; treat that file as uncertain (see `screenshots.md`).
- Rate limits from Wikimedia: direct original-image downloads and non-standard thumbnail widths returned HTTP 429/400; serial 960 px thumbnails from the approved size list worked.

## Gaps for the parent to verify independently

1. Exact EJ257 rod length and journal diameters from a Subaru service manual or OEM parts sheet.
2. DOHC stock valve lift and timing events (forum-only figures here).
3. Overall engine envelope dimensions and mount geometry.
4. Which of the SOHC/DOHC/turbo photos best matches the visual target if the parent wants an NA rather than STI EJ25.
