// ===================== GBDECKUNG: pictures with holes, drawn small, keep as much as they had – no more and no less (V64, pure) =====================
// The heads of the meadow's grasses are painted as they are: a thread of a stalk, hair-thin branches, narrow spikelets, air between them. Drawn small, the graphics chip mixes stalk
// and air to a grey that the shader either throws away (the plant is gone) or – with the alpha raised to prevent that – takes for full: in Falko's meadow every head stood there as a
// beige blot, like a dry oak leaf (seen on his laptop's window, 30.12.2026). So the smaller pictures are made here: in each of them, picture by picture of the sheet, as large a share
// passes the test as in the full one, and it is the densest places that do.
//   GBDECKUNG.stufen(px, n, zelle, schwelle) → [{ data, width, height }] from n × n down to 1 × 1 (THREE.DataTexture.mipmaps); zelle: the side of one picture on the sheet,
//                                              schwelle: the alpha test, 0 … 1
//   GBDECKUNG.anteil(px, n, x, y, zelle, schwelle) → the share of a picture that passes the test
export const GBDECKUNG = (() => {
  const { min, max, round } = Math;
  function anteil(px, n, x0, y0, z, schwelle) {
    let k = 0;
    const t = schwelle * 255;
    for (let y = y0; y < y0 + z; y++) for (let x = x0; x < x0 + z; x++) if (px[(y * n + x) * 4 + 3] > t) k++;
    return k / (z * z);
  }
  // half the side: four points become one, coloured by what of them can be seen (the clear ones keep the sheet's own colour under them)
  function halb(q, n) {
    const h = n >> 1,
      o = new Float32Array(h * h * 4);
    for (let y = 0, k = 0; y < h; y++)
      for (let x = 0; x < h; x++, k += 4) {
        const a = (y * 2 * n + x * 2) * 4,
          P = [a, a + 4, a + n * 4, a + n * 4 + 4];
        let s = 0;
        for (const i of P) s += q[i + 3];
        for (let c = 0; c < 3; c++) {
          let v = 0;
          for (const i of P) v += s > 0 ? q[i + c] * q[i + 3] : q[i + c];
          o[k + c] = v / (s > 0 ? s : 4);
        }
        o[k + 3] = s / 4;
      }
    return o;
  }
  function stufen(px, n, zelle, schwelle) {
    const M = [],
      Z = Math.floor(n / zelle),
      soll = [];
    for (let j = 0; j < Z; j++)
      for (let i = 0; i < Z; i++) soll.push(anteil(px, n, i * zelle, j * zelle, zelle, schwelle));
    let q = Float32Array.from(px),
      m = n,
      z = zelle;
    M.push({ data: px, width: n, height: n });
    while (m > 1) {
      q = halb(q, m);
      m >>= 1;
      z = max(1, z >> 1);
      const d = new Uint8Array(m * m * 4);
      for (let i = 0; i < d.length; i++) d[i] = min(255, round(q[i]));
      // (a sheet's pictures: each its own measure, as long as it is a few pixels wide)
      if (z >= 2 && m >= Z * z)
        for (let j = 0; j < Z; j++)
          for (let i = 0; i < Z; i++) {
            const A = [];
            for (let y = j * z; y < (j + 1) * z; y++)
              for (let x = i * z; x < (i + 1) * z; x++) A.push(q[(y * m + x) * 4 + 3]);
            const w = A.slice().sort((a, b) => b - a),
              k = round(soll[j * Z + i] * z * z);
            if (k <= 0 || k >= w.length) continue;
            // the k densest pixels pass: the alpha between the k-th and the next one becomes the test's
            const g = (w[k - 1] + w[k]) / 2;
            if (g <= 0.5) continue;
            const f = (schwelle * 255) / g;
            for (let y = j * z, e = 0; y < (j + 1) * z; y++)
              for (let x = i * z; x < (i + 1) * z; x++, e++) d[(y * m + x) * 4 + 3] = min(255, round(A[e] * f));
          }
      M.push({ data: d, width: m, height: m });
    }
    return M;
  }
  return { stufen, anteil };
})();
window.GBDECKUNG = GBDECKUNG;
