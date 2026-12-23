// ===================== natur-linien 3: where hedges, fences and walls meet – each other or a building (GBSTOSS, pure but for its last part) =====================
// A thing is built from its own options and knows nothing of its neighbours. Where the end of a line comes close to another line or to a building's wall, both are
// told here, in an option of the line that nobody chooses (o.stoss): the one stays as it is, the other's way is cut back or led on until it touches – and two fences share one
// post. Whoever is more solid stays: a building before a wall, a wall before a hedge, a hedge before a fence; of two alike the one that was there first, and always the one
// whose middle is met.
//   o.stoss = { a?, e?, m? }   a, e: the line's beginning and end { s?: metres cut off, q?: [x, y] led on to here (its own frame), ohne?: no post of its own there, stumpf?: the
//                           hedge goes on into another one – no rounded end, n?: [x, y] its left there, where it is cut askew along a wall, k: whom it meets }; m: [metres] posts it has to have, because another fence begins there
//   GBSTOSS.finde(items, { opts, haeuser, merk? })   → Map id → o.stoss (only of lines that meet something)      haeuser: [[[x, y] …] …] outlines in site metres
//   GBSTOSS.wand(q, tol, haeuser)             the place on a building's wall near q: { p, ende: 'wand', w } or null (gg/gg_zeichnen.js: an end takes hold of it)
//   GBSTOSS.haeuser(items, built)             the outlines that count now: today's buildings and fence, the planned buildings, straight fences and hedges
//   GBSTOSS.setze(items, built)               writes o.stoss of every line → true when one changed (gbau/gb_modus.js, before things are built)
import { GBFORM } from './gb_form.js';
import { GBKAT } from './gb_katalog.js';
import { GBLINIE } from './gb_linie.js';
import { GBREGELN } from './gb_regeln.js';
export const GBSTOSS = (() => {
  const NAH = 0.45, // an end so close to another line's side means it
    WAND = 0.6, // … or to a building's wall
    RANG = { 'zaun-frei': 0, 'hecke-frei': 1, 'mauer-frei': 2 },
    // a fence's last post, as gb_linie.js and gb_linie_zaeune.js set it: how far beside the line (along its left), half its breadth, square (1) or round,
    // how far its rails reach beyond its middle (else 5 cm), how far to its left what is fixed to it stands out (else 3 cm)
    /* prettier-ignore */
    POST = {
      kastanie: [-0.075, 0.052], zaun: [-0.062, 0.048], weidenzaun: [0, 0.024], haselzaun: [0, 0.03], spaltzaun: [0, 0.062, 1], astzaun: [-0.07, 0.072, 0, 0.05, 0.13], lattenzaun: [-0.057, 0.046, 1],
      koppelzaun: [-0.05, 0.08, 0, 0.05, 0.1], jaegerzaun: [-0.06, 0.047], sichtschutz: [-0.05, 0.046, 1], maschendraht: [0, 0.021, 0, 0.01],
    },
    r3 = v => Math.round(v * 1000) / 1000,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    abst = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  // the nearest place on an open or closed chain of points → { p, d, s: metres along it }
  function fuss(L, q, zu) {
    let best = { p: L[0], d: 1e9, s: 0 },
      s = 0;
    const n = L.length;
    for (let i = 0; i + 1 < n + (zu ? 1 : 0); i++) {
      const a = L[i],
        b = L[(i + 1) % n],
        f = GBFORM.fuss(q, a, b);
      if (f.d < best.d) best = { p: f.p, d: f.d, s: s + abst(a, f.p) };
      s += abst(a, b);
    }
    return best;
  }
  const drin = (P, q) => GBFORM.drin(P, q[0], q[1]);
  // a line as it lies on the site
  function lies(it, opts) {
    const o = opts(it.typ, it.o);
    if (!o || !o.f) return null;
    const W = GBLINIE.linie(o.f, 0.1),
      L = GBFORM.welt({ x: it.x, y: it.y, az: it.az }, W.L).map(p => [p[0], p[1]]),
      n = L.length;
    if (n < 2 || W.G < 0.5) return null;
    const weg = (a, b) => {
        const d = abst(a, b) || 1;
        return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
      },
      // half its breadth: a wall's at half its height, a hedge's to its skin
      hb = it.typ === 'zaun-frei' ? 0.05 : it.typ === 'mauer-frei' ? GBLINIE.halb(o) : o.f.b / 2,
      tor = Number.isFinite(o.tor) && W.G > 2.2 ? [o.tor - (o.torw + 0.1) / 2, o.tor + (o.torw + 0.1) / 2] : null;
    const D = { it, o, L, G: W.G, hb, rang: RANG[it.typ], tor, po: POST[o.zaun] || POST.zaun };
    D.K = GBFORM.kasten(L);
    // its two ends: the place, the direction out of it
    D.E = {
      a: { p: L[0], t: weg(L[Math.min(3, n - 1)], L[0]) },
      e: { p: L[n - 1], t: weg(L[Math.max(0, n - 4)], L[n - 1]) },
    };
    return D;
  }
  // the outline of a line, `ein` metres inside its skin (a hedge, a wall; below 0: outside) all round, its ends led on by vor = [at the beginning, at the end]
  function umriss(D, ein, vor = [0, 0]) {
    const key = [ein, ...vor].map(r3).join(),
      U = D.U || (D.U = new Map());
    if (U.has(key)) return U.get(key);
    const L = D.L.slice(),
      mehr = (k, v) => {
        // (longer: a point more; shorter: points taken off)
        const E = D.E[k],
          q = [E.p[0] + E.t[0] * v, E.p[1] + E.t[1] * v];
        if (k === 'e') L.reverse();
        if (v < 0) while (L.length > 2 && abst(L[0], E.p) < -v + 0.01) L.shift();
        L.unshift(q);
        if (k === 'e') L.reverse();
      };
    if (Math.abs(vor[0] - ein) > 0.001) mehr('a', vor[0] - ein);
    if (Math.abs(vor[1] - ein) > 0.001) mehr('e', vor[1] - ein);
    const P = GBFORM.band(L, Math.max(0.02, 2 * (D.hb - ein)), { kappe: 0 }).P;
    U.set(key, P);
    return P;
  }
  // the side of an outline an end stands at: v along it, u into it (units)
  function kante(P, q) {
    let b = 1e9,
      r = null,
      F = 0;
    P.forEach((p, i) => {
      const e = P[(i + 1) % P.length],
        f = GBFORM.fuss(q, p, e),
        l = abst(p, e);
      F += p[0] * e[1] - e[0] * p[1];
      if (l > 0.01 && f.d < b) {
        b = f.d;
        r = [(e[0] - p[0]) / l, (e[1] - p[1]) / l];
      }
    });
    const w = F > 0 ? 1 : -1;
    return { v: r, u: [-r[1] * w, r[0] * w] };
  }
  // the way's own direction at an end (from its beginning to its end) and its left
  const richt = (D, k) => {
    const t = D.E[k].t,
      w = k === 'a' ? [-t[0], -t[1]] : t;
    return { w, n: [-w[1], w[0]] };
  };
  // how far before a wall a fence's line has to end so that post and rails just touch it
  function postVor(D, k, u) {
    const { w, n } = richt(D, k),
      [vz, po, eck, vor = 0.05, links = 0.03] = D.po,
      tu = Math.abs(w[0] * u[0] + w[1] * u[1]),
      nu = n[0] * u[0] + n[1] * u[1];
    return (
      Math.max(vz * nu + (eck ? po * (tu + Math.abs(nu)) : po), vor * tu + Math.max(links * nu, -0.03 * nu)) + 0.012
    );
  }
  // where an end stands after z = { s?, q? }
  const danach = (D, k, z) => z.q || beiS(k === 'e' ? D.L.slice().reverse() : D.L, z.s || 0);
  // a thick line that meets a side at an angle is cut along that side: the left of its way there, as long as its breadth asks for
  function schraeg(D, k, v) {
    const { n } = richt(D, k),
      c = v[0] * n[0] + v[1] * n[1];
    return Math.abs(c) < 0.5 || Math.abs(c) > 0.998 ? null : [v[0] / c, v[1] / c];
  }
  // how an end is cut back or led on until it stands at an outline P: { s } or { q }
  function anUmriss(D, k, P, hoechstens = 3) {
    const L = k === 'e' ? D.L.slice().reverse() : D.L,
      E = L[0],
      t = D.E[k].t,
      weit = Math.min(hoechstens, D.G - 0.6);
    if (drin(P, E)) {
      // back along the way until it is outside
      let s = 0;
      for (let i = 0; i + 1 < L.length && s < weit; i++) {
        const l = abst(L[i], L[i + 1]),
          n = Math.max(1, Math.ceil(l / 0.01));
        for (let j = 1; j <= n; j++) {
          const f = j / n;
          if (!drin(P, [L[i][0] + (L[i + 1][0] - L[i][0]) * f, L[i][1] + (L[i + 1][1] - L[i][1]) * f]))
            return { s: r3(s + l * f) };
        }
        s += l;
      }
      return null;
    }
    // on: straight ahead if that meets it soon, else to the nearest place
    const F = fuss(P, E, true);
    if (F.d < 0.012) return {};
    for (let s = 0.01; s < F.d * 1.7 + 0.05; s += 0.01) {
      const q = [E[0] + t[0] * s, E[1] + t[1] * s];
      if (drin(P, q)) return { q };
    }
    return bis(D, k, F.p);
  }
  // an end means what it touches, or what it runs towards – not what it runs along
  function meint(E, p, d) {
    if (d < 0.13) return true;
    const v = [p[0] - E.p[0], p[1] - E.p[1]];
    return (v[0] * E.t[0] + v[1] * E.t[1]) / (Math.hypot(...v) || 1) > 0.42;
  }
  // … a fence before a hedge or drawn over an old one, a hedge along a wall: its way there and the other's side point the same way (less than 17° between them)
  const laengs = (t, v) => Math.abs(t[0] * v[0] + t[1] * v[1]) > 0.955;
  function neben(D, k, Q, f) {
    let i = 0,
      s = 0;
    while (i + 2 < Q.L.length && s + abst(Q.L[i], Q.L[i + 1]) < f.s) s += abst(Q.L[i], Q.L[++i]);
    const a = Q.L[i],
      b = Q.L[i + 1],
      l = abst(a, b) || 1,
      v = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
      E = D.E[k];
    return laengs(E.t, v) && Math.abs((E.p[0] - f.p[0]) * v[1] - (E.p[1] - f.p[1]) * v[0]) > Math.max(0.15, Q.hb * 0.7);
  }
  // half the breadth of an outline (a building metres, a fence of today centimetres): no end is cut back by more than it takes to get through
  function halbBreit(P) {
    let A = 0,
      U = 0;
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length];
      A += (p[0] * q[1] - q[0] * p[1]) / 2;
      U += abst(p, q);
    });
    return U ? Math.abs(A) / U : 0;
  }
  const durch = h => clamp(4 * h + 0.25, 0.35, 3);
  function finde(items, x) {
    const opts = x.opts || GBKAT.opts,
      H = x.haeuser || [],
      A = items
        .filter(it => it.typ in RANG)
        .map(it => {
          // (x.merk: the lines as they lay last time – most of a plan did not change)
          const m = x.merk && x.merk.get(it.id),
            k =
              x.merk &&
              [it.typ, it.x, it.y, it.az, JSON.stringify(it.o, (n, v) => (n === 'stoss' ? undefined : v))].join('|');
          if (m && m.k === k) return m.D && Object.assign(m.D, { it });
          const D = lies(it, opts);
          if (x.merk) x.merk.set(it.id, { k, D });
          return D;
        })
        .filter(Boolean),
      out = new Map(),
      an = (D, k, v) => {
        const Z = out.get(D.it.id) || {};
        Z[k] = Object.assign(Z[k] || {}, v);
        out.set(D.it.id, Z);
      };
    // ---- who meets whom ----
    const T = [];
    A.forEach((D, i) => {
      for (const k of ['a', 'e']) {
        const E = D.E[k].p;
        let best = null;
        for (const P of H) {
          const f = fuss(P, E, true),
            d = drin(P, E) ? 0 : f.d;
          if (d >= WAND || !meint(D.E[k], f.p, d) || (best && d >= best.d)) continue;
          // (along a wall, or along a fence of today: not meant)
          if ((d > 0 || halbBreit(P) < 0.2) && laengs(D.E[k].t, kante(P, E).v)) continue;
          best = { P, d };
        }
        if (!best)
          A.forEach((Q, j) => {
            if (j === i) return;
            const r = NAH + Q.hb;
            if (E[0] < Q.K[0] - r || E[0] > Q.K[1] + r || E[1] < Q.K[2] - r || E[1] > Q.K[3] + r) return;
            const f = fuss(Q.L, E, false),
              d = Math.max(0, f.d - Q.hb),
              // near the other's end it means the end
              je = f.s < Math.max(0.3, Q.hb) ? 'a' : f.s > Q.G - Math.max(0.3, Q.hb) ? 'e' : null;
            if (
              d >= NAH ||
              neben(D, k, Q, f) ||
              !(meint(D.E[k], je ? Q.E[je].p : f.p, d) || (je && meint(Q.E[je], D.E[k].p, d)))
            )
              return;
            if (!best || d < best.d - 1e-6 || (d < best.d + 0.02 && je && !best.je))
              best = { Q, j, d, s: f.s, p: f.p, je };
          });
        if (best) T.push({ D, i, k, ...best });
      }
    });
    // ---- lengths that lines gain at a corner: the one that stays runs on until it covers the other's breadth ----
    const vor = new Map(), // D → [at a, at e]
      weicht = t => !!t.P || !t.je || t.D.rang < t.Q.rang || (t.D.rang === t.Q.rang && t.i > t.j),
      gerade = t => {
        const a = t.D.E[t.k].t,
          b = t.Q.E[t.je].t;
        return a[0] * b[0] + a[1] * b[1] < -0.8;
      };
    for (const t of T) {
      if (!t.Q || !t.je || !weicht(t) || t.D.rang !== t.Q.rang || t.D.rang === 0 || gerade(t)) continue;
      const v = vor.get(t.Q) || [0, 0],
        w = Math.max(0, t.D.hb - (t.D.rang === 1 ? 0.06 : 0));
      v[t.je === 'a' ? 0 : 1] = Math.max(v[t.je === 'a' ? 0 : 1], w);
      vor.set(t.Q, v);
    }
    for (const [D, v] of vor)
      ['a', 'e'].forEach((k, i) => {
        if (v[i]) an(D, k, { q: [D.E[k].p[0] + D.E[k].t[0] * v[i], D.E[k].p[1] + D.E[k].t[1] * v[i]], k: 'ecke' });
      });
    // ---- the others give way ----
    for (const t of T) {
      const { D, k } = t,
        zaun = D.rang === 0;
      if (t.P) {
        // at a building's wall: the last post stands at it, the leaves almost touch it, the stones do
        const w = durch(halbBreit(t.P)),
          z0 = anUmriss(D, k, aussen(t.P, 0.03), w);
        if (!z0) continue;
        const { u, v } = kante(t.P, danach(D, k, z0)),
          // (shrubs that grow as they like are planted half a metre from a house: their twigs reach that far)
          vor = zaun
            ? postVor(D, k, u)
            : D.rang === 1
              ? D.o.hecke === 'wild'
                ? 0.5
                : 0.11
              : D.o.mauer === 'friesen'
                ? 0.075
                : 0.044,
          z = anUmriss(D, k, aussen(t.P, vor), w),
          n = zaun ? null : schraeg(D, k, v);
        // (a hedge grows up to the wall in its whole breadth: no rounded end)
        if (z) an(D, k, { ...z, ...(n ? { n } : {}), ...(D.rang === 1 ? { stumpf: true } : {}), k: 'haus' });
        continue;
      }
      const Q = t.Q,
        v = vor.get(Q) || [0, 0];
      if (!weicht(t)) {
        // the other one comes to it; two hedges in one line grow into each other
        if (D.rang === 1 && Q.rang === 1 && gerade(t)) an(D, k, { stumpf: true, k: 'hecke' });
        continue;
      }
      if (zaun && Q.rang === 0) {
        // two fences: one post
        let s = t.s,
          p = t.je ? Q.E[t.je].p : t.p;
        if (!t.je) {
          // at the other's gate its nearer post, never in the middle of the way through
          if (Q.tor && s > Q.tor[0] - 0.3 && s < Q.tor[1] + 0.3) {
            s = Math.abs(s - Q.tor[0]) < Math.abs(s - Q.tor[1]) ? Q.tor[0] : Q.tor[1];
            p = beiS(Q.L, clamp(s, 0, Q.G));
          } else {
            const Z = out.get(Q.it.id) || {};
            Z.m = [...(Z.m || []).filter(m => Math.abs(m - s) > 0.2), r3(s)].sort((a, b) => a - b);
            out.set(Q.it.id, Z);
          }
        }
        an(D, k, { ...bis(D, k, p), ohne: true, k: 'zaun' });
      } else if (D.rang === 1 && Q.rang === 1 && t.je && gerade(t)) {
        const e = Q.E[t.je];
        an(D, k, { ...bis(D, k, [e.p[0] - e.t[0] * 0.14, e.p[1] - e.t[1] * 0.14]), stumpf: true, k: 'hecke' });
      } else if (D.rang === 2 && Q.rang === 2 && t.je && gerade(t)) an(D, k, { ...bis(D, k, Q.E[t.je].p), k: 'mauer' });
      else {
        // into the leaves of a hedge, up to the stones of a wall, up to the boards of a fence
        const w = durch(Q.hb),
          z0 = anUmriss(D, k, umriss(Q, -0.03, v), w);
        if (!z0) continue;
        const K = kante(umriss(Q, 0, v), danach(D, k, z0)),
          ein =
            Q.rang === 1
              ? zaun
                ? 0.1
                : 0.12
              : Q.rang === 2
                ? zaun
                  ? -postVor(D, k, K.u)
                  : D.rang === 1
                    ? -0.03
                    : 0.01
                : D.rang === 1
                  ? 0
                  : -0.02,
          z = anUmriss(D, k, umriss(Q, ein, v), w),
          n = zaun ? null : schraeg(D, k, K.v);
        if (z)
          an(D, k, {
            ...z,
            ...(n ? { n } : {}),
            ...(D.rang === 1 && Q.rang === 2 ? { stumpf: true } : {}),
            k: ['zaun', 'hecke', 'mauer'][Q.rang],
          });
      }
    }
    // ---- into each line's own frame ----
    for (const D of A) {
      const Z = out.get(D.it.id);
      if (!Z) continue;
      for (const k of ['a', 'e'])
        if (Z[k]) {
          const I = { x: D.it.x, y: D.it.y, az: D.it.az };
          if (Z[k].q) Z[k].q = GBFORM.eigen(I, [Z[k].q])[0].slice(0, 2).map(r3);
          if (Z[k].n) Z[k].n = GBFORM.eigen({ x: 0, y: 0, az: D.it.az }, [Z[k].n])[0].slice(0, 2).map(r3);
        }
    }
    return out;
  }
  const beiS = (L, s) => {
    for (let i = 0; i + 1 < L.length; i++) {
      const l = abst(L[i], L[i + 1]);
      if (s <= l || i + 2 === L.length)
        return [L[i][0] + ((L[i + 1][0] - L[i][0]) * s) / (l || 1), L[i][1] + ((L[i + 1][1] - L[i][1]) * s) / (l || 1)];
      s -= l;
    }
    return L[0];
  };
  // an end that shall stand exactly at p: a little shorter or longer; where p lies beside the way, the last piece bends gently towards it
  function bis(D, k, p) {
    const { p: E, t } = D.E[k],
      v = [p[0] - E[0], p[1] - E[1]],
      vorn = v[0] * t[0] + v[1] * t[1],
      quer = Math.abs(v[0] * t[1] - v[1] * t[0]);
    if (Math.hypot(...v) < 0.025) return {};
    if (quer < 0.03) return vorn > 0 ? { q: p } : { s: r3(Math.min(-vorn, D.G - 0.4)) };
    return { s: r3(Math.min(Math.max(0, -vorn) + clamp(quer * 3, 0.25, 1.2), D.G * 0.45)), q: p };
  }
  // an outline `m` metres further out (a convex one: a building)
  function aussen(P, m) {
    const n = P.length;
    let F = 0;
    for (let i = 0; i < n; i++) F += P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1];
    const r = F > 0 ? 1 : -1,
      N = P.map((p, i) => {
        const q = P[(i + 1) % n],
          d = abst(p, q) || 1;
        return [(r * (q[1] - p[1])) / d, (-r * (q[0] - p[0])) / d];
      });
    return P.map((p, i) => {
      const a = N[(i + n - 1) % n],
        b = N[i],
        c = 1 + a[0] * b[0] + a[1] * b[1];
      if (c < 0.2) return [p[0] + b[0] * m, p[1] + b[1] * m];
      return [p[0] + ((a[0] + b[0]) * m) / c, p[1] + ((a[1] + b[1]) * m) / c];
    });
  }
  function wand(q, tol, H) {
    let best = null;
    for (const P of H || []) {
      const f = fuss(P, q, true),
        d = drin(P, q) ? Math.min(f.d, tol * 0.9) : f.d;
      if (d < tol && f.d < 1 && (!best || d < best.w)) best = { p: f.p, ende: 'wand', id: 0, w: d };
    }
    return best;
  }
  // ---------------- in the page ----------------
  function haeuser(items, built) {
    const out = [],
      W = typeof window === 'undefined' ? {} : window;
    try {
      // (GPLAN.site() knows what a draft moved or took away; the big pavilion stands nowhere: it is only an idea)
      const S = W.GPLAN && W.GPLAN.site ? W.GPLAN.site() : null;
      for (const b of (S && S.buildings) || []) if (b.key !== 'pavillon' && b.foot) out.push(b.foot);
      // the wire fence of today (garden/fences.js): a new one ends beside its posts
      for (const f of W.FENCES || [])
        if (f.pts && f.pts.length > 1)
          out.push(
            GBFORM.band(
              f.pts.map(p => [p[0], p[1]]),
              0.05,
              { kappe: 0 }
            ).P
          );
    } catch (e) {
      console.warn('GBSTOSS', e);
    }
    for (const it of items) {
      const T = GBKAT.typ(it.typ);
      if (!T || T.frei || !(T.kind === 'haus' || T.gruppe === 'Hecken und Zäune')) continue;
      const B = built(it);
      if (!B || !B.foot || !B.foot.hx) continue;
      const r = GBREGELN.wallRect(B);
      if (T.gruppe === 'Hecken und Zäune') {
        // a straight fence is as thick as its posts, a straight hedge as its leaves
        const m = (r[2] + r[3]) / 2,
          h = (r[3] - r[2]) / 2 > 0.2 ? (r[3] - r[2]) / 2 - 0.1 : 0.03;
        out.push(GBREGELN.corners(it, [r[0], r[1], m - h, m + h]));
      } else out.push(GBREGELN.corners(it, r));
    }
    return out;
  }
  const gleich = (a, b) => JSON.stringify(a || null) === JSON.stringify(b || null);
  const MERK = new Map();
  function setze(items, built) {
    if (!items.some(it => it.typ in RANG)) return false;
    let neu = false;
    for (const id of [...MERK.keys()]) if (!items.some(it => it.id === id)) MERK.delete(id);
    const M = finde(items, { haeuser: haeuser(items, built), merk: MERK });
    for (const it of items) {
      if (!(it.typ in RANG)) continue;
      const v = M.get(it.id);
      if (gleich(it.o.stoss, v)) continue;
      it.o = Object.assign({}, it.o);
      if (v) it.o.stoss = v;
      else delete it.o.stoss;
      neu = true;
    }
    return neu;
  }
  return { finde, wand, haeuser, setze, aussen };
})();
if (typeof window !== 'undefined') window.GBSTOSS = GBSTOSS;
