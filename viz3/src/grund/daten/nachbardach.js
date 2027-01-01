// ===================== planer: the roof of a house nobody measured (NACHBARDACH, pure) =====================
// New houses are missing in the official model, or stand in it as a box of a height nobody measured (haeuser.js ehrlich). The aerial photo shows most of them, and what stands around tells
// more about them than what is usual in the country (how well both do, tried on houses that were measured: docs/planer/daecher.md, „Häuser, die niemand vermessen hat“).
//   NACHBARDACH.rate([house …], { sicht, hoch }) → the same houses. An outline of the open map that no official house covers, and an official one without a height, get the form and the ridge the
//       photo, the heights measured from the air and the official houses around them tell, and the heights that were measured, else those of the houses around, the near ones and those of
//       their size first. What is guessed goes on saying so (dachGeschaetzt, hoeheGeschaetzt), and quelle is 'lod2' when official houses were asked: what these told is never kept
//   NACHBARDACH.gewicht(distance, area, the other's area) → how much a neighbour's word counts
// sicht(house) → what the photo shows, { flach, laengs, quer, walm, leer } or null: DACHLICHT.mach(photo, houses)
// hoch(house) → what the measured heights show, { flach, laengs, quer, walm, pult, mass: { flach: [eaves, top] … }, neben } or null: DACHHOCH.mach(heights, ground)
import { GRUND } from '../grund_schema.js';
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
      stand = h => ({ h, a: abs(inhalt(h.grundriss)), m: [0, 1].map(k => h.grundriss.reduce((s, p) => s + p[k], 0) / h.grundriss.length) }); // prettier-ignore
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
      };
    return L.map(h => {
      if (!offen(h)) return h;
      const { dach: _, dachGeschaetzt: _d, hoeheGeschaetzt: _h, ...o } = h, // eslint-disable-line no-unused-vars
        { a, m } = stand(h),
        zaehlt = q => (d => (q.h !== h && d < WEIT ? gewicht(d, a, q.a) : 0))(hypot(q.m[0] - m[0], q.m[1] - m[1])),
        N = gross(h) ? da.map(q => [q.h, zaehlt(q)]).filter(q => q[1]) : [],
        S = (B => (B && B.leer < 0.5 ? B : null))(bild.get(h)),
        M = hoehe.get(h);
      // nobody to ask: the usual one (without a height it cannot stand there)
      if (!S && !M && N.length < WENIG) return h.traufe === undefined ? PASSEND.haus(o) : h;
      const summe = f => N.reduce((s, [q, w]) => s + w * f(q), 0),
        // (where many are new they are of one kind, but not of the old street's: each stands for what is known of it, and for what is usual where that is nothing)
        neue = f => weg.reduce((s, q) => s + zaehlt(q) * f(wort(q.h)), 0.3 * f({ leer: 1 })),
        anteil = (f, k) => (summe(q => +f(q)) + neue(B => (B[k] || 0) + B.leer * UEBLICH[k])) / (summe(() => 1) + neue(() => 1)), // prettier-ignore
        flach = anteil(q => q.dach === 'flach', 'flach'),
        { az, breite } = PASSEND.kasten(h.grundriss),
        lang = a / breite,
        // do the ridges around run along its longer side (1) or across it (−1)? In a row they run along the row
        weiser = q => (FIRST.test(q.dach) && q.az !== undefined ? 1 : 0),
        laengs =
          summe(q => weiser(q) * (schraeg(q.az, az) < 20 ? 1 : schraeg(q.az, az) > 70 ? -1 : 0)) / (summe(weiser) || 1),
        G = S || M ? zusammen(S, M, strasse(flach, anteil(q => WALM.test(q.dach), 'walm'), laengs, lang / breite)) : null, // prettier-ignore
        art = G ? form(G)
          : flach > 0.5 ? 'flach' : laengs + 0.5 * log(lang / breite) < 0 ? 'quer' : 'laengs', // prettier-ignore
        walm = art === 'walm',
        quer = art === 'quer',
        spitz = walm && lang < 1.15 * breite,
        neu = {
          ...o,
          ...(G && max(G.flach, G.laengs + G.quer, G.walm) > SICHER ? {} : { dachGeschaetzt: true }),
          ...(N.some(([q]) => q.quelle === 'lod2') ? { quelle: 'lod2' } : {}),
        };
      if (M && M.mass && M.mass[art]) {
        const [traufe, first, ab] = M.mass[art],
          dach = walm ? (spitz ? 'zelt' : 'walm') : /^(flach|pult)$/.test(art) ? art : 'sattel';
        return PASSEND.haus({ ...neu, dach, ...(ab === undefined ? {} : { az: ab }), quer, hoehe: first, dachhoehe: first - traufe }); // prettier-ignore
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
