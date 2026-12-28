// whole gardens of the design engine (viz3/src/entwurf/) on a property of the planner: the order they come in (ENTWURF.alle), and what the shelf „Gärten“ gets of each
// (src/grund/entwuerfe/entw_motor.js) – the same in the worker and on the page. Run: node --test viz3/test/unit/planer_vorschlaege.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DB, GBFORM, GBREGELN, GRUND, grundstueck, hol, ideenOrt } from './planer_entwuerfe_hilfe.mjs';
const { ENTWURF } = await hol('entwurf/entwurf.js'),
  { ENTWMOTOR } = await hol('grund/entwuerfe/entw_motor.js'),
  { GBKAT } = await hol('gbau/gb_katalog.js'),
  { GBBAU } = await hol('gbau/gb_bau.js'),
  { GBLISTE } = await hol('gbau/gb_liste.js');
const ort = p => ((globalThis.GRUNDSTUECK = p), ideenOrt(p)),
  reihe = site => ort(site);

test('all gardens: every idea once at first, then better drawings of the weaker ones, at last the best first', () => {
  const site = reihe(grundstueck('reihe')),
    L = ENTWURF.lies(site, {}),
    n = ENTWURF.liste(L, {}).length,
    g = ENTWURF.alle(L, {}, {});
  let s,
    erste = 0,
    letzte = null;
  const punkte = new Map();
  while (!(s = g.next()).done) {
    const v = s.value;
    assert.ok(v.sagt && typeof v.sagt[0] === 'string', 'what is being done');
    if (!v.D) continue;
    if (v.rest > 0 || !erste) erste = v.D.length;
    for (const D of v.D) {
      assert.ok(D.guete.punkte >= (punkte.get(D.K.id) || 0), D.K.id + ' never gets worse');
      punkte.set(D.K.id, D.guete.punkte);
    }
    letzte = v;
  }
  assert.ok(erste >= 4 && erste <= n, `${erste} of ${n} ideas have room here`);
  assert.equal(letzte.rest, 0);
  assert.ok(s.value.length >= 3);
  const rang = D => D.guete.punkte * (0.6 + 0.4 * D.eignung);
  for (let i = 1; i < s.value.length; i++) assert.ok(rang(s.value[i - 1]) >= rang(s.value[i]));
});

for (const n of ['klein', 'steil'])
  test(`${n}: the cards of the shelf – name, price, hours, plan, and a garden the program can lay`, async () => {
    const site = reihe(grundstueck(n)),
      da = new Map(),
      preise = {};
    let fertig = null;
    const r = await ENTWMOTOR.lauf(site, { db: DB }, z => {
      for (const k of z.karten || []) da.set(k.id, k);
      if (z.reihe) fertig = z.reihe;
      if (z.preise) assert.ok(fertig, 'the gardens first, what they cost after that');
      Object.assign(preise, z.preise);
    });
    assert.equal(r, true);
    assert.deepEqual(Object.keys(preise).sort(), [...fertig].sort());
    assert.ok(fertig.length >= 3 && fertig.every(id => da.has(id)), `${n}: ${fertig}`);
    for (const id of fertig) {
      const k = da.get(id);
      assert.deepEqual(structuredClone(k), k, 'it can be sent');
      assert.ok(k.name && k.satz && k.warum, id);
      assert.ok(preise[id] > 300 && preise[id] < 250000, `${id}: ${preise[id]} €`);
      assert.ok(k.stunden > 0 && k.m2 > 5, `${id}: ${k.stunden} h, ${k.m2} m²`);
      assert.match(k.bild, /^<svg[^>]*viewBox/);
      assert.ok(k.idee.items.length > 8 && k.idee.name === k.name);
      for (const it of k.idee.items) {
        assert.ok(GBKAT.typ(it.typ), `${id}: ${it.typ} is in the catalogue`);
        assert.ok(
          GBREGELN.inP([it.x, it.y], site.boundary) || GBFORM.abstand(site.boundary, it.x, it.y) > -0.5,
          `${id}: ${it.typ} on the plot`
        );
      }
      // on the slope the places get level ground, and it is dug before anything stands on it
      const eben = k.idee.items.filter(i => i.typ === 'boden-eben').length;
      assert.equal(eben > 0, n === 'steil', `${id}: ${eben} level places`);
      assert.ok(
        k.idee.items.slice(0, eben).every(i => i.typ === 'boden-eben'),
        id
      );
    }
    // the price is the one that stands at the top once the garden lies there: every thing really built, with the walls of the level ground
    const k = da.get(fertig[0]),
      eur = k.idee.items.map(i => GBLISTE.summe(GBBAU.build(i.typ, i.o)).alles),
      wand = k.idee.items.reduce((s, i, n) => s + (i.typ === 'boden-eben' ? eur[n] : 0), 0);
    assert.equal(preise[k.id], Math.round(eur.reduce((a, b) => a + b, 0)));
    if (n === 'steil') {
      assert.ok(k.idee.items.filter(i => i.typ === 'boden-eben').every(i => i.o.erd && i.o.erd.m2 > 0));
      assert.ok(wand > 500, `level ground on a steep plot: ${wand} €`);
    }
  });

test('what is new ends at the walls, the paving and the ways of today, whatever shape they have', async () => {
  // a park with a ring of ways and a round place in the middle of its lawns
  const p = grundstueck('hof'),
    K = GBFORM.kasten(p.grenze),
    M = GBFORM.mitte(p.grenze),
    r = Math.min(K[1] - K[0], K[3] - K[2]) * 0.22,
    ring = Array.from({ length: 25 }, (_, i) => [
      M[0] + Math.cos((i * Math.PI) / 12) * r,
      M[1] + Math.sin((i * Math.PI) / 12) * r,
    ]),
    rund = Array.from({ length: 16 }, (_, i) => [
      M[0] + Math.cos((i * Math.PI) / 8) * 3,
      M[1] + Math.sin((i * Math.PI) / 8) * 3,
    ]);
  const q = {
      ...p,
      bestand: [
        ...p.bestand,
        { id: 'ring', typ: 'weg', linie: ring, breite: 1.8, belag: 'kies' },
        { id: 'rund', typ: 'flaeche', art: 'hof', umriss: rund },
      ],
    },
    site = reihe(q);
  assert.ok(site.wege.length > 1 && site.belag.length > 1, 'they are read');
  const hart = [
      ...site.belag.map(b => b.P),
      ...site.wege.map(w => GBFORM.band(GBFORM.kurve(w.L.map(a => [a[0], a[1], 1]), false, 0.3), w.b).P), // prettier-ignore
    ],
    haus = site.buildings.map(b => b.foot);
  const da = new Map();
  let n = 0;
  await ENTWMOTOR.lauf(site, { db: DB }, z => (z.karten || []).forEach(k => da.set(k.id, k)));
  for (const k of da.values())
    for (const it of k.idee.items) {
      if (!it.o.f || !it.o.f.zu) continue;
      const weich = /^(rasen|wiese|beet|teich)-frei$/.test(it.typ),
        U = GBFORM.welt(it, GBFORM.umriss(it.o.f)),
        B = GBFORM.kasten(U);
      let auf = 0;
      for (let x = B[0]; x < B[1]; x += 0.25)
        for (let y = B[2]; y < B[3]; y += 0.25)
          if (GBFORM.drin(U, x, y) && [...haus, ...(weich ? hart : [])].some(P => GBFORM.drin(P, x, y))) auf += 1 / 16;
      assert.ok(auf < 0.35, `${k.id}: ${it.typ} ${it.st} ${auf.toFixed(1)} m² auf dem, was da ist`);
      n++;
    }
  assert.ok(n > 10, `${n} areas`);
});

test('given up at once when something else is asked for', async () => {
  let n = 0;
  assert.equal(
    await ENTWMOTOR.lauf(
      reihe(grundstueck('klein')),
      { db: DB },
      () => {},
      async () => ++n < 3
    ),
    false
  );
  assert.equal(n, 3);
});

test('the law of the state and the climate of the place are asked', () => {
  const p = grundstueck('reihe'),
    site = reihe(p),
    H = ENTWMOTOR.haken({ ...site, land: 'BY' }, DB);
  // Bavaria: everything over two metres stands two metres from the border, all else half a metre
  assert.equal(H.abstand(3, 'baum', 'felsenbirne'), 2);
  assert.equal(H.abstand(1.8, 'strauch', 'felsenbirne'), 0.5);
  assert.ok(H.abstand(1.8, 'hecke', undefined, 0.8) >= 0.5, 'a hedge from its side');
  assert.ok(H.abstand(3, 'baum', 'gibt-es-nicht') > 0, 'a kind nobody knows: the careful rule');
  globalThis.GRUNDSTUECK = { ...p, klima: { zone: 6, kaelte: -22 } };
  assert.equal(H.darf('gibt-es-nicht'), true);
});
