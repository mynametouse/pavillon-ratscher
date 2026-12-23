// ===================== natur-sinn: a blossom of the planned trees and shrubs, seen from near (GPBLFORM, pure) =====================
// Until now every blossom was a die with twenty faces, eight centimetres large: white from afar, a stone in the tree when one stands under it. Now it is a small
// bunch: twelve flowers of five petals each on a ball, their faces outwards – seen from every side, sixty triangles, the same material. The flat bunches of
// elder, guelder rose, rowan are the same one pressed flat and larger.
//   GPBLFORM.strauss()        { pos, nor, uv } Float32Arrays, radius about 1
//   GPBLFORM.wie(id, klein)   { s: its radius in metres, f: how flat (1 round), n: how many against the usual number } of a plant
import { GPBLDATEN } from './gp_bluete_daten.js';
export const GPBLFORM = (() => {
  function strauss() {
    // the twelve corners of an icosahedron
    const t = (1 + Math.sqrt(5)) / 2,
      l = Math.hypot(1, t),
      E = [
        [-1, t, 0],
        [1, t, 0],
        [-1, -t, 0],
        [1, -t, 0],
        [0, -1, t],
        [0, 1, t],
        [0, -1, -t],
        [0, 1, -t],
        [t, 0, -1],
        [t, 0, 1],
        [-t, 0, -1],
        [-t, 0, 1],
      ].map(e => e.map(v => v / l)),
      pos = [],
      nor = [],
      uv = [];
    E.forEach((d, i) => {
      // two directions across: u, v with u × v = d
      const h = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0],
        c = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
        n = a => a.map(q => q / Math.hypot(...a)),
        u = n(c(h, d)),
        v = c(d, u),
        gr = 0.5 + 0.09 * ((i * 7) % 5) * 0.5,
        // out: how far from the ball's middle, r: from the flower's own middle (its petals rise a little to their tips)
        p = (a, r, out) => d.map((q, k) => q * out + (u[k] * Math.cos(a) + v[k] * Math.sin(a)) * r);
      for (let k = 0; k < 5; k++) {
        const a = i * 1.3 + (k * Math.PI * 2) / 5,
          w = 0.5;
        for (const [q, s] of [
          [p(a, 0, 0.7), null],
          [p(a - w, gr, 0.86), a - w],
          [p(a + w, gr, 0.86), a + w],
        ]) {
          pos.push(...q);
          nor.push(...n(d.map((e, j) => e + (s == null ? 0 : 0.5 * (u[j] * Math.cos(s) + v[j] * Math.sin(s))))));
          uv.push(0.5, 0.5);
        }
      }
    });
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), uv: new Float32Array(uv) };
  }
  const wie = (id, klein) => {
    const F = (GPBLDATEN.ART[id] || [])[0];
    if (klein) return { s: 0.026, f: 1, n: 1 };
    return F === 'dolde' ? { s: 0.075, f: 0.45, n: 0.6 } : { s: 0.043, f: 1, n: 1 };
  };
  return { strauss, wie };
})();
window.GPBLFORM = GPBLFORM;
