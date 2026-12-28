// the land from the edge of the near ground to the horizon: its heights, its net, what covers it and how that looks on a day (src/grund/ferne/ferne_rein.js). docs/planer/ferne.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GRUND } from '../../src/grund/grund_schema.js';
import { GELAENDEREIN } from '../../src/grund/welt/gelaende_rein.js';
import { FERNEREIN as F } from '../../src/grund/ferne/ferne_rein.js';

const nah = (a, b, tol, was = '') => assert.ok(Math.abs(a - b) <= tol, `${was} ${a} statt ${b} (± ${tol})`),
  hang = GRUND.lies(fs.readFileSync(new URL('../../planer/beispiele/hang.json', import.meta.url), 'utf8')).paket,
  // a field of heights (whole decimetres) over a function
  feld = (h, halb, schritt) => {
    const n = (2 * halb) / schritt + 1,
      z = new Int16Array(n * n);
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++) z[k++] = Math.round(h(-halb + i * schritt, -halb + j * schritt) * 10);
    return { x0: -halb, y0: -halb, schritt, nx: n, ny: n, z };
  },
  ganz = gen => {
    let r = gen.next();
    while (!r.done) r = gen.next();
    return r.value;
  };

// ---------------- heights ----------------
test('a field of heights gives its points back, a slope between them, and nothing beyond its edge', () => {
  const h = F.lese(feld((x, y) => 0.1 * x - 0.2 * y, 400, 20));
  nah(h(-400, 400), -120, 0.001);
  nah(h(13, 7), 1.3 - 1.4, 0.06);
  nah(h(-211.5, 90.25), -21.15 - 18.05, 0.06);
  assert.ok(Number.isNaN(h(401, 0)) && Number.isNaN(h(0, -401)));
});
test('between its points a hill is round, not a roof', () => {
  const h = F.lese(feld((x, y) => 100 * Math.exp(-(x * x + y * y) / 5e5), 2000, 100));
  nah(h(50, 0), 100 * Math.exp(-2500 / 5e5), 0.15);
  nah(h(650, 150), 100 * Math.exp(-(650 ** 2 + 150 ** 2) / 5e5), 0.4);
});
test('the far heights are set level with the near ones, whatever single places say', () => {
  const packet = (x, y) => 0.02 * x,
    fern = (x, y) => 0.02 * x - 3.2 + (x > 180 && y > 180 ? 25 : 0); // (a wood in the north east that the far data took for a hill)
  nah(F.versatz(packet, fern), 3.2, 0.05);
  assert.equal(F.versatz(packet, () => NaN), 0);
});
test('near the garden the packet is right, further off the fields are, and no step lies between', () => {
  const packet = (x, y) => (Math.max(Math.abs(x), Math.abs(y)) > 400 ? NaN : 2 + 0.03 * x),
    fein = feld((x, y) => -5 + 0.03 * x + 4 * Math.sin(y / 300), 2400, 12),
    weit = feld((x, y) => -9 + 0.03 * x + 60 * Math.sin(y / 3000), 15600, 60),
    h = F.hoehen({ nah: packet, felder: [fein, weit] });
  for (const [x, y] of [[0, 0], [119, -60], [-120, 120]]) nah(h(x, y), packet(x, y), 1e-9); // prettier-ignore
  assert.ok(Number.isFinite(h(15000, -15000)));
  for (let a = 0; a < 6.28; a += 0.37)
    for (let r = 100, v = h(r * Math.cos(a), r * Math.sin(a)); r < 15000; r *= 1.01) {
      const w = h(r * Math.cos(a), r * Math.sin(a));
      assert.ok(Math.abs(w - v) < 0.02 * r + 0.2, `Stufe von ${v} nach ${w} bei ${r} m`);
      v = w;
    }
});
test('without any data the land runs level, at the height of the surroundings', () => {
  const packet = (x, y) => (Math.max(Math.abs(x), Math.abs(y)) > 300 ? NaN : 0.05 * x),
    h = F.hoehen({ nah: packet, felder: [] });
  nah(h(100, 0), 5, 1e-9);
  assert.ok(Math.abs(h(9000, 100)) < 6 && Math.abs(h(9000, 100) - h(14000, 100)) < 0.01);
});

// ---------------- the net ----------------
const G = GELAENDEREIN.netz(GRUND.hoehe(hang), 240, 1.5),
  H = F.hoehen({ nah: G.hoehe, felder: [] }),
  N = F.netz({ hoehe: H, hub: () => 0, halb: 120, aussen: 15000 }),
  ecken = (Q, t) => [0, 1, 2].map(k => [0, 1, 2].map(c => Q.pos[Q.ix[t + k] * 3 + c]));
test('the net begins at the very points of the near ground’s edge', () => {
  let n = 0;
  for (const Q of N)
    for (let i = 0; i < Q.pos.length; i += 3) {
      const [x, y, z] = Q.pos.subarray(i, i + 3),
        m = Math.max(Math.abs(x), Math.abs(y));
      if (Math.abs(m - 120) > 1e-3) continue;
      n++;
      nah(z, G.hoehe(x, y), 1e-4, `${x} ${y}`);
      nah((x + 120) / 1.5, Math.round((x + 120) / 1.5), 1e-4);
    }
  assert.ok(n >= 640);
});
test('it covers the land from there to the horizon once, without a hole or a fold', () => {
  let A = 0,
    n = 0,
    weit = 0;
  for (const Q of N)
    for (let t = 0; t < Q.ix.length; t += 3) {
      const [a, b, c] = ecken(Q, t),
        f = ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
      assert.ok(f > 0, 'ein Dreieck liegt verkehrt');
      n++;
      if (Math.max(...[a, b, c].map(p => Math.max(Math.abs(p[0]), Math.abs(p[1])))) > 119.99) A += f;
      weit = Math.max(weit, ...[a, b, c].map(p => Math.hypot(p[0], p[1])));
    }
  nah(weit, 15000, 1);
  nah(A / (Math.PI * 15000 ** 2 - 240 ** 2), 1, 2e-3); // (what little the skirt covers twice is out of the sum)
  assert.ok(n < 150000, `${n} Dreiecke`);
  assert.ok(N.length <= 9);
});
test('its normals follow the slope', () => {
  const schief = F.netz({ hoehe: (x, y) => 0.1 * x, hub: () => 0, halb: 120, aussen: 5000 }),
    s = Math.hypot(1, 0.1);
  for (const Q of schief)
    for (let i = 0; i < Q.nor.length; i += 3000) {
      nah(Q.nor[i], -0.1 / s, 2e-3);
      nah(Q.nor[i + 1], 0, 2e-3);
      nah(Q.nor[i + 2], 1 / s, 2e-3);
    }
});
test('a wood stands above the ground, and the net knows by how much', () => {
  const wald = F.netz({ hoehe: () => 7, hub: (x, y, w) => (x > 1000 ? 20 : 0), halb: 120, aussen: 5000 });
  let da = 0;
  for (const Q of wald)
    for (let i = 0; i < Q.hub.length; i++) {
      if (Q.hub[i] === 0 || Q.pos[i * 3] < 900) continue;
      nah(Q.pos[i * 3 + 2], 7 + Q.hub[i] - F.kruemmung(Math.hypot(Q.pos[i * 3], Q.pos[i * 3 + 1])), 1e-3);
      da++;
    }
  assert.ok(da > 1000);
});
test('far away the earth bends down: at 15 km by some fifteen metres', () => {
  nah(F.kruemmung(15000), 15.4, 1.5);
  assert.ok(F.kruemmung(500) < 0.03);
});

// ---------------- what covers the land ----------------
const K = F.K,
  bei = (B, x, y) => B.k[Math.floor((y + B.halb) / B.m) * B.n + Math.floor((x + B.halb) / B.m)];
test('an area is painted where it lies, its holes are left out, the first row is the south', () => {
  const B = F.bild(100, 500);
  F.flaeche(B, [[[-200, 0], [200, 0], [200, 300], [-200, 300]], [[-50, 100], [50, 100], [50, 200], [-50, 200]]], K.laubwald); // prettier-ignore
  assert.equal(bei(B, 0, 50), K.laubwald);
  assert.equal(bei(B, 0, 150), 0);
  assert.equal(bei(B, 100, 150), K.laubwald);
  assert.equal(bei(B, 0, -50), 0);
  assert.equal(B.k.filter(v => v === K.laubwald).length, 40 * 30 - 10 * 10);
});
test('an area that reaches beyond the picture is cut at its edge', () => {
  const B = F.bild(64, 320);
  F.flaeche(B, [[[-5000, -5000], [0, -5000], [0, 5000], [-5000, 5000]]], K.wasser); // prettier-ignore
  assert.equal(B.k.filter(v => v === K.wasser).length, 32 * 64);
});
test('a wide road is an area of its own, a narrow one a share of the points it crosses', () => {
  const B = F.bild(200, 100);
  F.linie(B, [[-90, 0.5], [90, 0.5]], 6, K.strasse); // prettier-ignore
  const breit = [-6, -4, -2, 0, 2, 4, 6].filter(y => bei(B, 10, y) === K.strasse).length;
  assert.ok(breit === 3, `${breit}`);
  assert.equal(bei(B, 95, 0.5), 0);
  const W = F.bild(100, 3200); // 64 m a point
  F.linie(W, [[-3000, 0], [3000, 1000]], 8, K.strasse); // prettier-ignore
  const q = W.s.filter(Boolean);
  assert.ok(q.length >= 90 && q.length < 140 && W.k.every(v => v !== K.strasse));
  nah(q.reduce((a, b) => a + b, 0) / q.length / 255, 8 / 64, 0.03);
});
test('fields: a patchwork that is the same however closely one looks, of a few hectares each', () => {
  const Z = new Map();
  let gleich = 0,
    n = 0;
  for (let y = -3000; y < 3000; y += 10)
    for (let x = -3000; x < 3000; x += 10) {
      const f = F.flur(x, y);
      Z.set(f, (Z.get(f) || 0) + 1);
      n++;
      if (F.flur(x + 10, y) === f) gleich++;
    }
  const ha = [...Z.values()].map(v => v / 100).sort((a, b) => a - b),
    mitte = ha[ha.length >> 1];
  assert.ok(mitte > 0.8 && mitte < 9, `${mitte} ha`);
  assert.ok(gleich / n > 0.8);
  assert.equal(F.flur(812.3, -77), F.flur(812.3, -77));
});

test('in the east the fields are large, in the south small', () => {
  const zahl = g => {
    F.stelle({ gross: g });
    const Z = new Set();
    for (let y = -4000; y < 4000; y += 25) for (let x = -4000; x < 4000; x += 25) Z.add(F.flur(x, y));
    return Z.size;
  };
  assert.ok(zahl(2) < 0.4 * zahl(0.9));
  F.stelle({});
});
test('narrow leftovers between roads are green verges, no fields', () => {
  const B = F.bild(200, 200);
  F.linie(B, [[-200, 0], [200, 0]], 8, K.strasse); // prettier-ignore
  F.linie(B, [[-200, 18], [200, 18]], 8, K.strasse); // prettier-ignore
  F.raine(B);
  assert.equal(bei(B, 0, 9), K.gruen);
  assert.equal(bei(B, 0, 100), K.acker);
});
test('where the map ends the height says what grows: woods on slopes, meadows between, rock above', () => {
  const art = (h, steil) => F.wildnis(h, steil, 0.5);
  assert.ok(F.WALD.has(art(900, 0.5)));
  assert.equal(art(900, 0.02), K.wiese);
  assert.equal(art(2600, 0.4), K.fels);
  assert.equal(art(200, 0.02), K.acker);
});

// ---------------- the look of a day ----------------
const tag = (id, doy, v = 0) => F.farbe(id, v, doy),
  hell = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b;
test('the year: green woods in summer, bare ones in winter, fir woods green all year; rape is yellow in May, wheat pale in July', () => {
  const [r, g] = tag(K.laubwald, 180),
    w = tag(K.laubwald, 20);
  assert.ok(g > r * 1.15);
  assert.ok(w[1] < w[0] * 1.05, `kahl: ${w}`);
  assert.ok(tag(K.nadelwald, 20)[1] > tag(K.nadelwald, 20)[0]);
  const frucht = id => F.FRUECHTE.findIndex(f => f.id === id),
    raps = tag(K.acker, 130, frucht('winterraps')),
    weizen = tag(K.acker, 205, frucht('winterweizen')),
    weizenMai = tag(K.acker, 130, frucht('winterweizen'));
  assert.ok(raps[0] > raps[2] * 2 && raps[1] > raps[2] * 2, `Raps: ${raps}`);
  assert.ok(hell(weizen) > hell(weizenMai) * 1.3 && weizen[0] > weizen[1], `Weizen: ${weizen}`);
});
test('a wood is darker than any field, a lake is marked as water, a wood as wood', () => {
  const B = F.bild(64, 640);
  F.flaeche(B, [[[-640, -640], [0, -640], [0, 0], [-640, 0]]], K.mischwald); // prettier-ignore
  F.flaeche(B, [[[0, 0], [640, 0], [640, 640], [0, 640]]], K.wasser); // prettier-ignore
  ganz(F.streue(B));
  const P = ganz(F.male(B, 180)),
    an = (x, y) => [...P.subarray((Math.floor((y + 640) / 20) * 64 + Math.floor((x + 640) / 20)) * 4).subarray(0, 4)],
    mittel = (x0, y0) => {
      let s = 0;
      for (let y = y0; y < y0 + 600; y += 20) for (let x = x0; x < x0 + 600; x += 20) s += hell(an(x, y));
      return s / 900;
    };
  assert.equal(P.length, 64 * 64 * 4);
  assert.ok(mittel(-630, -630) < 0.75 * mittel(-630, 10), 'Wald und Feld');
  assert.equal(an(300, 300)[3], 0);
  assert.equal(an(-300, -300)[3], 255);
  assert.ok(an(-300, 300)[3] > 90 && an(-300, 300)[3] < 160);
});
