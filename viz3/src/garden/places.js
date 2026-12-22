// ---- where am I (place label, indoor acoustics) – the garden's names for KERN.place, its buildings for KERN.inside (core/kern.js) ----
import { KERN } from '../core/kern.js';
import { STREAM } from './stream_geo.js';
import { S0 } from './env.js';
import { BLD, inLocal, INSIDE } from './site_base.js';
import { LAGE } from '../core/gartenrahmen.js';
const GARTEN = LAGE.an ? S0.garden.map(p => LAGE.nach(p[0], p[1])) : S0.garden; // lage: the border where it really runs
function inPolyXY(x, y, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i],
      q = poly[j];
    if (a[1] > y !== q[1] > y && x < ((q[0] - a[0]) * (y - a[1])) / (q[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
export const insideSite = (x, y, z) =>
  INSIDE.some(i => z >= i.z0 && z <= i.z1 && inLocal(i.b, x, y, i.hx, i.hy, i.ox, i.oy));
export const sitePlace = (x, y, z) => {
  for (const i of INSIDE) if (z >= i.z0 && z <= i.z1 && inLocal(i.b, x, y, i.hx, i.hy, i.ox, i.oy)) return i.name;
  const cp = BLD.carport;
  if (inLocal(cp, x, y, cp.L / 2, cp.W / 2)) return 'Carport';
  const pd = window.NPC_PAD;
  if (pd && x > pd.x0 - 0.2 && x < pd.x1 + 0.2 && y > pd.y0 - 0.2 && y < pd.y1 + 0.2) return 'Ziegenweide';
  if (window.STREAM) {
    if (STREAM.onBridge(x, y)) return z < -0.4 ? 'Unter der Brücke' : 'Brücke über den Bach';
    const T = STREAM.TERR,
      [tt, oo] = STREAM.loc(x, y);
    if (Math.abs(tt - T.t) < T.ht + 0.75 && Math.abs(oo - T.o) < T.ho + 0.4) return 'Platz am Bach'; // the slab terrace with the bench
    const a = STREAM.across(x, y);
    if (Math.abs(a) < STREAM.WT && STREAM.inDitch(x, y)) {
      const [t] = STREAM.loc(x, y);
      if (a > 0.5 && STREAM.STAIRS.some(s => Math.abs(t - s.t) < STREAM.SW + 0.1)) return 'Treppe zum Bach';
      return Math.abs(a) < STREAM.WW ? 'Im Bach' : 'Am Bach';
    }
  }
  const [p1, p2] = S0.path;
  const dx = p2[0] - p1[0],
    dy = p2[1] - p1[1],
    L = Math.hypot(dx, dy);
  const t = ((x - p1[0]) * dx + (y - p1[1]) * dy) / L;
  const [px, py] = STREAM.pathPt(t); // the field path as painted (it turns with the real track east of the gate)
  if (Math.hypot(x - px, y - py) < 1.8 && t > -5 && t < L + 45) return 'Feldweg';
  if (!inPolyXY(x, y, GARTEN)) return LAGE.zurueck(x, y)[0] < 2 ? 'Nachbargrundstück West' : 'Nachbargrundstück Ost';
  return null;
};
window.insideSite = insideSite;
window.sitePlace = sitePlace;
KERN.provide('inside', insideSite);
// within 50 m of the pavilion the garden names the place (and claims it: 'Garten' rather than the field names of the roads)
KERN.provide(
  'place',
  (x, y, z) => (Math.abs(x) <= 50 && Math.abs(y) <= 55 ? sitePlace(x, y, z) || 'Garten' : undefined),
  50
);
