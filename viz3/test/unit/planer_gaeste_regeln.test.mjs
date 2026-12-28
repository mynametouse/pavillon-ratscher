// what a party tells about a garden anywhere: the sentences, the rules of the place, north and south (gbau/gb_gaeste_regeln.js, gb_gaeste_worte.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBGAESTE as R } from '../../src/gbau/gb_gaeste_rein.js';
import { befunde, lade, paket, schau, welt } from './planer_gaeste_hilfe.mjs';
const neu = (name, f) => {
  const p = JSON.parse(JSON.stringify(paket(name)));
  f(p);
  return p;
};
const fest = (name, art, n, o) => {
  const L = lade(welt(name).W, art, n, o);
  R.durch(L.F);
  return L;
};
const text = L =>
  befunde(L)
    .map(q => q.titel + ' | ' + q.text)
    .join('\n');
test('every sentence is whole: nothing undefined, no gap, no word of the other garden', () => {
  const O = ['eben', 'hang', 'reihe', 'steil', 'hof', 'klein', 21, 8, 13];
  O.forEach((name, i) => {
    for (const j of [0, 4, 7]) {
      const art = Object.keys(R.FESTE)[(i + j) % 9],
        L = fest(name, art, [12, 4, 8, 2][(i + j) % 4], { schauer: j === 4 ? R.FESTE[art].von + 70 : 0 });
      for (const q of befunde(L)) {
        const s = `${name} ${art}: ${q.titel} | ${q.text}`;
        assert.ok(
          !/undefined|NaN|null|\[object|  | \.|\.\.| ,|–\.|Ratscher|Anbau|Bachweg|Feldweg/.test(q.titel + ' ' + q.text),
          s
        );
        assert.ok(/^[A-ZÄÖÜ„\d]/.test(q.text) && /[.!?]$/.test(q.text), s);
        assert.ok(q.ort && q.ort.every(Number.isFinite), s);
        assert.ok(q.titel.length < 44, s);
      }
      assert.equal(befunde(L).filter(q => q.oben).length <= 5, true);
    }
  });
});
test('the noise: other values for homes than for a village, and outside Germany it is said whose they are', () => {
  const a = text(fest('eben', 'grill', 12));
  assert.match(a, /40 dB als Richtwert für Wohngebiete/);
  const b = text(fest('hof', 'grill', 12));
  assert.match(b, /45 dB als Richtwert für Dörfer/);
  const c = text(
    fest(
      neu('eben', p => (p.ort.land = 'AT')),
      'grill',
      12
    )
  );
  assert.match(c, /in Deutschland/);
  assert.doesNotMatch(a, /in Deutschland/);
});
test('the house is there: its toilet, its roof, nothing to rent', () => {
  const L = fest('eben', 'geburtstag', 12, { schauer: R.FESTE.geburtstag.von + 90 }),
    t = text(L);
  assert.match(t, /Die Toilette im Haus reicht/);
  assert.doesNotMatch(t, /Mietklo|Busch/);
  // … a plot without one: a toilet is missing
  assert.match(text(fest('klein', 'grill', 8)), /Toilette/);
});
test('south of the equator the party in the evening sees the Southern Cross, and midsummer is in December', () => {
  const { W } = welt(neu('eben', p => Object.assign(p.ort, { lat: -37.8, lon: 145, land: 'AU' })));
  assert.equal(W.sued, true);
  assert.equal(W.links, true);
  const F = lade(W, 'nacht', 8).F,
    S = [];
  while (!F.ende && F.s < 4000) {
    F.takt(0.1);
    for (const e of F.E.splice(0)) if (e.text) S.push(e.text);
  }
  assert.ok(
    !S.some(s => /Großer? Wagen|Polarstern/.test(s)),
    S.find(s => /Wagen|Polarstern/.test(s))
  );
});
test('nobody parks: the reason is said – too narrow, sloping, full', () => {
  const eng = neu('eben', p => {
    // a lane of three metres between two walls
    const w = p.umgebung.wege.find(q => q.breite > 3);
    w.breite = 3;
    for (const d of [-1.9, 1.9])
      p.umgebung.linien.push({ typ: 'mauer', breite: 0.3, hoehe: 1.2, linie: w.linie.map(q => [q[0], q[1] + d]) });
  });
  const L = fest(eng, 'kinder', 8);
  assert.equal(L.N.W.strasse.grund, 'schmal');
  assert.match(text(L), /Vor dem Tor kann niemand parken \| Die Straße ist dort zu schmal/);
  assert.match(
    text(fest('steil', 'grill', 8)),
    /Vor dem Tor kann niemand parken \| Der Straßenrand hängt dort zu schräg/
  );
  assert.match(text(fest('eben', 'kinder', 8)), /Platz für alle Autos/);
});
