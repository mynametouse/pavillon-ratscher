// where children play and animals live (gplan/gp_gift.js, gbau/gb_regeln.js): what the garden says of poisonous plants, and what the adviser says beside a sandpit, a slide or a rabbit
// hutch: poisonous or prickly plants near it, open water in the same plan. Run: node --test viz3/test/unit/giftpflanzen.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { GPGIFT } = await import('../../src/gplan/gp_gift.js');
const { ARTENNEU } = await import('../../src/grund/klima/arten_neu.js');
const { GBKAT } = await import('../../src/gbau/gb_katalog.js');
const { GBBAU } = await import('../../src/gbau/gb_bau.js');
await import('../../src/gbau/gb_innen.js'); // (it hangs the furniture in)
const { GBREGELN } = await import('../../src/gbau/gb_regeln.js');
const { GGDATEN: D } = await import('../../src/gg/gg_dinge_daten.js');
await import('../../src/gg/gg_szenen_dinge.js');
await import('../../src/gg/gg_alltag_dinge.js');
const { GGORD } = await import('../../src/gg/gg_ordnung.js');
const liste = t => t.split(' ');

test('what is poisonous is said in a whole sentence, a word of it stands on the card', () => {
  const ids = [...Object.keys(GPGIFT.GIFT), ...Object.keys(ARTENNEU.mehr).filter(id => ARTENNEU.mehr[id].giftig)];
  assert.ok(ids.length >= 35, String(ids.length));
  for (const id of ids) {
    assert.ok(liste('stark giftig roh gruen leicht tiere').includes(GPGIFT.von(id).stufe), id);
    assert.match(GPGIFT.satz(id), /^(Stark giftig|Giftig|Roh giftig|Grüne Teile giftig|Leicht giftig): [A-ZÄÖÜ].*[^.]\.$|^Für .* giftig\.$/, id);
    assert.ok(!/giftig: (Giftig|Für .* giftig)/i.test(GPGIFT.satz(id)), GPGIFT.satz(id));
    assert.ok(!(GPGIFT.von(id).stufe === 'leicht' && /gefährlich für Kinder/.test(GPGIFT.satz(id))), GPGIFT.satz(id));
  }
  assert.deepEqual(liste('eibe kirschlorbeer holunder liguster tomate funkie apfel-topaz').map(GPGIFT.wort), ['giftig', 'giftig', 'roh giftig', '', '', '', '']);
  assert.equal(GPGIFT.von('apfel-topaz'), null);
  assert.equal(GPGIFT.satz({ id: 'faulbaum' }), 'Giftig: Beeren, frische Rinde und Blätter.');
});

test('the lists agree: what the authorities call poisonous is so here, what nurseries may plant is not', () => {
  // Bundesinstitut für Risikobewertung, 19 May 2021 (BAnz AT 02.07.2021 B4), category 2; Deutsche Gesetzliche Unfallversicherung, DGUV Information 202-023, yellow
  for (const id of liste('eibe narzisse holunder buschbohne feuerbohne lebensbaum-smaragd rhododendron rittersporn christrose blauregen wilder-wein kirschlorbeer pfaffenhuetchen stechpalme'))
    assert.match(GPGIFT.von(id).stufe, /^(stark|giftig|roh)$/, id);
  for (const id of GPGIFT.GUT) assert.ok(GPGIFT.gut(id) && !GPGIFT.von(id) && !GPGIFT.STACHLIG.has(id), id);
  assert.deepEqual(liste('hasel lavendel eibe apfel-topaz').map(GPGIFT.such), ['kindersichere Pflanze', 'kindersichere Pflanze', 'giftig Giftpflanze', '']);
  // … and each harmless one says who says so
  for (const id of Object.keys(GPGIFT.AUCHGUT)) assert.ok(GPGIFT.gut(id) && !GPGIFT.von(id) && !GPGIFT.STACHLIG.has(id) && !GPGIFT.GUT.has(id), id);
  assert.match(GPGIFT.harmlos('lavendel'), /^Ungiftig, sagt die Aktion/);
  assert.match(GPGIFT.harmlos({ id: 'hasel' }), /^Für Kinder unbedenklich: Auch Kitas/);
  assert.equal(GPGIFT.harmlos('eibe') + GPGIFT.harmlos('apfel-topaz'), '');
});

const setz = (id, typ, x, y, o = {}, az = 0, q = GBKAT.opts(typ, o)) => ({ id, typ, x, y, az, o: q, B: GBBAU.build(typ, q) }),
  ding = (id, d, x, y, m = D.byId.get(d).mass) => setz(id, 'ding', x, y, { w: m[0] + 0.2, d: m[2] + 0.2, h: Math.max(0.2, m[1]), moebel: [{ d, x: 0, y: 0, az: 90 }] }),
  busch = (id, name, x, y, r = 0.5) => ({ id, name, x, y, r, tree: false }),
  sagt = (k, L, plants = []) => GBREGELN.check(L, null, { plants }).filter(w => w.k === k),
  gift = (L, plants) => sagt('gift', L, plants),
  sand = setz(1, 'sandkasten', 0, 0);

test('every thing and plant these lists name exists', () => {
  const da = new Set([...JSON.parse(readFileSync(new URL('../../extra/pflanzen/dist/gartenplaner/pflanzen.json', import.meta.url), 'utf8')).arten, ...ARTENNEU.arten].map(p => p.id));
  for (const id of [...Object.keys(GPGIFT.GIFT), ...GPGIFT.GUT, ...Object.keys(GPGIFT.AUCHGUT), ...GPGIFT.STACHLIG]) assert.ok(da.has(id), id);
  for (const id of [...GPGIFT.KINDER, ...GPGIFT.TIERE]) assert.ok(GBKAT.typ(id) || D.byId.has(id), id);
});

test('beside a sandpit the adviser names what is poisonous, the nearest first', () => {
  assert.deepEqual(gift([sand]), []);
  const [w, zu] = gift([sand], [busch('eibe', 'Eibe', 4, 0), busch('kirschlorbeer', 'Kirschlorbeer', 0, 2.4), busch('lavendel', 'Lavendel', 1.5, 1)]);
  assert.equal(zu, undefined);
  assert.deepEqual([w.id, w.lvl], [1, 'hint']);
  assert.match(w.text, /^Sandkasten.*: In der Nähe wächst Giftiges: Kirschlorbeer \(\d,\d m\), Eibe \(\d,\d m\)\.$/);
  assert.match(w.grund, /^Kirschlorbeer: Samen und Blätter .*Kleine Kinder .*Unbedenklich sind .*Giftnotruf/);
  // too far away; only a little so; only the green parts; and ivy, that nurseries may keep
  assert.deepEqual(gift([sand], [busch('eibe', 'Eibe', 9, 0), busch('liguster', 'Liguster', 1.6, 0), busch('tomate', 'Tomate', 1.6, 0), busch('efeu', 'Efeu', 1.6, 0)]), []);
  assert.match(gift([sand], [busch('eibe', 'Eibe', 1.2, 0, 1)])[0].text, /Eibe \(direkt daneben\)\.$/);
  assert.match(gift([sand], [busch('buschbohne', 'Buschbohne', 1.6, 0)])[0].text, /Buschbohne/);
});

test('every plant is named once, at the thing it stands next to', () => {
  const L = [sand, ding(2, 'al-rutsche', 6, 0), ding(3, 'al-gasgrill', 3, 3)],
    W = gift(L, [busch('eibe', 'Eibe', 8, 0), busch('narzisse', 'Narzisse', -2, 0, 0.1), busch('narzisse', 'Narzisse', -2.2, 0.3, 0.1)]);
  assert.deepEqual(W.map(w => [w.id, (w.text.match(/Eibe|Narzisse/g) || []).join()]).sort(), [[1, 'Narzisse'], [2, 'Eibe']]);
  assert.deepEqual(gift([ding(3, 'al-gasgrill', 0, 0)], [busch('eibe', 'Eibe', 1, 0)]), []); // (nobody plays there)
});

test('the hint knows where the plants stand it speaks of: their own panel says it too', () => {
  const [w] = gift([sand], [busch('eibe', 'Eibe', 4, 0), busch('kirschlorbeer', 'Kirschlorbeer', 0, 2.4), busch('kirschlorbeer', 'Kirschlorbeer', 1, 2.4), busch('kirschlorbeer', 'Kirschlorbeer', 30, 0)]);
  assert.deepEqual(w.mit, [[0, 2.4], [1, 2.4], [4, 0]]);
  assert.deepEqual(gift([sand, setz(5, 'hecke-frei', 0, 2.6, { f: { p: [[-3, 0], [3, 0]], b: 0.4 }, hecke: 'buchs' })], []).map(q => q.mit), []); // (box is no matter beside a sandpit)
});

test('beside a hutch it speaks of animals: ivy on a wall, a hedge of box', () => {
  const f = { p: [[-3, 0], [3, 0]], b: 0.4 },
    stall = ding(1, 'al-kaninchenstall', 0, 0),
    neben = (wer, typ, o) => gift([wer, setz(5, typ, 0, 2.6, { f, ...o }, 90)]).map(w => (w.text.match(/([A-Z]\S+) \(/) || [])[1]).join();
  for (const [typ, o, tier] of [
    ['hecke-frei', { hecke: 'buchs' }, 'Buchs'],
    ['hecke-frei', { hecke: 'schnitt' }, ''],
    ['zaun-frei', { ranke: 'efeu' }, 'Efeu'],
    ['zaun-frei', { ranke: 'rosen' }, ''],
    ['mauer-frei', { wuchs: 'efeu' }, 'Efeu'],
    ['mauer-frei', {}, ''],
  ])
    assert.deepEqual([neben(stall, typ, o), neben(sand, typ, o)], [tier, ''], typ + JSON.stringify(o));
  assert.match(gift([stall], [busch('kirschlorbeer', 'Kirschlorbeer', 2, 0)])[0].grund, /Tiere knabbern/);
});

test('what pricks does not belong beside a play thing', () => {
  const f = { p: [[-3, 0], [3, 0]], b: 0.1 },
    [w, zu] = sagt('dornen', [sand, setz(5, 'zaun-frei', 0, 2.4, { f, ranke: 'rosen' }, 90)], [busch('schlehe', 'Schlehe', 2.4, 0), busch('hundsrose', 'Hundsrose', 5, 0)]);
  assert.equal(zu, undefined);
  assert.match(w.text, /^Sandkasten.*: Daneben wächst, was sticht: (Schlehe|Kletterrosen) \(\d,\d m\), (Schlehe|Kletterrosen) \(\d,\d m\)\.$/);
  assert.deepEqual(sagt('dornen', [ding(1, 'al-kaninchenstall', 0, 0)], [busch('schlehe', 'Schlehe', 1.6, 0)]), []);
});

test('open water where children play is said once, with what makes it safe', () => {
  const teich = (id, x) => setz(id, 'teich', x, 12);
  assert.deepEqual(sagt('wasser-kinder', [teich(2, 0)]), []);
  assert.deepEqual(sagt('wasser-kinder', [teich(2, 0), ding(3, 'al-kaninchenstall', 0, 0)]), []);
  const [w, zu] = sagt('wasser-kinder', [teich(2, 0), teich(3, 9), sand]);
  assert.equal(zu, undefined);
  assert.match(w.text, /^Gartenteich.*wenigen Zentimetern Wasser ertrinken/);
  assert.match(w.grund, /1 m hoch.*Gitter.*Aufsicht/);
  assert.match(sagt('wasser-kinder', [sand, ding(4, 'al-pool', 9, 9)])[0].grund, /Leiter/);
});

test('the search: who asks for harmless plants never gets a poisonous one, and the other way round', () => {
  const L = liste('eibe hasel fetthenne').map(id => ({ id, art: 'pflanze', regal: 'pflanzen', name: { eibe: 'Eibe', hasel: 'Haselnuss', fetthenne: 'Fetthenne' }[id], text: '', gruppe: '', such: GPGIFT.such(id) })),
    da = q => GGORD.finde(q, L).treffer.map(i => L[i].name);
  for (const q of ['giftig', 'Giftpflanzen', 'giftige Pflanzen']) assert.deepEqual(da(q), ['Eibe'], q);
  for (const q of ['ungiftig', 'nicht giftig', 'ungiftige Pflanzen', 'keine giftigen Pflanzen', 'giftfrei', 'kindersicher', 'non-toxic', 'not poisonous', 'child safe']) assert.deepEqual(da(q), ['Haselnuss'], q);
});
