// ===================== planer: the true roofs, fetched each time a garden is opened (FRISCH, pure) =====================
// The official 3D houses (haeuser.js) may be shown, but not kept: their licence („basemap.de 3D-Beta“, 2.3) wants the data used with the service only. So a kept garden has
// the outlines of the open map with a usual roof (daten.js), and while the program of the 3D garden loads, the houses are asked for anew and laid over them, in memory only:
// planer/laden.js shows what comes back here and keeps, saves and shares what it was given.
//   await FRISCH.hole(packet, { zeit = 6000 (ms), foto: the photo of the surroundings (DACHFARBE.hole) or a promise of it, and what NETZ.mach takes }) → the packet to show, a new one;
//       the very same if nothing came. Never throws
//   await FRISCH.voraus(packet, { abbruch, and what NETZ.mach takes }) → true: the very same files have been fetched, behind everything else under way, and read by nobody. The
//       service lets the browser keep them for a day, so they are there when the garden opens (they weigh 2 to 5 MB; planer/weiter.js, step 3). Never throws
//   FRISCH.lege(packet, houses, quelle) → a new packet: every house of the open map that an official one covers has its shape. Names stay, so what was planned finds its house;
//       so do the doors somebody has set, each at the part of the house it is nearest to. What the official model does not have yet looks like its neighbours (nachbardach.js)
//   FRISCH.geprueft(official houses, photo?) → the same without roofs that cannot be right: a tree over a garage, a slope on a flat roof (passend.js, dachprobe.js, dachlicht.js). What was
//       put right or is in doubt says dachGeschaetzt
//   FRISCH.offen(house) → will it get its true roof?
// A house somebody corrected (geaendert) or drew stays as it is; one that was taken away does not come back.
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUND } from '../grund_schema.js';
import { LAND } from '../karte/laender.js';
import { SCHREBERHAUS } from '../karte/schreber_haus.js';
import { DACHLICHT } from './dachlicht.js';
import { DACHPROBE } from './dachprobe.js';
import { HAEUSER } from './haeuser.js';
import { MISCH } from './misch.js';
import { NACHBARDACH } from './nachbardach.js';
import { NETZ } from './netz.js';
import { PASSEND } from './passend.js';
export const FRISCH = (() => {
  const FORM = ['grundriss', 'loecher', 'traufe', 'first', 'dach', 'az', 'flaechen', 'quelle', 'sicher', 'hoeheGeschaetzt', 'dachGeschaetzt'], // prettier-ignore
    flach = h => ({ umriss: h.grundriss, loecher: h.loecher }),
    // a house of the open map as it came
    offen = h => h.quelle === 'basemap' && !h.geaendert,
    alle = p => [...p.bestand.filter(d => d.typ === 'haus'), ...((p.umgebung && p.umgebung.haeuser) || [])];

  // the official houses without the roofs that cannot be right
  function geprueft(H, foto) {
    const L = PASSEND.huetten(H);
    return DACHPROBE.pruefe(L, foto ? { licht: DACHLICHT.mach(foto, L) } : {});
  }

  function lege(paket, H, quelle) {
    const boden = paket.gelaende ? GRUND.hoehe(paket) : () => 0,
      da = alle(paket).map(h => ({ h, F: flach(h), m: MISCH.groesse(flach(h)), neu: [], bedeckt: 0 }));
    // each official house belongs to the one it has most in common with
    for (const o of H) {
      const F = flach(o),
        m = MISCH.groesse(F);
      let best = null,
        meist = 0;
      for (const d of da) {
        const g = MISCH.gemeinsam(F, d.F);
        d.bedeckt += g;
        if (g > meist) [best, meist] = [d, g];
      }
      if (best && meist > 0.5 * Math.min(m, best.m)) best.neu.push([meist, o]);
    }
    let ersetzt = 0;
    // (the other parts: that door is there, so none of its kind is guessed for them)
    const beiTeil = (t, L) => {
      const w = L.map(o => Math.abs(GBFORM.abstand(o.grundriss, t.x, t.y)));
      return w.indexOf(Math.min(...w));
    };
    const form = (h, o, id) => {
        const q = { ...h, ...(id ? { id } : {}) };
        for (const k of FORM) {
          if (o[k] === undefined) delete q[k];
          else q[k] = o[k];
        }
        // (what stands in a colony of allotments is a hut, whatever the offices call it: karte/schreber_haus.js)
        const laube = h.funktion === 'laube';
        if (o.funktion && !o.funktionGeschaetzt && !laube) q.funktion = o.funktion;
        delete q.geschosse;
        const f = PASSEND.aufBoden(q, boden);
        return laube ? SCHREBERHAUS.huette(f) : f;
      },
      nach = new Map(
        da.map(({ h, m, neu, bedeckt }) => {
          if (!offen(h)) return [h, [h]];
          // (a part of a house that the official one has in one piece with its neighbour)
          if (!neu.length) return [h, bedeckt > 0.7 * m ? [] : [h]];
          ersetzt++;
          const L = neu
            .sort((a, b) => b[0] - a[0])
            .map(([, o], i) => form(h, o, i && h.id ? `${h.id}-${i + 1}` : h.id));
          return [h, h.tueren ? L.map((o, i) => ({ ...o, tueren: h.tueren.map(t => (beiTeil(t, L) === i ? t : { ...t, weg: true })) })) : L]; // prettier-ignore
        })
      ),
      einfach = h => {
        if (h.quelle !== 'lod2' || !h.flaechen || !HAEUSER.einfach(h)) return h;
        const { flaechen, ...q } = h; // eslint-disable-line no-unused-vars
        return q;
      };
    if (!ersetzt) return paket;
    // what nobody measured looks like its street
    const L = [...nach.values()].flat(),
      wie = new Map(NACHBARDACH.rate(L).map((h, i) => [L[i], h])),
      alleNeu = d => nach.get(d).map(h => wie.get(h));
    return {
      ...paket,
      bestand: paket.bestand.flatMap(d => (nach.has(d) ? alleNeu(d) : [d])),
      umgebung: { ...paket.umgebung, haeuser: ((paket.umgebung && paket.umgebung.haeuser) || []).flatMap(alleNeu).map(einfach) }, // prettier-ignore
      quellen: [...(paket.quellen || []), ...(quelle ? [quelle] : [])],
    };
  }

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

  async function hole(paket, { zeit = 6000, foto = null, ...netz } = {}) {
    if (!noetig(paket)) return paket;
    const stopp = new AbortController(),
      uhr = setTimeout(() => stopp.abort(), zeit),
      // (a photo that comes too late or not at all is none)
      bild = Promise.race([foto, new Promise(ja => stopp.signal.addEventListener('abort', () => ja(null)))]).catch(() => null); // prettier-ignore
    try {
      const r = await frage(paket, NETZ.mach({ ...netz, abbruch: stopp.signal }));
      return r.haeuser.length ? lege(paket, geprueft(r.haeuser, await bild), r.quelle) : paket;
    } catch (e) {
      return paket;
    } finally {
      clearTimeout(uhr);
    }
  }
  return { hole, voraus, lege, geprueft, offen };
})();
