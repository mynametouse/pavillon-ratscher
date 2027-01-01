// allotments in the planner (src/entwurf, the rules of their sites: docs/features/kleingarten.md), every template on two of them: twelve by twenty-five metres with its hut at the back, and a
// narrow one with the hut in the middle. entwurf_schreber.test.mjs holds what fills the ground (a third for fruit and vegetables, one hut, no woodland trees), this one what stands round it and
// how one walks through it (Falko, 31.12.2026, F17: „Schrebergarten 300 m² nach den Regeln für Kleingärten … Jede Vorlage auf jedes legen, ansehen, nachbessern“)
// Run: node --test viz3/test/unit/planer_schrebergaerten.test.mjs       the plots: extra/entwurf/klein.mjs, the pictures: extra/entwurf/testfeld.mjs --klein --orte schreber
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DB, ENTWLAGE, GBFORM, GBIDEEN } from './planer_entwuerfe_hilfe.mjs';
import { alle } from './planer_kleine_hilfe.mjs';
import { aufWegen, engstelle, rundum } from '../../extra/entwurf/messen.mjs';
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
      for (const l of (D.klein.linien || []).filter(l => l.o && l.o.h)) assert.ok(l.o.h <= 1.25, `${wo}: ${l.name} ${l.o.h} m`); // prettier-ignore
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
