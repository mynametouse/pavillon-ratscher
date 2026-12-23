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
  // the light on the ground before an opening as a function of the place: hell(u, v) is its picture (garden/details_haus1_licht.js: u across, v outwards,
  // 0 … 1) → { p(x, y), box: [x0, x1, y0, y1] } – garden/details_haus1_licht.js adds them up: where two meet it is brighter, never burnt
  function licht(R, f, hell) {
    const [lauf, k] = WAND[f.wand],
      A = (lauf === 'x' ? R.d : R.w) / 2,
      m = (f.a0 + f.a1) / 2,
      w = weite(f),
      tief = f.s < 0.3, // a door, a window down to the floor: bright right from the wall
      t0 = tief ? 0.01 : T0,
      v0 = tief ? 0.2 : 0,
      e = ((f.a1 - f.a0) / 2) * (tief ? 1.35 : 1.9),
      g = ((f.a1 - f.a0) / 2) * 1.9 + w * 0.42,
      p = (x, y) => {
        const v = (k * (lauf === 'x' ? y : x) - A - t0) / (w - t0);
        if (v <= 0 || v >= 1) return 0;
        const u = 0.5 + ((lauf === 'x' ? x : y) - m) / (2 * (e + (g - e) * v));
        return u <= 0 || u >= 1 ? 0 : hell(u, v0 + (1 - v0) * v);
      },
      q = [k * (A + t0), k * (A + w)].sort((a, b) => a - b);
    return { p, box: lauf === 'x' ? [m - g, m + g, ...q] : [...q, m - g, m + g] };
  }
  // the rectangle all these lights lie in
  const feld = Q =>
    Q.reduce(
      (E, { box: b }) => [Math.min(E[0], b[0]), Math.max(E[1], b[1]), Math.min(E[2], b[2]), Math.max(E[3], b[3])],
      [1e9, -1e9, 1e9, -1e9]
    );
  // the ground of the field E as a net: rows of { x, y, u, v, z }, u and v over E; z: the top of a step or a porch there (stufen: [[x0, x1, y0, y1, z] …],
  // gb_bau.js walks), else null – the lawn. A line of the net lies close on either side of their edges; what lies in the house is left out by whoever draws it
  function netz(R, E, stufen = [], q = 0.9) {
    const S = stufen.filter(
        s => s[2] < -R.d / 2 - 0.05 || s[3] > R.d / 2 + 0.05 || s[0] < -R.w / 2 - 0.05 || s[1] > R.w / 2 + 0.05
      ),
      linien = (a, b, K) => {
        const n = Math.max(1, Math.round((b - a) / q)),
          L = Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
        for (const s of S)
          for (const v of K.map(i => s[i])) for (const d of [-0.006, 0.006]) if (v + d > a && v + d < b) L.push(v + d);
        return L.sort((x, y) => x - y);
      },
      X = linien(E[0], E[1], [0, 1]),
      Y = linien(E[2], E[3], [2, 3]);
    return Y.map(y =>
      X.map(x => {
        let z = null;
        for (const s of S) if (x > s[0] && x < s[1] && y > s[2] && y < s[3]) z = Math.max(z ?? -1, s[4]);
        return { x, y, u: (x - E[0]) / (E[1] - E[0]), v: (y - E[2]) / (E[3] - E[2]), z };
      })
    );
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
  return { WAND, vor, weite, licht, feld, netz, scheibe, ring, waende, tuer, lampe };
})();
globalThis.GBINNENLICHT = GBINNENLICHT;
