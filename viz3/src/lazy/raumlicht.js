// v25-drinnen: works out the light of a room beside the page (drinnen/raumlicht.js asks; built by viz3/build.py into dist/lazy/raumlicht.js, loaded as a
// module worker), so that no picture waits for it. In: { id, nr, R? the room, w? the way to the sun, S the strengths, d: [c, s] the room's x axis in the
// garden } or { weg: id }; out: its two pictures (RAUMREIN.mische) and, for a new room, its grid.
import { RAUMREIN as RR } from '../drinnen/raum_rein.js';
const ALL = new Map();
self.onmessage = e => {
  const o = e.data;
  if (o.weg !== undefined) {
    ALL.delete(o.weg);
    return;
  }
  try {
    const t = performance.now();
    if (o.R) ALL.set(o.id, RR.ganz(RR.loese(o.R)));
    const sol = ALL.get(o.id);
    if (o.w) RR.ganz(RR.sonne(sol, o.w));
    const [c, s] = o.d,
      M = RR.mische(sol, { ...o.S, dreh: (x, y, z) => [x * c - y * s, z, -(x * s + y * c)] });
    self.postMessage(
      {
        id: o.id,
        nr: o.nr,
        G: o.R ? sol.G : null,
        gewinn: sol.gewinn,
        a: M.a,
        b: M.b,
        lo: M.lo,
        hi: M.hi,
        ms: performance.now() - t,
      },
      [M.a.buffer, M.b.buffer]
    );
  } catch (x) {
    self.postMessage({ id: o.id, nr: o.nr, fehler: String((x && x.stack) || x) });
  }
};
