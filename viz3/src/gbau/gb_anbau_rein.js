// ===================== garten-anbau (V20x): the wall a lean-to leans on – the geometry (GBANBAUREIN, pure) =====================
// wand(w, d, x, y, hosts, reich?): among the footprints of the buildings that stand (hosts: [{ key, name, P: polygon }]) the wall a
// lean-to w wide (along the wall) and d deep takes hold of when its middle is at (x, y) → where it stands then: its back flush on the
// wall's line, its y axis square to the wall and away from it, slid along the wall so that it stays within it where it fits (in the
// wall's middle where it is wider) – { x, y, az, key, name, a, b, n } with the wall's ends a, b and its outward normal n – or null when
// no wall is within reach (reich: how far its back may be from the wall, default 0.9 m).
// echt-bauen passung: a host may bring its real walls (W: [{ a, b, n }], gbau/gb_passung.js) – then those count, its outline P only tells
// what lies inside.
import { GBREGELN } from './gb_regeln.js';
export const GBANBAUREIN = (() => {
  const REICH = 0.9,
    r2 = v => Math.round(v * 100) / 100,
    norm = a => ((a % 360) + 360) % 360;
  function wand(w, d, x, y, hosts, reich = REICH) {
    let best = null;
    for (const h of hosts || []) {
      const P = h.P,
        np = P ? P.length : 0,
        K = h.W ? h.W.map(w => [w.a, w.b, w.n]) : np > 2 ? P.map((p, j) => [p, P[(j + 1) % np]]) : [],
        cx = np ? P.reduce((s, p) => s + p[0], 0) / np : 0,
        cy = np ? P.reduce((s, p) => s + p[1], 0) / np : 0;
      for (const [a, b, n0] of K) {
        const ex = b[0] - a[0],
          ey = b[1] - a[1],
          le = Math.hypot(ex, ey);
        if (le < 0.8) continue;
        const e = [ex / le, ey / le];
        // the wall's outward side: away from the footprint's middle
        let n = n0 || [e[1], -e[0]];
        if (!n0 && (a[0] + ex / 2 - cx) * n[0] + (a[1] + ey / 2 - cy) * n[1] < 0) n = [-n[0], -n[1]];
        const t = (x - a[0]) * e[0] + (y - a[1]) * e[1],
          ab = (x - a[0]) * n[0] + (y - a[1]) * n[1] - d / 2; // its back's distance from the wall (negative: in the house)
        // (set down across the wall or a little inside the house: it goes outside that wall)
        if (ab > reich || ab < -(d / 2 + 0.8)) continue;
        if (t < -w * 0.25 || t > le + w * 0.25) continue;
        // along the wall: within it where it fits, in its middle where it is wider than the wall
        const tt = w <= le ? Math.max(w / 2, Math.min(le - w / 2, t)) : le / 2,
          px = a[0] + e[0] * tt + (n[0] * d) / 2,
          py = a[1] + e[1] * tt + (n[1] * d) / 2,
          cost = Math.abs(ab) + Math.abs(tt - t) * 0.5;
        // (a wall between two parts of the same building is none: the lean-to's middle would stand in the other part)
        if ((hosts || []).some(q => q.P && q.P.length > 2 && GBREGELN.inP([px, py], q.P))) continue;
        if (!best || cost < best.cost)
          best = {
            cost,
            x: r2(px),
            y: r2(py),
            // the lean-to's y axis (achsen: v = [−cos az, sin az]) looks away from the wall
            az: r2(norm((Math.atan2(n[1], -n[0]) * 180) / Math.PI)),
            key: h.key,
            name: h.name,
            a,
            b,
            n,
          };
      }
    }
    if (best) delete best.cost;
    return best;
  }
  return { REICH, wand };
})();
