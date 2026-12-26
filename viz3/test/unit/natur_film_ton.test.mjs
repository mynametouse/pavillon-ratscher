// natur-film: which sentence belongs to which picture of the walk, and how the rest makes room for it (gg/gg_film_ton_rein.js); the recorded sentences are the real ones
// Run: node --test viz3/test/unit/natur_film_ton.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GGFILMTONREIN as T } from '../../src/gg/gg_film_ton_rein.js';
const L = JSON.parse(readFileSync(new URL('../../extra/natur-film/dist/film/ton/stimme.json', import.meta.url)));
const G = (art, name, ...mehr) => ({ art, name, dinge: [{ name }, ...mehr.map(n => ({ name: n }))] });
const tag = (platz, gold, licht) => [
  { art: 'tor', t: 9.2 },
  { art: 'blume', t: 7, fuer: G('beet', 'Staudenbeet') },
  { art: 'platz', t: 8, gruppe: platz },
  { art: 'heute', t: 3.4 },
  { art: 'oben', t: 7 },
  { art: 'gold', t: 8, gruppe: gold },
  { art: 'licht', t: 10, gruppe: licht },
  { art: 'nacht', t: 9, ende: true },
];
const ids = Z => Z.map(q => q.id);
function ordentlich(film, Z) {
  const ganz = film.reduce((s, q) => s + q.t, 0);
  assert.equal(new Set(ids(Z)).size, Z.length, 'nothing is said twice');
  Z.forEach((q, i) => {
    assert.ok(L[q.id], q.id);
    assert.ok(q.t >= 0 && q.t + q.d <= ganz, `${q.id} is over before the film`);
    if (i) assert.ok(q.t >= Z[i - 1].t + Z[i - 1].d + 0.5, `${Z[i - 1].id} and ${q.id}`);
    // it is said over the picture it belongs to
    const ab = film.slice(0, q.i).reduce((s, k) => s + k.t, 0);
    assert.ok(q.t >= ab && q.t < ab + film[q.i].t);
  });
}
test('a finished garden is called by its name, a draft of one’s own is not', () => {
  const film = tag(G('haus', 'Teehaus'), G('sitz', 'Gartenbank'), G('feuer', 'Feuerstelle'));
  for (const [name, erst] of [
    ['Hängemattengarten', 'n-haengemattengarten'],
    ['Waldgarten', 'n-waldgarten'],
    ['Vorschläge', 'herein'],
    ['', 'herein'],
  ]) {
    const Z = T.regie(film, L, { name });
    ordentlich(film, Z);
    assert.equal(Z[0].id, erst);
    assert.ok(ids(Z).includes('heute') && ids(Z).includes('kann') && ids(Z).includes('feuer'));
    assert.ok(Z.length >= 8, ids(Z).join(' '));
  }
  const film0 = [film[0], film[2], { art: 'oben', t: 8 }, film[6], film[7]],
    Z = T.regie(film0, L, { viel: false });
  assert.deepEqual([Z[0].id, Z.at(-1).id], ['jetzt', 'nacht'], 'the garden of today: nothing is promised');
  assert.ok(!ids(Z).includes('kann') && !ids(Z).includes('sowird'));
});
test('what is said fits what stands there', () => {
  const erst = g => T.platz(g)[0];
  assert.equal(erst(G('liege', 'Hängematte')), 'matte');
  assert.equal(erst(G('liege', 'Sonnenliege')), 'sitzen');
  assert.equal(erst(G('sitz', 'Gartenstuhl', 'Tafel')), 'tisch');
  assert.equal(erst(G('wasser', 'Gartenteich')), 'teich');
  assert.equal(erst(G('wasser', 'Wasserlauf')), 'bach');
  assert.equal(erst(G('bogen', 'Rosenbogen')), 'bogen');
  assert.equal(erst(G('haus', 'Fass-Sauna')), 'sauna');
  assert.equal(erst(G('haus', 'Gewächshaus')), 'glashaus');
  assert.equal(erst(G('haus', 'Lange Halle', 'Leimtisch', 'Portalfräse')), 'werkstatt');
  assert.equal(erst(G('beet', 'Hochbeet mit Gemüse')), 'tomaten');
  assert.deepEqual(T.platz(G('alt', 'Alter Pflug')), [], 'where nothing fits, nothing is said');
  for (const art of ['haus', 'stube', 'dach', 'liege', 'tisch', 'sitz', 'wasser', 'bogen', 'beet', 'wiese', 'tier'])
    for (const id of T.platz(G(art, 'x'))) assert.ok(L[id], id);
});
test('a year: spring, summer, autumn, winter, each in its time', () => {
  const film = [4, 5, 6, 8, 9, 10, 12, 1].map((m, i) => ({
      art: 'jahr',
      tag: [m, 5],
      t: i === 7 ? 7 : 3.7,
      gruppe: G('feuer', 'Feuerstelle'),
      ende: i === 7,
    })),
    Z = T.regie(film, L, { name: 'Waldgarten' });
  ordentlich(film, Z);
  assert.deepEqual(ids(Z), ['jahr', 'fruehling', 'sommer', 'herbst', 'winter', 'schnee']);
  assert.ok(
    T.klaenge(film).some(k => k.id === 'feuer' && k.bis === 32.9) &&
      !T.klaenge(film).some(k => k.id === 'voegel' && k.bis > 22.3)
  );
});
test('birds by day, crickets when it gets dark, the fire where it burns', () => {
  const K = T.klaenge(tag(G('wasser', 'Teich'), G('sitz', 'Bank'), G('feuer', 'Feuerstelle')));
  assert.deepEqual(
    K.map(k => [k.id, k.von, k.bis]),
    [
      ['voegel', 0, 42.6],
      ['bach', 16.2, 24.2],
      ['grillen', 42.6, 61.6],
      ['feuer', 42.6, 52.6],
    ]
  );
});
test('the rest makes room before a sentence and comes back after it', () => {
  const H = T.huelle(
      [
        { t: 1, d: 2 },
        { t: 3.8, d: 1 },
        { t: 12, d: 2 },
      ],
      20
    ),
    bei = t => {
      const i = H.findIndex(p => p[0] >= t),
        [a, b] = [H[Math.max(0, i - 1)], i < 0 ? H.at(-1) : H[i]];
      return b[0] === a[0] ? b[1] : a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0]);
    };
  for (const [t, k] of [
    [0.4, 0],
    [1, 1],
    [3.4, 1],
    [4.8, 1],
    [8, 0],
    [12, 1],
    [13.9, 1],
    [16, 0],
  ])
    assert.equal(i(bei(t)), k, `at ${t} s`);
  for (let j = 1; j < H.length; j++) assert.ok(H[j][0] >= H[j - 1][0]);
  function i(v) {
    return Math.round(v * 100) / 100;
  }
});
