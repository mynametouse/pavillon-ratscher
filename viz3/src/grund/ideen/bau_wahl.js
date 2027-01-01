// ===================== planer: which of our own patterns it is (BAUWAHL, pure) =====================
// Nobody here understands the picture. But most of what stands in gardens is a bench, a pergola, a shed – and of those we have plans (bau_muster.js). Every one that comes into question is
// built, laid over the outline, turned and stretched (bau_passt.js); the one that covers it best, and has its edges where the picture has some, is it. Then its details are tried one after
// the other – slats across or upright, arms or none –, and the height of its seat or its eaves.
//   BAUWAHL.waehle(book, { id: how near the picture is to it, as the eye says }, { breit, hoch, M, px }, { wort }) → { m, wahl, plan, q, deckt, kanten, gut, z, p, liste: [[id, how good], …] } or
//     null      wort: { concept: how much of it is in the picture } (id_ding.js), p: what that says for this pattern
//     plan: as bau_plan.js reads it, not stretched yet; q: how it lies there (BAUPASST.fein)
//   BAUWAHL.fertig(that, { breit, hoch, M, px }) → the plan in the measures and the colours of the picture, seen from where that shows it
import { BAUFORM } from './bau_form.js';
import { BAUMUSTER } from './bau_muster.js';
import { BAUPASST } from './bau_passt.js';
import { BAUPLAN } from './bau_plan.js';
export const BAUWAHL = (() => {
  const { max, min } = Math,
    DA = new Map();
  // built coarsely, once: the same pattern is asked for again with the next picture
  function koerper(m, wahl) {
    const k = m.id + '|' + JSON.stringify(wahl);
    if (!DA.has(k)) {
      const { plan } = BAUPLAN.lies(BAUMUSTER.plan(m, wahl)),
        E = plan && BAUFORM.baue(plan, { ziel: 2500, schatten: false });
      DA.set(k, E && E.dreiecke ? { plan, H: { ...BAUPASST.haufen(E), give: m.give } } : null);
    }
    return DA.get(k);
  }
  // (two ways to stand there, far from each other)
  const fern = (a, b) => Math.abs(a.turn - b.turn) + Math.abs(a.tilt - b.tilt) + 60 * Math.abs(Math.log(a.sx / b.sx)) > 25; // prettier-ignore
  // (a height in between, as a part of the whole height)
  const knoten = (m, H) => m.knots && m.knots.y && m.knots.y.map(y => max(0.02, min(0.98, (y - H.y0) / H.h)));
  function waehle(buch, nah, foto, { wort = {}, zuerst = 9, dann = 3 } = {}) {
    const P = BAUPASST.platz(foto.M, foto);
    let L = BAUMUSTER.fuer(buch, nah);
    if (!L.length) return null;
    // (what such things look like counts as much as how well they fit)
    const z0 = L[0].z,
      // (and a little of what the whole picture said of this place)
      sagt = m =>
        min(
          1,
          Object.entries(m.kinds).reduce((s, [k, v]) => max(s, v * (wort[k] || 0)), 0)
        ),
      vor = ({ z, m }) => 0.07 * (z - z0) + 0.06 * sagt(m),
      // (whoever has more to choose from fits a little better by that alone)
      anders = ({ m, wahl }) => 0.012 * Object.entries(BAUMUSTER.vorgabe(m)).filter(([k, v]) => wahl[k] !== v).length;
    L = L.filter((e, i) => i < zuerst && e.z > z0 - 5).map(({ m, z }) => {
      const wahl = BAUMUSTER.vorgabe(m),
        K = koerper(m, wahl);
      if (!K) return null;
      const G = BAUPASST.grob(K.H, P, { um: m.turns }),
        // (two or three ways to stand there, far from each other)
        drei = G.reduce((L, g) => (L.length < 3 && L.every(o => fern(g.q, o.q)) ? [...L, g] : L), []),
        R = drei.map(g => BAUPASST.fein(K.H, P, g.q, { stufe: 1, m: 8, weit: 0.7, zuege: 60 })).sort((a, b) => b.w - a.w), // prettier-ignore
        r = R[0];
      return { m, z, wahl, K, r, R, gut: r.w + vor({ m, z }) };
    }).filter(Boolean).sort((a, b) => b.gut - a.gut); // prettier-ignore
    if (!L.length) return null;
    const liste = L.map(e => [e.m.id, +e.gut.toFixed(3), +e.r.deckt.toFixed(3)]);
    L = L.slice(0, dann).map(e => {
      // other measures first, then one detail after the other, as it stands there
      let { wahl, K } = e,
        r = BAUPASST.fein(K.H, P, e.r.q, { stufe: 2, m: 8, weit: 0.7, zuege: 110, knoten: knoten(e.m, K.H) });
      for (const k of Object.keys(e.m.vary || {})) {
        let best = null;
        for (const a of BAUMUSTER.andere(e.m, wahl, k)) {
          const Q = koerper(e.m, a);
          if (!Q) continue;
          const s = BAUPASST.fein(Q.H, P, { ...r.q }, { stufe: 2, m: 8, weit: 0.3, zuege: 34, knoten: knoten(e.m, Q.H) }); // prettier-ignore
          if (!best || s.w > best.s.w) best = { s, a, Q };
        }
        // (the usual one where it makes no difference)
        if (best && best.s.w > r.w + 0.02) ((r = best.s), (wahl = best.a), (K = best.Q));
      }
      return { ...e, wahl, K, r, gut: r.w + vor(e) - anders({ m: e.m, wahl }) };
    }).sort((a, b) => b.gut - a.gut); // prettier-ignore
    // (the one it is: from the other ways it could stand there once more, now that its details are known)
    const e = L[0],
      k = knoten(e.m, e.K.H);
    for (const o of e.R.slice(1)) {
      const s = BAUPASST.fein(e.K.H, P, { ...o.q }, { stufe: 2, m: 8, weit: 0.6, zuege: 120, knoten: k });
      if (s.w > e.r.w) e.r = s;
    }
    const r = BAUPASST.fein(e.K.H, P, e.r.q, { stufe: 3, m: 8, weit: 0.35, zuege: 160, knoten: knoten(e.m, e.K.H) });
    return { m: e.m, wahl: e.wahl, plan: e.K.plan, q: r.q, deckt: r.deckt, erklaert: r.erklaert, kanten: r.kanten, gut: r.w, z: e.z, p: sagt(e.m), liste }; // prettier-ignore
  }
  function fertig({ m, plan: P, q }, foto) {
    const plan = structuredClone(P),
      E = BAUFORM.baue(plan, { ziel: 4000, schatten: false }),
      h = E.box[4] - E.box[1];
    for (const [k, v] of Object.entries(BAUPASST.toene(E, q, foto.M, plan.mats, foto))) Object.assign(plan.mats[k], v);
    plan.fit = [q.sx, 1, q.sz];
    if (q.k0) plan.bend = [q.k0, q.k1].map(k => E.box[1] + k * h);
    plan.view = { turn: q.turn, tilt: q.tilt };
    if (m.name) plan.name = m.name;
    return plan;
  }
  return { waehle, fertig, koerper };
})();
