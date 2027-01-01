// Roofs of the general planner (src/grund/bau/bau_dach.js): from an outline and a form, and from the faces of the official 3D buildings (LoD2). Pure, in node. docs/planer/bau3d.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BAUDACH as D } from '../../src/grund/bau/bau_dach.js';
import { BAUHAUS } from '../../src/grund/bau/bau_haus.js';
import { BAUNETZ } from '../../src/grund/bau/bau_netz.js';
import { BAULOOK } from '../../src/grund/bau/bau_look.js';
import { GRUND } from '../../src/grund/grund_schema.js';

const nah = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was || ''} ${a} statt ${b} (± ${tol})`);
const inhalt = P => P.reduce((s, a, i) => s + a[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * a[1], 0) / 2;
const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; // prettier-ignore
const drin = (P, x, y) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0])
      c = !c;
  return c;
};
const L = {
  ...BAULOOK.von({ grundriss: R(0, 0, 10, 8), funktion: 'wohnhaus' }, { land: 'TH' }),
  ueberstand: [0.5, 0.3],
};
const dach = (o, l = L) => D.neu({ traufe: 4, first: 8, az: 90, ...o }, l);
// the volume under the faces
const rauminhalt = d =>
  d.flaechen.reduce((s, f) => {
    for (let i = 1; i + 1 < f.P.length; i++) {
      const T = [f.P[0], f.P[i], f.P[i + 1]];
      s += inhalt(T) * ((T[0][2] + T[1][2] + T[2][2]) / 3);
    }
    return s;
  }, 0);
const flaeche = d => d.flaechen.reduce((s, f) => s + inhalt(f.P), 0);
// every point of the outline lies under exactly one face, and the faces are flat
function lueckenlos(d, P, was) {
  nah(flaeche(d), inhalt(P), 0.02, `${was}: Fläche`);
  for (const f of d.flaechen)
    for (const p of f.P) nah(f.e[0] * p[0] + f.e[1] * p[1] + f.e[2], p[2], 1e-6, `${was}: eben`);
  const K = [0, 1].map(i => [Math.min(...P.map(p => p[i])), Math.max(...P.map(p => p[i]))]);
  for (let x = K[0][0] + 0.137; x < K[0][1]; x += 0.41)
    for (let y = K[1][0] + 0.113; y < K[1][1]; y += 0.37)
      if (drin(P, x, y)) {
        const n = d.flaechen.filter(f => drin(f.P, x, y)).length;
        assert.equal(n, 1, `${was}: ${n} Flächen über ${x.toFixed(2)}, ${y.toFixed(2)}`);
      }
}

test('every form over a rectangle: eaves, ridge, volume, no gap', () => {
  const P = R(0, 0, 10, 8),
    V = {
      sattel: 80 * (4 + 2),
      // a hipped roof of one pitch: (4 / 6) · 8 · (2 · 10 + 2) over the eaves
      walm: 80 * 4 + (4 / 6) * 8 * (2 * 10 + 2),
      zelt: 80 * (4 + 4 / 3),
      pult: 80 * (4 + 2),
      rund: 80 * (4 + Math.PI),
      flach: 80 * 8,
    };
  for (const form of ['sattel', 'walm', 'krueppelwalm', 'pult', 'zelt', 'mansard', 'rund', 'flach', 'unbekannt']) {
    const d = dach({ grundriss: P, dach: form });
    lueckenlos(d, P, form);
    const z = d.flaechen.flatMap(f => f.P.map(p => p[2]));
    nah(Math.max(...z), 8, 1e-6, form + ': First');
    if (form !== 'flach') nah(Math.min(...z), 4, 1e-6, form + ': Traufe');
    if (V[form]) nah(rauminhalt(d), V[form], form === 'rund' ? 8 : 0.01, form + ': Rauminhalt');
  }
  const k = dach({ grundriss: P, dach: 'krueppelwalm' });
  assert.ok(rauminhalt(k) < 80 * 6 && rauminhalt(k) > V.walm, 'Krüppelwalm zwischen Walm und Sattel');
  const m = dach({ grundriss: P, dach: 'mansard' });
  assert.ok(rauminhalt(m) > 80 * 6.4, 'Mansarde hat mehr Raum als ein Satteldach');
});

test('the ridge runs along az, turned houses too', () => {
  for (const az of [0, 20, 90, 137, 200, 355]) {
    const r = [Math.sin((az * Math.PI) / 180), Math.cos((az * Math.PI) / 180)],
      q = (u, v) => [30 + u * r[0] - v * r[1], -12 + u * r[1] + v * r[0]],
      P = [q(0, 0), q(11, 0), q(11, 7), q(0, 7)],
      d = dach({ grundriss: P, dach: 'sattel', az: (az + 3) % 360 }); // (three degrees off: it follows the walls)
    lueckenlos(d, P, 'az ' + az);
    const F = d.kanten.filter(k => k.art === 'first');
    assert.equal(F.length, 1);
    nah(Math.hypot(F[0].b[0] - F[0].a[0], F[0].b[1] - F[0].a[1]), 11, 1e-6, 'Firstlänge');
    nah(d.hoehe(...q(5, 3.5)), 8, 1e-6);
    nah(d.hoehe(...q(5, 1.75)), 6, 1e-6);
  }
});

test('kinds of edges: gable roof, hipped roof, mansard', () => {
  const zahl = (form, a) => dach({ grundriss: R(0, 0, 10, 8), dach: form }).kanten.filter(k => k.art === a).length;
  assert.deepEqual(['traufe', 'ortgang', 'first', 'grat', 'kehle'].map(a => zahl('sattel', a)), [2, 4, 1, 0, 0]); // prettier-ignore
  assert.deepEqual(['traufe', 'ortgang', 'first', 'grat', 'kehle'].map(a => zahl('walm', a)), [4, 0, 1, 4, 0]); // prettier-ignore
  assert.equal(zahl('zelt', 'grat'), 4);
  assert.equal(zahl('mansard', 'knick'), 2);
  assert.equal(zahl('pult', 'hochkante'), 1);
});

const FORMEN = {
  L: [[0, 0], [12, 0], [12, 8], [6, 8], [6, 15], [0, 15]], // prettier-ignore
  T: [[0, 0], [14, 0], [14, 8], [10, 8], [10, 14], [4, 14], [4, 8], [0, 8]], // prettier-ignore
  U: [[0, 0], [16, 0], [16, 13], [11, 13], [11, 7], [5, 7], [5, 12], [0, 12]], // prettier-ignore
  Z: [[0, 0], [9, 0], [9, 5], [15, 5], [15, 12], [6, 12], [6, 7], [0, 7]], // prettier-ignore
  Erker: [[0, 0], [10, 0], [10, 8], [6, 8], [6, 8.7], [3, 8.7], [3, 8], [0, 8]], // prettier-ignore
};
test('L, T, U, Z and a bay: no hole, no overlap, no step inside', () => {
  for (const n in FORMEN)
    for (const form of ['sattel', 'walm', 'krueppelwalm', 'mansard'])
      for (const dreh of [0, 0.4]) {
        const P = FORMEN[n].map(([x, y]) => [x * Math.cos(dreh) - y * Math.sin(dreh), x * Math.sin(dreh) + y * Math.cos(dreh)]); // prettier-ignore
        const d = dach({ grundriss: P, dach: form, az: undefined });
        lueckenlos(d, P, `${n} ${form} ${dreh}`);
        // (Z: the gable of the one half stands a little above the roof of the other)
        if (n !== 'Z') assert.ok(!d.kanten.some(k => k.art === 'stufe' || k.art === 'anschluss'), `${n} ${form}: Stufe`); // prettier-ignore
        assert.ok(Math.max(...d.flaechen.flatMap(f => f.P.map(p => p[2]))) <= 8 + 1e-6, `${n} ${form}: First`);
        if (n !== 'Erker')
          assert.ok(
            d.kanten.some(k => k.art === 'kehle'),
            `${n} ${form}: Kehle`
          );
      }
});

test('outlines that are no right angles: trapeze, hexagon, crooked and concave', () => {
  for (const [was, P] of [
    ['Trapez', [[0, 0], [12, 1], [11, 8], [1, 9]]], // prettier-ignore
    ['Sechseck', [0, 1, 2, 3, 4, 5].map(i => [4 * Math.cos((i * Math.PI) / 3), 4 * Math.sin((i * Math.PI) / 3)])], // prettier-ignore
    ['krumm', [[0, 0], [10, 0], [14, 6], [9, 9], [6, 6], [0, 6]]], // prettier-ignore
  ])
    for (const form of ['sattel', 'walm', 'zelt', 'pult', 'flach']) {
      const d = dach({ grundriss: P, dach: form, az: 90 });
      lueckenlos(d, P, was + ' ' + form);
      const z = d.flaechen.flatMap(f => f.P.map(p => p[2]));
      assert.ok(
        Math.max(...z) <= 8.01 && Math.min(...z) >= 3.99,
        `${was} ${form}: ${Math.min(...z)} … ${Math.max(...z)}`
      );
    }
});

test('without heights or form: something that fits', () => {
  const a = D.neu({ grundriss: R(0, 0, 10, 8), funktion: 'wohnhaus' }, L);
  assert.ok(a.first > a.traufe + 1 && a.first < a.traufe + 6 && a.traufe >= 2.2);
  const b = D.neu({ grundriss: R(0, 0, 6, 3), funktion: 'garage', traufe: 2.4 }, { ...L, art: 'garage' });
  assert.ok(b.first < 5);
  const c = D.neu({ grundriss: R(0, 0, 40, 30), funktion: 'gewerbe', dach: 'unbekannt' }, { ...L, art: 'gewerbe' });
  assert.equal(c.flaechen.length, 1);
});

test('overhang: eaves 0.5 m, verge 0.3 m further out, in the plane of the roof', () => {
  const d = dach({ grundriss: R(0, 0, 10, 8), dach: 'sattel' }),
    p = d.mit.flatMap(f => f.P);
  nah(Math.min(...p.map(q => q[0])), -0.3, 1e-6);
  nah(Math.max(...p.map(q => q[0])), 10.3, 1e-6);
  nah(Math.min(...p.map(q => q[1])), -0.5, 1e-6);
  nah(Math.min(...p.map(q => q[2])), 4 - 0.5, 1e-6); // (45°)
  const w = dach({ grundriss: R(0, 0, 10, 8), dach: 'walm' }).mit.flatMap(f => f.P);
  nah(Math.min(...w.map(q => q[0])), -0.5, 1e-6);
  // the corners of two faces meet: every corner of a hipped roof's eaves is there twice, at the same height
  for (const e of [[-0.5, -0.5], [10.5, 8.5]]) assert.equal(w.filter(q => Math.hypot(q[0] - e[0], q[1] - e[1]) < 1e-6 && Math.abs(q[2] - 3.5) < 1e-6).length, 2); // prettier-ignore
  // no overhang towards a neighbour's wall
  const n = D.neu({ grundriss: R(0, 0, 10, 8), dach: 'sattel', traufe: 4, first: 8, az: 90, angebaut: [1] }, L);
  nah(Math.max(...n.mit.flatMap(f => f.P.map(q => q[0]))), 10, 1e-6);
});

test('the upper edge of the walls meets the underside of the roof', () => {
  const pruefe = (d, P, was) => {
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l],
        O = d.oben(i);
      nah(O[0][0], 0, 1e-9, was);
      nah(O[O.length - 1][0], l, 1e-6, was);
      for (let k = 0; k + 1 < O.length; k++) {
        assert.ok(O[k + 1][0] >= O[k][0] - 1e-9, was + ': t steigt');
        if (O[k + 1][0] - O[k][0] < 0.1) continue;
        const t = (O[k][0] + O[k + 1][0]) / 2,
          z = (O[k][1] + O[k + 1][1]) / 2,
          oben = d.hoehe(a[0] + ((b[0] - a[0]) * t) / l + n[0] * 0.001, a[1] + ((b[1] - a[1]) * t) / l + n[1] * 0.001);
        assert.ok(z < oben + 1e-3 && z >= oben - d.dicke - 1e-6, `${was} Wand ${i}: ${z} unter ${oben}`);
      }
    }
  };
  const P = R(0, 0, 10, 8),
    d = dach({ grundriss: P, dach: 'sattel' }),
    G = d.oben(1);
  assert.equal(G.length, 3, 'Giebel: hinauf und hinunter');
  nah(G[1][0], 4, 1e-6);
  assert.ok(G[1][1] > 7.6 && G[1][1] < 8);
  assert.equal(d.oben(0).length, 2);
  for (const n in FORMEN) for (const form of ['sattel', 'walm', 'krueppelwalm']) pruefe(dach({ grundriss: FORMEN[n], dach: form, az: undefined }), FORMEN[n], `${n} ${form}`); // prettier-ignore
  pruefe(d, P, 'Sattel');
});

test('real roof faces (LoD2): any order and direction, small gaps, corners in the middle of a side', () => {
  // the faces of an L-shaped house, shaken by a centimetre and turned about at random
  const P = FORMEN.L,
    G = dach({ grundriss: P, dach: 'sattel', az: undefined });
  let s = 7;
  const z = () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * 0.02;
  const F = G.flaechen.map((f, i) => {
    const Q = f.P.map(p => [p[0] + z(), p[1] + z(), p[2] + z()]);
    if (i % 2) Q.reverse();
    return i % 3 ? Q : [...Q, Q[0]]; // (some closed)
  });
  const d = D.neu({ grundriss: P, traufe: 4, first: 8, flaechen: F }, L);
  nah(flaeche(d), inhalt(P), 0.6, 'Fläche');
  nah(d.hoehe(3, 12), G.hoehe(3, 12), 0.04);
  for (const a of ['first', 'kehle'])
    assert.ok(
      d.kanten.some(k => k.art === a),
      a
    );
  const lang = (e, a) => e.kanten.filter(k => k.art === a).reduce((q, k) => q + Math.hypot(k.b[0] - k.a[0], k.b[1] - k.a[1]), 0); // prettier-ignore
  for (const a of ['traufe', 'ortgang', 'first', 'kehle']) nah(lang(d, a), lang(G, a), 0.5, 'Länge ' + a);
  assert.ok(!d.kanten.some(k => k.art === 'stufe'), 'keine Stufe durch das Wackeln');
});

test('roofs of different height: a wall between them, none along the outline', () => {
  const P = [[0, 0], [16, 0], [16, 8], [0, 8]], // prettier-ignore
    d = D.neu({ grundriss: P, traufe: 3, first: 9, flaechen: [R(0, 0, 10, 8).map(p => [...p, 9]), R(10, 0, 16, 8).map(p => [...p, 3])] }, L), // prettier-ignore
    S = d.kanten.filter(k => k.art === 'stufe');
  assert.equal(S.length, 1);
  assert.equal(d.kanten.filter(k => k.art === 'anschluss').length, 1);
  nah(S[0].a[2] - S[0].unten[0], 6, 1e-6);
  const O = d.oben(0); // the south wall: high, a step at 10 m, low
  assert.equal(O.length, 4);
  nah(O[1][0], 10, 0.01);
  nah(O[2][0], 10, 0.01);
  nah(O[1][1] - O[2][1], 6, 0.3);
  // a dormer on a roof face, not cut out of it
  const H = [[[0, 0, 4], [10, 0, 4], [10, 4, 8], [0, 4, 8]], [[0, 8, 4], [0, 4, 8], [10, 4, 8], [10, 8, 4]], [[4, 0.6, 6.4], [6, 0.6, 6.4], [6, 2.4, 6.4], [4, 2.4, 6.4]]]; // prettier-ignore
  const g = D.neu({ grundriss: R(0, 0, 10, 8), traufe: 4, first: 8, flaechen: H }, L);
  nah(g.hoehe(5, 1), 6.4, 0.01, 'Gaube oben');
  assert.ok(g.kanten.filter(k => k.art === 'stufe').length >= 3, 'Wände der Gaube');
});

// ---------------- as triangles ----------------
const gut = (N, was) => {
  for (const [s, t] of N.teile) {
    assert.ok(t.pos.every(Number.isFinite) && t.nor.every(Number.isFinite) && t.uv.every(Number.isFinite) && t.col.every(Number.isFinite), `${was}/${s}: Zahl fehlt`); // prettier-ignore
    assert.equal(t.pos.length, t.nor.length);
    assert.equal(t.pos.length / 3, t.uv.length / 2);
    assert.equal(t.pos.length, t.col.length);
    assert.ok(D.STOFFE[s] || BAUHAUS.STOFFE[s] || s === 'glas', `Stoff ${s} steht in der Tafel`);
  }
};
test('a roof in full: at most 12 000 triangles and 7 materials; simple: 120 and 3', () => {
  for (const form of ['sattel', 'walm', 'krueppelwalm', 'pult', 'zelt', 'mansard', 'rund', 'flach'])
    for (const P of [R(0, 0, 10, 8), ...(form === 'pult' || form === 'zelt' ? [] : [FORMEN.L, FORMEN.U])]) {
      const d = dach({ grundriss: P, dach: form, az: undefined }),
        A = BAUNETZ.neu(),
        B = BAUNETZ.neu();
      d.male(A, { z0: 100, fein: true });
      d.male(B, { z0: 100, fein: false });
      gut(A, form);
      gut(B, form);
      assert.ok(A.zahl() <= 12000 && A.teile.size <= 7, `${form} fein: ${A.zahl()} Dreiecke, ${[...A.teile.keys()]}`);
      assert.ok(B.teile.size <= 3, `${form} einfach: ${[...B.teile.keys()]}`);
      if (P.length === 4 && form === 'sattel') assert.ok(B.zahl() <= 120, `Satteldach einfach: ${B.zahl()} Dreiecke`);
      const [u, o] = A.grenzen();
      assert.ok(o[2] < 100 + 8 + 2.2 && u[2] > 100 - 1, `${form}: ${u} ${o}`);
    }
});

test('tiles need ten degrees: what is flatter has a skin of felt or sheet', () => {
  const Z = { ...L, dach: { stoff: 'ziegel', farbe: BAUNETZ.farbe('#8f4a34') } },
    stoffe = (o, fein = true) => {
      const N = BAUNETZ.neu();
      dach({ grundriss: R(0, 0, 10, 8), dach: 'sattel', ...o }, Z).male(N, { z0: 0, fein });
      return [...N.teile.keys()].filter(k => /ziegel|bitumen|blech|kies/.test(k)).join();
    };
  for (const fein of [true, false]) {
    assert.equal(stoffe({ traufe: 3.4, first: 3.9 }, fein), 'bitumen'); // 7°
    assert.equal(stoffe({ traufe: 3.4, first: 4.4 }, fein), 'ziegel'); // 14°
    assert.equal(stoffe({ dach: 'pult', traufe: 2.4, first: 3.2, funktion: 'garage' }, fein), 'bitumen');
    // red on the photo: painted sheet. What somebody has chosen stays
    assert.equal(stoffe({ traufe: 3.4, first: 3.9, dachfarbe: '#8f4a34' }, fein), 'dachblech');
    assert.equal(stoffe({ traufe: 3.4, first: 3.9, aussehen: { dach: { stoff: 'ziegel' } } }, fein), 'ziegel');
  }
  // a steep house with a nearly level part beside it
  const F = [
      [[0, 0, 4], [10, 0, 4], [10, 4, 8], [0, 4, 8]],
      [[10, 8, 4], [0, 8, 4], [0, 4, 8], [10, 4, 8]],
      [[10, 0, 3], [14, 0, 2.6], [14, 8, 2.6], [10, 8, 3]],
    ], // prettier-ignore
    beide = stoffe({ grundriss: R(0, 0, 14, 8), dach: 'unbekannt', traufe: 2.6, first: 8, flaechen: F });
  assert.ok(/ziegel/.test(beide) && /bitumen/.test(beide), beide);
});

test('the skin faces outwards and carries the picture level, in metres', () => {
  const d = dach({ grundriss: R(0, 0, 10, 8), dach: 'sattel' }),
    N = BAUNETZ.neu();
  d.male(N, { z0: 0, fein: false });
  const haut = { schiefer: 'dachschiefer', blech: 'dachblech', kies: 'dachkies' }[L.dach.stoff] || L.dach.stoff,
    t = N.teile.get(haut) || N.teile.get('ziegelgrau'); // (grey tiles)
  assert.ok(t, 'Haut im Stoff des Looks');
  let oben = 0;
  for (let i = 0; i < t.idx.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => t.pos.slice(t.idx[i + k] * 3, t.idx[i + k] * 3 + 3)),
      n = BAUNETZ.kreuz(BAUNETZ.minus(b, a), BAUNETZ.minus(c, a)),
      drauf = d.flaechen.some(f =>
        [a, b, c].every(p => Math.abs(f.e[0] * p[0] + f.e[1] * p[1] + f.e[2] - p[2]) < 1e-6)
      ); // (not the ridge's cap)
    if (n[2] > 0 && drauf) oben += Math.hypot(...n) / 2;
  }
  // both slopes with their overhangs: 10.6 × 9 / cos 45°
  nah(oben, 10.6 * 9 * Math.SQRT2, 0.5, 'Dachhaut');
});

test('a terrace: no overhang into the neighbour, only over a lower garage', () => {
  const haus = (id, x, o = {}) => ({ id, typ: 'haus', grundriss: R(x, 0, x + 7, 9), traufe: 5.5, first: 9, dach: 'sattel', az: 90, ...o }), // prettier-ignore
    paket = { bestand: [haus('a', 0), haus('b', 7)], umgebung: { haeuser: [{ ...haus('', 14), grundriss: R(14, 0, 17, 6), traufe: 2.4, first: 2.6, dach: 'flach' }] } }, // prettier-ignore
    H = { hoehe: () => 0, land: 'NW', paket, fein: true };
  assert.deepEqual(BAUHAUS.angebaut(paket.bestand[0], H), [1]);
  assert.deepEqual(BAUHAUS.angebaut(paket.bestand[1], H), [3]);
  const [u, o] = BAUHAUS.netz(paket.bestand[1], H).grenzen();
  assert.ok(u[0] > 7 - 0.13, `Überstand in den Nachbarn: ${u[0]}`); // (the end of a gutter, 3 cm)
  assert.ok(o[0] > 14.25);
});

test('the three examples and all their neighbours', () => {
  for (const b of ['eben', 'hang', 'l-form']) {
    const p = GRUND.lies(fs.readFileSync(new URL(`../../planer/beispiele/${b}.json`, import.meta.url), 'utf8')).paket,
      hoehe = GRUND.hoehe(p),
      land = p.ort.bundesland;
    for (const [d, fein] of [
      ...p.bestand.filter(q => q.typ === 'haus').map(q => [q, true]),
      ...p.umgebung.haeuser.map(q => [{ ...q, typ: 'haus' }, false]),
    ]) {
      const N = BAUHAUS.netz(d, { hoehe, land, paket: p, fein, fern: !fein });
      gut(N, `${b} ${d.id || ''}`);
      const [u, o] = N.grenzen(),
        z0 = BAUHAUS.fuss(d, { hoehe });
      assert.ok(o[2] > z0 + d.first - 0.2 && o[2] < z0 + d.first + 2.2, `${b}: ${o[2] - z0} über ${d.first}`);
    }
  }
});
