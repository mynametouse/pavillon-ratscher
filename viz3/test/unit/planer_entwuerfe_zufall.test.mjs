// ready-made gardens on thirty properties nobody drew (ENTWMUSTER.zufall): any outline, turned by any angle, flat or steep, with or without a house, trees, a pond, ways.
// Two gardens on each, another two on the next, so that all nineteen have their turn; SAATEN=1-30 GAERTEN=19 looks at all of them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DB, GAERTEN, GBIDEEN, grundstueck, ideenOrt, urteil } from './planer_entwuerfe_hilfe.mjs';
const [von, bis] = (process.env.SAATEN || '1-30').split('-').map(Number),
  je = +(process.env.GAERTEN || 2);
test(`${bis - von + 1} random properties, ${je} gardens each: every one fits`, () => {
  const schlecht = [];
  let alle = 0;
  for (let n = von; n <= bis; n++) {
    const site = ideenOrt(grundstueck(n));
    for (let j = 0; j < je; j++) {
      const g = GAERTEN[(n * 2 + j) % GAERTEN.length],
        i = GBIDEEN.erzeuge({ site, db: DB, gestalt: g.id, seed: g.seed }),
        u = i && urteil(i, site);
      alle++;
      if (!u) schlecht.push(`${n} ${g.id}: nichts`);
      else if (u.fehler.length) schlecht.push(`${n} ${g.id}: ${u.fehler.map(f => f.art + ' – ' + f.text).join('; ')}`);
    }
  }
  assert.equal(schlecht.length, 0, `${schlecht.length} of ${alle}:\n` + schlecht.join('\n'));
});
