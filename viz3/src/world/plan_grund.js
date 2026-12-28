// ===================== PLANGRUND: a picture over the plan of a garden that is not flat (pure: no THREE, no DOM) =====================
// The plan looks straight down, but through a camera: what lies one metre higher stands a little further out in the picture. Drawn at
// height 0, the outline of a bed on a slope lay up to 65 cm beside the bed, and the pointer took what lay beside it. In a garden that has
// its ground from the land (window.SITE.planAufGrund) world/siteplan.js gives every point its own height. A picture laid over the plan in
// one piece (sun, zones, rain, the aerial photo) lies on the plane nearest to the ground of the garden, and the camera keeps its distance
// from that plane (game/camera.js): what a pixel is in metres holds uphill as well.
//   PLANGRUND.ebene(hoehe, kasten)    (x, y) => z of that plane; hoehe(x, y) the ground, kasten [x0, y0, x1, y1]
//   PLANGRUND.auflage(o, a, b, w, h)  the CSS transform that puts a picture of w × h pixels on the page: o, a, b its corners top left, top right
//                                     and bottom left as [x · t, y · t, t], t the depth before the eye – a plain matrix where all are as deep,
//                                     else in perspective; '' without a place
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
  // (before the division by the depth the picture is an even net of points: three corners say all, also when one of them lies behind the eye)
  function auflage(o, a, b, w, h) {
    if (![...o, ...a, ...b].every(Number.isFinite)) return '';
    const u = a.map((v, i) => (v - o[i]) / w),
      v = b.map((q, i) => (q - o[i]) / h),
      t = Math.max(...[o, a, b].map(q => Math.abs(q[2])));
    if (!t) return '';
    if (Math.abs(a[2] - o[2]) + Math.abs(b[2] - o[2]) < 1e-9 * t)
      return `matrix(${[u, v, o].flatMap(q => [q[0], q[1]].map(z => (z / o[2]).toFixed(5))).join(',')})`;
    return `matrix3d(${[u, v, o].flatMap((q, i) => [...(i > 1 ? [0, 0, 1, 0] : []), q[0] / t, q[1] / t, 0, q[2] / t].map(z => +z.toPrecision(10))).join(',')})`;
  }
  return { ebene, auflage };
})();
