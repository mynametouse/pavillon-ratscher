// ===================== planer: the walls of a house as the walker meets them (HAUSREIN, pure) =====================
// Boxes for the list of colliders (core/geo.js COL, game/walkable.js collide): [x0, x1, y0, y1, z0, z1, what, from phase, until phase, { cx, cy, c, s }] – each in a frame
// of its own, turned about its middle.
//   HAUSREIN.waende(foot, z0, z1)                 one per side of the footprint, either way round
//   HAUSREIN.mauer(line, width, boden, height, what)   one per piece of a wall (a hedge, a fence) that follows the ground; boden([x, y]) → its height
export const HAUSREIN = (() => {
  const DICK = 0.16, // half a house wall and a bit, so that a shoulder does not stick in it
    ENDE = 0.02;
  function kasten(a, b, halb, z0, z1, was) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6,
      dreh = { cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2, c: (b[0] - a[0]) / l, s: (b[1] - a[1]) / l };
    return [-l / 2 - ENDE, l / 2 + ENDE, -halb, halb, z0, z1, was, null, null, dreh];
  }
  const waende = (F, z0, z1) => F.map((a, i) => kasten(a, F[(i + 1) % F.length], DICK, z0, z1, 'haus'));
  const mauer = (L, breite, boden, hoehe, was = 'mauer') =>
    L.slice(1).map((b, i) => {
      const z = [boden(L[i]), boden(b)];
      return kasten(L[i], b, breite / 2, Math.min(...z) - 0.3, Math.max(...z) + hoehe, was);
    });
  return { waende, mauer };
})();
