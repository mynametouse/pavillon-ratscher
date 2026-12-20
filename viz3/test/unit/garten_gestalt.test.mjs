// feat/garten-gestalt (Falko, 19.12.2026): whole gardens in eight design styles (gbau/gb_ideen.js with D.GESTALT) on the site of today –
// every style with a few seeds: the piece that carries the style stands, nothing the advisers warn about is left (the generator's own
// check), the buildings take the style's colours, the same seed gives the same garden, another seed another one.
// Run: node --test viz3/test/unit/garten_gestalt.test.mjs (tools/check.sh does it); GESTALT_ZEIG=1 prints a line per garden.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GBIDEEN as G } from '../../src/gbau/gb_ideen.js';
import { GPMODEL } from '../../src/gplan/gplan_model.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SITE = JSON.parse(fs.readFileSync(path.join(HERE, 'fixtures/garten_site0.json'), 'utf8'));
const PF = path.join(HERE, '../../extra/pflanzen/dist/gartenplaner/');
const J = f => JSON.parse(fs.readFileSync(path.join(PF, f), 'utf8'));
const DB = GPMODEL.index({ pflanzen: J('pflanzen.json'), regeln: J('regeln.json'), gilden: J('gilden.json') });
const SEEDS = +(process.env.GESTALT_SEEDS || 4);
const ZEIG = !!process.env.GESTALT_ZEIG;
const HAUPT = {
  bauerngarten: 'wegekreuz',
  naturgarten: 'teichplatz',
  japanisch: 'kiesgarten',
  modern: 'achse',
  landhaus: 'rabatten',
  selbstversorger: 'kuechengarten',
  mediterran: 'kiesgarten',
  wald: 'lichtung',
};
const HAEUSER = new Set([
  'laube',
  'laube-veranda',
  'pulthaus',
  'kubus',
  'blockhaus',
  'schuppen',
  'sauna',
  'sauna-veranda',
  'pergola',
]);

test('eight design styles, each a whole garden in its own look', () => {
  assert.equal(G.D.GESTALT.length, 8);
  for (const S of G.D.GESTALT) {
    let mitHaupt = 0;
    const namen = new Set(),
      farbe = [...G.D.STILE, ...G.D.STILE_MEHR].find(s => s.id === S.stil).haus;
    for (let seed = 1; seed <= SEEDS; seed++) {
      const t0 = performance.now(),
        g = G.erzeuge({ site: SITE, db: DB, gestalt: S.id, seed, zeit: 20000 }),
        ms = Math.round(performance.now() - t0);
      assert.ok(g && g.items.length > 10, `${S.id}/${seed}: a garden`);
      assert.equal(g.gestalt, S.id);
      if (g.stuecke.includes(HAUPT[S.id])) mitHaupt++;
      const reste = G.pruefe({ items: g.items, pflanzen: g.pflanzen }, SITE, DB, {});
      const warn = reste.filter(m => m.lvl === 'warn');
      assert.equal(warn.length, 0, `${S.id}/${seed}: ${warn.map(m => m.k + ' ' + m.text).join(' | ')}`);
      for (const it of g.items)
        if (HAEUSER.has(it.typ) && it.o && it.o.farbe)
          assert.ok([farbe, 'natur', 'weiss', S.stil].includes(it.o.farbe), `${S.id}: ${it.typ} ${it.o.farbe}`);
      namen.add(g.name);
      if (ZEIG)
        console.log(
          `${S.id}/${seed} ${ms}ms „${g.name}“ ${g.items.length} Teile ${g.pflanzen.length} Pflanzen ${g.kosten.alles} € | ${g.stuecke.join(' ')} | raus ${g.entfernt} ${g.entferntWeil.join(',')}${g.knapp ? ' KNAPP' : ''}`
        );
    }
    assert.ok(mitHaupt >= Math.ceil(SEEDS * 0.75), `${S.id}: ${HAUPT[S.id]} in ${mitHaupt} of ${SEEDS}`);
  }
});

test('a style: same seed same garden, another seed another one', () => {
  const a = G.erzeuge({ site: SITE, db: DB, gestalt: 'bauerngarten', seed: 3, zeit: 20000 }),
    b = G.erzeuge({ site: SITE, db: DB, gestalt: 'bauerngarten', seed: 3, zeit: 20000 }),
    c = G.erzeuge({ site: SITE, db: DB, gestalt: 'bauerngarten', seed: 4, zeit: 20000 });
  assert.deepEqual(a.items, b.items);
  assert.notDeepEqual(a.items, c.items);
});

// garten-gestalt3 (Falko, 20.12.2026: „Achte darauf, dass es wirklich tolle Beispiele sind, also vorgefertigte Gartenideen“): every style
// names its curated gardens (D.GESTALT[].beste) – each with the piece that carries the style, clean, each with its own name
test('the curated gardens of every style: the piece of the style, clean, each its own name', () => {
  for (const S of G.D.GESTALT) {
    assert.ok(Array.isArray(S.beste) && S.beste.length >= 2, S.id + ' names its curated gardens');
    const namen = new Set();
    for (const seed of S.beste) {
      const g = G.erzeuge({ site: SITE, db: DB, gestalt: S.id, seed, zeit: 20000 });
      assert.ok(g.stuecke.includes(HAUPT[S.id]), `${S.id}/${seed}: ${HAUPT[S.id]} in ${g.stuecke.join(' ')}`);
      const warn = G.pruefe({ items: g.items, pflanzen: g.pflanzen }, SITE, DB, {}).filter(m => m.lvl === 'warn');
      assert.deepEqual(warn, [], `${S.id}/${seed}`);
      namen.add(g.name);
    }
    assert.equal(namen.size, S.beste.length, S.id + ': ' + [...namen].join(', '));
  }
});
