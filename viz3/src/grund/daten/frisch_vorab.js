// ===================== planer: what is asked about the true roofs before a garden is opened (VORAB, pure) =====================
// Apart from frisch.js, so that the pages before the garden do not load what tells the roofs there: the net that reads the photo, the heights, the neighbours (29 kB).
//   VORAB.offen(house) → will it get its true roof? One of the open map as it came; not one somebody corrected (geaendert) or drew
//   VORAB.noetig(packet) → does such a house stand there, in a country whose roofs are known?
//   await VORAB.voraus(packet, { abbruch, and what NETZ.mach takes }) → true: the very same files FRISCH.hole will ask for have been fetched, behind everything else under way, and read by
//       nobody. The service lets the browser keep them for a day, so they are there when the garden opens (they weigh 2 to 5 MB; planer/weiter.js, step 3). Never throws
//       With them the photo of the land round it and the heights measured from the air (1 MB), whose services let nobody keep an answer: put into a store of ours (dienstlager.js)
//   VORAB.alle(packet) → all its houses, and those around     VORAB.frage(packet, netz) → the official houses there, HAEUSER.hole's answer
//   VORAB.umland(packet) → the piece of that photo, for LUFTBILD.bild      VORAB.hoehen(packet) → the piece of those heights, for OBERFLAECHE.hole
import { KACHELFOTO } from '../karte/kachelfoto.js';
import { LAND } from '../karte/laender.js';
import { LUFTBILD } from '../karte/luftbild.js';
import { OBERFLAECHE } from '../karte/oberflaeche.js';
import { LUFTREIN } from '../welt/luftbild_rein.js';
import { DIENSTLAGER } from './dienstlager.js';
import { HAEUSER } from './haeuser.js';
import { NETZ } from './netz.js';
export const VORAB = (() => {
  const WEIT = 150, // metres from the middle: farther nobody asks for heights
    FEIN = 45; // … and around the border, where they come in cells of 25 cm (Saxony: the whole would weigh 2 MB, 0.5 MB in cells of 1 m)
  const offen = h => h.quelle === 'basemap' && !h.geaendert,
    alle = p => [...p.bestand.filter(d => d.typ === 'haus'), ...((p.umgebung && p.umgebung.haeuser) || [])];

  const noetig = p => !!p.ort && LAND.bei(p.ort.lon, p.ort.lat, 2).length > 0 && alle(p).some(offen),
    frage = ({ ort, grenze, umgebung }, netz) => HAEUSER.hole({ ort, grenze }, { netz, radius: (umgebung && umgebung.radius) || 120 }); // prettier-ignore

  function umland({ ort, grenze }) {
    const K = LUFTREIN.umland(grenze);
    return { ort, kasten: [K.x0, K.y0, K.x1, K.y1], mProPx: K.mProPx };
  }
  // (as far as houses are shown)
  function hoehen({ ort, grenze, umgebung }) {
    const q = OBERFLAECHE.fuer(ort.bundesland || LAND.bei(ort.lon, ort.lat, 0.05)[0]),
      weit = Math.max(0, ...(grenze || []).map(p => Math.hypot(...p))),
      r = Math.min(WEIT, (umgebung && umgebung.radius) || 120, q && q.m < 1 ? weit + FEIN : Infinity);
    return { ort, kasten: [-r, -r, r, r] };
  }
  // photo and heights into the store; where there is none the garden would have to ask once more anyway
  async function bilder(paket, holen, abbruch) {
    if (!paket.ort || !LAND.dienste(paket.ort.lon, paket.ort.lat, 1.5).length || !(await DIENSTLAGER.da())) return;
    const netz = (u, o) => holen(u, { ...o, ...(abbruch && { signal: abbruch }) }),
      foto = async () => DIENSTLAGER.voraus(LUFTBILD.ausschnitt(umland(paket))[0].url, {}, KACHELFOTO.ueber(netz));
    await Promise.allSettled([foto(), OBERFLAECHE.hole(hoehen(paket), { holen: DIENSTLAGER.ueber(netz) })]);
  }

  async function voraus(paket, { holen = (u, o) => fetch(u, o), ...netz } = {}) {
    const leise = (u, o) => holen(u, { ...o, priority: 'low' }),
      neben = bilder(paket, leise, netz.abbruch),
      r = await haeuser(paket, { ...netz, holen: leise });
    await neben;
    return r;
  }
  async function haeuser(paket, netz) {
    if (!noetig(paket)) return false;
    const N = NETZ.mach(netz);
    let da = 0,
      weg = 0;
    // (a tile that came is handed on as an empty one: reading it would take the page's time)
    const hole = (u, art, o) =>
      N.hole(u, art, o).then(
        b => (art === 'bytes' ? (da++, null) : b),
        e => {
          weg++;
          throw e;
        }
      );
    try {
      await frage(paket, { ...N, hole });
    } catch (e) {
      return false;
    }
    return da > 0 && !weg;
  }
  return { offen, alle, noetig, frage, umland, hoehen, voraus };
})();
