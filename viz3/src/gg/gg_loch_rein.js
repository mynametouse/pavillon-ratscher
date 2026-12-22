// ===================== echt-bauen: a hole in the ground as one sees it (GGLOCHREIN, pure) =====================
// The ground of the garden is one closed surface: nobody can cut a hole into it for an afternoon's digging. What one sees of a hole is
// only what lies behind its opening – so the inside (its walls, its bottom, the concrete rising in it) is thrown back along the lines of
// sight onto the plane of the opening and lies there as a flat picture. From where the camera stands it looks exactly like a hole that
// deep; people, spades and boards in front of it hide it as they hide the ground.
//   GGLOCHREIN.sicht(L, c)   → [{ p: [[x, y, t], …], stoff, wand }] the visible pieces, clipped to the opening, counter-clockwise from above;
//                              t: how deep under the edge the point really lies (for its shade); wand: 0 … 3 a wall, 4 the bottom
//   L: { x0, x1, y0, y1, z: the ground's height there, tief: the hole's depth, voll: the height of what is filled in, stoff: 'beton' |
//        'schotter' | null }; c: the camera in the same frame [x, y, z]
export const GGLOCHREIN = (() => {
  const HUMUS = 0.24; // the dark topsoil; loam below it
  // Sutherland–Hodgman against the opening; the third value goes along (h / (h + depth): only that is straight in the picture)
  function klipp(P, L) {
    for (const [i, s, g] of [
      [0, 1, L.x0],
      [0, -1, -L.x1],
      [1, 1, L.y0],
      [1, -1, -L.y1],
    ]) {
      const out = [];
      for (let k = 0; k < P.length; k++) {
        const a = P[k],
          b = P[(k + 1) % P.length],
          da = s * a[i] - g,
          db = s * b[i] - g;
        if (da >= 0) out.push(a);
        if (da >= 0 !== db >= 0) {
          const u = da / (da - db);
          out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]);
        }
      }
      P = out;
      if (P.length < 3) return [];
    }
    return P;
  }
  const flaeche = P =>
    P.reduce((s, a, i) => s + a[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * a[1], 0) / 2;
  function sicht(L, c) {
    const h = c[2] - L.z,
      sohle = Math.max(0, L.tief - (L.voll || 0)),
      out = [];
    // from the ground's own height or below there is nothing to look into
    if (h < 0.02 || !(L.x1 > L.x0) || !(L.y1 > L.y0) || !(L.tief > 0)) return out;
    const wurf = (x, y, t) => {
        const k = h / (h + t);
        return [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k, k];
      },
      dazu = (Q, stoff, wand) => {
        let P = klipp(Q, L);
        if (P.length < 3) return;
        const a = flaeche(P);
        if (Math.abs(a) < 1e-7) return;
        if (a < 0) P = P.slice().reverse();
        out.push({ p: P.map(q => [q[0], q[1], h / q[2] - h]), stoff, wand });
      };
    const { x0, x1, y0, y1 } = L,
      schicht = [0, HUMUS, Math.max(HUMUS, 0.55), sohle]
        .filter((t, i, S) => t <= sohle && S.indexOf(t) === i)
        .sort((a, b) => a - b);
    if (schicht[schicht.length - 1] < sohle) schicht.push(sohle);
    const waende = [
      [c[0] > x0, [x0, y0], [x0, y1]],
      [c[0] < x1, [x1, y0], [x1, y1]],
      [c[1] > y0, [x0, y0], [x1, y0]],
      [c[1] < y1, [x0, y1], [x1, y1]],
    ];
    waende.forEach(([zu, a, b], w) => {
      if (!zu) return;
      for (let i = 0; i + 1 < schicht.length; i++) {
        const [t0, t1] = [schicht[i], schicht[i + 1]];
        if (t1 - t0 < 1e-4) continue;
        dazu([wurf(...a, t0), wurf(...b, t0), wurf(...b, t1), wurf(...a, t1)], t0 < HUMUS - 1e-6 ? 'humus' : 'lehm', w);
      }
    });
    dazu(
      [wurf(x0, y0, sohle), wurf(x1, y0, sohle), wurf(x1, y1, sohle), wurf(x0, y1, sohle)],
      L.voll > 0 && L.stoff ? L.stoff : sohle < HUMUS ? 'humus' : 'lehm',
      4
    );
    return out;
  }
  return { sicht, HUMUS };
})();
