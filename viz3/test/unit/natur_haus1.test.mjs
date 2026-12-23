// natur-haus1: the bungalow, the greenhouse and the washhouse of today with what stands in them – built in node as their modules build them
// (fixtures/garten_bauten.mjs). The pictures of the small things (fields inside, none over another), the light out of the windows, and what
// must hold for the furnishing: nothing through a wall, a floor or a ceiling, nothing in the way of a door, one mesh per material and reach.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lade } from './fixtures/garten_bauten.mjs';
const M = await lade(
  'core/geo.js',
  'pavilion/interior.js',
  'garden/site_base.js',
  'garden/garten_kit.js',
  'garden/huelle.js',
  'garden/carport.js',
  'garden/holzhaus.js',
  'garden/greenhouse.js',
  'garden/bungalow.js',
  'garden/washhouse.js'
);
const { BUILD } = M,
  { HAUS1, HS, HI, HD, WOHNEN, WERKEL, FENSTERLICHT } = globalThis;

test('the pictures: every field lies inside, none over another, the fabrics are opaque and none is one flat colour', () => {
  for (const [name, F, n] of [
    ['spuren', HAUS1.SR, HAUS1.SN],
    ['stoffe', HS.SF, HS.SN],
    ['druck', HI.DR, 512],
    ['bild', HAUS1.BR, 512],
  ]) {
    const L = Object.entries(F);
    for (const [k, [x, y, w, h]] of L)
      assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= n && y + h <= n, name + ' ' + k);
    for (let i = 0; i < L.length; i++)
      for (let j = i + 1; j < L.length; j++) {
        const [a, [x, y, w, h]] = L[i],
          [b, [p, q, r, s]] = L[j];
        assert.ok(x + w <= p || p + r <= x || y + h <= q || q + s <= y, name + ': ' + a + ' over ' + b);
      }
  }
  const d = HS.malen();
  assert.equal(d.length, HS.SN * HS.SN * 4);
  for (const [k, [x0, y0, w, h]] of Object.entries(HS.SF)) {
    let lo = 255,
      hi = 0;
    for (let y = 0; y < h; y += 3)
      for (let x = 0; x < w; x += 3) {
        const i = ((HS.SN - 1 - y0 - y) * HS.SN + x0 + x) * 4;
        assert.equal(d[i + 3], 255);
        lo = Math.min(lo, d[i + 1]);
        hi = Math.max(hi, d[i + 1]);
      }
    assert.ok(hi - lo > 12, 'woven, not painted: ' + k + ' ' + lo + ' ' + hi);
  }
});

test('the light before a window: nothing at the wall’s foot, brightest a little out, gone at its far end and at its sides', () => {
  const h = FENSTERLICHT.hell;
  assert.ok(h(0, 0.3, 0) < 0.02 && h(0, 0.3, 1) < 0.01);
  for (const v of [0.1, 0.3, 0.6]) assert.ok(h(0, 0.001, v) < 0.03 && h(0, 0.999, v) < 0.03, String(v));
  let best = 0,
    wo = 0;
  for (let v = 0; v <= 1; v += 0.02) if (h(0, 0.3, v) > best) [best, wo] = [h(0, 0.3, v), v];
  assert.ok(best > 0.5 && wo > 0.08 && wo < 0.35, best + ' ' + wo);
  assert.ok(h(0, 0.5, 0.15) < h(0, 0.35, 0.15), 'the bar in the middle of the window throws its shadow');
  assert.ok(h(2, 0.5, 0.5) > 0.9 && h(2, 0, 0) === 0);
});

test('the ground round the bungalow is one picture: the sum of what falls out of its windows, never burnt, nothing in the house', () => {
  const [G] = [...FENSTERLICHT.GRUND.values()];
  assert.ok(G && G.Q.length >= 11, 'windows and lanterns: ' + (G && G.Q.length));
  assert.equal(
    G.Q.filter(q => q.me).length,
    FENSTERLICHT.L.filter(e => e.me.parent === G.me.parent).length,
    'one pane for each patch before a window'
  );
  const n = 96,
    an = f => FENSTERLICHT.summe(G.E, G.haus, G.Q, G.Q.map(f), n),
    alle = an(() => 1),
    ort = i => [
      G.E[0] + (((i % n) + 0.5) / n) * (G.E[1] - G.E[0]),
      G.E[2] + ((Math.floor(i / n) + 0.5) / n) * (G.E[3] - G.E[2]),
    ];
  assert.ok(an(() => 0).every(v => v === 0));
  let hoch = 0;
  alle.forEach((v, i) => {
    const [x, y] = ort(i);
    assert.ok(v >= 0 && v < 1);
    hoch = Math.max(hoch, v);
    if (Math.abs(x) < 2.5 && Math.abs(y) < 2.5) assert.equal(v, 0, 'in the house ' + x + ' ' + y);
    // (the picture ends in the dark: no edge on the lawn)
    if (i % n === 0 || i % n === n - 1 || i < n || i >= n * n - n)
      assert.ok(v < 0.01, 'at the rim ' + x + ' ' + y + ' ' + v);
  });
  assert.ok(hoch > 0.5, String(hoch));
  // every light alone is no brighter than all together, and lies in its own rectangle
  G.Q.forEach((q, k) => {
    const S = an((_, j) => (j === k ? 1 : 0));
    S.forEach((v, i) => {
      const [x, y] = ort(i);
      assert.ok(v <= alle[i] + 1e-6);
      if (v > 0)
        assert.ok(
          x > q.box[0] - 0.2 && x < q.box[1] + 0.2 && y > q.box[2] - 0.2 && y < q.box[3] + 0.2,
          k + ': ' + x + ' ' + y
        );
    });
    assert.ok(Math.max(...S) > 0.25, 'light ' + k + ' ' + Math.max(...S));
  });
});

test('the eye in a room: open by day, a little closed by the lamp at night, outside as ever', () => {
  const c = BUILD.bungalow.descs[0].b.c,
    w = BUILD.washhouse.descs[0].b.c,
    g = BUILD.greenhouse.descs[0].b.c,
    a = FENSTERLICHT.auge;
  assert.ok(a(c[0], c[1], 0.14, 1.8) > 1.5 && a(w[0], w[1], 0.1, 1.8) > 1.5);
  assert.ok(a(c[0], c[1], 0.14, 0.74) < 0.85);
  assert.equal(a(c[0], c[1], 0.14, 1), 1);
  assert.equal(a(c[0] + 5, c[1] + 6, 0, 1.8), 1);
  assert.equal(a(g[0], g[1], 0, 1.8), 1, 'under glass it is as bright as outside');
});

// the things' vertices in the building's own frame, thing by thing (groups made by HAUS1.nah)
const dinge = (k, fn) => {
  const b = BUILD[k].descs[0].b,
    a = (b.az * Math.PI) / 180,
    root = BUILD[k].root;
  root.updateMatrixWorld(true);
  root.traverse(g => {
    if (g.name !== 'haus1') return;
    g.traverse(o => {
      if (!o.isMesh) return;
      const p = o.geometry.attributes.position,
        v = o.position.clone(),
        E = [],
        B = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        const dx = v.x - b.c[0],
          dy = -v.z - b.c[1],
          L = [dx * Math.sin(a) + dy * Math.cos(a), -dx * Math.cos(a) + dy * Math.sin(a), v.y];
        for (let j = 0; j < 3; j++) {
          B[2 * j] = Math.min(B[2 * j], L[j]);
          B[2 * j + 1] = Math.max(B[2 * j + 1], L[j]);
        }
        E.push(L);
      }
      fn(B, o, E);
    });
  });
};
const rund = B => B.map(v => +v.toFixed(3)).join(' ');

test('in the bungalow nothing sticks through a wall, the floor, the roof or the ceiling, and the way from door to door is free', () => {
  const e = 0.006,
    schlecht = [];
  let n = 0;
  // natur-innen (Falko, 23.12.2026: slopes inside, no flat ceiling): over the room itself the boards of the roof, corner by corner
  const schraege = y => 2.15 + (2.5 - Math.abs(y)) * 0.42 - 0.02 * Math.hypot(1, 0.42);
  dinge('bungalow', (B, o, E) => {
    const mx = (B[0] + B[1]) / 2,
      my = (B[2] + B[3]) / 2,
      mz = (B[4] + B[5]) / 2;
    const haupt = Math.abs(mx) < 2.4 && my > -2.4 && my < 2.4 && mz > 0.1 && mz < schraege(my),
      anbau = mx > -2.4 && mx < 1.4 && my > -3.9 && my <= -2.4 && mz > 0.1 && mz < 2.0;
    if (!haupt && !anbau) return;
    n++;
    // (in the kitchen window's and the other windows' depth a sill reaches into the wall)
    const x1 = anbau || my < -2.4 ? 1.4 : 2.4,
      raus = [
        -2.4 - B[0],
        B[1] - x1,
        -3.9 - B[2],
        B[3] - 2.4,
        0.14 - B[4],
        haupt ? Math.max(...E.map(e => e[2] - schraege(e[1]))) : B[5] - (my > -2.5 ? 2.13 : 1.98),
      ];
    if (Math.max(...raus) > e)
      schlecht.push(rund(B) + ' ' + o.geometry.type + ' ' + raus.map(v => v.toFixed(3)).join('/'));
    // the runner from the front door to the back door: only cloth, fringes and shadow on it
    if (
      B[2] < 0.3 &&
      B[3] > -0.3 &&
      B[4] < 1.9 &&
      B[5] > 0.18 &&
      B[1] < 2.3 &&
      B[0] > -2.3 &&
      o.material.name !== 'haus1-schatten'
    )
      schlecht.push('in the way: ' + rund(B));
  });
  assert.ok(n > 1200, 'things: ' + n);
  assert.deepEqual(schlecht.slice(0, 12), []);
});

test('in the washhouse nothing sticks through a wall, and the door’s way in is free', () => {
  const schlecht = [];
  let n = 0;
  dinge('washhouse', (B, o) => {
    const mx = (B[0] + B[1]) / 2,
      my = (B[2] + B[3]) / 2;
    if (Math.abs(mx) > 0.94 || Math.abs(my) > 1.14 || B[5] < 0.1) return;
    n++;
    const raus = [-0.94 - B[0], B[1] - 0.94, -1.14 - B[2], B[3] - 1.14, 0.1 - B[4]];
    if (Math.max(...raus) > 0.006) schlecht.push(rund(B) + ' ' + o.geometry.type);
    if (B[0] < -0.4 && B[2] < 0.3 && B[3] > -0.3 && B[4] < 1.8 && B[5] > 0.16) schlecht.push('in the way: ' + rund(B));
  });
  assert.ok(n > 200, 'things: ' + n);
  assert.deepEqual(schlecht.slice(0, 12), []);
});

test('in the greenhouse the plants stay inside the glass, the path between the beds is free', () => {
  const schlecht = [];
  let n = 0;
  dinge('greenhouse', (B, o, E) => {
    const mx = (B[0] + B[1]) / 2,
      my = (B[2] + B[3]) / 2;
    if (Math.abs(mx) > 1 || Math.abs(my) > 0.7) return;
    n++;
    // (under the roof corner by corner: a string of bulbs along the ridge and down a rafter lies in one long box)
    const dach = y => 1.45 + ((0.7 - Math.min(0.7, Math.abs(y))) / 0.7) * 0.6,
      raus = [-1 - B[0], B[1] - 1, -0.7 - B[2], B[3] - 0.7, Math.max(...E.map(e => e[2] - dach(e[1])))];
    if (Math.max(...raus) > 0.02)
      schlecht.push(rund(B) + ' ' + raus.map(v => v.toFixed(3)).join('/') + ' ' + o.geometry.type);
    // one walks between them: no fruit and no stem in the middle of the path
    if (E.some(e => e[0] > -0.6 && Math.abs(e[1]) < 0.12 && e[2] > 0.3 && e[2] < 1.9))
      schlecht.push('in the way: ' + rund(B));
  });
  assert.ok(n > 1000, 'things: ' + n);
  assert.deepEqual(schlecht.slice(0, 12), []);
});

test('the list of what there is has no double and names every house', () => {
  const L = HAUS1.LISTE;
  assert.ok(L.length > 80, String(L.length));
  assert.equal(new Set(L.map(q => q.haus + ':' + q.key)).size, L.length);
  for (const h of ['bungalow', 'greenhouse', 'washhouse']) assert.ok(L.filter(q => q.haus === h).length >= 8, h);
  assert.ok(HD && WOHNEN && WERKEL);
});
