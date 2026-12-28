// ===================== planer: of several drawings of a garden the one that fits (ENTWWAHL, pure) =====================
// The generator draws another garden from every seed. On a plot nobody tuned it for one drawing in five has a flaw a person would see: a path that leads nowhere since the
// thing at its end was taken out, a bench in the way. So every garden is looked at (entw_pruef.js), small flaws are put right, and if something is left the next seed is asked.
//   yield* ENTWWAHL.lauf(opt, X)      in place of the generator's own run; X: { lauf(opt) → generator, lies, bau, pruefe, summe, dinge(), uhr() }
//   same seed, same garden: the seeds asked follow from the first one
import { ENTWLAGE } from './entw_lage.js';
import { ENTWPRUEF } from './entw_pruef.js';
import { ENTWSTUFEN } from './entw_stufen.js';
export const ENTWWAHL = (() => {
  const SCHWER = {
      haus: 20,
      grenze: 20,
      berater: 12,
      terrasse: 8,
      weg: 8,
      baum: 6,
      leer: 6,
      teich: 5,
      abend: 4,
      eben: 3,
      belag: 2,
      ende: 2,
    },
    MAL = 4, // drawings at most
    ZEIT = 6000, // ms after which no new one is begun
    // a plot so big that the garden covers less than a quarter of it: the other seeds have the same pieces, none of them fills it
    WEIT = 0.24;
  const last = u => u.fehler.reduce((s, f) => s + (SCHWER[f.art] || 5), 0);
  function urteil(idee, site, db, X) {
    return ENTWPRUEF.pruefe(idee, site, {
      bau: X.bau,
      db,
      dinge: X.dinge(),
      L: X.lies(site),
      hoehe: site.boden ? ENTWSTUFEN.boden(idee.eben || [], site, idee.items) : null,
      berater: X.pruefe(idee, site, db, {}),
    });
  }
  // what can go without anybody missing it: the path to nowhere, the meadow on the yard, the lamp that stands askew
  function flicken(idee, u, X) {
    const weg = new Set(),
      pfl = new Set();
    for (const f of u.fehler) {
      const it = idee.items[f.i];
      if (f.pflanze >= 0) pfl.add(f.pflanze);
      else if (!it) continue;
      else if (f.art === 'ende' || f.art === 'belag') weg.add(f.i);
      else if (
        (f.art === 'eben' || f.art === 'berater' || f.art === 'baum') &&
        it.st !== 'terrasse' &&
        it.st !== 'endplatz'
      ) {
        const B = X.bau(it.typ, it.o);
        if (it.typ === 'ding' || (B && B.facts.klein)) weg.add(f.i);
      }
    }
    if (!weg.size && !pfl.size) return null;
    const minus = [...weg].reduce(
      (s, i) => {
        const k = X.summe(idee.items[i].typ, idee.items[i].o);
        return [s[0] + k.alles, s[1] + k.eigen];
      },
      [0, 0]
    );
    return {
      ...idee,
      items: idee.items.filter((it, i) => !weg.has(i)),
      pflanzen: idee.pflanzen.filter((q, i) => !pfl.has(i)),
      kosten: {
        alles: Math.max(0, Math.round((idee.kosten.alles - minus[0]) / 10) * 10),
        eigen: Math.max(0, Math.round((idee.kosten.eigen - minus[1]) / 10) * 10),
      },
    };
  }
  function* lauf(opt, X) {
    const t0 = X.uhr(),
      seed = opt.seed ?? 1;
    let best = null;
    for (let n = 0; n < MAL && (!n || X.uhr() - t0 < ZEIT); n++) {
      let i = yield* X.lauf({ ...opt, seed: seed + 101 * n });
      if (!i) continue;
      let u = urteil(i, opt.site, opt.db, X);
      for (let r = 0; r < 3 && u.fehler.length; r++) {
        const j = flicken(i, u, X);
        if (!j) break;
        const v = urteil(j, opt.site, opt.db, X);
        if (last(v) >= last(u)) break;
        i = j;
        u = v;
      }
      yield 'geprüft';
      const w = last(u);
      if (!best || w < best.w) best = { i, w, u, n };
      if (!w || (u.werte.anteil < WEIT && u.fehler.every(f => f.art === 'leer'))) break;
    }
    if (!best) return null;
    best.i.seed = seed;
    best.i.passt = { versuch: best.n + 1, offen: best.u.fehler.map(f => f.art), ...best.u.werte };
    return best.i;
  }
  return { lauf, urteil, flicken };
})();
