// planer, V65: where „Hineingehen“ leads on a plot nobody has seen before (gbau/gb_ideen_blick.js wahl): not before a wall, not to the edge of the garden with the neighbours' lawn in the picture
// Run: node --test viz3/test/unit/planer_hinein.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DB, GRUND, hol, ideenOrt } from './planer_entwuerfe_hilfe.mjs';
const { ENTWMOTOR } = await hol('grund/entwuerfe/entw_motor.js'),
  { ENTVORLAGEN } = await hol('entwurf/entwurf_vorlagen.js'),
  { GBIDBLICK } = await hol('gbau/gb_ideen_blick.js');
const beispiel = b =>
  GRUND.lies(readFileSync(new URL(`../../planer/beispiele/${b}.json`, import.meta.url), 'utf8')).paket;

for (const ort of ['hang', 'l-form'])
  test(`${ort}: every template is entered where there is something to see, and it is one's own garden`, async () => {
    const p = beispiel(ort);
    globalThis.GRUNDSTUECK = p;
    const site = ideenOrt(p),
      K = new Map();
    await ENTWMOTOR.lauf(site, { db: DB }, z => (z.karten || []).forEach(k => K.set(k.id, k)));
    assert.ok(K.size >= 10, `${K.size} gardens`);
    let eigen = 0,
      aus = 0;
    for (const k of K.values()) {
      // (as grund/entwurf_ein.js gastgeber hands them over)
      const T = ENTVORLAGEN.finde(k.id) || {},
        L = [...(T.blick || []), ...(T.ecken || []).map(q => 'ent-ecke-' + q[0]), 'ent-ziel', 'terrasse'].filter(st => k.idee.items.some(it => it.st === st)), // prettier-ignore
        [a, b] = GBIDBLICK.wahl(k.idee, { site, db: DB, zeig: [L[0], L[1] || L[0]], mehr: L.slice(2), sicht: T.sicht }),
        erst = GBIDBLICK.platz(k.idee, { site, db: DB, zeig: L[0], sicht: (T.sicht && T.sicht[L[0]]) || '' });
      assert.ok(a && b, `${k.id}: a place to stand`);
      assert.ok(a.w >= 5, `${k.id}: ${a.w} at ${a.x}/${a.y}`);
      assert.ok(a.aus <= 0.25, `${k.id}: ${a.aus} of the picture is the neighbours'`);
      // the template's own piece is what one sees first, wherever it can be looked at
      if (erst && erst.w >= 6) assert.deepEqual([a.x, a.y], [erst.x, erst.y], k.id);
      eigen += !!erst && a.x === erst.x && a.y === erst.y;
      aus += a.aus / K.size;
    }
    assert.ok(eigen >= K.size * 0.6, `${eigen} of ${K.size} before their own piece`);
    assert.ok(aus < 0.06, `${aus.toFixed(3)} of the picture beyond the border, on average`);
  });
