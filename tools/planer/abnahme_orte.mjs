// the invented properties of the acceptance (abnahme.py): small to large, level to steep, dry to wet – none of them is anybody's.   node abnahme_orte.mjs            → their names
//                                                                                                                          node abnahme_orte.mjs <name>     → the packet
import { ENTWMUSTER } from '../../viz3/src/grund/entwuerfe/entw_muster.js';
const hoehen = (p, h) => {
  const g = p.gelaende;
  g.z = g.z.map((_, i) => Math.round(100 * h(g.x0 + (i % g.nx) * g.schritt, g.y0 + Math.floor(i / g.nx) * g.schritt)));
  return p;
};
const kreis = (x, y, r, n = 20) =>
  Array.from({ length: n }, (_, i) => [
    +(x + r * Math.cos((i / n) * 2 * Math.PI)).toFixed(2),
    +(y + r * Math.sin((i / n) * 2 * Math.PI)).toFixed(2),
  ]);
const O = Object.fromEntries(Object.entries(ENTWMUSTER.ORTE).map(([k, v]) => [k, () => v.paket()]));
// a hollow behind the house, 0.9 m deep and wet after a cloudburst; clay
O.mulde = () => {
  const p = hoehen(O.hof(), (x, y) => -0.9 * Math.exp(-((x - 4) ** 2 + (y + 16) ** 2) / 90));
  p.id = 'abnahme-mulde';
  p.name = 'Garten mit Senke';
  p.nass = { flaechen: [{ ab: 0.3, umriss: kreis(4, -16, 6), loecher: [] }, { ab: 0.1, umriss: kreis(4, -16, 9), loecher: [] }] };
  return p;
};
// 7,900 m², a hill in the middle of its garden
O.gross = () => {
  const p = O.hof(),
    P = [[-42, 30], [46, 34], [52, -58], [-36, -62]], // prettier-ignore
    x0 = -62,
    y0 = -82,
    nx = 135,
    ny = 137;
  p.id = 'abnahme-gross';
  p.name = 'Großes Grundstück am Hügel';
  p.grenze = P;
  p.gelaende = { x0, y0, schritt: 1, nx, ny, z: Array(nx * ny).fill(0) };
  p.bestand = p.bestand.filter(d => d.typ === 'haus' || d.typ === 'baum');
  return hoehen(p, (x, y) => 5 * Math.exp(-((x - 14) ** 2 + (y + 34) ** 2) / 620) - 0.03 * (y - 10));
};
const n = process.argv[2];
if (!n) console.log(Object.keys(O).join(' '));
else console.log(JSON.stringify(O[n]()));
