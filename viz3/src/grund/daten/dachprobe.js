// ===================== planer: can the official roof be right? (DACHPROBE, pure) =====================
// The official roofs are reckoned from heights measured from the air. On every 16th flat one they put a hip or a gable: where it has a step or a terrace, where it is a little uneven, where a
// tree stands over it (docs/planer/daecher.md). Witnesses say how sure a slope is: how steep it is, whether part of the roof is flat, what the houses around and those in its row have, how far
// it stands out above them.
//   DACHPROBE.pruefe([house of HAEUSER.hole …], { sicht, hoch }) → the same houses. Where the slope is not believed the roof is flat, in steps if it was told so (dachGeschaetzt; with
//       hoeheGeschaetzt it is as high as its neighbours: a tree was measured); where it is in doubt it stays and says so (dachGeschaetzt)
//   DACHPROBE.zeugen([house …], { sicht, hoch }) → for each house { p: 0 … 1, is it flat?, zeuge: what each witness says, reihe, rund: heights of the flat roofs wall to wall with it and
//       around }, or null
// sicht(house) → what the aerial photo shows, { flach, laengs, quer, walm, leer } or null: DACHLICHT.mach(photo, houses). Only asked where the others leave a doubt
// hoch(house) → what the heights somebody measured from the air tell of it, DACHHOCH.mach(heights): these are younger than the official model in many places. Where they lie far beside it, or
//       show a slope on a flat roof, the house is one nobody has measured (HAEUSER.unvermessen): NACHBARDACH gives it the roof and the heights it has by now
// Small buildings are not judged here: PASSEND.huetten
import { GRUND } from '../grund_schema.js';
import { ANBAU } from './anbau.js';
import { HAEUSER } from './haeuser.js';
import { PASSEND } from './passend.js';
export const DACHPROBE = (() => {
  const { abs, min, max, exp, log, hypot, atan2, floor } = Math,
    { inhalt, r2 } = GRUND,
    KLEIN = 40, // m²: below that PASSEND.huetten looks after it
    WEIT = 70, // metres: whose roofs count
    NEBEN = /garage|carport|schuppen|ueberdachung/,
    // what each witness weighs: learned from 4,326 sloped official roofs in 29 towns of which people had seen what they are (228 of them flat), checked in towns that were left out
    OHNE = {
      eins: 0.746,
      neigung: -0.1814, // degrees, up to 45
      neigung2: 0.0703, // … squared, by 45
      umfeld: 0.7609, // log odds of a flat roof among the houses like it around
      reihe: 0.1938, // … among those wall to wall with it
      hoeher: -0.1295, // metres its top stands above theirs
      anstieg: 0.0628, // metres from the eaves to the top
      flach: 3.2467, // the share of its faces that are level
      steil: 0.8602, // … steeper than 52°
      wirr: 1.4617, // no known form
      spitz: 0.2318, // degrees above 52
      turm: 0.3745, // metres above them beyond 1.5
      hoch: [0.93, 0.73, 0.56], // heights measured since: what all of this, what they weigh, and what comes on top
    },
    // … when the photo speaks, too (the net's word on towns it had not seen)
    MIT = {
      eins: -0.396,
      neigung: -0.0988,
      neigung2: 0.0328,
      umfeld: 0.7406,
      reihe: 0.2887,
      hoeher: -0.1216,
      anstieg: 0.066,
      flach: 2.2278,
      steil: 0.9484,
      wirr: 1.0752,
      spitz: 0.1785,
      turm: 0.3464,
      licht: 0.5121,
      hoch: [0.61, 0.71, 0.02],
    },
    // from here on it is flat: a slight slope (below 14°) is soon shown flat, a real gable must not be lost; where the heights speak they tell a slight slope, too
    AB = [0.5, 0.6],
    AB_HOCH = [0.7, 0.7],
    FRAGE = 0.05, // surer than that without the photo: it is not asked (five houses in six)
    ZWEIFEL = 0.08, // from here on the person is asked
    // Heights measured since that lie so many metres beside the official ones: another house stands there by now, or a tree was measured (38 of 3,850 houses)
    DANEBEN = 2.5,
    NIE = 0.05, // a flat roof the heights give a smaller chance than that is none, unless the photo sees one
    GETROFFEN = 0.6, // metres the measured cells lie beside a roof at most: else it is leaves they tell of
    KRONEN = 0.35, // … if they are higher than the official roof: crowns that have grown together can look like one
    // Fewer degrees than that to more than one side are none, whatever stands around: of 50 such roofs 39 were flat to those who saw them, and nobody misses the slope of the others
    FLAU = 8.5;
  const grenzen = (z, a, b) => min(b, max(a, z)),
    mitte = L => L.sort((a, b) => a - b)[L.length >> 1],
    eben = F => abs(inhalt(F)),
    // upright on a face; its slope in degrees; where it falls to (degrees, null: it is level); its mean height (over its plan)
    lot = F => {
      const n = [0, 0, 0];
      F.forEach((a, i) => {
        const b = F[(i + 1) % F.length];
        for (let k = 0; k < 3; k++) n[k] += (a[(k + 1) % 3] - b[(k + 1) % 3]) * (a[(k + 2) % 3] + b[(k + 2) % 3]);
      });
      return n;
    },
    neigung = F => (([x, y, z]) => (atan2(hypot(x, y), abs(z)) * 180) / Math.PI)(lot(F)),
    fall = F => (([x, y, z]) => (hypot(x, y) < 0.03 * abs(z) ? null : (atan2(x * z, y * z) * 180) / Math.PI))(lot(F)),
    mittlere = F => {
      let s = 0,
        g = 0;
      for (let i = 1; i + 1 < F.length; i++) {
        const [a, b, c] = [F[0], F[i], F[i + 1]],
          q = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
        s += q;
        g += (q * (a[2] + b[2] + c[2])) / 3;
      }
      return s ? g / s : F[0][2];
    };

  // to how many sides the roof falls: which quarters of the compass, from the largest face on, have a part of it worth the name
  function seiten(F) {
    const S = F.map(P => ({ a: eben(P), r: fall(P) })).filter(s => s.r !== null),
      g = S.reduce((p, s) => (s.a > p.a ? s : p), { a: 0, r: 0 }).r,
      V = [0, 0, 0, 0];
    for (const s of S) V[floor(((s.r - g + 405) % 360) / 90)] += s.a;
    return V.filter(a => a > 0.04 * (V[0] + V[1] + V[2] + V[3])).length;
  }

  // how sure it is flat, by all that was seen of it; hoch: log odds of a flat roof, as the heights tell
  function wage({ hoch, ...z }, W) {
    const s = Object.keys(z).reduce((s, k) => s + (W[k] || 0) * z[k], 0);
    return 1 / (1 + exp(-(hoch === undefined ? s : W.hoch[0] * s + W.hoch[1] * hoch + W.hoch[2])));
  }
  const chance = (S, g) => grenzen(log((S.flach + 1e-3) / (S.laengs + S.quer + S.walm + (S.pult || 0) + 1e-3)), -g, g);

  // large enough, no annexe, and somebody has measured it
  const zaehlt = h => h.neigung !== undefined && !h.dachGeschaetzt && !NEBEN.test(h.funktion || '') && abs(inhalt(h.grundriss)) >= KLEIN; // prettier-ignore

  // what is known of a house by itself, and who stands around it: [index, weight, as large?, wall to wall?, distance]
  function alleine(L) {
    const H = L.map((h, i) => {
        const G = h.grundriss,
          m = [0, 1].map(k => G.reduce((s, p) => s + p[k], 0) / G.length);
        return { h, i, m, a: abs(inhalt(G)), r: max(...G.map(p => hypot(p[0] - m[0], p[1] - m[1]))) };
      }),
      // measured houses: who may speak
      gut = H.filter(q => zaehlt(q.h));
    return gut
      .filter(x => x.h.dach !== 'flach' && x.h.flaechen)
      .map(x => {
        const { h, m, a, i } = x,
          N = [];
        for (const q of gut) {
          const d = hypot(q.m[0] - m[0], q.m[1] - m[1]);
          if (q === x || d > WEIT) continue;
          const gleich = q.a > 0.6 * a && q.a < 1.7 * a;
          N.push([q.i, exp(-d / 25 - abs(log(q.a / a)) * 1.2), gleich, gleich && d < x.r + q.r + 0.5 && PASSEND.wandAnWand(h.grundriss, q.h.grundriss), d]); // prettier-ignore
        }
        const rund = N.filter(q => q[2]).sort((p, q) => p[4] - q[4]).slice(0, 7), // prettier-ignore
          hoeher = rund.length ? grenzen(h.first - mitte(rund.map(q => L[q[0]].first)), -5, 8) : 0,
          n = min(h.neigung, 45),
          F = h.flaechen.map(P => [eben(P), neigung(P)]),
          teil = f => F.reduce((s, q) => s + (f(q[1]) ? q[0] : 0), 0) / (F.reduce((s, q) => s + q[0], 0) || 1);
        return { i, N, rund, seiten: seiten(h.flaechen), zeuge: { eins: 1, neigung: n, neigung2: (n * n) / 45, hoeher, anstieg: min(h.first - h.traufe, 6), flach: teil(g => g < 6), steil: teil(g => g > 52), wirr: +(h.dach === 'unbekannt'), spitz: max(0, h.neigung - 52), turm: max(0, hoeher - 1.5) } }; // prettier-ignore
      });
  }

  function zeugen(L, { sicht, hoch } = {}) {
    const A = alleine(L);
    let flach = L.map(h => +(h.dach === 'flach'));
    // twice: a house that turned out to be flat speaks for its neighbours
    for (let runde = 0; runde < 2; runde++) {
      const neu = flach.slice();
      for (const x of A) {
        const z = x.zeuge,
          summe = f => x.N.reduce((s, q) => s + f(q), 0),
          t = (summe(q => q[1] * flach[q[0]]) + 0.1) / (summe(q => q[1]) + 0.4),
          an = summe(q => +q[3]),
          eben = summe(q => q[3] * flach[q[0]]);
        z.umfeld = log(t / (1 - t));
        z.reihe = log((eben + 0.3) / (an - eben + 0.3));
        const M = hoch && hoch(L[x.i]);
        if (M) z.hoch = chance(M, 6);
        if (sicht && z.licht === undefined && wage(z, OHNE) > FRAGE) {
          const S = sicht(L[x.i]);
          if (S && S.leer < 0.5) z.licht = chance(S, 5);
        }
        neu[x.i] = x.p = wage(z, z.licht === undefined ? OHNE : MIT);
      }
      flach = neu;
    }
    const hoehe = N => (N.length ? mitte(N.map(q => L[q[0]].first)) : null),
      Z = L.map(() => null);
    for (const { i, p, zeuge, N, rund, seiten } of A) {
      const F = K => K.filter(q => L[q[0]].dach === 'flach');
      Z[i] = { p, zeuge, seiten, reihe: hoehe(F(N.filter(q => q[3]))), rund: hoehe(F(rund)) };
    }
    return Z;
  }

  // the roof without its slopes. reihe, rund: how high the flat roofs wall to wall with it and around it are
  function ohne(h, { reihe, rund }) {
    const { flaechen, neigung: _, ...o } = h, // eslint-disable-line no-unused-vars
      F = flaechen.map(P => ({ P, a: eben(P), n: neigung(P), z: mittlere(P), u: min(...P.map(p => p[2])) })),
      summe = (L, f = q => q.a) => L.reduce((s, q) => s + f(q), 0),
      z = summe(F, q => q.a * q.z) / (summe(F) || 1),
      anstieg = h.first - h.traufe,
      auf = (hoehe, w = {}) => ({ ...o, dach: 'flach', az: 0, neigung: 0, traufe: r2(hoehe), first: r2(hoehe), dachGeschaetzt: true, ...w }); // prettier-ignore
    // high above the row it belongs to: leaves
    if (reihe !== null && anstieg > 2.5 && h.first > reihe + 3 && h.traufe > reihe - 1) return auf(reihe, { hoeheGeschaetzt: true }); // prettier-ignore
    // level parts at two heights with a slope between them: a storey set back, a terrace before it
    if (summe(F.filter(q => q.n < 6)) > 0.25 * summe(F)) {
      const T = F.map(q => ({ ...q, z: q.n < 25 ? q.z : q.u })),
        G = T.reduce((g, q) => (q.a > g.a ? q : g)),
        H = T.filter(q => q.a > 0.3 * G.a),
        traufe = summe(H, q => q.a * q.z) / summe(H);
      // (eaves and top as haeuser.js tells them for a flat roof)
      return { ...auf(max(traufe, G.z)), traufe: r2(traufe), flaechen: T.map(q => q.P.map(p => [p[0], p[1], r2(q.z)])) }; // prettier-ignore
    }
    return auf(anstieg < 1.6 ? z : grenzen(reihe ?? rund ?? z, h.traufe, max(z, h.traufe)));
  }

  // does something else stand there than the official model says? (A low wing counts on average, at the top it does not: one of the two agrees when it is the same house)
  function anders(h, { sicht, hoch }) {
    const M = zaehlt(h) && hoch(h);
    if (!M || M.neben > GETROFFEN) return false;
    const F = h.flaechen ? h.flaechen.map(P => [eben(P), mittlere(P)]) : [[1, (h.traufe + h.first) / 2]],
      mass = M.mass || {},
      [art] = Object.keys(mass).sort((p, q) => M[q] - M[p]),
      weit = [
        [F.reduce((s, [a, z]) => s + a * z, 0) / F.reduce((s, [a]) => s + a, 0), M.mittel],
        ...(art ? [[h.first, mass[art][1]]] : []),
      ].map(([amt, z]) => z + M.hang - amt),
      um = weit.reduce((p, q) => (abs(q) < abs(p) ? q : p));
    if (um < -DANEBEN || (um > DANEBEN && M.neben < KRONEN)) return true;
    if (h.dach !== 'flach' || M.flach > NIE) return false;
    const S = sicht && sicht(h);
    return !(S && S.leer < 0.5 && S.flach > 0.5);
  }

  // a flat roof as the heights show it, when they show one: an official slab where a storey is set back or a terrace lies has its two levels, and one that was no flat roof until now (neu)
  // is as high as it was measured
  function gemessen(h, neu, { hoch }) {
    const M = hoch && h.dach === 'flach' && !h.loecher && !NEBEN.test(h.funktion || '') && abs(inhalt(h.grundriss)) >= KLEIN ? hoch(h) : null; // prettier-ignore
    if (!M || !(M.flach > 0.5) || !(M.mass && M.mass.flach) || M.neben > GETROFFEN) return h;
    const Z = (h.flaechen || []).filter(P => eben(P) > 4).map(mittlere),
      auf = z => r2(z + M.hang),
      first = auf(M.mass.flach[1]),
      { flaechen, hoeheGeschaetzt, ...o } = h; // eslint-disable-line no-unused-vars
    if (!neu && (!M.teile || max(...Z) - min(...Z) > 1)) return h;
    if (!M.teile) return { ...o, traufe: first, first };
    const neben = M.teile.neben.map(q => ({ P: q.P, z: auf(q.z) }));
    return { ...o, traufe: first, first, flaechen: ANBAU.dach({ dach: 'flach', first }, { haupt: M.teile.haupt, neben }) }; // prettier-ignore
  }

  function pruefe(alle, o = {}) {
    const L = o.hoch ? alle.map(h => (anders(h, o) ? HAEUSER.unvermessen(h) : h)) : alle,
      Z = zeugen(L, o);
    const urteil = (h, z) => {
      if (!z) return h;
      const { licht, hoch } = z.zeuge,
        steil = h.neigung >= 14;
      if (z.seiten > 1 && h.neigung < FLAU && !(licht < -1)) return ohne(h, z);
      // nothing steep goes when the photo sees its slopes, unless the heights see none
      if (z.p > (hoch === undefined ? AB : AB_HOCH)[+steil] && !(licht < -1 && steil && !(hoch > 0))) return ohne(h, z);
      return z.p > ZWEIFEL ? { ...h, dachGeschaetzt: true } : h;
    };
    return L.map((h, i) => {
      const q = urteil(h, Z[i]);
      return gemessen(q, q.dach !== h.dach, o);
    });
  }
  return { pruefe, zeugen };
})();
