// natur-wege: ways along a hand-drawn line (gbau/gb_weg.js) and the stroke of the hand (gg/gg_zeichnen_rein.js), without a browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBWEG } from '../../src/gbau/gb_weg.js';
import { GBGRUEN } from '../../src/gbau/gb_gruen.js';
import { GBWEGGRUEN } from '../../src/gbau/gb_weg_gruen.js';
import { GGZREIN as Z } from '../../src/gg/gg_zeichnen_rein.js';

const zufall = s => () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
// a hand that draws an S of 14 m and trembles by ± 8 cm
function strich(zitter = 0.08, n = 120) {
  const r = zufall(7),
    L = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    L.push([t * 14 + (r() - 0.5) * 2 * zitter, 1.6 * Math.sin(t * 2 * Math.PI) + (r() - 0.5) * 2 * zitter]);
  }
  return L;
}
const S = {
  p: [
    [-6, 0],
    [-3, 1.5],
    [0, -0.4],
    [3, -1.6],
    [6, 0.3],
  ],
  b: 1.2,
};

test('a trembling stroke becomes a calm line through few points', () => {
  const p = Z.vonHand(strich(), 0.05, false);
  assert.ok(p.length >= 5 && p.length <= 14, 'points ' + p.length);
  const K = GBFORM.kurve(p, false, 0.1);
  let ab = 0;
  for (const q of K) ab = Math.max(ab, Math.abs(q[1] - 1.6 * Math.sin((q[0] / 14) * 2 * Math.PI)));
  assert.ok(ab < 0.2, 'off by ' + ab);
  // no kink: the direction turns by less than 20° over 40 cm
  const L = GBFORM.kurve(p, false, 0.2);
  for (let i = 2; i < L.length - 2; i++) {
    const a = Math.atan2(L[i][1] - L[i - 2][1], L[i][0] - L[i - 2][0]),
      b = Math.atan2(L[i + 2][1] - L[i][1], L[i + 2][0] - L[i][0]);
    assert.ok((Math.abs(b - a) * 180) / Math.PI < 20);
  }
  assert.equal(Z.vonHand([[0, 0], [0.1, 0]], 0.05, false), null, 'a slip of the hand is no way');
});

test('a closed stroke closes by itself, also when its end runs over its beginning', () => {
  const r = zufall(3),
    L = [];
  for (let i = 0; i <= 100; i++) {
    const a = (i / 100) * 6.75;
    L.push([3 * Math.cos(a) * (1 + 0.02 * a) + (r() - 0.5) * 0.08, 2 * Math.sin(a) + (r() - 0.5) * 0.08]);
  }
  const p = Z.vonHand(L, 0.05, true),
    K = GBFORM.kurve(p, true, 0.2);
  assert.ok(p.length >= 4 && !GBFORM.kreuzt(K, true));
  assert.ok(Math.abs(GBFORM.inhalt(K) - Math.PI * 6) < 2.4, String(GBFORM.inhalt(K)));
});

test('calmer and livelier, points in and out, corners', () => {
  const p = Z.vonHand(strich(), 0.05, false),
    len = q => GBFORM.laenge(GBFORM.kurve(q)),
    r = Z.ruhiger(p, false),
    g = Z.geschwungener(p, false, 1);
  assert.ok(len(r) < len(p) && len(g) > len(p));
  assert.ok(Math.hypot(r[0][0] - p[0][0], r[0][1] - p[0][1]) < 1e-3, 'the ends stay');
  assert.equal(Z.mitten(p, false).length, p.length - 1);
  assert.equal(Z.mitten(p, true).length, p.length);
  const a = Z.auf(p, false, [7, 0.4]);
  assert.ok(a.i >= 0 && a.i < p.length - 1 && a.d < 0.6);
  assert.equal(Z.dazu(p, a.i, a.p).length, p.length + 1);
  assert.equal(Z.ohne([[0, 0], [1, 0]], 0, false), null);
  assert.equal(Z.ecke(Z.ecke(p, 2), 2)[2].length, 2);
  assert.equal(Z.ecke(p, 2)[2][2], 1);
});

test('the end of a stroke takes hold of another way: its middle, or its end', () => {
  const D = [{ id: 5, L: GBFORM.kurve(S.p, false, 0.3), b: 1.2 }];
  const m = Z.magnet([0.2, 0.05], D, 0.3);
  assert.ok(m && m.id === 5 && m.ende === null);
  const e = Z.magnet([6.1, 0.35], D, 0.3);
  assert.equal(e.ende, 'ende');
  assert.equal(Z.magnet([0, 4], D, 0.3), null);
});

test('every covering with every edging is built, priced and listed; nothing is NaN', () => {
  for (const { id: belag } of GBWEG.BELAEGE)
    for (const { id: rand } of GBWEG.RAENDER) {
      const B = GBBAU.build('weg-frei', { belag, rand, f: S });
      assert.equal(B.facts.name, GBWEG.NAME[belag]);
      assert.ok(B.facts.flaeche && Math.abs(B.facts.lang - 13.2) < 1.2, belag + ' ' + B.facts.lang);
      let tri = 0;
      for (const p of B.parts)
        if (p.t === 'netz') {
          tri += p.tri.length / 3;
          for (const k of ['pos', 'nor', 'uv', 'c', 'f'])
            if (p[k]) assert.ok(!p[k].some(v => !Number.isFinite(v)), `${belag} ${rand} ${p.m} ${k}`);
          assert.ok(Math.max(...p.tri) < p.pos.length / 3);
          if (p.stk) assert.equal(p.stk.length, p.tri.length / 3, 'every triangle belongs to a piece');
        }
      assert.ok(tri < 13 * (belag === 'hirnholz' ? 1700 : 900), // (natur-hirnholz: every slice of wood is one of its own)
        `${belag} ${rand}: ${tri} triangles for 13 m`);
      assert.ok(B.foot.form.length > 20 && B.foot.drape);
      if (belag !== 'gras') assert.ok(GBLISTE.summe(B).alles > 0, belag + ' costs something');
      const t = GBLISTE.text([{ B }]);
      assert.ok(!/NaN|undefined/.test(t));
      if (belag === 'kies') assert.match(t, /Wegekies[^\n]*m³/);
    }
  const m = GBLISTE.text([{ B: GBBAU.build('weg-frei', { belag: 'kies', rand: 'stahl', f: S }) }]);
  assert.match(m, /Randband aus Stahl[^\n]* m\n/);
  assert.match(m, /Wegevlies[^\n]*m²/);
});

test('stepping stones keep the pace, boards lie across the curve', () => {
  const L = GBFORM.kurve(S.p, false, 0.2),
    T = GBWEG.tritte(null, L, { b: 0.5 });
  for (let i = 1; i < T.length; i++) {
    const d = Math.hypot(T[i].x - T[i - 1].x, T[i].y - T[i - 1].y);
    assert.ok(d > 0.52 && d < 0.74, 'step ' + d);
  }
  assert.notDeepEqual(T[0].P, T[2].P, 'no two alike');
  const B = GBBAU.build('weg-frei', { belag: 'bohlen', f: S });
  assert.ok(B.walks.length > 20 && B.walks.every(w => w[4] > 0.1 && w[5]));
});

test('the lawn goes inside the outline only, and a mown path keeps it', () => {
  const B = GBBAU.build('weg-frei', { belag: 'kies', f: S }),
    F = B.foot.bareForm;
  assert.ok(B.foot.bare && GBFORM.drin(F, 0, -0.4) && !GBFORM.drin(F, 0, 1.4));
  assert.equal(GBBAU.build('weg-frei', { belag: 'gras', f: S }).foot.klasse, 1);
  assert.equal(GBBAU.build('weg-frei', { belag: 'gras', f: S }).foot.bare, false);
  assert.ok(Array.isArray(GBBAU.build('weg-frei', { belag: 'tritt', f: S }).foot.bareForm[0][0]));
});

test('the adviser takes the outline, not the box', () => {
  const bd = [
      [-20, -20],
      [20, -20],
      [20, 20],
      [-20, 20],
    ],
    it = { id: 1, typ: 'weg-frei', x: 0, y: 0, az: 90, B: GBBAU.build('weg-frei', { f: S }) };
  const P = GBREGELN.grundriss(it, it.B);
  assert.ok(P.length > 20);
  const W = GBREGELN.check([it], { boundary: bd, buildings: [], paths: [], trees: [], brook: () => 50 });
  assert.ok(!W.some(w => w.lvl === 'warn'), JSON.stringify(W));
});

test('the catalogue: a card per covering, the usual form, what is saved comes back', () => {
  const T = GBKAT.typ('weg-frei');
  assert.ok(T.karten.length >= 7 && T.karten.every(k => k.name && k.text && k.o.belag));
  const o = GBKAT.opts('weg-frei', { f: S, belag: 'mulch', rand: 'holz', muend: 'ende' });
  assert.deepEqual([o.belag, o.rand, o.muend, o.f.b], ['mulch', 'holz', 'ende', 1.2]);
  assert.ok(o.w > 12 && o.d > 3);
  const o2 = GBKAT.opts('weg-frei', JSON.parse(JSON.stringify(o)));
  for (const k of ['belag', 'rand', 'muend', 'f', 'w', 'd']) assert.deepEqual(o2[k], o[k], k);
  assert.ok(GBKAT.opts('weg-frei', {}).f.p.length >= 3, 'a way without a line has a gentle bend');
});

test('a covering knows at every point how far its edge is and where feet go', () => {
  const B = GBBAU.build('weg-frei', { belag: 'kies', f: S }),
    k = B.parts.find(p => p.m === 'weg_kies'),
    L = GBWEG.zug(GBFORM.kurve(S.p, false, 0.1)),
    N = [];
  for (let s = 0; s < L.L; s += 0.05) N.push(L.bei(s).p);
  let mitte = 0,
    aussen = 0;
  for (let i = 0; i < k.pos.length / 3; i++) {
    const x = k.pos[i * 3],
      y = k.pos[i * 3 + 1],
      d = Math.min(...N.map(q => Math.hypot(q[0] - x, q[1] - y))),
      [r, g, t, a] = k.f.slice(i * 4, i * 4 + 4);
    assert.ok(r === 1 && g === 1 && t >= 0 && t <= 1 && a >= 0 && a <= 1);
    // on the line it is trodden, at its edge it is not; the edge itself lies outside the gravel (soil and moss)
    if (d < 0.05) mitte = Math.max(mitte, t);
    if (d > 0.62) {
      aussen++;
      assert.ok(t < 0.05 && GBWEG.RAND.m(a) < 0.12, 'edge ' + t + ' ' + a);
    }
  }
  assert.ok(mitte > 0.9 && aussen > 20, mitte + ' ' + aussen);
  // ending at an edging it is full up to there
  const E = GBBAU.build('weg-frei', { belag: 'kies', rand: 'stein', f: S }).parts.find(p => p.m === 'weg_kies');
  assert.ok(E.f.every((v, i) => i % 4 !== 3 || v === 1));
});

test('the soft noise has no seam and is always the same', () => {
  const A = GBWEG.rauschbild(64),
    B = GBWEG.rauschbild(64);
  assert.deepEqual(A.px, B.px);
  // the step over the seam is no larger than the steps inside
  for (let c = 0; c < 4; c++) {
    let innen = 0,
      naht = 0;
    for (let j = 0; j < 64; j++) {
      for (let i = 0; i < 63; i++) innen = Math.max(innen, Math.abs(A.px[(j * 64 + i) * 4 + c] - A.px[(j * 64 + i + 1) * 4 + c]));
      naht = Math.max(naht, Math.abs(A.px[(j * 64 + 63) * 4 + c] - A.px[j * 64 * 4 + c]));
    }
    assert.ok(naht <= innen, `channel ${c}: ${naht} > ${innen}`);
  }
});

test('what grows at a way stands at its edges, is known to the plants’ builder and stays affordable', () => {
  Object.assign(GBGRUEN.ARTEN, GBWEGGRUEN.ARTEN);
  for (const [belag, rand] of [['kies', 'weich'], ['kies', 'stein'], ['mulch', 'weich'], ['platten', 'weich'], ['tritt', 'weich']]) {
    const f = Object.assign({}, S, belag === 'tritt' ? { b: 0.5 } : {}),
      T = GBBAU.build('weg-frei', { belag, rand, f }).parts.filter(p => p.t === 'gruen');
    assert.equal(T.length, 1, belag + ' one part');
    assert.ok(T[0].liste.length > 25 && T[0].liste.every(e => GBGRUEN.ARTEN[e.art]), belag + ' ' + T[0].liste.length);
    assert.deepEqual(T[0].liste, GBBAU.build('weg-frei', { belag, rand, f }).parts.find(p => p.t === 'gruen').liste, 'the same every time');
    if (belag !== 'platten' && belag !== 'tritt') {
      // (round its two ends green comes close, as everywhere where a way runs out)
      const L = GBFORM.kurve(S.p, false, 0.1).slice(6, -6);
      // (fallen leaves do not grow, they lie where the wind left them)
      for (const e of T[0].liste.filter(e => !/^weg_laub/.test(e.art)))
        assert.ok(Math.min(...L.map(q => Math.hypot(q[0] - e.x, q[1] - e.y))) > 0.22, belag + ': nothing where feet go');
    }
    for (const tag of [20, 120, 175, 250]) {
      const n = GBGRUEN.netz(T[0].liste, { tag, fein: T[0].fein });
      assert.ok(n.n < 26000 && n.pos.every(Number.isFinite), `${belag} day ${tag}: ${n.n}`);
    }
  }
});

test('stepping stones are broken slabs: straight sides, no two alike, apart from each other', () => {
  const T = GBWEG.tritte(null, GBFORM.kurve(S.p, false, 0.2), { b: 0.5 }),
    A = T.map(q => GBFORM.inhalt(q.P));
  assert.ok(Math.min(...A) > 0.07 && Math.max(...A) < 0.32 && Math.max(...A) > 1.5 * Math.min(...A), A.map(v => v.toFixed(2)).join());
  T.forEach((q, i) => {
    assert.ok(q.P.length >= 4 && q.P.length <= 11, 'corners ' + q.P.length);
    if (i) for (const p of q.P) assert.ok(GBFORM.abstand(T[i - 1].P, p[0], p[1]) < -0.02, 'a gap between ' + (i - 1) + ' and ' + i);
  });
});

test('before a door: straight up to it, a broad step, nothing grows on it', () => {
  const d = { id: 'd', p: [6, 0], v: [-1, 0] };
  // near the door or near the last step before it an end is taken hold of, further off not
  assert.equal(Z.tuer([5.5, 0.3], [d], 0.5).tuer, d);
  assert.equal(Z.tuer([5.2, 0.2], [d], 0.5).tuer, d);
  assert.equal(Z.tuer([3.8, 0], [d], 0.5), null);
  const p = Z.zurTuer([[-4, 2], [0, 1.4], [3, 0.9], [4.9, 0.5], [5.6, 0.3]], 1, d);
  assert.deepEqual(p[p.length - 1], [5.95, 0]);
  assert.deepEqual(p[p.length - 2], [4.75, 0]);
  assert.deepEqual(p[0], [-4, 2]);
  assert.ok(p.length === 5 && p[2][0] === 3, JSON.stringify(p));
  // … also at the beginning
  assert.deepEqual(Z.zurTuer([[5.6, 0.3], [3, 0.9], [-4, 2]], 0, d)[0], [5.95, 0]);
  // the wall's face, coming from outside
  assert.deepEqual(Z.vorWand([0, 1], [5, 1], [[4, 0], [8, 0], [8, 4], [4, 4]]), [4, 1]);
  for (const belag of ['kies', 'platten', 'tritt']) {
    const f = { p: [[-3, 0], [0, 0.4], [3, 0]], b: 1 },
      A = GBBAU.build('weg-frei', { belag, f }),
      B = GBBAU.build('weg-frei', { belag, f, tuer: 'ende' });
    assert.equal(B.o.tuer, 'ende');
    assert.ok(B.list.some(l => /Antrittsplatte/.test(JSON.stringify(l))) && !A.list.some(l => /Antrittsplatte/.test(JSON.stringify(l))), belag);
    assert.ok(GBLISTE.summe(B).alles > GBLISTE.summe(A).alles, belag + ' has its price');
    for (const e of B.parts.find(q => q.t === 'gruen').liste) assert.ok(!(e.x > 2.6 && e.x < 2.95 && Math.abs(e.y) < 0.5), belag + ': free');
  }
  // boards and a mown path have none
  assert.ok(!GBBAU.build('weg-frei', { belag: 'bohlen', f: S, tuer: 'ende' }).list.some(l => /Antrittsplatte/.test(JSON.stringify(l))));
});

test('while a point is dragged a way is built light: no plants, no loose stones, but the same way and the same list', () => {
  for (const belag of ['kies', 'platten', 'tritt']) {
    const f = Object.assign({}, S, belag === 'tritt' ? { b: 0.5 } : {}),
      A = GBBAU.build('weg-frei', { belag, f });
    GBWEG.leicht = 7;
    const B = GBBAU.build('weg-frei', { belag, f });
    GBWEG.leicht = 0;
    assert.ok(A.parts.some(p => p.t === 'gruen' && p.liste.length > 20) && !B.parts.some(p => p.t === 'gruen' && p.liste.length), belag);
    assert.ok(!B.parts.some(p => p.m === 'weg_lose'), belag + ' nothing loose');
    assert.deepEqual(B.foot.form, A.foot.form);
    assert.deepEqual(B.facts, A.facts);
    assert.equal(GBLISTE.summe(B).alles, GBLISTE.summe(A).alles);
  }
});

test('the start is today: a way over the slab runs through the garage, never through a pavilion that is only an idea', () => {
  const site = {
      buildings: [
        { key: 'pavillon', name: 'Pavillon', g: 'm', foot: [[-3, -3], [7, -3], [7, 7], [-3, 7]], platte: [[0, 0], [4, 0], [4, 4], [0, 4]] },
        { key: 'holzhaus', name: 'Holzhaus', g: 'n', foot: [[10, 0], [14, 0], [14, 4], [10, 4]] },
      ],
      trees: [],
    },
    inP = (q, P) => GBFORM.drin(P, q[0], q[1]),
    worte = p => {
      const r = GBFORM.legen(p, { b: 1, az: 90 }),
        it = { id: 1, typ: 'weg-frei', x: r.x, y: r.y, az: r.az, o: Object.assign({ belag: 'kies' }, r.o) },
        out = [];
      it.B = GBBAU.build('weg-frei', it.o);
      GBWEG.rat((...a) => out.push(a), it, { P: [], site, inP });
      return out.filter(a => a[2] === 'weg-haus').map(a => a[3]);
    };
  // beside the slab, inside the outline the pavilion would have: nothing to say
  assert.deepEqual(worte([[-2, 6], [2, 5.6], [6, 6]]), []);
  assert.deepEqual(worte([[-2, 2], [2, 2.2], [6, 2]]), ['Kiesweg läuft durch die Garage.']);
  assert.deepEqual(worte([[8, 2], [12, 2.2], [16, 2]]), ['Kiesweg läuft durch das Holzhaus.']);
});

test('a path mown through a meadow has uncut tufts at both sides, none where one walks', () => {
  const T = GBBAU.build('weg-frei', { belag: 'gras', f: S }).parts.filter(p => p.t === 'gruen'),
    L = GBFORM.kurve(S.p, false, 0.1).slice(6, -6);
  assert.ok(T.length === 1 && T[0].liste.length > 40 && T[0].liste.some(e => e.art === 'weg_gras_hoch'));
  // (leaves do not grow there, they lie where the wind left them)
  for (const e of T[0].liste.filter(e => !/^weg_laub/.test(e.art)))
    assert.ok(Math.min(...L.map(q => Math.hypot(q[0] - e.x, q[1] - e.y))) > 0.22);
});

test('where one walks on a mown path the sod is worn in patches, never a line', () => {
  const p = [[-8, -1], [-3, 0.6], [2, -0.5], [8, 0.8]],
    E = GBBAU.build('weg-frei', { belag: 'gras', f: { p, b: 1.2 } }).parts.filter(q => q.m === 'weg_erde'),
    L = GBFORM.kurve(p, false, 0.1),
    nah = (q, r) => E.some(e => e.pos.some((x, i) => i % 3 === 0 && Math.hypot(x - q[0], e.pos[i + 1] - q[1]) < r));
  assert.ok(E.length >= 3, `${E.length} patches`);
  // how much of the way's middle lies on one of them
  const auf = L.filter(q => nah(q, 0.16)).length / L.length;
  assert.ok(auf > 0.25 && auf < 0.85, `${(auf * 100).toFixed(0)} %`);
  for (const e of E)
    for (let i = 0; i < e.pos.length; i += 3)
      assert.ok(Math.min(...L.map(q => Math.hypot(q[0] - e.pos[i], q[1] - e.pos[i + 1]))) < 0.55, 'near the middle');
});

test('leaves lie on the ways from October to April, in summer none; at New Year the same places go on', () => {
  Object.assign(GBGRUEN.ARTEN, GBWEGGRUEN.ARTEN);
  for (const belag of ['kies', 'mulch', 'platten', 'tritt', 'gras']) {
    const Q = GBBAU.build('weg-frei', { belag, f: S }).parts.filter(p => p.t === 'gruen').flatMap(p => p.liste),
      neu = Q.filter(e => e.art === 'weg_laub'),
      alt = Q.filter(e => e.art === 'weg_laub_alt'),
      da = tag => GBGRUEN.netz([...neu, ...alt], { tag, fein: 0.6 }).idx.length / 48; // (a place is 16 triangles)
    assert.ok(neu.length > 6 && alt.length > 2, `${belag}: ${neu.length}, ${alt.length}`);
    for (const e of alt) assert.ok(neu.some(q => q.x === e.x && q.y === e.y && q.k === e.k), belag + ': same places');
    assert.deepEqual([da(150), da(200), da(255)], [0, 0, 0], belag + ' in summer');
    assert.equal(da(330), neu.length, belag + ' in November');
    assert.equal(da(30), alt.length, belag + ' in January');
  }
});
