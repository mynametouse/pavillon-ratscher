// planer, V65: a template has what it is named after. Before, the open middle took the room, and the hammock garden had no hammock on seven of eight plots, the garden of the long table no table
// (entwurf/entwurf_plan.js: where the middle leaves it no room, the template's own corner chooses first; entwurf_pflanzung.js matte: a small garden has at least the hammock itself)
// Run: node --test viz3/test/unit/planer_kern.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GRUND, grundstueck, hol, ideenOrt } from './planer_entwuerfe_hilfe.mjs';
const { ENTWURF } = await hol('entwurf/entwurf.js'),
  { ENTDINGE } = await hol('entwurf/entwurf_dinge.js'),
  { GBFORM } = await hol('gbau/gb_form.js');
const ort = o =>
  ['hang', 'eben', 'l-form'].includes(o)
    ? GRUND.lies(readFileSync(new URL(`../../planer/beispiele/${o}.json`, import.meta.url), 'utf8')).paket
    : grundstueck(o);
const zeichne = (o, ids) => {
  const p = ort(o);
  globalThis.GRUNDSTUECK = p;
  const site = ideenOrt(p),
    L = ENTWURF.lies(site, {}),
    A = ENTWURF.liste(L, {});
  return new Map(
    ids.flatMap(id => {
      const a = A.find(a => a.K.id === id),
        D = a && ENTWURF.zeichne(L, a.K, {}, { versuche: 2 });
      return D ? [[id, D]] : [];
    })
  );
};
const hat = (D, ecke) => !!D.raum['ecke-' + ecke];

test('six hundred square metres: the long table, the fire, the hammock grove, the apple island are there', () => {
  const M = zeichne('eben', ['tafelgarten', 'familiengarten', 'haengematte', 'waldgarten', 'naturgarten']);
  for (const [id, ecke] of [
    ['tafelgarten', 'kaffeetafel'],
    ['familiengarten', 'feuerplatz'],
    ['haengematte', 'haengematte'],
    ['waldgarten', 'insel-apfel'],
    ['naturgarten', 'bienenplatz'],
  ])
    // prettier-ignore
    assert.ok(hat(M.get(id), ecke), `${id} without its ${ecke}`);
  // … and the open middle is still one
  for (const [id, D] of M) {
    const m = D.raum.mitte;
    assert.ok(m && m.m2 > 90, `${id}: the middle has ${m && m.m2} m²`);
    assert.ok(D.guete.punkte > 88, `${id}: ${D.guete.punkte} points`);
    // the corner lies beside it, not in it
    const f = Object.values(D.raum).find(f => f && f.ecke);
    if (f) assert.ok(!GBFORM.drin(m.P, ...f.ort), `${id}: its corner lies in the middle`);
  }
});

test('a hammock garden has a hammock, however small the plot is', () => {
  for (const o of ['hang', 'l-form', 'reihe', 'klein', 3, 7]) {
    const D = zeichne(o, ['haengematte']).get('haengematte');
    if (!D) continue;
    const m = D.moebel.find(q => q.was === 'haengematte'),
      // (in a small garden it is what the whole garden is about: entwurf_klein_teile.js matte)
      k = D.klein && D.klein.sachen.find(q => q.ding === 'haengematte');
    assert.ok(hat(D, 'haengematte') || m || k, `${o}: no hammock`);
    if (k) {
      const f = D.flaechen[D.art[D.L.R.zelle(...D.L.R.lok(k.x, k.y))] - 1];
      assert.ok(/^(wiese|platz)$/.test(f.art) && /Hängematte/.test(f.name), `${o}: it hangs in ${f.name}`);
      assert.ok(ENTDINGE.idee(D, {}).items.some(q => q.typ === 'ding' && q.o.moebel[0].d === 'haengematte'), `${o}: it stands in the garden`); // prettier-ignore
    }
    if (!m) continue;
    // on grass, no trunk under it, nothing of a way
    const P = m.P.map(p => [p[0], p[1]]);
    for (const p of [[m.x, m.y], ...P]) assert.ok(D.flaechen.some(f => ['rasen', 'wiese', 'obst', 'hain'].includes(f.art) && D.art[D.L.R.zelle(...D.L.R.lok(...p))] === f.nr), `${o}: ${p} is no grass`); // prettier-ignore
    for (const b of [...D.baeume, ...(D.L.site.trees || []).map(t => ({ x: t[0], y: t[1] }))]) assert.ok(!GBFORM.drin(P, b.x, b.y), `${o}: a trunk under it`); // prettier-ignore
    const I = ENTDINGE.idee(D, {}),
      it = I.items.find(q => q.st === 'ent-matte');
    assert.ok(it && it.o.moebel[0].d === 'haengematte' && it.o.w > 3, `${o}: it stands in the garden`);
  }
});
