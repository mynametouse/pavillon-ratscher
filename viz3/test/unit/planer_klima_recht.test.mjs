// Boundary distances and small buildings, state by state (src/grund/klima/recht.js): hints with the law and a link, never a promise.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { RECHT } from '../../src/grund/klima/recht.js';
import { GPSCHEMA } from '../../src/gplan/gplan_schema.js';

const lies = n => JSON.parse(fs.readFileSync(new URL('../../extra/pflanzen/dist/gartenplaner/' + n, import.meta.url), 'utf8')),
  pflanzen = lies('pflanzen.json'),
  thueringen = lies('regeln.json');
const LAENDER = ['BW', 'BY', 'BE', 'BB', 'HB', 'HH', 'HE', 'MV', 'NI', 'NW', 'RP', 'SL', 'SN', 'ST', 'SH', 'TH'],
  OHNE = ['HB', 'HH', 'MV']; // no neighbour law with distances for plants
const sauber = (H, was) => {
  assert.ok(H.length >= 2, was);
  for (const h of H) {
    assert.ok(h.text.length > 15 && /[.!?]$/.test(h.text), `${was}: ${h.text}`);
    assert.ok(!/undefined|NaN|null|\{|\}|  /.test(h.text), `${was}: ${h.text}`);
    assert.match(h.link, /^https:\/\//, `${was}: ${h.text}`);
    assert.ok(['zu-nah', 'genehmigung', 'regel', 'offen', 'vorbehalt'].includes(h.art), h.art);
  }
  assert.equal(H.at(-1).art, 'vorbehalt', was);
  assert.match(H.at(-1).text, /Hinweis, keine Zusage/);
};

test('all sixteen states are there', () => {
  assert.deepEqual([...RECHT.LAENDER].sort(), [...LAENDER].sort());
});

test('every state in the form of regeln.json: the plant data and their checks work with it unchanged', () => {
  for (const land of LAENDER) {
    const r = RECHT.regeln(land),
      e = [...GPSCHEMA.validateRules(r).errors, ...GPSCHEMA.validatePlants(pflanzen, r).errors];
    assert.deepEqual(e, [], land);
    assert.ok(r.gesetz && r.name, land);
  }
  assert.equal(RECHT.regeln('XX'), null);
  assert.equal(RECHT.regeln(undefined), null);
});

test('Thuringia: the same numbers as in the garden this planner grew from', () => {
  const r = RECHT.regeln('TH');
  for (const g of thueringen.grenzabstand) {
    const x = r.grenzabstand.find(q => q.id === g.id);
    if (['hecke-ueber-2m', 'baumschule', 'weihnachtsbaeume'].includes(g.id)) continue; // there a formula, here in steps; and nobody plants these here
    assert.ok(x, g.id);
    assert.equal(x.abstand_m, g.abstand_m, g.id);
  }
});

test('the distance of a plant, by kind or by height, as the law of the state has it', () => {
  const m = (land, was, hoehe) => RECHT.abstand(land, was, { hoehe }).m;
  assert.equal(m('HE', 'baum-sehr-stark'), 4);
  assert.equal(m('NI', 'baum-stark', 12), 3);
  assert.equal(m('NI', 'baum-stark', 18), 8);
  assert.equal(m('NI', 'hecke-bis-2m', 1.9), 0.5);
  assert.equal(m('BY', 'strauch-stark', 1.9), 0.5);
  assert.equal(m('BY', 'strauch-stark', 2.5), 2);
  assert.equal(m('BB', 'strauch-stark', 3), 1, 'a third of the height');
  assert.equal(m('BB', 'strauch-stark', 1.8), 0);
  assert.equal(m('SN', 'baum-stark', 8), 2);
  assert.match(RECHT.abstand('HE', 'baum-sehr-stark').paragraf, /§ 38/);
});

test('a hedge higher than the highest step of the law keeps its surplus on top, to the centimetre', () => {
  const m = (land, h) => RECHT.hecke(land, h).m;
  assert.equal(m('TH', 2.2), 0.95);
  assert.equal(m('TH', 3), 1.75);
  assert.equal(m('TH', 7), 5.75);
  assert.equal(m('BW', 1.8), 0.5);
  assert.equal(m('BW', 1.9), 0.6);
  assert.equal(m('BW', 3), 1.7);
  assert.equal(m('RP', 2.2), 0.95);
  assert.equal(m('HE', 1.9), 0.5);
  assert.equal(m('HE', 4), 0.75);
  assert.equal(m('BY', 2.1), 2);
  for (const land of LAENDER) assert.ok(m(land, 1) >= 0 && m(land, 6) >= m(land, 1), land);
});

test('where a hedge is measured from, and where farmland next door asks for twice as much', () => {
  assert.deepEqual(LAENDER.filter(l => RECHT.hecke(l, 1.8).seite).sort(), ['BB', 'NW', 'SH']);
  assert.deepEqual(LAENDER.filter(l => RECHT.hecke(l, 1.8).doppelt).sort(), ['BB', 'HE', 'NW', 'RP', 'SL', 'TH']);
  const h = RECHT.hecke('HE', 1.8);
  assert.match(h.text, /Hecken/);
  assert.match(h.paragraf, /§ 39/);
  assert.match(h.messung, /Gemessen wird/);
  assert.equal(RECHT.hecke('XX', 1.8), null);
  assert.equal(RECHT.hecke('HH', 1.8).kein, true);
});

test('what a building at the boundary may be: the numbers of the state', () => {
  const g = RECHT.grenzbau('RP');
  assert.deepEqual([g.min, g.faktor, g.wand, g.laenge, g.gesamt], [3, 0.4, 3.2, 12, 18]);
  assert.match(g.abstand.text, /mindestens 3 m/);
  assert.match(g.grenze.paragraf, /§ 8/);
  assert.equal(RECHT.grenzbau('HE').min, 2.5);
  assert.equal(RECHT.grenzbau('HE').laenge, undefined, 'Hesse names no length for one boundary');
  assert.equal(RECHT.grenzbau('XX'), null);
  for (const land of LAENDER) assert.ok(RECHT.grenzbau(land).wand >= 3 && RECHT.grenzbau(land).gesamt >= 15, land);
});

test('why a building may not stand at the boundary: a stove, a room to live in, too high, too big', () => {
  const w = (land, o) => RECHT.nichtAnGrenze(land, { hoehe: 2.4, laenge: 4, raum: 20, ...o });
  assert.equal(w('TH', {}), '');
  assert.match(w('TH', { feuer: true }), /Feuerstätte/);
  assert.match(w('TH', { aufenthalt: true }), /Aufenthaltsraum/);
  assert.match(w('TH', { hoehe: 3.4 }), /3 m/);
  assert.match(w('RP', { hoehe: 3.4 }), /3,2 m/);
  assert.equal(w('RP', { hoehe: 3.1 }), '');
  assert.match(w('NW', { raum: 40 }), /30 m³/);
  assert.equal(w('TH', { raum: 40 }), '');
  assert.match(w('BW', { hoehe: 2.9, laenge: 9 }), /25 m²/);
  assert.match(w('TH', { laenge: 10 }), /9 m/);
});

test('a shed with a stove or a room to live in needs a permit where only sheds without them are free', () => {
  const g = (land, o) => RECHT.hinweise(land, { ding: 'schuppen', abstand: 5, hoehe: 2.4, raum: 20, flaeche: 9, ...o }).filter(h => h.art === 'genehmigung');
  assert.equal(g('BB', {}).length, 0);
  assert.match(g('BB', { feuer: true })[0].text, /Feuerstätte/);
  assert.match(g('HE', { aufenthalt: true })[0].text, /Aufenthaltsraum/);
  assert.equal(g('BY', { feuer: true, aufenthalt: true }).length, 0, 'Bavaria: every building up to 75 m³');
});

test('three states have no distances for plants, and it says so', () => {
  for (const land of OHNE) {
    const a = RECHT.abstand(land, 'baum-sehr-stark');
    assert.equal(a.m, 0);
    assert.equal(a.kein, true);
    const H = RECHT.hinweise(land, { ding: 'baum', abstand: 0.5 });
    sauber(H, land);
    assert.match(H[0].text, /kein/i);
    assert.ok(!H.some(h => h.art === 'zu-nah'));
  }
});

test('Schleswig-Holstein: from 1.20 m on a third of the height', () => {
  const m = (was, hoehe) => RECHT.abstand('SH', was, { hoehe }).m;
  assert.equal(m('hecke-bis-1-5m', 1.2), 0);
  assert.equal(m('hecke-bis-2m', 1.8), 0.6);
  assert.equal(m('hecke-ueber-2m', 3), 1);
  assert.equal(m('baum-stark', 12), 4);
  const H = RECHT.hinweise('SH', { ding: 'hecke', hoehe: 3, abstand: 0.8 });
  sauber(H, 'SH hedge');
  assert.equal(H[0].art, 'zu-nah');
  assert.match(H[0].paragraf, /§ 37/);
});

test('every state has its numbers for the usual things of a garden', () => {
  for (const land of LAENDER)
    for (const o of [
      { ding: 'schuppen', hoehe: 2.4, laenge: 4, abstand: 0.5 },
      { ding: 'garage', hoehe: 2.4, laenge: 6, abstand: 0.5 },
      { ding: 'baum', hoehe: 12, abstand: 3 },
    ])
      assert.ok(!RECHT.hinweise(land, o).some(h => h.art === 'offen'), land + ' ' + JSON.stringify(RECHT.hinweise(land, o)));
});

test('what is not known is said, not guessed', () => {
  const H = RECHT.hinweise('SL', { ding: 'terrassendach', abstand: 4 });
  assert.ok(H.some(h => h.art === 'offen' && /Bauamt/.test(h.text)), JSON.stringify(H));
  const X = RECHT.hinweise(null, { ding: 'baum' });
  assert.equal(X.length, 1);
  assert.match(X[0].text, /Bundesland/);
});

test('a tree too near to the boundary: both numbers, the law, a link', () => {
  const p = pflanzen.arten.find(q => q.id === 'rotbuche'),
    H = RECHT.hinweise('HE', { ding: p, abstand: 2.5 });
  sauber(H, 'HE Rotbuche');
  assert.equal(H[0].art, 'zu-nah');
  assert.match(H[0].text, /Rotbuche/);
  assert.match(H[0].text, /4 m/);
  assert.match(H[0].text, /2,5 m/);
  assert.match(H[0].paragraf, /§ 38/);
  const gut = RECHT.hinweise('HE', { ding: p, abstand: 4.2 });
  assert.ok(!gut.some(h => h.art === 'zu-nah'));
  assert.match(gut[0].text, /4 m/);
});

test('a hedge is judged by its height', () => {
  for (const [hoehe, m] of [
    [0.9, 0.25],
    [1.4, 0.5],
    [1.9, 0.75],
  ]) {
    const H = RECHT.hinweise('RP', { ding: 'hecke', hoehe, abstand: 0.1 });
    assert.equal(H[0].art, 'zu-nah');
    assert.match(H[0].text, new RegExp(String(m).replace('.', ',') + ' m'), H[0].text);
  }
  assert.equal(RECHT.hinweise('RP', { ding: 'hecke', hoehe: 1.9, abstand: 0.8 }).some(h => h.art === 'zu-nah'), false);
});

test('a shed: at the boundary when it is low and short, else three metres off', () => {
  const s = (o, land = 'NW') => RECHT.hinweise(land, { ding: 'schuppen', hoehe: 2.4, laenge: 4, raum: 20, ...o });
  sauber(s({ abstand: 0 }), 'NW shed');
  assert.ok(!s({ abstand: 0 }).some(h => h.art === 'zu-nah'));
  const hoch = s({ abstand: 1, hoehe: 3.6 });
  assert.equal(hoch[0].art, 'zu-nah');
  assert.match(hoch[0].text, /3 m/);
  assert.ok(s({ abstand: 1, laenge: 11 }).some(h => h.art === 'zu-nah'), 'longer than nine metres');
  assert.ok(!s({ abstand: 3.5, hoehe: 3.6 }).some(h => h.art === 'zu-nah'));
  assert.ok(s({ abstand: 5, raum: 90 }).some(h => h.art === 'genehmigung' && /75 m³/.test(h.text)), 'needs a permit');
  assert.ok(!s({ abstand: 5, raum: 60 }).some(h => h.art === 'genehmigung'));
});

test('fence, roof over the terrace, pool', () => {
  assert.ok(RECHT.hinweise('SN', { ding: 'zaun', hoehe: 2.3 }).some(h => h.art === 'genehmigung' && /2 m/.test(h.text)));
  assert.ok(!RECHT.hinweise('SN', { ding: 'zaun', hoehe: 1.8 }).some(h => h.art === 'genehmigung'));
  assert.ok(RECHT.hinweise('SN', { ding: 'terrassendach', flaeche: 24, tiefe: 3.6, abstand: 5 }).some(h => h.art === 'genehmigung' && /Tiefe|tief/.test(h.text))); // prettier-ignore
  assert.ok(RECHT.hinweise('NW', { ding: 'becken', raum: 120 }).some(h => h.art === 'genehmigung' && /100 m³/.test(h.text)));
});

test('the planner’s own kinds of things are understood', () => {
  for (const [typ, kind] of [
    ['laube', 'schuppen'],
    ['sauna', 'schuppen'],
    ['gewaechshaus', 'gewaechshaus'],
    ['sitzpavillon', 'pavillon'],
    ['pergola', 'pergola'],
    ['anbau-veranda', 'terrassendach'],
    ['stabmatte', 'zaun'],
    ['trockenmauer', 'mauer'],
    ['wildhecke', 'hecke'],
    ['carport', 'garage'],
    ['pool', 'becken'],
  ])
    assert.equal(RECHT.kind(typ), kind, typ);
  assert.equal(RECHT.kind('nistkasten'), null);
  assert.deepEqual(RECHT.hinweise('HE', { ding: 'nistkasten' }), [], 'nobody needs a hint for a nesting box');
});

test('every state answers for every kind of thing, in whole sentences with a link', () => {
  for (const land of LAENDER)
    for (const ding of ['baum', 'strauch', 'hecke', 'obstbaum', 'schuppen', 'gewaechshaus', 'garage', 'terrassendach', 'pavillon', 'pergola', 'zaun', 'mauer', 'becken'])
      for (const abstand of [0, 1, 6])
        sauber(RECHT.hinweise(land, { ding, abstand, hoehe: 2.2, flaeche: 12, raum: 26, laenge: 4, tiefe: 3 }), `${land} ${ding} ${abstand}`);
});

test('general facts: deadline, farmland next door', () => {
  const F = RECHT.fakten('NW');
  assert.ok(F.length >= 3 && F.every(f => f.text && f.link && f.paragraf !== undefined));
  assert.deepEqual(RECHT.fakten('XX'), []);
});
