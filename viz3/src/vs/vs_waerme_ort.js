// ===================== versorgung waerme 5: a stove fits itself to the building it stands in (VSWORT, pure) =====================
// passe(items, site) is called after every change of the plan (gbau/gb_modus.js changed): for each device of the trade that stands in a building it writes
// into its options what the place gives – o.zb the floor (m above the ground), o.zd the roof's skin above it, o.zk the mouth of the chimney – and into an
// insulation the areas of the building (o.aw walls, o.ad roof, o.ab floor, o.ag panes). Outside of any building they go away again.
// The mouth lies 40 cm over the ridge; under a roof flatter than 20° an imagined ridge of 20° counts (1. BImSchV § 19 (1), new stoves since 2022).
//   passe(items, site) → true when something changed        dach(it | key, x, y) → { zb, zd, zk, first } | null
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBFORM } from '../gbau/gb_form.js';
import { VSWHAUS } from './vs_waerme_haus.js';
import { VSWART } from './vs_waerme_arten.js';
export const VSWORT = (() => {
  const TAN = d => Math.tan((d * Math.PI) / 180),
    r2 = v => Math.round(v * 100) / 100,
    HAUT = 0.16; // rafters, boards, covering
  const muendung = (first, traufe, halb, neig) =>
    neig >= 20 ? first + 0.4 : Math.max(first, traufe + halb * TAN(20)) + 0.4;
  // in a planned building: (lx, ly) in its own frame
  function geplant(T, o, lx, ly) {
    if (T.ganz) {
      // a yurt, a wagon, a barrel: round, arched or with a ridge
      const M = VSWART.mass(T, o),
        b = Math.min(1, (M.form === 'rund' ? Math.hypot(lx, ly) : Math.abs(M.quer ? ly : lx)) / M.halb),
        zd = M.traufe + (M.first - M.traufe) * (M.form === 'bogen' ? Math.sqrt(1 - b * b) : 1 - b);
      return { zb: M.zb, zd, zk: M.first + (M.weich ? 0.8 : 0.4), first: M.first }; // (over a roof of cloth 80 cm)
    }
    const zb = 0.247,
      zE = zb + o.h,
      tan = TAN(o.neig);
    if (o.dach === 'sattel') {
      const giebel = o.first === 'giebel',
        halb = (giebel ? o.w : o.d) / 2,
        b = Math.abs(giebel ? lx : ly),
        first = zE + halb * tan + HAUT;
      return { zb, zd: zE + (halb - b) * tan + HAUT, zk: muendung(first, zE + HAUT, halb, o.neig), first };
    }
    // mono-pitch and flat: high in front, a room at a house high at the back
    const b = T.anbau === 'raum' ? o.d / 2 - ly : ly + o.d / 2,
      first = zE + o.d * tan + HAUT;
    return { zb, zd: zE + b * tan + HAUT, zk: muendung(first, zE + HAUT, Math.min(o.w, o.d) / 2, o.neig), first };
  }
  // the buildings of today, as they stand in the model (garden/bungalow.js, holzhaus.js, washhouse.js): (lx, ly) in the frame of the footprint's
  // rectangle – its first side runs along the building's local x
  const HEUTE = {
    bungalow: (lx, ly, hx, hy, teil) => {
      // the annex has a flat roof of its own, under the main roof's eaves
      if (teil > 1) return { zb: 0, zd: 0, zk: null, first: 2 }; // the open lean-to beyond the annex: outside
      if (teil > 0) return { zb: 0.14, zd: 2.2, zk: 3.65, first: 3.25 };
      const p = 0.42;
      return {
        zb: 0.14,
        zd: 2.2 + Math.max(0, hy - Math.abs(ly)) * p + 0.05,
        zk: 2.2 + hy * p + 0.45,
        first: 2.2 + hy * p + 0.05,
      };
    },
    holzhaus: (lx, ly, hx) => {
      const first = 2.95;
      return { zb: 0.35, zd: 2.63 + (0.32 * (lx + hx)) / (2 * hx), zk: muendung(first, 2.63, hx, 6), first };
    },
    washhouse: (lx, ly, hx, hy) => ({
      zb: 0.11,
      zd: 2.33 - (0.25 * (ly + hy)) / (2 * hy),
      zk: muendung(2.33, 2.08, Math.min(hx, hy), 6),
      first: 2.33,
    }),
  };
  function heutig(foot, teil, key, x, y) {
    if (!HEUTE[key]) return null;
    const [a, b, , d] = foot,
      m = [(a[0] + foot[2][0]) / 2, (a[1] + foot[2][1]) / 2],
      hx = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2,
      hy = Math.hypot(d[0] - a[0], d[1] - a[1]) / 2,
      ux = [(b[0] - a[0]) / (2 * hx), (b[1] - a[1]) / (2 * hx)],
      uy = [(d[0] - a[0]) / (2 * hy), (d[1] - a[1]) / (2 * hy)],
      q = [x - m[0], y - m[1]];
    return HEUTE[key](q[0] * ux[0] + q[1] * ux[1], q[0] * uy[0] + q[1] * uy[1], hx, hy, teil);
  }
  // which building a point lies in: { it, T, o } planned | { key, foot, teil } of today | null
  function wo(items, site, x, y) {
    for (const h of items) {
      const T = GBKAT.typ(h.typ);
      if (!T || T.kind !== 'haus') continue;
      const o = GBKAT.opts(h.typ, h.o),
        q = GBFORM.eigen ? GBFORM.eigen(h, [[x, y]])[0] : null;
      if (q && Math.abs(q[0]) < o.w / 2 && Math.abs(q[1]) < o.d / 2) return { it: h, T, o, q };
    }
    const n = {};
    for (const b of (site && site.buildings) || []) {
      const teil = (n[b.key] = (n[b.key] ?? -1) + 1);
      if (HEUTE[b.key] && GBFORM.drin(b.foot, x, y)) return { key: b.key, foot: b.foot, teil };
    }
    return null;
  }
  const dachVon = (w, x, y) =>
    !w ? null : w.key ? heutig(w.foot, w.teil, w.key, x, y) : geplant(w.T, w.o, w.q[0], w.q[1]);
  function passe(items, site) {
    let neu = false;
    const warm = new Set(); // planned houses with an insulation in them
    for (const it of items) {
      const T = GBKAT.typ(it.typ);
      if (!T || !T.vs || T.vs.gewerk !== 'waerme' || !T.vs.zahl || !T.vs.zahl.zb) continue;
      const w = wo(items, site, it.x, it.y),
        soll = {};
      if (w) {
        if (T.vs.art === 'daemmung') {
          if (w.it) warm.add(w.it.id);
          const S = w.key ? VSWHAUS.heute(w.key) : VSWHAUS.vonO(w.T, w.o),
            d = dachVon(w, it.x, it.y),
            A = k => S.teile.filter(t => t.k === k).reduce((s, t) => s + t.A, 0);
          soll.zb = r2(d.zb);
          if (S) {
            soll.aw = Math.round(A('wand') * 10) / 10;
            soll.ad = Math.round((S.teile.some(t => t.k === 'dach' && t.U > 5) ? 0 : A('dach')) * 10) / 10;
            soll.ab = Math.round(A('boden') * 10) / 10;
            soll.ag = Math.round(A('glas') * 10) / 10;
          }
        } else {
          // where its pipe goes up, not its middle
          const o = GBKAT.opts(it.typ, it.o),
            A = typeof T.vs.anschl === 'function' ? T.vs.anschl(o) : T.vs.anschl || [],
            q = A.find(e => e.netz === 'rauch'),
            [px, py] = q ? GBFORM.welt(it, [[q.p[0], q.p[1]]])[0] : [it.x, it.y],
            wp = q ? wo(items, site, px, py) : w,
            d = dachVon(wp || w, wp ? px : it.x, wp ? py : it.y);
          soll.zb = r2(dachVon(w, it.x, it.y).zb);
          if (T.vs.art !== 'speicher' && d.zk) {
            soll.zd = r2(d.zd);
            soll.zk = r2(Math.max(d.zk, d.zd + 0.4));
          }
        }
      }
      for (const k of ['zb', 'zd', 'zk', 'aw', 'ad', 'ab', 'ag']) {
        if (!(k in T.vs.zahl) || (it.o || {})[k] === soll[k]) continue;
        it.o = Object.assign({}, it.o);
        if (soll[k] === undefined) delete it.o[k];
        else it.o[k] = soll[k];
        neu = true;
      }
    }
    for (const it of items) {
      const T = GBKAT.typ(it.typ);
      const haut = !!T && !T.ganz && warm.has(it.id);
      if (!T || T.kind !== 'haus' || !!(it.o && it.o.innenhaut) === haut) continue;
      it.o = Object.assign({}, it.o);
      if (haut) it.o.innenhaut = true;
      else delete it.o.innenhaut;
      neu = true;
    }
    return neu;
  }
  return { passe, wo, geplant, dach: (items, site, x, y) => dachVon(wo(items, site, x, y), x, y) };
})();
if (typeof window !== 'undefined') window.VSWORT = VSWORT;
