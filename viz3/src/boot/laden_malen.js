// ===================== LADEMALEN: large pictures painted at the start, quickly (natur-laden, 23.12.2026) =====================
// The overview of the ground (garden/env.js, 3072 × 3072) is painted while the page loads: a hundred thousand grains, each a fillRect with a colour of its
// own as text, and soft edges – and a canvas with a filter blurs a layer of its whole size for every single stroke. Here
//   sprenkel(ctx, p, grund, a, n, korn)   the grains straight into the pixels: ground colour, opacity, number; korn() → [colour 0xrrggbb, x, y, w, h]
//                                         for each (the shared random numbers are drawn in the same order); corners between pixels count by area
//   weich(ctx, L, px, f)                  what f paints with a filter, only within the box of the points L and the blur's reach round it
// The picture is the same (viz3/test/unit/natur_laden.test.mjs).
export const LADEMALEN = (() => {
  // the grains into a buffer of RGBA bytes, p × p (pure; D rounds by itself: Uint8ClampedArray)
  function koerner(D, p, grund, a, n, korn) {
    const gr = (grund >> 16) & 255,
      gg = (grund >> 8) & 255,
      gb = grund & 255;
    new Uint32Array(D.buffer, D.byteOffset, p * p).fill((0xff000000 | (gb << 16) | (gg << 8) | gr) >>> 0);
    for (let k = 0; k < n; k++) {
      const [f, x, y, w, h] = korn(),
        r = (f >> 16) & 255,
        g = (f >> 8) & 255,
        b = f & 255,
        x1 = Math.min(p, x + w),
        y1 = Math.min(p, y + h);
      for (let j = Math.floor(y); j < y1; j++) {
        const cy = Math.min(j + 1, y1) - Math.max(j, y);
        for (let i = Math.floor(x); i < x1; i++) {
          const t = a * cy * (Math.min(i + 1, x1) - Math.max(i, x)),
            o = (j * p + i) * 4;
          D[o] += (r - D[o]) * t;
          D[o + 1] += (g - D[o + 1]) * t;
          D[o + 2] += (b - D[o + 2]) * t;
        }
      }
    }
    return D;
  }
  function sprenkel(ctx, p, grund, a, n, korn) {
    const im = ctx.createImageData(p, p);
    koerner(im.data, p, grund, a, n, korn);
    ctx.putImageData(im, 0, 0);
  }
  function weich(ctx, L, px, f) {
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1e9,
      y1 = -1e9;
    for (const [x, y] of L) {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(
      Math.floor(x0 - px),
      Math.floor(y0 - px),
      Math.ceil(x1 - x0 + 2 * px) + 1,
      Math.ceil(y1 - y0 + 2 * px) + 1
    );
    ctx.clip();
    try {
      f();
    } finally {
      ctx.restore();
    }
  }
  return { koerner, sprenkel, weich };
})();
