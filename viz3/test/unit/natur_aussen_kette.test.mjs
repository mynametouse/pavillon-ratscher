// natur-aussen: strings of lights from point to point – what holds them, how they hang, what they are made of (gbau/gb_kette.js, gg/gg_dinge_kette_rein.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GBKETTE as KT } from '../../src/gbau/gb_kette.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBMASSE } from '../../src/gbau/gb_masse.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GGDATEN as D } from '../../src/gg/gg_dinge_daten.js';
import { GGKETTEREIN as R } from '../../src/gg/gg_dinge_kette_rein.js';

const GK = { THREE, RoundedBoxGeometry };
const U = {
  baeume: [[0, 0, 2.5, 9]],
  waende: [{ a: [10, -3], b: [10, 3], n: [-1, 0], z: 2.45 }],
};

test('a point at a tree is tied to it, one at a house hangs on its wall, everywhere else stands a post', () => {
  const St = KT.stuetzen(
    [
      [0.7, 0.4],
      [5, 0.2],
      [9.3, 0.5],
    ],
    U,
    { h: 2.4 }
  );
  assert.deepEqual(
    St.map(s => s.art),
    ['baum', 'pfosten', 'wand']
  );
  assert.deepEqual([St[0].x, St[0].y], [0, 0], 'at the trunk, not at the point');
  assert.ok(Math.abs(St[2].x - 9.95) < 1e-9 && Math.abs(St[2].y - 0.5) < 0.01, 'just before the wall: ' + St[2].x);
  assert.ok(St[2].z < 2.45 && St[2].z > 2, 'under the eaves');
});

test('a cord longer than 9 m gets posts in between, not in the middle of a table; points close together do not make a forest of posts', () => {
  const lang = KT.stuetzen(
    [
      [0, 20],
      [20, 20],
    ],
    {},
    { h: 2.4 }
  );
  assert.equal(lang.length, 4);
  for (let i = 1; i < lang.length; i++) assert.ok(Math.hypot(lang[i].x - lang[i - 1].x, 0) <= 9.4);
  // a table stands where the post would be: it goes beside it, on the line
  const tisch = (x, y) => !(Math.abs(x - 6) < 1.2 && Math.abs(y - 20) < 0.6),
    um = KT.stuetzen(
      [
        [0, 20],
        [12, 20],
      ],
      { frei: tisch },
      { h: 2.7 }
    );
  assert.equal(um.length, 3);
  assert.ok(tisch(um[1].x, um[1].y) && Math.abs(um[1].x - 6) < 1.6 && um[1].y === 20, 'at ' + um[1].x);
  const eng = KT.stuetzen(
    Array.from({ length: 21 }, (_, i) => [i * 0.4, 20 + Math.sin(i)]),
    {},
    { h: 2.4 }
  );
  assert.ok(eng.length <= 4 && eng.length >= 3, 'posts ' + eng.length);
  assert.ok(Math.abs(eng[eng.length - 1].x - 8) < 1e-9, 'it ends where it was drawn');
});

test('strings that meet hang on one post: the second is tied to the first one’s', () => {
  const O = [0, 0, 0],
    eins = KT.stuetzen(
      [
        [0, 0],
        [5, 0],
      ],
      {},
      { h: 2.4 }
    );
  R.teile(eins, { kette: 'birnen' }, O);
  const k = eins[1].kopf;
  assert.ok(Math.hypot(k[0] - 5, k[1]) < 0.06 && k[2] > 2.2 && k[2] < 2.5, 'its head ' + k);
  const zwei = KT.stuetzen(
      [
        [5.2, 0.2],
        [5, 4],
      ],
      { posten: [k] },
      { h: 2.4 }
    ),
    P = R.teile(zwei, { kette: 'lampions' }, O);
  assert.deepEqual(
    zwei.map(s => s.art),
    ['mast', 'pfosten']
  );
  assert.deepEqual([zwei[0].x, zwei[0].y, zwei[0].z], [k[0], k[1], k[2]]);
  assert.equal(P.filter(p => p.m === 'stirn').length, 1, 'one post of its own');
  // … and none near: a post of its own
  assert.equal(
    KT.stuetzen(
      [
        [6, 0],
        [6, 4],
      ],
      { posten: [k] },
      { h: 2.4 }
    )[0].art,
    'pfosten'
  );
});

test('the cord begins and ends at its hooks and sags as one with weight does', () => {
  const a = [0, 0, 2.4],
    b = [6, 0, 2.4],
    B = KT.bogen(a, b, 0.075);
  assert.deepEqual(B(0), a);
  assert.ok(B(1).every((v, i) => Math.abs(v - b[i]) < 1e-9));
  const tief = 2.4 - B(0.5)[2];
  assert.ok(tief > 0.45 && tief < 0.9, 'sag over 6 m: ' + tief);
  assert.ok(2.4 - KT.bogen(a, [3, 0, 2.4], 0.075)(0.5)[2] < tief * 0.55, 'a short one sags less');
  // drawn tighter where it would hang into the faces of those who walk under it; a short one is left as it hangs
  const E = KT.bogen([0, 0, 2.7], [9, 0, 2.6], 0.075, 1.95);
  for (let t = 0; t <= 1; t += 0.02) assert.ok(E(t)[2] > 1.94, 'height ' + E(t)[2]);
  assert.ok(E(0.5)[2] < 2.1, 'it still hangs');
  assert.deepEqual(KT.bogen(a, [3, 0, 2.4], 0.075, 1.95)(0.5), KT.bogen(a, [3, 0, 2.4], 0.075)(0.5));
  // between a high and a low hook the lowest point lies nearer to the low one
  const C = KT.bogen([0, 0, 3], [6, 0, 2], 0.075);
  let t0 = 0;
  for (let t = 0; t <= 1; t += 0.01) if (C(t)[2] < C(t0)[2]) t0 = t;
  assert.ok(t0 > 0.55, 'lowest at ' + t0);
  for (const s of Object.keys(KT.ARTEN)) assert.ok(KT.ARTEN[s].eur > 0 && KT.ARTEN[s].text.length > 40, s);
});

test('every kind in parts: known stuffs, finite, not too many triangles, light where it hangs', () => {
  const St = [
    { art: 'baum', x: 100, y: 50, z: 2.5, zb: 1, r: 0.12 },
    { art: 'pfosten', x: 104.5, y: 51, z: 2.4, zb: 1.1 },
    { art: 'wand', x: 109, y: 50, z: 2.3, zb: 1.2, n: [-1, 0] },
  ];
  for (const [id, A] of Object.entries(KT.ARTEN)) {
    const P = R.teile(St, { kette: id }, [100, 50, 1]),
      box = new THREE.Box3(),
      v = new THREE.Vector3();
    let tris = 0;
    for (const p of P) {
      assert.ok(D.STOFF[p.m], id + ': stuff ' + p.m);
      if (['lohe', 'hof', 'funken', 'lampe'].includes(p.t)) continue;
      const g = D.geo(GK, p),
        q = g.attributes.position;
      tris += q.count / 3;
      assert.ok(q.array.every(Number.isFinite), id + ': ' + p.t + ' of ' + p.m);
      for (let i = 0; i < q.count; i++) box.expandByPoint(v.fromBufferAttribute(q, i));
    }
    if (process.env.V)
      console.log(
        id,
        Math.round(tris),
        box.min.toArray().map(q => +q.toFixed(2)),
        box.max.toArray().map(q => +q.toFixed(2)),
        P.length
      );
    assert.ok(tris < 9500 && tris > 900, id + ': triangles ' + tris);
    // it reaches from the trunk to the wall, its feet stand on the ground there
    assert.ok(box.min.x < 0 && box.max.x > 8.9 && box.max.x < 9.05, id + ': ' + box.min.x + ' … ' + box.max.x);
    assert.ok(Math.abs(box.min.y - 0.1) < 0.12, id + ': foot at ' + box.min.y);
    const L = P.filter(p => p.t === 'lampe' || p.t === 'lohe');
    if (A.licht) assert.ok(L.length >= 4 && L.length < 14, id + ': lamps ' + L.length);
    else assert.equal(L.length, 0);
    for (const p of L) assert.ok(p.c[2] > 1.2 && p.c[2] < 2.6, id + ': a lamp at ' + p.c[2]);
    // the same string looks the same every time
    assert.equal(JSON.stringify(R.teile(St, { kette: id }, [100, 50, 1])), JSON.stringify(P));
  }
});

test('lanterns in a tree: on boughs well apart, none lower than a head; without boughs they hang out of the crown', () => {
  const s = { art: 'baum', x: 5, y: 5, z: 2.5, zb: 0.4, r: 0.12 },
    A = Array.from({ length: 30 }, (_, i) => ({
      x: 5 + Math.cos(i) * (0.6 + (i % 5) * 0.3),
      y: 5 + Math.sin(i) * (0.6 + (i % 5) * 0.3),
      z: 2.2 + (i % 6) * 0.3,
      r: 0.02 + (i % 3) * 0.01,
    }));
  for (const [name, L] of [
    ['boughs', A],
    ['none', []],
  ]) {
    const P = R.imBaum([s], [L], [5, 5, 0.4]),
      F = P.filter(p => p.t === 'lohe');
    assert.equal(F.length, 6, name);
    let tris = 0;
    for (const p of P) if (!['lohe', 'hof'].includes(p.t)) tris += D.geo(GK, p).attributes.position.count / 3;
    assert.ok(tris < 6000, name + ': triangles ' + tris);
    for (const [i, p] of F.entries()) {
      assert.ok(p.c[2] > 1.3 && p.c[2] < 3.7, name + ': height ' + p.c[2]);
      for (const q of F.slice(0, i)) assert.ok(Math.hypot(p.c[0] - q.c[0], p.c[1] - q.c[1]) > 0.35, name + ': apart');
    }
  }
});

test('a cut through a tree: the trunk is found among boughs, the rope lies round it', () => {
  const ring = (x, y, r, n) =>
    Array.from({ length: n }, (_, i) =>
      [i, i + 1].map(k => [x + r * Math.cos((k / n) * 2 * Math.PI), y + r * 1.1 * Math.sin((k / n) * 2 * Math.PI)])
    );
  const S = R.scheibe([...ring(3, 4, 0.13, 14), ...ring(3.4, 4.2, 0.04, 8), ...ring(2.7, 3.6, 0.05, 8)]);
  assert.ok(Math.hypot(S.x - 3, S.y - 4) < 0.01 && Math.abs(S.r - 0.136) < 0.01, JSON.stringify([S.x, S.y, S.r]));
  assert.ok(S.um.length > 10);
  for (const p of S.um) {
    const d = Math.hypot(p[0] - 3, p[1] - 4);
    assert.ok(d > 0.13 && d < 0.165, 'rope at ' + d);
  }
  assert.equal(R.scheibe([]), null);
});

test('in the catalogue: built, listed with its price, nothing the adviser minds when it hangs at a house', () => {
  const T = GBKAT.typ(KT.ID);
  assert.ok(T && T.frei === 'linie' && T.karten.length === Object.keys(KT.ARTEN).length);
  const o = GBKAT.opts(KT.ID, {
      kette: 'lampions',
      f: {
        p: [
          [-3, 0],
          [3, 0],
        ],
        b: 0.2,
      },
    }),
    B = GBBAU.build(KT.ID, o),
    s = GBLISTE.summe(B);
  assert.equal(B.facts.name.length > 3, true);
  assert.ok(s.alles > 80 && s.alles < 160, 'costs ' + JSON.stringify(s));
  const haus = [
      [-2, -2],
      [2, -2],
      [2, 2],
      [-2, 2],
    ],
    M = GBREGELN.check([{ id: 1, typ: KT.ID, x: 0, y: 0, az: 90, B }], {
      boundary: [
        [-30, -30],
        [30, -30],
        [30, 30],
        [-30, 30],
      ],
      buildings: [{ key: 'haus', name: 'Haus', g: 'n', h: 3, foot: haus }],
      paths: [
        [
          [-5, -1],
          [5, 1],
        ],
      ],
    });
  assert.deepEqual(
    M.filter(m => m.lvl !== 'gut').map(m => m.k),
    []
  );
});

test('no neighbour to measure to: a string overhead neither counts for a distance nor snaps', () => {
  const bank = { id: 1, typ: 'gartenbank', x: 0, y: 0, az: 90, o: {} },
    kette = {
      id: 2,
      typ: KT.ID,
      x: 0,
      y: 1.5,
      az: 90,
      o: {
        kette: 'birnen',
        f: {
          p: [
            [-3, 0],
            [3, 0],
          ],
          b: 0.2,
        },
      },
    },
    site = {
      boundary: [
        [-30, -30],
        [30, -30],
        [30, 30],
        [-30, 30],
      ],
      buildings: [],
    };
  assert.equal(GBMASSE.abstaende(bank, [bank, kette], site).teil, null);
  assert.ok(GBMASSE.abstaende(kette, [bank, kette], site).teil, 'the string itself may tell how far it is');
  assert.deepEqual(GBMASSE.raste(kette, 0.1, 1.4, [bank, kette], site).art, []);
});
