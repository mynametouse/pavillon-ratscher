// Writes viz3/src/grund/karte/laender_form.js: the outlines of the 16 German states, coarse (some hundred metres), as short strings.
//   node viz3/extra/planer-karte/laender.mjs <ne_10m_admin_1_states_provinces.geojson>
// Source: Natural Earth 1:10m, admin 1 (public domain), https://github.com/nvkelso/natural-earth-vector/tree/master/geojson
// The planner only asks them which state's service to try first; near a border it asks both (laender.js).
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const EINHEIT = 0.002, // degrees
  TOL = 0.0035, // how far the shortened line may leave the true one, in degrees of latitude
  Z = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const roh = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const KY = 0.63; // a degree of longitude is that much shorter in the middle of Germany
function duenn(L, tol) {
  const halten = new Uint8Array(L.length);
  halten[0] = halten[L.length - 1] = 1;
  const S = [[0, L.length - 1]];
  while (S.length) {
    const [a, b] = S.pop();
    let d = 0,
      k = -1;
    const ax = L[a][0] * KY,
      ay = L[a][1],
      dx = L[b][0] * KY - ax,
      dy = L[b][1] - ay,
      q = dx * dx + dy * dy || 1e-18;
    for (let i = a + 1; i < b; i++) {
      const px = L[i][0] * KY - ax,
        py = L[i][1] - ay,
        t = Math.max(0, Math.min(1, (px * dx + py * dy) / q)),
        e = Math.hypot(px - dx * t, py - dy * t);
      if (e > d) ((d = e), (k = i));
    }
    if (d > tol) {
      halten[k] = 1;
      S.push([a, k], [k, b]);
    }
  }
  return L.filter((_, i) => halten[i]);
}
// a number as five bits a letter, the sixth says that more follows; the sign in the last bit
const wort = n => {
  let v = n < 0 ? -2 * n - 1 : 2 * n,
    s = '';
  do {
    const r = v & 31;
    v >>= 5;
    s += Z[r | (v ? 32 : 0)];
  } while (v);
  return s;
};
const out = {};
let punkte = 0;
for (const f of roh.features) {
  if (f.properties.adm0_a3 !== 'DEU') continue;
  const code = f.properties.iso_3166_2.slice(3),
    teile = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  out[code] = teile
    .map(t => t[0])
    .map(ring => {
      // two halves, so that a closed line can be shortened, too
      const h = Math.floor(ring.length / 2),
        R = [...duenn(ring.slice(0, h + 1), TOL).slice(0, -1), ...duenn(ring.slice(h), TOL)].slice(0, -1);
      if (R.length < 3) return '';
      punkte += R.length;
      let x = 0,
        y = 0;
      return R.map(p => {
        const a = Math.round(p[0] / EINHEIT),
          b = Math.round(p[1] / EINHEIT),
          s = wort(a - x) + wort(b - y);
        x = a;
        y = b;
        return s;
      }).join('');
    })
    .filter(Boolean);
}
const text = `// Written by viz3/extra/planer-karte/laender.mjs – do not edit. The outlines of the German states, coarse, for laender.js.
// Source: Natural Earth 1:10m (public domain). Each string is one ring: differences of longitude and latitude in ${EINHEIT}°, five bits a letter.
export const LAENDER_EINHEIT = ${EINHEIT};
export const LAENDER_FORM = ${JSON.stringify(out, null, 2)};
`;
const ziel = fileURLToPath(new URL('../../src/grund/karte/laender_form.js', import.meta.url));
fs.writeFileSync(ziel, text);
console.log(Object.keys(out).length, 'states,', punkte, 'points,', text.length, 'bytes');
