// v26-blick: the planned trees and shrubs near by – every kind has its own flowers, hollow petals, stamens, buds, umbels, catkins; no two bunches alike; what it costs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.window = globalThis;
const { GPBLFORM: F } = await import('../../src/gplan/gp_bluete_form.js'),
  { GPBLDATEN } = await import('../../src/gplan/gp_bluete_daten.js'),
  ARTEN = JSON.parse(
    readFileSync(new URL('../../extra/pflanzen/dist/gartenplaner/pflanzen.json', import.meta.url))
  ).arten.filter(p => /baum|strauch|kletter/.test((p.darstellung || {}).typ || ''));
const strauss = n => Array.from({ length: n }, (_, i) => [i * 0.3, 1 + (i % 5) * 0.2, 0, 0.6, 0.4, 0.3]);
const baue = (id, hex, L, k, o) => {
  const G = F.bauen(id, hex, L, k, o);
  let q,
    n = 0;
  while (!(q = G.next()).done) n++;
  return { ...q.value, schritte: n };
};
const masse = (g, i0 = 0, i1 = g.pos.length) => {
  const a = [9, 9, 9],
    b = [-9, -9, -9];
  for (let i = i0; i < i1; i += 3)
    for (let k = 0; k < 3; k++) {
      a[k] = Math.min(a[k], g.pos[i + k]);
      b[k] = Math.max(b[k], g.pos[i + k]);
    }
  return b.map((v, k) => v - a[k]);
};

test('every tree and shrub of the plant data has flowers of its own kind, whole and in measure', () => {
  assert.ok(ARTEN.length > 50);
  for (const p of ARTEN) {
    const g = baue(p.id, p.darstellung.bluete, strauss(1), 3),
      n = g.pos.length / 3;
    assert.ok(n > 8 && g.nor.length === n * 3 && g.col.length === n * 3 && g.uv.length === n * 2, p.id);
    assert.ok(Math.max(...g.idx) < n && g.idx.length === g.n * 3, p.id);
    for (const v of [...g.pos, ...g.nor, ...g.col]) assert.ok(Number.isFinite(v), p.id);
    for (let i = 0; i < n; i += 7) assert.ok(Math.abs(Math.hypot(...g.nor.slice(i * 3, i * 3 + 3)) - 1) < 0.02, p.id);
    // a bunch is as large as a hand at most
    assert.ok(Math.max(...masse(g)) < 0.24, p.id + ' ' + masse(g));
    assert.ok(g.blueten.length > 0 && g.uv.every((v, i) => (i % 2 ? true : v > 1.5)), p.id);
  }
});
test('a dog rose: one to three wide flowers of five hollow petals; an apple: a bunch; an elder: an umbel of many small stars', () => {
  const rose = F.rezept('hundsrose'),
    apfel = F.rezept('apfel-topaz'),
    holunder = F.rezept('holunder');
  assert.ok(rose.d > apfel.d && rose.n[1] <= 3 && apfel.n[1] >= 5);
  assert.ok(holunder.n[0] > 50 && holunder.d < 0.02 && holunder.r > 0.06);
  assert.equal(F.rezept('birne-williams'), F.rezept('birne-clapps'));
  assert.notEqual(F.rezept('birne-williams'), apfel);
  // the petals are not flat: within one bunch their normals look many ways
  const g = baue('hundsrose', '#f4c8d0', strauss(1), 5),
    W = new Set();
  for (let i = 0; i < g.nor.length; i += 3) W.add([0, 1, 2].map(k => Math.round(g.nor[i + k] * 4)).join());
  assert.ok(W.size > 30, String(W.size));
  // foot and rim of a petal are not of one colour
  const hell = [];
  for (let i = 0; i < g.col.length; i += 3) hell.push(g.col[i] * 0.3 + g.col[i + 1] * 0.6 + g.col[i + 2] * 0.1);
  assert.ok(Math.max(...hell) > 1.5 * hell.sort((a, b) => a - b)[Math.floor(hell.length / 5)]);
});
test('no two bunches are alike, the same plant is always the same, and it looks out of its crown', () => {
  const a = baue('apfel-topaz', '#f7e1e6', strauss(1), 1),
    b = baue('apfel-topaz', '#f7e1e6', strauss(1), 2),
    c = baue('apfel-topaz', '#f7e1e6', strauss(1), 1);
  assert.deepEqual(a.pos, c.pos);
  assert.notDeepEqual(a.pos.slice(0, 60), b.pos.slice(0, 60));
  const L = strauss(30).map(e => [e[0], e[1], e[2], 1, 0, 0]),
    g = baue('kirsche', '#ffffff', L, 4);
  assert.ok(g.blueten.reduce((s, q) => s + q.n[0], 0) / g.blueten.length > 0.35);
});
test('a plant keeps to its triangles: fewer bunches, not coarser ones', () => {
  for (const id of ['holunder', 'birne-williams', 'weissdorn', 'waldkiefer']) {
    const g = baue(id, '#f5f5f0', strauss(150), 6, { max: 12000 });
    assert.ok(g.n < 14500, id + ' ' + g.n);
    assert.ok(g.schritte > 0);
  }
  // … and far away a bunch is sixty triangles
  const { pos, col } = F.strauss();
  assert.ok(pos.length / 9 === 60 && col.length === pos.length);
  for (const p of ARTEN) {
    const w = F.wie(p.id);
    assert.ok(w.s > 0.01 && w.s < 0.09, p.id);
  }
  assert.ok(Object.keys(GPBLDATEN.ART).length > 60);
});
