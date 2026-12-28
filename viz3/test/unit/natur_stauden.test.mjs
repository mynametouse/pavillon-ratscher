// natur-stauden: the small models of the beds' plants (gbau/gb_staude_*.js), without a browser. Every kind stands in its size, with a sensible number of
// triangles, its flowers open in its season, its corners inside the pictures it was given; all pictures fit on the sheet; the cards of the distance show
// the same plant; cut stalks for bunches; the worker's order. Run: node --test viz3/test/unit/natur_stauden.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GBSTAUDEKIT as K } from '../../src/gbau/gb_staude_kit.js';
import { GBSTAUDEBAU as SB } from '../../src/gbau/gb_staude_bau.js';
import { GBSTAUDEKARTE as SK } from '../../src/gbau/gb_staude_karte.js';
import { GBSTAUDEWERK as W } from '../../src/gbau/gb_staude_werk.js';
import { GBSTAUDEPLATZ, SCHAERFE } from '../../src/gbau/gb_staude_platz.js';
import { GBGRUEN } from '../../src/gbau/gb_gruen.js';
import { GBPFLANZUNG } from '../../src/gbau/gb_pflanzung.js';
import { BWARTEN } from '../../src/bewuchs/bw_arten.js';

const EIGEN = Object.keys(SB.ARTEN).filter(a => !SB.ARTEN[a].gruen);
const bluehtag = a => {
  const Z = GBGRUEN.ARTEN[a] && GBGRUEN.ARTEN[a].zeit;
  return Z && Z.bl && Z.bl[0] ? Math.round((Z.bl[0][0] + Z.bl[0][1]) / 2) : null;
};

test('every kind of the free beds and every perennial of the older beds has a model', () => {
  for (const S of Object.values(GBPFLANZUNG.STILE)) for (const r of ['struktur', 'hoch', 'mitte', 'vorn', 'saum', 'streu']) for (const a of S[r]) assert.ok(SB.kennt(a), a);
  for (const a of ['lavendel', 'katzenminze', 'sonnenhut_rot', 'sonnenhut_gelb', 'fetthenne', 'aster', 'frauenmantel', 'beetrose', 'bodendeckerrose', 'pfingstrose', 'chinaschilf', 'reitgras', 'lampenputzergras', 'blauschwingel', 'tulpe', 'narzisse']) {
    assert.ok(BWARTEN.beet[a], a + ' in the table of the beds');
    assert.ok(SB.kennt(a), a);
  }
  assert.equal(SB.kennt('gibtesnicht'), null);
});

test('the commonest ones have a kit of their own', () => {
  for (const a of ['lavendel', 'katzenminze', 'sonnenhut_rot', 'sonnenhut_gelb', 'fetthenne', 'aster', 'frauenmantel', 'rose', 'storchschnabel', 'chinaschilf', 'reitgras', 'rittersporn', 'margerite', 'salbei', 'thymian'])
    assert.ok(EIGEN.includes(a), a);
});

test('in bloom: its size, its triangles near and farther, its flowers', () => {
  for (const a of EIGEN) {
    const A = SB.ARTEN[a],
      tag = bluehtag(a) || 190;
    for (const v of [0, 1, 2]) {
      const M = SB.modell(a, v, { tag }, 1),
        G = SB.modell(a, v, { tag }, 0.45);
      assert.ok(M && G, `${a} ${v}: nothing on day ${tag}`);
      assert.ok(M.tris >= 60 && M.tris <= 1950, `${a} ${v}: ${M.tris} triangles near`);
      assert.ok((M.tris < 250 || G.tris < M.tris * 0.75) && G.tris <= 1000, `${a} ${v}: ${G.tris} farther, ${M.tris} near`);
      assert.ok(M.hoch > A.hoch * 0.6 && M.hoch < A.hoch * 1.7 + 0.08, `${a} ${v}: ${M.hoch.toFixed(2)} m tall, ${A.hoch} expected`);
      assert.ok(M.breit <= A.rahmen[0] * 1.03 && M.hoch <= A.rahmen[1] * 1.03, `${a} ${v}: larger than its card (node tools/garten/stauden_rahmen.mjs)`);
      assert.ok(M.blueten.length <= 110, `${a}: ${M.blueten.length} flowers for the insects`);
      for (const b of M.blueten) assert.ok([b.x, b.y, b.z, ...b.n, b.r].every(Number.isFinite) && b.r > 0.002 && b.r < 0.06 && b.y > 0 && Math.abs(Math.hypot(...b.n) - 1) < 1e-6, a + ': a flower ' + JSON.stringify(b));
    }
  }
});

test('no corner is lost: numbers, pictures, shade, faces', () => {
  for (const a of EIGEN) {
    const M = SB.modell(a, 1, { tag: bluehtag(a) || 190 }, 1);
    assert.equal(M.pos.length, M.n * 3);
    assert.equal(M.zus.length, M.n * 4);
    for (const k of ['pos', 'nor', 'uv', 'far', 'zus']) for (const x of M[k]) if (!Number.isFinite(x)) assert.fail(`${a}: ${k} holds ${x}`);
    for (const i of M.idx) if (i >= M.n) assert.fail(a + ': an index beyond its corners');
    for (const x of M.uv) if (x < 0 || x > 1) assert.fail(a + ': off the sheet');
    for (let i = 0; i < M.n; i++) {
      if (!(M.far[i * 4 + 3] > 0 && M.far[i * 4 + 3] <= 1)) assert.fail(a + ': shade ' + M.far[i * 4 + 3]);
      if (M.pos[i * 3 + 1] < -0.09) assert.fail(`${a}: a corner ${M.pos[i * 3 + 1].toFixed(3)} m under the ground`);
    }
    // the upper side of a leaf is its front: a face looks where its corners' normals look (bands turn by themselves)
    let falsch = 0,
      n = 0;
    for (let t = 0; t < M.idx.length; t += 3) {
      const [i, j, k] = [M.idx[t], M.idx[t + 1], M.idx[t + 2]];
      if (M.zus[i * 4 + 1] !== 0) continue;
      const p = q => [M.pos[q * 3], M.pos[q * 3 + 1], M.pos[q * 3 + 2]],
        [A, B, C] = [p(i), p(j), p(k)],
        u = [0, 1, 2].map(m => B[m] - A[m]),
        v = [0, 1, 2].map(m => C[m] - A[m]),
        f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
        l = Math.hypot(...f);
      if (l < 1e-9) continue;
      const m = [0, 1, 2].map(x => M.nor[i * 3 + x] + M.nor[j * 3 + x] + M.nor[k * 3 + x]);
      n++;
      if (f[0] * m[0] + f[1] * m[1] + f[2] * m[2] < 0) falsch++;
    }
    assert.ok(n === 0 || falsch / n < 0.02, `${a}: ${falsch} of ${n} faces look the wrong way`);
  }
});

test('the white sisters: the plant of their kind on the same day, their flowers white', () => {
  for (const [a, von] of [['rose_weiss', 'rose'], ['salbei_weiss', 'salbei'], ['phlox_weiss', 'phlox'], ['zierlauch_weiss', 'zierlauch'], ['schafgarbe_weiss', 'schafgarbe'], ['aster_weiss', 'aster'], ['rittersporn_weiss', 'rittersporn']]) {
    assert.deepEqual(SB.zustand(a, 1, 180), SB.zustand(von, 1, 180), a);
    assert.equal(GBGRUEN.ARTEN[a].farben[0], SB.ARTEN[a].farben[0], a + ': the colour the planner shows');
    const M = SB.modell(a, 1, { stufe: 'bluete' }, 1),
      N = SB.modell(von, 1, { stufe: 'bluete' }, 1);
    assert.ok(M.tris > 100 && M.tris < 1950 && M.blueten.length, a);
    // what differs from the kind: another picture of its flowers, or another tint on the same neutral one
    assert.ok(M.zellen.some(z => /_w$/.test(z)) || !N.zellen.some(z => /_w$/.test(z)), a);
  }
});

test('the same plant is always the same, its variants differ', () => {
  const a = SB.modell('rose', 0, { tag: 180 }, 1),
    b = SB.modell('rose', 0, { tag: 180 }, 1),
    c = SB.modell('rose', 1, { tag: 180 }, 1);
  assert.deepEqual([...a.pos.slice(0, 300)], [...b.pos.slice(0, 300)]);
  assert.notDeepEqual([...a.pos.slice(0, 300)], [...c.pos.slice(0, 300)]);
});

test('the year: nothing in January where nothing stands, buds before flowers, seed heads after them', () => {
  assert.equal(SB.modell('rittersporn', 1, { tag: 15 }, 1), null);
  assert.equal(SB.modell('katzenminze', 1, { tag: 20 }, 1), null);
  for (const a of ['lavendel', 'chinaschilf', 'fetthenne', 'sonnenhut_rot']) assert.ok(SB.modell(a, 1, { tag: 15 }, 1), a + ' stands through the winter');
  for (const a of ['lavendel', 'sonnenhut_rot', 'aster', 'rose', 'salbei']) {
    const Z = GBGRUEN.ARTEN[a].zeit.bl[0],
      s = d => SB.zustand(a, 1, d);
    assert.ok(s(Z[0] - 8).kn > 0.3 && s(Z[0] - 8).bl < 0.2, a + ': buds a week before');
    assert.ok(s(Math.round((Z[0] + Z[1]) / 2)).bl > 0.4, a + ': open in the middle of its time');
    const x = s(Z[1] - 2);
    assert.ok(x.vb > 0.05, a + ': faded ones at the end');
    for (const d of [Z[0] - 8, Z[0] + 5, Z[1] - 2]) assert.ok(s(d).bl + s(d).kn + s(d).vb + s(d).sa <= 1.0001, a);
  }
  // small in spring, full grown in summer
  const h = d => SB.modell('fetthenne', 1, { tag: d }, 1).hoch;
  assert.ok(h(105) < h(200) * 0.6, `${h(105)} ${h(200)}`);
});

test('all pictures fit on the sheet, side by side', () => {
  const N = new Set(['gruen', ...EIGEN.flatMap(a => ['knospe', 'bluete', 'samen'].flatMap(stufe => SB.modell(a, 1, { stufe }, 1).zellen))]),
    L = [...N].map(n => K.ATLAS.zelle(n));
  assert.ok(K.ATLAS.voll <= 1, 'sheet full to ' + K.ATLAS.voll.toFixed(2));
  for (const c of L) assert.ok(c.x >= 8 && c.y >= 8 && c.x + c.w + 8 <= K.ATLAS.n && c.y + c.h + 8 <= K.ATLAS.m && c.x % 8 === 0 && c.y % 8 === 0, c.name);
  for (let i = 0; i < L.length; i++)
    for (let j = i + 1; j < L.length; j++) {
      const [a, b] = [L[i], L[j]];
      assert.ok(a.x + a.w + 16 <= b.x || b.x + b.w + 16 <= a.x || a.y + a.h + 16 <= b.y || b.y + b.h + 16 <= a.y, a.name + ' over ' + b.name);
    }
});

test('a painted leaf: covered in its middle, clear round it, coloured beyond its edge', () => {
  for (const n of ['lav_zweig', 'rud_strahl', 'stiel']) {
    K.ATLAS.male(n);
    const c = K.ATLAS.zelle(n),
      q = (x, y) => {
        const i = ((c.y + y) * K.ATLAS.n + c.x + x) * 4;
        return [...K.ATLAS.px.slice(i, i + 4)];
      };
    let voll = 0;
    for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) if (q(x, y)[3] > 200) voll++;
    const teil = voll / (c.w * c.h);
    assert.ok(teil > 0.12 && teil < 0.97, `${n}: ${teil.toFixed(2)} covered`);
    const e = q(-4, -4);
    assert.ok(e[3] === 0 && e[0] + e[1] + e[2] > 60, n + ': no dark fringe ' + e);
  }
});

test('the card of the distance shows the plant: upright from its foot, cover, normals', () => {
  const M = SB.modell('sonnenhut_rot', 1, { stufe: 'bluete' }, 1);
  M.zellen.forEach(z => K.ATLAS.male(z));
  const [mx, my] = SB.ARTEN.sonnenhut_rot.rahmen,
    b = SK.bild(M, { w: 80, h: 160, mx, my }),
    reihe = y => {
      let n = 0;
      for (let x = 0; x < 80; x++) if (b.px[(y * 80 + x) * 4 + 3] > 100) n++;
      return n;
    };
  assert.equal(b.px.length, 80 * 160 * 4);
  assert.equal(b.nx.length, 40 * 80 * 4);
  assert.ok(reihe(3) > 0, 'it stands on the ground');
  let oben = 159;
  while (oben && !reihe(oben)) oben--;
  assert.ok((oben / 160) * my > M.hoch * 0.9, 'up to its flowers');
  const o = SK.bild(M, { w: 64, h: 64, mx, my, oben: true });
  let deck = 0;
  for (let i = 3; i < o.px.length; i += 4) deck += o.px[i] > 100 ? 1 : 0;
  assert.ok(deck > 64 * 64 * 0.08, 'seen from above too');
});

test('a stalk thinner than a pixel stays on the card when asked for: no flower floats over the bed', () => {
  const M = SB.modell('chinaschilf', 1, { art: 'chinaschilf', tag: 260 }, 1),
    [mx, my] = SB.ARTEN[SB.kennt('chinaschilf')].rahmen,
    G = { w: 208, h: 208, mx, my };
  for (const z of M.zellen) K.ATLAS.male(z);
  // between the leaves and the panicles stand the culms alone: how many rows of the picture they cross without a gap
  const reihen = b => {
    let n = 0;
    for (let y = 100; y < 140; y++) for (let x = 0, da = false; x < G.w && !da; x++) if (b.px[(y * G.w + x) * 4 + 3] > 127) (da = true), n++;
    return n;
  };
  const ohne = SK.bild(M, G),
    mit = SK.bild(M, { ...G, halm: 0.6 }),
    voll = b => b.px.reduce((n, v, i) => n + (i % 4 === 3 && v > 127 && i / 4 / G.w > 100 && i / 4 / G.w < 140 ? 1 : 0), 0);
  assert.equal(reihen(mit), 40);
  assert.ok(voll(mit) > voll(ohne) * 1.5, voll(ohne) + ' → ' + voll(mit));
  assert.deepEqual(SK.bild(M, { ...G, halm: 0 }).px, ohne.px, 'not asked for: as before');
});

test('an order of the worker: three variants in two finenesses, their cards, every picture once', () => {
  W.vergiss();
  const r = W.mach({ nr: 3, art: 'beetrose', tag: 180, w: 96, h: 96, ob: 48, bunt: true });
  assert.equal(r.leer, false);
  assert.equal(r.modelle.length, 6);
  assert.equal(r.karten.length, 6);
  assert.ok(r.zellen.length >= 4 && r.zellen.every(z => z.px.length === z.w * z.h * 4 && z.nx.length === (z.w >> 1) * (z.h >> 1) * 4));
  assert.equal(W.mach({ nr: 4, art: 'beetrose', tag: 187, w: 96, h: 96, ob: 48 }).zellen.length, 0);
  assert.ok(W.last(r).length >= 6 * 6);
  assert.equal(W.mach({ nr: 5, art: 'rittersporn', tag: 15, w: 64, h: 96, ob: 48 }).leer, true);
  assert.equal(W.mach({ nur: ['mar_strahlen', 'korb_mitte'] }).zellen.length, 2);
});

test('cut stalks: as long as asked for, light, with their flower', () => {
  assert.ok(SB.STIELE.length >= 14);
  for (const a of SB.STIELE) {
    const M = SB.stiel(a, 5);
    assert.ok(M.tris >= 8 && M.tris <= 220, `${a}: ${M.tris}`);
    assert.ok(M.hoch > 0.2 && M.hoch < 0.95 && M.breit < 0.35, `${a}: ${M.hoch.toFixed(2)} × ${M.breit.toFixed(2)}`);
    const k = SB.stiel(a, 5, M.hoch * 0.7);
    assert.ok(k.hoch < M.hoch, a + ': shorter when asked');
  }
  assert.ok(SB.stiel('rose', 1).blueten.length === 1);
  assert.equal(SB.stiel('gibtesnicht', 1), null);
});

test('nothing is invisible: a kind built only by its own kit has one, every other name leads to a kind', () => {
  for (const [a, A] of Object.entries(GBGRUEN.ARTEN)) if (A.bau === 'eigen') assert.ok(SB.ARTEN[a] && !SB.ARTEN[a].gruen, a + ': no kit');
  for (const [a, b] of Object.entries(SB.ALIAS)) assert.ok(SB.ARTEN[b], `${a} → ${b}`);
  for (const a of EIGEN) assert.ok(GBGRUEN.ARTEN[a], a + ': no year');
  assert.equal(SB.kennt('gibt_es_nicht'), null);
});

test('who hangs up fruit to pick gets the plants without theirs; the seed heads of the others stay', () => {
  for (const [a, tag] of [['tomate', 240], ['kuerbis', 250], ['erdbeere', 170], ['bohne', 235], ['zucchini', 230], ['buschbohne', 225], ['erbse', 185]]) {
    const mit = SB.modell(a, 0, { tag }, 1),
      ohne = SB.modell(a, 0, { tag, ohne: true }, 1);
    assert.ok(ohne.tris < mit.tris - 20, `${a}: ${mit.tris} → ${ohne.tris}`);
  }
  assert.equal(SB.modell('sonnenhut_rot', 0, { tag: 300, ohne: true }, 1).tris, SB.modell('sonnenhut_rot', 0, { tag: 300 }, 1).tris);
});

test('foliage stands, it does not lie flat on the ground', () => {
  for (const a of EIGEN) {
    const M = SB.modell(a, 1, { stufe: 'blatt' }, 1);
    if (M) assert.ok(M.hoch >= SB.ARTEN[a].hoch * 0.2, `${a}: leaves ${M.hoch.toFixed(2)} m tall, the plant ${SB.ARTEN[a].hoch}`);
  }
});

const alle = P => [...new Set(P.flatMap(q => [q.s, q.o]))];
const frei = P => {
  for (let i = 0; i < P.length; i++) {
    const a = P[i];
    if (a.x < 8 || a.y < 8 || a.x + a.w > 2040 || a.y + a.h > 2040) return 'over the edge ' + JSON.stringify([a.x, a.y, a.w, a.h]);
    for (let j = 0; j < i; j++) {
      const b = P[j];
      if (a.x < b.x + b.w + 16 && b.x < a.x + a.w + 16 && a.y < b.y + b.h + 16 && b.y < a.y + a.h + 16) return `${i} on ${j}`;
    }
  }
  return '';
};

test('all kinds at once find room, the largest first or mixed; the first two dozen stay sharp', () => {
  const gross = EIGEN.map(a => SB.ARTEN[a]).sort((a, b) => b.rahmen[0] * b.rahmen[1] - a.rahmen[0] * a.rahmen[1]),
    // (84 kinds with the seven white sisters: a step of 37 visits each of them once)
    kreuz = EIGEN.map((_, i) => SB.ARTEN[EIGEN[(i * 37 + 7) % EIGEN.length]]);
  assert.equal(new Set(kreuz).size, EIGEN.length);
  for (const [n, Q] of Object.entries(SCHAERFE))
    for (const L of [gross, kreuz]) {
      const S = GBSTAUDEPLATZ(),
        P = [];
      L.forEach((A, i) => {
        const q = S.art(A.rahmen, A.bunt, Q);
        assert.ok(q, `${n}: kind ${i + 1} has no room, ${(S.anteil() * 100).toFixed(0)} % taken`);
        P.push(...alle(q));
        if (L === kreuz && i < 24) assert.ok(q[0].s.h >= 0.44 * Math.min(Q.h, Q.m * A.rahmen[1]) - 8 || q[0].s.w >= 0.44 * Q.b - 8, `${n}: kind ${i + 1} only ${q[0].s.w} × ${q[0].s.h}`);
      });
      assert.equal(frei(P), '');
    }
});

test('hours of planning: kinds come and go, none is ever left out, and all of the sheet comes back', () => {
  const S = GBSTAUDEPLATZ(),
    R = K.zufall(5),
    DA = [];
  for (let i = 0; i < 1500; i++) {
    while (DA.length > 22 || (DA.length && R() < 0.45)) DA.splice(Math.floor(R() * DA.length), 1)[0].forEach(p => assert.ok(S.gib(p)));
    const A = SB.ARTEN[EIGEN[Math.floor(R() * EIGEN.length)]],
      q = S.art(A.rahmen, A.bunt, SCHAERFE.modelle);
    assert.ok(q, `step ${i}: no room with ${DA.length} kinds, ${(S.anteil() * 100).toFixed(0)} % taken`);
    DA.push(alle(q));
    if (i % 100 === 0) assert.equal(frei(DA.flat()), '');
  }
  const p = DA[0][0];
  DA.flat().forEach(q => S.gib(q));
  assert.equal(S.gib(p), false, 'given back twice');
  assert.equal(S.anteil(), 0);
  assert.ok(S.platz(2032, 2032), 'one picture as large as the sheet');
});
