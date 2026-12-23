// ===================== natur-flaechen 7: a pond in any outline, dug into the ground (GBTEICH, pure) =====================
// Falko, 22.12.2026: „schön organisch, natürlich gestaltet“. The older ponds are discs of water lying on the lawn. This one is dug: the water lies a
// hand below the lawn's edge, a bank goes down to it – steep between stones, flat where hedgehogs and children get out –, then come the marsh, the
// shallows and the deep part, as deep as its width allows. Its shore is no ring of equal stones: it changes along the rim, low in front and tall at the
// back – a beach of pebbles, field stones with cushions between them, perennials that hang over, reeds and bulrushes; water lilies in the deep part.
//   GBTEICH.feld(f, ufer)        the pond of a closed form f (gb_form.js), kept: { P, U, D, tief, m3, flaeche, tiefe(x, y) metres under the lawn's edge,
//                                innen(x, y) metres inside the outline, bei(s) → the stretch of shore s metres along the rim, u(s) how wide the bank is there }
//   GBTEICH.bau(K, T0, o, B)     its parts, list and facts (gb_flaeche.js registers the type)
//   GBTEICH.seerosen(liste, tag) the lilies of a day of the year as a net { pos, nor, tri, uv, c }: pads on the water, flowers from June to September
// The parts ('teich_…') are laid by gb_teich_3d.js: at the rim they follow the lawn, further in they lie level.
import { GBFORM } from './gb_form.js';
import { GBGRUEN } from './gb_gruen.js';
import { GBWEG } from './gb_weg.js';
export const GBTEICH = (() => {
  const { rnd, abstand, drin } = GBFORM,
    { min, max, floor, ceil, round, hypot, sin, cos, PI, exp } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    mix = (a, b, t) => a + (b - a) * t,
    glatt = (a, b, v) => {
      const t = clamp((v - a) / (b - a || 1e-9), 0, 1);
      return t * t * (3 - 2 * t);
    },
    r1 = v => round(v * 10) / 10,
    r2 = v => round(v * 100) / 100;
  const WS = 0.075, // so far under the lawn's edge the water stands
    LIPPE = 0.13, // the rim: soil and pebbles lying on the lawn's edge before the bank goes down
    Q = 0.15;
  const UFER = [
    { id: 'natur', name: 'natürlich', text: 'vorn Kies und Steine, hinten Schilf und hohe Stauden' },
    { id: 'kies', name: 'Kiesufer', text: 'flacher Strand, runde Steine, wenig Pflanzen' },
    { id: 'wild', name: 'wild', text: 'dicht bewachsen, für Frösche und Libellen' },
  ];
  // the stretches of a shore: [their length from, to (m), how wide the bank is (m)]
  const STRECKE = {
    strand: [1, 2, 0.66],
    stein: [0.8, 1.6, 0.25],
    stauden: [1, 2.1, 0.36],
    schilf: [1.2, 2.4, 0.32],
  };
  const FOLGE = {
    natur: [
      ['stein', 'stauden'],
      ['stauden', 'stein', 'stauden'],
      ['schilf', 'stauden', 'stein'],
    ],
    kies: [
      ['stein', 'strand'],
      ['strand', 'stein', 'stauden'],
      ['stauden', 'stein', 'strand'],
    ],
    wild: [
      ['stauden', 'stein'],
      ['schilf', 'stauden'],
      ['schilf', 'stauden', 'schilf'],
    ],
  };
  const saat = f => Math.abs(round(f.p[0][0] * 7.3) * 31 + round(f.p[0][1] * 5.9) * 17) % 997;

  const MERK = new Map();
  function feld(f, ufer = 'natur') {
    const key = JSON.stringify(f.p) + '|' + ufer;
    if (MERK.has(key)) return MERK.get(key);
    if (MERK.size > 16) MERK.clear();
    const P = GBFORM.umriss(f, { q: 0.2 }),
      n = P.length,
      k = saat(f),
      S = [0];
    for (let i = 1; i <= n; i++) S.push(S[i - 1] + hypot(P[i % n][0] - P[i - 1][0], P[i % n][1] - P[i - 1][1]));
    const U = S[n],
      K = GBFORM.kasten(P),
      q0 = max(Q, Math.sqrt(((K[1] - K[0]) * (K[3] - K[2])) / 2600)); // (a large pond: a wider grid)
    // the nearest place of the rim: [metres from it (inside positive), metres along]
    function rand(x, y) {
      let d = 1e9,
        s = 0;
      for (let i = 0; i < n; i++) {
        const a = P[i],
          b = P[(i + 1) % n],
          dx = b[0] - a[0],
          dy = b[1] - a[1],
          t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1e-9), 0, 1),
          e = hypot(x - a[0] - dx * t, y - a[1] - dy * t);
        if (e < d) {
          d = e;
          s = S[i] + (S[i + 1] - S[i]) * t;
        }
      }
      return [drin(P, x, y) ? d : -d, s];
    }
    // ---- the shore along the rim: the beach lies at the front (the lowest y of its own frame), reeds stand at the back ----
    const wo = s => {
      s = ((s % U) + U) % U;
      let i = 0;
      while (i < n - 1 && S[i + 1] < s) i++;
      const t = (s - S[i]) / (S[i + 1] - S[i] || 1);
      return [mix(P[i][0], P[(i + 1) % n][0], t), mix(P[i][1], P[(i + 1) % n][1], t)];
    };
    let vorn = 0;
    for (let i = 1; i < n; i++) if (P[i][1] < P[vorn][1]) vorn = i;
    const L = [],
      strand = clamp(U * 0.16, 0.9, 3.2),
      von = S[vorn] - strand * (0.35 + 0.3 * rnd(3, k));
    L.push({ art: 'strand', s0: 0, s1: strand });
    for (let s = strand, i = 0; s < U - 0.05; i++) {
      const p = wo(von + s + 0.6),
        t = (p[1] - K[2]) / (K[3] - K[2] || 1),
        F = (FOLGE[ufer] || FOLGE.natur)[t < 0.28 ? 0 : t < 0.68 ? 1 : 2],
        W = F.filter(e => e !== L[L.length - 1].art),
        art = W[floor(rnd(i, k + 5) * W.length) % W.length] || F[0],
        [a, b] = STRECKE[art];
      let l = mix(a, b, rnd(i, k + 7)) * clamp(U / 14, 0.6, 1.5);
      if (U - s - l < 0.55) l = U - s;
      L.push({ art, s0: s, s1: s + l });
      s += l;
    }
    const bei = s => {
      const q = (((s - von) % U) + U) % U;
      return L.find(e => q >= e.s0 && q < e.s1) || L[L.length - 1];
    };
    // how wide the bank is, softly from one stretch to the next
    const M = max(8, ceil(U / 0.1)),
      B0 = Array.from(
        { length: M },
        (_, i) => STRECKE[bei((i / M) * U).art][2] * (0.9 + 0.2 * rnd(floor(i / 5), k + 11))
      ),
      BU = B0.map((_, i) => {
        let a = 0;
        for (let j = -4; j <= 4; j++) a += B0[(i + j + M) % M];
        return a / 9;
      });
    // ---- the depths on a grid ----
    const x0 = floor(K[0] / q0) * q0 - q0,
      y0 = floor(K[2] / q0) * q0 - q0,
      nx = ceil((K[1] - x0) / q0) + 2,
      ny = ceil((K[3] - y0) / q0) + 2,
      A = new Float32Array(nx * ny),
      G = new Float32Array(nx * ny);
    let D = 0.2;
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const [d, s] = rand(x0 + i * q0, y0 + j * q0);
        A[j * nx + i] = d;
        G[j * nx + i] = s;
        if (d > D) D = d;
      }
    const tief = clamp(0.5 * D + 0.1, 0.26, 1.1),
      eng = clamp(D / 1.6, 0.34, 1), // a small pond: every zone narrower
      u = s => max(LIPPE + 0.07, BU[floor(((((s % U) + U) % U) / U) * M) % M] * eng);
    const profil = (d, b) => {
      if (d <= LIPPE) return -0.013 * glatt(0, 0.06, d);
      const Z = [
        [LIPPE, -0.013],
        [b, WS],
        [b + 0.34 * eng, WS + 0.1],
        [b + 0.72 * eng, min(tief, WS + 0.3)],
        [b + 1.35 * eng, min(tief, WS + 0.62)],
        [max(b + 1.36 * eng, D), tief],
      ];
      for (let i = 1; i < Z.length; i++)
        if (d <= Z[i][0]) return mix(Z[i - 1][1], Z[i][1], (d - Z[i - 1][0]) / (Z[i][0] - Z[i - 1][0] || 1));
      return tief;
    };
    let T = new Float32Array(nx * ny);
    for (let i = 0; i < T.length; i++)
      if (A[i] > 0) T[i] = profil(A[i], u(G[i])) + (A[i] > 0.3 ? (rnd(i, k + 13) - 0.5) * 0.03 : 0);
    // its terraces rounded off, the rim left as it is
    for (let m = 0; m < 2; m++) {
      const N = T.slice();
      for (let j = 1; j < ny - 1; j++)
        for (let i = 1; i < nx - 1; i++) {
          const o = j * nx + i;
          if (A[o] > 0.26) N[o] = (2 * T[o] + T[o - 1] + T[o + 1] + T[o - nx] + T[o + nx]) / 6;
        }
      T = N;
    }
    let m3 = 0,
      flaeche = 0;
    for (let i = 0; i < T.length; i++)
      if (T[i] > WS) {
        m3 += (T[i] - WS) * q0 * q0;
        flaeche += q0 * q0;
      }
    const lies = (H, x, y, aussen) => {
      const a = (x - x0) / q0,
        b = (y - y0) / q0,
        i = floor(a),
        j = floor(b);
      if (i < 0 || j < 0 || i >= nx - 1 || j >= ny - 1) return aussen;
      const p = a - i,
        q = b - j,
        o = j * nx + i;
      return (H[o] * (1 - p) + H[o + 1] * p) * (1 - q) + (H[o + nx] * (1 - p) + H[o + nx + 1] * p) * q;
    };
    const F = {
      P,
      U,
      D,
      K,
      k,
      L,
      tief,
      m3,
      flaeche,
      bei,
      u,
      wo,
      rand,
      von,
      // the stretch of shore a place belongs to
      strecke: (x, y) => {
        const i = clamp(round((x - x0) / q0), 0, nx - 1),
          j = clamp(round((y - y0) / q0), 0, ny - 1);
        return bei(G[j * nx + i]);
      },
      tiefe: (x, y) => lies(T, x, y, 0),
      innen: (x, y) => lies(A, x, y, -1),
    };
    MERK.set(key, F);
    return F;
  }

  // ---------------- one stone: a boulder as frost and water leave it – a rounded body with a few broken faces, sunk into the ground ----------------
  // a, b: half its length and breadth, h: how high it stands over z, w: turned by; n: sides
  function findling(S, x, y, z, a, b, h, w, k, n = 10) {
    const co = cos(w),
      si = sin(w),
      // the broken faces: planes that cut the body, each a direction and how far out it lies
      E = [];
    for (let i = 0; i < 6; i++) {
      const g = rnd(k + i, 81) * 2 * PI,
        e = -0.15 + rnd(k + i, 82) * 1.25;
      E.push([cos(g) * cos(e), sin(g) * cos(e), sin(e), 0.74 + 0.2 * rnd(k + i, 83)]);
    }
    E.push([(rnd(k, 84) - 0.5) * 0.5, (rnd(k, 85) - 0.5) * 0.5, 0.95, 0.78 + 0.16 * rnd(k, 86)]);
    const R = [-0.42, 0.02, 0.46, 0.92, 1.3], // the rings' elevation
      ort = (g, e) => {
        const v = [cos(g) * cos(e), sin(g) * cos(e), sin(e)];
        let r = 1 + 0.07 * sin(2 * g + k) + 0.05 * sin(3 * g + k * 1.7) + 0.03 * sin(5 * g + e * 3 + k * 0.6);
        for (const q of E) {
          const c = v[0] * q[0] + v[1] * q[1] + v[2] * q[2];
          if (c > 0.2) r = min(r, q[3] / c);
        }
        return [v[0] * r * a, v[1] * r * b, v[2] * r * h];
      },
      netz = [],
      V = [];
    S.st++;
    const setz = (p, q) => {
      const l = hypot(...q) || 1;
      V.push([
        x + p[0] * co - p[1] * si,
        y + p[0] * si + p[1] * co,
        z + p[2],
        (q[0] * co - q[1] * si) / l,
        (q[0] * si + q[1] * co) / l,
        q[2] / l,
      ]);
      return V.length - 1;
    };
    // the photo lies on it in metres, from above or from the side a triangle faces: nowhere drawn out long (that would look like the grain of wood);
    // where two of them meet the corners are there twice
    const da = new Map(),
      dreieck = (i, j, m) => {
        const A = V[i],
          B = V[j],
          C = V[m],
          ux = B[0] - A[0],
          uy = B[1] - A[1],
          uz = B[2] - A[2],
          vx = C[0] - A[0],
          vy = C[1] - A[1],
          vz = C[2] - A[2],
          nx = Math.abs(uy * vz - uz * vy),
          ny = Math.abs(uz * vx - ux * vz),
          nz = Math.abs(ux * vy - uy * vx),
          bild = nz > 0.8 * max(nx, ny) ? 0 : nx > ny ? 1 : 2;
        for (const q of [i, j, m]) {
          const key = q * 3 + bild;
          let e = da.get(key);
          if (e === undefined) {
            const P = V[q];
            S.pos.push(P[0], P[1], P[2]);
            S.nor.push(P[3], P[4], P[5]);
            S.uv.push(bild === 1 ? P[1] : P[0], bild ? P[2] * 1.05 + k * 0.37 : P[1]);
            da.set(key, (e = S.n++));
          }
          S.tri.push(e);
        }
      };
    for (const e of R) {
      const Z = [];
      for (let i = 0; i < n; i++) {
        const g = ((i + (netz.length % 2) * 0.5) / n) * 2 * PI,
          p = ort(g, e),
          // the slope there, from two places beside it
          q1 = ort(g + 0.16, e),
          q2 = ort(g, min(1.55, e + 0.16)),
          u = [q1[0] - p[0], q1[1] - p[1], q1[2] - p[2]],
          v = [q2[0] - p[0], q2[1] - p[1], q2[2] - p[2]];
        Z.push(setz(p, [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]));
      }
      netz.push(Z);
    }
    const t = setz(ort(0, 1.5707), [E[6][0], E[6][1], 1]);
    for (let j = 0; j < netz.length - 1; j++)
      for (let i = 0; i < n; i++) {
        const o = netz[j],
          p = netz[j + 1],
          q = (i + 1) % n,
          sch = j % 2;
        // (every other ring is turned by half a step)
        if (!sch) {
          dreieck(o[i], o[q], p[i]);
          dreieck(o[q], p[q], p[i]);
        } else {
          dreieck(o[i], o[q], p[q]);
          dreieck(o[i], p[q], p[i]);
        }
      }
    const o = netz[netz.length - 1];
    for (let i = 0; i < n; i++) dreieck(o[i], o[(i + 1) % n], t);
  }

  // ---------------- what grows in and at the water: plain versions of the kinds, only where the plants' own file (gb_gruen_arten.js) does not know them ----------------
  /* prettier-ignore */
  const EIGEN = {
    t_iris: { h: 0.92, b: 0.45, bau: 'gras', halme: 26, riemen: true, fuss: 0.07, breit: 0.026, lang: 1, steil: 1.28, bogen: 0.42, gruen: '#4f7436', spitzen: '#7a9c4e', kopf: 'schale', n: 4, ueber: 0.98, neig: 0.1, dick: 0.005, kr: 0.055, fb: '#e8c325', ringe: [[3, 1.05, 0.15], [3, 0.8, 1.2]], pb: 0.75, pbogen: 0.9, schau: 0.3, sc: '#6f7a45', zeit: { auf: [80, 145], bl: [[146, 174]], sa: [176, 290], ab: [288, 325], wi: 'weg' }, weich: 0.7, dicht: 0.45 },
    t_sumpfdotter: { h: 0.3, b: 0.42, bau: 'staude', n: 12, fuss: 0.08, neig: 0.6, dick: 0.0032, gruen: '#3f6a2c', spitzen: '#5f8b3a', kopf: 'stern', kr: 0.023, fb: '#f0c31c', mitte: 0.9, schau: 0.5, grund: { z: 'rund', n: 22, l: 0.17, b: 0.9, el: 0.9, stiel: 0.7, haengt: 0.25, bogen: 0.3, flach: 0.3 }, zeit: { auf: [70, 105], bl: [[95, 138]], ab: [270, 310], wi: 'weg' }, weich: 0.4 },
    t_segge: { h: 0.55, b: 0.6, bau: 'gras', halme: 74, fuss: 0.07, breit: 0.0058, lang: 1, steil: 1.12, bogen: 1.55, gruen: '#4d6f2e', spitzen: '#84a04c', kopf: 'feder', aehrig: true, n: 7, kl: 0.055, kr: 0.0085, ueber: 0.95, neig: 0.5, fb: '#5f4f30', sc: '#8a7044', zeit: { auf: [76, 132], bl: [[122, 158]], sa: [156, 300], ab: [300, 340], wi: 'steht' }, dicht: 0.45 },
    t_kolben: { h: 1.65, b: 0.42, bau: 'gras', halme: 22, riemen: true, fuss: 0.06, breit: 0.017, lang: 1, steil: 1.42, bogen: 0.36, gruen: '#5c7c44', spitzen: '#8aa35a', kopf: 'aehre', n: 5, ueber: 0.92, neig: 0.05, dick: 0.0055, kr: 0.012, kl: 0.17, karten: 3, fb: '#5a3a22', sc: '#6a482c', zeit: { auf: [105, 175], bl: [[182, 240]], sa: [225, 366], ab: [275, 315], wi: 'steht' }, weich: 0.9, dicht: 0.35 },
    t_schilf: { h: 1.85, b: 0.5, bau: 'staude', n: 13, fuss: 0.14, neig: 0.07, dick: 0.0042, glieder: 3, gruen: '#66804a', spitzen: '#8ea45e', kopf: 'feder', kl: 0.24, kr: 0.045, karten: 2, fb: '#8a6a58', sc: '#c2ae88', blatt: { z: 'halm2', n: 9, l: 0.32, b: 0.016, von: 0.15, bis: 0.92, el: 0.75, bogen: 1.1 }, zeit: { auf: [112, 190], bl: [[212, 262]], sa: [255, 366], ab: [280, 318], wi: 'steht' }, weich: 1.3 },
    t_weiderich: { h: 1.1, b: 0.45, bau: 'staude', n: 11, fuss: 0.09, neig: 0.16, dick: 0.0038, glieder: 3, gruen: '#4d6c36', spitzen: '#6c8a48', kopf: 'aehre', gross: true, kr: 0.017, kl: 0.27, karten: 2, farben: ['#b0468f', '#c05a9e', '#a83f86'], sc: '#6b4a36', blatt: { z: 'blatt', n: 9, l: 0.08, b: 0.016, paar: true, bis: 0.72, el: 0.5 }, zeit: { auf: [100, 172], bl: [[172, 240]], sa: [240, 366], ab: [275, 312], wi: 'steht' }, weich: 1 },
    t_vergiss: { h: 0.24, b: 0.4, bau: 'staude', n: 22, fuss: 0.11, neig: 0.75, dick: 0.0014, gruen: '#587f40', spitzen: '#7a9f55', kopf: 'stern', kr: 0.0105, farben: ['#6f9ad6', '#86acde', '#6f9ad6'], mitte: 1.25, strauss: 5, schau: 0.5, blatt: { z: 'blatt', n: 5, l: 0.05, b: 0.013, bis: 0.8 }, zeit: { auf: [85, 135], bl: [[136, 235, 0.85]], ab: [288, 318], wi: 'weg' }, weich: 0.6 },
    t_minze: { h: 0.38, b: 0.45, bau: 'staude', n: 17, fuss: 0.13, neig: 0.3, dick: 0.0024, gruen: '#4a6a38', spitzen: '#6d8a4e', kopf: 'kugel', kr: 0.015, fb: '#a78ac2', sc: '#7c6a5a', stielc: '#6a4a48', blatt: { z: 'oval', n: 7, l: 0.05, b: 0.026, paar: true, bis: 0.92, el: 0.35 }, zeit: { auf: [98, 165], bl: [[190, 262]], sa: [262, 300], ab: [292, 320], wi: 'weg' }, weich: 0.6 },
    t_hechtkraut: { h: 0.6, b: 0.4, bau: 'rosette', gruen: '#4c7a3c', spitzen: '#6d994e', grund: { z: 'herz', n: 11, l: 0.5, b: 0.24, innen: 1.4, aussen: 0.95, stiel: 0.6, haengt: 0.2, bogen: 0.35, r0: 0.05 }, kopf: 'aehre', gross: true, n: 4, fuss: 0.05, ueber: 1, neig: 0.1, kr: 0.017, kl: 0.1, fb: '#5c6cc0', sc: '#6a6a48', dick: 0.0045, zeit: { auf: [125, 172], bl: [[165, 245]], ab: [275, 300], wi: 'weg' }, weich: 0.5 },
    t_tannenwedel: { h: 0.32, b: 0.32, bau: 'busch', gruen: '#41673a', spitzen: '#5f8a4c', zweige: { z: 'nadel', n: 26, l: 0.26, b: 0.24, tief: 1.15, bogen: 0.08, hoch: 0.4 }, n: 0, zeit: { auf: [105, 150], bl: [], ab: [290, 325], wi: 'weg' }, weich: 0.5 },
    t_pfennig: { h: 0.045, b: 0.5, bau: 'polster', karten: 20, n: 46, gruen: '#5d8434', spitzen: '#86a84a', kr: 0.013, stl: 0.012, fb: '#ecc92a', zeit: { auf: [75, 125], bl: [[152, 205]], ab: [400, 401], wi: 'gruen' }, weich: 0.1 },
  };
  for (const [id, a] of Object.entries(EIGEN))
    if (!GBGRUEN.ARTEN[id]) GBGRUEN.ARTEN[id] = Object.assign(a, a.farben && !a.fb ? { fb: a.farben[0] } : {});

  // ---------------- water lilies: pads lying on the water, each with its slit, a little uneven; flowers among them ----------------
  // liste: [{ x, y, z, h (a scale), k, rosa }] one plant each
  const PAD = [
    [0.05, 0.13, 0.028],
    [0.07, 0.165, 0.035],
    [0.095, 0.17, 0.04],
    [0.13, 0.085, 0.035], // young ones are bronze
  ];
  function seerosen(liste, tag) {
    const S = GBWEG.sammler(),
      da = glatt(112, 150, tag) * (1 - glatt(272, 305, tag)), // the pads come up in May and sink in October
      bl = glatt(158, 176, tag) * (1 - glatt(248, 268, tag)),
      setz = (x, y, z, n, c) => {
        const l = hypot(...n) || 1;
        S.pos.push(x, y, z);
        S.nor.push(n[0] / l, n[1] / l, n[2] / l);
        S.c.push(c[0], c[1], c[2]);
        S.uv.push(x, y);
        return S.n++;
      };
    if (da <= 0.02) return S;
    for (const e of liste) {
      const k = e.k,
        R = 0.34 * (e.h || 1),
        m = round((6 + 4 * rnd(k, 1)) * (0.4 + 0.6 * da));
      for (let i = 0; i < m; i++) {
        const g = i * 2.399963 + rnd(k + i, 2) * 0.7,
          r = R * Math.sqrt((i + 0.35) / m),
          x = e.x + cos(g) * r,
          y = e.y + sin(g) * r,
          a = (0.062 + 0.058 * rnd(k + i, 3)) * (e.h || 1) * (0.5 + 0.5 * da),
          w = g + PI + (rnd(k + i, 4) - 0.5) * 1.6, // the slit looks to the middle
          f = 0.8 + 0.4 * rnd(k + i, 5),
          c = PAD[rnd(k + i, 6) > 0.86 ? 3 : floor(rnd(k + i, 7) * 3)].map(v => v * f),
          kx = (rnd(k + i, 8) - 0.5) * 0.1,
          ky = (rnd(k + i, 9) - 0.5) * 0.1,
          z = (e.z || 0) + 0.0015 + 0.0025 * rnd(k + i, 10),
          n = 11,
          M = setz(
            x,
            y,
            z,
            [kx, ky, 1],
            c.map(v => v * 1.25)
          ),
          V = [];
        for (let j = 0; j <= n; j++) {
          const q = w + 0.2 + ((2 * PI - 0.4) * j) / n,
            ra = a * (0.96 + 0.05 * sin(q * 5 + k)),
            // the rim stands up a little here and there
            auf = 0.0035 * max(0, sin(q * 2 + k * 1.3)) + 0.001;
          V.push(
            setz(
              x + cos(q) * ra,
              y + sin(q) * ra,
              z + auf + (kx * cos(q) + ky * sin(q)) * 0.004,
              [kx - cos(q) * 0.18, ky - sin(q) * 0.18, 1],
              c
            )
          );
        }
        for (let j = 0; j < n; j++) S.tri.push(M, V[j], V[j + 1]);
      }
      // a flower or two in every other plant, in the sun
      const nb = bl > 0.05 && rnd(k, 11) < 0.62 * bl ? 1 + (rnd(k, 12) > 0.7 ? 1 : 0) : 0;
      for (let b = 0; b < nb; b++) {
        const g = rnd(k + b, 13) * 2 * PI,
          r = R * (0.15 + 0.6 * rnd(k + b, 14)),
          x = e.x + cos(g) * r,
          y = e.y + sin(g) * r,
          z0 = (e.z || 0) + 0.012,
          rr = (0.05 + 0.014 * rnd(k + b, 15)) * (e.h || 1),
          c0 = e.rosa ? [0.62, 0.2, 0.3] : [0.72, 0.72, 0.62],
          c1 = e.rosa ? [0.8, 0.5, 0.56] : [0.86, 0.86, 0.8];
        for (const [ring, np, el, l] of [
          [0, 9, 0.32, 1],
          [1, 8, 0.75, 0.86],
          [2, 6, 1.12, 0.66],
        ])
          for (let j = 0; j < np; j++) {
            const q = ((j + ring * 0.5) / np) * 2 * PI + rnd(k + b, 16),
              dx = cos(q),
              dy = sin(q),
              L = rr * l * (0.92 + 0.16 * rnd(k + j + ring * 9, 17)),
              br = L * 0.24,
              h1 = sin(el) * L * 0.6,
              v1 = cos(el) * L * 0.6,
              h2 = h1 + sin(el + 0.35) * L * 0.45,
              v2 = v1 + cos(el + 0.35) * L * 0.45,
              nn = [-dx * 0.45, -dy * 0.45, 0.9],
              A0 = setz(x + dx * 0.006, y + dy * 0.006, z0, nn, c0),
              A1 = setz(x + dx * v1 - dy * br, y + dy * v1 + dx * br, z0 + h1, nn, c1),
              A2 = setz(x + dx * v1 + dy * br, y + dy * v1 - dx * br, z0 + h1, nn, c1),
              A3 = setz(x + dx * v2, y + dy * v2, z0 + h2, nn, c1);
            S.tri.push(A0, A2, A1, A1, A2, A3);
          }
        // the golden stamens
        const mi = setz(x, y, z0 + rr * 0.42, [0, 0, 1], [0.72, 0.42, 0.05]),
          Q = Array.from({ length: 7 }, (_, j) =>
            setz(
              x + cos((j / 7) * 2 * PI) * rr * 0.27,
              y + sin((j / 7) * 2 * PI) * rr * 0.27,
              z0 + rr * 0.3,
              [cos(j), sin(j), 1.4],
              [0.6, 0.31, 0.03]
            )
          );
        for (let j = 0; j < 7; j++) S.tri.push(mi, Q[j], Q[(j + 1) % 7]);
      }
    }
    return S;
  }

  // the tones of loose pebbles and of soil (linear light)
  const KIES = [
      [0.34, 0.31, 0.26],
      [0.46, 0.42, 0.35],
      [0.24, 0.225, 0.2],
      [0.55, 0.52, 0.46],
      [0.3, 0.24, 0.18],
    ],
    // what grows where: [on the bank, at the water's edge, in the shallow water]
    PFLANZEN = {
      strand: [['t_segge'], [], []],
      stein: [['t_pfennig', 'thymian', 't_segge', 'frauenmantel'], ['t_sumpfdotter', 't_segge', 't_vergiss'], []],
      stauden: [
        ['frauenmantel', 'storchschnabel', 't_segge', 'taglilie', 't_weiderich', 't_pfennig'],
        ['t_sumpfdotter', 't_iris', 't_weiderich', 't_vergiss', 't_segge', 't_minze'],
        ['t_hechtkraut', 't_iris', 't_tannenwedel'],
      ],
      schilf: [
        ['t_weiderich', 't_segge', 'frauenmantel'],
        ['t_segge', 't_iris', 't_minze'],
        ['t_kolben', 't_schilf', 't_kolben', 't_tannenwedel'],
      ],
    };

  // water t metres deep: its own colour and how much of the ground it covers – clear at the edge, brown-green, nearly black over the deep
  const wasserfarbe = t => {
    const g = glatt(0, 0.4, t);
    return [
      mix(0.085, 0.014, g),
      mix(0.088, 0.024, g),
      mix(0.05, 0.017, g),
      clamp(0.06 + 0.93 * (1 - exp(-t * 7.5)), 0, 0.985),
    ];
  };
  function bau(K, T0, o, B) {
    const F = feld(o.f, o.ufer),
      { P, U, k, D } = F,
      A = GBFORM.inhalt(P),
      N = GBFORM.netz(P, max(0.25, Math.sqrt(A / 1100)), LIPPE),
      n = N.s.length,
      ART = o.ufer || 'natur';
    // ---- the ground of the basin: pebbles at the bank, wet at the water's edge, mud further down ----
    const pos = new Array(n * 3),
      f = new Array(n * 4);
    for (let i = 0; i < n; i++) {
      const x = N.pos[i * 2],
        y = N.pos[i * 2 + 1],
        s = N.s[i],
        z = s <= 1e-6 ? 0.004 : s <= LIPPE + 1e-3 ? 0.013 : -F.tiefe(x, y),
        w = -z - WS, // under the water
        nass = 1 - 0.5 * glatt(-0.045, 0, w),
        tief = glatt(0.02, 0.45, w),
        // the bank between the beaches is soil with pebbles in it
        erde = F.strecke(x, y).art === 'strand' ? 0 : 0.62 * (1 - glatt(0, 0.12, w)),
        c = [mix(1.02, 0.5, erde), mix(1, 0.4, erde), mix(0.96, 0.31, erde)];
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      f[i * 4] = c[0] * nass * mix(1, 0.34, tief);
      f[i * 4 + 1] = c[1] * nass * mix(1, 0.36, tief);
      f[i * 4 + 2] = c[2] * nass * mix(1, 0.24, tief);
      f[i * 4 + 3] = s <= 1e-6 ? 0.12 : 1;
    }
    K.netz('teich_grund', { pos, tri: N.tri, f, c: null });
    // … and the lid: where the garden's closed ground must not show (gb_teich_3d.js), everything inside the rim
    const innen = [];
    for (let i = 0; i < N.tri.length; i += 3)
      if (min(N.s[N.tri[i]], N.s[N.tri[i + 1]], N.s[N.tri[i + 2]]) > 1e-6)
        innen.push(N.tri[i], N.tri[i + 1], N.tri[i + 2]);
    K.netz('teich_deckel', { pos: pos.map((v, i) => (i % 3 === 2 ? 0.004 : v)), tri: innen });
    // ---- the water: clear at the edge, one sees the pebbles; dark over the deep ----
    const W = GBFORM.netz(P, max(0.3, Math.sqrt(A / 900)), 0.1),
      wp = [],
      wf = [];
    for (let i = 0; i < W.s.length; i++) {
      const x = W.pos[i * 2],
        y = W.pos[i * 2 + 1];
      wp.push(x, y, -WS);
      wf.push(...wasserfarbe(max(0, F.tiefe(x, y) - WS)));
    }
    K.netz('teich_wasser', { pos: wp, tri: W.tri, f: wf });

    // ---- stones along the water's edge, in groups, half in the water; pebbles on the beaches ----
    const S = [GBWEG.sammler(), GBWEG.sammler(), GBWEG.sammler()],
      X = GBWEG.sammler(),
      steine = [],
      frei = (x, y, r, f = 0.8) => steine.every(q => hypot(q[0] - x, q[1] - y) > (q[2] + r) * f);
    let zahl = 0;
    // the place s metres along the rim and d metres inside
    const ort = (s, d) => {
      const p = F.wo(s),
        a = F.wo(s - 0.12),
        b = F.wo(s + 0.12),
        l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
      let nx = -(b[1] - a[1]) / l,
        ny = (b[0] - a[0]) / l;
      if (!drin(P, p[0] + nx * 0.04, p[1] + ny * 0.04)) {
        nx = -nx;
        ny = -ny;
      }
      return [p[0] + nx * d, p[1] + ny * d, nx, ny];
    };
    const stein = (x, y, a, i, tauch = 0.3) => {
      const b = a * (0.62 + 0.3 * rnd(i, k + 32)),
        h = b * (0.72 + 0.4 * rnd(i, k + 33)),
        z = -max(-0.013, F.tiefe(x, y));
      findling(
        S[floor(rnd(i, k + 34) * 3)],
        x,
        y,
        z + h * (0.42 - tauch),
        a,
        b,
        h,
        rnd(i, k + 35) * 2 * PI,
        i * 7 + k,
        a > 0.2 ? 12 : 9
      );
      steine.push([x, y, a]);
      zahl++;
    };
    const gr = clamp(D / 1.5, 0.62, 1.25),
      leicht = !!o.skizze; // its outline is being drawn: water, bank, a few plants
    for (const [j, e] of leicht ? [] : F.L.entries()) {
      const l = e.s1 - e.s0,
        s0 = F.von + e.s0;
      if (e.art === 'stein') {
        // a big one, others leaning at it, small ones before them
        const m = max(2, round(l / 0.34));
        for (let i = 0; i < m; i++) {
          const q = j * 97 + i,
            a = (i === floor(m / 2) ? 0.2 + 0.14 * rnd(q, k + 41) : 0.085 + 0.09 * rnd(q, k + 41)) * gr,
            s = s0 + ((i + 0.2 + 0.6 * rnd(q, k + 42)) / m) * l,
            [x, y] = ort(s, F.u(s) * (0.62 + 0.75 * rnd(q, k + 43)));
          if (F.innen(x, y) > a * 0.5 && frei(x, y, a)) stein(x, y, a, q);
          if (rnd(q, k + 44) > 0.5) {
            const a2 = 0.04 + 0.05 * rnd(q, k + 45),
              [x2, y2] = ort(s + 0.12, F.u(s) + 0.1 + 0.3 * rnd(q, k + 46));
            if (F.innen(x2, y2) > 0.1 && frei(x2, y2, a2)) stein(x2, y2, a2, q + 50000, 0.2);
          }
        }
      } else {
        const m = round((l / 1.1) * (e.art === 'strand' ? 1.5 : e.art === 'schilf' ? 0.5 : 0.9));
        for (let i = 0; i < m; i++) {
          const q = j * 97 + i + 30000,
            a = (0.06 + 0.11 * Math.pow(rnd(q, k + 41), 1.6)) * gr,
            s = s0 + rnd(q, k + 42) * l,
            [x, y] = ort(s, F.u(s) * (0.4 + 0.9 * rnd(q, k + 43)));
          if (F.innen(x, y) > a * 0.6 && frei(x, y, a)) stein(x, y, a, q);
        }
      }
    }
    S.forEach((q, j) => {
      if (q.tri.length) K.netz('teich_stein' + (j + 1), { pos: q.pos, nor: q.nor, tri: q.tri, uv: q.uv });
    });
    const nK = leicht ? 0 : min(1100, round(U * (ART === 'kies' ? 42 : 26)));
    for (let i = 0; i < nK; i++) {
      const s = rnd(i, k + 51) * U,
        e = F.bei(s).art;
      if (e !== 'strand' && rnd(i, k + 52) > (e === 'stein' ? 0.55 : 0.28)) continue;
      const g = mix(0.009, 0.034, Math.pow(rnd(i, k + 53), 2.1)),
        [x, y] = ort(s, mix(0.02, F.u(s) * 1.5 + 0.1, rnd(i, k + 54))),
        t = F.tiefe(x, y),
        h = 0.85 + 0.3 * rnd(i, k + 55);
      if (F.innen(x, y) < 0.02) continue;
      GBWEG.kuppe(
        X,
        x,
        y,
        -t - g * 0.2,
        g,
        g * (0.62 + 0.33 * rnd(i, k + 56)),
        g * (0.6 + 0.3 * rnd(i, k + 57)),
        rnd(i, k + 58) * 2 * PI,
        KIES[floor(rnd(i, k + 59) * KIES.length)].map(v => v * h * (t > WS - 0.03 ? 0.5 : 1)),
        { n: g > 0.02 ? 6 : 5, k: i }
      );
    }
    // the lawn's blades hang over the edge, in tufts, not at the beach
    const nH = leicht ? 0 : min(900, round(U * 11));
    for (let i = 0; i < nH; i++) {
      const s = ((i + rnd(i, k + 61)) / nH) * U;
      if (F.bei(s).art === 'strand' && rnd(i, k + 62) > 0.25) continue;
      if (GBFORM.welle(s * 1.3, k + 5) < -0.45) continue;
      const [x, y, nx, ny] = ort(s, 0.01 + 0.09 * rnd(i, k + 63));
      GBWEG.buschel(X, x, y, nx, ny, i * 7 + k, 0.1, 3 + floor(rnd(i, k + 64) * 3));
    }
    GBWEG.ablegen(K, 'teich_lose', X);

    // ---- what grows there: drifts along each stretch, low in front, tall at the back ----
    const G = [];
    let nr = 0;
    const setz = (art, x, y, h = 1) => {
      nr++;
      const t = F.tiefe(x, y);
      G.push({
        art,
        x,
        y,
        z: -t - (t > WS ? 0 : 0.01),
        h: h * (0.86 + 0.28 * rnd(nr, k + 71)),
        k: round(rnd(nr, k + 72) * 1e6),
      });
    };
    const nah = (x, y, r) =>
      G.some(q => hypot(q.x - x, q.y - y) < r) || steine.some(q => hypot(q[0] - x, q[1] - y) < q[2] * 0.75);
    // (a long shore is planted in groups with open stretches between them: at most about 260 plants)
    const dicht = (ART === 'wild' ? 1.45 : ART === 'kies' ? 0.5 : 1) * min(1, 46 / U) * (leicht ? 0.3 : 1);
    for (const [j, e] of F.L.entries()) {
      const l = e.s1 - e.s0,
        s0 = F.von + e.s0,
        W3 = PFLANZEN[e.art];
      W3.forEach((V, reihe) => {
        if (!V.length) return;
        // two kinds to a stretch in each row, one after the other
        const a1 = V[floor(rnd(j * 5 + reihe, k + 73) * V.length)],
          a2 = V[floor(rnd(j * 5 + reihe, k + 74) * V.length)],
          je = [3.1, 3.4, 4.2][reihe] * dicht * (e.art === 'strand' ? 0.35 : e.art === 'stein' ? 0.75 : 1),
          m = round(l * je);
        for (let i = 0; i < m; i++) {
          const q = j * 131 + reihe * 37 + i,
            s = s0 + ((i + 0.15 + 0.7 * rnd(q, k + 75)) / m) * l,
            u = F.u(s),
            d =
              reihe === 0
                ? mix(0.03, u * 0.62, rnd(q, k + 76))
                : reihe === 1
                  ? u * mix(0.75, 1.12, rnd(q, k + 76))
                  : u + mix(0.05, 0.42, rnd(q, k + 76)) * clamp(D, 0.5, 1.2),
            [x, y] = ort(s, d),
            art = i / m + 0.25 * (rnd(q, k + 77) - 0.5) < 0.55 ? a1 : a2;
          if (F.innen(x, y) < 0.02 || nah(x, y, reihe === 2 ? 0.13 : 0.17)) continue;
          if (reihe === 2 && F.tiefe(x, y) > WS + 0.34) continue;
          setz(art, x, y);
        }
      });
    }
    // water lilies: two or three groups over the deep part, never more than a third of the water
    const TW = GBFORM.streu(P, 0.42, k + 91).filter(q => F.tiefe(q[0], q[1]) > WS + min(0.24, F.tief * 0.5)),
      nS = TW.length ? clamp(round((F.flaeche * (ART === 'kies' ? 0.16 : 0.26)) / 0.42), 1, 26) : 0,
      R3 = [],
      rosa = rnd(5, k),
      Z = [];
    for (let i = 0; i < clamp(round(F.flaeche / 5), 1, 4) && TW.length; i++) {
      let b = null,
        bw = -1;
      for (const q of TW) {
        let w = Z.length ? 1e9 : 1;
        for (const z of Z) w = min(w, hypot(z[0] - q[0], z[1] - q[1]));
        w *= 0.6 + 0.8 * q[2];
        if (w > bw) {
          bw = w;
          b = q;
        }
      }
      Z.push(b);
    }
    TW.map(q => [min(...Z.map((z, i) => hypot(z[0] - q[0], z[1] - q[1]) * (1 + 0.35 * i))) + 0.2 * q[2], q])
      .sort((a, b) => a[0] - b[0])
      .slice(0, nS)
      .forEach(([, q], i) => {
        R3.push({
          x: q[0],
          y: q[1],
          z: -WS,
          h: 0.85 + 0.35 * q[2],
          k: round(q[2] * 1e4) + i,
          rosa: rosa > 0.55 ? i % 3 === 0 : false,
        });
      });
    if (R3.length)
      K.P.push({ t: 'seerosen', m: 'teich_blatt', ph: 0, c: [0, 0, 0], r: hypot(o.w, o.d) / 2, liste: R3 });
    K.P.push({
      t: 'bausatz',
      m: 'teich_gruen',
      ph: 0,
      c: [0, 0, 0.3],
      r: hypot(o.w, o.d) / 2,
      fein: clamp(Math.sqrt(110 / max(1, G.length)), 0.4, 1),
      liste: G,
    });

    // ---- the list, the facts ----
    const breit = 2 * F.tief + 0.8;
    K.fl('Garten', 'Teichfolie EPDM 1 mm mit Schutzvlies', r1((o.w + breit) * (o.d + breit)));
    K.fl('Garten', 'Feldsteine für das Ufer', zahl, 'Stück');
    K.fl('Garten', 'Kies 16/32 für Ufer und flache Zonen, 5 cm', r1(max(0.5, U * (ART === 'kies' ? 0.8 : 0.45))));
    K.fl('Garten', 'Wasserpflanzen (Seerose, Rohrkolben, Sumpfdotterblume, Tannenwedel)', max(1, round(A / 8)), 'Satz');
    const zaehl = {};
    for (const q of G) zaehl[q.art] = (zaehl[q.art] || 0) + 1;
    if (R3.length) zaehl.t_seerose = R3.length;
    B.top = ART === 'kies' ? 0.8 : 1.4;
    B.drape = true;
    B.teich = true;
    B.name = { natur: 'Naturteich', kies: 'Teich mit Kiesufer', wild: 'Wilder Teich' }[ART];
    B.info = {
      teich: max(10, round((F.m3 * 1000) / 50) * 50),
      tief: r2(F.tief - WS),
      m3: r1(F.m3 * 1.15 + A * 0.12),
      wasser: r1(F.flaeche),
      pflanzen: G.length + R3.length,
      arten: zaehl,
    };
    return B;
  }
  return { feld, bau, findling, seerosen, wasserfarbe, UFER, WS, LIPPE, saat };
})();
if (typeof window !== 'undefined') window.GBTEICH = GBTEICH;
