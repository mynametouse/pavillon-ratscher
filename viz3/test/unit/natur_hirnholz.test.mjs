// natur-hirnholz: what a trunk gives and what is made of it (gbau/gb_hirn*.js, gb_stamm.js, gb_mehr_hirnholz.js), without a browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBHIRNBILD as B } from '../../src/gbau/gb_hirn_bild.js';
import { GBHIRN } from '../../src/gbau/gb_hirn.js';
import { GBSTAMM } from '../../src/gbau/gb_stamm.js';
import { HIRNHOLZ } from '../../src/gbau/gb_mehr_hirnholz.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBWERK } from '../../src/gbau/gb_werk.js';
import { GBFORM } from '../../src/gbau/gb_form.js';

const TYPEN = HIRNHOLZ.TYPEN.map(id => GBKAT.typ(id)),
  // every choice once, every size once
  faelle = T => [
    {},
    ...T.wahl.flatMap(w => w.opt.map(e => ({ [w.k]: e.id }))),
    ...T.gr.map(g => ({ w: g[1], d: g[2], ...(g[3] ? { h: g[3] } : {}) })),
  ];

test('a trunk grows ring by ring: wide in youth, narrow later, the same trunk every time', () => {
  for (const id of B.IDS) {
    const { L } = B.jahre(id, 180);
    assert.ok(
      L.every((r, i) => !i || r > L[i - 1]),
      id
    );
    const jung = L[10] / 10,
      n = L.findIndex(r => r > 120),
      alt = (L[n + 10] - L[n]) / 10;
    assert.ok(jung > alt * 1.15, `${id}: ${jung} against ${alt}`);
    assert.ok(n > 25 && n < 110, `${id}: ${n} years on 12 cm`);
  }
});

test('the picture of a slice: bark outside, heartwood inside darker than sapwood, silver when weathered', () => {
  const hell = c => (c[0] + c[1] + c[2]) / 3,
    mittel = (M, r) => {
      let s = 0;
      for (let i = 0; i < 90; i++) {
        const a = (i / 90) * 6.283;
        s += hell(M(0.5 + (Math.cos(a) * r) / 360, 0.5 + (Math.sin(a) * r) / 360, 0.7)) / 90;
      }
      return s;
    };
  for (const id of ['eiche', 'laerche', 'nuss', 'robinie']) {
    const M = B.maler('stirn', id);
    const sp = 180 * (id === 'eiche' || id === 'robinie' ? 0.915 : 0.935) - B.ARTEN[id].sp / 2;
    assert.ok(mittel(M, 80) < mittel(M, sp) - 0.03, id + ' heart and sap');
    assert.ok(mittel(M, 178) < mittel(M, sp), id + ' bark');
  }
  const satt = c => Math.max(...c) - Math.min(...c);
  let neu = 0,
    alt = 0;
  for (let i = 0; i < 200; i++) {
    const u = 0.3 + 0.4 * B.h2(i, 1),
      v = 0.3 + 0.4 * B.h2(i, 2);
    neu += satt(B.maler('stirn', 'laerche')(u, v, 0.7).slice());
    alt += satt(B.maler('stirn', 'laerche', true)(u, v, 0.7).slice());
  }
  assert.ok(alt < neu * 0.6, 'grey');
  // the grain lengthwise repeats without a seam
  const L = B.maler('lang', 'buche');
  for (const v of [0.2, 0.5, 0.83]) {
    const a = L(0.99999, v, 0.8).slice(),
      b = L(0.00001, v, 0.8).slice();
    assert.ok(
      a.every((q, i) => Math.abs(q - b[i]) < 0.12),
      'seam at ' + v
    );
  }
});

test('every body is closed towards the outside: normals of length one, triangles the right way round', () => {
  for (const T of TYPEN)
    for (const p of GBBAU.build(T.id, {}).parts.filter(p => p.t === 'netz' && p.m.startsWith('hirn_'))) {
      assert.ok(p.uv.every(Number.isFinite) && p.pos.every(Number.isFinite) && p.c.length === p.pos.length, T.id);
      assert.ok(p.a && p.a[1] >= p.a[0] && p.a[4] > -0.3, T.id);
      let falsch = 0,
        n = 0;
      for (let i = 0; i < p.tri.length; i += 3) {
        const [a, b, c] = [0, 1, 2].map(k => p.tri[i + k] * 3),
          e = k => [p.pos[b + k] - p.pos[a + k], p.pos[c + k] - p.pos[a + k]],
          [x, y, z] = [e(0), e(1), e(2)],
          g = [y[0] * z[1] - z[0] * y[1], z[0] * x[1] - x[0] * z[1], x[0] * y[1] - y[0] * x[1]],
          l = Math.hypot(...g);
        assert.ok(Math.abs(Math.hypot(p.nor[a], p.nor[a + 1], p.nor[a + 2]) - 1) < 0.01, T.id + ' ' + p.bt);
        if (l < 1e-8) continue;
        n++;
        if ((g[0] * p.nor[a] + g[1] * p.nor[a + 1] + g[2] * p.nor[a + 2]) / l < 0) falsch++;
      }
      assert.ok(falsch <= n * 0.02, `${T.id} ${p.bt}: ${falsch} of ${n} triangles look inwards`);
    }
});

test('every thing in every choice: built, listed, priced, with its log and a plan that holds', () => {
  for (const T of TYPEN)
    for (const o of faelle(T)) {
      const G = GBBAU.build(T.id, o),
        tag = T.id + ' ' + JSON.stringify(o),
        S = GBLISTE.summe(G),
        I = G.extra;
      assert.ok(S.alles >= 10 && S.eigen <= S.alles, `${tag}: ${S.alles} € bought, ${S.eigen} € of one's own wood`);
      assert.ok(
        I.stamm.length && I.stamm.every(q => B.ARTEN[q.art] && q.d >= 10 && q.d <= 110 && q.l > 0.2 && q.was),
        tag
      );
      assert.ok(I.fm > 0 && I.fm < 4 && I.halt && I.rat.length > 40, tag + ' ' + I.fm);
      assert.deepEqual(GBWERK.pruefe(G, GBWERK.planVon(G)).slice(0, 3), [], tag);
    }
});

test('the kitchen: its modules stand in a row, round a corner, on a curve, each touching the next', () => {
  for (const [id, o] of [
    ['hirnkueche', {}],
    ['hirnkueche-ecke', {}],
    ['hirnkueche-bogen', {}],
    ['hirnkueche-bogen', { w: 5.5, d: 2 }],
  ]) {
    const T = GBKAT.typ(id),
      q = GBKAT.opts(id, o),
      { L, A } = HIRNHOLZ.reihe(T, q);
    assert.equal(L.length, A.length);
    assert.ok(A.includes('arbeit') && (A.includes('gas') || A.includes('holz')), id);
    // corners of the module's front and back inside the box
    for (const C of L)
      for (const [x, y, f] of [
        [-0.5, 0.33, C.vf || 1],
        [0.5, 0.33, C.vf || 1],
        [-0.5, -0.33, C.hf || 1],
        [0.5, -0.33, C.hf || 1],
      ]) {
        const lx = x * C.b * f,
          X = C.x + lx * Math.cos(C.w) - y * Math.sin(C.w),
          Y = C.y + lx * Math.sin(C.w) + y * Math.cos(C.w);
        assert.ok(Math.abs(X) < q.w / 2 + 0.1 && Math.abs(Y) < q.d / 2 + 0.1, `${id}: ${X}, ${Y}`);
      }
    if (id === 'hirnkueche-bogen')
      for (let i = 1; i < L.length; i++) {
        const e = (C, s) => [C.x + ((s * C.b) / 2) * Math.cos(C.w), C.y + ((s * C.b) / 2) * Math.sin(C.w)],
          a = e(L[i - 1], 1),
          b = e(L[i], -1);
        assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01, 'gap');
      }
  }
});

test('slices like a puzzle: none on another, none over the edge, little sand between them', () => {
  const P = GBFORM.rund(3.2, 2.6, 4, { wellig: true }),
    R = GBHIRN.puzzle(P, 5);
  let A = 0;
  R.forEach((q, i) => {
    A += Math.PI * q.r * q.r;
    assert.ok(GBFORM.abstand(P, q.x, q.y) > q.r * 0.97, 'inside');
    for (let j = 0; j < i; j++) assert.ok(Math.hypot(R[j].x - q.x, R[j].y - q.y) > (R[j].r + q.r) * 0.995, 'overlap');
  });
  const dicht = A / GBFORM.inhalt(P);
  assert.ok(dicht > 0.74 && dicht < 0.92, 'covered ' + dicht);
  assert.ok(R.some(q => q.r > 0.15) && R.some(q => q.r < 0.04), 'big and small');
});

test('what a trunk gives: never more than it is, more boards from a thicker one', () => {
  for (const Z of GBSTAMM.ZIELE)
    for (const art of B.IDS)
      for (const d of [16, 30, 45, 80])
        for (const l of [0.6, 3, 6]) {
          const p = GBSTAMM.schnitt({ art, d, l, ziel: Z.id }),
            tag = [Z.id, art, d, l].join(' ');
          assert.ok(
            p.gut >= 0 && p.gut + p.staub <= p.fm * 1.001 && p.brenn >= 0,
            tag + ' ' + JSON.stringify([p.fm, p.gut, p.staub])
          );
          assert.ok(!/undefined|NaN/.test(p.zeilen.join() + p.rat + GBSTAMM.svg(p)), tag);
          for (const q of p.stuecke) assert.ok(q.z0 >= -d / 2 && q.z1 <= d / 2 && q.breit <= d + 0.01, tag);
        }
  const a = GBSTAMM.schnitt({ d: 30, l: 4, ziel: 'bretter' }),
    b = GBSTAMM.schnitt({ d: 60, l: 4, ziel: 'bretter' });
  assert.ok(
    b.gut > a.gut * 3.5 && b.ausbeute > a.ausbeute && a.ausbeute > 45 && b.ausbeute < 85,
    [a.ausbeute, b.ausbeute].join()
  );
  // a metre of 40 cm: 0.126 m³
  assert.ok(Math.abs(GBSTAMM.fm(40, 1) - 0.126) < 0.001);
  assert.ok(GBSTAMM.trocken('eiche', 6) > 2 * GBSTAMM.trocken('laerche', 6));
});

test('kitchen modules set beside each other close up by themselves', async () => {
  const { GBMASSE } = await import('../../src/gbau/gb_masse.js');
  const mk = (id, x, y) => ({ id, typ: 'kuechenmodul', x, y, az: 90, o: {} }),
    a = mk(1, 0, 0),
    b = mk(2, 1, 0.12);
  for (const it of [a, b]) it.B = GBBAU.build(it.typ, it.o);
  const r = GBMASSE.raste(b, b.x, b.y, [a, b], null, {});
  assert.ok(Math.abs(r.x - 0.9) < 0.011 && Math.abs(r.y) < 0.011, JSON.stringify([r.x, r.y]));
});

test('the signpost: own words, up to six boards, only plain letters', () => {
  const o = { schilder: [{ t: ' Omas  <b>Bank</b> ', w: -30 }, { t: 'Süße Ecke', w: 400.4 }, { t: 'x', w: NaN }, null, { t: '', w: 1 }] },
    B = GBBAU.build('wegweiser', o),
    S = GBKAT.opts('wegweiser', o).schilder;
  assert.deepEqual(S, [{ t: 'Omas bBankb', w: 330 }, { t: 'Süße Ecke', w: 40 }, { t: '', w: 1 }]);
  const worte = B.parts.filter(p => p.m === 'hirn_wort_x_x').reduce((s, p) => s + p.tri.length / 3, 0);
  assert.equal(worte, 2 * 2 * 2, 'two words, each on both sides; an empty board stays empty');
  assert.ok(GBHIRN.WORTE.includes('Süße Ecke'));
  const u = GBHIRN.WORTE.map(t => GBHIRN.wort(t));
  for (const [i, a] of u.entries()) {
    assert.ok(a.u0 >= 0 && a.u1 <= 1 && a.v0 >= 0 && a.v1 <= 1);
    for (const b of u.slice(0, i)) assert.ok(a.v0 >= b.v1 || a.v1 <= b.v0 || a.u0 >= b.u1 || a.u1 <= b.u0, 'no word over another');
  }
  assert.equal(GBKAT.opts('wegweiser', { schilder: Array(9).fill({ t: 'A', w: 0 }) }).schilder.length, 6);
  assert.equal(GBBAU.build('wegweiser', {}).extra.stamm[1].was, 'vier Bretter mit Baumkante');
});
