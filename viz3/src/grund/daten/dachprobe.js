// ===================== planer: can the official roof be right? (DACHPROBE, pure) =====================
// The official roofs are reckoned from heights measured from the air. On every 16th flat one they put a hip or a gable: where it has a step or a terrace, where it is a little uneven, where a
// tree stands over it (docs/planer/daecher.md). Witnesses say how sure a slope is: how steep it is, whether part of the roof is flat, what the houses around and those in its row have, how far
// it stands out above them.
//   DACHPROBE.pruefe([house of HAEUSER.hole …], { licht }) → the same houses. Where the slope is not believed the roof is flat, in steps if it was told so (dachGeschaetzt; with
//       hoeheGeschaetzt it is as high as its neighbours: a tree was measured); where it is in doubt it stays and says so (dachGeschaetzt)
//   DACHPROBE.zeugen([house …], { licht }) → for each house { p: 0 … 1, is it flat?, zeuge: what each witness says, reihe, rund: heights of the flat roofs wall to wall with it and
//       around }, or null
// licht(house) → what the aerial photo says against its slopes, log odds or null: DACHLICHT.mach(photo, houses). Only asked where the others leave a doubt
// Small buildings are not judged here: PASSEND.huetten
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUND } from '../grund_schema.js';
export const DACHPROBE = (() => {
  const { abs, min, max, exp, log, hypot, atan2, floor } = Math,
    { inhalt, r2 } = GRUND,
    KLEIN = 40, // m²: below that PASSEND.huetten looks after it
    WEIT = 70, // metres: whose roofs count
    NEBEN = /garage|carport|schuppen|ueberdachung/,
    // what each witness weighs: learned from 2,822 sloped official roofs in 17 towns of which people had seen what they are (129 of them flat), checked in towns that were left out
    OHNE = {
      eins: -0.529,
      neigung: -0.1108, // degrees, up to 45
      neigung2: 0.0414, // … squared, by 45
      umfeld: 1.0344, // log odds of a flat roof among the houses like it around
      reihe: 0.5768, // … among those wall to wall with it
      hoeher: -0.2333, // metres its top stands above theirs
      anstieg: 0.0141, // metres from the eaves to the top
      flach: 3.3044, // the share of its faces that are level
      steil: 1.0815, // … steeper than 52°
      wirr: 0.9774, // no known form
      spitz: 0.2844, // degrees above 52
      turm: 0.4811, // metres above them beyond 1.5
      // from here on it is flat, [below so many degrees, p]: a slight slope is soon shown flat, a real gable must not be lost
      ab: [[14, 0.5], [90, 0.7]], // prettier-ignore
    },
    // … when the photo speaks, too (the net's word on towns it had not seen)
    MIT = {
      eins: -2.306,
      neigung: -0.0077,
      neigung2: 0.0035,
      umfeld: 1.1097,
      reihe: 0.732,
      hoeher: -0.1687,
      anstieg: 0.1264,
      flach: 2.4028,
      steil: -0.6614,
      wirr: 1.3348,
      spitz: 0.1087,
      turm: 0.4619,
      licht: 0.6815,
      ab: [[14, 0.4], [90, 0.6]], // prettier-ignore
    },
    FRAGE = 0.02, // surer than that without the photo: it is not asked (three houses in four)
    ZWEIFEL = 0.08, // from here on the person is asked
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
    hoch = F => {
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

  const wage = (z, W) => 1 / (1 + exp(-Object.keys(z).reduce((s, k) => s + (W[k] || 0) * z[k], 0)));

  // what is known of a house by itself, and who stands around it: [index, weight, as large?, wall to wall?, distance]
  function alleine(L) {
    const H = L.map((h, i) => {
        const G = h.grundriss,
          m = [0, 1].map(k => G.reduce((s, p) => s + p[k], 0) / G.length);
        return { h, i, m, a: abs(inhalt(G)), r: max(...G.map(p => hypot(p[0] - m[0], p[1] - m[1]))) };
      }),
      // measured houses: who may speak
      gut = H.filter(q => q.a >= KLEIN && !q.h.dachGeschaetzt && q.h.neigung !== undefined && !NEBEN.test(q.h.funktion || '')), // prettier-ignore
      wand = (P, Q) => P.some(p => abs(GBFORM.abstand(Q, p[0], p[1])) < 0.5) || Q.some(p => abs(GBFORM.abstand(P, p[0], p[1])) < 0.5); // prettier-ignore
    return gut
      .filter(x => x.h.dach !== 'flach' && x.h.flaechen)
      .map(x => {
        const { h, m, a, i } = x,
          N = [];
        for (const q of gut) {
          const d = hypot(q.m[0] - m[0], q.m[1] - m[1]);
          if (q === x || d > WEIT) continue;
          const gleich = q.a > 0.6 * a && q.a < 1.7 * a;
          N.push([q.i, exp(-d / 25 - abs(log(q.a / a)) * 1.2), gleich, gleich && d < x.r + q.r + 0.5 && wand(h.grundriss, q.h.grundriss), d]); // prettier-ignore
        }
        const rund = N.filter(q => q[2]).sort((p, q) => p[4] - q[4]).slice(0, 7), // prettier-ignore
          hoeher = rund.length ? grenzen(h.first - mitte(rund.map(q => L[q[0]].first)), -5, 8) : 0,
          n = min(h.neigung, 45),
          F = h.flaechen.map(P => [eben(P), neigung(P)]),
          teil = f => F.reduce((s, q) => s + (f(q[1]) ? q[0] : 0), 0) / (F.reduce((s, q) => s + q[0], 0) || 1);
        return { i, N, rund, seiten: seiten(h.flaechen), zeuge: { eins: 1, neigung: n, neigung2: (n * n) / 45, hoeher, anstieg: min(h.first - h.traufe, 6), flach: teil(g => g < 6), steil: teil(g => g > 52), wirr: +(h.dach === 'unbekannt'), spitz: max(0, h.neigung - 52), turm: max(0, hoeher - 1.5) } }; // prettier-ignore
      });
  }

  function zeugen(L, { licht } = {}) {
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
        if (licht && z.licht === undefined && wage(z, OHNE) > FRAGE) {
          const l = licht(L[x.i]);
          if (l !== null) z.licht = grenzen(l, -5, 5);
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
      F = flaechen.map(P => ({ P, a: eben(P), n: neigung(P), z: hoch(P), u: min(...P.map(p => p[2])) })),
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

  function pruefe(L, o) {
    const Z = zeugen(L, o);
    return L.map((h, i) => {
      const z = Z[i];
      if (!z) return h;
      const l = z.zeuge.licht,
        { ab } = l === undefined ? OHNE : MIT;
      if (z.seiten > 1 && h.neigung < FLAU && !(l < -1)) return ohne(h, z);
      // nothing steep goes when the photo sees its slopes
      if (z.p > ab.find(([n]) => h.neigung < n || n === 90)[1] && !(l < -1 && h.neigung >= 14)) return ohne(h, z);
      return z.p > ZWEIFEL ? { ...h, dachGeschaetzt: true } : h;
    });
  }
  return { pruefe, zeugen };
})();
