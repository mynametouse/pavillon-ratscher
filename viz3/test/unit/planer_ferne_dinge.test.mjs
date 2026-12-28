// what stands on the far land (src/grund/ferne/ferne_dinge.js): trees of woods, gardens and rows, the woods' roof behind them, the houses of the village. docs/planer/ferne.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FERNEREIN as F } from '../../src/grund/ferne/ferne_rein.js';
import { FERNEDATEN as D } from '../../src/grund/ferne/ferne_daten.js';
import { FERNEDINGE as G } from '../../src/grund/ferne/ferne_dinge.js';

const { K, bild, flaeche, linie } = F,
  eck = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], // prettier-ignore
  ende = g => {
    for (let r = g.next(); ; r = g.next()) if (r.done) return r.value;
  };
// two pictures as the garden has them, the same things in both
function land(male) {
  const L = [bild(1024, 512), bild(1024, 2560)];
  for (const B of L) {
    B.k.fill(K.acker);
    male(B);
  }
  return L;
}
const baeume = (bilder, o = {}) => ende(G.baeume({ bilder, hoehe: () => 0, ...o })),
  liste = T =>
    Array.from({ length: T.n }, (_, i) => ({
      x: T.lage[4 * i],
      y: T.lage[4 * i + 1],
      z: T.lage[4 * i + 2],
      h: T.lage[4 * i + 3],
      r: T.mass[2 * i],
      art: G.BAEUME[T.art[i]],
    }));

test('a wood is full of trees, as high as a wood is, and in the field beside it stands none', () => {
  const L = liste(
      baeume(
        land(B => flaeche(B, [eck(200, 350, -50, 50)], K.laubwald)),
        { hoehe: (x, y) => 3 + x / 100 }
      )
    ),
    hoch = L.filter(b => b.h > 12);
  assert.ok(hoch.length > 15000 / 110 && hoch.length < 15000 / 25, `${hoch.length} trees`);
  for (const b of L) assert.ok(b.x > 199 && b.x < 351 && b.y > -51 && b.y < 51, `${b.x} ${b.y}`);
  for (const b of L) assert.ok(Math.abs(b.z - (3 + b.x / 100)) < 0.01);
  assert.ok(hoch.every(b => b.h < 32 && b.r > 2 && b.r < 8));
});

test('one does not look into a wood: at its edge the trees stand close, bushes between them', () => {
  const L = liste(baeume(land(B => flaeche(B, [eck(200, 350, -100, 100)], K.laubwald))));
  for (let y = -94; y <= 94; y += 4) {
    assert.ok(
      L.some(b => b.h > 9 && b.x < 211 && Math.abs(b.y - y) < 7),
      `no tree at ${y}`
    );
    assert.ok(
      L.some(b => b.x < 208 && Math.abs(b.y - y) < 4.5),
      `a gap at ${y}`
    );
  }
});

test('a wood near the garden is closed: from above one sees crowns, hardly any ground between them', () => {
  for (const id of [K.laubwald, K.mischwald, K.nadelwald]) {
    const L = liste(baeume(land(B => flaeche(B, [eck(60, 330, -90, 90)], id)))).filter(b => b.h > 9),
      deckung = (x0, x1) => {
        let n = 0,
          zu = 0;
        for (let x = x0; x < x1; x += 2)
          for (let y = -70; y < 70; y += 2) (n++, (zu += L.some(b => Math.hypot(b.x - x, b.y - y) < b.r)));
        return zu / n;
      };
    for (const [a, b] of [[80, 118], [125, 200], [200, 240]]) assert.ok(deckung(a, b) > 0.72, `${id} ${a}: ${deckung(a, b)}`); // prettier-ignore
  }
});

test('conifers stand in a conifer wood, broadleaf trees in a broadleaf wood, both in a mixed one', () => {
  const teil = id => {
    const L = liste(baeume(land(B => flaeche(B, [eck(200, 400, -100, 100)], id)))).filter(b => b.h > 12);
    return L.filter(b => /fichte|kiefer/.test(b.art)).length / L.length;
  };
  assert.equal(teil(K.laubwald), 0);
  assert.equal(teil(K.nadelwald), 1);
  const m = teil(K.mischwald);
  assert.ok(m > 0.25 && m < 0.75, String(m));
});

test('nothing grows on roads, in the water or through a roof', () => {
  const L = liste(
    baeume(
      land(B => {
        flaeche(B, [eck(150, 450, -200, 200)], K.garten);
        flaeche(B, [eck(200, 400, -50, 60)], K.mischwald);
        linie(B, [[150, 0], [450, 10]], 6, K.strasse); // prettier-ignore
        flaeche(B, [eck(260, 300, 20, 45)], K.wasser);
        flaeche(B, [eck(320, 332, -40, -30)], K.dach);
      })
    )
  );
  assert.ok(L.length > 100);
  for (const { x, y, r } of L) {
    assert.ok(Math.abs(y - ((x - 150) * 10) / 300) > 3, `on the road: ${x} ${y}`);
    assert.ok(!(x > 260 && x < 300 && y > 20 && y < 45), 'in the water');
    const d = Math.hypot(Math.max(320 - x, 0, x - 332), Math.max(-40 - y, 0, y + 30));
    assert.ok(d > Math.min(1.3, r), `in the house: ${d}`);
  }
});

test('in the gardens of a village stand small trees here and there, in the parks larger ones', () => {
  const L = liste(
      baeume(
        land(B => (flaeche(B, [eck(150, 350, -100, 100)], K.garten), flaeche(B, [eck(-350, -150, -100, 100)], K.gruen)))
      )
    ),
    garten = L.filter(b => b.x > 0),
    park = L.filter(b => b.x < 0);
  assert.ok(garten.length > 60 && garten.length < 300, `${garten.length} in the gardens`);
  assert.ok(park.length > 15 && park.length < 160, `${park.length} in the park`);
  const mittel = q => q.reduce((s, b) => s + b.h, 0) / q.length;
  assert.ok(mittel(garten) > 3.5 && mittel(garten) < 9, String(mittel(garten)));
  assert.ok(mittel(park) > mittel(garten) + 2);
});

test('a row of trees, a hedge and a single tree of the map stand where the map has them', () => {
  const L = liste(
    baeume(
      land(() => 0),
      { reihen: [{ art: 'laub', P: [[150, 0], [150, 100]] }, { art: 'hecke', P: [[-150, 0], [-150, 60]] }, { art: 'nadel', P: [[0, 200]] }] } // prettier-ignore
    )
  );
  const reihe = L.filter(b => b.x > 100),
    hecke = L.filter(b => b.x < -100),
    eins = L.filter(b => b.y > 150);
  assert.ok(reihe.length >= 10 && reihe.length <= 16, `${reihe.length} in the row`);
  assert.ok(reihe.every(b => Math.abs(b.x - 150) < 1.2 && b.h > 7));
  assert.ok(
    hecke.length > 15 && hecke.every(b => b.h < 5 && Math.abs(b.x + 150) < 1.2),
    `${hecke.length} in the hedge`
  );
  assert.equal(eins.length, 1);
  assert.match(eins[0].art, /fichte|kiefer/);
});

test('the nearest come first; far out they thin out and end, and there are never more than allowed', () => {
  const B = land(q => q.k.fill(K.mischwald)),
    T = baeume(B, { weit: 640 }),
    L = liste(T),
    d = L.map(b => Math.hypot(b.x, b.y)),
    dicht = (a, b) => (d.filter(q => q >= a && q < b).length / (Math.PI * (b * b - a * a))) * 1e4;
  for (let i = 1; i < d.length; i++) assert.ok(d[i] >= d[i - 1] - 24, 'not from near to far'); // (in rings a crown or two wide)
  assert.ok(Math.max(...d) < 660);
  assert.ok(dicht(600, 640) < 0.6 * dicht(200, 400), `${dicht(600, 640)} ${dicht(200, 400)}`);
  assert.ok(T.n < 24000, String(T.n));
  const W = liste(baeume(B, { weit: 640, max: 6000 }));
  assert.ok(W.length <= 6000 && W.length > 5000);
  assert.ok(
    W.filter(b => Math.hypot(b.x, b.y) < 180).length > 0.9 * L.filter(b => Math.hypot(b.x, b.y) < 180).length,
    'the near ones stay'
  );
});

test('near the garden only what the packet calls a wood grows, never on the property nor where a known tree stands', () => {
  const B = land(q => q.k.fill(K.mischwald)),
    L = liste(baeume(B, { frei: (x, y) => Math.hypot(x, y) > 30 })),
    innen = L.filter(b => Math.max(Math.abs(b.x), Math.abs(b.y)) < 120);
  assert.ok(innen.length > 200, String(innen.length));
  assert.ok(L.every(b => Math.hypot(b.x, b.y) > 30));
  // gardens and parks near by are the packet's matter: nothing is added there
  const P = liste(baeume(land(q => q.k.fill(K.garten))));
  assert.equal(P.filter(b => Math.max(Math.abs(b.x), Math.abs(b.y)) < 119).length, 0);
  assert.ok(P.length > 500);
});

test('the same land has the same trees every time', () => {
  const B = land(q => flaeche(q, [eck(150, 350, -100, 100)], K.mischwald)),
    [a, b] = [baeume(B), baeume(B)];
  assert.deepEqual(a.lage, b.lage);
  assert.deepEqual(a.art, b.art);
});

test('the roof of a wood lies below its tree tops, begins behind the first trees and is whole where no single tree stands any more', () => {
  const B = land(
      q => (
        flaeche(q, [eck(150, 500, -150, 150)], K.laubwald),
        flaeche(q, [eck(-1400, -900, -300, 300)], K.laubwald),
        flaeche(q, [eck(-250, 250, 205, 211)], K.gehoelz)
      )
    ),
    h = G.krone({ bilder: B, weit: 640 });
  assert.equal(h(153, 0, 1.5), 0);
  assert.equal(h(100, 0, 1.5), 0);
  for (let y = -80; y <= 80; y += 10)
    assert.equal(h(200, y, 1.5), 0, 'no roof near by: there one sees the trees and what lies under them');
  const nah = [];
  for (let y = -120; y <= 120; y += 10) nah.push(h(460, y, 2));
  assert.ok(Math.min(...nah) > 8 && Math.max(...nah) < 19, `${Math.min(...nah)} … ${Math.max(...nah)}`);
  assert.equal(h(0, 208, 1.5), 0, 'a strip of bushes is only bushes');
  const fern = [];
  for (let y = -250; y <= 250; y += 10) fern.push(h(-1150, y, 11));
  assert.ok(fern.reduce((s, v) => s + v, 0) / fern.length > 18, 'far out the full height');
});

test('a village a few kilometres away is no carpet: its houses and trees give it a skyline of a few metres', () => {
  const B = [
    ...land(
      q => (flaeche(q, [eck(1500, 2000, -200, 200)], K.garten), flaeche(q, [eck(300, 400, -100, 100)], K.garten))
    ),
    bild(1024, 16384),
  ];
  flaeche(B[2], [eck(5000, 6000, -400, 400)], K.siedlung);
  const h = G.krone({ bilder: B, weit: 640 });
  for (const x of [1750, 5500]) {
    const L = [];
    for (let y = -150; y <= 150; y += 7) L.push(h(x, y, x / 100));
    assert.ok(Math.max(...L) > 4 && Math.max(...L) < 14, `${x}: ${Math.max(...L)}`);
    assert.ok(Math.max(...L) - Math.min(...L) > 2);
  }
  assert.equal(h(350, 0, 3), 0, 'near by the houses themselves stand there');
});

// ---------------- houses ----------------
const haus = (x, y, b, l, o = {}) => ({
  id: K.dach,
  v: 1,
  hoch: 9,
  was: 'Wohngebäude',
  R: [eck(x, x + b, y, y + l)],
  ...o,
});
const haeuser = (dinge, o = {}) => ende(G.haeuser({ nah: D.packe(dinge, 0.1), hoehe: () => 0, land: 'TH', ...o }));
const ecken = N =>
  N.flatMap(q =>
    Array.from({ length: q.pos.length / 3 }, (_, i) => [
      q.pos[3 * i],
      q.pos[3 * i + 1],
      q.pos[3 * i + 2],
      q.fen[4 * i + 2],
    ])
  );

test('a house of the map becomes walls and a roof with a ridge, on the ground, of the height the map has', () => {
  const { netze, zahl } = haeuser([haus(200, 100, 9, 13)], { hoehe: (x, y) => 5 + (y - 100) / 13 }),
    P = ecken(netze),
    z = P.map(p => p[2]);
  assert.equal(zahl, 1);
  assert.ok(Math.max(...z) > 5.5 + 7 && Math.max(...z) < 5.5 + 10.5, String(Math.max(...z)));
  assert.ok(Math.min(...z) < 5, 'the walls reach into the ground');
  assert.ok(P.every(p => p[0] > 198.5 && p[0] < 210.5 && p[1] > 98.5 && p[1] < 114.5));
  const n = netze.reduce((s, q) => s + q.ix.length / 3, 0);
  assert.ok(n >= 14 && n < 80, `${n} triangles`);
  // seen from outside every triangle turns the same way: walls look outwards, the roof up
  for (const { pos, nor, ix } of netze)
    for (let t = 0; t < ix.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map(k => [...pos.subarray(3 * ix[t + k], 3 * ix[t + k] + 3)]),
        u = b.map((v, k) => v - a[k]),
        w = c.map((v, k) => v - a[k]),
        q = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
        m = [...nor.subarray(3 * ix[t], 3 * ix[t] + 3)];
      assert.ok(q[0] * m[0] + q[1] * m[1] + q[2] * m[2] > 0);
    }
});

test('its walls have windows, the walls of a garage and every roof have none', () => {
  const stock = N => new Set(ecken(N.netze).map(p => p[3]));
  assert.ok(Math.max(...stock(haeuser([haus(200, 100, 9, 13)]))) >= 1);
  assert.ok(Math.min(...stock(haeuser([haus(200, 100, 9, 13)]))) === 0, 'roof');
  assert.deepEqual([...stock(haeuser([haus(200, 100, 5, 6, { hoch: 3, was: 'Garage' })]))], [0]);
});

test('houses of the packet are not built a second time, those far out not at all', () => {
  const L = [haus(100, 100, 9, 13), haus(300, 100, 9, 13), haus(1200, 100, 9, 13)];
  assert.equal(haeuser(L, { weit: 900 }).zahl, 2);
  assert.equal(haeuser(L, { weit: 900, ohne: (x, y) => Math.hypot(x, y) < 160 }).zahl, 1);
});

test('a church has a tower one sees from afar', () => {
  const hoch = q => Math.max(...ecken(haeuser([q]).netze).map(p => p[2]));
  assert.ok(hoch(haus(200, 100, 12, 28, { was: 'Kirche', hoch: 0 })) > 25);
  assert.ok(hoch(haus(200, 100, 12, 28, { hoch: 9 })) < 14);
});

test('a town of a thousand houses is done quickly and stays small', () => {
  const L = Array.from({ length: 1000 }, (_, i) =>
      haus(-600 + (i % 40) * 30, -380 + Math.floor(i / 40) * 30, 9 + (i % 4), 12 + (i % 5))
    ),
    t = performance.now(),
    { netze, zahl } = haeuser(L);
  assert.ok(zahl > 900);
  assert.ok(performance.now() - t < 2500, `${performance.now() - t} ms`);
  assert.ok(netze.reduce((s, q) => s + q.ix.length / 3, 0) < 60000);
  assert.ok(netze.length <= 8);
});

test('under a tree it is darker than beside it, whatever the class', () => {
  const B = land(() => 0),
    T = { n: 1, lage: Float32Array.of(200, 100, 0, 12), mass: Float32Array.of(4, 0.5), art: Uint8Array.of(0) },
    t = (q, x, y) => q.t[Math.floor((y + q.halb) / q.m) * q.n + Math.floor((x + q.halb) / q.m)];
  G.schatten(B, T);
  assert.ok(t(B[0], 200, 100) < 100 && t(B[0], 200, 100) > 60);
  assert.ok(t(B[0], 203, 100) > t(B[0], 200, 100));
  assert.equal(t(B[0], 208, 100), 128);
  assert.ok(t(B[1], 200, 100) < 128);
});

test('the edge of a wood a kilometre away is still trees, its inside and the gardens there are not', () => {
  const L = liste(
      baeume(
        land(
          B => (
            flaeche(B, [eck(800, 1300, -200, 200)], K.laubwald),
            flaeche(B, [eck(-1300, -800, -200, 200)], K.garten)
          )
        )
      )
    ),
    rand = L.filter(b => b.x < 830);
  assert.ok(rand.length > 30, String(rand.length));
  assert.equal(L.filter(b => b.x > 815 && b.x < 1050 && Math.abs(b.y) < 180).length, 0);
  assert.equal(L.filter(b => b.x < 0).length, 0);
  assert.ok(L.every(b => Math.hypot(b.x, b.y) < 1120));
});
