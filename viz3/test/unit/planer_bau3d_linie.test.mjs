// planer bau3d: hedges, fences and walls of a packet (src/grund/bau/bau_linie.js) – what stands on the line, how high, on which ground, of what
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GRUND } from '../../src/grund/grund_schema.js';
import { BAULINIE as L } from '../../src/grund/bau/bau_linie.js';

const lies = n =>
  GRUND.lies(fs.readFileSync(new URL(`../../planer/beispiele/${n}.json`, import.meta.url), 'utf8')).paket;
const eben = () => 0,
  hang = (x, y) => 0.15 * x + 0.06 * y;
const S = [
  [0, 0],
  [3.4, 0.2],
  [3.6, 2.8],
];
const H = (hoehe = eben, fein = true, fern = false) => ({ hoehe, land: 'TH', fein, fern });
// every corner of a bag: what it is made of, where it is, how high above the ground there
const ecken = (N, h) =>
  [...N.teile].flatMap(([stoff, t]) =>
    Array.from({ length: t.pos.length / 3 }, (_, i) => ({
      stoff,
      x: t.pos[i * 3],
      y: t.pos[i * 3 + 1],
      z: t.pos[i * 3 + 2],
      ueber: t.pos[i * 3 + 2] - h(t.pos[i * 3], t.pos[i * 3 + 1]),
    }))
  );
const abstand = (p, P) =>
  Math.min(
    ...P.slice(1).map((b, i) => {
      const a = P[i],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.y - a[1]) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(p.x - a[0] - dx * t, p.y - a[1] - dy * t);
    })
  );
function gesund(N, name) {
  assert.ok(N.zahl() > 0, name + ': something is there');
  for (const [s, t] of N.teile) {
    const n = t.pos.length / 3;
    assert.ok(L.STOFFE[s] || L.STOFFE[s.split(':')[0]], `${name}: ${s} is a known material`);
    assert.equal(t.nor.length, n * 3, name);
    assert.equal(t.uv.length, n * 2, name);
    assert.equal(t.col.length, n * 3, name);
    for (const a of ['pos', 'nor', 'uv', 'col']) assert.ok(t[a].every(Number.isFinite), `${name} ${s} ${a}`);
    assert.ok(
      t.idx.every(i => i >= 0 && i < n),
      name
    );
  }
}
const ALLE = [
  ['hecke', L.HECKE],
  ['zaun', L.ZAUN],
  ['mauer', L.MAUER],
].flatMap(([typ, A]) => Object.keys(A).map(art => ({ typ, art, linie: S })));
// (every kind built once, near and far, on the slope)
const NAH = new Map(ALLE.map(d => [d.art + d.typ, L.netz(d, H(hang))])),
  FERN = new Map(ALLE.map(d => [d.art + d.typ, L.netz(d, H(hang, false, true))]));

test('the words of maps and of people find their kind; an unknown one is said to be a guess', () => {
  const w = (typ, art) => L.sorte({ typ, art, linie: S }).art;
  assert.equal(w('hecke', 'Rotbuche'), 'buche');
  assert.equal(w('hecke', 'Hainbuche'), 'hainbuche');
  assert.equal(w('hecke', 'Lebensbaum'), 'thuja');
  assert.equal(w('zaun', 'chain_link'), 'draht');
  assert.equal(w('zaun', 'Doppelstabmatte'), 'stabmatte');
  assert.equal(w('zaun', 'jägerzaun'), 'jaeger');
  assert.equal(w('mauer', 'brick'), 'ziegel');
  assert.equal(w('mauer', 'dry_stone'), 'trocken');
  assert.equal(L.sorte({ typ: 'hecke', linie: S }).geschaetzt, true);
  assert.equal(L.sorte({ typ: 'zaun', art: 'draht', linie: S }).geschaetzt, false);
});
test('every kind is a sound bag that stands on the ground, along its line, as high as it says', () => {
  for (const d of ALLE) {
    const name = `${d.typ} ${d.art}`,
      Z = L.sorte(d),
      N = NAH.get(d.art + d.typ),
      E = ecken(N, hang);
    gesund(N, name);
    const [tief, hoch, weit] = E.reduce(
      ([a, b, c], e) => [Math.min(a, e.ueber), Math.max(b, e.ueber), Math.max(c, abstand(e, S))],
      [9, -9, 0]
    );
    const frei = Z.form === 'wild' || Z.form === 'benjes';
    assert.ok(hoch > Z.hoehe * 0.85 && hoch < Z.hoehe * (frei ? 1.9 : 1.15) + 0.3, `${name}: ${hoch} for ${Z.hoehe}`);
    assert.ok(tief < 0.12 && tief > -1.2, `${name}: foot ${tief}`);
    assert.ok(weit < Z.breite * 0.5 + (frei ? 1.6 : 0.55), `${name}: ${weit} from the line`);
  }
});
test('its outside is outside: hardly a triangle turned away from its light', () => {
  for (const fein of [true, false])
    for (const d of ALLE) {
      const N = (fein ? NAH : FERN).get(d.art + d.typ);
      let falsch = 0;
      for (const [stoff, t] of N.teile) {
        if (stoff.startsWith('linie-blatt')) continue; // (a leaf spray's light is not its own plane's, and many are seen from both sides)
        for (let i = 0; i < t.idx.length; i += 3) {
          const [a, b, c] = [0, 1, 2].map(j => t.pos.slice(t.idx[i + j] * 3, t.idx[i + j] * 3 + 3)),
            n = [0, 1, 2].map(x => [0, 1, 2].reduce((s, j) => s + t.nor[t.idx[i + j] * 3 + x], 0)),
            u = b.map((v, x) => v - a[x]),
            v = c.map((q, x) => q - a[x]);
          if (
            (u[1] * v[2] - u[2] * v[1]) * n[0] +
              (u[2] * v[0] - u[0] * v[2]) * n[1] +
              (u[0] * v[1] - u[1] * v[0]) * n[2] <
            -1e-9
          )
            falsch++;
        }
      }
      assert.ok(falsch <= N.zahl() * 0.015, `${d.typ} ${d.art} ${fein}: ${falsch} of ${N.zahl()}`);
    }
});
test('at a corner stands one post, not a bundle', () => {
  for (const art of ['draht', 'latten', 'stabmatte', 'bretter', 'metall']) {
    const N = NAH.get(art + 'zaun'), // posts: what stands within a hand of the corner, counted by its feet
      f = ecken(N, hang).filter(e => e.ueber < -0.02 && Math.hypot(e.x - 3.4, e.y - 0.2) < 0.5);
    assert.ok(f.length > 0, art);
    assert.ok(Math.max(...f.map(e => Math.hypot(e.x - f[0].x, e.y - f[0].y))) < 0.22, art);
  }
});
test('the same line always looks the same', () => {
  for (const d of [ALLE[0], ALLE[13], ALLE[22]])
    assert.deepEqual(
      [...L.netz(d, H(hang)).teile.values()][0].pos.slice(0, 300),
      [...NAH.get(d.art + d.typ).teile.values()][0].pos.slice(0, 300)
    );
});
test('the lines of each example stay light: at most 60 000 triangles, 12 materials', () => {
  for (const b of ['eben', 'hang', 'l-form']) {
    const p = lies(b),
      h = GRUND.hoehe(p),
      D = p.bestand.filter(d => ['hecke', 'zaun', 'mauer'].includes(d.typ)).map(d => L.netz(d, { ...H(h), paket: p }));
    assert.ok(D.length >= 2);
    assert.ok(D.reduce((s, N) => s + N.zahl(), 0) <= 60000, b);
    assert.ok(D.reduce((s, N) => s + N.teile.size, 0) <= 12, b);
  }
});
test('a large property with long hedges and fences stays below the same budget, and every kind still stands there', () => {
  const R = [
    [-60, -60],
    [60, -60],
    [60, 60],
    [-60, 60],
    [-60, -60],
  ];
  for (const [typ, A] of [
    ['hecke', ['thuja', 'wild']],
    ['zaun', ['latten', 'jaeger', 'draht']],
    ['mauer', ['trocken']],
  ])
    for (const art of A) {
      const bestand = [
          { id: 'a', typ, art, linie: R },
          { id: 'b', typ: 'hecke', art: 'buchs', linie: S },
        ],
        t = performance.now(),
        D = bestand.map(d => L.netz(d, { ...H(hang), paket: { bestand } }));
      const n = D.reduce((s, N) => s + N.zahl(), 0);
      D.forEach(N => gesund(N, typ + ' ' + art));
      assert.ok(n <= 90000, `${typ} ${art}: ${n} triangles on 480 m`);
      assert.ok(performance.now() - t < 1500, `${typ} ${art}: ${performance.now() - t} ms`);
    }
});
test('in the surroundings everything is simple', () => {
  for (const d of ALLE) {
    const N = L.netz(
      {
        ...d,
        linie: [
          [0, 0],
          [20, 0],
          [20, 20],
        ],
      },
      H(hang, false, true)
    );
    gesund(N, 'fern ' + d.typ + ' ' + d.art);
    assert.ok(N.zahl() <= 40 * 36, `${d.typ} ${d.art}: ${N.zahl()} triangles on 40 m`);
    assert.ok(N.teile.size <= 2, `${d.typ} ${d.art}: ${N.teile.size} materials`);
  }
});
