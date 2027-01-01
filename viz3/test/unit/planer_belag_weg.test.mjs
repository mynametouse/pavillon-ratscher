// Where a plan takes up the ways and yards of today (src/grund/welt/belag_weg_rein.js): a lawn laid over a yard is a lawn
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GRUND } from '../../src/grund/grund_schema.js';
import { GELAENDEREIN } from '../../src/grund/welt/gelaende_rein.js';
import { BAUBODEN } from '../../src/grund/bau/bau_boden.js';
import { BAUGITTER } from '../../src/grund/bau/bau_boden_gitter.js';
import { BELAGREIN } from '../../src/grund/welt/belag_rein.js';
import { BELAGWEGREIN as W } from '../../src/grund/welt/belag_weg_rein.js';
import { GBFORM } from '../../src/gbau/gb_form.js';
const kasten = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], // prettier-ignore
  dreh = (P, w) => P.map(([x, y]) => [x * Math.cos(w) - y * Math.sin(w), x * Math.sin(w) + y * Math.cos(w)]),
  hof = kasten(-6, 6, -8, 8),
  garten = kasten(-20, 20, -20, 20),
  nah = (a, b, d, was) => assert.ok(Math.abs(a - b) <= d, `${was || ''} ${a} statt ${b}`);

test('a lawn in the middle of a yard: exactly its place goes, round about the yard stays', () => {
  for (const w of [0, 0.5]) {
    const rasen = dreh(kasten(-3, 3, -4, 4), w),
      R = W.rechne({ heute: [dreh(hof, w)], plan: [rasen], grenze: garten });
    nah(R.m2, 48, 1, 'm²');
    assert.equal(R.R.length, 0, 'nothing beside it');
    assert.ok(W.drin(R, 0, 0) && !W.drin(R, ...dreh([[4.5, 0]], w)[0]) && !W.drin(R, 30, 30));
  }
  assert.equal(W.rechne({ heute: [hof], plan: [kasten(7, 12, -4, 4)], grenze: garten }), null, 'beside the yard');
  assert.equal(W.rechne({ heute: [], plan: [hof], grenze: garten }), null);
});

test('a narrow strip between two beds goes with them, a way one can walk on stays', () => {
  const zwei = luecke => W.rechne({ heute: [hof], plan: [kasten(-5, -luecke / 2, -6, 6), kasten(luecke / 2, 5, -6, 6)], grenze: garten }); // prettier-ignore
  assert.ok(W.drin(zwei(0.4), 0, 0));
  assert.ok(!W.drin(zwei(1.1), 0, 0), 'a way between the beds');
  // along the fence: the yard reaches the border, the bed leaves a hand's breadth or a way
  const zaun = s => W.rechne({ heute: [hof], plan: [kasten(-6 + s, 2, -6, 6)], grenze: kasten(-6, 20, -20, 20) });
  assert.ok(W.drin(zaun(0.35), -5.9, 0));
  assert.ok(!W.drin(zaun(1.2), -5.5, 0));
});

test('what was narrow before stays; what becomes a thread or a scrap goes', () => {
  // a path of today, half a metre wide, runs out of the new lawn
  const pfad = kasten(-0.25, 0.25, -10, 10),
    A = W.rechne({ heute: [pfad], plan: [kasten(-4, 4, -3, 3)], grenze: garten });
  assert.ok(W.drin(A, 0, 0) && !W.drin(A, 0, 5) && !W.drin(A, 0, -9));
  nah(A.m2, 3, 0.3, 'the piece under the lawn');
  // a lawn that leaves the yard a rim of forty centimetres on one side and three metres on the other
  const B = W.rechne({ heute: [hof], plan: [kasten(-5.6, 3, -8, 8)], grenze: garten });
  assert.ok(W.drin(B, -5.8, 0), 'the rim');
  assert.ok(!W.drin(B, 4.5, 0), 'the terrace');
  // a corner of less than a square metre and a half
  const C = W.rechne({ heute: [hof], plan: [kasten(-6, 6, -8, 7), kasten(-6, 4.9, 6.9, 8)], grenze: garten });
  assert.ok(W.drin(C, 5.5, 7.5));
  const D = W.rechne({ heute: [hof], plan: [kasten(-6, 6, -8, 5), kasten(-6, 3, 4.9, 8)], grenze: garten });
  assert.ok(!W.drin(D, 5, 7), 'nine square metres are a place');
});

test('beyond the border nothing of a plan takes anything up', () => {
  const R = W.rechne({ heute: [hof], plan: [hof], grenze: kasten(-20, 20, 0, 20) });
  nah(R.m2, 96, 2);
  assert.ok(!W.drin(R, 0, -3) && W.drin(R, 0, 3));
});

test('lawns, beds, ponds, ways take the place of what lies there; what stands on it does not', () => {
  for (const typ of ['rasen-frei', 'beet-frei', 'wiese-frei', 'teich-frei', 'platz-frei', 'weg-frei', 'hecke-frei', 'stauden']) assert.ok(W.nimmt({ typ, o: {} }, hof), typ); // prettier-ignore
  for (const typ of ['hochbeet', 'holzhaus', 'bank', 'sandkasten', 'baum']) assert.ok(!W.nimmt({ typ, o: {} }, hof), typ); // prettier-ignore
  assert.ok(!W.nimmt({ typ: 'weg-frei', o: { belag: 'tritt' } }, [hof, hof]), 'stepping stones lie on it');
});

const lade = n => GRUND.lies(fs.readFileSync(new URL(`../../planer/beispiele/${n}.json`, import.meta.url), 'utf8')).paket, // prettier-ignore
  netz = (p, boden) => BELAGREIN.netz(p, BELAGREIN.dinge(p).filter(q => !q.fern), { gitter: BAUGITTER.fremd(boden), hoehe: boden.hoehe, BODEN: BAUBODEN }), // prettier-ignore
  ecken = (N, t) => [0, 1, 2].map(i => { const k = 3 * N.index[3 * t + i]; return [N.position[k], -N.position[k + 2], N.position[k + 1]]; }), // prettier-ignore
  flaeche = ([a, b, c]) => ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2,
  // the stones themselves, without the kerb
  oben = N => Array.from({ length: N.index.length / 3 }, (_, t) => t).filter(t => Math.floor(N.aBe[4 * N.index[3 * t] + 2]) === BELAGREIN.ARTEN.indexOf('pflaster')); // prettier-ignore

test('the net is cut exactly along the outline: nothing is left inside, nothing is missing outside, all lies where it lay', () => {
  for (const [n, schritt] of [
    ['eben', 1.5],
    ['hang', 1.5],
  ]) {
    // prettier-ignore
    const p0 = lade(n),
      p = { ...p0, bestand: [{ id: 'hof1', typ: 'flaeche', art: 'hof', umriss: hof }] },
      boden = GELAENDEREIN.netz(GRUND.hoehe(p), 240, schritt),
      N = netz(p, boden),
      rund = Array.from({ length: 24 }, (_, i) => [3 * Math.cos((i * Math.PI) / 12), 1 + 2 * Math.sin((i * Math.PI) / 12)]),
      R = W.rechne({ heute: [hof], plan: [rund], grenze: garten }),
      M = W.schneide(N, R),
      summe = K => oben(K).reduce((s, t) => s + flaeche(ecken(K, t)), 0);
    nah(summe(M), summe(N) - Math.abs(GBFORM.inhalt(rund)), 0.02, n + ' m²');
    for (const t of oben(M)) {
      const E = ecken(M, t),
        m = [0, 1].map(i => (E[0][i] + E[1][i] + E[2][i]) / 3);
      assert.ok(flaeche(E) > -1e-9, 'its face is up');
      assert.ok(!GBFORM.drin(rund, ...m) || Math.abs(GBFORM.abstand(rund, ...m)) < 0.01, `${n}: paving at ${m}`);
      for (const e of E) nah(e[2] - boden.hoehe(e[0], e[1]), 0.032, 0.02, `${n}: height above the ground`);
    }
    assert.equal(M.aBe.length / 4, M.position.length / 3);
    assert.ok(Math.max(...M.index) < M.position.length / 3);
  }
});

test('where nothing is gone the very net stays; where all goes none is left', () => {
  const p = { ...lade('eben'), bestand: [{ id: 'hof1', typ: 'flaeche', art: 'hof', umriss: hof }] },
    N = netz(p, GELAENDEREIN.netz(GRUND.hoehe(p), 240, 1.5));
  assert.equal(W.schneide(N, null), N);
  assert.equal(W.schneide(N, W.rechne({ heute: [hof], plan: [kasten(-7, 7, -9, 9)], grenze: garten })), null);
});

// a car park of 5400 m² with a road round it, and three hundred beds on and beside it
const viel = () => {
  const p = {
      ...lade('eben'),
      grenze: kasten(-75, 75, -60, 60),
      bestand: [
        { id: 'b1', typ: 'flaeche', art: 'parkplatz', umriss: kasten(-45, 45, -30, 30) },
        { id: 'b2', typ: 'weg', linie: [[-70, -40], [70, -38], [68, 45], [-60, 50]], breite: 5, belag: 'kies' }, // prettier-ignore
      ],
    },
    N = netz(p, GELAENDEREIN.netz(() => 0, 240, 1.5)),
    plan = Array.from({ length: 300 }, (_, i) => Array.from({ length: 24 }, (_, k) => [((i % 20) - 9.5) * 7 + 2.6 * Math.cos((k * Math.PI) / 12), (Math.floor(i / 20) - 7) * 7.4 + 2 * Math.sin((k * Math.PI) / 12)])); // prettier-ignore
  return { N, q: { heute: p.bestand.map(d => d.umriss || GBFORM.band(d.linie.map(z => [z[0], z[1], 1]), d.breite).P), plan, grenze: p.grenze } }; // prettier-ignore
};
const lauf = g => {
  const Z = [];
  for (;;) {
    const t = performance.now(),
      s = g.next();
    Z.push(performance.now() - t);
    if (s.done) return { wert: s.value, Z };
  }
};
const gleich = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

test('a very large plot: worked out and cut in many small steps between the pictures, with the same result as in one go', () => {
  const { N, q } = viel(),
    a = lauf(W.rechneS(q)),
    b = lauf(W.schneideS(N, a.wert)),
    A = W.rechne(q),
    B = W.schneide(N, A);
  assert.ok(a.wert.m2 > 1500 && gleich(a.wert.F, A.F) && a.wert.m2 === A.m2);
  assert.equal(JSON.stringify([a.wert.P, a.wert.R]), JSON.stringify([A.P, A.R]));
  for (const k of ['position', 'normal', 'aBe', 'aBeT', 'index']) assert.ok(gleich(b.wert[k], B[k]), k);
  for (const [was, { Z }] of [
    ['worked out', a],
    ['cut', b],
  ]) {
    const ganz = Z.reduce((s, z) => s + z, 0);
    assert.ok(Z.length > 40, `${was} in ${Z.length} steps`);
    assert.ok(
      Math.max(...Z) < ganz / 4,
      `${was}: one step takes ${Math.max(...Z).toFixed(0)} of ${ganz.toFixed(0)} ms`
    );
  }
});

test('a triangle asks only the pieces that lie near it: thousands of them in a far corner cost next to nothing', () => {
  const { N, q } = viel(),
    R = W.rechne({ ...q, plan: q.plan.slice(145, 150) }),
    fern = Array.from({ length: 4000 }, (_, i) => [60 + (i % 60) * 0.2, 60.1 + (i % 60) * 0.2, 50 + Math.floor(i / 60) * 0.1, 50.05 + Math.floor(i / 60) * 0.1]), // prettier-ignore
    zeit = w => Math.min(...[0, 1, 2].map(() => lauf(W.schneideS(N, w)).Z.reduce((s, z) => s + z, 0)));
  const [ohne, mit] = [zeit(R), zeit({ ...R, R: [...R.R, ...fern] })];
  assert.ok(mit < 6 * ohne + 20, `${ohne.toFixed(0)} ms, with four thousand more ${mit.toFixed(0)} ms`);
});
