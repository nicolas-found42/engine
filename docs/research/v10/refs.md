# BMW S85B50 — authoritative spec sheet for procedural V10 (scratch research)

Evidence boundary: public URLs only. Retrieved 2026-12-03. Route: **TinyFish MCP `search` + `fetch_content` first** (worked; no fallback used). The BMW training PDF and all images were downloaded with `curl`/Python stdlib (TinyFish cannot save files), then read/inspected locally. Wrote only under `/Users/nicolas/.hermes/cache/scratch/engine-research/v10/`.

Confidence key: **P** = first-party BMW training material; **H** = multiple independent secondary sources; **M** = single secondary source; **U** = unverified / conflicting / derived.

## 1. Core geometry

| Parameter | Value | Confidence | Exact source |
|---|---|---|---|
| Configuration | 90° naturally aspirated V10 | **P** | BMW training PDF `03_M-Engines.pdf`, "S85B50 Engine Statistics" table; https://shiftbmw.com/wp-content/uploads/2022/11/03_M-Engines.pdf |
| Bore | 92.0 mm (3.62 in) | **P** | same PDF table; https://en.wikipedia.org/wiki/BMW_S85 |
| Stroke | 75.2 mm (2.96 in) | **P** | same PDF table |
| Displacement | 4,999 cc (5.0 L) | **P** | same PDF table |
| Displacement check | 10 × (π/4 × 92² × 75.2) = **4,998.9 cc** — self-consistent (computed locally) | derived | scratch `phasing.py` arithmetic |
| Bank angle | 90° | **P** | same PDF table; https://australiancar.reviews/bmw-s85-engine-2005-10/ |
| Rod length (c-c) | **140.7 mm** | **M** | https://mywikimotors.com/bmw-s85/ ; https://www.enginedna.com/bmw-s85-engine/ (same figure, likely co-originating). Not in BMW PDF — model value, not first-party. |
| Rod big end | "cracked" forged steel, asymmetrical/narrow; mass 582 g ± 2 g | **P** | BMW PDF "Connecting Rods" |
| Piston | Cast Al alloy, coated skirt, compression height **27.4 mm** | **M** | mywikimotors / enginedna; coating thickness ~10 µm Fe + 2 µm Sn is **P** (BMW PDF "Pistons") |
| Crank | Forged steel, 5 crankpins whose phase **set** is 72° apart; nitro-carburized; integrated primary-chain sprocket | **P** | BMW PDF "Crankshaft" |
| Firing order | **1-6-5-10-2-7-3-8-4-9** | **H** | https://en.wikipedia.org/wiki/BMW_S85 ; https://australiancar.reviews/bmw-s85-engine-2005-10/ ; https://www.bmwblog.com/2020/08/23/bmw-s85-v10-engine/ |
| Firing interval | Uneven, alternating **90° / 54°** (five of each per 720°) | **H** | Wikipedia; bmwblog; forum corroboration that the 90° gap follows bank 1-5 and the 54° gap follows bank 6-10: https://www.hpacademy.com/forum/general-engine-building-discussion/show/odd-firing-v10-exhaust-question |
| Redline / max engine speed | **8,250 rpm** | **P** | BMW PDF "Maximum engine RPM 8250"; Wikipedia "redline is 8,250 rpm" |
| Power / torque | 373 kW (507 PS / 500 hp) @ 7,750 rpm; 520 N·m @ 6,100 rpm | **P** | BMW PDF statistics table; Wikipedia. (bmwblog 2020 says 6,600 rpm for torque — conflict, prefer 6,100.) |
| Compression ratio | 12.0:1 | **P** | BMW PDF; Wikipedia |
| Mass | **240 kg (529 lb)** | **H** | Wikipedia; mywikimotors; enginedna; bmwblog 2020 |
| Overall dimensions | ≈ 29.5 in L × 27 in W × 27 in H ≈ **749 × 686 × 686 mm** (front accessories → bellhousing; heads width; intake top → pan bottom) | **U** | owner measurements relayed by https://www.bmwblog.com/2026/08/24/bmw-s85-v10-swap-candidates-e39-e46-1m-z4/ — no factory dimension table found |
| Cylinder offset mentioned by secondary sources | "17 mm offset" (interpretation ambiguous: bank/rod stagger?) | **U** | mywikimotors; enginedna — do **not** model as fact |

## 2. Cylinder head / valvetrain

| Parameter | Value | Confidence | Exact source |
|---|---|---|---|
| Valvetrain | DOHC, **4 valves/cylinder = 40V**, hydraulic bucket ("box") tappets, non-rotating | **P** | BMW PDF "Cylinder Head and Valvetrain", "Hydraulic Valve Actuators"; Wikipedia |
| Camshafts | 4 total (2 per bank), hollow-chill cast GGG60, integral sensor gear | **P** | BMW PDF "Camshaft" |
| Cam drive | **2 single-row timing chains, one per intake cam**; exhaust cams driven **gear-to-gear** from intake cam sprockets. No timing belt. | **P** | BMW PDF "Camshaft Drive"; https://www.unixnerd.co.uk/s85.html |
| VANOS | Double VANOS, intake **60°** and exhaust **37°** crank angle; high-pressure 115 bar pump gear-driven off crank | **P** | BMW PDF "VANOS"; australiancar.reviews |
| Valve diameter intake / exhaust | **35.0 / 30.5 mm**; stem 5 mm | **M** | mywikimotors; enginedna (an aftermarket Supertech listing was checked but its fetched page gives no stock diameter — negative result) |
| Valve lift, stock | **11.7 mm intake / 11.5 mm exhaust**; duration 268°/260° | **M** | mywikimotors; enginedna. Schrick aftermarket 292° intake lists 12.2 mm lobe lift — aftermarket, **not** stock: https://schrick.com/en/BMW-S85-2920-right-intake-camshaft-0473E1921-R0/0473E1921-R0 |
| Valve materials | Intake one-piece X45CrSi9-3; exhaust friction-welded X45CrSi9-3 stem + NiCr20TiAl head | **P** | BMW PDF "Valves"; australiancar.reviews |
| Head / cover | One-piece aluminium head per bank; **one cast-aluminium cover per bank (2 total)** | **P** | BMW PDF "Cylinder Head and Valvetrain", "Cylinder Head Cover" — see notes.md re "4 cam covers" |

## 3. Induction, exhaust, lubrication

- **10 electronically actuated individual throttle bodies**, one per cylinder, two actuator motors (one per bank), shafts per bank (**P**: BMW PDF "Throttle Valves"; Wikipedia; australiancar.reviews).
- Plenums: **two separate intake manifolds/plenums**, one per five-cylinder bank (**P** function; appearance documented in screenshots.md). Material visually black textured/coarse (some sources call it CFRP/magnesium) — **U**, see notes.md.
- Exhaust: stainless **hydroformed equal-length 5-into-1** per bank, one near-engine catalyst per bank, 0.8 mm wall (**P**: BMW PDF "Exhaust System"; australiancar.reviews).
- Lubrication: quasi-dry sump, 2 sumps + 2 electric scavenge pumps activated at 0.8 g lateral; 9.3 L oil; 10W-60 (**P**/H: BMW PDF, Wikipedia, unixnerd, mywikimotors).
- ECU Siemens MSS65 / "MS S65" with ionic-current knock sensing (**P**: Wikipedia, BMW PDF, bmwblog).
- Block: Alusil two-piece crankcase split at crank axis + bedplate with cast-iron bearing bridges (**P**: BMW PDF; australiancar.reviews).

## 4. Crank phasing — derived, mechanically consistent (see `phasing3.py`)

Published facts constrain a unique geometry: 90° banks, five shared pins with 72°-spaced phase set, firing order 1-6-5-10-2-7-3-8-4-9, alternating 90°/54° intervals, sequential 1–5 / 6–10 numbering within banks.

Taking the repo's V8 convention (right-bank cylinder axis 45°, left-bank 135°; TDC when `crankAngle + pinPhase = axisAngle`):

- Crankpin phases front→rear: **[0°, 72°, 288°, 144°, 216°]** (global rotation/reflection equivalent). Adjacent throws step +72° / −144°. The **set** is {0,72,144,216,288} = "72° apart" as BMW states; the **front-to-rear order** is not directly sourced (**U**, derived).
- Cylinders 1–5 on the +45° bank, 6–10 on the +135° bank; paired cylinders share the pin at the same index.
- Power (firing) crank angles in 0–720°: **1:45°, 6:135°, 5:189°, 10:279°, 2:333°, 7:423°, 3:477°, 8:567°, 4:621°, 9:711°**.
- Sorted firing sequence by crank angle = published order; successive gaps alternate **90, 54, 90, 54, 90, 54, 90, 54, 90, 54** (sum 720°).
- Bank alternates strictly R-L-R-L; the 90° gap follows a 1–5 cylinder and the 54° gap follows a 6–10 cylinder, matching the forum observation.

Use these values in a `config.js` structured like `src/engines/v8/config.js`: pinPhases per cylinder index, `axisAngle` per bank, `powerAngle` per cylinder, redline 8250, bore 0.092, stroke 0.0752, rodLength 0.1407, crankRadius 0.0376, bankAngle 45°.

## 5. Gaps

- No factory cutaway/section of the rotating assembly, no bare crank or piston photos, and no factory overall-dimension table.
- BMW PDF gives no rod length, valve diameter, or lift; those rest on secondary sites and should be labelled as such in the model UI.
- Plenum material and the "4 cam covers" phrasing conflict with the first-party description; see notes.md.
- One Commons file labelled "BMW M6 engine" appears visually to be a different engine — flagged in screenshots.md, excluded from the S85 caption count.
- `motor-car.net/bmw-engine/item/16086-s85-engine` returned HTTP 404 via TinyFish fetch despite appearing in search; its snippet was not used as evidence.
