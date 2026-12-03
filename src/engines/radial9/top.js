import * as THREE from 'three';
import { roundedBox, ringGeometry, boltField } from '../../kit/geometry.js';
import { DIM, CYL, VALVE_SEAT_R, DEG } from './config.js';
import { V, xf, merge, polar, zCyl, radialCyl, boltCircle, tube, radialQuat } from './util.js';

const rotZ = (theta) => new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), theta - Math.PI / 2);

/** Nine individually registered finned barrels, heads, liners and port bosses. */
export function buildCylinders(e) {
  const m = e.mats;
  const barrel = m.standard(0x292d2f, { roughness: 0.55, metalness: 0.85, envMapIntensity: 0.8 });
  const finMat = m.standard(0x515759, { roughness: 0.34, metalness: 0.96, envMapIntensity: 1.2 });
  const headMat = m.standard(0x23272a, { roughness: 0.5, metalness: 0.75, envMapIntensity: 0.8 });
  const linerMat = m.liner();
  const boltMat = m.darkSteel(0xa2a7a8);
  const brass = m.standard(0xb5924d, { roughness: 0.36, metalness: 1 });

  e.cylinderMats = { barrel, finMat, headMat, linerMat };
  CYL.forEach((c, index) => {
    const g = new THREE.Group();
    g.rotation.z = c.theta - Math.PI / 2; // local +Y is the radial cylinder axis
    e.root.add(g);

    // Tapered steel barrel with a cast root collar; liners stay see-through.
    const body = [];
    body.push(radialCyl(0.081, 0.091, 0.290, 32, true).translate(0, 0.350, 0));
    body.push(radialCyl(0.099, 0.099, 0.028, 32).translate(0, 0.207, 0));
    g.add(new THREE.Mesh(merge(body), barrel));

    const head = [];
    head.push(radialCyl(0.095, 0.105, 0.108, 32).translate(0, 0.548, 0));
    head.push(radialCyl(0.088, 0.096, 0.018, 32).translate(0, 0.609, 0));
    g.add(new THREE.Mesh(merge(head), headMat));

    // 18 tapered barrel fins + 5 deeper head fins. Count and pitch are
    // modelled visual choices, not published R-1820 values.
    const fins = [];
    for (let k = 0; k < 18; k += 1) {
      const y = 0.225 + k * 0.0143;
      const outer = 0.113 - 0.004 * (k / 17);
      fins.push(finRing(outer, outer - 0.015, 0.0056).translate(0, y, 0));
    }
    for (let k = 0; k < 5; k += 1) {
      fins.push(finRing(0.119, 0.096, 0.0075).translate(0, 0.502 + k * 0.020, 0));
    }
    g.add(new THREE.Mesh(merge(fins), finMat));

    const liner = new THREE.Mesh(radialCyl(DIM.barrelInner, DIM.barrelInner, 0.285, 32, true).translate(0, 0.350, 0), linerMat);
    liner.renderOrder = 1;
    g.add(liner);

    // Intake / exhaust port stubs on opposite tangential sides of each head.
    const ports = [];
    for (const side of [-1, 1]) {
      const boss = radialCyl(0.027, 0.030, 0.052, 18);
      boss.rotateZ(Math.PI / 2);
      boss.translate(side * 0.083, 0.548, side < 0 ? 0.032 : -0.018);
      ports.push(boss);
    }
    g.add(new THREE.Mesh(merge(ports), headMat));

    // Two spark-plug bosses per cylinder head.
    const plugs = [];
    for (const side of [-1, 1]) {
      plugs.push(zCyl(0.012, 0.010, 0.028, 12).translate(side * 0.031, 0.582, 0.056));
    }
    g.add(new THREE.Mesh(merge(plugs), brass));

    const bolts = [];
    for (let k = 0; k < 8; k += 1) {
      const a = (k / 8) * Math.PI * 2;
      bolts.push({ position: V(Math.cos(a) * 0.092, 0.493, Math.sin(a) * 0.083), scale: 1.05 });
    }
    g.add(boltField(bolts, boltMat));

    e.registry.add(`cylinder-${c.number}`, {
      name: `Cylinder ${c.number}`,
      subtitle: `AIR-COOLED FINNED BARREL · ${Math.round(c.theta / DEG)}°`,
      description: `Steel barrel with tapered machined fins and a bulkier finned head at station ${c.number} (${Math.round(c.theta / DEG)}° from +X). A separate liner and articulated piston are revealed in cutaway. The bronze bosses carry this cylinder's two spark plugs.`,
      specs: [
        ['BORE × STROKE', '155.6 × 174.6 mm'],
        ['STATION', `${c.number} of 9 · 40° pitch`],
        ['FIN COUNT', '18 barrel + 5 head (modelled)'],
        ['HEAD', '2 valves · 2 spark plugs'],
      ],
      group: g,
      explode: [c.u[0] * 0.17, c.u[1] * 0.17, 0.02],
      shellMaterials: [barrel, finMat, headMat, linerMat],
      anchor: [0, 0.38, 0],
      category: 'CYLINDER',
    });
  });
}

/** Thin annular fin with its axis on local +Y (revolved from a Z extrusion). */
function finRing(outer, inner, thickness) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outer, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, inner, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: true, bevelThickness: thickness * 0.2, bevelSize: thickness * 0.16, bevelSegments: 1, curveSegments: 28 });
  g.rotateX(Math.PI / 2);
  g.translate(0, thickness / 2, 0);
  return g;
}

/** Bolted rocker covers, rocker arms and the eighteen animated valves. */
export function buildValveGear(e) {
  const m = e.mats;
  const holder = new THREE.Group();
  e.root.add(holder);
  const staticG = new THREE.Group();
  holder.add(staticG);
  const moving = new THREE.Group();
  holder.add(moving);

  const coverMat = m.paint(0x1a1d1f, { roughness: 0.26, clearcoat: 0.85, envMapIntensity: 1.25 });
  const rimMat = m.standard(0x555c60, { roughness: 0.35, metalness: 0.9 });
  const boltMat = m.chrome(0xd6d8d5);
  const tagMat = m.standard(0xb5924d, { roughness: 0.42, metalness: 1 });
  const valveMat = m.stainless(0xc4c8c8);
  const exValveMat = m.standard(0x7c7570, { roughness: 0.42, metalness: 1, envMapIntensity: 0.9 });

  const covers = [];
  const rims = [];
  const bulges = [];
  const rockerBits = [];
  const bolts = [];
  const tags = [];
  const valves = [];
  for (const c of CYL) {
    const q = rotZ(c.theta);
    const tx = -c.u[1]; const ty = c.u[0];
    const at = (y, t = 0, z = 0) => V(c.u[0] * y + tx * t, c.u[1] * y + ty * t, z);
    // cast rocker cover: rounded box in the cylinder's local frame
    const cover = roundedBox(0.122, 0.130, 0.138, 0.020, 4);
    cover.applyQuaternion(q);
    const cp = at(0.641);
    cover.translate(cp.x, cp.y, cp.z);
    covers.push(cover);
    const rim = roundedBox(0.130, 0.016, 0.146, 0.006, 3);
    rim.applyQuaternion(q);
    rim.translate(cp.x, cp.y, cp.z);
    rims.push(rim);
    // raised cast crown on the outer (radial) face
    const bulge = roundedBox(0.076, 0.024, 0.076, 0.010, 3);
    bulge.applyQuaternion(q);
    const bp = at(0.700, 0, -0.010);
    bulge.translate(bp.x, bp.y, bp.z);
    bulges.push(bulge);
    // front-face perimeter bolts + one large acorn nut on the cover face
    for (const t of [-0.043, 0.043]) {
      for (const y of [0.598, 0.686]) {
        const p = at(y, t, -0.076);
        bolts.push({ position: p, quaternion: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2), scale: 1.1 });
      }
    }
    bolts.push({ position: at(0.643, 0, -0.085), quaternion: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2), scale: 1.7 });
    const tag = roundedBox(0.044, 0.018, 0.003, 0.002, 2);
    tag.applyQuaternion(q);
    const tp = at(0.596, 0, -0.079);
    tag.translate(tp.x, tp.y, tp.z);
    tags.push(tag);
    // exposed rocker levers and spring caps on the cover front face
    for (const side of [-1, 1]) {
      const lever = roundedBox(0.034, 0.010, 0.009, 0.003, 2);
      lever.applyQuaternion(q);
      const lp = at(0.626, side * 0.031, -0.080);
      lever.translate(lp.x, lp.y, lp.z);
      rockerBits.push(lever);
      const cap = zCyl(0.011, 0.011, 0.014, 12);
      cap.translate(lp.x, lp.y, lp.z - 0.008);
      rockerBits.push(cap);
    }

    // two valves per cylinder: intake on +tangent, sodium-cooled exhaust on -tangent
    for (const kind of ['intake', 'exhaust']) {
      const side = kind === 'intake' ? 1 : -1;
      const base = at(VALVE_SEAT_R, side * 0.033, kind === 'intake' ? -0.012 : 0.030);
      const grp = new THREE.Group();
      grp.position.copy(base);
      grp.rotation.z = c.theta - Math.PI / 2;
      const head = radialCyl(kind === 'intake' ? 0.030 : 0.026, kind === 'intake' ? 0.030 : 0.026, 0.006, 24);
      head.translate(0, 0, 0);
      grp.add(new THREE.Mesh(head, kind === 'intake' ? valveMat : exValveMat));
      const stem = radialCyl(0.0055, 0.0055, 0.086, 14);
      stem.translate(0, 0.046, 0);
      grp.add(new THREE.Mesh(stem, valveMat));
      const retainer = radialCyl(0.012, 0.009, 0.008, 14);
      retainer.translate(0, 0.082, 0);
      grp.add(new THREE.Mesh(retainer, valveMat));
      moving.add(grp);
      valves.push({ cylinder: c.number, kind, group: grp, base: base.clone(), u: c.u, seat: VALVE_SEAT_R });
    }
    // rocker arm pivot inside each cover (static casting + animated lever)
    const rocker = new THREE.Group();
    rocker.position.copy(at(0.608));
    rocker.rotation.z = c.theta - Math.PI / 2;
    const arm = roundedBox(0.098, 0.014, 0.018, 0.005, 2);
    arm.translate(0.047, 0, 0);
    rocker.add(new THREE.Mesh(arm, rimMat));
    moving.add(rocker);
    valves.push({ cylinder: c.number, kind: 'rocker', group: rocker, base: baseOf(c, 0.608), u: c.u, seat: 0.608 });
  }
  function baseOf(c, y) { return V(c.u[0] * y, c.u[1] * y, 0); }

  staticG.add(new THREE.Mesh(merge(covers), coverMat));
  staticG.add(new THREE.Mesh(merge(rims), rimMat));
  staticG.add(new THREE.Mesh(merge(bulges), coverMat));
  staticG.add(new THREE.Mesh(merge(rockerBits), rimMat));
  staticG.add(new THREE.Mesh(merge(tags), tagMat));
  staticG.add(boltField(bolts, boltMat));
  e.valves = valves;
  e.registry.add('rocker-gear', {
    name: 'Rocker covers & valves',
    subtitle: '18 VALVES · 9 ROCKER BOXES',
    description: 'Cast rocker boxes with perimeter fasteners and brass ID tags sit at every cylinder tip. Each head carries one intake and one sodium-cooled exhaust valve, opened by rockers driven through hollow pushrods.',
    specs: [['VALVES', '2 per cylinder · 18 total'], ['EXHAUST', 'Sodium-cooled stem'], ['COVERS', 'Bolted cast rocker boxes']],
    group: holder,
    explode: [0, 0.07, 0.06],
    shellMaterials: [coverMat, rimMat, tagMat],
    anchor: [0, 0.64, 0],
    category: 'VALVETRAIN',
  });
}

/** Four-lobe, two-track cam ring turning opposite the crank at 1/8 speed. */
export function buildCamRing(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const ringMat = m.castAluminum(0x9ba09f);
  const lobeMat = m.forgedSteel(0xb0b4b6);
  const boltMat = m.darkSteel(0x8f9496);
  const tracks = [];
  const lobes = [];
  const bolts = [];
  for (const [z, phase] of [[-0.205, 0], [-0.186, 0.16]]) {
    tracks.push(xf(ringGeometry(0.184, 0.148, 0.014, 0.002), { p: [0, 0, z] }));
    for (let k = 0; k < 4; k += 1) {
      const a = phase + (k / 4) * Math.PI * 2;
      const p = polar(0.182, a, z);
      const lobe = roundedBox(0.030, 0.026, 0.016, 0.008, 3);
      lobe.applyQuaternion(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a));
      lobe.translate(p.x, p.y, p.z);
      lobes.push(lobe);
    }
    bolts.push(...boltCircle(0.165, 16, z - 0.009, { scale: 0.8 }));
  }
  g.add(new THREE.Mesh(merge(tracks), ringMat));
  g.add(new THREE.Mesh(merge(lobes), lobeMat));
  g.add(boltField(bolts, boltMat));
  e.camRing = g;
  e.registry.add('cam-ring', {
    name: 'Cam ring',
    subtitle: '1/8 CRANK · REVERSE ROTATION',
    description: 'One cam ring carries intake and exhaust tracks with four lobes each. It turns at one-eighth crank speed opposite the crankshaft, so all nine cylinders get one valve event per 720° cycle.',
    specs: [['SPEED', '1/8 crank, reverse'], ['LOBES', '4 per track'], ['TRACKS', 'Intake + exhaust']],
    group: g,
    explode: [0, 0, -0.19],
    shellMaterials: [],
    anchor: [0.18, 0, -0.2],
    category: 'VALVETRAIN',
  });
}

/** Eighteen hollow pushrods in their tubes, from cam tappets to rocker boxes. */
export function buildPushrods(e) {
  const m = e.mats;
  const g = new THREE.Group();
  e.root.add(g);
  const chrome = m.chrome(0xd9dad5);
  const brass = m.standard(0xb28c47, { roughness: 0.30, metalness: 1 });
  const collar = m.darkSteel(0x6a6f72);
  const tubesC = [];
  const tubesB = [];
  const collars = [];
  for (const c of CYL) {
    const tx = -c.u[1]; const ty = c.u[0];
    for (const kind of ['intake', 'exhaust']) {
      const side = kind === 'intake' ? 1 : -1;
      const t0 = side * 0.022;
      const t1 = side * 0.045;
      const p0 = V(c.u[0] * 0.170 + tx * t0, c.u[1] * 0.170 + ty * t0, -0.208);
      const p1 = V(c.u[0] * 0.34 + tx * (t0 + t1) / 2, c.u[1] * 0.34 + ty * (t0 + t1) / 2, -0.196);
      const p2 = V(c.u[0] * 0.50 + tx * t1, c.u[1] * 0.50 + ty * t1, -0.170);
      const p3 = V(c.u[0] * 0.605 + tx * t1, c.u[1] * 0.605 + ty * t1, -0.145);
      const geo = tube([p0, p1, p2, p3], 0.0066, 10, 36);
      (kind === 'intake' ? tubesC : tubesB).push(geo);
      // end collars and the tappet body riding the cam track
      for (const p of [p0, p3]) {
        const cgeo = zCyl(0.010, 0.010, 0.016, 12);
        cgeo.translate(p.x, p.y, p.z);
        collars.push(cgeo);
      }
      const tap = zCyl(0.013, 0.013, 0.026, 14);
      tap.translate(p0.x, p0.y, p0.z + 0.004);
      collars.push(tap);
      // stand-off from tube end to the rocker-cover boss, clear of the fins
      const stand = zCyl(0.011, 0.011, 0.074, 12);
      stand.translate(p3.x, p3.y, -0.108);
      collars.push(stand);
    }
  }
  g.add(new THREE.Mesh(merge(tubesC), chrome));
  g.add(new THREE.Mesh(merge(tubesB), brass));
  g.add(new THREE.Mesh(merge(collars), collar));
  e.registry.add('pushrods', {
    name: 'Pushrod tubes',
    subtitle: '18 HOLLOW PUSHRODS',
    description: 'Paired polished intake and brass exhaust pushrods fan outward from the cam-ring tappets to the rocker boxes. The tubes are hollow in service so engine oil can feed the overhead rockers.',
    specs: [['COUNT', '18 (2 / cylinder)'], ['FINISH', 'Chrome + brass'], ['LUBRICATION', 'Oil fed through hollow rods']],
    group: g,
    explode: [0, 0, -0.26],
    shellMaterials: [],
    anchor: [0.32, 0.18, -0.17],
    category: 'VALVETRAIN',
  });
}
