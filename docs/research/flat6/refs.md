# Porsche 993 air-cooled 3.6 L flat-six (M64) — authoritative reference specs

Date 2026-12-03. Primary evidence: Porsche "Technical Specifications 993" factory booklet (downloaded locally, `993-technical-spec-booklet.pdf`, text `993-technical-spec-booklet.txt` in this folder). Status key: **V** = verified in a fetched primary/near-primary source; **M** = medium confidence (forum/parts-catalogue or aftermarket cross-reference); **U** = unverified / not found; **X** = contradicted by the evidence.

Route used: TinyFish MCP `search` + `fetch_content` first (public URLs only); Wikimedia Commons images downloaded with Python `urllib` and inspected with vision; no GUI browser, no `npm run dev`, no repo edits.

## 1. Brief items requiring a contradiction flag

| Brief item | Finding | Status |
|---|---|---|
| "DOHC 24V" | **Wrong for the 993.** Factory booklet: "Valve Arrangement per Combustion Chamber: 1 inlet, 1 exhaust suspended in V"; one cam per bank (left cam = cylinders 1–3, right cam = 4–6). Wikipedia 993, motrs.au, tavea, carparts.com.au all say SOHC / 2 valves per cylinder = **12 valves total**. DOHC 24-valve applies to the later **water-cooled 996**, not the air-cooled 993. | **X** |
| "magnesium intake" | **Not supported for the 993.** Factory 993/964 intake stacks are described as plastic composite by multiple parts suppliers; aftermarket parts are sold as aluminium replacements "for the factory plastic intake stacks". Varioram adds *aluminium* intake pipes on top of the plastic manifold from MY96. No source found naming magnesium. | **X / U** |
| "cooling fan ratio" | See §5: **1.6 : 1** fan:crank. | **V** |

## 2. Core geometry

| Parameter | Value | Source / status |
|---|---|---|
| Designation | M64/05 (Carrera RWD), M64/06 (AWD), M64/07/08 (USA), M64/21–24 (VarioRam MY96–98); M64/20 = 3.8 RS; M64/60 = Turbo | Factory booklet p. "Engine Type" table; tavea.de **V** |
| Layout | Rear-mounted, air-cooled, horizontally opposed (boxer) 6, two banks of 3, dry sump | Factory booklet; Wikipedia Flat-six engine **V** |
| Bore | **100.0 mm** (3.94 in) | Factory booklet; motrs.au; auto-data.net; 964uk **V** |
| Stroke | **76.4 mm** (3.01 in) | Factory booklet; motrs.au; auto-data.net **V** |
| Displacement | **3,600 cm³** (219.7 cu in) | Factory booklet **V**. Computed: 6 × π/4 × 100² × 76.4 = **3,600.5 cc** — internally consistent. |
| Compression ratio | 11.3 : 1 (NA); 8.0 : 1 (Turbo) | Factory booklet; motrs.au **V** |
| Cylinder coating | Nikasil (early), Alusil (later); die-cast aluminium cylinders with nickel-silicon running surface | motrs.au; berlinmotorbooks (citing Porsche archive) **V/M** |
| Connecting rod c-c | **127.0 mm** — Pauter lists 127.00 as "stock dimensions"; Rennlist: "stock 964/993 connecting rods which are 127 mm long and use a 23 mm wrist pin"; Pelican forum 964 rods 127.00 mm. 130 mm was a custom/cup-car rod. | **M** (not in factory booklet) |
| Rod journals (aftermarket replicas of stock) | big-end Ø 58.0 mm, small-end Ø 23.0 mm, big-end width 18.75 mm, small-end width ~19.6 mm | lnengineering/Pauter, design911, arlows **M** |
| Rod/stroke ratio | 127 / 76.4 = **1.66** | computed from above **V** |
| Deck height / piston compression height | **NOT FOUND** in factory booklet or fetched sources | **U** |
| Crank main bearings | **8** (revised, more rigid crank vs 964) | tavea.de; berlinmotorbooks **V/M** |
| Firing order | **1-6-2-4-3-5**, even firing at 120° crank intervals (720°/6) | gtsparkplugs; Pelican valve-adjustment article; rennlist; performancedevelopments **V** |
| Cylinder numbering | LHD cars: **1-2-3 = left (driver) bank, 4-5-6 = right bank**; factory booklet: left camshaft = bank 1…3, right camshaft = bank 4…6 | performancedevelopments; factory booklet **V** |
| Opposing crank throws / phasing | Opposed pairs **(1,4), (2,5), (3,6)** reach TDC **together** (boxer: pistons move in/out together), but are **360° apart in the 4-stroke cycle** — one on compression, its partner on overlap. Three pulley marks at 0°/120°/240°; 120° firing spacing. Firing crank angles: 1=0°, 6=120°, 2=240°, 4=360°, 3=480°, 5=600°. | performancedevelopments ("Valve Adjustment"); Wikipedia Flat-six; hinseihanta **V** |
| Crank pin count | Boxer-six: each piston has its own crank pin (Wikipedia distinguishes boxer from 180° V where a pin is shared). For animation, treat each opposed pair as **two pins 180° apart spatially but with the same outward-phase** so both pistons reach TDC at the same crank angle. | Wikipedia Flat-six; renndriver **V/M** |

## 3. Valvetrain

| Parameter | Value | Source / status |
|---|---|---|
| Cam layout | **SOHC: one chain-driven overhead cam per bank**; 2 valves/cylinder, hydraulic lash adjustment (first air-cooled 911 without manual valve adjustment) | Factory booklet; tavea; eleven-engineering; webcamshafts page title "Porsche 993 SOHC 12v" **V** |
| Valve count | **12** (6 intake + 6 exhaust), NOT 24 | Factory booklet; motrs.au; carparts.com.au **V** |
| Intake valve head Ø | **49.0 ± 0.1 mm** (RS 51.5 ± 0.1); VarioRam **50 mm** | Factory booklet "Measuring the Valves"; instant-g; berlinmotorbooks **V** |
| Exhaust valve head Ø | **42.5 ± 0.1 mm** (RS 43.5 ± 0.1); VarioRam **43.5 mm** | Factory booklet; instant-g; berlinmotorbooks **V** |
| Valve stem Ø | 7.92–7.97 mm measured, nominal **8 mm** (earlier 911s used 9 mm) | Factory booklet; instant-g **V** |
| Valve length | intake **110.1 ± 0.1 mm**, exhaust **109 ± 0.1 mm** | Factory booklet **V** |
| Valve seat angle | **45°** | Factory booklet **V** |
| Valve lift (stock) | ~**12.0 mm intake / 11.0 mm exhaust** — Pelican 993 RS thread: aftermarket cams "12.5mm intake lift (stock 12mm), exhaust lift 11.1mm (from 11)". WEB-CAM's 12.37/11.61 mm is an **aftermarket grind**, not stock. | **M** (forum; factory booklet does not state max lift) |
| Valve timing @1 mm stroke | IVO **1° BTDC**, IVC **60° ABDC**, EVO **45° BBDC**, EVC **5° ATDC** | Factory booklet **V** |
| Rocker ratio | **U** — not found; do not assume the inline4's 1.75 | **U** |

## 4. Performance, redline, mass

| Parameter | Value | Source / status |
|---|---|---|
| Power (pre-Vario) | 200 kW / 272 hp @ 6,100 rpm | Factory booklet; motrs.au **V** |
| Torque (pre-Vario) | 330 Nm @ 5,000 rpm | Factory booklet **V** |
| Power (VarioRam) | 210 kW / 285 hp @ 6,100 rpm (PCA says 282 hp @ 6,300; keep 6,100 per factory-derived sources) | tavea, motrs.au, PCA **M** |
| Torque (VarioRam) | 340 Nm @ 5,250 rpm | motrs.au, PCA **V/M** |
| Rev limiter | **6,700 ± 20 rpm** | Factory booklet; PCA **V** |
| Tachometer redline | **6,800 rpm** (VDO centre tach on 1996 993 Carrera) | BringATrailer listings **V** |
| Turbo variants | redline 6,600 rpm | motrs.au **M** |
| Engine weight | **232 kg** (factory booklet, Tiptronic; bigporsche 232 kg; 911specs 239 kg for VarioRam) | **V/M** |
| Overall engine L × W × H | **U** — no sourced engine-only envelope found. Do NOT use the car's 4,245 × 1,735 × 1,300 mm (motrs.au / Commons category) as engine dimensions. | **U** |
| Oil capacity | ~11.5 L dry sump, separate tank, two oil filters | Factory booklet; eleven-engineering **V** |

## 5. Cooling / fan (procedural animation critical)

| Parameter | Value | Source / status |
|---|---|---|
| Cooling type | Air cooling; finned barrels/heads; oil cooler in air flow, thermostatically regulated; 2-stage electric blower | Factory booklet **V** |
| Fan drive | Single axial fan, **V-belt from crankshaft**; **fan and alternator drives are separate** (two belts) | Factory booklet **V** |
| Fan:crank ratio | **1 : 1.60** (fan turns 1.6 × crank). Factory booklet transmission ratio (OCR "?:I60"), service-manual transcription "Crankshaft to fan approx. 1:1.60", Porsche AfterSales Training "Blower ratio = 1.6 to 1" | **V** |
| Fan wheel | **12 air vanes**; Ø **279 mm** (964/993); curved blades on later 964/993 fans (quieter, lower flow) | Porsche AfterSales Training; Rennlist; Pelican forum **V/M** |
| Air delivery | **1,010 L/s at 6,100 rpm** crank | Factory booklet; Rennlist **V** |
| Conflict noted | One blog quotes "2.6 times crank speed" for the 993/964 **alternator** pulley in a high-output-alternator dual-belt discussion — not the fan drive. Treat as irrelevant to fan ratio. | **M** |

## 6. Induction and ignition

| Parameter | Value | Source / status |
|---|---|---|
| Pre-VarioRam intake | Carrying over the late-964 **black plastic composite** manifold; black ribbed plastic airbox; single throttle | instant-g; go-parts; fvd.net **V/M** |
| VarioRam (MY96+) | Variable-length intake; large **aluminium** intake pipes visible on top; 50/43.5 mm valves; vacuum-actuated sleeve, long runners below ~5,000 rpm, short above | tavea; berlinmotorbooks **V** |
| "Magnesium intake" | No support found; treat as a brief error (see §1) | **X** |
| Ignition | **Twin-spark: 12 plugs**, two plugs per cylinder; **two distributors**, one 6-way cap/rotor per plug bank, synchronised by a small **toothed distributor belt**; coils mounted on engine | eleven-engineering; Pelican; rennsportkc; Rennlist how-to **V** |
| ECU | Bosch Motronic M2.10/M2.1 (pre-Vario), M5.2 (Vario/Turbo), hot-film MAF | Factory-derived sources; tavea **V/M** |

## 7. Decision for the procedural model

Build a **realistic, parametrically faithful Porsche 993 M64 3.6 air-cooled flat-six**, at the same fidelity level as the repo's K20A inline-4 and Coyote V8 modules (a `config.js` with DIM/CYL/FIRE/pinXY plus separate geometry modules), with these non-negotiables:

1. **100 × 76.4 mm**, 6 cylinders, 12 valves, **SOHC 1 cam/bank** — reject the brief's DOHC 24V (that is the 996).
2. **Boxer phasing:** pairs (1,4)/(2,5)/(3,6); same outward phase within each pair; pair phases 0°/120°/240°; firing 1-6-2-4-3-5 at 120° intervals; redline 6,700 limiter / 6,800 dial.
3. **Rod 127 mm c-c**, 58 mm big end, 23 mm pin; 8 mains.
4. **Central axial fan ×1.6 crank, 12 curved vanes, Ø ~279 mm**, in a ribbed black shroud with separate alternator belt; black cooling tin and ducts to the finned banks.
5. **Black plastic intake/airbox** (aluminium pipes only if modelling VarioRam), **twin distributors + 12 plug leads**, dry-sump tank remote.
6. Keep unverified numbers (deck height, rocker ratio, engine envelope, exact stock lift) as tunable constants with inline comments.

Scope note: this is research only — the parent owns any repo changes; no repo files were edited.
