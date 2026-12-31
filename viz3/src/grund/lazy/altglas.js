// The greenhouse of old windows, drawn beside the page (grund/ideen/id_altglas.js; asked by id_altglas_bau.js): forty thousand triangles take a tenth of a second, and nobody should feel it.
// { nr, …what altglas() takes } → { nr, L: its parts }
import { altglas } from '../ideen/id_altglas.js';
self.onmessage = ({ data: { nr, ...q } }) => {
  const L = altglas(q);
  self.postMessage(
    { nr, L },
    L.flatMap(t => [t.pos.buffer, t.nor.buffer, t.uv.buffer, t.far.buffer, t.idx.buffer])
  );
};
