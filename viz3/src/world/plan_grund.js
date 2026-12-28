// ===================== PLANGRUND: the plane of a garden that is not flat (pure: no THREE, no DOM) =====================
// The plan looks straight down, but through a camera: what lies one metre higher stands a little further out in the picture. Drawn at
// height 0, the outline of a bed on a slope lay up to 65 cm beside the bed, and the pointer took what lay beside it. In a garden that has
// its ground from the land (window.SITE.planAufGrund) world/siteplan.js gives every point its own height. A picture laid over the plan in
// one piece (sun, zones, rain, the aerial photo) has only three corners to hang on: it lies on the plane nearest to the ground.
//   PLANGRUND.ebene(hoehe, kasten)   (x, y) => z of that plane; hoehe(x, y) the ground, kasten [x0, y0, x1, y1]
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
  return { ebene };
})();
