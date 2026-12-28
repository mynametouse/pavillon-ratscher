// earthworks: what a level area, its banks, a hollow, a mound and a retaining wall make of the ground, and how much earth that is (src/grund/formen/formen_rein.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flaeche, gezeichnet } from './planer_formen_netz.mjs';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { GELAENDEREIN } from '../../src/grund/welt/gelaende_rein.js';
import { BAUBETT } from '../../src/grund/bau/bau_bett.js';
import { FORMENREIN as F } from '../../src/grund/formen/formen_rein.js';
import { ERDE } from '../../src/grund/formen/formen_typen.js';

const RE = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], // prettier-ignore
  hang = x => 0.1 * x, // the land rises 10 cm a metre to the east
  nah = (a, b, q, was = '') => assert.ok(Math.abs(a - b) <= q, `${was} ${a} statt ${b} (± ${q})`),
  eben = (o = {}) => Object.assign({ art: 'eben', P: RE(-3, -2, 3, 2), z: 0, n: 2 }, o);

test('a level area is level up to its edge', () => {
  const K = F.kette([eben()], hang);
  for (const [x, y] of [[0, 0], [-2.99, 1.99], [2.99, -1.99], [1.2, 0.7]]) assert.equal(K.hoehe(x, y), 0); // prettier-ignore
});
test('beyond the edge a bank runs 1 : n to the ground, nowhere steeper', () => {
  for (const n of [1.5, 2, 3]) {
    const K = F.kette([eben({ n })], hang);
    let steil = 0,
      tief = 0;
    for (let x = -8; x < 8; x += 0.05) {
      steil = Math.max(steil, Math.abs(K.hoehe(x + 0.05, 0) - K.hoehe(x, 0)) / 0.05);
      if (x < -3) tief = Math.max(tief, K.hoehe(x, 0) - hang(x));
    }
    assert.ok(steil <= 1 / n + 1e-9, `1 : ${n} – ${steil}`);
    assert.ok(tief > 0.2, 'filled on the valley side');
  }
});
test('where the banks have run out nothing changes', () => {
  const K = F.kette([eben()], hang);
  for (const [x, y] of [[-5, 0], [5, 0], [0, 4], [0, -4], [40, 40], [-4.5, -3.5]]) assert.equal(K.hoehe(x, y), hang(x)); // prettier-ignore
});
test('there is no step anywhere between a level area and its banks', () => {
  const K = F.kette([eben()], (x, y) => 0.1 * x + 0.04 * Math.sin(2 * y));
  for (let x = -6; x < 6; x += 0.11)
    for (let y = -5; y < 5; y += 0.01) assert.ok(Math.abs(K.hoehe(x, y + 0.01) - K.hoehe(x, y)) < 0.012, `${x} ${y}`);
});
test('a wall on the valley side: the ground outside stays as it was', () => {
  const K = F.kette([eben({ tal: 'mauer' })], hang);
  assert.equal(K.hoehe(-3.1, 0), hang(-3.1));
  assert.equal(K.hoehe(-2.95, 0), 0);
  assert.ok(K.hoehe(3.2, 0) < hang(3.2) - 0.1, 'the hill side keeps its bank');
});
test('a wall on the hill side: the ground behind it stays as it was', () => {
  const K = F.kette([eben({ berg: 'mauer' })], hang);
  assert.equal(K.hoehe(3.1, 0), hang(3.1));
  assert.ok(K.hoehe(-3.2, 0) > hang(-3.2) + 0.1, 'the valley side keeps its bank');
});
test('a surface with a fall runs down that way, its banks begin at its own edge', () => {
  const K = F.kette([eben({ gef: [0, -0.02] })], () => 0);
  nah(K.hoehe(0, 1.9), -0.038, 1e-9);
  nah(K.hoehe(0, -1.9), 0.038, 1e-9);
  nah(K.hoehe(0, -2.02), 0.04, 0.002);
});
test('the balanced height: as much earth is taken away as is put on', () => {
  for (const grund of [hang, (x, y) => 0.02 * x * x + 0.1 * y, (x, y) => (x > 1 ? 0.8 : 0) + 0.05 * y]) {
    const K = F.kette([eben({ z: undefined })], grund),
      { ab, auf } = K.bilanz(0);
    assert.ok(ab > 0.3, 'something is moved');
    nah(ab, auf, 0.02 * ab, 'Aushub und Auftrag');
  }
});
test('on an even slope the balanced height is the one in the middle, and it can be set higher and lower from there', () => {
  nah(F.kette([eben({ z: undefined })], hang).werke[0].z, 0, 0.005);
  nah(F.kette([eben({ z: undefined, dz: 0.4 })], hang).werke[0].z, 0.4, 0.005);
});
test('as high as the ground above, as low as the ground below', () => {
  const oben = F.kette([eben({ z: undefined, stufe: 'oben' })], hang),
    unten = F.kette([eben({ z: undefined, stufe: 'unten' })], hang);
  nah(oben.werke[0].z, 0.3, 0.005);
  nah(unten.werke[0].z, -0.3, 0.005);
  assert.ok(oben.bilanz(0).ab < 0.02 && unten.bilanz(0).auf < 0.02);
});
test('the earth is counted right: half a metre deep between walls, 6 × 4 m', () => {
  const B = F.kette([eben({ z: -0.5, berg: 'mauer' })], () => 0).bilanz(0);
  nah(B.ab, 12, 0.12);
  assert.equal(B.auf, 0);
  nah(B.tief, 0.5, 1e-6);
  nah(B.flaeche, 24, 0.4);
});
test('banks are earth too: the same pit with banks 1 : 2 gives more', () => {
  const ab = F.kette([eben({ z: -0.5, n: 2 })], () => 0).bilanz(0).ab;
  // the prism round it: 20 m of edge × 0.5 × 1 m / 2, and the corners, each a quarter of a cone
  nah(ab, 12 + 5 + (Math.PI * 0.5) / 3, 0.8);
});
test('one work after another: the second acts on what the first one left', () => {
  const zwei = [eben({ z: -0.5, berg: 'mauer' }), eben({ P: RE(-1, -1, 1, 1), z: -0.8, berg: 'mauer' })],
    K = F.kette(zwei, () => 0);
  assert.deepEqual([K.hoehe(0, 0), K.hoehe(2, 0), K.hoehe(4, 0)], [-0.8, -0.5, 0]);
  nah(K.bilanz(1).ab, 4 * 0.3, 0.05, 'only what the second one takes');
  nah(K.bilanz().ab, 12 + 1.2, 0.2, 'both together');
  assert.deepEqual([K.nach(0)(0, 0), K.nach(1)(0, 0), K.nach(2)(0, 0)], [0, -0.5, -0.8]);
});
test('a hollow for the rain has a level bottom and a level rim, however the land falls, and says how much water it holds', () => {
  const P = RE(-4, -3, 4, 3),
    K = F.kette([{ art: 'mulde', P, tief: 0.4, n: 3, sohle: 'eben' }], x => 0.03 * x),
    z = K.hoehe(0, 0);
  nah(z, -0.4, 0.01, 'as deep as asked below the land in its middle');
  nah(K.hoehe(-1, 0.5), z, 1e-6);
  nah(K.hoehe(1, -0.5), z, 1e-6);
  for (const [x, y] of [[-4, 0], [4, 0], [0, 3], [-3.9, 2.9], [3, -3]]) nah(K.hoehe(x, y), 0, 0.02, `the rim at ${x} ${y}`); // prettier-ignore
  assert.ok(K.hoehe(-4.3, 0) < -0.03, 'behind the dam the land falls away again');
  nah(K.hoehe(-5.5, 0), 0.03 * -5.5, 1e-3);
  const { ab, wasser } = K.bilanz(0);
  assert.ok(wasser > 8 && wasser < 0.4 * 48 && wasser < ab, `${wasser} m³ water, ${ab} m³ earth`);
});
test('… on a steep slope the dam on the valley side holds the water, too', () => {
  const F5 = [[-2.5, -1.5], [2.5, -1.5], [2.5, 1.5], [-2.5, 1.5]],
    w = f => F.kette([{ art: 'mulde', P: F5, tief: 0.3, n: 3, sohle: 'eben' }], (x, y) => f * y).bilanz(0); // prettier-ignore
  assert.ok(w(0).wasser > 1.5, String(w(0).wasser));
  nah(w(0.17).wasser, w(0).wasser, 0.1);
  assert.ok(w(0.17).auf > 0.4 && w(0).auf < 0.01, 'a dam only where the land falls');
});
test('a soft hollow follows the slope and its sides are no steeper than asked', () => {
  const K = F.kette([{ art: 'mulde', P: RE(-4, -3, 4, 3), tief: 0.4, n: 3 }], x => 0.03 * x);
  nah(K.hoehe(0, 0), -0.4, 1e-6);
  let steil = 0;
  for (let y = -3.2; y < 3.2; y += 0.05) steil = Math.max(steil, Math.abs(K.hoehe(0, y + 0.05) - K.hoehe(0, y)) / 0.05);
  assert.ok(steil <= 1 / 3 + 1e-6 && steil > 0.25, String(steil));
});
test('a mound is ground as well: its own heights are laid on what is there', () => {
  const K = F.kette(
    [{ art: 'huegel', kasten: [-2, 2, -2, 2], auf: (x, y) => Math.max(0, 1 - Math.hypot(x, y) / 2) }],
    hang
  );
  nah(K.hoehe(0, 0), 1, 1e-9);
  nah(K.hoehe(1, 0), 0.1 + 0.5, 1e-9);
  assert.equal(K.hoehe(3, 0), hang(3));
  nah(K.bilanz(0).auf, (Math.PI * 4) / 3, 0.05);
});
test('a slope steeper than the bank: the bank ends within twelve metres instead of running on for ever', () => {
  const K = F.kette([eben({ n: 3 })], x => 0.5 * x),
    [x0] = K.werke[0].kasten;
  assert.ok(x0 >= -3 - 13 && x0 < -3 - 8);
  nah(K.hoehe(-3 - 12.5, 0), 0.5 * -15.5, 1e-9);
  assert.equal(K.werke[0].endlos, true);
  assert.equal(F.kette([eben()], hang).werke[0].endlos, false);
});

// ---------------- the retaining wall ----------------
test('a wall stands where there is a step, as high as the step', () => {
  const K = F.kette([eben({ tal: 'mauer', dick: 0.4 })], hang),
    [L, ...mehr] = K.mauern(0);
  assert.equal(mehr.length, 0, 'one wall, not pieces');
  assert.equal(L.seite, 'tal');
  // from corner to corner on the low side, running out along the two flanks
  const tief = L.p.filter(q => q[0] < -2.99);
  assert.ok(tief.length > 5);
  for (const [, , fuss, kopf] of tief) (nah(kopf, 0, 1e-6), nah(fuss, -0.34, 0.021));
  assert.ok(
    L.p.every(q => q[0] < 0),
    'none on the hill side'
  );
  nah(L.hoch, 0.34, 0.03);
  assert.ok(L.p[0][3] - L.p[0][2] < 0.15 && L.p.at(-1)[3] - L.p.at(-1)[2] < 0.15, 'it runs out low');
});
test('a wall on the hill side carries the ground behind it', () => {
  const K = F.kette([eben({ berg: 'mauer', dick: 0.4 })], hang),
    [L] = K.mauern(0);
  assert.equal(L.seite, 'berg');
  for (const [x, , fuss, kopf] of L.p) {
    nah(fuss, 0, 1e-6);
    assert.ok(kopf >= hang(x + 0.39), 'no earth looks over it');
  }
});
test('walls on all sides of a pit are one closed wall', () => {
  const [L, ...mehr] = F.kette([eben({ z: -0.5, berg: 'mauer' })], () => 0).mauern(0);
  assert.equal(mehr.length, 0);
  assert.equal(L.zu, true);
});
test('banks only: no wall', () => assert.deepEqual(F.kette([eben()], hang).mauern(0), []));

// ---------------- what is drawn ----------------
const NETZ = GELAENDEREIN.netz((x, y) => 0.1 * x + 0.2 * Math.sin(y / 3), 60, 1.5);
for (const [was, o] of [
  ['banks', {}],
  ['walls', { tal: 'mauer', berg: 'mauer' }],
])
  // prettier-ignore
  test(`the patch takes the place of the cells it covers, without a gap (${was})`, () => {
    const E = [eben(Object.assign({ z: 0.1 }, o))],
      B = F.flicken(NETZ, F.kette(E, NETZ.hoehe));
    assert.ok(B.zellen.length > 8);
    nah(flaeche(B), B.zellen.length * 2.25, 0.001);
    nah(flaeche(B) + flaeche({ pos: NETZ.pos, ix: B.rest }), 3600, 0.01);
  });
test('what one stands on is what is drawn, on the patch and beside it', () => {
  const K = F.kette([eben({ z: 0.1, tal: 'mauer' })], NETZ.hoehe),
    B = F.flicken(NETZ, K);
  for (let i = 0; i < 60; i++) {
    const x = -7 + ((i * 0.618) % 1) * 14,
      y = -6 + ((i * 0.3247) % 1) * 12,
      z = gezeichnet(B, x, y);
    nah(B.hoehe(x, y), Number.isNaN(z) ? NETZ.hoehe(x, y) : z, 1e-4, `${x} ${y}`);
    nah(B.hoehe(x, y), K.hoehe(x, y), 0.03, `${x} ${y}`);
  }
});
test('at a wall the drawn ground is level right up to it and untouched right behind it', () => {
  const B = F.flicken(NETZ, F.kette([eben({ z: 0.1, tal: 'mauer' })], NETZ.hoehe));
  for (const y of [-1.7, -0.33, 0.9]) {
    nah(gezeichnet(B, -2.99, y), 0.1, 1e-4);
    nah(gezeichnet(B, -3.06, y), NETZ.hoehe(-3.06, y), 0.002);
  }
});
// (a thin wall of concrete is 14 cm thick: earth that reached further out stood in front of it as a green tooth)
test('no earth stands in front of a thin wall, not at its corners either', () => {
  let was = [0, ''];
  for (let i = 0; i < 24; i++) {
    const w = i * 0.37,
      [c, s] = [Math.cos(w), Math.sin(w)],
      mx = i * 0.31 - 3,
      my = 2 - i * 0.23,
      P = RE(-2.5, -3, 2.5, 3).map(([x, y]) => [mx + x * c - y * s, my + x * s + y * c]),
      K = F.kette([eben({ P, z: 1.6, tal: 'mauer', dick: 0.14 })], NETZ.hoehe),
      B = F.flicken(NETZ, K);
    P.forEach((p, k) => {
      const a = P[(k + 3) % 4],
        b = P[(k + 1) % 4],
        weg = q => (l => [(p[0] - q[0]) / l, (p[1] - q[1]) / l])(Math.hypot(p[0] - q[0], p[1] - q[1])),
        [u, v] = [weg(a), weg(b)]; // out along both sides
      for (const [e, f] of [
        [0.09, -0.02],
        [0.09, -0.1],
        [0.09, -0.25],
        [-0.02, 0.09],
        [-0.1, 0.09],
        [-0.25, 0.09],
        [0.09, 0.09],
      ]) {
        const x = p[0] + u[0] * e + v[0] * f,
          y = p[1] + u[1] * e + v[1] * f,
          zuviel = gezeichnet(B, x, y) - NETZ.hoehe(x, y);
        if (zuviel > was[0]) was = [zuviel, `${i}/${k} ${e} ${f}`];
      }
    });
  }
  assert.ok(was[0] < 0.03, `${was[0].toFixed(2)} m of earth in front of the wall (${was[1]})`);
});
test('where a wall has run out the last low step is closed too: nobody looks through the ground', () => {
  const K = F.kette([eben({ z: 0.1, tal: 'mauer', berg: 'mauer' })], NETZ.hoehe),
    B = F.flicken(NETZ, K),
    L = K.mauern(0),
    steil = [];
  for (let t = 0; t < B.ix.length; t += 3) {
    const P = [0, 1, 2].map(k => [0, 1, 2].map(c => B.pos[B.ix[t + k] * 3 + c])),
      q = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[1][1] - P[0][1]) * (P[2][0] - P[0][0]);
    if (Math.abs(q) < 1e-7) steil.push(P);
  }
  let offen = 0;
  // once round, just outside of the outline
  for (let i = 0; i < 400; i++) {
    const u = (i / 400) * 20 - 10,
      s = Math.abs(u), // half way round: 3 along x, 4 along y, 3 along x
      v = s < 3 ? [s, -2, 0, -1] : s < 7 ? [3, s - 5, 1, 0] : [10 - s, 2, 0, 1],
      [x, y] = [v[0] * Math.sign(u || 1), v[1]],
      [nx, ny] = [v[2] * Math.sign(u || 1), v[3]],
      a = K.hoehe(x + nx * 0.029, y + ny * 0.029, F.SAUM),
      b = K.hoehe(x + nx * 0.032, y + ny * 0.032, F.SAUM);
    if (
      Math.abs(a - b) < 0.004 ||
      L.some(M =>
        M.p.some(
          (p, j) =>
            j &&
            Math.hypot(p[0] - x, p[1] - y) + Math.hypot(M.p[j - 1][0] - x, M.p[j - 1][1] - y) <
              Math.hypot(p[0] - M.p[j - 1][0], p[1] - M.p[j - 1][1]) + 1e-6
        )
      )
    )
      continue; // no step here, or a wall before it
    offen++;
    const zu = steil
      .filter(P =>
        [0, 1].every(
          c =>
            Math.min(...P.map(p => p[c])) < [x + nx * F.SAUM, y + ny * F.SAUM][c] + 0.002 &&
            Math.max(...P.map(p => p[c])) > [x + nx * F.SAUM, y + ny * F.SAUM][c] - 0.002
        )
      )
      .flatMap(P => P.map(p => p[2]));
    assert.ok(
      zu.length && Math.min(...zu) < Math.min(a, b) + 0.01 && Math.max(...zu) > Math.max(a, b) - 0.01,
      `open at ${x.toFixed(2)} ${y.toFixed(2)}: ${a.toFixed(3)} ${b.toFixed(3)}`
    );
  }
  assert.ok(offen > 5, 'there is such a place');
});
test('beside the work the patch is shaded like the ground round it, on the level like a level', () => {
  const n = [],
    K = F.kette([eben({ z: 0.1 })], NETZ.hoehe),
    hangt = (x, y) => [0.1, Math.cos(y / 3) / 15],
    B = F.flicken(NETZ, K, { neigung: hangt });
  for (let i = 0; i < B.pos.length / 3; i++) {
    const [x, y] = [B.pos[i * 3], B.pos[i * 3 + 1]],
      N = [B.nrm[i * 3], B.nrm[i * 3 + 1], B.nrm[i * 3 + 2]];
    nah(Math.hypot(...N), 1, 1e-5);
    if (Math.abs(x) < 2.5 && Math.abs(y) < 1.5) (nah(N[2], 1, 1e-6), n.push(i));
    else if (
      Math.abs(K.hoehe(x, y) - NETZ.hoehe(x, y)) < 1e-6 &&
      Math.hypot(Math.max(0, Math.abs(x) - 3), Math.max(0, Math.abs(y) - 2)) > 3
    )
      (nah(-N[0] / N[2], hangt(x, y)[0], 1e-4), nah(-N[1] / N[2], hangt(x, y)[1], 1e-4));
  }
  assert.ok(n.length > 100);
});
test('a land with a brook in it: its finer squares go or stay whole, and nothing gapes where the two nets meet', () => {
  const L = GELAENDEREIN.netz(hang, 60, 1.5),
    N = BAUBETT.netz(L, { bestand: [{ typ: 'wasser', art: 'bach', id: 'b', linie: [[-25, 6], [0, 5], [25, 7]], breite: 1.2 }] }), // prettier-ignore
    B = F.flicken(N, F.kette([eben({ z: 0.3, P: RE(-3, 0, 3, 5) })], N.hoehe), { fein: 10 });
  assert.ok(N.ix.length > L.ix.length, 'the brook cuts its squares finer');
  assert.ok(B.zellen.length > 8);
  nah(flaeche(B), B.zellen.length * 2.25, 0.001);
  nah(flaeche(B) + flaeche({ pos: N.pos, ix: B.rest }), 3600, 0.01);
  // along the edge of the patch both nets have the same height
  const an = new Set(B.zellen);
  let zahl = 0;
  for (const c of B.zellen)
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      if (an.has(c + dx + dy * N.n)) continue;
      const x = -30 + ((c % N.n) + 0.5 + dx / 2) * 1.5,
        y = -30 + (Math.floor(c / N.n) + 0.5 + dy / 2) * 1.5;
      for (const t of [-0.6, -0.33, 0.1, 0.52]) {
        const [u, v] = [x + dy * t, y + dx * t];
        nah(B.hoehe(u - dx * 1e-6, v - dy * 1e-6), N.hoehe(u + dx * 1e-6, v + dy * 1e-6), 1e-3, `${u} ${v}`);
        zahl++;
      }
    }
  assert.ok(zahl > 50);
});
test('nothing planned: nothing drawn, the net stays whole', () => {
  const B = F.flicken(NETZ, F.kette([], NETZ.hoehe));
  assert.equal(B.zellen.length, 0);
  assert.equal(B.rest.length, NETZ.ix.length);
  assert.equal(B.hoehe(1.3, 2.2), NETZ.hoehe(1.3, 2.2));
});

// ---------------- the planned things of a draft ----------------
const DING = (typ, o = {}, r = {}) => Object.assign({ id: 7, typ, x: 10, y: 5, az: 90, o }, r),
  F64 = { p: [[-3, -2, 1], [3, -2, 1], [3, 2, 1], [-3, 2, 1]], zu: true }; // prettier-ignore
test('a draft: its earthworks work, everything else in it is passed over', () => {
  const K = F.aus(
    [DING('gartenbank', { w: 1.5 }), DING('boden-eben', { f: F64 }), DING('beet-frei', { f: F64 })],
    hang
  );
  assert.equal(K.werke.length, 1);
  assert.equal(K.werke[0].id, 7);
  nah(K.hoehe(10, 5), 1, 0.005);
  nah(K.hoehe(12.9, 5), 1, 0.005);
  assert.equal(K.hoehe(0, 0), 0);
});
test('the thing is turned: its area turns with it', () => {
  const K = F.aus([DING('boden-eben', { f: F64, rand: 'mauer' }, { az: 0 })], hang);
  nah(K.hoehe(10, 7.9), 1, 0.005);
  nah(K.hoehe(12.5, 5), 1.25, 1e-9);
});
test('what is chosen reaches the ground: edge, bank and height', () => {
  const w = o => F.aus([DING('boden-eben', Object.assign({ f: F64 }, o))], hang).werke[0];
  assert.deepEqual([w({}).tal, w({}).berg, w({}).n], ['boeschung', 'boeschung', 2]);
  assert.deepEqual([w({ rand: 'mauer' }).tal, w({ rand: 'mauer' }).berg], ['mauer', 'mauer']);
  assert.deepEqual([w({ rand: 'mauer-unten' }).tal, w({ rand: 'mauer-unten' }).berg], ['mauer', 'boeschung']);
  assert.deepEqual([w({ rand: 'mauer-oben' }).tal, w({ rand: 'mauer-oben' }).berg], ['boeschung', 'mauer']);
  assert.deepEqual([w({ boesch: 'steil' }).n, w({ boesch: 'flach' }).n], [1.5, 3]);
  nah(w({ stufe: 'oben', h: 0.2 }).z, 1.5, 0.005);
});
test('two in a hundred down the hill, so that the rain runs off', () => {
  const K = F.aus([DING('boden-eben', { f: F64, fall: 'zwei' })], hang);
  nah(K.hoehe(12, 5) - K.hoehe(8, 5), 0.08, 0.001);
  nah(K.hoehe(10, 6) - K.hoehe(10, 4), 0, 0.001);
});
test('an area that keeps the slope only loses its bumps', () => {
  const K = F.aus(
    [DING('boden-eben', { f: F64, fall: 'hang' })],
    (x, y) => 0.1 * x + 0.05 * Math.sin(5 * x) * Math.cos(4 * y)
  );
  for (const [x, y] of [[8, 4], [10, 5], [12.4, 6.6]]) nah(K.hoehe(x, y), 0.1 * x, 0.03); // prettier-ignore
});
test('a mound of the draft lies on the slope; two that run into one another are not piled up', () => {
  const o = { f: { p: [[-3, 0], [0, -2.5], [3, 0], [0, 2.5]], zu: true }, h: 0.5 }, // prettier-ignore
    eins = F.aus([DING('huegel-frei', o)], hang),
    zwei = F.aus([DING('huegel-frei', o), DING('huegel-frei', o, { id: 8 })], hang);
  assert.ok(eins.hoehe(10, 5) > 1.3);
  nah(zwei.hoehe(10, 5), eins.hoehe(10, 5), 1e-9);
  assert.equal(eins.hoehe(14, 5), 1.4000000000000001);
});
test('a form that is none, a thing without options: nothing breaks', () => {
  for (const o of [
    undefined,
    {},
    { f: null },
    { f: { p: [[0, 0]], zu: true } },
    { f: F64, h: 'x', rand: 5, boesch: null, stufe: {} },
  ])
    // prettier-ignore
    assert.ok(Number.isFinite(F.aus([DING('boden-eben', o), DING('boden-mulde', o), DING('huegel-frei', o)], hang).hoehe(10, 5)));
});

// ---------------- what stands there already ----------------
test('under a house the land stays as it is, whatever is shaped round it', () => {
  const haus = RE(-1, 0, 2, 6),
    K = F.kette([eben({ z: 0.6, tal: 'mauer' })], hang, { bleibt: [haus] });
  assert.equal(K.hoehe(0, 1), hang(0));
  assert.equal(K.hoehe(0, -1), 0.6);
  const ohne = F.kette([eben({ z: 0.6, tal: 'mauer' })], hang).bilanz(0).auf,
    mit = K.bilanz(0).auf;
  nah(ohne - mit, 3 * 2 * 0.6 - 0.05 * 3 * 2, 0.15, "the part under the house is nobody's work");
});
test('no wall is built through a house', () => {
  const [L, ...mehr] = F.kette([eben({ z: -0.5, berg: 'mauer' })], () => 0, { bleibt: [RE(-2, 1.9, 2, 8)] }).mauern(0);
  assert.equal(mehr.length, 0);
  assert.equal(L.zu, false);
  assert.ok(L.p.every(([x, y]) => y < 1.99 || Math.abs(x) > 1.6));
});
test('at a house the ground outside is drawn shaped right up to its wall', () => {
  const B = F.flicken(NETZ, F.kette([eben({ z: 0.6 })], NETZ.hoehe, { bleibt: [RE(-1, 0.07, 1, 6)] }));
  nah(gezeichnet(B, 0.3, 0.06), 0.6, 1e-4);
  nah(gezeichnet(B, 0.3, 0.3), NETZ.hoehe(0.3, 0.3), 0.005);
});

// ---------------- the things of the catalogue ----------------
const H = d => Object.assign({ dach: 'pergola', neig: 0, ueb: 0, farbe: 'natur', regen: false }, d),
  TYPEN = ERDE.typen(H, []),
  bau = (typ, o) => {
    const T = TYPEN.find(t => t.id === typ),
      r = Object.assign({}, T.def, o);
    if (!r.f) r.f = T.form(r);
    T.passe(r, o || {});
    const K = {
      P: [],
      L: [],
      fl: (kat, bez, menge, einheit) => K.L.push([bez, menge, einheit]),
      holz: (kat, bez, q, menge) => K.L.push([bez, menge, 'm']),
      netz: (m, p) => K.P.push({ m, ...p }),
      stein: (m, p) => K.P.push({ m, ...p }),
      walk() {},
      W: [],
      col() {},
      phase() {},
      teil() {},
    };
    return { B: ERDE.klein[typ](K, T, r, { zf: 0, zE: r.h }), K, r, T };
  };
test('every kind stands in the garden with one click: an outline, choices with a default, cards that choose something', () => {
  assert.deepEqual(
    TYPEN.map(t => t.id),
    ['boden-eben', 'boden-mulde', 'boden-stufen']
  );
  for (const T of TYPEN) {
    assert.equal(T.frei, T.id === 'boden-stufen' ? 'linie' : 'flaeche');
    assert.ok(F.ist({ typ: T.id }), T.id);
    for (const e of T.wahl)
      assert.ok(
        e.opt.some(q => q.id === T.def[e.k]),
        `${T.id} ${e.k}`
      );
    for (const k of T.karten)
      for (const [a, v] of Object.entries(k.o))
        if (a !== 'h')
          assert.ok(
            T.wahl.find(e => e.k === a).opt.some(q => q.id === v),
            `${k.id} ${a}`
          );
    const w = F.werk({ id: 1, typ: T.id, x: 0, y: 0, az: 90, o: Object.assign({}, T.def, { f: T.form(T.def) }) });
    assert.ok(w && (T.frei === 'linie' ? w.L.length >= 2 && w.b >= T.breit[0] : w.P.length >= 4));
  }
});
const GERADE = { ab: 5, auf: 5, tief: 0.5, hoch: 0.5, m2: 24, z: 0, mauer: [] };
test('a level area may be a terrace: paved, with what that takes on its list, no lawn under it', () => {
  const g = bau('boden-eben', { erd: GERADE });
  assert.equal(g.r.belag, 'gras');
  assert.equal(g.B.bare, false);
  assert.equal(g.K.P.length, 0);
  for (const belag of ['platten', 'kies', 'splitt', 'holz']) {
    const { B, K } = bau('boden-eben', { belag, rand: 'mauer', erd: GERADE });
    assert.ok(K.P.length > 0 && K.L.length > g.K.L.length, belag);
    assert.match(B.name, /^Terrasse/);
    assert.ok(B.bare !== false && !B.drape && B.info.erd.ab === 5, belag);
  }
  assert.ok(
    TYPEN[0].karten.some(k => k.o.belag === 'platten' && k.o.rand !== 'boeschung'),
    'one card is a terrace'
  );
});
test('paving lies level, whatever the lawn there did before', () => {
  const W = (belag, fall) => F.aus([DING('boden-eben', { f: F64, fall, belag }, { az: 0 })], x => 0.1 * x).werke[0].gef;
  assert.deepEqual([W('platten', 'zwei'), W('holz', 'hang')], [[0, 0], [0, 0]]); // prettier-ignore
  assert.ok(Math.hypot(...W('gras', 'zwei')) > 0.019 && Math.hypot(...W(undefined, 'zwei')) > 0.019);
});
test('what a work moves is written into its thing, in its own frame, to the centimetre', () => {
  const it = DING('boden-eben', { f: F64, rand: 'mauer-unten' }, { az: 0 }),
    K = F.aus([it], x => 0.1 * x),
    e = ERDE.miss(K, 0, it);
  assert.ok(e.ab > 0.5 && Math.abs(e.ab - e.auf) < 0.2 * e.ab, JSON.stringify(e));
  assert.equal(e.mauer.length, 1);
  // the valley is to the west: in the frame of a thing turned to the north that is its left side, +y
  assert.ok(e.mauer[0].p.some(([x, y]) => y > 1.9 && Math.abs(x) < 2));
  for (const [, , fuss, kopf] of e.mauer[0].p)
    assert.ok(Math.abs(kopf) < 0.02 && fuss < 0, 'heights from its own level');
  assert.equal(JSON.stringify(e).includes('000000'), false);
  assert.deepEqual(ERDE.rein(JSON.parse(JSON.stringify(e))), e, 'and is the same again when a plan is read');
});
test('what comes from outside is cleaned: no measure, no text, no endless list gets into a plan', () => {
  assert.equal(ERDE.rein(null), undefined);
  assert.equal(ERDE.rein({ ab: 'x' }), undefined);
  const e = ERDE.rein({
    ab: 1,
    auf: 2,
    tief: 0.5,
    hoch: 0.5,
    m2: 10,
    mauer: [
      {
        seite: '<b>',
        p: [
          [1, 2, 3, 4],
          ['a', 1, 1, 1],
        ],
      },
    ],
    mehr: '<script>',
  });
  assert.equal(e.mehr, undefined);
  assert.equal(e.mauer.length, 0);
});
test('the list says what earth is moved, what is left over or missing', () => {
  const L = o =>
    bau('boden-eben', { erd: Object.assign({ ab: 0, auf: 0, tief: 0, hoch: 0, m2: 30, mauer: [] }, o) }).K.L.map(
      q => q[0] + ' ' + q[1]
    );
  assert.ok(L({ ab: 4, auf: 4 }).some(t => /^Boden abtragen .* 4$/.test(t)));
  assert.ok(!L({ ab: 4, auf: 4 }).some(t => /abfahren|anliefern/.test(t)));
  assert.ok(
    L({ ab: 6, auf: 1 }).some(t => /^Boden abfahren.* 6.3$/.test(t)),
    'five more than needed, loose a quarter more: ' + L({ ab: 6, auf: 1 }).join(' | ')
  );
  assert.ok(L({ ab: 1, auf: 6 }).some(t => /^Füllboden/.test(t)));
});

test('a wall is told in few points, and is the same wall to a centimetre: plans stay small', () => {
  const it = DING('boden-eben', { f: F64, rand: 'mauer' }, { x: 0, y: 0, az: 90 }),
    K = F.aus([it], (x, y) => 0.12 * x + 0.2 * y + 0.05 * Math.sin(1.3 * x)),
    e = ERDE.miss(K, 0, it),
    voll = K.mauern(0),
    z = K.werke[0].stand(0, 0);
  assert.ok(JSON.stringify(e).length < 900, String(JSON.stringify(e).length));
  voll.forEach((M, i) => {
    const Q = e.mauer[i].p;
    for (const [x, y, a, b] of M.p) {
      // the nearest piece of the short wall
      let best = 9;
      for (let j = 1; j < Q.length; j++) {
        const [A, B] = [Q[j - 1], Q[j]],
          l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1,
          t = Math.max(0, Math.min(1, ((x - A[0]) * (B[0] - A[0]) + (y - A[1]) * (B[1] - A[1])) / l / l)),
          w = A.map((v, k) => v + (B[k] - v) * t);
        best = Math.min(best, Math.hypot(w[0] - x, w[1] - y) * 3 + Math.abs(w[2] - (a - z)) + Math.abs(w[3] - (b - z)));
      }
      assert.ok(best < 0.045, `${x} ${y}: ${best}`);
    }
  });
});

// ---------------- a level place for a thing on a slope ----------------
test('a hut on a slope is offered a level place, half a metre larger than it; on level ground nothing', () => {
  const hut = { id: 7, typ: 'laube', x: 2, y: 3, az: 30, o: {} },
    p = F.platz(hut, { hx: 1.5, hy: 1.2 }, (x, y) => 0.15 * y);
  assert.equal(
    F.platz(hut, { hx: 1.5, hy: 1.2 }, (x, y) => 0.02 * y),
    null
  );
  nah(p.fall, 0.15 * (3 * Math.cos(Math.PI / 6) + 2.4 * Math.sin(Math.PI / 6)), 1e-6);
  assert.deepEqual([p.ding.typ, p.ding.x, p.ding.y, p.ding.az], ['boden-eben', 2, 3, 30]);
  assert.deepEqual(p.ding.o.f.p.map(q => q.slice(0, 2)), [[-2, -1.7], [2, -1.7], [2, 1.7], [-2, 1.7]]); // prettier-ignore
  assert.equal(p.ding.o.rand, 'boeschung');
  assert.deepEqual(p.ding.o.fuer, { id: 7, typ: 'laube', x: 2, y: 3, az: 30 });
  // it does what it says
  const K = F.aus([{ id: 8, ...p.ding }], (x, y) => 0.15 * y);
  nah(K.hoehe(2, 3), K.hoehe(3, 4), 1e-6);
  assert.equal(F.platz(hut, { hx: 1.5, hy: 1.2 }, K.hoehe), null, 'done once is enough');
  // where it is steep, walls: a bank would eat the garden
  assert.equal(F.platz(hut, { hx: 1.5, hy: 1.2 }, (x, y) => 0.4 * y).ding.o.rand, 'mauer');
});
test('what has an outline of its own is judged by it, and not by the ground under the house it touches', () => {
  // a round pond on a level disk cut into a slope: the corners of the box round it lie on the slope, the pond does not
  const rund = Array.from({ length: 16 }, (_, i) => [2 * Math.cos((i * Math.PI) / 8), 2 * Math.sin((i * Math.PI) / 8)]),
    teich = { id: 3, typ: 'teich-frei', x: 5, y: 5, az: 90, o: { f: { p: rund, zu: true } } },
    fuss = { hx: 2, hy: 2 };
  assert.equal(F.platz(teich, fuss, (x, y) => (Math.hypot(x - 5, y - 5) < 2.1 ? 1 : 0.4 * y)), null); // prettier-ignore
  assert.ok(F.platz(teich, fuss, (x, y) => 0.4 * y).fall > 1.4, 'on the slope itself it is still offered one');
  // a terrace against the wall: the land under the house rises on as it always did
  const eckig = [[-3, -2, 1], [3, -2, 1], [3, 2, 1], [-3, 2, 1]], // prettier-ignore
    terrasse = { id: 4, typ: 'platz-frei', x: 0, y: 0, az: 0, o: { f: { p: eckig, zu: true } } },
    H = GBFORM.welt(terrasse, [[-5, 2], [5, 2], [5, 9], [-5, 9]]), // prettier-ignore
    drin = (x, y) => GBFORM.drin(H, x, y) || Math.abs(GBFORM.abstand(H, x, y)) < 0.02;
  assert.ok(F.platz(terrasse, { hx: 3, hy: 2 }, (x, y) => (drin(x, y) ? 3 : 1)));
  assert.equal(F.platz(terrasse, { hx: 3, hy: 2 }, (x, y) => (drin(x, y) ? 3 : 1), { haeuser: [H] }), null); // prettier-ignore
});
test('the place goes along when its thing is moved or turned, and comes back with a step back', () => {
  const hut = { id: 7, typ: 'laube', x: 2, y: 3, az: 0, o: {} },
    platz = {
      id: 8,
      typ: 'boden-eben',
      x: 2,
      y: 4,
      az: 0,
      o: { f: F64, fuer: { id: 7, typ: 'laube', x: 2, y: 3, az: 0 } },
    },
    L = [hut, platz];
  assert.equal(F.folge(L), false);
  Object.assign(hut, { x: 10, y: 0 });
  assert.equal(F.folge(L), true);
  assert.deepEqual([platz.x, platz.y, platz.az], [10, 1, 0]);
  assert.equal(F.folge(L), false);
  hut.az = 90; // turned clockwise by a quarter: what lay north of it lies east
  F.folge(L);
  assert.deepEqual([platz.x, platz.y, platz.az], [11, 0, 90]);
  Object.assign(hut, { x: 2, y: 3, az: 0 });
  F.folge(L);
  assert.deepEqual([platz.x, platz.y, platz.az], [2, 4, 0]);
  // moved by itself it keeps its new place beside the thing; another thing under that number is not followed
  Object.assign(platz, { x: 5 });
  assert.equal(F.folge(L), false);
  Object.assign(hut, { typ: 'sauna', x: 0 });
  assert.equal(F.folge(L), false);
  assert.equal(platz.x, 5);
});
