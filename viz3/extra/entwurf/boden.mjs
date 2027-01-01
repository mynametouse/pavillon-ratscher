// ===================== the heights of an invented plot, as the planner hands them over (used by gelaende.mjs and klein.mjs) =====================
//   mitBoden(site, f) → the site with heights f(x, y) in metres
import { GBFORM } from '../../src/gbau/gb_form.js';

// the heights as the planner hands them over (grund/entwuerfe/entw_lage.js): a grid of centimetres
export function mitBoden(site, f) {
  const K = GBFORM.kasten(site.boundary),
    schritt = Math.max(1, Math.ceil(Math.max(K[1] - K[0], K[3] - K[2]) / 110)),
    [x0, y0] = [Math.floor(K[0]) - 2, Math.floor(K[2]) - 2],
    nx = Math.ceil((K[1] + 2 - x0) / schritt) + 1,
    ny = Math.ceil((K[3] + 2 - y0) / schritt) + 1,
    z = [];
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) z.push(Math.round(100 * f(x0 + i * schritt, y0 + j * schritt)));
  return { ...site, boden: { x0, y0, schritt, nx, ny, z } };
}
