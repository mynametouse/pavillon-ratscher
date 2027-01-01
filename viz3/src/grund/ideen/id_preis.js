// ===================== planer: what a thing out of a picture costs, roughly (IDPREIS) =====================
// It has no price tag, and 0 € would be wrong. But the planner knows what things of its kind cost – its library: bought new, 2026; its buildings: their material –, and that a larger one
// costs more. So there is a span, and it is always called estimated.
//   IDPREIS.von(was, mass) → [from, to] in euro, or null: of this kind nothing is known      was: a concept (id_worte.js)      mass: [w, h, d] in metres
//   IDPREIS.art(plan) → the concept of a thing built after a plan (bau_plan.js): as the plan says, else after the name it was given, '' if nobody knows one
//   IDPREIS.mitte(was, mass) → one number for the sum of the garden (0: nothing is known)      IDPREIS.satz(was, mass) → „Kostet geschätzt 250 bis 500 €.“ or ''
//   … each with a third argument, the plan it was built after (or its text): where that says what such a thing costs (price), this counts, as large as the thing is now
import { T } from '../grund_text.js';
import { GBBUDGET } from '../../gbau/gb_budget.js';
import { GBKAT } from '../../gbau/gb_katalog.js';
import { GGDATEN } from '../../gg/gg_dinge_daten.js';
import { IDTEXT } from './id_text.js';
import { IDWORTE } from './id_worte.js';
export const IDPREIS = (() => {
  const { max, min, round } = Math,
    KENNT = new Map(),
    // what the library has nothing of: [from, to] for one of a metre's height
    SONST = { skulptur: [90, 420], findling: [60, 220], pool: [900, 4000] },
    grob = v => {
      const s = v < 50 ? 5 : v < 200 ? 10 : v < 1000 ? 50 : v < 5000 ? 100 : 500;
      return max(s, round(v / s) * s);
    };
  // those of its kind that have a price: [{ eur, mass or area }]
  function gleiche(was) {
    if (KENNT.has(was)) return KENNT.get(was);
    const e = IDWORTE.von(was),
      L = [];
    for (const id of (e && e.was && e.was.ding) || []) {
      const d = GGDATEN.byId.get(id);
      if (d && d.preis > 0 && d.mass) L.push({ eur: d.preis, raum: d.mass.reduce((a, b) => a * max(0.05, b), 1) });
    }
    const typ = !L.length && e && e.was && e.was.bau,
      B = typ && GBKAT.typ(typ);
    if (B && B.def)
      try {
        const eur = GBBUDGET.kosten(typ);
        if (eur > 0) L.push({ eur, flaeche: B.def.w * B.def.d });
      } catch {}
    KENNT.set(was, L);
    return L;
  }
  // (what is many times larger or smaller than anything of its kind in the library is something else: no number then)
  const nah = (g, raum, w, d) =>
    g.raum ? raum / g.raum < 30 && raum / g.raum > 0.05 : (w * d) / g.flaeche < 16 && (w * d) / g.flaeche > 0.05;
  // what a plan says itself: { price, size } or null. Kept with a thing it is a text, and the sum of the garden asks often: each is read once
  const TEXTE = new Map();
  function gesagt(plan) {
    if (typeof plan !== 'string') return plan && plan.price ? plan : null;
    if (!TEXTE.has(plan)) {
      let q = null;
      if (plan.includes('"price"'))
        try {
          q = JSON.parse(plan);
        } catch {}
      if (TEXTE.size > 80) TEXTE.clear();
      TEXTE.set(plan, q && Array.isArray(q.price) ? { price: q.price, size: q.size } : null);
    }
    return TEXTE.get(plan);
  }
  function von(was, [w, h, d], plan) {
    const raum = [w, h, d].reduce((a, b) => a * max(0.05, b), 1);
    const q = gesagt(plan);
    if (q) {
      const k = q.size ? max(0.35, min(4, (raum / q.size.reduce((a, b) => a * max(0.05, b), 1)) ** 0.55)) : 1;
      return q.price.map(v => grob(v * k));
    }
    const kennt = gleiche(was),
      L = kennt.filter(g => nah(g, raum, w, d)).map(g => g.eur * (g.raum ? max(0.35, min(4, (raum / g.raum) ** 0.55)) : max(0.25, min(5, ((w * d) / g.flaeche) ** 0.8)))); // prettier-ignore
    if (L.length) {
      const [a, b] = [grob(0.75 * min(...L)), grob(1.4 * max(...L))];
      return [a, b];
    }
    if (kennt.length) return null;
    const s = SONST[was],
      k = max(0.25, min(4, (raum / 0.25) ** 0.6));
    return s ? s.map(v => grob(v * k)) : null;
  }
  // („Insektenhotel aus Paletten“: what stands first is the thing, what follows is what it is made of)
  const STOFF = / (?:aus|mit|auf|an|im|in|unter|für|of|with|from|made) .*/i;
  function art(plan) {
    if (!plan) return '';
    if (plan.kind && IDWORTE.von(plan.kind)) return plan.kind;
    const name = String(plan.name || ''),
      vorn = IDTEXT.finde(name.replace(STOFF, '')),
      [e] = [...IDTEXT.finde(name)].sort((a, b) => b[1] - a[1] || vorn.has(b[0]) - vorn.has(a[0]));
    return e && e[1] >= 0.75 ? e[0] : '';
  }
  const mitte = (was, mass, plan) => {
      const q = von(was, mass, plan);
      return q ? grob((q[0] + q[1]) / 2) : 0;
    },
    zahl = v => v.toLocaleString(T.sprache === 'en' ? 'en-GB' : 'de-DE'),
    satz = (was, mass, plan) => {
      const q = von(was, mass, plan);
      return q ? T('Kostet geschätzt {a} bis {b} €.', { a: zahl(q[0]), b: zahl(q[1]) }) : '';
    };
  return { von, art, mitte, satz };
})();
