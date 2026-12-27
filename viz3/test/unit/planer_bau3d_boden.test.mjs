// the ground of the general garden planner (src/grund/bau/bau_boden*.js): everything flat lies on the triangles of the land, in the right order, water in its bed
//   node --no-warnings --test viz3/test/unit/planer_bau3d_boden.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GRUND } from '../../src/grund/grund_schema.js';
import { BAUBODEN } from '../../src/grund/bau/bau_boden.js';
import { BAUGITTER } from '../../src/grund/bau/bau_boden_gitter.js';
import { BAUZUG } from '../../src/grund/bau/bau_boden_zug.js';
const lade = b => {
  const paket = GRUND.lies(fs.readFileSync(new URL(`../../planer/beispiele/${b}.json`, import.meta.url), 'utf8')).paket;
  return { paket, H: { hoehe: GRUND.hoehe(paket), paket, fein: true } };
};
const E = Object.fromEntries(['eben', 'hang', 'l-form'].map(b => [b, lade(b)]));
const ecken = t => Array.from({ length: t.pos.length / 3 }, (_, i) => t.pos.slice(3 * i, 3 * i + 3));
const dreieck = (t, i) => [0, 1, 2].map(k => t.pos.slice(3 * t.idx[i + k], 3 * t.idx[i + k] + 3));
const inhalt2 = t => {
  let s = 0;
  for (let i = 0; i < t.idx.length; i += 3) {
    const [a, b, c] = dreieck(t, i);
    s += ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
  }
  return s;
};

test('the triangles of the land follow the measured ground, few where it is flat', () => {
  for (const b in E) {
    const { paket, H } = E[b],
      G = BAUGITTER.neu(paket, H.hoehe),
      K = G.kasten;
    let m = 0;
    for (let x = K[0] + 13; x < K[1] - 13; x += 0.7) for (let y = K[2] + 13; y < K[3] - 13; y += 0.7) m = Math.max(m, Math.abs(G.hoch(x, y) - H.hoehe(x, y)));
    assert.ok(m < 0.06, `${b}: ${m.toFixed(3)} m beside the ground`);
    assert.ok((G.nx - 1) * (G.ny - 1) * 2 <= 40000);
  }
  assert.ok(BAUGITTER.neu(E.eben.paket, E.eben.H.hoehe).schritt > BAUGITTER.neu(E.hang.paket, E.hang.H.hoehe).schritt);
});

test('what lies on the land is cut along its triangles: nothing pokes through, nothing is lost', () => {
  const { paket, H } = E.hang,
    G = BAUGITTER.neu(paket, H.hoehe),
    Q = [[-9.3, -20.2], [8.7, -23.1], [10.2, 14.7], [-6.4, 15.9]]; // prettier-ignore
  let s = 0;
  G.auf(Q, (P, z) => {
    s += BAUGITTER.flaeche(P);
    for (const p of P) assert.ok(Math.abs(z(p[0], p[1]) - G.hoch(p[0], p[1])) < 1e-6);
  });
  assert.ok(Math.abs(s - BAUGITTER.flaeche(Q)) < 1e-6);
  // the road: every corner of its asphalt the same few centimetres above the land, the triangles look up
  const t = BAUBODEN.netz({ ...paket.umgebung.wege[0], typ: 'weg' }, { ...H, fein: false, fern: true }).teile.get('asphalt');
  for (const p of ecken(t)) assert.ok(Math.abs(p[2] - G.hoch(p[0], p[1]) - BAUBODEN.LAGE.asphalt) < 1e-6);
  for (let i = 0; i < t.idx.length; i += 3) {
    const [a, b, c] = dreieck(t, i);
    assert.ok((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0);
  }
  const L = BAUZUG.rund(paket.umgebung.wege[0].linie, 6.3);
  let lang = 0;
  for (let i = 1; i < L.length; i++) lang += BAUZUG.weg(L[i - 1], L[i]);
  assert.ok(Math.abs(inhalt2(t) / (lang * 4.5) - 1) < 0.01);
});

test('a band has clean mitres; rounded corners stay within the pieces', () => {
  const L = [[0, 0], [10, 0], [10, 8], [22, 8]], // prettier-ignore
    R = BAUZUG.rund(L, 3),
    Z = BAUZUG.zug(R);
  assert.deepEqual([R[0], R[R.length - 1]], [L[0], L[3]]);
  let s = 0;
  for (let i = 0; i + 1 < Z.length; i++) {
    const Q = BAUZUG.stueck(Z, i, -1, 1);
    assert.ok(Q, 'folded over');
    s += BAUGITTER.flaeche(Q);
  }
  assert.ok(Math.abs(s - 2 * Z[Z.length - 1].s) < 0.05);
  const [u, d] = BAUZUG.lage(Z, 0)(3, 0.5);
  assert.ok(Math.abs(u - 3) < 0.05 && Math.abs(d - 0.5) < 1e-9);
});

test('the brook lies in its bed: cut out of the land, water below the banks, the bed below the water', () => {
  const { paket, H } = E.hang,
    G = BAUGITTER.neu(paket, H.hoehe),
    bach = paket.bestand.find(d => d.typ === 'wasser'),
    N = BAUBODEN.netz(bach, H),
    w = ecken(N.teile.get('wasser')),
    land = N && BAUBODEN.gelaende(paket, H).teile.get('wiese'),
    ohne = BAUBODEN.gelaende({ ...paket, bestand: paket.bestand.filter(d => d !== bach) }, H).teile.get('wiese');
  for (const p of w) assert.ok(p[2] < G.hoch(p[0], p[1]) + 0.03, 'water above the land');
  const loch = inhalt2(ohne) - inhalt2(land),
    lang = Math.hypot(73, 4.4);
  assert.ok(loch > lang * 1.4 && loch < lang * 3.2, `hole of ${loch.toFixed(1)} m²`);
  const tief = BAUBODEN.hoehe(paket, H.hoehe);
  assert.ok(tief(-3, -31.4) < H.hoehe(-3, -31.4) - 0.25);
  assert.equal(tief(0, 10), H.hoehe(0, 10));
  // somebody else draws the land, without beds: the water lies on it
  const oben = BAUBODEN.netz(bach, { ...H, bett: false });
  assert.deepEqual([...oben.teile.keys()], ['wasser']);
  for (const p of ecken(oben.teile.get('wasser'))) assert.ok(p[2] > G.hoch(p[0], p[1]) + 0.03);
});

test('every kind of way, water and area gives finite triangles, also on the slope and simply', () => {
  const { paket, H } = E.hang,
    P = [[-6, -20], [3, -21], [5, -12], [0, -9], [-1, -14], [-7, -13]], // prettier-ignore
    L = [[-8, -20], [0, -12], [6, -14]]; // prettier-ignore
  const D = [
    ...['asphalt', 'pflaster', 'platten', 'kies', 'erde', 'gras', 'holz', undefined].flatMap(belag => [{ typ: 'weg', belag, linie: L, breite: 1.4 }, { typ: 'weg', belag, umriss: P }]), // prettier-ignore
    ...['bach', 'graben', 'fluss'].map(art => ({ typ: 'wasser', art, linie: L })),
    ...['teich', 'see', 'becken'].map(art => ({ typ: 'wasser', art, umriss: P })),
    ...['terrasse', 'beet', 'rasen', 'wiese', 'acker', 'wald', 'hof', 'parkplatz', 'sand', undefined].map(art => ({ typ: 'flaeche', art, umriss: P })), // prettier-ignore
  ];
  for (const d of D)
    for (const h of [H, { ...H, fein: false, fern: true }]) {
      const N = BAUBODEN.netz(d, h),
        name = `${d.typ} ${d.belag || d.art}`;
      assert.ok(N.zahl() > 0, name);
      for (const [stoff, t] of N.teile) {
        assert.ok(BAUBODEN.STOFFE[stoff], `${name}: ${stoff} is no material`);
        assert.ok([...t.pos, ...t.nor, ...t.uv, ...t.col].every(Number.isFinite), name);
        assert.equal(t.uv.length / 2, t.pos.length / 3);
        assert.equal(t.col.length, t.pos.length);
      }
    }
});

test('the ground of an example stays within its budget', () => {
  for (const b in E) {
    const { paket, H } = E[b],
      stoffe = new Set(),
      alle = [BAUBODEN.gelaende(paket, H)];
    for (const d of paket.bestand) if (['weg', 'wasser', 'flaeche'].includes(d.typ)) alle.push(BAUBODEN.netz(d, H));
    for (const d of paket.umgebung.wege) alle.push(BAUBODEN.netz({ ...d, typ: 'weg' }, { ...H, fein: false, fern: true }));
    let z = 0,
      rufe = 0;
    for (const N of alle) ((z += N.zahl()), (rufe += N.teile.size), [...N.teile.keys()].forEach(s => stoffe.add(s)));
    assert.ok(z < 90000 && rufe <= 14, `${b}: ${z} triangles, ${rufe} draw calls`);
  }
});
