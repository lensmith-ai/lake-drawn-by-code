// camera: one fixed eye above the water with a shifting window: zoom and pan move the window, never tilt the view.
// Contract: in = scene framing, values, pixel size; out = the window [cx, cy, halfW, halfH] in tangent units.
export function camera(scene, v, w, h) {
  const f = scene.frame, asp = w / h;
  const k = Math.min(1, Math.max(0, (asp - 0.6) / 0.8));
  const half = f.tanTall + (f.tanWide - f.tanTall) * k;
  // very wide screens keep their sky: the horizon moves down as the box flattens
  const hz = f.horizonTall + (f.horizonWide - f.horizonTall) * k + Math.max(0, Math.min(0.1, (asp - 1.7) * 0.14));
  const z = v.zoom;
  const base = f.lookTall + (f.lookWide - f.lookTall) * k;
  let cx = base, cy = (2 * hz - 1) * half;
  const t = 1 - 1 / z;
  cx += (f.focus[0] - cx) * t; cy += (f.focus[1] - cy) * t;
  cx += v.panx * half * asp * t; cy += v.pany * half * t;
  // lift: look a little lower, so the subject sits above whatever the page lays over the foot of the picture
  cy -= (v.lift || 0) * 2 * half / z;
  return { win: [cx, cy, half * asp / z, half / z], edge: base - half * asp };
}
