// planer bau3d: the gate in the gap of a fence, a hedge, a wall (src/grund/bau/bau_linie_tor.js) – where one stands, what it is made of, how its leaf hangs open
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { BAULINIE as L } from '../../src/grund/bau/bau_linie.js';
import { BAULINIETOR } from '../../src/grund/bau/bau_linie_tor.js';

const eben = () => 0,
  G = [[-10, -8], [10, -8], [10, 8], [-10, 8]], // prettier-ignore
  VORN = [[-10, -8], [10, -8]], // prettier-ignore
  HECKE = [[-10, -7.6], [10, -7.6]], // prettier-ignore
  TOR = [2, -8, 1.2], // the place the visitor comes in by
  H = (bestand, mehr = {}) => ({ hoehe: eben, land: 'TH', fein: true, paket: { ort: {}, grenze: G, bestand, umgebung: {} }, ...mehr }), // prettier-ignore
  zaun = (art, mehr = {}) => ({ id: 'z', typ: 'zaun', art, linie: VORN, ...mehr }),
  hecke = (art, mehr = {}) => ({ id: 'h', typ: 'hecke', art, linie: HECKE, hoehe: 1.4, breite: 0.8, ...mehr }),
  zahl = N => N.zahl(),
  ecken = N =>
    [...N.teile].flatMap(([stoff, t]) =>
      Array.from({ length: t.pos.length / 3 }, (_, i) => [...t.pos.slice(i * 3, i * 3 + 3), stoff])
    ),
  // the gate alone: what is there with it and not without
  allein = (d, h) => L.tornetz(d, h);

test('a line without a gate is what it was, number for number', () => {
  const h = createHash('sha256'),
    hang = (x, y) => 0.15 * x + 0.06 * y,
    W = { id: 'w', typ: 'weg', linie: [[8, -6], [8, 6]], breite: 1.2 }, // prettier-ignore
    weit = [[-30, -30], [40, -30], [40, 30], [-30, 30]]; // prettier-ignore
  let n = 0;
  const dazu = N => {
    for (const [s, t] of N.teile) {
      h.update(s);
      for (const a of ['pos', 'nor', 'uv', 'col', 'idx']) h.update(Float64Array.from(t[a]));
    }
    n += N.zahl();
  };
  for (const [typ, K] of [
    ['hecke', L.HECKE],
    ['zaun', L.ZAUN],
    ['mauer', L.MAUER],
  ])
    // prettier-ignore
    for (const art of Object.keys(K))
      for (const fein of [true, false]) {
        const o = { hoehe: hang, land: 'TH', fein, fern: !fein },
          d = { id: 'd', typ, art, linie: [[0, 0], [20, 0]] }; // prettier-ignore
        dazu(L.netz({ ...d, linie: [[0, 0], [3.4, 0.2], [3.6, 2.8]] }, o)); // prettier-ignore
        // a way through it in the middle of the garden is a way, no gate
        dazu(L.netz(d, { ...o, paket: { ort: {}, grenze: weit, bestand: [d, W], umgebung: {} } }));
      }
  assert.equal(`${n} ${h.digest('hex').slice(0, 16)}`, '478893 5ae37561e9551460');
});

const ARTEN = [
  ...Object.keys(L.ZAUN).map(art => zaun(art)),
  ...['liguster', 'thuja', 'wild'].map(art => hecke(art)),
  hecke('hainbuche', {
    linie: [
      [-10.1, -7.6],
      [10, -7.6],
    ],
  }), // prettier-ignore (another seed: the other make)
  ...Object.keys(L.MAUER).map(art => ({ id: 'm', typ: 'mauer', art, linie: VORN })),
];
test('where the visitor comes in, a gate stands in the gap: two posts at its edges and a leaf that hangs open to the inside', () => {
  for (const d of ARTEN) {
    const name = `${d.typ} ${d.art}`,
      h = H([d], { oeffnungen: [TOR] }),
      T = L.tore(d, h),
      y0 = d.linie[0][1];
    assert.equal(T.length, 1, name);
    const [g] = T;
    assert.equal(g.art, 'tor', name);
    for (const [q, x] of [[g.p, 1.4], [g.q, 2.6]]) assert.ok(Math.abs(q[0] - x) < 0.16 && Math.abs(q[1] - y0) < 0.02, `${name}: post at ${q}`); // prettier-ignore
    assert.ok(g.licht >= 0.9 && g.licht < 1.2, `${name}: ${g.licht} m to walk through`);
    assert.equal(g.fluegel.length, 1, name);
    const [f] = g.fluegel,
      tief = f.bis[1] - f.von[1];
    assert.ok(f.w > 0.8 && tief > f.w * 0.97, `${name}: it stands open to the inside (${tief} of ${f.w})`);
    // what one sees of it
    const N = allein(d, h),
      E = ecken(N);
    assert.ok(zahl(N) > 40, name);
    for (const [q, wo] of [
      [g.p, 'a'],
      [g.q, 'b'],
    ]) {
      // prettier-ignore
      const P = E.filter(e => Math.hypot(e[0] - q[0], e[1] - q[1]) < 0.13);
      assert.ok(Math.max(...P.map(e => e[2])) > 0.85, `${name}: post ${wo} stands`);
      assert.ok(Math.min(...P.map(e => e[2])) < 0, `${name}: … in the ground`);
    }
    assert.ok(Math.min(...E.map(e => e[1])) > y0 - 0.2, `${name}: nothing of it on the neighbour's way`);
    const blatt = E.filter(e => e[1] > y0 + 0.25);
    assert.ok(blatt.length > 12, `${name}: a leaf`);
    assert.ok(Math.min(...blatt.map(e => e[2])) > 0.02, `${name}: it does not drag over the ground`);
    assert.ok(Math.max(...blatt.map(e => e[2])) > 0.75, `${name}: as high as a gate`);
    // it stands at the edge of the way, one walks past it
    const mitte = blatt.filter(e => Math.abs(e[0] - 2) < 0.3);
    assert.equal(mitte.length, 0, `${name}: the way itself is free`);
  }
});
test('it is made as the fence beside it, of stuff that is there already, and costs little', () => {
  for (const d of ARTEN) {
    const name = `${d.typ} ${d.art}`,
      h = H([d], { oeffnungen: [TOR] }),
      N = allein(d, h),
      ohne = L.netz(d, H([d])),
      neu = [...N.teile.keys()].filter(s => !ohne.teile.has(s));
    for (const s of N.teile.keys()) assert.ok(L.STOFFE[s], `${name}: ${s}`);
    if (d.typ === 'zaun') assert.ok(neu.length <= (d.art === 'weide' ? 1 : 0), `${name}: new stuff ${neu}`);
    else assert.ok(N.teile.size <= 2, `${name}: ${[...N.teile.keys()]}`);
    assert.ok(zahl(N) <= (d.art === 'flecht' ? 4600 : 1800), `${name}: ${zahl(N)} triangles`);
    // the whole thing is the line with its gap and the gate
    const ganz = L.netz(d, h);
    assert.ok(zahl(ganz) > zahl(N), name);
  }
});
test('the outside of a gate is outside', () => {
  for (const d of ARTEN)
    for (const linie of [d.linie, [...d.linie].reverse()]) {
      const N = allein({ ...d, linie }, H([{ ...d, linie }], { oeffnungen: [TOR] }));
      let falsch = 0;
      for (const t of N.teile.values())
        for (let i = 0; i < t.idx.length; i += 3) {
          const [a, b, c] = [0, 1, 2].map(j => t.pos.slice(t.idx[i + j] * 3, t.idx[i + j] * 3 + 3)),
            n = [0, 1, 2].map(x => [0, 1, 2].reduce((s, j) => s + t.nor[t.idx[i + j] * 3 + x], 0)),
            u = b.map((v, x) => v - a[x]),
            v = c.map((q, x) => q - a[x]);
          if ((u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] < -1e-9) falsch++; // prettier-ignore
        }
      assert.ok(falsch <= zahl(N) * 0.02, `${d.typ} ${d.art}: ${falsch} of ${zahl(N)}`);
    }
});
test('a hedge reaches up to the posts, and a way through it is as wide as it was', () => {
  const d = hecke('liguster'),
    W = { id: 'w', typ: 'weg', linie: [[2, -9], [2, 0]], breite: 1 }, // prettier-ignore
    h = H([d, W], { oeffnungen: [TOR] }),
    [g] = L.tore(d, h),
    S = L.stuecke(d, h);
  assert.equal(S.length, 2);
  const [a, b] = [S[0][S[0].length - 1][0], S[1][0][0]];
  assert.ok(g.p[0] - a > 0 && g.p[0] - a < 0.1 && b - g.q[0] > 0 && b - g.q[0] < 0.1, `hedge ${a}–${b}, posts ${g.p[0]}–${g.q[0]}`); // prettier-ignore
  assert.ok(g.licht >= 1 && g.licht <= 1.3, `${g.licht}`);
  assert.equal(g.fluegel.length, 1);
});
test('at a drive stands a wide one with two leaves, both open', () => {
  for (const d of [zaun('metall'), zaun('latten'), zaun('stabmatte'), zaun('draht'), hecke('thuja')]) {
    const fahrt = { linie: [[-4, -3], [-4, -9]], breite: 2.9, weiter: 0, art: 'zufahrt' }, // prettier-ignore
      h = H([d], { oeffnungen: [TOR], wege: [fahrt] }),
      T = L.tore(d, h).sort((a, b) => a.p[0] - b.p[0]);
    assert.deepEqual(T.map(g => g.art), ['zufahrt', 'tor'], d.art); // prettier-ignore
    const [g] = T;
    assert.ok(g.licht > 2.7 && g.fluegel.length === 2, `${d.art}: ${g.licht}`);
    const X = g.fluegel.map(f => [f.von[0], f.bis[0]]).flat();
    assert.ok(
      Math.max(X[0], X[1]) < -4 - 1.25 && Math.min(X[2], X[3]) > -4 + 1.25,
      `${d.art}: a car gets through: ${X}`
    );
    for (const f of g.fluegel) assert.ok(f.bis[1] > d.linie[0][1] + 1.2, d.art);
  }
  // the garage stands so near that a leaf has no room before it: open, as it was
  const nah = { id: 'g', typ: 'haus', art: 'garage', grundriss: [[-6, -7.2], [-2, -7.2], [-2, -1], [-6, -1]] }, // prettier-ignore
    d = zaun('latten'),
    h = H([d, nah], { wege: [{ linie: [[-4, -7.2], [-4, -9]], breite: 2.9, weiter: 0, art: 'zufahrt' }] }); // prettier-ignore
  assert.equal(L.tore(d, h).length, 0);
  assert.equal(L.stuecke(d, h).length, 2);
});
test('the leaf keeps clear of a trunk, a bed, a house, a pond: it hangs on the other post, or opens less far', () => {
  const d = zaun('latten'),
    links = f => f.von[0] < 2,
    mit = (...B) => L.tore(d, H([d, ...B], { oeffnungen: [TOR] }))[0],
    frei = mit().fluegel[0],
    // right where the leaf stands when nothing is in its way
    X = frei.bis[0],
    baum = { id: 'b', typ: 'baum', x: X, y: -7.1, krone: 5, hoehe: 7 },
    daneben = { ...baum, x: X - 0.7 }, // (room enough, but there is more on the other side)
    beet = { id: 'f', typ: 'flaeche', art: 'beet', umriss: [[X - 0.4, -7.9], [X + 0.25, -7.9], [X + 0.25, -5], [X - 0.4, -5]] }, // prettier-ignore
    haus = { id: 'l', typ: 'haus', grundriss: [[X - 2, -7.5], [X + 0.2, -7.5], [X + 0.2, -5], [X - 2, -5]] }, // prettier-ignore
    teich = { id: 't', typ: 'wasser', art: 'teich', umriss: [[X - 2, -7.5], [X + 0.2, -7.5], [X + 0.2, -5], [X - 2, -5]] }; // prettier-ignore
  for (const [was, q] of [
    ['trunk', baum],
    ['trunk beside it', daneben],
    ['bed', beet],
    ['house', haus],
    ['pond', teich],
  ])
    // prettier-ignore
    assert.notEqual(links(mit(q).fluegel[0]), links(frei), `${was}: it changes its side`);
  // trunks on both sides, a little further in: there is still a gate, open less far, and both trunks are free
  const B = [X, 4 - X].map((x, i) => ({ id: 'b' + i, typ: 'baum', x, y: -7.05, krone: 4, hoehe: 6 })),
    g = mit(...B);
  if (g)
    for (const b of B)
      for (let t = 0; t <= 1; t += 0.1) {
        const f = g.fluegel[0];
        assert.ok(
          Math.hypot(f.von[0] + (f.bis[0] - f.von[0]) * t - b.x, f.von[1] + (f.bis[1] - f.von[1]) * t - b.y) > 0.15
        );
      }
});
test('it opens inside the garden, whichever way the line was drawn and on whichever side', () => {
  for (const [linie, tor, innen] of [
    [VORN, TOR, [0, 1]],
    [[...VORN].reverse(), TOR, [0, 1]],
    [
      [
        [10, -8],
        [10, 8],
      ],
      [10, 1, 1.2],
      [-1, 0],
    ],
    [
      [
        [10, 8],
        [10, -8],
      ],
      [10, 1, 1.2],
      [-1, 0],
    ],
    [
      [
        [-10, 8],
        [10, 8],
      ],
      [-3, 8, 1.2],
      [0, -1],
    ],
  ]) {
    // prettier-ignore
    const d = zaun('metall', { linie }),
      [g] = L.tore(d, H([d], { oeffnungen: [tor] })),
      f = g.fluegel[0];
    assert.ok((f.bis[0] - f.von[0]) * innen[0] + (f.bis[1] - f.von[1]) * innen[1] > 0.8, JSON.stringify(linie));
  }
});
test('on a slope its leaf clears the ground it swings over, and its posts stand in it', () => {
  for (const hoehe of [
    (x, y) => 0.14 * (y + 8),
    (x, y) => -0.14 * (y + 8),
    x => 0.12 * x,
    (x, y) => 0.1 * x + 0.1 * y,
  ]) {
    const d = zaun('latten'),
      h = H([d], { oeffnungen: [TOR], hoehe }),
      [g] = L.tore(d, h);
    assert.ok(g, 'a gate');
    for (const e of ecken(allein(d, h)))
      if (e[1] > -7.6) assert.ok(e[2] - hoehe(e[0], e[1]) > 0.02, `${e.slice(0, 3)}`);
    for (const q of [g.p, g.q]) {
      const P = ecken(allein(d, h)).filter(e => Math.hypot(e[0] - q[0], e[1] - q[1]) < 0.15 && e[1] < -7.95);
      assert.ok(Math.min(...P.map(e => e[2] - hoehe(e[0], e[1]))) < -0.02, 'in the ground');
    }
  }
});
test('no gate: a way through a hedge inside the garden, a public way over its corner, a brook, a low edging, the lines of the neighbours', () => {
  const W = { id: 'w', typ: 'weg', linie: [[0, -3], [0, 3]], breite: 1 }, // prettier-ignore
    quer = hecke('liguster', { linie: [[-8, 0], [8, 0]] }), // prettier-ignore
    raus = { id: 'w', typ: 'weg', linie: [[0, -12], [0, 3]], breite: 1 }, // prettier-ignore
    d = hecke('liguster');
  assert.equal(L.tore(quer, H([quer, W])).length, 0);
  assert.equal(L.tore(d, H([d, raus])).length, 1, '(a way of the garden that leaves it: one)');
  assert.equal(L.tore(d, H([d], { paket: { ort: {}, grenze: G, bestand: [d], umgebung: { wege: [raus] } } })).length, 0); // prettier-ignore
  assert.equal(L.tore(d, H([d, { id: 'b', typ: 'wasser', art: 'bach', linie: [[0, -12], [0, 3]], breite: 1 }])).length, 0); // prettier-ignore
  const buchs = hecke('buchs', { hoehe: 0.4, breite: 0.35 });
  assert.equal(L.tore(buchs, H([buchs], { oeffnungen: [TOR] })).length, 0);
  for (const o of [{ fein: false }, { fein: false, fern: true }]) assert.equal(L.tore(d, H([d], { oeffnungen: [TOR], ...o })).length, 0); // prettier-ignore
  assert.equal(
    L.tore({ ...d, id: undefined }, H([], { oeffnungen: [TOR] })).length,
    0,
    'a hedge that is not of this garden'
  );
});
test('one passage, one gate: it belongs to the fence, the hedge behind it stays open', () => {
  const z = zaun('draht'),
    d = hecke('liguster'),
    h = H([d, z], { oeffnungen: [TOR] });
  assert.equal(L.tore(z, h).length, 1);
  assert.equal(L.tore(d, h).length, 0);
  assert.equal(L.stuecke(d, h).length, 2);
  // (the garden keeps the lines as they stand now in a list of its own: fences can be moved there)
  assert.equal(L.tore(d, { ...H([d], { oeffnungen: [TOR] }), linien: new Map([['h', d], ['z', z]]) }).length, 0); // prettier-ignore
  assert.equal(L.tore(d, { ...H([d, z], { oeffnungen: [TOR] }), linien: new Map([['h', d]]) }).length, 1); // prettier-ignore
});
test('between two hedges that end left and right of the way in stands one as well', () => {
  const a = hecke('liguster', { id: 'a', linie: [[-10, -7.6], [1.2, -7.6]] }), // prettier-ignore
    b = hecke('liguster', { id: 'b', linie: [[2.8, -7.7], [10, -7.7]] }), // prettier-ignore
    h = H([a, b], { oeffnungen: [[2, -8.1, 1.2]] }),
    T = [...L.tore(a, h), ...L.tore(b, h)];
  assert.equal(T.length, 1, 'one of them has it');
  const [g] = T;
  assert.ok(g.p[0] > 1.15 && g.p[0] < 1.35 && g.q[0] < 2.85 && g.q[0] > 2.65, `${g.p} ${g.q}`);
  assert.ok(g.fluegel[0].bis[1] > -6.9);
  // both hedges stand as they did
  for (const d of [a, b]) assert.deepEqual(L.stuecke(d, h), [d.linie]);
  assert.ok(zahl(allein(a, h)) + zahl(allein(b, h)) > 40);
  // a gap as wide as half the garden is no gate
  const c = { ...b, linie: [[8, -7.7], [10, -7.7]] }; // prettier-ignore
  assert.equal(L.tore(a, H([a, c], { oeffnungen: [[2, -8.1, 1.2]] })).length, 0);
});
test("a fence's own gate has posts and a leaf, wherever the fence runs", () => {
  const d = zaun('latten', { linie: [[-6, 0], [6, 0]], tor: 5 }), // prettier-ignore
    [g] = L.tore(d, H([d]));
  assert.ok(g && g.licht >= 0.85 && g.fluegel.length === 1);
  assert.ok(Math.abs((g.p[0] + g.q[0]) / 2 + 1) < 0.02);
});

test('on a plan it is what every garden plan draws: the leaf from its hinge, and the arc it swings along until it is shut', () => {
  const weit = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]),
    W = { id: 'w', typ: 'weg', linie: [[6, -12], [6, 0]], breite: 3, art: 'zufahrt' }; // prettier-ignore
  for (const [d, h, blaetter] of [
    [zaun('latten'), H([zaun('latten')], { oeffnungen: [TOR] }), 1],
    [hecke('hainbuche'), H([hecke('hainbuche')], { oeffnungen: [TOR] }), 1],
    [zaun('stabmatte'), H([zaun('stabmatte'), W]), 2],
  ]) {
    const [g] = L.tore(d, h),
      Z = BAULINIETOR.plan(g);
    assert.equal(Z.length, blaetter, d.art);
    Z.forEach(([von, bis, ...bogen], i) => {
      const f = g.fluegel[i];
      assert.deepEqual([von, bis], [f.von, f.bis]);
      assert.ok(bogen.length >= 5 && bogen.every(q => Math.abs(weit(q, von) - f.w) < 1e-6));
      // it starts where the leaf stands, and shut it lies between the posts
      const zu = bogen.at(-1),
        quer = (zu[0] - g.p[0]) * g.n[0] + (zu[1] - g.p[1]) * g.n[1],
        laengs = ((zu[0] - g.p[0]) * g.t[0] + (zu[1] - g.p[1]) * g.t[1]) / weit(g.p, g.q);
      assert.ok(Math.abs(quer) < 1e-6 && laengs > 0 && laengs < 1, JSON.stringify([quer, laengs]));
      assert.ok(weit(bogen[0], bis) < 0.35 * f.w);
    });
  }
});
