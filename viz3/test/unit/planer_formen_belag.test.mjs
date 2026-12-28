// what lies on ground that jumps (src/grund/formen/formen_belag.js): the cover of a way is cut along the edge of every step, and each piece lies on its own tread; where a stair
// is cut into a place the place's cover ends at its sides
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FORMENBELAG } from '../../src/grund/formen/formen_belag.js';

// a strip six metres long and a metre wide, its cells 30 cm, corners in metres of the plot
const streifen = () => {
    const xy = [],
      ix = [],
      n = 20,
      m = 4;
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) xy.push(i * 0.3, j * 0.25);
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const a = j * (n + 1) + i;
        ix.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1);
      }
    return { xy, ix };
  },
  // steps at these places along x, 15 cm each
  STUFEN = [1.13, 2.47, 3.81, 5.2],
  hoehe = x => 0.15 * STUFEN.filter(s => x > s).length,
  kante = s => ({ an: x => x - s }),
  // the pieces as they are drawn: three corners each { x, y, z }, z as the cover asks for it
  ecke = (G, N, k) => {
    const n0 = G.xy.length / 2;
    if (k < n0) return { x: G.xy[k * 2], y: G.xy[k * 2 + 1], z: hoehe(G.xy[k * 2]) };
    const [a, b, c, u, v, w, px] = N.neu[k - n0],
      auf = i => G.xy[a * 2 + i] * u + G.xy[b * 2 + i] * v + G.xy[c * 2 + i] * w;
    return { x: auf(0), y: auf(1), z: hoehe(px) };
  },
  dreiecke = (G, N) => {
    const D = [];
    for (let t = 0; t < N.ix.length; t += 3) D.push([0, 1, 2].map(i => ecke(G, N, N.ix[t + i])));
    return D;
  },
  m2 = ([a, b, c]) => ((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) / 2;

test('every piece of the cover lies on one tread, level, and all of the way is covered as before', () => {
  const G = streifen(),
    N = FORMENBELAG.schneide(G.xy, G.ix, STUFEN.map(kante)),
    D = dreiecke(G, N);
  let summe = 0;
  for (const d of D) {
    const z = d.map(p => p.z);
    assert.ok(Math.max(...z) - Math.min(...z) < 1e-9, `a piece from ${d.map(p => p.x.toFixed(2))} hangs over a step`);
    assert.ok(m2(d) > 0, 'a piece turned over');
    summe += m2(d);
  }
  assert.ok(Math.abs(summe - 6) < 1e-6, `${summe} m²`);
});
test('its corners stay on the line of the edge: no gap in front of the stone', () => {
  const G = streifen(),
    D = dreiecke(G, FORMENBELAG.schneide(G.xy, G.ix, STUFEN.map(kante)));
  for (const s of STUFEN)
    for (const seite of [-1, 1]) {
      const an = D.flat().filter(p => Math.abs(p.x - s) < 1e-9 && Math.abs(p.z - hoehe(s + seite * 0.01)) < 1e-9);
      assert.ok(Math.min(...an.map(p => p.y)) < 1e-9 && Math.max(...an.map(p => p.y)) > 1 - 1e-9, `the edge at ${s}`);
    }
});
test('nothing is touched where the ground does not jump', () => {
  const G = streifen();
  assert.equal(FORMENBELAG.schneide(G.xy, G.ix, [kante(-3), kante(9)]), null);
  assert.equal(FORMENBELAG.schneide(G.xy, G.ix, []), null);
  // … and beside the edges the old corners stay in use, so what others remember by their number stays right
  const N = FORMENBELAG.schneide(G.xy, G.ix, [kante(1.13)]);
  // (eight triangles are cut, in three pieces each)
  assert.ok(N.neu.length <= 72, `${N.neu.length} new corners for one edge`);
  assert.ok(N.ix.some(k => k < G.xy.length / 2));
});
test('a stair cut into a place takes the cover away where it lies, to the centimetre', () => {
  const G = streifen(),
    // a bent stair comes in pieces, each of them convex, either way round
    loch = [
      [[2.05, 0.35], [3.4, 0.35], [3.4, 1.2], [2.05, 1.2]], // prettier-ignore
      [[3.4, 1.2], [4, 1.2], [4.2, 0.5], [3.4, 0.35]], // prettier-ignore
    ],
    D = dreiecke(G, FORMENBELAG.schneide(G.xy, G.ix, loch.map(P => ({ weg: P })))),
    in1 = (x, y) => x > 2.05 && x < 3.4 && y > 0.35,
    in2 = (x, y) => x > 3.4 && y > 0.35 + ((x - 3.4) * 0.15) / 0.8 && x < 4 + (0.2 * (1.2 - y)) / 0.7;
  let summe = 0;
  for (const d of D) {
    const [x, y] = ['x', 'y'].map(k => d.reduce((s, p) => s + p[k], 0) / 3);
    assert.ok(!in1(x, y) && !in2(x, y), `something still lies at ${x.toFixed(2)}, ${y.toFixed(2)}`);
    summe += m2(d);
  }
  // (counted out: what is left of the six square metres)
  let frei = 0;
  for (let x = 0.005; x < 6; x += 0.01) for (let y = 0.005; y < 1; y += 0.01) if (!in1(x, y) && !in2(x, y)) frei += 1e-4; // prettier-ignore
  assert.ok(Math.abs(summe - frei) < 0.01, `${summe.toFixed(3)} m² are left instead of ${frei.toFixed(3)}`);
});

// ---------------- on a thing that stands in the garden ----------------
// (three's own classes, so that the attributes are what the page has)
const { BufferAttribute, BufferGeometry, Mesh } = await import('three');
const ding = (m = 'weg_kies', platz = [10, 20]) => {
    const { xy, ix } = streifen(),
      n = xy.length / 2,
      g = new BufferGeometry(),
      pos = new Float32Array(n * 3),
      col = new Float32Array(n * 4).fill(1),
      uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) (pos.set([xy[i * 2], 0.02, -xy[i * 2 + 1]], i * 3), (col[i * 4] = xy[i * 2] / 6));
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(n * 3).fill(0.5), 3));
    g.setAttribute('uv', new BufferAttribute(uv, 2));
    g.setAttribute('color', new BufferAttribute(col, 4));
    g.setIndex(ix);
    const e = { g, m, base: pos.slice() },
      netz = new Mesh(g);
    return { L: { it: { typ: 'weg-frei' }, group: { children: [netz] }, own: [e], r: platz }, e, netz };
  },
  toSite = (r, x, y) => [r[0] + x, r[1] + y],
  // the works of a garden as formen_rein.js gives them: here steps across x = 11.13 and x = 13.81 of the plot
  boden = (S = [11.13, 13.81], mehr = {}) => ({
    werke: [{ art: 'stufen', kasten: [9, 17, 19, 22], kanten: [{ R: { an: x => S.reduce((d, s) => (Math.abs(x - s) < Math.abs(d) ? x - s : d), 1e9) }, s: 0 }], schnitt: [], ...mehr }], // prettier-ignore
  });
test('the net of a way that stands is cut where its steps are, its mesh shows the new one, and colours go on between the corners', () => {
  const { L, e, netz } = ding(),
    n0 = e.g.attributes.position.count;
  FORMENBELAG.lege(L, e, toSite, boden(), 1);
  const n = e.g.attributes.position.count;
  assert.ok(n > n0);
  assert.equal(netz.geometry, e.g);
  assert.equal(e.base.length, n * 3);
  for (let i = n0; i < n; i++) {
    const x = e.base[i * 3];
    assert.ok(Math.abs(e.g.attributes.color.getX(i) - x / 6) < 1e-6);
    assert.ok(Math.abs(e.base[i * 3 + 1] - 0.02) < 1e-6, 'its height above the ground');
    // it asks for the ground in the plot's metres, a hair beside itself
    const w = FORMENBELAG.ort(e, i);
    assert.ok(Math.hypot(w[0] - 10 - x, w[1] - 20 + e.base[i * 3 + 2]) < 0.01);
  }
  assert.equal(FORMENBELAG.ort(e, 3), null);
});
test('it is cut once for one shape of the ground, anew for another, and whole again without steps', () => {
  const { L, e } = ding(),
    ganz = e.g.attributes.position.count;
  FORMENBELAG.lege(L, e, toSite, boden(), 1);
  const g = e.g;
  FORMENBELAG.lege(L, e, toSite, boden(), 1);
  assert.equal(e.g, g, 'cut twice');
  L.r = [12, 20];
  FORMENBELAG.lege(L, e, toSite, boden(), 1);
  assert.notEqual(e.g, g, 'moved, it lies on other steps');
  FORMENBELAG.lege(L, e, toSite, null, 2);
  assert.equal(e.g.attributes.position.count, ganz);
  assert.equal(e.base.length, ganz * 3);
  assert.equal(FORMENBELAG.ort(e, ganz - 1), null);
});
test('far from every work, and for blades and plants, nothing is done', () => {
  for (const [m, platz] of [
    ['weg_kies', [100, 20]],
    ['gruen', [10, 20]],
    ['weg_rand', [10, 20]],
  ]) {
    const { L, e } = ding(m, platz),
      g = e.g;
    FORMENBELAG.lege(L, e, toSite, boden(), 1);
    assert.equal(e.g, g, m);
  }
});
test('a place gives way to the stair that is cut into it, the way that leads there does not', () => {
  // the stair of a way along y = 20.5, one metre wide, cut into the place from 1 m to 2.6 m of its line
  const K = boden([], { L: [[10, 20.5], [16, 20.5]], b: 0.5, schnitt: [{ a: 1, b: 2.6, z: 0 }] }), // prettier-ignore
    flaeche = e => {
      const p = e.base,
        ix = e.g.index.array;
      let s = 0;
      for (let t = 0; t < ix.length; t += 3) {
        const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3];
        s += Math.abs((p[b] - p[a]) * (p[c + 2] - p[a + 2]) - (p[b + 2] - p[a + 2]) * (p[c] - p[a])) / 2;
      }
      return s;
    };
  const P = ding();
  P.L.it.typ = 'platz-frei';
  FORMENBELAG.lege(P.L, P.e, toSite, K, 1);
  const fehlt = 6 - flaeche(P.e);
  // (the place reaches from y = 20 to 21: beside the way it ends under the low walls)
  assert.ok(Math.abs(fehlt - 1.6 * 0.86) < 0.02, `${fehlt.toFixed(2)} m² are gone`);
  const W = ding();
  FORMENBELAG.lege(W.L, W.e, toSite, K, 1);
  assert.ok(Math.abs(flaeche(W.e) - 6) < 1e-6);
});
