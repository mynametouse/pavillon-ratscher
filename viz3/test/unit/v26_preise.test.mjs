// v26-zusammen: what the library's cards say a thing costs is worked out beside the page (src/lazy/entwurf.js preise, asked by gg/gg_bibliothek.js vorab): the same
// numbers as on the page, one after the other, and a garden somebody waits for goes first. Run: node --test viz3/test/unit/v26_preise.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBBUDGET } from '../../src/gbau/gb_budget.js';
import { mach } from '../../src/lazy/entwurf.js';

const frei = GBKAT.TYPEN.filter(T => T.frei && T.karten && T.karten.length),
  L = [
    ...GBKAT.TYPEN.filter((T, i) => !T.ohneKarte && i % 3 === 0).map(T => ({ typ: T.id, solide: true })),
    ...frei.map(T => ({
      typ: T.id,
      o: Object.assign({}, T.karten.at(-1).o, T.karten.at(-1).f ? { f: T.karten.at(-1).f } : {}),
    })),
  ];

test('the price and the measures from beside the page are the page’s own', async () => {
  assert.ok(L.length > 40);
  const R = [],
    e = await mach(structuredClone({ nr: 1, preise: L }), m => {
      assert.ok(m.mehr && m.nr === 1 && m.i === R.length, 'one after the other');
      R.push(structuredClone(m.r));
    });
  assert.deepEqual(e, { nr: 1, ende: true });
  assert.equal(R.length, L.length);
  let n = 0;
  L.forEach((q, i) => {
    if (!R[i]) return assert.match(q.typ, /^(ufer|ding$)/); // (what stands at the brook, a loose thing: the page does it)
    const B = GBBAU.build(q.typ, q.solide ? GBBUDGET.solide(q.typ, q.o) : q.o);
    assert.deepEqual(R[i], [GBLISTE.summe(B).alles, B.facts.lang || 0, B.facts.breit || 0, B.facts.grund || 0], q.typ);
    n++;
  });
  assert.ok(n > 40, n + ' compared');
});

test('the things of a garden go before the prices', async () => {
  const folge = [];
  let garten = null;
  const preise = mach({ nr: 2, preise: L.slice(0, 12) }, m => {
    folge.push('p' + m.i);
    if (m.i === 2)
      garten = mach(
        { nr: 3, bauten: Array.from({ length: 4 }, () => ({ typ: 'laube', o: {} })), tag: 170 },
        q => q.k === 0 && folge.push('g' + q.i)
      );
  });
  await preise;
  await garten;
  const letztes = folge.indexOf('g3'),
    davor = folge.slice(folge.indexOf('p2') + 1, letztes).filter(f => f[0] === 'p');
  assert.ok(letztes > 0 && davor.length <= 1, folge.join(' '));
  assert.equal(folge.filter(f => f[0] === 'p').length, 12);
});

test('a kind nobody knows and a broken wish leave the others alone', async () => {
  const R = [];
  await mach(
    { nr: 4, preise: [{ typ: 'gibtsnicht' }, { typ: 'laube', o: { w: 'x' } }, { typ: 'laube', solide: true }] },
    m => R.push(m.r)
  );
  assert.equal(R.length, 3);
  assert.equal(R[0], null);
  assert.ok(R[2][0] > 0);
});
