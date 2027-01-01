// ===================== planer: what was built after a plan goes along with the garden (BAUMIT) =====================
// A thing built after a plan (id_bau.js) has nothing of a photograph in it, so the plan may travel: in a link, in a file, to another device of one's own. It lies in the garden's own
// store under ideen-bau-v1 (ablage/ablage.js WICHTIG): { [number of the thing]: { plan, name, view } }, only of things that stand in one of the garden's drafts.
//   BAUMIT.leg(nr, { plan, name, view })      this one goes along      BAUMIT.von(nr) → { plan: text, name, view } | null      BAUMIT.raeum(text): out with those this text does not name
//   BAUMIT.gib(text) → those this text names, or null      BAUMIT.nimm(o): those of somebody else, to what is there (gg/gg_datei.js: a draft as a file, a draft in a link)
// What comes from a stranger is read like any other plan (bau_plan.js): bounded, and nothing but parts.
import { SAVE } from '../../core/save.js';
import { BAUPLAN } from './bau_plan.js';
export const BAUMIT = (() => {
  const MEHR = 60, // so many at most
    NR = /^[a-z0-9]{5}$/;
  const winkel = (v, g) => (Number.isFinite(v) ? Math.max(-g, Math.min(g, v)) : 0);
  function rein(o) {
    const S = {};
    for (const [nr, q] of Object.entries(o && typeof o === 'object' ? o : {}).slice(0, MEHR)) {
      if (!NR.test(nr) || !q || typeof q !== 'object') continue;
      const { plan } = BAUPLAN.lies(q.plan);
      if (!plan) continue;
      const v = q.view || plan.view || {};
      S[nr] = {
        plan: JSON.parse(BAUPLAN.kurz(plan)),
        name: (typeof q.name === 'string' && q.name ? q.name : plan.name || '').slice(0, 60),
        view: { turn: winkel(v.turn, 180), tilt: winkel(v.tilt, 89) },
      };
    }
    return S;
  }
  const K = SAVE.key('pav-ideen-bau-v1', { owner: 'planer', kind: 'json', def: {} });
  // (read when somebody asks, not with every garden that has none)
  let S = null;
  const da = () => (S = S || rein(SAVE.get(K)));
  // (another window of the same garden has put one in)
  SAVE.folge(K, () => (S = null));
  function schreib() {
    if (Object.keys(S).length) SAVE.set(K, S);
    else SAVE.del(K);
  }
  return {
    K,
    rein,
    get L() {
      return da();
    },
    von(nr) {
      const q = da()[nr];
      return q ? { ...q, plan: JSON.stringify(q.plan) } : null;
    },
    leg(nr, q) {
      const neu = rein({ [nr]: q })[nr],
        alt = da()[nr];
      if (!neu || JSON.stringify(neu) === JSON.stringify(alt) || (!alt && Object.keys(S).length >= MEHR)) return false;
      S[nr] = neu;
      schreib();
      return true;
    },
    gib(text) {
      const L = Object.entries(da()).filter(([nr]) => String(text).includes('-' + nr));
      return L.length ? JSON.parse(JSON.stringify(Object.fromEntries(L))) : null;
    },
    // (what is here under that number stays as it is: nobody's link changes one's own things)
    nimm(o) {
      let n = 0;
      for (const [nr, q] of Object.entries(rein(o))) if (!da()[nr] && this.leg(nr, q)) n++;
      return n;
    },
    raeum(text) {
      const weg = Object.keys(da()).filter(nr => !String(text).includes('-' + nr));
      for (const nr of weg) delete S[nr];
      if (weg.length) schreib();
      return weg;
    },
  };
})();
