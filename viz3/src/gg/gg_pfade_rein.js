// ===================== natur-pfade 1: the memory of the feet – where one walks, how the grass forgets, the lines in it, the ways one would take (GGPFREIN, pure) =====================
// Falko, 22.12.2026: „Pfade entstehen beim Gehen – wo du oft läufst, wird das Gras dünner. Der Planer schlägt genau dort einen Weg vor.“
// A fine grid over the garden (cells of 0.2 m) counts passes: 1 = somebody walked here once. All coordinates are metres in the garden's own drawing (LAGE.zurueck),
// so what was trodden stays with the garden however it lies in the world.
//   GGPFREIN.gitter([x0, x1, y0, y1])   a grid { c, x0, y0, nx, ny, w: passes per cell, bx, by: how far the grass is bent and where to, tau: dew or snow swept }
//   .tritt(G, x0, y0, x1, y1, o)        somebody goes from … to …     o: { n: weight (1), s: half width of a tread, biegt, tau } → true when a cell changed
//   .tret(w)                            passes → 0 … 1 how trodden (5 passes 0.12, 20: 0.41, 60: 0.79)
//   .vergiss(G, tage, doy)              the grass comes back: weeks in the growing season, fastest in May, hardly at all in winter
//   .richte(G, sek)                     bent blades rise again within about a minute → how many cells are still bent
//   .sichern(G, max) .laden(G, s)       small text for the browser (≤ max characters) and back (also into a grid with another box)
//   .linien(G, o)                       the trodden lines: [{ P: [[x, y] …], lang, w: mean passes, breit }] longest use first     o: { ab, lang }
//   .laeufe(S, o)                       the ways people would take in a garden: [{ von, nach, P, mal, lang, umweg, komfort }]
//   .netz(L, box)                       … laid together as one worn network, the same lines as .linien gives
import { GBFORM } from '../gbau/gb_form.js';
export const GGPFREIN = (() => {
  const C = 0.2,
    MAXW = 220,
    HALB = 38; // passes after which 63 % of the sward is gone
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const tret = w => 1 - Math.exp(-w / HALB);
  const h2 = (i, j) => {
    const v = Math.sin(i * 127.1 + j * 311.7 + 0.71) * 43758.5453;
    return v - Math.floor(v);
  };
  // soft noise over the ground, 0 … 1
  function rausch(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y),
      s = t => t * t * (3 - 2 * t),
      u = s(x - i),
      v = s(y - j),
      a = h2(i, j),
      b = h2(i + 1, j),
      c = h2(i, j + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + h2(i + 1, j + 1)) * u * v;
  }
  const passes = t => -HALB * Math.log(1 - clamp(t, 0, 0.999));

  function gitter(box) {
    const x0 = Math.floor(box[0]),
      y0 = Math.floor(box[2]),
      nx = Math.round((Math.ceil(box[1]) - x0) / C),
      ny = Math.round((Math.ceil(box[3]) - y0) / C),
      n = nx * ny;
    return {
      c: C,
      x0,
      y0,
      nx,
      ny,
      w: new Float32Array(n),
      bx: new Float32Array(n),
      by: new Float32Array(n),
      tau: new Float32Array(n),
      krumm: new Set(), // the cells whose grass is bent right now
    };
  }
  const zelle = (G, x, y) => {
    const i = Math.floor((x - G.x0) / G.c),
      j = Math.floor((y - G.y0) / G.c);
    return i < 0 || j < 0 || i >= G.nx || j >= G.ny ? -1 : j * G.nx + i;
  };
  // the grid's value between the cells' middles
  function wert(G, x, y, F = G.w) {
    const u = (x - G.x0) / G.c - 0.5,
      v = (y - G.y0) / G.c - 0.5,
      i = Math.floor(u),
      j = Math.floor(v),
      a = u - i,
      b = v - j,
      f = (p, q) => (p < 0 || q < 0 || p >= G.nx || q >= G.ny ? 0 : F[q * G.nx + p]);
    return (f(i, j) * (1 - a) + f(i + 1, j) * a) * (1 - b) + (f(i, j + 1) * (1 - a) + f(i + 1, j + 1) * a) * b;
  }
  // A pass along a straight line adds n in its middle whatever the size of the steps: each bit of way ds adds ds / (s · √2π) · exp(−r² / 2s²).
  function tritt(G, x0, y0, x1, y1, o = {}) {
    const d = Math.hypot(x1 - x0, y1 - y0);
    if (!(d > 1e-6) || d > 3) return false; // (more than 3 m at once is no step: a jump of the view, a teleport)
    const n = o.n ?? 1,
      s = o.s ?? 0.155,
      ux = (x1 - x0) / d,
      uy = (y1 - y0) / d,
      m = Math.max(1, Math.ceil(d / 0.1)),
      ds = d / m,
      k = (n * ds) / (s * 2.5066),
      R = s * 2.6,
      biegt = o.biegt ?? 1;
    let ch = false;
    for (let q = 0; q < m; q++) {
      const x = x0 + ux * (q + 0.5) * ds,
        y = y0 + uy * (q + 0.5) * ds,
        i0 = Math.max(0, Math.floor((x - R - G.x0) / G.c)),
        i1 = Math.min(G.nx - 1, Math.floor((x + R - G.x0) / G.c)),
        j0 = Math.max(0, Math.floor((y - R - G.y0) / G.c)),
        j1 = Math.min(G.ny - 1, Math.floor((y + R - G.y0) / G.c));
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const dx = G.x0 + (i + 0.5) * G.c - x,
            dy = G.y0 + (j + 0.5) * G.c - y,
            r2 = dx * dx + dy * dy;
          if (r2 > R * R) continue;
          const g = Math.exp(-r2 / (2 * s * s)),
            z = j * G.nx + i;
          if (n > 0) G.w[z] = Math.min(MAXW, G.w[z] + k * g);
          if (biegt > 0) {
            // pressed forward and a little to the side, away from the foot
            const b = Math.min(1, g * 1.25) * biegt,
              e = Math.hypot(ux + dx * 1.6, uy + dy * 1.6) || 1,
              vx = ((ux + dx * 1.6) / e) * b,
              vy = ((uy + dy * 1.6) / e) * b;
            if (b > Math.hypot(G.bx[z], G.by[z]) - 0.05) {
              G.bx[z] = vx;
              G.by[z] = vy;
              G.krumm.add(z);
            }
          }
          if (o.tau) G.tau[z] = Math.max(G.tau[z], Math.min(1, g * 1.5) * o.tau);
          ch = true;
        }
    }
    return ch;
  }
  // the share of the worn that a day gives back, by the day of the year: nothing grows in the cold, everything in May
  const JAHR = [
    [1, 0.02],
    [60, 0.08],
    [90, 0.6],
    [115, 1.5],
    [135, 2],
    [165, 1.6],
    [200, 0.9],
    [230, 0.9],
    [260, 1.1],
    [290, 0.6],
    [320, 0.12],
    [366, 0.02],
  ];
  function wuchs(doy) {
    const d = (((((doy || 150) - 1) % 366) + 366) % 366) + 1;
    for (let i = 1; i < JAHR.length; i++)
      if (d <= JAHR[i][0]) {
        const [a, p] = JAHR[i - 1],
          [b, q] = JAHR[i];
        return p + ((q - p) * (d - a)) / (b - a);
      }
    return 0.02;
  }
  // three weeks of an ordinary summer halve what was trodden; bare earth has to be grown over from its edges and takes twice as long
  function vergiss(G, tage, doy) {
    if (!(tage > 0)) return false;
    let ch = false;
    const w = G.w;
    // (long absences in steps of a week, with the season going on)
    for (let rest = Math.min(tage, 730), d = doy; rest > 0; rest -= 7, d += 7) {
      const dt = Math.min(7, rest),
        r = (Math.LN2 / 21) * wuchs(d) * dt;
      if (r < 1e-7) continue;
      for (let z = 0; z < w.length; z++)
        if (w[z] > 0) {
          w[z] *= Math.exp(-r * (1 - 0.5 * tret(w[z])));
          if (w[z] < 0.05) w[z] = 0;
          ch = true;
        }
    }
    return ch;
  }
  function richte(G, sek) {
    const f = Math.exp(-sek / 20);
    for (const z of G.krumm) {
      G.bx[z] *= f;
      G.by[z] *= f;
      if (Math.abs(G.bx[z]) + Math.abs(G.by[z]) < 0.05) {
        G.bx[z] = G.by[z] = 0;
        G.krumm.delete(z);
      }
    }
    return G.krumm.size;
  }

  // ---------------- kept in the browser ----------------
  const b64 = s => btoa(s),
    a64 = s => atob(s);
  const K = 30; // steps of the logarithm: a pass more or less among few, one in forty among many
  const zuZahl = w => (w > 0 ? clamp(Math.round(Math.log2(1 + w) * K), 1, 255) : 0),
    zuW = q => (q ? 2 ** (q / K) - 1 : 0);
  function sichern(G, max = 38000) {
    let d = '';
    for (let ab = 0.35; ab < 200; ab *= 1.6) {
      // zero, then how many of them; anything else as it is
      const A = [];
      for (let z = 0; z < G.w.length;) {
        if (G.w[z] >= ab) A.push(zuZahl(G.w[z++]));
        else {
          let k = 0;
          while (z < G.w.length && G.w[z] < ab && k < 255) (k++, z++);
          A.push(0, k);
        }
      }
      // (the long empty end)
      while (A.length > 1 && A[A.length - 2] === 0) A.length -= 2;
      let s = '';
      for (let i = 0; i < A.length; i++) s += String.fromCharCode(A[i]);
      d = b64(s);
      if (d.length <= max) break;
      d = '';
    }
    return { v: 1, c: G.c, x0: G.x0, y0: G.y0, nx: G.nx, ny: G.ny, d };
  }
  const gut = s =>
    !!s &&
    s.v === 1 &&
    s.c === C &&
    [s.x0, s.y0, s.nx, s.ny].every(Number.isInteger) &&
    s.nx > 0 &&
    s.ny > 0 &&
    s.nx * s.ny < 4e5 &&
    typeof s.d === 'string' &&
    s.d.length < 60000;
  function laden(G, s) {
    if (!gut(s)) return false;
    let raw;
    try {
      raw = a64(s.d);
    } catch (e) {
      return false;
    }
    const dx = Math.round((s.x0 - G.x0) / C),
      dy = Math.round((s.y0 - G.y0) / C),
      n = s.nx * s.ny;
    G.w.fill(0);
    for (let k = 0, z = 0; k < raw.length && z < n; k++) {
      const q = raw.charCodeAt(k);
      if (!q) {
        z += raw.charCodeAt(++k) || 0;
        continue;
      }
      const i = (z % s.nx) + dx,
        j = Math.floor(z / s.nx) + dy;
      if (i >= 0 && j >= 0 && i < G.nx && j < G.ny) G.w[j * G.nx + i] = zuW(q);
      z++;
    }
    return true;
  }
  function leeren(G) {
    for (const k of ['w', 'bx', 'by', 'tau']) G[k].fill(0);
    G.krumm.clear();
  }

  // ---------------- a heap for the searches ----------------
  function haufen() {
    const K = [],
      V = [];
    return {
      get n() {
        return K.length;
      },
      rein(k, v) {
        let i = K.length;
        K.push(k);
        V.push(v);
        while (i) {
          const p = (i - 1) >> 1;
          if (K[p] <= k) break;
          K[i] = K[p];
          V[i] = V[p];
          i = p;
        }
        K[i] = k;
        V[i] = v;
      },
      raus() {
        const v = V[0],
          k = K.pop(),
          e = V.pop(),
          n = K.length;
        if (n) {
          let i = 0;
          for (;;) {
            let c = 2 * i + 1;
            if (c >= n) break;
            if (c + 1 < n && K[c + 1] < K[c]) c++;
            if (K[c] >= k) break;
            K[i] = K[c];
            V[i] = V[c];
            i = c;
          }
          K[i] = k;
          V[i] = e;
        }
        return v;
      },
    };
  }
  const lang = P => {
    let s = 0;
    for (let i = 1; i < P.length; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    return s;
  };
  // a line of cells calmed: each point towards the mean of its neighbours, the ends stay; darf(x, y): may it lie there
  function glaette(P, runden, darf) {
    let L = P.map(p => p.slice());
    for (let r = 0; r < runden; r++) {
      const N = L.map(p => p.slice());
      for (let i = 1; i + 1 < L.length; i++) {
        const x = (L[i - 1][0] + 2 * L[i][0] + L[i + 1][0]) / 4,
          y = (L[i - 1][1] + 2 * L[i][1] + L[i + 1][1]) / 4;
        if (!darf || darf(x, y)) N[i] = [x, y];
      }
      L = N;
    }
    return L;
  }

  // ---------------- the lines in what was trodden ----------------
  const NB = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, Math.SQRT2],
    [1, -1, Math.SQRT2],
    [-1, 1, Math.SQRT2],
    [-1, -1, Math.SQRT2],
  ];
  // Along the ridge: cells with fewer passes cost more, so the shortest way between two far ends of a trodden place runs down its middle. The longest such way
  // is the first line; what is left of the place hangs on it as branches.
  function linien(G, o = {}) {
    const ab = o.ab ?? 12,
      min = o.lang ?? 2.5,
      { nx, ny, c } = G,
      // softened a little: single feet beside the line are no branches
      W = new Float32Array(G.w.length),
      an = new Uint8Array(G.w.length),
      out = [];
    for (let j = 1; j + 1 < ny; j++)
      for (let i = 1; i + 1 < nx; i++) {
        const z = j * nx + i;
        W[z] =
          (G.w[z] * 4 +
            2 * (G.w[z - 1] + G.w[z + 1] + G.w[z - nx] + G.w[z + nx]) +
            G.w[z - nx - 1] +
            G.w[z - nx + 1] +
            G.w[z + nx - 1] +
            G.w[z + nx + 1]) /
          16;
        if (W[z] >= ab * 0.8) an[z] = 1;
      }
    const D = new Float64Array(W.length),
      vor = new Int32Array(W.length),
      M = new Float32Array(W.length); // metres along the way found
    function suche(quellen, zellen) {
      for (const z of zellen) D[z] = Infinity;
      const H = haufen();
      for (const z of quellen) {
        D[z] = 0;
        M[z] = 0;
        vor[z] = -1;
        H.rein(0, z);
      }
      let weit = -1,
        wm = -1;
      const fertig = new Set();
      while (H.n) {
        const z = H.raus();
        if (fertig.has(z)) continue;
        fertig.add(z);
        if (M[z] > wm) {
          wm = M[z];
          weit = z;
        }
        const i = z % nx,
          j = (z - i) / nx;
        for (const [a, b, l] of NB) {
          const p = i + a,
            q = j + b;
          if (p < 0 || q < 0 || p >= nx || q >= ny) continue;
          const y = q * nx + p;
          if (!an[y] || fertig.has(y)) continue;
          const t = tret(W[y]),
            d = D[z] + l / (0.02 + t * t * t);
          if (d < D[y]) {
            D[y] = d;
            M[y] = M[z] + l * c;
            vor[y] = z;
            H.rein(d, y);
          }
        }
      }
      return weit;
    }
    const zurueck = z => {
      const L = [];
      for (let k = z; k >= 0; k = vor[k]) L.push(k);
      return L.reverse();
    };
    const punkt = z => [G.x0 + ((z % nx) + 0.5) * c, G.y0 + (Math.floor(z / nx) + 0.5) * c];
    const gesehen = new Uint8Array(W.length);
    for (let s = 0; s < W.length; s++) {
      if (!an[s] || gesehen[s]) continue;
      // one trodden place
      const Z = [s];
      gesehen[s] = 1;
      for (let k = 0; k < Z.length; k++) {
        const i = Z[k] % nx,
          j = (Z[k] - i) / nx;
        for (const [a, b] of NB) {
          const p = i + a,
            q = j + b;
          if (p < 0 || q < 0 || p >= nx || q >= ny) continue;
          const y = q * nx + p;
          if (an[y] && !gesehen[y]) {
            gesehen[y] = 1;
            Z.push(y);
          }
        }
      }
      if (Z.length * c * c < 0.6) continue;
      let L = zurueck(suche([suche([s], Z)], Z)),
        weg = [];
      const alle = new Set(); // cells beside a line already taken
      const nimm = L => {
        for (const z of L) {
          const i = z % nx,
            j = (z - i) / nx,
            r = 3;
          for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) alle.add((j + b) * nx + i + a);
        }
      };
      for (let n = 0; n < 12; n++) {
        const P = L.map(punkt),
          m = lang(P);
        if (m < min) break;
        weg.push(...L);
        nimm(L);
        // the middle of its strip, calmed
        const Q = glaette(P, 10),
          // how often: what the better half of its length has seen (ends fray out)
          ws = L.map(z => G.w[z]).sort((a, b) => a - b),
          w = ws[Math.floor(ws.length * 0.7)];
        // how wide the strip is where it was trodden half as much as in its middle
        let br = 0;
        for (let i = 3; i + 3 < Q.length; i += 3) {
          const dx = Q[i + 2][0] - Q[i - 2][0],
            dy = Q[i + 2][1] - Q[i - 2][1],
            l = Math.hypot(dx, dy) || 1,
            mid = tret(wert(G, Q[i][0], Q[i][1], W)) / 2;
          for (const sd of [1, -1])
            for (
              let q = 0;
              q < 1.2 && tret(wert(G, Q[i][0] - (dy / l) * q * sd, Q[i][1] + (dx / l) * q * sd, W)) > mid;
              q += 0.1
            )
              br += 0.1;
        }
        const nb = Math.max(1, Math.floor((Q.length - 4) / 3));
        out.push({ P: Q, lang: +lang(Q).toFixed(2), w, breit: +clamp(br / nb, 0.3, 2).toFixed(2), ast: n > 0 });
        // the farthest cell not yet beside a line, reached from the lines
        suche(weg, Z);
        let best = -1,
          bm = min;
        for (const z of Z) if (!alle.has(z) && D[z] < Infinity && M[z] > bm) ((bm = M[z]), (best = z));
        if (best < 0) break;
        L = zurueck(best);
      }
    }
    return out.sort((a, b) => b.lang * b.w - a.lang * a.w);
  }

  // ---------------- the ways one would take ----------------
  // S: { grenze: [[x, y] …], fest: [outline …] (one cannot go through), klein: [outline …] (a bench, a tank: one squeezes past), beete: [outline …] (one does not like to), baeume: [[x, y, crown radius, height] …],
  //      nass(x, y) → 0 … 1, hang(x, y) → rise per metre, bach(x, y) → true in its ditch, wege: [[[x, y] …] …] ways that are there, tritt(x, y) → 0 … 1 trodden,
  //      ziele: [{ id, name, art, x, y }] }        art: 'tor' | 'haus' | 'platz' | 'beet' | 'bach' | 'holz' | 'werk' | 'tier'
  // how often a week one goes from the one to the other
  const OFT = {
    tor: { haus: 14, platz: 3, beet: 1, bach: 0.5, holz: 1, werk: 4, tier: 1 },
    haus: { haus: 2.5, platz: 6, beet: 4, bach: 2, holz: 4, werk: 3, tier: 7 },
    platz: { platz: 1, beet: 1.5, bach: 2.5, holz: 1, werk: 1, tier: 1 },
    beet: { beet: 1.5, bach: 2, holz: 0.2, werk: 2, tier: 0.5 },
    bach: { bach: 0, holz: 0.1, werk: 0.5, tier: 0.5 },
    holz: { holz: 0, werk: 3, tier: 0.1 },
    werk: { werk: 1, tier: 0.5 },
    tier: { tier: 0.5 },
  };
  const oft = (a, b) => (OFT[a] && OFT[a][b]) ?? (OFT[b] && OFT[b][a]) ?? 1;
  const inPoly = (P, x, y) => {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const a = P[i],
        b = P[j];
      if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  };
  const abst = (P, x, y, zu = true) => {
    let m = Infinity;
    for (let i = zu ? 0 : 1, n = P.length; i < n; i++) {
      const a = P[(i + n - 1) % n],
        b = P[i],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      m = Math.min(m, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t));
    }
    return m;
  };
  const SCHRITTE = [];
  for (let a = -2; a <= 2; a++)
    for (let b = -2; b <= 2; b++) {
      const g = Math.max(Math.abs(a), Math.abs(b));
      if (g === 1 || (g === 2 && Math.abs(a) + Math.abs(b) === 3)) SCHRITTE.push([a, b, Math.hypot(a, b)]);
    }
  function laeufe(S, o = {}) {
    const Z = (S.ziele || []).filter(z => Number.isFinite(z.x) && Number.isFinite(z.y));
    if (!S.grenze || S.grenze.length < 3 || Z.length < 2) return [];
    const c = o.c || 0.4,
      B = GBFORM.kasten(S.grenze),
      x0 = B[0],
      y0 = B[2],
      nx = Math.ceil((B[1] - x0) / c) + 1,
      ny = Math.ceil((B[3] - y0) / c) + 1,
      K = new Float32Array(nx * ny).fill(Infinity),
      KB = L => (L || []).map(P => ({ P, k: GBFORM.kasten(P) })),
      nah = (q, x, y, m) => x > q.k[0] - m && x < q.k[1] + m && y > q.k[2] - m && y < q.k[3] + m,
      fest = KB(S.fest),
      klein = KB(S.klein),
      beete = KB(S.beete),
      wege = KB(S.wege);
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const x = x0 + i * c,
          y = y0 + j * c;
        if (!inPoly(S.grenze, x, y)) continue;
        let k = 1;
        const g = abst(S.grenze, x, y);
        if (g < 0.8) k += 1.2 * (0.8 - g); // nobody brushes along the fence
        for (const q of fest)
          if (nah(q, x, y, 0.9)) {
            const d = inPoly(q.P, x, y) ? 0 : abst(q.P, x, y);
            if (d < 0.27) k = Infinity;
            else if (d < 0.9) k += 1.1 * (0.9 - d);
          }
        for (const q of klein)
          if (nah(q, x, y, 0.3)) k = inPoly(q.P, x, y) ? Infinity : k + 0.8 * (abst(q.P, x, y) < 0.3);
        for (const q of beete)
          if (nah(q, x, y, 0.3)) {
            if (inPoly(q.P, x, y)) k += 14;
            else if (abst(q.P, x, y) < 0.3) k += 1;
          }
        for (const t of S.baeume || []) {
          const d = Math.hypot(t[0] - x, t[1] - y);
          if (d < 0.4) k = Infinity;
          else if (d < (t[2] || 1)) k += (t[3] || 6) < 3 ? 3 : 0.5 * (1 - d / (t[2] || 1)); // (a low crown is in the way, a high one hardly)
        }
        if (S.bach && S.bach(x, y)) k += 25;
        if (S.nass) k += 1.4 * clamp(S.nass(x, y) || 0, 0, 1);
        if (S.hang) k += 5 * Math.min(1, Math.abs(S.hang(x, y) || 0));
        for (const q of wege) if (nah(q, x, y, 0.5) && abst(q.P, x, y, false) < 0.5) k *= 0.62;
        if (S.tritt) k *= 1 - 0.35 * clamp(S.tritt(x, y) || 0, 0, 1); // where a trail lies already one goes on it
        K[j * nx + i] = k;
      }
    // each aim onto the next cell one can stand on
    const naechste = (x, y) => {
      let b = -1,
        bd = 9;
      for (let j = Math.max(0, Math.floor((y - y0) / c) - 6); j < Math.min(ny, (y - y0) / c + 7); j++)
        for (let i = Math.max(0, Math.floor((x - x0) / c) - 6); i < Math.min(nx, (x - x0) / c + 7); i++) {
          if (!(K[j * nx + i] < 9)) continue;
          const d = Math.hypot(x0 + i * c - x, y0 + j * c - y);
          if (d < bd) ((bd = d), (b = j * nx + i));
        }
      return b;
    };
    const ziel = Z.map(z => naechste(z.x, z.y)),
      A = new Float32Array(nx * ny); // how much was walked here in the round before: a trail draws others to it
    let R = [];
    const D = new Float64Array(nx * ny),
      vor = new Int32Array(nx * ny);
    for (let runde = 0; runde < 3; runde++) {
      const F = new Float32Array(nx * ny);
      R = [];
      for (let a = 0; a + 1 < Z.length; a++) {
        if (ziel[a] < 0) continue;
        D.fill(Infinity);
        vor.fill(-1);
        D[ziel[a]] = 0;
        const H = haufen();
        H.rein(0, ziel[a]);
        const zu = new Uint8Array(nx * ny);
        while (H.n) {
          const z = H.raus();
          if (zu[z]) continue;
          zu[z] = 1;
          const i = z % nx,
            j = (z - i) / nx;
          for (const [p, q, l] of SCHRITTE) {
            const u = i + p,
              v = j + q;
            if (u < 0 || v < 0 || u >= nx || v >= ny) continue;
            const y = v * nx + u;
            if (zu[y] || !(K[y] < Infinity)) continue;
            // (a long step passes between two cells: neither may be shut)
            if (
              l > 2 &&
              !(
                K[(j + (q >> 1)) * nx + i + (p >> 1)] < Infinity &&
                K[(j + ((q + 1) >> 1)) * nx + i + ((p + 1) >> 1)] < Infinity
              )
            )
              continue;
            const d = D[z] + l * c * 0.5 * (K[z] * A2(A[z]) + K[y] * A2(A[y]));
            if (d < D[y]) {
              D[y] = d;
              vor[y] = z;
              H.rein(d, y);
            }
          }
        }
        for (let b = a + 1; b < Z.length; b++) {
          const mal = oft(Z[a].art, Z[b].art) * (Z[a].g ?? 1) * (Z[b].g ?? 1);
          if (ziel[b] < 0 || !(D[ziel[b]] < Infinity) || mal < 0.3) continue;
          const L = [];
          for (let k = ziel[b]; k >= 0; k = vor[k]) {
            L.push(k);
            F[k] += mal;
          }
          L.reverse();
          R.push({ a, b, mal, L });
        }
      }
      // (spread to the neighbours, as people do not walk in single file)
      for (let j = 1; j + 1 < ny; j++)
        for (let i = 1; i + 1 < nx; i++) {
          const z = j * nx + i;
          A[z] = 0.5 * F[z] + 0.125 * (F[z - 1] + F[z + 1] + F[z - nx] + F[z + nx]);
        }
    }
    const frei = (x, y) => {
      const i = Math.round((x - x0) / c),
        j = Math.round((y - y0) / c);
      return i >= 0 && j >= 0 && i < nx && j < ny && K[j * nx + i] < 9;
    };
    return R.map(r => {
      let P = r.L.map(k => [x0 + (k % nx) * c, y0 + Math.floor(k / nx) * c]);
      P = glaette(GBFORM.kurve(P, false, 0.5), 8, frei);
      const za = Z[r.a],
        zb = Z[r.b],
        l = lang(P),
        // the effort of the way as the ground makes it (without what the feet of others smooth)
        muehe = r.L.reduce((s, k, i) => {
          if (!i) return 0;
          const q = r.L[i - 1];
          return s + 0.5 * (K[k] + K[q]) * c * Math.hypot((k % nx) - (q % nx), Math.floor(k / nx) - Math.floor(q / nx));
        }, 0),
        luft = Math.max(0.5, Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]));
      return {
        von: za.id,
        nach: zb.id,
        P,
        mal: +r.mal.toFixed(2),
        lang: +l.toFixed(1),
        umweg: +(l / luft).toFixed(2),
        // 1: straight, dry, even – 0.5: twice the effort of that
        komfort: +clamp(luft / Math.max(luft, muehe), 0, 1).toFixed(2),
      };
    }).sort((p, q) => q.mal - p.mal);
  }
  const A2 = f => 1 - 0.42 * (f / (f + 6));
  // the ways walked into a grid of their own (wochen: for how long) – a network of trails instead of a bundle of lines
  function einlaufen(G, L, wochen = 4) {
    for (const r of L) {
      const P = GBFORM.kurve(r.P, false, 0.3);
      for (let i = 1; i < P.length; i++)
        tritt(G, P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], { n: r.mal * wochen, s: 0.18, biegt: 0 });
    }
    return G;
  }
  function netz(L, box, wochen = 4) {
    return linien(einlaufen(gitter(box), L, wochen), { ab: 6, lang: 1.5 });
  }
  return {
    C,
    HALB,
    h2,
    rausch,
    gitter,
    zelle,
    wert,
    tritt,
    tret,
    passes,
    wuchs,
    vergiss,
    richte,
    sichern,
    laden,
    gut,
    leeren,
    linien,
    laeufe,
    einlaufen,
    netz,
    lang,
    glaette,
    abst,
    inPoly,
  };
})();
if (typeof window !== 'undefined') window.GGPFREIN = GGPFREIN;
