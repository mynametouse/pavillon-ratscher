// ===================== v25-roboter 1: shapes for the garden's helpers (ROBFORM, pure) =====================
// A mower's hood is no box: domes with a soft outline, tyres with cleats, swept profiles, clippings that stick where the blade throws them, stonecrop on
// a small roof. They join the shapes of the water devices (vs/vs_wasser_form.js: a part { t: 'stein', vsw: { art, … } }), so plan, booklet and 3D
// garden know them already. All in one material of our own ('rob', pflege/rob_bild_rein.js): fields of a picture with dirt, seams and wear, and the plain
// colours of the water devices as small cells of it – so a whole device is one mesh, and what moves one more each.
//   const R = ROBFORM.kit(K, name)     name: what it moves with ('' stands still): its material keys become 'vsb:<name>:…'
//   R.kuppel({ c, a, b, n, z0, top: [[y, z] …], p, q, feld, … })   a hood: outline |x/a|ⁿ + |y/b|ⁿ = 1, its crown along y, falling off to the rim
//   R.zug(f, weg, profil, x)           a profile [[side, up] …] swept along points          R.scheibe({ c, r, ax, feld })   a round face with a picture
//   R.stollen({ … }) cleats of a tyre · R.schnipsel({ … }) grass that sticks · R.sedum({ … }) stonecrop · R.tafel({ c, w, h, n, auf, feld }) a label
//   R.stelle = { x, y, z, w }          everything after it is turned by w degrees and moved there (null: as it is)
//   R.F                                the kit of the water devices (kasten, dreh, rohr, ring …), moved along the same way
import { VSWFORM } from '../vs/vs_wasser_form.js';
export const ROBFORM = (() => {
  const { ART, H } = VSWFORM,
    { tri, plus, minus, punkt, kreuz, eins, quer } = H,
    { sin, cos, abs, sign, pow, PI, hypot, min, max, floor, sqrt } = Math,
    TAU = 2 * PI;
  // the fields of our own picture: [x, y, w, h] in px of N × N from the top left (painted by pflege/rob_bild_rein.js)
  const N = 1024,
    FELD = {
      haube: [0, 0, 384, 384],
      apfel: [384, 0, 192, 128],
      apfel2: [576, 0, 192, 128],
      platte: [768, 0, 256, 256],
      sedum: [0, 384, 320, 320],
      gehaeuse: [768, 256, 256, 192],
      nabe: [320, 384, 160, 160],
      deckel: [480, 384, 224, 224],
      zelle: [320, 544, 160, 160],
      erde: [0, 704, 256, 256],
      nass: [256, 704, 256, 256],
      warn: [704, 448, 96, 96],
      stop: [800, 448, 96, 96],
      anzeige: [896, 448, 128, 64],
      typ: [896, 512, 128, 48],
      stand: [480, 608, 160, 88],
      uhr: [640, 608, 64, 92],
      kreise: [704, 560, 320, 64],
      alu: [704, 624, 128, 128],
      holz: [512, 704, 192, 256],
      netz: [832, 624, 192, 128],
      stoff: [704, 752, 320, 208],
      farben: [0, 960, 1024, 64],
    };
  // plain colours: those of the water devices and a few of our own, 16 px each in the lowest strip: name → [colour, roughness, metal]
  const FARBEN = Object.assign({}, VSWFORM.FARBE, {
      hellgrau: [0xb4b8b4, 0.5, 0.05],
      dunkel: [0x34352f, 0.62, 0.02],
      schlauch: [0x3f6d8f, 0.35, 0],
      samen: [0x8a6a42, 0.8, 0],
      saat: [0xd9c9a0, 0.8, 0],
      lack: [0x7a9a52, 0.42, 0.05],
      seil: [0xc9c2ae, 0.95, 0],
      gurt: [0x26282b, 0.75, 0],
      stroh: [0xcdb277, 1, 0],
      ei: [0xe6d3b8, 0.55, 0],
      kamm: [0xb5392c, 0.7, 0],
      stiel: [0x5a4028, 0.9, 0],
    }),
    FKEY = Object.keys(FARBEN),
    zelle = f => [(max(0, FKEY.indexOf(f)) * 16 + 8) / N, 1 - 992 / N];
  // a point of a field, s, t in 0 … 1 from its left and lower edge
  const uvIn = (feld, s, t) => {
    const [x, y, w, h] = FELD[feld] || FELD.gehaeuse,
      e = 0.75;
    return [(x + e + (w - 2 * e) * min(1, max(0, s))) / N, 1 - (y + h - e - (h - 2 * e) * min(1, max(0, t))) / N];
  };
  // the same number for the same place, 0 … 1
  const wurf = (...v) => {
    let h = 2166136261;
    for (const x of v) h = Math.imul(h ^ (Math.round(x * 997) | 0), 16777619);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  // a triangle whose front looks where its normals do
  const drei = (B, a, b, c, na, nb, nc, ua, ub, uc) => {
    const g = kreuz(minus(b, a), minus(c, a));
    if (punkt(g, na) + punkt(g, nb) + punkt(g, nc) >= 0) tri(B, a, b, c, na, nb, nc, [ua, ub, uc]);
    else tri(B, a, c, b, na, nc, nb, [ua, uc, ub]);
  };
  const vier = (B, a, b, c, d, na, nb, nc, nd, ua, ub, uc, ud) => {
    drei(B, a, b, c, na, nb, nc, ua, ub, uc);
    drei(B, a, c, d, na, nc, nd, ua, uc, ud);
  };
  const flach = (B, P, n, u) => {
    for (let i = 1; i + 1 < P.length; i++) drei(B, P[0], P[i], P[i + 1], n, n, n, u, u, u);
  };
  // a smooth line through [[s, v] …]
  const kurve = (L, s) => {
    if (s <= L[0][0]) return L[0][1];
    for (let i = 1; i < L.length; i++)
      if (s <= L[i][0]) {
        const [a, va] = L[i - 1],
          [b, vb] = L[i],
          m = k => {
            const o = L[max(0, k - 1)],
              q = L[min(L.length - 1, k + 1)];
            return (q[1] - o[1]) / max(1e-6, q[0] - o[0]);
          },
          t = (s - a) / (b - a),
          h = b - a;
        return (
          va * (2 * t * t * t - 3 * t * t + 1) +
          m(i - 1) * h * (t * t * t - 2 * t * t + t) +
          vb * (-2 * t * t * t + 3 * t * t) +
          m(i) * h * (t * t * t - t * t)
        );
      }
    return L[L.length - 1][1];
  };
  const hoch = (v, e) => sign(v) * pow(abs(v), e);

  // ---------------- a hood ----------------
  // v: c [x, y], a, b half width and half length, n its outline (2 round … 5 nearly a box), z0 its rim, top [[y, z] …] the crown along it, p, q how it
  // falls off (2 a ball … 6 a flat top with steep sides), feld or f, mantel: its picture runs round it instead of over it; innen: how far the rim is turned in; ein: [s0, s1] only this part of the way out
  function kuppelPunkt(v, s, w) {
    const f = (s * PI) / 2,
      r = pow(max(0, sin(f)), 2 / v.p),
      h = pow(max(0, cos(f)), 2 / v.q),
      ox = v.a * hoch(cos(w), 2 / v.n),
      oy = v.b * hoch(sin(w), 2 / v.n),
      y = r * oy,
      zt = kurve(v.top, y);
    return [v.c[0] + r * ox * (v.taille ? kurve(v.taille, y) : 1), v.c[1] + y, v.z0 + (zt - v.z0) * h];
  }
  ART.kuppel = (B, v) => {
    const K = v.ringe || 12,
      M = v.seg || 40,
      s0 = v.ein ? v.ein[0] : 0,
      s1 = v.ein ? v.ein[1] : 1,
      e = 2e-3,
      G = [],
      z = v.f ? zelle(v.f) : null;
    // (more points where the outline bends)
    const wk = k => {
      const q = (k / M) * 4,
        i = floor(q),
        t = q - i;
      return ((i + 0.5 + (t < 0.5 ? -0.5 * pow(1 - 2 * t, 1.35) : 0.5 * pow(2 * t - 1, 1.35))) * PI) / 2;
    };
    for (let i = 0; i <= K; i++) {
      const s = s0 + ((s1 - s0) * i) / K,
        R = [];
      for (let k = 0; k <= M; k++) {
        const w = wk(k),
          P = kuppelPunkt(v, s, w);
        let n;
        if (s < 1e-6) n = [0, 0, 1];
        else {
          const a = minus(kuppelPunkt(v, min(1, s + e), w), kuppelPunkt(v, max(0, s - e), w)),
            b = minus(kuppelPunkt(v, s, w + e), kuppelPunkt(v, s, w - e));
          n = eins(kreuz(a, b));
          if (s > 0.995) n = eins([n[0], n[1], max(0, n[2])]);
          if (n[2] < -0.02 || punkt(n, [P[0] - v.c[0], P[1] - v.c[1], 0.1]) < 0) n = n.map(q => -q);
        }
        const m = v.mantel; // [how often round it, m from its rim to the top of the picture]
        R.push([
          P,
          n,
          z ||
            (m
              ? uvIn(v.feld, abs((((k / M) * m[0] * 2 + 1) % 2) - 1), (P[2] - v.z0) / m[1])
              : uvIn(v.feld, 0.5 + 0.495 * s * cos(w), 0.5 + 0.495 * s * sin(w))),
        ]);
      }
      G.push(R);
    }
    for (let i = 0; i < K; i++)
      for (let k = 0; k < M; k++) {
        const a = G[i][k],
          b = G[i][k + 1],
          c = G[i + 1][k + 1],
          d = G[i + 1][k];
        vier(B, a[0], b[0], c[0], d[0], a[1], b[1], c[1], d[1], a[2], b[2], c[2], d[2]);
      }
    // the rim turned in: one sees that the hood is a shell
    const rein = v.innen === undefined ? 0.012 : v.innen;
    if (rein > 0 && s1 > 0.99)
      for (let k = 0; k < M; k++) {
        const a = G[K][k],
          b = G[K][k + 1],
          i = q => [
            v.c[0] + (q[0][0] - v.c[0]) * (1 - rein / v.a),
            v.c[1] + (q[0][1] - v.c[1]) * (1 - rein / v.b),
            q[0][2] + 0.002,
          ],
          u = [0, 0, -1];
        vier(B, a[0], b[0], i(b), i(a), u, u, u, u, a[2], b[2], b[2], a[2]);
      }
  };
  // the flat bottom (or lid) of such an outline
  ART.boden = (B, v) => {
    const M = v.seg || 32,
      n = [0, 0, v.auf ? 1 : -1],
      at = k => {
        const w = (k / M) * TAU;
        return [
          [v.c[0] + v.a * hoch(cos(w), 2 / v.n), v.c[1] + v.b * hoch(sin(w), 2 / v.n), v.z0],
          v.feld ? uvIn(v.feld, 0.5 + 0.495 * cos(w), 0.5 + 0.495 * sin(w)) : zelle(v.f),
        ];
      },
      m = [[v.c[0], v.c[1], v.z0], v.feld ? uvIn(v.feld, 0.5, 0.5) : zelle(v.f)];
    for (let k = 0; k < M; k++) {
      const a = at(k),
        b = at(k + 1);
      drei(B, m[0], a[0], b[0], n, n, n, m[1], a[1], b[1]);
    }
  };

  // ---------------- a profile along a way ----------------
  // v: p the points, q the profile [[side, up] …] closed, auf what is up, biege the radius of its corners, zu both ends closed, gross: [from, to] the profile
  // grows; feld with lang: the picture runs along it once every so many metres (there and back), ab: where in it it begins (0 … 2)
  ART.zug = (B, v) => {
    let L = v.biege === 0 ? v.p : VSWFORM.weg(v.p, v.biege || 0.02);
    // (longer than its picture: a point at every end of it, so that it can run back)
    const ab = v.ab || 0;
    if (v.lang) {
      const M = [L[0]];
      let w = ab * v.lang;
      for (let i = 1; i < L.length; i++) {
        const a = L[i - 1],
          l = hypot(...minus(L[i], a));
        for (let k = floor(w / v.lang + 1e-6) + 1; k * v.lang < w + l - 1e-3; k++)
          M.push(plus(a, minus(L[i], a), (k * v.lang - w) / l));
        M.push(L[i]);
        w += l;
      }
      L = M;
    }
    const Q = v.q,
      m = Q.length,
      u0 = v.f ? zelle(v.f) : null,
      auf = v.auf || [0, 0, 1],
      T = L.map((p, i) => eins(minus(L[min(L.length - 1, i + 1)], L[max(0, i - 1)])));
    let fl = 0;
    for (let i = 0; i < m; i++) fl += Q[i][0] * Q[(i + 1) % m][1] - Q[(i + 1) % m][0] * Q[i][1];
    const dir = fl > 0 ? 1 : -1,
      kn = Q.map((q, i) => {
        const w = Q[(i + 1) % m],
          l = hypot(w[0] - q[0], w[1] - q[1]) || 1;
        return [(dir * (w[1] - q[1])) / l, (-dir * (w[0] - q[0])) / l];
      }),
      // the normal at the corner i as seen from its edge k: soft corners share it
      en = (i, k) => {
        const a = kn[(i + m - 1) % m],
          b = kn[i % m];
        if (a[0] * b[0] + a[1] * b[1] < 0.72) return kn[k];
        const l = hypot(a[0] + b[0], a[1] + b[1]);
        return [(a[0] + b[0]) / l, (a[1] + b[1]) / l];
      };
    let weg = 0;
    const R = L.map((p, i) => {
      if (i) weg += hypot(...minus(p, L[i - 1]));
      const x = kreuz(T[i], auf),
        s = hypot(...x) < 1e-4 ? quer(T[i])[0] : eins(x),
        g = v.gross ? v.gross[0] + ((v.gross[1] - v.gross[0]) * i) / (L.length - 1) : 1;
      return { p, s, o: kreuz(s, T[i]), g, weg };
    });
    const ort = (r, q) => plus(plus(r.p, r.s, q[0] * r.g), r.o, q[1] * r.g),
      nor = (r, n) =>
        eins(
          plus(
            r.s.map(x => x * n[0]),
            r.o,
            n[1]
          )
        ),
      um = [0];
    for (let i = 0; i < m; i++) um.push(um[i] + hypot(Q[(i + 1) % m][0] - Q[i][0], Q[(i + 1) % m][1] - Q[i][1]));
    const uv = (r, i) =>
      u0 ||
      uvIn(
        v.feld,
        v.lang ? 1 - abs(((r.weg / v.lang + ab) % 2) - 1) : r.weg / max(weg, 1e-6),
        ab > 1 ? 1 - um[i] / um[m] : um[i] / um[m]
      );
    for (let i = 0; i + 1 < R.length; i++)
      for (let k = 0; k < m; k++) {
        const j = (k + 1) % m,
          a = R[i],
          b = R[i + 1],
          n0 = en(k, k),
          n1 = en(j, k);
        vier(
          B,
          ort(a, Q[k]),
          ort(a, Q[j]),
          ort(b, Q[j]),
          ort(b, Q[k]),
          nor(a, n0),
          nor(a, n1),
          nor(b, n1),
          nor(b, n0),
          uv(a, k),
          uv(a, k + 1),
          uv(b, k + 1),
          uv(b, k)
        );
      }
    if (v.zu !== false)
      for (const s of [-1, 1]) {
        const i = s < 0 ? 0 : L.length - 1,
          r = R[i],
          n = T[i].map(x => x * s),
          c = Q.reduce((e, q) => [e[0] + q[0] / m, e[1] + q[1] / m], [0, 0]),
          u = u0 || uvIn(v.feld, 0.5, 0.5),
          // a plate shows its picture on its broad faces: deck metres of it lie across the field, ab shifts it
          x0 = min(...Q.map(q => q[0])),
          y0 = min(...Q.map(q => q[1])),
          y1 = max(...Q.map(q => q[1])),
          U = q =>
            v.deck && !u0
              ? uvIn(v.feld, (q[0] - x0) / v.deck + 0.2 * ab, ((ab * 7) % 1) * 0.5 + 0.03 + (0.42 * (q[1] - y0)) / max(1e-6, y1 - y0)) // prettier-ignore
              : u;
        for (let k = 0; k < m; k++) {
          const q = Q[(k + 1) % m];
          drei(B, ort(r, c), ort(r, Q[k]), ort(r, q), n, n, n, U(c), U(Q[k]), U(q));
        }
      }
  };
  // profiles: a rectangle with broken corners, a round one, aluminium with its slots
  const eckig = (b, h, k = 0) =>
    k > 0
      ? [
          [-b / 2 + k, -h / 2],
          [b / 2 - k, -h / 2],
          [b / 2, -h / 2 + k],
          [b / 2, h / 2 - k],
          [b / 2 - k, h / 2],
          [-b / 2 + k, h / 2],
          [-b / 2, h / 2 - k],
          [-b / 2, -h / 2 + k],
        ]
      : [
          [-b / 2, -h / 2],
          [b / 2, -h / 2],
          [b / 2, h / 2],
          [-b / 2, h / 2],
        ];
  const rund = (r, n = 10) => Array.from({ length: n }, (_, i) => [r * cos((i / n) * TAU), r * sin((i / n) * TAU)]);
  function nut(b, h, t = 0.005, w = 0.007) {
    // one slot in the middle of every side, two on a side twice as long
    const P = [],
      seite = (x0, y0, x1, y1) => {
        const l = hypot(x1 - x0, y1 - y0),
          n = l > 0.05 ? 2 : 1,
          e = [(x1 - x0) / l, (y1 - y0) / l],
          i = [-e[1], e[0]];
        P.push([x0, y0]);
        for (let k = 0; k < n; k++) {
          const m = (l * (k + 0.5)) / n,
            a = s => [x0 + e[0] * s, y0 + e[1] * s],
            p = a(m - w / 2),
            q = a(m + w / 2);
          P.push(p, [p[0] + i[0] * t, p[1] + i[1] * t], [q[0] + i[0] * t, q[1] + i[1] * t], q);
        }
      };
    seite(-b / 2, -h / 2, b / 2, -h / 2);
    seite(b / 2, -h / 2, b / 2, h / 2);
    seite(b / 2, h / 2, -b / 2, h / 2);
    seite(-b / 2, h / 2, -b / 2, -h / 2);
    return P;
  }

  // ---------------- a round face with a picture, a little domed ----------------
  ART.scheibe = (B, v) => {
    const w = Array.isArray(v.ax) ? eins(v.ax) : v.ax === 'x' ? [1, 0, 0] : v.ax === 'y' ? [0, 1, 0] : [0, 0, 1],
      n = w.map(q => q * (v.s || 1)),
      [e1, e2] = quer(n),
      M = v.seg || 28,
      K = 3,
      bau = v.woelb || 0;
    const at = (k, i) => {
      const a = (i / M) * TAU,
        r = (v.r * k) / K,
        d = plus(
          e1.map(q => q * cos(a)),
          e2,
          sin(a)
        );
      return [
        plus(plus(v.c, d, r), n, bau * (1 - (k / K) ** 2)),
        eins(plus(n, d, (2 * bau * k) / K / v.r)),
        v.feld ? uvIn(v.feld, 0.5 + 0.49 * (k / K) * cos(a), 0.5 + 0.49 * (k / K) * sin(a)) : zelle(v.f),
      ];
    };
    for (let k = 0; k < K; k++)
      for (let i = 0; i < M; i++) {
        const a = at(k, i),
          b = at(k, i + 1),
          c = at(k + 1, i + 1),
          d = at(k + 1, i);
        if (k) vier(B, a[0], b[0], c[0], d[0], a[1], b[1], c[1], d[1], a[2], b[2], c[2], d[2]);
        else drei(B, a[0], c[0], d[0], a[1], c[1], d[1], a[2], c[2], d[2]);
      }
  };
  // a label: a flat rectangle, n out of it, auf its top; teil: [s0, s1] only a part of the field
  ART.tafel = (B, v) => {
    const n = eins(v.n),
      a0 = v.auf || [0, 0, 1],
      auf = eins(plus(a0, n, -punkt(a0, n))),
      re = kreuz(auf, n),
      p = (s, t) => plus(plus(v.c, re, (s * v.w) / 2), auf, (t * v.h) / 2),
      T = v.teil || [0, 1],
      u = (s, t) => uvIn(v.feld, T[0] + (T[1] - T[0]) * s, t);
    vier(B, p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), n, n, n, n, u(0, 0), u(1, 0), u(1, 1), u(0, 1));
  };

  // ---------------- cleats of a tyre with its axle along x: v { c, r, b, n, h, w, schraeg } – pairs of bars set like an arrow ----------------
  ART.stollen = (B, v) => {
    const u = zelle(v.f || 'gummi');
    for (let i = 0; i < v.n; i++)
      for (const s of [-1, 1]) {
        const a = ((i + (s > 0 ? 0.5 : 0)) / v.n) * TAU,
          P = [];
        for (const [x, da] of [
          [0.04 * v.b, 0],
          [0.5 * v.b, v.schraeg],
        ])
          for (const q of [-1, 1])
            for (const [rr, k] of [
              [v.r - 0.002, 1],
              [v.r + v.h, 0.72],
            ]) {
              const w = a + da + (q * v.w * k) / 2 / v.r;
              P.push([v.c[0] + s * x, v.c[1] + rr * cos(w), v.c[2] + rr * sin(w)]);
            }
        const m = P.reduce((e, p) => plus(e, p, 1 / 8), [0, 0, 0]);
        for (const E of [
          [1, 3, 7, 5],
          [0, 1, 5, 4],
          [2, 3, 7, 6],
          [0, 1, 3, 2],
          [4, 5, 7, 6],
        ].map(L => L.map(k => P[k]))) {
          let n = eins(kreuz(minus(E[1], E[0]), minus(E[2], E[0])));
          if (punkt(n, minus(E[0], m)) < 0) n = n.map(q => -q);
          flach(B, E, n, u);
        }
      }
  };

  // ---------------- clippings: v { n, k (seed), orte: [[x, y, z, nx, ny, nz, spread] …], l } – slivers that stick, some green, some dry ----------------
  const beidseitig = (B, a, b, c, n, u) => {
    const g = punkt(kreuz(minus(b, a), minus(c, a)), n),
      m = n.map(x => -x);
    if (g > 0) {
      tri(B, a, b, c, n, n, n, [u, u, u]);
      tri(B, a, c, b, m, m, m, [u, u, u]);
    } else {
      tri(B, a, c, b, n, n, n, [u, u, u]);
      tri(B, a, b, c, m, m, m, [u, u, u]);
    }
  };
  ART.schnipsel = (B, v) => {
    for (let i = 0; i < v.n; i++) {
      const z = j => wurf(v.k * 7.1 + i * 3.7, j * 11.3),
        O = v.orte[min(v.orte.length - 1, floor(z(1) * v.orte.length))],
        n = eins([O[3], O[4], O[5]]),
        [e1, e2] = quer(n),
        s = O[6] === undefined ? 0.02 : O[6],
        p = plus(plus(plus(O, e1, (z(2) - 0.5) * 2 * s), e2, (z(3) - 0.5) * 2 * s), n, 0.0015 + 0.002 * z(9)),
        a = z(4) * TAU,
        d = plus(
          e1.map(q => q * cos(a)),
          e2,
          sin(a)
        ),
        q = kreuz(n, d),
        l = (v.l || 0.022) * (0.5 + z(5)),
        b = 0.0011 + 0.0011 * z(6),
        u = zelle(
          v.stroh ? (z(7) < 0.7 ? 'stroh' : 'saat') : z(7) < 0.62 ? 'halmgruen' : z(7) < 0.85 ? 'schilf' : 'schilfalt'
        ),
        kr = 0.12 + 0.3 * z(8),
        A = plus(p, q, -b),
        C = plus(p, q, b),
        E = plus(plus(p, d, l), n, l * kr),
        M = plus(plus(p, d, l * 0.5), n, l * kr * 0.25),
        M1 = plus(M, q, -b),
        M2 = plus(M, q, b);
      beidseitig(B, A, C, M2, n, u);
      beidseitig(B, A, M2, M1, n, u);
      beidseitig(B, M1, M2, E, n, u);
    }
  };

  // ---------------- stonecrop: v { x0, x1, y0, y1, z: [[y, z] …], k, hoch } – cushions with small sprigs and here and there a flower ----------------
  ART.sedum = (B, v) => {
    const nx = max(4, Math.round((v.x1 - v.x0) / 0.045)),
      ny = max(4, Math.round((v.y1 - v.y0) / 0.045)),
      h = (x, y) => {
        const e = min(1, min(x - v.x0, v.x1 - x, y - v.y0, v.y1 - y) / 0.05 + 0.12),
          k =
            0.5 +
            0.5 * sin(x * 23 + 1.7 * sin(y * 17 + v.k)) * cos(y * 21 + 1.4 * sin(x * 13)) +
            0.3 * sin((x * 1.3 + y) * 47 + v.k);
        return kurve(v.z, y) + e * (0.012 + v.hoch * max(0, k));
      },
      P = (i, j) => {
        const x = v.x0 + ((v.x1 - v.x0) * i) / nx + (i > 0 && i < nx ? 0.016 * (wurf(i, j, 1) - 0.5) : 0),
          y = v.y0 + ((v.y1 - v.y0) * j) / ny + (j > 0 && j < ny ? 0.016 * (wurf(i, j, 2) - 0.5) : 0),
          e = 0.008,
          n = eins([h(x - e, y) - h(x + e, y), h(x, y - e) - h(x, y + e), 2 * e]);
        return [[x, y, h(x, y)], n, uvIn('sedum', (x - v.x0) / (v.x1 - v.x0), (y - v.y0) / (v.y1 - v.y0))];
      };
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        const a = P(i, j),
          b = P(i + 1, j),
          c = P(i + 1, j + 1),
          d = P(i, j + 1);
        vier(B, a[0], b[0], c[0], d[0], a[1], b[1], c[1], d[1], a[2], b[2], c[2], d[2]);
      }
    // sprigs: short stalks with fleshy leaves in whorls, a few in flower
    const n = Math.round((v.x1 - v.x0) * (v.y1 - v.y0) * (v.dicht || 420));
    for (let i = 0; i < n; i++) {
      const z = j => wurf(v.k + i * 1.37, j * 5.9),
        x = v.x0 + 0.02 + (v.x1 - v.x0 - 0.04) * z(1),
        y = v.y0 + 0.02 + (v.y1 - v.y0 - 0.04) * z(2),
        fuss = [x, y, h(x, y) - 0.004],
        bl = z(3) < 0.16,
        l = (bl ? 0.05 : 0.02) * (0.7 + 0.7 * z(4)),
        nei = 0.5 * (z(5) - 0.5),
        w0 = z(6) * TAU,
        ax = eins([nei * cos(w0), nei * sin(w0), 1]),
        fl = zelle(z(7) < 0.25 ? 'schilf' : z(7) < 0.7 ? 'halmgruen' : 'gruen'),
        [e1, e2] = quer(ax),
        strahl = a =>
          plus(
            e1.map(e => e * cos(a)),
            e2,
            sin(a)
          ),
        m = bl ? 5 : 4;
      for (let k = 0; k < m; k++) {
        const t = (k + 0.6) / m,
          p = plus(fuss, ax, l * t);
        for (let q = 0; q < 3; q++) {
          const d = strahl(w0 + k * 2.4 + (q * TAU) / 3),
            r = 0.0095 * (1.15 - 0.55 * t),
            s = kreuz(ax, d);
          beidseitig(
            B,
            plus(p, s, -0.0028),
            plus(p, s, 0.0028),
            plus(plus(p, d, r), ax, r * 0.55),
            eins(plus(ax, d, 0.5)),
            fl
          );
        }
      }
      if (bl) {
        const p = plus(fuss, ax, l),
          g = zelle(z(8) < 0.7 ? 'gelb' : 'weiss');
        for (let q = 0; q < 5; q++) {
          const d = strahl((q / 5) * TAU + w0),
            s = kreuz(ax, d);
          beidseitig(B, plus(p, s, -0.0022), plus(p, s, 0.0022), plus(p, d, 0.0085), ax, g);
        }
      }
    }
  };

  // ---------------- a bed's soil: v { x0, x1, y0, y1, z, c (cell), k, rau, feld } – crumbly, a little higher in the middle, down at the boards ----------------
  // its height is asked for elsewhere too (a drop falls on it, a weed stands in it): ROBFORM.erdhoehe(v, x, y)
  const erdhoehe = (v, x, y) => {
    const e = min(1, min(x - v.x0, v.x1 - x, y - v.y0, v.y1 - y) / 0.09),
      r = v.rau === undefined ? 0.011 : v.rau;
    return (
      v.z +
      0.016 * (e * (2 - e) - 1) +
      r *
        (0.55 * sin(x * 31 + 1.9 * sin(y * 23 + v.k)) * cos(y * 37 + 1.3 * sin(x * 19)) +
          0.45 * sin((x * 1.7 - y) * 83 + v.k))
    );
  };
  ART.erdbett = (B, v) => {
    const nx = max(2, Math.round((v.x1 - v.x0) / v.c)),
      ny = max(2, Math.round((v.y1 - v.y0) / v.c)),
      FALTE = 13, // cells to a picture; it runs there and back, folded where the corners stand still
      pp = (q, n) => 1 - abs((((((q * n) / FALTE) % 2) + 2) % 2) - 1),
      P = (i, j) => {
        const w = v.c * 0.55,
          x = v.x0 + ((v.x1 - v.x0) * i) / nx + (i > 0 && i < nx && i % FALTE ? w * (wurf(i, j, 3) - 0.5) : 0),
          y = v.y0 + ((v.y1 - v.y0) * j) / ny + (j > 0 && j < ny && j % FALTE ? w * (wurf(i, j, 4) - 0.5) : 0),
          e = 0.01,
          h = (a, b) => erdhoehe(v, a, b) + 0.004 * (wurf(i, j, 5) - 0.5),
          n = eins([
            erdhoehe(v, x - e, y) - erdhoehe(v, x + e, y),
            erdhoehe(v, x, y - e) - erdhoehe(v, x, y + e),
            2 * e,
          ]);
        return [
          [x, y, h(x, y)],
          n,
          v.f
            ? zelle(v.f)
            : uvIn(v.feld || 'erde', pp((x - v.x0) / (v.x1 - v.x0), nx), pp((y - v.y0) / (v.y1 - v.y0), ny)),
        ];
      };
    let R0 = Array.from({ length: ny + 1 }, (_, j) => P(0, j));
    for (let i = 0; i < nx; i++) {
      const R1 = Array.from({ length: ny + 1 }, (_, j) => P(i + 1, j));
      for (let j = 0; j < ny; j++) {
        const a = R0[j],
          b = R1[j],
          c = R1[j + 1],
          d = R0[j + 1];
        vier(B, a[0], b[0], c[0], d[0], a[1], b[1], c[1], d[1], a[2], b[2], c[2], d[2]);
      }
      R0 = R1;
    }
  };
  // clods and small stones on it: v { orte: [[x, y, z, r, name of a colour or field, k] …] }
  ART.brocken = (B, v) => {
    const E = [
        [1, 0, 0],
        [0, 1, 0],
        [-1, 0, 0],
        [0, -1, 0],
        [0, 0, 1],
      ],
      T = [
        [0, 1, 4],
        [1, 2, 4],
        [2, 3, 4],
        [3, 0, 4],
      ];
    for (const [x, y, z, r, f, k] of v.orte) {
      const P = E.map((e, i) => {
        const g = r * (0.65 + 0.7 * wurf(k, i, 1)),
          w = k * 1.7;
        return [
          x + g * (e[0] * cos(w) - e[1] * sin(w)),
          y + g * (e[0] * sin(w) + e[1] * cos(w)),
          z + (e[2] ? g * 0.75 : -r * 0.2),
        ];
      });
      for (const t of T) {
        const [a, b, c] = t.map(i => P[i]);
        let n = eins(kreuz(minus(b, a), minus(c, a)));
        if (n[2] < 0) n = n.map(q => -q);
        const u = FELD[f] ? [uvIn(f, wurf(k, 7), wurf(k, 8)), uvIn(f, wurf(k, 7) + 0.03, wurf(k, 8)), uvIn(f, wurf(k, 7), wurf(k, 8) + 0.03)] : [0, 0, 0].map(() => zelle(f)); // prettier-ignore
        const weich = q => eins(plus(n, minus(q, [x, y, z]), 0.6 / r));
        drei(B, a, b, c, weich(a), weich(b), weich(c), u[0], u[1], u[2]);
      }
    }
  };
  // a net between its poles, as a surface: v { x0, x1, y0, y1, nx, ny, name: which one (ROBFORM.NETZ), loch: [x, y, r] } – texture coordinates in metres
  const NETZ = {};
  ART.segel = (B, v) => {
    const f = NETZ[v.name],
      e = 0.01,
      P = (i, j) => {
        const x = v.x0 + ((v.x1 - v.x0) * i) / v.nx,
          y = v.y0 + ((v.y1 - v.y0) * j) / v.ny;
        return [[x, y, f(x, y)], eins([f(x - e, y) - f(x + e, y), f(x, y - e) - f(x, y + e), 2 * e]), [x, y]];
      };
    for (let i = 0; i < v.nx; i++)
      for (let j = 0; j < v.ny; j++) {
        const E = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)],
          mx = (E[0][0][0] + E[2][0][0]) / 2,
          my = (E[0][0][1] + E[2][0][1]) / 2;
        if (v.loch && hypot(mx - v.loch[0], my - v.loch[1]) < v.loch[2]) continue;
        vier(
          B,
          E[0][0],
          E[1][0],
          E[2][0],
          E[3][0],
          E[0][1],
          E[1][1],
          E[2][1],
          E[3][1],
          E[0][2],
          E[1][2],
          E[2][2],
          E[3][2]
        );
      }
  };
  // the sleeve of cloth where the trunk comes through a net: v { c, ringe: [[radius, height over the net] …], n, name, f }, seen from both sides
  ART.manschette = (B, v) => {
    const f = NETZ[v.name],
      u0 = v.f ? zelle(v.f) : null,
      z0 = f(v.c[0], v.c[1]),
      P = (i, j) => {
        const a = (i / v.n) * TAU,
          [r, h] = v.ringe[j],
          q = r * (1 + 0.035 * sin(a * 9) * (j / v.ringe.length)),
          x = v.c[0] + q * cos(a),
          y = v.c[1] + q * sin(a);
        return [x, y, (j < 2 ? f(x, y) : z0) + h];
      };
    for (let i = 0; i < v.n; i++)
      for (let j = 0; j + 1 < v.ringe.length; j++) {
        const E = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)],
          g = eins(kreuz(minus(E[1], E[0]), minus(E[3], E[0]))),
          // (v.netz: of the net's own mesh, its coordinates are metres)
          U = v.netz ? [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [(a / v.n) * TAU * v.ringe[0][0], b * 0.07]) : u0 ? [u0, u0, u0, u0] : [uvIn('stoff', i / v.n, j / v.ringe.length), uvIn('stoff', (i + 1) / v.n, j / v.ringe.length), uvIn('stoff', (i + 1) / v.n, (j + 1) / v.ringe.length), uvIn('stoff', i / v.n, (j + 1) / v.ringe.length)]; // prettier-ignore
        for (const s of [1, -1]) {
          const n = g.map(q => q * s),
            F = E.map(e => plus(e, n, 0.0006));
          vier(B, F[0], F[1], F[2], F[3], n, n, n, n, U[0], U[1], U[2], U[3]);
        }
      }
  };
  // apples (and other round fruit): v { orte: [[x, y, z, r, k] …], feld, fein } – a dimple above and below, a stalk, each leans its own way
  ART.apfel = (B, v) => {
    const N0 = v.fein ? 12 : 8,
      M = v.fein ? 9 : 6;
    for (const [x, y, z, r, k] of v.orte) {
      const n = eins([wurf(k, 1) - 0.5, wurf(k, 2) - 0.5, 0.35 + wurf(k, 3)]),
        [e1, e2] = quer(n),
        feld = v.feld || (wurf(k, 4) < 0.62 ? 'apfel' : 'apfel2'),
        P = (i, j) => {
          const a = (i / N0) * TAU,
            b = (j / M) * PI,
            q = r * sin(b) * (1 + 0.04 * cos(5 * a) * (1 - cos(b)) * 0.5),
            h = r * (0.94 * cos(b) - 0.34 * pow(abs(cos(b)), 9) * sign(cos(b))),
            d = plus(e1.map(c => c * cos(a)), e2, sin(a)); // prettier-ignore
          return [
            plus(plus([x, y, z], d, q), n, h),
            eins(plus(d.map(c => c * sin(b)), n, cos(b) * 0.9)), // prettier-ignore
            uvIn(feld, i / N0, 1 - j / M),
          ];
        };
      for (let i = 0; i < N0; i++)
        for (let j = 0; j < M; j++) {
          const a = P(i, j),
            b = P(i + 1, j),
            c = P(i + 1, j + 1),
            d = P(i, j + 1);
          if (j) drei(B, a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]);
          if (j < M - 1) drei(B, a[0], c[0], d[0], a[1], c[1], d[1], a[2], c[2], d[2]);
        }
      if (v.fein) {
        const s0 = plus([x, y, z], n, r * 0.62),
          s1 = plus(plus([x, y, z], n, r * 1.12), e1, r * 0.16),
          u = zelle('stiel');
        for (const q of [e1, e2]) {
          beidseitig(B, plus(s0, q, -0.0011), plus(s0, q, 0.0011), s1, kreuz(n, q), [u[0], u[1]]);
        }
      }
    }
  };
  // a cloth that hangs in folds under a roof (pflege/rob_glas.js): v { s side, w slope, zr ridge, h, t0, t1, y0, y1, n folds, hoch } – seen from both sides
  ART.tuch = (B, v) => {
    const N0 = v.n * 4,
      M = 4,
      d = [v.s * cos(v.w), 0, -sin(v.w)],
      n = [v.s * sin(v.w), 0, cos(v.w)],
      P = (i, j) => {
        const t = v.t0 + ((v.t1 - v.t0) * i) / N0,
          y = v.y0 + ((v.y1 - v.y0) * j) / M,
          a = (i / N0) * v.n * TAU,
          h = v.h + v.hoch * cos(a) * (0.75 + 0.25 * sin(j * 1.7)),
          st = (-v.hoch * v.n * TAU * sin(a)) / (v.t1 - v.t0);
        return [
          [d[0] * t + n[0] * h, y, v.zr + d[2] * t + n[2] * h],
          eins([n[0] - d[0] * st, 0, n[2] - d[2] * st]),
          uvIn('stoff', j / M, i / N0),
        ];
      };
    for (let i = 0; i < N0; i++)
      for (let j = 0; j < M; j++) {
        const E = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)];
        // both its sides are lit from above: the sun comes through it, seen from below it glows with the shade of the rafters on it
        for (const s of [1, -1]) {
          const F = E.map(e => [e[0].map((q, k) => q + n[k] * 0.0008 * s), e[1], e[2]]);
          for (const [i0, i1, i2] of [
            [0, 1, 2],
            [0, 2, 3],
          ]) {
            // prettier-ignore
            const [a, b, c] = [F[i0], F[i1], F[i2]],
              vorn = punkt(kreuz(minus(b[0], a[0]), minus(c[0], a[0])), n) * s > 0;
            if (vorn) tri(B, a[0], b[0], c[0], a[1], b[1], c[1], [a[2], b[2], c[2]]);
            else tri(B, a[0], c[0], b[0], a[1], c[1], b[1], [a[2], c[2], b[2]]);
          }
        }
      }
  };
  // a tub: v { c [x, y], unten [a, b], oben [a, b] half sizes, z0, z1, vor: how far its upper rim leans forward, n its outline, d its wall, f outside, fi inside }
  ART.mulde = (B, v) => {
    const N0 = 40,
      H = 5,
      P = (i, j, s) => {
        const w = (i / N0) * TAU,
          t = j / H,
          k = pow(t, 0.8),
          a = v.unten[0] + (v.oben[0] - v.unten[0]) * k - (s < 0 ? v.d : 0),
          b = v.unten[1] + (v.oben[1] - v.unten[1]) * k - (s < 0 ? v.d : 0);
        return [v.c[0] + a * hoch(cos(w), 2 / v.n), v.c[1] + v.vor * t + b * hoch(sin(w), 2 / v.n), v.z0 + (v.z1 - v.z0) * t + (s < 0 ? v.d : 0) * (1 - t)]; // prettier-ignore
      };
    for (const s of [1, -1]) {
      const u = zelle(s > 0 ? v.f : v.fi || v.f),
        no = (i, j) => {
          const g = kreuz(
            minus(P(i + 0.5, j, s), P(i - 0.5, j, s)),
            minus(P(i, min(H, j + 0.5), s), P(i, max(0, j - 0.5), s))
          );
          return eins(g.map(c => c * s));
        };
      for (let i = 0; i < N0; i++)
        for (let j = 0; j < H; j++)
          vier(B, P(i, j, s), P(i + 1, j, s), P(i + 1, j + 1, s), P(i, j + 1, s), no(i, j), no(i + 1, j), no(i + 1, j + 1), no(i, j + 1), u, u, u, u); // prettier-ignore
      // its floor
      const n = [0, 0, -s],
        m = [v.c[0], v.c[1], v.z0 + (s < 0 ? v.d : 0)];
      for (let i = 0; i < N0; i++) drei(B, m, P(i, 0, s), P(i + 1, 0, s), n, n, n, u, u, u);
    }
    // the rim: a bead all round
    const u = zelle(v.f),
      R = (i, k) => {
        const p = P(i, H, 1),
          m = [v.c[0], v.c[1] + v.vor, v.z1],
          e = eins(minus(p, m)),
          a = (k / 6) * TAU,
          q = [e[0] * cos(a), e[1] * cos(a), sin(a)];
        return [plus(p, q, 0.0075), q];
      };
    for (let i = 0; i < N0; i++)
      for (let k = 0; k < 6; k++) {
        const [a, b, c, d] = [R(i, k), R(i + 1, k), R(i + 1, k + 1), R(i, k + 1)];
        vier(B, a[0], b[0], c[0], d[0], a[1], b[1], c[1], d[1], u, u, u, u);
      }
  };
  // ripe tomatoes: v { orte: [[x, y, z, r, k] …], lose } – five soft ribs, a green star, a stalk upwards (lose: none) – always the same number of corners (TOMATE)
  const TN = 12,
    TM = 7,
    TOMATE = (TN * (TM - 1) * 2 + 5 * 2 + 4) * 3;
  ART.tomate = (B, v) => {
    const rot = zelle('rot'),
      gruen = zelle('halmgruen');
    for (const [x, y, z, r, k] of v.orte) {
      const n = v.lose
          ? eins([wurf(k, 1) - 0.5, wurf(k, 2) - 0.5, 0.4])
          : eins([0.3 * (wurf(k, 1) - 0.5), 0.3 * (wurf(k, 2) - 0.5), 1]),
        [e1, e2] = quer(n),
        P = (i, j) => {
          const a = (i / TN) * TAU,
            b = (j / TM) * PI,
            rip = 1 + 0.035 * cos(5 * a) * sin(b) * (1 + cos(b)),
            q = r * 1.06 * sin(b) * rip,
            h = r * (0.86 * cos(b) - 0.2 * pow(max(0, cos(b)), 8)),
            d = plus(e1.map(c => c * cos(a)), e2, sin(a)); // prettier-ignore
          return [plus(plus([x, y, z], d, q), n, h), eins(plus(d.map(c => c * sin(b)), n, cos(b) * 1.1))]; // prettier-ignore
        };
      for (let i = 0; i < TN; i++)
        for (let j = 0; j < TM; j++) {
          const a = P(i, j),
            b = P(i + 1, j),
            c = P(i + 1, j + 1),
            d = P(i, j + 1);
          if (j) drei(B, a[0], b[0], c[0], a[1], b[1], c[1], rot, rot, rot);
          if (j < TM - 1) drei(B, a[0], c[0], d[0], a[1], c[1], d[1], rot, rot, rot);
        }
      // the star of leaves on it
      const o = plus([x, y, z], n, r * 0.72);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU + k,
          d = plus(e1.map(c => c * cos(a)), e2, sin(a)), // prettier-ignore
          q = plus(e1.map(c => -c * sin(a)), e2, cos(a)), // prettier-ignore
          m = plus(plus(o, d, r * 0.42), n, r * 0.13),
          sp = plus(plus(o, d, r * 0.92), n, r * (0.02 + 0.2 * wurf(k, i)));
        drei(B, o, plus(m, q, r * 0.12), plus(m, q, -r * 0.12), n, n, n, gruen, gruen, gruen);
        drei(B, plus(m, q, r * 0.12), sp, plus(m, q, -r * 0.12), n, n, n, gruen, gruen, gruen);
      }
      const l = v.lose ? r * 0.35 : 0.055,
        s1 = plus(plus(o, n, l), e1, l * 0.25);
      for (const q of [e1, e2])
        for (const s of [1, -1]) {
          const m = kreuz(n, q).map(c => c * s);
          drei(B, plus(o, q, 0.0022), plus(o, q, -0.0022), s1, m, m, m, gruen, gruen, gruen);
        }
    }
  };
  // weeds: v { orte: [[x, y, z, size, k] …] } – a rosette of seven leaves each, always the same number of corners (KRAUT), so that one can vanish alone
  const KRAUT = 7 * 12;
  ART.kraut = (B, v) => {
    for (const [x, y, z, g, k] of v.orte)
      for (let i = 0; i < 7; i++) {
        const a = k * 2.1 + (i * TAU) / 7 + 0.5 * (wurf(k, i, 1) - 0.5),
          l = g * (0.7 + 0.5 * wurf(k, i, 2)),
          h = 0.25 + 0.75 * wurf(k, i, 3),
          d = [cos(a), sin(a), 0],
          s = [-sin(a), cos(a), 0],
          p = [x, y, z - 0.003],
          m = plus(plus(p, d, l * 0.55), [0, 0, 1], l * 0.62 * h),
          e = plus(plus(p, d, l), [0, 0, 1], l * 0.42 * h),
          b = l * 0.24,
          f = zelle(wurf(k, 9) < 0.5 ? 'halmgruen' : 'gruen'),
          n = eins([d[0] * -0.4, d[1] * -0.4, 1]);
        beidseitig(B, p, plus(m, s, -b), plus(m, s, b), n, f);
        beidseitig(B, plus(m, s, -b), e, plus(m, s, b), n, f);
      }
  };
  // ---------------- a chain that leads cables: v { achse: 'x' | 'y', fest, port, n, teil, r, quer (its place across), z, b, h, f } ----------------
  // from its fixed end along below, round its bow, back above to what moves (port): ROBFORM.kettenlage(v) → [[along, z, angle] …] of the links
  const kettenlage = v => {
    const L = v.n * v.teil,
      s = v.seite || 1, // the bow lies on this side
      d = (v.port - v.fest) * s,
      a = max(0, min(L - PI * v.r, (L - PI * v.r + d) / 2)),
      out = [];
    for (let i = 0; i < v.n; i++) {
      const w = (i + 0.5) * v.teil;
      if (w < a) out.push([v.fest + s * w, v.z, 0]);
      else if (w < a + PI * v.r) {
        const g = (w - a) / v.r;
        out.push([v.fest + s * (a + v.r * sin(g)), v.z + v.r * (1 - cos(g)), g]);
      } else out.push([v.fest + s * (a - (w - a - PI * v.r)), v.z + 2 * v.r, PI]);
    }
    return out;
  };
  ART.kette = (B, v) => {
    const u = zelle(v.f || 'schwarz'),
      s = v.seite || 1;
    for (const [l, z, g] of kettenlage(v)) {
      const t = [s * cos(g), sin(g)],
        n = [-s * sin(g), cos(g)],
        p = (i, q, o) => {
          const a = l + t[0] * i + n[0] * o,
            c = z + t[1] * i + n[1] * o;
          return v.achse === 'x' ? [a, v.quer + q, c] : [v.quer + q, a, c];
        },
        i = v.teil * 0.44,
        b = v.b / 2,
        h = v.h / 2;
      for (const [qx, qy, qz, ax, ay] of [
        [0, 0, h, 0, 1],
        [0, 0, -h, 0, 1],
        [0, b, 0, 0, 2],
        [0, -b, 0, 0, 2],
        [i, 0, 0, 1, 2],
        [-i, 0, 0, 1, 2],
      ]) {
        const D = [
            [i, 0, 0],
            [0, b, 0],
            [0, 0, h],
          ],
          A = D[ax],
          C = D[ay],
          E = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([m, k]) => p(qx + A[0] * m + C[0] * k, qy + A[1] * m + C[1] * k, qz + A[2] * m + C[2] * k)), // prettier-ignore
          o = p(0, 0, 0),
          N = eins(minus(p(qx, qy, qz), o));
        vier(B, E[0], E[1], E[2], E[3], N, N, N, N, u, u, u, u);
      }
    }
  };
  // ---------------- a shape at its place: tipped about its own x axis by k degrees, turned about z by w, then moved ----------------
  // (q.um: a shape of the water devices, its colours are cells of their picture – the same cells of ours)
  ART.an = (B, q) => {
    const i0 = B.pos.length,
      u0 = B.uv.length,
      { x = 0, y = 0, z = 0, w = 0, k = 0 } = q.s,
      g = PI / 180,
      [c, s, ck, sk] = [cos(w * g), sin(w * g), cos(k * g), sin(k * g)];
    ART[q.v.art](B, q.v);
    const stelle = (A, i, o) => {
      const a = A[i],
        b = A[i + 1] * ck - A[i + 2] * sk,
        d = A[i + 1] * sk + A[i + 2] * ck;
      A[i] = a * c - b * s + o[0];
      A[i + 1] = a * s + b * c + o[1];
      A[i + 2] = d + o[2];
    };
    for (let i = i0; i < B.pos.length; i += 3) {
      stelle(B.pos, i, [x, y, z]);
      stelle(B.nor, i, [0, 0, 0]);
    }
    if (q.um)
      for (let i = u0; i < B.uv.length; i += 2) {
        const k =
          Math.round((B.uv[i] * VSWFORM.N - 16) / 32) + 16 * Math.round(((1 - B.uv[i + 1]) * VSWFORM.N - 16) / 32);
        B.uv[i] = typeof q.um === 'string' ? zelle(q.um)[0] : (k * 16 + 8) / N;
        B.uv[i + 1] = 1 - 992 / N;
      }
  };

  // ---------------- how much room a shape takes, without a single triangle: [x0, x1, y0, y1, z0, z1] or null (then its triangles are asked) ----------------
  const weit = (L, r) => {
    const a = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
    for (const p of L)
      for (let k = 0; k < 3; k++) {
        const e = Array.isArray(r) ? r[k] : r;
        a[2 * k] = min(a[2 * k], p[k] - e);
        a[2 * k + 1] = max(a[2 * k + 1], p[k] + e);
      }
    return a;
  };
  const achsen = ax => (Array.isArray(ax) ? eins(ax) : ax === 'x' ? [1, 0, 0] : ax === 'y' ? [0, 1, 0] : [0, 0, 1]);
  function huelle(v) {
    switch (v.art) {
      case 'kasten':
        return v.q.slice();
      case 'dreh': {
        const w = achsen(v.ax),
          r = max(...v.p.map(q => q[0])),
          h = v.p.map(q => q[1]);
        return weit([plus(v.c, w, min(...h)), plus(v.c, w, max(...h))], w.map(q => r * sqrt(max(0, 1 - q * q)))); // prettier-ignore
      }
      case 'rohr':
        return weit(v.p, v.r);
      case 'ring': {
        const w = achsen(v.ax);
        return weit([v.c], w.map(q => v.R * sqrt(max(0, 1 - q * q)) + v.r)); // prettier-ignore
      }
      case 'mulde':
        return [v.c[0] - v.oben[0] - 0.008, v.c[0] + v.oben[0] + 0.008, v.c[1] + min(-v.unten[1], v.vor - v.oben[1] - 0.008), v.c[1] + v.vor + v.oben[1] + 0.008, v.z0, v.z1 + 0.008]; // prettier-ignore
      case 'tomate':
        return v.orte.reduce((e, [x, y, z, r]) => [min(e[0], x - r * 1.15), max(e[1], x + r * 1.15), min(e[2], y - r * 1.15), max(e[3], y + r * 1.15), min(e[4], z - r * 1.1), max(e[5], z + r * 1.2 + (v.lose ? 0 : 0.03))], [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]); // prettier-ignore
      case 'scheibe':
        return weit([v.c], achsen(v.ax).map(q => v.r * sqrt(max(0, 1 - q * q)) + 0.001)); // prettier-ignore
      case 'kuppel':
        return [v.c[0] - v.a, v.c[0] + v.a, v.c[1] - v.b, v.c[1] + v.b, v.z0, max(...v.top.map(q => q[1]))];
      case 'boden':
        return [v.c[0] - v.a, v.c[0] + v.a, v.c[1] - v.b, v.c[1] + v.b, v.z0 - 0.001, v.z0 + 0.001];
      case 'zug': {
        const L = v.biege === 0 ? v.p : VSWFORM.weg(v.p, v.biege || 0.02),
          auf = v.auf || [0, 0, 1],
          P = [];
        L.forEach((p, i) => {
          const T = eins(minus(L[min(L.length - 1, i + 1)], L[max(0, i - 1)])),
            x = kreuz(T, auf),
            s = hypot(...x) < 1e-4 ? quer(T)[0] : eins(x),
            o = kreuz(s, T),
            g = v.gross ? v.gross[0] + ((v.gross[1] - v.gross[0]) * i) / (L.length - 1) : 1;
          for (const q of v.q) P.push(plus(plus(p, s, q[0] * g), o, q[1] * g));
        });
        return weit(P, 0);
      }
      case 'schnipsel':
        return weit(v.orte, max(...v.orte.map(q => (q[6] === undefined ? 0.02 : q[6]))) + (v.l || 0.022));
      case 'brocken':
      case 'apfel':
        return weit(v.orte, max(...v.orte.map(q => q[3])));
      case 'kraut':
        return weit(v.orte, max(...v.orte.map(q => q[3])));
      case 'erdbett':
        return [v.x0, v.x1, v.y0, v.y1, v.z - 0.03, v.z + 0.02];
      case 'sedum': {
        const h = v.z.map(q => q[1]);
        return [v.x0, v.x1, v.y0, v.y1, min(...h), max(...h) + v.hoch + 0.065];
      }
      case 'kette': {
        const L = kettenlage(v).map(q => (v.achse === 'x' ? [q[0], v.quer, q[1]] : [v.quer, q[0], q[1]]));
        return weit(L, v.achse === 'x' ? [v.teil / 2, v.b / 2, v.h / 2] : [v.b / 2, v.teil / 2, v.h / 2]);
      }
      case 'an': {
        const a = huelle(v.v);
        if (!a) return null;
        const { x = 0, y = 0, z = 0, w = 0, k = 0 } = v.s,
          g = PI / 180,
          [c, s, ck, sk] = [cos(w * g), sin(w * g), cos(k * g), sin(k * g)],
          E = [];
        for (let i = 0; i < 8; i++) {
          const p = [a[i & 1], a[2 + ((i >> 1) & 1)], a[4 + ((i >> 2) & 1)]],
            b = p[1] * ck - p[2] * sk,
            d = p[1] * sk + p[2] * ck;
          E.push([p[0] * c - b * s + x, p[0] * s + b * c + y, d + z]);
        }
        return weit(E, 0);
      }
      default:
        return null;
    }
  }

  // ---------------- the kit ----------------
  function kit(K, name = '') {
    const F0 = VSWFORM.kit(K),
      R = { stelle: null, F: {}, name, K };
    // everything in the material 'rob'; stoff: another one, for what shines (R.put('vs_gruen', { … }))
    const put = (v, stoff = 'rob', um = false) => {
      F0.m = R.name ? `vsb:${R.name}:${stoff}` : stoff;
      const w = R.stelle || um ? { art: 'an', v, s: R.stelle || {}, um } : v,
        a = huelle(w);
      if (a) {
        for (let k = 0; k < 3; k++)
          if (a[2 * k + 1] - a[2 * k] < 0.002) {
            a[2 * k] -= 0.001;
            a[2 * k + 1] += 0.001;
          }
        w.box = a.map(q => Math.round(q * 1e4) / 1e4);
      }
      return F0.put(w);
    };
    R.licht = (stoff, v) => put(v, stoff);
    R.put = put;
    R.kuppel = v => put(Object.assign({ art: 'kuppel', n: 3, p: 2.4, q: 2.2, z0: 0, c: [0, 0] }, v));
    R.boden = v => put(Object.assign({ art: 'boden', n: 3, f: 'schwarz' }, v));
    R.zug = (f, p, q, x = {}) => put(Object.assign({ art: 'zug', p, q }, FELD[f] ? { feld: f } : { f }, x));
    R.scheibe = v => put(Object.assign({ art: 'scheibe', ax: 'z' }, v));
    R.tafel = v => put(Object.assign({ art: 'tafel' }, v));
    R.stollen = v => put(Object.assign({ art: 'stollen', h: 0.008, w: 0.013, schraeg: 0.2, n: 16 }, v));
    R.schnipsel = v => put(Object.assign({ art: 'schnipsel', k: 1 }, v));
    R.sedum = v => put(Object.assign({ art: 'sedum', k: 1, hoch: 0.022 }, v));
    R.erdbett = v => put(Object.assign({ art: 'erdbett', k: 1, c: 0.045 }, v));
    R.brocken = v => put(Object.assign({ art: 'brocken' }, v));
    R.kraut = v => put(Object.assign({ art: 'kraut' }, v));
    R.apfel = v => put(Object.assign({ art: 'apfel' }, v));
    R.kette = v => put(Object.assign({ art: 'kette' }, v));
    // a flat piece with any outline: P [[across, up] …] in its plane, along n (its thickness d), auf: what is up in it; deck: so many metres of its field
    // lie across it (a board with its grain)
    R.blech = (f, c, P, n, d, x = {}) => {
      const m = eins(n);
      return R.zug(f, [plus(c, m, -d / 2), plus(c, m, d / 2)], P, Object.assign({ biege: 0 }, x));
    };
    // the shapes of the water devices, moved along
    const teile = {
      kasten: (f, x0, x1, y0, y1, z0, z1, r = 0.004) => ({ art: 'kasten', f, q: [x0, x1, y0, y1, z0, z1], r }),
      dreh: (f, c, p, x = {}) => {
        const rm = max(...p.map(q => q[0]));
        return { art: 'dreh', f, c, p, ax: x.ax || 'z', seg: x.seg || (rm > 0.2 ? 28 : rm > 0.07 ? 24 : rm > 0.025 ? 16 : 10) }; // prettier-ignore
      },
      rohr: (f, p, r, x = {}) => ({ art: 'rohr', f, p, r, biege: x.biege ?? 3 * r, seg: x.seg || (r > 0.03 ? 14 : r > 0.012 ? 10 : 6), zu: x.zu !== false }), // prettier-ignore
      ring: (f, c, r0, r, x = {}) => ({ art: 'ring', f, c, R: r0, r, ax: x.ax || 'z', seg: x.seg || 24 }),
    };
    // (a colour of our own has no cell in theirs: the shape is made in the first one and moved)
    const eigen = v => put(v, 'rob', FKEY.indexOf(v.f) < VSWFORM.KEYS.length ? true : v.f);
    for (const [k, f] of Object.entries(teile)) R.F[k] = (...a) => eigen(f(...a));
    R.F.zyl = (f, c, r, h, x = {}) => {
      const k = min(x.k ?? 0.004, r * 0.45, h * 0.45);
      return R.F.dreh(f, c, [[0, 0], [r - k, 0], [r, k], [r, h - k], [r - k, h], [0, h]], x); // prettier-ignore
    };
    return R;
  }
  return {
    N,
    FELD,
    FARBEN,
    NETZ,
    huelle,
    KRAUT,
    TOMATE,
    erdhoehe,
    kettenlage,
    uvIn,
    kit,
    eckig,
    rund,
    nut,
    kurve,
    wurf,
    kuppelPunkt,
  };
})();
if (typeof window !== 'undefined') window.ROBFORM = ROBFORM;
