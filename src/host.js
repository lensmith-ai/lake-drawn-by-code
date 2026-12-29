// host: owns the engine and the loop, on a second thread when the browser can, so the page itself never freezes.
// Contract: in = messages (init, set, size, still, hidden); out = messages (state, live, full, slow, lost, fail).
import { createEngine } from './engine.js';
import { createScheduler } from './scheduler.js';

export function createHost(scene, send) {
  let canvas, gl, engine = null, sched = null, values, box, shownBox, scaled = 1, opts, hidden = false, still = false, live = false, ext = null, stopped = false;
  const state = (more) => send({ type: 'state', stats: engine && { ...engine.stats }, still: sched?.still, ...more });
  // the canvas keeps the size of the picture on screen until a picture for the new size has been painted
  function fit(scale) {
    scaled = scale;
    const w = Math.max(2, Math.round(shownBox.w * scale)), h = Math.max(2, Math.round(shownBox.h * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    engine.output(w, h);
  }
  async function start() {
    gl = gl || canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: !!opts.preserve, powerPreference: 'default' });
    if (!gl) return send({ type: 'fail', why: 'no-webgl2' });
    try {
      const made = await createEngine(gl, scene);
      if (gl.isContextLost()) return;
      engine = made; live = false; send({ type: 'compiled' });
      shownBox = box; canvas.width = box.w; canvas.height = box.h; engine.size(box.w, box.h, box.ss);
      sched = createScheduler(engine, values, {
        gl, play: opts.play, clock: opts.clock, tier: opts.tier, hidden: () => hidden, onScale: fit,
        onTier: (tier) => send({ type: 'tier', tier }),
        onFrame: (info) => { if (!live) { live = true; send({ type: 'live' }); } state({ resting: false, run: info.run, rung: info.rung, lag: info.lag || undefined }); },
        onFull: (tier) => { shownBox = box; fit(scaled); send({ type: 'full', shown: engine.shown, tier }); },
        onRest: () => state({ resting: true }),
        onSlow: (ms, rung) => send({ type: 'slow', ms: Math.round(ms), rung }),
      });
      sched.setStill(still);
      sched.poke('camera');
    } catch (e) { send({ type: 'fail', why: 'error', message: String(e) }); }
  }
  // the measuring page asks the engine to time itself. Each timing waits until the chip has painted into the very buffers.
  function bench() {
    const timed = (fn) => { engine.sync(); const t = performance.now(); fn(); engine.sync(); return performance.now() - t; };
    const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
    const paintAll = () => { const job = engine.job(values); while (job.length) job.shift()(); };
    shownBox = box; fit(1); paintAll(); engine.relight(values);
    const idle = [];
    for (let i = 0; i < 5; i++) idle.push(timed(() => {}));
    const bakes = [], relights = [], frames = [];
    for (let i = 0; i < 3; i++) bakes.push(timed(() => { paintAll(); engine.relight(values); }));
    const d0 = engine.stats.draws; paintAll(); const perBake = engine.stats.draws - d0;
    engine.relight(values);
    for (let i = 0; i < 7; i++) relights.push(timed(() => engine.relight({ ...values, time: values.time + i * 0.01 })));
    engine.relight(values);
    // ten frames in a row, so the wait itself is small beside the work
    for (let i = 0; i < 5; i++) frames.push(timed(() => { for (let k = 0; k < 10; k++) engine.frame(values, 3 + k / 60); }));
    send({ type: 'bench', idle: med(idle), bake: med(bakes), relight: med(relights), frame: Math.max(0, med(frames) - med(idle)) / 10, perBake, shown: engine.shown, size: [canvas.width, canvas.height] });
  }
  return {
    receive(m) {
      if (m.type === 'init') {
        send({ type: 'hello' });
        canvas = m.canvas; values = m.values; box = m.box; opts = m.opts; hidden = m.hidden; still = m.still;
        canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); sched?.stop(); engine = sched = null; send({ type: 'lost' }); });
        canvas.addEventListener('webglcontextrestored', () => { if (!stopped) start(); });
        start(); return;
      }
      if (m.type === 'set') { Object.assign(values, m.values); sched?.poke(m.kind); }
      else if (m.type === 'size') { box = m.box; if (engine) { engine.size(box.w, box.h, box.ss); engine.output(canvas.width, canvas.height); sched.poke('camera'); } }
      else if (m.type === 'still') { still = m.on; sched?.setStill(still); }
      else if (m.type === 'hidden') { hidden = m.on; if (!hidden) sched?.wake(); }
      else if (m.type === 'bench') bench();
      else if (m.type === 'lose') { ext = gl.getExtension('WEBGL_lose_context'); ext.loseContext(); }
      else if (m.type === 'restore') ext?.restoreContext();
      else if (m.type === 'stop') { stopped = true; sched?.stop(); gl?.getExtension('WEBGL_lose_context')?.loseContext(); engine = sched = null; }
    },
  };
}
