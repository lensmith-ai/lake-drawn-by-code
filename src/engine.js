// engine: paints a scene's surfaces once per camera, relights them when a value changes, and draws cheap moving frames.
// Contract: in = a WebGL2 context, a scene and values; out = size, bake, relight, frame. It owns no loop.
import { program, ready, use, texture, target, drop } from './gl.js';
import { lightAt } from './light.js';
import { camera } from './camera.js';
import NOISE from './glsl/noise.glsl';
import PACK from './glsl/pack.glsl';
import QUAD from './glsl/quad.glsl';
import TERRAIN from './glsl/terrain.glsl';
import HEIGHTBAKE from './glsl/heightbake.glsl';
import GROUND from './glsl/ground.glsl';
import SVS from './glsl/scatter_vs.glsl';
import SFS from './glsl/scatter_fs.glsl';
import MVS from './glsl/mesh_vs.glsl';
import MFS from './glsl/mesh_fs.glsl';
import SKY from './glsl/sky.glsl';
import AIR from './glsl/air.glsl';
import LIGHT from './glsl/light.glsl';
import WATER from './glsl/water.glsl';
import WEATHER from './glsl/weather.glsl';
import RELIGHT from './glsl/relight.glsl';
import FRAME from './glsl/frame.glsl';
import CAST_VS from './glsl/cast_vs.glsl';
import CAST_MVS from './glsl/cast_mesh_vs.glsl';
import CAST_FS from './glsl/cast_fs.glsl';

const NEARB = [-240, 0, 480, 640], FARB = [-3600, -200, 7200, 6400];

export async function createEngine(gl, scene) {
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('no float buffers');
  const common = NOISE + PACK;
  const world = common + TERRAIN + scene.glsl;
  const head = 'uniform float uCamH;';
  const sources = {
    bake: [QUAD, NOISE + 'float H(vec2 p){return 0.;}vec3 TN(vec2 p,float e){return vec3(0,1,0);}\n' + scene.glsl + HEIGHTBAKE],
    ground: [QUAD, world + GROUND],
    scatter: [world + SVS, common + SFS],
    mesh: [common + MVS, common + MFS],
    relight: [QUAD, common + TERRAIN + head + SKY + AIR + LIGHT + RELIGHT],
    frame: [QUAD, common + TERRAIN + head + SKY + AIR + WATER + WEATHER + FRAME],
    cast: [world + CAST_VS, common + CAST_FS],
    castMesh: [common + CAST_MVS, common + CAST_FS],
  };
  // one build per task, so a slow processor is never held for long
  const P = {};
  for (const [name, [vs, fs]] of Object.entries(sources)) { P[name] = program(gl, vs, fs); await new Promise((r) => setTimeout(r, 0)); }
  await ready(gl, Object.values(P));
  const stats = { draws: 0, seeds: 0, bakes: 0, relights: 0, frames: 0 };
  const made = scene.build();
  await new Promise((r) => setTimeout(r, 0));
  const vaoNone = gl.createVertexArray(), vaoMesh = gl.createVertexArray(), buf = gl.createBuffer();
  gl.bindVertexArray(vaoMesh); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, made.mesh, gl.STATIC_DRAW);
  [[0, 3, 0], [1, 3, 3], [2, 4, 6], [3, 2, 10]].forEach(([loc, n, off]) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 48, off * 4); });
  gl.bindVertexArray(null);
  const lamps = made.lamps.flat(), smoke = [made.smoke[0] / made.smoke[2], (made.smoke[1] - scene.camH) / made.smoke[2], made.smoke[2]];
  const tri = () => { gl.bindVertexArray(vaoNone); gl.drawArrays(gl.TRIANGLES, 0, 3); stats.draws++; };

  const HS = 1024, maps = () => [texture(gl, HS, HS, gl.RG16F, gl.LINEAR), texture(gl, HS, HS, gl.RG16F, gl.LINEAR)];
  // front = what is on screen, back = what is being painted
  const worlds = [{ seed: null, h: maps() }, { seed: null, h: maps() }];
  let front = {}, back = {}, W = 0, H = 0, ss = 1, baseSS = 1, tier = 0, quality = 1, outW = 0, outH = 0;

  const sharpness = () => (tier > 1 ? Math.max(baseSS, Math.min(baseSS * 1.35, Math.sqrt(3.4e6 / (W * H)))) : baseSS);
  // height maps are built once per seed and shared; the one on screen is never overwritten
  function heights(set, seed, steps) {
    let w = worlds.find((x) => x.seed === seed);
    if (!w) {
      w = worlds.find((x) => !front.h || x.h !== front.h) || worlds[0];
      w.seed = seed; stats.seeds++;
      [NEARB, FARB].forEach((box, i) => steps.push(() => {
        const fb = target(gl, [w.h[i]]);
        gl.viewport(0, 0, HS, HS); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SCISSOR_TEST);
        use(gl, P.bake, { uSeed: seed, uBox: box }); tri();
        gl.deleteFramebuffer(fb.fb);
      }));
    }
    set.seed = seed; set.h = w.h;
  }
  function allocate(set, k) {
    const gw = Math.max(2, Math.round(W * k)), gh = Math.max(2, Math.round(H * k));
    if (set.G && set.G.w === gw && set.G.h === gh) return;
    for (const key of ['G', 'R', 'S', 'SR', 'M']) drop(gl, set[key]);
    const rw = Math.max(2, gw >> 1), rh = Math.max(2, gh >> 1);
    set.G = target(gl, [texture(gl, gw, gh), texture(gl, gw, gh)], true);
    set.R = target(gl, [texture(gl, rw, rh), texture(gl, rw, rh)], true);
    set.S = target(gl, [texture(gl, gw, gh, gl.RGBA16F, gl.LINEAR)]);
    set.M = target(gl, [texture(gl, gw, gh)]);
    set.SR = target(gl, [texture(gl, rw, rh, gl.RGBA16F, gl.LINEAR)]);
  }

  // the paint job for one view, as small steps: land in four strips, scattered things a few thousand at a time, then the built things
  function paint(steps, T, set, v, cam, mir) {
    const base = () => ({ uSeed: set.seed, uNear: set.h[0], uFar: set.h[1], uWin: cam.win, uCamH: scene.camH, uMir: mir, uPix: 2 * cam.win[3] / T.h, uEdge: cam.edge });
    const into = (fn) => steps.push(() => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb); gl.viewport(0, 0, T.w, T.h); gl.disable(gl.SCISSOR_TEST); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS);
      fn(); gl.bindVertexArray(null);
    });
    for (let i = 0; i < 4; i++) into(() => {
      const y0 = Math.floor(T.h * i / 4), y1 = Math.floor(T.h * (i + 1) / 4);
      if (!i) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
      gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y0, T.w, y1 - y0); use(gl, P.ground, base()); tri(); gl.disable(gl.SCISSOR_TEST);
    });
    // steps 1 to 4 of "how it is drawn" show the bare land: nothing placed on it
    if (set.layer < 5) return;
    scene.scatter.forEach((s, layer) => {
      if ((s.tier || 0) > set.tier) return;
      const n = s.cols * s.rows;
      for (let first = 0; first < n; first += 8000) into(() => {
        gl.bindVertexArray(vaoNone);
        use(gl, P.scatter, { ...base(), uKind: s.shape, uTint: s.tint || [1, 1, 1], uLayer: layer, uGrid: s.grid, uCols: [s.cols, s.rows], uFirst: first, uFine: set.tier ? 1 : 0 });
        gl.uniform1i(P.scatter.u.uRule, s.kind);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.min(8000, n - first)); stats.draws++;
      });
    });
    into(() => {
      gl.bindVertexArray(vaoMesh);
      use(gl, P.mesh, { uSeed: set.seed, uWin: cam.win, uCamH: scene.camH, uMir: mir });
      gl.drawArrays(gl.TRIANGLES, 0, made.mesh.length / 12); stats.draws++;
    });
  }

  // real shadows: near trees, stones and the built things block the one light (beauty step 1 and up)
  function cast(set, v, w, h) {
    const L = lightAt(v.time).dir, base = { uSeed: set.seed, uNear: set.h[0], uFar: set.h[1], uWin: set.cam.win, uCamH: scene.camH, uL: L, uG0: set.G.textures[0], uG1: set.G.textures[1], uEdge: set.cam.edge };
    gl.bindFramebuffer(gl.FRAMEBUFFER, set.M.fb); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SCISSOR_TEST);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (!set.tier || set.layer < 5) return;
    gl.enable(gl.BLEND); gl.blendEquation(gl.MAX);
    // G is full size; while dragging, the mask is painted smaller, so its pixels are mapped back up
    gl.bindVertexArray(vaoNone);
    scene.scatter.forEach((s, layer) => {
      if (!s.casts || (s.tier || 0) > set.tier) return;
      use(gl, P.cast, { ...base, uGrid: s.grid, uCols: [s.cols, s.rows], uLayer: layer, uFirst: 0, uScale: set.G.w / w });
      gl.uniform1i(P.cast.u.uRule, s.kind);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 8, s.cols * s.rows); stats.draws++;
    });
    gl.bindVertexArray(vaoMesh);
    use(gl, P.castMesh, { ...base, uPad: scene.pad ?? 1.38, uScale: set.G.w / w });
    gl.drawArrays(gl.TRIANGLES, 0, made.mesh.length / 12); stats.draws++;
    gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD);
  }

  function lightUniforms(v) {
    const L = lightAt(v.time);
    return { uL: L.dir, uLC: L.color, uZen: L.zen, uHor: L.hor, uGlow: L.glow, uNight: L.night, uMoon: L.moon, uLampOn: v.layer < 5 ? 0 : Math.max(L.lamp, v.snow * 0.75), uStage: v.layer, uHeightLine: v.heightLine, uShadows: v.shadows, uMist: v.mist, uWind: v.wind, uSnow: v.snow, uSeason: v.season, uCamH: scene.camH };
  }
  const setLamps = (p) => p.u.uLamp && gl.uniform3fv(p.u.uLamp, lamps);

  return {
    stats, scene,
    // a fade needs both pictures in the same frame; a new view or shape swaps at once instead of smearing its edges
    get canFade() { return !!back.lit && back.cam.win.every((x, i) => Math.abs(x - front.cam.win[i]) < 1e-3); },
    size(w, h, superSample) { W = w; H = h; baseSS = superSample; ss = sharpness(); outW = w; outH = h; },
    // beauty steps: 0 the picture; 1 adds cast shadows, finer near trees, more stones and reeds; 2 also paints finer than the screen
    setTier(t) { tier = t; ss = sharpness(); },
    // the size of the moving picture on screen: the resolution ladder turns this down on slow chips
    output(w, h) { outW = w; outH = h; },
    get shown() { return front.cam ? { win: front.cam.win, seed: front.seed, w: front.G.w, h: front.G.h } : null; },
    // the steps that paint the back set; the last one puts it in front. coarse = half size, for a first look.
    job(v, coarse = false) {
      const steps = [], set = back;
      allocate(set, coarse ? 0.5 : ss);
      heights(set, v.seed, steps);
      set.cam = camera(scene, v, W, H); set.tier = coarse ? 0 : tier; set.lit = false; set.layer = v.layer; set.W = W; set.H = H;
      paint(steps, set.G, set, v, set.cam, 0); paint(steps, set.R, set, v, set.cam, 1);
      steps.push(() => { stats.bakes++; back = front; front = set; });
      return steps;
    },
    // returns only when the graphics chip has finished painting into these buffers (used to time it)
    sync() {
      const px = new Uint8Array(4), f = new Float32Array(4);
      for (const [t, data, type] of [[front.G, px, gl.UNSIGNED_BYTE], [front.R, px, gl.UNSIGNED_BYTE], [front.S, f, gl.FLOAT], [front.SR, f, gl.FLOAT]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.readPixels(0, 0, 1, 1, gl.RGBA, type, data); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    },
    // only for the tool that traces the drawn still from the live picture
    read() {
      const G = front.G, out = [new Uint8Array(G.w * G.h * 4), new Uint8Array(G.w * G.h * 4)];
      gl.bindFramebuffer(gl.FRAMEBUFFER, G.fb);
      out.forEach((a, i) => { gl.readBuffer(gl.COLOR_ATTACHMENT0 + i); gl.readPixels(0, 0, G.w, G.h, gl.RGBA, gl.UNSIGNED_BYTE, a); });
      return { w: G.w, h: G.h, win: front.cam.win, g0: out[0], g1: out[1] };
    },
    relight(v, q = 1) {
      if (!front.cam) return;
      quality = q;
      const u = { ...lightUniforms(v), uSeed: front.seed, uNear: front.h[0], uFar: front.h[1], uWin: front.cam.win, uClock: 0 };
      cast(front, v, Math.round(front.G.w * q), Math.round(front.G.h * q));
      front.lit = true; front.v = { ...v };
      for (const [S, G, mir] of [[front.S, front.G, 0], [front.SR, front.R, 1]]) {
        const w = Math.round(S.w * q), h = Math.round(S.h * q);
        gl.bindFramebuffer(gl.FRAMEBUFFER, S.fb); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST);
        use(gl, P.relight, { ...u, uMir: mir, uG0: G.textures[0], uG1: G.textures[1], uMask: front.M.textures[0], uRes: [w, h], uMaskQ: q });
        setLamps(P.relight); tri();
      }
      stats.relights++;
    },
    // mix below 1: still fading from the picture painted before, so sharpening happens in place
    // held: a new painting is on its way, so this one keeps the view and values it was lit with
    frame(now, clock = 0, precip = 1, mix = 1, held = false) {
      const v = held && front.v ? front.v : now;
      if (!front.cam) return;
      // framed for the size that picture was painted at, and with its own parts, until a newer one replaces it
      const cam = camera(scene, v, front.W, front.H), old = mix < 1 && back.lit ? back : front;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, outW, outH); gl.disable(gl.DEPTH_TEST);
      use(gl, P.frame, { ...lightUniforms({ ...v, layer: front.layer }), uSeed: front.seed, uNear: front.h[0], uFar: front.h[1], uS: front.S.textures[0], uSR: front.SR.textures[0], uWin: cam.win, uWinG: front.cam.win, uQ: quality, uS0: old.S.textures[0], uSR0: old.SR.textures[0], uWinG0: old.cam.win, uMix: old === front ? 1 : mix, uRes: [outW, outH], uClock: clock, uSmoke: smoke, uPrecip: precip });
      setLamps(P.frame); tri();
      stats.frames++;
    },
  };
}
