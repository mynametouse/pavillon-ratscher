// all nineteen ready-made gardens on five very different invented properties: no adviser has anything against them, nothing stands in a house or over the border, there is a
// terrace at the door, a seat in the evening sun, a way from the gate to every door, and what is there today stays (src/grund/entwuerfe/, planer/naht_entwuerfe.py)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DB, ENTWMUSTER, GAERTEN, GBIDEEN, grundstueck, ideenOrt, urteil } from './planer_entwuerfe_hilfe.mjs';
for (const n of (process.env.ORTE || Object.keys(ENTWMUSTER.ORTE).join()).split(','))
  test(`${ENTWMUSTER.ORTE[n].name}: every garden fits`, { concurrency: true }, () => {
    const p = grundstueck(n),
      site = ideenOrt(p),
      schlecht = [];
    for (const g of GAERTEN) {
      const i = GBIDEEN.erzeuge({ site, db: DB, gestalt: g.id, seed: g.seed, zeit: 1e9 }),
        u = i && urteil(i, site, p);
      if (!u) schlecht.push(`${g.id}: nichts`);
      else if (u.fehler.length) schlecht.push(`${g.id}: ${u.fehler.map(f => f.art + ' – ' + f.text).join('; ')}`);
    }
    assert.equal(schlecht.length, 0, `${schlecht.length} of ${GAERTEN.length}:\n` + schlecht.join('\n'));
  });
