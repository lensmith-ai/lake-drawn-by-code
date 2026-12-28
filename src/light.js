// light from time: one source (sun by day, moon by night) and the colors of the sky around it.
// Contract: in = time of day 0..24; out = direction, light color, sky colors, night amount.
const lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const norm = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// height of sun -> [zenith, horizon, glow, light], linear color
const KEY = [
  [-0.30, [.005, .012, .038], [.032, .058, .12], [.04, .07, .14], [.2, .3, .55]],
  [-0.10, [.012, .022, .07], [.075, .075, .16], [.12, .06, .12], [.12, .17, .34]],
  [0.00, [.045, .08, .2], [.46, .22, .22], [.95, .3, .12], [.55, .2, .14]],
  [0.11, [.04, .1, .3], [.74, .37, .24], [1.3, .52, .15], [2.7, 1.2, .48]],
  [0.27, [.05, .15, .42], [.56, .5, .52], [1., .58, .26], [3., 1.85, .98]],
  [0.70, [.075, .22, .55], [.42, .58, .76], [.45, .45, .4], [2.3, 2.1, 1.85]],
];
export function lightAt(time) {
  const a = (time - 6) / 12 * Math.PI, e = Math.sin(a) * 0.72;
  let i = 0; while (i < KEY.length - 2 && e > KEY[i + 1][0]) i++;
  const A = KEY[i], B = KEY[i + 1], t = sm(A[0], B[0], e);
  const night = 1 - sm(-0.13, 0.01, e);
  // Two lamps, never both. The sun's light fades to nothing at the horizon; for a while there is only sky light (the blue
  // hour); then the moon's comes up from nothing. The direction changes in that gap, while the strength is zero, so
  // nothing jumps, shadows included. Morning is the same, the other way round.
  const sun = e > -0.048, m = (((time + 12) % 24) - 12) / 12;   // m: -0.5..0.5 across the night
  const on = sun ? sm(0, 0.09, e) : sm(-0.06, -0.16, e);
  const dir = sun ? norm([Math.cos(a) * 0.95, Math.max(e, 0.035) * 1.05, -0.28 + 0.3 * Math.abs(Math.cos(a))])
    : norm([-0.01 + m * 0.5, 0.29 - m * m * 0.3, 0.92]);
  const color = lerp(A[4], B[4], t).map((c) => c * on);
  // the glow around the lamp turns with it, so it too is nothing at the moment of the change
  const around = sun ? sm(-0.048, 0, e) : sm(-0.048, -0.16, e);
  const glow = lerp(A[3], B[3], t).map((c) => c * around);
  return { dir, color, zen: lerp(A[1], B[1], t), hor: lerp(A[2], B[2], t), glow, night, moon: sun ? 0 : on, lamp: 1 - sm(0.06, 0.3, e) };
}
