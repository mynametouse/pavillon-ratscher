// V56 (Falko, 28.12.2026, 15:52: „Ich hätte gerne eine Vorlagenbibliothek … und es sollten keine doppelt erstellt werden“): the one library of gardens (src/entwurf/entwurf_vorlagen.js).
// Every theme once, nothing of the three collections before it lost; all of them fit Falko's own plot as it is today, and the advisers of the program have nothing against one.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GGORT } from '../../src/gg/gg_ort.js';
import { ENTVORLAGEN } from '../../src/entwurf/entwurf_vorlagen.js';
import { ENTKONZEPT } from '../../src/entwurf/entwurf_konzept.js';
import { ENTECKEN } from '../../src/entwurf/entwurf_ecken.js';
import { ENTPFLANZ } from '../../src/entwurf/entwurf_pflanzung.js';
import { ENTWURF } from '../../src/entwurf/entwurf.js';
import { GBIDEEN } from '../../src/gbau/gb_ideen.js';
import { GBSZENEN } from '../../src/gbau/gb_szenen.js';
import { ENTWLAGE } from '../../src/grund/entwuerfe/entw_lage.js';
import { ENTWMOTOR } from '../../src/grund/entwuerfe/entw_motor.js';
import { ARTENNEU } from '../../src/grund/klima/arten_neu.js';
import { STANDORT } from '../../src/grund/klima/standort.js';
import { GGDATEN } from '../../src/gg/gg_dinge_daten.js';
import { GPMODEL } from '../../src/gplan/gplan_model.js';
const J = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8')),
  P = '../../extra/pflanzen/dist/gartenplaner/',
  PFL = J(P + 'pflanzen.json'), // (with the sixty of grund/klima/arten_neu.js, as gplan/gplan.js puts them together)
  DB = GPMODEL.index({ pflanzen: { ...PFL, arten: [...PFL.arten, ...ARTENNEU.arten] }, regeln: J(P + 'regeln.json'), gilden: J(P + 'gilden.json') }), // prettier-ignore
  ACHSE = 23.457, // (core/gartenrahmen.js LAGE with ?lage=echt, as in natur_entwurf.test.mjs)
  [c, s] = [Math.cos((ACHSE * Math.PI) / 180), Math.sin((ACHSE * Math.PI) / 180)],
  site = GGORT.ort(J('./fixtures/garten_site0_echt.json'), {
    nach: (x, y) => [-1.2298 + x * c + y * s, -0.7766 - x * s + y * c],
    achse: ACHSE,
    hoehe: () => 0,
    ...GGORT.RATSCHER,
  }),
  V = ENTVORLAGEN.LISTE,
  // (V57: a court, a narrow garden, a hollow for the rain are offered where the plot is one for them: this garden is none)
  HIER = V.filter(v => !v.passt || v.passt(ENTWURF.lies(site, {})));
GBIDEEN.dinge = GGDATEN;
STANDORT.hier({ ort: { ...GGORT.RATSCHER, bundesland: 'TH' } });

test('every card has its two photos, its price and its hours before anything is drawn', () => {
  assert.equal(GGORT.FOTOS, true);
  assert.deepEqual(Object.keys(GGORT.ETWA).sort(), HIER.map(v => v.id).sort());
  assert.ok(HIER.length >= 16, HIER.length + ' for this garden');
  for (const v of HIER) {
    const [preis, stunden] = GGORT.ETWA[v.id];
    assert.ok(preis > 5000 && preis < 60000 && stunden >= 1 && stunden <= 8, v.id);
    for (const z of ['tag', 'abend']) {
      const b = fs.readFileSync(new URL(`../../extra/natur-v56/dist/gaerten/v-${v.id}-${z}.jpg`, import.meta.url));
      assert.ok(
        b.readUInt16BE(0) === 0xffd8 && b.length > 15000 && b.length < 110000,
        `${v.id} ${z}: ${b.length} bytes`
      );
    }
  }
});

test('one library: every theme once, whole, made of what the program knows', () => {
  assert.ok(V.length >= 14 && V.length <= 22, `${V.length} templates`);
  assert.equal(new Set(V.map(v => v.id)).size, V.length);
  assert.equal(new Set(V.map(v => v.name.toLowerCase())).size, V.length);
  // (two templates about the same thing are one: the first corner and the lines are not the same twice)
  const kern = V.map(v => (v.ecken || [['']])[0][0] + '|' + v.formen[0][0] + '|' + (v.pflanz.sonne || [])[0]);
  assert.equal(new Set(kern).size, V.length, kern.join(' '));
  const formen = new Set(ENTKONZEPT.KONZEPTE.map(k => k.id)),
    kennt = id => DB.byId.has(id) && ENTPFLANZ.GEHOELZ.has(id);
  for (const v of V) {
    assert.ok(v.kurz && v.idee && /[.!]$/.test(v.idee) && v.such, v.id + ' says what it is about');
    assert.ok(v.formen.length && v.formen.every(([f, w]) => formen.has(f) && w > 0.5 && w <= 1), v.id);
    assert.ok(
      (v.ecken || []).every(([e, m2]) => ENTECKEN.finde(e) && GBSZENEN.LISTE.some(z => z.id === e) && m2 > 0),
      v.id
    );
    for (const w of ['haus', 'rand', 'hain', 'strauch'])
      for (const id of v.pflanz[w] || []) assert.ok(kennt(id), `${v.id}: ${id}`);
    assert.ok(v.licht && v.licht.abstand > 4 && v.licht.max >= 4, v.id + ' has its lights');
    // (those of V57 came after the old collections: the generator there knows no garden like them)
    assert.ok(
      /^(kiesgarten|regengarten|gartenzimmer|hof)$/.test(v.id) !== !!GBIDEEN.D.gestalt((v.alt || {}).fertig || (v.alt || {}).stil), // prettier-ignore
      v.id + ' is drawn by the old generator, too, where a building may give way'
    );
  }
});

test('nothing is lost: every garden there was before is found by its name', () => {
  const da = V.map(v => `${v.name} ${v.amBach || ''} ${v.such}`.toLowerCase()),
    alt = [
      ...(GBIDEEN.D.GAERTEN || []).map(g => g.name),
      ...GBIDEEN.D.GESTALT.map(g => g.name),
      ...ENTKONZEPT.KONZEPTE.map(k => k.name),
    ],
    fehlt = alt.filter(n => !da.some(t => t.includes(n.toLowerCase())));
  assert.ok(alt.length >= 25, `${alt.length} names`);
  assert.deepEqual(fehlt, []);
});

test('all of them fit this garden: each with what it is about, and no adviser has anything against it', () => {
  const L = ENTWURF.lies(site, {}),
    haken = ENTWMOTOR.haken(site, DB),
    recht = ENTWLAGE.recht(DB, 'TH'),
    // (notes that come with a thing itself, as in test/natur_vorlagen.py)
    dabei = new Set(['aussenbereich', 'ofen', 'feuer-regel', 'frost', 'ufer-frei', 'strauch-heute', 'boden', 'schutz']),
    hinweise = [];
  const W = ENTWURF.liste(L, {});
  assert.deepEqual(W.map(a => a.K.id).sort(), HIER.map(v => v.id).sort());
  for (const { K } of W) {
    const D = ENTWURF.zeichne(L, K, {}, { ...haken, streng: true, versuche: 1 });
    assert.ok(D, K.id + ' has room here');
    const I = ENTWMOTOR.idee(D, site),
      v = ENTVORLAGEN.finde(K.id);
    assert.ok(D.guete.punkte >= 74, `${K.id}: ${D.guete.punkte}`);
    assert.ok(
      v.ecken.some(([e]) => I.items.some(it => it.st === 'ent-ecke-' + e)),
      `${K.id}: one of ${v.ecken.map(e => e[0])} is there`
    );
    // … nothing on the small things of today, one table on the terrace
    for (const w of GBIDEEN.pruefe(I, site, recht, { alter: [0, 10] })) {
      if (!/warn|hint/.test(w.lvl) || dabei.has(w.k)) continue;
      assert.notEqual(w.lvl, 'warn', `${K.id}: ${w.text}`);
      hinweise.push(`${K.id} ${w.k}: ${w.text}`);
    }
    // what the card says before anything is drawn is there for each (measured in the page: test/natur_vorlagen.py)
    const [eur, std] = GGORT.ETWA[K.id] || [];
    assert.ok(eur > 3000 && std > 0, K.id + ' in GGORT.ETWA');
    assert.ok(
      Math.abs(std - D.guete.zahlen.stundenWoche) <= 1,
      `${K.id}: ${std} h on its card, ${D.guete.zahlen.stundenWoche} h drawn`
    );
  }
  assert.ok(hinweise.length <= 6, `${hinweise.length} hints:\n` + hinweise.join('\n'));
});

test('a wish moves them, another plot sorts them anew', () => {
  const L = ENTWURF.lies(site, {}),
    ids = a => ENTWURF.liste(L, a).map(q => q.K.id);
  assert.ok(ids({ wofuer: ['gemuese'] }).indexOf('selbstversorger') <= ids({}).indexOf('selbstversorger'));
  assert.ok(ids({ wer: ['kinder'] }).indexOf('familiengarten') <= 2, ids({ wer: ['kinder'] }).join(' '));
  // the lines somebody likes
  for (const { K } of ENTWURF.liste(L, { form: ['gerade'] }))
    assert.ok(ENTVORLAGEN.LINIEN.gerade.includes(K.form), `${K.id}: ${K.form}`);
});
