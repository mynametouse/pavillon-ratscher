// ===================== planer: what is asked about the true roofs before a garden is opened (VORAB, pure) =====================
// Apart from frisch.js, so that the pages before the garden do not load what tells the roofs there: the net that reads the photo, the heights, the neighbours (29 kB).
//   VORAB.offen(house) → will it get its true roof? One of the open map as it came; not one somebody corrected (geaendert) or drew
//   VORAB.noetig(packet) → does such a house stand there, in a country whose roofs are known?
//   await VORAB.voraus(packet, { abbruch, and what NETZ.mach takes }) → true: the very same files FRISCH.hole will ask for have been fetched, behind everything else under way, and read by
//       nobody. The service lets the browser keep them for a day, so they are there when the garden opens (they weigh 2 to 5 MB; planer/weiter.js, step 3). Never throws
//   VORAB.alle(packet) → all its houses, and those around     VORAB.frage(packet, netz) → the official houses there, HAEUSER.hole's answer
import { LAND } from '../karte/laender.js';
import { HAEUSER } from './haeuser.js';
import { NETZ } from './netz.js';
export const VORAB = (() => {
  const offen = h => h.quelle === 'basemap' && !h.geaendert,
    alle = p => [...p.bestand.filter(d => d.typ === 'haus'), ...((p.umgebung && p.umgebung.haeuser) || [])];

  const noetig = p => !!p.ort && LAND.bei(p.ort.lon, p.ort.lat, 2).length > 0 && alle(p).some(offen),
    frage = ({ ort, grenze, umgebung }, netz) => HAEUSER.hole({ ort, grenze }, { netz, radius: (umgebung && umgebung.radius) || 120 }); // prettier-ignore

  async function voraus(paket, { holen = (u, o) => fetch(u, o), ...netz } = {}) {
    if (!noetig(paket)) return false;
    const N = NETZ.mach({ ...netz, holen: (u, o) => holen(u, { ...o, priority: 'low' }) });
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
  return { offen, alle, noetig, frage, voraus };
})();
