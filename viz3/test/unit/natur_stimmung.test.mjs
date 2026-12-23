// natur-stimmung: what mood a moment of the garden has (render/stimmung_rein.js) – mist and dew when nature has them, the light by the
// sun's height, the planner's seven moods. Run: node --test viz3/test/unit/natur_stimmung.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STIMREIN as R } from '../../src/render/stimmung_rein.js';
import { WXDATA } from '../../src/wetter/wx_data.js';

const L = o =>
  R.lage(
    Object.assign(
      { el: 8, steigt: true, cover: 0, rain: 0, snow: 0, wind: 1, temp: 11, nass: 0, schnee: 0, monat: 9 },
      o
    )
  );

test('ground mist: on clear still mornings, thickest in autumn, burnt off when the sun is up', () => {
  assert.ok(L({ el: 4 }).nebel > 0.9);
  assert.ok(L({ el: 4, monat: 6 }).nebel < L({ el: 4 }).nebel);
  assert.equal(L({ el: 20 }).nebel, 0);
  assert.ok(L({ el: 4, wind: 6 }).nebel < 0.02, 'wind');
  assert.ok(L({ el: 4, cover: 1 }).nebel < 0.02, 'overcast night');
  assert.ok(L({ el: 4, rain: 2 }).nebel < 0.02, 'rain');
  assert.ok(L({ el: 4, steigt: false }).nebel < 0.25, 'evening: a breath');
});
test('dew: there until about nine in June, not at noon, not in frost, not in the wind', () => {
  assert.ok(L({ el: 11, monat: 6 }).tau > 0.95);
  assert.ok(L({ el: 33.9, monat: 6 }).tau < 0.2);
  assert.equal(L({ el: 40 }).tau, 0);
  assert.ok(L({ temp: -4 }).tau < 0.01);
  assert.ok(L({ wind: 7 }).tau < 0.01);
});
test('light: warm and blue-shaded low, neutral high, nothing runs away', () => {
  const a = L({ el: 6, steigt: false }),
    m = L({ el: 60, steigt: false });
  assert.ok(a.sonne[0] > a.sonne[2] * 1.5 && a.schatten[2] > a.schatten[0]);
  assert.ok(Math.abs(m.sonne[0] - m.sonne[2]) < 0.02);
  assert.ok(L({ el: 6, cover: 1 }).tief < 0.2, 'no golden light under a closed deck');
  for (let el = -30; el <= 63; el++)
    for (const cover of [0, 0.5, 1])
      for (const steigt of [true, false]) {
        const q = L({ el, cover, steigt });
        for (const v of [q.satt, q.kontrast, q.heller, q.himmelK]) assert.ok(v > 0.6 && v < 1.5, el + ' ' + v);
        assert.ok(q.sonneK >= 1 && q.sonneK < 1.7 && q.nebel >= 0 && q.nebel <= 1 && q.dunst > 0 && q.dunst < 6e-4);
      }
});
test('the light has no jump from one degree of the sun to the next', () => {
  let p = L({ el: -20 });
  for (let el = -19.5; el <= 63; el += 0.5) {
    const q = L({ el });
    for (const k of ['satt', 'kontrast', 'heller', 'himmelK', 'nebel', 'tau'])
      assert.ok(Math.abs(q[k] - p[k]) < 0.16, k + ' at ' + el);
    p = q;
  }
});
test('after the rain: clear air, a strong sun, only a breath of steam – and none of it while it still falls', () => {
  const nach = L({ el: 16, steigt: false, nass: 1, monat: 6, cover: 0.24 }),
    trocken = L({ el: 16, steigt: false, monat: 6, cover: 0.24 }),
    faellt = L({ el: 16, steigt: false, nass: 1, rain: 2, cover: 1, monat: 6 });
  assert.ok(nach.dunst < trocken.dunst && nach.sonneK > trocken.sonneK && nach.satt > trocken.satt);
  assert.ok(nach.nebel > 0 && nach.nebel < 0.06, String(nach.nebel));
  assert.ok(faellt.frisch < 0.01 && faellt.nebel < 0.01);
});
test('snow: the low sun stays nearly white on it, no mist, no dew', () => {
  const s = L({ el: 12, steigt: true, schnee: 1, temp: -4, monat: 1 }),
    o = L({ el: 12, steigt: true, monat: 1, temp: 4 });
  assert.ok(s.sonne[2] > o.sonne[2] && s.licht[2] > o.licht[2]);
  assert.ok(s.tau === 0 && s.nebel < 0.25);
});
test('the seven moods: each with a day, an hour and a weather that exists', () => {
  assert.deepEqual(
    Object.values(R.MOODS).map(m => m.name),
    ['Morgennebel', 'Sommermittag', 'Nach dem Regen', 'Abendlicht', 'Lampenabend', 'Herbst', 'Schnee']
  );
  for (const [k, m] of Object.entries(R.MOODS)) {
    assert.ok(WXDATA.PRESETS[m.w], k);
    const h = R.uhrzeit(k, 6, 20);
    assert.ok(h > 5 && h < 23, k + ' ' + h);
  }
  assert.ok(R.uhrzeit('lampen', 6, 20) > 20 && R.uhrzeit('abend', 6, 20) < 20);
  assert.equal(R.uhrzeit('gibtsnicht', 6, 20), null);
});
