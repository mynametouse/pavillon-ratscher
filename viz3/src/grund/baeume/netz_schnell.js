// ===================== planer: the small nets, four cells at a time (NETZSCHNELL) =====================
// The same net and the same numbers as SCHREBERNETZ.rechne (karte/schreber_netz.js), only the inner loop is a few hundred bytes of WebAssembly with four numbers a step instead of one:
// a phone takes a second where it took ten. The source of those bytes: tools/planer/hecken/falte.wat, made by falte.mjs there.
//   NETZSCHNELL.rechne(x, n, lagen, bytes) → { kante, innen, n } | null       null: this browser does not know the instructions (before 2021, iPhones before 2023), then take SCHREBERNETZ.rechne
// The function stands by itself, so that a worker can be made of its text
export const NETZSCHNELL = (() => {
  function rechne(x, n, lagen, bytes) {
    const code = Uint8Array.from(
      atob(
        'AGFzbQEAAAABFQJgDH9/f31/f39/f39/fwBgAX8BewIIAQFlAW0CAAEDAwIAAQcFAQFmAAAKsQUCjQUCB38KeyAFQQJ0IRIDQCAD/RMhE0EAIQ4DQCAAIA5qIBP9CwQAIA5BEGoiDiASSQ0AC0EAIQ0gASEQIAIhEQNAIBH9CQIAIRQgEf0JAgQhFSAR/QkCCCEWIBH9CQIMIRcgEf0JAhAhGCAR/QkCFCEZIBH9CQIYIRogEf0JAhwhGyAR/QkCICEcQQAhDiAQIQ8gCkEBRgRAA0AgACAOaiAAIA5q/QAEACAUIA8gCWsgCGv9AAQA/eYBIBUgDyAJa/0ABAD95gH95AEgFiAPIAlrIAhq/QAEAP3mAf3kASAXIA8gCGv9AAQA/eYBIBggD/0ABAD95gH95AEgGSAPIAhq/QAEAP3mAf3kASAaIA8gCWogCGv9AAQA/eYBIBsgDyAJav0ABAD95gH95AEgHCAPIAlqIAhq/QAEAP3mAf3kAf3kAf3kAf3kAf0LBAAgD0EQaiEPIA5BEGoiDiASSQ0ACwUDQCAAIA5qIAAgDmr9AAQAIBQgDyAJayAIaxAB/eYBIBUgDyAJaxAB/eYB/eQBIBYgDyAJayAIahAB/eYB/eQBIBcgDyAIaxAB/eYBIBggDxAB/eYB/eQBIBkgDyAIahAB/eYB/eQBIBogDyAJaiAIaxAB/eYBIBsgDyAJahAB/eYB/eQBIBwgDyAJaiAIahAB/eYB/eQB/eQB/eQB/eQB/QsEACAPQSBqIQ8gDkEQaiIOIBJJDQALCyAQIAZqIRAgEUEkaiERIA1BAWoiDSAESQ0ACyALBEBBACEOQwAAAAD9EyETA0AgACAOaiATIAAgDmr9AAQA/esB/QsEACAOQRBqIg4gEkkNAAsLIAAgEmohACABIAcgCmxqIQEgDEEBaiIMIAVJDQALCyAAIAD9AAQAIAD9AAQQ/Q0AAQIDCAkKCxAREhMYGRobCw=='
      ),
      c => c.charCodeAt(0)
    );
    if (typeof WebAssembly !== 'object' || !WebAssembly.validate(code)) return null;
    const L = Object.fromEntries(lagen.map(l => [l.name, { ...l, aus: l.form[0], ein: l.form[1], k: l.form[2] }])),
      h = n / 2,
      v = Math.ceil(n / 4),
      { a, b, c, d, i: i_, z } = L,
      // room for the greatest input with its rim, the greatest output, the weights of the greatest layer; a little more, because the last step of a row reaches beyond it
      feld = (karten, m, r) => karten * (m + 2 * r) ** 2 + 16,
      EIN = Math.max(
        feld(a.ein, n, 1),
        feld(b.ein, n, 1),
        feld(c.ein, h, 1),
        feld(d.ein, h, 1),
        feld(d.aus, v, 8),
        feld(i_.ein, h, 1)
      ),
      AUS = Math.max(feld(a.aus, n, 0), feld(b.aus, h, 0), feld(c.aus, h, 0), feld(d.aus, v, 0), feld(i_.aus, h, 0)),
      GEW = Math.max(...lagen.map(l => l.form[0] * l.form[1] * l.form[2] ** 2)),
      m = new WebAssembly.Memory({ initial: Math.ceil(((EIN + AUS + GEW) * 4 + 64) / 65536) }),
      { f } = new WebAssembly.Instance(new WebAssembly.Module(code), { e: { m } }).exports,
      M = new Float32Array(m.buffer);
    // one layer: the maps get a rim of zeros, then one output map after the other
    const falte = ({ aus, ein, skala, an, schritt: s, weit: r }, F, g) => {
      const W = g + 2 * r,
        q = Math.ceil(g / s),
        S = new Float32Array(bytes, skala, aus),
        B = new Float32Array(bytes, skala + 4 * aus, aus),
        G = new Int8Array(bytes, an, aus * ein * 9);
      M.fill(0, 0, ein * W * W);
      for (let e = 0; e < ein; e++) for (let j = 0; j < g; j++) M.set(F.subarray((e * g + j) * g, (e * g + j + 1) * g), (e * W + j + r) * W + r); // prettier-ignore
      for (let k = 0; k < G.length; k++) M[EIN + AUS + k] = G[k] * S[(k / (ein * 9)) | 0];
      for (let o = 0; o < aus; o++) f(4 * (EIN + o * q * q), 4 * (r * W + r), 4 * (EIN + AUS + o * ein * 9), B[o], ein, q, 4 * W * W, 4 * W, 4 * r, 4 * r * W, s, 1); // prettier-ignore
      return M.subarray(EIN, EIN + aus * q * q); // (valid until the next layer)
    };
    const k = falte(c, falte(b, falte(a, x, n), n), h).slice(),
      t = falte(d, k, h).slice();
    for (const l of 'efgh') {
      const q = falte(L[l], t, v);
      for (let j = 0; j < t.length; j++) t[j] += q[j];
    }
    // both scales side by side: the coarse one twice as large, then the fine one
    const Z = new Float32Array((d.aus + c.aus) * h * h);
    for (let e = 0; e < d.aus; e++)
      for (let j = 0; j < h; j++)
        for (let i = 0; i < h; i++) Z[(e * h + j) * h + i] = t[(e * v + (j >> 1)) * v + (i >> 1)];
    Z.set(k, d.aus * h * h);
    // the last one has one weight a map
    const T = falte(i_, Z, h),
      S = new Float32Array(bytes, z.skala, z.aus),
      B = new Float32Array(bytes, z.skala + 4 * z.aus, z.aus),
      G = new Int8Array(bytes, z.an, z.aus * z.ein),
      [kante, innen] = [0, 1].map(o => {
        const A = new Float32Array(h * h).fill(B[o]);
        for (let e = 0; e < z.ein; e++) {
          const w = G[o * z.ein + e] * S[o];
          for (let j = 0; j < A.length; j++) A[j] += w * T[e * h * h + j];
        }
        return A.map(q => 1 / (1 + Math.exp(-q)));
      });
    return { kante, innen, n: h };
  }
  return { rechne };
})();
