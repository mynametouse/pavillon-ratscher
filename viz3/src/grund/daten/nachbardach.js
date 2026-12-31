// ===================== planer: the roof of a house nobody measured (NACHBARDACH, pure) =====================
// New houses are missing in the official model, or stand in it as a box of a height nobody measured (haeuser.js ehrlich). What stands around tells more about them than what is usual in the
// country: asked about 4,368 measured houses the neighbours told flat from sloped right 93 times in 100 (always a gable: 57), the eaves 0.24 m off in the middle (the usual ones: 1.9 m).
//   NACHBARDACH.rate([house …]) → the same houses. An outline of the open map that no official house covers, and an official one without a height, get the form, the heights and the ridge of
//       the measured houses around them, the near ones and those of their size first. They go on saying dachGeschaetzt and hoeheGeschaetzt, and quelle is 'lod2': what the official houses
//       told is shown and never kept
//   NACHBARDACH.gewicht(distance, area, the other's area) → how much a neighbour's word counts
import { GRUND } from '../grund_schema.js';
import { PASSEND } from './passend.js';
export const NACHBARDACH = (() => {
  const { abs, min, exp, log, hypot } = Math,
    { inhalt } = GRUND,
    KLEIN = 40, // m²: what is smaller stands beside a house
    WEIT = 70, // metres: whose roofs count
    WENIG = 3, // fewer neighbours tell nothing
    UEBLICH = 0.2, // of the new houses so many are flat
    FIRST = /^(sattel|walm|krueppelwalm|mansard)$/; // forms whose ridge has a direction
  const gewicht = (d, a, b) => exp(-d / 25 - abs(log(b / a)) * 1.2),
    schraeg = (a, b) => (d => min(d, 180 - d))(abs(a - b) % 180),
    // the middle of the values by weight: [[value, weight] …]
    mitte = L => {
      L.sort((p, q) => p[0] - q[0]);
      let s = L.reduce((n, p) => n + p[1], 0) / 2;
      return L.find(p => (s -= p[1]) <= 0)[0];
    };

  function rate(L) {
    const gross = h => !PASSEND.nebenbei(h.funktion, abs(inhalt(h.grundriss))) && abs(inhalt(h.grundriss)) >= KLEIN,
      // nobody measured it, nobody corrected it
      offen = h => !h.geaendert && ((h.quelle === 'basemap' && h.hoeheGeschaetzt) || (h.quelle === 'lod2' && h.traufe === undefined)), // prettier-ignore
      stand = h => ({ h, a: abs(inhalt(h.grundriss)), m: [0, 1].map(k => h.grundriss.reduce((s, p) => s + p[k], 0) / h.grundriss.length) }); // prettier-ignore
    if (!L.some(offen)) return L;
    const da = L.filter(h => h.traufe !== undefined && !h.hoeheGeschaetzt && gross(h)).map(stand),
      weg = L.filter(h => offen(h) && gross(h)).map(stand);
    return L.map(h => {
      if (!offen(h)) return h;
      const { dach: _, ...o } = h, // eslint-disable-line no-unused-vars
        { a, m } = stand(h),
        N = [];
      if (gross(h))
        for (const q of da) {
          const d = hypot(q.m[0] - m[0], q.m[1] - m[1]);
          if (d < WEIT) N.push([q.h, gewicht(d, a, q.a)]);
        }
      const summe = f => N.reduce((s, [q, w]) => s + w * f(q), 0),
        // (where many are new they are of one kind, but not of the old street's: each stands for what is usual)
        neue = weg.reduce((s, q) => ((d => (q.h !== h && d < WEIT ? s + gewicht(d, a, q.a) : s))(hypot(q.m[0] - m[0], q.m[1] - m[1]))), 0.3), // prettier-ignore
        flach = summe(q => +(q.dach === 'flach')) + UEBLICH * neue > 0.5 * (summe(() => 1) + neue),
        W = N.filter(([q]) => (q.dach === 'flach') === flach);
      // nobody to ask: the usual one (without a height it cannot stand there)
      if (N.length < WENIG || !W.length) return h.traufe === undefined ? PASSEND.haus(o) : h;
      const first = mitte(W.map(([q, w]) => [q.first, w])),
        neu = { ...o, dachGeschaetzt: true, hoeheGeschaetzt: true, quelle: 'lod2' };
      if (flach) return PASSEND.haus({ ...neu, dach: 'flach', hoehe: first });
      const formen = { sattel: 0 };
      for (const [q, w] of W) if (q.dach !== 'unbekannt') formen[q.dach] = (formen[q.dach] || 0) + w;
      const dach = Object.keys(formen).reduce((p, q) => (formen[q] > formen[p] ? q : p)),
        traufe = mitte(W.map(([q, w]) => [q.traufe, w])),
        { az, breite } = PASSEND.kasten(h.grundriss),
        lang = a / breite,
        // do the ridges around run along its longer side (1) or across it (−1)? In a row they run along the row
        weiser = q => (FIRST.test(q.dach) && q.az !== undefined ? 1 : 0),
        laengs =
          summe(q => weiser(q) * (schraeg(q.az, az) < 20 ? 1 : schraeg(q.az, az) > 70 ? -1 : 0)) / (summe(weiser) || 1),
        quer = laengs + 0.5 * log(lang / breite) < 0,
        dachhoehe = min(first - traufe, 1.25 * ((quer ? lang : breite) / 2));
      return PASSEND.haus({ ...neu, dach, quer, hoehe: traufe + dachhoehe, dachhoehe });
    });
  }
  return { rate, gewicht };
})();
