// What a card of a garden says (30.12.2026): one number of hours everywhere – the library said „2 h Pflege“ for „Skandinavisch“, the window „1,5 Std. Arbeit je Woche“, its list of numbers „eine
// Stunde“ –, and a sentence of its own for every garden: three in a row had said „So viel Fläche pflegt sich als Wiese und Waldrand fast von selbst.“
// (entwurf/entwurf_guete.js proWoche, pflege; entwurf_hier.js; gg/gg_ort.js ETWA). Run: node --test viz3/test/unit/entwurf_karten.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ENTGUETE } from '../../src/entwurf/entwurf_guete.js';
import { ENTHIER } from '../../src/entwurf/entwurf_hier.js';
import { ENTWURF } from '../../src/entwurf/entwurf.js';
import { ENTMUSTER } from '../../src/entwurf/entwurf_muster.js';
import { ENTWORTE } from '../../src/entwurf/entwurf_worte.js';
import { GBIDEEN } from '../../src/gbau/gb_ideen.js';
import { GGDATEN } from '../../src/gg/gg_dinge_daten.js';
import { GGORT } from '../../src/gg/gg_ort.js';
import { ENTWMOTOR } from '../../src/grund/entwuerfe/entw_motor.js';
import { ARTENNEU } from '../../src/grund/klima/arten_neu.js';
import { STANDORT } from '../../src/grund/klima/standort.js';
import { GPMODEL } from '../../src/gplan/gplan_model.js';
const lies = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8'),
  J = f => JSON.parse(lies(f)),
  P = '../../extra/pflanzen/dist/gartenplaner/',
  PFL = J(P + 'pflanzen.json'),
  DB = GPMODEL.index({ pflanzen: { ...PFL, arten: [...PFL.arten, ...ARTENNEU.arten] }, regeln: J(P + 'regeln.json'), gilden: J(P + 'gilden.json') }), // prettier-ignore
  // Falko's plot as the page reads it: with the lie of its land (with level ground two gardens come out another way than on the page, and their hours with them)
  ACHSE = 23.457,
  [c, s] = [Math.cos((ACHSE * Math.PI) / 180), Math.sin((ACHSE * Math.PI) / 180)],
  site = {
    ...GGORT.ort(J('./fixtures/garten_site0_echt.json'), { nach: (x, y) => [-1.2298 + x * c + y * s, -0.7766 - x * s + y * c], achse: ACHSE, ...GGORT.RATSCHER }), // prettier-ignore
    boden: J('./fixtures/garten_boden_echt.json'),
  };
GBIDEEN.dinge = GGDATEN;
STANDORT.hier({ ort: { ...GGORT.RATSCHER, bundesland: 'TH' } });
const alle = (S, haken, q = {}) => {
  const L = ENTWURF.lies(S, {});
  return ENTWURF.liste(L, {}).flatMap(a => {
    const D = ENTWURF.zeichne(L, a.K, {}, { ...haken, versuche: 1, ...q });
    return D ? [Object.assign(D, { eignung: a.wert, eignungSatz: a.warum, eignungEigen: a.eigen })] : [];
  });
};
let FALKO = null;
const falko = () => (FALKO = FALKO || alle(site, ENTWMOTOR.haken(site, DB)));

test('hours of care: in half hours, one source for number and words', () => {
  const { proWoche, pflege } = ENTGUETE;
  assert.deepEqual([3, 30, 45, 52, 53, 55, 140, 292, 330].map(proWoche), [0.5, 1, 1.5, 1.5, 2, 2, 4.5, 9.5, 11]);
  assert.equal(pflege(1.5), '1,5 h Pflege');
  assert.equal(pflege(2, 'woche'), '2 h Pflege je Woche');
  assert.equal(pflege(0.5, 'satz'), 'Rund eine halbe Stunde Pflege je Woche.');
  assert.equal(pflege(1, 'zahl'), 'Geschätzt eine Stunde in der Woche von April bis Oktober.');
  assert.equal(pflege(2.5, 'zahl'), 'Geschätzt 2,5 Stunden in der Woche von April bis Oktober.');
  // nobody else rounds hours or has words of his own for them
  for (const f of [
    'entwurf/entwurf.js',
    'entwurf/entwurf_fenster.js',
    'entwurf/entwurf_hier.js',
    'grund/entwurf_ein.js',
    'grund/entwuerfe/entw_motor.js',
    'gg/gg_ideen.js',
  ]) {
    // prettier-ignore
    const t = lies('../../src/' + f).replace(/^\s*\/\/.*$/gm, '');
    assert.ok(!/h Pflege|Stunden Pflege|Std\. Arbeit|Stunden in der Woche/.test(t), f + ' asks ENTGUETE.pflege');
  }
});

test("on Falko's plot a garden says the same hours on its card, in the window and in its numbers – and before it is drawn", () => {
  const fern = [];
  for (const D of falko()) {
    const h = D.guete.zahlen.stundenWoche,
      k = ENTWMOTOR.karte(D, site);
    assert.equal(k.stunden, h, D.K.id);
    assert.equal(D.guete.teile.find(t => t.id === 'arbeit').satz, ENTGUETE.pflege(h, 'zahl'), D.K.id);
    assert.equal(k.warum, ENTHIER.satz(D), D.K.id);
    // the table the library's cards say before anything is drawn: measured in the page (test/natur_vorlagen.py). Half an hour off means that it was measured before the engine drew it this
    // way – measure it anew; more than that is wrong
    const etwa = (GGORT.ETWA[D.K.id] || [])[1];
    assert.ok(Math.abs(etwa - h) <= 0.5, `${D.K.id}: its card says ${etwa} h, drawn it asks for ${h} h (gg/gg_ort.js ETWA)`); // prettier-ignore
    if (etwa !== h) fern.push(`${D.K.id} ${etwa} → ${h}`);
  }
  assert.ok(fern.length <= 2, 'GGORT.ETWA was measured too long ago: ' + fern.join(', '));
  if (fern.length) console.log('# GGORT.ETWA, to be measured anew: ' + fern.join(', '));
});

test('every card says something of its own about this plot, and its neighbours something else', () => {
  const V = ENTHIER.verteile(falko());
  assert.ok(V.length >= 16);
  assert.equal(new Set(V).size, V.length, 'no sentence twice in this garden');
  // the piece a garden is about comes first
  const von = id => V[falko().findIndex(D => D.K.id === id)];
  for (const [id, wort] of [
    ['skandinavisch', /Sauna/],
    ['wassergarten', /Teich/],
    ['selbstversorger', /Gemüse/],
    ['abendgarten', /Feuer/],
    ['haengematte', /Hängematte/],
    ['rosengarten', /Rosen/],
    ['tafelgarten', /Tafel/],
    ['kiesgarten', /Kies/],
  ])
    // prettier-ignore
    assert.match(von(id), wort, id);
  for (const ort of ['siedlung', 'reihenhaus', 'bauernhof', 'stadt', 'hang']) {
    const D = alle(ENTMUSTER.ort(ort), {}),
      S = ENTHIER.verteile(D);
    S.forEach((t, i) => {
      assert.ok(t && /[.!]$/.test(t) && !/undefined|NaN|[{}]|\b1 Stunden/.test(t) && t.length < 125, `${ort}: ${t}`);
      assert.ok(i < 1 || t !== S[i - 1], `${ort}: twice in a row: ${t}`);
      // (seventy square metres have only so much to tell)
      assert.ok(i < 2 || ort === 'stadt' || t !== S[i - 2], `${ort}: again after one card: ${t}`);
    });
  }
});

test('each of these sentences has its English', () => {
  const EN = J('../../extra/entwurf/englisch.json'),
    text = lies('../../src/entwurf/entwurf_hier.js').replace(/^\s*\/\/.*$/gm, '') + lies('../../src/entwurf/entwurf_orte.js') + lies('../../src/entwurf/entwurf_guete.js').match(/function pflege[\s\S]*?\n  }\n/)[0], // prettier-ignore
    S = [...text.matchAll(/'([A-ZÄÖÜ{][^'\n]*(?: [^'\n]*)+[.]|\{h\} h Pflege[^']*)'/g)].map(m => m[1]);
  assert.ok(S.length > 30, String(S.length));
  assert.deepEqual(S.filter(x => !EN[x]), []); // prettier-ignore
  assert.equal(ENTWORTE.T('In der Mitte bleiben {m2} m² Rasen frei.', { m2: 120 }), 'In der Mitte bleiben 120 m² Rasen frei.'); // prettier-ignore
});
