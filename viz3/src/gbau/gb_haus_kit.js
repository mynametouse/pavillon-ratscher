// ===================== natur-haeuser: shapes that are not boxes (HKIT, pure) =====================
// Falko, 22.12.2026: „… letztendlich alles ist sehr gerade, eckig, kantig, rechtwinklig.“ The kit of gb_bau.js knows boxes, prisms, bars and
// pipes; a bent tin roof, a felt tent, thatch, a mound of turf, a willow rod need more. HKIT.von(K) puts such shapes on top of a building's
// kit K – same phases, same names, same list. A shape of its own is a part of the type 'stein' (gb_gelaende.js: a solid with its own
// triangles) that brings the triangles along: { t: 'stein', …, a: its box, netz: { pos, nor, uv, n } } – gb_3d.js draws the triangles, everything
// that only wants to know where a part is (the booklet, the work plan, the shade on the ground) reads its box as with any stone.
// Frame as in gb_bau.js: x along the front, y the depth (door at +y), z up; metres.
export const HKIT = (() => {
  // what the loose things are (size, small, hanging …): gb_innen.js, which loads later, hands its lookup over
  const DINGE = { finde: () => null };
  const TAU = Math.PI * 2,
    RAD = Math.PI / 180;
  // always the same for a seed: 0 … 1, and −1 … 1
  const rnd = (i, k = 0) => {
      const s = Math.sin(i * 127.1 + k * 311.7 + 17.3) * 43758.5453;
      return s - Math.floor(s);
    },
    zit = (i, k = 0) => rnd(i, k) * 2 - 1;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mal = (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    pkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len = a => Math.hypot(a[0], a[1], a[2]),
    ein = a => {
      const l = len(a) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    },
    lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
    klemm = (v, a, b) => Math.max(a, Math.min(b, v)),
    r2 = v => Math.round(v * 100) / 100,
    r3 = v => Math.round(v * 1000) / 1000;
  // a stretch [a, b] in boards about q wide, no two alike: [[p, q, i] …], fuge: the joint between them
  function bretter(a, b, q = 0.14, fuge = 0.002, k = 0, streu = 0.16) {
    const n = Math.max(1, Math.round((b - a) / q)),
      W = Array.from({ length: n }, (_, i) => 1 + zit(i + 1, k + 3) * streu),
      s = W.reduce((p, c) => p + c, 0),
      out = [];
    let x = a;
    W.forEach((w, i) => {
      const e = i === n - 1 ? b : x + (w / s) * (b - a);
      out.push([x + fuge / 2, e - fuge / 2, i]);
      x = e;
    });
    return out;
  }
  // what is left of [a, b] beside the gaps L [[p, q] …]
  function frei(a, b, L) {
    const out = [];
    let x = a;
    for (const [p, q] of L.slice().sort((m, n) => m[0] - n[0])) {
      if (p > x + 1e-6) out.push([x, Math.min(p, b)]);
      x = Math.max(x, q);
    }
    if (b > x + 1e-6) out.push([x, b]);
    return out;
  }
  // evenly spread places from a to b, no step longer than max (both ends included)
  const stellen = (a, b, max) => {
    const n = Math.max(1, Math.ceil((b - a) / max - 1e-6));
    return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
  };
  // the triangles of a shape, collected in the building's frame
  function sammler() {
    const P = [],
      N = [],
      U = [];
    const S = {
      P,
      N,
      U,
      tri(a, b, c, na, nb, nc, ua, ub, uc) {
        P.push(a, b, c);
        N.push(na, nb, nc);
        U.push(ua, ub, uc);
      },
      // corners counter-clockwise seen from outside; one normal, or one for each corner
      eck4(a, b, c, d, n, ua, ub, uc, ud) {
        const [na, nb, nc, nd] = Array.isArray(n[0]) ? n : [n, n, n, n];
        S.tri(a, b, c, na, nb, nc, ua, ub, uc);
        S.tri(a, c, d, na, nc, nd, ua, uc, ud);
      },
    };
    return S;
  }
  // K: the kit of gb_bau.js (ctx). Everything here carries the phase and the name set there (K.phase, K.teil).
  function von(K) {
    // a part with the tags the kit would give it now: a box is put in and taken out again
    function marke(p) {
      const n = K.P.length;
      K.box(p.m, 0, 1, 0, 1, 0, 1);
      const q = K.P[n];
      p.ph = q.ph;
      if (q.bt) p.bt = q.bt;
      if (q.bg) p.bg = q.bg;
      K.P[n] = p;
      return p;
    }
    // triangles (sammler) → a part; mat: material key, x: more fields of the part
    function koerper(mat, S, x = {}) {
      const n = S.P.length;
      if (!n) return null;
      const pos = new Float32Array(n * 3),
        nor = new Float32Array(n * 3),
        uv = new Float32Array(n * 2),
        a = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
      for (let i = 0; i < n; i++) {
        const p = S.P[i],
          q = S.N[i],
          u = S.U[i] || [p[0] + p[1], p[2]];
        pos[i * 3] = p[0];
        pos[i * 3 + 1] = p[2];
        pos[i * 3 + 2] = -p[1];
        nor[i * 3] = q[0];
        nor[i * 3 + 1] = q[2];
        nor[i * 3 + 2] = -q[1];
        uv[i * 2] = u[0];
        uv[i * 2 + 1] = u[1];
        for (let k = 0; k < 3; k++) {
          a[k * 2] = Math.min(a[k * 2], p[k]);
          a[k * 2 + 1] = Math.max(a[k * 2 + 1], p[k]);
        }
      }
      const b = a.map(r3);
      return marke(
        Object.assign(
          {
            t: 'stein',
            m: mat,
            ax: 'z',
            P: [
              [b[0], b[2]],
              [b[1], b[2]],
              [b[1], b[3]],
              [b[0], b[3]],
            ],
            a0: b[4],
            a1: b[5],
            w: 0,
            r: 0.004,
            k: 1,
            a: b,
            netz: { pos, nor, uv, n: n / 3 },
          },
          x
        )
      );
    }
    // triangles that are numbers in a row already (gb_haus_deko.js): Z = { n, pos, nor, uv } in three's frame, room to spare at the end
    function roh(mat, Z) {
      if (!Z.n) return null;
      const pos = Z.pos.slice(0, Z.n * 3),
        a = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
      for (let i = 0; i < pos.length; i += 3) {
        const x = pos[i],
          y = -pos[i + 2],
          z = pos[i + 1];
        if (x < a[0]) a[0] = x;
        if (x > a[1]) a[1] = x;
        if (y < a[2]) a[2] = y;
        if (y > a[3]) a[3] = y;
        if (z < a[4]) a[4] = z;
        if (z > a[5]) a[5] = z;
      }
      const b = a.map(r3);
      return marke({
        t: 'stein',
        m: mat,
        ax: 'z',
        P: [
          [b[0], b[2]],
          [b[1], b[2]],
          [b[1], b[3]],
          [b[0], b[3]],
        ],
        a0: b[4],
        a1: b[5],
        w: 0,
        r: 0.004,
        k: 1,
        a: b,
        netz: { pos, nor: Z.nor.slice(0, Z.n * 3), uv: Z.uv.slice(0, Z.n * 2), n: Z.n / 3 },
      });
    }
    // a surface f(u, v) → [x, y, z], u and v 0 … 1, in nu × nv fields; outside is where ∂u × ∂v points (um: the other side).
    // dick: that thick, inwards; ring: closed in u; uv(s, t, i, j): texture coordinates from the lengths in metres; offen: no rims
    function flaeche(mat, f, nu, nv, o = {}) {
      const G = [];
      for (let i = 0; i <= nu; i++) {
        const L = [];
        for (let j = 0; j <= nv; j++) L.push(f(i / nu, j / nv, i, j));
        G.push(L);
      }
      const I = i => (o.ring ? ((i % nu) + nu) % nu : klemm(i, 0, nu)),
        at = (i, j) => G[I(i)][klemm(j, 0, nv)],
        sg = o.um ? -1 : 1,
        N = G.map((L, i) =>
          L.map((_, j) => {
            let n = kreuz(sub(at(i + 1, j), at(i - 1, j)), sub(at(i, j + 1), at(i, j - 1)));
            // (a point where the surface closes – the top of a dome: the mean of the fields round it)
            if (len(n) < 1e-9)
              n = kreuz(
                sub(at(i + 1, j ? j - 1 : 1), at(i - 1, j ? j - 1 : 1)),
                sub(at(i, j ? j : 1), at(i, j ? j - 1 : 0))
              );
            return mal(ein(n), sg);
          })
        ),
        mi = Math.floor(nu / 2),
        mj = Math.floor(nv / 2),
        su = [0],
        sv = [0];
      // lengths along the middle lines
      for (let i = 1; i <= nu; i++) su.push(su[i - 1] + len(sub(G[i][mj], G[i - 1][mj])));
      for (let j = 1; j <= nv; j++) sv.push(sv[j - 1] + len(sub(G[mi][j], G[mi][j - 1])));
      const UV = (i, j) => (o.uv ? o.uv(su[i], sv[j], i, j, G[i][j]) : [su[i], sv[j]]),
        S = o.S || sammler(),
        weg = o.weg || (() => false), // fields left out: an opening
        feld = (A, B, C, D, n, s) => {
          // s > 0: as ∂u × ∂v
          const [a, b, c, d] = [A, B, C, D],
            u = [a, b, c, d].map(q => UV(q[0], q[1])),
            p = [a, b, c, d].map(q => n(q[0], q[1]));
          if (s > 0)
            S.eck4(
              p[0][0],
              p[1][0],
              p[2][0],
              p[3][0],
              p.map(q => q[1]),
              ...u
            );
          else S.eck4(p[3][0], p[2][0], p[1][0], p[0][0], [p[3][1], p[2][1], p[1][1], p[0][1]], u[3], u[2], u[1], u[0]);
        },
        aus = (i, j) => [G[i][j], N[i][j]],
        d = o.dick || 0,
        ein_ = (i, j) => [add(G[i][j], mal(N[i][j], -d)), mal(N[i][j], -1)];
      for (let i = 0; i < nu; i++)
        for (let j = 0; j < nv; j++) {
          if (weg(i, j, nu, nv)) continue;
          const q = [
            [i, j],
            [i + 1, j],
            [i + 1, j + 1],
            [i, j + 1],
          ];
          feld(...q, aus, sg);
          if (d) feld(...q, ein_, -sg);
        }
      if (d && !o.offen) {
        // the rims between the two skins
        const rand = (a, b, n) => {
          const A = G[a[0]][a[1]],
            B = G[b[0]][b[1]],
            A2 = add(A, mal(N[a[0]][a[1]], -d)),
            B2 = add(B, mal(N[b[0]][b[1]], -d)),
            l = len(sub(B, A));
          const v = kreuz(sub(B, A), sub(A2, A));
          if (pkt(v, n) > 0) S.eck4(A, B, B2, A2, n, [0, 0], [l, 0], [l, d], [0, d]);
          else S.eck4(A, A2, B2, B, n, [0, 0], [0, d], [l, d], [l, 0]);
        };
        const hier = (i, j) => i >= 0 && j >= 0 && i < nu && j < nv && !weg(i, j, nu, nv);
        for (let i = 0; i < nu; i++)
          for (let j = 0; j < nv; j++) {
            if (!hier(i, j)) continue;
            const ii = o.ring ? (i + nu - 1) % nu : i - 1,
              ij = o.ring ? (i + 1) % nu : i + 1;
            if (!hier(ii, j)) rand([i, j], [i, j + 1], ein(sub(G[i][j], G[i + 1][j])));
            if (!hier(ij, j)) rand([i + 1, j], [i + 1, j + 1], ein(sub(G[i + 1][j], G[i][j])));
            if (!hier(i, j - 1)) rand([i, j], [i + 1, j], ein(sub(G[i][j], G[i][j + 1])));
            if (!hier(i, j + 1)) rand([i, j + 1], [i + 1, j + 1], ein(sub(G[i][j + 1], G[i][j])));
          }
      }
      return o.S ? S : koerper(mat, S, Object.assign(d ? {} : { duenn: true }, o.x));
    }
    // turned round an upright axis through c: the profile [[radius, z] …] from the bottom up (outside is away from the axis);
    // glatt: rounded, else every stretch of the profile flat; a0, a1: only a piece of the round (degrees from +x, counter-clockwise)
    function dreh(mat, c, profil, o = {}) {
      const S = o.S || sammler(),
        seg = o.seg || 24,
        voll = o.a0 == null,
        A0 = voll ? 0 : o.a0 * RAD,
        A1 = voll ? TAU : o.a1 * RAD,
        n = profil.length,
        // normals in the plane of the profile, per stretch
        E = [];
      let s = 0;
      const sl = [0];
      for (let i = 0; i + 1 < n; i++) {
        const dr = profil[i + 1][0] - profil[i][0],
          dz = profil[i + 1][1] - profil[i][1],
          l = Math.hypot(dr, dz) || 1;
        E.push([dz / l, -dr / l]);
        sl.push((s += l));
      }
      const nor = (i, k) => {
          // corner i seen from stretch k
          if (!o.glatt) return E[k];
          const a = E[Math.max(0, i - 1)],
            b = E[Math.min(E.length - 1, i)];
          if (a[0] * b[0] + a[1] * b[1] < 0.5) return E[k]; // a sharp edge stays sharp
          const q = [a[0] + b[0], a[1] + b[1]],
            l = Math.hypot(q[0], q[1]) || 1;
          return [q[0] / l, q[1] / l];
        },
        rm = Math.max(...profil.map(q => q[0]));
      for (let k = 0; k < seg; k++) {
        const a = A0 + ((A1 - A0) * k) / seg,
          b = A0 + ((A1 - A0) * (k + 1)) / seg,
          ca = Math.cos(a),
          sa = Math.sin(a),
          cb = Math.cos(b),
          sb = Math.sin(b),
          P = (q, co, si) => [c[0] + q[0] * co, c[1] + q[0] * si, (c[2] || 0) + q[1]],
          M = (q, co, si) => [q[0] * co, q[0] * si, q[1]];
        for (let i = 0; i + 1 < n; i++) {
          const p = profil[i],
            q = profil[i + 1],
            np = nor(i, i),
            nq = nor(i + 1, i),
            U = (w, j) => [((w - A0) * rm) / (o.uk || 1), sl[j]];
          // at a tip one triangle does it
          if (p[0] < 0.0015) {
            S.tri(
              P(p, ca, sa),
              P(q, cb, sb),
              P(q, ca, sa),
              M(np, ca, sa),
              M(nq, cb, sb),
              M(nq, ca, sa),
              U(a, i),
              U(b, i + 1),
              U(a, i + 1)
            );
            continue;
          }
          if (q[0] < 0.0015) {
            S.tri(
              P(p, ca, sa),
              P(p, cb, sb),
              P(q, cb, sb),
              M(np, ca, sa),
              M(np, cb, sb),
              M(nq, cb, sb),
              U(a, i),
              U(b, i),
              U(b, i + 1)
            );
            continue;
          }
          S.eck4(
            P(p, ca, sa),
            P(p, cb, sb),
            P(q, cb, sb),
            P(q, ca, sa),
            [M(np, ca, sa), M(np, cb, sb), M(nq, cb, sb), M(nq, ca, sa)],
            U(a, i),
            U(b, i),
            U(b, i + 1),
            U(a, i + 1)
          );
        }
      }
      return o.S ? S : koerper(mat, S, o.x);
    }
    // a flat disc looking up (or down), its picture in metres
    function scheibe(mat, c, r, o = {}) {
      const S = o.S || sammler(),
        seg = o.seg || 28,
        s = o.unten ? -1 : 1;
      for (let k = 0; k < seg; k++) {
        const a = (TAU * k) / seg,
          b = (TAU * (k + 1)) / seg,
          A = [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2]],
          B = [c[0] + Math.cos(b) * r, c[1] + Math.sin(b) * r, c[2]],
          C = c.slice(0, 3),
          n = [0, 0, s],
          u = q => [q[0], q[1]];
        if (s > 0) S.tri(C, A, B, n, n, n, u(C), u(A), u(B));
        else S.tri(C, B, A, n, n, n, u(C), u(B), u(A));
      }
      return o.S ? S : koerper(mat, S, o.x);
    }
    // a bar of rectangular cross-section along a curve: Q its points, q: [width, height], hoch: where its height points – a vector or
    // f(i) → vector; zu: a closed ring. Bent rafters, arched boards, hoops, wheel rims, hand rails
    function leiste(mat, Q, q, hoch, o = {}) {
      const S = o.S || sammler(),
        n = Q.length,
        zu = !!o.zu,
        at = i => Q[zu ? ((i % n) + n) % n : klemm(i, 0, n - 1)],
        R = [];
      let l = 0;
      for (let i = 0; i < n + (zu ? 1 : 0); i++) {
        const t = ein(sub(at(i + 1), at(i - 1))),
          h0 = typeof hoch === 'function' ? hoch(zu ? i % n : i) : hoch,
          s = ein(kreuz(t, h0)),
          h = kreuz(s, t),
          b = (o.breit ? o.breit(i / Math.max(1, n - 1)) : 1) * q[0],
          c = at(i);
        if (i) l += len(sub(at(i), at(i - 1)));
        R.push({
          t,
          s,
          h,
          l,
          e: [-1, 1].flatMap(a => [-1, 1].map(d => add(c, add(mal(s, (a * b) / 2), mal(h, (d * q[1]) / 2))))),
        });
      }
      // corners e: 0 (−s −h), 1 (−s +h), 2 (+s −h), 3 (+s +h)
      for (let i = 0; i + 1 < R.length; i++) {
        const A = R[i],
          B = R[i + 1],
          W = (a, b, nA, nB, w) =>
            S.eck4(A.e[a], A.e[b], B.e[b], B.e[a], [nA, nA, nB, nB], [0, A.l], [w, A.l], [w, B.l], [0, B.l]),
          m = v => mal(v, -1);
        W(1, 3, A.h, B.h, q[0]);
        W(2, 0, m(A.h), m(B.h), q[0]);
        W(3, 2, A.s, B.s, q[1]);
        W(0, 1, m(A.s), m(B.s), q[1]);
      }
      if (!zu) {
        const A = R[0].e,
          B = R[R.length - 1].e,
          e = [
            [0, 0],
            [0, q[1]],
            [q[0], 0],
            [q[0], q[1]],
          ];
        S.eck4(A[2], A[3], A[1], A[0], mal(R[0].t, -1), e[2], e[3], e[1], e[0]);
        S.eck4(B[0], B[1], B[3], B[2], R[R.length - 1].t, e[0], e[1], e[3], e[2]);
      }
      return o.S ? S : koerper(mat, S, o.x);
    }
    // a round rod, rope or pipe along a curve: r its radius, or f(t) → radius
    function schlauch(mat, Q, r, o = {}) {
      const S = o.S || sammler(),
        n = Q.length,
        seg = o.seg || 7,
        zu = !!o.zu,
        at = i => Q[zu ? ((i % n) + n) % n : klemm(i, 0, n - 1)],
        F = typeof r === 'function' ? r : () => r;
      let s = null,
        l = 0;
      const R = [];
      for (let i = 0; i < n + (zu ? 1 : 0); i++) {
        const t = ein(sub(at(i + 1), at(i - 1)));
        // the frame carried along without twisting
        if (!s) s = ein(kreuz(t, Math.abs(t[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]));
        s = ein(sub(s, mal(t, pkt(s, t))));
        const h = kreuz(s, t),
          rr = F(i / Math.max(1, n - 1));
        if (i) l += len(sub(at(i), at(i - 1)));
        R.push({
          l,
          t,
          c: at(i),
          k: Array.from({ length: seg + 1 }, (_, k) => {
            const a = (TAU * k) / seg,
              d = add(mal(s, Math.cos(a)), mal(h, Math.sin(a)));
            return [add(at(i), mal(d, rr)), d];
          }),
          rr,
        });
      }
      for (let i = 0; i + 1 < R.length; i++)
        for (let k = 0; k < seg; k++) {
          const A = R[i],
            B = R[i + 1],
            u = j => (j / seg) * TAU * A.rr;
          S.eck4(
            A.k[k][0],
            B.k[k][0],
            B.k[k + 1][0],
            A.k[k + 1][0],
            [A.k[k][1], B.k[k][1], B.k[k + 1][1], A.k[k + 1][1]],
            [u(k), A.l],
            [u(k), B.l],
            [u(k + 1), B.l],
            [u(k + 1), A.l]
          );
        }
      if (!zu && !o.offen)
        for (const [E, sg] of [
          [R[0], -1],
          [R[R.length - 1], 1],
        ])
          for (let k = 0; k < seg; k++) {
            const m = mal(E.t, sg),
              a = E.k[k][0],
              b = E.k[k + 1][0];
            if (sg < 0) S.tri(E.c, a, b, m, m, m, [0, 0], [E.rr, 0], [0, E.rr]);
            else S.tri(E.c, b, a, m, m, m, [0, 0], [0, E.rr], [E.rr, 0]);
          }
      return o.S ? S : koerper(mat, S, o.x);
    }
    // a flat piece cut from a board: its outline P [[u, v] …] (convex or star-shaped about its middle), where it lies: o the point of
    // (0, 0), eu and ev the directions of u and v, dick along eu × ev (from 0 to dick); uvd: turn of the picture (true: grain along u)
    function tafel(mat, P, wo, dick, o = {}) {
      const S = o.S || sammler(),
        n = ein(kreuz(wo.eu, wo.ev)),
        Z = (q, d) => add(add(add(wo.o, mal(wo.eu, q[0])), mal(wo.ev, q[1])), mal(n, d)),
        L = P.slice();
      let fl = 0;
      L.forEach((a, i) => {
        const b = L[(i + 1) % L.length];
        fl += a[0] * b[1] - b[0] * a[1];
      });
      if (fl < 0) L.reverse();
      const mi = o.mitte || [L.reduce((s, q) => s + q[0], 0) / L.length, L.reduce((s, q) => s + q[1], 0) / L.length],
        U = q => (o.uvd ? [q[1], q[0]] : [q[0], q[1]]),
        m = mal(n, -1);
      let l = 0;
      L.forEach((a, i) => {
        const b = L[(i + 1) % L.length],
          e = [b[0] - a[0], b[1] - a[1]],
          el = Math.hypot(e[0], e[1]) || 1,
          s = ein(add(mal(wo.eu, e[1] / el), mal(wo.ev, -e[0] / el)));
        S.tri(Z(mi, dick), Z(a, dick), Z(b, dick), n, n, n, U(mi), U(a), U(b));
        S.tri(Z(mi, 0), Z(b, 0), Z(a, 0), m, m, m, U(mi), U(b), U(a));
        S.eck4(Z(a, 0), Z(b, 0), Z(b, dick), Z(a, dick), s, [0, l], [0, l + el], [dick, l + el], [dick, l]);
        l += el;
      });
      return o.S ? S : koerper(mat, S, o.x);
    }
    // shingles over a slope, course over course: P(u, t, dz) → a point of the roof (u 0 … 1 along the eaves, t 0 … 1 up to the ridge, dz above it), n courses
    function schindeln(mat, P, n, o = {}) {
      const S = sammler(),
        nu = o.nu || 12;
      for (let k = 0; k < n; k++)
        flaeche(
          null,
          (u, v) =>
            P(
              u,
              (k + v * 1.12) / n - (k ? 0 : 0.012),
              0.004 + (1 - v) * (o.raus || 0.03) + 0.003 * Math.sin(u * 60 + k * 2.3)
            ),
          nu,
          1,
          { um: o.um, dick: o.dick || 0.013, S, uv: (s, t) => [s + k * 0.37, t + k * 0.21] }
        );
      return koerper(mat, S);
    }
    // a flat wall from x0 to x1 and z0 to z1 with a round hole { x, z, r } in it: P(x, z) → the point, n: where it looks
    function lochwand(mat, x0, x1, z0, z1, q, P, n, o = {}) {
      const S = o.S || sammler(),
        T = (a, b, c) => {
          const u = v => [v[0], v[1]];
          if (pkt(kreuz(sub(P(...b), P(...a)), sub(P(...c), P(...a))), n) >= 0)
            S.tri(P(...a), P(...b), P(...c), n, n, n, u(a), u(b), u(c));
          else S.tri(P(...a), P(...c), P(...b), n, n, n, u(a), u(c), u(b));
        };
      if (!q) {
        T([x0, z0], [x1, z0], [x1, z1]);
        T([x0, z0], [x1, z1], [x0, z1]);
      } else {
        const W = Array.from({ length: 36 }, (_, i) => (i / 36) * TAU);
        for (const [x, z] of [
          [x1, z1],
          [x0, z1],
          [x0, z0],
          [x1, z0],
        ])
          W.push((Math.atan2(z - q.z, x - q.x) + TAU) % TAU);
        W.sort((a, b) => a - b);
        const st = t => {
          const c = Math.cos(t),
            s = Math.sin(t),
            e = Math.min(
              c > 1e-6 ? (x1 - q.x) / c : c < -1e-6 ? (x0 - q.x) / c : 1e9,
              s > 1e-6 ? (z1 - q.z) / s : s < -1e-6 ? (z0 - q.z) / s : 1e9
            );
          return [
            [q.x + c * q.r, q.z + s * q.r],
            [q.x + c * e, q.z + s * e],
          ];
        };
        W.forEach((t, i) => {
          const [a, b] = st(t),
            [c, d] = st(i + 1 < W.length ? W[i + 1] : W[0] + TAU);
          T(a, b, d);
          T(a, d, c);
        });
      }
      return o.S ? S : koerper(mat, S, { duenn: true });
    }
    // a bar at any slant (the kit's own, with its tags); q: [width, height], x: { n, rund }
    const stab = (mat, a, b, q, x = {}) =>
      marke(Object.assign({ t: 'stab', m: mat, von: a.map(r3), bis: b.map(r3), q: Array.isArray(q) ? q : [q, q] }, x));
    // a round pole between two points (sides: 6 is enough for a rod)
    const stange = (mat, a, b, r, seiten = 8, x = {}) =>
      stab(mat, a, b, [r * 2, r * 2], Object.assign({ rund: seiten }, x));
    // a wall standing in a ring: colliders of about `l` length round the circle, open where luecken [[a0, a1] …] (degrees) are
    function ring(c, r, dick, z0, z1, luecken = [], l = 0.55) {
      for (const [a0, a1] of frei(-180, 180, luecken)) {
        const n = Math.max(1, Math.round(((a1 - a0) * RAD * r) / l));
        for (let i = 0; i < n; i++) {
          const w0 = a0 + ((a1 - a0) * i) / n,
            w1 = a0 + ((a1 - a0) * (i + 1)) / n,
            w = ((w0 + w1) / 2) * RAD,
            hb = Math.tan(((w1 - w0) / 2) * RAD) * r + 0.01;
          schraeg(c[0] + Math.cos(w) * r, c[1] + Math.sin(w) * r, w / RAD + 90, hb, dick / 2, z0, z1);
        }
      }
    }
    // a collider standing askew: its middle, turned by w degrees, half its length and half its thickness
    function schraeg(x, y, w, hl, hd, z0, z1) {
      K.C.push([r3(-hl), r3(hl), r3(-hd), r3(hd), r3(z0), r3(z1), { x: r3(x), y: r3(y), w: r2(w) }]);
    }
    // a round floor to walk on, in strips
    function rundboden(c, r, z, n = 9) {
      for (let i = 0; i < n; i++) {
        const y0 = -r + (2 * r * i) / n,
          y1 = y0 + (2 * r) / n,
          h = Math.sqrt(Math.max(0, r * r - Math.max(y0 * y0, y1 * y1) * 0.92));
        if (h > 0.1) K.walk(c[0] - h, c[0] + h, c[1] + y0, c[1] + y1, z);
      }
    }
    // a small iron stove on legs with a glass door, its pipe through the roof: x, y its middle, z the floor, zd the roof's skin there,
    // auf: where its door looks ([0, 1]: to the front). → { flue: [x, y, z of the mouth], r: its box }
    function ofen(x, y, z, zd, auf = [0, 1], o = {}) {
      const b = o.b || 0.42,
        t = o.t || 0.36,
        h = o.h || 0.62,
        quer = Math.abs(auf[0]) > 0.5,
        hx = (quer ? t : b) / 2,
        hy = (quer ? b : t) / 2,
        zo = z + 0.03,
        s = quer ? auf[0] : auf[1],
        vorn = (m, a0, a1, d0, d1, z0, z1) => {
          // a box on the stove's face: a along it, d out of it
          const p = s * ((quer ? hx : hy) + Math.min(d0, d1)),
            q = s * ((quer ? hx : hy) + Math.max(d0, d1)),
            lo = Math.min(p, q),
            hi = Math.max(p, q);
          if (quer) K.box(m, x + lo, x + hi, y + a0, y + a1, z0, z1, null, { cast: false });
          else K.box(m, x + a0, x + a1, y + lo, y + hi, z0, z1, null, { cast: false });
        };
      K.teil('Ofenplatte');
      const vor = 0.42;
      if (quer)
        K.box(
          'platte',
          x - hx - 0.12 - (s < 0 ? vor : 0),
          x + hx + 0.12 + (s > 0 ? vor : 0),
          y - hy - 0.2,
          y + hy + 0.2,
          z,
          zo,
          'x',
          { cast: false }
        );
      else
        K.box(
          'platte',
          x - hx - 0.2,
          x + hx + 0.2,
          y - hy - 0.12 - (s < 0 ? vor : 0),
          y + hy + 0.12 + (s > 0 ? vor : 0),
          z,
          zo,
          'x',
          { cast: false }
        );
      K.teil('Ofen');
      for (const i of [-1, 1])
        for (const j of [-1, 1])
          K.pipe('ofen', 'z', [x + i * (hx - 0.05), y + j * (hy - 0.05), zo + 0.07], 0.14, 0.014, {
            r2: 0.022,
            seg: 6,
          });
      K.box('ofen', x - hx, x + hx, y - hy, y + hy, zo + 0.14, zo + h, 'z');
      K.box('ofen', x - hx - 0.025, x + hx + 0.025, y - hy - 0.025, y + hy + 0.025, zo + h, zo + h + 0.03, 'x');
      K.box('ofen', x - hx - 0.015, x + hx + 0.015, y - hy - 0.015, y + hy + 0.015, zo + 0.12, zo + 0.145, 'x');
      // the door: a frame, the glass with the glow behind it, its handle; the ash box under it
      vorn('ofen', -b * 0.38, b * 0.38, 0, 0.018, zo + 0.26, zo + h - 0.06);
      vorn('glut', -b * 0.28, b * 0.28, 0.018, 0.022, zo + 0.31, zo + h - 0.11);
      vorn('stahl', b * 0.31, b * 0.35, 0.018, 0.05, zo + 0.36, zo + 0.46);
      vorn('ofen', -b * 0.3, b * 0.3, 0, 0.012, zo + 0.165, zo + 0.235);
      vorn('stahl', -0.03, 0.03, 0.012, 0.03, zo + 0.19, zo + 0.205);
      K.teil('Ofenrohr');
      const rx = x,
        ry = y - (quer ? 0 : s * (hy - 0.1)),
        zm = zd + (o.ueber || 0.55),
        r = o.r || 0.06;
      const rohrX = quer ? x - s * (hx - 0.1) : rx;
      K.pipe('ofen', 'z', [rohrX, ry, (zo + h + 0.03 + zm) / 2], zm - zo - h - 0.03, r, { seg: 14 });
      for (const zz of [zo + h + 0.06, zo + h + 0.66])
        K.pipe('ofen', 'z', [rohrX, ry, zz], 0.035, r + 0.008, { seg: 14, cap: true });
      // the collar at the ceiling, the flashing on the roof, the hood against rain on three straps
      if (o.rosette !== false)
        K.pipe('stahl', 'z', [rohrX, ry, o.zi || zd - 0.16], 0.012, r + 0.07, { seg: 18, cap: true });
      dreh(
        'zink',
        [rohrX, ry, zd - 0.05],
        [
          [r + 0.13, 0],
          [r + 0.035, 0.09],
          [r + 0.012, 0.17],
        ],
        { seg: 18, glatt: true }
      );
      for (let k = 0; k < 3; k++) {
        const a = (TAU * k) / 3 + 0.4;
        stab(
          'stahl',
          [rohrX + Math.cos(a) * r, ry + Math.sin(a) * r, zm - 0.03],
          [rohrX + Math.cos(a) * r, ry + Math.sin(a) * r, zm + 0.09],
          [0.012, 0.004],
          { n: [Math.cos(a), Math.sin(a), 0] }
        );
      }
      dreh(
        'ofen',
        [rohrX, ry, zm + 0.07],
        [
          [0.0, 0],
          [r + 0.075, 0],
          [r + 0.07, 0.012],
          [0.012, 0.075],
          [0.001, 0.08],
        ],
        { seg: 16 }
      );
      K.col(x - hx, x + hx, y - hy, y + hy, z, z + 1.9);
      return { flue: [rohrX, ry, zm + 0.04], r: [x - hx, x + hx, y - hy, y + hy], x, y, auf };
    }
    return {
      K,
      lochwand,
      schindeln,
      roh,
      marke,
      koerper,
      flaeche,
      dreh,
      scheibe,
      leiste,
      schlauch,
      tafel,
      stab,
      stange,
      ring,
      schraeg,
      rundboden,
      ofen,
      sammler,
    };
  }
  // a smooth curve through points (Catmull–Rom), about q between its points
  function kurve(P, q = 0.12, zu = false) {
    const n = P.length,
      at = i => P[zu ? ((i % n) + n) % n : klemm(i, 0, n - 1)],
      out = [];
    for (let i = 0; i < n - (zu ? 0 : 1); i++) {
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)],
        m = Math.max(1, Math.ceil(Math.hypot(...b.map((v, k) => c[k] - v)) / q));
      for (let j = 0; j < m; j++) {
        const t = j / m,
          t2 = t * t,
          t3 = t2 * t;
        out.push(
          b.map(
            (v, k) =>
              0.5 *
              (2 * v +
                (c[k] - a[k]) * t +
                (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * t2 +
                (3 * v - a[k] - 3 * c[k] + d[k]) * t3)
          )
        );
      }
    }
    if (!zu) out.push(P[n - 1].slice());
    return out;
  }
  // the room for the loose furniture (gb_innen.js reads it): the inner rectangle hw × hd, the floor zf, the height zh above it …
  const raum = (T0, o, x) =>
    Object.assign(
      {
        kind: null,
        typ: T0.id,
        w: o.w,
        d: o.d,
        hw: o.w / 2,
        hd: o.d / 2,
        zf: 0,
        zh: 2,
        dach: null,
        tuer: null,
        fenster: [],
        ver: 0,
        veranda: null,
        ofen: null,
        baenke: null,
        regal: [],
        fest: [],
        eingebaut: [],
      },
      x
    );
  // what the loose furniture blocks for the walker, and what GBBAU.build hands back as `innen`: liste – the set of the type at this size, or
  // the user's own (o.moebel); ding(id) → { mass, klein, decke, flach } from the things' data
  function einrichten(K, o, R, satz, ding) {
    const eigen = Array.isArray(o.moebel),
      liste = (eigen ? o.moebel : o.innen === 'leer' ? [] : satz).filter(e => !!ding(e.d));
    for (const e of liste) {
      const d = ding(e.d);
      if (d.klein || d.decke || d.flach || d.mass[1] < 0.12 || (e.z || 0) > 0.9) continue;
      const a = e.az * RAD,
        s = Math.abs(Math.sin(a)),
        c = Math.abs(Math.cos(a)),
        hx = (d.mass[0] / 2) * s + (d.mass[2] / 2) * c,
        hy = (d.mass[0] / 2) * c + (d.mass[2] / 2) * s;
      K.col(e.x - hx, e.x + hx, e.y - hy, e.y + hy, R.zf, R.zf + d.mass[1]);
    }
    return { raum: R, liste, eigen, satz: eigen ? 'eigen' : o.innen === 'leer' ? 'leer' : 'eigen' };
  }
  return {
    DINGE,
    TAU,
    RAD,
    rnd,
    zit,
    add,
    sub,
    mal,
    pkt,
    kreuz,
    len,
    ein,
    lerp,
    klemm,
    r2,
    r3,
    bretter,
    frei,
    stellen,
    sammler,
    kurve,
    von,
    raum,
    einrichten,
  };
})();
