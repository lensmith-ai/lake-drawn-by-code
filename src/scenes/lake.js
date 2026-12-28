// scene "still water": camera framing, what gets scattered, and the built things (cabin, dock, boat).
// Contract: in = the mesh kit; out = one scene object the engine can draw.
import glsl from './lake.glsl';
import { kit } from '../kit.js';
import { lightAt } from '../light.js';
import TRACE from './lake-trace.js';

export default {
  name: 'still-water',
  glsl,
  camH: 7,
  frame: { tanWide: 0.33, tanTall: 0.52, horizonWide: 0.56, horizonTall: 0.565, lookWide: 0.0, lookTall: 0.045, focus: [0.17, -0.085] },
  // kind = which place rule, shape = 0 pine, 1 stone, 2 reed; grid origin, cell size, columns, rows
  scatter: [
    { kind: 3, shape: 0, grid: [-900, 180, 8, 9.5], cols: 225, rows: 145 },
    { kind: 0, shape: 0, grid: [-150, 14, 4.3, 4.9], cols: 70, rows: 100, casts: 1 },
    { kind: 1, shape: 1, grid: [-60, 8, 0.95, 0.95], cols: 140, rows: 110, casts: 1 },
    { kind: 4, shape: 0, grid: [-36, 27, 0.01, 6], cols: 3, rows: 2, casts: 1 },
    { kind: 2, shape: 2, grid: [-48, 12, 0.9, 0.9], cols: 96, rows: 80 },
    { kind: 5, shape: 1, grid: [0, 0, 0, 0], cols: 16, rows: 1 },
    { kind: 6, shape: 2, grid: [0, 0, 0, 0], cols: 14, rows: 1 },
    // beauty step 1: a second, finer scattering of stones and reeds
    { kind: 1, shape: 1, grid: [-48.4, 10.3, 0.8, 0.8], cols: 110, rows: 100, tier: 1 },
    { kind: 2, shape: 2, grid: [-47.6, 12.4, 0.75, 0.75], cols: 100, rows: 80, tier: 1 },
  ],
  build() {
    const k = kit();
    const logA = [0.36, 0.21, 0.11], logB = [0.29, 0.165, 0.09], end = [0.55, 0.38, 0.2], roof = [0.2, 0.13, 0.12], stone = [0.34, 0.31, 0.29], trim = [0.62, 0.45, 0.25], dark = [0.1, 0.07, 0.05];
    const turn = 0.42, at = [8.6, 1.3, 52.5];
    k.frame(at, turn);
    const W = 3.7, Dp = 2.7, wall = 2.9, ridge = 5.25, r = 0.16;
    k.box(-W - 0.15, -0.6, -Dp - 0.15, W + 0.15, 0.28, Dp + 0.15, stone, 4);
    for (let i = 0; i < 9; i++) {
      const y = 0.4 + i * r * 1.9, col = i % 2 ? logA : logB;
      k.log([-W - 0.35, y, -Dp], [W + 0.35, y, -Dp], r, col, 5, end);
      k.log([-W - 0.35, y, Dp], [W + 0.35, y, Dp], r, col, 5, end);
      k.log([-W, y + r, -Dp - 0.35], [-W, y + r, Dp + 0.35], r, col, 5, end);
      k.log([W, y + r, -Dp - 0.35], [W, y + r, Dp + 0.35], r, col, 5, end);
    }
    for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) {
      const y = wall + 0.18 + i * 0.26, half = Dp * (1 - (y - wall) / (ridge - wall));
      if (half > 0.15) k.log([sx * W, y, -half], [sx * W, y, half], 0.135, i % 2 ? logB : logA, 5);
    }
    const eave = Dp + 0.65, ey = wall - 0.12, over = W + 0.6;
    for (const sz of [-1, 1]) {
      const n = [0, eave / Math.hypot(eave, ridge - ey), sz * (ridge - ey) / Math.hypot(eave, ridge - ey)];
      k.quad([-over, ey, sz * eave], [over, ey, sz * eave], [over, ridge + 0.14, 0], [-over, ridge + 0.14, 0], roof, 7, null, n);
      k.log([-over, ey, sz * eave], [over, ey, sz * eave], 0.085, dark, 5);
      for (const sx of [-1, 1]) k.log([sx * over, ey, sz * eave], [sx * over, ridge + 0.14, 0], 0.095, trim, 5);
    }
    k.log([-over, ridge + 0.17, 0], [over, ridge + 0.17, 0], 0.11, dark, 5);
    k.box(1.7, 3.6, -0.55, 2.55, 6.35, 0.35, stone, 4);
    k.box(1.6, 6.35, -0.65, 2.65, 6.55, 0.45, dark, 4);
    const front = -Dp - r - 0.02;
    const windowF = (x, y, w, h) => {
      k.box(x - w / 2 - 0.1, y - 0.1, front - 0.06, x + w / 2 + 0.1, y + h + 0.1, front + 0.04, trim, 5);
      k.quad([x - w / 2, y, front - 0.07], [x + w / 2, y, front - 0.07], [x + w / 2, y + h, front - 0.07], [x - w / 2, y + h, front - 0.07], [1, 0.7, 0.3], 6, [[0, 0], [2, 0], [2, 2], [0, 2]], [0, 0, -1]);
    };
    windowF(-2.15, 1.15, 1.25, 1.15);
    windowF(2.15, 1.15, 1.25, 1.15);
    k.box(-0.75, 0.3, front - 0.07, 0.45, 2.55, front, trim, 5);
    k.box(-0.62, 0.3, front - 0.1, 0.32, 2.42, front - 0.05, [0.3, 0.12, 0.08], 5);
    const side = -W - r - 0.03;
    k.box(side - 0.05, 1.15, -0.75, side + 0.04, 2.35, 0.65, trim, 5);
    k.quad([side - 0.07, 1.25, 0.55], [side - 0.07, 1.25, -0.65], [side - 0.07, 2.25, -0.65], [side - 0.07, 2.25, 0.55], [1, 0.7, 0.3], 6, [[0, 0], [2, 0], [2, 2], [0, 2]], [-1, 0, 0]);
    k.quad([side - 0.03, 3.4, 0.33], [side - 0.03, 3.4, -0.33], [side - 0.03, 4.0, -0.33], [side - 0.03, 4.0, 0.33], [1, 0.7, 0.3], 6, [[0, 0], [1, 0], [1, 1], [0, 1]], [-1, 0, 0]);
    // porch
    k.box(-1.6, 0.05, -Dp - 1.7, 1.3, 0.3, -Dp - 0.15, logA, 5);
    for (const x of [-1.5, 1.2]) k.log([x, 0.2, -Dp - 1.55], [x, 2.75, -Dp - 1.55], 0.09, trim, 5);
    k.quad([-1.85, 2.62, -Dp - 1.85], [1.55, 2.62, -Dp - 1.85], [1.55, 3.05, -Dp - 0.1], [-1.85, 3.05, -Dp - 0.1], roof, 7, null, [0, 0.97, -0.24]);
    // wood pile
    for (let row = 0; row < 4; row++) for (let i = 0; i < 7 - (row > 2); i++) k.log([W + 0.55, 0.45 + row * 0.27, -1.9 + i * 0.3 + (row % 2) * 0.15], [W + 1.25, 0.45 + row * 0.27, -1.9 + i * 0.3 + (row % 2) * 0.15], 0.14, logB, 5, end);
    const lamps = [k.point([-2.15, 1.7, front - 0.4]), k.point([2.15, 1.7, front - 0.4])];
    const smoke = k.point([2.1, 6.6, -0.1]);
    // dock into the lake
    k.frame([3.6, 0, 46.5], 0.72);
    for (let i = 0; i < 24; i++) { const z = -i * 0.42; k.box(-0.85 - ((i * 7) % 3) * 0.03, 0.42, z - 0.36, 0.85 + ((i * 5) % 3) * 0.03, 0.52, z, i % 3 ? [0.34, 0.25, 0.17] : [0.27, 0.2, 0.14], 5); }
    for (const x of [-0.8, 0.8]) { k.log([x, 0.36, 0.2], [x, 0.36, -10.1], 0.09, dark, 5); for (let i = 0; i < 4; i++) k.log([x * 1.08, -1, -0.3 - i * 3.2], [x * 1.08, i === 3 && x > 0 ? 2.1 : 0.8, -0.3 - i * 3.2], 0.11, logB, 5, end); }
    k.box(0.72, 1.95, -10.04, 1.02, 2.35, -9.76, [1, 0.7, 0.3], 6);
    k.box(0.68, 2.35, -10.08, 1.06, 2.45, -9.72, dark, 5);
    lamps.push(k.point([0.87, 2.15, -9.9]));
    // rowing boat beside the dock
    k.frame([-0.3, 0, 40.6], 1.15);
    const hull = [0.42, 0.11, 0.08], N = 12;
    const rim = (i, side2) => { const t = i / N, x = -2 + t * 4; const w = 0.72 * Math.pow(Math.sin(Math.PI * (0.08 + 0.9 * t)), 0.6); return [x, 0.46 + 0.16 * Math.pow(Math.abs(t - 0.45) * 2, 2), side2 * w]; };
    const keel = (i) => { const p = rim(i, 1); return [p[0] * 0.92, -0.05, 0]; };
    for (let i = 0; i < N; i++) for (const sd of [-1, 1]) {
      const a = rim(i, sd), b = rim(i + 1, sd), c2 = keel(i + 1), d = keel(i);
      const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.14, (p[2] + q[2]) / 2 + sd * 0.2];
      const m0 = mid(a, d), m1 = mid(b, c2);
      k.quad(a, b, m1, m0, hull, 5, null, [0, 0.35, sd * 0.93]);
      k.quad(m0, m1, c2, d, hull, 5, null, [0, -0.3, sd * 0.95]);
      k.log(a, b, 0.05, trim, 5);
      k.tri([[a[0], a[1] - 0.04, a[2]], [b[0], b[1] - 0.04, b[2]], [b[0] * 0.95, 0.16, 0]], logB, 5, [[0, 0], [0.3, 0], [0.3, 0.6]], [0, 1, 0]);
      k.tri([[a[0], a[1] - 0.04, a[2]], [b[0] * 0.95, 0.16, 0], [a[0] * 0.95, 0.16, 0]], logB, 5, [[0, 0], [0.3, 0.6], [0, 0.6]], [0, 1, 0]);
    }
    for (const x of [-0.6, 0.6]) k.box(x - 0.14, 0.36, -0.66, x + 0.14, 0.42, 0.66, trim, 5);
    return { mesh: new Float32Array(k.data), lamps, smoke };
  },
  // the drawn still: the live picture's own skylines, shore, tree tips and colors (lake-trace.js), drawn with the 2D canvas.
  // So when the live picture fades in over it, nothing moves: it only gains detail.
  still(k) {
    const { g, w, h, v, L, rnd, X, Y, horizon: hz } = k;
    const few = k.quick ? 0.3 : 1;   // the first paint has to be quick on a slow phone: fewer small strokes
    const bytes = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
    const line = (t) => Array.from(bytes(t), (b) => b / 300 - 0.4);
    const C = bytes(TRACE.colors), per = C.length / 9;
    // blend the three traced hours (evening, night, winter), then nudge for any other hour
    const n = L.night, sn = Math.min(1, v.snow / 0.8) * (1 - 0.75 * n);
    // each traced set was lit at its own hour: evening 17.15, night 22.5, winter 10
    const f = (l, i) => l.color[i] * 0.55 + l.zen[i] + l.hor[i] * 0.3;
    const gain = [0, 1, 2].map((i) => { const day = f(lightAt(17.15), i) * (1 - sn) + f(lightAt(10), i) * sn; return n > 0.95 ? 1 : Math.pow((f(L, i) + 0.02) / (day * (1 - n) + f(lightAt(22.5), i) * n + 0.02), 0.4); });
    const rgb = (i) => [0, 1, 2].map((c) => { const day = C[i * 3 + c], night = C[(per + i) * 3 + c], winter = C[(2 * per + i) * 3 + c], a = day + (night - day) * n; return Math.min(255, Math.round((a + (winter - a) * sn) * gain[c])); });
    const css = (c, a = 1, m = 1) => 'rgba(' + Math.round(c[0] * m) + ',' + Math.round(c[1] * m) + ',' + Math.round(c[2] * m) + ',' + a + ')';
    const SX = (i) => X(-0.8 + i * 0.01, 1), SY = (sy) => Y(7 + sy, 1);
    const shape = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.fill(); };
    const path = (ys, floor) => { g.beginPath(); g.moveTo(SX(0), floor); ys.forEach((sy, i) => g.lineTo(SX(i), SY(sy))); g.lineTo(SX(ys.length - 1), floor); };
    const stops = [0.36, 0.3, 0.24, 0.17, 0.1, 0.05], sky = g.createLinearGradient(0, SY(0.4), 0, hz);
    stops.forEach((sy, i) => sky.addColorStop(Math.max(0, Math.min(1, (0.4 - sy) / 0.4)), css(rgb(i))));
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    const low = Math.max(L.dir[2], 0.05), mx = X(L.dir[0] / low, 1), my = SY(L.dir[1] / low);
    if (n > 0.5) { g.fillStyle = 'rgba(225,230,240,.9)'; g.beginPath(); g.arc(mx, my, h * 0.02, 0, 7); g.fill(); for (let i = 0; i < 200; i++) { const r = rnd() * 1.5; g.fillRect(rnd() * w, rnd() * hz * 0.7, r, r); } }
    // mountains: a small color map stretched smoothly inside the traced outline, then rock facets
    const peaks = line(TRACE.sky), woods = line(TRACE.wood);
    const map = document.createElement('canvas'); map.width = 40; map.height = 4;
    const mg = map.getContext('2d', { willReadFrequently: true });
    for (let r = 0; r < 4; r++) for (let i = 0; i < 40; i++) { mg.fillStyle = css(rgb(6 + r * 40 + i)); mg.fillRect(i, r, 1, 1); }
    let high = 0; for (const p of peaks) high = Math.max(high, p);
    g.save(); path(peaks, hz); g.clip();
    g.drawImage(map, SX(0) - (SX(4) - SX(0)) / 2, SY(high), SX(160) - SX(0), hz - SY(high));
    for (let i = 0; i < 520 * few; i++) {
      const at = 20 + (rnd() * 120 | 0), top = SY(peaks[at]), tall = hz - top, x = SX(at) + (rnd() - 0.5) * tall * 0.3, y = top + rnd() * tall * 0.6, d = tall * (0.03 + rnd() * 0.22), side = rnd() < 0.5 ? -1 : 1, col = rgb(6 + 40 * (rnd() * 2 | 0) + Math.max(0, Math.min(39, Math.round((at - 2) / 4))));
      shape(css(col, 0.6, side < 0 ? 1.18 : 0.8), [[x, y], [x + side * d * 0.5, y + d], [x + side * d * 0.05, y + d * 0.7]]);
    }
    g.restore();
    // the forest on the far shore, many small pines
    const wood = [0, 1, 2].map((i) => [rgb(166 + i * 2 - 0), rgb(167 + i * 2)]);
    const third = (x) => (x < w * 0.4 ? 0 : x < w * 0.62 ? 1 : 2);
    const fill = g.createLinearGradient(SX(20), 0, SX(140), 0);
    fill.addColorStop(0.15, css(wood[0][1])); fill.addColorStop(0.5, css(wood[1][1])); fill.addColorStop(0.85, css(wood[2][1]));
    path(woods, hz + 1); g.fillStyle = fill; g.fill();
    const pine = (x, y, ht, c, c2) => {
      const tiers = ht > h * 0.08 ? 14 : ht > 14 ? 6 : 3, left = [], right = [];
      for (let i = 1; i <= tiers; i++) { const t = i / tiers, r = ht * 0.2 * Math.pow(t, 0.85); left.push([x - r * (0.75 + rnd() * 0.5), y - ht + ht * t * 0.96], [x - r * 0.35, y - ht + ht * t * 0.9]); right.push([x + r * 0.35, y - ht + ht * t * 0.9], [x + r * (0.75 + rnd() * 0.5), y - ht + ht * t * 0.96]); }
      shape(c, [[x, y - ht], ...left, [x, y], ...right.reverse()]);
      if (c2 && ht > 16) { g.strokeStyle = c2; g.lineWidth = Math.max(1, ht / 80); g.beginPath(); for (let i = 0; i < left.length; i += 2) { g.moveTo(x, left[i][1] - ht * 0.04); g.lineTo(left[i][0], left[i][1]); } g.stroke(); }
    };
    for (let i = 0; i < 1700 * few; i++) {
      const at = rnd() * 160, j = at | 0, x = SX(at), top = woods[j] + (woods[Math.min(160, j + 1)] - woods[j]) * (at - j), y = SY(top * rnd() * 0.9), c = wood[third(x)];
      pine(x, y + h * 0.008, h * (0.012 + rnd() * 0.018) * v.zoom, css(c[rnd() < 0.5 ? 0 : 1], 1, 0.75 + rnd() * 0.65));
    }
    g.fillStyle = css(rgb(5), 0.1 + v.mist * 0.3); g.fillRect(0, hz - h * 0.012, w, h * 0.012);
    // the lake: the far shore mirrored in thin rows under the traced water colors
    const shore = line(TRACE.shore);
    const water = g.createLinearGradient(0, hz, 0, SY(-0.24));
    [-0.02, -0.05, -0.1, -0.16, -0.22].forEach((sy, i) => water.addColorStop(Math.min(1, sy / -0.24), css(rgb(172 + i))));
    g.save(); g.beginPath(); g.moveTo(0, h); shore.forEach((sy, i) => g.lineTo(SX(i), SY(Math.min(0, sy)))); g.lineTo(w, h); g.clip();
    g.fillStyle = water; g.fillRect(0, hz, w, h - hz);
    const m = document.createElement('canvas'); m.width = w; m.height = Math.max(1, hz | 0); m.getContext('2d', { willReadFrequently: true }).drawImage(g.canvas, 0, 0);
    const row = Math.max(2, (h / (300 * few)) | 0);
    g.globalAlpha = 0.55;
    for (let y = hz; y < h; y += row) { const d = y - hz, off = Math.sin(d * 0.7) * d * 0.012 + (rnd() - 0.5) * (2 + d * 0.03 * (0.4 + v.wind)); g.drawImage(m, 0, Math.max(0, m.height - d - row), w, row, off, y, w, row); }
    g.globalAlpha = 1;
    g.fillStyle = css(rgb(4), 0.2);
    for (let i = 0; i < 700 * few; i++) { const t = Math.pow(rnd(), 1.8); g.fillRect(rnd() * w, hz + t * (h - hz), 3 + t * w * 0.02, 1); }
    g.restore();
    // the near land: traced top and bottom edges
    const tops = line(TRACE.top), bots = line(TRACE.bot), ground = css(rgb(177));
    for (let i = 0, run = []; i <= 161; i++) {
      if (i < 161 && tops[i] > -0.39 && bots[i] < tops[i]) run.push(i);
      else if (run.length) { shape(ground, run.map((j) => [SX(j), SY(tops[j])]).concat(run.reverse().map((j) => [SX(j), SY(bots[j]) + (rnd() - 0.5) * 3]))); run = []; }
    }
    // cabin, from the same plan as the built one
    const P = (x, y, z) => [X(x, z), Y(y, z)];
    const T = 0.42, cabin = (x, y, z) => P(8.6 + x * Math.cos(T) + z * Math.sin(T), 1.3 + y, 52.5 - x * Math.sin(T) + z * Math.cos(T));
    const lit = (c) => css(k.col2(k.lit(c)));
    const face = (c, ...q) => shape(c, q.map((p) => cabin(...p)));
    const wd = [0.34, 0.2, 0.1], roof = k.mix([0.2, 0.11, 0.1], [0.8, 0.83, 0.9], Math.min(1, v.snow * 1.3));
    const pineC = rgb(178);
    for (const [sx, sy, z] of TRACE.tips) { const x = X(sx, 1), foot = Y(1.2, z); pine(x, foot, Math.max(4, foot - SY(sy)), css(pineC), css(pineC, 0.8, 1.4)); }
    face(lit([0.14, 0.08, 0.04]), [-3.7, 0, -2.7], [-3.7, 0, 2.7], [-3.7, 2.9, 2.7], [-3.7, 5.2, 0], [-3.7, 2.9, -2.7]);
    face(lit(wd), [-3.7, 0, -2.7], [3.7, 0, -2.7], [3.7, 2.9, -2.7], [-3.7, 2.9, -2.7]);
    for (let y = 0.2; y < 2.9; y += 0.31) face(lit([0.06, 0.035, 0.02]), [-3.9, y, -2.75], [3.9, y, -2.75], [3.9, y + 0.07, -2.75], [-3.9, y + 0.07, -2.75]);
    face(lit([0.3, 0.28, 0.26]), [-3.8, -0.6, -2.8], [3.8, -0.6, -2.8], [3.8, 0.25, -2.8], [-3.8, 0.25, -2.8]);
    face(lit(roof), [-4.3, 2.75, -3.35], [4.3, 2.75, -3.35], [4.3, 5.35, 0], [-4.3, 5.35, 0]);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 26; i++) { const t = j / 8, x = -4.3 + i * 0.33 + (j % 2) * 0.16, y = 2.75 + t * 2.6, z = -3.35 + t * 3.35; face('rgba(30,10,5,' + rnd() * 0.3 * (1 - v.snow) + ')', [x, y, z], [x + 0.3, y, z], [x + 0.3, y + 0.28, z + 0.36], [x, y + 0.28, z + 0.36]); }
    face(lit([0.34, 0.31, 0.29]), [1.7, 3.8, -0.5], [2.55, 3.8, -0.5], [2.55, 6.5, -0.5], [1.7, 6.5, -0.5]);
    face(lit([0.3, 0.12, 0.08]), [-0.62, 0.3, -2.8], [0.32, 0.3, -2.8], [0.32, 2.4, -2.8], [-0.62, 2.4, -2.8]);
    const lamp = Math.max(L.lamp, v.snow * 0.75);
    for (const x of [-2.15, 2.15]) {
      const [x0, y0] = cabin(x - 0.62, 2.3, -2.82), [x1, y1] = cabin(x + 0.62, 1.15, -2.82);
      g.shadowColor = '#ff9d2e'; g.shadowBlur = h * 0.05 * lamp; g.fillStyle = lamp > 0.3 ? '#ffe2ab' : lit([0.2, 0.2, 0.26]); g.fillRect(x0, y0, x1 - x0, y1 - y0); g.shadowBlur = 0;
      g.fillStyle = '#2a1a0e'; g.fillRect((x0 + x1) / 2 - 1, y0, 2, y1 - y0); g.fillRect(x0, (y0 + y1) / 2 - 1, x1 - x0, 2);
      g.fillStyle = 'rgba(255,178,84,' + 0.55 * lamp + ')'; for (let i = 0; i < 16; i++) { const y = 2 * Y(0, 50) - y1 + i * (y1 - y0) * 0.2; g.fillRect(x0 + (rnd() - 0.5) * i * 2, y, (x1 - x0) * (1 - i / 22), Math.max(1, (y1 - y0) * 0.08)); }
    }
    for (let i = 0; i < 17; i++) shape(lit([0.3 - rnd() * 0.1, 0.22 - rnd() * 0.07, 0.13]), [P(-2.6 + i * 0.37, 0.5, 38.6 + i * 0.47), P(-2.3 + i * 0.37, 0.5, 39 + i * 0.47), P(-1.2 + i * 0.37, 0.5, 38.1 + i * 0.47), P(-1.5 + i * 0.37, 0.5, 37.7 + i * 0.47)]);
    for (let i = 0; i < 90 * few; i++) { const x = -1 + rnd() * 24, z = 46 + x * 0.3 + rnd() * 3; const tone = 0.35 + rnd(); g.fillStyle = lit([0.3 * tone, 0.27 * tone, 0.23 * tone]); g.beginPath(); g.ellipse(X(x, z), Y(rnd() * 0.3, z), (0.15 + rnd() * rnd()) * (X(1, z) - X(0, z)), (0.1 + rnd() * 0.2) * (Y(0, z) - Y(1, z)), 0, 0, 7); g.fill(); }
    // the near pines that frame a wide screen stand where the scene's rule puts them (rule 4)
    if (k.edge <= -0.35) for (let i = 2; i >= 0; i--) for (let j = 1; j >= 0; j--) { const z = 29 + j * 6 + rnd() * 2, x = (k.edge + 0.02 + 0.05 * i + 0.02 * rnd()) * z; pine(X(x, z), Y(0.2, z), Y(0, z) - Y((15.5 - i * 3.2) * (0.85 + 0.3 * rnd()), z), css(pineC, 1, 0.55 + 0.2 * j + 0.1 * i), css(pineC, 0.7, 1.35)); }
    const reeds = css(k.mix(rgb(177), [200, 150, 60], 0.35 * (1 - n) * (1 - sn)), 0.9);
    g.strokeStyle = reeds; g.lineWidth = 1.5;
    for (let i = 0; i < 200 * few; i++) { const x = rnd() * w * (w > h ? 0.3 : 0.14), y = h - rnd() * h * 0.04, len = h * (0.01 + rnd() * 0.035); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - len * 0.7, x + (rnd() - 0.5) * len, y - len); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < v.snow * 700; i++) { const r = 1 + rnd() * 2; g.fillRect(rnd() * w, rnd() * h, r, r); }
  },
};
