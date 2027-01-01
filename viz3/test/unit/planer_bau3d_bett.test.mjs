// planer bau3d: the bed of a brook in a land that somebody else draws (src/grund/bau/bau_bett.js) – what is drawn is what one stands on, no cracks, water between bed and bank
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GRUND } from '../../src/grund/grund_schema.js';
import { GELAENDEREIN } from '../../src/grund/welt/gelaende_rein.js';
import { BAUBETT } from '../../src/grund/bau/bau_bett.js';
import { BAUBODEN } from '../../src/grund/bau/bau_boden.js';
import { GBFORM } from '../../src/gbau/gb_form.js';

const schief = (x, y) => 0.05 * x + 0.02 * y,
  bach = { id: 'b', typ: 'wasser', art: 'bach', linie: [[-25, -8], [-6, -5], [4, 3], [25, 6]], breite: 1.6 }, // prettier-ignore
  weg = { id: 'w', typ: 'weg', linie: [[-14, -20], [-14, 10]], breite: 1.4, belag: 'kies' }, // prettier-ignore
  teich = { id: 't', typ: 'wasser', art: 'teich', umriss: [[8, -14], [15, -15], [17, -9], [10, -7]] }, // prettier-ignore
  paket = (...bestand) => ({ ort: {}, grenze: [[-20, -20], [20, -20], [20, 20], [-20, 20]], bestand, umgebung: {} }), // prettier-ignore
  land = (h = schief) => GELAENDEREIN.netz(h, 60, 1.5);
// the triangles of a net by squares of 3 m, to find the one over a point
function finder(N) {
  const M = new Map(),
    p = i => [N.pos[i * 3], N.pos[i * 3 + 1], N.pos[i * 3 + 2]];
  for (let i = 0; i < N.ix.length; i += 3) {
    const T = [p(N.ix[i]), p(N.ix[i + 1]), p(N.ix[i + 2])],
      x = T.map(q => Math.floor(q[0] / 3)),
      y = T.map(q => Math.floor(q[1] / 3));
    for (let a = Math.min(...x); a <= Math.max(...x); a++)
      for (let b = Math.min(...y); b <= Math.max(...y); b++) {
        const k = a + ',' + b;
        if (!M.has(k)) M.set(k, []);
        M.get(k).push(T);
      }
  }
  return (x, y) => {
    const Z = [];
    for (const [a, b, c] of M.get(Math.floor(x / 3) + ',' + Math.floor(y / 3)) || []) {
      const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]),
        u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d,
        v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) Z.push(u * a[2] + v * b[2] + (1 - u - v) * c[2]);
    }
    return Z;
  };
}
test('a land without water stays as it is', () => {
  const G = land();
  assert.equal(BAUBETT.netz(G, paket(weg)), G);
  assert.equal(BAUBETT.nass(paket(weg)), false);
  assert.equal(BAUBETT.nass(paket(bach)), true);
});
test('the brook has a bed: deep in the middle, the land untouched a few metres away', () => {
  const G = land(),
    N = BAUBETT.netz(G, paket(bach, teich));
  assert.ok(G.hoehe(-6, -5) - N.hoehe(-6, -5) > 0.35, 'deep: ' + (G.hoehe(-6, -5) - N.hoehe(-6, -5)));
  assert.ok(G.hoehe(12.5, -11) - N.hoehe(12.5, -11) > 0.5, 'the pond');
  for (const [x, y] of [[-6, 2], [4, 9], [0, -9], [20, 20], [-29, 29]]) assert.ok(Math.abs(G.hoehe(x, y) - N.hoehe(x, y)) < 1e-4, `${x} ${y}`); // prettier-ignore
  assert.equal(N.n, G.n);
  assert.equal(N.schritt, G.schritt);
  assert.equal(N.roh(-6, -5), G.hoehe(-6, -5));
});
test('what is drawn is what one stands on, everywhere exactly once, without a crack', () => {
  const N = BAUBETT.netz(land(), paket(bach, teich, weg)),
    F = finder(N);
  let k = 0;
  for (let i = 0; i < 4000; i++) {
    const x = -29.5 + 59 * ((i * 0.754877666) % 1),
      y = -29.5 + 59 * ((i * 0.569840291) % 1),
      Z = F(x, y);
    assert.ok(Z.length >= 1, `covered at ${x} ${y}`);
    for (const z of Z) assert.ok(Math.abs(z - N.hoehe(x, y)) < 2e-3, `${x} ${y}: ${z} ${N.hoehe(x, y)}`);
    k = Math.max(k, Math.abs(N.hoehe(x + 1e-4, y) - N.hoehe(x, y)));
  }
  assert.ok(k < 1e-3, 'no jump');
  assert.equal(N.uv.length / 2, N.pos.length / 3);
  assert.equal(N.nor.length, N.pos.length);
  for (let i = 0; i < N.nor.length; i += 3) {
    assert.ok(Math.abs(Math.hypot(N.nor[i], N.nor[i + 1], N.nor[i + 2]) - 1) < 1e-3 && N.nor[i + 2] > 0.2);
  }
  for (let i = 0; i < N.uv.length / 2; i += 7) assert.ok(Math.abs(N.uv[i * 2] - (N.pos[i * 3] / 60 + 0.5)) < 1e-5);
});
test('the water lies in its bed: above the bottom, below the banks; the land is not drawn a second time', () => {
  const P = paket(bach, teich, weg),
    G = land(),
    N = BAUBETT.netz(G, P);
  for (const d of [bach, teich]) {
    const B = BAUBODEN.netz(d, { hoehe: G.hoehe, paket: P, fein: true, bett: 'fremd' }),
      t = B.teile.get('wasser');
    assert.ok(!B.teile.has('wiese') && !B.teile.has('bett'), 'neither bank nor bed');
    assert.ok(B.teile.has('halm') && B.teile.has('bachstein'), 'sedge and stones');
    let tief = 0;
    for (let i = 0; i < t.idx.length; i += 3) {
      const q = [0, 1, 2].map(a => [0, 1, 2].reduce((s, c) => s + t.pos[t.idx[i + c] * 3 + a], 0) / 3);
      assert.ok(q[2] < G.hoehe(q[0], q[1]) - 0.035, 'below the land');
      if (q[2] > N.hoehe(q[0], q[1]) + 0.1) tief++;
    }
    assert.ok(tief > 5, 'water over the bed: ' + tief);
    // sedge stands on the bank, it neither hovers nor drowns
    const h = B.teile.get('halm');
    let ab = 0,
      n = 0;
    for (let i = 0; i < h.pos.length / 3; i++) {
      if (h.uv[i * 2 + 1] !== 0 || h.col[i * 3] > 0.1) continue; // (only the foot of a blade)
      const e = h.pos[i * 3 + 2] - N.hoehe(h.pos[i * 3], h.pos[i * 3 + 1]);
      if (Math.abs(e) > 0.08) ab++;
      n++;
    }
    assert.ok(ab < n * 0.2, `${d.id}: ${ab} of ${n} blades off the ground`);
  }
});
test('where a way crosses it, the brook runs through a pipe: the land goes on above it', () => {
  const G = land(),
    N = BAUBETT.netz(G, paket(bach, weg));
  // (the crossing: x = −14)
  let y = -8 + (11 / 19) * 3;
  assert.ok(G.hoehe(-14, y) - N.hoehe(-14, y) < 0.02);
  y = -8 + (15.5 / 19) * 3;
  assert.ok(G.hoehe(-9.5, y) - N.hoehe(-9.5, y) > 0.3);
});
test('the examples stay light', () => {
  for (const b of ['eben', 'hang', 'l-form']) {
    const p = GRUND.lies(readFileSync(new URL(`../../planer/beispiele/${b}.json`, import.meta.url), 'utf8')).paket,
      G = GELAENDEREIN.netz(GRUND.hoehe(p), 240, 1.5),
      t = performance.now(),
      N = BAUBETT.netz(G, p),
      ms = performance.now() - t;
    assert.ok(N.ix.length / 3 < 110000, b + ': ' + N.ix.length / 3);
    assert.ok(ms < 900, b + ': ' + ms);
  }
});
test('a garden by a lake as large as the one that stood still for seven seconds: its ground is as light as that of the others', () => {
  const ort = { cwd: fileURLToPath(new URL('../../../tools/planer', import.meta.url)), maxBuffer: 1 << 26 },
    p = GRUND.lies(execFileSync('python3', ['-c', 'import json, tempo_dorf; print(json.dumps(tempo_dorf.see()))'], ort).toString()).paket, // prettier-ignore
    N = BAUBETT.netz(GELAENDEREIN.netz(GRUND.hoehe(p), 240, 1.5), p);
  assert.ok(BAUBODEN.laeufe(BAUBODEN.ganz(p), N.roh).T[0].P.length > 1500, 'a long bank');
  assert.ok(N.hoehe(100, 0) < N.roh(100, 0) - 0.5, 'a lake');
  assert.ok(N.ix.length / 3 < 110000, N.ix.length / 3 + ' triangles');
});

const rund = (r, n = 40) => Array.from({ length: n }, (_, i) => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n)]), // prettier-ignore
  inhalt = P => Math.abs(P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0) / 2); // prettier-ignore

test('a pond the border cuts lies twice in the packet and is one water: its bank runs round the whole, none across', () => {
  const ganz = { typ: 'wasser', art: 'teich', umriss: rund(6) },
    stueck = { id: 's', typ: 'wasser', art: 'teich', umriss: rund(6).filter(p => p[0] <= 0) },
    fern = { typ: 'wasser', art: 'teich', umriss: rund(4).map(p => [p[0] + 40, p[1]]) },
    P = { ...paket(stueck, teich, weg), umgebung: { wasser: [fern, ganz] } },
    E = BAUBODEN.ganz(P);
  assert.deepEqual(
    E.bestand.map(d => d.id),
    ['s', 't', 'w']
  );
  assert.deepEqual(E.bestand[0].umriss, ganz.umriss);
  assert.deepEqual(E.umgebung.wasser, [fern]);
  assert.equal(E.bestand[1], teich);
  assert.equal(P.bestand[0], stueck, 'the packet itself stays as it is');
  // two pieces of one water: the second is part of the first
  const zwei = BAUBODEN.ganz({
    ...P,
    bestand: [stueck, { ...stueck, id: 's2', umriss: rund(6).filter(p => p[0] > 2) }],
  });
  assert.deepEqual(
    zwei.bestand.map(d => d.id),
    ['s']
  );
  const nichts = paket(stueck, weg);
  assert.equal(BAUBODEN.ganz(nichts), nichts);
});

test('a lake that goes on beyond the edge of the net stays under water up to it', () => {
  const see = { id: 's', typ: 'wasser', art: 'see', umriss: [[5, -25], [60, -25], [60, 25], [5, 25]] }, // prettier-ignore
    N = BAUBETT.netz(
      land((x, y) => 1 + 0.002 * y),
      { ...paket(), umgebung: { wasser: [see] } }
    ),
    wl = BAUBODEN.laeufe({ ...paket(), umgebung: { wasser: [see] } }, N.roh).T[0].wl;
  for (let y = -20; y <= 20; y += 2.5)
    for (let x = 8; x <= 30; x += 0.5)
      assert.ok(N.hoehe(x, y) < wl - 0.2, `${x}, ${y}: ${N.hoehe(x, y)} at a level of ${wl}`);
  assert.ok(Math.abs(N.hoehe(30, 0) - BAUBETT.saum(1, 25, wl)) < 0.01, 'there the land beyond begins');
});

// a lake on a plot by the water: its bank has a thousand corners and it fills a third of the ground (1 January 2027: seven and a half seconds for the bed alone)
const see = (r, n, x = 0, y = 0) => ({ id: 's' + x, typ: 'wasser', art: 'see', umriss: rund(r, n).map(p => [p[0] * (1 + 0.1 * Math.sin(p[1] / 3)) + x, p[1] + y]) }), // prettier-ignore
  // the height of a place of the fine lattice, asked one by one
  einzeln = (N, paket) => {
    const T = BAUBODEN.laeufe(paket, N.roh).T;
    return (x, y) => {
      let z = N.roh(x, y);
      const r = Math.max(0, Math.min(1, (30 - Math.max(Math.abs(x), Math.abs(y))) / 4));
      for (const t of T) {
        const q = GBFORM.abstand(t.P, x, y),
          s = BAUBETT.saum(N.roh(x, y), q, t.wl);
        if (q > 0) z = s + (BAUBODEN.teichhoehe(N.roh(x, y), q, t.wl) - s) * r;
      }
      return z;
    };
  };

test('the bed of a lake is the same at every place as if each had been asked for by itself', () => {
  const P = paket(see(13, 90, -6, 4), see(9, 60, 22, -12)),
    N = BAUBETT.netz(land(), P),
    soll = einzeln(N, P);
  let tief = 0;
  for (let j = 0; j <= 200; j++)
    for (let i = 0; i <= 200; i++) {
      const [x, y] = [-30 + i * 0.3, -30 + j * 0.3],
        z = soll(x, y);
      assert.ok(Math.abs(N.hoehe(x, y) - z) < 1e-5, `${x} ${y}: ${N.hoehe(x, y)} ${z}`);
      if (z < N.roh(x, y) - 0.5) tief++;
    }
  assert.ok(tief > 4000, 'deep places: ' + tief);
});

test('the corners of a long bank are not looked at for every place of the ground', () => {
  // (counted, not timed: a time fails on a machine that has other things to do)
  const P = paket(see(25, 200)),
    { laeufe } = BAUBODEN;
  let n = 0;
  BAUBODEN.laeufe = (...A) => {
    const R = laeufe(...A);
    return { ...R, T: R.T.map(t => ({ ...t, P: t.P.map(p => new Proxy(p, { get: (o, k) => (n++, o[k]) })) })) };
  };
  try {
    BAUBETT.netz(land(), P);
  } finally {
    BAUBODEN.laeufe = laeufe;
  }
  assert.ok(n < 2e4, `${n} looks at 200 corners`);
});

test('where the bed of a lake is level nothing is cut finer, and what is drawn stays what one stands on', () => {
  const P = paket(see(25, 200), bach),
    N = BAUBETT.netz(land(), P),
    F = finder(N);
  assert.ok(N.ix.length / 3 < 26000, `${N.ix.length / 3} triangles`);
  for (let i = 0; i < 4000; i++) {
    const x = -29.5 + 59 * ((i * 0.754877666) % 1),
      y = -29.5 + 59 * ((i * 0.569840291) % 1),
      Z = F(x, y);
    assert.ok(Z.length >= 1, `covered at ${x} ${y}`);
    for (const z of Z) assert.ok(Math.abs(z - N.hoehe(x, y)) < 2e-3, `${x} ${y}: ${z} ${N.hoehe(x, y)}`);
  }
  for (let i = 0; i < N.nor.length; i += 3) assert.ok(Math.abs(Math.hypot(...N.nor.slice(i, i + 3)) - 1) < 1e-3);
});

test('a basin is cut out of the land along its walls, and only there', () => {
  const becken = { id: 'p', typ: 'wasser', art: 'becken', umriss: [[-9, 3], [-2, 5], [-4, 11], [-10, 9]] }, // prettier-ignore
    G = land(),
    N = BAUBETT.netz(G, paket(becken, bach)),
    p = i => [N.pos[i * 3], N.pos[i * 3 + 1], N.pos[i * 3 + 2]];
  assert.equal(BAUBETT.nass(paket(becken)), false, 'no bed');
  assert.equal(BAUBETT.da(paket(becken)), true, 'but water');
  let summe = 0;
  for (let i = 0; i < N.ix.length; i += 3) {
    const T = [0, 1, 2].map(k => p(N.ix[i + k])),
      m = [0, 1].map(k => (T[0][k] + T[1][k] + T[2][k]) / 3);
    summe += inhalt(T);
    assert.ok(GBFORM.abstand(becken.umriss, ...m) < 1e-6, `land inside the basin at ${m}`);
    for (const q of T) if (Math.hypot(q[0] + 6, q[1] - 7) < 5.5) assert.ok(Math.abs(q[2] - schief(q[0], q[1])) < 1e-5);
  }
  assert.ok(Math.abs(summe - (3600 - inhalt(becken.umriss))) < 0.01, `${summe}`);
  assert.ok(N.nor.every(Number.isFinite) && N.uv.every(v => v >= 0 && v <= 1) && N.nor.length === N.pos.length);
  assert.equal(N.hoehe(-6, 7), G.hoehe(-6, 7), 'nobody falls into it');
});
