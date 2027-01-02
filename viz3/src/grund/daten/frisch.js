// ===================== planer: the true roofs, fetched each time a garden is opened (FRISCH, pure) =====================
// The official 3D houses (haeuser.js) may be shown, but not kept: their licence („basemap.de 3D-Beta“, 2.3) wants the data used with the service only. So a kept garden has
// the outlines of the open map with a usual roof (daten.js), and while the program of the 3D garden loads, the houses are asked for anew and laid over them, in memory only:
// planer/laden.js shows what comes back here and keeps, saves and shares what it was given.
//   await FRISCH.hole(packet, { zeit = 6000 (ms), foto: the photo of the surroundings (DACHFARBE.hole) or a promise of it, and what NETZ.mach takes }) → the packet to show, a new one;
//       the very same if nothing came. Never throws
//   FRISCH.lege(packet, houses, quelle, sicht?) → a new packet: every house of the open map that an official one covers has its shape. Names stay, so what was planned finds its house;
//       so do the doors somebody has set, each at the part of the house it is nearest to. What the official model does not have yet looks as the photo, the heights measured from the air
//       (five states give them away: karte/oberflaeche.js, dachhoch.js) and its neighbours tell (nachbardach.js). The sheds and garages near by get the roof the photo or the heights show
//       clearly (kleinblick.js)
//   FRISCH.geprueft(official houses, sicht?) → the same without roofs that cannot be right: a tree over a garage, a slope on a flat roof (passend.js, dachprobe.js). What was put right or is
//       in doubt says dachGeschaetzt. sicht: what the photo shows of a house, DACHLICHT.mach(photo, houses)
//   FRISCH.voraus, FRISCH.offen: frisch_vorab.js
// A house somebody corrected (geaendert) or drew stays as it is; one that was taken away does not come back.
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUND } from '../grund_schema.js';
import { OBERFLAECHE } from '../karte/oberflaeche.js';
import { SCHREBERHAUS } from '../karte/schreber_haus.js';
import { DACHHOCH } from './dachhoch.js';
import { DACHLICHT } from './dachlicht.js';
import { DACHPROBE } from './dachprobe.js';
import { DIENSTLAGER } from './dienstlager.js';
import { VORAB } from './frisch_vorab.js';
import { HAEUSER } from './haeuser.js';
import { KLEINBLICK } from './kleinblick.js';
import { KLEINDACH } from './kleindach.js';
import { MISCH } from './misch.js';
import { NACHBARDACH } from './nachbardach.js';
import { NETZ } from './netz.js';
import { PASSEND } from './passend.js';
import { STUECK } from './stueck.js';
export const FRISCH = (() => {
  const FORM = ['grundriss', 'loecher', 'traufe', 'first', 'dach', 'az', 'flaechen', 'quelle', 'sicher', 'hoeheGeschaetzt', 'dachGeschaetzt'], // prettier-ignore
    GEDULD = 1500, // ms the official roofs wait for them, once they are there themselves
    flach = h => ({ umriss: h.grundriss, loecher: h.loecher }),
    { offen, alle, noetig, frage, voraus } = VORAB;

  // the official houses without the roofs that cannot be right
  const geprueft = (H, sicht) => DACHPROBE.pruefe(PASSEND.huetten(H), { sicht });
  // what the photo shows of a house: DACHLICHT's word
  const blick = (foto, H) => (foto && foto.data ? DACHLICHT.mach(foto, H) : null);

  // the official houses over the outlines of the open map
  function decke(paket, H, quelle) {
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
      );
    if (!ersetzt) return paket;
    return { ...tausche(paket, d => nach.get(d) || [d]), quellen: [...(paket.quellen || []), ...(quelle ? [quelle] : [])] }; // prettier-ignore
  }
  // the packet with what fuer(thing) tells instead of each thing and of each house around
  const tausche = (p, fuer) => ({ ...p, bestand: p.bestand.flatMap(fuer), umgebung: { ...p.umgebung, haeuser: ((p.umgebung && p.umgebung.haeuser) || []).flatMap(fuer) } }); // prettier-ignore

  // the heights somebody measured from the air, as far as houses are shown, R of OBERFLAECHE.hole. null: nobody gives them away there, or they did not come
  // (too late for this time, they are kept for the next: dienstlager.js)
  const messung = (paket, holen) => OBERFLAECHE.hole(VORAB.hoehen(paket), { holen: DIENSTLAGER.ueber(holen) }).catch(() => null); // prettier-ignore
  const vonOben = R => ({ ...OBERFLAECHE.quelle(R.land), was: 'Häuser und Dächer' });

  // the houses nobody measured look as the photo, the heights measured from the air and their street tell
  function neue(paket, sicht, hoch) {
    const L = alle(paket),
      wie = new Map(NACHBARDACH.rate(L, { sicht, hoch }).map((h, i) => [L[i], h]));
    return tausche(paket, d => [wie.get(d) || d]);
  }
  // (what the kind of a roof tells as well as its faces do goes without them)
  function einfach(h) {
    if (h.quelle !== 'lod2' || !h.flaechen || !HAEUSER.einfach(h)) return h;
    const { flaechen, ...q } = h; // eslint-disable-line no-unused-vars
    return q;
  }
  const schlank = p => ({ ...p, umgebung: { ...p.umgebung, haeuser: p.umgebung.haeuser.map(einfach) } });

  function lege(paket, H, quelle, sicht) {
    const p = decke(paket, H, quelle);
    return p === paket ? p : schlank(neue(p, sicht));
  }

  // The very same, asked beforehand whom it will look at: that is done in pieces (dachlicht.js), and the page goes on moving
  async function mitBlick(sicht, tu) {
    if (sicht) {
      const L = new Set();
      tu(h => (L.add(h), null));
      await STUECK.weise(L, sicht);
    }
    return tu(sicht);
  }

  // The huts of a colony nobody has measured, most of them read from the photo themselves (karte/schreber_laube.js), stand there with a gable along their longer side. The photo knows better.
  // Its judge has learnt from houses, so each hut is shown to it as large as a small one
  const huetten = paket => alle(paket).filter(h => h.funktion === 'laube' && !h.geaendert && (h.quelle === 'luftbild' || h.dachGeschaetzt)), // prettier-ignore
    HAUS = 55, // m²
    VIELE = 80; // the nearest: looking at one takes 10 to 20 ms
  async function gedeckt(paket, foto) {
    const weg = h => Math.hypot(...GBFORM.mitte(h.grundriss)),
      L = huetten(paket).sort((a, b) => weg(a) - weg(b)).slice(0, VIELE), // prettier-ignore
      wie = new Map();
    if (!L.length || !foto || !foto.data) return paket;
    await STUECK.weise(L, h => {
      const k = Math.sqrt(HAUS / GBFORM.inhalt(h.grundriss)),
        g = { typ: 'haus', grundriss: h.grundriss.map(p => p.map(v => v * k)) },
        sicht = blick({ ...foto, x0: foto.x0 * k, y0: foto.y0 * k, mProPx: foto.mProPx * k }, [g]);
      wie.set(h, SCHREBERHAUS.dach(h, sicht(g)));
    });
    return tausche(paket, d => [wie.get(d) || d]);
  }

  // The sheds, garages and huts that stand by themselves: what the offices say of their roofs is often a box, or flat where two slopes are to be seen. What the photo shows clearly counts more, and
  // where nobody has measured them the fine heights do (kleinblick.js). A pent roof nobody knows the direction of falls away from the house it leans against
  const WENIGE = 14, // the nearest: looking at one takes 20 to 30 ms
    SCHRAEG = /^(sattel|walm|zelt|krueppelwalm|mansard|rund)$/;
  async function kleine(paket, foto, R, boden) {
    const H = alle(paket),
      weit = h => Math.hypot(...GBFORM.mitte(h.grundriss)),
      L = H.filter(h => KLEINDACH.klein(h) && !h.geaendert && h.quelle !== 'hand' && h.funktion !== 'laube' && !SCHRAEG.test(h.dach || '')), // prettier-ignore
      frei = L.filter(h => !KLEINDACH.lehnt(h, H)).sort((a, b) => weit(a) - weit(b)).slice(0, WENIGE), // prettier-ignore
      sieht = KLEINBLICK.foto(foto),
      misst = R && KLEINBLICK.hoehen(R, boden),
      wie = new Map();
    for (const h of L) if (h.dach === 'pult' && h.az === undefined) wie.set(h, { ...h, az: KLEINDACH.mit(h, 'pult', KLEINDACH.ueblich(h, 'pult', H)).az }); // prettier-ignore
    await STUECK.weise(frei, h => {
      const weiss = h.dach && h.dach !== 'unbekannt' && !h.dachGeschaetzt,
        r = KLEINBLICK.rat(h, { sieht, misst: weiss ? null : misst });
      if (!r || !r.sicher) return;
      const { flaechen, neigung, ...o } = h; // eslint-disable-line no-unused-vars
      wie.set(h, { ...o, ...KLEINDACH.mit(h, SCHRAEG.test(r.dach) ? 'sattel' : r.dach, KLEINDACH.weg(r) ?? r.az), ...r, sicher: h.sicher, dachGeschaetzt: true }); // prettier-ignore
    });
    return wie.size ? tausche(paket, d => [wie.get(d) || d]) : paket;
  }

  async function hole(paket, { zeit = 6000, foto = null, ...netz } = {}) {
    const da = noetig(paket);
    if (!da && !huetten(paket).length) return paket;
    const stopp = new AbortController(),
      uhr = setTimeout(() => stopp.abort(), zeit),
      schluss = new Promise(ja => stopp.signal.addEventListener('abort', () => ja(null))),
      // (what comes too late or not at all is not there)
      bis = was => Promise.race([was, schluss]).catch(() => null),
      bild = bis(foto),
      hoehen = da && bis(messung(paket, netz.holen));
    try {
      if (!da) return await gedeckt(paket, await bild);
      const r = await frage(paket, NETZ.mach({ ...netz, abbruch: stopp.signal })).catch(() => ({ haeuser: [] })),
        amtlich = PASSEND.huetten(r.haeuser),
        sicht = blick(await bild, amtlich.length ? amtlich : alle(paket)),
        R = await Promise.race([hoehen, new Promise(ja => setTimeout(ja, GEDULD, null))]),
        hoch = R && DACHHOCH.mach(R, paket.gelaende ? GRUND.hoehe(paket) : undefined);
      if (hoch) await STUECK.weise(amtlich.length ? amtlich : alle(paket), hoch);
      const H = await mitBlick(sicht, s => DACHPROBE.pruefe(amtlich, { sicht: s, hoch })),
        p = decke(paket, H, r.quelle);
      // (the official model did not come: the photo and the heights alone tell the forms of the houses they show)
      if (p === paket && !sicht && !hoch) return paket;
      if (hoch) await STUECK.weise(alle(p).filter(offen), hoch);
      const q = await kleine(await gedeckt(schlank(await mitBlick(sicht, s => neue(p, s, hoch))), await bild), await bild, R, paket.gelaende ? GRUND.hoehe(paket) : undefined); // prettier-ignore
      return hoch ? { ...q, quellen: [...(q.quellen || []), vonOben(R)] } : q;
    } catch (e) {
      return paket;
    } finally {
      clearTimeout(uhr);
    }
  }
  return { hole, voraus, lege, geprueft, offen };
})();
