// ===================== garten-buendel-fern (16.12.2026): how big a small thing is on screen – pure, imports nothing (FERNREIN) =====================
// The orbit view (the Vogelblick of „Garten gestalten“ starts 68–74 m away) and the plan (90 m above) draw everything: a cup, a hinge, a
// saw's guide is less than two pixels there and still costs a draw call. render/fern.js asks this module whether a mesh is drawn: its
// radius on screen = bounding radius / distance × the view's pixel scale (half the drawing buffer's height / tan(half the vertical field of
// view) – the same for the orbit and the plan, both are perspective cameras). Under PX pixels it is not drawn; what can glow (a lamp, a lit
// window) is seen down to a quarter of it. Of each thing of today the largest piece always stays (it stays visible and can be clicked).
export const FERNREIN = (() => {
  const PX = 1.5;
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
  return { PX, skala, pixel, klein, groesste, grenze };
})();
