// ===================== natur: what makes the banks of the brook beautiful (BACH2, pure – gathered by gb_mehr.js) =====================
// natur-bach (22.12.2026). Every type here knows the brook: T.ufer says where it takes its place (gbau/gb_bachufer.js ort: its x runs along the
// brook, its front – local +y – looks to the water, the brook's middle runs at y = o.d / 2 + ufer.vorn), and it is built for the bank's shape:
// stones a third in the ground, terraces level behind their walls, water plants where their feet are wet. Nothing narrows the bed.
import { GBFORM } from './gb_form.js';
import { GBUFER } from './gb_bachufer.js';
import { BACHDINGE } from './gb_bachdinge.js';
export const BACH2 = (() => {
  const { rnd } = GBFORM,
    { mix } = GBUFER,
    U = GBUFER;
  const VORN = 0.42; // m from the brook's middle: the water's edge (it is 1 m wide)
  // a family of stones: one big, two or three leaning on it, small ones at their feet – of one rock, lying the same way
  function familie(Z, x, y, R, k, o = {}) {
    const rot = o.rot ?? (rnd(k, 1) - 0.5) * 0.7,
      art = o.stein || 'kalk',
      L = [],
      setz = (px, py, r, j, tief) => {
        L.push([px, py, r]);
        Z.stein(px, py, r, {
          k: k * 31 + j,
          s: [1.18 + 0.36 * rnd(k + j, 2), 0.82 + 0.22 * rnd(k + j, 3)],
          sz: 0.6 + 0.26 * rnd(k + j, 4),
          rot: rot + (rnd(k + j, 5) - 0.5) * 0.5,
          tief,
          hart: o.hart || 8 + Math.floor(5 * rnd(k + j, 6)),
          n: 9 + Math.floor(4 * rnd(k + j, 7)),
          platt: 0.35 + 0.4 * rnd(k + j, 8),
          kipp: [(rnd(k + j, 9) - 0.5) * 0.24, (rnd(k + j, 10) - 0.5) * 0.24],
          moos: (o.moos ?? 0.45) * (0.6 + 0.8 * rnd(k + j, 11)),
          ton: U.ton(art, k * 3 + j),
        });
      };
    setz(x, y, R, 0, 0.3);
    const n = 2 + Math.round(rnd(k, 12) * 1.4),
      a0 = o.hin ?? 0.4 + rnd(k, 13) * 0.6;
    for (let j = 1; j <= n; j++) {
      const r = R * (0.46 + 0.2 * rnd(k + j, 14)),
        a = a0 + (j % 2 ? 1 : -1) * (0.55 + 0.75 * j * rnd(k + j, 15)) + (j > 2 ? 2.4 : 0),
        d = (R * 1.02 + r * 0.72) * (0.94 + 0.12 * rnd(k + j, 16));
      setz(x + Math.cos(a) * d * 1.15, y + Math.sin(a) * d * 0.86, r, j, 0.34);
    }
    const m = 4 + Math.round(rnd(k, 17) * 3);
    for (let j = 0; j < m; j++) {
      const r = R * (0.16 + 0.14 * rnd(k + j, 18)),
        a = a0 + (rnd(k + j, 19) - 0.5) * 3.6,
        d = R * (1.35 + 0.75 * rnd(k + j, 20));
      setz(x + Math.cos(a) * d * 1.2, y + Math.sin(a) * d * 0.95, r, 20 + j, 0.32);
    }
    return L;
  }
  // free of every stone in L (their radius, a hand more)
  const frei = (L, x, y, r) => L.every(q => Math.hypot(x - q[0], y - q[1]) > q[2] * 1.02 + r);
  // loose pebbles over an outline, more towards the water
  function geroell(P, Z, n, k, o = {}) {
    const K = GBFORM.kasten(P),
      L = [];
    for (let i = 0; L.length < n && i < n * 6; i++) {
      const x = mix(K[0], K[1], rnd(i, k)),
        y = mix(K[2], K[3], Math.pow(rnd(i, k + 1), o.unten || 0.6));
      if (!GBFORM.drin(P, x, y)) continue;
      const r = i % 9 === 0 ? 0.05 + 0.04 * rnd(i, k + 2) : 0.018 + 0.026 * rnd(i, k + 2);
      if (o.steine && !frei(o.steine, x, y, r * 0.4)) continue;
      L.push([x, y, r, k * 100 + i]);
    }
    return L;
  }
  // ---------------------------------------------------------------- the rock garden ----------------------------------------------------------------
  const STEINE = [
    { id: 'kalk', name: 'Muschelkalk', text: 'hell und warm, aus dem Werratal' },
    { id: 'sand', name: 'Sandstein', text: 'rötlich, aus der Gegend' },
    { id: 'grau', name: 'Bachstein', text: 'grau und rund, wie im Bach' },
  ];
  function steingarten(K, T, o, B) {
    const Z = U.kit(K, o, VORN),
      k = Math.round(o.w * 10) + Math.round(o.d * 100) + { kalk: 0, sand: 7, grau: 13 }[o.stein],
      schatten = o.licht === 'schatten',
      hw = o.w / 2,
      P = GBFORM.kurve(GBFORM.rund(o.w * 0.97, o.d * 0.95, k, { wellig: 0.16 }), true, 0.28);
    K.phase(0);
    Z.boden('u_kies', P, { q: 0.3, saum: 0.16, hoch: 0.024 });
    // the families: big ones apart, high and low by turns – never in one line, never at the same distance
    const n = Math.max(2, Math.round(o.w / 1.45)),
      S = [],
      A = [1.62, 0.98, 2.2, 1.28, 1.9];
    for (let i = 0; i < n; i++) {
      const x = -hw + ((i + 0.5 + (rnd(i, k + 5) - 0.5) * 0.5) * o.w) / n,
        a = Math.min(A[(i + (k % 5)) % 5] + (rnd(i, k + 6) - 0.5) * 0.3, o.d + VORN - 0.55),
        R =
          [0.44, 0.3, 0.38, 0.26, 0.34][(i + (k % 3)) % 5] *
          (0.9 + 0.25 * rnd(i, k + 7)) *
          Math.min(1, 0.72 + o.d * 0.13);
      S.push(
        ...familie(Z, x * 0.9, Z.y(a), R, k + i * 17, {
          stein: o.stein,
          hart: o.stein === 'grau' ? 5 : 0,
          moos: schatten ? 1.05 : 0.42,
          hin: Math.PI / 2,
        })
      );
    }
    // plants in drifts between the stones, each where it grows by itself
    const sonne = [
        'thymian',
        'nelke',
        'mauerpfeffer',
        'glockenblume',
        'schwingel',
        'blaukissen',
        'hauswurz',
        'fetthenne',
        'thymian',
        'zwergiris',
        'lavendel',
      ],
      kuehl = ['farn', 'segge', 'funkie', 'bachbunge', 'farn', 'vergissmeinnicht'],
      art = schatten ? kuehl : sonne,
      gr = GBFORM.gruppen(
        P,
        art.map(() => 1),
        k
      ),
      G = [];
    // first the cushions that lean on the big stones: at their foot, and spilling over from behind
    S.filter(q => q[2] > 0.15).forEach((q, i) => {
      for (let j = 0; j < 3; j++) {
        const w = [1.75, 0.2, -1.9][j] + (rnd(i, k + 80 + j) - 0.5) * 1.1,
          id = (
            schatten
              ? ['vergissmeinnicht', 'farn', 'segge']
              : ['thymian', 'glockenblume', 'nelke', 'mauerpfeffer', 'blaukissen', 'thymian']
          )[(i * 2 + j) % (schatten ? 3 : 6)],
          A0 = U.pflanzen[id],
          s = (0.72 + 0.42 * rnd(i, k + 84 + j)) * (id === 'farn' ? 0.8 : 1),
          x = q[0] + Math.cos(w) * (q[2] * 1.16 + A0.r * s * 0.42),
          y = q[1] + Math.sin(w) * (q[2] * 0.95 + A0.r * s * 0.42);
        if (!GBFORM.drin(P, x, y) || Z.a(y) < Math.max(0.6, A0.wo[0] - 0.35)) continue;
        if (!frei(S, x, y, 0.02) || !frei(G, x, y, A0.r * s * 0.45)) continue;
        G.push([x, y, A0.r * s * 0.55]);
        Z.pflanze(id, x, y, s, i * 31 + j * 7 + k);
      }
    });
    for (const [x, y, r] of GBFORM.streu(P, 0.21, k + 3, 0.08)) {
      const a = Z.a(y);
      let id = art[gr(x, y)];
      if (a < 0.98) id = r < 0.45 ? (r < 0.22 ? 'dotterblume' : 'bachbunge') : r < 0.62 ? 'segge' : null;
      else if (!schatten && a < 1.5 && r < 0.16) id = 'farn';
      if (id === 'lavendel' && a < 1.9) id = 'thymian';
      if (!id || r > 0.93) continue;
      const A0 = U.pflanzen[id],
        s = (0.78 + 0.42 * rnd(Math.round(r * 1e4), k)) * (id === 'fetthenne' ? 0.82 : 1);
      if (a < A0.wo[0]) continue;
      if (!frei(S, x, y, Math.min(0.09, A0.r * 0.4)) || !frei(G, x, y, A0.r * s * 0.5)) continue;
      G.push([x, y, A0.r * s * 0.6]);
      Z.pflanze(id, x, y, s, Math.round(r * 1e5) + k);
    }
    // houseleek in the cracks beside the big stones
    S.filter(q => q[2] > 0.13).forEach((q, i) => {
      if (schatten || i % 2) return;
      const a = 1.2 + 2.2 * rnd(i, k + 8);
      Z.pflanze(
        'hauswurz',
        q[0] + Math.cos(a) * q[2] * 1.25,
        q[1] + Math.sin(a) * q[2] * 1.05,
        0.85 + 0.3 * rnd(i, k + 9),
        i * 7 + k
      );
    });
    Z.kiesel(geroell(P, Z, Math.round(o.w * 26), k + 10, { steine: S }), {
      toene: o.stein === 'grau' ? ['grau', 'porphyr', 'kalk'] : [o.stein, 'kalk', 'grau', 'hell'],
    });
    // the edge: loose pebbles and bowing grass, no line
    const R = [];
    for (let i = 0; i < P.length; i += 2)
      if (rnd(i, k + 11) < 0.7) R.push([P[i][0] * 0.99, P[i][1] * 0.98, 0.17 + 0.1 * rnd(i, k + 12), k + i]);
    Z.saum(R);
    for (let i = 0; i < P.length; i++) {
      const [x, y] = P[i];
      if (rnd(i, k + 13) > (Z.a(y) < 0.7 ? 0.25 : 0.62)) continue;
      Z.pflanze('gras', x * 1.015, y * 1.015, 0.62 + 0.5 * rnd(i, k + 14), k + i * 3, { hin: Math.PI / 2 });
    }
    K.fl(
      'Garten',
      { kalk: 'Uferstein Muschelkalk', sand: 'Uferstein Sandstein', grau: 'Uferstein Findlinge' }[o.stein],
      Z.zahl.kg / 1000,
      't'
    );
    K.fl('Garten', 'Kies 8/32 gewaschen, 5 cm', GBFORM.inhalt(P) * 0.8);
    Z.liste();
    B.drape = true;
    B.bareForm = P.map(q => [q[0] * 0.98, q[1] * 0.98]);
    B.top = 0.6;
    B.info = { ufer: { steine: Z.zahl.steine, t: U.r2(Z.zahl.kg / 1000) } };
  }
  // ---------------------------------------------------------------- the herb bank ----------------------------------------------------------------
  // dry-stone walls in shallow bows, their ends running into the bank, level beds behind them: { a: how far from the brook's middle the front
  // stands, z: the top, w: its width, aus: where the bank reaches that height }
  function stufen(o) {
    const S = U.mass(),
      aF = S.D > 1.2 ? 0.86 : 0.72,
      oben = 0.05,
      ganz = oben - U.prof(aF),
      n = Math.max(2, Math.round(ganz / 0.32)),
      L = [];
    let a = aF;
    for (let i = 0; i < n; i++) {
      const z = i === n - 1 ? oben : U.prof(aF) + (ganz * (i + 1)) / n + 0.02,
        e = i === n - 1 ? S.WT + 0.12 : U.aus(z);
      L.push({ a, z, w: o.w * (0.98 - 0.09 * (n - 1 - i)), e: Math.max(e, a + 0.42) });
      a = Math.max(U.aus(z) + 0.1, a + 0.52);
    }
    return L;
  }
  function kraeuter(K, T, o, B) {
    const Z = U.kit(K, o, VORN),
      S = U.mass(),
      k = Math.round(o.w * 10) + { kalk: 1, sand: 5, grau: 9 }[o.stein],
      rim = [0, Z.y(S.WT + 0.25)],
      ST = stufen(o),
      schilder = [];
    let mauerT = 0;
    ST.forEach((s, i) => {
      const hw = s.w / 2,
        vers = (rnd(i, k) - 0.5) * 0.2,
        // the front line: a bow towards the water, uneven by a finger
        linie = x => {
          const q = Math.min(1, Math.abs((x - vers) / hw)),
            f = Math.pow(1 - Math.pow(q, 2.6), 0.55);
          return Z.y(s.e - (s.e - s.a) * f) + 0.035 * GBFORM.welle(x + i * 3, k + i);
        },
        N = 40,
        F = [];
      for (let j = 0; j <= N; j++) {
        const x = vers - hw + (s.w * j) / N;
        F.push([x, linie(x)]);
      }
      // ---- the wall, course by course from the top (level) down into the ground
      K.phase(0);
      let zt = s.z + 0.03;
      const unten = U.prof(s.a) - 0.1;
      for (let c = 0; zt > unten && c < 9; c++) {
        const h = (c === 0 ? 0.085 : 0.1) + 0.035 * rnd(c, k + i * 7);
        let t = -0.02 - 0.2 * rnd(c, k + 40 + i);
        const G = GBFORM.laenge(F);
        while (t < G) {
          const l = 0.17 + 0.22 * rnd(Math.round(t * 100) + c * 77, k + i),
            m = punktAuf(F, t + l / 2),
            boden = U.prof(Z.a(m.y));
          if (zt > boden - 0.02 && t + l > 0.05) {
            const tiefe = 0.2 + 0.06 * rnd(Math.round(t * 90) + c, k + 3),
              j = Math.round(t * 1000) + c * 131 + i * 977 + k,
              vor = (rnd(j, 71) - 0.5) * 0.03 + (c === 0 ? 0.012 : 0);
            K.ball(
              'u_stein',
              [
                m.x - Math.sin(m.w) * (vor - tiefe * 0.36),
                m.y + Math.cos(m.w) * (vor - tiefe * 0.36),
                zt - h / 2 + (rnd(j, 72) - 0.5) * 0.008,
              ],
              l / 1.7,
              h / l,
              1,
              {
                s: [1, tiefe / l],
                rot: m.w + (rnd(j, 73) - 0.5) * 0.09,
                det: l > 0.26 ? 2 : 1,
                fuss: rim,
                u: {
                  f: 'fels',
                  k: j,
                  block: true,
                  weg: c ? { d: [Math.sin(m.w), -Math.cos(m.w)], oben: true } : null, // (the top course is seen from behind too)
                  hart: 11,
                  moos: 0.32 + 0.5 * rnd(j, 74) * (c ? 1 : 0.7),
                  ton: U.ton(o.stein, j),
                  fz: boden,
                  unter: 0.05,
                },
              }
            );
            Z.zahl.steine++;
            mauerT += l * tiefe * h * 2.2;
          }
          t += l + 0.008;
        }
        zt -= h - 0.004;
      }
      // ---- the bed behind it, level
      const P = [];
      for (const [x, y] of F) P.push([x, y - 0.1]);
      const yh = Z.y(s.e);
      for (let j = N; j >= 0; j -= 2) {
        const x = F[j][0],
          q = Math.abs((x - vers) / hw);
        P.push([
          x * (1 - 0.02 * q),
          yh - 0.1 - 0.14 * Math.sqrt(Math.max(0, 1 - q * q)) - 0.03 * GBFORM.welle(x * 1.3, k + 9),
        ]);
      }
      Z.boden('u_erde', P, { q: 0.28, saum: 0.1, auf: s.z - 0.035, hoch: 0.02, fuss: rim });
      // ---- herbs: each where it wants to stand – the dry ones up and at the wall's edge, mint and chives down where it is moist
      const oben = i === ST.length - 1,
        bett = Math.max(0.3, s.e - s.a),
        reihe = oben
          ? ['rosmarin', 'thymian', 'salbei', 'lavendel', 'thymian', 'rosmarin', 'salbei', 'lavendel']
          : ['schnittlauch', 'topf', 'schnittlauch', 'thymian', 'topf', 'schnittlauch', 'salbei'],
        ab = oben ? 0.48 : 0.42,
        m = Math.max(2, Math.floor((s.w * 0.84) / ab));
      for (let j = 0; j < m; j++) {
        const x = vers + ((j + 0.5) / m - 0.5) * s.w * 0.84 + (rnd(j, k + 50 + i) - 0.5) * 0.12,
          id = reihe[(j + i * 3) % reihe.length],
          y0 = linie(x),
          rand = id === 'thymian',
          y = rand
            ? y0 - 0.12
            : y0 - Math.min(bett * 0.5, 0.42) - (oben ? 0.12 * (j % 2) : 0) + (rnd(j, k + 51) - 0.5) * 0.08,
          kk = k * 13 + j * 7 + i * 101,
          gr = 0.86 + 0.3 * rnd(j, k + 52);
        if (id === 'topf') {
          topf(K, x, y, s.z - 0.015, 0.14, 0.23, rim, kk);
          Z.pflanze('minze', x, y, 0.92 * gr, kk, { auf: s.z + 0.19, fuss: rim });
        } else Z.pflanze(id, x, y, rand ? 1.02 * gr : gr, kk, { auf: s.z - 0.01, fuss: rim });
        // between them, at the edge: nasturtium trailing down over the wall, a cushion
        if (j < m - 1 && (j + i) % 2 === 0) {
          const xz = x + ((s.w * 0.84) / m) * 0.5;
          Z.pflanze(
            j % 4 === (i ? 0 : 2) ? 'kresse' : 'thymian',
            xz,
            linie(xz) - 0.09,
            0.82 + 0.3 * rnd(j, k + 54),
            kk + 40,
            {
              auf: s.z - 0.01,
              fuss: rim,
              hin: Math.PI / 2,
            }
          );
        }
        // the deep bed at the top has a second row behind, of the tall ones
        if (oben && bett > 0.7) {
          const xz = x + ((s.w * 0.84) / m) * 0.46,
            hinten = ['salbei', 'rosmarin', 'lavendel', 'fetthenne'][(j + i) % 4];
          if (Math.abs(xz - vers) < s.w * 0.4)
            Z.pflanze(
              hinten,
              xz,
              y0 - Math.min(bett * 0.86, 0.82) + 0.05 * (rnd(j, k + 55) - 0.5),
              0.84 + 0.3 * rnd(j, k + 56),
              kk + 60,
              {
                auf: s.z - 0.01,
                fuss: rim,
              }
            );
        }
        // the thyme hangs over the edge, a second cushion behind
        if (rand && oben) Z.pflanze('thymian', x + 0.2, y - 0.16, 0.8 * gr, kk + 3, { auf: s.z - 0.01, fuss: rim });
        const nm = { rosmarin: 0, salbei: 1, schnittlauch: 2, topf: 3, thymian: 4, lavendel: 5 }[id];
        if (nm != null && !schilder.includes(nm)) {
          schilder.push(nm);
          Z.schild(
            nm,
            x + 0.15,
            y - (rand ? 0.18 : 0.24),
            s.z + 0.03,
            -Math.PI / 2 + (rnd(j, k + 53) - 0.5) * 0.5,
            rim
          );
        }
      }
      K.fl('Garten', 'Kräutererde, mager, mit Sand', GBFORM.inhalt(P) * 0.25, 'm³');
    });
    // edging stones behind the uppermost bed, half in the ground
    const top = ST[ST.length - 1];
    for (let x = -top.w / 2 + 0.12, j = 0; x < top.w / 2 - 0.1; j++) {
      const r = 0.075 + 0.05 * rnd(j, k + 60);
      Z.stein(
        x + r,
        Z.y(top.e) -
          0.3 -
          0.16 * Math.sqrt(Math.max(0, 1 - Math.pow((2 * (x + r)) / top.w, 2))) +
          (rnd(j, k + 61) - 0.5) * 0.05,
        r,
        { k: j * 3 + k, tief: 0.4, hart: 7, moos: 0.6, ton: U.ton(o.stein, j + k), rot: (rnd(j, k + 62) - 0.5) * 0.8 }
      );
      x += r * 2.35;
    }
    // at the wall's foot, by the water: pebbles, a few stones, brooklime
    const fuss = [];
    for (let i = 0; i < Math.round(o.w * 17); i++) {
      const x = (rnd(i, k + 63) - 0.5) * o.w * 0.94;
      fuss.push([
        x,
        Z.y(0.46 + 0.24 * rnd(i, k + 64) + 0.5 * Math.pow(Math.abs((2 * x) / o.w), 3)),
        i % 7 === 0 ? 0.05 + 0.045 * rnd(i, k + 65) : 0.02 + 0.026 * rnd(i, k + 65),
        k + i,
      ]);
    }
    Z.kiesel(fuss);
    for (let j = 0; j < Math.round(o.w * 0.9); j++) {
      const x = ((j + 0.5) / Math.round(o.w * 0.9) - 0.5) * o.w * 0.86 + (rnd(j, k + 66) - 0.5) * 0.4;
      Z.pflanze(['bachbunge', 'segge', 'dotterblume'][j % 3], x, Z.y(0.6), 0.7 + 0.3 * rnd(j, k + 67), k + j * 5);
    }
    for (const sg of [-1, 1])
      for (let j = 0; j < 7; j++)
        Z.pflanze(
          'gras',
          sg * (o.w / 2 - 0.05 + 0.16 * rnd(j, k + 68)),
          Z.y(0.8 + 0.28 * j),
          0.6 + 0.45 * rnd(j, k + 69),
          k + j * 11 + (sg > 0 ? 500 : 0),
          { hin: Math.PI / 2 }
        );
    K.fl(
      'Garten',
      { kalk: 'Uferstein Muschelkalk, lagerhaft', sand: 'Uferstein Sandstein, lagerhaft', grau: 'Uferstein Findlinge' }[
        o.stein
      ],
      mauerT + Z.zahl.kg / 1000,
      't'
    );
    K.fl('Garten', 'Schiefertafeln für die Namen', schilder.length, 'Stück');
    Z.liste();
    B.drape = true;
    const hw = o.w / 2,
      bogen = [];
    for (let i = 0; i <= 12; i++)
      bogen.push([mix(-hw, hw, i / 12), Z.y(0.55 + 0.6 * Math.pow(Math.abs(i / 6 - 1), 3))]);
    for (let i = 12; i >= 0; i--)
      bogen.push([mix(-hw, hw, i / 12) * 0.98, Z.y(top.e + 0.42 - 0.2 * Math.pow(Math.abs(i / 6 - 1), 3))]);
    B.bareForm = bogen;
    B.top = 0.7;
    B.info = { ufer: { stufen: ST.length, hoch: Math.round((ganzHoch(ST) / ST.length) * 100) / 100 } };
  }
  const ganzHoch = ST => ST[ST.length - 1].z - U.prof(ST[0].a);
  // a point on a line at the length t: { x, y, w: the line's direction (rad) }
  function punktAuf(F, t) {
    let s = 0;
    for (let i = 0; i < F.length - 1; i++) {
      const l = Math.hypot(F[i + 1][0] - F[i][0], F[i + 1][1] - F[i][1]);
      if (s + l >= t || i === F.length - 2) {
        const q = (t - s) / (l || 1);
        return {
          x: mix(F[i][0], F[i + 1][0], q),
          y: mix(F[i][1], F[i + 1][1], q),
          w: Math.atan2(F[i + 1][1] - F[i][1], F[i + 1][0] - F[i][0]),
        };
      }
      s += l;
    }
    return { x: F[0][0], y: F[0][1], w: 0 };
  }
  // a terracotta pot with a rim, soil a finger below it
  function topf(K, x, y, z, r, h, fuss, k) {
    void k;
    K.pipe('ton', 'z', [x, y, z + h / 2 - 0.02], h, r, { r2: r * 0.7, seg: 18, fuss });
    K.pipe('ton', 'z', [x, y, z + h - 0.03], 0.045, r * 1.08, { seg: 18, fuss });
    K.pipe('gel_mutter', 'z', [x, y, z + h - 0.025], 0.01, r * 0.98, { seg: 16, cap: true, fuss });
    K.fl('Garten', 'Tontöpfe 28 cm, frostfest', 1, 'Stück');
  }
  // ---------------------------------------------------------------- the catalogue ----------------------------------------------------------------
  const steinWahl = { k: 'stein', name: 'Stein', def: 'kalk', opt: STEINE },
    lichtWahl = (sonnig, schattig) => ({
      k: 'licht',
      name: 'Platz',
      def: 'sonne',
      opt: [
        { id: 'sonne', name: 'sonnig', text: sonnig },
        { id: 'schatten', name: 'schattig', text: schattig },
      ],
    });
  const DATEN = [
    {
      id: 'ufer-steingarten',
      name: 'Steingarten am Bach',
      text: 'Große Steine halb im Hang, dazwischen Kies, Thymian, Mauerpfeffer, Hauswurz und Zwerg-Iris, unten am Wasser Farn und Dotterblume. Rückt von selbst ans Ufer.',
      w: 4,
      d: 2.4,
      gr: [
        ['klein', 2.6, 2],
        ['mittel', 4, 2.4],
        ['groß', 6.5, 2.6],
      ],
      lim: { w: [1.8, 9], d: [1.4, 3] },
      wahl: [steinWahl, lichtWahl('Thymian, Fetthenne, Nelken, Lavendel', 'Farn, Funkie, Segge, Moos')],
      bau: steingarten,
      rat: (B, quelle) => [
        [
          'tipp',
          'ufer-steingarten',
          `Steingarten am Bach: rund ${B.extra.ufer.t.toFixed(1).replace('.', ',')} Tonnen Stein – die großen zuerst, jeden ein Drittel eingraben.`,
          'Zwei Leute rollen Steine bis etwa 100 kg mit Brechstange und Brett; größere legt ein kleiner Bagger. Unter die Steine eine Handbreit Schotter, damit der Frost sie nicht hebt. Alle in dieselbe Richtung lagern, wie sie im Bruch liegen. Der Boden darf mager sein: Thymian, Mauerpfeffer und Hauswurz faulen in guter Erde.',
        ],
        [
          'hint',
          'ufer-frei',
          'Das Bachbett bleibt frei: kein Stein schmaler als das Wasser, nichts fest im Bett.',
          `Beim Hochwasser braucht der Graben seine ganze Breite. Größere Steine am Ufer vorher mit der unteren Wasserbehörde besprechen; im Randstreifen kein Dünger, keine Pflanzenschutzmittel (${quelle}).`,
        ],
      ],
    },
    {
      id: 'ufer-kraeuter',
      name: 'Kräuterufer in Stufen',
      text: 'Kleine Trockenmauern in der Böschung, dahinter ebene Beete: oben Rosmarin, Salbei und Lavendel, unten Schnittlauch und Minze im Topf, Kapuzinerkresse hängt über die Mauer; kleine Schiefertafeln mit den Namen.',
      w: 4,
      d: 2.8,
      gr: [
        ['klein', 2.6, 2.8],
        ['mittel', 4, 2.8],
        ['groß', 6, 2.8],
      ],
      lim: { w: [2, 8], d: [2.8, 2.8] },
      wahl: [steinWahl],
      bau: kraeuter,
      rat: (B, quelle) => [
        [
          'tipp',
          'ufer-kraeuter',
          `Kräuterufer: ${B.extra.ufer.stufen} Stufen, jede ${Math.round(B.extra.ufer.hoch * 100)} cm hoch – trocken gemauert, ohne Mörtel.`,
          'Die unterste Lage eine Handbreit eingraben und auf Schotter setzen, jede Mauer um 10 bis 15 % nach hinten neigen, die Fugen versetzen, jeden vierten Stein als Binder tief in den Hang. Dahinter Kies, dann magere Erde mit einem Drittel Sand. Oben trocknet es schnell: Rosmarin, Salbei, Thymian, Lavendel. Unten bleibt es feucht: Schnittlauch, Minze – sie im Topf, sonst überwuchert sie alles.',
        ],
        [
          'hint',
          'ufer-fest',
          'Mauern in der Böschung: vorher die untere Wasserbehörde fragen.',
          `Der Bach braucht seinen Querschnitt für Hochwasser, und das Ufer gehört zum Gewässerrandstreifen: im Außenbereich 10 m, im Ort 5 m. Dort nicht düngen und keine Pflanzenschutzmittel verwenden – Kräuter brauchen beides nicht (${quelle}).`,
        ],
      ],
    },
  ];
  // the other half of the shelf: wild herbs, stepping stones, a bridge, a bench, lights … (gb_bachdinge.js)
  DATEN.push(...BACHDINGE({ familie, frei, geroell, topf, punktAuf, VORN, steinWahl, lichtWahl }).DATEN);
  const typen = (H, KLEIN) =>
    DATEN.map(e => ({
      id: e.id,
      name: e.name,
      gruppe: 'Am Bach',
      kind: 'klein',
      fl: true,
      text: e.text,
      def: Object.assign(
        H({
          w: e.w,
          d: e.d,
          h: e.h || 0.5,
          dach: 'pergola',
          neig: 0,
          ueb: 0,
          farbe: 'natur',
          innen: e.id,
          regen: false,
        }),
        Object.fromEntries((e.wahl || []).map(q => [q.k, q.def]))
      ),
      gr: e.gr,
      lim: Object.assign({ h: [e.h || 0.5, e.h || 0.5] }, e.lim),
      fest: KLEIN,
      pflock: null,
      wahl: e.wahl || [],
      ufer: Object.assign({ vorn: VORN, rat: e.rat }, e.ufer),
      flora: true, // plants that change with the season (gb_3d.js builds it anew when the week changes)
    }));
  // ---------------------------------------------------------------- ready-made corners at the brook ----------------------------------------------------------------
  // Falko, 23.12.2026: „noch mehr vorgefertigte Designs“ – one click, several things side by side along the bank, each its own afterwards.
  // [type, its middle along the brook, options …]; the frame of a corner lies two metres beside the brook's middle, x along it, y to the water
  const gruppe = (id, name, text, breit, L) => ({
    id: 'bach-' + id,
    name,
    text,
    az: 270,
    ufer: { vorn: 0, breit },
    items: L.map(([typ, x, o]) => {
      const T = DATEN.find(e => e.id === 'ufer-' + typ),
        d = (o && o.d) || T.d,
        U0 = Object.assign({ vorn: VORN }, T.ufer);
      return [T.id, x, 2 - (U0.quer ? U0.versatz || 0 : U0.vorn + d / 2), 0, o || {}];
    }),
  });
  const gruppen = [
    gruppe(
      'abend',
      'Abend am Bach',
      'Bank mit Decke und Laterne, davor plätschert eine kleine Stufe, daneben Kerzen im Wasser: hinsetzen, zuhören, dem Licht auf dem Bach zusehen.',
      8.4,
      [
        ['bank', -2.6, { w: 3.2 }],
        ['stufe', 0.55, { w: 2.8 }],
        ['lichter', 3.0, { w: 2.4 }],
      ]
    ),
    gruppe(
      'kinder',
      'Spielbach',
      'Ein Wasserrad, das der Bach dreht, Trittsteine zum Hinüberhüpfen, eine Stufe, an der man Schiffchen fahren lässt, und eine Vogeltränke.',
      7.9,
      [
        ['rad', -3.1, { w: 1.6 }],
        ['tritte', -1.35, { w: 1.4 }],
        ['stufe', 0.9, { w: 2.8 }],
        ['traenke', 3.15, { w: 1.5 }],
      ]
    ),
    gruppe(
      'bluete',
      'Blühendes Ufer',
      'Steingarten mit Polstern, ein bemooster Wurzelstock mit Farn, daneben Mädesüß, Weiderich und Vergissmeinnicht – von April bis Oktober blüht etwas.',
      8.5,
      [
        ['steingarten', -2.55, { w: 3.3 }],
        ['wurzel', 0.6, { w: 2.8 }],
        ['wild', 3.15, { w: 2.2 }],
      ]
    ),
    gruppe(
      'steg',
      'Über den Bach',
      'Die Bohlenbrücke mit Laternen, links Steine und Thymian, rechts Kräuter bis ans Wasser.',
      6.9,
      [
        ['steingarten', -2.15, { w: 2.6 }],
        ['bruecke', 0, {}],
        ['wild', 2.15, { w: 2.6 }],
      ]
    ),
  ];
  return { typen, klein: Object.fromEntries(DATEN.map(e => [e.id, e.bau])), ganz: {}, DATEN, gruppen };
})();
