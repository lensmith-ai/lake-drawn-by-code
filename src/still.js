// still: the same place as a plain 2D canvas drawing. First thing on screen, and what a device without WebGL2 keeps.
// Contract: in = a 2D context, the scene's still rule and values; out = one picture that follows time, snow, mist and seed.
import { lightAt } from './light.js';
import { camera } from './camera.js';

// quick = the first paint, on screen only until the live picture arrives: a scene draws fewer small strokes then
export function still(g, scene, v, w, h, quick) {
  const L = lightAt(v.time), view = camera(scene, v, w, h), cam = view.win;
  let n = v.seed * 2654435761 >>> 0;
  const rnd = () => ((n = Math.imul(n ^ (n >>> 15), 2246822519) + 1013904223 >>> 0) / 4294967296);
  // same tone curve as the live picture
  const col = (c, k = 1) => 'rgb(' + c.map((x) => { x *= k * 0.92; return Math.round(255 * Math.pow(Math.max(0, Math.min(1, x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14))), 1 / 2.2)); }) + ')';
  const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  const X = (x, z) => ((x / z - cam[0]) / cam[2] * 0.5 + 0.5) * w;
  const Y = (y, z) => (0.5 - ((y - scene.camH) / z - cam[1]) / cam[3] * 0.5) * h;
  const lit = (a, k = 1) => a.map((x, i) => x * (L.color[i] * 0.55 * k + L.zen[i] * 1.1 + L.hor[i] * 0.3));
  const air = (c, t) => mix(c, L.hor, t);
  // col2 = the same tone curve, as numbers
  const col2 = (c) => col(c).match(/\d+/g).map(Number);
  scene.still({ g, w, h, v, quick, edge: view.edge, L, rnd, col, col2, mix, lit, air, X, Y, horizon: Y(scene.camH, 1) });
}
