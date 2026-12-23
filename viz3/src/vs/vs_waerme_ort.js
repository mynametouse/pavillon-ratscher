// ===================== versorgung waerme 5: a stove fits itself to the building it stands in (VSWORT, pure) =====================
// passe(items, site) is called after every change of the plan (gbau/gb_modus.js changed): for each device of the trade that stands in a building it writes
// into its options what the place gives – o.zb the floor (m above the ground), o.zd the roof's skin above it, o.zk the mouth of the chimney, o.zx/o.zy how the
// roof rises there (along the stove's x and y), o.zi the underside of the ceiling, o.zf 1 when that is level – and into an insulation the areas of the building
// (o.aw walls, o.ad roof, o.ab floor, o.ag panes). Outside of any building they go away again.
// The mouth lies 40 cm over the ridge; under a roof flatter than 20° an imagined ridge of 20° counts (1. BImSchV § 19 (1), new stoves since 2022).
//   passe(items, site, built) → true when something changed (built(it): the construction of a planned house, for its real roof and rafters)
//   dach(items, site, x, y) → { zb, zd, zk, first } | null      holz(B) the ground under a house's rafters, balken(H, x, y) those a pipe there would cut
//   imWeg(it, items, site, built) → is there one over a stove      ruecken(…) → [dx, dy]: how far it has to go so that its pipe passes between two | null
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
  // rectangle – its first side runs along the building's local x. zd the covering, zi the boards or the ceiling one sees inside
  const HEUTE = {
    bungalow: (lx, ly, hx, hy, teil) => {
      // the annex has a flat roof of its own, under the main roof's eaves
      if (teil > 1) return { zb: 0, zd: 0, zk: null, first: 2 }; // the open lean-to beyond the annex: outside
      if (teil > 0) return { zb: 0.14, zd: 2.2, zi: 1.98, zk: 3.65, first: 3.25 };
      const p = 0.42,
        first = 2.22 + hy * p;
      return { zb: 0.14, zd: 2.22 + Math.max(0, hy - Math.abs(ly)) * p, zi: 2.13, zk: first + 0.4, first };
    },
    holzhaus: (lx, ly, hx) => {
      const h = (0.32 * (lx + hx)) / (2 * hx),
        first = 3.08;
      return { zb: 0.35, zd: 2.715 + h, zi: 2.67 + h, zk: muendung(first, 2.715, hx, 6), first };
    },
    washhouse: (lx, ly, hx, hy) => {
      const h = (0.25 * (ly + hy)) / (2 * hy),
        first = 2.43;
      return { zb: 0.11, zd: 2.4 - h, zi: 2.36 - h, zk: muendung(first, 2.15, Math.min(hx, hy), 6), first };
    },
  };
  // … and the ground under their rafters (5 cm wide)
  const reihe = (n, von, bis) => Array.from({ length: n }, (_, i) => von + (i * (bis - von)) / (n - 1));
  const HOLZ_HEUTE = {
    holzhaus: (hx, hy) => reihe(8, -hy - 0.1, hy + 0.1).map(y => [-hx - 0.42, hx + 0.42, y - 0.025, y + 0.025]),
    washhouse: (hx, hy) => reihe(5, -hx + 0.05, hx - 0.05).map(x => [x - 0.025, x + 0.025, -hy - 0.25, hy + 0.25]),
  };
  // the frame of a footprint: half its sides, a point of the garden in it (ein) and back (aus)
  function rahmen(foot) {
    const [a, b, , d] = foot,
      m = [(a[0] + foot[2][0]) / 2, (a[1] + foot[2][1]) / 2],
      hx = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2,
      hy = Math.hypot(d[0] - a[0], d[1] - a[1]) / 2,
      ux = [(b[0] - a[0]) / (2 * hx), (b[1] - a[1]) / (2 * hx)],
      uy = [(d[0] - a[0]) / (2 * hy), (d[1] - a[1]) / (2 * hy)];
    return {
      hx,
      hy,
      ein: (x, y) => [(x - m[0]) * ux[0] + (y - m[1]) * ux[1], (x - m[0]) * uy[0] + (y - m[1]) * uy[1]],
      aus: (x, y) => [m[0] + x * ux[0] + y * uy[0], m[1] + x * ux[1] + y * uy[1]],
    };
  }
  function heutig(foot, teil, key, x, y) {
    if (!HEUTE[key]) return null;
    const F = rahmen(foot);
    return HEUTE[key](...F.ein(x, y), F.hx, F.hy, teil);
  }
  // ---- what the pipe meets in a planned house, read from the parts it is built of (gbau/gb_bau.js), in the house's own frame ----
  const flaeche = p => {
    if (p.t === 'box') return p.a.slice(0, 4);
    const b = p.poly.map(q => q[0]),
      u = [Math.min(...b), Math.max(...b)];
    return p.ax === 'x' ? [p.a0, p.a1, ...u] : [...u, p.a0, p.a1];
  };
  // the stretch [z0, z1] a part takes up over a point, null beside it
  function ueber(p, x, y) {
    const f = flaeche(p);
    if (x < f[0] || x > f[1] || y < f[2] || y > f[3]) return null;
    if (p.t === 'box') return [p.a[4], p.a[5]];
    const v = p.ax === 'x' ? y : x;
    let lo = 1e9,
      hi = -1e9;
    p.poly.forEach(([b, z], i) => {
      const [c, w] = p.poly[(i + 1) % p.poly.length],
        t = b === c ? -1 : (v - b) / (c - b);
      if (t < 0 || t > 1) return;
      lo = Math.min(lo, z + (w - z) * t);
      hi = Math.max(hi, z + (w - z) * t);
    });
    return hi > lo ? [lo, hi] : null;
  }
  // roof and ceiling over a point: what is broad there (boards, covering, lining) – { innen: the lowest underside, aussen: the skin }
  function schichten(B, x, y) {
    let innen = 1e9,
      aussen = -1e9;
    for (const p of B.parts) {
      if (p.t !== 'box' && p.t !== 'prism') continue;
      const f = flaeche(p);
      if (f[1] - f[0] < 0.5 || f[3] - f[2] < 0.5) continue;
      const h = ueber(p, x, y);
      if (!h || h[0] < 1.7) continue;
      innen = Math.min(innen, h[0]);
      aussen = Math.max(aussen, h[1]);
    }
    return aussen > 0 ? { innen, aussen } : null;
  }
  const LUFT = 0.18; // the insulated pipe (11 cm to its skin) and the 7 cm of air it needs to timber
  // the ground under the rafters and purlins of a construction, and a strip along its ridge (a flashing lies on one side of it): [[x0, x1, y0, y1] …]
  const HOLZ = new WeakMap();
  function holz(B) {
    let H = HOLZ.get(B);
    if (!H) {
      H = B.parts
        .filter(p => (p.t === 'box' || p.t === 'prism') && /Sparren|pfette|Querholz/i.test(p.bt || ''))
        .map(flaeche);
      if (B.o.dach === 'sattel') H.push(B.o.first === 'giebel' ? [-0.12, 0.12, -99, 99] : [-99, 99, -0.12, 0.12]);
      HOLZ.set(B, H);
    }
    return H;
  }
  // … those a pipe at (x, y) would cut
  const balken = (H, x, y, r = LUFT) =>
    H.filter(f => Math.hypot(Math.max(f[0] - x, 0, x - f[1]), Math.max(f[2] - y, 0, y - f[3])) < r - 1e-6);
  // how far to go so that the pipe passes between two rafters: the shortest way, [dx, dy]; null when there is none within half a metre
  let WEGE = null;
  function zwischen(H, x, y, r = LUFT) {
    if (!balken(H, x, y, r).length) return [0, 0];
    if (!WEGE) {
      WEGE = [];
      for (let i = -25; i <= 25; i++) for (let j = -25; j <= 25; j++) WEGE.push([i / 50, j / 50]);
      WEGE = WEGE.filter(w => Math.hypot(...w) < 0.51).sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
    }
    return WEGE.find(([u, v]) => !balken(H, x + u, y + v, r).length) || null;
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
  // the heights over a point of the garden in the building w (built: … read from its parts, else reckoned)
  function dachVon(w, x, y, built) {
    if (!w) return null;
    if (w.key) return heutig(w.foot, w.teil, w.key, x, y);
    const q = GBFORM.eigen(w.it, [[x, y]])[0],
      d = geplant(w.T, w.o, q[0], q[1]),
      S = built && !w.T.ganz ? schichten(built(w.it), q[0], q[1]) : null;
    return S ? Object.assign(d, { zd: S.aussen, zi: S.innen }) : d;
  }
  const FELDER = ['zb', 'zd', 'zk', 'zx', 'zy', 'zi', 'zf', 'aw', 'ad', 'ab', 'ag'];
  function passe(items, site, built) {
    let neu = false;
    const warm = new Set(), // planned houses with an insulation in them
      L = items.filter(it => {
        const T = GBKAT.typ(it.typ);
        return T && T.vs && T.vs.gewerk === 'waerme' && T.vs.zahl && T.vs.zahl.zb;
      });
    const setze = (it, soll) => {
      const da = GBKAT.typ(it.typ).vs.zahl;
      for (const k of FELDER) {
        if (!(k in da) || (it.o || {})[k] === soll[k]) continue;
        it.o = Object.assign({}, it.o);
        if (soll[k] === undefined) delete it.o[k];
        else it.o[k] = soll[k];
        neu = true;
      }
    };
    // an insulation first: its house is boarded inside then, and a stove's pipe goes through those boards
    for (const it of L) {
      if (GBKAT.typ(it.typ).vs.art !== 'daemmung') continue;
      const w = wo(items, site, it.x, it.y),
        soll = {};
      if (w) {
        if (w.it) warm.add(w.it.id);
        const S = w.key ? VSWHAUS.heute(w.key) : VSWHAUS.vonO(w.T, w.o),
          A = k => S.teile.filter(t => t.k === k).reduce((s, t) => s + t.A, 0);
        soll.zb = r2(dachVon(w, it.x, it.y).zb);
        if (S) {
          soll.aw = Math.round(A('wand') * 10) / 10;
          soll.ad = Math.round((S.teile.some(t => t.k === 'dach' && t.U > 5) ? 0 : A('dach')) * 10) / 10;
          soll.ab = Math.round(A('boden') * 10) / 10;
          soll.ag = Math.round(A('glas') * 10) / 10;
        }
      }
      setze(it, soll);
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
    for (const it of L) {
      const T = GBKAT.typ(it.typ);
      if (T.vs.art === 'daemmung') continue;
      const w = wo(items, site, it.x, it.y),
        soll = {};
      if (w) {
        soll.zb = r2(dachVon(w, it.x, it.y).zb);
        // where its pipe goes up, not its middle
        const p = rohrVon(it, T),
          wp = p ? wo(items, site, ...GBFORM.welt(it, [p])[0]) : null,
          in_ = wp ? p : [0, 0],
          // … and a hand's breadth to each side of it: how roof and ceiling rise there
          H = (x, y) => dachVon(wp || w, ...GBFORM.welt(it, [[in_[0] + x, in_[1] + y]])[0], built),
          d = H(0, 0),
          E = 0.12;
        if (T.vs.art !== 'speicher' && d.zk) {
          const n = [H(E, 0), H(-E, 0), H(0, E), H(0, -E)],
            // (where a ceiling ends, over a cabin's wall, the side counts that goes on)
            achse = (a, b, c) =>
              Math.abs(a - c) > 0.2 ? (c - b) / E : Math.abs(b - c) > 0.2 ? (a - c) / E : (a - b) / (2 * E),
            steigt = k => [achse(n[0][k], n[1][k], d[k]), achse(n[2][k], n[3][k], d[k])],
            [zx, zy] = steigt('zd');
          soll.zd = r2(d.zd);
          soll.zk = r2(Math.max(d.zk, d.zd + 0.4));
          soll.zx = r2(zx);
          soll.zy = r2(zy);
          if (d.zi) {
            soll.zi = r2(d.zi);
            if (Math.hypot(...steigt('zi')) < 0.02 && Math.hypot(zx, zy) >= 0.02) soll.zf = 1;
          }
        }
      }
      setze(it, soll);
    }
    return neu;
  }
  // where a stove's pipe goes up, in its own frame
  function rohrVon(it, T) {
    const o = GBKAT.opts(it.typ, it.o),
      A = typeof T.vs.anschl === 'function' ? T.vs.anschl(o) : T.vs.anschl || [],
      q = A.find(e => e.netz === 'rauch');
    return q ? [q.p[0], q.p[1]] : null;
  }
  // the timber over a stove: { H: the ground under it, q: where the pipe goes up, both in the building's frame, P: … in the garden, aus: back into it }
  function drueber(it, items, site, built) {
    const T = GBKAT.typ(it.typ),
      p = T && T.vs && T.vs.gewerk === 'waerme' && T.vs.art !== 'speicher' ? rohrVon(it, T) : null,
      P = p && GBFORM.welt(it, [p])[0],
      w = p ? wo(items, site, ...P) : null;
    if (!w || (w.it ? w.T.ganz : w.teil || !HOLZ_HEUTE[w.key])) return null;
    if (w.it) return { H: holz(built(w.it)), q: w.q, P, aus: (x, y) => GBFORM.welt(w.it, [[x, y]])[0] };
    const F = rahmen(w.foot);
    return { H: HOLZ_HEUTE[w.key](F.hx, F.hy), q: F.ein(...P), P, aus: F.aus };
  }
  // would its pipe cut a rafter there?
  function imWeg(...a) {
    const D = drueber(...a);
    return !!D && balken(D.H, ...D.q).length > 0;
  }
  // … and how far to go, [dx, dy] in the garden; null when nothing is in its way (or there is no way round)
  function ruecken(...a) {
    const D = drueber(...a),
      d = D && zwischen(D.H, ...D.q);
    if (!d || (!d[0] && !d[1])) return null;
    const n = D.aus(D.q[0] + d[0], D.q[1] + d[1]);
    return [n[0] - D.P[0], n[1] - D.P[1]];
  }
  return {
    passe,
    wo,
    geplant,
    holz,
    balken,
    zwischen,
    schichten,
    imWeg,
    ruecken,
    rohrVon,
    dach: (items, site, x, y) => dachVon(wo(items, site, x, y), x, y),
  };
})();
if (typeof window !== 'undefined') window.VSWORT = VSWORT;
