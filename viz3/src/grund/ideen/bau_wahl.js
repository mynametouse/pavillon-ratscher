// ===================== planer: which of our own patterns it is (BAUWAHL, pure) =====================
// Nobody here understands the picture. But most of what stands in gardens is a bench, a pergola, a shed – and of those we have plans (bau_muster.js). Every one that comes into question is
// built, laid over the outline, turned and stretched (bau_passt.js); the one that covers it best, and has its edges where the picture has some, is it. Then its details are tried one after
// the other – slats across or upright, arms or none –, and the height of its seat or its eaves.
//   BAUWAHL.waehle(book, { id: how near the picture is to it, as the eye says }, { breit, hoch, M, px }, { wort, vorher }) → { m, wahl, plan, q, deckt, kanten, gut, z, p,
//     liste: [[id, how good, deckt, erklaert, kanten, z], …], bleibt } or null      wort: { concept: how much of it is in the picture } (id_ding.js), p: what that says for this pattern
//     plan: as bau_plan.js reads it, not stretched yet; q: how it lies there (BAUPASST.fein)
//     vorher: { id, wahl, deckt }, what was built of it a moment ago, from a poorer cut. Somebody sees that already, so it stays what it is (bleibt: true, only its measures and colours get more
//     exact; null: not even those) unless something of the same kind covers the better cut clearly better
//   BAUWAHL.fertig(that, { breit, hoch, M, px }) → the plan in the measures and the colours of the picture, seen from where that shows it
import { BAUFORM } from './bau_form.js';
import { BAUMUSTER } from './bau_muster.js';
import { BAUPASST } from './bau_passt.js';
import { BAUPLAN } from './bau_plan.js';
import { BAUWAND } from './bau_wand.js';
export const BAUWAHL = (() => {
  const { max, min } = Math,
    DA = new Map();
  const art = m => Object.keys(m.kinds)[0];
  // built coarsely, once: the same pattern is asked for again with the next picture
  function koerper(m, wahl) {
    const k = m.id + '|' + JSON.stringify(wahl);
    if (!DA.has(k)) {
      const { plan } = BAUPLAN.lies(BAUMUSTER.plan(m, wahl)),
        E = plan && BAUFORM.baue(plan, { ziel: 2500, schatten: false });
      DA.set(k, E && E.dreiecke ? { plan, box: E.box, mass: [0, 1, 2].map(e => E.box[e + 3] - E.box[e]), H: { ...BAUPASST.haufen(E), give: m.give, um: m.turns }, gruen: E.L.map(t => t.mat[0] === '·'), stoff: E.L.map(t => /^(cloth|fabric|cushion)$/.test((plan.mats[t.mat] || {}).kind)), blueht: pflanzen(plan).some(p => p.bloom) } : null); // prettier-ignore
    }
    return DA.get(k);
  }
  const pflanzen = plan => [...plan.parts, ...Object.values(plan.groups).flat()].filter(p => p.is === 'plant');
  // (does it bloom in the picture, and in the pattern too? So much better fits what does)
  const bluete = ({ H, gruen, blueht }, q, P) => {
    if (!gruen.includes(true)) return 0;
    const { anteil } = BAUPASST.laub(H, gruen, q, P.F[2]);
    return blueht ? (anteil > 0.08 ? 0.03 : -0.04) : anteil > 0.12 ? -0.03 : 0;
  };
  // (a cushion is a detail only where the picture has another colour there than beside it, and a plane: between the slats of a bench one looks through)
  const flach = ({ H, stoff }, q, F) => BAUPASST.unruhig(H, stoff, q, F) < 0.12,
    kissen = (K, q, P) => {
      const { H, stoff } = K;
      if (!stoff.includes(true) || !stoff.includes(false)) return 0;
      if (!flach(K, q, P.F[2])) return -0.3;
      const d = BAUPASST.anders(H, stoff, q, P.F[2]);
      return d < 0 ? 0 : d < 0.045 ? -0.3 : d > 0.08 ? 0.01 : 0;
    };
  // (… and what has cushions in all of its variants is none of these where there is no such plane. Its frame may be of the same colour)
  const polster = (m, K, q, F) => (art(m) === 'lounge' && !flach(K, q, F) ? -0.3 : 0);
  // (slats across or upright: which way the lines run, and whether it blooms, is looked at once it stands there)
  const LAUF = 0.12,
    // … and so much whether the outline goes with a detail where it makes a difference
    STREIT = 0.05,
    // … and what is no further apart than this is a close call
    KNAPP = 0.06;
  const dazu = (K, s, P) => ((s.w += bluete(K, s.q, P) + LAUF * BAUPASST.strich(K.H, s.q, P.F[3], K.gruen)), s);
  // (two ways to stand there, far from each other)
  const fern = (a, b) => Math.abs(a.turn - b.turn) + Math.abs(a.tilt - b.tilt) + 60 * Math.abs(Math.log(a.sx / b.sx)) > 25, // prettier-ignore
    drei = G => G.reduce((L, g) => (L.length < 3 && L.every(o => fern(g.q, o.q)) ? [...L, g] : L), []);
  // (taller or broader than the other: a lamp with two arms, a trampoline without its net)
  const waechst = (A, B) => A.mass.some((v, e) => Math.abs(Math.log(v / B.mass[e])) > 0.1);
  // the rows of it – slats, pales, rafters –, as BAUPASST.zaehle wants them. What comes on both sides is looked for on both
  function reihen(m, wahl, K) {
    if (K.reihen) return K.reihen;
    const [c, h] = [[0, 1, 2].map(e => (K.box[e] + K.box[e + 3]) / 2), K.box[4] - K.box[1]];
    return (K.reihen = BAUMUSTER.reihen(m, wahl).flatMap(({ k, teil: { repeat, mirror, ...eins } }) => {
      const { plan } = BAUPLAN.lies({ ...BAUMUSTER.plan(m, wahl), parts: [eins] }),
        { box: B, dreiecke } = plan ? BAUFORM.baue(plan, { schatten: false }) : {};
      if (!dreiecke) return [];
      const s = repeat.step,
        weg = Math.hypot(...s),
        [d, o] = [[0, 1, 2].map(e => B[e + 3] - B[e]), [0, 1, 2].map(e => (B[e] + B[e + 3]) / 2)],
        // (one of them is as long as it is across the row)
        lang = [0, 1, 2].filter(e => Math.abs(s[e]) < weg / 2).sort((a, b) => d[b] - d[a])[0];
      return ['', ...(mirror || '')].map(a => {
        const z = [0, 1, 2].map(e => ('xyz'[e] === a ? -1 : 1));
        return {
          k,
          n: repeat.n,
          voll: s.reduce((v, w, e) => v + Math.abs(w) * d[e], 0) / weg ** 2,
          von: o.map((v, e) => (z[e] * v - c[e]) / h),
          schritt: s.map((v, e) => (z[e] * v) / h),
          halb: d.map((v, e) => (e === lang ? v / 2 / h : 0)),
        };
      });
    }));
  }
  // as many of them as the picture shows, where that is clear      → the choice with that number, or null
  function gezaehlt(m, wahl, K, k, q, P) {
    const Z = reihen(m, wahl, K).filter(r => r.k === k).map(r => BAUPASST.zaehle(r, q, P)).filter(Boolean).sort((a, b) => b.klar - a.klar)[0]; // prettier-ignore
    return Z && Z.klar > 0.46 ? { ...wahl, [k]: Z.n, [k + '_']: Math.round(50 * Z.voll) / 50 } : null;
  }
  // (a height in between, as a part of the whole height)
  const knoten = (m, H) => m.knots && m.knots.y && m.knots.y.map(y => max(0.02, min(0.98, (y - H.y0) / H.h)));
  // the one from before, laid over the better cut
  function nochmal({ id, wahl }, buch, P) {
    const m = buch.find(o => o.id === id),
      K = m && koerper(m, wahl);
    if (!K) return null;
    const k = knoten(m, K.H),
      r = drei(BAUPASST.grob(K.H, P)).map(g => BAUPASST.fein(K.H, P, g.q, { stufe: 2, m: 8, weit: 0.7, zuege: 90, knoten: k })).sort((a, b) => b.w - a.w)[0]; // prettier-ignore
    return r && { m, wahl, K, r: BAUPASST.fein(K.H, P, r.q, { stufe: 3, m: 8, weit: 0.35, zuege: 160, knoten: k }) };
  }
  function waehle(buch, nah, foto, { wort = {}, vorher = null, ...q } = {}) {
    const P = BAUPASST.platz(foto.M, foto),
      // (what the whole picture said of this place, for this pattern)
      sagt = m =>
        min(
          1,
          Object.entries(m.kinds).reduce((s, [k, v]) => max(s, v * (wort[k] || 0)), 0)
        ),
      A = vorher && nochmal(vorher, buch, P);
    // (nothing covers clearly better than this)
    const W = A && A.r.deckt > 0.85 ? null : suche(buch, nah, P, sagt, q);
    if (!A) return vorher ? null : W;
    if (W && art(W.m) === art(A.m) && W.deckt > A.r.deckt + 0.03 && W.gut > A.r.gut + 0.08) return W;
    // (where it does not lie on the new cut as well as on the one it was made for, that one is of something else)
    if (A.r.deckt < (vorher.deckt || 0) - 0.05) return null;
    const { m, wahl, K, r } = A,
      e = BAUMUSTER.fuer(buch, nah).find(o => o.m === m);
    return { m, wahl, plan: K.plan, q: r.q, deckt: r.deckt, erklaert: r.erklaert, kanten: r.kanten, gut: r.gut, z: e ? e.z : -99, p: sagt(m), liste: W ? W.liste : [], bleibt: true }; // prettier-ignore
  }
  function suche(buch, nah, P, sagt, { zuerst = 9, dann = 3 }) {
    let L = BAUMUSTER.fuer(buch, nah);
    if (!L.length) return null;
    // (what such things look like counts as much as how well they fit)
    const z0 = L[0].z,
      vor = ({ z, m }) => 0.07 * (z - z0) + 0.06 * sagt(m),
      // (whoever has more to choose from fits a little better by that alone)
      anders = ({ m, wahl }) => 0.012 * Object.entries(BAUMUSTER.vorgabe(m)).filter(([k, v]) => wahl[k] !== v).length;
    L = L.filter((e, i) => i < zuerst && e.z > z0 - 5).map(({ m, z }) => {
      const wahl = BAUMUSTER.vorgabe(m),
        K = koerper(m, wahl);
      if (!K) return null;
      // (two or three ways to stand there, far from each other)
      const R = drei(BAUPASST.grob(K.H, P)).map(g => BAUPASST.fein(K.H, P, g.q, { stufe: 1, m: 8, weit: 0.7, zuege: 60 })).sort((a, b) => b.w - a.w), // prettier-ignore
        r = R[0];
      return { m, z, wahl, K, r, R, gut: r.w + vor({ m, z }) + polster(m, K, r.q, P.F[1]) };
    }).filter(Boolean).sort((a, b) => b.gut - a.gut); // prettier-ignore
    if (!L.length) return null;
    const liste = L.map(({ m, z, gut, r }) => [
      m.id,
      ...[gut, r.deckt, r.erklaert, r.kanten, z].map(v => +v.toFixed(3)),
    ]);
    L = L.slice(0, dann).map(e => {
      // other measures first, then one detail after the other, as it stands there
      let { wahl, K } = e,
        r = dazu(K, BAUPASST.fein(K.H, P, e.r.q, { stufe: 2, m: 8, weit: 0.7, zuege: 110, knoten: knoten(e.m, K.H) }), P); // prettier-ignore
      // (or is that its back?)
      if (e.m.behind)
        for (const g of BAUPASST.grob(K.H, P, { hinten: true }).slice(0, 1)) {
          const f = BAUPASST.fein(K.H, P, g.q, { stufe: 1, m: 8, weit: 0.7, zuege: 60 }),
            s = dazu(K, BAUPASST.fein(K.H, P, f.q, { stufe: 2, m: 8, weit: 0.7, zuege: 110, knoten: knoten(e.m, K.H) }), P); // prettier-ignore
          if (s.w > r.w) r = s;
        }
      let k0 = kissen(K, r.q, P);
      const knapp = [];
      const zahl = [...new Set(e.m.parts.map(p => p.n).filter(Boolean))];
      for (const k of [...Object.keys(e.m.vary || {}), ...zahl.filter(k => !(e.m.vary || {})[k])]) {
        let best = null;
        const z = zahl.includes(k) && gezaehlt(e.m, wahl, K, k, r.q, P);
        if (z || !(e.m.vary || {})[k]) {
          const Q = z && koerper(e.m, z);
          if (!Q) continue;
          ((wahl = z), (K = Q));
          r = dazu(K, BAUPASST.fein(K.H, P, { ...r.q }, { stufe: 2, m: 8, weit: 0.3, zuege: 34, knoten: knoten(e.m, K.H) }), P); // prettier-ignore
          continue;
        }
        for (const a of BAUMUSTER.andere(e.m, wahl, k)) {
          const Q = koerper(e.m, a);
          if (!Q) continue;
          let s = BAUPASST.fein(Q.H, P, { ...r.q }, { stufe: 2, m: 8, weit: 0.3, zuege: 34, knoten: knoten(e.m, Q.H) }); // prettier-ignore
          // (then it stands there differently too: where, is looked for from the beginning)
          for (const g of waechst(Q, K) ? BAUPASST.grob(Q.H, P).slice(0, 1) : []) {
            const f = BAUPASST.fein(Q.H, P, g.q, { stufe: 1, m: 8, weit: 0.7, zuege: 60 }),
              n = BAUPASST.fein(Q.H, P, f.q, { stufe: 2, m: 8, weit: 0.5, zuege: 60, knoten: knoten(e.m, Q.H) });
            if (n.w > s.w) s = n;
          }
          dazu(Q, s, P);
          const k1 = kissen(Q, s.q, P) + STREIT * BAUPASST.streit([K.H, r.q], [Q.H, s.q], P.F[3]);
          if (!best || s.w + k1 > best.s.w + best.k1) best = { s, a, Q, k1 };
          knapp.push([k, a[k], s.w + k1]);
        }
        const hier = r.w + k0;
        for (const q of knapp) if (q[0] === k && q.length < 4) q.push(hier, wahl[k]);
        // (the usual one where it makes no difference)
        if (best && best.s.w + best.k1 > r.w + k0 + 0.02) ((r = best.s), (wahl = best.a), (K = best.Q), (k0 = kissen(K, r.q, P)));
      }
      return { ...e, wahl, K, r, knapp, gut: r.w + vor(e) - anders({ m: e.m, wahl }) + polster(e.m, K, r.q, P.F[2]) };
    }).sort((a, b) => b.gut - a.gut); // prettier-ignore
    // (the one it is: from the other ways it could stand there once more, now that its details are known)
    const e = L[0],
      k = knoten(e.m, e.K.H);
    for (const o of e.R.slice(1)) {
      const s = dazu(e.K, BAUPASST.fein(e.K.H, P, { ...o.q }, { stufe: 2, m: 8, weit: 0.6, zuege: 120, knoten: k }), P); // prettier-ignore
      if (s.w > e.r.w) e.r = s;
    }
    let r = BAUPASST.fein(e.K.H, P, e.r.q, { stufe: 3, m: 8, weit: 0.35, zuege: 160, knoten: knoten(e.m, e.K.H) });
    // (what was a close call is looked at once more from close by: there one sees whether its boards run across or upright)
    for (const [key, v, w, hier, war] of e.knapp) {
      const a = { ...e.wahl, [key]: v === e.wahl[key] ? war : v };
      if (a[key] === e.wahl[key] || Math.abs(w - hier) > KNAPP) continue;
      const Q = koerper(e.m, a);
      if (!Q) continue;
      const s = BAUPASST.fein(Q.H, P, { ...r.q }, { stufe: 3, m: 8, weit: 0.3, zuege: 60, knoten: knoten(e.m, Q.H) });
      if (s.w + kissen(Q, s.q, P) > r.w + kissen(e.K, r.q, P) + 0.03) ((r = s), (e.K = Q), (e.wahl = a));
    }
    return { m: e.m, wahl: e.wahl, plan: e.K.plan, q: r.q, deckt: r.deckt, erklaert: r.erklaert, kanten: r.kanten, gut: r.gut, z: e.z, p: sagt(e.m), liste }; // prettier-ignore
  }
  function fertig({ m, wahl, plan: P, q }, foto) {
    // (its doors and windows where the picture has them, where it shows any: bau_wand.js)
    const W = foto.karte ? BAUWAND.plan(m, wahl, P, q, foto, koerper(m, wahl).box) : null,
      plan = W ? W.plan : structuredClone(P),
      E = BAUFORM.baue(plan, { ziel: 4000, schatten: false });
    // (it lies in the picture as the pattern did, whatever a handle stands out)
    if (W) E.box = koerper(m, wahl).box;
    const h = E.box[4] - E.box[1];
    for (const [k, v] of Object.entries(BAUPASST.toene(E, q, foto.M, plan.mats, foto, 200, W ? { frame: 'trim' } : {})))
      Object.assign(plan.mats[k], v);
    if (W) BAUWAND.farben(plan.mats, W.waende);
    // (what grows in it: the same green, the same blossoms, or none)
    const G = pflanzen(plan);
    if (G.length) {
      const { blatt, bluete, anteil } = BAUPASST.laub(BAUPASST.haufen(E), E.L.map(t => t.mat[0] === '·'), q, BAUPASST.platz(foto.M, foto).F[3]), // prettier-ignore
        hell = f => [0, 2, 4].reduce((s, i) => s + parseInt(f.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][i / 2], 1),
        mal = (f, z) => [0, 2, 4].map(i => Math.round(min(255, parseInt(f.slice(i, i + 2), 16) * z)).toString(16).padStart(2, '0')).join(''), // prettier-ignore
        h0 = hell(G[0].color);
      for (const p of G) {
        if (blatt) p.color = mal(blatt, max(0.8, min(1.25, hell(p.color) / h0)));
        if (p.bloom && bluete && anteil > 0.08) p.bloom = bluete;
        else delete p.bloom;
      }
    }
    plan.fit = [q.sx, 1, q.sz];
    if (q.k0) plan.bend = [q.k0, q.k1].map(k => E.box[1] + k * h);
    plan.view = { turn: ((((q.turn + 180) % 360) + 360) % 360) - 180, tilt: q.tilt };
    if (m.name) plan.name = m.name;
    return plan;
  }
  return { waehle, fertig, koerper };
})();
