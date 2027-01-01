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
test('a fence of wood is one of pales, a high one of boards; rails stand only where somebody says so', () => {
  const w = (art, hoehe) => L.sorte({ typ: 'zaun', art, linie: S, ...(hoehe && { hoehe }) }).art;
  assert.equal(w('holz'), 'latten');
  assert.equal(w('wood', 1.2), 'latten');
  assert.equal(w('holz', 1.6), 'bretter');
  assert.equal(w('Koppelzaun aus Holz'), 'koppel');
  assert.equal(w('split_rail', 1.6), 'koppel');
  assert.equal(w('railing'), 'metall');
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

// ---------------- where something passes through a line ----------------
const REIHE = [
    [0, 0],
    [20, 0],
  ],
  frei = (N, x0, x1) => ecken(N, eben).filter(p => p.x > x0 && p.x < x1 && p.ueber > 0.06).length,
  mit = (bestand, mehr = {}) => ({ ...H(), paket: { ort: {}, bestand, umgebung: {} }, ...mehr });
const WEG = { id: 'w', typ: 'weg', linie: [[8, -6], [8, 6]], breite: 1.2 }; // prettier-ignore
test('a cut hedge is closed down to the ground on both sides: no light falls through under it', () => {
  for (const [art, h] of [
    ['hainbuche', eben],
    ['liguster', hang],
    ['thuja', eben],
  ]) {
    const d = { id: 'h', typ: 'hecke', art, linie: [[0, 0], [6, 0]], hoehe: 1.8, breite: 0.8 }, // prettier-ignore
      N = L.netz(d, H(h)),
      t = [...N.teile].find(([k]) => k.startsWith('linie-blatt'))[1];
    // looked at from the side, a hand above the ground and a hand below: at every place along the hedge there is a face on its left and one on its right side
    for (const seite of [1, -1])
      for (const ueber of [0.07, -0.1])
        for (let x = 0.6; x < 5.5; x += 0.7) {
          let da = false;
          for (let i = 0; i < t.idx.length && !da; i += 3) {
            const q = [0, 1, 2].map(k => [0, 1, 2].map(c => t.pos[t.idx[i + k] * 3 + c]));
            if (q.some(v => v[1] * seite < 0.15)) continue;
            const z = h(x, q[0][1]) + ueber,
              s = (a, b) => (b[0] - a[0]) * (z - a[2]) - (b[2] - a[2]) * (x - a[0]),
              v = [s(q[0], q[1]), s(q[1], q[2]), s(q[2], q[0])];
            da = v.every(w => w >= 0) || v.every(w => w <= 0);
          }
          assert.ok(da, `${art}, side ${seite}, ${ueber} m, at ${x.toFixed(1)}`);
        }
  }
});
test('the leaves of a cut hedge reach the ground, and its dark body stands back behind them', () => {
  for (const [art, h] of [
    ['hainbuche', eben],
    ['liguster', hang],
    ['thuja', eben],
  ]) {
    const N = L.netz({ id: 'h', typ: 'hecke', art, linie: [[0, 0], [6, 0]], hoehe: 1.8, breite: 0.8 }, H(h)), // prettier-ignore
      t = [...N.teile].find(([k]) => k.startsWith('linie-blatt'))[1],
      E = ecken({ teile: new Map([['b', t]]) }, h);
    let laub = 0;
    for (let i = 0; i < t.idx.length; i += 3) {
      const D = [0, 1, 2].map(k => t.idx[i + k]),
        ueber = D.reduce((s, k) => s + E[k].ueber / 3, 0),
        hell = Math.max(...D.map(k => t.col[k * 3 + 1]));
      if (hell > 0.35 && ueber > 0.02 && ueber < 0.2) laub++;
      // the body, where it meets the ground: at least a hand and a half behind the leaves
      if (hell <= 0.35 && ueber < 0.02) for (const k of D) if (E[k].ueber < 0.02) assert.ok(Math.abs(E[k].y) < 0.26, `${art}: body at ${E[k].y.toFixed(2)}`); // prettier-ignore
    }
    assert.ok(laub > 15 * 6, `${art}: ${laub} pieces of leaves near the ground on 6 m`);
  }
});
test('the earth a hedge stands in is that of the beds and frays into the lawn: no edge cut with a ruler', () => {
  for (const h of [eben, hang])
    for (const lang of [0.5, 6]) {
      const N = L.netz({ id: 'h', typ: 'hecke', art: 'hainbuche', linie: [[0, 0], [lang, 0]], hoehe: 1.8, breite: 0.8 }, H(h)), // prettier-ignore
        t = N.teile.get('erde');
      assert.ok(t, 'the soil of the beds');
      const E = ecken({ teile: new Map([['erde', t]]) }, h).map((e, i) => ({ ...e, saum: t.col[i * 3 + 1] })),
        breit = Math.max(...E.map(e => Math.abs(e.y)));
      assert.ok(breit > 0.45 && breit < 0.65, `a little wider than the hedge: ${breit.toFixed(2)}`);
      // (the second number of its colour is the way to its edge: at 0 nothing is left of it, from 0.3 m on it is closed)
      for (const e of E) {
        assert.ok(e.ueber > 0.01 && e.ueber < 0.07, `on the ground, not in it: ${e.ueber.toFixed(3)}`);
        const rand = Math.min(breit - Math.abs(e.y), e.x + 0.2, lang + 0.2 - e.x);
        assert.ok(e.saum >= 0 && e.saum <= rand + 0.09, `${e.x.toFixed(2)}/${e.y.toFixed(2)}: ${e.saum}`);
      }
      assert.ok(Math.max(...E.map(e => e.saum)) > 0.3, 'closed in the middle');
    }
});
test('a way that crosses a fence, a hedge or a wall has an opening there', () => {
  for (const [typ, art] of [
    ['zaun', 'draht'],
    ['zaun', 'latten'],
    ['zaun', 'stabmatte'],
    ['hecke', 'hainbuche'],
    ['hecke', 'wild'],
    ['mauer', 'trocken'],
    ['mauer', 'putz'],
  ])
    // prettier-ignore
    for (const fein of [true, false]) {
      const d = { id: 'd', typ, art, linie: REIHE },
        N = L.netz(d, mit([d, WEG], { fein })),
        rand = typ === 'hecke' ? 0.3 : 0.05; // (leaves may lean in a little)
      assert.equal(frei(N, 7.4 + rand, 8.6 - rand), 0, `${art} ${fein}: free where the way is`);
      assert.ok(frei(N, 2, 7) > 0 && frei(N, 9, 18) > 0, `${art} ${fein}: there on both sides`);
      assert.ok(frei(L.netz(d, mit([d], { fein })), 7.4, 8.6) > 0 || !fein || art === 'draht' || art === 'stabmatte', `${art}: closed without a way`); // prettier-ignore
    }
});
test('openings: the pieces that are left, from ways, named places, brooks, houses', () => {
  const zaun = { id: 'z', typ: 'zaun', linie: REIHE },
    hecke = { id: 'h', typ: 'hecke', linie: REIHE },
    enden = (d, h) => L.stuecke(d, h).map(P => [P[0][0], P[P.length - 1][0]].map(v => Math.round(v * 10) / 10));
  assert.deepEqual(enden(zaun, mit([])), [[0, 20]]);
  const [a, b] = enden(zaun, mit([WEG]));
  assert.ok(a[1] < 7.4 && a[1] > 7 && b[0] > 8.6 && b[0] < 9, 'as wide as the way and a hand more');
  // a slanting way needs more room, one that runs alongside none
  const schraeg = enden(zaun, mit([{ ...WEG, linie: [[4, -6], [12, 6]] }])); // prettier-ignore
  assert.ok(schraeg[1][0] - schraeg[0][1] > b[0] - a[1]);
  assert.deepEqual(enden(zaun, mit([{ ...WEG, linie: [[0, 0.5], [20, 0.5]] }])), [[0, 20]]); // prettier-ignore
  // an area of paving that reaches across it; one the whole fence stands on does not take it away
  assert.deepEqual(enden(zaun, mit([{ id: 'w', typ: 'weg', umriss: [[10, -2], [13, -2], [13, 2], [10, 2]] }])).length, 2); // prettier-ignore
  assert.deepEqual(enden(zaun, mit([{ id: 'w', typ: 'weg', umriss: [[-10, -2], [33, -2], [33, 2], [-10, 2]] }])), [[0, 20]]); // prettier-ignore
  // a place the program names – not one far from the line
  assert.deepEqual(enden(zaun, mit([], { oeffnungen: [[5, 0.4, 1]] })), [[0, 4.5], [5.5, 20]]); // prettier-ignore
  assert.deepEqual(enden(zaun, mit([], { oeffnungen: [[5, 3, 1]] })), [[0, 20]]);
  // beyond the end of a line: only what reaches into the opening is cut off (it lost half of the width before, wherever the place was)
  assert.deepEqual(enden(zaun, mit([], { oeffnungen: [[20.8, 0.3, 1.2]] })), [[0, 20]]); // prettier-ignore
  assert.deepEqual(enden(zaun, mit([], { oeffnungen: [[20.2, 0.3, 1.2]] })), [[0, 19.6]]); // prettier-ignore
  assert.deepEqual(enden(zaun, mit([], { oeffnungen: [[-0.1, 0.3, 1.2]] })), [[0.5, 20]]); // prettier-ignore
  // its own gate; nothing smaller than a post is left over
  assert.deepEqual(enden({ ...zaun, tor: 0.6 }, mit([])), [[1.1, 20]]);
  // no hedge grows in the brook, a fence goes over it
  const bach = { id: 'b', typ: 'wasser', art: 'bach', linie: [[12, -5], [12, 5]], breite: 1 }; // prettier-ignore
  assert.equal(enden(hecke, mit([bach])).length, 2);
  assert.equal(enden(zaun, mit([bach])).length, 1);
  // a line does not go through a house
  const haus = { id: 'g', typ: 'haus', grundriss: [[16, -3], [24, -3], [24, 3], [16, 3]] }; // prettier-ignore
  const rest = enden(zaun, mit([haus]));
  assert.ok(rest.length === 1 && Math.abs(rest[0][1] - 16) < 0.3, JSON.stringify(rest));
  // round about, too
  assert.equal(enden(zaun, { ...mit([]), paket: { bestand: [], umgebung: { wege: [{ linie: WEG.linie, breite: 5 }] } } }).length, 2); // prettier-ignore
});
test('a fence all round with an opening is one piece, not two that meet', () => {
  const ring = { id: 'z', typ: 'zaun', art: 'latten', linie: [[0, 0], [10, 0], [10, 8], [0, 8], [0, 0]] }, // prettier-ignore
    T = L.stuecke(ring, mit([{ id: 'w', typ: 'weg', linie: [[5, -4], [5, 4]], breite: 1 }])); // prettier-ignore
  assert.equal(T.length, 1);
  assert.ok(T[0][0][0] > 5.4 && T[0][T[0].length - 1][0] < 4.6);
  assert.equal(T[0].filter(q => q[2]).length, 4, 'its corners stay corners');
});
test('where somebody digs before a wall of today, its crown stays where it was and it reaches down into the hole', () => {
  const loch = x => -0.4 * Math.max(0, Math.min(1, (3.5 - Math.abs(x - 5)) / 0.6)),
    d = art => ({ typ: 'mauer', art, linie: [[0, 0], [10, 0]], hoehe: 0.8, breite: 0.35 }); // prettier-ignore
  for (const art of ['trocken', 'putz', 'ziegel']) {
    const oben = h => {
        const M = [-9, 9];
        for (const p of ecken(L.netz(d(art), h), eben))
          if (Math.abs(p.x - 5) < 2.6) ((M[0] = Math.max(M[0], p.z)), (M[1] = Math.min(M[1], p.z)));
        return M;
      },
      glatt = oben({ ...H(), vorher: eben }),
      ohne = oben(H(loch)),
      mit = oben({ ...H(loch), vorher: eben });
    assert.ok(glatt[0] - ohne[0] > 0.2, `${art}: it sank before: ${ohne[0]}`);
    assert.ok(Math.abs(glatt[0] - mit[0]) < 0.06, `${art}: ${glatt[0]} → ${mit[0]}`);
    assert.ok(mit[1] < glatt[1] - 0.2, `${art}: no gap under it: ${mit[1]}`);
    // earth put before it: it goes along as before
    assert.ok(oben({ ...H(() => 0.5), vorher: eben })[0] > glatt[0] + 0.4, art);
  }
});
