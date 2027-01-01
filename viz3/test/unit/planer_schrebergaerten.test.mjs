// allotments in the planner (src/entwurf, the rules of their sites: docs/features/kleingarten.md), every template on two of them: twelve by twenty-five metres with its hut at the back, and a
// narrow one with the hut in the middle. entwurf_schreber.test.mjs holds what fills the ground (a third for fruit and vegetables, one hut, no woodland trees), this one what stands round it and
// how one walks through it (Falko, 31.12.2026, F17: „Schrebergarten 300 m² nach den Regeln für Kleingärten … Jede Vorlage auf jedes legen, ansehen, nachbessern“)
// Run: node --test viz3/test/unit/planer_schrebergaerten.test.mjs       the plots: extra/entwurf/klein.mjs, the pictures: extra/entwurf/testfeld.mjs --klein --orte schreber
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DB, ENTWLAGE, GBFORM, GBIDEEN } from './planer_entwuerfe_hilfe.mjs';
import { alle } from './planer_kleine_hilfe.mjs';
import { anders, aufWegen, engstelle, muster, rundum } from '../../extra/entwurf/messen.mjs';
const ORTE = ['schreber-laube', 'schreber-lang'],
  zaun = D => (D.klein.linien || []).filter(q => q.rand),
  weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test('one fence goes round, as low as the gardens next door may ask, with a gate where the way comes in; behind it stand berries, no clipped hedge', () => {
  for (const ort of ORTE)
    for (const { wo, D, site, I } of alle(ort)) {
      const r = rundum(D, site, I),
        tore = zaun(D).filter(q => q.o.tor),
        q = tore[0];
      assert.ok(r.zu > 0.97 && r.offen < 0.5, `${wo}: ${Math.round(100 * r.zu)} %, ${r.offen} m open in one piece`);
      assert.equal(tore.length, 1, `${wo}: one gate`);
      // (its place along the line is where the gate of the site is)
      const ab = GBFORM.kurve(q.L.map(p => p.slice()), false, 0.1); // prettier-ignore
      let s = 0,
        i = 1;
      while (i < ab.length - 1 && s < q.o.tor) s += weit(ab[i - 1], ab[i++]);
      assert.ok(weit(ab[i], site.gate) < 0.6, `${wo}: the gate hangs ${weit(ab[i], site.gate).toFixed(1)} m beside the way in`); // prettier-ignore
      // Berlin 1.25 m, Hannover 1.20 m, Frankfurt 0.80 m along the ways: nothing in it stands higher, and it is said that the rule of one's own site holds
      // (a string of lights hangs in the air)
      for (const l of (D.klein.linien || []).filter(l => l.o && l.o.h && !l.luft)) assert.ok(l.o.h <= 1.25, `${wo}: ${l.name} ${l.o.h} m`); // prettier-ignore
      const satz = D.text.warum.find(w => /zaun/i.test(w.was));
      assert.ok(satz && /Üblich sind/.test(satz.satz) && /es gilt die deiner Anlage/.test(satz.satz), `${wo}: ${satz && satz.satz}`); // prettier-ignore
      assert.ok(
        D.hecken.every(h => h.art === 'beeren' || h.h < 0.6),
        `${wo}: ${D.hecken.map(h => h.art)}`
      );
    }
});

test('a side that has its hedge or fence today gets no second one', () => {
  const linien = [{ id: 'h1', typ: 'hecke-frei', L: [[-5.6, -0.4], [-5.6, -24.6]], b: 0.6 }]; // prettier-ignore
  for (const { wo, D, site, I } of alle(
    'schreber-laube',
    {},
    { dazu: { linien }, nur: ['naturgarten', 'modern', 'rosengarten'] }
  )) {
    // prettier-ignore
    const neben = zaun(D).flatMap(q => GBFORM.kurve(q.L.map(p => p.slice()), false, 0.3)).filter(p => p[0] < -5 && p[1] < -1 && p[1] > -24); // prettier-ignore
    assert.equal(neben.length, 0, `${wo}: a fence beside the hedge at ${neben[0]}`);
    assert.ok(rundum(D, site, I).zu > 0.95, `${wo}: closed on the other sides`);
  }
});

test('one comes to the hut, to the beds and to the compost with a wheelbarrow, and no bed lies on the way', () => {
  for (const ort of ORTE)
    for (const { wo, D, site, I } of alle(ort)) {
      const w = aufWegen(D),
        e = engstelle(D, site, I);
      assert.ok(w.hecke < 0.3 && w.beet < 0.5, `${wo}: ${w.hecke} m of hedge, ${w.beet.toFixed(1)} m of bed on a way`);
      assert.ok(!e || e.b > 0.9, `${wo}: ${e && e.b.toFixed(2)} m wide at ${e && e.p}`);
    }
});

test('the advisers have nothing to object to', () => {
  // (a greenhouse two and a half metres from the border is allowed there, and that is said)
  for (const ort of ORTE)
    for (const { wo, site, I } of alle(ort))
      assert.deepEqual(GBIDEEN.pruefe(I, site, ENTWLAGE.recht(DB, 'BY'), { echt: true }).filter(w => !w.ok && w.k !== 'grenze-ok').map(w => w.text), [], wo); // prettier-ignore
});

// made-up allotments by the number (extra/entwurf/klein.mjs kolonie): 5 the gate behind the hut, 11 the smallest of them, 16 a way of today round a corner, 33 a wide one
const KOLONIE = [5, 11, 16, 33].map(n => 'kolonie:' + n),
  SITZ = D => ['ziel', 'feuer', 'baumplatz', 'hofbaum', 'haeuschen'].some(k => D.raum[k]),
  m2 = (D, art) => D.flaechen.filter(f => f.art === art).reduce((s, f) => s + f.m2, 0);

test('every theme is drawn for any allotment: with vegetables, a second seat and compost, a way to each of them, and the way of today where it was', () => {
  for (const ort of KOLONIE)
    for (const { wo, D, site } of alle(ort)) {
      assert.ok(D.gezeichnet, `${wo}: a plan of its own`);
      assert.ok(D.raum.kueche && SITZ(D) && D.klein.werk, `${wo}: ${Object.keys(D.raum)}`);
      assert.deepEqual(D.guete.maengel.filter(m => /kein Weg|Sitzplatz|Gemüse/.test(m)), [], wo); // prettier-ignore
      assert.equal(D.flaechen.filter(f => f.bestand && f.linie).length, (site.wege || []).length, `${wo}: the way of today`); // prettier-ignore
      assert.ok(m2(D, 'wasser') <= 8.3, `${wo}: ${m2(D, 'wasser')} m² of water`);
    }
});

test('seventeen themes are seventeen gardens', () => {
  for (const ort of ['schreber-laube', 'kolonie:33']) {
    const A = alle(ort).map(({ wo, id, D }) => ({ wo, id, M: muster(D) }));
    assert.equal(A.length, 17);
    // (the hut, its terrace, the hedge of berries and the way from the gate are the same for all of them: what differs is the middle)
    const V = A.flatMap((a, i) => A.slice(i + 1).map(b => ({ v: anders(a.M, b.M), wo: `${a.wo} and ${b.id}` })));
    for (const { v, wo } of V) assert.ok(v > 0.06, `${wo}: only ${Math.round(100 * v)} % differ`);
    assert.ok(V.reduce((s, e) => s + e.v, 0) / V.length > 0.2, `${ort}: ${V.length} pairs`);
  }
});

test('what somebody asks for gets its place: sand, water, a fire, a greenhouse of six square metres; no open water with small children', () => {
  const glas = D => D.klein.sachen.filter(s => s.typ === 'gewaechshaus');
  let fehlt = 0;
  for (const { wo, D } of alle('schreber-laube', { wofuer: ['spiel', 'wasser', 'feuer'], haus: 'gewaechs' })) {
    assert.ok(glas(D).length === 1 && glas(D)[0].w * glas(D)[0].d <= 6, `${wo}: ${glas(D).length} greenhouses`);
    // (everything at once is much for 190 m²: where no place is left, that is said)
    for (const [k, wort] of Object.entries({ spiel: /Spiel|Kinder/, wasser: /Wasser|Teich/, feuer: /Feuer/ }))
      if (!D.raum[k]) assert.ok(++fehlt && D.guete.maengel.some(m => wort.test(m)), `${wo}: no word about ${k}`);
    assert.ok(D.raum.kueche, `${wo}: and there are still vegetables`);
  }
  assert.ok(fehlt <= 8, `${fehlt} of 51 wishes without a place`);
  // (the islands of a gravel garden are too narrow for a box of sand on this plot, and that is said)
  for (const { wo, id, D } of alle('kolonie:33', { wer: ['kinder'] }))
    assert.ok((D.raum.spiel || (id === 'kiesgarten' && D.guete.maengel.some(m => /Spielplatz/.test(m)))) && !m2(D, 'wasser'), `${wo}: ${Object.keys(D.raum)}`); // prettier-ignore
  // a second house is not allowed there, and that is said
  const [{ D }] = alle('schreber-laube', { haus: 'sauna' }, { nur: ['modern'] });
  assert.ok(D.guete.maengel.some(m => /Bundeskleingartengesetz/.test(m)) && !D.raum.haeuschen, D.guete.maengel.join(' ')); // prettier-ignore
});
