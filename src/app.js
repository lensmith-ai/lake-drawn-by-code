// app: the experiment page. The lake fills the screen; one overlay of fixed height chooses a number, steps it and
// says what it does. The six steps of "how it is drawn" use the same overlay and the same spots.
import { createStage, serveWorker } from './stage.js';
import scene from './scenes/lake.js';
import { fromHash, DEFAULTS } from './values.js';
import { lightAt } from './light.js';

if (!self.document) serveWorker(scene); else page();

function page() {
  const $ = (id) => document.getElementById(id);
  const clock = (t) => { const m = Math.round(t * 60) % 1440, h = Math.floor(m / 60); return (h % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (h < 12 ? ' am' : ' pm'); };
  const num = (x) => String(Math.round(x * 100) / 100);
  const STEPS = [
    { name: 'Height', key: 'heightLine', say: 'The land is one number per spot: how high it is. Lighter is higher, and the line marks one height.' },
    { name: 'Light', key: 'time', say: 'The sun is the only lamp: ground facing it is bright, facing away is dim. The lake is still flat.' },
    { name: 'Shadow', key: 'shadows', say: 'A hill in front of the sun casts shadow. Step shadows down to lose them. The lake is still flat.' },
    { name: 'Haze', key: 'mist', say: 'Far things fade into the sky color, so they look far away. The lake is still a flat sheet.' },
    { name: 'Trees and cabin', key: 'snow', say: 'Rules place every tree, stone and reed, and build the cabin. The lake is still a flat sheet.' },
    { name: 'Water', key: 'wind', say: 'The lake is the same scene drawn again upside down, then bent by ripples.' },
  ];
  const HILLS = { time: 17.5, zoom: 1.7, panx: 1, pany: 0.6 };
  const box = $('world'), over = $('over'), value = $('num');
  const meta = Object.fromEntries([...document.querySelectorAll('.lk-v')].map((e) => [e.dataset.k, e]));
  const values = fromHash(location.hash);
  // look lower by as much as the overlay covers, so the cabin and the dock stay in clear sight
  const liftFor = () => Math.round(Math.min(0.15, Math.max(0, over.offsetHeight / box.clientHeight - 0.27)) * 100) / 100;
  values.lift = liftFor();
  let key = 'time', step = 0, hour = null, peek = false, chosen = 'time';   // chosen: the reader's pick, kept through the steps
  const stage = createStage(box, scene, values, {
    // only for tests that read the canvas back: without it a read after the frame is shown comes back empty
    preserve: /[#&]probe/.test(location.hash),
    onMode: (mode) => flat(mode === 'still'),
  });
  window.__stage = stage;

  const of = (k) => meta[k].dataset;
  // Without WebGL2 the plain picture is all there is. Only what really changes it is offered (the time, the snow and the
  // valley number), and no program line is shown, because the lines shown are the ones WebGL2 runs.
  const PLAIN = { time: null, snow: 'More snow turns more of the picture white.', seed: 'This number moves the trees and the small strokes around.' };
  function flat(plain) {
    const had = over.contains(document.activeElement);
    if (plain && step) go(0);
    box.toggleAttribute('data-flat', plain);
    $('plain').hidden = !plain; $('start').hidden = plain || step > 0; $('peek').hidden = plain;
    for (const c of $('chips').children) c.hidden = plain && !(c.dataset.pick in PLAIN);
    if (plain) { peek = false; if (!(key in PLAIN)) key = chosen = 'time'; }
    show();
    // the keyboard was on something that has just been put away: to the chosen number's button
    const at = document.activeElement;
    if (had && (!at || at === document.body || at.closest('[hidden]'))) $('chips').querySelector(`[data-pick="${key}"]`).focus({ preventScroll: true });
  }
  const shown = () => (key === 'seed' ? String(values.seed) : num(values[key]));
  // the picture's description for a screen reader follows what is drawn: the hour, snow, autumn and mist
  function describe() {
    const night = lightAt(values.time).night > 0.5, hourName = night ? 'at night, the cabin windows lit' : values.time < 10 ? 'in the morning' : values.time < 15.5 ? 'in the middle of the day' : 'in the evening';
    // the plain picture shows neither autumn nor thick mist, so its description does not claim them
    const full = !box.hasAttribute('data-flat');
    const extra = [values.snow >= 0.4 ? 'Snow covers the ground and the peaks.' : full && values.season >= 0.4 ? 'The trees have autumn colors.' : '', full && values.mist >= 0.6 ? 'Thick mist lies over the water.' : ''];
    const text = ['A log cabin on a mountain lake with pine forest and snow peaks, ' + hourName + ', drawn by code.', ...extra].filter(Boolean).join(' ');
    const picture = box.querySelector('canvas.still');
    if (picture.getAttribute('aria-label') !== text) picture.setAttribute('aria-label', text);
  }
  function show() {
    describe();
    const m = of(key), v = values[key];
    $('code-line').innerHTML = '';
    const b = document.createElement('b'); b.textContent = shown();
    $('code-line').append((key === 'heightLine' ? 'heightLine' : key) + ' = ', b);
    const extra = key === 'time' ? clock(v) : key === 'seed' ? 'the valley number' : '';
    $('note').textContent = extra;
    value.setAttribute('aria-label', m.label); value.setAttribute('aria-valuemin', m.min); value.setAttribute('aria-valuemax', m.max); value.setAttribute('aria-valuenow', v);
    value.setAttribute('aria-valuetext', key === 'time' ? shown() + ' hours, ' + clock(v) : shown() + (m.unit ? ' ' + m.unit : ''));
    $('less').disabled = v <= +m.min; $('more').disabled = v >= +m.max;
    $('less').setAttribute('aria-label', m.label + ': less'); $('more').setAttribute('aria-label', m.label + ': more');
    for (const c of $('chips').children) c.setAttribute('aria-pressed', c.dataset.pick === key);
    // one fixed space: the plain sentence, or the line of the program
    $('say').hidden = peek; $('say').textContent = step ? STEPS[step - 1].say : (box.hasAttribute('data-flat') && PLAIN[key]) || m.say;
    for (const k in meta) {
      const used = meta[k].querySelector('.lx-used');
      used.hidden = !(peek && k === key);
      if (k === key) for (const slot of used.querySelectorAll('.lx-slot')) slot.textContent = shown();
    }
    $('peek').setAttribute('aria-pressed', peek);
  }
  function light() {
    const other = value.classList.contains('lk-lit');
    value.classList.remove('lk-lit', 'lk-lit2'); value.classList.add(other ? 'lk-lit2' : 'lk-lit');
  }
  function set(v, fine) {
    const m = of(key), s = fine ? (key === 'seed' ? 1 : 0.01) : 0.01;
    const to = Math.min(+m.max, Math.max(+m.min, Math.round(v / s) * s));
    if (to === values[key]) return;
    stage.set(key, to); light(); show();
  }
  const by = (n) => set(values[key] + n * +of(key).step);

  // Plus and minus: one step when the finger lifts, or hold to repeat. A finger that goes on to scroll the page is
  // cancelled by the browser before it lifts, so a swipe that starts on a button changes nothing.
  let timer = 0, held = null, repeated = false;
  const stop = () => { clearTimeout(timer); clearInterval(timer); held = null; };
  for (const [id, n] of [['less', -1], ['more', 1]]) {
    const b = $(id);
    b.addEventListener('pointerdown', (e) => { if (e.button > 0 || b.disabled) return; stop(); held = b; repeated = false; timer = setTimeout(() => { repeated = true; by(n); timer = setInterval(() => (b.disabled ? stop() : by(n)), 110); }, 420); });
    b.addEventListener('pointerup', () => { if (held === b && !repeated) by(n); stop(); });
    b.addEventListener('click', (e) => { if (e.detail === 0) by(n); });   // keyboard or screen reader
    b.addEventListener('pointerleave', stop);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, stop);

  // drag sideways on the number: it follows the finger
  let drag = null;
  value.addEventListener('pointerdown', (e) => { if (e.button > 0) return; drag = { x: e.clientX, from: values[key], id: e.pointerId }; value.setPointerCapture(e.pointerId); });
  value.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, m = of(key);
    if (Math.abs(dx) > 4) set(drag.from + (key === 'seed' ? Math.round(dx / 24) : (dx / 240) * (+m.max - +m.min)), true);
  });
  for (const t of ['pointerup', 'pointercancel']) value.addEventListener(t, () => { drag = null; });
  value.addEventListener('keydown', (e) => {
    const n = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key], m = of(key);
    if (n) by(n); else if (e.key === 'Home') set(+m.min); else if (e.key === 'End') set(+m.max); else return;
    e.preventDefault();
  });

  $('chips').addEventListener('click', (e) => { const c = e.target.closest('button'); if (c) { key = chosen = c.dataset.pick; show(); } });
  $('peek').addEventListener('click', () => { peek = !peek; show(); });
  $('reset').addEventListener('click', () => { const to = { ...DEFAULTS, lift: values.lift, layer: values.layer }; stage.setMany(to); light(); show(); });

  function go(n) {
    const early = n === 2 || n === 3;
    if (early && hour === null) hour = values.time;
    const was = step;
    step = n;
    const to = { layer: n || 6 };
    // each step gives back what it moved
    if (was && STEPS[was - 1].key !== 'time') to[STEPS[was - 1].key] = DEFAULTS[STEPS[was - 1].key];
    // steps 2 and 3 borrow a low evening sun and a closer look at the hills, where the shadows are largest
    if (early || was === 2 || was === 3) for (const k of ['zoom', 'panx', 'pany']) to[k] = early ? HILLS[k] : DEFAULTS[k];
    if (early) to.time = HILLS.time; else if (hour !== null) { to.time = hour; hour = null; }
    stage.setMany(to);
    key = n ? STEPS[n - 1].key : chosen;
    $('chips').hidden = n > 0; $('head').hidden = !n;
    $('start').hidden = n > 0; $('reset').hidden = n > 0; $('next').hidden = !n;
    $('back').hidden = n < 2;
    if (n) { $('count').textContent = 'Step ' + n + ' of 6: ' + STEPS[n - 1].name; $('next').textContent = n === 6 ? 'Done' : 'Next'; }
    show();
    // a button that was just put away must not take the keyboard's place with it: on to Next, or back to Build it
    const at = document.activeElement;
    if (!at || at === document.body || at.hidden || at.closest('[hidden]')) (n ? $('next') : $('start')).focus({ preventScroll: true });
  }
  $('start').addEventListener('click', () => go(1));
  $('back').addEventListener('click', () => go(step - 1));
  $('next').addEventListener('click', () => go(step === 6 ? 0 : step + 1));
  $('close').addEventListener('click', () => go(0));

  // the title leaves at the first touch; a tap on the picture puts the overlay away and brings it back
  box.addEventListener('pointerdown', () => { box.dataset.touched = 1; });
  box.addEventListener('keydown', () => { box.dataset.touched = 1; });
  box.addEventListener('click', (e) => { if (e.target.tagName === 'CANVAS') box.toggleAttribute('data-bare'); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') box.removeAttribute('data-bare'); });
  // the same from the keyboard: a button that shows when it has focus, outside the overlay so it stays reachable
  const hide = $('hide'), named = () => { if (hide) hide.textContent = box.hasAttribute('data-bare') ? 'Show controls' : 'Hide controls'; };
  hide?.addEventListener('click', () => box.toggleAttribute('data-bare'));
  new MutationObserver(named).observe(box, { attributes: true, attributeFilter: ['data-bare'] });
  new ResizeObserver(() => { const lift = liftFor(); if (!box.hasAttribute('data-bare') && Math.abs(lift - values.lift) > 0.005) stage.set('lift', lift); }).observe(box);
  show();
}
