// planer: the small plan of a garden for its card (src/grund/ablage/ablage_riss.js): pure text (SVG), true to scale, north up, nothing of the packet's words in it
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GRUND } from '../../src/grund/grund_schema.js';
import { RISS } from '../../src/grund/ablage/ablage_riss.js';

const bsp = n =>
    GRUND.lies(fs.readFileSync(new URL(`../../planer/beispiele/${n}.json`, import.meta.url), 'utf8')).paket,
  viereck = (x, y, w, d) => [
    [x, y],
    [x + w, y],
    [x + w, y + d],
    [x, y + d],
  ],
  leer = (o = {}) => ({ ...GRUND.leer({ ort: { lat: 52, lon: 13 }, grenze: viereck(0, 0, 40, 20) }), ...o }),
  // the points of the path with a class
  punkte = (svg, art) => {
    const m = svg.match(new RegExp(`<path data-t="${art}"[^>]* d="([^"]*)"`));
    return m ? [...m[1].matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)].map(q => [+q[1], +q[2]]) : null;
  };

test('the three examples: a drawing of the asked size, the whole border inside it, nothing broken', () => {
  for (const n of ['eben', 'hang', 'l-form']) {
    const p = bsp(n),
      s = RISS.svg(p, { b: 300, h: 200 });
    assert.match(s, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 300 200"/);
    assert.ok(!/NaN|undefined|Infinity/.test(s), n);
    const G = punkte(s, 'grenze');
    assert.equal(G.length, p.grenze.length);
    assert.ok(
      G.every(([x, y]) => x >= 8 && x <= 292 && y >= 8 && y <= 192),
      JSON.stringify(G)
    );
    assert.ok(s.length < 9000, `${n}: ${s.length} letters`);
  }
});

test('true to scale, north is up', () => {
  const s = RISS.svg(leer(), { b: 300, h: 200 }),
    [a, b, c] = punkte(s, 'grenze'); // south west, south east, north east
  assert.ok(b[0] > a[0] && Math.abs(b[1] - a[1]) < 0.11, 'east is right');
  assert.ok(c[1] < b[1] && Math.abs(c[0] - b[0]) < 0.11, 'north is up');
  assert.ok(Math.abs((b[0] - a[0]) / (b[1] - c[1]) - 2) < 0.02, '40 × 20 m stay two to one');
});

test('houses, trees, hedges, ways and water are in it, the surroundings pale, far away things left out', () => {
  const s = RISS.svg(
    leer({
      bestand: [
        { id: 'a', typ: 'haus', grundriss: viereck(4, 4, 8, 6), dach: 'sattel', az: 90, traufe: 3, first: 6 },
        { id: 'b', typ: 'baum', x: 30, y: 10, krone: 6 },
        { id: 'c', typ: 'hecke', linie: [[0, 19], [40, 19]], breite: 1 }, // prettier-ignore
        { id: 'd', typ: 'weg', umriss: viereck(15, 0, 2, 20) },
        { id: 'e', typ: 'wasser', linie: [[20, 0], [22, 20]], breite: 1.5 }, // prettier-ignore
      ],
      umgebung: {
        radius: 100,
        haeuser: [
          { typ: 'haus', grundriss: viereck(-9, 2, 8, 8) },
          { typ: 'haus', grundriss: viereck(400, 2, 8, 8) },
        ],
        baeume: [[43, 10, 4, 6]],
      },
    }),
    { b: 300, h: 200 }
  );
  for (const art of ['haus', 'baum', 'hecke', 'weg', 'wasser', 'nachbar', 'nachbarbaum'])
    assert.match(s, new RegExp(`data-t="${art}"`), art);
  assert.equal(punkte(s, 'nachbar').length, 4, 'the house 400 m away costs nothing');
});

test('a scale one can read: a round number of metres, as long as it says', () => {
  for (const [w, d] of [
    [8, 6],
    [40, 20],
    [260, 90],
    [900, 700],
  ]) {
    const s = RISS.svg(leer({ grenze: viereck(0, 0, w, d) }), { b: 300, h: 200 }),
      [, m] = s.match(/<text[^>]*>(\d+) m<\/text>/),
      B = punkte(s, 'massstab'),
      G = punkte(s, 'grenze'),
      jeMeter = (G[1][0] - G[0][0]) / w;
    assert.ok([1, 2, 5, 10, 20, 50, 100, 200, 500].includes(+m), m);
    const lang = Math.max(...B.map(q => q[0])) - Math.min(...B.map(q => q[0]));
    assert.ok(Math.abs(lang / jeMeter - m) < 0.03 * m + 0.2, `${lang} px für ${m} m`);
    assert.ok(lang > 18 && lang < 110, lang + ' px');
  }
});

test('words of a stranger never get into it', () => {
  const p = leer({
    name: '<script>alert(1)</script>"',
    bestand: [{ id: '"><x', typ: 'baum', x: 3, y: 3, krone: 3, art: '"><script>' }],
  });
  assert.ok(!/script|alert|<x/.test(RISS.svg(p)));
});

test('a whole neighbourhood stays small enough to be kept with every garden', () => {
  const haeuser = [];
  for (let i = 0; i < 160; i++)
    haeuser.push({ typ: 'haus', grundriss: viereck(-60 + (i % 16) * 9, -40 + Math.floor(i / 16) * 9, 7, 6) });
  const s = RISS.svg(leer({ umgebung: { radius: 120, haeuser } }));
  assert.ok(s.length < 12000, s.length + ' letters');
});

// what the 3D garden leaves for the card (riss_plan.js): flat outlines and crowns, numbers only
const geplant = L =>
  leer({ entwurf: { v: 1, stand: 1, lager: { 'riss-v1': typeof L === 'string' ? L : JSON.stringify({ v: 1, L }) } } });

test('what is planned is in the drawing too: beds, paths, water, houses, crowns, each where it was put', () => {
  const s = RISS.svg(
      geplant([
        ['beet', 2, 2, 8, 2, 8, 6, 2, 6],
        ['weg', 10, 0, 12, 0, 12, 20, 10, 20],
        ['wasser', 20, 5, 26, 5, 26, 9],
        ['haus', 30, 12, 34, 12, 34, 16, 30, 16],
        ['baum', 36, 5, 4],
      ]),
      { b: 300, h: 200 }
    ),
    G = punkte(s, 'grenze'),
    m = (G[1][0] - G[0][0]) / 40; // pixels per metre
  for (const t of ['beet', 'weg', 'wasser', 'haus', 'baum']) assert.ok(punkte(s, 'neu-' + t), t);
  const w = punkte(s, 'neu-weg');
  assert.ok(
    Math.abs(w[0][0] - (G[0][0] + 10 * m)) < 0.11 && Math.abs(w[0][1] - G[0][1]) < 0.11,
    'ten metres from the western border'
  );
  assert.ok(!/NaN|undefined|Infinity/.test(s));
  assert.ok(
    s.indexOf('neu-beet') > s.indexOf('data-t="garten"') && s.indexOf('neu-baum') > s.indexOf('neu-haus'),
    'crowns over roofs over beds'
  );
  assert.equal(
    RISS.svg(geplant([]), { b: 300, h: 200 }),
    RISS.svg(leer(), { b: 300, h: 200 }),
    'nothing planned: as before'
  );
});

test('a garden out of a link has no drawing of its plan yet: it is drawn from the plan itself, until the 3D garden has left one', () => {
  const lager = {
      'gbau-v1': JSON.stringify({ v: 1, items: [{ id: 1, typ: 'gartenbank', x: 5, y: 5, az: 0, o: {} }] }),
    },
    mit = l => RISS.svg(leer({ entwurf: { v: 1, stand: 1, lager: l } }), { b: 300, h: 200 });
  assert.ok(punkte(mit(lager), 'neu-ding'), 'the bench');
  const danach = mit({ ...lager, 'riss-v1': '{"v":1,"L":[["baum",9,9,4]]}' });
  assert.ok(!/neu-ding/.test(danach) && punkte(danach, 'neu-baum'), 'what the 3D garden has drawn counts');
});

test('a plan out of a link from a stranger: what is no number, no known kind or far too much stays out', () => {
  const ohne = RISS.svg(leer(), { b: 300, h: 200 });
  for (const t of ['', 'x', '{}', '[1]', 'null', '{"v":1,"L":7}', '{"v":2,"L":[["beet",1,1,2,1,2,2]]}'])
    assert.equal(RISS.svg(geplant(t), { b: 300, h: 200 }), ohne, t);
  const s = RISS.svg(
    geplant([
      ['beet', '<script>', 1, 2, 3, 4, 5],
      ['"><script>', 1, 1, 2, 1, 2, 2],
      ['constructor', 1, 1, 2, 1, 2, 2],
      ['baum', 1, 2, '3'],
      ['baum', 1, 2],
      ['beet', 1, 1, 2, 1],
      ['beet', 1, 1, 2, 1, null, 2],
      ['beet', 1, 1, 2e9, 1, 2, 2],
      'beet',
      null,
      { 0: 'beet' },
    ]),
    { b: 300, h: 200 }
  );
  assert.equal(s, ohne);
  const viel = RISS.svg(
    geplant(Array.from({ length: 50000 }, (_, i) => ['beet', i % 40, 1, (i % 40) + 1, 1, i % 40, 2])),
    { b: 300, h: 200 }
  );
  assert.ok(viel.length < 120000, String(viel.length));
});

test('a piece of the ground for the cards of the 3D garden: these metres and no others, without border and bar', () => {
  const haus = { id: 'a', typ: 'haus', grundriss: viereck(4, 4, 8, 6), dach: 'flach', traufe: 3 },
    s = RISS.svg(leer({ bestand: [haus] }), { b: 1000, h: 1000, stueck: [-10, 40, -20, 30] }); // 50 × 50 m, twenty a metre
  assert.deepEqual(punkte(s, 'haus'), [[280, 520], [440, 520], [440, 400], [280, 400]]); // prettier-ignore
  assert.ok(!/data-t="(grenze|punkt|massstab)"|<text/.test(s) && s.endsWith('</svg>'));
});

test('beyond what is known round the garden the picture fades out, and only there', () => {
  const p = leer({ umgebung: { radius: 36, wasser: [{ typ: 'wasser', umriss: viereck(20, -46, 26, 92) }] } }),
    zahl = o => (RISS.svg(p, o).match(/data-t="saum"/g) || []).length,
    s = RISS.svg(p, { b: 2400, h: 480 });
  assert.equal(zahl({ b: 300, h: 200 }), 0);
  assert.equal(zahl({ b: 1280, h: 480 }), 1, 'to the right');
  assert.equal(zahl({ b: 2400, h: 480 }), 2, '… and to the left');
  assert.ok(s.lastIndexOf('data-t="saum"') < s.indexOf('data-t="garten"'), 'under the garden');
  assert.ok(!/NaN|undefined|Infinity/.test(s));
});
