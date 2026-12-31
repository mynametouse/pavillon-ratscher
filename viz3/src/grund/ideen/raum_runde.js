// ===================== planer: once round a body made of a picture (RAUMRUNDE, pure) =====================
// Small pictures of it from all sides, drawn by hand (no second 3D window beside the garden): the window „Ideen“ lets it turn, and a finger turns it on (id_ding.js).
//   RAUMRUNDE.runde({ pos, nor, uv, idx, tex: { b, h, px } }, { n, kante }) → { n, b, h, px }: n views below each other, RGBA, clear around the thing; view 0 its front, each next one a step further
//     to its left
export const RAUMRUNDE = (() => {
  const { max, min, floor, ceil, sin, cos, PI, hypot } = Math;
  function runde({ pos, nor, uv, idx, tex }, { n = 24, kante = 210, oben = 0.24 } = {}) {
    const N = pos.length / 3,
      [se, ce] = [sin(oben), cos(oben)];
    let r = 0,
      hoch = 0;
    for (let i = 0; i < pos.length; i += 3) {
      r = max(r, hypot(pos[i], pos[i + 2]));
      hoch = max(hoch, pos[i + 1]);
    }
    // (one size for all views: it turns, it does not grow)
    const hB = hoch * ce + 2 * r * se,
      f = (kante - 6) / max(2 * r, hB, 1e-6),
      b = ceil((2 * r * f + 6) / 2) * 2,
      h = ceil((hB * f + 6) / 2) * 2,
      aus = new Uint8ClampedArray(b * h * 4 * n),
      Q = new Float32Array(N * 3),
      Li = new Float32Array(N);
    for (let v = 0; v < n; v++) {
      const w = (2 * PI * v) / n,
        [sw, cw] = [sin(w), cos(w)],
        T = new Float32Array(b * h).fill(Infinity),
        o0 = v * b * h * 4;
      for (let i = 0; i < N; i++) {
        // seen from −z: right is −x
        const x = -(pos[i * 3] * cw + pos[i * 3 + 2] * sw),
          z = -pos[i * 3] * sw + pos[i * 3 + 2] * cw,
          y = pos[i * 3 + 1],
          lx = -(nor[i * 3] * cw + nor[i * 3 + 2] * sw),
          lz = -nor[i * 3] * sw + nor[i * 3 + 2] * cw,
          ly = nor[i * 3 + 1];
        Q[i * 3] = b / 2 + x * f;
        Q[i * 3 + 1] = h - 3 - (y * ce + (z + r) * se) * f;
        Q[i * 3 + 2] = z * ce - y * se;
        // the light comes from the upper left, softly
        const s = lz * ce - ly * se > 0 ? -1 : 1;
        Li[i] = 0.84 + 0.2 * max(-0.6, s * (-0.4 * lx + 0.72 * ly - 0.5 * lz));
      }
      for (let t = 0; t < idx.length; t += 3) {
        const p = idx[t],
          q = idx[t + 1],
          s = idx[t + 2],
          ax = Q[p * 3],
          ay = Q[p * 3 + 1],
          bx = Q[q * 3],
          by = Q[q * 3 + 1],
          cx = Q[s * 3],
          cy = Q[s * 3 + 1],
          g = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
        if (g > -1e-6 && g < 1e-6) continue;
        const X0 = max(0, floor(min(ax, bx, cx))),
          X1 = min(b - 1, ceil(max(ax, bx, cx))),
          Y0 = max(0, floor(min(ay, by, cy))),
          Y1 = min(h - 1, ceil(max(ay, by, cy)));
        for (let y = Y0; y <= Y1; y++)
          for (let x = X0; x <= X1; x++) {
            const u = ((x + 0.5 - ax) * (cy - ay) - (cx - ax) * (y + 0.5 - ay)) / g,
              k = ((bx - ax) * (y + 0.5 - ay) - (x + 0.5 - ax) * (by - ay)) / g,
              m = 1 - u - k;
            if (u < -0.01 || k < -0.01 || m < -0.01) continue;
            const z = m * Q[p * 3 + 2] + u * Q[q * 3 + 2] + k * Q[s * 3 + 2],
              j = y * b + x;
            if (z >= T[j]) continue;
            T[j] = z;
            const tx = min(tex.b - 1, max(0, ((m * uv[p * 2] + u * uv[q * 2] + k * uv[s * 2]) * tex.b) | 0)),
              ty = min(tex.h - 1, max(0, ((m * uv[p * 2 + 1] + u * uv[q * 2 + 1] + k * uv[s * 2 + 1]) * tex.h) | 0)),
              c = (ty * tex.b + tx) * 4,
              l = m * Li[p] + u * Li[q] + k * Li[s],
              o = o0 + j * 4;
            aus[o] = tex.px[c] * l;
            aus[o + 1] = tex.px[c + 1] * l;
            aus[o + 2] = tex.px[c + 2] * l;
            aus[o + 3] = 255;
          }
      }
    }
    return { n, b, h, px: aus };
  }
  return { runde };
})();
