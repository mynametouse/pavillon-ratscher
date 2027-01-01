// ===================== planer, map: how much of an edge between two gardens is this half metre? (SCHREBERNETZ) =====================
// Hedge, wire fence, a path, a row of slabs, or only the line where one lawn ends: what parts two allotments looks different everywhere, and a roof or a bed has edges, too. A small net has learnt it from
// gardens that people have drawn into OpenStreetMap, on the open photos of eight states (how it was taught and how good it is: docs/planer/schreber.md). It also says what lies in a garden, what is the roof
// of a hut, and which garden is the one that was clicked. Its weights are a file of some hundred kilobytes (viz3/planer/netz/), fetched when somebody clicks into a colony for the first time.
//   SCHREBERNETZ.rechne(x, n, layers, bytes, known) → { kante, innen, laube, mein, karten: [all of them], n: n / 2 }   x: 3 × n × n numbers (norm), n divisible by all the layers' steps; 0 … 1 for
//                                     every two pixels. Stands by itself: a worker is made of its text. Other nets run in it, too (netz_bild.js): the last layer says what its maps are called, and
//                                     layers may ask for what is known beside the photo (known: maps of n / 2 × n / 2, one after the other)
//   SCHREBERNETZ.norm(rgba, n) → x        brightness and contrast of the photo taken out, as in the lessons
//   await SCHREBERNETZ.frag(rgba, n, { holen }) → the same as rechne, beside the page where the browser has workers; throws when the weights do not come
export const SCHREBERNETZ = (() => {
  function rechne(x, n, lagen, bytes, karte) {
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
    // What each layer is fed: its file may say it (von: ['h+y', 'c'] is the sum of h and y with c behind it; 'bild' the photo, 'klick' the rings below). Without a word it is one of two builds: two
    // scales, or three with the click. A layer’s answer is mostly added to what it was fed
    const kette = (...N) => N.map((_, i) => [N.slice(0, i + 1).join('+')]),
      T = L.u ? kette('p', 'e', 'f', 'y', 'g', 'h') : kette('d', 'e', 'f', 'g', 'h'),
      U = kette('u', 'v', 'w', 'x'),
      plan = {
        ...{ a: ['bild'], b: ['a'], c: ['b'], d: ['c'], e: T[0], f: T[1], i: [...T.at(-1), 'c'], z: ['i'] },
        ...(L.u ? { p: ['d', 'klick'], u: T[2], v: U[0], w: U[1], x: U[2], y: U[3], g: T[3], h: T[4] } : { g: T[2], h: T[3] }), // prettier-ignore
      };
    // (karte: what is known beside the photo, maps of half its size, for the layers that ask for it)
    const M = {
        bild: { F: x, m: n, c: 3 },
        ...(karte && { karte: { F: karte, m: n / 2, c: karte.length / (n / 2) ** 2 } }),
      },
      // which garden is meant: rings round the click, in the middle of a piece that is 72 m wide
      klick = m => {
        const F = new Float32Array(2 * m * m);
        for (let j = 0, q = 0; j < m; j++)
          for (let i = 0; i < m; i++, q++) {
            const r = (Math.hypot(i + 0.5 - m / 2, j + 0.5 - m / 2) * 72) / m;
            F[q] = Math.exp(-((r / 4) ** 2));
            F[q + m * m] = Math.exp(-((r / 11) ** 2));
          }
        return { F, m, c: 2 };
      },
      // maps side by side, sums of maps; what is smaller is made larger, every cell four times
      speise = von => {
        const T = von.map(s =>
            s
              .split('+')
              .map(name => M[name])
              .filter(Boolean)
          ),
          m = Math.max(...T.flat().map(t => t.m)),
          S = von.map((s, i) => (s === 'klick' ? [klick(m)] : T[i])),
          F = new Float32Array(S.reduce((s, t) => s + t[0].c, 0) * m * m);
        let an = 0;
        for (const t of S) {
          for (const { F: A, m: k, c } of t) {
            const s = Math.log2(m / k);
            for (let o = 0, z = an; o < c; o++)
              for (let j = 0; j < m; j++) {
                const q = (o * k + (j >> s)) * k;
                if (s) for (let i = 0; i < m; i++, z++) F[z] += A[q + (i >> s)];
                else for (let i = 0; i < m; i++, z++) F[z] += A[q + i];
              }
          }
          an += t[0].c * m * m;
        }
        return [F, m];
      };
    for (const { name, von = plan[name] } of lagen) {
      const [F, m] = von.length === 1 && M[von[0]] ? [M[von[0]].F, M[von[0]].m] : speise(von);
      M[name] = { F: falte(L[name], F, m, name !== 'z'), m: Math.ceil(m / L[name].schritt), c: L[name].aus };
    }
    // what the last layer says: of every map for itself how likely it is, or (eine) which one of them it is
    const { F: a, m: h } = M.z,
      { namen = ['kante', 'innen', 'laube', 'mein'].slice(0, L.z.aus), eine } = lagen.at(-1),
      A = { n: h, karten: namen.map((_, i) => a.slice(i * h * h, (i + 1) * h * h)) };
    if (eine)
      for (let q = 0; q < h * h; q++) {
        const o = Math.max(...A.karten.map(F => F[q])),
          e = A.karten.map(F => Math.exp(F[q] - o)),
          s = e.reduce((x, y) => x + y, 0);
        e.forEach((v, i) => (A.karten[i][q] = v / s));
      }
    else for (const F of A.karten) for (let q = 0; q < F.length; q++) F[q] = 1 / (1 + Math.exp(-F[q]));
    namen.forEach((name, i) => (A[name] = A.karten[i]));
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
    helfer = null,
    reihe = Promise.resolve(); // one question after the other: the worker’s answer does not say whose it is
  const hol = holen =>
    (gewichte ||= Promise.all([holen(ORDNER + '.json').then(r => (r.ok ? r.json() : Promise.reject(r.status))), holen(ORDNER + '.bin').then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))]).catch(e => ((gewichte = null), Promise.reject(e)))); // prettier-ignore
  function neben(x, n, lagen, bytes) {
    if (typeof Worker !== 'function' || typeof Blob !== 'function') return Promise.resolve(rechne(x, n, lagen, bytes));
    try {
      helfer ||= new Worker(URL.createObjectURL(new Blob([`onmessage=e=>postMessage((${rechne})(...e.data))`], { type: 'text/javascript' }))); // prettier-ignore
    } catch (e) {
      return Promise.resolve(rechne(x, n, lagen, bytes));
    }
    const r = reihe.then(
      () =>
        new Promise((ok, nein) => {
          helfer.onmessage = e => ok(e.data);
          helfer.onerror = nein;
          helfer.postMessage([x, n, lagen, bytes]);
        })
    );
    reihe = r.catch(() => {});
    return r;
  }
  async function frag(d, n, { holen = (...a) => fetch(...a) } = {}) {
    const [spez, bytes] = await hol(holen);
    return neben(norm(d, n), n, spez.lagen, bytes);
  }
  return { rechne, norm, frag };
})();
