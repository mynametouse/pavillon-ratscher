// v25-roboter: paints the picture of the garden's helpers beside the page (pflege/rob_bild.js asks once; built by viz3/build.py into dist/lazy/roboter.js,
// loaded as a module worker). Out: the two pictures as bytes, handed over.
import { ROBMAL } from '../pflege/rob_bild_rein.js';
self.onmessage = () => {
  try {
    const M = ROBMAL.maler();
    while (!M.schritt(200));
    self.postMessage({ farbe: M.farbe, orm: M.orm }, [M.farbe.buffer, M.orm.buffer]);
  } catch (x) {
    self.postMessage({ fehler: String((x && x.stack) || x) });
  }
};
