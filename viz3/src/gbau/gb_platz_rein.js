// ===================== echt-bauen: room for a planned building – the search for a free spot (GBPLATZREIN, pure) =====================
// Where a winter garden is to stand, there stands a table with chairs today. Before one builds, one clears the place: everything in the
// way moves together, as it stands to one another, to the nearest spot where it is in nobody's way.
//   GBPLATZREIN.imWeg(foot, D)             the things of D ([{ key, name, P: polygon }]) under the polygon foot
//   GBPLATZREIN.schub(D, H, bd, o?)        → [dx, dy] | null: the shortest shift that puts all of D clear of the polygons H, inside bd;
//                                          o: { weit: 10 the farthest, luft: 0.25 the gap round them, nach: [x, y] rather to that side }
import { GBREGELN } from './gb_regeln.js';
export const GBPLATZREIN = (() => {
  const { overlap, polyDist, ganzIn } = GBREGELN;
  const imWeg = (foot, D) => D.filter(d => d.P && d.P.length > 2 && overlap(foot, d.P));
  const versetzt = (P, dx, dy) => P.map(p => [p[0] + dx, p[1] + dy]);
  function schub(D, H, bd, o = {}) {
    const weit = o.weit || 10,
      luft = o.luft ?? 0.25,
      box = P => [
        Math.min(...P.map(p => p[0])),
        Math.max(...P.map(p => p[0])),
        Math.min(...P.map(p => p[1])),
        Math.max(...P.map(p => p[1])),
      ],
      HB = H.map(P => [P, box(P)]);
    let best = null,
      wert = Infinity;
    for (let r = 0.25; r <= weit + 1e-9; r += 0.25) {
      if (r - 1 > wert) break;
      const n = Math.max(12, Math.round((2 * Math.PI * r) / 0.4));
      for (let i = 0; i < n; i++) {
        const a = (2 * Math.PI * i) / n,
          dx = Math.cos(a) * r,
          dy = Math.sin(a) * r;
        // a metre more to a side one would rather have it on
        let w = r;
        if (o.nach) {
          const l = Math.hypot(...o.nach) || 1;
          w += 0.5 * (1 - (dx * o.nach[0] + dy * o.nach[1]) / (l * r));
        }
        if (w >= wert) continue;
        const frei = D.every(d => {
          const P = versetzt(d.P, dx, dy),
            b = box(P);
          if (bd && !ganzIn(P, bd)) return false;
          return HB.every(
            ([Q, q]) =>
              b[0] - luft > q[1] ||
              b[1] + luft < q[0] ||
              b[2] - luft > q[3] ||
              b[3] + luft < q[2] ||
              (!overlap(P, Q) && polyDist(P, Q) >= luft)
          );
        });
        if (frei) {
          wert = w;
          best = [Math.round(dx * 100) / 100, Math.round(dy * 100) / 100];
        }
      }
    }
    return best;
  }
  return { imWeg, schub };
})();
