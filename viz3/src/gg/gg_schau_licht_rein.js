// ===================== V53: where the lights of a building site stand (GGSLREIN, pure) =====================
// Falko, 27.12.2026, 9:35: „Auch Licht bzw. leuchten im dunkeln und beim bauen am abend wir bisher nicht relevant genutzt.“ Two floodlights on tripods, each at another side, so that one's
// own shadow does not lie on what one screws together. They stand on free ground: not on a stack, in no way, not where somebody waits, not in a bush – and with no house or crown between them
// and the work.
//   GGSLREIN.plaetze(P, H, n, before) → [[x, y] …] in the frame of the plan   P: the site (gg/gg_schau_rein.js plane), H: what hides the view, as boxes in its frame [x0, x1, y0, y1, z0, z1,
//                                                                             round], before: where they stood in the film before this one
//   GGSLREIN.sperre(P, places)     from now on people walk round them
import { GGSCHREIN as R } from './gg_schau_rein.js';
export const GGSLREIN = (() => {
  const { hypot, max, min, abs } = Math;
  const RADIUS = 0.42, // its feet
    FREI = 0.55, // free round its middle
    NAH = 0.9,
    WEIT = 4.6; // metres from what is built
  const RING = [];
  for (let u = -FREI; u <= FREI + 1e-6; u += FREI / 3) for (let v = -FREI; v <= FREI + 1e-6; v += FREI / 3) if (hypot(u, v) <= FREI + 1e-6) RING.push([u, v]); // prettier-ignore
  // does the line from a to b (x, y, z) go through the box
  function trifft(b, p, q) {
    let t0 = 0,
      t1 = 1;
    for (let k = 0; k < 3; k++) {
      const d = q[k] - p[k];
      if (abs(d) < 1e-9) {
        if (p[k] < b[2 * k] || p[k] > b[2 * k + 1]) return false;
        continue;
      }
      const u = (b[2 * k] - p[k]) / d,
        v = (b[2 * k + 1] - p[k]) / d;
      t0 = max(t0, min(u, v));
      t1 = min(t1, max(u, v));
      if (t0 > t1) return false;
    }
    return true;
  }
  function plaetze(P, H = [], n = 2, vorher = []) {
    const { G, bauH: B, heim = [], karren = [] } = P,
      weg = (x, y) => hypot(max(B[0] - x, 0, x - B[1]), max(B[2] - y, 0, y - B[3])),
      leer = (x, y) =>
        RING.every(([u, v]) => {
          const k = R.zelle(G, x + u, y + v);
          return k >= 0 && !G.welt[k] && !G.lager[k];
        }) && [...heim, ...karren].every(h => hypot(h.x - x, h.y - y) > 0.85),
      // in a crown or a bush that hangs lower than its head: nothing but leaves would be bright
      laub = H.filter(b => b[6] && b[4] < 2).map(b => [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[1] - b[0]) / 2 + 0.35]),
      licht = (x, y) => laub.every(b => hypot(b[0] - x, b[1] - y) > b[2]),
      // how much of the work it reaches: its middle and halfway to each corner
      ZIELE = [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [(B[0] + B[1]) / 2 + (u * (B[1] - B[0])) / 4, (B[2] + B[3]) / 2 + (v * (B[3] - B[2])) / 4, 1.1]), // prettier-ignore
      sieht = (x, y) => ZIELE.filter(z => !H.some(b => trifft(b, [x, y, 1.7], z))).length / ZIELE.length,
      // seen from the middle, as if it were square: at a corner a lamp shines on two sides
      um = (x, y) => {
        const u = (x - (B[0] + B[1]) / 2) / max(0.5, B[1] - B[0]),
          v = (y - (B[2] + B[3]) / 2) / max(0.5, B[3] - B[2]),
          l = hypot(u, v) || 1;
        return [u / l, v / l];
      },
      // (two metres off it is close enough to be bright and far enough not to be in the way)
      gut = (x, y, d) => 9 * sieht(x, y) - 0.9 * abs(d - 2.1) + 3 * abs(um(x, y)[0] * um(x, y)[1]),
      // from the other side, so that no shadow is black
      gegen = (p, q) => ((a, b) => 2.5 * (1 - a[0] * b[0] - a[1] * b[1]))(um(p[0], p[1]), um(q[0], q[1])),
      geht = (x, y) => leer(x, y) && licht(x, y);
    const O = vorher.filter(p => weg(p[0], p[1]) > 0.6 && weg(p[0], p[1]) < 6 && geht(p[0], p[1]) && sieht(p[0], p[1]) > 0.5).slice(0, n); // prettier-ignore
    if (O.length >= n) return O;
    const K = [];
    for (let y = B[2] - WEIT; y <= B[3] + WEIT; y += 0.5)
      for (let x = B[0] - WEIT; x <= B[1] + WEIT; x += 0.5) {
        const d = weg(x, y);
        if (d >= NAH && d <= WEIT && geht(x, y)) K.push([x, y, gut(x, y, d)]);
      }
    if (!K.length) return O;
    if (!O.length) {
      if (n < 2) return [K.reduce((a, b) => (b[2] > a[2] ? b : a)).slice(0, 2)];
      let best = null,
        w = -1e9;
      for (let i = 0; i < K.length; i++)
        for (let j = i + 1; j < K.length; j++) {
          const q = gegen(K[i], K[j]) + K[i][2] + K[j][2];
          if (q > w) {
            w = q;
            best = [K[i], K[j]];
          }
        }
      if (!best) return [K[0].slice(0, 2)];
      O.push(...best.map(p => p.slice(0, 2)));
    }
    // … and every further one as far round it from the others as it goes
    while (O.length < n) {
      const wert = p => min(...O.map(o => gegen(o, p))) + p[2],
        p = K.reduce((a, b) => (wert(b) > wert(a) ? b : a));
      if (O.some(o => hypot(o[0] - p[0], o[1] - p[1]) < 2)) break;
      O.push(p.slice(0, 2));
    }
    return O;
  }
  function sperre(P, orte) {
    for (const [x, y] of orte) R.fuer(P.G, x, x, y, y, RADIUS + R.KOERPER, k => (P.G.lager[k] = 1));
  }
  return { RADIUS, plaetze, sperre };
})();
