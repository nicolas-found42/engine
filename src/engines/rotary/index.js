import * as THREE from 'three';
import { RotaryEngine } from './Engine.js';
import { E, B, DEG, GEAR, CHAMBER_CC, mod, wrapPi, CHIPS } from './kin.js';

/**
 * Face lettering (documented): faces A/B/C of each rotor are named in the order they reach their
 * first power stroke after shaft angle 0. Combustion happens at the top minor axis (spark plugs):
 *   rotor 1: A = apex-pair 0 (fires at 90 deg), B = pair 2 (450), C = pair 1 (810)
 *   rotor 2 (lobe 180 deg later): A = pair 2 (270), B = pair 1 (630), C = pair 0 (990)
 * so chips read 1A (90), 2A (270), 1B (450), 2B (630), 1C (810), 2C (990): one event every 180 deg of shaft.
 */
export const meta = {
  id: 'rotary',
  name: 'Rotary',
  brand: 'RE',
  headline: 'TWIN-ROTOR WANKEL',
  subtitle: 'TWO-ROTOR WANKEL · 2 × 654 CC · DYNAMOMETER',
  pageTitle: 'Rotary Dynamometer — Test Cell 07',
  summary:
    'Twin-rotor Wankel. No pistons, no valves: two triangular rotors orbit on an eccentric shaft, six power pulses every three shaft turns.',
  cardSpecs: [['LAYOUT', '2-ROTOR WANKEL'], ['PORTING', 'SIDE EXHAUST'], ['FIRING', '180° INTERVAL'], ['CYCLE', '1080° SHAFT']],
  redline: 9000,
  sliderMax: 9000,
  sliderStep: 10,
  rpmScale: [0, 3000, 6000, 9000],
  gaugeLabels: ['0', '4', '9'],
  firing: { label: 'R1·R2 / 180°', chips: CHIPS, caption: 'ROTOR FACE ORDER' },
  camLabel: 'ROTOR SPEED',
  camRatio: 1 / 3,
  cycleDegrees: 1080,
  cellPlate: ['PRECISION DYNAMICS', 'ENGINE DYNAMOMETER · CELL 07', '900 Nm · 10,000 RPM'],
  // 13B-MSP Renesis: ~216 Nm (159 lb-ft) at 5500 rpm, 232 hp at 8500
  torque(rpm) {
    if (rpm <= 80) return 0;
    const x = rpm / 1000;
    const curve = 216 - 5.4 * (x - 5.5) ** 2 * (x < 5.5 ? 1.05 : 0.62);
    return Math.max(0, curve) * Math.min(1, rpm / 900);
  },
  torquePeak: 220,
  help: [],
};

const _v = new THREE.Vector3();

export function create(ctx) {
  const engine = new RotaryEngine(ctx);

  const toRoot = (obj, x = 0, y = 0, z = 0) => {
    _v.set(x, y, z);
    obj.localToWorld(_v);
    engine.root.worldToLocal(_v);
    return [_v.x, _v.y, _v.z];
  };

  const setAngle = (deg) => {
    engine.crankAngle = deg * DEG;
    engine.update(0, 0);
    engine.root.updateWorldMatrix(true, true);
  };

  const projectBore = (px, py) => {
    const bore = engine.bore;
    const n = bore.length;
    let best = 1e9;
    let bi = 0;
    for (let i = 0; i < n; i += 1) {
      const d = (bore[i][0] - px) ** 2 + (bore[i][1] - py) ** 2;
      if (d < best) {
        best = d;
        bi = i;
      }
    }
    let f = bi;
    let dist = Math.sqrt(best);
    for (const s of [-1, 0]) {
      const a = bore[(bi + s + n) % n];
      const b = bore[(bi + s + 1 + n) % n];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const u = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy)));
      const d = Math.hypot(a[0] + dx * u - px, a[1] + dy * u - py);
      if (d < dist - 1e-12) {
        dist = d;
        f = bi + s + u;
      }
    }
    return { f: mod(f, n), dist };
  };

  /** Chamber volumes / centroids from the live scene graph: rotor profile (world) + bore polyline. */
  const chambers = () => {
    const inv = new THREE.Matrix4().copy(engine.root.matrixWorld).invert();
    const out = [];
    const n = engine.bore.length;
    for (const r of engine.rotors) {
      r.pivot.updateWorldMatrix(true, false);
      const mt = new THREE.Matrix4().multiplyMatrices(inv, r.pivot.matrixWorld);
      const P = r.profile.map(([x, y]) => {
        _v.set(x, y, 0).applyMatrix4(mt);
        return [_v.x, _v.y];
      });
      const m = P.length / 3;
      for (let k = 0; k < 3; k += 1) {
        const poly = [];
        for (let i = 0; i <= m; i += 1) poly.push(P[(k * m + i) % P.length]);
        const a = poly[0];
        const b = poly[poly.length - 1];
        const fa = projectBore(a[0], a[1]).f;
        let fb = projectBore(b[0], b[1]).f;
        if (fb < fa) fb += n;
        for (let j = Math.floor(fb); j > fa; j -= 1) if (j < fb) poly.push(engine.bore[j % n]);
        let area = 0;
        let cx = 0;
        let cy = 0;
        for (let i = 0; i < poly.length; i += 1) {
          const q = poly[(i + 1) % poly.length];
          area += poly[i][0] * q[1] - q[0] * poly[i][1];
          cx += poly[i][0];
          cy += poly[i][1];
        }
        out.push({ idx: r.idx, k, vol: (Math.abs(area) / 2) * B, cx: cx / poly.length, cy: cy / poly.length });
      }
    }
    return out;
  };

  let firingCache = null;
  const measureFiring = () => {
    if (firingCache) return firingCache;
    const saved = engine.crankAngle;
    const vols = [];
    const cents = [];
    for (let a = 0; a < 1080; a += 1) {
      setAngle(a);
      const c = chambers();
      vols.push(c.map((x) => x.vol));
      cents.push(c.map((x) => [x.cx, x.cy]));
    }
    const events = [];
    for (let c = 0; c < 6; c += 1) {
      const idx = Math.floor(c / 3);
      const k = c % 3;
      const plugs = engine.plugs.filter((p) => p.idx === idx).map((p) => Math.atan2(p.y, p.x));
      for (let a = 0; a < 1080; a += 1) {
        const v = vols[a][c];
        let isMin = true;
        for (let d = -25; d <= 25; d += 1) if (d !== 0 && vols[mod(a + d, 1080)][c] < v - 1e-12) isMin = false;
        if (!isMin || vols[mod(a - 1, 1080)][c] === v) continue;
        const vm = vols[mod(a - 1, 1080)][c];
        const vp = vols[mod(a + 1, 1080)][c];
        const off = (0.5 * (vm - vp)) / (vm - 2 * v + vp || 1);
        const [cx, cy] = cents[a][c];
        const pol = Math.atan2(cy, cx);
        if (plugs.some((p) => Math.abs(wrapPi(pol - p)) < 35 * DEG)) events.push({ idx, k, angle: a + off, vmin: v });
      }
    }
    const letter = {};
    for (const idx of [0, 1]) {
      events
        .filter((e) => e.idx === idx)
        .sort((x, y) => x.angle - y.angle)
        .forEach((e, i) => {
          letter[`${idx}-${e.k}`] = `${idx + 1}${'ABC'[i]}`;
        });
    }
    const list = events.map((e) => ({ ...e, label: letter[`${e.idx}-${e.k}`] })).sort((x, y) => x.angle - y.angle);
    const first = list.findIndex((e) => e.label === CHIPS[0]);
    const ordered = [...list.slice(first), ...list.slice(0, first)];
    const intervals = ordered.map((e, i) => mod(ordered[(i + 1) % ordered.length].angle - e.angle, 1080));
    engine.crankAngle = saved;
    engine.update(0, 0);
    firingCache = { order: ordered.map((e) => e.label), angles: ordered.map((e) => e.angle), intervals };
    return firingCache;
  };

  const tipOf = (s) => {
    if (!s.geometry.boundingBox) s.geometry.computeBoundingBox();
    return [s.geometry.boundingBox.max.x, 0, 0];
  };

  let ratioCache = null;

  return {
    meta,
    root: engine.root,
    raw: engine,
    exhaustOutlets: engine.exhaustOutlets,
    get crankAngle() {
      return engine.crankAngle;
    },
    set crankAngle(v) {
      engine.crankAngle = v;
    },
    update: (dt, rpm) => engine.update(dt, rpm),
    eventIndex: (crankDeg) => Math.floor(mod(crankDeg - 90, 1080) / 180),

    mechanismCheck(angleDeg) {
      if (angleDeg !== undefined) setAngle(angleDeg);
      else engine.root.updateWorldMatrix(true, true);
      const th = engine.crankAngle;
      const res = [];
      const bore = engine.bore;
      const n = bore.length;
      // 1. apex seal tips on the housing epitrochoid
      let worstTip = 0;
      for (const r of engine.rotors) {
        for (const s of r.seals) {
          const [x, y, z] = tipOf(s);
          const [wx, wy] = toRoot(s, x, y, z);
          worstTip = Math.max(worstTip, projectBore(wx, wy).dist);
        }
      }
      res.push({ name: 'apex seal tip to housing epitrochoid (max, mm)', value: worstTip * 1000, limit: 0.05 });

      // 2. rotor centre on its eccentric lobe, lobes 180 deg apart
      let lobeErr = 0;
      const lobeAng = [];
      const pivots = [];
      engine.rotors.forEach((r, i) => {
        const lobe = engine.lobes[i];
        if (!lobe.geometry.boundingBox) lobe.geometry.computeBoundingBox();
        const c = lobe.geometry.boundingBox.getCenter(new THREE.Vector3());
        const lc = toRoot(lobe, c.x, c.y, c.z);
        const pc = toRoot(r.pivot, 0, 0, 0);
        lobeErr = Math.max(lobeErr, Math.hypot(lc[0] - pc[0], lc[1] - pc[1]));
        lobeAng.push(Math.atan2(lc[1], lc[0]));
        pivots.push(pc);
      });
      res.push({ name: 'rotor centre on eccentric lobe (max, mm)', value: lobeErr * 1000, limit: 0.01 });
      res.push({ name: 'eccentric lobes 180 deg apart (error, deg)', value: Math.abs(wrapPi(lobeAng[1] - lobeAng[0] - Math.PI)) / DEG, limit: 0.01 });
      res.push({
        name: 'lobe throw equals eccentricity (error, mm)',
        value: Math.abs(Math.hypot(pivots[0][0], pivots[0][1]) - E) * 1000 + Math.abs(Math.hypot(pivots[1][0], pivots[1][1]) - E) * 1000,
        limit: 0.01,
      });

      // 3. rotor angle = theta/3 + phase, measured from apex seal 0
      let angErr = 0;
      let ratioErr = 0;
      engine.rotors.forEach((r, i) => {
        const [tx, ty, tz] = tipOf(r.seals[0]);
        const t = toRoot(r.seals[0], tx, ty, tz);
        const phi = Math.atan2(t[1] - pivots[i][1], t[0] - pivots[i][0]);
        const exp = th / 3 + (i ? Math.PI / 3 : 0);
        angErr = Math.max(angErr, Math.abs(wrapPi(phi - exp)));
        ratioErr = Math.max(ratioErr, Math.abs(wrapPi(3 * phi - lobeAng[i])));
      });
      res.push({ name: 'rotor angle vs theta/3 + phase (error, deg)', value: angErr / DEG, limit: 0.01 });
      res.push({ name: '3 x rotor angle vs lobe angle (error, deg)', value: ratioErr / DEG, limit: 0.01 });

      // 4. gear mesh at the pitch point
      let centreErr = 0;
      let toothErr = 0;
      engine.rotors.forEach((r, i) => {
        const g = engine.statGears[i].mesh;
        const sc = toRoot(g, 0, 0, 0);
        const rc = toRoot(r.gear, 0, 0, 0);
        const d = Math.hypot(rc[0] - sc[0], rc[1] - sc[1]);
        centreErr = Math.max(centreErr, Math.abs(d - (r.gear.userData.teeth.pitch - g.userData.teeth.pitch)));
        const psi = Math.atan2(sc[1] - rc[1], sc[0] - rc[0]); // pitch point direction from stationary centre
        const ps = g.userData.teeth;
        const rs = r.gear.userData.teeth;
        const ex = toRoot(r.gear, 1, 0, 0);
        const rot = Math.atan2(ex[1] - rc[1], ex[0] - rc[0]);
        // tooth coordinates at the pitch point: teeth centres at integers; the stationary tooth must sit in a rotor tooth space
        const u = ((psi - ps.phase) * ps.n) / (2 * Math.PI);
        const v = ((psi - rot - rs.phase) * rs.n) / (2 * Math.PI);
        const off = u - v + 0.5;
        const frac = off - Math.round(off);
        toothErr = Math.max(toothErr, Math.abs(frac) * ((2 * Math.PI * rs.pitch) / rs.n));
      });
      res.push({ name: 'gear centre distance = 45 - 30 mm (error, mm)', value: centreErr * 1000, limit: 0.01 });
      res.push({ name: 'gear teeth interlock at pitch point (error, mm)', value: toothErr * 1000, limit: 0.05 });
      {
        // rolling without slip: the rotor-gear material point at the pitch point does not move (finite difference)
        const r = engine.rotors[0];
        const sc = toRoot(engine.statGears[0].mesh, 0, 0, 0);
        const rc = toRoot(r.gear, 0, 0, 0);
        const dir = [sc[0] - rc[0], sc[1] - rc[1]];
        const l = Math.hypot(dir[0], dir[1]);
        // internal pitch point: 45 mm from the rotor-gear centre through the stationary centre
        const P = new THREE.Vector3(rc[0] + (dir[0] / l) * GEAR.rotorPitch, rc[1] + (dir[1] / l) * GEAR.rotorPitch, 0);
        const wp = P.clone();
        engine.root.localToWorld(wp);
        const local = r.gear.worldToLocal(wp.clone());
        engine.crankAngle = th + 0.05 * DEG;
        engine.update(0, 0);
        engine.root.updateWorldMatrix(true, true);
        const after = r.gear.localToWorld(local.clone());
        engine.root.worldToLocal(after);
        const disp = Math.hypot(after.x - P.x, after.y - P.y);
        engine.crankAngle = th;
        engine.update(0, 0);
        engine.root.updateWorldMatrix(true, true);
        res.push({ name: 'gear pitch point displacement over 0.05 deg (mm)', value: disp * 1000, limit: 0.005 });
      }

      // 5. chamber volumes (measured from the live rotor profile + bore)
      const ch = chambers();
      res.push({ name: 'sum of 6 chamber volumes (informational, cc)', value: ch.reduce((s, c) => s + c.vol, 0) * 1e6, limit: null });
      if (!ratioCache) {
        let vmin = 1e9;
        let vmax = 0;
        const saved = engine.crankAngle;
        for (let a = 0; a < 1080; a += 2) {
          setAngle(a);
          for (const c of chambers()) {
            vmin = Math.min(vmin, c.vol);
            vmax = Math.max(vmax, c.vol);
          }
        }
        engine.crankAngle = saved;
        engine.update(0, 0);
        engine.root.updateWorldMatrix(true, true);
        ratioCache = { vmin, vmax };
      }
      res.push({ name: 'compression ratio Vmax/Vmin vs 10:1 (error)', value: Math.abs(ratioCache.vmax / ratioCache.vmin - 10), limit: 0.05 });
      res.push({ name: 'chamber swept volume vs 654.7 cc (error, cc)', value: Math.abs((ratioCache.vmax - ratioCache.vmin) * 1e6 - CHAMBER_CC), limit: 1.0 });

      // 6. rotor flank never crosses the housing
      let pen = 0;
      const inv = new THREE.Matrix4().copy(engine.root.matrixWorld).invert();
      for (const r of engine.rotors) {
        r.pivot.updateWorldMatrix(true, false);
        const mt = new THREE.Matrix4().multiplyMatrices(inv, r.pivot.matrixWorld);
        for (let i = 0; i < r.profile.length; i += 2) {
          _v.set(r.profile[i][0], r.profile[i][1], 0).applyMatrix4(mt);
          const pr = projectBore(_v.x, _v.y);
          const bp = bore[Math.floor(pr.f) % n];
          if (Math.hypot(_v.x, _v.y) > Math.hypot(bp[0], bp[1]) + 1e-5 && pr.dist > 1e-4) pen = Math.max(pen, pr.dist);
        }
      }
      res.push({ name: 'rotor flank penetration into housing (max, mm)', value: pen * 1000, limit: 0.05 });
      return res;
    },

    measureFiringOrder() {
      firingCache = null;
      return measureFiring();
    },

    dispose() {
      engine.dispose();
    },
  };
}
