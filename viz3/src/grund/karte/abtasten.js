// ===================== planer, map: read a parcel off a map that is only a picture (ABTAST, pure) =====================
// Bavaria gives its land register away as a coloured map: black lines of one pixel round parcels and round houses, houses grey or red, gardens pink or green, streets white. Whoever
// clicks into it means the property: the area between the lines, together with the houses that stand on its border. Its edge is followed, straight sides are laid through it, each in the
// middle of its line. That is as good as the picture (10 cm a pixel), not as good as the register: say so wherever it is used.
//   ABTAST.parzelle(rgba, b, h, [x, y]) → { ring: [[x, y] …] in pixels, corners of pixels are whole numbers } | { grund: 'rand' | 'linie' }
//       'rand': it runs out of the picture (ask for a larger one)      'linie': nothing but line there
//   ABTAST.nurLinien(rgba, b, h)      the version with lines alone, without its writing (the data itself is changed)
//   ABTAST.fuelle(b, h, [pixel …], free(pixel)) → 1 for every pixel that hangs together with these    .umrunde(area, b, h) → the corners along its edge    .ecken(line, tol) → the places in it that stay
import { GBFORM } from '../../gbau/gb_form.js';
export const ABTAST = (() => {
  const LINIE = 1,
    HAUS = 2,
    WEISS = 3;
  // the colours of houses on that map: dwellings, sheds and garages, public buildings
  const HAEUSER = [[178, 178, 178], [229, 229, 229], [244, 132, 127]]; // prettier-ignore
  function klassen(d) {
    const K = new Uint8Array(d.length / 4);
    for (let i = 0, k = 0; k < K.length; i += 4, k++) {
      const [r, g, b] = [d[i], d[i + 1], d[i + 2]];
      if (d[i + 3] < 128 || (r > 250 && g > 250 && b > 250)) K[k] = WEISS;
      else if (r + g + b < 240) K[k] = LINIE;
      else if (HAEUSER.some(q => Math.abs(q[0] - r) + Math.abs(q[1] - g) + Math.abs(q[2] - b) < 9)) K[k] = HAUS;
    }
    return K;
  }
  // what hangs together between the lines gets one number → { L: number per pixel (0: line), A: number → { n, haus, weiss, rand, duenn } }
  function gebiete(K, b, h) {
    const L = new Int32Array(b * h),
      S = new Int32Array(b * h),
      A = [null];
    for (let k0 = 0; k0 < K.length; k0++) {
      if (L[k0] || K[k0] === LINIE) continue;
      const nr = A.length;
      let z = 0,
        n = 0,
        haus = 0,
        weiss = 0,
        kante = 0,
        rand = false;
      S[z++] = k0;
      L[k0] = nr;
      while (z) {
        const k = S[--z],
          x = k % b;
        n++;
        if (K[k] === HAUS) haus++;
        else if (K[k] === WEISS) weiss++;
        if (x === 0 || x === b - 1 || k < b || k >= b * (h - 1)) rand = true;
        for (const q of [x > 0 ? k - 1 : -1, x < b - 1 ? k + 1 : -1, k - b, k + b < b * h ? k + b : -1]) {
          if (q < 0 || K[q] === LINIE) kante++;
          else if (!L[q]) ((L[q] = nr), (S[z++] = q));
        }
      }
      // (between two lines that nearly touch there is a strip of a pixel or two: that is still line)
      A.push({ n, haus: haus > n / 2, weiss: weiss > n / 2, rand, duenn: n / (kante / 2 || 1) < 2.5 });
    }
    return { L, A };
  }
  // how long is the line that two areas have in common → Map 'number > number' → pixels
  function nachbarn(L, A, b, h) {
    const N = new Map();
    const reihe = (k0, schritt, lang) => {
      let vor = 0,
        luecke = 0;
      for (let i = 0, k = k0; i < lang; i++, k += schritt) {
        const l = L[k];
        if (!l || A[l].duenn) {
          luecke++;
          continue;
        }
        if (vor && l !== vor && luecke <= 6)
          for (const s of [vor + '>' + l, l + '>' + vor]) N.set(s, (N.get(s) || 0) + 1);
        vor = l;
        luecke = 0;
      }
    };
    for (let y = 0; y < h; y++) reihe(y * b, 1, b);
    for (let x = 0; x < b; x++) reihe(x, b, h);
    return N;
  }
  function parzelle(d, b, h, [px, py], { tol = 1.4, klein = 300 } = {}) {
    const x0 = Math.floor(px),
      y0 = Math.floor(py);
    if (!(x0 >= 0 && y0 >= 0 && x0 < b && y0 < h)) return { grund: 'rand' };
    const K = klassen(d),
      { L, A } = gebiete(K, b, h),
      gross = k => L[k] > 0 && !A[L[k]].duenn && A[L[k]].n >= klein;
    // clicked onto a line, a number, a tiny box: the nearest real area is meant
    let ich = 0,
      weit = 14.5;
    for (let j = -14; j <= 14; j++)
      for (let i = -14; i <= 14; i++) {
        const x = x0 + i,
          y = y0 + j,
          e = Math.hypot(i, j);
        if (e < weit && x >= 0 && y >= 0 && x < b && y < h && gross(y * b + x)) ((weit = e), (ich = L[y * b + x]));
      }
    if (!ich) return { grund: 'linie' };
    // whose is a house? It belongs to the ground it has the longest border with; a street counts half, so that a row of houses goes with its gardens
    const N = nachbarn(L, A, b, h),
      beide = new Map(); // number → [[number, pixels] …]
    for (const [s, n] of N) {
      const [p, q] = s.split('>').map(Number);
      if (!beide.has(p)) beide.set(p, []);
      beide.get(p).push([q, n]);
    }
    const wem = new Map();
    function besitzer(l) {
      if (wem.has(l)) return wem.get(l);
      wem.set(l, 0);
      const B = beide.get(l) || [],
        groesste = (M, gewicht) =>
          M.reduce((m, [q, n]) => (n * gewicht(q) > m[1] ? [q, n * gewicht(q)] : m), [0, 0])[0];
      let g = groesste(B.filter(([q]) => !A[q].haus), q => (A[q].weiss ? 0.5 : 1)); // prettier-ignore
      // (a part of a house with no ground of its own goes with the part beside it)
      if (!g) g = groesste(B, () => 1) && besitzer(groesste(B, () => 1));
      wem.set(l, g);
      return g;
    }
    if (A[ich].haus) {
      const g = besitzer(ich);
      if (g && !(A[g].weiss && A[g].rand)) ich = g;
    }
    const mein = new Set([ich]);
    if (!A[ich].haus) A.forEach((a, l) => a && a.haus && !a.duenn && besitzer(l) === ich && mein.add(l));
    if ([...mein].some(l => A[l].rand)) return { grund: 'rand' };
    const F = new Uint8Array(b * h);
    for (let k = 0; k < F.length; k++) if (mein.has(L[k])) F[k] = 1;
    // the lines inside it – between garden and house, letters, dashes – have it on both sides
    const DIR = [1, b, b + 1, b - 1],
      frei = k => !L[k] || A[L[k]].duenn,
      dazu = [];
    for (let k = 0; k < F.length; k++) {
      if (F[k] || !frei(k)) continue;
      const x = k % b;
      if (x < 6 || x > b - 7 || k < 6 * b || k >= b * (h - 6)) continue;
      for (const s of DIR) {
        let p = 1,
          q = 1;
        while (p < 5 && !F[k + p * s] && frei(k + p * s)) p++;
        while (q < 5 && !F[k - q * s] && frei(k - q * s)) q++;
        if (F[k + p * s] && F[k - q * s] && p + q <= 6) {
          dazu.push(k);
          break;
        }
      }
    }
    for (const k of dazu) F[k] = 1;
    // what lies inside and does not reach the outside belongs to it
    const randK = [];
    for (let i = 0; i < b; i++) randK.push(i, (h - 1) * b + i);
    for (let j = 0; j < h; j++) randK.push(j * b, j * b + b - 1);
    const A0 = fuelle(b, h, randK, k => !F[k]);
    for (let k = 0; k < F.length; k++) F[k] = A0[k] ? 0 : 1;
    const ring = umriss(F, K, b, h, tol);
    return ring ? { ring } : { grund: 'linie' };
  }
  // fill from a list of starting pixels over everything that frei(k) allows → Uint8Array
  function fuelle(b, h, start, frei) {
    const F = new Uint8Array(b * h),
      S = [];
    for (const k of start) if (!F[k] && frei(k)) ((F[k] = 1), S.push(k));
    while (S.length) {
      const k = S.pop(),
        x = k % b;
      if (x > 0 && !F[k - 1] && frei(k - 1)) ((F[k - 1] = 1), S.push(k - 1));
      if (x < b - 1 && !F[k + 1] && frei(k + 1)) ((F[k + 1] = 1), S.push(k + 1));
      if (k >= b && !F[k - b] && frei(k - b)) ((F[k - b] = 1), S.push(k - b));
      if (k < b * (h - 1) && !F[k + b] && frei(k + b)) ((F[k + b] = 1), S.push(k + b));
    }
    return F;
  }
  // round the area along the edges of its pixels, the area on the left (y runs down) → corners of pixels, every step of length one
  function umrunde(F, b, h) {
    let k = F.indexOf(1);
    if (k < 0) return [];
    const da = (x, y) => x >= 0 && y >= 0 && x < b && y < h && F[y * b + x] === 1,
      x0 = k % b,
      y0 = (k - x0) / b,
      R = [];
    // start at the upper left corner of the first pixel, going down along its left side
    let x = x0,
      y = y0,
      dx = 0,
      dy = 1;
    do {
      R.push([x, y]);
      x += dx;
      y += dy;
      // the four pixels round this corner: turn left if we can, else straight on, else right. (dx, dy) points along the edge; the area lies to the left of it as seen on the
      // screen with y down: for „down“ that is the pixel on the right-hand side of the screen
      const li = [dy, -dx], // to the area
        vorn = (sx, sy) => da(x + (dx + sx - 1) / 2, y + (dy + sy - 1) / 2);
      const innen = vorn(li[0], li[1]),
        aussen = vorn(-li[0], -li[1]);
      if (aussen && innen) [dx, dy] = [-li[0], -li[1]];
      else if (!innen) [dx, dy] = [li[0], li[1]];
    } while ((x !== x0 || y !== y0 || dx !== 0 || dy !== 1) && R.length < 4 * b * h);
    return R;
  }
  // Douglas and Peucker on a closed line → the places in it that stay
  function ecken(R, tol) {
    const n = R.length;
    let a = 0,
      c = 0,
      best = -1;
    R.forEach((p, i) => {
      const d = Math.hypot(p[0] - R[0][0], p[1] - R[0][1]);
      if (d > best) ((best = d), (a = i));
    });
    best = -1;
    R.forEach((p, i) => {
      const d = Math.hypot(p[0] - R[a][0], p[1] - R[a][1]);
      if (d > best) ((best = d), (c = i));
    });
    const behalten = new Set([a, c]),
      stapel = [
        [a, c < a ? c + n : c],
        [c, a < c ? a + n : a],
      ];
    while (stapel.length) {
      const [i, j] = stapel.pop();
      let d = tol,
        k = -1;
      for (let q = i + 1; q < j; q++) {
        const e = GBFORM.fuss(R[q % n], R[i % n], R[j % n]).d;
        if (e > d) ((d = e), (k = q));
      }
      if (k >= 0) {
        behalten.add(k % n);
        stapel.push([i, k], [k, j]);
      }
    }
    return [...behalten].sort((p, q) => p - q);
  }
  // the outline of an area as straight sides, each in the middle of the line that is drawn there
  function umriss(F, K, b, h, tol) {
    const R = umrunde(F, b, h),
      n = R.length,
      E = ecken(R, tol);
    if (E.length < 3) return null;
    const G = E.map((i, s) => {
      const j0 = E[(s + 1) % E.length],
        j = j0 <= i ? j0 + n : j0,
        l = j - i,
        rand = Math.min(4, l * 0.12);
      let sx = 0,
        sy = 0,
        sxx = 0,
        sxy = 0,
        syy = 0,
        z = 0;
      for (let q = i + rand; q <= j - 1 - rand; q++) {
        const p = R[Math.round(q) % n],
          o = R[(Math.round(q) + 1) % n],
          mx = (p[0] + o[0]) / 2,
          my = (p[1] + o[1]) / 2;
        ((sx += mx), (sy += my), (sxx += mx * mx), (sxy += mx * my), (syy += my * my), z++);
      }
      const a = R[i],
        e = R[j % n];
      let d = [e[0] - a[0], e[1] - a[1]],
        m = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2];
      const lang = Math.hypot(d[0], d[1]);
      if (z >= 8) {
        m = [sx / z, sy / z];
        const cxx = sxx / z - m[0] * m[0],
          cxy = sxy / z - m[0] * m[1],
          cyy = syy / z - m[1] * m[1],
          w = Math.atan2(2 * cxy, cxx - cyy) / 2,
          t = [Math.cos(w), Math.sin(w)];
        if (t[0] * d[0] + t[1] * d[1] < 0) ((t[0] = -t[0]), (t[1] = -t[1]));
        d = t;
      } else d = [d[0] / (lang || 1), d[1] / (lang || 1)];
      // outside is to the right of the way (the area is on the left): how thick is the line there?
      const aussen = [-d[1], d[0]],
        D = [];
      for (let q = 1; q <= 5; q++) {
        const s0 = (q / 6 - 0.5) * lang * 0.8,
          p = [m[0] + d[0] * s0, m[1] + d[1] * s0];
        let t = 0;
        for (let w = 0.25; w < 9; w += 0.5) {
          const X = Math.floor(p[0] + aussen[0] * w),
            Y = Math.floor(p[1] + aussen[1] * w);
          if (X < 0 || Y < 0 || X >= b || Y >= h || K[Y * b + X] !== LINIE) break;
          t = w + 0.25;
        }
        D.push(t);
      }
      const dick = Math.min(5, D.sort((p, q) => p - q)[2]);
      return { d, m: [m[0] + (aussen[0] * dick) / 2, m[1] + (aussen[1] * dick) / 2], a, e, dick, lang };
    });
    // a sharp corner is narrower than the line it is drawn with, so its tip was cut off: where a short side stands between two long ones that meet just behind it, the tip comes back
    for (let s = 0; s < G.length && G.length > 3; s++) {
      const g = G[s],
        v = G[(s + G.length - 1) % G.length],
        w = G[(s + 1) % G.length],
        k = v.d[0] * w.d[1] - v.d[1] * w.d[0],
        halb = Math.sqrt(Math.max(0.0004, (1 + v.d[0] * w.d[0] + v.d[1] * w.d[1]) / 2)); // the sine of half the angle between them
      if (g.lang > 8 || v.lang < 12 || w.lang < 12 || Math.abs(k) < 0.05 || halb > 0.8) continue;
      const t = ((w.m[0] - v.m[0]) * w.d[1] - (w.m[1] - v.m[1]) * w.d[0]) / k,
        p = [v.m[0] + v.d[0] * t, v.m[1] + v.d[1] * t],
        mitte = [(g.a[0] + g.e[0]) / 2, (g.a[1] + g.e[1]) / 2],
        weit = Math.hypot(p[0] - mitte[0], p[1] - mitte[1]);
      if ((p[0] - mitte[0]) * v.d[0] + (p[1] - mitte[1]) * v.d[1] <= 0 || weit > (g.dick / 2 + 1.4) / halb + 2)
        continue;
      w.a = p;
      G.splice(s, 1);
      s--;
    }
    const ring = G.map((g, s) => {
      const v = G[(s + G.length - 1) % G.length],
        k = v.d[0] * g.d[1] - v.d[1] * g.d[0],
        ecke = g.a;
      if (Math.abs(k) > 0.12) {
        const t = ((g.m[0] - v.m[0]) * g.d[1] - (g.m[1] - v.m[1]) * g.d[0]) / k,
          p = [v.m[0] + v.d[0] * t, v.m[1] + v.d[1] * t];
        if (Math.hypot(p[0] - ecke[0], p[1] - ecke[1]) < 7) return p;
      }
      // nearly straight on: the foot on this side's line
      const t = (ecke[0] - g.m[0]) * g.d[0] + (ecke[1] - g.m[1]) * g.d[1];
      return [g.m[0] + g.d[0] * t, g.m[1] + g.d[1] * t];
    });
    // where a jog is no longer than a few pixels, the long sides beside it may meet before they reach it: it came out backwards and the border would cross itself. Then it is no side,
    // and its two corners are the one where those two meet
    for (let s = 0; s < ring.length && ring.length > 3; s++) {
      const z = ring.length,
        t = (s + 1) % z,
        g = G[s],
        a = ring[s],
        e = ring[t];
      if ((e[0] - a[0]) * (g.e[0] - g.a[0]) + (e[1] - a[1]) * (g.e[1] - g.a[1]) > 0) continue;
      const v = G[(s + z - 1) % z],
        w = G[t],
        k = v.d[0] * w.d[1] - v.d[1] * w.d[0],
        u = k && ((w.m[0] - v.m[0]) * w.d[1] - (w.m[1] - v.m[1]) * w.d[0]) / k,
        mitte = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2],
        p = [v.m[0] + v.d[0] * u, v.m[1] + v.d[1] * u];
      ring[t] = Math.abs(k) > 0.12 && Math.hypot(p[0] - mitte[0], p[1] - mitte[1]) < 5 ? p : mitte;
      ring.splice(s, 1);
      G.splice(s, 1);
      s = Math.max(-1, s - 2);
    }
    return ring;
  }
  // the map of lines alone (black on nothing), to be laid over the photo: its writing, symbols and dashes are taken out, what hangs together over more than `lang` pixels stays
  function nurLinien(d, b, h, lang = 34) {
    const n = b * h,
      da = new Uint8Array(n),
      S = [];
    for (let k = 0; k < n; k++) da[k] = d[k * 4 + 3] > 96 ? 1 : 0;
    for (let k0 = 0; k0 < n; k0++) {
      if (da[k0] !== 1) continue;
      const M = [k0];
      let [x0, x1, y0, y1] = [b, 0, h, 0];
      da[k0] = 2;
      S.push(k0);
      while (S.length) {
        const k = S.pop(),
          x = k % b,
          y = (k - x) / b;
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
        for (let j = Math.max(0, y - 1); j <= Math.min(h - 1, y + 1); j++)
          for (let i = Math.max(0, x - 1); i <= Math.min(b - 1, x + 1); i++)
            if (da[j * b + i] === 1) ((da[j * b + i] = 2), S.push(j * b + i), M.push(j * b + i));
      }
      if (Math.max(x1 - x0, y1 - y0) < lang) for (const k of M) da[k] = 0;
    }
    for (let k = 0; k < n; k++) d[k * 4 + 3] = da[k] ? 255 : 0;
  }
  return { parzelle, nurLinien, fuelle, umrunde, ecken };
})();
