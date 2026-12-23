// ===================== natur-linien 1d: shrubs that grow as they like, a dead-wood hedge, climbers on a fence (LINIENBUSCH, pure) =====================
// A hedge nobody cuts is a row of single shrubs: each its own kind, its own height, stems from one foot, the crown in lobes round their tips; leaves in
// tufts and long arching shoots, flowers and berries where that kind has them, at its time of the year. The leaves are the picture 'wild' (photos of
// single leaves put together, tools/garten/linien_laub.py), a colour at every corner; what flowers in one month is one draw call
// (materials ln_laub:so, ln_bluet:fr · ma · ju · ro, ln_beere:he – gb_linie_bild.js says when each is seen).
//   LINIENBUSCH(W) → { ARTEN, RANKEN, busch, wild, benjes, ranke }   W: the kit of gb_linie.js
import { GBFORM } from './gb_form.js';
/* prettier-ignore */
const ARTEN = {
  // h: how high beside the hedge's own height, b: how broad for its height, neig: how far the stems lean out, haengt: how much the shoots arch over, blatt: a tuft (m),
  // laub: tone; bl: flowers { wann, z: the picture, g: size (m), n: how many a m² of crown, ton }, fr: fruit
  holunder: { name: 'Schwarzer Holunder', h: 1.12, b: 0.95, neig: 0.5, haengt: 0.35, blatt: 0.46, laub: [0.88, 0.94, 0.86], bl: { wann: 'ju', z: 'dolde', g: 0.2, n: 8.2, ton: [1.55, 1.5, 1.2] }, fr: { z: 'beeren', g: 0.13, n: 4, ton: [0.05, 0.03, 0.06] } },
  wildrose: { name: 'Hundsrose', h: 0.82, b: 1.25, neig: 0.75, haengt: 0.95, blatt: 0.34, laub: [0.98, 1, 0.95], bl: { wann: 'ju', z: 'rosen', g: 0.27, n: 13.5, ton: [1.55, 1.12, 1.28] }, fr: { z: 'beeren', g: 0.11, n: 8, ton: [0.9, 0.07, 0.03] } },
  pfeifenstrauch: { name: 'Falscher Jasmin', h: 1, b: 0.85, neig: 0.42, haengt: 0.6, blatt: 0.38, laub: [1.08, 1.08, 0.9], bl: { wann: 'ju', z: 'rosen', g: 0.28, n: 13.5, ton: [1.6, 1.6, 1.5] } },
  flieder: { name: 'Flieder', h: 1.08, b: 0.82, neig: 0.34, haengt: 0.2, blatt: 0.42, laub: [0.86, 0.98, 0.95], bl: { wann: 'ma', z: 'rispe', g: 0.25, n: 10.5, ton: [0.78, 0.5, 1.15], auf: true } },
  weigelie: { name: 'Weigelie', h: 0.78, b: 1.1, neig: 0.6, haengt: 0.85, blatt: 0.33, laub: [1.02, 1, 0.85], bl: { wann: 'ma', z: 'rosen', g: 0.23, n: 16.5, ton: [1.5, 0.62, 0.85] } },
  schneeball: { name: 'Gewöhnlicher Schneeball', h: 0.98, b: 0.92, neig: 0.45, haengt: 0.4, blatt: 0.42, laub: [1.02, 1.05, 0.9], bl: { wann: 'ma', z: 'dolde', g: 0.15, n: 12, ton: [1.6, 1.62, 1.5] }, fr: { z: 'beeren', g: 0.12, n: 7, ton: [0.95, 0.06, 0.04] } },
  felsenbirne: { name: 'Felsenbirne', h: 1.12, b: 0.8, neig: 0.36, haengt: 0.45, blatt: 0.34, laub: [1.08, 0.94, 0.95], bl: { wann: 'fr', z: 'rosen', g: 0.24, n: 18, ton: [1.6, 1.6, 1.55] } },
  hasel: { name: 'Haselnuss', h: 1.15, b: 0.9, neig: 0.4, haengt: 0.4, blatt: 0.5, laub: [1.06, 1.1, 0.82] },
  spiere: { name: 'Spierstrauch', h: 0.62, b: 1.25, neig: 0.7, haengt: 1.15, blatt: 0.27, laub: [1.05, 1.08, 0.95], bl: { wann: 'ma', z: 'dolde', g: 0.085, n: 51, ton: [1.6, 1.62, 1.55] } },
  kornelkirsche: { name: 'Kornelkirsche', h: 1.05, b: 0.9, neig: 0.42, haengt: 0.3, blatt: 0.36, laub: [0.92, 1.02, 0.9], bl: { wann: 'fr', z: 'dolde', g: 0.06, n: 39, ton: [1.7, 1.25, 0.12] }, fr: { z: 'beeren', g: 0.09, n: 4, ton: [0.8, 0.05, 0.04] } },
};
// what climbs on a fence: its leaves' tone, the picture and size of its flowers, their colours, how many
/* prettier-ignore */
const RANKEN = {
  rosen: { name: 'Kletterrosen', laub: [0.86, 0.98, 0.92], z: 'rosen', g: 0.27, wann: 'ro', toene: [[1.55, 0.72, 0.95], [1.62, 1.42, 1.36], [1.45, 0.42, 0.58]], viel: 1 },
  waldrebe: { name: 'Clematis', laub: [1.02, 1.05, 0.9], z: 'rose', g: 0.12, wann: 'ro', toene: [[0.5, 0.36, 1.2], [0.95, 0.5, 1.15], [1.4, 1.35, 1.6]], viel: 1.7 },
};
export const LINIENBUSCH = W => {
  const { ecke, karte, zelle, rohr, rundpfosten, rnd, pm, mix, mix3, mal, clamp, eins, kreuz, minus, TAU } = W;
  // the cells of the picture 'wild'
  const Z = {
      busch: zelle(0, 0),
      trieb: zelle(1, 0),
      rosen: zelle(0, 1),
      dolde: zelle(2, 2, 4),
      rispe: zelle(3, 2, 4),
      beeren: zelle(2, 3, 4),
      rose: zelle(3, 3, 4),
    },
    LAUB = [1.32, 1.2, 1.4], // the picture's leaves in June light
    KERN = [0.2, 0.7]; // a dense place in the picture 'hecke' (its hornbeam tuft)
  // two axes of a card that lies across n, turned by wi
  const achsen = (n, wi) => {
    const hochw = eins(minus([0, 0, 1], mal(n, n[2] * 0.98))),
      quer = eins(kreuz(hochw, n)),
      e1 = eins([0, 1, 2].map(x => quer[x] * Math.cos(wi) + hochw[x] * Math.sin(wi)));
    return [e1, eins(kreuz(n, e1))];
  };
  // one shrub. X.N: the nets, q: its foot { x, y }, A: its kind, H: its height, k: its seed; o: { staemme, dicht, bluete }
  function busch(X, q, A, H, k, o = {}) {
    const rinde = X.N('ln_rinde', 2),
      laub = X.N('ln_laub:so', 2),
      R = (H * A.b) / 2,
      nS = o.staemme || 5 + Math.floor(rnd(k, 1) * 3),
      LAPPEN = [{ x: 0, y: 0, z: H * 0.52, r: R * 0.74, h: H * 0.4 }],
      az0 = rnd(k, 2) * TAU;
    // ---- stems, each leaning its own way, three twigs at each ----
    for (let i = 0; i < nS; i++) {
      const kk = k + i * 7.3,
        az = az0 + (TAU * i) / nS + pm(kk, 3) * 0.5,
        w = R * (0.35 + 0.45 * rnd(kk, 4)) * clamp(A.neig * 1.9, 0.55, 1.25),
        hh = H * (0.62 + 0.26 * rnd(kk, 5)),
        P = [0, 0.3, 0.6, 0.85, 1].map(t => [
          q.x + Math.cos(az) * (0.05 + w * (0.25 * t + 0.75 * t * t)) + 0.03 * pm(kk + t * 9, 6) * H * t,
          q.y + Math.sin(az) * (0.05 + w * (0.25 * t + 0.75 * t * t)) + 0.03 * pm(kk + t * 9, 7) * H * t,
          -0.03 + hh * (t * (1 + 0.18 * A.haengt) - 0.18 * A.haengt * t * t * t),
        ]),
        r0 = 0.0085 * H * (0.7 + 0.6 * rnd(kk, 8)),
        c = mal(mix3([0.55, 0.46, 0.5], [0.86, 0.74, 0.8], rnd(kk, 9)), 0.85),
        holz = { um: 2, lang: 1.5, ton: c, zu: [false, false] };
      rohr(
        rinde,
        P,
        [1, 0.82, 0.62, 0.42, 0.2].map(f => r0 * f),
        Object.assign({ n: 5, k: kk, kr: 0.05, u: rnd(kk, 10), v: rnd(kk, 11) * 3 }, holz)
      );
      for (let j = 0; j < 3; j++) {
        const z = kk + j * 2.1,
          S = P[1 + j],
          b = az + pm(z, 12) * 1.3,
          l = H * (0.2 + 0.16 * rnd(z, 13)),
          an = (f, h) => [S[0] + Math.cos(b) * l * f, S[1] + Math.sin(b) * l * f, S[2] + l * h];
        rohr(
          rinde,
          [S, an(0.5, 0.42), an(0.95, 0.8 - 0.4 * A.haengt)],
          [r0 * 0.4, r0 * 0.26, r0 * 0.1],
          Object.assign({ n: 3, k: z, u: rnd(z, 14), v: 0 }, holz)
        );
      }
      const E = P[4],
        M = P[2];
      LAPPEN.push({
        x: E[0] - q.x,
        y: E[1] - q.y,
        z: clamp(E[2] * 0.97, H * 0.34, H * 0.84),
        r: R * (0.36 + 0.2 * rnd(kk, 15)),
        h: H * (0.17 + 0.1 * rnd(kk, 16)),
      });
      if (rnd(kk, 17) < 0.75)
        LAPPEN.push({
          x: M[0] - q.x + Math.cos(az) * R * 0.42,
          y: M[1] - q.y + Math.sin(az) * R * 0.42,
          z: H * (0.26 + 0.16 * rnd(kk, 18)),
          r: R * (0.34 + 0.14 * rnd(kk, 19)),
          h: H * 0.18,
        });
    }
    // ---- places on the crown: on every lobe, where no other lobe covers them ----
    const frei = (x, y, z, i) =>
        LAPPEN.every(
          (L, j) => j === i || ((x - L.x) / L.r) ** 2 + ((y - L.y) / L.r) ** 2 + ((z - L.z) / L.h) ** 2 > 0.72
        ),
      stelle = (i, u, v, f) => {
        const L = LAPPEN[i],
          cz = 1 - 1.62 * u, // … down to its shaded underside
          sz = Math.sqrt(Math.max(0, 1 - cz * cz)),
          a = v * TAU,
          d = [Math.cos(a) * sz, Math.sin(a) * sz, cz],
          x = L.x + d[0] * L.r * f,
          y = L.y + d[1] * L.r * f,
          z = L.z + d[2] * L.h * f;
        return z > 0.06 ? { x, y, z, n: eins([d[0] / L.r, d[1] / L.r, d[2] / L.h]), frei: frei(x, y, z, i) } : null;
      },
      grund = A.laub.map((v, j) => v * LAUB[j] * (0.9 + 0.2 * rnd(k, 20))),
      // light in a crown: dark inside and below
      hell = (p, tief) => (0.34 + 0.66 * Math.pow(clamp(p.z / (H * 0.85), 0, 1), 0.8)) * mix(0.5, 1.08, tief),
      da = [],
      kern = X.N('ln_kern:sk', 2);
    let flaeche = 0;
    // … and a dark body in every lobe: it fills the inside and throws the shadow
    LAPPEN.forEach((L, i) => {
      const f = i ? 0.56 : 0.72,
        punkt = (a, b) => {
          const w = (TAU * a) / 7,
            h = -Math.PI / 2 + (Math.PI * b) / 4,
            d = [Math.cos(w) * Math.cos(h), Math.sin(w) * Math.cos(h), Math.sin(h)],
            z = Math.max(0.05, L.z + d[2] * L.h * f);
          return [
            [q.x + L.x + d[0] * L.r * f, q.y + L.y + d[1] * L.r * f, z],
            eins([d[0] / L.r, d[1] / L.r, d[2] / L.h]),
            [KERN[0] + (a % 2) * 0.13, KERN[1] + (b % 2) * 0.13],
            mal(grund, 0.3 * (0.35 + 0.65 * clamp(z / (H * 0.85), 0, 1))),
          ];
        };
      for (let a = 0; a < 7; a++)
        for (let b = 0; b < 4; b++) {
          const E = [punkt(a, b), punkt(a + 1, b), punkt(a + 1, b + 1), punkt(a, b + 1)];
          for (const j of b === 0 ? [0, 2, 3] : b === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]) ecke(kern, ...E[j]);
        }
    });
    LAPPEN.forEach((L, i) => {
      const F = TAU * L.r * (L.r + L.h) * 0.8,
        m = Math.max(4, Math.round((F / (A.blatt * A.blatt)) * 2.1 * (o.dicht || 1)));
      for (let j = 0; j < m; j++) {
        const kk = k + i * 41.7 + j * 1.37,
          tief = rnd(kk, 21),
          p = stelle(i, rnd(kk, 22), (j + rnd(kk, 23) * 0.6) / m, 0.72 + 0.32 * tief);
        if (!p || (!p.frei && tief > 0.35)) continue;
        if (p.frei) flaeche += F / m;
        const g = A.blatt * (0.78 + 0.44 * rnd(kk, 24)) * 0.5,
          n = p.n,
          [e1, e2] = achsen(n, pm(kk, 25) * 2.6),
          ki = pm(kk, 26) * 0.75,
          kq = pm(kk, 27) * 0.6,
          b2 = eins([0, 1, 2].map(x => e2[x] * Math.cos(ki) + n[x] * Math.sin(ki))),
          a2 = eins([0, 1, 2].map(x => e1[x] * Math.cos(kq) + n[x] * Math.sin(kq))),
          c0 = mal(grund, hell(p, tief) * (0.88 + 0.24 * rnd(kk, 28)));
        karte(
          laub,
          [q.x + p.x, q.y + p.y, p.z],
          mal(a2, g),
          mal(b2, g),
          eins([n[0] * 0.75, n[1] * 0.75, n[2] * 0.75 + 0.42]),
          Z.busch,
          mal(c0, 0.88),
          mal(c0, 1.1),
          true
        );
        if (p.frei && tief > 0.5) da.push({ p, kk });
      }
    });
    // ---- long shoots that stand out and bend over: what makes its outline ----
    for (let j = 0; j < Math.round(da.length * 0.42); j++) {
      const { p, kk: k0 } = da[Math.floor(rnd(k + j, 29) * da.length)],
        kk = k0 + j;
      if (p.n[2] < -0.1) continue;
      const l = A.blatt * (0.85 + 0.6 * rnd(kk, 30)),
        s = 0.5 + 0.5 * A.haengt,
        auf = eins([
          p.n[0] * s + pm(kk, 31) * 0.35,
          p.n[1] * s + pm(kk, 32) * 0.35,
          0.95 - 0.55 * A.haengt + 0.3 * p.n[2],
        ]),
        w = rnd(kk, 33) * TAU,
        quer = eins(kreuz(auf, [Math.cos(w), Math.sin(w), 0.15])),
        c0 = mal(grund, (0.72 + 0.34 * clamp(p.z / H, 0, 1)) * (0.9 + 0.25 * rnd(kk, 34)));
      karte(
        laub,
        [q.x + p.x + auf[0] * l * 0.34, q.y + p.y + auf[1] * l * 0.34, p.z + auf[2] * l * 0.34],
        mal(quer, l * 0.5),
        mal(auf, l * 0.5),
        eins([p.n[0] * 0.5, p.n[1] * 0.5, 0.85]),
        Z.trieb,
        mal(c0, 0.8),
        mal(c0, 1.05),
        true
      );
    }
    // ---- flowers and berries on the outside, most where the light is ----
    for (const b of [A.bl, A.fr]) {
      if (!b || !da.length) continue;
      const N = X.N(b === A.bl ? 'ln_bluet:' + b.wann : 'ln_beere:he', 2),
        m = Math.round(flaeche * b.n * (o.bluete ?? 1));
      for (let j = 0; j < m; j++) {
        const kk = k + 500 + j * 1.71 + (b === A.bl ? 0 : 900),
          i = Math.floor(rnd(kk, 35) * LAPPEN.length),
          p = stelle(i, Math.pow(rnd(kk, 36), 1.25) * 0.82, rnd(kk, 37), 1.0 + 0.07 * rnd(kk, 38));
        if (!p || !p.frei) continue;
        const g = b.g * (0.75 + 0.5 * rnd(kk, 39)) * 0.5,
          // umbels lie flat towards the sky, panicles stand up, sprays look outwards, berries hang
          n = b.auf
            ? p.n
            : eins([p.n[0] + pm(kk, 40) * 0.3, p.n[1] + pm(kk, 41) * 0.3, p.n[2] + (b.z === 'dolde' ? 0.75 : 0.15)]),
          wi = b.auf ? pm(kk, 42) * 0.35 : b.z === 'beeren' ? Math.PI + pm(kk, 42) * 0.5 : rnd(kk, 42) * TAU,
          [e1, e2] = achsen(n, wi),
          c0 = mal(b.ton, (0.72 + 0.34 * clamp(p.z / H, 0, 1)) * (0.86 + 0.24 * rnd(kk, 43)));
        karte(
          N,
          [q.x + p.x + p.n[0] * 0.03, q.y + p.y + p.n[1] * 0.03, p.z + p.n[2] * 0.03],
          mal(e1, g),
          mal(e2, g),
          eins([n[0] * 0.6, n[1] * 0.6, n[2] * 0.6 + 0.5]),
          Z[b.z],
          mal(c0, 0.9),
          c0,
          b.auf
        );
      }
    }
    return flaeche;
  }

  // ---------------------------------------------------------------- a hedge that flowers ----------------------------------------------------------------
  function wild(X, a, e, k) {
    const { W: Wg, b, h } = X,
      out = [],
      // no two neighbours alike, every kind before one comes again
      topf = Object.keys(ARTEN)
        .map((id, j) => [rnd(k * 31 + j, 51), id])
        .sort((p, q) => p[0] - q[0])
        .map(p => p[1]);
    let s = a,
      F = 0;
    for (let i = 0; s < e - 0.1 && i < 200; i++) {
      const id = topf[i % topf.length],
        A = ARTEN[id],
        kk = k * 97 + i * 13,
        H = h * A.h * (0.84 + 0.26 * rnd(kk, 52)),
        r = Math.min((H * A.b) / 2, b * 0.85),
        rand = Math.min(r * 0.8, (e - a) / 2);
      if (i) s += r * 0.72;
      const w = Wg.at(clamp(s, a + rand, e - rand)),
        c = pm(kk, 53) * b * 0.12;
      F += busch(X, { x: w.x + w.nx * c, y: w.y + w.ny * c }, A, H, kk, { dicht: X.dicht });
      out.push(id);
      s += r * (0.7 + 0.16 * rnd(kk, 54));
      // a low one before the tall ones, now on this side, now on that
      if (H > 1.3 && rnd(kk, 55) < 0.4) {
        const id2 = rnd(kk, 56) < 0.5 ? 'spiere' : 'wildrose',
          s2 = Wg.at(clamp(s, a + 0.4, e - 0.4)),
          c2 = (rnd(kk, 57) < 0.5 ? 1 : -1) * b * 0.4,
          H2 = h * 0.5 * (0.85 + 0.3 * rnd(kk, 58));
        F += busch(X, { x: s2.x + s2.nx * c2, y: s2.y + s2.ny * c2 }, ARTEN[id2], H2, kk + 5, { dicht: X.dicht });
        out.push(id2);
      }
    }
    X.arten = [...new Set([...(X.arten || []), ...out])];
    X.stueck = (X.stueck || 0) + out.length;
    return F;
  }

  // ---------------------------------------------------------------- cut wood between two rows of stakes ----------------------------------------------------------------
  function benjes(X, a, e, k) {
    const { W: Wg, b, h } = X,
      pf = X.N('ln_rinde', 1),
      holz = X.N('ln_rinde', 2),
      G = e - a,
      hb = b / 2,
      oben = u => h * (0.9 + 0.12 * GBFORM.welle(u * 1.3, 5));
    let np = 0;
    // stakes in two rows, never quite opposite each other
    for (const s of [1, -1])
      for (let u = a + 0.12 + (s > 0 ? 0 : 0.35), i = 0; u < e - 0.05; i++) {
        const kk = k * 71 + i * 5 + (s > 0 ? 0 : 400);
        rundpfosten(pf, Wg.at(u), h + 0.06 + 0.16 * rnd(kk, 1), 0.026 + 0.012 * rnd(kk, 2), kk, {
          n: 7,
          weit: s * hb,
          ton: mix3([0.5, 0.4, 0.42], [0.82, 0.7, 0.72], rnd(kk, 3)),
          um: 2.2,
          lang: 1.8,
          schief: 0.05,
          schraeg: 1.1,
          stirn: [1.6, 1.5, 1.35],
        });
        np++;
        u += 1.15 + 0.4 * rnd(kk, 4);
      }
    // the dark inside
    const m = Math.max(2, Math.ceil(G / 0.4)),
      dunkel = [0.1, 0.085, 0.08],
      vier = (A, B, C, D, n) => {
        for (const p of [A, B, C, A, C, D]) ecke(holz, p, n, [p[0], p[2]], dunkel);
      },
      schnitt = i => {
        const u = a + 0.2 + ((G - 0.4) * i) / m,
          q = Wg.at(u);
        return [-1, 1].map(s => ({
          u: [q.x + q.nx * s * (hb - 0.13), q.y + q.ny * s * (hb - 0.13), 0],
          o: [q.x + q.nx * s * (hb - 0.16), q.y + q.ny * s * (hb - 0.16), oben(u) * 0.84],
          n: [q.nx * s, q.ny * s, 0],
        }));
      };
    for (let i = 0; i < m; i++) {
      const [R0, L0] = schnitt(i),
        [R1, L1] = schnitt(i + 1);
      vier(R0.u, R1.u, R1.o, R0.o, R0.n);
      vier(L0.u, L0.o, L1.o, L1.u, L0.n);
      vier(R0.o, R1.o, L1.o, L0.o, [0, 0, 1]);
    }
    // the sticks: long and lying along it, the thick ones below, brushwood on top, their ends standing out
    const n = Math.min(900, Math.round(G * h * (0.55 + b * 0.5) * 62));
    for (let i = 0; i < n; i++) {
      const kk = k * 131 + i * 3.7,
        t = Math.pow((i + rnd(kk, 5)) / n, 0.92),
        dick = Math.pow(rnd(kk, 6), 2.6),
        r = mix(0.0055, 0.026, dick) * mix(1.15, 0.7, t),
        l = Math.min(G * 0.9, mix(0.7, 2.3, rnd(kk, 7)) * (0.8 + 0.5 * dick)),
        u = clamp(a + G * rnd(kk, 8), a + l * 0.42, e - l * 0.42),
        // most lie where one sees them: at the sides and on top
        c =
          rnd(kk, 9) < 0.78 && t < 0.86
            ? (rnd(kk, 10) < 0.5 ? 1 : -1) * hb * (0.72 + 0.24 * rnd(kk, 11))
            : pm(kk, 11) * hb * 0.85,
        z = 0.02 + t * oben(u),
        quer = pm(kk, 12) * (0.1 + 0.2 * t),
        kipp = pm(kk, 13) * (0.05 + 0.14 * t) + (t > 0.85 ? 0.1 * rnd(kk, 14) : 0),
        P = [-0.5, -0.17, 0.17, 0.5].map((f, j) => {
          const q = Wg.at(u + l * f),
            y = clamp(c + quer * l * f + 0.03 * pm(kk + j, 15), -hb * 0.99, hb * 0.99);
          return [q.x + q.nx * y, q.y + q.ny * y, Math.max(0.015, z + kipp * l * f + 0.035 * pm(kk + j, 16) * (1 + t))];
        }),
        // brown, long washed grey, or fresh and reddish
        alt = rnd(kk, 17),
        ton =
          alt < 0.45
            ? mix3([0.42, 0.34, 0.36], [0.72, 0.6, 0.64], rnd(kk, 18))
            : alt < 0.8
              ? mix3([0.75, 0.74, 0.95], [1.1, 1.08, 1.3], rnd(kk, 18))
              : [0.8, 0.52, 0.42];
      rohr(holz, P, [r, r * 0.9, r * 0.72, r * 0.45], {
        n: r > 0.014 ? 5 : 3,
        k: kk,
        dreh: rnd(kk, 19) * TAU,
        u: rnd(kk, 20),
        v: rnd(kk, 21) * 3,
        um: 2.4,
        lang: 1.6,
        ton: mal(ton, mix(0.6, 1.05, clamp(t * 1.3, 0, 1))),
        stirn: [1.9, 1.75, 1.45],
      });
      if (dick < 0.3 && rnd(kk, 22) < 0.5) {
        const S = P[2],
          w = rnd(kk, 23) * TAU,
          lz = 0.16 + 0.22 * rnd(kk, 24),
          an = (f, h_) => [S[0] + Math.cos(w) * lz * f, S[1] + Math.sin(w) * lz * f, S[2] + lz * h_];
        rohr(holz, [S, an(0.6, 0.5), an(1, 0.72)], [r * 0.6, r * 0.42, r * 0.2], {
          n: 3,
          k: kk,
          u: 0.2,
          v: 0,
          um: 2.4,
          ton,
          zu: [false, false],
        });
      }
    }
    // what the birds sow soon grows through: a dog rose, an elder
    let F = 0;
    for (let u = a + 0.7 + rnd(k, 61), i = 0; u < e - 0.5; i++) {
      const kk = k * 17 + i * 9,
        q = Wg.at(u),
        c = pm(kk, 62) * hb * 0.6,
        id = ['wildrose', 'holunder', 'hasel', 'wildrose'][Math.floor(rnd(kk, 63) * 4)];
      F += busch(X, { x: q.x + q.nx * c, y: q.y + q.ny * c }, ARTEN[id], h * (1 + 0.4 * rnd(kk, 64)), kk, {
        dicht: 0.55,
        staemme: 3,
      });
      u += 2.2 + 1.8 * rnd(kk, 65);
    }
    X.stueck = (X.stueck || 0) + np;
    return F;
  }

  // ---------------------------------------------------------------- climbers on a fence ----------------------------------------------------------------
  // X: a fence as gb_linie.js zaun() has it (P: its posts, h, W, tor); every second or third post gets one: its canes fan out along the fence, tied to
  // it, leaves and flowers along them; vorn: how far before the fence's line they climb
  function ranke(X, art, vorn = 0.05) {
    const A = RANKEN[art];
    if (!A) return 0;
    const { P, h, W: Wg } = X,
      rinde = X.N('ln_rinde', 3),
      laub = X.N('ln_laub:so', 3),
      bl = X.N('ln_bluet:' + A.wann, 3);
    let n = 0,
      letzter = -9;
    P.forEach((p, i) => {
      if (p.art !== 'tor' && p.s - letzter < 2.3 + 1.6 * rnd(i, 71)) return;
      letzter = p.s;
      n++;
      const k = 700 + i * 17,
        ton = A.toene[Math.floor(Math.pow(rnd(k, 72), 1.4) * A.toene.length)],
        // never through the gate
        links = X.tor && p.s <= X.tor[0] + 0.01,
        [g0, g1] = X.tor ? (links ? [0, X.tor[0]] : p.s >= X.tor[1] - 0.01 ? [X.tor[1], Wg.G] : [0, Wg.G]) : [0, Wg.G],
        m = 7;
      for (let j = 0; j < m; j++) {
        const kk = k + j * 3.3,
          weit = ((j / (m - 1)) * 2 - 1) * (1.2 + 0.6 * rnd(kk, 74)) + pm(kk, 75) * 0.2,
          ueber = rnd(kk, 94) < 0.55, // this one leans over the top
          hh = h * (ueber ? 1.08 + 0.16 * rnd(kk, 76) : 0.6 + 0.4 * rnd(kk, 76)) * (1 - 0.1 * Math.abs(weit)),
          Q = [0, 0.2, 0.42, 0.64, 0.84, 1].map((t, z) => {
            const q = Wg.at(clamp(p.s + weit * Math.pow(t, 1.25), g0 + 0.05, g1 - 0.05)),
              y = mix(
                vorn + 0.035 * Math.sin(t * 5 + j) + 0.03 * rnd(kk + z, 77),
                -0.16,
                ueber ? clamp((t - 0.72) / 0.28, 0, 1) : 0
              );
            return {
              q,
              p: [q.x + q.nx * y, q.y + q.ny * y, -0.02 + hh * (1.25 * t - 0.25 * t * t) - (t === 1 ? 0.06 : 0)],
            };
          }),
          r = 0.007 * (0.8 + 0.5 * rnd(kk, 78));
        rohr(
          rinde,
          Q.map(e => e.p),
          Q.map((_, z) => r * (1 - 0.13 * z)),
          { n: 4, k: kk, u: rnd(kk, 79), v: 0, um: 2, lang: 1.5, ton: [0.62, 0.66, 0.4], zu: [false, false] }
        );
        // along the cane: tufts, denser higher up; flowers on the outside
        for (let z = 0; z < 19; z++) {
          const kz = kk + z * 0.71,
            t = 0.14 + 0.86 * Math.pow(rnd(kz, 80), 0.62),
            i0 = Math.min(4, Math.floor(t * 5)),
            a = Q[i0],
            pt = mix3(a.p, Q[i0 + 1].p, t * 5 - i0),
            s = rnd(kz, 81) < (t > 0.7 ? 0.5 : 0.75) ? 1 : -1,
            n1 = eins([a.q.nx * s + pm(kz, 82) * 0.5, a.q.ny * s + pm(kz, 83) * 0.5, 0.35 + 0.4 * rnd(kz, 84)]),
            gr = 0.135 * (0.7 + 0.5 * rnd(kz, 85)),
            [e1, e2] = achsen(n1, pm(kz, 86) * 2.4),
            hin = [pt[0] + n1[0] * 0.05, pt[1] + n1[1] * 0.05, Math.max(0.1, pt[2] + pm(kz, 87) * 0.06)],
            f = (0.6 + 0.45 * clamp(pt[2] / h, 0, 1)) * (0.85 + 0.3 * rnd(kz, 88)),
            c0 = A.laub.map((v, x) => v * LAUB[x] * f);
          karte(
            laub,
            hin,
            mal(e1, gr),
            mal(e2, gr),
            eins([n1[0] * 0.7, n1[1] * 0.7, 0.6]),
            z % 4 ? Z.busch : Z.trieb,
            mal(c0, 0.85),
            mal(c0, 1.08),
            true
          );
          if (t < 0.3 || rnd(kz, 89) > 0.62 * A.viel) continue;
          const g = A.g * (0.75 + 0.5 * rnd(kz, 90)) * 0.5,
            c = mal(mix3(ton, [1.5, 1.4, 1.4], 0.25 * rnd(kz, 91)), 0.82 + 0.24 * rnd(kz, 92)),
            [f1, f2] = achsen(n1, rnd(kz, 93) * TAU);
          karte(
            bl,
            [hin[0] + n1[0] * 0.05, hin[1] + n1[1] * 0.05, hin[2] + 0.03],
            mal(f1, g),
            mal(f2, g),
            eins([n1[0] * 0.6, n1[1] * 0.6, 0.75]),
            Z[A.z],
            mal(c, 0.9),
            c,
            false
          );
        }
      }
    });
    return n;
  }
  return { ARTEN, RANKEN, busch, wild, benjes, ranke };
};
