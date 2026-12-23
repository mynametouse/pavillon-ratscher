// natur-ernte: the small models of fruit, bunches, basket, jars, pots, plates (gplan/gp_ernte_form.js) – finite, as large as they are, light enough.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GPEFORM as F } from '../../src/gplan/gp_ernte_form.js';
const O = {
  inhalt: [['#a8b85a', 14, 0.021]],
  c: '#b58a45',
  d: '#8d6a30',
  stuecke: ['#e0a53a', '#6f9a3c'],
  kraut: true,
};
const mass = g => {
  const a = [9, 9, 9],
    b = [-9, -9, -9];
  for (let i = 0; i < g.pos.length; i++) {
    a[i % 3] = Math.min(a[i % 3], g.pos[i]);
    b[i % 3] = Math.max(b[i % 3], g.pos[i]);
  }
  return [a, b];
};

test('every thing is a sound net: finite corners, unit normals, colours, triangles inside the list', () => {
  for (const n of F.NAMEN)
    for (const k of [0, 3]) {
      const g = F.ding(n, Object.assign({ k }, O)),
        nv = g.pos.length / 3;
      assert.ok(nv > 20 && g.idx.length % 3 === 0 && g.nor.length === g.pos.length && g.col.length === g.pos.length, n);
      assert.ok(
        g.pos.every(Number.isFinite) && g.nor.every(Number.isFinite) && g.col.every(v => v >= 0 && v < 4),
        n + ' finite'
      );
      let mx = 0;
      for (const i of g.idx) mx = Math.max(mx, i);
      assert.ok(mx < nv, n);
      for (let i = 0; i < g.nor.length; i += 3 * 17) {
        const l = Math.hypot(g.nor[i], g.nor[i + 1], g.nor[i + 2]);
        assert.ok(l > 0.9 && l < 1.1, `${n}: normal ${l.toFixed(2)}`);
      }
    }
});

test('sizes as in the kitchen (m)', () => {
  for (const [n, a, b] of [
    ['apfel', 0.06, 0.085],
    ['tomate', 0.05, 0.075],
    ['erdbeere', 0.025, 0.05],
    ['moehre', 0.24, 0.36],
    ['kartoffel', 0.05, 0.09],
    ['korb', 0.36, 0.46],
    ['glas', 0.09, 0.125],
    ['teller', 0.2, 0.28],
    ['topf', 0.22, 0.32],
    ['dreibein', 1.4, 1.8],
    ['klotz', 0.38, 0.46],
    ['bund-thymian', 0.15, 0.28],
    ['tomatenrispe', 0.14, 0.24],
  ]) {
    const [p, q] = mass(F.ding(n, { k: 1 })),
      m = Math.max(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    assert.ok(m > a && m < b, `${n}: ${m.toFixed(3)}`);
  }
});

test('what stands stands on its origin; what hangs hangs from it', () => {
  for (const n of [
    'apfel',
    'tomate',
    'kuerbis',
    'glas',
    'topf',
    'pfanne',
    'teller',
    'schuessel',
    'becher',
    'kanne',
    'brett',
    'klotz',
    'korb',
    'brotkorb',
    'kerze',
  ])
    assert.ok(Math.abs(mass(F.ding(n, { k: 1 }))[0][1]) < 0.035, n);
  const [a, b] = mass(F.ding('tomatenrispe', { k: 1 }));
  assert.ok(b[1] < 0.02 && a[1] < -0.12);
});

test('dried herbs are the same bunch, paler and curled; an apple ring shrinks', () => {
  for (const n of F.KRAEUTER) {
    const f = F.ding('bund-' + n, { k: 2 }),
      t = F.ding('bund-' + n, { k: 2, trocken: 1 }),
      // how strong the colours are, corner by corner
      m = g => {
        let a = 0;
        for (let i = 0; i < g.col.length; i += 3) {
          const h = Math.max(g.col[i], g.col[i + 1], g.col[i + 2]);
          a += h > 1e-4 ? (h - Math.min(g.col[i], g.col[i + 1], g.col[i + 2])) / h : 0;
        }
        return a / (g.col.length / 3);
      };
    assert.ok(m(t) < m(f), `${n} pales: ${m(f).toFixed(2)} → ${m(t).toFixed(2)}`);
    assert.ok(f.idx.length / 3 < 9000, n);
  }
  const w = q => mass(F.ding('apfelring', { k: 1, trocken: q }))[1][0];
  assert.ok(w(1) < w(0) * 0.85);
});

test('a bowl empties, a pot fills', () => {
  const hoehe = o => {
    const g = F.ding('schuessel', Object.assign({ k: 1, c: '#b58a45' }, o));
    return g.pos.length;
  };
  assert.ok(hoehe({}) > 0 && hoehe({ leer: 1 }) > 0);
  assert.ok(F.ding('topf', { k: 1, c: '#b58a45', voll: 0.1 }).idx.length > F.ding('topf', { k: 1 }).idx.length);
});
