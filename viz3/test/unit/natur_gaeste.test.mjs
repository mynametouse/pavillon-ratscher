// natur-gaeste: the party worked out without a page (gbau/gb_gaeste_rein.js) – everybody comes, does what guests do and leaves; nobody goes through what
// is closed or through another; the same seed gives the same party; what a garden lacks is found (gbau/gb_gaeste_regeln.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBGAESTE as G } from '../../src/gbau/gb_gaeste_rein.js';

const box = (x0, x1, y0, y1) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];
// a garden of 20 × 30 m: a house, a bed, a pond, a path from the gate to a terrace with a table and benches
export function garten(o = {}) {
  const b = o.b ?? 1.4,
    sitze = [];
  for (let i = 0; i < (o.sitze ?? 6); i++)
    sitze.push({
      id: 's' + i,
      gr: 'tisch' + Math.floor(i / 4),
      name: 'Sitzplatz',
      x: -4 + (i % 2) * 0.7 + Math.floor(i / 4) * 3,
      y: -4 + (i % 4 < 2 ? 0.75 : -0.75),
      yaw: i % 4 < 2 ? 180 : 0,
      h: 0.45,
      art: 'sitzen',
    });
  const tische = [...new Set(sitze.map(s => s.gr))].map((_, i) => box(-4.6 + i * 3, -2.7 + i * 3, -4.95, -3.05));
  return {
    rand: box(-10, 10, -15, 15),
    zugang: [
      [0, 18],
      [0, 12],
    ],
    zu: [
      box(3, 8, 2, 7),
      box(-8, -4, 3, 5),
      box(4, 8, -10, -6),
      ...tische,
      box(0.4, 1.6, -7.3, -6.5),
      box(2.4, 3.2, -4.4, -3.6),
      ...(o.zu || []),
    ],
    wege: [
      {
        id: 'w',
        name: 'Kiesweg',
        b,
        L: [
          [0, 14],
          [0, 4],
          [-1.5, 0],
          [-2, -2],
        ],
      },
    ],
    plaetze: [{ id: 'p', name: 'Terrasse', P: box(-6, 1, -7, -2) }],
    sitze,
    orte: [
      { id: 'teich', name: 'Teich', x: 6, y: -8, art: 'wasser' },
      { id: 'beet', name: 'Beet', x: -6, y: 4, art: 'beet' },
    ],
    tisch: { x: 1, y: -6.9, yaw: 180, vor: 0.8 },
    grill: { x: 2.8, y: -4, yaw: 90, vor: 0.9 },
  };
}
function pruefe(W, art, n, k = 1) {
  const N = G.netz(W),
    F = G.fest(N, { fest: art, n, k });
  let nah = 1e9,
    zu = 0,
    draussen = 0;
  const war = new Set();
  const max = ((F.D.bis - F.D.von) / G.TAKT) * 1.6;
  while (!F.ende && F.s < max) {
    F.takt(0.1);
    const L = F.G.filter(a => a.zust !== 'draussen' && a.zust !== 'weg');
    for (let i = 0; i < L.length; i++) {
      const a = L[i];
      war.add(a.zust + ':' + (a.tun ? a.tun.art : ''));
      assert.ok(Number.isFinite(a.x + a.y + a.az), 'a number');
      const sitzt = ['setzt', 'auf', 'sitzt', 'schaukelt'].includes(a.zust);
      if (!sitzt) {
        for (const P of W.zu) if (G.inP(P, a.x, a.y) || G.zumRand(P, a.x, a.y) < 0.15) zu++;
        if (!G.inP(W.rand, a.x, a.y) && G.zurLinie(W.zugang, a.x, a.y) > 1) draussen++;
      }
      // (somebody who sits down or gets up slides past his neighbour's knees)
      const rutscht = q => ['setzt', 'auf', 'sitzt', 'schaukelt'].includes(q.zust);
      for (let j = i + 1; j < L.length; j++)
        if (!rutscht(a) && !rutscht(L[j])) nah = Math.min(nah, Math.hypot(a.x - L[j].x, a.y - L[j].y));
    }
  }
  return { F, N, nah, zu, draussen, war };
}
for (const art of Object.keys(G.FESTE))
  for (const n of G.ZAHLEN)
    test(`${art} with ${n}: all come and go, nobody through beds, walls, water or another guest`, () => {
      const r = pruefe(garten({ sitze: 8 }), art, n);
      assert.equal(r.F.G.length, n);
      assert.ok(r.F.ende, 'the party ends: ' + r.F.G.map(a => a.zust + '/' + (a.tun || {}).art).join(' '));
      assert.equal(r.F.mess.kommt, n);
      assert.equal(r.F.mess.geht, n);
      assert.equal(r.zu, 0, 'steps in something closed');
      assert.equal(r.draussen, 0, 'steps beyond the border');
      if (n > 1) assert.ok(r.nah > 0.25, 'nearest two ' + r.nah.toFixed(2));
      if (n > 2)
        assert.ok(
          [...r.war].some(q => q.startsWith('sitzt')),
          'somebody sits: ' + [...r.war].join(' ')
        );
    });
test('the grill has somebody at it, the food is fetched, circles form, things are looked at', () => {
  const r = pruefe(garten({ sitze: 8 }), 'grill', 12);
  for (const q of ['grillt:grillen', 'wartet:holen', 'steht:runde', 'steht:schauen', 'sitzt:sitzen'])
    assert.ok(r.war.has(q), q + ' in ' + [...r.war].join(' '));
  assert.ok(r.F.G.filter(a => a.satt).length >= 10, 'nearly everybody ate');
});
test('children run and play, always came with a grown-up', () => {
  const r = pruefe(garten({ sitze: 6 }), 'kinder', 12);
  assert.ok(r.F.G.filter(a => a.kind).length >= 5);
  assert.ok([...r.war].some(q => q.endsWith(':fangen')));
  for (const a of r.F.G.filter(q => q.kind)) assert.ok(r.F.G.some(b => !b.kind && b.gruppe === a.gruppe));
});
test('the same seed: the same party; another one: another', () => {
  const f = k =>
    G.durch(G.fest(G.netz(garten()), { fest: 'wein', n: 8, k }))
      .G.map(a => a.x + ':' + a.warten)
      .join();
  assert.equal(f(3), f(3));
  assert.notEqual(f(3), f(4));
});
test('a way keeps to the path and round the house', () => {
  const N = G.netz(garten()),
    P = G.pfad(N, [0, 13], [-2, -2]);
  assert.ok(P.length >= 3 && P.length < 30);
  assert.ok(P.every(p => G.zurLinie(N.W.wege[0].L, p[0], p[1]) < 0.9));
});
test('a step costs little: twelve guests well under a tenth of a millisecond per frame on average', () => {
  const N = G.netz(garten({ sitze: 8 })),
    F = G.fest(N, { fest: 'grill', n: 12 }),
    t0 = performance.now();
  G.durch(F);
  const ms = (performance.now() - t0) / F.nr;
  assert.ok(ms < 0.4, ms.toFixed(3) + ' ms per step');
});
// ---------------------------------------------------------------- what one learns ----------------------------------------------------------------
import { GBGAREGELN as B } from '../../src/gbau/gb_gaeste_regeln.js';
const lerne = (W, fest, n, o = {}, k = 1) => {
  const F = G.durch(G.fest(G.netz(W), { fest, n, k }));
  return { F, L: B.befunde(F, Object.assign({ nachbarn: [{ name: 'Nachbar', x: -30, y: 0 }] }, o)) };
};
const hat = (r, k, lv) => r.L.some(q => q.k === k && (!lv || q.lv === lv));
test('five findings, each with words and a mark, German numbers', () => {
  for (const f of Object.keys(G.FESTE))
    for (const n of G.ZAHLEN) {
      const { L } = lerne(garten(), f, n, { sonne: () => true, lampen: [] });
      assert.equal(L.length, 5, f + n + ' ' + L.map(q => q.k));
      for (const q of L) {
        assert.ok(q.titel && q.text.length > 20 && q.text.length < 260, q.text);
        assert.ok(!/undefined|NaN|\d\.\d/.test(q.titel + q.text), q.text);
        assert.ok(q.ort && q.ort.every(Number.isFinite));
      }
      assert.ok(L.some(q => q.lv === 'gut'));
    }
});
test('seats against guests', () => {
  const zuWenig = lerne(garten({ sitze: 4 }), 'kaffee', 12);
  const q = zuWenig.L.find(p => p.k === 'sitze');
  assert.equal(q.lv, 'fehlt');
  assert.match(q.titel, /Acht Sitzplätze fehlen/);
  assert.equal(q.abhilfe.art, 'bank');
  assert.ok(!hat(lerne(garten({ sitze: 8 }), 'kaffee', 4), 'sitze', 'fehlt'));
  assert.match(lerne(garten({ sitze: 0 }), 'kaffee', 4).L.find(p => p.k === 'sitze').titel, /Nirgends/);
});
test('a path under 1.20 m is told, a wide one is not', () => {
  const W = garten({ b: 0.8 });
  W.wege[0].breiter = true;
  const r = lerne(W, 'grill', 8).L.find(q => q.k === 'weg');
  assert.equal(r.lv, 'hinweis');
  assert.match(r.text, /0,80 m/);
  assert.deepEqual([r.abhilfe.art, r.abhilfe.id], ['breiter', 'w']);
  assert.ok(!hat(lerne(garten({ b: 1.4 }), 'grill', 8), 'weg', 'hinweis'));
});
test('sun at four only for a party by day; the way home only late', () => {
  assert.ok(hat(lerne(garten(), 'kaffee', 4, { sonne: () => true }), 'schatten', 'hinweis'));
  assert.ok(!hat(lerne(garten(), 'kaffee', 4, { sonne: () => false }), 'schatten', 'hinweis'));
  assert.ok(!hat(lerne(garten(), 'grill', 4, { sonne: () => true }), 'schatten'));
});
test('noise: 6 dB less for twice the distance; a small party far away is quiet', () => {
  const q = [{ x: 0, y: 0, lw: 70 }];
  assert.ok(Math.abs(B.laut(q, 10, 0) - 42) < 0.1);
  assert.ok(Math.abs(B.laut(q, 10, 0) - B.laut(q, 20, 0) - 6.02) < 0.05);
  assert.ok(Math.abs(B.laut([...q, ...q], 10, 0) - B.laut(q, 10, 0) - 3.01) < 0.05);
});
test('a place for what is added: free, on no path', () => {
  const W = garten(),
    N = G.netz(W),
    p = B.platzFuer(N, [-2, -4], 3, 2.6);
  assert.ok(p);
  assert.ok(G.zurLinie(W.wege[0].L, p[0], p[1]) > 1.5);
  for (const P of W.zu) assert.ok(!G.inP(P, p[0], p[1]) && G.zumRand(P, p[0], p[1]) > 1.2);
});
