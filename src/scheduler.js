// scheduler: one animation-frame loop that paints only what is stale, in slices, and stops. At rest nothing runs.
// Contract: in = the engine, live values and hooks; out = poke(what). Fast chips earn beauty steps; slow ones get smaller, then still.
export const LADDER = [1, 0.75, 0.55, 0.4];
export function createScheduler(engine, values, opts) {
  const PLAY = opts.play ?? 8, gl = opts.gl, FADE = 450;
  let raf = 0, stale = { bake: true, light: true }, job = null, jobAt = 0, fence = null, waited = 0, gaps = null, camAt = -1e9, pokedAt = 0, last = 0, clock = opts.clock ?? 3;
  let hold = false, slow = [], still = false, first = true, lightQ = 1, stopped = false, owed = 0, rung = 0, scale = 1, count = 0, asked = -1, fadeAt = -1e9, burst = 2;
  let tier = opts.tier ?? 0, settled = opts.tier !== undefined, paintMs = 0, earn = false;
  engine.setTier(tier);
  const moving = () => !still && !opts.hidden() && (values.wind > 0 || values.snow > 0) && (performance.now() - pokedAt) / 1000 < PLAY;
  const unfinished = (f) => f && gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED;
  const mark = () => { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); return f; };
  // A few slices a frame, more for a chip that keeps up. "Keeping up" = it says it is done, or frames still arrive on
  // time. The done signal is only a hint: some browsers leave it unset for good, so nothing waits on it for long.
  function slices(gap) {
    const late = unfinished(fence), onTime = gap > 0 && gap < 22;
    if (late && !onTime && ++waited < 3) return;
    if (fence) { gl.deleteSync(fence); fence = null; burst = !late || onTime ? Math.min(16, burst * 2) : 4; }
    waited = 0;
    for (let i = 0; i < burst && job.length; i++) job.shift()();
    if (job.length) fence = mark();
  }
  // The next beauty step is taken only if the last one cost little. Frame timing and the done signal can both mislead
  // (WebKit keeps frames coming while the chip is far behind), so the light is painted once more and timed to the end.
  function judge() {
    const onTime = Math.max(...gaps) <= 34;
    gaps = null;
    if (settled) return;
    const t = performance.now(); engine.relight(values, 1); engine.sync(); const cost = performance.now() - t;
    if (tier > 0 && (!onTime || cost > 45)) { tier--; settled = true; }
    else if (onTime && cost < 25 && paintMs < 600 && rung === 0 && !still && tier < 2) tier++;
    else { settled = true; return; }
    engine.setTier(tier); stale.bake = true; camAt = -1e9; opts.onTier?.(tier);
  }
  function tick(now) {
    raf = 0;
    if (stopped || opts.hidden()) return;
    count++;
    const gap = last ? now - last : 0;
    last = now;
    let worked = false, relit = false;
    if (gaps && gap) { gaps.push(gap); if (gaps.length >= 3) judge(); }
    if (stale.bake && (first || stale.world)) {
      // a new world: a rough look at once, the sharp one in slices after
      const rough = engine.job(values, true); while (rough.length) rough.shift()();
      job = null; stale.world = false; first = false; stale.light = true; camAt = now - 1000; worked = true;
    } else if (stale.bake && now - camAt > 150) {
      if (!job) { job = engine.job(values); jobAt = now; fadeAt = -1e9; burst = 2; }
      slices(gap); worked = true;
      if (!job.length) { job = null; hold = false; stale.bake = false; stale.light = false; paintMs = now - jobAt; lightQ = 1; engine.relight(values, 1); relit = true; fadeAt = still || !engine.canFade ? -1e9 : now; earn = true; opts.onFull?.(tier); }
    }
    const busy = performance.now() - pokedAt < 250;
    // held: what is on screen is not relit until the new painting replaces it
    if (stale.light && !hold) { lightQ = busy ? 0.6 : 1; engine.relight(values, lightQ); stale.light = false; worked = relit = true; }
    else if (lightQ < 1 && !busy && !job && !hold) { lightQ = 1; engine.relight(values, 1); worked = relit = true; }
    const run = moving(), mix = Math.min(1, (now - fadeAt) / FADE);
    if (run) clock += Math.min(0.1, gap / 1000);
    // smaller picture only while things move; a resting picture is drawn at full size
    const want = run ? LADDER[rung] : 1;
    if (want !== scale) { scale = want; opts.onScale(scale); }
    // while painting in the background an unchanged screen is left alone, so the chip's time goes to the painting
    if (!job || run || relit || mix < 1 || asked >= 0) engine.frame(values, clock, 1, mix, hold);
    if (earn && mix >= 1) { earn = false; if (!settled) gaps = []; }
    const lag = asked >= 0 ? count - asked : 0; asked = -1;
    opts.onFrame?.({ worked, run, lag, rung: still ? LADDER.length : rung });
    // under 25 frames a second for 1.5 seconds: one step down, and only after the last step hold still
    if (run && !job && !stale.bake && gap && gap < 1500) slow.push(gap); else if (!run) slow = [];
    if (slow.length >= 6 && slow.reduce((a, b) => a + b, 0) > 1500) {
      const p80 = [...slow].sort((a, b) => a - b)[Math.floor(slow.length * 0.8)];
      slow = [];
      if (p80 > 40) { if (rung < LADDER.length - 1) rung++; else still = true; opts.onSlow?.(p80, still ? LADDER.length : rung); }
    }
    if (run || stale.bake || (stale.light && !hold) || lightQ < 1 || mix < 1 || gaps || earn) { owed = 2; raf = requestAnimationFrame(tick); }
    // WebKit can leave the last frame unshown when the chip was busy, so two plain frames follow before rest
    else if (owed > 0) { owed--; raf = requestAnimationFrame(tick); }
    else { last = 0; slow = []; opts.onRest?.(); }
  }
  const wake = () => { if (!raf && !stopped) raf = requestAnimationFrame(tick); };
  return {
    // what: 'world' (new seed), 'camera' (zoom, pan, size), 'light' (time, mist, snow, season), 'motion' (wind)
    poke(what) {
      pokedAt = performance.now(); fadeAt = -1e9; gaps = null; if (asked < 0) asked = count;
      if (what === 'world') { stale.bake = stale.world = true; job = null; }
      if (what === 'camera') { stale.bake = true; job = null; camAt = pokedAt; }
      if (what === 'light') stale.light = true;
      // trees appear or go: paint at once, and keep showing the old picture meanwhile
      if (what === 'layer') { stale.bake = true; job = null; hold = true; camAt = -1e9; }
      wake();
    },
    wake() { last = 0; slow = []; wake(); },
    setStill(on) { still = on; wake(); },
    get still() { return still; },
    stop() { stopped = true; cancelAnimationFrame(raf); raf = 0; },
  };
}
