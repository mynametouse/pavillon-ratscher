// what the maps know of the ground reaches the engine that draws whole gardens: where water stands after a cloudburst (paket.nass), protected land (paket.schutz), a field next
// door – grund/grund_ideen.js hands it over, entwurf/entwurf_lage.js reads the wet places as if somebody had pointed at them
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GRUND } from '../../src/grund/grund_schema.js';
import { ideenOrt } from '../../src/grund/grund_ideen.js';
import { ENTLAGE } from '../../src/entwurf/entwurf_lage.js';
import { ENTWURF } from '../../src/entwurf/entwurf.js';
import { ENTKONZEPT } from '../../src/entwurf/entwurf_konzept.js';
import { ENTMUSTER } from '../../src/entwurf/entwurf_muster.js';
import { GBFORM } from '../../src/gbau/gb_form.js';
const eben = () => GRUND.lies(fs.readFileSync(new URL('../../planer/beispiele/eben.json', import.meta.url), 'utf8')).paket,
  box = (x, y, b, t = b) => [[x - b / 2, y - t / 2], [x + b / 2, y - t / 2], [x + b / 2, y + t / 2], [x - b / 2, y + t / 2]]; // prettier-ignore

test('wet places and protected land go along as the packet holds them, and only if it does', () => {
  const p = eben(),
    ohne = ideenOrt(p);
  assert.deepEqual([ohne.nass, ohne.schutz, ohne.feld], [undefined, undefined, undefined]);
  p.nass = { jahre: 100, stand: '2026-12-28', flaechen: [{ ab: 0.1, umriss: box(0, 0, 4) }] };
  p.schutz = { stand: '2026-12-28', gebiete: [{ art: 'lsg', name: 'Aue', anteil: 1 }] };
  const mit = ideenOrt(p);
  assert.deepEqual(mit.nass, p.nass);
  assert.deepEqual(mit.schutz, p.schutz);
  // (nothing gets wet, nothing is protected: known, but nothing to say)
  p.nass = { jahre: 100, stand: '2026-12-28', flaechen: [] };
  p.schutz = { stand: '2026-12-28', gebiete: [] };
  assert.deepEqual([ideenOrt(p).nass, ideenOrt(p).schutz], [undefined, undefined]);
});

test('a field or a pasture beside the plot is said, a wood is not', () => {
  const p = eben(),
    x = Math.max(...p.grenze.map(q => q[0])),
    y = p.grenze.reduce((s, q) => s + q[1], 0) / p.grenze.length;
  for (const [art, soll] of [
    ['acker', true],
    ['weide', true],
    ['wald', undefined],
  ]) {
    // prettier-ignore
    p.umgebung = { ...p.umgebung, flaechen: [{ art, umriss: box(x + 21, y, 40, 60) }] };
    assert.equal(ideenOrt(p).feld, soll, art);
  }
  p.umgebung.flaechen = [{ art: 'acker', umriss: box(x + 60, y, 40, 60) }];
  assert.equal(ideenOrt(p).feld, undefined, 'too far away');
});

const ort = () => ENTMUSTER.ort('bauernhof'),
  // the middle of the garden behind the house
  mitte = site => {
    const L = ENTLAGE.lies(site);
    return L.R.welt(0, L.typ.laenge * 0.62);
  };

test('the deeper the water the wetter the cell; an island in it stays dry', () => {
  const site = ort(),
    [x, y] = mitte(site);
  site.nass = { flaechen: [{ ab: 0.1, umriss: box(x, y, 12), loecher: [box(x + 4, y + 4, 2)] }, { ab: 0.3, umriss: box(x, y, 6) }, { ab: 0.5, umriss: box(x, y, 2.4) }] }; // prettier-ignore
  const L = ENTLAGE.lies(site),
    wie = (a, b) => L.nass[L.R.zelle(...L.R.lok(a, b))];
  assert.ok(wie(x, y) === 1, 'half a metre deep');
  assert.ok(wie(x + 2, y) > 0.4 && wie(x + 2, y) < 1, 'ankle-deep');
  assert.ok(wie(x + 5, y) > 0 && wie(x + 5, y) <= 0.4, 'a puddle: no reason to plant for a bog');
  assert.equal(wie(x + 4, y + 4), 0);
  assert.equal(wie(x + 9, y), 0);
  // (only where it stands deep does the planting think of wet feet)
  assert.equal(L.feucht[L.R.zelle(...L.R.lok(x + 2, y))], 1);
  assert.ok(!L.feucht[L.R.zelle(...L.R.lok(x + 5, y))]);
  // what somebody points at counts beside it
  const M = ENTLAGE.lies(site, { nass: [[x + 9, y]] });
  assert.ok(M.nass[M.R.zelle(...M.R.lok(x + 9, y))] > 0.9 && M.nass[M.R.zelle(...M.R.lok(x, y))] === 1);
});

test('nobody is sent into the water: a hut, a seat or a kitchen garden stands somewhere else when its place gets wet', () => {
  // (every idea on one plot: first drawn without the map; then the ground under one thing after another is said to stand under water. Before the engine read the map, all of them stayed)
  let n = 0,
    drin = 0;
  const L = [];
  for (const K of ENTKONZEPT.KONZEPTE) {
    const site = ENTMUSTER.ort('siedlung'),
      male = S => ENTWURF.zeichne(ENTWURF.lies(S), K, {}, { streng: true, versuche: 1 }),
      teile = D => [...D.bauten.map(b => ['bau', b.P]), ...D.flaechen.filter(f => /^(kueche|platz)$/.test(f.art)).map(f => [f.art, f.P])].filter(t => t[1]).map(([w, P]) => [w, P.map(q => q.slice(0, 2))]), // prettier-ignore
      D = male(site);
    if (!D) continue; // (not every idea fits every plot)
    for (const [was, P] of teile(D)) {
      const E = male({ ...site, nass: { flaechen: [0.1, 0.3, 0.5].map(ab => ({ ab, umriss: P })) } }),
        m = [0, 1].map(k => P.reduce((s, q) => s + q[k], 0) / P.length),
        noch = E ? teile(E).filter(t => GBFORM.drin(t[1], ...m)) : [];
      n++;
      drin += noch.length > 0;
      if (noch.length) L.push(`${K.id}: ${was}`);
    }
  }
  // (the round place in the middle of an avenue has its place from the avenue)
  assert.ok(n > 30 && drin <= 2, `${drin} of ${n} stay where the water stands: ${L.join('; ')}`);
});

test('the pond goes to where the water stands anyway, and says why', () => {
  const site = ENTMUSTER.ort('siedlung'),
    [x, y] = ENTLAGE.lies(site).R.welt(4, 11),
    S = { ...site, nass: { flaechen: [0.1, 0.3, 0.5].map(ab => ({ ab, umriss: box(x, y, 6) })) } },
    L = [];
  for (const K of ENTKONZEPT.KONZEPTE) {
    const D = ENTWURF.zeichne(ENTWURF.lies(S), K, { wofuer: ['wasser'] }, { streng: true, versuche: 1 }),
      f = D && D.flaechen.find(f => f.id === 'wasser');
    if (f) L.push([K.id, Math.hypot(...D.L.R.welt(...f.m).map((v, i) => v - [x, y][i])) < 3.5, /von selbst/.test(f.grund)]); // prettier-ignore
  }
  assert.ok(L.length >= 4, 'enough ideas with a pond');
  assert.ok(L.filter(l => l[1] && l[2]).length >= L.length - 1, JSON.stringify(L));
});

test('the findings speak of the rain and of the river, and of a garden that stands under water as a whole', () => {
  const site = ENTMUSTER.ort('siedlung'),
    [x, y] = mitte(site),
    sagt = S =>
      ENTWURF.lies(S)
        .befund.filter(b => b.id === 'regen' || b.id === 'fluss')
        .map(b => b.satz);
  assert.deepEqual(sagt(site), []);
  assert.deepEqual(sagt({ ...site, nass: { flaechen: [{ ab: 0.1, umriss: box(x, y, 6) }] } }), [], 'a puddle');
  const tief = {
    ...site,
    nass: {
      flaechen: [
        { ab: 0.1, umriss: box(x, y, 6) },
        { ab: 0.3, umriss: box(x, y, 4) },
      ],
    },
  };
  assert.match(sagt(tief)[0], /^Bei Starkregen steht auf 1[567] m² Wasser, mehr als 30 cm hoch\.$/);
  const alles = ENTWURF.lies({ ...site, nass: { flaechen: [{ ab: 0.5, umriss: site.boundary }] } });
  assert.match(alles.befund.find(b => b.id === 'regen').satz, /mehr als der halbe Garten/);
  assert.equal(alles.steht, null, 'then there is nowhere to dodge to');
  assert.equal(sagt({ ...site, schutz: { gebiete: [{ art: 'lsg', anteil: 1 }, { art: 'usg', anteil: 0.4 }] } })[0], 'Ein Teil liegt im Überschwemmungsgebiet eines Flusses.'); // prettier-ignore
});
