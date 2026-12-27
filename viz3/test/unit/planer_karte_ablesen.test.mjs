// Bavaria (src/grund/karte/flurstuecke.js, ablesen.js): no parcels to download, but a picture of their lines. A click reads the one that is meant off the picture; two neighbours
// read one after the other become one border. Pure, in node: the picture service is made up here and draws an invented block of parcels
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { FLUR } from '../../src/grund/karte/flurstuecke.js';
import { UMRISS } from '../../src/grund/karte/umriss.js';

const nah = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was || ''} ${a} statt ${b} (± ${tol})`);
const ORT = { lon: 11.58, lat: 48.143 }, // (a park in Munich; the parcels in it are invented)
  RINGE = [
    [[-12, -17], [12, -17], [12, 17], [-12, 17]],
    [[12, -17], [36, -17], [36, 17], [12, 17]],
    [[-12, 17], [160, 17], [160, 90], [-12, 90]],
  ]; // prettier-ignore
const abstand = (p, a, b) => {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t);
};
// the service: black lines, 2 pixels wide, on nothing
function dienst(gefragt, aus) {
  return async (url, b, h) => {
    gefragt.push(url);
    if (aus) throw new Error('HTTP 503');
    const [w, s, o, n] = new URL(url).searchParams.get('BBOX').split(',').map(Number),
      data = new Uint8ClampedArray(b * h * 4),
      U = 2 * Math.PI * 6378137,
      ecke = (mx, my) => GRUNDGEO.meter(ORT, ...GRUNDGEO.kachelGrad(0, mx / U + 0.5, 0.5 - my / U)),
      [x0, y0] = ecke(w, n),
      [x1, y1] = ecke(o, s),
      m = (x1 - x0) / b,
      setz = R => {
        for (let i = 0; i < R.length; i++) {
          const A = R[i],
            B = R[(i + 1) % R.length],
            px = v => [Math.floor((v[0] - x0) / m), Math.floor((y0 - v[1]) / m)],
            [a, c] = [px(A), px(B)];
          for (let y = Math.max(0, Math.min(a[1], c[1]) - 3); y <= Math.min(h - 1, Math.max(a[1], c[1]) + 3); y++)
            for (let x = Math.max(0, Math.min(a[0], c[0]) - 3); x <= Math.min(b - 1, Math.max(a[0], c[0]) + 3); x++) {
              const d = abstand([x0 + (x + 0.5) * m, y0 - ((y + 0.5) * (y0 - y1)) / h], A, B) / m;
              const k = (y * b + x) * 4 + 3;
              data[k] = Math.max(data[k], Math.round(255 * Math.max(0, Math.min(1, 1.5 - d))));
            }
        }
      };
    RINGE.forEach(setz);
    return { data, width: b, height: h };
  };
}
const klick = async (S, x, y) => {
  const p = GRUNDGEO.grad(ORT, x, y);
  await S.hole(p, ['BY']);
  return S.bei(...p);
};
const meter = t => t.aussen.map(p => GRUNDGEO.meter(ORT, ...p));

test('a click reads the parcel off the picture, to some centimetres', async () => {
  const gefragt = [],
    S = FLUR.sammler({ pixel: dienst(gefragt) }),
    b = await klick(S, 3, 5);
  assert.ok(b, 'nothing read');
  assert.equal(b.f.land, 'BY');
  assert.equal(b.f.gelesen, true);
  const R = meter(b.t);
  assert.equal(R.length, 4);
  for (const p of RINGE[0]) assert.ok(Math.min(...R.map(q => Math.hypot(p[0] - q[0], p[1] - q[1]))) < 0.15, String(p));
  nah(Math.abs(UMRISS.flaeche(R)), 816, 6);
  assert.equal(gefragt.length, 1);
  assert.match(
    gefragt[0],
    /^https:\/\/geoservices\.bayern\.de\/od\/wms\/alkis\/v1\/parzellarkarte\?.*FORMAT=image\/png/
  );
  // the same place again: it is known, nobody is asked
  await klick(S, 4, 6);
  assert.equal(gefragt.length, 1);
});

test('a large one: the picture grows until it is all in it', async () => {
  const gefragt = [],
    S = FLUR.sammler({ pixel: dienst(gefragt) }),
    b = await klick(S, 60, 50);
  assert.ok(gefragt.length >= 2);
  nah(Math.abs(UMRISS.flaeche(meter(b.t))), 172 * 73, 120);
});

test('two neighbours read one after the other are one border', async () => {
  const S = FLUR.sammler({ pixel: dienst([]) }),
    a = meter((await klick(S, 3, 5)).t),
    b = meter((await klick(S, 20, 5)).t),
    v = UMRISS.vereinige([a, b], FLUR.toleranz('BY'));
  assert.ok(v && !v.teile.some(Boolean), JSON.stringify(v && v.teile));
  nah(Math.abs(UMRISS.flaeche(v.ring)), 1632, 10);
  assert.ok(v.ring.length <= 6, String(v.ring.length));
});

test('open land and a service that is down: nothing is invented', async () => {
  const S = FLUR.sammler({ pixel: dienst([]) });
  assert.equal(await klick(S, -200, -200), null);
  assert.equal(S.stand('BY').schlecht, 0);
  const T = FLUR.sammler({ pixel: dienst([], true) });
  assert.equal(await klick(T, 3, 5), null);
  assert.equal(T.stand('BY').schlecht, 1);
  assert.equal(T.laedt(), false);
});

test('the packet says where it is from and that it was read off a picture', () => {
  const q = FLUR.quelle('BY');
  assert.match(q.was, /abgelesen/);
  assert.match(q.von, /Bayerische Vermessungsverwaltung/);
  assert.equal(q.lizenz, 'CC BY 4.0');
});
