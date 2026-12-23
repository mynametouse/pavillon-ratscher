// ===================== v25-roboter 5: what mows, waters, weeds and helps with the harvest (PFLEGEDING, pure – gathered by gb_mehr.js) =====================
// Falko, 23.12.2026: „… dass er sich selbst pflegt … auch Technologie … mit wenig menschlichem Aufwand … Rasenmähen, aber auch bewässern, vielleicht sogar
// ernten … kreativ … was überhaupt möglich ist“. The devices of the shelf Technik → „Pflege“: their types, lists and models (pflege/rob_*.js). What each
// does for the garden, what it costs and what it cannot do: pflege/pf_geraete.js; when it works: pflege/pf_plan.js; how one sees it work: pflege/rob_leben.js.
import { VSPSTROM } from '../vs/vs_produkte_strom.js';
import { VSWERK } from '../vs/vs_werk.js';
import { ROBMAEHER } from '../pflege/rob_maeher.js';
export const PFLEGEDING = (() => {
  const stueck = (K, bez, n = 1, e = 'Stück') => K.fl('Versorgung', bez, n, e);
  // what the builder hands back: its height, open to the sky, how its parts move
  const fertig = (B, q, x = {}) => {
    B.top = q.top;
    B.bare = true;
    B.info = { vs: Object.assign({ oben: false }, q.dreh ? { dreh: q.dreh } : {}, x) };
    return B;
  };
  // a device's phases come with its words (vs.phasen); n: only the first n of them, when what the last ones bring was not chosen
  const phasen = (T0, n = 9) => Object.fromEntries(Object.entries(VSWERK.phasen(T0.vs) || {}).filter(([k]) => +k <= n));
  const klein = {
    'vs-maeher': (K, T0, o, B) => {
      const M = VSPSTROM.MAEHER[o.produkt],
        q = ROBMAEHER.bau(K, o);
      K.phase(1);
      stueck(K, M.name);
      if (M.draht) stueck(K, 'Begrenzungskabel mit Haken', 150, 'm');
      if (o.haus !== 'ohne') {
        K.phase(3);
        stueck(K, 'Lärchenlatten und Bretter für das Stationsdach', 1, 'Satz');
        stueck(K, 'Teichfolie, Drainmatte und Substrat für das Stationsdach', 1, 'Satz');
        stueck(K, 'Fetthenne als Matte', 0.7, 'm²');
      }
      B.phasen = phasen(T0, o.haus === 'ohne' ? 2 : 3);
      return fertig(B, q);
    },
  };
  return { klein };
})();
if (typeof window !== 'undefined') window.PFLEGEDING = PFLEGEDING;
