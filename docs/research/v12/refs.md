# Authoritative specs — BMW N73B60 6.0 L 60° V12

Decision supported: a realistic procedural Three.js V12 at the repo's existing fidelity bar (see `README.md` + `docs/research/v8.md` in `/Users/nicolas/Documents/github/engine`: fully procedural geometry, measured mechanism check, cutaway/exploded views, PBR materials, ~3k draw-call budget). Read-only on the repo; all output here.

Retrieval route: **TinyFish MCP `search` then `fetch_content` first** (all factual pages below came via that route); `web_search`/`web_extract` were **not used**; no fallback was needed. Wikimedia/Commons images and the BMW training PDF were downloaded directly with Python `urllib` as permitted for actual image assets. Headless only: no GUI browser, no focus-taking app, no `npm run dev`.

## Primary source

BMW Group technical training, **N73 Engine (ST047, 2003 System Diagnosis, "N73 Engine.qxd")**, E66 760Li MY2003:
- PDF: https://ia800902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST047%202003%20System%20Diagnosis/1%20N73%20Engine.pdf (45 pages)
- OCR text: https://archive.org/stream/BMWTechnicalTrainingDocuments/ST047%202003%20System%20Diagnosis/1%20N73%20Engine_djvu.txt
- Duplicate workbook (ST042): https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST042%20E65%20Complete%20Vehicle%20(Part%202)/04_N73%20Engine%20Workbook.pdf

Corroboration: https://en.wikipedia.org/wiki/BMW_N73 ; https://australiancar.reviews/bmw-n73-engine-2003-on ; https://ia-euro.com/pages/bmw-n73 (aggregates BMW service info).

## Numeric reference table

| Parameter | Value | Confidence / source |
|---|---|---|
| Configuration | 60° V12, naturally aspirated | **High** — BMW training p.4 "12 cyl. V / 60°"; Wikipedia infobox |
| Variant | N73B60 (5,972 cc); N73B68 = 6,749 cc (92 × 84.6) in Rolls-Royce Phantom | **High** — BMW training p.4; Wikipedia versions table; BaT N73B68 listing |
| Bore × stroke | **89 × 80 mm** | **High** — BMW training p.4; Wikipedia; australiancar.reviews |
| Displacement | **5,972 cc (497.7 cc/cyl)** | **High** — BMW training p.4. Computed check: 12 × π/4 × 89² × 80 = 5,972.3 cc ✓ |
| Bore spacing (cylinder pitch) | **98 mm** (M73B54: 91) | **High** — BMW training p.4. Six bore centres span 5 × 98 = 490 mm; block length is longer by end overhangs |
| Crank main journal dia | 70 mm (M73: 75) | **High** — BMW training p.4 |
| Conrod big-end dia | 54 mm (M73: 48) | **High** — BMW training p.4 |
| Connecting rod c-c length | **UNVERIFIED.** One lead: an aftermarket listing describes "135 mm forged connecting rods" for N73/N73B60/N73B68 (OE 11247589533) — https://www.alibaba.com/product-detail/Engine-Connecting-Rods-Forged-for-BMW_1601196384217.html . No BMW document gives c-c. Treat 135 mm as a plausible *placeholder*, not a sourced fact. | **Low** |
| Crank throws / mains / counterweights | **6 throws, 7 mains (#7 = thrust), 12 counterweights (2 per throw), forged steel** | **High** — BMW training p.38 (screenshot shot-22) |
| Crank throw phasing | **Derived, not stated**: the firing order pairs cylinders into six throws in the sequence 1&7, 5&11, 3&9, 6&12, 2&8, 4&10 — i.e. classic inline-six throw order 1-5-3-6-2-4 — with the second bank's mate 60° later in the cycle. Six throws therefore sit at 0/120/240/0/120/240° (mod 360) with a 60° bank stagger, giving even 60° firing events. Leading/trailing bank depends on rotation direction; not specified. | **Medium (deduction from primary firing order + 6 throws + 60° V)** |
| Firing order | **1-7-5-11-3-9-6-12-2-8-4-10** (banks: 1–6 and 7–12) | **High** — BMW training p.4; ia-euro; manualslib |
| Firing interval | 720°/12 = **60° crank**, alternating banks | **High (computed)** |
| Valvetrain | **DOHC, 4 valves/cyl = 48V**; Valvetronic (variable intake lift) + double VANOS; one roller timing chain per bank, separate oil-pump chain | **High** — BMW training pp.4, 15, 19–23; Wikipedia; ia-euro |
| VANOS adjustment range | Intake 63°, exhaust 60° relative to crank | **High** — BMW training p.23; Wikipedia |
| Valve diameters | Intake **35 mm**, exhaust **29 mm** | **High** — BMW training p.4 |
| Valve lift | Intake **0.30–9.85 mm** (Valvetronic), exhaust **9.7 mm** | **High** — BMW training p.4/pp.17–20; Wikipedia |
| Valvetronic actuation | One motor + control module + position sensor per head; eccentric shaft, intermediate levers; min→max lift in ~300 ms | **High** — BMW training pp.19–20 |
| Redline / max engine speed | **6,500 rpm** (idle 550 rpm) | **High** — BMW training p.4 ("Maximum engine speed 6500"); Wikipedia |
| Power / torque | 320 kW / 438 hp @ 6,000 rpm and 600 Nm @ 3,950 rpm in BMW training p.4; later BMW emissions data gives 327 kW / 445 hp. Conflict is documentation-era, not measurement error. Model should use ~6,000 rpm power peak, 6,500 rpm limiter. | **High** ( BMW training) / **Medium** (327 kW) |
| Compression ratio | 11.3:1 | **High** — BMW training p.4 |
| Direct injection | 50–120 bar; first production V12 with gasoline DI; first BMW engine combining DI with Valvetronic | **High** — BMW training p.3–4; Wikipedia |
| Block / heads materials | One-piece **open-deck Alusil** (Al-Si) crankcase, etched bores; gravity die-cast **aluminium** heads; **magnesium shell** intake manifold with separate chamber per bank; plastic cam covers | **High** — BMW training pp.8, 15–16, 37–38; australiancar.reviews |
| Intake architecture | **Two separate plenums**, one per bank, each with its own throttle valve, air cleaner (≈10.5 L each), pressure sensor and resonance chamber — not one central plenum | **High** — BMW training pp.6–9 |
| Exhaust | Cast/manifold-integrated catalytic converters close to engine, one manifold per bank (cyl 1–6 and 7–12) | **High** — BMW training p.10 |
| Accessory drive | **Two belts off the crank pulley**: 6-rib main (water pump, alternator 180 A liquid-cooled, deflection pulley, power steering/dynamic-drive pump, tensioner) and 4-rib A/C (A/C compressor + tensioner). Starter 2.0 kW under right exhaust manifold. | **High** — BMW training p.14 |
| Flywheel | Laminated lightweight, ring gear also speed/position/misfire wheel, **320 mm diameter**; axial torsional damper | **High** — BMW training p.39 |
| Weight | **280 kg** (fully assembled as measured by BMW) | **High** — BMW training p.4; australiancar.reviews; ia-euro. (mymotorlist says 230 kg — rejected as uncited) |
| Overall L × W × H | **UNVERIFIED for the bare engine.** Searches returned only E65/E66 car dimensions (e.g. 5,169 × 1,902 × 1,492 mm) — not engine dimensions. Do not present car figures as engine figures. For scale use bore pitch 98 mm × 6 cylinders + overhangs; external envelope estimate is a modelling choice, not a sourced spec. | **None** |
| Oil / coolant capacity | 8.5 L oil with filter; 14.94 L coolant | **Medium-High** — ia-euro citing BMW service info and training |

## Modelling implications (repo fidelity bar)

- Use 89 × 80 mm, 98 mm bore pitch, 60° bank angle, six throws / seven mains, two cams per head (four total), 48 valves, 6,500 rpm limiter, 1-7-5-11-3-9-6-12-2-8-4-10 firing order.
- Build **two separate intake plenums** with six runners each and twin throttle bodies — this is the most recognisable N73 feature and differs sharply from the repo's single-plenum V8.
- Exterior shells: silver/grey cast or magnesium intake, black plastic cam covers with coil sleeves, two-belt front drive with visible tensioners, exhaust manifolds with cat close to head. Cutaway should expose 6 throw / 12 rod mechanism, roller chains per bank and Valvetronic eccentric shafts.
- Honest gaps to carry into code comments: rod c-c (use ~135 mm placeholder, flagged), overall envelope, bank-side rod stagger, exact crank-throw lead/trail direction.
