// v27-wissen: the knowledge behind the forest garden (viz3/extra/waldgarten/dist/gartenplaner/waldgarten.json) without a browser. Its form is checked by
// gplan/gp_waldgarten_schema.js (v27-netz); here: that it says the same as the rest of the planner, names its sources and never sells hearsay as knowledge.
// Run: node --test viz3/test/unit/v27_wissen.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GPMODEL as M } from '../../src/gplan/gplan_model.js';
const J = n => JSON.parse(readFileSync(new URL('../../extra/' + n, import.meta.url), 'utf8'));
const W = J('waldgarten/dist/gartenplaner/waldgarten.json'),
  P = J('pflanzen/dist/gartenplaner/pflanzen.json'),
  alle = Object.entries(W.arten);

test('every plant of the planner has its entry, with layer, root, light and a source', () => {
  for (const p of P.arten) {
    const w = W.arten[p.id];
    assert.ok(w, p.id);
    assert.ok(w.stockwerk && w.wurzel && w.licht.braucht_h[0] <= w.licht.braucht_h[1], p.id);
    // what wants shade in the one file does not want the full sun in the other
    if (!p.licht.includes('sonne')) assert.ok(w.licht.braucht_h[0] <= 3 && w.licht.vertraegt_schatten >= 2, p.id);
    if (p.licht.includes('schatten')) assert.ok(w.licht.braucht_h[0] <= 2 && w.licht.vertraegt_schatten >= 2, p.id);
    assert.equal(!!(w.gibt && w.gibt.stickstoff_g_m2), p.funktionen.includes('stickstoff'), p.id + ': nitrogen');
  }
});

test('the kilos of a plant are those of the ten-year page and of the harvest by hand', () => {
  for (const p of P.arten) {
    const s = (W.arten[p.id].isst || [])[0];
    if (!s || !p.ernte) continue;
    const mitte = (s.kg_reif[0] + s.kg_reif[1]) / 2;
    assert.ok(Math.abs(mitte - M.kgFull(p)) <= 0.021 + 0.02 * mitte, `${p.id}: ${mitte} here, ${M.kgFull(p)} there`);
    if (Array.isArray(p.ernte.kg_jahr)) assert.deepEqual(p.ernte.kg_jahr, s.kg_reif, p.id);
    // picked in the months the plant data say (a flower or a leaf besides the fruit has months of its own)
    for (const m of s.monate) assert.ok(M.inMonths(m, p.ernte.monate), `${p.id}: month ${m}`);
  }
});

test('protein and energy fit together, nothing keeps longer than it can', () => {
  for (const [id, w] of alle)
    for (const s of w.isst || []) {
      if (s.kcal_100g === undefined) continue;
      assert.ok(s.eiweiss_100g * 4 <= s.kcal_100g * 1.3, id);
      assert.ok(s.kcal_100g < 120 || s.kg_reif[1] <= 30, id + ': that much of it would feed a village');
      assert.ok(s.lagert_monate <= 24, id);
    }
});

test('sources: every one named is there, every one there is used; what nobody looked up says so', () => {
  const da = new Set(Object.keys(W.quellen)),
    benutzt = new Set(
      [...alle.map(q => q[1]), ...W.beziehungen, ...Object.values(W.tiere), ...W.warnungen, W.boden].flatMap(
        q => q.quellen
      )
    );
  assert.deepEqual(
    [...benutzt].filter(k => !da.has(k)),
    []
  );
  assert.deepEqual(
    [...da].filter(k => !benutzt.has(k)),
    []
  );
  for (const [k, q] of Object.entries(W.quellen)) {
    assert.ok(q.titel, k);
    if (k !== 'fachwissen') assert.ok(/^https?:\/\/\S+$/.test(q.url) && /^\d{4}-\d\d-\d\d$/.test(q.abgerufen), k);
  }
  // „gut“ needs something that was read
  for (const b of W.beziehungen)
    if (b.beleg === 'gut')
      assert.ok(
        b.quellen.some(k => k !== 'fachwissen'),
        b.a + ' → ' + b.b
      );
});

test('sentences: whole, short, plain; what is disputed says it in words', () => {
  const S = [
    ...W.beziehungen.map(b => [b.a + ' → ' + b.b, b.satz]),
    ...alle.filter(q => q[1].satz).map(q => [q[0], q[1].satz]),
    ...alle.flatMap(([id, w]) => (w.isst || []).filter(q => q.satz).map(q => [id, q.satz])),
    ...Object.entries(W.tiere).flatMap(([k, t]) => [
      [k, t.nuetzt],
      [k, t.satz],
    ]),
    ...W.warnungen.map(w => [w.was, w.satz]),
  ];
  for (const [wo, s] of S) {
    assert.match(s, /^[A-ZÄÖÜ].*[.!]$/, wo + ': ' + s);
    assert.ok(s.length <= 260, `${wo}: ${s.length} characters`);
    assert.doesNotMatch(s, /undefined|NaN|\bheilt\b|gegen Krebs|™|®| {2}|den es gibt|garantiert/, wo);
  }
  for (const b of W.beziehungen)
    if (b.beleg === 'umstritten') assert.match(b.satz, /umstritten|nicht belegt/, b.a + ' → ' + b.b);
});

test('the exact one stands before the group: whoever reads from above finds the closest sentence first', () => {
  const ids = new Set(alle.map(q => q[0])),
    rang = v =>
      v === '*' ? 4 : ids.has(v) ? 0 : v.startsWith('gattung:') ? 2 : /:|^(stickstoff|obstbaum|rasen)$/.test(v) ? 3 : 1,
    R = W.beziehungen.map(b => rang(b.a) + rang(b.b));
  for (let i = 1; i < R.length; i++) assert.ok(R[i] >= R[i - 1], W.beziehungen[i].a + ' → ' + W.beziehungen[i].b);
});

test('poison and look-alikes are named where one eats', () => {
  const text = id => JSON.stringify(W.arten[id]) + JSON.stringify(P.arten.find(p => p.id === id) || {});
  for (const [id, wort] of [
    ['baerlauch', /Maiglöckchen.*Herbstzeitlose/],
    ['holunder', /gekocht/],
    ['buschbohne', /giftig/],
    ['eibe', /giftig/],
    ['liguster', /giftig/],
    ['pfaffenhuetchen', /giftig/],
    ['rhabarber', /Blätter nicht essen/],
    ['kartoffel', /giftig/],
    ['tomate', /giftig/],
    ['austernseitling', /giftige Pilze/],
    ['shiitake', /giftige Pilze/],
    ['thuja', /Ziegen und Pferde/],
    ['robinie', /Ziegen und Pferde/],
    ['faulbaum', /giftig/],
    ['akelei', /[Gg]iftig/],
    ['giersch', /Schierling/],
    ['suessdolde', /Schierling/],
    ['straussenfarn', /Ziegen/],
    ['narzisse', /giftig.*Schnittlauch/],
    ['feuerbohne', /Roh giftig/],
    ['mahonie', /Nur die Früchte/],
    ['sauerampfer', /Aronstab/],
    ['taglilie', /Katzen/],
    ['aprikose', /Blausäure/],
  ])
    assert.match(text(id), wort, id);
  for (const wort of [/Bärenklau/, /Goldregen/, /Narzissen/, /Farne/, /Pilze/, /Bohnen/])
    assert.ok(
      W.warnungen.some(w => wort.test(w.was)),
      String(wort)
    );
  const gift = W.warnungen.find(w => /Goldregen/.test(w.was)).satz;
  for (const wort of 'Eibe Efeu Pfaffenhütchen Liguster Akelei Thuja Robinie Faulbaum Schneeball Ziegen Pferden'.split(
    ' '
  ))
    assert.ok(gift.includes(wort), wort);
  // the sheathed woodtuft stays out: the deadly funeral bell looks like it and grows on inoculated logs, too; only the warning names it
  assert.ok(!W.arten.stockschwaemmchen);
  assert.doesNotMatch(JSON.stringify([W.arten, W.beziehungen, W.tiere]), /stockschw/i);
  assert.match(W.warnungen.find(w => w.was === 'Pilze').satz, /Gift-Häubling/);
  // a fern nobody named (the planned beds draw one) is never food, whatever the ostrich fern gives
  assert.ok(W.arten.farn && !W.arten.farn.isst && /giftig/.test(W.arten.farn.satz));
});

test('what the planner has no plant for says its own name', () => {
  const da = new Set(P.arten.map(p => p.id)),
    ohne = alle.filter(([id]) => !da.has(id));
  assert.ok(ohne.length >= 20);
  for (const [id, w] of ohne) assert.match(w.name || '', /^[A-ZÄÖÜ][a-zäöüß]+/, id);
});
