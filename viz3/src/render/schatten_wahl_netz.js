// ===================== feat/garten-buendel-schatten: the parts of one thing as one net for the sun's shadow (SCHATTENNETZ) – pure =====================
// For render/schatten_wahl.js: the depth pass needs nothing of a part but where its triangles are, so the parts of a thing that keeps its
// shape (a door, a planned thing, a building of today) are drawn into the sun's map as one net – positions only, in the thing's own frame.
//   SCHATTENNETZ.merge(parts)  parts: [{ pos: Float32Array (x, y, z …), idx: Uint16Array | Uint32Array | null, m: 16 numbers (column-major:
//                              the part's frame in the thing's frame) }] → { pos: Float32Array, idx: Uint16Array | Uint32Array, n: vertices }
//     A part whose frame is mirrored (determinant < 0) keeps its triangles facing as three would draw it: their order is turned.
//   SCHATTENNETZ.det(m)        the determinant of the upper 3 × 3 (the frame's handedness)
export const SCHATTENNETZ = (() => {
  const det = m =>
    m[0] * (m[5] * m[10] - m[9] * m[6]) - m[4] * (m[1] * m[10] - m[9] * m[2]) + m[8] * (m[1] * m[6] - m[5] * m[2]);
  function merge(parts) {
    let nv = 0,
      ni = 0;
    for (const p of parts) {
      const v = (p.pos.length / 3) | 0;
      nv += v;
      ni += p.idx ? p.idx.length - (p.idx.length % 3) : v - (v % 3);
    }
    const pos = new Float32Array(nv * 3),
      idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let ov = 0,
      oi = 0;
    for (const p of parts) {
      const m = p.m,
        a = p.pos,
        v = (a.length / 3) | 0,
        flip = det(m) < 0;
      for (let i = 0; i < v; i++) {
        const x = a[i * 3],
          y = a[i * 3 + 1],
          z = a[i * 3 + 2],
          o = (ov + i) * 3;
        pos[o] = m[0] * x + m[4] * y + m[8] * z + m[12];
        pos[o + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
        pos[o + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
      }
      const n = p.idx ? p.idx.length - (p.idx.length % 3) : v - (v % 3);
      for (let t = 0; t < n; t += 3) {
        const i0 = p.idx ? p.idx[t] : t,
          i1 = p.idx ? p.idx[t + 1] : t + 1,
          i2 = p.idx ? p.idx[t + 2] : t + 2;
        idx[oi + t] = ov + i0;
        idx[oi + t + 1] = ov + (flip ? i2 : i1);
        idx[oi + t + 2] = ov + (flip ? i1 : i2);
      }
      ov += v;
      oi += n;
    }
    return { pos, idx, n: nv };
  }
  return { merge, det };
})();
