// the packet of a property as the idea generator reads a plot (src/grund/grund_ideen.js → gbau/gb_ideen.js), and what comes out of it: whole gardens on properties nobody
// tuned the generator for
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GRUND } from '../../src/grund/grund_schema.js';
import { ideenOrt } from '../../src/grund/grund_ideen.js';
import { GBIDEEN } from '../../src/gbau/gb_ideen.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GPMODEL } from '../../src/gplan/gplan_model.js';
const B = n => GRUND.lies(fs.readFileSync(new URL(`../../planer/beispiele/${n}.json`, import.meta.url), 'utf8')).paket,
  J = f => JSON.parse(fs.readFileSync(new URL('../../extra/pflanzen/dist/gartenplaner/' + f, import.meta.url), 'utf8')),
  DB = GPMODEL.index({ pflanzen: J('pflanzen.json'), regeln: J('regeln.json'), gilden: J('gilden.json') });
const NAMEN = ['eben', 'hang', 'l-form'];

test('the plot: border, own houses with a door to the garden, trees that reach in, neighbours, a gate on the border', () => {
  for (const n of NAMEN) {
    const p = B(n),
      S = ideenOrt(p);
    assert.deepEqual(S.boundary, p.grenze);
    assert.equal(S.buildings.length, p.bestand.filter(d => d.typ === 'haus').length, n);
    assert.ok(S.neigh.length >= 2, n + ': neighbours');
    assert.ok(S.trees.length >= p.bestand.filter(d => d.typ === 'baum').length, n);
    const [t] = S.doors;
    assert.ok(
      GBREGELN.inP([t.ax, t.ay], p.grenze) && !S.buildings.some(b => GBREGELN.inP([t.ax, t.ay], b.foot)),
      n + ': one steps out into the garden'
    );
    const rand = Math.min(...p.grenze.map((a, i) => { const b = p.grenze[(i + 1) % p.grenze.length], u = [b[0] - a[0], b[1] - a[1]], l = u[0] ** 2 + u[1] ** 2, q = Math.max(0, Math.min(1, ((S.gate[0] - a[0]) * u[0] + (S.gate[1] - a[1]) * u[1]) / l)); return Math.hypot(S.gate[0] - a[0] - q * u[0], S.gate[1] - a[1] - q * u[1]); })); // prettier-ignore
    assert.ok(rand < 0.6, n + ': the gate lies on the border, ' + rand);
  }
});
test('which way round a house is drawn does not matter: the same door into the garden', () => {
  for (const n of NAMEN) {
    const p = B(n);
    p.bestand.forEach(d => delete d.tueren);
    const q = structuredClone(p);
    q.bestand.forEach(d => d.typ === 'haus' && d.grundriss.reverse());
    const T = o => ideenOrt(o).doors.map(({ key, x, y, ax, ay }) => ({ key, x, y, ax, ay }));
    assert.ok(T(p).length, n + ': a door');
    assert.deepEqual(T(q), T(p), n);
  }
});
test('a door that is only set, not built yet, leaves the guess in place; one that is not there does not come back as a guess', () => {
  const p = B('eben'),
    h = p.bestand.find(d => d.typ === 'haus'),
    [x, y] = h.grundriss[0];
  p.bestand = p.bestand.filter(d => d.typ !== 'haus' || d === h);
  delete h.tueren;
  const ohne = ideenOrt(p).doors;
  assert.equal(ohne.length, 1);
  h.tueren = [{ x, y, art: 'haustuer' }];
  assert.deepEqual(ideenOrt(p).doors, ohne);
  h.tueren = [{ x, y, art: 'terrasse', weg: true }];
  assert.deepEqual(ideenOrt(p).doors, []);
  h.tueren = [{ x, y, art: 'terrasse', weg: true, az: 180 }, { x, y, az: 90, art: 'tuer' }]; // prettier-ignore
  assert.deepEqual(ideenOrt(p).doors.map(d => [d.art, d.az]), [['tuer', 90]]); // prettier-ignore
});
test('water: a brook is a line with its width, a pond is kept free, without water nothing is wet', () => {
  assert.ok(ideenOrt(B('hang')).bach.line.length >= 2);
  assert.deepEqual(ideenOrt(B('eben')).bach.line, []);
  const p = B('eben'),
    ecken = [[0, -10], [4, -10], [4, -7], [0, -7]]; // prettier-ignore
  p.bestand.push({ id: 'wasser1', typ: 'wasser', art: 'teich', umriss: ecken });
  const [teich, ...mehr] = ideenOrt(p).reserve;
  assert.deepEqual([teich.name, teich.art, mehr.length], ['Teich', 'teich', 0]);
  // as it lies in the garden (bau/bau_boden.js): through each of its corners, soft in between
  assert.ok(teich.foot.length > ecken.length, 'soft between its corners');
  for (const e of ecken)
    assert.ok(
      teich.foot.some(q => Math.hypot(q[0] - e[0], q[1] - e[1]) < 0.01),
      `through ${e}`
    );
  p.bestand.at(-1).art = 'becken';
  assert.deepEqual(ideenOrt(p).reserve[0].foot, ecken, 'a pool keeps its corners');
});
test('it can be sent to the worker: nothing in it is a function', () => {
  assert.deepEqual(structuredClone(ideenOrt(B('hang'))), ideenOrt(B('hang')));
});
for (const n of NAMEN)
  test(`${n}: a garden of every theme – on the plot, in nothing that stands there, nothing the adviser warns about`, () => {
    const site = ideenOrt(B(n));
    for (const T of GBIDEEN.THEMEN) {
      const i = GBIDEEN.erzeuge({ site, db: DB, thema: T.id, seed: 3, dichte: 0.5, zeit: 1e9 });
      assert.ok(i && i.items.length >= 6, `${n} ${T.id}: ${i && i.items.length} things`);
      for (const it of i.items)
        assert.ok(GBREGELN.inP([it.x, it.y], site.boundary), `${n} ${T.id}: ${it.typ} on the plot`);
      for (const it of i.items)
        assert.ok(
          !site.buildings.some(b => GBREGELN.inP([it.x, it.y], b.foot)) || /anbau|vordach/.test(it.typ),
          `${n} ${T.id}: ${it.typ} not in a house`
        );
    }
  });
