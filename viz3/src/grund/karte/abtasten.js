// ===================== planer, map: read a parcel off a picture of lines (ABTAST, pure) =====================
// Bavaria gives its land register away only as a picture of thin lines. Whoever clicks into one of the areas means the area: it is filled like in a paint program, its edge followed,
// and straight sides are laid through it, each in the middle of its line. That is as good as the picture (10 cm a pixel), not as good as the register: say so wherever it is used.
//   ABTAST.maske(rgba, hell) → Uint8Array, 1 where a line is       hell: also what is light but opaque counts (coloured lines on nothing)
//   ABTAST.flaeche(maske, b, h, [x, y]) → { ring: [[x, y] …] in pixels, corners of pixels are whole numbers, pixel } | { grund: 'linie' | 'rand' | 'klein' }
//       'rand': the area runs out of the picture (ask for a larger one)      'linie': nothing but line there
import { GBFORM } from '../../gbau/gb_form.js';
export const ABTAST = (() => {
  function maske(d, hell = false) {
    const M = new Uint8Array(d.length / 4);
    for (let i = 0, k = 0; k < M.length; i += 4, k++) if (d[i + 3] > 96 && (hell || d[i] + d[i + 1] + d[i + 2] < 560)) M[k] = 1; // prettier-ignore
    return M;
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
  function flaeche(M, b, h, [px, py], { tol = 1.4, klein = 60 } = {}) {
    let x = Math.floor(px),
      y = Math.floor(py);
    if (!(x >= 0 && y >= 0 && x < b && y < h)) return { grund: 'rand' };
    // clicked onto a line or a number: the nearest free pixel is meant
    if (M[y * b + x]) {
      let d = 12.5,
        gut = null;
      for (let j = -12; j <= 12; j++)
        for (let i = -12; i <= 12; i++) {
          const e = Math.hypot(i, j);
          if (e < d && x + i >= 0 && y + j >= 0 && x + i < b && y + j < h && !M[(y + j) * b + x + i]) ((d = e), (gut = [x + i, y + j])); // prettier-ignore
        }
      if (!gut) return { grund: 'linie' };
      [x, y] = gut;
    }
    const F = fuelle(b, h, [y * b + x], k => !M[k]);
    let pixel = 0;
    for (let i = 0; i < b; i++) if (F[i] || F[(h - 1) * b + i]) return { grund: 'rand' };
    for (let j = 0; j < h; j++) if (F[j * b] || F[j * b + b - 1]) return { grund: 'rand' };
    for (const v of F) pixel += v;
    // what lies inside and is not connected to the outside (numbers, houses drawn into it) belongs to it
    const randK = [];
    for (let i = 0; i < b; i++) randK.push(i, (h - 1) * b + i);
    for (let j = 0; j < h; j++) randK.push(j * b, j * b + b - 1);
    const A = fuelle(b, h, randK, k => !F[k]);
    for (let k = 0; k < F.length; k++) F[k] = A[k] ? 0 : 1;
    let voll = 0;
    for (const v of F) voll += v;
    if (voll < klein) return { grund: 'klein' };
    const R = umrunde(F, b, h),
      n = R.length,
      E = ecken(R, tol);
    if (E.length < 3) return { grund: 'klein' };
    // a straight line through every side, moved out into the middle of the drawn one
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
          if (X < 0 || Y < 0 || X >= b || Y >= h || !M[Y * b + X]) break;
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
    return { ring, pixel };
  }
  return { maske, flaeche, umrunde, ecken };
})();
