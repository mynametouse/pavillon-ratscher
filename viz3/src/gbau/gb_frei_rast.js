// ===================== echt-bauen baukasten 6: as easy as wooden blocks – what is under the pointer, and what would fit there (GBFREIRAST, pure) =====================
// One points, the part that fits stands there as a preview, a click sets it: over a footing a post, over a post's head the beam to the next
// post, over a beam the joist across to its neighbour, over the joists the whole deck, at the corner of post and beam the brace, at a
// deck's edge the railing, the stairs, the ladder. Everything snaps to ends and faces, so what is set touches (and is worked out right).
// All in the building's own frame (metres); the caller gives the ray and the ground.
//   strahl(L, o, d)            what a ray meets first: { i, p, t, q: the point, n: the face's normal } | null
//   vorschlag(L, k, ziel, o)   what a click would set: { teile: [parts], fang: words } | null
//        ziel: { i, q, n } (a part) or { q, boden: true } (the ground); o: { q, v, l, s: section, variant, length, sag; dreh: degrees;
//        von: the ziel where a drag began; boden(x, y): the ground's height }
//   griffe(p), ziehe(L, i, griff, q, o)   the handles of a chosen part (its ends, the sides of an area) and what a drag does
//   schiebe, drehe, spiegele, kopie, loesche, ablegen, reihe   changes of chosen parts: each returns a new list
import { GBFREI as F } from './gb_frei.js';
import { GBFREIHILF as HI } from './gb_frei_hilf.js';
export const GBFREIRAST = (() => {
  const { add, sub, mul, dot, cross, len, eins, mm, klemm, mitte } = F.v,
    { ARTEN } = F,
    de = F.de;
  const R5 = v => Math.round(v * 20) / 20, // 5 cm
    grad = (x, y) => (Math.atan2(y, x) * 180) / Math.PI;
  const bod = (o, x, y) => (o && o.boden ? o.boden(x, y) : 0);
  // ---------------------------------------------------------------- the ray ----------------------------------------------------------------
  function kasten(o, d, B, m) {
    let t0 = -1e9,
      t1 = 1e9,
      n = null;
    const c = sub(o, B.c);
    for (const [a, h] of [
      [B.u, B.hu + m],
      [B.v, B.hv + m],
      [B.w, B.hw + m],
    ]) {
      const e = dot(c, a),
        f = dot(d, a);
      if (Math.abs(f) < 1e-9) {
        if (Math.abs(e) > h) return null;
        continue;
      }
      let x0 = (-h - e) / f,
        x1 = (h - e) / f,
        s = -1;
      if (x0 > x1) {
        [x0, x1] = [x1, x0];
        s = 1;
      }
      if (x0 > t0) {
        t0 = x0;
        n = mul(a, s);
      }
      if (x1 < t1) t1 = x1;
      if (t0 > t1) return null;
    }
    return t0 > 1e-4 ? { t: t0, n } : null;
  }
  // (thin things are met a little beside themselves too)
  function strahl(L, o, d, ohne) {
    let best = null;
    for (const p of L) {
      if (ohne && ohne.has(p.i)) continue;
      for (const B of F.kaesten(p)) {
        if (B.zu === 'f') continue;
        const duenn = Math.min(B.hu, B.hv, B.hw) < 0.02 && ARTEN[p.k].form !== 'flaeche' ? 0.02 : 0.002,
          h = kasten(o, d, B, duenn);
        if (h && (!best || h.t < best.t)) best = { t: h.t, n: h.n, i: p.i, p };
      }
    }
    if (best) best.q = add(o, mul(d, best.t));
    return best;
  }
  // where a ray meets a level plane
  const ebene = (o, d, z) =>
    Math.abs(d[2]) < 1e-6 ? null : (z - o[2]) / d[2] > 0 ? add(o, mul(d, (z - o[2]) / d[2])) : null;
  // ---------------------------------------------------------------- what stands there, looked at for building on ----------------------------------------------------------------
  const oberkante = p => F.aabb(F.kaesten(p)[0])[5];
  // heads to lay a beam on: posts, and footings and stones nothing stands on: { p, c: the middle of its top }
  function koepfe(L) {
    const H = L.filter(
      p => (F.istStab(p) && F.steht(p) && p.k !== 'strebe') || p.k === 'fundament' || p.k === 'stein'
    ).map(p => ({
      p,
      c: p.a[2] > p.b[2] ? p.a : p.b,
    }));
    return H.filter(
      h =>
        !H.some(
          e =>
            e !== h &&
            Math.hypot(e.c[0] - h.c[0], e.c[1] - h.c[1]) < 0.12 &&
            e.c[2] > h.c[2] + 0.05 &&
            Math.min(e.p.a[2], e.p.b[2]) < h.c[2] + 0.1
        )
    );
  }
  // lying timbers with what one needs to lay something across them
  function liegende(L, arten) {
    return L.filter(p => F.istStab(p) && F.liegt(p) && p.k !== 'strebe' && (!arten || arten(p))).map(p => {
      const r = F.rahmen(p),
        uh = eins([r.u[0], r.u[1], 0]);
      return { p, r, u: uh, v: [-uh[1], uh[0], 0], ok: oberkante(p), L: r.L };
    });
  }
  const parallel = (a, b) => Math.abs(dot(a.u, b.u)) > 0.985;
  // the stretch of b along a's direction, measured from a's beginning
  const strecke = (a, b) => {
    const t = [dot(sub(b.p.a, a.p.a), a.u), dot(sub(b.p.b, a.p.a), a.u)];
    return [Math.min(...t), Math.max(...t)];
  };
  // timbers running beside a at the same height, sorted by their distance across: [{ e, s }]
  function nachbarn(a, G, dz = 0.012) {
    return G.filter(b => b !== a && b.p !== a.p && parallel(a, b) && Math.abs(b.ok - a.ok) < dz)
      .map(e => {
        const [t0, t1] = strecke(a, e);
        return { e, s: dot(sub(mitte(e.p.a, e.p.b), a.p.a), a.v), t0: Math.max(0, t0), t1: Math.min(a.L, t1) };
      })
      .filter(q => q.t1 - q.t0 > 0.1)
      .sort((x, y) => Math.abs(x.s) - Math.abs(y.s));
  }
  // the edges of a deck: [{ a, b: its ends on the upper side, n: outwards, l }]
  function kanten(p) {
    const r = F.rahmen(p),
      hb = p.q[0] / 200,
      o = mul(r.w, (p.q[1] / 200) * (r.w[2] < 0 ? -1 : 1)),
      P = (t, s) => add(add(add(r.a, mul(r.u, t)), mul(r.v, s)), o);
    return [
      { a: P(0, -hb), b: P(r.L, -hb), n: mul(r.v, -1) },
      { a: P(0, hb), b: P(r.L, hb), n: r.v },
      { a: P(0, -hb), b: P(0, hb), n: mul(r.u, -1) },
      { a: P(r.L, -hb), b: P(r.L, hb), n: r.u },
    ].map(e => Object.assign(e, { l: len(sub(e.b, e.a)), p }));
  }
  const decks = L =>
    L.filter(
      p =>
        (F.istFlaeche(p) && ARTEN[p.k].geh && F.liegt(p)) ||
        (p.k === 'brett' && F.liegt(p) && Math.abs(F.rahmen(p).w[2]) > 0.9)
    );
  // the free edges of all decks at one height: an edge with another deck beside it is none; those in one line are one
  function raender(L) {
    const D = decks(L),
      K = [];
    for (const p of D)
      for (const e of kanten(p)) {
        const u = eins(sub(e.b, e.a)),
          n = Math.max(1, Math.round(e.l / 0.1));
        let von = null;
        const frei = [];
        for (let i = 0; i < n; i++) {
          const c = add(add(e.a, mul(u, (e.l * (i + 0.5)) / n)), mul(e.n, 0.05)),
            zu = D.some(q => {
              if (q === p) return false;
              const B = F.kaesten(q)[0],
                d = sub(c, B.c);
              return (
                Math.abs(dot(d, B.u)) < B.hu + 0.02 && Math.abs(dot(d, B.v)) < B.hv + 0.02 && Math.abs(d[2]) < 0.12
              );
            });
          if (!zu && von == null) von = i;
          if ((zu || i === n - 1) && von != null) {
            frei.push([(e.l * von) / n, zu ? (e.l * i) / n : e.l]);
            von = null;
          }
        }
        for (const [t0, t1] of frei)
          if (t1 - t0 > 0.15) K.push({ p, n: e.n, u, a: add(e.a, mul(u, t0)), b: add(e.a, mul(u, t1)), l: t1 - t0 });
      }
    // joined where they run on
    for (let i = 0; i < K.length; i++)
      for (let j = i + 1; j < K.length; j++) {
        const x = K[i],
          y = K[j];
        if (dot(x.n, y.n) < 0.99 || Math.abs(x.a[2] - y.a[2]) > 0.03 || Math.abs(dot(sub(y.a, x.a), x.n)) > 0.04)
          continue;
        const t = [dot(sub(y.a, x.a), x.u), dot(sub(y.b, x.a), x.u)];
        if (Math.min(...t) > x.l + 0.03 || Math.max(...t) < -0.03) continue;
        const t0 = Math.min(0, ...t),
          t1 = Math.max(x.l, ...t),
          a = x.a;
        K[i] = Object.assign({}, x, { a: add(a, mul(x.u, t0)), b: add(a, mul(x.u, t1)), l: t1 - t0 });
        K.splice(j, 1);
        i = -1;
        break;
      }
    return K;
  }
  // the edge a pointer means: the nearest to the point (in plan), and where along it
  function rand(L, q) {
    let best = null;
    for (const e of raender(L)) {
      const t = klemm(dot(sub(q, e.a), e.u), 0, e.l),
        c = add(e.a, mul(e.u, t)),
        d = Math.hypot(q[0] - c[0], q[1] - c[1]) + 0.3 * Math.abs(q[2] - c[2]);
      if (!best || d < best.d) best = { e, t, d };
    }
    return best && best.d < 1.2 ? best : null;
  }
  // ---------------------------------------------------------------- lining up ----------------------------------------------------------------
  // a place on the ground, in line with what stands there (12 cm), at the distance the others have
  function flucht(L, x, y, arten = ['fundament', 'stein', 'pfosten', 'rund']) {
    const P = L.filter(p => arten.includes(p.k) && !F.liegt(p)).map(p => p.a);
    let bx = null,
      by = null;
    for (const p of P) {
      if (Math.abs(p[0] - x) < 0.13 && (!bx || Math.abs(p[0] - x) < Math.abs(bx.v - x))) bx = { v: p[0] };
      if (Math.abs(p[1] - y) < 0.13 && (!by || Math.abs(p[1] - y) < Math.abs(by.v - y))) by = { v: p[1] };
    }
    // the gap two others in that line already have
    const gleich = (i, fest) => {
      const o = P.filter(p => Math.abs(p[1 - i] - fest) < 0.02).map(p => p[i]);
      if (o.length < 2) return null;
      o.sort((a, b) => a - b);
      const w = i ? y : x,
        l = o[1] - o[0];
      for (const v of [o[0] - l, o[o.length - 1] + l, ...o.slice(1).map((e, k) => (e + o[k]) / 2)])
        if (Math.abs(v - w) < 0.15) return { v, gleich: true };
      return null;
    };
    if (by && !bx) bx = gleich(0, by.v);
    if (bx && !by) by = gleich(1, bx.v);
    return { x: bx ? bx.v : R5(x), y: by ? by.v : R5(y), art: (bx ? 1 : 0) + (by ? 2 : 0) };
  }
  // ---------------------------------------------------------------- what would fit ----------------------------------------------------------------
  const zeig = (teile, fang) => ({ teile: teile.filter(Boolean), fang });
  const FUND = (x, y, g, o = {}) => F.neu('fundament', [x, y, g - 0.8], [x, y, g + 0.06], o);
  function vorschlag(L, k, ziel, o = {}) {
    if (!ziel || !ARTEN[k]) return null;
    const A = ARTEN[k],
      q = o.q || A.q,
      f = V[k] || (A.form === 'stab' ? V.balken : null);
    if (!f) return null;
    const r = f(L, k, ziel, Object.assign({}, o, { q }));
    if (!r || !r.teile.length) return null;
    // never twice the same in the same place
    if (r.teile.every(p => L.some(e => e.k === p.k && len(sub(e.a, p.a)) < 0.02 && len(sub(e.b, p.b)) < 0.02)))
      return null;
    return r;
  }
  const an = o => (o.v ? { q: o.q, v: o.v } : { q: o.q });
  const V = {
    fundament(L, k, z, o) {
      const p = z.i ? L.find(e => e.i === z.i) : null;
      let x, y;
      if (p && F.istStab(p) && F.steht(p)) {
        const u = p.a[2] < p.b[2] ? p.a : p.b;
        [x, y] = u;
        if (L.some(e => e.k === 'fundament' && Math.hypot(e.a[0] - x, e.a[1] - y) < 0.15)) return null;
      } else {
        if (p && p.k === 'fundament') return null;
        const s = flucht(L, z.q[0], z.q[1]);
        ({ x, y } = s);
      }
      if (L.some(e => e.k === 'fundament' && Math.hypot(e.a[0] - x, e.a[1] - y) < 0.25)) return null;
      const g = bod(o, x, y);
      const F1 =
        o.v === 'platte'
          ? F.neu(k, [x, y, g - 0.04], [x, y, g + 0.06], an(o))
          : F.neu(k, [x, y, g - 0.8], [x, y, g + 0.06], Object.assign(an(o), o.dreh ? { r: o.dreh } : {}));
      return zeig([F1], 'Fundament, 80 cm tief');
    },
    pfosten(L, k, z, o) {
      const T = z.i ? L.find(e => e.i === z.i) : null;
      let c = null,
        neuF = null,
        fang = '';
      // onto a footing or a stone near the pointer
      const fuesse = L.filter(p => p.k === 'fundament' || p.k === 'stein'),
        naechster = fuesse
          .map(p => ({ p, d: Math.hypot(p.b[0] - z.q[0], p.b[1] - z.q[1]) }))
          .filter(e => (T ? e.p === T : e.d < 0.45))
          .sort((a, b) => a.d - b.d)[0];
      const besetzt = q =>
        L.some(
          p =>
            F.istStab(p) &&
            F.steht(p) &&
            Math.hypot(Math.min(p.a[2], p.b[2]) === p.a[2] ? p.a[0] - q[0] : p.b[0] - q[0], p.a[1] - q[1]) < 0.09 &&
            Math.abs(Math.min(p.a[2], p.b[2]) - q[2]) < 0.1
        );
      if (naechster) {
        c = naechster.p.b.slice();
        fang = naechster.p.k === 'stein' ? 'auf dem Stein' : 'auf dem Fundament';
      } else if (T && z.n[2] > 0.7) {
        // on a beam or a deck: on the beam's line, flush at its ends
        if (F.istStab(T) && F.liegt(T)) {
          const r = F.rahmen(T),
            h = o.q[0] / 200;
          let t = R5(dot(sub(z.q, r.a), r.u));
          if (t < 0.2) t = h;
          if (t > r.L - 0.2) t = r.L - h;
          c = add(r.a, mul(r.u, t));
          c[2] = oberkante(T) + ((T.b[2] - T.a[2]) * (t / r.L - 0.5) || 0);
          fang = 'auf dem ' + ARTEN[T.k].name;
        } else {
          c = [R5(z.q[0]), R5(z.q[1]), z.q[2]];
          fang = 'auf ' + { der: 'dem ', die: 'der ', das: 'dem ' }[ARTEN[T.k].der] + ARTEN[T.k].name;
        }
      } else if (T && F.istStab(T) && F.steht(T)) return null;
      else {
        const s = flucht(L, z.q[0], z.q[1]),
          g = bod(o, s.x, s.y);
        neuF = FUND(s.x, s.y, g);
        if (!neuF) return null; // v25-haerte: the ground there lies more than three metres below the building (a slope under the pointer)
        c = neuF.b.slice();
        fang = 'mit Fundament';
      }
      if (besetzt(c)) return null;
      // as high as a beam that waits above it, else as the other posts, else as asked
      let zo = null;
      for (const b of liegende(L)) {
        const d = sub(c, b.p.a),
          t = dot(d, b.u);
        if (Math.abs(dot(d, b.v)) > 0.1 || t < -0.05 || t > b.L + 0.05) continue;
        const uk = b.ok - (b.p.q[1] / 100) * Math.abs(b.r.w[2]) - (b.p.q[0] / 100) * Math.abs(b.r.v[2]);
        if (uk > c[2] + 0.2 && (zo == null || uk < zo)) zo = uk;
      }
      if (zo != null) fang += ', stützt den Balken';
      else if (o.l) zo = c[2] + o.l;
      else {
        const P = L.filter(p => p.k === 'pfosten' && F.steht(p) && Math.max(p.a[2], p.b[2]) > c[2] + 0.3);
        zo = P.length ? Math.max(P[P.length - 1].a[2], P[P.length - 1].b[2]) : c[2] + 2.14;
      }
      return zeig([neuF, F.neu(k, c, [c[0], c[1], zo], Object.assign(an(o), o.dreh ? { r: o.dreh } : {}))], fang);
    },
    balken(L, k, z, o) {
      const h = o.q[1] / 100,
        flach = k === 'brett',
        T = z.i ? L.find(e => e.i === z.i) : null;
      // dragged from one thing to another: laid on both
      if (o.von) return spanne(L, k, o.von, z, o);
      if (!T) return null;
      const H = koepfe(L),
        auf = H.find(e => e.p === T);
      if (auf && !flach) {
        // from this head to the next one, the way the pointer lies from it
        const W = sub(z.q, auf.c),
          w = Math.hypot(W[0], W[1]) > 0.012 ? eins([W[0], W[1], 0]) : null,
          da = (a, b) =>
            liegende(L).some(
              e =>
                Math.abs(e.ok - (e.p.q[1] / 100) * Math.abs(e.r.w[2]) - a[2]) < 0.03 &&
                [a, b].every(c => {
                  const d = sub(c, e.p.a),
                    t = dot(d, e.u);
                  return Math.abs(dot(d, e.v)) < 0.08 && t > -0.03 && t < e.L + 0.03;
                })
            );
        const K = H.filter(e => e !== auf && Math.abs(e.c[2] - auf.c[2]) < 0.02)
          .map(e => {
            const d = sub(e.c, auf.c),
              l = Math.hypot(d[0], d[1]);
            return { e, l, u: eins([d[0], d[1], 0]) };
          })
          .filter(e => e.l > 0.4 && e.l < 6 && !da(auf.c, e.e.c))
          .map(e =>
            Object.assign(e, {
              wert: e.l * (w ? 1.6 - dot(w, e.u) : 1) * (Math.min(Math.abs(e.u[0]), Math.abs(e.u[1])) > 0.05 ? 1.5 : 1),
            })
          )
          .sort((a, b) => a.wert - b.wert)[0];
        if (!K) return null;
        const u = K.u,
          rand0 = e => (Math.abs(u[0]) * e.p.q[0] + Math.abs(u[1]) * e.p.q[1]) / 200,
          ueb = Number.isFinite(o.ueber) ? o.ueber : 0.1,
          m = e => (e.p.k === 'pfosten' || e.p.k === 'rund' ? rand0(e) : Math.min(0.1, rand0(e))) + ueb,
          z0 = auf.c[2] + h / 2,
          a = sub(auf.c, mul(u, m(auf))),
          b = add(K.e.c, mul(u, m(K.e)));
        a[2] = b[2] = z0;
        return zeig(
          [F.neu(k, a, b, an(o))],
          `${de(K.l)} m bis ${{ der: 'zum nächsten', die: 'zur nächsten', das: 'zum nächsten' }[ARTEN[K.e.p.k].der]} ${ARTEN[K.e.p.k].name}`
        );
      }
      const G = liegende(L),
        a = G.find(e => e.p === T);
      if (!a) return null;
      return quer(L, k, a, G, z, o) || (flach ? null : gegenueber(L, k, a, o));
    },
    rund(L, k, z, o) {
      if (o.von) return spanne(L, k, o.von, z, o);
      const T = z.i ? L.find(e => e.i === z.i) : null;
      if (T && koepfe(L).some(e => e.p === T)) return V.balken(L, k, z, o) || V.pfosten(L, k, z, o);
      return T ? V.balken(L, k, z, o) : V.pfosten(L, k, z, o);
    },
    strebe(L, k, z, o) {
      if (o.von) return spanne(L, k, o.von, z, o);
      // every brace that would fit; the one nearest to the pointer
      let best = null;
      for (const ax of ['x', 'y'])
        for (const e of HI.streben(L, ax, o.l ? { l: o.l } : {}))
          for (const p of e.S) {
            const m = mitte(p.a, p.b),
              d = Math.min(len(sub(m, z.q)), len(sub(p.a, z.q)) + 0.1, len(sub(p.b, z.q)) + 0.1);
            if (!best || d < best.d) best = { d, p };
          }
      if (!best || best.d > 1.1) return null;
      return zeig([F.neu(k, best.p.a, best.p.b, an(o))], 'steift Pfosten und Balken aus');
    },
    dielen(L, k, z, o) {
      const T = z.i ? L.find(e => e.i === z.i) : null,
        G = liegende(L);
      let a = T ? G.find(e => e.p === T) : null;
      // (pointing between the joists: the nearest one under the pointer's ray)
      if (!a)
        a = G.map(e => ({ e, d: abstandZu(e, z.q) }))
          .sort((x, y) => x.d - y.d)
          .filter(e => e.d < 0.7)
          .map(e => e.e)[0];
      if (!a) return null;
      // the field of joists this one belongs to: neighbours at most 1,3 m apart
      const N = nachbarn(a, G).sort((x, y) => x.s - y.s),
        F1 = [{ e: a, s: 0, t0: 0, t1: a.L }];
      for (const s of [1, -1]) {
        let w = 0;
        for (const n of N.filter(q => q.s * s > 0).sort((x, y) => Math.abs(x.s) - Math.abs(y.s))) {
          if (Math.abs(n.s) - w > 1.3) break;
          w = Math.abs(n.s);
          F1.push(n);
        }
      }
      if (F1.length < 2) return null;
      F1.sort((x, y) => x.s - y.s);
      const t0 = Math.max(...F1.map(e => e.t0)),
        t1 = Math.min(...F1.map(e => e.t1)),
        hb = e => (e.e.p.q[0] / 200) * Math.abs(e.e.r.v[2] < 0.5 ? 1 : 0) || e.e.p.q[0] / 200,
        s0 = F1[0].s - hb(F1[0]) - 0.02,
        s1 = F1[F1.length - 1].s + hb(F1[F1.length - 1]) + 0.02,
        zz = a.ok + o.q[1] / 200;
      if (t1 - t0 < 0.15) return null;
      const P = s => {
        const c = add(add(a.p.a, mul(a.u, (t0 + t1) / 2)), mul(a.v, s));
        c[2] = zz;
        return c;
      };
      const p = F.neu(k, P(s0), P(s1), Object.assign(an(o), { q: [Math.round((t1 - t0) * 100), o.q[1]] }));
      if (!p) return null; // v25-haerte
      // (already covered)
      const B = F.kaesten(p)[0];
      if (decks(L).some(d => len(sub(F.kaesten(d)[0].c, B.c)) < 0.2)) return null;
      return zeig([p], `${de(t1 - t0)} × ${de(s1 - s0)} m Belag auf ${F1.length} Balken`);
    },
    platte(L, k, z, o) {
      const T = z.i ? L.find(e => e.i === z.i) : null;
      if (T && F.istStab(T) && F.steht(T)) return wand(L, k, z, T, o);
      const d = V.dielen(L, k, z, o);
      if (!d) return null;
      // sheets come 1,25 × 2,5 m: a bigger field takes the piece under the pointer
      const p = d.teile[0],
        r = F.rahmen(p),
        w = p.q[0] / 100,
        nw = Math.ceil(w / 1.25 - 0.01),
        nl = Math.ceil(r.L / 2.5 - 0.01);
      if (nw * nl === 1) return d;
      const s = klemm(Math.floor(((dot(sub(z.q, r.a), r.v) + w / 2) / w) * nw), 0, nw - 1),
        t = klemm(Math.floor((dot(sub(z.q, r.a), r.u) / r.L) * nl), 0, nl - 1),
        c = mul(r.v, -w / 2 + (w * (s + 0.5)) / nw);
      return zeig(
        [
          F.neu(k, add(add(r.a, mul(r.u, (r.L * t) / nl)), c), add(add(r.a, mul(r.u, (r.L * (t + 1)) / nl)), c), {
            q: [Math.floor((w / nw) * 1000) / 10, o.q[1]],
          }),
        ],
        `Platte ${s + t * nw + 1} von ${nw * nl}`
      );
    },
    glas(L, k, z, o) {
      const T = z.i ? L.find(e => e.i === z.i) : null;
      if (T && F.istStab(T) && F.steht(T)) return wand(L, k, z, T, Object.assign({}, o, { innen: true }));
      const G = liegende(L),
        a = T && G.find(e => e.p === T);
      if (!a) return null;
      const n = nachbarn(a, G).filter(q => Math.abs(q.s) < 1.6)[0];
      if (!n) return null;
      const b = Math.min(1, n.t1 - n.t0),
        t = klemm(R5(dot(sub(z.q, a.p.a), a.u)), n.t0 + b / 2, n.t1 - b / 2),
        hb = 0.02,
        P = s => {
          const c = add(add(a.p.a, mul(a.u, t)), mul(a.v, s));
          c[2] = a.ok + o.q[1] / 200;
          return c;
        };
      return zeig(
        [
          F.neu(k, P(-Math.sign(n.s) * hb), P(n.s + Math.sign(n.s) * hb), {
            q: [Math.round(b * 100), o.q[1]],
            v: 'vsg',
          }),
        ],
        'Scheibe über Kopf: Verbundsicherheitsglas'
      );
    },
    dach(L, k, z, o) {
      const T = z.i ? L.find(e => e.i === z.i) : null,
        G = liegende(L),
        a = T && G.find(e => e.p === T);
      if (!a) return null;
      // the neighbour across: another height makes the slope
      const N = nachbarn(a, G, 2.5).filter(q => Math.abs(q.s) > 0.7 && Math.abs(q.s) < 6),
        n = N.sort(
          (x, y) =>
            Math.abs(y.e.ok - a.ok) * 2 - Math.abs(y.s) * 0.1 - (Math.abs(x.e.ok - a.ok) * 2 - Math.abs(x.s) * 0.1)
        )[0];
      if (!n) return null;
      const tief = n.e.ok >= a.ok ? { s: 0, z: a.ok } : { s: n.s, z: n.e.ok },
        hoch = n.e.ok >= a.ok ? { s: n.s, z: n.e.ok } : { s: 0, z: a.ok },
        ds = hoch.s - tief.s,
        w = Math.atan2(hoch.z - tief.z, Math.abs(ds)),
        ueb = 0.3,
        hr = o.q[1] / 200 / Math.cos(w),
        sg = Math.sign(ds),
        P = s => {
          const c = add(add(a.p.a, mul(a.u, (n.t0 + n.t1) / 2)), mul(a.v, s));
          c[2] = tief.z + (s - tief.s) * sg * Math.tan(w) + hr;
          return c;
        };
      const p = F.neu(
        k,
        P(tief.s - sg * ueb),
        P(hoch.s + sg * ueb),
        Object.assign(an(o), { q: [Math.round((n.t1 - n.t0 + 0.3) * 100), o.q[1]] })
      );
      return zeig([p], `Dach mit ${Math.round((w * 180) / Math.PI)}° Neigung`);
    },
    stein(L, k, z, o) {
      const T = z.i ? L.find(e => e.i === z.i) : null,
        h = o.l || 0.2;
      let c;
      if (T && z.n[2] > 0.7) {
        const m = T.k === 'stein' ? T.b : z.q,
          nah = T.k === 'stein' && Math.hypot(z.q[0] - m[0], z.q[1] - m[1]) < 0.12;
        c = [nah ? m[0] : R5(z.q[0]), nah ? m[1] : R5(z.q[1]), T.k === 'stein' ? T.b[2] : z.q[2]];
      } else if (T) return null;
      else {
        const s = flucht(L, z.q[0], z.q[1], ['stein', 'fundament']);
        c = [s.x, s.y, bod(o, s.x, s.y)];
      }
      return zeig(
        [F.neu(k, c, [c[0], c[1], c[2] + h], Object.assign(an(o), o.dreh ? { r: o.dreh } : {}))],
        T ? 'liegt auf' : 'auf den Boden'
      );
    },
    seil(L, k, z, o) {
      if (!o.von) return null;
      const A = ansatz(L, o.von, z.q),
        B = ansatz(L, z, A);
      if (len(sub(B, A)) < 0.3) return null;
      return zeig(
        [F.neu(k, A, B, Object.assign(an(o), { s: o.s || 0 }))],
        o.s ? `hängt ${de(o.s * 100, 0)} cm durch` : 'gespannt'
      );
    },
    gelaender(L, k, z, o) {
      const e = rand(L, z.q);
      if (!e) return null;
      // the stretch of the edge between the ways onto the deck and the railings that stand
      const K = e.e,
        ein = 0.05,
        A = add(K.a, mul(K.n, -ein)),
        zu = [];
      for (const p of L) {
        if (p.k === 'treppe' || p.k === 'leiter' || p.k === 'haengesteg') {
          for (const c of p.k === 'haengesteg' ? [p.a, p.b] : [p.b]) {
            const d = sub(c, K.a),
              t = dot(d, K.u);
            if (Math.abs(dot(d, K.n)) < 0.25 && Math.abs(d[2]) < 0.25)
              zu.push([t - p.q[0] / 200 - 0.04, t + p.q[0] / 200 + 0.04]);
          }
        } else if (p.k === 'gelaender') {
          const t = [dot(sub(p.a, K.a), K.u), dot(sub(p.b, K.a), K.u)],
            q0 = Math.abs(dot(sub(p.a, K.a), K.n)),
            q1 = Math.abs(dot(sub(p.b, K.a), K.n));
          if (q0 < 0.2 && q1 < 0.2 && Math.abs(p.a[2] - K.a[2]) < 0.2) zu.push([Math.min(...t), Math.max(...t)]);
        } else if (F.istStab(p) && F.steht(p) && Math.max(p.a[2], p.b[2]) > K.a[2] + 0.7) {
          // (a post that goes on upwards ends a railing)
          const d = sub(p.a, K.a),
            t = dot(d, K.u);
          if (Math.abs(dot(d, K.n)) < 0.2) zu.push([t - p.q[0] / 200, t + p.q[0] / 200]);
        }
      }
      let t0 = 0.02,
        t1 = K.l - 0.02;
      for (const [x, y] of zu) {
        if (e.t >= x && e.t <= y) return null;
        if (y < e.t) t0 = Math.max(t0, y);
        if (x > e.t) t1 = Math.min(t1, x);
      }
      if (t1 - t0 < 0.35) return null;
      return zeig([F.neu(k, add(A, mul(K.u, t0)), add(A, mul(K.u, t1)), an(o))], `${de(t1 - t0)} m Geländer`);
    },
    treppe(L, k, z, o) {
      const e = rand(L, z.q);
      if (!e) return null;
      const K = e.e,
        h = o.q[0] / 200,
        t = K.l < 2 * h + 0.1 ? K.l / 2 : klemm(R5(e.t), h + 0.02, K.l - h - 0.02),
        b = add(K.a, mul(K.u, t));
      let g = bod(o, b[0] + K.n[0], b[1] + K.n[1]);
      const H = b[2] - g;
      if (H < 0.1) return null;
      const n = Math.max(1, Math.round(H / 0.18)),
        a = add(b, mul(K.n, Math.max(0.3, n * 0.26 - 0.02)));
      g = bod(o, a[0], a[1]);
      return zeig([F.neu(k, [a[0], a[1], g], b, an(o))], `${n} Stufen zu ${de((H / n) * 100, 1)} cm`);
    },
    leiter(L, k, z, o) {
      const e = rand(L, z.q);
      if (!e) return null;
      const K = e.e,
        h = o.q[0] / 200,
        t = K.l < 2 * h + 0.1 ? K.l / 2 : klemm(R5(e.t), h + 0.02, K.l - h - 0.02),
        b = add(add(K.a, mul(K.u, t)), mul(K.n, 0.03)),
        H = b[2] - bod(o, b[0] + K.n[0], b[1] + K.n[1]);
      if (H < 0.6) return null;
      const a = add(b, mul(K.n, H * 0.36));
      return zeig([F.neu(k, [a[0], a[1], bod(o, a[0], a[1])], b, an(o))], 'lehnt mit 70° an der Kante');
    },
    haengesteg(L, k, z, o) {
      if (o.von) return spanne(L, k, o.von, z, o);
      const e = rand(L, z.q);
      if (!e) return null;
      // the platform opposite: its edge that looks back, nearly level with this one
      const K = e.e;
      let best = null;
      for (const g of raender(L)) {
        if (dot(g.n, K.n) > -0.96 || Math.abs(g.a[2] - K.a[2]) > 0.4) continue;
        const d = dot(sub(g.a, K.a), K.n);
        if (d < 1.4 || d > 14) continue;
        const t = [dot(sub(g.a, K.a), K.u), dot(sub(g.b, K.a), K.u)],
          x0 = Math.max(0, Math.min(...t)),
          x1 = Math.min(K.l, Math.max(...t));
        if (x1 - x0 < 0.5) continue;
        if (!best || d < best.d) best = { d, x0, x1, z: g.a[2] };
      }
      if (!best) return null;
      const h = Math.min(o.q[0] / 200, (best.x1 - best.x0) / 2),
        t = klemm(R5(e.t), best.x0 + h, best.x1 - h),
        a = add(add(K.a, mul(K.u, t)), mul(K.n, -0.06)),
        b = add(add(K.a, mul(K.u, t)), mul(K.n, best.d + 0.06));
      b[2] = best.z;
      const l = len(sub(b, a));
      return zeig(
        [F.neu(k, a, b, Object.assign(an(o), { q: [Math.round(h * 200), o.q[1]], s: o.s || l / 10 }))],
        `${de(l)} m weit, ${de((o.s || l / 10) * 100, 0)} cm Durchhang`
      );
    },
    erde(L, k, z, o) {
      const s = flucht(L, z.q[0], z.q[1], []),
        T = z.i ? L.find(e => e.i === z.i) : null,
        g = T && z.n[2] > 0.7 ? z.q[2] : T ? null : bod(o, s.x, s.y);
      if (g == null) return null;
      return zeig(
        [F.neu(k, [s.x, s.y, g], [s.x, s.y, g + (o.l || 0.4)], Object.assign(an(o), o.dreh ? { r: o.dreh } : {}))],
        'geschüttet'
      );
    },
    wasser(L, k, z, o) {
      const s = flucht(L, z.q[0], z.q[1], []),
        T = z.i ? L.find(e => e.i === z.i) : null;
      if (T && z.n[2] > 0.7)
        return zeig(
          [F.neu(k, [s.x, s.y, z.q[2]], [s.x, s.y, z.q[2] + (o.l || 0.25)], an(o))],
          'braucht ringsum einen Rand'
        );
      const g = bod(o, s.x, s.y);
      return zeig(
        [
          F.neu(
            k,
            [s.x, s.y, g - (o.l || 0.3)],
            [s.x, s.y, g + 0.01],
            Object.assign(an(o), o.dreh ? { r: o.dreh } : {})
          ),
        ],
        'in den Boden gegraben'
      );
    },
  };
  // how far a point is from a lying timber (in plan and height)
  function abstandZu(e, q) {
    const d = sub(q, e.p.a),
      t = klemm(dot(d, e.u), 0, e.L);
    return Math.hypot(dot(d, e.v), dot(d, e.u) - t, (q[2] - e.ok) * 0.5);
  }
  // a lying beam that has no fellow yet: the same one over the two free heads beside it
  function gegenueber(L, k, a, o) {
    const z = a.ok - a.p.q[1] / 100,
      H = koepfe(L).filter(e => Math.abs(e.c[2] - z) < 0.02 && Math.abs(dot(sub(e.c, a.p.a), a.v)) > 0.3);
    let best = null;
    for (const x of H)
      for (const y of H) {
        const d = sub(y.c, x.c),
          l = len(d);
        if (l < 0.4 || l > 6 || dot(d, a.u) / l < 0.985) continue;
        const s = Math.abs(dot(sub(mitte(x.c, y.c), a.p.a), a.v)),
          w = s + Math.abs(l - a.L) * 0.5;
        if (!best || w < best.w) best = { x, y, l, w };
      }
    if (!best) return null;
    return V.balken(L, k, { i: best.x.p.i, p: best.x.p, q: add(best.x.c, mul(a.u, 0.04)), n: [0, 0, 1] }, o);
  }
  // a timber across from one lying bar to its neighbour, at the place of the pointer
  function quer(L, k, a, G, z, o) {
    const seite = dot(z.n, a.v),
      N = nachbarn(a, G).filter(q => Math.abs(q.s) > 0.25 && Math.abs(q.s) < 6);
    if (!N.length) return null;
    // (towards the side one looks at when the pointer is on the bar's flank, else the nearer neighbour)
    const n = (Math.abs(seite) > 0.7 && N.find(q => q.s * seite > 0)) || N[0],
      b = o.q[0] / 200,
      flach = k === 'brett',
      t0 = Math.max(n.t0, 0),
      t1 = Math.min(n.t1, a.L);
    let t = dot(sub(z.q, a.p.a), a.u),
      fang = '';
    const da = liegende(L, p => p.k === k)
      .filter(
        e => Math.abs(dot(e.u, a.u)) < 0.1 && Math.abs(e.ok - (k === 'brett' ? o.q[1] : o.q[1]) / 100 - a.ok) < 0.02
      )
      .map(e => ({
        t: dot(sub(mitte(e.p.a, e.p.b), a.p.a), a.u),
        b: e.p.q[0] / 200,
      }));
    da.sort((x, y) => x.t - y.t);
    if (flach) {
      // beside a board that lies there: a finger's gap
      for (const e of da)
        for (const s of [1, -1]) {
          const v = e.t + s * (e.b + b + 0.006);
          if (Math.abs(v - t) < b + 0.04 && !da.some(x => Math.abs(x.t - v) < x.b + b)) {
            t = v;
            fang = 'neben das letzte Brett, 6 mm Fuge';
          }
        }
    }
    if (!fang) {
      // over a post under this bar, flush at its end, at the distance the others have, else in steps of 5 cm
      const M = [];
      for (const h of koepfe(L).concat(
        L.filter(p => F.istStab(p) && F.steht(p)).map(p => ({ p, c: p.a[2] > p.b[2] ? p.a : p.b }))
      )) {
        const d = sub(h.c, a.p.a);
        if (Math.abs(dot(d, a.v)) < 0.1 && Math.abs(h.c[2] - (a.ok - a.p.q[1] / 100)) < 0.05)
          M.push([dot(d, a.u), 'über dem Pfosten']);
      }
      M.push([t0 + b, 'bündig am Ende'], [t1 - b, 'bündig am Ende']);
      if (da.length > 1) {
        const l = da[1].t - da[0].t;
        for (const e of da) M.push([e.t + l, `alle ${de(l * 100, 0)} cm`], [e.t - l, `alle ${de(l * 100, 0)} cm`]);
      }
      if (da.length) for (const e of da) for (const s of [1, -1]) M.push([e.t + s * 0.6, 'im Abstand von 60 cm']);
      let best = null;
      for (const [v, w] of M)
        if (Math.abs(v - t) < 0.12 && (!best || Math.abs(v - t) < Math.abs(best[0] - t))) best = [v, w];
      if (best) [t, fang] = best;
      else t = R5(t);
    }
    t = klemm(t, t0 + b, t1 - b);
    if (da.some(e => Math.abs(e.t - t) < (e.b + b) * 0.95)) return null;
    const ha = a.p.q[0] / 200,
      hn = n.e.p.q[0] / 200,
      ueb = Number.isFinite(o.ueber) ? o.ueber : flach ? 0.02 : 0.05,
      sg = Math.sign(n.s),
      P = s => {
        const c = add(add(a.p.a, mul(a.u, t)), mul(a.v, s));
        c[2] = a.ok + o.q[1] / 200;
        return c;
      };
    return zeig(
      [F.neu(k, P(-sg * (ha + ueb)), P(n.s + sg * (hn + ueb)), an(o))],
      fang || `${de(Math.abs(n.s))} m quer hinüber`
    );
  }
  // an upright sheet or pane between two posts: a sheet screwed to their outer side, a pane between their faces
  function wand(L, k, z, T, o) {
    const S = L.filter(p => p !== T && F.istStab(p) && F.steht(p) && p.k !== 'strebe').map(p => {
      const d = sub(p.a, T.a);
      return { p, l: Math.hypot(d[0], d[1]), u: eins([d[0], d[1], 0]) };
    });
    const w = eins([z.q[0] - T.a[0], z.q[1] - T.a[1], 0]),
      N = S.filter(
        e =>
          e.l > 0.3 &&
          e.l < (o.innen ? 1.6 : 2.6) &&
          (Math.abs(e.u[0]) < 0.05 || Math.abs(e.u[1]) < 0.05 || S.length < 3)
      )
        // (the pane or sheet lies along the face one points at: the neighbour is to its side)
        .map(e =>
          Object.assign(e, { wert: e.l * (1.4 - Math.abs(dot(e.u, cross([0, 0, 1], z.n))) + 0.2 * (1 - dot(e.u, w))) })
        )
        .sort((a, b) => a.wert - b.wert)[0];
    if (!N) return null;
    const u = N.u,
      halb = p => (Math.abs(u[0]) * p.q[0] + Math.abs(u[1]) * p.q[1]) / 200,
      tief = p => (Math.abs(u[1]) * p.q[0] + Math.abs(u[0]) * p.q[1]) / 200,
      n = [-u[1], u[0], 0],
      s = dot(n, z.n) >= 0 ? 1 : -1,
      unten = p => Math.min(p.a[2], p.b[2]),
      oben = p => Math.max(p.a[2], p.b[2]),
      z0 = Math.max(unten(T), unten(N.p)) + 0.04,
      z1 = Math.min(oben(T), oben(N.p)),
      b = o.innen ? N.l - halb(T) - halb(N.p) - 0.004 : Math.min(2.5, N.l + halb(T) + halb(N.p)),
      m = mitte(T.a, N.p.a),
      v = o.innen ? 0 : s * (Math.max(tief(T), tief(N.p)) + o.q[1] / 200),
      zt = o.innen ? Math.min(z1, z0 + 1.8) : z1,
      c = add([m[0], m[1], 0], mul(n, v));
    if (b < 0.2 || zt - z0 < 0.3) return null;
    return zeig(
      [
        F.neu(
          k,
          [c[0], c[1], z0],
          [c[0], c[1], zt],
          Object.assign(an(o), { q: [Math.round(b * 1000) / 10, o.q[1]], r: grad(u[0], u[1]) })
        ),
      ],
      o.innen ? 'Scheibe zwischen den Pfosten' : 'Wand an zwei Pfosten: steift aus'
    );
  }
  // the point of a thing a rope or a leaning pole takes hold of
  function ansatz(L, z, hin) {
    const p = z.i ? L.find(e => e.i === z.i) : null;
    if (!p) return z.q.slice();
    if (F.istStab(p)) {
      const r = F.rahmen(p),
        t = klemm(R5(dot(sub(z.q, r.a), r.u)), 0.05, r.L - 0.05),
        c = add(r.a, mul(r.u, t)),
        // on its side towards the other end
        d = sub(hin, c),
        x = dot(d, r.v),
        y = dot(d, r.w);
      return Math.abs(x) / p.q[0] > Math.abs(y) / p.q[1]
        ? add(c, mul(r.v, (Math.sign(x) * p.q[0]) / 200))
        : add(c, mul(r.w, (Math.sign(y) * p.q[1]) / 200));
    }
    if (p.k === 'fundament')
      return [
        klemm(z.q[0], p.b[0] - p.q[0] / 200 + 0.05, p.b[0] + p.q[0] / 200 - 0.05),
        klemm(z.q[1], p.b[1] - p.q[1] / 200 + 0.05, p.b[1] + p.q[1] / 200 - 0.05),
        p.b[2] + 0.02,
      ];
    return z.q.slice();
  }
  // a timber (a rope bridge, a brace, a pole) dragged from one thing to another
  function spanne(L, k, von, z, o) {
    const G = [von, z].map(e => {
      const p = e.i ? L.find(x => x.i === e.i) : null,
        kopf = p && koepfe(L).find(h => h.p === p);
      return { e, p, kopf };
    });
    const h = o.q[1] / 200;
    if (k === 'haengesteg') {
      const E1 = rand(L, von.q),
        E2 = rand(L, z.q);
      if (!E1 || !E2) return null;
      const a = add(add(E1.e.a, mul(E1.e.u, E1.t)), mul(E1.e.n, -0.06)),
        b = add(add(E2.e.a, mul(E2.e.u, E2.t)), mul(E2.e.n, -0.06)),
        l = len(sub(b, a));
      return l > 1.4 ? zeig([F.neu(k, a, b, Object.assign(an(o), { s: o.s || l / 10 }))], `${de(l)} m weit`) : null;
    }
    if (k === 'strebe' || k === 'rund') {
      // from face to face, askew as it comes
      const a = ansatz(L, von, z.q),
        b = ansatz(L, z, a);
      if (!von.i) a[2] = bod(o, a[0], a[1]);
      if (!z.i) b[2] = bod(o, b[0], b[1]);
      return len(sub(b, a)) > 0.25 ? zeig([F.neu(k, a, b, an(o))], `${de(len(sub(b, a)))} m`) : null;
    }
    // laid on both: on heads in their middle, on lying timbers where one points
    const P = G.map(({ e, p, kopf }) => {
      if (kopf) return kopf.c.slice();
      if (p && F.istStab(p) && F.liegt(p)) {
        const r = F.rahmen(p),
          c = add(r.a, mul(r.u, klemm(R5(dot(sub(e.q, r.a), r.u)), 0, r.L)));
        c[2] = oberkante(p);
        return c;
      }
      if (p) return [R5(e.q[0]), R5(e.q[1]), e.q[2]];
      return null;
    });
    const zf = (P[0] || P[1] || [0, 0, bod(o, von.q[0], von.q[1])])[2];
    for (const i of [0, 1]) if (!P[i]) P[i] = [R5(G[i].e.q[0]), R5(G[i].e.q[1]), zf];
    const d = sub(P[1], P[0]),
      l = len(d);
    if (l < 0.3) return null;
    // nearly level or nearly square: exactly so
    if (Math.abs(d[0]) < 0.06 && !(G[1].kopf && G[0].kopf)) P[1][0] = P[0][0];
    if (Math.abs(d[1]) < 0.06 && !(G[1].kopf && G[0].kopf)) P[1][1] = P[0][1];
    const r = F.rahmen({ a: P[0], b: P[1] }),
      rnd = i =>
        G[i].kopf
          ? (Math.abs(r.u[0]) * G[i].p.q[0] + Math.abs(r.u[1]) * G[i].p.q[1]) / 200
          : G[i].p && F.istStab(G[i].p)
            ? G[i].p.q[0] / 200
            : 0,
      a = add(sub(P[0], mul(r.u, Math.min(0.1, rnd(0)))), mul(r.w, h)),
      b = add(add(P[1], mul(r.u, Math.min(0.1, rnd(1)))), mul(r.w, h));
    return zeig([F.neu(k, a, b, an(o))], `${de(len(sub(b, a)))} m`);
  }
  // kinds that are drawn from one thing to another with the button held (or with two clicks)
  const ZIEHEN = new Set(['balken', 'rund', 'strebe', 'brett', 'seil', 'haengesteg']);
  // ---------------------------------------------------------------- handles ----------------------------------------------------------------
  function griffe(p) {
    const r = F.rahmen(p),
      G = [];
    if (p.k === 'fundament' || p.k === 'wasser') return G;
    if (F.istBlock(p)) return [{ art: 'b', q: p.b.slice(), u: [0, 0, 1] }];
    G.push({ art: 'a', q: p.a.slice(), u: mul(r.u, -1) }, { art: 'b', q: p.b.slice(), u: r.u });
    if (F.istFlaeche(p)) {
      const m = mitte(p.a, p.b);
      G.push(
        { art: 'l', q: add(m, mul(r.v, -p.q[0] / 200)), u: mul(r.v, -1) },
        { art: 'r', q: add(m, mul(r.v, p.q[0] / 200)), u: r.v }
      );
    }
    if (p.k === 'haengesteg' || (p.k === 'seil' && p.s > 0))
      G.push({ art: 's', q: F.seilPunkt(p, 0.5), u: [0, 0, -1] });
    return G;
  }
  // a handle dragged to the point q: the part as it then is. o.frei: the end goes where one drags it (askew), else along the part's line
  function ziehe(L, i, art, q, o = {}) {
    const p = L.find(e => e.i === i);
    if (!p) return null;
    const r = F.rahmen(p),
      A = ARTEN[p.k],
      andereS = L.filter(e => e !== p),
      // flush with something that lies across, else 5 cm steps
      raste = (basis, u, l) => {
        let best = null;
        for (const e of andereS)
          for (const B of F.kaesten(e)) {
            if (B.zu !== 'k') continue;
            const m = dot(sub(B.c, basis), u),
              h = B.hu * Math.abs(dot(B.u, u)) + B.hv * Math.abs(dot(B.v, u)) + B.hw * Math.abs(dot(B.w, u));
            // (only what is near the end)
            const c = add(basis, mul(u, l)),
              d = sub(B.c, c),
              weg = len(sub(d, mul(u, dot(d, u)))) - Math.max(B.hu, B.hv, B.hw);
            if (weg > 0.4) continue;
            for (const v of [m - h, m + h])
              if (Math.abs(v - l) < 0.05 && (!best || Math.abs(v - l) < Math.abs(best - l))) best = v;
          }
        return best != null ? mm(best) : R5(l);
      };
    if (art === 's') return Object.assign({}, p, { s: mm(klemm(mitte(p.a, p.b)[2] - q[2], r.L * 0.04, r.L * 0.35)) });
    if (art === 'l' || art === 'r') {
      const s = art === 'r' ? 1 : -1,
        u = mul(r.v, s),
        fest = add(mitte(p.a, p.b), mul(u, -p.q[0] / 200)),
        b = klemm(raste(fest, u, dot(sub(q, fest), u)), 0.1, 7),
        d = mul(u, b / 2 - p.q[0] / 200);
      return Object.assign({}, p, {
        q: [Math.round(b * 1000) / 10, p.q[1]],
        a: add(p.a, d).map(mm),
        b: add(p.b, d).map(mm),
      });
    }
    const ende = art === 'b' ? 'b' : 'a',
      fest = ende === 'b' ? p.a : p.b;
    if (o.frei || A.form === 'seil') {
      const c = q.map(R5);
      if (len(sub(c, fest)) < Math.max(0.1, A.lang[0])) return null;
      return Object.assign({}, p, { [ende]: c });
    }
    const u = ende === 'b' ? r.u : mul(r.u, -1),
      l = klemm(raste(fest, u, dot(sub(q, fest), u)), A.lang[0], A.lang[1]);
    return Object.assign({}, p, { [ende]: add(fest, mul(u, l)).map(mm) });
  }
  // ---------------------------------------------------------------- changing what is chosen ----------------------------------------------------------------
  const anders = (L, ids, f) => L.map(p => (ids.has(p.i) ? f(p) : p));
  const schiebe = (L, ids, d) =>
    anders(L, ids, p => Object.assign({}, p, { a: add(p.a, d).map(mm), b: add(p.b, d).map(mm) }));
  const loesche = (L, ids) => L.filter(p => !ids.has(p.i));
  function kopie(L, ids, d = [0.5, 0, 0]) {
    let i = F.frei(L);
    const N = L.filter(p => ids.has(p.i)).map(p =>
      Object.assign({}, p, { i: i++, a: add(p.a, d).map(mm), b: add(p.b, d).map(mm) })
    );
    return { L: L.concat(N), ids: new Set(N.map(p => p.i)) };
  }
  const mitteVon = P => {
    const H = F.huelle(P);
    return [(H[0] + H[1]) / 2, (H[2] + H[3]) / 2, (H[4] + H[5]) / 2];
  };
  function drehe(L, ids, w) {
    const P = L.filter(p => ids.has(p.i));
    if (!P.length) return L;
    const m = mitteVon(P),
      c = Math.cos((w * Math.PI) / 180),
      s = Math.sin((w * Math.PI) / 180),
      dr = q => {
        const x = q[0] - m[0],
          y = q[1] - m[1];
        return [m[0] + x * c - y * s, m[1] + x * s + y * c, q[2]].map(mm);
      };
    return anders(L, ids, p => {
      const n = Object.assign({}, p, { a: dr(p.a), b: dr(p.b) });
      if (Math.abs(F.rahmen(p).u[2]) > 0.9995) n.r = (((((p.r || 0) + w) % 360) + 540) % 360) - 180;
      return n;
    });
  }
  // mirrored copies on the other side of the building's (or a given) middle; achse 'x': left and right change sides
  function spiegele(L, ids, achse = 'x', um) {
    const H = F.huelle(L),
      m = um != null ? um : achse === 'x' ? (H[0] + H[1]) / 2 : (H[2] + H[3]) / 2,
      k = achse === 'x' ? 0 : 1,
      sp = q => q.map((v, i) => mm(i === k ? 2 * m - v : v));
    let i = F.frei(L);
    const N = L.filter(p => ids.has(p.i))
      .map(p => {
        const n = Object.assign({}, p, { i: i++, a: sp(p.a), b: sp(p.b) });
        if (p.r) n.r = -p.r;
        return n;
      })
      // (what lies in the middle already is its own mirror image)
      .filter(
        n =>
          !L.some(
            e =>
              e.k === n.k &&
              ((len(sub(e.a, n.a)) < 0.03 && len(sub(e.b, n.b)) < 0.03) ||
                (len(sub(e.a, n.b)) < 0.03 && len(sub(e.b, n.a)) < 0.03))
          )
      );
    return { L: L.concat(N), ids: new Set(N.map(p => p.i)) };
  }
  // let down (or lifted a little) onto what lies below: the highest thing under its outline within reach
  function ablegen(L, ids, o = {}) {
    const P = L.filter(p => ids.has(p.i));
    if (!P.length) return L;
    const rest = L.filter(p => !ids.has(p.i)),
      reich = o.reich || 0.6;
    let best = null;
    for (const p of P)
      for (const k of F.kaesten(p)) {
        if (k.zu === 'g') continue;
        const b = F.aabb(k),
          m = 0.02;
        const pruefe = z => {
          const d = z - b[4];
          if (d <= 0.25 && d >= -reich && (best == null || d > best)) best = d;
        };
        for (const q of rest)
          for (const kk of F.kaesten(q)) {
            if (kk.zu !== 'k') continue;
            const c = F.aabb(kk);
            if (c[1] < b[0] + m || c[0] > b[1] - m || c[3] < b[2] + m || c[2] > b[3] - m) continue;
            if (c[5] < b[4] + (b[5] - b[4]) * 0.6 + 0.02) pruefe(c[5]);
          }
        pruefe(bod(o, (b[0] + b[1]) / 2, (b[2] + b[3]) / 2));
      }
    return best == null || Math.abs(best) < 0.0005 ? L : schiebe(L, ids, [0, 0, best]);
  }
  // a row: copies of a lying timber beside itself along what it lies on, no gap wider than weit
  function reihe(L, i, weit = 0.6) {
    const p = L.find(e => e.i === i);
    if (!p || !F.istStab(p) || !F.liegt(p)) return null;
    const G = liegende(L),
      me = G.find(e => e.p === p),
      K = F.kontakte(L),
      unter = K.an
        .get(i)
        .filter(e => F.weg(e, i)[2] < -0.5)
        .map(e => G.find(g => g.p.i === F.andere(e, i)))
        .filter(e => e && Math.abs(dot(e.u, me.u)) < 0.3);
    if (!unter.length) return null;
    // the stretch all its bearers share, across this timber
    let s0 = -1e9,
      s1 = 1e9;
    const m = mitte(p.a, p.b);
    for (const e of unter) {
      const t = [dot(sub(e.p.a, m), me.v), dot(sub(e.p.b, m), me.v)];
      s0 = Math.max(s0, Math.min(...t));
      s1 = Math.min(s1, Math.max(...t));
    }
    const b = p.q[0] / 200,
      flach = p.k === 'brett',
      da = G.filter(e => e.p.k === p.k && parallel(e, me) && Math.abs(e.ok - me.ok) < 0.02).map(e =>
        dot(sub(mitte(e.p.a, e.p.b), m), me.v)
      ),
      soll = [];
    if (flach) {
      const st = 2 * b + 0.006;
      for (let s = -Math.floor((-(s0 + b) + 0.02) / st) * st; s <= s1 - b + 0.02; s += st) soll.push(s);
    } else {
      const n = Math.max(1, Math.ceil((s1 - s0 - 2 * b) / weit - 0.02));
      for (let k = 0; k <= n; k++) soll.push(s0 + b + ((s1 - s0 - 2 * b) * k) / n);
      // (this one stays: the others are set out from the ends of the bearers, but not onto one that lies there)
    }
    let id = F.frei(L);
    const N = soll
      .filter(s => !da.some(d => Math.abs(d - s) < (flach ? 2 * b * 0.9 : Math.min(0.25, weit * 0.45))))
      .map(s =>
        Object.assign({}, p, { i: id++, a: add(p.a, mul(me.v, s)).map(mm), b: add(p.b, mul(me.v, s)).map(mm) })
      );
    return N.length ? { L: L.concat(N), ids: new Set(N.map(e => e.i)), n: N.length } : null;
  }
  // a post and the footing that carries nothing else belong together: taken along when one of them is dragged
  function paar(L, ids) {
    const out = new Set(ids),
      unten = p => (p.a[2] < p.b[2] ? p.a : p.b);
    for (const f of L) {
      if (f.k !== 'fundament') continue;
      const P = L.filter(
        p =>
          F.istStab(p) &&
          F.steht(p) &&
          Math.abs(unten(p)[2] - f.b[2]) < 0.03 &&
          Math.hypot(unten(p)[0] - f.b[0], unten(p)[1] - f.b[1]) < 0.2
      );
      if (P.length !== 1) continue;
      if (ids.has(f.i)) out.add(P[0].i);
      if (ids.has(P[0].i)) out.add(f.i);
    }
    return out;
  }
  // the way a dragged set goes: its middles and faces catch those of the others within 6 cm, else steps of 5 cm (o.z: up and down)
  function fangeSchub(L, ids, d, o = {}) {
    if (o.frei) return d.map(mm);
    const marken = p => {
        const b = F.aabb(F.kaesten(p)[0]);
        return [0, 1, 2].map(i => [(b[2 * i] + b[2 * i + 1]) / 2, b[2 * i], b[2 * i + 1]]);
      },
      M = L.filter(p => ids.has(p.i)).map(marken),
      R = L.filter(p => !ids.has(p.i)).map(marken),
      out = d.slice();
    for (const ax of o.z ? [2] : [0, 1]) {
      let best = null;
      for (const m of M)
        for (const r of R) {
          // (only what is near on the other two axes)
          if ([0, 1, 2].some(i => i !== ax && (r[i][1] > m[i][2] + d[i] + 1.2 || r[i][2] < m[i][1] + d[i] - 1.2)))
            continue;
          for (const [e, q] of [
            [m[ax][0], r[ax][0]],
            [m[ax][1], r[ax][2]],
            [m[ax][2], r[ax][1]],
            [m[ax][1], r[ax][1]],
            [m[ax][2], r[ax][2]],
          ]) {
            const x = q - (e + d[ax]);
            if (Math.abs(x) < 0.06 && (best == null || Math.abs(x) < Math.abs(best))) best = x;
          }
        }
      out[ax] = best != null ? d[ax] + best : R5(d[ax]);
    }
    return out.map(mm);
  }
  // does something below carry one of these parts (another part, the ground)?
  function getragen(L, ids, o = {}) {
    const K = F.kontakte(L, { boden: (x, y) => bod(o, x, y) });
    for (const i of ids) {
      if ((K.an.get(i) || []).some(e => !ids.has(F.andere(e, i)) && F.weg(e, i)[2] < -0.5)) return true;
      if (K.boden && K.boden.has && K.boden.has(i)) return true;
    }
    return false;
  }
  // the ground is not level, or the whole thing was moved: footings, stones, heaps go to the ground where they stand, what stands on
  // them grows or shrinks at its foot, stairs and ladders begin on the ground in front of their edge. The decks stay level.
  function gelaende(L, boden) {
    const by = new Map(L.map(p => [p.i, p])),
      K = F.kontakte(L),
      nach = (i, s) => (K.an.get(i) || []).filter(e => F.weg(e, i)[2] * s > 0.5).map(e => by.get(F.andere(e, i))),
      unter = i => nach(i, -1),
      // a footing (a stone) with a timber lying right on it stays at the timber and grows into the ground: a bridge stays level
      traeger = p =>
        (p.k === 'fundament' || p.k === 'stein') &&
        nach(p.i, 1).some(q => (F.istStab(q) && !F.steht(q) && q.k !== 'strebe') || F.istFlaeche(q)),
      dz = new Map(); // id → [how much its lower, its upper end goes]
    // … as high as the highest of these footings needs it
    let heb = null;
    for (const p of L)
      if (traeger(p)) {
        const d = boden(p.b[0], p.b[1]) + 0.06 - p.b[2];
        if (heb == null || d > heb) heb = d;
      }
    // (a hand's breadth higher than it need be is meant so)
    if (heb == null || (heb < 0.004 && heb > -0.15)) heb = 0;
    for (const p of L) {
      if (p.k !== 'fundament') continue;
      const g = boden(p.b[0], p.b[1]),
        t = traeger(p) ? heb : g + 0.06 - p.b[2],
        tief = p.v === 'platte' ? 0.04 : 0.8;
      dz.set(p.i, [Math.max(g - tief, p.b[2] + t - 1.2) - p.a[2], t]);
    }
    // stones, earth and water that touch are one thing and stay level: its lowest course is dug in to where the ground is lowest
    const lose = p => p.k === 'stein' || p.k === 'erde' || p.k === 'wasser',
      war = new Set();
    for (const p0 of L) {
      if (!lose(p0) || war.has(p0.i)) continue;
      const Gr = [p0];
      war.add(p0.i);
      for (let k = 0; k < Gr.length; k++)
        for (const e of K.an.get(Gr[k].i) || []) {
          const q = by.get(F.andere(e, Gr[k].i));
          if (lose(q) && !war.has(q.i)) {
            war.add(q.i);
            Gr.push(q);
          }
        }
      let unten = Gr.filter(p => !unter(p.i).length);
      if (!unten.length) continue; // (on a deck: it goes with that)
      // (water between stones follows them)
      if (unten.some(p => p.k !== 'wasser')) unten = unten.filter(p => p.k !== 'wasser');
      let d = Math.min(
        ...unten.map(p => {
          const g = boden(p.b[0], p.b[1]),
            t = g - p.a[2],
            o = g + 0.01 - p.b[2];
          // (a pond is level with the lawn, a basin stands on it: whichever it is nearer to)
          return p.k === 'wasser' && Math.abs(o) < Math.abs(t) ? o : t;
        })
      );
      if (d > 0 && d < 0.08) d = 0; // let into the lawn a little: so it is meant
      for (const p of Gr) dz.set(p.i, [d, traeger(p) ? heb : d]);
    }
    let n = 0,
      max = 0;
    const hoch = (q, z) => [q[0], q[1], q[2] + z];
    const out = L.map(p => {
      const set = (a, b) => {
        const w = Math.max(Math.abs(a[2] - p.a[2]), Math.abs(b[2] - p.b[2]));
        if (w < 0.004) return p;
        n++;
        max = Math.max(max, w);
        return Object.assign({}, p, { a: a.map(mm), b: b.map(mm) });
      };
      if (dz.has(p.i)) return set(hoch(p.a, dz.get(p.i)[0]), hoch(p.b, dz.get(p.i)[1]));
      if (p.k === 'treppe' || p.k === 'leiter') {
        const d = sub(p.a, p.b),
          u = eins([d[0], d[1], 0]),
          b = hoch(p.b, heb),
          // (one that starts on a deck stays there)
          auf = (K.an.get(p.i) || []).some(
            e =>
              F.weg(e, p.i)[2] < -0.5 &&
              Math.abs(e.c[2] - p.a[2]) < 0.1 &&
              Math.hypot(e.c[0] - p.a[0], e.c[1] - p.a[1]) < 0.5 &&
              !F.istBlock(by.get(F.andere(e, p.i)))
          );
        if (auf) return heb ? set(hoch(p.a, heb), b) : p;
        let a = p.a;
        for (let r = 0; r < 4; r++) {
          const H = b[2] - boden(a[0], a[1]);
          if (H < 0.1) return p;
          a = add(
            b,
            mul(u, p.k === 'treppe' ? Math.max(0.3, Math.max(1, Math.round(H / 0.18)) * 0.26 - 0.02) : H * 0.36)
          );
          a[2] = boden(a[0], a[1]);
        }
        return !heb && Math.abs(a[2] - p.a[2]) < 0.004 ? p : set(a, b);
      }
      // an end that stands on (or is tied to) something that goes up or down goes with it, all else with the bridge
      const ende = q => {
        if (F.istStab(p) || ARTEN[p.k].form === 'seil')
          for (const e of K.an.get(p.i) || []) {
            const u = by.get(F.andere(e, p.i));
            if (!dz.has(u.i) || !F.istBlock(u)) continue;
            if (Math.abs(q[2] - u.b[2]) < 0.08 && Math.hypot(q[0] - u.b[0], q[1] - u.b[1]) < u.q[0] / 150 + 0.1)
              return dz.get(u.i)[1];
          }
        return heb;
      };
      const a = hoch(p.a, ende(p.a)),
        b = hoch(p.b, ende(p.b));
      return len(sub(a, b)) < 0.12 ? p : set(a, b);
    });
    return { L: n ? out : L, n, max };
  }
  return {
    paar,
    fangeSchub,
    getragen,
    gelaende,
    strahl,
    ebene,
    vorschlag,
    ZIEHEN,
    griffe,
    ziehe,
    schiebe,
    drehe,
    spiegele,
    kopie,
    loesche,
    ablegen,
    reihe,
    raender,
    rand,
    koepfe,
    flucht,
    mitteVon,
  };
})();
if (typeof window !== 'undefined') window.GBFREIRAST = GBFREIRAST;
