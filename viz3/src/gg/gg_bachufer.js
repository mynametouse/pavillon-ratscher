// ===================== natur-bach: „Am Bach“ in the workplace – the shelf (GGBACH) =====================
// The types of gbau/gb_mehr_bach.js on a shelf of their own: what is taken from it springs to the bank of the brook (gbau/gb_bachufer.js ort).
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBBAU } from '../gbau/gb_bau.js';
import { GBLISTE } from '../gbau/gb_liste.js';
import { GBAU } from '../gbau/gb_modus.js';
export const GGBACH = (() => {
  const de = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',').replace(',0', '');
  const PREIS = new Map();
  function preis(id) {
    if (!PREIS.has(id)) {
      let v = 0;
      try {
        v = GBLISTE.summe(GBBAU.build(id, {})).alles;
      } catch (e) {}
      PREIS.set(id, v);
    }
    return PREIS.get(id);
  }
  const bild = T => {
    const b = window.GBBILD && window.GBBILD.url ? window.GBBILD.url('bau', T.id) : '';
    return b || GBAU.pic(T);
  };
  const typen = () => GBKAT.TYPEN.filter(T => T.ufer);
  (window.GGQ = window.GGQ || []).push(GG => {
    GG.bibliothek.regal({
      id: 'bach',
      name: 'Am Bach',
      order: 44,
      art: 'bau',
      eintraege: () =>
        typen().map(T => ({
          id: T.id,
          art: 'bau',
          name: T.name,
          gruppe: '',
          bild: bild(T),
          zeile: `${de(T.def.w)} × ${de(T.def.d)} m · ${preis(T.id)} €`,
          text: T.text,
          such: 'bach ufer wasser ' + T.id,
        })),
    });
  });
  return { typen };
})();
window.GGBACH = GGBACH;
