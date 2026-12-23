// natur-stauden: paints the leaves and flowers, builds the plants and their pictures for the distance beside the page (gbau/gb_staude.js asks;
// built by viz3/build.py into dist/lazy/stauden.js, loaded as a module worker). In: an order of GBSTAUDEWERK.mach; out: its answer.
import { GBSTAUDEWERK as W } from '../gbau/gb_staude_werk.js';
self.onmessage = e => {
  const o = e.data;
  try {
    const t = performance.now(),
      r = W.mach(o);
    r.ms = +(performance.now() - t).toFixed(1);
    self.postMessage(r, W.last(r));
  } catch (x) {
    self.postMessage({ nr: o.nr, art: o.art, tag: o.tag, fehler: String((x && x.stack) || x) });
  }
};
