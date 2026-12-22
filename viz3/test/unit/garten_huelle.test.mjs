// echt-bauen umbau: the hulls of the buildings of today as a function of their openings (garden/huelle.js, garden/washhouse.js …) and the
// rules of the frame (gbau/gb_huelle_rein.js). The buildings are built here as their modules build them (fixtures/garten_bauten.mjs: the
// real modules, no graphics): without a change in the draft nothing may differ from what stood there before – vertex for vertex.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bild, eintrag, kurzL, lade } from './fixtures/garten_bauten.mjs';
import { GBHREIN as R } from '../../src/gbau/gb_huelle_rein.js';
import { GBHWERK } from '../../src/gbau/gb_huelle_werk.js';

const M = await lade(
  'core/geo.js',
  // (the order of modules.txt: the pavilion's interior sets a building phase, garden/site_base.js takes it back)
  'pavilion/interior.js',
  'garden/site_base.js',
  'garden/garten_kit.js',
  'garden/huelle.js',
  'garden/carport.js',
  'garden/holzhaus.js',
  'garden/greenhouse.js',
  'garden/bungalow.js',
  'garden/washhouse.js'
);
const { BUILD, COL, WALK, DOORS, HUELLE } = M;
const SOLL = JSON.parse(readFileSync(new URL('./fixtures/garten_bauten.json', import.meta.url), 'utf8'));
const eigen = k => {
  const own = new Set(BUILD[k].rots.map(r => r.o));
  return { col: COL.filter(e => own.has(e[9])), walk: WALK.filter(e => own.has(e[9])) };
};
const stand = k => {
  const E = eigen(k);
  return {
    netze: BUILD[k].root.children.length ? bild(BUILD[k].root) : [],
    col: E.col.map(eintrag),
    walk: E.walk.map(eintrag),
    tueren: BUILD[k].doors.map(d => JSON.stringify(d)).concat(BUILD[k].doors.flatMap(d => (DOORS[d.key].group ? bild(DOORS[d.key].group) : []))),
  };
};
const kurz = s => Object.fromEntries(Object.entries(s).map(([k, L]) => [k, L.length + ' ' + kurzL(L)]));
const alle = Object.fromEntries(Object.keys(SOLL).map(k => [k, stand(k)]));
// what stands now, in short – colliders and floors kept in reserve lie far under the ground and do not count
const jetztKurz = k => {
  const s = stand(k);
  for (const f of ['col', 'walk']) s[f] = s[f].filter(e => !e.includes('-99'));
  return kurz(s);
};
// … and now merged by material, as the page has it (render/zmerge.js; the workshop first: it is part of the list)
await lade('garden/workshop.js', 'render/zmerge.js');
const W = k => HUELLE.waende(k);
// how many of a building's triangles are drawn
const drei = k => {
  let n = 0;
  BUILD[k].root.traverse(o => {
    if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
  });
  return n;
};
// what the wall lets through at a height: the free stretches between its boxes (colliders), in its own frame
const offen = (k, w, z) => {
  const wand = W(k).find(q => q.id === w),
    m = (wand.aus + wand.inn) / 2,
    L = eigen(k)
      .col.filter(e => (wand.run === 'x' ? e[2] <= m && e[3] >= m : e[0] <= m && e[1] >= m) && e[4] <= z && e[5] >= z && e[6] === 'wall')
      // (two walls in one line share their colliders: this wall's stretch only)
      .map(e => (wand.run === 'x' ? [e[0], e[1]] : [e[2], e[3]]).map(v => Math.max(wand.a0, Math.min(wand.a1, v))))
      .sort((a, b) => a[0] - b[0]),
    out = [];
  let a = wand.a0;
  for (const [p, q] of L) {
    if (p > a + 0.03) out.push([a, p].map(v => +v.toFixed(3)));
    a = Math.max(a, q);
  }
  if (wand.a1 > a + 0.03) out.push([a, wand.a1].map(v => +v.toFixed(3)));
  return out;
};
const setze = (k, c) => {
  const n = R.norm(c, W(k));
  HUELLE.baue(k, n ? R.stand(n, W(k)) : null);
  return n;
};

test('without a change every building is what it was: every mesh, collider, floor and door', () => {
  for (const k of Object.keys(SOLL)) assert.deepEqual(kurz(alle[k]), SOLL[k], k);
});

test('a window in and out again: the hull has its new opening, and taken back it is the old one to the last vertex', () => {
  for (const [k, w, a, s] of [
    ['washhouse', 'S', 0.5],
    ['bungalow', 'W', -1.95],
    ['bungalow', 'AS', -3.2, 1.25], // over the bed's head
  ]) {
    const c = R.dazu(null, W(k), w, 'fenster', a, 0.6, s),
      vor = jetztKurz(k),
      d0 = drei(k);
    assert.ok(parseInt(vor.netze, 10) < 80, 'merged: ' + vor.netze); // (43 and 1255 before)
    assert.ok(c && c.id === 1, k);
    setze(k, c.c);
    const S = HUELLE.stand(k);
    // the old wall is gone from the merged mesh (a box: 12 triangles a layer), the new pieces and the window are there
    // (the bungalow's wall has a lining and two windows: more boxes, and the shutters beside the new window)
    assert.ok(drei(k) - S.tris < d0 && drei(k) - S.tris >= d0 - 1200, k + ' ' + d0 + ' ' + drei(k) + ' ' + S.tris);
    assert.ok(S.netze >= 3 && S.netze <= 9, k + ' ' + S.netze);
    // the walker still meets the wall under the window
    assert.deepEqual(offen(k, w, 0.6), []);
    assert.deepEqual(eigen(k).col.filter(e => e[4] > -50 && e[6] !== 'wall').map(eintrag), eigen(k).col.filter(e => e[6] !== 'wall').map(eintrag));
    setze(k, null);
    assert.deepEqual(jetztKurz(k), vor);
    assert.equal(HUELLE.stand(k).netze, 0);
  }
});

test('the wash house’s door moved: the wall is open where it hangs now and closed where it hung', () => {
  const k = 'washhouse',
    r = R.aendere(null, W(k), 'W0', { a: -0.55 });
  assert.ok(r, 'moved');
  const e = r.c.neu[0];
  assert.deepEqual([r.c.zu, e.von, e.art], [['W0'], 'W0', 'tuer']);
  setze(k, r.c);
  assert.deepEqual(offen(k, 'W', 1), [[e.a - e.b / 2, e.a + e.b / 2].map(v => +v.toFixed(3))]);
  const D = DOORS['huelle:washhouse:1'];
  assert.ok(D && BUILD[k].doors.some(d => d.key === D.key));
  assert.equal(DOORS.washhouse.can(), false);
  assert.equal(DOORS.washhouse.group.visible, false);
  setze(k, null);
  assert.equal(DOORS['huelle:washhouse:1'], undefined);
  assert.equal(DOORS.washhouse.can, undefined);
  assert.equal(DOORS.washhouse.group.visible, true);
  assert.deepEqual(offen(k, 'W', 1), [[-0.38, 0.37]]);
});

test('the bungalow: a window closed takes its curtains and shutters along, a new one the picture and the shutters in its way', () => {
  const k = 'bungalow',
    tags = () => {
      // the parts of the hull that are drawn, by name
      const da = new Set();
      BUILD[k].root.traverse(o => {
        if (!o.userData.hueT) return;
        const ix = o.geometry.index ? new Set(o.geometry.index.array) : null;
        for (const [t, s] of o.userData.hueT) if (!ix || ix.has(s)) da.add(t);
      });
      return da;
    },
    vor = tags();
  assert.ok(['w:W', 'o:W0', 'o:S1', 'o:N0'].every(t => vor.has(t)), [...vor].join(' '));
  setze(k, { zu: ['S1'], neu: [] });
  let jetzt = tags();
  assert.ok(!jetzt.has('o:S1') && !jetzt.has('w:S') && jetzt.has('o:W0') && jetzt.has('w:W'));
  assert.equal(jetzt.size, vor.size - 3, 'the wall, the window, its shutters'); // w:S, o:S1, one d:
  assert.deepEqual(offen(k, 'S', 1), [[-0.4, 0.4]], 'the back door stays');
  setze(k, { zu: [], neu: [{ id: 1, w: 'W', art: 'fenster', a: -1.95, b: 0.6, s: 1.05, h: 1.8 }] });
  jetzt = tags();
  assert.ok(jetzt.has('o:W0') && jetzt.has('o:W1') && !jetzt.has('w:W'));
  assert.equal(jetzt.size, vor.size - 3, 'the wall, the picture over the sofa, the shutters of the window beside it');
  // the back door closed: the wall is shut from corner to corner
  setze(k, { zu: ['S0'], neu: [] });
  assert.deepEqual(offen(k, 'S', 1), []);
  assert.equal(DOORS.bungalowS.can(), false);
  setze(k, null);
  assert.deepEqual([...tags()].sort(), [...vor].sort());
  assert.deepEqual(offen(k, 'S', 1), [[-0.4, 0.4]]);
});

test('a few hundred changes at random: every opening obeys the frame, the walker passes only at doors, and taken back all is as it was', () => {
  let z = 20261222;
  const zufall = n => ((z = (z * 16807) % 2147483647) / 2147483647) * n,
    wahl = L => L[Math.floor(zufall(L.length))];
  const je = { fenster: 0, tuer: 0, durch: 0, dtuer: 0 };
  let gesetzt = 0,
    tueren = 0;
  for (const k of HUELLE.keys()) {
    const L = W(k),
      vor = jetztKurz(k);
    for (let i = 0; i < 300; i++) {
      let c = null;
      for (let j = 0; j < 1 + Math.floor(zufall(4)); j++) {
        const Wd = wahl(L),
          art = wahl(['fenster', 'tuer', 'durch', 'dtuer']),
          H = R.hoehen(Wd, art, wahl([0.12, 0.5, 0.95, 1.2, 1.4])),
          st = R.stand(c, L),
          r =
            !st.length || zufall(1) < 0.6
              ? R.dazu(c, L, Wd.id, art, Wd.a0 + zufall(Wd.a1 - Wd.a0), wahl([0.5, 0.6, 0.8, 0.9, 1.2, 1.6]), H.s, H.h)
              : zufall(1) < 0.5
                ? R.schliesse(c, L, wahl(st).id)
                : R.aendere(c, L, wahl(st).id, { a: Wd.a0 + zufall(Wd.a1 - Wd.a0) });
        if (r) c = r.c;
      }
      const n = R.norm(c, L);
      assert.deepEqual(R.norm(n, L), n, 'a cleaned change stays what it is');
      setze(k, n);
      for (const Wd of L) {
        const E = R.stand(n, L)
          .filter(e => e.w === Wd.id)
          .sort((a, b) => a.a - b.a);
        E.forEach((e, j) => {
          if (!e.neu) return;
          gesetzt++;
          je[e.art]++;
          assert.ok(e.a - e.b / 2 >= Wd.a0 + R.RAND - 1e-3 && e.a + e.b / 2 <= Wd.a1 - R.RAND + 1e-3, 'corner ' + JSON.stringify(e));
          assert.ok(R.oben(Wd, e.a - e.b / 2, e.a + e.b / 2) - e.h >= 0.05 - 1e-3, 'plate ' + JSON.stringify(e));
          const q = E[j + 1];
          if (q) assert.ok(q.a - q.b / 2 - (e.a + e.b / 2) >= R.ABST - 1e-3, 'between ' + JSON.stringify([e, q]));
          for (const s of Wd.innen.concat(Wd.aussen))
            assert.ok(
              e.a + e.b / 2 <= s.a0 + 0.021 || e.a - e.b / 2 >= s.a1 - 0.021 || s.z0 >= e.h - 0.021 || s.z1 <= (R.istTuer(e.art) ? 0 : e.s) + 0.021,
              'stands before it: ' + s.name + ' ' + JSON.stringify(e)
            );
        });
        const D = E.filter(e => R.istTuer(e.art)).map(e => [e.a - e.b / 2, e.a + e.b / 2].map(v => +v.toFixed(3)));
        tueren += D.length;
        assert.deepEqual(offen(k, Wd.id, 1).filter(([p, q]) => q - p > 0.25), D, k + ' ' + Wd.id + ' ' + JSON.stringify(n));
      }
    }
    setze(k, null);
    assert.deepEqual(jetztKurz(k), vor, k);
  }
  // (new doors and passages find few places: furniture stands along most of the bungalow's walls)
  assert.ok(gesetzt > 200 && tueren > 200 && Object.values(je).every(n => n > 0), gesetzt + ' ' + tueren + ' ' + JSON.stringify(je));
});

test('the rules: clear of the corners and of each other, nothing before a door, the plate stays whole', () => {
  const L = W('washhouse'),
    WS = L.find(q => q.id === 'S'),
    WN = L.find(q => q.id === 'N');
  // the north wall is too low for a door, and it says so
  assert.equal(R.dazu(null, L, 'N', 'tuer', 0, 0.8), null);
  assert.match(R.grund(WN, [], 'tuer', 0.8, 0.1, 1.88, 0), /zu niedrig/);
  // a window: 25 cm from the corner, beside the mirror
  const r = R.dazu(null, L, 'S', 'fenster', 0.9, 0.6);
  assert.equal(r.c.neu[0].a, 0.45);
  assert.equal(R.dazu(null, L, 'S', 'fenster', -0.2, 0.6).c.neu[0].a, 0.4);
  assert.match(R.grund(WS, [], 'fenster', 0.6, 1.06, 1.88, -0.2), /Waschbecken/);
  // a second one beside it finds no place in a wall of 2 m
  assert.equal(R.dazu(r.c, L, 'S', 'fenster', 0.4, 0.6), null);
  // nonsense in the plan is left out
  for (const c of [null, 1, 'x', [], {}, { zu: ['Z9'], neu: [] }, { neu: [{ id: 1, w: 'S', art: 'tor', a: 0, b: 1, s: 0, h: 2 }] }, { neu: [{ id: 1, w: 'S', art: 'fenster', a: NaN, b: 1, s: 1, h: 2 }] }])
    assert.equal(R.norm(c, L), null);
  // moved away and back: nothing changed
  const m = R.aendere(null, L, 'N0', { a: -0.3 });
  assert.ok(m.c.zu.includes('N0'));
  assert.equal(R.aendere(m.c, L, m.id, { a: 0 }).c, null);
  // closed and opened again
  const zu = R.schliesse(null, L, 'N0');
  assert.deepEqual(zu.c, { zu: ['N0'], neu: [] });
  assert.equal(R.wieder(zu.c, L, 'N0').c, null);
});

test('the header follows the load: wider openings in a wall that carries take more timber', () => {
  const W0 = { traegt: 'sparren', last: 1.45 };
  let v = 0;
  for (const b of [0.6, 0.9, 1.2, 1.6, 2.0, 2.4]) {
    const s = R.sturz(W0, b);
    assert.ok(s.b * s.h * s.h >= v, String(b));
    v = s.b * s.h * s.h;
  }
  // a wall that only braces needs little
  assert.deepEqual([R.sturz({ traegt: '' }, 0.9).b, R.sturz({ traegt: '' }, 0.9).h], [6, 12]);
});

test('what it takes: a list, a price, the change in words', () => {
  const L = W('washhouse'),
    c = R.dazu(null, L, 'S', 'fenster', 0.45, 0.6).c,
    B = GBHWERK.bedarf(L, c, {});
  assert.ok(B.eur > 150 && B.eur < 400, String(B.eur));
  assert.ok(B.zeilen.some(z => z.teil === 'Fenster' && z.menge === 1));
  assert.equal(GBHWERK.was(L, c), 'Fenster im Süden neu');
  assert.ok(GBHWERK.rat(L.find(q => q.id === 'S'), Object.assign({ neu: true }, c.neu[0]), 1).some(z => /grenze/i.test(z.text)));
  // moved: the old window is used again and costs nothing
  const m = R.aendere(null, L, 'N0', { a: -0.3 }).c;
  assert.ok(GBHWERK.bedarf(L, m, {}).zeilen.some(z => z.teil === 'Fenster' && z.eur === 0));
});
