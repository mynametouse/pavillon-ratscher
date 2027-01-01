// ===================== planer: steps in the ways of a drawn garden (ENTWSTUFEN, pure) =====================
// The engine draws its ways as if the plot were level. On a slope each of them gets what it takes to walk it: steps where it climbs, a level bed where it runs across, low walls
// where it leaves a place that stands high (grund/formen/formen_weg.js, formen_stufen.js). The level places come first, their walls open where a way goes through.
//   ENTWSTUFEN.boden(eben, site, things?)   → (x, y) → the ground as it will be, with all level places and steps; .treppe(x, y): a stair is cut in here      eben: idee.eben
//   ENTWSTUFEN.lege(items, eben, site, land?, gel?, wand?)  → [{ typ: 'boden-stufen', … }] one for each way that needs it, in the order of the ways       eben: the level places (entw_hang.js),
//        land: the ground without them, where somebody knows it better than the site (grund/formen/formen_plan.js: one way of a garden that stands there); gel: the kind of its handrail;
//        wand: what its low walls are made of where it goes through none of a level place (ENTVORLAGEN mauer)
import { GBFORM } from '../../gbau/gb_form.js';
import { FORMENREIN } from '../formen/formen_rein.js';
import { FORMENWEG } from '../formen/formen_weg.js';
import { ENTWLAGE } from './entw_lage.js';
export const ENTWSTUFEN = (() => {
  // what a way is made of asks for its like: timber beside bark and grass, sandstone beside gravel and slabs
  const ART = { mulch: 'holz', gras: 'holz', bohlen: 'holz' },
    // … and where it leads through the wall of a level place, that wall does: the low walls beside the steps are of its kind
    MIT = { beton: () => 'beton', palisaden: () => 'holz', trocken: b => ART[b === 'gras' ? '' : b], gabionen: b => ART[b === 'gras' ? '' : b] }, // prettier-ignore
    SCHIEF = 0.08, // a way that lies more askew than this is laid level …
    TEIL = 0.25, // … where a quarter of it does
    WAND = 0.45; // a drop beside the steps from here on is held by a wall, a lower one by a bank
  const ding = (w, rand) => ({
    typ: 'boden-stufen',
    x: w.x,
    y: w.y,
    az: w.az,
    o: {
      f: { p: w.o.f.p.map(q => [...q]), b: w.o.f.b },
      art: ART[w.o.belag] || 'stein',
      rand,
      mauer: 'trocken',
      fuer: { id: 0, typ: w.typ, x: w.x, y: w.y, az: w.az, b: w.o.f.b },
    },
    st: 'boden',
  });
  // gel: with a handrail of this ('stahl' | 'holz')
  function lege(items, eben, site, land = ENTWLAGE.hoehe(site), gel = 'aus', wand = '', merke = FORMENREIN.merke()) {
    const W = site.boden ? items.filter(it => it.typ === 'weg-frei' && it.o && it.o.f) : [];
    if (!W.length) return [];
    const bleibt = site.buildings.map(b => b.foot),
      wege = FORMENREIN.linien(W),
      // the chain of all works, and the number of each step thing in it
      kette = S => {
        const K = FORMENREIN.aus([...eben, ...S].map((it, i) => ({ ...it, id: i + 1 })), land, { bleibt, wege, merke }); // prettier-ignore
        return { K, nr: i => K.werke.findIndex(w => w.id === eben.length + i + 1) };
      },
      E = kette([]).K,
      // the kind of the wall this way leads through: of the first level place with walls that it comes near
      mauer = w => {
        const L = GBFORM.welt(w, GBFORM.kurve(w.o.f.p, false, 0.25)),
          D = eben.filter(q => q.typ === 'boden-eben' && q.o.rand && q.o.rand !== 'boeschung'),
          R = D.map(q => (K => K && K.R)(E.werke.find(k => k.id === eben.indexOf(q) + 1)));
        for (const [x, y] of L) {
          const i = R.findIndex(r => r && r.an(x, y) > -0.6);
          if (i >= 0) return D[i].o.mauer || 'trocken';
        }
        return '';
      },
      // so much of a way hangs askew
      schief = w => {
        const L = GBFORM.welt(w, GBFORM.kurve(w.o.f.p, false, 0.25)),
          ort = FORMENWEG.ort(L),
          n = Math.max(1, Math.floor(GBFORM.laenge(L) / 0.25)),
          b = w.o.f.b / 2;
        let k = 0;
        for (let i = 0; i <= n; i++) {
          const { x, y, u } = ort((GBFORM.laenge(L) * i) / n);
          if (Math.abs(E.hoehe(x - u[1] * b, y + u[0] * b) - E.hoehe(x + u[1] * b, y - u[0] * b)) > 2 * b * SCHIEF) k++;
        }
        return k / (n + 1);
      };
    let S = W.map(w => ding(w, 'mauer')),
      { K, nr } = kette(S);
    const von = new Map(S.map((s, i) => [s, W[i]]));
    S = S.filter((_, i) => {
      const w = K.werke[nr(i)];
      return w && (w.stufen.length > 0 || schief(W[i]) > TEIL);
    });
    // (without the ways that need none the others may begin a little otherwise)
    ({ K, nr } = kette(S));
    S.forEach((s, i) => {
      if (!K.mauern(nr(i)).some(m => m.hoch > WAND)) s.o.rand = 'boeschung';
      s.o.gel = gel;
      const w = von.get(s),
        m = mauer(w) || wand;
      if (m) Object.assign(s.o, { mauer: m, art: (MIT[m] || (() => ''))(w.o.belag) || 'stein' });
    });
    return S;
  }
  // the same reckoning as in the garden itself (grund/formen/formen_boden.js), for whoever has to know how high it will be
  function boden(eben, site, dinge = []) {
    const land = ENTWLAGE.hoehe(site);
    if (!eben.length) return land;
    const K = FORMENREIN.aus(eben.map((it, i) => ({ ...it, id: i + 1 })), land, { bleibt: site.buildings.map(b => b.foot), wege: FORMENREIN.seitwege([...eben, ...dinge]) }), // prettier-ignore
      S = K.werke.filter(w => w.schnitt && w.schnitt.length);
    return Object.assign((x, y) => K.hoehe(x, y), {
      // is a stair cut into a level place here?
      treppe: (x, y) =>
        S.some(w => {
          let [s, n, e] = [0, 0, 1e9];
          w.L.forEach((q, i) => {
            const p = w.L[i - 1];
            if (!p) return;
            const [dx, dy] = [q[0] - p[0], q[1] - p[1]],
              l = Math.hypot(dx, dy) || 1e-9,
              // (it may be cut in farther than the way was drawn: at both ends the line runs on)
              u = Math.max(i > 1 ? 0 : -9, Math.min(i < w.L.length - 1 ? 1 : 9, ((x - p[0]) * dx + (y - p[1]) * dy) / l / l)), // prettier-ignore
              d = Math.hypot(x - p[0] - u * dx, y - p[1] - u * dy);
            if (d < e) [s, e] = [n + u * l, d];
            n += l;
          });
          return e < w.b / 2 + 0.3 && w.schnitt.some(c => s > c.a - 0.3 && s < c.b + 0.3);
        }),
    });
  }
  return { lege, boden };
})();
