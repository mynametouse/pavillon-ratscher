// the gardens of the library shared among several workers (gbau/gb_entwurf.js, lazy/entwurf.js, grund/entwuerfe/entw_motor.js; docs/planer/tempo.md, „Die Pläne in der Bibliothek“):
// every part draws its own, all of them together choose who stays – the same gardens, the same order, the same prices as from one. Run: node --test viz3/test/unit/planer_vorschlaege_teile.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DB, grundstueck, hol, ideenOrt } from './planer_entwuerfe_hilfe.mjs';
const { ENTWMOTOR } = await hol('grund/entwuerfe/entw_motor.js'),
  { ENTWURF } = await hol('entwurf/entwurf.js');
const P = grundstueck('reihe');
globalThis.GRUNDSTUECK = P;
const site = ideenOrt(P);

// what the page gets to see of one shelf: cards, who stays, prices
async function regal(teile) {
  const K = {},
    E = {},
    NOTEN = [],
    reihen = [],
    reste = teile.map(() => []);
  let alle;
  const fertig = new Promise(f => (alle = f));
  await Promise.all(
    teile.map((teil, i) =>
      ENTWMOTOR.lauf(
        site,
        { antworten: {}, db: DB, teil },
        z => {
          for (const k of z.karten || []) K[k.id] = k;
          if ('rest' in z) reste[i].push(z.rest);
          if (z.von) assert.equal(z.von, ENTWURF.liste(ENTWURF.lies(site, {}), {}).length);
          if (z.reihe) reihen.push(z.reihe);
          Object.assign(E, z.preise || {});
          if (z.noten && NOTEN.push(z.noten) === teile.length) alle(NOTEN.flat());
        },
        async () => (await new Promise(f => setImmediate(f)), true),
        async () => ENTWMOTOR.bleiben(await fertig)
      )
    )
  );
  return { K, E, reihen, reste };
}

test('three parts give the shelf that one gives', async () => {
  const eins = await regal([undefined]),
    drei = await regal([0, 1, 2].map(i => [i, 3]));
  assert.ok(eins.reihen[0].length >= 3);
  assert.deepEqual(drei.reihen, [eins.reihen[0], eins.reihen[0], eins.reihen[0]]);
  assert.deepEqual(drei.K, eins.K);
  assert.deepEqual(drei.E, eins.E);
  assert.deepEqual(Object.keys(eins.E).sort(), eins.reihen[0].slice().sort());
  // each says at once how much it has to draw, and counts down from there
  const n = ENTWURF.liste(ENTWURF.lies(site, {}), {}).length;
  assert.equal(drei.reste.reduce((s, R) => s + R[0], 0), n); // prettier-ignore
  for (const R of drei.reste)
    assert.deepEqual(
      R,
      R.slice().sort((a, b) => b - a)
    );
});

test('a part nobody waits for any more stops before the prices', async () => {
  let preise = 0;
  const r = await ENTWMOTOR.lauf(site, { antworten: {}, db: DB, teil: [0, 9] }, z => (preise += z.preise ? 1 : 0), async () => true, async () => null); // prettier-ignore
  assert.equal(r, false);
  assert.equal(preise, 0);
});
