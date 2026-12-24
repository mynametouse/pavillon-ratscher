// ===================== garten-buendel-fern (16.12.2026): how big a small thing is on screen – pure, imports nothing (FERNREIN) =====================
// The orbit view (the Vogelblick of „Garten gestalten“ starts 68–74 m away) and the plan (90 m above) draw everything: a cup, a hinge, a
// saw's guide is less than two pixels there and still costs a draw call. render/fern.js asks this module whether a mesh is drawn: its
// radius on screen = bounding radius / distance × the view's pixel scale (half the drawing buffer's height / tan(half the vertical field of
// view) – the same for the orbit and the plan, both are perspective cameras). Under PX pixels it is not drawn; what can glow (a lamp, a lit
// window) is seen down to a quarter of it. Of each thing of today the largest piece always stays (it stays visible and can be clicked).
// innen: whether a mesh lies inside a building of today (its footprints, floor to furniture height) – from far outside one sees no
// furniture through the roof.
export const FERNREIN = (() => {
  const PX = 1.9; // (v26-fluss: 1.5)
  // pixels per metre at one metre's distance for a drawing buffer H pixels high and a vertical field of view of fov degrees
  const skala = (H, fov) => H / 2 / Math.tan((Math.max(1, Math.min(170, fov || 45)) * Math.PI) / 180 / 2);
  // the radius on screen in pixels of a sphere of radius r whose centre is d away (the eye inside it: huge)
  const pixel = (r, d, sk) => (d > r ? (r * sk) / d : 1e9);
  // not drawn: smaller on screen than px (glow: a quarter of it)
  const klein = (r, d, sk, glow, px = PX) => pixel(r, d, sk) < (glow ? px / 4 : px);
  // the largest piece of each group: list of { k (group key or null), r } → Set of the indices that stay (one per key; ties: the first)
  function groesste(list) {
    const best = new Map();
    list.forEach((e, i) => {
      if (e.k == null) return;
      const b = best.get(e.k);
      if (b === undefined || e.r > list[b].r) best.set(e.k, i);
    });
    return new Set(best.values());
  }
  // the radius in metres a piece must have to be drawn at distance d (for the feature doc and the tests)
  const grenze = (d, sk, px = PX) => (px * d) / sk;
  // point (x, y) inside a convex polygon P = [[x, y], …] (either turning sense; on the edge counts as inside)
  function inPoly(x, y, P) {
    let s = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length],
        c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
      if (Math.abs(c) < 1e-12) continue;
      if (!s) s = Math.sign(c);
      else if (Math.sign(c) !== s) return false;
    }
    return true;
  }
  // a box (site metres: x0, x1, y0, y1, z0, z1) inside a building: all four corners inside one of its footprints, between its floor
  // (zf − 0.5) and the height furniture reaches (zf + 2.4) – the roof, the eaves, what stands outside never count
  const innen = (b, rects, zf) =>
    b[4] >= zf - 0.5 &&
    b[5] <= zf + 2.4 &&
    [
      [b[0], b[2]],
      [b[1], b[2]],
      [b[0], b[3]],
      [b[1], b[3]],
    ].every(q => rects.some(P => inPoly(q[0], q[1], P)));
  // altlasten: metres from point (x, y) to the nearest of the footprints rects (0: inside one)
  function abstand(x, y, rects) {
    let d = Infinity;
    for (const P of rects) {
      if (inPoly(x, y, P)) return 0;
      for (let i = 0; i < P.length; i++) {
        const a = P[i],
          b = P[(i + 1) % P.length],
          u = b[0] - a[0],
          v = b[1] - a[1],
          t = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1)));
        d = Math.min(d, Math.hypot(x - a[0] - t * u, y - a[1] - t * v));
      }
    }
    return d;
  }
  return { PX, skala, pixel, klein, groesste, grenze, inPoly, innen, abstand };
})();
