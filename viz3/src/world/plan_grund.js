// ===================== PLANGRUND: a picture over the plan of a garden that is not flat (pure: no THREE, no DOM) =====================
// The plan looks straight down, but through a camera: what lies one metre higher stands a little further out in the picture. Drawn at
// height 0, the outline of a bed on a slope lay up to 65 cm beside the bed, and the pointer took what lay beside it. In a garden that has
// its ground from the land (window.SITE.planAufGrund) world/siteplan.js gives every point its own height. A picture laid over the plan in
// one piece (sun, zones, rain, the aerial photo) has only four corners to hang on: it lies on the plane nearest to the ground.
//   PLANGRUND.ebene(hoehe, kasten)   (x, y) => z of that plane; hoehe(x, y) the ground, kasten [x0, y0, x1, y1]
//   PLANGRUND.auflage(E, w, h)       the CSS transform that puts a picture of w × h pixels on four points of the page, from its corner top
//                                    left clockwise – a plain matrix where they are a parallelogram, else in perspective; '' without a place
export const PLANGRUND = (() => {
  // least squares over an even grid: seen from its middle the three unknowns do not depend on each other
  function ebene(hoehe, [x0, y0, x1, y1], n = 12) {
    const mx = (x0 + x1) / 2,
      my = (y0 + y1) / 2;
    let s = 0,
      sx = 0,
      sy = 0,
      qx = 0,
      qy = 0;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const x = ((i + 0.5) / n - 0.5) * (x1 - x0),
          y = ((j + 0.5) / n - 0.5) * (y1 - y0),
          z = hoehe(mx + x, my + y);
        s += z;
        sx += z * x;
        sy += z * y;
        qx += x * x;
        qy += y * y;
      }
    const a = s / (n * n),
      b = qx ? sx / qx : 0,
      c = qy ? sy / qy : 0;
    return (x, y) => a + b * (x - mx) + c * (y - my);
  }
  // the unit square onto four points (Heckbert 1989, „Fundamentals of Texture Mapping and Image Warping“, 2.2.3)
  function auflage([a, b, c, d], w, h) {
    if (![a, b, c, d].flat().every(Number.isFinite)) return '';
    const s = [a[0] - b[0] + c[0] - d[0], a[1] - b[1] + c[1] - d[1]],
      f = v => v.toFixed(5);
    if (Math.hypot(...s) < 0.02)
      return `matrix(${[(b[0] - a[0]) / w, (b[1] - a[1]) / w, (d[0] - a[0]) / h, (d[1] - a[1]) / h, a[0], a[1]].map(f).join(',')})`;
    const u = [b[0] - c[0], b[1] - c[1]],
      v = [d[0] - c[0], d[1] - c[1]],
      det = u[0] * v[1] - v[0] * u[1],
      g = (s[0] * v[1] - v[0] * s[1]) / det,
      k = (u[0] * s[1] - s[0] * u[1]) / det,
      M = [
        [(b[0] - a[0] + g * b[0]) / w, (b[1] - a[1] + g * b[1]) / w, 0, g / w],
        [(d[0] - a[0] + k * d[0]) / h, (d[1] - a[1] + k * d[1]) / h, 0, k / h],
      ];
    if (!M.flat().every(Number.isFinite)) return '';
    return `matrix3d(${[...M.flat().map(q => q.toFixed(9)), '0,0,1,0', f(a[0]), f(a[1]), 0, 1].join(',')})`;
  }
  return { ebene, auflage };
})();
