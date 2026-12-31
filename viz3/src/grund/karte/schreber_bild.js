// ===================== planer, map: one garden out of a colony, read from the photo (SCHREBERBILD) =====================
// What parts one allotment from the next is a hedge, a fence, a path or only where one lawn ends and the next begins. A small net looks at 72 m of the photo round the click and says of every half metre
// how much of a border it is, how much garden, how much roof of a hut, and how sure it is that it belongs to the very garden somebody has clicked into (schreber_netz.js). From these maps comes the outline,
// with as many corners as the garden has, and up to three other readings (schreber_wahl.js). How often it is right: docs/planer/schreber.md
//   await SCHREBERBILD.finde(rgba, b, h, metres a pixel, [x, y], { netz }) → [{ P: [[x, y] …] in pixels of the photo, wert }]        the best first, none if nothing looks like a garden
//   await SCHREBERBILD.karten(the same) → { n, kante, innen, laube, mein, x, y }        the net’s maps, n × n cells round the place x, y of the photo
//   SCHREBERBILD.stueck(rgba, b, h, metres a pixel, x, y, n, mirrored) → n × n pixels round the place, in the size the net knows
//   .WEITE half the piece the net looks at, .FOTO half the piece of the photo it needs for that, .MPX its metres a pixel
import { SCHREBERNETZ } from './schreber_netz.js';
import { SCHREBERRECHTECK } from './schreber_rechteck.js';
import { SCHREBERWAHL } from './schreber_wahl.js';
export const SCHREBERBILD = (() => {
  const { WEITE } = SCHREBERRECHTECK,
    MPX = 0.25,
    RUECK = 12, // m: at the most so far from the first look the second one goes
    { min, max, floor, round } = Math;
  // the piece of the photo round a place, in the net’s own size
  function stueck(d, b, h, mpp, x, y, n, spiegel = false) {
    const X = new Uint8ClampedArray(4 * n * n),
      s = MPX / mpp,
      r = spiegel ? -s : s,
      k = max(1, round(s)); // (a finer photo: the mean of what falls into one pixel)
    for (let j = 0, o = 0; j < n; j++)
      for (let i = 0; i < n; i++, o += 4) {
        const S = [0, 0, 0];
        for (let v = 0; v < k; v++)
          for (let u = 0; u < k; u++) {
            const p = min(b - 1.001, max(0, x + (i + (u + 0.5) / k - n / 2) * r - 0.5)),
              q = min(h - 1.001, max(0, y + (j + (v + 0.5) / k - n / 2) * s - 0.5)),
              e = (floor(q) * b + floor(p)) * 4,
              f = p - floor(p),
              g = q - floor(q);
            for (let c = 0; c < 3; c++) S[c] += (d[e + c] * (1 - f) + d[e + 4 + c] * f) * (1 - g) + (d[e + 4 * b + c] * (1 - f) + d[e + 4 * b + 4 + c] * f) * g; // prettier-ignore
          }
        for (let c = 0; c < 3; c++) X[o + c] = S[c] / (k * k);
        X[o + 3] = 255;
      }
    return X;
  }
  // Two looks: the first round the click, the second with the garden that one has seen in the middle, and mirrored. They err in different places, so their mean is right more often than either
  async function karten(d, b, h, mpp, [x, y], { netz = SCHREBERNETZ.frag } = {}) {
    const px = (2 * WEITE) / MPX,
      A = await netz(stueck(d, b, h, mpp, x, y, px), px),
      { n } = A,
      z = (2 * WEITE) / n,
      weit = RUECK / z;
    let s = 0,
      u = 0,
      v = 0;
    (A.mein || []).forEach((w, o) => {
      if (w > 0.4) ((s += w), (u += w * ((o % n) + 0.5)), (v += w * (floor(o / n) + 0.5)));
    });
    [u, v] = [u, v].map(w => (s < 60 ? 0 : round(max(-weit, min(weit, w / s - n / 2)))));
    x += (u * z) / mpp;
    y += (v * z) / mpp;
    const B = await netz(stueck(d, b, h, mpp, x, y, px, true), px),
      aus = { n, x, y };
    for (const k of ['kante', 'innen', 'laube', 'mein']) {
      if (!A[k] || !B[k]) continue;
      const M = (aus[k] = new Float32Array(n * n));
      for (let j = 0, o = 0; j < n; j++)
        for (let i = 0; i < n; i++, o++) {
          const p = i + u,
            q = j + v,
            w = B[k][j * n + n - 1 - i];
          M[o] = p >= 0 && q >= 0 && p < n && q < n ? (w + A[k][q * n + p]) / 2 : w;
        }
    }
    return aus;
  }
  async function finde(d, b, h, mpp, [x, y], { netz } = {}) {
    const a = await karten(d, b, h, mpp, [x, y], { netz }),
      z = (2 * WEITE) / a.n,
      m = a.n / 2;
    return SCHREBERWAHL.waehle(a, z, m + ((x - a.x) * mpp) / z, m + ((y - a.y) * mpp) / z).map(({ P, wert }) => ({ P: P.map(([u, v]) => [a.x + ((u - m) * z) / mpp, a.y + ((v - m) * z) / mpp]), wert })); // prettier-ignore
  }
  return { finde, karten, stueck, WEITE, FOTO: WEITE + RUECK, MPX };
})();
