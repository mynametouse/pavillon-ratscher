// v26-fluss: what is worked out beside the page is what the page itself would work out (src/lazy/entwurf.js), and what was made faster gives the same.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
import { GPMODEL } from '../../src/gplan/gplan_model.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBWEG } from '../../src/gbau/gb_weg.js';
import { GBBAUSATZ } from '../../src/gbau/gb_bausatz.js';
import { GBWIESENBILD } from '../../src/gbau/gb_wiesenbild.js';
import { GBIDEEN } from '../../src/gbau/gb_ideen.js';
import { GBIDBLICK } from '../../src/gbau/gb_ideen_blick.js';
import { mach } from '../../src/lazy/entwurf.js';

const lies = p => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8')),
  PF = '../../extra/pflanzen/dist/gartenplaner/',
  daten = { pflanzen: lies(PF + 'pflanzen.json'), regeln: lies(PF + 'regeln.json'), gilden: lies(PF + 'gilden.json') },
  site = lies('./fixtures/garten_site_echt.json'),
  // as it goes from one thread to the other
  drueben = o => structuredClone(o),
  garten = id => {
    const g = GBIDEEN.D.GAERTEN.find(q => q.id === id);
    return {
      opt: { gestalt: id, seed: g.beste[0] },
      zeig: [
        { zeig: g.zeig[0], sicht: g.sicht || '' },
        { zeig: g.zeig[1], sicht: '' },
      ],
    };
  };

test('a garden drawn beside the page is the page’s own, down to the last shrub, with its places to stand', async () => {
  await mach(drueben({ nr: 1, daten }));
  await mach(drueben({ nr: 2, site }));
  const q = garten('sternengarten'),
    r = drueben(await mach(drueben({ nr: 3, ...q }))),
    db = GPMODEL.index(daten),
    I = GBIDEEN.erzeuge(Object.assign({ site, db, zeit: 1e9 }, q.opt));
  assert.equal(JSON.stringify(r.idee), JSON.stringify(I));
  assert.equal(JSON.stringify(r.blicke), JSON.stringify(q.zeig.map(z => GBIDBLICK.platz(I, { site, db, ...z }))));
  // … and its things: each comes twice, the plan's copy as built, the garden's with the stalks of its meadows
  const da = [];
  let gruen = 0;
  const ende = await mach(
    drueben({ nr: 4, bauten: I.items.map(it => ({ typ: it.typ, o: it.o })), tag: 170 }),
    (m, weg) => da.push(structuredClone(m, { transfer: weg || [] }))
  );
  assert.ok(ende.ende && da.length === 2 * I.items.length);
  for (const m of da) {
    const it = I.items[m.i];
    if (!m.B)
      assert.match(it.typ, /^(ufer|ding$)/); // (what stands at the brook asks the page for the brook, a loose thing for its model)
    else {
      const n = m.B.parts.filter(p => p.vorab).length;
      assert.equal(n, m.k ? 0 : m.B.parts.filter(p => ['halme', 'bausatz', 'gruen'].includes(p.t)).length);
      // (each with all its triangles: the worker once did not know the kinds that grow along the ways, and their edges stayed bare)
      for (const p of m.B.parts) {
        if (!p.vorab) continue;
        const h =
          p.t === 'halme'
            ? GBWIESENBILD.netz(p, { tag: 170, schnitt: p.schnitt })
            : GBBAUSATZ.netz(p.liste, { tag: 170, fein: p.fein ?? 1, schnitt: p.schnitt });
        assert.ok(
          h.idx.length && p.vorab.n.idx.length === h.idx.length && p.vorab.n.pos.length === h.pos.length,
          it.typ + ' ' + p.t
        );
        gruen += h.idx.length / 3;
        delete p.vorab;
      }
      assert.equal(JSON.stringify(m.B), JSON.stringify(GBBAU.build(it.typ, it.o)), it.typ);
    }
  }
  assert.ok(gruen > 20000, 'triangles of stalks and tufts ' + gruen);
});
test('the garden a click waits for goes first: one drawn ahead gives way', async () => {
  const [a, b] = await Promise.all([
    mach({ nr: 5, ...garten('tafelgarten'), vorab: true }),
    mach({ nr: 6, ...garten('sternengarten') }),
  ]);
  assert.deepEqual(a, { nr: 5, weg: true });
  assert.equal(b.idee.gestalt, 'sternengarten');
  // … and of two drawn ahead the one the pointer rests on now
  const [c, d] = await Promise.all([
    mach({ nr: 8, ...garten('tafelgarten'), vorab: true }),
    mach({ nr: 9, ...garten('sternengarten'), vorab: true }),
  ]);
  assert.ok(c.weg && d.idee);
});
test('the things of a garden that was stopped are not built to the end', async () => {
  const da = [],
    lauf = mach({ nr: 10, bauten: Array.from({ length: 9 }, () => ({ typ: 'bank', o: {} })), tag: 170 }, m => {
      da.push(m.i);
      if (m.i === 1 && !m.k) mach({ nr: 11, halt: 10 });
    });
  assert.deepEqual(await lauf, { nr: 10, ende: true });
  assert.deepEqual(da, [0, 0, 1, 1]);
});
test('houses with a sentence of their own can be sent', async () => {
  const da = [];
  await mach({ nr: 7, bauten: [{ typ: 'schaeferwagen', o: {} }], tag: 170 }, m => da.push(drueben(m)));
  const B = GBBAU.build('schaeferwagen', {}),
    f = Object.keys(B).filter(k => typeof B[k] === 'function');
  assert.ok(da.every(m => m.B) && f.length);
  for (const k of f) assert.deepEqual(da[0].B[k], { sagt: B[k]() });
});
test('the soft noise of the ways is the same picture as before', () => {
  assert.equal(
    crypto.createHash('sha1').update(GBWEG.rauschbild().px).digest('hex'),
    'c5be62e80332541ebd31759e8807570b93cd5cd4'
  );
});
test('no machine of the workshop has more than 12 000 triangles', () => {
  // (V27c: the gantry router is five things in one: the machine itself, its stand, compressor, vacuum and screen – in its coarse still picture it may have 20 000)
  const hoechstens = { 'fert-fraese': 20000 };
  for (const T of GBKAT.TYPEN.filter(t => /^fert-/.test(t.id))) {
    const n = GBBAU.build(T.id, {}).parts.reduce((s, p) => s + (p.t === 'netz' ? p.tri.length / 3 : 0), 0);
    assert.ok(n > 1000 && n <= (hoechstens[T.id] || 12000), T.id + ' ' + n);
  }
});
