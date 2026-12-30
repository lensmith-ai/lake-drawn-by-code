// stage: puts a scene in a box: drawn still first, then the live engine fades in over it, with every fallback.
// Contract: in = a box element, a scene and values; out = set(key, value), state. Handles resize, context loss, hidden tab, still modes.
import { createHost } from './host.js';
import { still } from './still.js';
import { clampValue } from './values.js';

// The live site allows no in-memory script, so the second thread starts from this very file.
const APP = self.document?.currentScript?.src;

// the same script runs on the second thread; there it only listens
export function serveWorker(scene) {
  const host = createHost(scene, (m) => postMessage(m));
  onmessage = (e) => host.receive(e.data);
}

export function createStage(box, scene, values, hooks = {}) {
  const flat = box.querySelector('canvas.still');
  let live = box.querySelector('canvas.live');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const times = { start: performance.now() };
  const state = { stats: null, resting: false, rung: 0, lag: 0, still: false, rungs: [], thread: 'page', tier: 0, tries: 0 };
  let send = null, lowPower = false, failed = '';
  const wantStill = () => motion.matches || lowPower || !!navigator.connection?.saveData;

  function size() {
    const r = box.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    let w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
    const cap = Math.sqrt(Math.min(1, 2.6e6 / (w * h)));
    w = Math.round(w * cap); h = Math.round(h * cap);
    return { w, h, ss: Math.min(dpr < 1.5 ? 1.5 : 1, Math.sqrt(3.2e6 / (w * h))) };
  }
  // quick = the first paint while the live engine is on its way: half size, so it costs a quarter
  // Every 2D canvas is kept in main memory (willReadFrequently). On one real laptop, Chrome's chip-accelerated 2D
  // canvas crashed the graphics process while drawing this still, and the page then had no WebGL at all.
  function drawFlat(quick) {
    let { w, h } = size();
    if (quick) { w = Math.round(w / 2); h = Math.round(h / 2); }
    flat.width = w; flat.height = h;
    still(flat.getContext('2d', { willReadFrequently: true }), scene, values, w, h, quick);
  }
  function showFlat(why) { delete box.dataset.busy; failed = why; drawFlat(); box.dataset.mode = 'still'; box.dataset.why = why; hooks.onMode?.('still', why); }
  // A browser can refuse WebGL for a moment, or lose it for good (a crashed graphics process). Try again with a
  // fresh canvas and thread, three times at most, before staying with the still.
  const WAITS = [400, 1200, 3000];
  let generation = 0, retry = 0, hello = 0, noThread = false, gone = false, drop = () => {};
  const newCanvas = () => { const fresh = live.cloneNode(); live.replaceWith(fresh); live = fresh; };
  function restart() {
    drop(); send = null;
    newCanvas();
    start();
  }
  // Leaving the page, also into the browser's history: the thread, the graphics context and the pictures are let go.
  // Coming back from history starts again from the values as they were.
  addEventListener('pagehide', () => {
    gone = true; generation++; clearTimeout(retry); clearTimeout(hello);
    drop(); drop = () => {}; send = null;
    newCanvas(); flat.width = flat.height = 0; box.dataset.mode = 'still';
  });
  addEventListener('pageshow', (e) => {
    if (!e.persisted || !gone) return;
    gone = false; failed = ''; state.tries = 0; drawFlat(true);
    start();
  });
  // Some browsers have the second thread but no WebGL there (seen in WebKit): then draw on the page's own thread.
  function leaveThread() { clearTimeout(hello); noThread = true; restart(); }
  function again(wait) {
    clearTimeout(retry);
    if (state.tries >= WAITS.length) return;
    retry = setTimeout(() => {
      state.tries++; box.dataset.tries = state.tries;
      restart();
    }, wait);
  }
  function onMessage(m) {
    if (m.type === 'hello') { clearTimeout(hello); return; }
    if (m.type === 'fail' && state.thread === 'second') { if (m.message) console.warn(m.message); leaveThread(); return; }
    if (m.type === 'state') {
      if (m.stats) state.stats = m.stats;
      state.resting = !!m.resting; state.still = m.still;
      if (m.lag) state.lag = m.lag;
      if (m.rung !== undefined) state.rung = m.rung;
      hooks.onState?.(state, m);
    } else if (m.type === 'compiled') { times.compiled = performance.now(); box.dataset.step = 'ready'; }
    else if (m.type === 'live') { clearTimeout(retry); box.dataset.mode = 'live'; box.dataset.step = 'rough'; delete box.dataset.why; failed = ''; times.first = performance.now(); hooks.onMode?.('live'); }
    else if (m.type === 'full') { delete box.dataset.busy; times.full ??= performance.now(); box.dataset.step = 'sharp'; state.shown = m.shown; state.tier = m.tier; hooks.onFull?.(); }
    else if (m.type === 'tier') state.tier = m.tier;
    else if (m.type === 'slow') { box.dataset.slow = m.ms; state.rung = m.rung; state.rungs.push(m.rung); }
    // a lost context often comes back by itself; if not, start over
    else if (m.type === 'lost') { showFlat('context-lost'); again(2500); }
    else if (m.type === 'fail') { if (m.message) console.warn(m.message); showFlat(m.why); if (m.why === 'no-webgl2') again(WAITS[state.tries] ?? 0); }
    else if (m.type === 'bench') hooks.onBench?.(m);
  }
  function start() {
    if (gone || send) return;
    const init = { type: 'init', values: { ...values }, box: size(), hidden: unseen(), still: wantStill(), opts: { play: hooks.play, clock: hooks.clock, preserve: hooks.preserve, tier: hooks.tier } };
    box.dataset.tries = state.tries; box.dataset.step = 'starting';
    const mine = ++generation, hear = (m) => { if (mine === generation) onMessage(m); };
    // second thread: nothing the graphics chip does can freeze the page there. Older browsers draw on the page's own thread.
    let worker = null, off = null;
    try {
      if (noThread || !live.transferControlToOffscreen || !new OffscreenCanvas(1, 1).getContext) throw 0;
      worker = new Worker(APP);
      worker.onmessage = (e) => hear(e.data);
      worker.onerror = () => hear({ type: 'fail', why: 'error' });
      off = live.transferControlToOffscreen();
      worker.postMessage({ ...init, canvas: off }, [off]);
      send = (m) => worker.postMessage(m); drop = () => worker.terminate(); state.thread = 'second';
      // a thread that never answers (blocked, or died silently) is left too
      hello = setTimeout(() => { if (mine === generation) leaveThread(); }, 4000);
    } catch (e) {
      // a half-started thread is ended here, and a canvas already handed to it cannot be drawn on: take a new one
      worker?.terminate();
      if (off) newCanvas();
      const host = createHost(scene, hear);
      send = (m) => host.receive(m); drop = () => host.receive({ type: 'stop' }); state.thread = 'page';
      send({ ...init, canvas: live });
    }
  }
  motion.addEventListener?.('change', () => send?.({ type: 'still', on: wantStill() }));
  let seen = true;
  const unseen = () => document.hidden || !seen;
  document.addEventListener('visibilitychange', () => send?.({ type: 'hidden', on: unseen() }));
  new IntersectionObserver((list) => { seen = list[list.length - 1].isIntersecting; send?.({ type: 'hidden', on: unseen() }); }).observe(box);
  navigator.getBattery?.().then((b) => {
    const read = () => { lowPower = !b.charging && b.level <= 0.2; send?.({ type: 'still', on: wantStill() }); };
    b.addEventListener('levelchange', read); b.addEventListener('chargingchange', read); read();
  }).catch(() => {});
  let pending = 0, was = '';
  new ResizeObserver(() => {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => {
      const s = size(), key = s.w + 'x' + s.h;
      if (box.dataset.mode === 'still') drawFlat(!failed);
      if (was && key !== was) send?.({ type: 'size', box: s });
      was = key;
    });
  }).observe(box);

  drawFlat(true); box.dataset.mode = 'still'; times.still = performance.now();
  requestAnimationFrame(() => { times.shown = performance.now(); setTimeout(start, 0); });

  const KIND = { seed: 'world', zoom: 'camera', panx: 'camera', pany: 'camera', wind: 'motion', time: 'light', mist: 'light', snow: 'light', season: 'light', heightLine: 'light', shadows: 'light', lift: 'camera' };
  return {
    values, times, state,
    set(key, value) {
      const was = values[key];
      values[key] = clampValue(key, value);
      state.resting = false;
      // trees and built things appear at step 5: crossing that line paints the world again
      const kind = key === 'layer' ? ((was < 5) === (values[key] < 5) ? 'light' : 'layer') : KIND[key];
      if (send && !failed && kind === 'layer') box.dataset.busy = 1;
      if (send && !failed) send({ type: 'set', values: { [key]: values[key] }, kind }); else drawFlat(!failed);
    },
    send: (m) => { state.resting = false; send?.(m); },
    // several values at once, as one message. If they need a new painting (parts appear or the view moves), the
    // picture on screen is held exactly as it is until the new one is ready.
    setMany(changes) {
      const next = {}; let repaint = false;
      for (const key in changes) {
        const value = clampValue(key, changes[key]), was = values[key];
        if (value === was) continue;
        if (key === 'layer' ? (was < 5) !== (value < 5) : KIND[key] === 'camera') repaint = true;
        values[key] = next[key] = value;
      }
      if (!Object.keys(next).length) return;
      state.resting = false;
      if (!send || failed) return drawFlat(!failed);
      if (repaint) box.dataset.busy = 1;
      send({ type: 'set', values: next, kind: repaint ? 'layer' : 'light' });
    },
  };
}
