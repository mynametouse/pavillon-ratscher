// ===================== planer: the picture on a body made of a picture (RAUMHAUT, pure) =====================
// One picture for all of it: on the left the piece of the photograph itself, as sharp as it is; beside it what lies under near parts, and below that the back, softened: no second face.
//   RAUMHAUT.haut({ L, px, b, h, da, U, bild, pos, idx, kante }) → { pos, nor, uv, idx, bild: { b, h, px } }
//     da: the points of the grid that are used      U: { zu, far } what lies under (raum_koerper.js)      bild: for every point [x, y, 0 the piece | 1 under | 2 the back]
export const RAUMHAUT = (() => {
  const { max, min, round, hypot } = Math;
  function haut({ L: { W, H, C }, px, b, h, da, U, bild, pos, idx, kante }) {
    const n = W * H;
    let x0 = W,
      x1 = 0,
      y0 = H,
      y1 = 0;
    for (let i = 0; i < n; i++)
      if (da[i]) {
        x0 = min(x0, i % W);
        x1 = max(x1, i % W);
        y0 = min(y0, (i / W) | 0);
        y1 = max(y1, (i / W) | 0);
      }
    x0 = max(0, x0 - 2);
    y0 = max(0, y0 - 2);
    x1 = min(W - 1, x1 + 2);
    y1 = min(H - 1, y1 + 2);
    const gw = x1 - x0 + 1,
      gh = y1 - y0 + 1,
      // the piece as sharp as the picture is, and no larger than kante
      s = max(1, min(b / W, kante / max(gw, gh))),
      pw = round(gw * s),
      ph = round(gh * s),
      TW = pw + gw + 2,
      TH = max(ph, gh * 2 + 2),
      T = new Uint8ClampedArray(TW * TH * 4).fill(255),
      fein = b / W / s;
    for (let y = 0; y < ph; y++)
      for (let x = 0; x < pw; x++) {
        const u = min(b - 1.01, max(0, ((x0 + (x + 0.5) / s) / W) * b - 0.5)),
          v = min(h - 1.01, max(0, ((y0 + (y + 0.5) / s) / H) * h - 0.5)),
          o = (y * TW + x) * 4;
        // (a picture larger than that: the mean of what lies under each pixel)
        const N = max(1, round(fein));
        for (let k = 0; k < 3; k++) {
          let q = 0;
          for (let j = 0; j < N; j++)
            for (let i = 0; i < N; i++) {
              const U1 = min(b - 1.01, max(0, u + (i - (N - 1) / 2) * (fein / N))),
                V1 = min(h - 1.01, max(0, v + (j - (N - 1) / 2) * (fein / N))),
                X = U1 | 0,
                Y = V1 | 0,
                a = U1 - X,
                c = V1 - Y,
                p = (Y * b + X) * 4 + k;
              q += (px[p] * (1 - a) + px[p + 4] * a) * (1 - c) + (px[p + b * 4] * (1 - a) + px[p + b * 4 + 4] * a) * c;
            }
          T[o + k] = q / (N * N);
        }
      }
    // what is around the piece, evened out over a good part of it
    const A = new Float32Array(gw * gh * 4),
      r = max(2, round(gw / 26));
    for (let y = 0; y < gh; y++)
      for (let x = 0; x < gw; x++) {
        const i = (y + y0) * W + x + x0,
          o = (y * gw + x) * 4;
        if (!da[i]) continue;
        for (let k = 0; k < 3; k++) A[o + k] = C[i * 3 + k];
        A[o + 3] = 1;
      }
    const w = zug(zug(A, gw, gh, 1, gw, r), gh, gw, gw, 1, r);
    for (let y = 0; y < gh; y++)
      for (let x = 0; x < gw; x++) {
        const i = (y + y0) * W + x + x0,
          o = (y * TW + pw + 2 + x) * 4,
          q = ((y + gh + 2) * TW + pw + 2 + x) * 4,
          j = (y * gw + x) * 4,
          g = w[j + 3] || 1;
        for (let k = 0; k < 3; k++) {
          T[o + k] = 255 * (U.zu[i] ? U.far[i * 3 + k] * 0.86 : C[i * 3 + k]);
          T[q + k] = 255 * ((w[j + k] / g) * 0.75 + (da[i] ? C[i * 3 + k] : w[j + k] / g) * 0.2);
        }
      }
    // ---- where each point finds its colour ----
    const uv = new Float32Array(bild.length * 2),
      dort = (i, art, o, aus) => {
        const gx = bild[i][0] - x0 + 0.5,
          gy = bild[i][1] - y0 + 0.5,
          ey = min(gh - 0.5, max(0.5, gy));
        aus[o] = (art ? pw + 2 + min(gw - 0.5, max(0.5, gx)) : min(pw - 1, max(1, gx * s))) / TW;
        aus[o + 1] = (art === 2 ? gh + 2 + ey : art ? ey : min(ph - 1, max(1, gy * s))) / TH;
      };
    for (let i = 0; i < bild.length; i++) dort(i, bild[i][2], i * 2, uv);
    // (front and back share the points of a rim; the back's own copies carry the back's picture)
    const p = Array.from(pos),
      u2 = Array.from(uv),
      kopie = new Map();
    for (let i = 0; i < idx.length; i += 3) {
      const t = [idx[i], idx[i + 1], idx[i + 2]],
        arten = t.map(v => bild[v][2]);
      if (!(arten.includes(2) && arten.includes(0))) continue;
      t.forEach((v, k) => {
        if (arten[k] !== 0) return;
        if (!kopie.has(v)) {
          kopie.set(v, p.length / 3);
          p.push(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]);
          dort(v, 2, u2.length, u2);
        }
        idx[i + k] = kopie.get(v);
      });
    }
    const I = Uint32Array.from(idx),
      O = new Float32Array(p),
      nor = new Float32Array(p.length);
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3,
        q = I[i + 1] * 3,
        c = I[i + 2] * 3,
        ux = O[q] - O[a],
        uy = O[q + 1] - O[a + 1],
        uz = O[q + 2] - O[a + 2],
        vx = O[c] - O[a],
        vy = O[c + 1] - O[a + 1],
        vz = O[c + 2] - O[a + 2],
        N = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      for (const j of [a, q, c]) for (let k = 0; k < 3; k++) nor[j + k] += N[k];
    }
    for (const [a, c] of kopie)
      for (let k = 0; k < 3; k++) nor[a * 3 + k] = nor[c * 3 + k] = nor[a * 3 + k] + nor[c * 3 + k];
    for (let i = 0; i < nor.length; i += 3) {
      const l = hypot(nor[i], nor[i + 1], nor[i + 2]) || 1;
      for (let k = 0; k < 3; k++) nor[i + k] /= l;
    }
    return { pos: O, nor, uv: new Float32Array(u2), idx: I, bild: { b: TW, h: TH, px: T } };
  }
  // the sum over 2r + 1 points along one direction, the outermost ones going on beyond the edge
  function zug(q, nn, mm, sn, sm, r) {
    const z = new Float32Array(q.length);
    for (let j = 0; j < mm; j++)
      for (let k = 0; k < 4; k++) {
        let t = 0;
        const at = i => q[(min(nn - 1, max(0, i)) * sn + j * sm) * 4 + k];
        for (let i = -r; i <= r; i++) t += at(i);
        for (let i = 0; i < nn; i++) {
          z[(i * sn + j * sm) * 4 + k] = t;
          t += at(i + r + 1) - at(i - r);
        }
      }
    return z;
  }
  return { haut };
})();
