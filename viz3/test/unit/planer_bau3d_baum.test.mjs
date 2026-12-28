// bau3d, trees: which name is which kind of today's planner, what a kind wears on a day of the year, how the trees round about are shared out (src/grund/bau/bau_baum_rein.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
globalThis.window = globalThis.window || globalThis;
const { BAUBAUMREIN: B } = await import('../../src/grund/bau/bau_baum_rein.js');
const { GBBAUMREIN } = await import('../../src/gbau/gb_baumart_rein.js');
const LOOK = GBBAUMREIN.LOOK;

test('names lead to a kind the planner has: German, with endings, botanical, the longest name first', () => {
  for (const [n, a] of Object.entries({
    apfel: 'apple',
    Apfelbaum: 'apple',
    kirsche: 'cherry',
    birke: 'birch',
    walnuss: 'walnuss',
    Walnußbaum: 'walnuss',
    pflaume: 'pflaume',
    birne: 'birne',
    erle: 'alder',
    weide: 'willow', // prettier-ignore
    flieder: 'flieder',
    Hainbuche: 'hainbuche',
    Rotbuche: 'buche',
    'Vogel-Kirsche': 'vogelkirsche',
    Säulenpappel: 'saeulenpappel',
    'Picea abies': 'spruce',
    'Quercus robur': 'eiche', // prettier-ignore
    'Betula pendula': 'birch',
    Föhre: 'kiefer',
    Roßkastanie: 'kastanie',
    Gewöhnliche_Esche: 'esche',
    Eberesche: 'eberesche',
    Felsenbirne: 'schlehe',
    Kirschlorbeer: 'eibe', // prettier-ignore
  }))
    assert.equal(B.art({ typ: 'baum', x: 3, y: 4, krone: 5, hoehe: 7, art: n }), a, n);
  for (const k of Object.keys(B.NAMEN)) assert.ok(LOOK[k], 'no look for ' + k);
});

test('without a name the shape decides, always the same for the same tree, and there is always a look', () => {
  const zahl = {};
  for (let i = 0; i < 400; i++) {
    const d = { typ: 'baum', x: i * 3.7, y: i * -1.9, krone: 3 + (i % 9), hoehe: 4 + (i % 17) },
      a = B.art(d);
    assert.equal(B.art({ ...d }), a);
    assert.ok(LOOK[a], a);
    zahl[a] = (zahl[a] || 0) + 1;
  }
  assert.ok(Object.keys(zahl).length >= 5, JSON.stringify(zahl));
  assert.equal(B.art({ typ: 'strauch', x: 1, y: 1, krone: 2 }), 'busch');
  assert.ok(
    ['spruce', 'kiefer'].includes(B.art({ typ: 'baum', x: 1, y: 1, krone: 4, hoehe: 9, laub: 'needleleaved' }))
  );
});

test('every kind named in the three examples is known by its name', () => {
  const dir = new URL('../../planer/beispiele/', import.meta.url);
  for (const f of readdirSync(dir).filter(f => f.endsWith('.json')))
    for (const d of JSON.parse(readFileSync(new URL(f, dir), 'utf8')).bestand)
      if (['baum', 'strauch'].includes(d.typ)) assert.ok(B.vonName(d.art), f + ' ' + d.art);
});

test('measures: what is given stays, what is missing comes from the kind', () => {
  assert.deepEqual(B.masse({ krone: 6.4, hoehe: 6.8 }, 'apple'), { r: 3.2, h: 6.8 });
  const m = B.masse({ krone: 6 }, 'birch');
  assert.ok(m.r === 3 && m.h > 6 && m.h < 20, JSON.stringify(m));
});

test('the year: bare and without leaves in January, white in blossom, green in June, coloured in October – a spruce always the same', () => {
  const j = (a, t) => B.jahr(LOOK[a], t);
  assert.ok(j('apple', 15).kahl && j('apple', 15).bild === 'laub_reisig');
  assert.ok(j('apple', 126).bild === 'laub_bluete' && j('apple', 126).anteil > 0.9 && !j('apple', 126).kahl);
  assert.ok(j('apple', 172).bild === null && j('apple', 172).anteil === 1);
  assert.ok(j('apple', 255).frucht > 0.9);
  assert.ok(j('flieder', 138).bl > 0.9 && j('flieder', 200).bl === 0);
  assert.ok(j('birch', 295).f[0] > 2 && j('birch', 295).eigen);
  for (const t of [1, 100, 200, 300]) assert.deepEqual(j('spruce', t), j('spruce', 172));
  // blossom is white whatever the green of the kind
  const f = B.faktor(j('cherry', 116), [0.5, 0.9, 0.3]);
  assert.ok(f[0] === f[1] && f[1] === f[2]);
});

// triangles: near, middle, far, the trunk alone, the leaves of the far level
const KOSTEN = {
    apple: [12692, 3472, 1328, 16, 1212],
    tree: [16734, 4778, 1940, 16, 1784],
    linde: [23664, 6688, 2648, 16, 2432],
    birch: [17610, 4258, 1356, 12, 1040],
    spruce: [16000, 4034, 1046, 12, 900],
  },
  kost = a => KOSTEN[a] || KOSTEN.tree,
  viele = n => Array.from({ length: n }, (_, i) => [Math.cos(i * 2.4) * (20 + i * 0.3), Math.sin(i * 2.4) * (20 + i * 0.3), 3 + (i % 7), 4 + (i % 15)]), // prettier-ignore
  teuer = N =>
    N.je.reduce((s, [n, k]) => {
      const K = kost(N.arten[n]),
        st = N.stufe[k];
      return s + (st < 3 ? K[st] : K[3] + K[4] * N.keep);
    }, 0);
test('the trees round about: at most four kinds, the near ones finer, never more triangles than allowed – one or a thousand', () => {
  for (const n of [1, 5, 30, 80, 200, 500, 1000, 3000]) {
    const weit = (x, y) => Math.max(0, Math.hypot(x, y) - 20),
      N = B.nachbarn(viele(n), weit, kost, 140000);
    assert.equal(N.je.length, Math.min(1000, n));
    assert.equal(N.dinge.length, N.je.length);
    assert.ok(N.arten.length >= 1 && N.arten.length <= 4, N.arten.join());
    assert.ok(N.je.every(([k, s]) => N.arten[k] && (s === 0 || s === 1)));
    assert.ok(teuer(N) <= 140000 * 1.001, `${n}: ${teuer(N)}`);
    assert.ok(Math.abs(teuer(N) - N.dreiecke) < 2);
    assert.deepEqual(N.stufe, n <= 30 ? [1, 2] : n === 80 ? [1, 3] : [2, 3], n + ' ' + N.keep);
    // nobody further off is drawn finer than somebody nearer
    const fein = N.dinge.filter((_, i) => N.je[i][1] === 0).map(d => weit(d.x, d.y)),
      grob = N.dinge.filter((_, i) => N.je[i][1] === 1).map(d => weit(d.x, d.y));
    assert.ok(fein.length > 0 && Math.max(...fein) <= Math.min(Infinity, ...grob) + 1e-9);
  }
});
