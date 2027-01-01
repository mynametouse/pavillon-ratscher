// planer/schoenheit 8: the year and the day as two strips to draw along – what lies where on them, what is painted, what is in bloom (gg/gg_jahrtag_rein.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { GGJTREIN as J } from '../../src/gg/gg_jahrtag_rein.js';

test('every day of the year has its number and its name, there and back', () => {
  for (let n = 1; n <= 365; n++) {
    const { m, d } = J.tag(n);
    assert.equal(J.nr(m, d), n);
  }
  assert.deepEqual([J.nr(1, 1), J.nr(5, 1), J.nr(10, 18), J.nr(12, 31)], [1, 121, 291, 365]);
  assert.deepEqual([J.datum(1), J.datum(60), J.datum(291), J.datum(365)], ['1. Januar', '1. März', '18. Oktober', '31. Dezember']); // prettier-ignore
  assert.equal(J.nr(2, 29), 60, 'a leap day is the first of March: the strip has 365');
});

test('the seasons and the times of day cover their strip without a gap, each name once', () => {
  for (const [L, a, b, schritt] of [
    [J.ZEITEN, 1, 365, 1],
    [J.STUNDEN, 0, 1440, 0],
  ]) {
    // prettier-ignore
    assert.equal(L[0][2], a);
    assert.equal(L.at(-1)[3], b);
    for (let i = 1; i < L.length; i++) assert.equal(L[i][2], L[i - 1][3] + schritt);
    const namen = L.map(z => z[1]).filter(Boolean);
    assert.equal(new Set(namen).size, 4);
    assert.equal(namen.length, 4);
  }
  assert.deepEqual([15, 121, 172, 291, 340].map(J.zeit), ['winter', 'fruehling', 'sommer', 'herbst', 'winter']);
  assert.deepEqual([60, 480, 780, 1170, 1350, 1440].map(J.stunde), ['nacht', 'morgen', 'mittag', 'abend', 'nacht', 'nacht']); // prettier-ignore
  assert.deepEqual([J.uhr(0), J.uhr(485), J.uhr(1439.6), J.uhr(1350)], ['0:00', '8:05', '0:00', '22:30']);
});

const zahlen = s => (s.match(/-?\d+(\.\d+)?/g) || []).map(Number);

test('the pictures: twelve trees, none in leaf in winter; the sky follows the sun of its day', () => {
  const s = J.jahr({ w: 346, h: 42 }),
    B = s.split('<g transform="translate(').slice(1);
  assert.equal(B.length, 12);
  const blatt = B.map(b => (b.match(/<circle/g) || []).length);
  assert.deepEqual([blatt[0], blatt[1], blatt[11]], [0, 0, 0]);
  assert.ok(blatt[4] > 60 && blatt[6] > 55 && blatt[10] < blatt[9], blatt.join());
  // a tree stands in the middle of its month, where the handle is on that day
  const x = B.map(b => +b.split(' ')[0]);
  for (const [i, m] of [[0, 1], [4, 5], [11, 12]]) assert.ok(Math.abs(x[i] - J.stelle(J.nr(m, 15), 1, 365, 346, 3.5)) < 1.6, `month ${m}`); // prettier-ignore
  const kurz = J.himmel({ auf: 8.4, unter: 16.6, hoch: h => 17 - (h - 12.5) ** 2 }),
    lang = J.himmel({ auf: 5, unter: 21.5, hoch: h => 62 - (h - 13.2) ** 2 });
  const sterne = q => (q.match(/<circle/g) || []).length;
  assert.ok(sterne(kurz) > 2 * sterne(lang), 'a long night has more stars');
  const bahn = q => {
    const z = zahlen(q.match(/points="([^"]+)"/)[1]);
    return { von: z[0], bis: z.at(-2), oben: Math.min(...z.filter((_, i) => i % 2)) };
  };
  const k = bahn(kurz),
    l = bahn(lang);
  assert.ok(l.von < k.von && l.bis > k.bis && l.oben < k.oben, JSON.stringify([k, l]));
  for (const q of [s, kurz, lang, J.himmel({ auf: null, unter: null, hoch: () => 20 })]) {
    assert.doesNotMatch(q, /NaN|undefined|null/);
    assert.ok(q.length < 40000);
  }
});

test('the handle of the day is the sun on its way, and the moon at night', () => {
  const hoch = [60, 40, 20, 5, 0].map(e => J.sonne(e).y);
  for (let i = 1; i < hoch.length; i++) assert.ok(hoch[i] > hoch[i - 1]);
  assert.ok(hoch[0] >= 8 && hoch.at(-1) < J.HORIZONT);
  assert.equal(J.sonne(-12).nacht, true);
  assert.equal(new Set([40, 10, 3, -12].map(e => J.sonne(e).farbe)).size, 4);
});

test('what is in bloom: the trees first, then what one sees most of; short where there is no room; nothing in an empty garden', () => {
  const z = (name, a, b, schau = 1, mehr = {}) => ({ name, schau, tage: [[a, b, 1]], ...mehr });
  const L = [
    z('Tulpe', 100, 130, 3, { n: 40 }),
    z('Himbeere', 110, 150, 0),
    z('Apfel', 118, 136, 2, { p: { darstellung: { typ: 'obstbaum' } } }),
    z('Kirsche', 108, 125, 2, { quelle: 'heute' }),
    z('Storchschnabel', 120, 200, 1),
    z('Christrose', 340, 45, 2),
  ];
  assert.equal(J.blueht(L, 121).text, 'Blüht: Apfel, Kirsche und 2 weitere');
  assert.equal(J.blueht(L, 121).kurz, 'Blüht: Apfel und 3 weitere');
  assert.equal(J.blueht(L, 110).text, 'Blüht: Kirsche, Tulpe');
  assert.equal(J.blueht(L.slice(0, 4).concat(L[4]), 124).alle.length, 4);
  assert.equal(J.blueht(L, 5).text, 'Blüht: Christrose', 'over the turn of the year');
  assert.equal(J.blueht(L, 250).text, 'Gerade blüht nichts');
  assert.equal(J.blueht([], 121).text, '');
  assert.equal(J.blueht(null, 121).text, '');
  assert.equal(J.blueht([z('Himbeere', 110, 150, 0)], 121).text, '', 'nobody sees it: nothing to say');
});

test('the window: both strips are sliders with a name, every button says where it leads', () => {
  const h = J.html({ stimmungen: [['nebel', 'Nebel', 'früh']], licht: true });
  for (const s of [
    'aria-label="Tag im Jahr"',
    'aria-label="Uhrzeit"',
    'data-zeit="fruehling"',
    'data-stunde="abend"',
    'data-stim="nebel"',
    'data-licht',
    'data-heute',
    'data-zu',
  ])
    // prettier-ignore
    assert.ok(h.includes(s), s);
  assert.equal((h.match(/type="range"/g) || []).length, 2);
  assert.equal((h.match(/data-zeit="winter"/g) || []).length, 1, 'December has a line, but no second button');
  assert.doesNotMatch(J.html(), /gg-jt-stim|data-licht|data-uhr/);
  // (the own garden's clock window, with the weather of its game: one place for time and light)
  assert.match(J.html({ uhr: true }), /<button[^>]* data-uhr [^>]*aria-label="Uhr stellen"/);
});
