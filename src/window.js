// window: the lake alone, without its own buttons, for a page that holds them.
import { createStage, serveWorker } from './stage.js';
import scene from './scenes/lake.js';
import { fromHash, DEFAULTS } from './values.js';

if (!self.document) serveWorker(scene); else {
  const box = document.getElementById('world'), O = location.origin;
  const values = fromHash(location.hash);
  const tell = () => { if (parent !== self) parent.postMessage({ lensmithPlay: 'lake', values: { time: values.time, snow: values.snow, mist: values.mist, wind: values.wind, season: values.season, seed: values.seed }, plain: !!box.dataset.why }, O); };
  const stage = createStage(box, scene, values, { onMode: tell });
  addEventListener('message', (e) => {
    const m = e.data;
    if (e.origin !== O || e.source !== parent || !m || !m.lensmithHost) return;
    if (m.lensmithHost === 'set') stage.set(m.key, m.value); else if (m.lensmithHost === 'reset') stage.setMany({ ...DEFAULTS });
    tell();
  });
  tell();
}
