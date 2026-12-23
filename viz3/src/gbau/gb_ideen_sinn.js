// ===================== natur-sinn: the last look at a finished garden – no trunk on a way, no way into a post (GBIDSINN, pure) =====================
// Falko, 23.12.2026: „prüfe auch, was physisch Sinn macht“. The generator (gb_ideen.js, gb_ideen_natur.js) sets places, things and trees first and lays the
// ways last; a way may then brush a trunk by the width of a hand or end at the middle post of a pergola. What a gardener would do with the spade in the hand:
//   GBIDSINN.nachsehen(items, pflanzen, { bau, baum, grenze, gut })   changes both lists in place → { wege: ways that stop earlier, pflanzen: trees put aside }
//     bau(typ, o)  a built thing (GBBAU.build, remembered) · baum(id)  is it a tree or a shrub with wood? · grenze  the plot's outline
//     gut()  what the plant adviser says to the lists as they are now: a tree only moves where he has nothing against it
//     alles()  v26-stimmig: how much both advisers find in the lists as they are now (a crown may grow over an arbour or a fire)
//     krone(id)  v26-stimmig: how far its twigs reach at the height of the eye after ten years (0: one looks over it) – nobody walks through a crown
import { GBFORM } from './gb_form.js';
import { GBREGELN } from './gb_regeln.js';
export const GBIDSINN = (() => {
  const { hypot, min, max, sin, cos, PI } = Math,
    r2 = v => Math.round(v * 100) / 100;
  const segD = (p, a, b) => {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      l = ux * ux + uy * uy,
      t = l ? max(0, min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / l)) : 0;
    return hypot(a[0] + ux * t - p[0], a[1] + uy * t - p[1]);
  };
  const linD = (p, L) => {
    let d = 1e9;
    for (let i = 1; i < L.length; i++) d = min(d, segD(p, L[i - 1], L[i]));
    return d;
  };
  const polD = (p, P) => (GBREGELN.inP(p, P) ? 0 : linD(p, [...P, P[0]]));
  const istWeg = it => it.typ === 'weg-frei' && it.o && it.o.f;
  const linie = it => GBFORM.welt(it, GBFORM.kurve(it.o.f.p, false, 0.25)).map(p => [p[0], p[1]]);
  // what one runs into: posts, benches, walls – up to the knee and higher, in the site's frame
  function solide(items, bau) {
    const S = [];
    for (const it of items) {
      if (/-frei$/.test(it.typ) || it.typ === 'ding' || !GBREGELN) continue;
      const B = bau(it.typ, it.o);
      if (!B || (B.foot && B.foot.door)) continue; // (a way to a door ends at its step)
      for (const c of B.cols || [])
        if (typeof c[5] === 'number' && c[4] < 0.9 && c[5] > 0.35)
          S.push(GBREGELN.corners(it, [c[0], c[1], c[2], c[3]]));
    }
    return S;
  }
  // a way that ends in something solid stops a good step before it
  function kuerzen(it, S) {
    const L = linie(it),
      n = L.length;
    let i = L.findIndex((p, j) => j > 3 && S.some(P => polD(p, P) < 0.12));
    if (i < 0) return false;
    // (only its last metres: what a way passes further back is left to the advisers)
    let rest = 0;
    for (let j = i; j < n - 1; j++) rest += hypot(L[j + 1][0] - L[j][0], L[j + 1][1] - L[j][1]);
    if (rest > 2.6) return false;
    while (i > 3 && S.some(P => polD(L[i], P) < 0.42)) i--;
    if (i < 4) return false;
    const Q = [],
      k = max(2, Math.ceil((i * 0.25) / 1.7));
    for (let j = 0; j <= k; j++) Q.push(L[Math.round((i * j) / k)]);
    const neu = GBFORM.legen(Q, { zu: false, b: it.o.f.b, az: it.az });
    if (!neu) return false;
    it.x = neu.x;
    it.y = neu.y;
    it.az = neu.az;
    it.o = Object.assign({}, it.o, neu.o);
    return true;
  }
  function nachsehen(items, pflanzen, { bau, baum, grenze, gut, krone, alles }) {
    const W = items.filter(istWeg),
      S = solide(items, bau),
      aus = { wege: 0, pflanzen: 0 };
    for (const it of W) if (S.length && kuerzen(it, S)) aus.wege++;
    if (!pflanzen || !pflanzen.length || !W.length) return aus;
    const L = W.map(it => ({ L: linie(it), b: it.o.f.b || 1 })),
      F = items
        .filter(it => /^(platz|teich|huegel)-frei$/.test(it.typ) && it.o.f)
        .map(it => GBFORM.welt(it, GBFORM.umriss(it.o.f)).map(p => [p[0], p[1]])),
      B = items
        .filter(it => !/-frei$/.test(it.typ) && it.typ !== 'ding')
        .map(it => ({ it, B: bau(it.typ, it.o) }))
        .filter(e => e.B && e.B.foot)
        .map(e => GBREGELN.grundriss(e.it, e.B)),
      frei = (p, r, q) =>
        L.every(w => linD(p, w.L) - w.b / 2 >= r) &&
        F.every(P => polD(p, P) > 0.2) &&
        B.every(P => polD(p, P) > 0.6) &&
        (!grenze || (GBREGELN.inP(p, grenze) && linD(p, [...grenze, grenze[0]]) > 0.8)) &&
        pflanzen.every(z => z === q || hypot(z.x - p[0], z.y - p[1]) > 0.9);
    for (const q of pflanzen) {
      // (room for the trunk and the hand's breadth beside it; what is soft may lean over the edge)
      const r = baum(q.id) ? 0.35 : 0.12;
      if (L.every(w => linD([q.x, q.y], w.L) - w.b / 2 >= r)) continue;
      const alt = [q.x, q.y];
      let versuche = 0;
      suche: for (let s = 0.3; s < 2.3; s += 0.2)
        for (let i = 0; i < 16; i++) {
          const p = [r2(q.x + cos((i * PI) / 8) * s), r2(q.y + sin((i * PI) / 8) * s)];
          if (!frei(p, r, q)) continue;
          [q.x, q.y] = p;
          if (gut && versuche++ < 14 && !gut()) {
            [q.x, q.y] = alt;
            continue;
          }
          if (versuche > 14) {
            [q.x, q.y] = alt;
            break suche;
          }
          aus.pflanzen++;
          break suche;
        }
    }
    if (krone) aus.pflanzen += kronen(pflanzen, L, { frei, gut, krone, baum, items, B, alles });
    return aus;
  }
  // v26-stimmig: the way of the self-supplier's garden ran between two apple trees; on foot one saw nothing but leaves. So a crown stays off a way as far as it
  // will reach after ten years, half a metre more off the main way (the longest; the camera walks behind the one who walks there). A tree that has herbs of its
  // own round it stays where it is, and so does one that finds no better place within two and a half steps.
  function kronen(pflanzen, L, { frei, gut, krone, baum, items, B, alles }) {
    const lang = w => w.L.reduce((s, p, i) => (i ? s + hypot(p[0] - w.L[i - 1][0], p[1] - w.L[i - 1][1]) : 0), 0),
      haupt = L.reduce((a, b) => (lang(b) > lang(a) ? b : a)),
      beete = items
        .filter(it => /^(beet|hecke|mauer)-frei$/.test(it.typ) && it.o.f)
        .map(it => GBFORM.welt(it, GBFORM.umriss(it.o.f)).map(p => [p[0], p[1]]));
    let n = 0,
      fund = -1; // (what the advisers find before the first tree moves; asked only when one does)
    for (const q of pflanzen) {
      const R = krone(q.id);
      if (!R || pflanzen.filter(z => !baum(z.id) && hypot(z.x - q.x, z.y - q.y) < 2.9).length > 1) continue;
      // how much of the crown hangs over a way (0: none)
      const ueber = p => L.reduce((m, w) => max(m, R + (w === haupt ? 0.5 : 0) - (linD(p, w.L) - w.b / 2)), 0),
        alt = [q.x, q.y],
        u0 = ueber(alt),
        // (nor over the roof of an arbour: it grows on after the ten years)
        dach = p => B.every(P => polD(p, P) > R + 1 || polD(p, P) >= polD(alt, P));
      if (u0 < 0.35) continue;
      const K = [];
      for (let s = 0.4; s < 2.5; s += 0.3)
        for (let i = 0; i < 16; i++) {
          const p = [r2(q.x + cos((i * PI) / 8) * s), r2(q.y + sin((i * PI) / 8) * s)],
            u = ueber(p);
          if (u < u0 - 0.3 && frei(p, 0.35, q) && dach(p) && beete.every(P => polD(p, P) > 0.25))
            K.push([u + 0.12 * s, p]);
        }
      K.sort((a, b) => a[0] - b[0]);
      // (both advisers together take a tenth of a second: they are asked where an arbour or a fire is near)
      const nah = p =>
        items.some(
          it =>
            !/-frei$/.test(it.typ) &&
            (it.typ !== 'ding' || /feuer|korb|grill|ofen/.test(((it.o.moebel || [])[0] || {}).d || '')) &&
            hypot(it.x - p[0], it.y - p[1]) < R + 5.5
        );
      for (const [, p] of K.slice(0, 8)) {
        if (alles && fund < 0 && nah(p)) fund = alles();
        [q.x, q.y] = p;
        if ((!gut || gut()) && (!alles || !nah(p) || alles() <= fund)) {
          n++;
          break;
        }
        [q.x, q.y] = alt;
      }
    }
    return n;
  }
  return { nachsehen };
})();
if (typeof window !== 'undefined') window.GBIDSINN = GBIDSINN;
