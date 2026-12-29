// ===================== planer: a 3D model as plain lists of numbers (IDTEILE, pure) =====================
// What id_modell.js has read out of somebody's file (GLB) and what lies in this browser's store: parts, each of one material.
//   part: { pos, nor, uv: Float32Array | null, idx: Uint32Array, far: Float32Array | null (a colour at every point, linear), stoff: { farbe: [r, g, b] linear, … } }
//   IDTEILE.fasse(L)           parts of one plain colour become a single one that carries its colours at its points: a model of forty materials is drawn in a few strokes
//   IDTEILE.stelle(L, hoch)    onto the ground, its middle at 0, its front to −z (the front of every thing here; a file's looks to +z), hoch metres tall → [w, h, d]
//   IDTEILE.dreiecke(L)
//   IDTEILE.skizze(L, n)       → { b, h, px, farbe }: a small picture of it from the front, a little from the side, drawn by hand; stoff.muster = { b, h, px } is what is painted on a part
export const IDTEILE = (() => {
  const { min, max, abs, floor, ceil, round, sqrt, cos, sin } = Math;
  const dreiecke = L => L.reduce((s, t) => s + t.idx.length / 3, 0);
  function kasten(L) {
    const a = [Infinity, Infinity, Infinity],
      b = [-Infinity, -Infinity, -Infinity];
    // (only points that belong to a triangle: some files carry strays)
    for (const t of L)
      for (const i of t.idx)
        for (let k = 0; k < 3; k++) {
          const v = t.pos[i * 3 + k];
          if (v < a[k]) a[k] = v;
          if (v > b[k]) b[k] = v;
        }
    return [a, b];
  }
  function stelle(L, hoch = 0) {
    const [a, b] = kasten(L);
    if (!(b[1] > a[1])) return null;
    const f = hoch ? hoch / (b[1] - a[1]) : 1,
      mx = (a[0] + b[0]) / 2,
      mz = (a[2] + b[2]) / 2;
    for (const t of L) {
      const P = t.pos,
        N = t.nor;
      for (let i = 0; i < P.length; i += 3) {
        P[i] = -(P[i] - mx) * f;
        P[i + 1] = (P[i + 1] - a[1]) * f;
        P[i + 2] = -(P[i + 2] - mz) * f;
        if (N) ((N[i] = -N[i]), (N[i + 2] = -N[i + 2]));
      }
    }
    return [0, 1, 2].map(k => (b[k] - a[k]) * f);
  }
  function fasse(L) {
    const eben = L.filter(t => !t.stoff.karte && !t.stoff.normal && !t.stoff.rauh && !(t.stoff.deck < 1)),
      rest = L.filter(t => !eben.includes(t));
    if (eben.length < 2) return L;
    const np = eben.reduce((s, t) => s + t.pos.length, 0),
      E = { pos: new Float32Array(np), nor: new Float32Array(np), uv: null, idx: new Uint32Array(dreiecke(eben) * 3), far: new Float32Array(np) }; // prettier-ignore
    let p = 0,
      q = 0,
      r = 0,
      m = 0,
      n = 0;
    for (const t of eben) {
      E.pos.set(t.pos, p);
      E.nor.set(t.nor, p);
      for (let i = 0; i < t.pos.length; i++) E.far[p + i] = t.stoff.farbe[i % 3] * (t.far ? t.far[i] : 1);
      for (let i = 0; i < t.idx.length; i++) E.idx[q + i] = t.idx[i] + p / 3;
      r += t.stoff.r * t.idx.length;
      m += t.stoff.m * t.idx.length;
      n += t.idx.length;
      p += t.pos.length;
      q += t.idx.length;
    }
    E.stoff = { farbe: [1, 1, 1], r: r / n, m: m / n, zwei: eben.some(t => t.stoff.zwei) };
    return [...rest, E];
  }
  // ---------------- a small picture of it ----------------
  const srgb = v => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055),
    LIN = Float32Array.from({ length: 256 }, (_, i) => (i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4)); // prettier-ignore
  function skizze(L, n = 200) {
    const N = n * 2, // (drawn twice as large: soft edges)
      w = -0.5,
      e = 0.3,
      [cw, sw, ce, se] = [cos(w), sin(w), cos(e), sin(e)],
      // seen from −z: right is −x; then a little round it and from above
      wo = (x, y, z) => {
        const X = -x * cw + z * sw,
          Z = x * sw + z * cw;
        return [X, y * ce + Z * se, Z * ce - y * se];
      };
    let x0 = Infinity,
      x1 = -Infinity,
      y0 = Infinity,
      y1 = -Infinity;
    const P = L.map(t => {
      const Q = new Float32Array(t.pos.length);
      for (let i = 0; i < Q.length; i += 3) Q.set(wo(t.pos[i], t.pos[i + 1], t.pos[i + 2]), i);
      for (const i of t.idx) {
        x0 = min(x0, Q[i * 3]);
        x1 = max(x1, Q[i * 3]);
        y0 = min(y0, Q[i * 3 + 1]);
        y1 = max(y1, Q[i * 3 + 1]);
      }
      return Q;
    });
    const f = (N - 4) / max(x1 - x0, y1 - y0, 1e-6),
      B = max(2, ceil(((x1 - x0) * f + 4) / 2) * 2),
      H = max(2, ceil(((y1 - y0) * f + 4) / 2) * 2),
      tief = new Float32Array(B * H).fill(Infinity),
      F = new Float32Array(B * H * 4),
      // the sun from the upper left, the sky from above
      S = [-0.45, 0.68, -0.58],
      mittel = [0, 0, 0, 0];
    L.forEach((t, k) => {
      const Q = P[k],
        { farbe: c, muster: M, alpha } = t.stoff;
      for (let i = 0; i < t.idx.length; i += 3) {
        const I = [t.idx[i], t.idx[i + 1], t.idx[i + 2]],
          [a, b, d] = I.map(j => [(Q[j * 3] - x0) * f + 2, (y1 - Q[j * 3 + 1]) * f + 2, Q[j * 3 + 2]]),
          g = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]);
        if (abs(g) < 1e-9) continue;
        // the way its face looks, in the turned space
        const [u, v] = [1, 2].map(m => [0, 1, 2].map(j => Q[I[m] * 3 + j] - Q[I[0] * 3 + j]));
        let o = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const l = sqrt(o[0] ** 2 + o[1] ** 2 + o[2] ** 2) || 1;
        o = o.map(q => q / l);
        if (o[2] > 0) o = o.map(q => -q);
        const licht = 0.34 + 0.2 * max(0, o[1]) + 0.72 * max(0, o[0] * S[0] + o[1] * S[1] + o[2] * S[2]),
          X0 = max(0, floor(min(a[0], b[0], d[0]))),
          X1 = min(B - 1, ceil(max(a[0], b[0], d[0]))),
          Y0 = max(0, floor(min(a[1], b[1], d[1]))),
          Y1 = min(H - 1, ceil(max(a[1], b[1], d[1])));
        for (let y = Y0; y <= Y1; y++)
          for (let x = X0; x <= X1; x++) {
            const px = x + 0.5,
              py = y + 0.5,
              q = ((px - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (py - a[1])) / g,
              r = ((b[0] - a[0]) * (py - a[1]) - (px - a[0]) * (b[1] - a[1])) / g,
              p = 1 - q - r;
            if (p < -1e-4 || q < -1e-4 || r < -1e-4) continue;
            const z = p * a[2] + q * b[2] + r * d[2],
              j = y * B + x;
            if (z >= tief[j]) continue;
            let [R, G, W] = c;
            if (M && t.uv) {
              const s = [0, 1].map(m => p * t.uv[I[0] * 2 + m] + q * t.uv[I[1] * 2 + m] + r * t.uv[I[2] * 2 + m]),
                h = (min(M.h - 1, floor((s[1] - floor(s[1])) * M.h)) * M.b + min(M.b - 1, floor((s[0] - floor(s[0])) * M.b))) * 4; // prettier-ignore
              if (alpha && M.px[h + 3] < 128) continue;
              R *= LIN[M.px[h]];
              G *= LIN[M.px[h + 1]];
              W *= LIN[M.px[h + 2]];
            }
            if (t.far) [R, G, W] = [R, G, W].map((v, m) => v * (p * t.far[I[0] * 3 + m] + q * t.far[I[1] * 3 + m] + r * t.far[I[2] * 3 + m])); // prettier-ignore
            tief[j] = z;
            F.set([R * licht, G * licht, W * licht, 1], j * 4);
            mittel[0] += R;
            mittel[1] += G;
            mittel[2] += W;
            mittel[3]++;
          }
      }
    });
    const b = B / 2,
      h = H / 2,
      px = new Uint8ClampedArray(b * h * 4);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < b; x++) {
        const s = [0, 0, 0, 0];
        for (const j of [
          y * 2 * B + x * 2,
          y * 2 * B + x * 2 + 1,
          (y * 2 + 1) * B + x * 2,
          (y * 2 + 1) * B + x * 2 + 1,
        ])
          for (let k = 0; k < 4; k++) s[k] += F[j * 4 + k];
        for (let k = 0; k < 3; k++) px[(y * b + x) * 4 + k] = 255 * srgb(min(1, s[k] / (s[3] || 1)));
        px[(y * b + x) * 4 + 3] = 63.75 * s[3];
      }
    return { b, h, px, farbe: [0, 1, 2].map(k => round(255 * srgb(min(1, mittel[k] / (mittel[3] || 1)))).toString(16).padStart(2, '0')).join('') }; // prettier-ignore
  }
  return { fasse, stelle, dreiecke, kasten, skizze };
})();
