// Writes viz3/src/grund/karte/laender_form.js: the outlines of the 16 German states, coarse (about a hundred metres), as short strings.
//   curl -o lan.json 'https://sgx.geodatenzentrum.de/wfs_vg250?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=vg250:vg250_lan&SRSNAME=EPSG:4326&OUTPUTFORMAT=application/json'
//   node viz3/extra/planer-karte/laender.mjs lan.json           writes the file        … lan.json pruefe      asks LAND.bei all over the country instead and says where it is wrong
// Source: VG250, © BKG, dl-de/by-2-0 (land only: gf 4). Until 28.12.2026 Natural Earth 1:10m: there Neuwerk, most Halligen, Ummanz, Büsingen and other islands were missing.
// The planner only asks them which state's service to try first; near a border it asks both (laender.js).
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LAND } from '../../src/grund/karte/laender.js';
const EINHEIT = 0.001, // degrees
  KLEIN = 0.03, // km²: smaller islands are left out
  TOL = 0.0014, // how far the shortened line may leave the true one, in degrees of latitude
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
// km²
const flaeche = R =>
  Math.abs(R.reduce((a, p, i) => a + R.at(i - 1)[0] * p[1] - p[0] * R.at(i - 1)[1], 0) / 2) * KY * 111.2 ** 2;
const drin = (R, x, y) => R.reduce((c, p, i) => (p[1] > y !== R.at(i - 1)[1] > y && x < ((R.at(i - 1)[0] - p[0]) * (y - p[1])) / (R.at(i - 1)[1] - p[1]) + p[0] ? !c : c), false); // prettier-ignore
// points all over every piece of land: which state does LAND.bei name, the way the border asks it (0.8 km, the first two)?
function pruefe() {
  let alle = 0;
  const zahl = { 'kein Land': 0, 'falsches Land': 0 };
  for (const f of roh.features) {
    if (f.properties.gf !== 4) continue;
    const code = LAND.vonName(f.properties.gen);
    for (const t of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) {
      const km2 = flaeche(t[0]);
      if (km2 <= KLEIN) continue;
      const X = t[0].map(p => p[0]),
        Y = t[0].map(p => p[1]),
        [w, o, s, n] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)],
        d = Math.max(0.0015, Math.sqrt(((o - w) * (n - s)) / (km2 > 500 ? 8000 : 80))),
        F = { 'kein Land': [], 'falsches Land': [] };
      for (let x = w + d / 2; x < o; x += d)
        for (let y = s + d / 3; y < n; y += d * KY) {
          if (!drin(t[0], x, y) || t.slice(1).some(r => drin(r, x, y))) continue;
          const L = LAND.bei(x, y, 0.8).slice(0, 2);
          alle++;
          if (!L.includes(code)) F[L.length ? 'falsches Land' : 'kein Land'].push([y.toFixed(4), x.toFixed(4)].join());
        }
      for (const k in F) {
        zahl[k] += F[k].length;
        if (F[k].length) console.log(code, `${km2.toFixed(2)} km²`, k, F[k].length, 'mal, zum Beispiel', F[k][0]);
      }
    }
  }
  console.log(alle, 'Punkte,', JSON.stringify(zahl));
}
if (process.argv[3] === 'pruefe') (pruefe(), process.exit());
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
  if (f.properties.gf !== 4) continue;
  const code = LAND.vonName(f.properties.gen),
    teile = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  out[code] = teile
    .map(t => t[0])
    .filter(r => flaeche(r) > KLEIN)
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
// Source: VG250, © BKG, dl-de/by-2-0, simplified. Each string is one ring: differences of longitude and latitude in ${EINHEIT}°, five bits a letter.
export const LAENDER_EINHEIT = ${EINHEIT};
export const LAENDER_FORM = ${JSON.stringify(out, null, 2)};
`;
const ziel = fileURLToPath(new URL('../../src/grund/karte/laender_form.js', import.meta.url));
fs.writeFileSync(ziel, text);
console.log(Object.keys(out).length, 'states,', punkte, 'points,', text.length, 'bytes');
