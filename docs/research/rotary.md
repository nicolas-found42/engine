# Mazda 13B-MSP Renesis (RX-8) + 13B-REW (RX-7 FD) reference notes
Verified = cited number found in a fetched source. UNVERIFIED = recall/derived/forum-only; treat as tunable.

## 1. Sources
- Mazda Wankel engine (Wikipedia): https://en.wikipedia.org/wiki/Mazda_Wankel_engine
- Wankel engine (Wikipedia): https://en.wikipedia.org/wiki/Wankel_engine
- Renesis workshop manual (parts list/overhaul): http://foxed.ca/rx7manual/manuals/renesis%20rotary%20engine%20workshop%20manual.pdf (text saved renesis_manual.txt)
- RX8Club "Advanced Renesis tech": https://www.rx8club.com/series-i-tech-garage-22/advanced-renesis-tech-99617/
- RX8Club "RENESIS dimensions?": https://www.rx8club.com/general-automotive-49/renesis-dimensions-5168/
- RX7Club "13b Dimensions": https://www.rx7club.com/rotary-car-performance-77/13b-dimensions-rotor-width-apex-apex-seal-distance-226912/
- engine-build.com Renesis: https://engine-build.com/engines/mazda/rotary/renesis-13b-msp
- Mazda USA RX-8 spec sheet (redline 9000 rpm MT): https://portal.mazdausa.com/m176/MusaWeb/musa2/pdf/specs/specs_RX8.pdf
- NASA kinematics (apex seal): https://ntrs.nasa.gov/api/citations/20100036253/downloads/20100036253.pdf ; Bath: https://purehost.bath.ac.uk/ws/portalfiles/portal/169788276/2018_01_1452_MT_edits_29_Jan_2018.pdf
- Images: Wikimedia Commons (file URLs in section 5).

## 2. Real geometry / data
| Item | Value | Source / status |
|---|---|---|
| Layout | 2 rotors, 2 x 654 cc = 1308 cc | https://en.wikipedia.org/wiki/Mazda_Wankel_engine, engine-build.com (verified) |
| Generating radius R (rotor centre to apex) | 105 mm | RX7Club + RX8Club dims thread (verified, forum) |
| Eccentricity e | 15 mm | derived: K=R/e=7; consistent with 654 cc (script). RX8Club thread says Renesis eccentricity/R/width identical to 13B (verified); e itself not stated numerically there |
| Rotor/trochoid width B | 80 mm (13B "80mm thick rotors") | https://en.wikipedia.org/wiki/Mazda_Wankel_engine, RX8Club (verified). Renesis rotor slightly different width but housings same (RX8Club advanced tech) |
| Chamber displacement | 3*sqrt(3)*e*R*B = 654.7 cc | script (matches 654 cc) |
| Housing curve | major semi-axis R+e=120 mm, minor R-e=90 mm (240x180 mm envelope, theoretical, ignoring seal-radius oversize) | derived by script; UNVERIFIED vs real drawing |
| Rotor flank mid-point radius (min) | R-2e = 75 mm from rotor centre; apex-apex chord R*sqrt3=181.9 mm | derived by script |
| Shaft:rotor ratio | 3:1 (rotor turns once per 3 shaft turns; cycle = 1080 deg shaft) | Bath PDF (verified), RX7Club |
| Gears | stationary (external) gear : rotor internal gear = 2:3; pitch radii 2e=30 mm / 3e=45 mm (derived). Tooth counts 34/51 per forum guess, UNVERIFIED (task hint 78/52 does NOT fit 2:3 and is rejected) | RX7Club |
| Compression ratio | Renesis 10.0:1; 13B-REW 9.0:1 (rotor part listing) | engine-build.com; mazdatrix https://mazdatrix.com/product/rotor-13b-93-95-twin-turbo/ |
| Min chamber volume | V/(CR-1): 72.7 cc (10:1), 81.8 cc (9:1) | derived |
| Rotor phase | rotors' eccentric lobes 180 deg apart on shaft (UNVERIFIED by fetched source; standard 2-rotor; manual mentions two lobes via speed.academy "2 cams clocked in 2 different planes") | https://speed.academy/rotary-engine-teardown-13b-disassembly/2/ |
| Firing interval | 180 deg shaft (each rotor fires once per shaft turn, offset 180) -> 6 events per 1080; derived |
| Redline / power | 9000 rpm MT redline; 232 hp @8500, 159 lb-ft @5500 (high-power) | Mazda USA sheet, engine-build.com (verified) |
| Weight | 112 kg Renesis w/ accessories excl. airbox etc. | https://en.wikipedia.org/wiki/Mazda_Wankel_engine (verified) |
| Length | housings stack ~12 13/16 in = 325 mm (Renesis; UNVERIFIED, Facebook) | https://www.facebook.com/groups/372967990728763/posts/1839416494083898/ |
| Overall L/W/H | not found; estimate stack 325 mm x ~ 240x180 mm housing + accessories: UNVERIFIED | |
| Housing thicknesses | not found. Width of rotor housing ring = 80 mm; manual lists apex seal height std 5.3 mm (min 4.3), groove clearance 0.042-0.077 mm, spring 5.4 mm | manual (verified) |
| Port timing Renesis | primary intake opens 3 deg ATDC, closes 65 deg ABDC (60 low power); exhaust (side ports, 2 per rotor, 47% bigger area than 13B peripheral) closes 3 deg BTDC; no overlap | RX8Club advanced tech (verified; degree convention probably eccentric-shaft? UNVERIFIED) |
| Port timing 13B (peripheral) | primary intake opens 32 ATDC, closes 50 ABDC; exhaust closes 48 ATDC | same (verified) |
| Exhaust open angle, secondary intake | not found: UNVERIFIED | |
| Ignition | 2 plugs/rotor (leading + trailing), 4 coils on Renesis; exact angular plug positions NOT found (plugs sit near minor-axis region on top of each rotor housing, leading toward intake side): UNVERIFIED | |
| Stack order | front cover, front housing, front rotor housing, intermediate housing, rear rotor housing, rear housing; tension bolts through stack; stationary gears front+rear | manual parts list (verified), shot-12/16 |
| Seals | per rotor: 3 apex seals+springs(short/long), 3 side seals+springs, 3 corner seals+plugs+springs, side pieces | manual (verified) |
| Renesis vs 13B | rotor more triangular, intake ports 40% bigger, side exhaust, variable intake | RX8Club (verified) |

## 3. Parametric formulas (verified numerically by wankel_kinematics.py in this folder; python3 -I)
theta = eccentric-shaft angle; phi0 = rotor phase (per rotor: rotor 2 lobe at theta+180 deg).
- Rotor centre: C(theta) = e*(cos theta, sin theta)   (for rotor 2 use theta+pi)
- Rotor rotation: phi = theta/3 + phi0 (same direction as shaft)
- Apex k (k=0,1,2): A_k = C + R*(cos(phi+2*pi*k/3), sin(phi+2*pi*k/3))
- Housing epitrochoid (apex path), t=theta/3: x = R cos t + e cos 3t ; y = R sin t + e sin 3t. Script: apex-on-curve error 3.6e-14 mm for all 3 apexes over 1080 deg.
- Rotor flank: inner envelope of the housing curve (flank mid at R-2e=75 mm); draw flank as 3 arcs connecting apexes bulging outward, with apex seal tip radius; 3 rotor internal gear ring radius 3e=45 mm pitch.
- Pitch-circle check: rotor gear pitch 3e at 1/3 angular speed gives e per rad = centre speed (script).
- Chamber volume swing: V=3*sqrt3*e*R*B (654.7 cc); Vmax-Vmin = V.
- In three.js: rotor mesh position = (e cos th, e sin th, z_k), rotation.z = th/3 + phi0; eccentric lobe on shaft at (e cos th,e sin th); stationary gear at origin.

## 4. Visual identification guide
- Sandwich: a tall oval (epitrochoid ~2:1.5 aspect) cast housings stacked axially; rotor housings are thin-looking (80 mm) plates with big visible coolant passages; intermediate housing between them; front/rear side housings thicker, with small boss for plugs; Renesis: side ports in side/intermediate housings.
- Tie bolts: a ring of ~long through-bolts around the whole perimeter of the oval (shot-16 shows the bolt/coolant hole ring); finish: silver aluminium (Renesis/13B side housings, rotor housings often cast iron/aluminium with silver-grey finish; unpainted).
- Eccentric shaft with 2 lobes at 180 deg, ends out of front (pulleys/crank angle sensor, oil metering pump on front) and rear (flywheel/AT counterweight); sump below (shot-04, shot-02).
- Renesis bay: black plastic cover with red centre panel "RENESIS MULTI SIDE PORT" + Mazda logo (shot-01, shot-24); 13B-REW: silver intake plenum + twin sequential turbo plumbing, black coil/ECU boxes (shot-05).
- Recognisable: oval housings w/ intake plenum on top, exhaust low on side, no valves/heads, one shaft, 3-lobed rotor with internal gear visible with front cover removed.
(Details in section 4 beyond captions are from direct viewing of shots 01,02,03,04,05,06,11,12,16,18 only.)

## 5. Screenshots (24, local visual refs)
Caption format: file | source URL | feature
- shot-01-renesis-museum-3q.png | https://commons.wikimedia.org/wiki/File:2005_Mazda_RX-8_Renesis_engine.JPG | Renesis RX-8 engine bay, plastic cover on (red centre cover "RENESIS MULTI SIDE PORT"); engine bay exterior look
- shot-02-13b-deutsches-museum-side.png | https://commons.wikimedia.org/wiki/File:Mazda_13B_rotary_engine_Deutsches_Museum.jpg | 13B-era (carb/EFI, Deutsches Museum) engine, front 3/4 view with front cover off showing eccentric shaft nose, rotor, housing bolt ring
- shot-03-13b-deutsches-museum-3.png | https://commons.wikimedia.org/wiki/File:Mazda_13B_rotary_engine_Deutsches_Museum_3.jpg | Same museum engine, other 3/4 angle: intake manifold, exhaust elbow, fan, belt pulleys, aluminium finish
- shot-04-13b-front-deutsches-museum.png | https://commons.wikimedia.org/wiki/File:Mazda_13B_rotary_engine_front_Deutsches_Museum.jpg | Museum engine straight-on front view: epitrochoid housing outline, rotor with internal gear, stud ring, sump below
- shot-05-13b-rew-bare.png | https://commons.wikimedia.org/wiki/File:Mazda_13B-REW_rotary_engine.jpg | 13B-REW RX-7 FD engine bay top view (intake plenum, turbo plumbing, alternator, coil/plug covers, strut brace)
- shot-06-13b-rew-bare-2.png | https://commons.wikimedia.org/wiki/File:Mazda_13B-REW_rotary_engine2.jpg | 13B-REW second top view, strut-brace labelled RX-7 variant of shot-05
- shot-07-rx8-engine-bay.png | https://commons.wikimedia.org/wiki/File:Mazda_RX8_engine.jpg | RX-8 engine bay (Wikimedia "Mazda RX8 engine.jpg", not individually inspected)
- shot-08-rx8-engine-bay-wide.png | https://commons.wikimedia.org/wiki/File:2004_Mazda_RX-8_Engine_Bay.jpg | RX-8 engine bay wide, hi-res (not individually inspected)
- shot-09-rx8-bay-cover-off.png | https://commons.wikimedia.org/wiki/File:Mazda_rx-8_engine_bay_with_cover_removed.jpg | RX-8 engine bay with cover removed (not individually inspected)
- shot-10-rx7-engine-bay.png | https://commons.wikimedia.org/wiki/File:Mazda_RX7_engine.jpg | RX-7 engine bay (not individually inspected)
- shot-11-13b-henryford.png | https://commons.wikimedia.org/wiki/File:Henry_Ford_Museum_August_2012_69_(1986_Mazda_Wankel_rotary_engine).jpg | Mazda display: three cutaway/stand-mounted rotary engines incl. turbo with intercooler "TURBO", fan, alternator, gearbox bell
- shot-12-disassembled-nara-1.png | https://commons.wikimedia.org/wiki/File:DISASSEMBLED_MAZDA_ROTARY_ENGINE_-_NARA_-_17476351.jpg | NASA-Lewis b/w: two 12A-class rotor housings with coolant passages, side-port holes, plug-hole bosses, and a rotor with internal gear ring
- shot-13-disassembled-nara-2.png | https://commons.wikimedia.org/wiki/File:DISASSEMBLED_MAZDA_ROTARY_ENGINE_-_NARA_-_17476379.jpg | NASA b/w disassembled Mazda rotary engine parts (not individually inspected)
- shot-14-disassembled-nara-3.png | https://commons.wikimedia.org/wiki/File:DISASSEMBLED_MAZDA_ROTARY_ENGINE_-_NARA_-_17476380.jpg | NASA b/w disassembled Mazda rotary engine parts (not individually inspected)
- shot-15-disassembled-nara-4.png | https://commons.wikimedia.org/wiki/File:DISASSEMBLED_MAZDA_ROTARY_ENGINE_-_NARA_-_17476381.jpg | NASA b/w disassembled Mazda rotary engine parts (not individually inspected)
- shot-16-rotor-eunos.png | https://commons.wikimedia.org/wiki/File:Rotary_engine_rotor.jpg | Museum case: rotor housing front face with ring of tie-bolt/coolant holes, rotor with internal gear and apex seals, gold/chrome-looking trochoid wall
- shot-17-wankel-rotors.png | https://commons.wikimedia.org/wiki/File:Wankel_rotors_001.jpg | Wankel rotors photo (not individually inspected)
- shot-18-wankel-schraegbild-exploded.png | https://commons.wikimedia.org/wiki/File:Wankel_Schrägbild.svg | Diagram: rotor in section with eccentric lobe on shaft and stationary-gear stub (not an exploded housing view)
- shot-19-wankel-scheme.png | https://commons.wikimedia.org/wiki/File:Wankel_engine_scheme.svg | Wankel engine scheme SVG (diagram, not individually inspected)
- shot-20-wankel-bewegung.png | https://commons.wikimedia.org/wiki/File:Wankel-Bewegung.svg | Wankel-Bewegung SVG: rotor motion diagram (not individually inspected)
- shot-21-wankel-all-strokes.png | https://commons.wikimedia.org/wiki/File:Wankel-engine-all-strokes.png | All four strokes diagram strip (not individually inspected)
- shot-22-epitrochoid.png | https://commons.wikimedia.org/wiki/File:Epitrochoid-2.png | Epitrochoid curve construction diagram (not individually inspected)
- shot-23-12a-luce.png | https://commons.wikimedia.org/wiki/File:Mazda_Luce_12A_engine.jpg | Mazda Luce 12A engine (not individually inspected)
- shot-24-rx8-engine-room.png | https://commons.wikimedia.org/wiki/File:RX-8_SE3P_ENgine_room.jpg | RX-8 SE3P engine room with Renesis cover, intake box, coolant tank
Missed (no usable page render): workshop-manual PDF pages and speed.academy teardown were blank in browser (deleted). No true exploded-housings diagram, Renesis port-layout diagram, oil metering pump or coil close-up captured; rely on shots 12/16 for housing/rotor and section 2 text for ports.
