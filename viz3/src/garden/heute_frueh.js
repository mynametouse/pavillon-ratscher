// ===================== garten-richtig (V20v): the trees of today put right – read before the ground is painted (HEUTEFIX) =====================
// Falko, 10.12.2026: the big trees „stehen ja teilweise nicht an der echten Position, aber könnte ich mit ein paar Klicks an die richtige
// schieben und dann eben muss ich auch speichern können“ – and it shall hold everywhere: the planner, every draft, the game, other
// devices. A tree put right is part of the plan of the site (world/siteplan.js: this browser's 'pav-site', the published plan.json):
//   site.heute = { baum: [[x0, y0, dx, dy] …] }      the tree the site has at (x0, y0) stands dx east and dy north of there
// The tree is named by where the site has it, not by its place in the list (a list worked out anew keeps the corrections of the trees
// it still has). The trees are always built where the site has them and moved afterwards (gbau/gb_bestand.js: the same trees, the same
// turn and tint whatever was put right); what is painted or strewn round a trunk at the start – the worn disc and the litter on the
// ground (garden/env.js), the tufts (garden/grass.js) – asks HEUTEFIX.orte() and so lies where the tree stands.
//   HEUTEFIX.ORIG          [[x, y] …] where the site has each tree (by its index, after garden/stream_geo.js arranged the list)
//   HEUTEFIX.lese(L)       a stored list cleaned up and matched to the trees → Map(index → [dx, dy])
//   HEUTEFIX.liste(M)      the list to store for such a map
//   HEUTEFIX.um(L)         lage: a stored list from before the garden lay at its real place, in the names and measures of the list the site
//                          has now (?lage=echt; else the list itself) – a tree put right by hand keeps the very place it was given
//   HEUTEFIX.START         the map this browser had at the start
//   HEUTEFIX.orte()        the site's trees as at the start, each where it was put right ([x, y, crown radius, height, kind …])
//   HEUTEFIX.gemalt()      garten-bestand2: the trees the ground is painted under (garden/env.js: the worn disc, the litter) – without
//                          those that do not stand in reality, with those added, each as large as it was put right (the format:
//                          gbau/gb_bestand_rein.js). The tufts (garden/grass.js) stay with orte(): every tree draws random numbers
//                          there, and another number of trees would move everything built after them.
import { SAVE } from '../core/save.js';
import { STREAM } from './stream_geo.js';
import { LAGE } from '../core/gartenrahmen.js';
import { SITELAGE } from './site_lage.js';
import { GBBESTREIN } from '../gbau/gb_bestand_rein.js';
export const HEUTEFIX = (() => {
  const S = window.SITE,
    r2 = v => Math.round(v * 100) / 100,
    // (after the stream arranged the list: it moves trees out of its ditch and leaves out those where the hall stands)
    ORIG = STREAM && S.trees.map(t => [t[0], t[1]]);
  // lage: with ?lage=echt the site's list is another one (garden/site_lage.js). An entry that names none of its trees but one of the first
  // list (site.json `echt.namen`: where the old brook had arranged them) means that tree; where it was put stays where it was put. All in the
  // coordinates of the garden's drawing.
  const NAMEN = (LAGE.an && SITELAGE.namen) || [],
    nah = (O, x, y) => O.findIndex(o => Math.hypot(o[0] - x, o[1] - y) <= 0.3);
  function um(L) {
    if (!NAMEN.length || !Array.isArray(L)) return L;
    return L.map(e => {
      if (!Array.isArray(e) || e.length < 4 || !e.slice(0, 4).every(Number.isFinite) || nah(ORIG, e[0], e[1]) >= 0)
        return e;
      const i = nah(NAMEN, e[0], e[1]),
        o = ORIG[i];
      if (!o) return e;
      const bewegt = e[2] || e[3];
      return [o[0], o[1], bewegt ? r2(e[0] + e[2] - o[0]) : 0, bewegt ? r2(e[1] + e[3] - o[1]) : 0, ...e.slice(4)];
    });
  }
  function lese(L) {
    const M = new Map();
    if (!Array.isArray(L)) return M;
    for (const e of L) {
      if (!Array.isArray(e) || e.length < 4 || !e.slice(0, 4).every(Number.isFinite)) continue;
      const [x0, y0, dx, dy] = e;
      if (Math.hypot(dx, dy) > 80 || (!r2(dx) && !r2(dy))) continue;
      // the tree the site has there: the nearest within 30 cm that is not taken yet
      let best = -1,
        bd = 0.3;
      ORIG.forEach((o, i) => {
        const d = Math.hypot(o[0] - x0, o[1] - y0);
        if (d <= bd && !M.has(i)) {
          bd = d;
          best = i;
        }
      });
      if (best >= 0) M.set(best, [r2(dx), r2(dy)]);
    }
    return M;
  }
  const liste = M =>
    [...M]
      .filter(([i, d]) => ORIG[i] && (d[0] || d[1]))
      .sort((a, b) => a[0] - b[0])
      .map(([i, d]) => [ORIG[i][0], ORIG[i][1], d[0], d[1]]);
  let st = null;
  try {
    st = JSON.parse(SAVE.raw('pav-site') || 'null');
  } catch (e) {}
  const ROH = um(st && st.v === 1 && st.heute && typeof st.heute === 'object' ? st.heute.baum : null),
    START = lese(ROH);
  // garten-bestand2: sizes, trees that do not stand, trees added
  let Z = null;
  try {
    Z = GBBESTREIN.baumLies(ROH, ORIG);
  } catch (e) {}
  // (garten-bestand2: the site's own trees only – gbau/gb_bestand.js appends the trees added to the list later)
  const orte = () =>
    S.trees.slice(0, ORIG.length).map((t, i) => {
      const d = START.get(i);
      if (!d) return t;
      const q = t.slice();
      q[0] = r2(ORIG[i][0] + d[0]);
      q[1] = r2(ORIG[i][1] + d[1]);
      return q;
    });
  // garten-bestand2
  const gemalt = () =>
    !Z
      ? orte()
      : orte()
          .map((t, i) => {
            if (Z.F.has(i)) return null;
            const g = Z.G.get(i);
            if (!g) return t;
            const q = t.slice();
            if (g[1]) q[2] = g[1];
            if (g[0]) q[3] = g[0];
            return q;
          })
          .filter(Boolean)
          .concat([...Z.N.values()].map(t => [t.x, t.y, t.r, t.h, t.art]));
  return { ORIG, START, um, lese, liste, orte, gemalt };
})();
window.HEUTEFIX = HEUTEFIX;
