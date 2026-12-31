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
    // One convolution. A kernel of two kilobytes in WebAssembly takes four numbers at a time and needs a tenth of the time (its text: tools/planer/schreber/falte.c) …
    const kern = (() => {
      try {
        const text = atob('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'), // prettier-ignore
          speicher = new WebAssembly.Memory({ initial: 2 }),
          modul = new WebAssembly.Module(Uint8Array.from(text, c => c.charCodeAt(0)));
        return { speicher, falte: new WebAssembly.Instance(modul, { env: { memory: speicher } }).exports.falte };
      } catch (e) {
        return null; // (a browser that cannot)
      }
    })();
    const schnell = ({ aus, ein, k, g, b, schritt: s, weit: d }, F, m, relu = true) => {
      const h = Math.ceil(m / s),
        W = k > 1 ? m + 2 * d : m,
        A = (aus + 7) & ~7,
        // where things lie in its memory, in numbers of four bytes: behind the first page
        an = [16384, F.length, g.length, b.length, aus * h * h + 3].map((v, i, L) => L.slice(0, i + 1).reduce((p, q) => p + q, 0)), // prettier-ignore
        bis = an[4] + W * W * ein + A * (ein * k * k + 1),
        fehlt = 4 * bis - kern.speicher.buffer.byteLength;
      if (fehlt > 0) kern.speicher.grow(Math.ceil(fehlt / 65536));
      const M = new Float32Array(kern.speicher.buffer);
      M.set(F, an[0]);
      M.set(g, an[1]);
      M.set(b, an[2]);
      kern.falte(...an.map(v => 4 * v), aus, ein, k, m, s, d, relu ? 1 : 0);
      return M.slice(an[3], an[3] + aus * h * h);
    };
    // … without it the map gets a rim of zeros, then nine weights at a time run along a row (four times as fast as one at a time)
    const langsam = ({ aus, ein, k, g, b, schritt: s, weit: d }, F, m, relu = true) => {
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
    const falte = kern ? schnell : langsam;
    // a layer whose answer is added to what went in
    const dazu = (t, l, m) => {
        const q = falte(l, t, m);
        for (let i = 0; i < t.length; i++) t[i] += q[i];
        return t;
      },
      // c maps twice as large, every cell four times, and room for more maps behind them
      doppelt = (t, c, m, mehr = 0) => {
        const w = 2 * m,
          Z = new Float32Array((c + mehr) * w * w);
        for (let o = 0; o < c; o++)
          for (let j = 0; j < w; j++)
            for (let i = 0; i < w; i++) Z[(o * w + j) * w + i] = t[(o * m + (j >> 1)) * m + (i >> 1)];
        return Z;
      };
    const h = n / 2,
      v = n / 4,
      ct = L.d.aus,
      k = falte(L.c, falte(L.b, falte(L.a, x, n), n), h);
    let t = falte(L.d, k, h);
    if (L.p) {
      // which garden is meant: rings round the click, in the middle of a piece that is 72 m wide
      const Q = new Float32Array((ct + 2) * v * v);
      Q.set(t);
      for (let j = 0, q = ct * v * v; j < v; j++)
        for (let i = 0; i < v; i++, q++) {
          const r = (Math.hypot(i + 0.5 - v / 2, j + 0.5 - v / 2) * 72) / v;
          Q[q] = Math.exp(-((r / 4) ** 2));
          Q[q + v * v] = Math.exp(-((r / 11) ** 2));
        }
      t = falte(L.p, Q, v);
    }
    for (const l of L.u ? 'ef' : 'efgh') dazu(t, L[l], v);
    if (L.u) {
      // a third scale, two metres a cell: a look at the whole garden and its neighbours
      const u = falte(L.u, t, v);
      for (const l of 'vwx') dazu(u, L[l], v / 2);
      const q = doppelt(falte(L.y, u, v / 2), ct, v / 2);
      for (let i = 0; i < t.length; i++) t[i] += q[i];
      for (const l of 'gh') dazu(t, L[l], v);
    }
    // both scales side by side: the coarse one twice as large, then the fine one
    const Z = doppelt(t, ct, v, L.c.aus);
    Z.set(k, ct * h * h);
    const a = falte(L.z, falte(L.i, Z, h), h, false).map(q => 1 / (1 + Math.exp(-q))),
      A = { n: h };
    ['kante', 'innen', 'laube', 'mein'].slice(0, L.z.aus).forEach((name, i) => (A[name] = a.slice(i * h * h, (i + 1) * h * h))); // prettier-ignore
    return A;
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
