// ===================== natur-stauden 6: the picture of a plant for the distance, drawn from its own model (GBSTAUDEKARTE, pure) =====================
// Far away a plant is two crossed cards and one lying; what stands on them is the near model itself, seen from the side, from its other side and from
// above: near and far show the same plant. A small renderer on the processor (parallel light rays, four samples a pixel, the pictures of ATLAS): no
// shader program, no reading back from the graphics chip, runs in the worker (lazy/stauden.js) and in the unit tests alike.
//   GBSTAUDEKARTE.bild(M, { w, h, mx, my, oben, az, halm })   → { px, nx }: colour (unlit) + cover, w × h; nx, half the size: normal.xy in the card's frame, light
//                                              coming through, the shade of the place. mx half the width shown (m), my the height shown (m; lying: mx)
//                                              halm: a stalk is at least that many pixels wide to each side (0: as thin as it is)
//   GBSTAUDEKARTE.MASS(A)                      the frame of a kind's cards { mx, my } (m, at its full size): the same all year
import { GBSTAUDEKIT as K } from './gb_staude_kit.js';
export const GBSTAUDEKARTE = (() => {
  const { floor, ceil, min, max, abs, sqrt, hypot, log2, cos, sin, sign, round } = Math,
    { ATLAS } = K;
  const MASS = A => ({ mx: A.rahmen ? A.rahmen[0] : A.breit * 0.68, my: A.rahmen ? A.rahmen[1] : A.hoch * 1.16 });
  function bild(M, { w, h, mx, my, oben = false, az = 0, halm = 0 }) {
    const SS = 2,
      W = w * SS,
      H = h * SS,
      n = M.n,
      c = cos(az),
      s = sin(az),
      sx = W / (2 * mx),
      sy = H / (oben ? 2 * mx : my),
      P = new Float32Array(n * 3),
      N = new Float32Array(n * 3),
      Z = new Float32Array(W * H).fill(-1e9),
      C = new Uint8Array(W * H * 8), // r g b set, nx ny through shade
      NXA = ATLAS.n,
      NYA = ATLAS.m,
      { px, nx, klein } = ATLAS,
      bilder = [px, ...klein];
    // corners: X to the right, Y up in the picture, Z towards the eye
    for (let i = 0; i < n; i++) {
      const x = M.pos[i * 3],
        y = M.pos[i * 3 + 1],
        z = M.pos[i * 3 + 2],
        a = M.nor[i * 3],
        b = M.nor[i * 3 + 1],
        d = M.nor[i * 3 + 2],
        xr = x * c - z * s,
        zr = x * s + z * c,
        ar = a * c - d * s,
        dr = a * s + d * c;
      let X = xr,
        Y = oben ? -zr : y,
        Q = oben ? y : zr,
        nX = ar,
        nY = oben ? -dr : b,
        nZ = oben ? b : dr;
      let br = M.zus[i * 4 + 1];
      if (br) {
        // (planer: a stalk thinner than a pixel is lost, and its flower floats over the bed)
        if (halm && abs(br) * sx < halm * SS) br = (sign(br) * halm * SS) / sx;
        // a band turns its broad side to the eye (0, 0, 1)
        const l = hypot(nX, nY) || 1e-6,
          ex = nY / l,
          ey = -nX / l,
          k = sign(br);
        X += ex * br;
        Y += ey * br;
        nX = ex * k * 0.8;
        nY = ey * k * 0.8;
        nZ = 0.6;
      }
      P[i * 3] = W / 2 + X * sx;
      P[i * 3 + 1] = oben ? H / 2 + Y * sy : Y * sy;
      P[i * 3 + 2] = Q;
      N[i * 3] = nX;
      N[i * 3 + 1] = nY;
      N[i * 3 + 2] = nZ;
    }
    const I = M.idx;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t],
        b = I[t + 1],
        d = I[t + 2],
        ax = P[a * 3],
        ay = P[a * 3 + 1],
        bx = P[b * 3],
        by = P[b * 3 + 1],
        dx = P[d * 3],
        dy = P[d * 3 + 1],
        A = (bx - ax) * (dy - ay) - (dx - ax) * (by - ay);
      if (abs(A) < 1e-3) continue;
      const x0 = max(0, floor(min(ax, bx, dx))),
        x1 = min(W - 1, ceil(max(ax, bx, dx))),
        y0 = max(0, floor(min(ay, by, dy))),
        y1 = min(H - 1, ceil(max(ay, by, dy)));
      if (x1 < x0 || y1 < y0) continue;
      const ua = M.uv[a * 2] * NXA,
        va = M.uv[a * 2 + 1] * NYA,
        ub = M.uv[b * 2] * NXA,
        vb = M.uv[b * 2 + 1] * NYA,
        ud = M.uv[d * 2] * NXA,
        vd = M.uv[d * 2 + 1] * NYA,
        tA = abs((ub - ua) * (vd - va) - (ud - ua) * (vb - va)),
        lod = min(3, max(0, round(0.5 * log2(max(1e-6, tA / abs(A))) - 0.3))),
        T = bilder[lod],
        nT = NXA >> lod,
        F = M.far,
        band = M.zus[a * 4 + 1] !== 0,
        durch = M.zus[a * 4 + 3],
        // the side one sees: the picture's height map counts the other way round from behind
        f = band || N[a * 3 + 2] + N[b * 3 + 2] + N[d * 3 + 2] >= 0 ? 1 : -1;
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const X = x + 0.5,
            Y = y + 0.5,
            w0 = ((bx - X) * (dy - Y) - (dx - X) * (by - Y)) / A,
            w1 = ((dx - X) * (ay - Y) - (ax - X) * (dy - Y)) / A,
            w2 = 1 - w0 - w1;
          if (w0 < 0 || w1 < 0 || w2 < 0) continue;
          const z = w0 * P[a * 3 + 2] + w1 * P[b * 3 + 2] + w2 * P[d * 3 + 2],
            o = y * W + x;
          if (z <= Z[o]) continue;
          const u = w0 * ua + w1 * ub + w2 * ud,
            v = w0 * va + w1 * vb + w2 * vd,
            q = ((v >> lod) * nT + (u >> lod)) * 4;
          if (T[q + 3] < 110) continue;
          Z[o] = z;
          const j = o * 8,
            m = ((v >> 1) * (NXA >> 1) + (u >> 1)) * 4,
            ao = w0 * F[a * 4 + 3] + w1 * F[b * 4 + 3] + w2 * F[d * 4 + 3];
          for (let k = 0; k < 3; k++) {
            // the tint is a factor on the light, the picture is stored as the eye sees it
            const l = K.lin1(T[q + k] / 255) * (w0 * F[a * 4 + k] + w1 * F[b * 4 + k] + w2 * F[d * 4 + k]);
            C[j + k] = min(255, max(0, round(255 * (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055))));
          }
          C[j + 3] = 255;
          let e = (w0 * N[a * 3] + w1 * N[b * 3] + w2 * N[d * 3]) * f + (nx[m] / 127.5 - 1) * 0.6,
            g = (w0 * N[a * 3 + 1] + w1 * N[b * 3 + 1] + w2 * N[d * 3 + 1]) * f + (nx[m + 1] / 127.5 - 1) * 0.6;
          const i2 = abs(w0 * N[a * 3 + 2] + w1 * N[b * 3 + 2] + w2 * N[d * 3 + 2]) + 0.15,
            l = sqrt(e * e + g * g + i2 * i2) || 1;
          e /= l;
          g /= l;
          C[j + 4] = round((e * 0.5 + 0.5) * 255);
          C[j + 5] = round((g * 0.5 + 0.5) * 255);
          C[j + 6] = min(255, round(nx[m + 2] * durch));
          C[j + 7] = round(255 * min(1, ao));
        }
    }
    return zusammen(C, W, H, w, h, SS);
  }
  // four samples to a pixel; the clear ones take the colour beside them
  function zusammen(C, W, H, w, h, SS) {
    const out = new Uint8Array(w * h * 4),
      F = [];
    let A = new Float32Array(w * h * 8),
      a = w,
      b = h;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const j = (y * W + x) * 8;
        if (!C[j + 3]) continue;
        const i = (floor(y / SS) * w + floor(x / SS)) * 8;
        for (let k = 0; k < 8; k++) A[i + k] += k === 3 ? 1 : C[j + k];
      }
    const deck = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) deck[i] = A[i * 8 + 3] / (SS * SS);
    F.push([A, a, b]);
    while (a > 1 || b > 1) {
      const a2 = max(1, (a + 1) >> 1),
        b2 = max(1, (b + 1) >> 1),
        D = new Float32Array(a2 * b2 * 8);
      for (let y = 0; y < b; y++)
        for (let x = 0; x < a; x++) {
          const i = (y * a + x) * 8,
            j = ((y >> 1) * a2 + (x >> 1)) * 8;
          for (let k = 0; k < 8; k++) D[j + k] += A[i + k];
        }
      A = D;
      a = a2;
      b = b2;
      F.push([A, a, b]);
    }
    // from the coarsest to the finest: what has no sample of its own takes the mean of the larger patch
    for (let l = F.length - 2; l >= 0; l--) {
      const [U, ua, ub] = F[l],
        [V, va] = F[l + 1];
      for (let y = 0; y < ub; y++)
        for (let x = 0; x < ua; x++) {
          const i = (y * ua + x) * 8;
          if (U[i + 3] > 0) continue;
          const j = ((y >> 1) * va + (x >> 1)) * 8,
            q = V[j + 3] || 1;
          for (let k = 0; k < 8; k++) U[i + k] = k === 3 ? 1e-3 : (V[j + k] / q) * 1e-3;
        }
    }
    const [E] = F[0],
      w2 = w >> 1,
      h2 = h >> 1,
      nor = new Uint8Array(w2 * h2 * 4);
    for (let i = 0; i < w * h; i++) {
      const q = E[i * 8 + 3] || 1;
      for (let k = 0; k < 3; k++) out[i * 4 + k] = min(255, round(E[i * 8 + k] / q));
      out[i * 4 + 3] = round(255 * deck[i]);
    }
    for (let y = 0; y < h2; y++)
      for (let x = 0; x < w2; x++) {
        let q = 0;
        const S = [0, 0, 0, 0];
        for (const o of [0, 1, w, w + 1]) {
          const i = (y * 2 * w + x * 2 + o) * 8;
          q += E[i + 3];
          for (let k = 0; k < 4; k++) S[k] += E[i + 4 + k];
        }
        for (let k = 0; k < 4; k++) nor[(y * w2 + x) * 4 + k] = min(255, round(S[k] / (q || 1)));
      }
    return { px: out, nx: nor };
  }
  return { bild, MASS };
})();
