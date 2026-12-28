// ===================== planer: small arithmetic on pictures (RASTER, pure) =====================
// Fields of numbers, w × h, row by row, first row north (Float32Array). Every function is linear in the number of pixels: a garden at 20 cm takes milliseconds.
//   RASTER.weich(a, w, h, s)            the field smoothed by a Gaussian of s pixels (three box means, s < 0.6: a small kernel)
//   RASTER.mittel(a, w, h, r)           box mean over (2r + 1)² pixels, at the rim over those that are there
//   RASTER.streuung(a, w, h, r)         standard deviation in the same window
//   RASTER.halb(a, w, h) → { a, w, h }  half as many pixels each way
//   RASTER.wert(a, w, h, x, y)          between four pixels, outside: the rim
//   RASTER.versetzt(a, w, h, dx, dy)    the whole field seen (dx, dy) pixels further, as wert() would for each
//   RASTER.anteil(a, q)                 the value a share q of the field lies below (from every n-th pixel)
//   RASTER.flecken(maske, w, h) → { nr: Int32Array, n, groesse }   connected areas (four neighbours), numbered from 1
export const RASTER = (() => {
  // a running mean along the rows, then along the columns (aus may be a itself; the rims have fewer to average)
  let ZW = new Float32Array(0);
  function mittel(a, w, h, r, aus) {
    if (r < 1) return aus ? (aus !== a && aus.set(a), aus) : Float32Array.from(a);
    if (ZW.length < w * h) ZW = new Float32Array(w * h);
    const t = ZW,
      o = aus || new Float32Array(w * h),
      teil = 1 / (2 * r + 1),
      l = Math.min(w, r + 1),
      g = Math.max(l, w - r);
    for (let j = 0; j < h; j++) {
      const z = j * w;
      let s = 0,
        n = 0,
        i = 0;
      for (; i < Math.min(r, w); i++) ((s += a[z + i]), n++);
      for (i = 0; i < l; i++) {
        if (i + r < w) ((s += a[z + i + r]), n++);
        t[z + i] = s / n;
      }
      for (; i < g; i++) {
        s += a[z + i + r] - a[z + i - r - 1];
        t[z + i] = s * teil;
      }
      for (; i < w; i++) {
        s -= a[z + i - r - 1];
        t[z + i] = s / --n;
      }
    }
    const S = new Float64Array(w);
    let n = 0;
    for (let j = 0; j < Math.min(r, h); j++) {
      n++;
      for (let i = 0; i < w; i++) S[i] += t[j * w + i];
    }
    for (let j = 0; j < h; j++) {
      const z = j * w,
        q = (j + r) * w,
        p = (j - r - 1) * w;
      if (j + r < h && p >= 0) {
        for (let i = 0; i < w; i++) {
          S[i] += t[q + i] - t[p + i];
          o[z + i] = S[i] * teil;
        }
        continue;
      }
      if (j + r < h) {
        n++;
        for (let i = 0; i < w; i++) S[i] += t[q + i];
      }
      if (p >= 0) {
        n--;
        for (let i = 0; i < w; i++) S[i] -= t[p + i];
      }
      for (let i = 0; i < w; i++) o[z + i] = S[i] / n;
    }
    return o;
  }
  function weich(a, w, h, s) {
    if (s < 0.25) return Float32Array.from(a);
    if (s < 0.75) {
      // a kernel of three: its variance is 2 k
      const k = Math.min(0.3, (s * s) / 2),
        t = new Float32Array(w * h),
        o = new Float32Array(w * h);
      for (let j = 0, i = 0; j < h; j++)
        for (let x = 0; x < w; x++, i++) t[i] = a[i] * (1 - 2 * k) + k * (a[x ? i - 1 : i] + a[x < w - 1 ? i + 1 : i]);
      for (let j = 0, i = 0; j < h; j++)
        for (let x = 0; x < w; x++, i++) o[i] = t[i] * (1 - 2 * k) + k * (t[j ? i - w : i] + t[j < h - 1 ? i + w : i]);
      return o;
    }
    // three box means whose variances add up to s²: radii r or r + 1
    const soll = 12 * s * s,
      d = Math.sqrt(soll / 3 + 1);
    let u = Math.floor(d);
    if (u % 2 === 0) u--;
    u = Math.max(1, u);
    const m = Math.round((soll - 3 * u * u - 12 * u - 9) / (-4 * u - 4));
    const o = new Float32Array(w * h);
    for (let i = 0; i < 3; i++) mittel(i ? o : a, w, h, ((i < m ? u : u + 2) - 1) / 2, o);
    return o;
  }
  function streuung(a, w, h, r) {
    const q = new Float32Array(a.length);
    for (let i = 0; i < a.length; i++) q[i] = a[i] * a[i];
    const m = mittel(a, w, h, r),
      v = mittel(q, w, h, r);
    for (let i = 0; i < a.length; i++) v[i] = Math.sqrt(Math.max(0, v[i] - m[i] * m[i]));
    return v;
  }
  function halb(a, w, h) {
    const W = w >> 1,
      H = h >> 1,
      o = new Float32Array(W * H);
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const k = 2 * j * w + 2 * i;
        o[j * W + i] = (a[k] + a[k + 1] + a[k + w] + a[k + w + 1]) / 4;
      }
    return { a: o, w: W, h: H };
  }
  function wert(a, w, h, x, y) {
    x = x < 0 ? 0 : x > w - 1.001 ? w - 1.001 : x;
    y = y < 0 ? 0 : y > h - 1.001 ? h - 1.001 : y;
    const i = x | 0,
      j = y | 0,
      u = x - i,
      v = y - j,
      k = j * w + i;
    return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + w] * (1 - u) + a[k + w + 1] * u) * v;
  }
  function versetzt(a, w, h, dx, dy) {
    const o = new Float32Array(w * h),
      ix = Math.floor(dx),
      iy = Math.floor(dy),
      u = dx - ix,
      v = dy - iy,
      in_ = (k, n) => (k < 0 ? 0 : k > n - 1 ? n - 1 : k),
      A = new Int32Array(w),
      B = new Int32Array(w),
      p = (1 - u) * (1 - v),
      q = u * (1 - v),
      r = (1 - u) * v,
      s = u * v;
    for (let i = 0; i < w; i++) ((A[i] = in_(i + ix, w)), (B[i] = in_(i + ix + 1, w)));
    for (let j = 0, k = 0; j < h; j++) {
      const y = in_(j + iy, h) * w,
        z = in_(j + iy + 1, h) * w;
      for (let i = 0; i < w; i++, k++) o[k] = a[y + A[i]] * p + a[y + B[i]] * q + a[z + A[i]] * r + a[z + B[i]] * s;
    }
    return o;
  }
  function anteil(a, q, maske) {
    const n = Math.max(1, Math.floor(a.length / 20000)),
      L = [];
    for (let i = 0; i < a.length; i += n) if (!maske || maske[i]) L.push(a[i]);
    if (!L.length) return NaN;
    L.sort((x, y) => x - y);
    return L[Math.min(L.length - 1, Math.floor(q * L.length))];
  }
  function flecken(maske, w, h) {
    const nr = new Int32Array(w * h),
      stapel = [],
      groesse = [0];
    let n = 0;
    for (let s = 0; s < maske.length; s++) {
      if (!maske[s] || nr[s]) continue;
      nr[s] = ++n;
      stapel.push(s);
      let g = 0;
      while (stapel.length) {
        const i = stapel.pop(),
          x = i % w;
        g++;
        if (x > 0 && maske[i - 1] && !nr[i - 1]) ((nr[i - 1] = n), stapel.push(i - 1));
        if (x < w - 1 && maske[i + 1] && !nr[i + 1]) ((nr[i + 1] = n), stapel.push(i + 1));
        if (i >= w && maske[i - w] && !nr[i - w]) ((nr[i - w] = n), stapel.push(i - w));
        if (i + w < maske.length && maske[i + w] && !nr[i + w]) ((nr[i + w] = n), stapel.push(i + w));
      }
      groesse.push(g);
    }
    return { nr, n, groesse };
  }
  return { mittel, weich, streuung, halb, wert, versetzt, anteil, flecken };
})();
