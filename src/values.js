// values: every named number that decides the picture, plus the seed.
// Contract: in = defaults and a URL hash; out = a plain object. Same object, same picture.
export const DEFAULTS = { seed: 7, time: 17.15, mist: 0.38, snow: 0, wind: 0.25, season: 0, zoom: 1, panx: 0, pany: 0, layer: 6, heightLine: 0.3, shadows: 1, lift: 0 };
const RANGE = { seed: [1, 999999], time: [0, 24], mist: [0, 1], snow: [0, 1], wind: [0, 1], season: [0, 1], zoom: [1, 3.5], panx: [-1, 1], pany: [-1, 1], layer: [1, 6], heightLine: [0, 1], shadows: [0, 1], lift: [0, 0.35] };
export function clampValue(k, v) { const r = RANGE[k]; v = +v; if (!r || !isFinite(v)) return DEFAULTS[k]; return Math.min(r[1], Math.max(r[0], k === 'seed' || k === 'layer' ? Math.round(v) : v)); }
export function fromHash(hash, base = DEFAULTS) {
  const out = { ...base };
  for (const part of String(hash || '').replace(/^#/, '').split('&')) { const [k, v] = part.split('='); if (k in RANGE) out[k] = clampValue(k, v); }
  return out;
}
export const toHash = (v) => '#' + Object.keys(RANGE).map((k) => k + '=' + Math.round(v[k] * 1000) / 1000).join('&');
