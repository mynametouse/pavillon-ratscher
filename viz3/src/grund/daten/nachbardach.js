// ===================== planer: the roof of a house nobody measured (NACHBARDACH, pure) =====================
// New houses are missing in the official model, or stand in it as a box of a height nobody measured (haeuser.js ehrlich). The aerial photo shows most of them, and what stands around tells
// more about them than what is usual in the country (how well both do, tried on houses that were measured: docs/planer/daecher.md, „Häuser, die niemand vermessen hat“).
//   NACHBARDACH.rate([house …], { sicht, hoch }) → the same houses. An outline of the open map that no official house covers, and an official one without a height, get the form and the ridge the
//       photo, the heights measured from the air and the official houses around them tell, those wall to wall with each other together; and the heights that were measured, else those of the
//       houses around, the near ones and those of their size first. What is guessed goes on saying so (dachGeschaetzt, hoeheGeschaetzt), and quelle is 'lod2' when official houses were
//       asked: what these told is never kept
//   NACHBARDACH.gewicht(distance, area, the other's area) → how much a neighbour's word counts
// sicht(house) → what the photo shows, { flach, laengs, quer, walm, leer } or null: DACHLICHT.mach(photo, houses)
// hoch(house) → what the measured heights show, { flach, laengs, quer, walm, pult, mass: { flach: [eaves, top] … }, teile?, neben } or null: DACHHOCH.mach(heights, ground)
import { GRUND } from '../grund_schema.js';
import { ANBAU } from './anbau.js';
import { PASSEND } from './passend.js';
export const NACHBARDACH = (() => {
  const { abs, min, max, exp, log, hypot } = Math,
    { inhalt } = GRUND,
    KLEIN = 40, // m²: what is smaller stands beside a house
    WEIT = 70, // metres: whose roofs count
    WENIG = 3, // fewer neighbours tell nothing
    NAH = 40, // so many houses the photo is asked about, the nearest: looking at one takes 10 to 20 ms
    HALB = 0.5, // so much the photo's word on one new house counts for those beside it: they are often of one kind, and then it is wrong about all of them
    UEBLICH = { flach: 0.2, walm: 0.08 }, // of the new houses so many are flat, so many have a hip
    ZWEI = 6.2, // metres: the walls of a house of two full storeys, as new ones with a flat roof or a tent are
    FIRST = /^(sattel|walm|krueppelwalm|mansard)$/, // forms whose ridge has a direction
    WALM = /^(walm|zelt)$/,
    ARTEN = ['flach', 'laengs', 'quer', 'walm'],
    SICHER = 0.95, // as sure as that the form is no guess any more: 99 of 100 such are right
    // houses wall to wall and of one size are both flat or both not (6,466 of 6,548 such pairs): a house is heard together with so many on either side of it, each counting so much of the
    // one before it. Nobody counts as surer than that (log odds of a flat roof), and one that was measured no more than so: a new house may stand in an old row
    REIHE = { haeuser: 4, weniger: 0.8, sicher: 4, gemessen: 2 },
    // how much each witness weighs, the photo, the measured heights, the street, and what each form gets on top: learned in 29 towns (the heights in nine), each seen by a net that did not
    // know it. First without heights, then without a photo, then with both
    WIEGT = {
      bild: { foto: 1.01, hoch: 0, strasse: 1.11, dazu: [0, 0.24, 0.03, 1.19] },
      hoch: { foto: 0, hoch: 0.99, strasse: 0.72, dazu: [0, 0.25, 0.15, 0.9] },
      beide: { foto: 0.6, hoch: 0.69, strasse: 0.64, dazu: [0, 0.29, 0.2, 1.01] },
    };
  const gewicht = (d, a, b) => exp(-d / 25 - abs(log(b / a)) * 1.2),
    schraeg = (a, b) => (d => min(d, 180 - d))(abs(a - b) % 180),
    // the middle of the values by weight: [[value, weight] …]
    mitte = L => {
      L.sort((p, q) => p[0] - q[0]);
      let s = L.reduce((n, p) => n + p[1], 0) / 2;
      return L.find(p => (s -= p[1]) <= 0)[0];
    };

  function rate(L, { sicht, hoch } = {}) {
    const gross = h => !PASSEND.nebenbei(h.funktion, abs(inhalt(h.grundriss))) && abs(inhalt(h.grundriss)) >= KLEIN,
      // nobody measured it, nobody corrected it
      offen = h => !h.geaendert && ((h.quelle === 'basemap' && h.hoeheGeschaetzt) || (h.quelle === 'lod2' && h.traufe === undefined)), // prettier-ignore
      stand = h => {
        const P = h.grundriss,
          m = [0, 1].map(k => P.reduce((s, p) => s + p[k], 0) / P.length);
        return { h, a: abs(inhalt(P)), m, r: max(...P.map(p => hypot(p[0] - m[0], p[1] - m[1]))) };
      };
    if (!L.some(offen)) return L;
    const da = L.filter(h => h.traufe !== undefined && !h.hoeheGeschaetzt && gross(h)).map(stand),
      weg = L.filter(h => offen(h) && gross(h)).map(stand),
      weit = q => hypot(...q.m),
      // (a hall, a row of garages: nobody around is like it, but it was measured; leaves over it were not)
      hoehe = new Map(
        L.filter(h => hoch && offen(h) && abs(inhalt(h.grundriss)) >= KLEIN)
          .map(h => [h, hoch(h)])
          .filter(([h, M]) => M && (gross(h) || M.neben < 0.6))
      ),
      bild = new Map(sicht ? [...weg].sort((p, q) => weit(p) - weit(q)).slice(0, NAH).map(q => [q.h, sicht(q.h)]) : []), // prettier-ignore
      // what is known of a new house without its street
      wort = h => {
        const B = bild.get(h);
        if (hoehe.get(h)) return { leer: 0, ...hoehe.get(h) };
        return B ? { flach: HALB * B.flach, walm: HALB * B.walm, leer: 1 - HALB * (1 - B.leer) } : { leer: 1 };
      },
      worte = weg.map(q => [q, wort(q.h)]);
    // what its street, the photo and the heights tell of a house by itself
    const wissen = h => {
      const { a, m } = stand(h),
        zaehlt = q => (d => (q.h !== h && d < WEIT ? gewicht(d, a, q.a) : 0))(hypot(q.m[0] - m[0], q.m[1] - m[1])),
        N = gross(h) ? da.map(q => [q.h, zaehlt(q)]).filter(q => q[1]) : [],
        S = (B => (B && B.leer < 0.5 ? B : null))(bild.get(h)),
        M = hoehe.get(h);
      if (!S && !M && N.length < WENIG) return null;
      const summe = f => N.reduce((s, [q, w]) => s + w * f(q), 0),
        // (where many are new they are of one kind, but not of the old street's: each stands for what is known of it, and for what is usual where that is nothing)
        R = worte.map(([q, B]) => [zaehlt(q), B]).filter(q => q[0]),
        neue = f => R.reduce((s, [w, B]) => s + w * f(B), 0.3 * f({ leer: 1 })),
        anteil = (f, k) => (summe(q => +f(q)) + neue(B => (B[k] || 0) + B.leer * UEBLICH[k])) / (summe(() => 1) + neue(() => 1)), // prettier-ignore
        flach = anteil(q => q.dach === 'flach', 'flach'),
        { az, breite } = PASSEND.kasten(h.grundriss),
        lang = a / breite,
        // do the ridges around run along its longer side (1) or across it (−1)? In a row they run along the row
        weiser = q => (FIRST.test(q.dach) && q.az !== undefined ? 1 : 0),
        laengs =
          summe(q => weiser(q) * (schraeg(q.az, az) < 20 ? 1 : schraeg(q.az, az) > 70 ? -1 : 0)) / (summe(weiser) || 1),
        G = S || M ? zusammen(S, M, strasse(flach, anteil(q => WALM.test(q.dach), 'walm'), laengs, lang / breite)) : null; // prettier-ignore
      return { a, N, M, G, flach, laengs, lang, breite };
    };
    const weiss = new Map(L.filter(offen).map(h => [h, wissen(h)])),
      gemeinsam = reihe([...da, ...weg], h => {
        if (!offen(h)) return h.dach === 'flach' ? REIHE.gemessen : -REIHE.gemessen;
        const G = (weiss.get(h) || {}).G;
        return G ? max(-REIHE.sicher, min(REIHE.sicher, sicher(G))) : null;
      });
    return L.map(h => {
      if (!offen(h)) return h;
      const { dach: _, dachGeschaetzt: _d, hoeheGeschaetzt: _h, ...o } = h, // eslint-disable-line no-unused-vars
        B = weiss.get(h);
      // nobody to ask: the usual one (without a height it cannot stand there)
      if (!B) return h.traufe === undefined ? PASSEND.haus(o) : h;
      const { a, N, M, flach, laengs, lang, breite } = B,
        G = B.G && gemeinsam(h, B.G),
        art = G ? form(G)
          : flach > 0.5 ? 'flach' : laengs + 0.5 * log(lang / breite) < 0 ? 'quer' : 'laengs', // prettier-ignore
        walm = art === 'walm',
        quer = art === 'quer',
        // the higher part of it alone, where the heights show two
        T = M && M.mass && M.mass[art] && M.teile,
        K = PASSEND.kasten(T ? T.haupt : h.grundriss),
        spitz = walm && abs(inhalt(T ? T.haupt : h.grundriss)) < 1.15 * K.breite ** 2,
        neu = {
          ...o,
          ...(G && max(G.flach, G.laengs + G.quer, G.walm) > SICHER ? {} : { dachGeschaetzt: true }),
          ...(N.some(([q]) => q.quelle === 'lod2') ? { quelle: 'lod2' } : {}),
        };
      if (M && M.mass && M.mass[art]) {
        const [traufe, first, ab] = M.mass[art],
          dach = walm ? (spitz ? 'zelt' : 'walm') : /^(flach|pult)$/.test(art) ? art : 'sattel';
        const q = PASSEND.haus({ ...neu, dach, ...(walm ? { az: K.az } : ab === undefined ? {} : { az: ab }), quer, hoehe: first, dachhoehe: first - traufe }); // prettier-ignore
        return T ? { ...q, flaechen: ANBAU.dach(q, T) } : q;
      }
      neu.hoeheGeschaetzt = true;
      const W = N.filter(([q]) => (q.dach === 'flach') === (art === 'flach')),
        von = (L, k) => mitte(L.map(([q, w]) => [q[k], w]));
      if (art === 'flach') return PASSEND.haus({ ...neu, dach: art, hoehe: W.length ? von(W, 'first') : o.geschosse ? undefined : ZWEI }); // prettier-ignore
      // the form most of them have; of a hip and of a gable the others know more
      const formen = { sattel: 0 };
      for (const [q, w] of W) if (q.dach !== 'unbekannt' && !(G && WALM.test(q.dach))) formen[q.dach] = (formen[q.dach] || 0) + w; // prettier-ignore
      const dach = walm ? (spitz ? 'zelt' : 'walm') : Object.keys(formen).reduce((p, q) => (formen[q] > formen[p] ? q : p)); // prettier-ignore
      // among flat houses of its size its eaves are as high as those; a tent over a small house stands on two full storeys
      const F = W.length ? [] : N.filter(([q]) => abs(log(abs(inhalt(q.grundriss)) / a)) < 0.7),
        traufe = W.length
          ? von(W, 'traufe')
          : F.length >= WENIG
            ? von(F, 'first')
            : dach === 'zelt' && a < 150
              ? ZWEI
              : 0;
      if (!traufe) return PASSEND.haus({ ...neu, dach, quer });
      const spanne = (quer ? lang : breite) / 2,
        auf = W.length ? von(W, 'first') - traufe : 7,
        dachhoehe = min(auf, spanne * (dach === 'zelt' ? 0.45 : walm ? 0.58 : W.length ? 1.25 : 0.7));
      return PASSEND.haus({ ...neu, dach, quer, hoehe: traufe + dachhoehe, dachhoehe });
    });
  }
  // (house, its shares) → its shares when those wall to wall with it and of its size are heard, too. L: [{ h, a, m, r } …], the large houses; wort(house): log odds of a flat roof, or null
  const sicher = ({ flach }) => log((flach + 1e-3) / (1 - flach + 1e-3));
  function reihe(L, wort) {
    const wer = new Map(L.map(q => [q.h, q])),
      wand = new Map(),
      neben = q => {
        if (!wand.has(q)) wand.set(q, L.filter(p => p !== q && p.a > 0.6 * q.a && p.a < 1.7 * q.a && hypot(p.m[0] - q.m[0], p.m[1] - q.m[1]) < p.r + q.r + 0.5 && PASSEND.wandAnWand(p.h.grundriss, q.h.grundriss))); // prettier-ignore
        return wand.get(q);
      };
    return (h, G) => {
      const da = new Set([wer.get(h)]);
      let rand = wer.has(h) ? [...da] : [],
        [s, n, w] = [0, 0, 1];
      for (let i = 0; i < REIHE.haeuser; i++, w *= REIHE.weniger) {
        rand = [...new Set(rand.flatMap(neben))].filter(q => !da.has(q));
        for (const q of rand) {
          const z = wort(q.h);
          da.add(q);
          if (z === null) continue;
          s += w * z;
          n += w;
        }
      }
      if (!n) return G;
      const flach = 1 / (1 + exp(-sicher(G) - s / n)),
        rest = (1 - flach) / (1 - G.flach || 1);
      return { ...Object.fromEntries(Object.keys(G).map(k => [k, G[k] * rest])), flach };
    };
  }
  // flat or not; one slope or several; which of these
  const form = ({ flach, pult, ...G }) =>
    flach > 0.5 ? 'flach' : pult > max(G.laengs + G.quer, G.walm) ? 'pult' : ['laengs', 'quer', 'walm'].reduce((p, q) => (G[q] > G[p] ? q : p)); // prettier-ignore
  // the street's shares of the forms: of flat roofs and of hips around, which way the ridges run, and how long the house is for its width
  function strasse(flach, walm, laengs, lang) {
    const giebel = max(0.02, 1 - flach - walm),
      so = 1 / (1 + exp(-2.5 * laengs - 1.2 * log(lang)));
    return { flach, laengs: giebel * so, quer: giebel * (1 - so), walm };
  }
  // all witnesses together: shares that make 1
  function zusammen(S, M, P) {
    const { foto, hoch, strasse, dazu } = WIEGT[S ? (M ? 'beide' : 'bild') : 'hoch'],
      W = ARTEN.map((k, i) => foto * log((S ? S[k] : 1) + 1e-4) + hoch * log((M ? M[k] : 1) + 1e-4) + strasse * log(P[k] + 1e-3) + dazu[i]), // prettier-ignore
      g = W.map(w => exp(w - max(...W))),
      // (only the heights know a pent roof)
      pult = M && M.mass && M.mass.pult ? M.pult : 0,
      s = g.reduce((p, q) => p + q, 0) / (1 - pult);
    return { ...Object.fromEntries(ARTEN.map((k, i) => [k, g[i] / s])), pult };
  }
  return { rate, gewicht };
})();
