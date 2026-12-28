// entwurf_wuensche (src/entwurf/): what somebody would like to do in the garden. Every wish that is offered for a plot comes true there when it is the only one; several at once come true
// as far as there is room, the smaller ones as what they are about (a hammock needs four metres, not nine); and what finds none is named in a sentence.
// Run: node --test viz3/test/unit/entwurf_wuensche.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ENTWURF } from '../../src/entwurf/entwurf.js';
import { ENTWUNSCH } from '../../src/entwurf/entwurf_wuensche.js';
import { ENTFRAGEN } from '../../src/entwurf/entwurf_fragen.js';
import { ENTECKEN } from '../../src/entwurf/entwurf_ecken.js';
import { ENTECKBILD } from '../../src/entwurf/entwurf_eckbild.js';
import { ENTVORLAGEN } from '../../src/entwurf/entwurf_vorlagen.js';
import { FELD } from '../../extra/entwurf/gelaende.mjs';

const LAGE = new Map(),
  lage = ort => LAGE.get(ort) || LAGE.set(ort, ENTWURF.lies(FELD[ort](), {})).get(ort),
  garten = (ort, wuensche, mehr = {}) => {
    const L = lage(ort),
      A = { wuensche, ...mehr };
    return ENTWURF.zeichne(L, ENTVORLAGEN.fuer(L, A)[0].K, A, { versuche: 2 });
  },
  sagt = (D, id) => D.guete.maengel.some(s => new RegExp(((ENTECKEN.finde((ENTWUNSCH.finde(id) || {}).ecke) || {}).name || 'Platz').slice(0, 9)).test(s)); // prettier-ignore

test('the list: every wish has one name, a photo of its own and something that comes of it', () => {
  const ids = ENTWUNSCH.LISTE.map(w => w.id);
  assert.equal(new Set(ids).size, ids.length);
  const OHNE = ['gewaechs', 'huehner', 'schafe', 'acker'];
  for (const w of ENTWUNSCH.LISTE) {
    assert.ok(w.name.length <= 32, w.name + ': too long for a tile');
    assert.ok(w.ecke || w.raum || w.haus || w.teil || w.tu, w.id + ' does nothing');
    if (w.ecke) assert.ok(ENTECKEN.finde(w.ecke), w.id + ' names no corner');
    const [art, id] = w.foto,
      datei = `${art === 'thema' ? 'v' : art === 'ecke' ? 'ecke' : 'w'}-${id}`;
    for (const wann of ['tag', 'abend'])
      assert.ok(OHNE.includes(w.id) || fs.existsSync(new URL(`../../planer/beispiele/bilder/${datei}-${wann}.webp`, import.meta.url)), datei + '-' + wann); // prettier-ignore
  }
});

test('the smallest form of a corner is drawn from the same things as the corner', () => {
  for (const id of Object.keys(ENTECKEN.KERN)) {
    const [klein, , kern] = ENTECKBILD[id];
    assert.ok(kern && kern.teile.length, id);
    assert.ok(kern.r < klein.r * 0.72, `${id}: ${kern.r} of ${klein.r} m`);
  }
});

for (const [name, orte] of [
  ['small', ['siedlung', 'sued', 'doppelhaus', 'schrebergarten']],
  ['on a slope', ['hang', 'hang900-auf30']],
  ['large', ['land3000', 'hang2500-ab15']],
])
  test('every wish that is offered comes true: ' + name, () => {
    for (const ort of orte) {
      const L = lage(ort),
        offen = [];
      for (const w of ENTWUNSCH.fuer(L)) {
        const D = garten(ort, [w.id]);
        if (!ENTWUNSCH.da(D, w.id)) {
          offen.push(w.id);
          assert.ok(sagt(D, w.id), `${ort}: „${w.name}“ is missing, and nobody says so: ${D.guete.maengel.join(' ')}`);
        }
      }
      assert.ok(offen.length <= 1, `${ort}: ${offen.join(', ')}`);
    }
  });

test('several wishes at once find their places, or a sentence says which one does not', () => {
  for (const [ort, w, fehlt] of [
    ['siedlung', ['feuer', 'gemuese', 'spiel', 'matte', 'sauna'], 0],
    ['sued', ['tafel', 'gemuese', 'lesen', 'blumen', 'matte'], 0],
    ['hinten', ['grill', 'sterne', 'matte', 'lesen'], 0],
    ['doppelhaus', ['grill', 'matte', 'feuer', 'gemuese', 'spiel'], 1],
    ['hang900-auf30', ['abend', 'lesen', 'tafel', 'feuer'], 0],
    ['land3000', ['huehner', 'gemuese', 'sauna', 'feuer', 'schafe', 'wasser'], 0],
    ['stadt', ['morgen', 'gemuese'], 0],
  ]) {
    const D = garten(ort, w),
      ohne = w.filter(id => !ENTWUNSCH.da(D, id));
    assert.ok(ohne.length <= fehlt, `${ort}: ${ohne.join(', ')} missing. ${D.guete.maengel.join(' ')}`);
    for (const id of ohne) assert.ok(sagt(D, id), `${ort}: nobody says that „${id}“ is missing`);
  }
});

test('one wish more leaves the garden as it is and puts its place into it', () => {
  const L = lage('siedlung'),
    A = { wuensche: ['gemuese', 'feuer'] },
    K = ENTVORLAGEN.fuer(L, A)[0].K,
    D = ENTWURF.zeichne(L, K, A, { versuche: 4 }),
    E = ENTWURF.zeichne(L, K, { wuensche: ['gemuese', 'feuer', 'matte'] }, { variante: D.o }); // prettier-ignore
  assert.ok(ENTWUNSCH.da(E, 'matte') && ENTWUNSCH.da(E, 'feuer') && ENTWUNSCH.da(E, 'gemuese'));
  const was = (X, k) => (X.art[k] ? X.flaechen[X.art[k] - 1].id : '-');
  let [anders, alle] = [0, 0];
  for (let k = 0; k < L.R.n; k++) if (L.frei[k]) (alle++, was(D, k) !== was(E, k) && anders++);
  assert.ok(anders < 0.35 * alle, `${Math.round((100 * anders) / alle)} % of the garden is something else now`);
});

test('answers given before there were wishes still count', () => {
  assert.deepEqual(ENTWUNSCH.ausAlt({ wofuer: ['gemuese', 'feuer'], haus: 'sauna', stil: 'x' }), { stil: 'x', wuensche: ['gemuese', 'feuer', 'sauna'] }); // prettier-ignore
  assert.ok(!ENTFRAGEN.FRAGEN.find(f => f.id === 'wuensche').alt);
});
