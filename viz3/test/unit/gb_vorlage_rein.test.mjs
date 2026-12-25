// E2.5 eigene Vorlagen 1: the pure data model of the saved "fertige Ecke" (gbau/gb_vorlage_rein.js) – Node, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBVORLAGEREIN as G } from '../../src/gbau/gb_vorlage_rein.js';

// the same turn as GB3D.rotOf / toSite (viz3/src/gbau/gb_3d.js L1291–1295), verbatim – GB3D itself does not run in Node
const rotOf = it => {
  const a = (it.az * Math.PI) / 180;
  return { cx: it.x, cy: it.y, c: Math.sin(a), s: Math.cos(a) };
};
const toSite = (r, lx, ly) => [r.cx + lx * r.c - ly * r.s, r.cy + lx * r.s + ly * r.c];
// GBAU.vorItems (gbau/gb_modus.js) with that turn and the 10 cm grid
const vorRef = (V, x, y, az) =>
  V.items.map(([typ, gx, gy, daz, o]) => {
    const p = toSite(rotOf({ x, y, az }), gx, gy);
    return {
      typ,
      x: Math.round(p[0] * 10) / 10 || 0,
      y: Math.round(p[1] * 10) / 10 || 0,
      az: (((az + daz) % 360) + 360) % 360,
      o: Object.assign({}, o),
    };
  });
let z = 42;
const rnd = () => (z = (z * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff,
  r1 = v => Math.round(v * 10) / 10 || 0;

test('the turn agrees with GB3D (rotOf/toSite) within 1e-6, the front edge (local +y) points to az − 90°', () => {
  for (let i = 0; i < 400; i++) {
    const az = r1(rnd() * 720 - 360),
      x = r1(rnd() * 60 - 30),
      y = r1(rnd() * 60 - 30),
      gx = r1(rnd() * 60 - 30),
      gy = r1(rnd() * 60 - 30),
      a = G.zuOrt(x, y, az, gx, gy),
      b = toSite(rotOf({ x, y, az }), gx, gy);
    assert.ok(Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6, `zuOrt at ${x}, ${y}, ${az}`);
    const [lx, ly] = G.ausOrt(x, y, az, b[0], b[1]);
    assert.ok(Math.abs(lx - gx) < 1e-6 && Math.abs(ly - gy) < 1e-6, `ausOrt at ${x}, ${y}, ${az}`);
  }
  for (const az of [0, 45, 90, 270, 359.9, -30]) {
    const a = (az * Math.PI) / 180,
      f = G.zuOrt(0, 0, az, 0, 1);
    assert.ok(Math.abs(f[0] + Math.cos(a)) < 1e-9 && Math.abs(f[1] - Math.sin(a)) < 1e-9, `front at ${az}`);
  }
});

test('structure → parts: the same as GBAU.vorItems for the groups of the catalogue', () => {
  for (const V of GBKAT.VORLAGEN)
    for (const [x, y, az] of [
      [0, 0, V.az],
      [10.3, -4.5, 270],
      [1, 2, 33.3],
      [5, 5, 359.9],
    ])
      assert.deepEqual(G.teile(V, x, y, az), vorRef(V, x, y, az), `${V.id} at ${x}, ${y}, ${az}`);
  // the options are copied, not shared with the catalogue
  const V = GBKAT.VORLAGEN[3],
    T = G.teile(V, 0, 0, 270);
  T[1].o.w = 99;
  assert.notEqual(V.items[1][4].w, 99);
});

test('parts → structure → parts: back to the start (the first part is the anchor, position and heading)', () => {
  const t = GBKAT.TYPEN.slice(0, 5).map(T => T.id),
    P = [
      { typ: t[0], x: 12.3, y: -4.5, az: 90, o: {} },
      { typ: t[1], x: 17.1, y: -3.2, az: 180, o: { w: 3 } },
      { typ: t[2], x: 12.3, y: 4.4, az: 90, o: {} },
      { typ: t[3], x: 8.5, y: -4.5, az: 270, o: {} },
      { typ: t[4], x: 12.3, y: -8.9, az: 90, o: {} },
    ],
    V = G.vorlage(P, 'Testecke', 'Fünf Teile zur Probe.');
  assert.equal(V.name, 'Testecke');
  assert.equal(V.az, 90);
  assert.deepEqual(V.items[0].slice(0, 4), [t[0], 0, 0, 0]);
  assert.deepEqual(G.teile(V, P[0].x, P[0].y, P[0].az), P);
  // at other places, the same shape moved rigidly (same turn, the 10 cm grid keeps it exact)
  const Q = G.teile(V, 1.2, 7.4, 270),
    Q2 = G.teile(V, 30.1, -2.7, 270);
  for (let i = 1; i < P.length; i++) {
    assert.ok(
      Math.abs(Q[i].x - Q[0].x - (Q2[i].x - Q2[0].x)) < 1e-6 && Math.abs(Q[i].y - Q[0].y - (Q2[i].y - Q2[0].y)) < 1e-6,
      `part ${i}`
    );
  }
  // parts without id, options as given
  for (const q of Q) assert.ok(!('id' in q));
  assert.equal(Q[1].o.w, 3);
});

test('cleaning: only types of the catalogue, within 30 m of the anchor, 1–40 parts, name and text cut', () => {
  const t = GBKAT.TYPEN[0].id,
    V = G.reinige({
      name: 'x'.repeat(60),
      text: 'y'.repeat(150),
      az: 720,
      items: [
        [t, 0, 0, 0, {}],
        ['bogus-xyz', 1, 0, 0, {}],
        [t, 31, 0, 0, {}],
        [t, 30, 0, 0, {}],
        [t, 0.04, 0, NaN, {}],
      ],
    });
  assert.equal(V.name.length, 40);
  assert.equal(V.text.length, 120);
  assert.equal(V.az, 0);
  assert.deepEqual(V.items, [
    [t, 0, 0, 0, {}],
    [t, 30, 0, 0, {}],
  ]);
  assert.equal(G.reinige({ name: '', items: [['bogus', 0, 0, 0, {}]] }), G.reinige({ name: '', items: [] }));
  assert.equal(G.reinige({ name: '  ', items: [[t, 0, 0, 0, {}]] }).name, 'Ecke');
  const many = Array.from({ length: 45 }, (_, i) => [t, i / 10, 0, 0, {}]);
  assert.equal(G.reinige({ name: '', items: many }).items.length, 40);
  assert.equal(G.reinige({ name: '', az: -90, items: [[t, 0, 0, 0, {}]] }).az, 270);
  assert.equal(G.reinige({ name: '', az: 359.6, items: [[t, 0, 0, 0, {}]] }).az, 0);
  assert.equal(G.vorlage([], 'Nur Namen'), null);
  assert.equal(G.vorlage([null, { x: 1, y: 2, az: 3 }, { typ: t, x: 4, y: 5, az: 6 }]).az, 6);
});

test('list: anlegen, ersetzen, löschen, max. 8 corners with ids e1…e8', () => {
  const t = GBKAT.TYPEN[0].id,
    V = G.reinige({ name: 'Ecke', items: [[t, 0, 0, 0, {}]] });
  let L = {};
  for (let i = 1; i <= 8; i++) {
    L = G.anlegen(L, Object.assign({}, V, { name: 'E' + i }));
    assert.equal(L['e' + i].id, 'e' + i);
  }
  assert.equal(G.platz(L), null);
  assert.equal(G.anlegen(L, V), null); // the list is full
  L = G.ersetzen(L, 'e3', Object.assign({}, V, { name: 'Neu' }));
  assert.equal(L.e3.name, 'Neu');
  assert.equal(L.e3.id, 'e3');
  assert.equal(G.ersetzen(L, 'e9', V), null);
  L = G.loeschen(L, 'e5');
  assert.equal(G.platz(L), 'e5');
  assert.equal(G.ersetzen(L, 'e5', V), null); // e5 is not there
  L = G.anlegen(L, V);
  assert.equal(L.e5.id, 'e5');
  assert.deepEqual(G.loeschen(L, 'e9'), L); // an unknown id changes nothing
  assert.equal(G.MAX, 8);
  assert.deepEqual(G.SLOTS, ['e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8']);
});

test('file: paket and lies, the pattern of pavillon-ratscher-entwurf', () => {
  const t = GBKAT.TYPEN.slice(0, 2).map(T => T.id),
    P2 = [
      { typ: t[0], x: 3, y: 4, az: 90, o: {} },
      { typ: t[1], x: 5, y: 4, az: 90, o: {} },
    ],
    V = G.vorlage(P2, 'Meine Ecke', 'Zwei Teile.');
  const p = G.paket(V, 1234567890123);
  assert.deepEqual(p, { art: 'pavillon-ratscher-ecke', v: 1, ts: 1234567890123, ecke: V });
  assert.deepEqual(G.lies(JSON.stringify(p)), { ok: true, ecke: V });
  assert.equal(typeof G.paket(V).ts, 'number');
  assert.equal(G.lies('{"art":"pavillon-ratscher-entwurf","v":1,"ecke":{}}').ok, false);
  assert.equal(G.lies('das ist kein JSON').ok, false);
  assert.equal(
    G.lies(JSON.stringify({ art: 'pavillon-ratscher-ecke', v: 1, ecke: { name: 'x', items: [] } })).ok,
    false
  );
});
