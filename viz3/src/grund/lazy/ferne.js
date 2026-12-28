// planer: makes the land beyond the near ground beside the page (grund/ferne/ferne.js asks; built by viz3/planer/bauen3d.py into …/planer/lazy/, loaded as a
// module worker). In: { paket, tag } once, then { tag } for another day of the year. Out: { art: 'da' } at once, the answers of FERNEWERK.mach, { art: 'fehler', was }.
import { FERNEWERK } from '../ferne/ferne_werk.js';
let W = null;
const luft = () => new Promise(r => setTimeout(r)),
  // (it looks up for another day every fifty ms)
  nach = async gen => {
    for (let t = performance.now(), r = gen.next(); ; r = gen.next()) {
      if (r.done) return r.value;
      if (performance.now() - t > 50) {
        await luft();
        t = performance.now();
      }
    }
  },
  fehler = e => postMessage({ art: 'fehler', was: String((e && e.message) || e) });
self.onmessage = ({ data: { paket, tag } }) => {
  if (W) return void W.tag(tag).catch(fehler);
  W = FERNEWERK.mach({ paket, tag, nach, sende: (o, puffer) => postMessage(o, puffer) });
  W.los().catch(fehler);
};
postMessage({ art: 'da' });
