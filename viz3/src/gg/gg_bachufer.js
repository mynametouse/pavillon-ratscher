// ===================== natur-bach: „Am Bach“ in the workplace – the shelf (GGBACH) =====================
// The types of gbau/gb_mehr_bach.js on a shelf of their own: what is taken from it springs to the bank of the brook (gbau/gb_bachufer.js ort).
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBBAU } from '../gbau/gb_bau.js';
import { GBLISTE } from '../gbau/gb_liste.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBMEHR } from '../gbau/gb_mehr.js';
import { GBUFER } from '../gbau/gb_bachufer.js';
export const GGBACH = (() => {
  const de = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',').replace(',0', '');
  const PREIS = new Map();
  function preis(id, o = {}) {
    const k = id + JSON.stringify(o);
    if (!PREIS.has(k)) {
      let v = 0;
      try {
        v = GBLISTE.summe(GBBAU.build(id, o)).alles;
      } catch (e) {}
      PREIS.set(k, v);
    }
    return PREIS.get(k);
  }
  const bild = T => {
    const b = window.GBBILD && window.GBBILD.url ? window.GBBILD.url('bau', T.id) : '';
    return b || GBAU.pic(T);
  };
  // (without a bank there is nothing to spring to: grund/ersatz/garden/stream_geo.js)
  const typen = () => (GBUFER.da() ? GBKAT.TYPEN.filter(T => T.ufer) : []),
    gruppen = () => (GBUFER.da() ? GBMEHR.gruppen.filter(V => V.ufer) : []);
  (window.GGQ = window.GGQ || []).push(GG => {
    GG.bibliothek.regal({
      id: 'bach',
      name: 'Am Bach',
      order: 44,
      art: 'bau',
      eintraege: () => [
        // whole corners first: several things side by side with one click
        ...gruppen().map(V => ({
          id: 'v:' + V.id,
          art: 'bau',
          name: V.name,
          gruppe: 'Fertige Ecken am Bach',
          bild: (window.GBBILD && window.GBBILD.url && window.GBBILD.url('vorlage', V.id)) || GBAU.picVor(V),
          zeile: `${V.items.length} Teile · ${V.items.reduce((s, q) => s + preis(q[0], q[4]), 0)} €`,
          text: V.text,
          such: 'bach ufer wasser ecke ' + V.id,
        })),
        ...typen().map(T => ({
          id: T.id,
          art: 'bau',
          name: T.name,
          gruppe: 'Einzelne Dinge',
          bild: bild(T),
          zeile: `${de(T.def.w)} × ${de(T.def.d)} m · ${preis(T.id)} €`,
          text: T.text,
          such: 'bach ufer wasser ' + T.id,
        })),
      ],
    });
  });
  return { typen, gruppen };
})();
window.GGBACH = GGBACH;
