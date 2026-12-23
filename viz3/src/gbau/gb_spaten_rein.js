// ===================== natur-sinn: does the spade hit a cable? (GBSPATEN, pure) =====================
// Falko, 23.12.2026: „prüfe auch, was physisch Sinn macht“. The trench of a cable goes round trees and houses when it is laid (vs/vs_kern.js weg) – but who plants a
// tree or sets a footing afterwards digs into it. Said in the adviser's form [{ id, lvl, k: 'spaten', text, grund }], id: the thing (0: a plant).
//   GBSPATEN.pruefe(items, plants)    items [{ id, typ, x, y, az, o, name, P: its outline in site metres }] · plants [{ x, y, r, tree, name }]
// Distances to trees: Merkblatt DVGW GW 125 – from 2,50 m on nothing need be done, below one metre no tree.
import { GBFORM } from './gb_form.js';
import { GBKAT } from './gb_katalog.js';
export const GBSPATEN = (() => {
  const WASSER = new Set(['kalt', 'trink', 'warm', 'grau', 'regen', 'wasser']),
    de = v => (Math.round(v * 10) / 10).toString().replace('.', ',');
  const segD = (p, a, b) => {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      l = ux * ux + uy * uy,
      t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / l)) : 0;
    return Math.hypot(a[0] + ux * t - p[0], a[1] + uy * t - p[1]);
  };
  const linD = (p, L) => {
    let d = 1e9;
    for (let i = 1; i < L.length; i++) d = Math.min(d, segD(p, L[i - 1], L[i]));
    return d;
  };
  // how many metres of the line run under the outline
  function unter(L, P, schritt = 0.15) {
    let s = 0;
    for (let i = 1; i < L.length; i++) {
      const a = L[i - 1],
        b = L[i],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.round(l / schritt));
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        if (GBFORM.drin(P, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)) s += l / n;
      }
    }
    return s;
  }
  // how deep one digs for a thing: footings and basins, posts, or not at all
  function grabt(typ) {
    const T = GBKAT.typ(typ);
    if (!T || T.vs || typ === 'leitung' || typ === 'ding') return null;
    if (/^(teich|bachlauf|quell)/.test(typ)) return 'becken';
    if (T.kind === 'haus' || T.kind === 'offen') return 'fundament';
    if (/zaun|tor$|^hecke|wildhecke|sichtschutz/.test(typ) || T.gruppe === 'Hecken und Zäune') return 'pfosten';
    return null;
  }
  function pruefe(items, plants = []) {
    const L = items
        .filter(it => it.typ === 'leitung' && it.o && it.o.f && (it.o.weg || 'erde') === 'erde')
        .map(it => ({
          it,
          P: GBFORM.welt(it, it.o.f.p).map(p => [p[0], p[1]]),
          wort: WASSER.has(it.o.netz) ? 'die Wasserleitung' : 'das Stromkabel',
          tief: it.o.tief || 0.6,
          zu: [it.o.von && it.o.von[0], it.o.nach && it.o.nach[0]],
        })),
      out = [];
    if (!L.length) return out;
    for (const it of items) {
      const g = it.P && it.P.length > 2 ? grabt(it.typ) : null;
      if (!g) continue;
      for (const e of L) {
        // (a line that ends in it belongs there; one that only just touches its edge was laid along the wall)
        const s = unter(e.P, it.P, g === 'pfosten' ? 0.04 : 0.15),
          eigen = e.zu.includes(it.id) || [e.P[0], e.P[e.P.length - 1]].some(p => GBFORM.drin(it.P, p[0], p[1]));
        if (eigen || s < (g === 'pfosten' ? 0.03 : 0.4)) continue;
        out.push({
          id: it.id,
          lvl: g === 'pfosten' ? 'hint' : 'warn',
          k: 'spaten',
          text:
            g === 'pfosten'
              ? `Unter „${it.name}“ kreuzt ${e.wort}, ${Math.round(e.tief * 100)} cm tief.`
              : `Unter „${it.name}“ läuft ${e.wort}, ${de(s)} m lang.`,
          grund:
            g === 'pfosten'
              ? 'Vor dem Graben mit einem Pflock anzeichnen und dort von Hand graben, nicht mit dem Erdbohrer.'
              : 'Beim Ausheben trifft der Bagger sie, und danach kommt niemand mehr heran. Die Leitung außen herum legen oder das Neue ein Stück verschieben.',
        });
        break;
      }
    }
    for (const p of plants) {
      if (!p.tree) continue;
      let d = 1e9,
        e = null;
      for (const l of L) {
        const q = linD([p.x, p.y], l.P);
        if (q < d) {
          d = q;
          e = l;
        }
      }
      if (d >= 1.5) continue;
      out.push({
        id: 0,
        lvl: d < 0.6 ? 'warn' : 'hint',
        k: 'spaten',
        text: `${p.name} steht ${d < 0.3 ? 'genau auf' : `${de(d)} m neben`} ${d < 0.3 ? (e.wort === 'das Stromkabel' ? 'dem Stromkabel' : 'der Wasserleitung') : e.wort === 'das Stromkabel' ? 'dem Stromkabel' : 'der Wasserleitung'}.`,
        grund:
          'Das Pflanzloch trifft sie, später umwachsen und drücken sie die Wurzeln. Bäume 2,50 m von Leitungen setzen (DVGW-Merkblatt GW 125).',
      });
    }
    return out;
  }
  return { pruefe, unter, grabt };
})();
if (typeof window !== 'undefined') window.GBSPATEN = GBSPATEN;
