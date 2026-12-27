// The climate of a place (src/grund/klima/klima.js): hardiness zone, frost, rain, sunshine – from Open-Meteo's thirty years, and from the built-in map without any network.
// The answers of the service are made up here; the truth for the map are public weather stations (docs/planer/klima.md)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KLIMA } from '../../src/grund/klima/klima.js';

const nah = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was || ''} ${a} statt ${b} (± ${tol})`);
const TAG = 864e5;
// thirty made-up years: the last cold night on day L, the first on day F, the coldest of each winter K, 2 mm of rain every day, 16 h of sun in June
// (sued: the same weather half a year later)
function antwort({ L = 100, F = 300, K = -10, heiss = 0, elevation = 200, sued = false } = {}) {
  const d = { time: [], temperature_2m_min: [], temperature_2m_max: [], precipitation_sum: [], sunshine_duration: [] };
  for (let t = Date.UTC(1996, 0, 1); t <= Date.UTC(2025, 11, 31); t += TAG) {
    const a = new Date(t),
      s = a.toISOString().slice(0, 10),
      m = (a.getUTCMonth() + (sued ? 6 : 0)) % 12,
      n =
        Math.round(
          (Date.UTC(2001, m, m === 1 ? Math.min(28, a.getUTCDate()) : a.getUTCDate()) - Date.UTC(2001, 0, 1)) / TAG
        ) + 1;
    d.time.push(s);
    d.temperature_2m_min.push(n === 20 ? K : n === L ? 1 : n === F ? 1.5 : n < L || n > F ? 0 : 12);
    d.temperature_2m_max.push(n > 200 && n <= 200 + heiss ? 31 : 20);
    d.precipitation_sum.push(2);
    d.sunshine_duration.push(m === 5 ? 16 * 3600 : 6 * 3600);
  }
  return { latitude: 50, longitude: 10, elevation, daily: d };
}
const gibt =
  (j, status = 200) =>
  async () =>
    new Response(JSON.stringify(j), { status });

test('the hardiness zone from the mean coldest night', () => {
  for (const [t, z] of [
    [-13.4, '7b'],
    [-12.3, '7b'],
    [-12.1, '8a'],
    [-15.1, '7a'],
    [-17.7, '7a'],
    [-17.9, '6b'],
    [-23.4, '5b'],
    [-6.5, '9a'],
  ])
    assert.equal(KLIMA.zone(t), z, t + ' °C');
  const z = KLIMA.grad('7b');
  nah(z[0], -15, 0.05);
  nah(z[1], -12.2, 0.05);
  assert.equal(KLIMA.grad('x'), null);
});

test('the built-in map knows Germany: within a few degrees and days of the weather stations', () => {
  for (const [name, lat, lon, hoehe, tmin, letzter, erster, regen] of [
    ['Potsdam', 52.38, 13.06, 81, -12.7, 99, 309, 571],
    ['Hamburg-Fuhlsbüttel', 53.63, 9.99, 11, -11.6, 111, 306, 759],
    ['Erfurt', 50.98, 10.96, 316, -14.7, 112, 299, 530],
    ['Hof', 50.31, 11.88, 565, -15.6, 116, 292, 697],
    ['Görlitz', 51.16, 14.95, 238, -15.7, 109, 298, 637],
    ['Trier', 49.75, 6.66, 265, -10.5, 101, 312, 746],
    ['Freiburg', 48.02, 7.84, 236, -11, 99, 310, 886],
    ['List auf Sylt', 55.01, 8.41, 26, -6.5, 77, 334, 694],
  ]) {
    const k = KLIMA.schaetze({ lat, lon, hoehe });
    nah(k.tmin, tmin, 2.6, name + ' tmin');
    nah(KLIMA.tag(k.frostfrei[0]), letzter, 14, name + ' letzter Frost');
    nah(KLIMA.tag(k.frostfrei[1]), erster, 14, name + ' erster Frost');
    const jahr = k.regen.reduce((a, b) => a + b, 0);
    nah(jahr / regen, 1, 0.26, name + ' Regen'); // the map is coarse: Erfurt lies in the rain shadow of two ranges
    assert.equal(k.zone, KLIMA.zone(k.tmin));
    assert.equal(k.regen.length, 12);
    assert.equal(k.sonne.length, 12);
    assert.ok(k.geschaetzt, name);
    assert.ok(KLIMA.tag(k.spaet) > KLIMA.tag(k.frostfrei[0]), 'in one year out of ten it freezes later than usual');
  }
});

test('sunshine in Germany is what the weather service measured', () => {
  const k = KLIMA.schaetze({ lat: 52.38, lon: 13.06, hoehe: 81 }), // Potsdam and Berlin: 1736 h a year, 7.67 h a day in June, 1.33 in December
    t = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  nah(
    k.sonne.reduce((a, s, m) => a + s * t[m], 0),
    1736,
    80
  );
  nah(k.sonne[5], 7.7, 0.5);
  nah(k.sonne[11], 1.3, 0.35);
});

test('higher up it is colder, freezes later in spring and rains more', () => {
  const o = { lat: 50.6, lon: 10.8 },
    a = KLIMA.schaetze({ ...o, hoehe: 300 }),
    b = KLIMA.schaetze({ ...o, hoehe: 800 });
  assert.ok(b.tmin < a.tmin - 0.8);
  assert.ok(KLIMA.tag(b.frostfrei[0]) > KLIMA.tag(a.frostfrei[0]) + 5);
  assert.ok(KLIMA.tag(b.frostfrei[1]) < KLIMA.tag(a.frostfrei[1]) - 3);
  assert.ok(b.regen.reduce((s, v) => s + v, 0) > 1.2 * a.regen.reduce((s, v) => s + v, 0));
});

test('no guess where no station is near', () => {
  assert.equal(KLIMA.schaetze({ lat: 40.4, lon: -3.7, hoehe: 650 }), null, 'Madrid');
  assert.equal(KLIMA.schaetze({ lat: 48.86, lon: 2.35, hoehe: 40 }), null, 'Paris');
  assert.equal(KLIMA.schaetze({}), null);
});

test('one single question to the service, and only for the place to about a kilometre', async () => {
  const urls = [];
  await KLIMA.hole(
    { lat: 50.97634, lon: 11.33487, hoehe: 213.7 },
    { holen: async u => (urls.push(String(u)), new Response(JSON.stringify(antwort()))) }
  );
  assert.equal(urls.length, 1);
  const u = new URL(urls[0]);
  assert.equal(u.hostname, 'archive-api.open-meteo.com');
  assert.equal(u.searchParams.get('latitude'), '50.98');
  assert.equal(u.searchParams.get('longitude'), '11.33');
  assert.equal(u.searchParams.get('elevation'), '214');
  assert.equal(u.searchParams.get('start_date'), '1996-01-01');
  assert.equal(u.searchParams.get('end_date'), '2025-12-31');
});

test('thirty years of days become a climate (abroad: the service alone, set right by what it is off)', async () => {
  const k = await KLIMA.hole(
    { lat: 46.5, lon: 2.5, hoehe: 200 },
    { holen: gibt(antwort({ L: 100, F: 300, K: -10, heiss: 3 })) }
  );
  nah(k.tmin, -11.1, 0.05);
  assert.equal(k.zone, '8a');
  nah(KLIMA.tag(k.frostfrei[0]), 100, 1);
  nah(KLIMA.tag(k.frostfrei[1]), 300, 1);
  nah(KLIMA.tag(k.spaet), 100, 1);
  nah(k.regen[0], 62 / 1.064, 0.6);
  assert.ok(k.sonne[5] > 9 && k.sonne[5] < 10.5, 'the service counts too much sun');
  nah(k.heiss, 7.7, 0.1);
  assert.equal(k.geschaetzt, false);
  assert.equal(k.hinweis, '');
  assert.match(k.quelle, /Open-Meteo/);
  assert.ok(k.quellen.every(q => q.was && q.von && q.lizenz && q.stand && /^https:/.test(q.link)));
});

test('in Germany the service and the weather stations count alike', async () => {
  const o = { lat: 52.38, lon: 13.06, hoehe: 81 },
    s = KLIMA.schaetze(o),
    k = await KLIMA.hole(o, { holen: gibt(antwort({ K: -20 })) });
  assert.ok(k.tmin < s.tmin - 1 && k.tmin > -18.3, `${k.tmin} zwischen Karte (${s.tmin}) und Dienst`);
  assert.deepEqual(k.sonne, s.sonne, 'measured sunshine, not the service’s');
  assert.match(k.quelle, /Open-Meteo/);
  assert.match(k.quelle, /Wetterdienst/);
  assert.equal(k.geschaetzt, false);
});

test('without network, with an error or nonsense: the built-in map, and it says so', async () => {
  const o = { lat: 50.98, lon: 11.33, hoehe: 214 },
    s = KLIMA.schaetze(o);
  for (const holen of [
    async () => {
      throw new TypeError('Failed to fetch');
    },
    gibt({ error: true }, 429),
    gibt({ error: true }, 400),
    gibt({ daily: { time: [] } }),
    async () => new Response('<html>'),
  ]) {
    const k = await KLIMA.hole(o, { holen, versuche: 1 });
    assert.equal(k.tmin, s.tmin);
    assert.ok(k.geschaetzt);
    assert.match(k.hinweis, /geschätzt/);
  }
  assert.equal(await KLIMA.hole({ lat: 40.4, lon: -3.7, hoehe: 600 }, { holen: gibt({}, 500), versuche: 1 }), null);
});

test('giving up is passed on', async () => {
  const ac = new AbortController();
  ac.abort();
  await assert.rejects(
    KLIMA.hole({ lat: 51, lon: 11, hoehe: 200 }, { holen: gibt(antwort()), abbruch: ac.signal }),
    e => e.art === 'abbruch'
  );
});

test('days and dates', () => {
  assert.equal(KLIMA.tag('01-01'), 1);
  assert.equal(KLIMA.tag('04-28'), 118);
  assert.equal(KLIMA.datum(118), '04-28');
  assert.equal(KLIMA.datum(365), '12-31');
  assert.equal(KLIMA.wort('04-28'), '28. April');
});

test('what it means, in plain sentences', () => {
  const S = KLIMA.saetze({
    zone: '7b',
    tmin: -13.4,
    frostfrei: ['04-28', '10-14'],
    spaet: '05-12',
    regen: Array(12).fill(50),
    sonne: Array(12).fill(4),
    heiss: 8,
  });
  assert.ok(
    S.some(s => /7b/.test(s) && /−13/.test(s)),
    S.join('\n')
  );
  assert.ok(
    S.some(s => /28\. April/.test(s) && /14\. Oktober/.test(s)),
    S.join('\n')
  );
  assert.ok(
    S.some(s => /12\. Mai/.test(s)),
    S.join('\n')
  );
  assert.ok(
    S.some(s => /600 (mm|Liter)/.test(s)),
    S.join('\n')
  );
  assert.ok(S.every(s => !/undefined|NaN|\{/.test(s)));
});

test('into the packet: climate and its sources, once', () => {
  const p = { v: 1, ort: { lat: 50.98, lon: 11.33, hoehe: 214 }, quellen: [{ was: 'Häuser', von: 'basemap.de' }] },
    k = KLIMA.schaetze(p.ort),
    a = KLIMA.trageEin(p, k),
    b = KLIMA.trageEin(a, k);
  assert.equal(p.klima, undefined, 'the packet handed in stays as it is');
  assert.equal(b.klima.zone, k.zone);
  assert.deepEqual(b.klima.frostfrei, k.frostfrei);
  assert.equal(b.klima.quellen, undefined);
  assert.equal(b.quellen.filter(q => q.was === 'Klima').length, k.quellen.length);
  assert.equal(b.quellen[0].was, 'Häuser');
});

test('south of the equator it is winter in July', async () => {
  const w = { L: 118, F: 285, K: -9 },
    n = await KLIMA.hole({ lat: 45, lon: -75, hoehe: 100 }, { holen: gibt(antwort(w)) }),
    s = await KLIMA.hole({ lat: -45, lon: 170, hoehe: 100 }, { holen: gibt(antwort({ ...w, sued: true })) });
  assert.deepEqual([s.tmin, s.zone, s.kalt, s.heiss], [n.tmin, n.zone, n.kalt, n.heiss]);
  assert.deepEqual(n.frostfrei.map(d => d.slice(0, 2)), ['04', '10']); // prettier-ignore
  assert.deepEqual(s.frostfrei.map(d => d.slice(0, 2)), ['10', '04']); // prettier-ignore
  assert.deepEqual(s.frostfrei.map(d => d.slice(3)), n.frostfrei.map(d => d.slice(3))); // prettier-ignore
  assert.equal(s.spaet.slice(0, 2), '10');
  assert.ok(Math.abs(KLIMA.frei(s) - KLIMA.frei(n)) <= 3, `${KLIMA.frei(s)} ${KLIMA.frei(n)}`);
  assert.deepEqual(KLIMA.nord(s).frostfrei, n.frostfrei);
  assert.deepEqual([KLIMA.nord(n), KLIMA.sued(n), KLIMA.sued(s)], [n, false, true]);
  assert.equal(Math.max(...n.sonne), n.sonne[5]);
  assert.equal(s.sonne[11], n.sonne[5]);
  assert.match(KLIMA.saetze(s)[1], /Oktober.*April/);
});

test('where it does not freeze nobody speaks of the last frost', async () => {
  for (const sued of [false, true]) {
    const k = await KLIMA.hole(
        { lat: sued ? -33.9 : 28, lon: 151, hoehe: 20 },
        { holen: gibt(antwort({ L: 0, F: 400, K: 7, sued })) }
      ),
      t = KLIMA.saetze(k).join(' ');
    assert.ok(KLIMA.frei(k) >= 360, KLIMA.frei(k));
    assert.match(t, /Hier friert es fast nie/);
    assert.doesNotMatch(t, /letzte Frost|friert es nur noch/);
  }
});
