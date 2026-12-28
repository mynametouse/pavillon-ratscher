// planer: what is in the plan, as one would tell it (src/gg/gg_teile.js) – under what it is, equal things in one row, the shaped ground last
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window = globalThis;
const { GGTEILE: T } = await import('../../src/gg/gg_teile.js');
const { GBKAT } = await import('../../src/gbau/gb_katalog.js');
const { GGDATEN } = await import('../../src/gg/gg_dinge_daten.js');
const bau = (id, typ, name, w, d, eur) => ({
  art: 'bau',
  id,
  typ,
  gruppe: (GBKAT.typ(typ) || {}).gruppe,
  name,
  mass: `${w} × ${d} m`,
  gross: w * d,
  eur,
});

test('a whole garden: buildings first, the shaped ground last, equal things once', () => {
  const L = [
    bau(1, 'boden-eben', 'Ebene Fläche mit Stützmauer', 8.5, 6.3),
    bau(2, 'boden-eben', 'Ebene Fläche mit Stützmauer', 7.6, 7.6),
    bau(3, 'weg-frei', 'Weg ohne Stufen', 2.3, 1.3, 180),
    bau(4, 'platz-frei', 'Kiesplatz', 4.7, 4.7, 540),
    bau(5, 'weg-frei', 'Weg ohne Stufen', 2, 2.2, 260),
    bau(6, 'wiese-frei', 'Blumenwiese', 15.2, 30.4),
    bau(12, 'platz-frei', 'Rasen', 9.5, 6.9),
    bau(7, 'beet-frei', 'Staudenbeet', 4, 2),
    bau(8, 'hecke-frei', 'Hecke', 9, 1),
    bau(9, 'teich-frei', 'Naturteich', 6.9, 6.9),
    bau(10, 'gartenbank', 'Gartenbank', 1.6, 0.6),
    bau(11, 'laube', 'Gartenlaube', 4, 3),
    { art: 'pflanze', id: 0, typ: 'apfel', name: 'Apfel' },
    { art: 'pflanze', id: 3, typ: 'apfel', name: 'Apfel' },
  ];
  const G = T.gruppen(L);
  assert.deepEqual(
    G.map(g => g.titel),
    ['Bauten', 'Zum Sitzen, Kochen, Spielen', 'Wege und Plätze', 'Beete, Rasen und Wiesen', 'Bäume und Sträucher', 'Teich und Bach', 'Zaun, Hecke, Mauer', 'Gelände und Stufen'] // prettier-ignore
  );
  assert.equal(
    G.reduce((s, g) => s + g.n, 0),
    L.length,
    'nothing is lost'
  );
  const wege = G[2];
  assert.deepEqual(
    wege.zeilen.map(z => [z.name, z.ids]),
    [
      ['Kiesplatz', [4]],
      ['Weg ohne Stufen', [3, 5]],
    ],
    'the largest first'
  );
  assert.equal(wege.zeilen[0].mass, '4.7 × 4.7 m');
  assert.deepEqual(
    [wege.eur, ...wege.zeilen.map(z => z.eur)],
    [980, 540, 440],
    'what a group costs, and each row of it'
  );
  assert.equal(G[4].eur, 0, 'nobody knows what a tree costs here');
  assert.deepEqual(
    G[3].zeilen.map(z => z.name),
    ['Blumenwiese', 'Rasen', 'Staudenbeet'],
    'a lawn stands with the beds, not with the paving'
  );
  assert.deepEqual(G[4].zeilen[0].ids, [0, 3]);
  assert.deepEqual(G.at(-1).zeilen[0].ids, [1, 2]);
  assert.deepEqual(T.gruppen([]), []);
});

test('every type of the catalogue has its place, none stands among the seats by mistake', () => {
  const wo = {};
  for (const t of GBKAT.TYPEN) wo[t.id] = T.titel({ art: 'bau', typ: t.id, gruppe: t.gruppe });
  for (const [id, titel] of Object.entries({
    rasen: 'Beete, Rasen und Wiesen',
    stauden: 'Beete, Rasen und Wiesen',
    hochbeet: 'Beete, Rasen und Wiesen',
    'teich-rund': 'Teich und Bach',
    'ufer-bank': 'Teich und Bach',
    pergola: 'Bauten',
    feuerstelle: 'Zum Sitzen, Kochen, Spielen',
    trockenmauer: 'Zaun, Hecke, Mauer',
    'vs-regentank': 'Technik',
    kies: 'Wege und Plätze',
    'rasen-frei': 'Beete, Rasen und Wiesen',
    nistkasten: 'Für Tiere',
    stammlampe: 'Licht und Kleines',
  }))
    assert.equal(wo[id], titel, id);
  // a loose thing by what it is, not by its type, which is the same for all of them
  for (const [id, titel] of Object.entries({
    sonnenliege: 'Zum Sitzen, Kochen, Spielen',
    tafel: 'Zum Sitzen, Kochen, Spielen',
    laterne: 'Licht und Kleines',
  }))
    assert.equal(
      T.titel({ art: 'bau', typ: 'ding', gruppe: 'Dinge im Garten', ding: GGDATEN.byId.get(id) }),
      titel,
      id
    );
  for (const id of Object.keys(wo).filter(i => /-frei$/.test(i)))
    assert.notEqual(wo[id], 'Zum Sitzen, Kochen, Spielen', id);
});
