// The shelf of rebuilt things, the parts without a page (src/grund/ideen/regal_rein.js, regal_ort.js): where a thing belongs in the library, what its name may say there, what a plan may be, and
// when two of them are the same thing.      node --test viz3/test/unit/planer_regal.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import './hilfe_fenster.mjs';
import { GGORD } from '../../src/gg/gg_ordnung.js';
import '../../src/gg/gg_alltag_dinge.js';
import { BAUPLAN } from '../../src/grund/ideen/bau_plan.js';
import { IDPREIS } from '../../src/grund/ideen/id_preis.js';
import { REGALORT } from '../../src/grund/ideen/regal_ort.js';
import { REGALREIN as R } from '../../src/grund/ideen/regal_rein.js';

const bank = (mehr = {}) => ({ v: 1, name: 'Gartenbank', size: [1.5, 0.9, 0.6], view: { turn: 20, tilt: 10 }, guess: 'Hinten wie vorn.', price: [120, 260], mats: { h: { kind: 'wood', color: '#a9794e' }, k: { kind: 'cloth', color: '#8899aa' } }, groups: {}, parts: [{ is: 'box', at: [0, 0.45, 0], size: [1.5, 0.05, 0.5], mat: 'h' }, { is: 'bar', from: [0.7, 0, 0.2], to: [0.7, 0.45, 0.2], thick: 0.06, mat: 'h', mirror: 'xz' }, { is: 'box', at: [0, 0.7, -0.22], size: [1.5, 0.4, 0.04], mat: 'h' }, { is: 'box', at: [0, 0.5, 0], size: [1.4, 0.06, 0.45], mat: 'k', round: 0.03 }], ...mehr }), // prettier-ignore
  text = o => BAUPLAN.kurz(BAUPLAN.lies(o).plan);

test('the places are those of the library, under the same names', () => {
  for (const [k, n] of Object.entries(R.PLATZ)) {
    const [f, g] = k.split('/');
    assert.equal(GGORD.GRUPPE[f][g], n, k);
    assert.ok(GGORD.SPEIST.nachgebaut.includes(f), k);
    assert.deepEqual(GGORD.platz({ regal: 'nachgebaut', id: 'eigen-b1', art: 'moebel', stelle: k }), { fach: f, gruppe: n, rang: Object.keys(GGORD.GRUPPE[f]).indexOf(g) }); // prettier-ignore
  }
  // (and none is missing but what nobody builds after a picture)
  const fehlt = ['bauten', 'wege', 'dinge', 'technik'].flatMap(f => Object.keys(GGORD.GRUPPE[f]).map(g => f + '/' + g)).filter(k => !R.platz(k)); // prettier-ignore
  assert.deepEqual(fehlt, ['bauten/selbst', 'technik/fertigung']);
  assert.equal(R.platz('heute/baeume'), '');
  assert.equal(R.platz('__proto__'), '');
});

test('a thing goes where the library has such things', () => {
  const wo = (name, mass = [1, 1, 1], was = IDPREIS.art({ name })) => REGALORT.wohin({ was, name, mass });
  for (const [name, mass, soll] of [
    ['Orangerie mit Klinkersockel', [4, 3, 3], 'bauten/haeuser'],
    ['Gartensauna', [2.4, 2.5, 2.4], 'bauten/sauna'],
    ['Grünes Gartenhaus', [3, 2.6, 3], 'bauten/haeuser'],
    ['Carport', [3, 2.5, 5], 'bauten/offen'],
    ['Gartenbank', [1.5, 0.9, 0.6], 'dinge/sitzen'],
    ['Stehtisch', [0.7, 1.1, 0.7], 'dinge/sitzen'],
    ['Solarleuchte', [0.1, 0.6, 0.1], 'dinge/licht'],
    ['Feuerschale', [0.8, 0.4, 0.8], 'dinge/kueche'],
    ['Pflanzkübel', [0.5, 0.6, 0.5], 'dinge/toepfe'],
    ['Insektenhotel aus Paletten', [1, 1.8, 0.3], 'dinge/tiere'],
    ['Hundehütte', [1, 1, 1.2], 'dinge/tiere'],
    ['Briefkasten', [0.4, 1.2, 0.2], 'dinge/geraet'],
    ['Regentonne', [0.6, 1, 0.6], 'technik/wasser'],
    ['Werkbank', [1.5, 0.9, 0.6], 'technik/werkstatt'],
    ['Gartentor', [1.2, 1.8, 0.1], 'wege/grenzen'],
    ['Springbrunnen', [1.6, 1.4, 1.6], 'wege/wasser'],
    ['Trampolin', [3, 2.4, 3], 'dinge/spiel'],
    ['Garden bench', [1.5, 0.9, 0.6], 'dinge/sitzen'],
  ])
    assert.equal(wo(name, mass), soll, name);
  // a shelf of its own only for what really has none
  for (const n of ['Fahrrad', 'Altes Ruderboot', 'Wohnwagen']) assert.equal(wo(n, [2, 1, 1]), 'dinge/fahrzeuge', n);
  // nobody knows it: by its size
  assert.equal(wo('Xylofantenhalter', [0.5, 0.5, 0.5]), 'dinge/deko');
  assert.equal(wo('Xylofantenhalter', [3, 2.6, 3]), 'bauten/offen');
});

test('a name for everybody: whose it is, who sells it and addresses stay out', () => {
  for (const [von, nach] of Object.entries({
    'Grünes Gartenhaus': 'Grünes Gartenhaus',
    'Orangerie mit Klinkersockel': 'Orangerie mit Klinkersockel',
    'Hütte für Kinder': 'Hütte für Kinder',
    'Blaues Haus von hinten': 'Blaues Haus von hinten',
    'Omas Bank': 'Bank',
    'Peters Bank': 'Bank',
    "Peter's bench": 'Bench',
    'Bank von Erna Müller': 'Bank',
    'Bank für Oma': 'Bank',
    'Tante Ernas Kaffeetafel': 'Kaffeetafel',
    'IKEA Tisch': 'Tisch',
    'Kasten von IKEA': 'Kasten',
    Webergrill: 'Grill',
    'www.shop.de Bank': 'Bank',
    'Bank erna@example.org': 'Bank',
    'Bank, Tel. 0171 2345678': 'Bank, Tel',
    '<b>Bank</b>': 'Bank',
    Bosch: '',
    12: '',
  }))
    assert.equal(R.name(von), nach, von);
  assert.ok(R.name('sitzbank aus paletten mit sehr vielen bunten kissen und decken').length <= 40);
  assert.equal(R.name(null), '');
});

test('a plan is numbers and short words; what somebody wrote in it is left out, and our own patterns are none', () => {
  const P = R.plan(text(bank()));
  assert.ok(P && !P.text.includes('Hinten wie vorn') && !P.text.includes('Gartenbank'));
  assert.deepEqual([P.preis, P.view, P.size], [[120, 260], { turn: 20, tilt: 10 }, [1.5, 0.9, 0.6]]);
  assert.equal(P.form, 'bar/wood:1,box/cloth:1,box/wood:2');
  // (built anew it is the same)
  const a = BAUPLAN.lies(P.text).plan,
    b = BAUPLAN.lies(text(bank())).plan;
  assert.deepEqual([a.parts, a.mats, a.price], [b.parts, b.mats, b.price]);
  for (const [was, t] of Object.entries({
    'no JSON': 'x'.repeat(80),
    'a pattern of our own': text(bank({ kind: 'bank' })),
    'no parts': JSON.stringify({ ...JSON.parse(text(bank())), parts: [] }),
    'a page in it': text(bank()).replace('"h":{', '"<img src=x>":{'),
    'an address in it': text(bank()).replace('"wood"', '"https://example.org"'),
    'far too much': JSON.stringify({ ...JSON.parse(text(bank())), parts: Array.from({ length: 401 }, () => ({ is: 'box', at: [0, 0, 0], size: [1, 1, 1], mat: 'h' })) }), // prettier-ignore
  }))
    assert.equal(R.plan(t), null, was);
  assert.equal(R.plan(undefined), null);
});

test('the same thing once more, and another one', () => {
  const d = (mehr = {}) => ({ was: 'bank', name: 'Gartenbank', mass: [1.5, 0.9, 0.6], farbe: 'a9794e', form: 'bar/wood:12,box/cloth:3,box/wood:8', ...mehr }); // prettier-ignore
  assert.ok(
    R.gleich(
      d(),
      d({ name: 'Bank', mass: [1.56, 0.92, 0.58], farbe: 'a4754c', form: 'bar/wood:13,box/cloth:3,box/wood:9' })
    )
  );
  for (const [was, q] of Object.entries({
    'another colour': { farbe: '3f6b3a' },
    'much longer': { mass: [2.2, 0.9, 0.6] },
    'of other parts': { form: 'lathe/stone:2,box/stone:3' },
    'another kind of thing': { was: 'liege' },
  }))
    assert.ok(!R.gleich(d(), d(q)), was);
  assert.ok(!R.gleich(d({ was: '', name: 'Truhe' }), d({ was: '', name: 'Kiste' })));
});

test('a line of the list and back; what is no thing stays out', () => {
  const e = { nr: 'ab1cd', name: 'Gartenbank', kat: 'dinge/sitzen', was: 'bank', mass: [1.5, 0.9, 0.6], farbe: 'a9794e', view: { turn: 20, tilt: 10 }, preis: [120, 260], sprache: 'de', kenn: '1abc-9z' }; // prettier-ignore
  assert.deepEqual(R.aus(R.zeile(e)), e);
  assert.deepEqual(R.aus(R.zeile({ ...e, preis: null })).preis, null);
  for (const z of [null, [], R.zeile({ ...e, nr: '../ab' }), R.zeile({ ...e, kat: 'heute/baeume' }), R.zeile({ ...e, farbe: 'red' }), R.zeile({ ...e, mass: [1, 2, 900] }), R.zeile({ ...e, name: '<>' })]) assert.equal(R.aus(z), null); // prettier-ignore
  assert.notEqual(R.kenn('abc'), R.kenn('abd'));
});
