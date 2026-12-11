// ===================== garten-umbau (V20z): a building of today rebuilt in a draft – the pure part (GBUMBAUREIN) =====================
// Falko, 10.12.2026: „Gefehlt hat mir auch bestehende Gebäude verändern zu können …, denn das passiert ja auch im echten Leben, dass man
// Bestehendes verändert“ – angeklickt: „Umbauen“. A draft may give a building of today a new coat of paint and a new roof covering
// (gbau/gb_umbau.js applies it to the model): { [key]: { farbe?, dach? } } – farbe: a finish of the catalogue (GBKAT.FARBEN), dach: a
// roofing (GBKAT.DECKUNG, no glass). It lives in the draft beside the draft's other changes to the garden of today
// (GBAU.state.best.umbau), so undo, the drafts, copies and saving carry it.
//   GBUMBAUREIN.KEYS                 the buildings that can be rebuilt
//   GBUMBAUREIN.DACH                 the roofings offered
//   GBUMBAUREIN.norm(u)              the changes cleaned up: known buildings, known finishes and roofings – or null for none
//   GBUMBAUREIN.dachRat(id, neig)    { ok, min, kg, schwer } – does that roofing suit a roof of that pitch, and what it weighs
//   GBUMBAUREIN.kosten(fl, c)        { farbe, dach, summe } – rough cost of material in euro for the areas fl { fassade, dachfl } (m²)
import { GBKAT } from './gb_katalog.js';
export const GBUMBAUREIN = (() => {
  const KEYS = ['bungalow', 'holzhaus', 'washhouse', 'werkstatt'];
  const DACH = ['schindel', 'pappe', 'blech', 'well', 'ziegel', 'gruen'];
  // two coats of glaze or paint with primer, brushes and masking: euro per m² of wall
  const FARBE_EUR = 6;
  // a covering heavier than this asks for a look at the rafters (kg per m²)
  const SCHWER = 20;
  const okFarbe = id => typeof id === 'string' && GBKAT.FARBEN.some(f => f.id === id);
  const okDach = id => typeof id === 'string' && DACH.includes(id);
  function norm(u) {
    if (!u || typeof u !== 'object' || Array.isArray(u)) return null;
    const out = {};
    for (const k of KEYS) {
      const c = u[k];
      if (!c || typeof c !== 'object') continue;
      const o = {};
      if (okFarbe(c.farbe)) o.farbe = c.farbe;
      if (okDach(c.dach)) o.dach = c.dach;
      if (o.farbe || o.dach) out[k] = o;
    }
    return Object.keys(out).length ? out : null;
  }
  function dachRat(id, neig) {
    const d = GBKAT.DECKUNG.find(e => e.id === id);
    if (!d) return null;
    return { ok: neig >= d.min - 0.5 && neig <= d.max + 0.5, min: d.min, max: d.max, kg: d.kg, schwer: d.kg > SCHWER };
  }
  const eur = v => Math.round(v / 10) * 10;
  function kosten(fl, c) {
    const d = c && c.dach ? GBKAT.DECKUNG.find(e => e.id === c.dach) : null,
      farbe = c && c.farbe && fl ? eur((fl.fassade || 0) * FARBE_EUR) : 0,
      // 8 % for laps and offcuts
      dach = d && fl ? eur((fl.dachfl || 0) * d.eur * 1.08) : 0;
    return { farbe, dach, summe: farbe + dach };
  }
  return { KEYS, DACH, FARBE_EUR, norm, dachRat, kosten };
})();
