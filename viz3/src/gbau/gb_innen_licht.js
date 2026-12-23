// ===================== natur-innen: where the light of a lit room falls – pure (GBINNENLICHT) =====================
// Out of each window onto the ground before it, out of a glass door or an open one, out of a glass house all round. Everything in the building's own frame
// (gbau/gb_bau.js: x along the front, y the depth, the front at +y), from the room gbau/gb_innen.js raumVon() knows: outer size w × d, floor zf over the
// ground, windows [{ wand, a0, a1, s, h }] with s and h above the floor. gg/gg_innen_fenster.js lays it on the ground and lets it shine.
export const GBINNENLICHT = (() => {
  const WAND = { v: ['x', 1], h: ['x', -1], l: ['y', -1], r: ['y', 1] };
  const SCHEIBE = 0.043; // m the pane's outer face lies behind the wall's (gb_bau.js: cladding 2 cm, the pane in the middle of the 7 cm frame), less 8 mm
  const T0 = 0.12; // the light on the ground begins this far before the wall
  // a point before the wall: a along it, t metres out of it
  function vor(R, wand, a, t) {
    const [lauf, k] = WAND[wand],
      n = k * ((lauf === 'x' ? R.d : R.w) / 2 + t);
    return lauf === 'x' ? [a, n] : [n, a];
  }
  // how far the light reaches: a tall window further than a small high one
  const weite = f => Math.max(1.7, Math.min(4.2, 1.5 + 1.25 * (f.h - Math.max(0, f.s)) + 0.35 * (f.a1 - f.a0)));
  // the light on the ground before an opening, as a grid of nu × nv squares: [{ x, y, u, v, dielen }] row by row, u across, v outwards 0 … 1; dielen: it lies
  // on the porch's boards (R.veranda), not on the ground. A row lies on the porch's edge, once on the boards and once on the ground.
  function fleck(R, f, nu = 4, nv = 6) {
    const m = (f.a0 + f.a1) / 2,
      b = (f.a1 - f.a0) / 2,
      w = weite(f),
      e = b * 1.9,
      g = e + w * 0.42,
      V = f.wand === 'v' && R.veranda ? R.veranda[3] - R.d / 2 : 0,
      reihe = (t, dielen) => {
        const v = (t - T0) / (w - T0),
          h = e + (g - e) * v;
        return Array.from({ length: nu + 1 }, (_, i) => {
          const u = i / nu,
            [x, y] = vor(R, f.wand, m + (u * 2 - 1) * h, t);
          return { x, y, u, v, dielen };
        });
      },
      stufen = (a, z, n) => Array.from({ length: n + 1 }, (_, i) => a + ((z - a) * i) / n),
      N = [];
    if (V > T0 && V < w) {
      const n1 = Math.max(1, Math.round((nv * V) / w));
      N.push(stufen(T0, V, n1).map(t => reihe(t, true)));
      N.push(stufen(V, w, Math.max(1, nv - n1)).map(t => reihe(t, false)));
    } else N.push(stufen(T0, w, nv).map(t => reihe(t, V >= w)));
    return N;
  }
  // the pane as seen from outside: [low left, low right, high right, high left] as [x, y, z above the floor]; tief: how far behind the wall's outer face
  function scheibe(R, f, rand = 0.05, tief = SCHEIBE) {
    const [lauf, k] = WAND[f.wand],
      s = (lauf === 'x') === k > 0 ? -1 : 1, // u runs from left to right as seen from outside
      p = (a, z) => [...vor(R, f.wand, a, -tief), z],
      a0 = s > 0 ? f.a0 + rand : f.a1 - rand,
      a1 = s > 0 ? f.a1 - rand : f.a0 + rand;
    return [p(a0, f.s + rand), p(a1, f.s + rand), p(a1, f.h - rand), p(a0, f.h - rand)];
  }
  // round a glass house: rings from its walls outwards, [ring][place] → { x, y, v }; the corners are round
  function ring(R, w = 3.4, nv = 5, ecke = 4) {
    const hx = R.w / 2,
      hy = R.d / 2,
      P = [];
    for (const [cx, cy, a] of [
      [hx, hy, 0],
      [-hx, hy, 90],
      [-hx, -hy, 180],
      [hx, -hy, 270],
    ])
      for (let i = 0; i <= ecke; i++) {
        const q = ((a + (90 * i) / ecke) * Math.PI) / 180;
        P.push([cx, cy, Math.cos(q), Math.sin(q)]);
      }
    P.push(P[0]);
    return Array.from({ length: nv + 1 }, (_, j) => {
      const v = j / nv;
      return P.map(([x, y, c, s]) => ({ x: x + c * w * v, y: y + s * w * v, v }));
    });
  }
  // the walls of a glass house as panes: over the low wall up to the plate
  const waende = (R, unten = 0.5) =>
    ['v', 'h', 'l', 'r'].map(wand => {
      const b = (wand === 'v' || wand === 'h' ? R.w : R.d) / 2 - 0.09;
      return { wand, a0: -b, a1: b, s: unten, h: R.zh };
    });
  // the door as an opening
  const tuer = (R, h = 2) => (R.tuer ? { wand: 'v', a0: R.tuer.a0, a1: R.tuer.a1, s: 0, h } : null);
  // where the one lamp stands while one looks in from outside, from the point [bx, by] of the building's frame, and how far it reaches: in the middle – in a
  // long room before its windows –, a third of a metre away from the walls one sees. So it lights what is behind the windows and nothing on the outside
  // of those walls (it knows no walls: the edges of the cladding boards shone)
  function lampe(R, bx = 0, by = 0) {
    const lang = R.w >= R.d ? 'x' : 'y',
      kurz = Math.min(R.w, R.d) / 2,
      reicht = kurz + 0.28,
      frei = Math.max(0, Math.max(R.w, R.d) / 2 - kurz),
      r = Math.hypot(bx, by) || 1,
      weg = v => -0.34 * Math.max(-1, Math.min(1, (v / r) * 1.8));
    let s = 0,
      n = 0;
    for (const f of R.fenster) {
      const A = (f.a1 - f.a0) * (f.h - f.s),
        [lauf, k] = WAND[f.wand];
      s += A * (lauf === lang ? (f.a0 + f.a1) / 2 : (k * Math.max(R.w, R.d)) / 2);
      n += A;
    }
    const a = n ? Math.max(-frei, Math.min(frei, s / n)) : 0;
    return {
      x: (lang === 'x' ? a : 0) + weg(bx),
      y: (lang === 'x' ? 0 : a) + weg(by),
      z: Math.min(1.65, R.zh - 0.35),
      reicht,
    };
  }
  return { WAND, vor, weite, fleck, scheibe, ring, waende, tuer, lampe };
})();
globalThis.GBINNENLICHT = GBINNENLICHT;
