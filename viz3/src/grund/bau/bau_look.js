// ===================== bau3d: how a house looks (BAULOOK, pure) =====================
// Of a house in the official data only outline, heights and use are known. What it looks like is invented here: fitting to its use, its size and the part of the country, and always
// the same for the same house (seed: its place). Whoever shows a house says so (userData.geschaetzt, BAULOOK.HINWEIS).
//   BAULOOK.von(haus, { land: 'TH', fern }) → L
//     { art, saat, wand: { stoff, farbe }, sockel: { stoff, farbe, hoehe }, dach: { stoff, farbe }, holz: colour of boards and soffit, rahmen, tuer, laeden (null: none): colours,
//       geschoss: height of a storey, eg: floor of the ground floor above the ground, fenster: { b, h, bruestung, achse }, kamin: true | false, ueberstand: [eaves, verge] }
//   colours are linear [r, g, b] (BAUNETZ.farbe)     BAULOOK.zufall(saat) → () → 0 … 1, always the same row
import { BAUNETZ } from './bau_netz.js';
export const BAULOOK = (() => {
  const f = BAUNETZ.farbe;
  const saat = d => {
    const p = d.grundriss ? d.grundriss[0] : [d.x || 0, d.y || 0];
    return Math.abs(Math.round(p[0] * 73 + p[1] * 179) * 2654435761) >>> 0;
  };
  function zufall(s) {
    let a = s >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function von(d, o) {
    return {
      art: d.funktion || 'wohnhaus',
      saat: saat(d),
      wand: { stoff: 'putz', farbe: f('#efe6d2') },
      sockel: { stoff: 'putz', farbe: f('#9a958c'), hoehe: 0.35 },
      dach: { stoff: 'ziegel', farbe: f('#ffffff') },
      holz: f('#5a4634'),
      rahmen: f('#f4f4f0'),
      tuer: f('#5b4330'),
      laeden: null,
      geschoss: 2.75,
      eg: 0.35,
      fenster: { b: 1.0, h: 1.3, bruestung: 0.88, achse: 2.8 },
      kamin: true,
      ueberstand: [0.5, 0.3],
    };
  }
  return { von, saat, zufall };
})();
