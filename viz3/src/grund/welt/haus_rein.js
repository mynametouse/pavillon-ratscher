// ===================== planer: the walls of a house as the walker meets them (HAUSREIN, pure) =====================
// Boxes for the list of colliders (core/geo.js COL, game/walkable.js collide): [x0, x1, y0, y1, z0, z1, what, from phase, until phase, { cx, cy, c, s }] – each in a frame
// of its own, turned about its middle.
//   HAUSREIN.waende(foot, z0, z1)                 one per side of the footprint, either way round
//   HAUSREIN.mauer(line, width, boden, height, what)   one per piece of a wall (a hedge, a fence) that follows the ground; boden([x, y]) → its height
//   HAUSREIN.fluegel(gates, boden)                 one per leaf of an open gate (grund/bau/bau_linie_tor.js)
//   HAUSREIN.tausche(list, old, new) → what stands now   the boxes of a thing built again: they take the places of its old ones in the list, a place left over stops nobody
//   HAUSREIN.umfasst(foot) → { c, az, hx, hy }    the box round a footprint, along its longest wall (core/geo.js rectCorners): what one takes hold of to move the house
export const HAUSREIN = (() => {
  const DICK = 0.16, // half a house wall and a bit, so that a shoulder does not stick in it
    ENDE = 0.02;
  function kasten(a, b, halb, z0, z1, was) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6,
      dreh = { cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2, c: (b[0] - a[0]) / l, s: (b[1] - a[1]) / l };
    return [-l / 2 - ENDE, l / 2 + ENDE, -halb, halb, z0, z1, was, null, null, dreh];
  }
  const waende = (F, z0, z1) => F.map((a, i) => kasten(a, F[(i + 1) % F.length], DICK, z0, z1, 'haus'));
  const kurz = L =>
    L.flatMap((b, i) => {
      const a = L[i - 1] || b,
        n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3 - 1e-9));
      return i
        ? Array.from({ length: n }, (_, k) => [
            a[0] + ((b[0] - a[0]) * (k + 1)) / n,
            a[1] + ((b[1] - a[1]) * (k + 1)) / n,
          ])
        : [b];
    });
  const mauer = (L0, breite, boden, hoehe, was = 'mauer', L = kurz(L0)) =>
    L.slice(1).map((b, i) => {
      const z = [boden(L[i]), boden(b)];
      return kasten(L[i], b, breite / 2, Math.min(...z) - 0.3, Math.max(...z) + hoehe, was);
    });
  const fluegel = (T, boden) =>
    T.flatMap(g => g.fluegel.flatMap(f => mauer([f.von, f.bis], 0.06, boden, g.hoch, 'fence')));
  function tausche(COL, alt, neu) {
    const da = (alt || []).slice(0, neu.length).map((c, i) => (c.splice(0, c.length, ...neu[i]), c)),
      dazu = neu.slice(da.length),
      frei = (alt || []).slice(neu.length);
    for (const c of frei) c[5] = c[4] - 1;
    COL.push(...dazu);
    return [...da, ...dazu, ...frei];
  }
  function umfasst(F) {
    let l = 0,
      az = 0;
    F.forEach((a, i) => {
      const b = F[(i + 1) % F.length],
        d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (d > l + 1e-6) [l, az] = [d, Math.atan2(b[0] - a[0], b[1] - a[1])];
    });
    const u = [Math.sin(az), Math.cos(az)],
      v = [-u[1], u[0]],
      reich = r => F.map(p => p[0] * r[0] + p[1] * r[1]).reduce(([a, b], w) => [Math.min(a, w), Math.max(b, w)], [Infinity, -Infinity]), // prettier-ignore
      [a, b] = reich(u),
      [c, d] = reich(v);
    return {
      c: [0, 1].map(k => (u[k] * (a + b) + v[k] * (c + d)) / 2),
      az: ((((az * 180) / Math.PI) % 180) + 180) % 180,
      hx: (b - a) / 2,
      hy: (d - c) / 2,
    };
  }
  return { waende, mauer, fluegel, tausche, umfasst };
})();
