// ===================== natur-linien 1e: ferns in the joints and ivy on walls and fences (LINIENFARN, pure) =====================
// A fern is a bunch of fronds that arch out of a joint, each a strip folded along its rib and bent down by its weight; ivy is leaf over leaf close to
// what it climbs, thick at the foot, running out in shoots at its edge, over the top where it has got that far. The picture 'mauer' (photos of single
// leaves put together, tools/garten/linien_laub.py): a buckler fern's frond, two of the maidenhair spleenwort, ivy from the front, an ivy shoot.
// Material ln_laub:ef (evergreen).
//   LINIENFARN(W) → { farn, efeu }   W: the kit of gb_linie.js
import { GBFORM } from './gb_form.js';
export const LINIENFARN = W => {
  const { ecke, karte, zelle, rnd, pm, mix, mal, clamp, eins, kreuz, TAU } = W;
  const halbe = i => {
    const z = zelle(1, 0);
    return [mix(z[0], z[2], i / 2 + 0.004), z[1], mix(z[0], z[2], i / 2 + 0.496), z[3]];
  };
  const Z = { wedel: zelle(0, 0), streif: [halbe(0), halbe(1)], efeu: zelle(0, 1), trieb: zelle(1, 1) },
    GRUEN = [1.12, 1.24, 0.98];
  // one frond from P in the direction `hin`, l long, b broad, bent down by `bogen`; seen from both sides
  function wedel(N, P, hin, l, b, Zl, c, bogen, m = 4) {
    const quer = eins(kreuz(hin, Math.abs(hin[2]) > 0.96 ? [1, 0, 0] : [0, 0, 1])),
      R = [];
    let p = P,
      d = hin;
    for (let i = 0; i <= m; i++) {
      const t = i / m,
        auf = eins(kreuz(quer, d)), // the upper side
        f = 0.16 * b, // … folded: its rib lies lower than its edges
        mm = (Zl[0] + Zl[2]) / 2,
        v = mix(Zl[1], Zl[3], t),
        cc = mal(c, 0.72 + 0.34 * t),
        an = (s, h) => [0, 1, 2].map(x => p[x] + quer[x] * s * b * 0.5 + auf[x] * h);
      R.push([
        [an(-1, f), eins([0, 1, 2].map(x => auf[x] * 0.8 + quer[x] * 0.4 + (x === 2 ? 0.25 : 0))), [Zl[0], v], cc],
        [an(0, 0), eins([0, 1, 2].map(x => auf[x] + (x === 2 ? 0.25 : 0))), [mm, v], mal(cc, 0.94)],
        [an(1, f), eins([0, 1, 2].map(x => auf[x] * 0.8 - quer[x] * 0.4 + (x === 2 ? 0.25 : 0))), [Zl[2], v], cc],
      ]);
      if (i === m) break;
      d = eins([d[0], d[1], d[2] - (bogen * (0.35 + 1.3 * t)) / m]);
      p = [0, 1, 2].map(x => p[x] + (d[x] * l) / m);
    }
    for (let i = 0; i < m; i++)
      for (const j of [0, 1]) {
        const a = R[i][j],
          e = R[i][j + 1],
          g = R[i + 1][j + 1],
          h = R[i + 1][j];
        for (const q of [a, e, g, a, g, h]) ecke(N, ...q);
        for (const q of [a, g, e, a, h, g]) ecke(N, ...q);
      }
  }
  // a fern at P: n the way out of the wall (level); art 'streif' (small, in a joint) or 'wurm' (at the foot, upright and arching)
  function farn(N, P, n, k, art, gr = 1) {
    const w0 = Math.atan2(n[1], n[0]),
      wurm = art === 'wurm',
      m = wurm ? 7 + Math.floor(rnd(k, 1) * 3) : 8 + Math.floor(rnd(k, 1) * 4),
      hell = 0.88 + 0.22 * rnd(k, 2);
    for (let i = 0; i < m; i++) {
      const kk = k + i * 1.7,
        w = w0 + ((i + 0.5) / m - 0.5) * (wurm ? 4.2 : 2.9) + pm(kk, 3) * 0.24,
        steil = wurm ? 0.95 + 0.3 * rnd(kk, 4) : 0.1 + 0.75 * rnd(kk, 4),
        l = gr * (wurm ? 0.3 + 0.13 * rnd(kk, 5) : 0.09 + 0.07 * rnd(kk, 5)),
        hin = [Math.cos(w) * Math.cos(steil), Math.sin(w) * Math.cos(steil), Math.sin(steil)],
        c = mal(GRUEN, hell * (0.88 + 0.24 * rnd(kk, 6)));
      wedel(
        N,
        [P[0] + Math.cos(w) * 0.012, P[1] + Math.sin(w) * 0.012, P[2]],
        hin,
        l,
        l * (wurm ? 0.4 : 0.22),
        wurm ? Z.wedel : Z.streif[i % 2],
        c,
        wurm ? 1.5 + 0.6 * rnd(kk, 7) : 0.9 + 0.7 * rnd(kk, 7),
        wurm ? 5 : 3
      );
    }
    return m;
  }
  // ivy on something that stands along the way: at(u) → { x, y, nx, ny }, from a to e, h high, halb(v): half its thickness at the height v; deckung 0 … 1 how much
  // of it is overgrown; seiten: [1, −1] unless only one is free; → square metres
  function efeu(N, X) {
    const { at, a, e, h, halb, k } = X,
      deckung = X.deckung ?? 0.6,
      gross = X.gross ?? 0.3,
      G = e - a,
      // how high it has climbed at u, on the side s: a slow wave, thick in some places, bare stone in others
      hoehe = (u, s) =>
        h *
        clamp(
          deckung * 1.25 +
            0.95 * GBFORM.welle(u * 0.62 + s * 3.7 + k * 0.13, 11) +
            0.22 * GBFORM.welle(u * 2.9 - s, 12) -
            0.12,
          0,
          1.5
        ),
      n = Math.round(G * h * (X.dichte ?? 46));
    let da = 0;
    for (const s of X.seiten || [1, -1]) {
      for (let i = 0; i < n; i++) {
        const kk = k * 3 + i * 1.3 + (s > 0 ? 0 : 5000),
          u = a + G * ((i + rnd(kk, 1)) / n),
          v = h * rnd(kk, 2) * 1.02,
          H = hoehe(u, s);
        if (v > H) continue;
        da++;
        const q = at(clamp(u, a + 0.05, e - 0.05)),
          n0 = [q.nx * s, q.ny * s, 0],
          ab = 0.02 + 0.055 * rnd(kk, 3) * clamp((H - v) / 0.3, 0.25, 1),
          y = s * (halb(v) + ab),
          g = gross * (0.72 + 0.5 * rnd(kk, 4)) * 0.5,
          wi = pm(kk, 5) * 0.7,
          ki = pm(kk, 6) * 0.42 + 0.14,
          kq = pm(kk, 7) * 0.4,
          tq = [-q.ny * s, q.nx * s, 0],
          a0 = [0, 1, 2].map(x => tq[x] * Math.cos(wi) + (x === 2 ? Math.sin(wi) : 0)),
          b0 = [0, 1, 2].map(x => -tq[x] * Math.sin(wi) + (x === 2 ? Math.cos(wi) : 0)),
          a1 = eins([0, 1, 2].map(x => a0[x] * Math.cos(kq) + n0[x] * Math.sin(kq))),
          b1 = eins([0, 1, 2].map(x => b0[x] * Math.cos(ki) - n0[x] * Math.sin(ki))),
          nk = kreuz(a1, b1),
          vz = nk[0] * n0[0] + nk[1] * n0[1] < 0 ? -1 : 1,
          f = (0.62 + 0.42 * rnd(kk, 8)) * (0.72 + 0.32 * clamp(v / 0.5, 0, 1)),
          c = mal(GRUEN, f);
        karte(
          N,
          [q.x + q.nx * y, q.y + q.ny * y, Math.max(v, g * 0.55)],
          mal(a1, g),
          mal(b1, g),
          eins([0, 1, 2].map(x => n0[x] * 0.62 + nk[x] * vz * 0.5 + (x === 2 ? 0.34 : 0))),
          Z.efeu,
          mal(c, 0.86),
          mal(c, 1.08),
          !!X.durch // (on a fence one sees it from behind, too)
        );
      }
      // shoots at its edge: up the stone, or over the top
      const m = Math.round(G * 3.4);
      for (let i = 0; i < m; i++) {
        const kk = k * 5 + i * 2.1 + (s > 0 ? 0 : 7000),
          u = a + G * ((i + rnd(kk, 11)) / m),
          H = hoehe(u, s);
        if (H < 0.08) continue;
        const q = at(clamp(u, a + 0.05, e - 0.05)),
          v = Math.min(H, h),
          n0 = [q.nx * s, q.ny * s, 0],
          tq = [-q.ny * s, q.nx * s, 0],
          l = 0.2 + 0.16 * rnd(kk, 12),
          frei = H > h, // it has reached the top: shoots stand out into the air
          wi = pm(kk, 13) * 1.05,
          auf = eins(
            [0, 1, 2].map(
              x => tq[x] * Math.sin(wi) + n0[x] * (frei ? 0.55 * rnd(kk, 14) : 0.04) + (x === 2 ? Math.cos(wi) : 0)
            )
          ),
          quer = eins(kreuz(auf, n0)),
          y = s * (halb(v) + 0.02);
        karte(
          N,
          [0, 1, 2].map(x => [q.x + q.nx * y, q.y + q.ny * y, v - 0.03][x] + auf[x] * l * 0.45),
          mal(quer, l * 0.5),
          mal(auf, l * 0.5),
          eins([0, 1, 2].map(x => n0[x] * 0.7 + (x === 2 ? 0.6 : 0))),
          Z.trieb,
          mal(GRUEN, 0.86),
          mal(GRUEN, 1.16),
          true
        );
      }
    }
    // over the top
    const mo = Math.round(G * 13);
    for (let i = 0; i < mo; i++) {
      const kk = k * 7 + i * 1.9 + 9000,
        u = a + G * ((i + rnd(kk, 21)) / mo),
        H = Math.max(hoehe(u, 1), hoehe(u, -1));
      if (H < h * 1.02) continue;
      const q = at(clamp(u, a + 0.05, e - 0.05)),
        s = hoehe(u, 1) >= hoehe(u, -1) ? 1 : -1,
        weit = clamp((H - h) / (h * 0.3), 0, 1), // how far across it has come
        y = s * halb(h) * (1 - 2 * weit * rnd(kk, 22)),
        g = gross * (0.7 + 0.5 * rnd(kk, 23)) * 0.5,
        w = rnd(kk, 24) * TAU,
        kipp = X.durch ? 1.5 : 0.45, // (on a fence there is nothing to lie on)
        n0 = eins([pm(kk, 25) * kipp + q.nx * s * 0.2, pm(kk, 26) * kipp + q.ny * s * 0.2, 1]),
        a1 = eins(kreuz([Math.cos(w), Math.sin(w), 0], n0)),
        b1 = kreuz(n0, a1),
        c = mal(GRUEN, 0.86 + 0.3 * rnd(kk, 27));
      da++;
      karte(
        N,
        [q.x + q.nx * y, q.y + q.ny * y, h + 0.02 + 0.05 * rnd(kk, 28)],
        mal(a1, g),
        mal(b1, g),
        n0,
        Z.efeu,
        mal(c, 0.95),
        mal(c, 1.05),
        !!X.durch
      );
    }
    return da * gross * gross * 0.5;
  }
  return { farn, efeu };
};
