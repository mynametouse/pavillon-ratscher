// The water of a heavy rain as a surface over the land (viz3/src/grund/welt/regen_rein.js), and what of a garden minds standing in it. No network, made-up land.
//   node --test viz3/test/unit/planer_karte_regenwasser.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { STARKREGEN } from '../../src/grund/karte/starkregen.js';
import { REGENREIN as R } from '../../src/grund/welt/regen_rein.js';

const { abs, hypot, max, min } = Math;
// a map as the service would draw it of a land and the level its water has there: grund(x, y), spiegel(x, y) → metres
const GRENZEN = [0.1, 0.3, 0.5, 1, 2, 4],
  karte = (grund, spiegel, { r = 30, m = 0.5 } = {}) => {
    const b = Math.round((2 * r) / m),
      K = new Uint8Array(b * b);
    for (let j = 0; j < b; j++)
      for (let i = 0; i < b; i++) {
        const x = -r + (i + 0.5) * m,
          y = r - (j + 0.5) * m,
          t = spiegel(x, y) - grund(x, y);
        K[j * b + i] = GRENZEN.filter(g => t >= g).length;
      }
    return { K, b, h: b, x0: -r, y1: r, m, stufe: 'selten' };
  },
  ort = (K, q) => [K.x0 + ((q % K.b) + 0.5) * K.m, K.y1 - (Math.floor(q / K.b) + 0.5) * K.m];

test('a pool in a hollow lies level, although the map knows seven depths only', () => {
  const mulde = (x, y) => 0.004 * (x * x + y * y), // 1 m deep 16 m from its middle
    K = karte(mulde, () => 1.2),
    S = R.spiegel(K, { grund: mulde });
  let n = 0,
    weit = 0;
  for (let q = 0; q < K.K.length; q++) {
    if (!K.K[q]) continue;
    n++;
    weit = max(weit, abs(S[q] - 1.2));
  }
  assert.ok(n > 2000, String(n));
  assert.ok(weit < 0.06, `up to ${weit.toFixed(3)} m beside the level`); // (the middle of the class alone: 25 cm)
});

test('water that runs down a slope goes down with it, and stays above the ground', () => {
  const rinne = (x, y) => 0.05 * y + 0.03 * x * x, // a channel to the south, 5 %
    K = karte(rinne, (x, y) => 0.05 * y + 0.35),
    S = R.spiegel(K, { grund: rinne });
  for (let q = 0; q < K.K.length; q++) {
    if (!K.K[q]) continue;
    const [x, y] = ort(K, q);
    assert.ok(abs(S[q] - (0.05 * y + 0.35)) < 0.1, `${x} ${y}: ${S[q]}`);
    assert.ok(S[q] > rinne(x, y) + 0.04);
  }
});

test('at a wall the water stands as high as before it: the dry land behind says nothing about its level', () => {
  // 40 cm of water against a house of 12 × 8 m on level ground, behind it the map is dry
  const haus = [[-6, -4], [6, -4], [6, 4], [-6, 4]], // prettier-ignore
    drin = (x, y) => abs(x) < 6 && abs(y) < 4,
    K = karte(() => 0, (x, y) => (drin(x, y) || y > 20 ? -1 : 0.4)), // prettier-ignore
    S = R.spiegel(K, { grund: () => 0, haeuser: [haus] }),
    bei = (x, y) => S[Math.floor((30 - y) * 2) * K.b + Math.floor((x + 30) * 2)];
  for (const [x, y] of [[6.3, 0], [0, -4.3], [-8, 1], [20, -20]]) assert.ok(abs(bei(x, y) - 0.4) < 0.08, `${x} ${y}: ${bei(x, y)}`); // prettier-ignore
});

test('between steep banks the water does not climb them', () => {
  // a canal, 8 m wide: its banks rise a metre within 60 cm, 20 cm of water at its bottom
  const kanal = (x, y) => 0.002 * y + min(1, max(0, (abs(x) - 4) / 0.6)),
    K = karte(kanal, (x, y) => 0.002 * y + 0.2),
    S = R.spiegel(K, { grund: kanal });
  for (let q = 0; q < K.K.length; q++) {
    if (!K.K[q]) continue;
    const [x, y] = ort(K, q);
    assert.ok(abs(S[q] - (0.002 * y + 0.2)) < 0.1, `${x} ${y}: ${S[q]}`);
  }
});

test('shallow water has a level too: the lowest class only, between two dry banks', () => {
  const mulde = (x, y) => 0.002 * (x * x + y * y),
    K = karte(mulde, () => 0.22),
    S = R.spiegel(K, { grund: mulde }),
    mitte = S[Math.floor(K.b / 2) * K.b + Math.floor(K.b / 2)];
  assert.ok(K.K.every(k => k < 2));
  assert.ok(abs(mitte - 0.22) < 0.05, String(mitte));
});

test('the surface to draw: only where water is, down to the ground at its edge, clear there', () => {
  const mulde = (x, y) => 0.004 * (x * x + y * y),
    K = karte(mulde, () => 1.2),
    N = R.netz(K, R.spiegel(K, { grund: mulde }), { boden: mulde });
  assert.equal(N.pos.length / 3, N.farbe.length / 4);
  assert.equal(N.pos.length / 3, N.uv.length / 2);
  assert.ok(N.ix.length / 3 > 1000 && N.ix.length / 3 < 6000, String(N.ix.length / 3));
  assert.ok(N.pos.every(Number.isFinite) && N.farbe.every(v => v >= 0 && v <= 1));
  let klar = 0;
  for (let i = 0; i < N.pos.length / 3; i++) {
    const [x, y, z] = N.pos.slice(i * 3, i * 3 + 3),
      t = z - mulde(x, y),
      a = N.farbe[i * 4 + 3];
    assert.ok(hypot(x, y) < 20.5, `${x} ${y}`);
    if (t <= 0) (klar++, assert.equal(a, 0));
    else if (t > 0.3) assert.ok(a > 0.4, `${t}: ${a}`);
  }
  assert.ok(klar > 20, String(klar));
  // seen from above, x to the east and y to the north: counter-clockwise
  const [a, b, c] = [...N.ix.slice(0, 3)].map(i => [N.pos[i * 3], N.pos[i * 3 + 1]]);
  assert.ok((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0);
});

test('ground that was raised above the water stands out of it, in a hollow that was dug it is deeper', () => {
  const eben = () => 0,
    K = karte(eben, (x, y) => (hypot(x, y) < 20 ? 0.4 : -1)),
    S = R.spiegel(K, { grund: eben }),
    neu = (x, y) => (hypot(x, y) < 4 ? 0.8 : hypot(x - 10, y) < 3 ? -0.6 : 0),
    N = R.netz(K, S, { boden: neu }),
    alpha = (x, y) => {
      let best = 0,
        d = 9;
      for (let i = 0; i < N.pos.length / 3; i++) {
        const e = hypot(N.pos[i * 3] - x, N.pos[i * 3 + 1] - y);
        if (e < d) [best, d] = [i, e];
      }
      return N.farbe[best * 4 + 3];
    };
  assert.equal(alpha(0, 0), 0);
  assert.ok(alpha(10, 0) > alpha(-10, 0) + 0.05, `${alpha(10, 0)} ${alpha(-10, 0)}`);
});

test('nothing wet: nothing to draw', () => {
  const K = karte(() => 0, () => -1), // prettier-ignore
    N = R.netz(K, R.spiegel(K, { grund: () => 0 }), { boden: () => 0 });
  assert.equal(N.ix.length, 0);
});

// ---------------- what minds the water ----------------
const kasten = (w, d) => ({ B: { foot: { hx: d / 2, hy: w / 2, ver: 0 }, facts: {} } }),
  ding = (typ, x, y, facts = {}, name = typ) => ({ id: typ, typ, x, y, az: 90, B: { ...kasten(3, 2).B, facts: { name, ...facts } } }), // prettier-ignore
  nass = tiefe => karte(() => 0, (x, y) => (hypot(x, y) < 8 ? tiefe : -1)); // prettier-ignore

test('a hut in the water gets a hint, one beside it none', () => {
  const K = nass(0.2),
    L = R.rat(
      [ding('huette', 0, 0, { geschlossen: true }, 'Gartenhaus'), ding('huette2', 15, 0, { geschlossen: true })],
      K
    );
  assert.equal(L.length, 1);
  assert.deepEqual([L[0].id, L[0].lvl, L[0].k], ['huette', 'hint', 'starkregen']);
  assert.equal(
    L[0].kurz,
    'bei Starkregen unter Wasser',
    'the place finder paints one colour for every depth, so its few words name none'
  );
  assert.equal(L[0].text, 'Gartenhaus: Bei Starkregen steht hier Wasser, 10 bis 30 cm hoch.');
  assert.match(L[0].grund, /BKG/);
});

test('a bench may get wet feet, a place to sit in half a metre of water is worth a word', () => {
  const T = ding('terrasse', 0, 0, { terrasse: true }, 'Terrasse');
  assert.equal(R.rat([T], nass(0.2)).length, 0);
  assert.equal(R.rat([T], nass(0.45))[0].text, 'Terrasse: Bei Starkregen steht hier Wasser, 30 bis 50 cm hoch.');
  assert.equal(R.rat([ding('bank', 0, 0)], nass(0.45)).length, 0);
});

test('a pond and a hollow are in the right place there', () => {
  const L = R.rat([ding('teich-frei', 0, 0, {}, 'Teich'), ding('boden-mulde', 1, 1, {}, 'Mulde')], nass(0.2));
  assert.deepEqual(L.map(w => w.lvl), ['gut', 'gut']); // prettier-ignore
  assert.match(L[0].text, /^Teich: Eine gute Stelle/);
});

test('whoever raised the ground above the water has nothing to fear', () => {
  const H = ding('huette', 0, 0, { geschlossen: true }, 'Gartenhaus');
  assert.equal(R.rat([H], nass(0.2), { hub: () => 0.35 }).length, 0);
  assert.equal(R.rat([H], nass(0.2), { hub: () => 0.05 }).length, 1);
});

test('what hangs in a tree or on a roof stays dry, what the current of the garden runs through does not', () => {
  assert.equal(R.rat([ding('baumhaus', 0, 0, { geschlossen: true })], nass(0.2)).length, 0);
  const S = R.rat([ding('vs-station', 0, 0, {}, 'Powerstation')], nass(0.2));
  assert.equal(S.length, 1);
  assert.match(S[0].grund, /Strom/);
});
