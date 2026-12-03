const NS = 'http://www.w3.org/2000/svg';

function el(name, attrs = {}, children = []) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  for (const c of children) node.appendChild(c);
  return node;
}

function svg(viewBox, children) {
  return el('svg', { viewBox, class: 'menu-svg', 'aria-hidden': 'true' }, children);
}

const STROKE = { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.4, 'stroke-linejoin': 'round' };

/** Front view of a 90 degree V8: two banks of pistons around a crank circle. */
function v8Art() {
  const parts = [];
  for (const side of [-1, 1]) {
    const g = el('g', { transform: `translate(150 150) rotate(${side * 45})` });
    g.appendChild(el('rect', { x: -34, y: -112, width: 68, height: 96, rx: 5, ...STROKE }));
    // Pistons seen along the crank axis: bore, head, valves.
    g.appendChild(el('rect', { x: -26, y: -104, width: 52, height: 22, rx: 3, ...STROKE, opacity: 0.55 }));
    g.appendChild(el('rect', { x: -20, y: -78, width: 40, height: 34, rx: 2, class: 'fill-accent' }));
    g.appendChild(el('line', { x1: 0, y1: -44, x2: 0, y2: -6, ...STROKE }));
    g.appendChild(el('line', { x1: -8, y1: -112, x2: -8, y2: -100, ...STROKE }));
    g.appendChild(el('line', { x1: 8, y1: -112, x2: 8, y2: -100, ...STROKE }));
    parts.push(g);
  }
  parts.push(el('circle', { cx: 150, cy: 150, r: 30, ...STROKE }));
  parts.push(el('circle', { cx: 150, cy: 150, r: 6, class: 'fill-accent' }));
  parts.push(el('path', { d: 'M105 214 q45 34 90 0 v14 q-45 30 -90 0 z', ...STROKE }));
  return svg('0 0 300 240', parts);
}

/** Side view of an inline four: four cylinders over a flat-plane crank. */
function inline4Art() {
  const parts = [];
  parts.push(el('rect', { x: 30, y: 130, width: 240, height: 54, rx: 6, ...STROKE }));
  parts.push(el('path', { d: 'M48 184 l14 30 h176 l14 -30', ...STROKE }));
  parts.push(el('rect', { x: 36, y: 40, width: 228, height: 28, rx: 5, ...STROKE, class: 'stroke-accent' }));
  parts.push(el('rect', { x: 30, y: 68, width: 240, height: 62, rx: 4, ...STROKE, opacity: 0.6 }));
  for (let i = 0; i < 4; i += 1) {
    const x = 60 + i * 60;
    const down = i === 1 || i === 2;
    parts.push(el('rect', { x: x - 20, y: down ? 100 : 76, width: 40, height: 24, rx: 3, class: 'fill-accent' }));
    parts.push(el('line', { x1: x, y1: down ? 124 : 100, x2: x + (down ? -6 : 6), y2: 160, ...STROKE }));
    parts.push(el('circle', { cx: x + (down ? -6 : 6), cy: 160, r: 5, ...STROKE }));
    parts.push(el('circle', { cx: x, cy: 160, r: 14, ...STROKE, opacity: 0.45 }));
  }
  parts.push(el('line', { x1: 30, y1: 160, x2: 270, y2: 160, ...STROKE, opacity: 0.5 }));
  return svg('0 0 300 240', parts);
}

/** Twin-rotor Wankel: epitrochoid housings with a triangular rotor in each. */
function rotaryArt() {
  const R = 40;
  const e = 5.6;
  const housing = [];
  for (let i = 0; i <= 120; i += 1) {
    const a = (i / 120) * Math.PI * 2;
    housing.push([R * Math.cos(a) + e * Math.cos(3 * a), R * Math.sin(a) + e * Math.sin(3 * a)]);
  }
  const housingPath = `M${housing.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(' L')} Z`;

  function rotorPath(theta) {
    const phi = theta / 3;
    const cx = e * Math.cos(theta);
    const cy = e * Math.sin(theta);
    const apex = [0, 1, 2].map((k) => {
      const a = phi + (k * 2 * Math.PI) / 3;
      return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
    });
    // Slightly bulged flanks between apexes.
    const flank = (a, b) => {
      const mx = (a[0] + b[0]) / 2 - cx;
      const my = (a[1] + b[1]) / 2 - cy;
      const len = Math.hypot(mx, my) || 1;
      const bulge = 7;
      return `Q${(cx + (mx / len) * (len + bulge * 2)).toFixed(2)} ${(cy + (my / len) * (len + bulge * 2)).toFixed(2)} ${b[0].toFixed(2)} ${b[1].toFixed(2)}`;
    };
    return `M${apex[0][0].toFixed(2)} ${apex[0][1].toFixed(2)} ${flank(apex[0], apex[1])} ${flank(apex[1], apex[2])} ${flank(apex[2], apex[0])} Z`;
  }

  const parts = [];
  [[96, 120, 0], [204, 120, 1.9]].forEach(([x, y, offset], idx) => {
    const g = el('g', { transform: `translate(${x} ${y})` });
    g.appendChild(el('path', { d: housingPath, ...STROKE }));
    const rotor = el('path', { d: rotorPath(offset), class: 'fill-accent-soft', stroke: 'currentColor', 'stroke-width': 1.2 });
    // Animate the rotor profile by stepping through the eccentric shaft angle.
    const frames = [];
    for (let i = 0; i <= 36; i += 1) frames.push(rotorPath(offset + (i / 36) * Math.PI * 2 * 3));
    rotor.appendChild(
      el('animate', {
        attributeName: 'd',
        dur: `${idx === 0 ? 9 : 9}s`,
        repeatCount: 'indefinite',
        values: frames.join(';'),
      }),
    );
    g.appendChild(rotor);
    g.appendChild(el('circle', { cx: 0, cy: 0, r: 2.4, class: 'fill-accent' }));
    parts.push(g);
  });
  parts.push(el('line', { x1: 40, y1: 120, x2: 262, y2: 120, ...STROKE, opacity: 0.35, 'stroke-dasharray': '3 4' }));
  parts.push(el('path', { d: 'M60 188 h180', ...STROKE, opacity: 0.45 }));
  return svg('0 0 300 240', parts);
}

/**
 * Generic layout diagram for the additional engines: cylinders as pistons on a
 * crank circle, coloured by firing bank. `bank` is the included V angle in deg;
 * `radial` lays the cylinders out on a circle.
 */
function layoutArt({ count, bank = 0, radial = false, split = null }) {
  const parts = [];
  const cx = 150;
  const cy = 128;
  const piston = (x, y, angle, idx) => {
    const g = el('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)})` });
    g.appendChild(el('rect', { x: -15, y: -84, width: 30, height: 74, rx: 4, ...STROKE }));
    g.appendChild(el('rect', { x: -11, y: -78, width: 22, height: 17, rx: 2, ...STROKE, opacity: 0.55 }));
    g.appendChild(el('rect', { x: -9, y: -58, width: 18, height: 25, rx: 2, class: idx % 2 ? 'fill-accent-soft' : 'fill-accent' }));
    g.appendChild(el('line', { x1: 0, y1: -34, x2: 0, y2: -10, ...STROKE }));
    parts.push(g);
  };
  if (radial) {
    parts.push(el('circle', { cx, cy, r: 92, ...STROKE, opacity: 0.25 }));
    for (let i = 0; i < count; i += 1) {
      const a = (-90 + (i * 360) / count) * (Math.PI / 180);
      piston(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70, (-90 + (i * 360) / count) + 90, i);
    }
  } else if (bank) {
    const half = Math.ceil(count / 2);
    for (const side of [-1, 1]) {
      const g = el('g', { transform: `translate(${cx} ${cy}) rotate(${(side * bank) / 2})` });
      for (let i = 0; i < half; i += 1) {
        const c = el('g', { transform: `translate(${(i - (half - 1) / 2) * 36} 0)` });
        c.appendChild(el('rect', { x: -15, y: -88, width: 30, height: 76, rx: 4, ...STROKE }));
        c.appendChild(el('rect', { x: -10, y: -80, width: 20, height: 16, rx: 2, ...STROKE, opacity: 0.55 }));
        c.appendChild(el('rect', { x: -8, y: -60, width: 16, height: 24, rx: 2, class: side > 0 ? 'fill-accent' : 'fill-accent-soft' }));
        c.appendChild(el('line', { x1: 0, y1: -35, x2: 0, y2: -8, ...STROKE }));
        g.appendChild(c);
      }
      parts.push(g);
    }
  } else {
    for (let i = 0; i < count; i += 1) piston(36 + i * (228 / Math.max(1, count - 1)), cy, 0, i);
  }
  parts.push(el('rect', { x: 30, y: cy + 56, width: 240, height: 18, rx: 4, ...STROKE, opacity: 0.7 }));
  parts.push(el('circle', { cx, cy, r: 17, ...STROKE }));
  parts.push(el('circle', { cx, cy, r: 4, class: 'fill-accent' }));
  if (split) parts.push(el('path', { d: `M${cx - 6} ${cy - 6} l12 12 m0 -12 l-12 12`, ...STROKE, opacity: 0.45 }));
  return svg('0 0 300 240', parts);
}

const LAYOUTS = {
  inline6: { count: 6 },
  v6: { count: 6, bank: 60 },
  v10: { count: 10, bank: 90 },
  v12: { count: 12, bank: 60 },
  flat6: { count: 6, bank: 180 },
  flat4: { count: 4, bank: 180 },
  vr6: { count: 6, bank: 15, split: true },
  inline5: { count: 5 },
  vtwin: { count: 2, bank: 45 },
  radial9: { count: 9, radial: true },
};

const ART = {
  v8: v8Art,
  inline4: inline4Art,
  rotary: rotaryArt,
  ...Object.fromEntries(Object.entries(LAYOUTS).map(([id, spec]) => [id, () => layoutArt(spec)])),
};

export function buildMenuArt(id) {
  return (ART[id] ?? v8Art)();
}
