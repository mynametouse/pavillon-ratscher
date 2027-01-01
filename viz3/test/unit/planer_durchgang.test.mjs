// what stands along a line today opens where a way of the draft goes through, and closes again when the way goes (src/grund/welt/durchgang.js, src/grund/bau/bau_luecke.js)
import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { BAULINIE } from '../../src/grund/bau/bau_linie.js';
import { DURCHGANG } from '../../src/grund/welt/durchgang.js';

const hecke = { id: 'hecke1', typ: 'hecke', linie: [[0, 0], [10, 0]], breite: 0.8, hoehe: 1.6 }, // prettier-ignore
  zaun = { id: 'zaun1', typ: 'zaun', linie: [[0, 5], [10, 5]], hoehe: 1.2, art: 'latten' }, // prettier-ignore
  // a way of the draft: its line in its own frame round (x, y)
  weg = (id, x, y, p, b = 1.2) => ({ id, typ: 'weg-frei', x, y, az: 90, o: { belag: 'kies', f: { p, b } } }),
  quer = weg(1, 4, 0, [[0, -3], [0, 3]]), // prettier-ignore
  stuecke = d => BAULINIE.stuecke(d, { hoehe: () => 0, paket: {}, wege: DURCHGANG.wege }).map(L => [L[0][0], L[L.length - 1][0]].map(v => +v.toFixed(2))); // prettier-ignore
let gebaut = [];
beforeEach(() => {
  DURCHGANG.setze([]);
  DURCHGANG.ohne(null);
  DURCHGANG.zeige(true);
  for (const d of [hecke, zaun]) DURCHGANG.dazu(d, () => gebaut.push(d.id));
  gebaut = [];
});

test('a hedge opens as wide as the way that crosses it, and only the hedge is built again', () => {
  assert.deepEqual(stuecke(hecke), [[0, 10]]);
  assert.equal(DURCHGANG.setze([quer]), true);
  assert.deepEqual(gebaut, ['hecke1']);
  // (a hand's width more on either side: leaves lean in)
  assert.deepEqual(stuecke(hecke), [[0, 3.05], [4.95, 10]]); // prettier-ignore
  assert.deepEqual(stuecke(zaun), [[0, 10]]);
});
test('nothing is built twice: the same ways again, another thing beside them', () => {
  DURCHGANG.setze([quer]);
  gebaut = [];
  assert.equal(DURCHGANG.setze([{ ...quer }, { id: 2, typ: 'bank', x: 4, y: 0, az: 0, o: {} }]), false);
  assert.deepEqual(gebaut, []);
});
test('moved along, the opening goes with the way; taken away, it closes', () => {
  DURCHGANG.setze([quer]);
  gebaut = [];
  assert.equal(DURCHGANG.setze([{ ...quer, x: 7 }]), true);
  assert.deepEqual(stuecke(hecke), [[0, 6.05], [7.95, 10]]); // prettier-ignore
  assert.equal(DURCHGANG.setze([]), true);
  assert.deepEqual(stuecke(hecke), [[0, 10]]);
  assert.deepEqual(gebaut, ['hecke1', 'hecke1']);
});
test('a way that runs along a hedge or ends before it leaves it closed', () => {
  const daneben = weg(3, 5, 1, [[-4, 0], [4, 0]]), // prettier-ignore
    davor = weg(4, 5, 0, [[0, 3], [0, 0.5]]); // prettier-ignore
  assert.equal(DURCHGANG.setze([daneben, davor]), false);
  assert.deepEqual(stuecke(hecke), [[0, 10]]);
});
test('looked at as it is today everything is closed, and so it is in a year in which the way is not built yet', () => {
  DURCHGANG.setze([quer]);
  assert.equal(DURCHGANG.zeige(false), true);
  assert.deepEqual(stuecke(hecke), [[0, 10]]);
  assert.equal(DURCHGANG.zeige(true), true);
  assert.equal(DURCHGANG.ohne(new Set([1])), true);
  assert.deepEqual(stuecke(hecke), [[0, 10]]);
  assert.equal(DURCHGANG.ohne(null), true);
  assert.equal(stuecke(hecke).length, 2);
});
test('a fence that is moved, drawn or taken away in the draft is asked about where it is now', () => {
  DURCHGANG.setze([quer]);
  gebaut = [];
  DURCHGANG.dazu({ ...zaun, linie: [[0, 1], [10, 1]] }, () => gebaut.push('neu')); // prettier-ignore
  // (whoever registers a line builds it himself, open already)
  assert.deepEqual(gebaut, []);
  assert.equal(DURCHGANG.setze([]), true);
  assert.deepEqual(gebaut.sort(), ['hecke1', 'neu']);
  DURCHGANG.weg('zaun1');
  gebaut = [];
  DURCHGANG.setze([weg(5, 4, 5, [[0, -3], [0, 3]])]); // prettier-ignore
  assert.deepEqual(gebaut, []);
});
test('a garage of today: what stands along the border is open in front of its gate, draft or not', () => {
  const G = [[-5, 0], [15, 0], [15, 20], [-5, 20]], // prettier-ignore
    tor = { x: 5, y: 4, az: 180, breite: 2.5 };
  assert.equal(DURCHGANG.tore([tor], G), true);
  assert.deepEqual(stuecke(hecke), [[0, 3.2], [6.8, 10]]); // prettier-ignore
  assert.deepEqual(stuecke(zaun), [[0, 10]]);
  DURCHGANG.zeige(false);
  assert.equal(stuecke(hecke).length, 2);
  // one that opens towards the garden, or stands far from the border on that side, opens nothing
  assert.equal(DURCHGANG.tore([{ ...tor, az: 0 }], G), true);
  assert.deepEqual(stuecke(hecke), [[0, 10]]);
  assert.equal(DURCHGANG.wege.length, 0);
  DURCHGANG.tore([], G);
});
test('a bed of the draft where the open leaf of a gate stands: the fence is built again, its leaf on the other post', () => {
  const G = [[-10, -8], [10, -8], [10, 8], [-10, 8]], // prettier-ignore
    d = { id: 'vorn', typ: 'zaun', linie: [[-10, -8], [10, -8]], hoehe: 1.1, art: 'latten' }, // prettier-ignore
    H = { hoehe: () => 0, fein: true, paket: { grenze: G, bestand: [d], umgebung: {} }, oeffnungen: [[2, -8, 1.2]], wege: DURCHGANG.wege, beete: DURCHGANG.beete }, // prettier-ignore
    blatt = () => BAULINIE.tore(d, H)[0].fluegel[0],
    leer = blatt(),
    x = leer.bis[0];
  let n = 0;
  DURCHGANG.dazu(d, () => n++, () => JSON.stringify(blatt().bis)); // prettier-ignore
  // (its own frame: round (x, −6.5), not turned)
  const beet = { id: 9, typ: 'beet-frei', x, y: -6.5, az: 90, o: { f: { p: [[-0.5, -1.4], [0.3, -1.4], [0.3, 1.4], [-0.5, 1.4]] } } }, // prettier-ignore
    woanders = { ...beet, id: 10, x: 7 };
  assert.equal(DURCHGANG.setze([woanders]), false, 'a bed somewhere else changes nothing');
  assert.equal(DURCHGANG.setze([woanders, beet]), true);
  assert.equal(n, 1);
  assert.ok((blatt().bis[0] - 2) * (x - 2) < 0, `${blatt().bis} instead of ${leer.bis}`);
  assert.equal(DURCHGANG.beete.length, 2);
  // (a bench is moved: no line is asked about ways and beds that are where they were)
  let gefragt = 0;
  DURCHGANG.dazu({ ...d, id: 'fragt' }, () => n++, () => (gefragt++, '')); // prettier-ignore
  gefragt = 0;
  assert.equal(DURCHGANG.setze([{ id: 3, typ: 'bank', x: 4, y: 0, az: 0, o: {} }, woanders, beet]), false);
  assert.equal(gefragt, 0);
  DURCHGANG.weg('fragt');
  assert.equal(DURCHGANG.zeige(false), true, 'the garden as it is today has no such bed');
  assert.equal(blatt().bis[0], x);
  DURCHGANG.weg('vorn');
});
