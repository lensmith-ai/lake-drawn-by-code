// kit: builds things people made (walls of logs, roofs, planks) as triangles. Code, not model files.
// Contract: in = sizes, a place and a turn; out = a Float32Array of [pos3, normal3, color4, grain2] vertices.
export function kit() {
  const data = [];
  let O = [0, 0, 0], c = 1, s = 0;
  const W = (p) => [O[0] + p[0] * c + p[2] * s, O[1] + p[1], O[2] - p[0] * s + p[2] * c];
  const D = (n) => [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c];
  const vert = (p, n, col, m, t) => data.push(...W(p), ...D(n), col[0], col[1], col[2], m / 255, t[0], t[1]);
  const norm = (a, b, d) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; return n.map((x) => x / l); };
  const api = {
    data,
    frame(origin, turn) { O = origin; c = Math.cos(turn); s = Math.sin(turn); },
    point: (p) => W(p),
    tri(p, col, m, t, n) { const nn = n || norm(p[0], p[1], p[2]); p.forEach((q, i) => vert(q, nn, col, m, t[i])); },
    quad(a, b, d, e, col, m, uv, n) { const t = uv || [[0, 0], [Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), 0], [Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(e[0] - a[0], e[1] - a[1], e[2] - a[2])], [0, Math.hypot(e[0] - a[0], e[1] - a[1], e[2] - a[2])]]; api.tri([a, b, d], col, m, [t[0], t[1], t[2]], n); api.tri([a, d, e], col, m, [t[0], t[2], t[3]], n); },
    box(x0, y0, z0, x1, y1, z1, col, m) {
      const P = (x, y, z) => [x ? x1 : x0, y ? y1 : y0, z ? z1 : z0];
      api.quad(P(0, 0, 0), P(1, 0, 0), P(1, 1, 0), P(0, 1, 0), col, m, null, [0, 0, -1]);
      api.quad(P(1, 0, 1), P(0, 0, 1), P(0, 1, 1), P(1, 1, 1), col, m, null, [0, 0, 1]);
      api.quad(P(0, 0, 1), P(0, 0, 0), P(0, 1, 0), P(0, 1, 1), col, m, null, [-1, 0, 0]);
      api.quad(P(1, 0, 0), P(1, 0, 1), P(1, 1, 1), P(1, 1, 0), col, m, null, [1, 0, 0]);
      api.quad(P(0, 1, 0), P(1, 1, 0), P(1, 1, 1), P(0, 1, 1), col, m, null, [0, 1, 0]);
    },
    log(a, b, r, col, m, endCol) {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(...d), ax = d.map((x) => x / len);
      const up = Math.abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      let u = [ax[1] * up[2] - ax[2] * up[1], ax[2] * up[0] - ax[0] * up[2], ax[0] * up[1] - ax[1] * up[0]]; const ul = Math.hypot(...u); u = u.map((x) => x / ul);
      const v = [ax[1] * u[2] - ax[2] * u[1], ax[2] * u[0] - ax[0] * u[2], ax[0] * u[1] - ax[1] * u[0]];
      const N = 8, ring = (i) => { const q = (i / N) * Math.PI * 2; return u.map((x, k) => x * Math.cos(q) + v[k] * Math.sin(q)); };
      const at = (base, n) => base.map((x, k) => x + n[k] * r);
      for (let i = 0; i < N; i++) {
        const n0 = ring(i), n1 = ring(i + 1);
        const p = [at(a, n0), at(b, n0), at(b, n1), at(a, n1)], n = [n0, n0, n1, n1], t = [[0, i / N], [len, i / N], [len, (i + 1) / N], [0, (i + 1) / N]];
        for (const [x, y, z] of [[0, 1, 2], [0, 2, 3]]) for (const k of [x, y, z]) vert(p[k], n[k], col, m, t[k]);
        if (endCol) { api.tri([a, at(a, n1), at(a, n0)], endCol, m, [[0, 0], [0.3, 0.3], [0, 0.3]], ax.map((x) => -x)); api.tri([b, at(b, n0), at(b, n1)], endCol, m, [[0, 0], [0.3, 0.3], [0, 0.3]], ax); }
      }
    },
  };
  return api;
}
