// natur-film 3 (V48): which pictures the film of one's own workshop has (gg/gg_rundgang_werk_rein.js); the steps are those of the real board film
// Run: node --test viz3/test/unit/natur_film_werk.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GGRUNDWERKREIN as R } from '../../src/gg/gg_rundgang_werk_rein.js';
const TON = JSON.parse(readFileSync(new URL('../../extra/natur-film/dist/film/ton/stimme.json', import.meta.url)));
const HEUTE =
    'ueberblick teilen leim-1 leim-2 auflegen pressen trocknen loesen heben spannen scheibe-1 scheibe-2 stapel trommel-o trommel-u saeumen fase rille schweizer g120 wasser k150 oelen fertig packen:zu packen:weg'.split(
      ' '
    ),
  SCHNELL =
    'teilen leim-1 auflegen pressen trocknen loesen hobeln heben spannen scheibe-1 klotz stapel trommel-o trommel-u fase rille schweizer g120 k150 leisten:rolle leisten:pinsel packen:zu'.split(
      ' '
    ),
  HALB =
    'leimgeraet:walze leimgeraet:pressen hubtisch:kippen scheibe-1 stapel nachschleifen:bahnen feingang:bahnen oelregal:rolle packen:zu'.split(
      ' '
    ),
  lang = L => L.reduce((s, q) => s + q.t, 0);
test('today: the way as they work now, what is said fits the clamps, the table saw, the hand', () => {
  const L = R.wahl(HEUTE, { leimen: 'zwingen', 'planen-o': 'trommel' });
  assert.deepEqual(
    L.map(q => q.id),
    ['leim-1', 'pressen', 'heben', 'scheibe-1', 'trommel-o', 'rille', 'g120', 'oelen', 'fertig']
  );
  const s = L.flatMap(q => q.saetze.map(k => k[0]));
  assert.ok(s.includes('w-balken') && s.includes('w-trommel') && s.includes('w-heben'));
  assert.equal(new Set(s).size, s.length, 'nothing is said twice');
  // with the yard, the look from above and the evening about a minute
  assert.ok(lang(L) + 20 > 55 && lang(L) + 20 < 72, String(lang(L)));
});
test('the quicker way: another press, no table saw – those sentences are left out', () => {
  const L = R.wahl(SCHNELL, { leimen: 'rahmen' }),
    s = L.flatMap(q => q.saetze.map(k => k[0]));
  assert.ok(!s.includes('w-balken') && !s.includes('w-trommel') && s.includes('w-reihe'));
  assert.ok(L.some(q => q.id === 'leisten:rolle') && !L.some(q => q.id === 'oelen'));
});
test('with the router: it has a picture of its own, no drum, no groove by hand; without one there is none', () => {
  const L = R.wahl(HALB, { 'planen-o': 'cnc' }, { fraese: true });
  assert.deepEqual(
    L.map(q => q.id),
    [
      'leimgeraet:walze',
      'leimgeraet:pressen',
      'hubtisch:kippen',
      'scheibe-1',
      'fraese',
      'feingang:bahnen',
      'oelregal:rolle',
      'packen:zu',
    ]
  );
  assert.ok(!R.wahl(HALB, {}, {}).some(q => q.id === 'fraese'));
  assert.deepEqual(R.wahl([], {}), [], 'where nothing plays there is no picture');
  // every sentence has been recorded, and is over with its picture
  for (const [name, ...Q] of R.ORTE)
    for (const [id, , t, , saetze] of Q)
      saetze.reduce((frei, [k, ab]) => {
        assert.ok(TON[k], `${name}: ${k}`);
        const a = Math.max(ab, frei);
        assert.ok(a + TON[k][1] < t - 0.3, `${id}: ${k}`);
        return a + TON[k][1] + 0.5;
      }, 0);
});
test('V50: the routing place worked by hand has its own two pictures, the bridge and the frame', () => {
  const PLATZ =
    'leim-1 auflegen pressen heben spannen scheibe-1 stapel handfraes:richten handfraes:legen handfraes:brechen handfraes:planen handfraes:rahmen handfraes:rille handfraes:weiter fein-o fein-u g120 wasser k240 leisten:rolle packen:zu'.split(
      ' '
    );
  assert.deepEqual(
    R.wahl(PLATZ, { leimen: 'rahmen' }).map(q => q.id),
    ['leim-1', 'pressen', 'heben', 'scheibe-1', 'handfraes:planen', 'handfraes:rille', 'g120', 'leisten:rolle', 'packen:zu'] // prettier-ignore
  );
  // (without the bridge the drum planes)
  const klein = PLATZ.filter(q => !/brechen|planen/.test(q)).concat('trommel-o', 'trommel-u');
  assert.deepEqual(R.wahl(klein, { leimen: 'rahmen' }).slice(4, 6).map(q => q.name), ['Planschleifen', 'Saftrille']); // prettier-ignore
});
test('the cameras round the hall: outside its walls, above the ground, calm', () => {
  const G = { m: [-4, -34], weit: 13, az: 14 };
  for (const art of ['hof', 'oben', 'ende']) {
    const f = R.kamera(art, G);
    let vor = null;
    for (let i = 0; i <= 60; i++) {
      const c = f(i / 60),
        d = Math.hypot(c.p[0] + 4, c.p[1] + 34);
      assert.ok(c.p[2] > 1.7 && c.p[2] < 16 && c.fov > 40 && c.fov < 60);
      if (art !== 'oben') assert.ok(d > 11, `${art} ${d}`);
      // (seven seconds a picture: never faster than two metres a second)
      if (vor) assert.ok(Math.hypot(c.p[0] - vor[0], c.p[1] - vor[1], c.p[2] - vor[2]) < 0.25, art);
      vor = c.p;
    }
  }
});
