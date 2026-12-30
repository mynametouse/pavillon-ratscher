// ===================== V48: the adviser's remarks, one matter once (GBHINWEIS, pure) =====================
// Falko's draft of 26.12.2026 had 49 red lines, most of them one sentence said again of the next hedge or tree: nobody reads that. The same matter becomes one
// line, the places behind it, each to be clicked. The sentences themselves stay the adviser's (gbau/gb_regeln.js, gplan/gplan_rules.js).
//   GBHINWEIS.teile(text)    { name, rest } the thing it speaks of and what it says of it (name '': the sentence stands for itself)
//   GBHINWEIS.gruppen(L)     L: [{ lv, k, text, grund, art, id, link, s }] → [{ lv, rat, kopf, grund, link, L: [{ w, kurz }] }] in the order they come; one place: kopf is the sentence
//   GBHINWEIS.rat(w)         V65: is it only good to know (how to plant, allowed right there, a shrub that makes room)? A ready-made garden stood there with „10 Hinweise“ in the colour
//                            of a mistake, and nine of them were such. Those come last, in calm colours, and the bar does not count them as remarks
//   GBHINWEIS.rang(w)        0 a warning, 1 a hint, 2 good to know
// Run: node --test viz3/test/unit/gb_hinweis.test.mjs
import { GPRULES } from '../gplan/gplan_rules.js';
import { GBREGELN } from './gb_regeln.js';
import { GBSTRAUCHREIN } from './gb_strauch_rein.js';
export const GBHINWEIS = (() => {
  const rat = w => w.lv === 'hint' && (w.art === 'pflanze' ? GPRULES : GBREGELN).RAT.has(w.k),
    rang = w => (w.lv === 'warn' ? 0 : rat(w) ? 2 : 1);
  const VERB =
    'steht|liegt|blüht|braucht|mag|verträgt|überschneidet|schaut|passt|sitzt|verdeckt|endet|bleibt|überschneiden|stehen|vertragen';
  // „Mit Pfahl pflanzen und anbinden: Apfel, Quitte.“ says what to do, that is no name
  const TUN = /^(?:Beim?|Mit) |(?:anbringen|anbinden|pflanzen|schützen)$/;
  const ZAHL = /\d+(?:[.,]\d+)?/g;
  const gross = s => s.charAt(0).toUpperCase() + s.slice(1);
  function teile(text) {
    const t = String(text || '').trim();
    let m;
    // Für „Name“ weicht …
    if ((m = /^Für „([^“]+)“ (.+)$/.exec(t))) return { name: m[1], rest: m[2] };
    // „Name“ …
    if ((m = /^„([^“]+)“[ :,]*(.*)$/.exec(t))) return { name: m[1], rest: m[2] };
    // Name: … (a colon late in the sentence is no name)
    if ((m = /^([^:]{2,60}): (.+)$/.exec(t)) && !TUN.test(m[1]) && !new RegExp(` (${VERB}) `).test(m[1]))
      return { name: m[1], rest: m[2] };
    // A und B überschneiden sich / Name steht …
    if ((m = new RegExp(`^(.{2,80}?) ((?:${VERB}) .+)$`).exec(t)) && !/^(Über|Unter|Im|In|Bei|Das|Die|Der) /.test(t))
      return { name: m[1], rest: m[2] };
    // … von „Name“ …: the name in the middle
    if ((m = /^(.*?) (?:von|unter|auf|in|Über|Für|Unter) „([^“]+)“(.*)$/.exec(t)))
      return { name: m[2], rest: (m[1] + m[3]).trim() };
    return { name: '', rest: t };
  }
  // 0,4 and 1,2 → „0,4 bis 1,2“
  function spanne(L) {
    const v = L.map(s => parseFloat(s.replace(',', '.'))),
      a = L[v.indexOf(Math.min(...v))],
      z = L[v.indexOf(Math.max(...v))];
    return a === z ? a : `${a} bis ${z}`;
  }
  function gruppen(L) {
    const M = new Map();
    for (const w of L) {
      const t = teile(w.text),
        // (the shrubs that go: one matter, whichever thing they go for – four of ten lines spoke of the same dog rose)
        k = w.s ? 's|' + w.k : [w.lv, w.art || '', t.name ? t.rest.replace(ZAHL, '#') : w.text].join('|');
      if (!M.has(k)) M.set(k, []);
      M.get(k).push({ w, t });
    }
    return [...M.values()].map(G => {
      const { w, t } = G[0];
      if (G.length === 1 || !t.name)
        return { lv: w.lv, rat: rat(w), kopf: w.text, grund: w.grund || '', link: w.link, L: [{ w, kurz: t.name || w.text }] }; // prettier-ignore
      // what differs is only a number: from … to
      const Z = G.map(q => q.t.rest.match(ZAHL) || []);
      let i = 0;
      const kopf = (
        w.s
          ? GBSTRAUCHREIN.alle([...new Map(G.flatMap(q => q.w.s.map(s => [s.wo, s]))).values()])
          : gross(t.rest.replace(ZAHL, () => spanne(Z.map(z => z[i])) + (i++, '')))
      ).replace(/\.$/, '');
      // three hedges of one name: with a number
      const n = {},
        N = {};
      for (const q of G) n[q.t.name] = (n[q.t.name] || 0) + 1;
      return {
        lv: w.lv,
        rat: rat(w),
        kopf,
        grund: w.grund || '',
        link: w.link,
        L: G.map(q => ({
          w: q.w,
          kurz: n[q.t.name] > 1 ? `${q.t.name} ${(N[q.t.name] = (N[q.t.name] || 0) + 1)}` : q.t.name,
        })),
      };
    });
  }
  return { teile, gruppen, rat, rang };
})();
