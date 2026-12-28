// planer-pruefer: the garden's plan on one sheet, to a scale one can measure with a ruler (gbau/gb_massblatt.js), the sheet it is printed on (gbau/gb_blatt.js), the list by the plan's numbers
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBEINKAUF } from '../../src/gbau/gb_einkauf.js';
import { GBBLATT } from '../../src/gbau/gb_blatt.js';
import { GBMASS } from '../../src/gbau/gb_massblatt.js';
import { heuteVon } from '../../src/grund/grund_ort.js';

const ecke = (x, y, w, d) => [[x, y], [x + w, y], [x + w, y + d], [x, y + d]]; // prettier-ignore
// a thing of the plan as gbau/gb_modus.js hands it over
const ding = (id, name, art, x, y, w, d, o = {}) => ({
  id, n: id, name, art, foot: ecke(x, y, w, d), roof: null, haus: art === 'haus', flaeche: !['haus', 'ding'].includes(art), linie: false, frei: false, grund: w * d, lang: 0, umfang: 2 * (w + d),
  hoch: 0, masse: `${w} × ${d} m`, seiten: [], rand: { d: 2, p: [x, y], q: [x, y - 2] }, oeff: [], front: '', m3: 0, alles: 100, eigen: 100, ...o,
}); // prettier-ignore
const garten = (dinge, o = {}) => ({ grenze: ecke(0, 0, 30, 40), haeuser: [{ name: 'Haus', foot: ecke(5, 28, 10, 8) }], baeume: [], heute: [], tor: null, pflanzen: [], dinge, nord: 0, ...o }); // prettier-ignore
const punkte = (svg, cls) =>
  [...svg.matchAll(new RegExp(`<polygon class="${cls}[^"]*" points="([^"]+)"`, 'g'))].map(m =>
    m[1].split(' ').map(p => p.split(',').map(Number))
  );
const texte = (svg, cls) => [...svg.matchAll(new RegExp(`<text class="${cls}"[^>]*>([^<]*)<`, 'g'))].map(m => m[1]);

test('the drawing is to scale: a metre of the garden is as long as the scale says, and the sheet holds it', () => {
  for (const [w, d] of [
    [8, 12],
    [30, 40],
    [26, 9],
    [140, 90],
    [600, 900],
  ]) {
    // prettier-ignore
    const S = garten([], { grenze: ecke(0, 0, w, d), haeuser: [] }),
      P = GBMASS.papier(S),
      R = GBMASS.zeichne(S, P),
      [a, b] = punkte(R.svg, 'bd')[0],
      mm = Math.hypot(b[0] - a[0], b[1] - a[1]) / 4;
    assert.ok(Math.abs(mm - (w * 1000) / R.M) < 0.1, `${w} m at 1 : ${R.M} are ${mm} mm`);
    assert.ok(R.b <= P.b && R.h <= P.h, `${R.b} × ${R.h} mm in ${P.b} × ${P.h}`);
    assert.match(R.svg, new RegExp(`Maßstab 1 : ${R.M}<`));
    assert.match(R.svg, new RegExp(`width="${Math.round(R.b * 10) / 10}mm"`), 'printed in millimetres');
  }
  assert.equal(GBMASS.papier(garten([], { grenze: ecke(0, 0, 60, 20) })).quer, true, 'a wide garden lies');
  assert.equal(GBMASS.papier(garten([])).quer, false);
});

test('few things: each its number, its sizes, its distance; many: one number for what is alike', () => {
  const beet = i => ding(i, 'Blumenbeet', 'beet', 1 + (i % 6) * 4, 2 + Math.floor(i / 6) * 5, 3, 2 + (i % 3)),
    wenig = [1, 2, 3].map(beet),
    viel = [...Array.from({ length: 20 }, (_, i) => beet(i + 1)), ding(21, 'Laube', 'haus', 20, 30, 4, 3), ding(22, 'Bank', 'ding', 20, 20, 1.6, 0.6)]; // prettier-ignore
  const A = GBMASS.zeichne(garten(wenig), { b: 186, h: 236 });
  assert.equal(A.viele, false);
  assert.deepEqual(
    A.gruppen.map(g => [g.nr, g.dinge.length]),
    [[1, 1], [2, 1], [3, 1]] // prettier-ignore
  );
  assert.deepEqual(texte(A.svg, 'nr').sort(), ['1', '2', '3']);
  const B = GBMASS.zeichne(garten(viel), { b: 186, h: 236 });
  assert.deepEqual(
    B.gruppen.map(g => [g.nr, g.dinge[0].name, g.dinge.length]),
    [[1, 'Laube', 1], [2, 'Bank', 1], [3, 'Blumenbeet', 20]] // prettier-ignore
  );
  assert.equal(texte(B.svg, 'nr').filter(t => t === '3').length, 20, 'the number stands in each of them');
  assert.equal((B.svg.match(/class="mass"/g) || []).length, 1, 'the way to the border only for the house');
  assert.deepEqual(GBMASS.gruppen(viel).gruppen, B.gruppen);
});

test('what is there today is in the plan: a way below the bed, a wall above it, its name once, the way in', () => {
  const S = garten([ding(1, 'Blumenbeet', 'beet', 5, 10, 20, 10)], {
      heute: [
        { art: 'weg', name: 'Weg', foot: ecke(14, 0, 1.2, 28), linie: [[14.6, 0], [14.6, 28]] }, // prettier-ignore
        { art: 'mauer', name: 'Mauer', foot: ecke(2, 14.8, 26, 0.4), linie: [[2, 15], [28, 15]] }, // prettier-ignore
        { art: 'zaun', name: 'Zaun', foot: null, linie: [[0, 0], [0, 40]] }, // prettier-ignore
      ],
      tor: { p: [14.6, 0], q: [14.6, -1] },
    }),
    { svg } = GBMASS.zeichne(S, { b: 186, h: 236 }),
    ort = t => svg.indexOf(t);
  assert.ok(ort('h-weg') > 0 && ort('h-weg') < ort('neu a-beet') && ort('neu a-beet') < ort('h-mauer'));
  assert.deepEqual(texte(svg, 'altt').sort(), ['Haus', 'Mauer', 'Weg', 'Zaun']);
  assert.ok(texte(svg, 'kant').includes('Eingang') && svg.includes('class="tor"'));
  // the plan's packets of today
  const p = JSON.parse(readFileSync(new URL('../../planer/beispiele/hang.json', import.meta.url), 'utf8')),
    H = heuteVon(p);
  assert.deepEqual([...new Set(H.map(e => e.art))].sort(), ['hecke', 'mauer', 'wasser', 'weg']);
  assert.ok(H.every(e => e.name && e.linie.length > 1 && e.breite > 0));
});

test('words and numbers do not lie on each other where there is room', () => {
  const D = Array.from({ length: 30 }, (_, i) => ding(i + 1, 'Beet ' + (i % 7), 'beet', 1 + (i % 5) * 5.6, 1 + Math.floor(i / 5) * 4.4, 4.5, 3.4)), // prettier-ignore
    { svg } = GBMASS.zeichne(garten(D, { haeuser: [], pflanzen: [{ x: 3, y: 3, r: 2, name: 'Apfel' }, { x: 14, y: 12, r: 1, name: 'Flieder' }] }), { b: 186, h: 236 }), // prettier-ignore
    T = [...svg.matchAll(/<text class="(nr|pf)" x="([\d.]+)" y="([\d.]+)"[^>]*>([^<]+)</g)].map(m => ({ x: +m[2], y: +m[3], w: m[4].length * 4 })); // prettier-ignore
  assert.equal(T.length, 32);
  for (const a of T) for (const b of T) if (a !== b) assert.ok(Math.abs(a.x - b.x) > (a.w + b.w) * 0.8 || Math.abs(a.y - b.y) > 8, JSON.stringify([a, b])); // prettier-ignore
});

test('every kind of the catalogue has its colour in the legend', () => {
  for (const t of GBKAT.TYPEN) {
    const B = GBBAU.build(t.id, {}),
      a = GBMASS.art(t.id, B.o, B.facts);
    assert.ok(GBMASS.ART[a], `${t.id}: ${a}`);
  }
  const SOLL = { stauden: 'beet', 'rasen-frei': 'rasen', teich: 'wasser', 'hecke-frei': 'hecke', laube: 'haus', gartenbank: 'ding', holzdeck: 'holz', trockenmauer: 'mauer', 'ufer-bank': 'ding', platten: 'platten', kies: 'weg' }; // prettier-ignore
  for (const [t, a] of Object.entries(SOLL)) assert.equal(GBMASS.art(t, {}, GBBAU.build(t, {}).facts), a, t);
});

test('the table: only columns that say something, areas together, hours and trees where asked for, a sum', () => {
  const G = GBMASS.gruppen([...Array.from({ length: 16 }, (_, i) => ding(i + 1, 'Beet', 'beet', 0, 0, 2, 1 + i)), ding(17, 'Bank', 'ding', 0, 0, 2, 1, { hoch: 0.9 })]).gruppen, // prettier-ignore
    T = GBMASS.tabelle(G, { std: () => 2, baeume: { k: 'A–C', n: 5, eur: 250 } }),
    zeile = re => (T.match(/<tr.*?<\/tr>/g) || []).find(z => re.test(z)) || '';
  assert.ok(!/<th[^>]*>(Holz|Front)</.test(T) && /<th[^>]*>Höhe</.test(T) && /<th[^>]*>Arbeit</.test(T));
  assert.match(zeile(/>Beet</), />16<.*>2,0 bis 32 m²<.*>272 m²<.*≈ 32 Std\.<.*>1\.600 €</);
  assert.match(zeile(/Bäume und Sträucher/), />A–C<.*>5<.*>250 €</);
  assert.match(zeile(/Zusammen/), />22<.*≈ 34 Std\.<.*>1\.950 €</);
  assert.match(GBMASS.tabelle(G, { eigen: true }), />1\.700 € \/ 1\.700 €</);
});

test('the list by the numbers of the plan: beds of one number are one entry, and the sum stays', () => {
  const L = [bau('stauden', { w: 3, d: 2 }), bau('stauden', { w: 5, d: 2 }), bau('hochbeet'), bau('hochbeet')],
    t = GBLISTE.text(L.map((B, i) => ({ B, nr: i < 2 ? 7 : 2 })), { nummern: true, bett: GBEINKAUF.bett, ohneKopf: true }), // prettier-ignore
    n = L.slice(0, 2).reduce((s, B) => s + GBLISTE.rows(B).fl.find(r => /^Stauden/.test(r.bez)).m2, 0);
  assert.match(t, /^Nr\. 2 · 2 × Hochbeet: .*\(Mengen für ein Stück\)$/m);
  assert.match(t, /^Nr\. 7 · 2 × Staudenbeet: zusammen 16,0 m², einzeln 6,0 bis 10,0 m²$/m);
  assert.match(t, new RegExp(`Stauden im 9-cm-Topf – ${Math.round(n)} Stück, etwa ${Math.round(n / 16)} je m²`));
  const s = L.reduce((a, B) => a + GBLISTE.summe(B).alles, 0);
  assert.ok(t.includes(GBLISTE.geld(s)), 'the sum: ' + GBLISTE.geld(s));
  assert.ok(t.indexOf('Nr. 2') < t.indexOf('Nr. 7'), 'in the order of the numbers');
  // without numbers of a plan: each for itself, as before
  assert.equal((GBLISTE.text(L.map(B => ({ B }))).match(/^Staudenbeet: /gm) || []).length, 2);
});

test('lines of a list on the sheet: indented as they are, headings set off, nothing of the text lost', () => {
  const h = GBBLATT.zeilen('Bäume\n- 1 × Apfel <Remo>\n    bei x 1\n\nPreise: grob'),
    P = [...h.matchAll(/<p([^>]*)>([^<]*)<\/p>/g)].map(m => [m[1], m[2]]);
  assert.deepEqual(
    P.map(p => p[1]),
    ['Bäume', '- 1 × Apfel &lt;Remo&gt;', 'bei x 1', '', 'Preise: grob']
  );
  assert.deepEqual(P.map(p => /class="k"/.test(p[0])), [true, false, false, false, false]); // prettier-ignore
  assert.match(P[2][0], /padding-left:6ch/);
});
function bau(typ, o = {}) {
  return GBBAU.build(typ, o);
}
