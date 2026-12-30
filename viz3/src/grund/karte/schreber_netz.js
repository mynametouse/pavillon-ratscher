// ===================== planer, map: how much of an edge between two gardens is this half metre? (SCHREBERNETZ) =====================
// Hedge, wire fence, a path, a row of slabs, or only the line where one lawn ends: what parts two allotments looks different everywhere, and a roof or a bed has edges, too. A small net has learnt it from
// gardens that people have drawn into OpenStreetMap, on the open photos of eight states (viz3/test/planer_schreber_lernen.py; how good it is: docs/planer/schreber.md). Its weights are a file of some
// hundred kilobytes (viz3/planer/netz/), fetched when somebody clicks into a colony for the first time.
//   SCHREBERNETZ.rechne(x, n, layers, bytes) → { kante, innen, n: n / 2 }   x: 3 × n × n numbers (norm), n a multiple of 4; 0 … 1 for every two pixels. Stands by itself: a worker is made of its text
//   SCHREBERNETZ.norm(rgba, n) → x        brightness and contrast of the photo taken out, as in the lessons
//   await SCHREBERNETZ.frag(rgba, n, { holen }) → the same as rechne, beside the page where the browser has workers; throws when the weights do not come
export const SCHREBERNETZ = (() => {
  function rechne(x, n, lagen, bytes) {
    const L = Object.fromEntries(
      lagen.map(l => {
        const [aus, ein, k] = l.form,
          skala = new Float32Array(bytes, l.skala, aus),
          b = new Float32Array(bytes, l.skala + 4 * aus, aus),
          roh = new Int8Array(bytes, l.an, aus * ein * k * k),
          g = new Float32Array(roh.length),
          je = ein * k * k;
        for (let i = 0; i < roh.length; i++) g[i] = roh[i] * skala[(i / je) | 0];
        return [l.name, { aus, ein, k, g, b, schritt: l.schritt, weit: l.weit }];
      })
    );
    // one convolution: the map gets a rim of zeros, then nine weights at a time run along a row (four times as fast as one at a time)
    const falte = ({ aus, ein, k, g, b, schritt: s, weit: d }, F, m, relu = true) => {
      const h = Math.ceil(m / s),
        A = new Float32Array(aus * h * h),
        r = k > 1 ? d : 0,
        W = m + 2 * r,
        R = r ? new Float32Array(ein * W * W) : F;
      if (r) for (let e = 0; e < ein; e++) for (let j = 0; j < m; j++) R.set(F.subarray((e * m + j) * m, (e * m + j + 1) * m), (e * W + j + r) * W + r); // prettier-ignore
      for (let o = 0; o < aus; o++) {
        const O = A.subarray(o * h * h, (o + 1) * h * h).fill(b[o]);
        for (let e = 0; e < ein; e++) {
          const w = (o * ein + e) * k * k,
            E = e * W * W;
          if (k === 1) {
            const w0 = g[w];
            for (let q = 0; q < O.length; q++) O[q] += w0 * R[E + q];
            continue;
          }
          const [a0, a1, a2, b0, b1, b2, c0, c1, c2] = g.subarray(w, w + 9);
          for (let j = 0; j < h; j++) {
            let x = E + (j * s + r) * W + r,
              q = j * h;
            const y = x - d * W,
              z = x + d * W;
            for (let i = 0, t = 0; i < h; i++, t += s, q++, x += s)
              O[q] += a0 * R[y + t - d] + a1 * R[y + t] + a2 * R[y + t + d] + b0 * R[x - d] + b1 * R[x] + b2 * R[x + d] + c0 * R[z + t - d] + c1 * R[z + t] + c2 * R[z + t + d]; // prettier-ignore
          }
        }
        if (relu) for (let q = 0; q < O.length; q++) if (O[q] < 0) O[q] = 0;
      }
      return A;
    };
    const h = n / 2,
      v = n / 4,
      k = falte(L.c, falte(L.b, falte(L.a, x, n), n), h);
    let t = falte(L.d, k, h);
    for (const l of 'efgh') {
      const q = falte(L[l], t, v);
      for (let i = 0; i < t.length; i++) t[i] += q[i];
    }
    // both scales side by side: the coarse one twice as large, then the fine one
    const ct = L.d.aus,
      Z = new Float32Array((ct + L.c.aus) * h * h);
    for (let c = 0; c < ct; c++)
      for (let j = 0; j < h; j++)
        for (let i = 0; i < h; i++) Z[(c * h + j) * h + i] = t[(c * v + (j >> 1)) * v + (i >> 1)];
    Z.set(k, ct * h * h);
    const a = falte(L.z, falte(L.i, Z, h), h, false).map(q => 1 / (1 + Math.exp(-q)));
    return { kante: a.slice(0, h * h), innen: a.slice(h * h), n: h };
  }
  function norm(d, n) {
    const x = new Float32Array(3 * n * n),
      m = [0, 0, 0];
    for (let c = 0; c < 3; c++) {
      let s = 0;
      for (let i = 0, k = c; i < n * n; i++, k += 4) s += x[c * n * n + i] = d[k] / 255;
      m[c] = s / (n * n);
    }
    // (one contrast for all three, about the mean of all of them: as torch reckons x.std)
    const g = (m[0] + m[1] + m[2]) / 3;
    let q = 0;
    for (let i = 0; i < x.length; i++) q += (x[i] - g) ** 2;
    const s = Math.sqrt(q / (x.length - 1)) + 0.03;
    for (let c = 0; c < 3; c++) for (let i = 0; i < n * n; i++) x[c * n * n + i] = (x[c * n * n + i] - m[c]) / s;
    return x;
  }
  const ORDNER = 'netz/schreber';
  let gewichte = null,
    helfer = null;
  const hol = holen =>
    (gewichte ||= Promise.all([holen(ORDNER + '.json').then(r => (r.ok ? r.json() : Promise.reject(r.status))), holen(ORDNER + '.bin').then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))]).catch(e => ((gewichte = null), Promise.reject(e)))); // prettier-ignore
  function neben(x, n, lagen, bytes) {
    if (typeof Worker !== 'function' || typeof Blob !== 'function') return Promise.resolve(rechne(x, n, lagen, bytes));
    try {
      helfer ||= new Worker(URL.createObjectURL(new Blob([`onmessage=e=>postMessage((${rechne})(...e.data))`], { type: 'text/javascript' }))); // prettier-ignore
    } catch (e) {
      return Promise.resolve(rechne(x, n, lagen, bytes));
    }
    return new Promise((ok, nein) => {
      helfer.onmessage = e => ok(e.data);
      helfer.onerror = nein;
      helfer.postMessage([x, n, lagen, bytes]);
    });
  }
  async function frag(d, n, { holen = (...a) => fetch(...a) } = {}) {
    const [spez, bytes] = await hol(holen);
    return neben(norm(d, n), n, spez.lagen, bytes);
  }
  return { rechne, norm, frag };
})();
