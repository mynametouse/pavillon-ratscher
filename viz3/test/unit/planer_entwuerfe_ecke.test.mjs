// the adviser at an inward corner of the border (the L-shaped plot): a hut whose four corners all stand inside while the neighbour's corner cuts into it is not on the plot,
// and one that only stands near that corner is – 500 huts anywhere round it, against a raster of 5 cm. The free place before its door is judged the same way.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DB, GBIDEEN, GBREGELN, grundstueck, ideenOrt } from './planer_entwuerfe_hilfe.mjs';
const site = ideenOrt(grundstueck('teich')),
  B = GBIDEEN.bau('schuppen', {}),
  f = B.foot;
let s = 7;
const z = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
// how far a rectangle of the hut reaches over the border: the farthest of its points outside, 0 where all are inside
const aussen = (it, q, e = 0) => {
  const r = [q[0] - e, q[1] + e, q[2] - e, q[3] + e];
  let d = 0;
  for (let u = 0; u <= 1; u += 0.02)
    for (let v = 0; v <= 1; v += 0.02) {
      const [p] = GBREGELN.corners(it, [r[0] + (r[1] - r[0]) * u, r[0] + (r[1] - r[0]) * u, r[2] + (r[3] - r[2]) * v, r[2] + (r[3] - r[2]) * v]); // prettier-ignore
      if (!GBREGELN.inP(p, site.boundary)) d = Math.max(d, GBREGELN.polyDist([p, p], site.boundary));
    }
  return d;
};
test('huts round the inward corner: outside is what lies outside', () => {
  const falsch = [];
  let schnitt = 0;
  for (let n = 0; n < 500; n++) {
    const it = { typ: 'schuppen', x: -1 + 6 * (z() - 0.5), y: 0.5 + 6 * (z() - 0.5), az: 360 * z(), o: {} },
      ecken = GBREGELN.corners(it, [-f.hx, f.hx, -f.hy, f.hy]),
      M = GBIDEEN.pruefe({ items: [it], pflanzen: [] }, site, DB, {}),
      raus = aussen(it, [-f.hx, f.hx, -f.hy, f.hy]),
      sagt = M.some(m => m.k === 'grenze-aussen'),
      yd = f.hy + (f.ver || 0),
      zone = [f.door[0], f.door[1], yd, yd + 1.1],
      vorTuer = aussen(it, zone),
      sagtTuer = M.some(m => m.k === 'tuer' && /Grenze/.test(m.text));
    if (raus > 0 && ecken.every(p => GBREGELN.inP(p, site.boundary))) schnitt++;
    // (three centimetres more or less are the raster's)
    if ((raus > 0.03 && !sagt) || (sagt && !aussen(it, [-f.hx, f.hx, -f.hy, f.hy], 0.03))) falsch.push(`Bau ${it.x.toFixed(2)} ${it.y.toFixed(2)} ${it.az.toFixed(0)}°: ${raus.toFixed(2)} m draußen, gemeldet ${sagt}`); // prettier-ignore
    if ((vorTuer > 0.03 && !sagtTuer) || (sagtTuer && !aussen(it, zone, 0.03))) falsch.push(`Tür ${it.x.toFixed(2)} ${it.y.toFixed(2)} ${it.az.toFixed(0)}°: ${vorTuer.toFixed(2)} m draußen, gemeldet ${sagtTuer}`); // prettier-ignore
  }
  assert.ok(schnitt > 5, `the case this is about came up ${schnitt} times`);
  assert.equal(falsch.length, 0, `${falsch.length} wrong:\n` + falsch.slice(0, 12).join('\n'));
});
