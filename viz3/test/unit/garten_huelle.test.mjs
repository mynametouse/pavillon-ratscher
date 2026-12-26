// echt-bauen umbau: the hulls of the buildings of today as a function of their openings (garden/huelle.js, garden/washhouse.js …) and the
// rules of the frame (gbau/gb_huelle_rein.js). The buildings are built here as their modules build them (fixtures/garten_bauten.mjs: the
// real modules, no graphics): without a change in the draft nothing may differ from what stood there before – vertex for vertex.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bild, eintrag, kurzL, lade } from './fixtures/garten_bauten.mjs';
import { GBHREIN as R } from '../../src/gbau/gb_huelle_rein.js';
import { GBHWERK } from '../../src/gbau/gb_huelle_werk.js';
import { GBHPLAN } from '../../src/gbau/gb_huelle_plan.js';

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
    // (43 of 1255 at first; natur-haus1: the small things, the cloth and the light in the windows are meshes of their own – 91 of 5264)
    // (the window-box geraniums stay unmerged on purpose: 7 meshes)
    assert.ok(parseInt(vor.netze, 10) < 110, 'merged: ' + vor.netze);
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

test('an overhang cut back: never longer than today, never into the wall, the roof built again and taken back to the last vertex', () => {
  const L = W('bungalow');
  assert.deepEqual(L.dach, { W: 0.45, S: 0.5, N: 1.25 });
  assert.deepEqual(R.ueberstand(null, L, 'W', 0.1).c, { zu: [], neu: [], dach: { W: 0.1 } });
  assert.deepEqual(R.ueberstand(null, L, 'W', -3).c.dach, { W: R.UEBER });
  for (const v of [0.45, 0.6, 9]) assert.equal(R.ueberstand(null, L, 'W', v).c, null, String(v));
  // a wall without an overhang, nonsense: nothing
  assert.equal(R.ueberstand(null, L, 'AE', 0.1), null);
  assert.equal(R.norm({ dach: { W: 'x', Z: 0.1 } }, L), null);
  assert.equal(R.ueberstand(R.ueberstand(null, L, 'W', 0.1).c, L, 'W', null).c, null);
  for (const k of ['bungalow', 'washhouse']) {
    const vor = jetztKurz(k),
      n = drei(k),
      D = W(k).dach;
    for (const w of Object.keys(D)) {
      assert.ok(HUELLE.baue(k, null, { [w]: R.UEBER }), w);
      assert.notDeepEqual(jetztKurz(k), vor, w);
      // the old roof does not stand in the new one: about as many triangles as before
      assert.ok(Math.abs(drei(k) - n) < n * 0.12, `${k} ${w}: ${n} → ${drei(k)}`);
    }
    assert.ok(HUELLE.baue(k, null, null));
    assert.deepEqual(jetztKurz(k), vor, k);
  }
  assert.match(GBHWERK.was(L, { zu: [], neu: [], dach: { W: 0.05 } }), /Dachüberstand im Westen auf 5 cm gekürzt/);
  assert.ok(GBHWERK.bedarf(L, { zu: [], neu: [], dach: { W: 0.05 } }, {}).eur > 30);
});

// the box round the parts of one piece
const kiste = parts => {
  const k = [9e9, -9e9, 9e9, -9e9, 9e9, -9e9],
    auf = (i, a, b) => {
      k[2 * i] = Math.min(k[2 * i], a);
      k[2 * i + 1] = Math.max(k[2 * i + 1], b);
    };
  for (const p of parts) {
    if (p.t === 'prism') {
      for (const [x, z] of p.poly) (auf(0, x, x), auf(2, z, z));
      auf(1, p.a0, p.a1);
    } else if (p.t === 'pipe') [0, 1, 2].forEach(i => auf(i, p.c[i] - ('xyz'[i] === p.ax ? p.len / 2 : p.r), p.c[i] + ('xyz'[i] === p.ax ? p.len / 2 : p.r)));
    else [0, 1, 2].forEach(i => auf(i, p.a[2 * i], p.a[2 * i + 1]));
  }
  return k;
};
const abstand = (a, b) => Math.hypot(...[0, 1, 2].map(i => Math.max(0, a[2 * i] - b[2 * i + 1], b[2 * i] - a[2 * i + 1])));
// the laws of a WERKPLAN (docs/plans/auftraege/echt-bauen.md) with what stands already (da)
function gesetze(P, tag) {
  const T = new Map(P.teile.map(t => [t.id, t])),
    da = new Map(P.teile.filter(t => t.da).map(t => [t.id, t])),
    oft = new Map();
  assert.equal(T.size, P.teile.length, tag + 'ids are unique');
  for (const t of P.teile) {
    const k = kiste(t.p);
    assert.ok(t.p.length && [0, 1, 2].every(i => k[2 * i + 1] - k[2 * i] > 1e-4), tag + t.id + ' has a size ' + k);
    assert.ok(t.kg > 0 && t.name && t.m && t.lager, tag + t.id);
  }
  assert.ok(P.annahmen.length >= 3 && P.annahmen.some(a => a.art === 'angenommen'));
  P.schritte.forEach((s, i) => {
    const an = tag + s.id + ': ';
    assert.equal(s.nr, i + 1);
    for (const k of ['titel', 'was', 'achten', 'fehler']) assert.ok(s[k] && s[k].length > 3, an + k);
    assert.ok(s.werkzeug.length && s.griffe.length && s.minuten > 0 && s.leute >= 1, an);
    assert.ok(!/undefined|NaN|null|\[object/.test(JSON.stringify([s.titel, s.was, s.achten, s.fehler, s.sicher, s.werkzeug, s.material])), an + s.was);
    for (const id of s.nimmt) assert.ok(da.delete(id), an + 'takes ' + id);
    const neu = s.setzt.map(id => {
      assert.ok(T.has(id) && !T.get(id).da, an + 'sets ' + id);
      oft.set(id, (oft.get(id) || 0) + 1);
      return T.get(id);
    });
    for (const t of neu) {
      const k = kiste(t.p);
      if (k[4] > 0.03) assert.ok([...da.values(), ...neu.filter(e => e !== t)].some(e => abstand(k, kiste(e.p)) <= 0.03), an + t.id + ' hangs in the air');
      // (gravel comes in the wheelbarrow)
      if (t.lager !== 'schuett' && (t.kg > 25 || (t.mass && t.mass[2] > 300))) assert.ok(s.leute >= 2 && s.griffe.some(g => g.teil === t.id && g.mit !== null), an + t.id + ' needs two');
    }
    for (const t of neu) da.set(t.id, t);
    for (const g of s.griffe) {
      assert.ok(g.wer >= 0 && g.wer <= 3 && g.mit !== g.wer && g.an.length === 3 && g.an.every(Number.isFinite) && g.dauer > 0, an + JSON.stringify(g));
      assert.ok(!g.teil || T.has(g.teil), an + g.teil);
    }
  });
  for (const t of P.teile) {
    assert.equal(oft.get(t.id) || 0, t.da ? 0 : 1, tag + t.id + ' is set once');
    assert.equal(da.has(t.id), !t.hilf, tag + t.id + ' stays or goes');
  }
  // what stands in the end stands beside each other, not in each other
  const E = [...da.values()].filter(t => !t.fest).flatMap(t => t.p.filter(p => p.t === 'box').map(p => [t.id, p.a]));
  E.forEach(([i, a], x) =>
    E.slice(x + 1).forEach(([j, b]) => {
      if (i !== j) assert.ok([0, 1, 2].some(q => Math.min(a[2 * q + 1], b[2 * q + 1]) - Math.max(a[2 * q], b[2 * q]) < 0.006), `${tag}${i} stands in ${j}`);
    })
  );
  return da;
}
const STIL = k => Object.assign({ haus: BUILD[k].short, gen: 'des Hauses' }, HUELLE.stil(k));

test('the building plan of an opening: props before the header, the header before the saw outside, the props gone before the window', () => {
  const L = W('bungalow'),
    c = R.dazu(null, L, 'W', 'fenster', 1.8, 0.6).c,
    J = GBHPLAN.auftraege(L, c);
  assert.deepEqual(J, [{ id: 'n1', art: 'neu', w: 'W', neu: 1, alt: null }]);
  const P = GBHPLAN.plan(L, c, J[0], STIL('bungalow')),
    nr = id => P.schritte.findIndex(s => s.id === id);
  gesetze(P, 'W: ');
  assert.equal(P.name, 'Fenster im Westen einsetzen');
  const reihe = ['klaeren', 'anzeichnen', 'zuschneiden', 'stuetzen', 'innen', 'stiele', 'sturz', 'riegel', 'aufschneiden', 'loesen', 'rahmen', 'anschliessen', 'innen-zu', 'fertig'];
  assert.deepEqual(P.schritte.map(s => s.id), reihe);
  assert.ok(nr('stuetzen') < nr('sturz') && nr('sturz') < nr('aufschneiden') && nr('aufschneiden') < nr('loesen') && nr('loesen') < nr('rahmen'));
  // a wall that carries sends to the carpenter, and no sentence promises that it holds
  assert.match(P.schritte[0].sicher, /vorher einen Zimmermann oder Statiker/);
  assert.match(P.schritte[nr('sturz')].sicher, /Zimmermann/);
  // the old boards of the field go one by one, those round it stay
  assert.ok(P.schritte[nr('aufschneiden')].nimmt.filter(id => /^alt-brett/.test(id)).length >= 4 && P.teile.find(t => t.id === 'da-aussen').da);
  // a wall that carries nothing: no props
  const c2 = R.dazu(null, L, 'AS', 'fenster', -3.2, 0.6, 1.25, 1.75).c,
    P2 = GBHPLAN.plan(L, c2, GBHPLAN.auftraege(L, c2)[0], STIL('bungalow'));
  gesetze(P2, 'AS: ');
  assert.ok(!P2.schritte.some(s => s.id === 'stuetzen' || s.id === 'loesen'));
});

test('one job for a window moved in its wall, two for one that changes the wall; closing goes with the boards: studs behind level ones, rails behind upright ones', () => {
  const L = W('bungalow'),
    m = R.aendere(null, L, 'W0', { s: 1.2 }).c;
  assert.deepEqual(GBHPLAN.auftraege(L, m).map(j => j.art), ['anders']);
  const zu = R.schliesse(null, L, 'S1').c,
    P = GBHPLAN.plan(L, zu, GBHPLAN.auftraege(L, zu)[0], Object.assign(STIL('bungalow'), { schalung: 'a' }));
  gesetze(P, 'S1: ');
  assert.ok(P.teile.filter(t => /^gefach/.test(t.id)).every(t => t.p[0].g === 'z') && P.teile.filter(t => /^neu-brett/.test(t.id)).every(t => t.p[0].g === 'x'));
  const L2 = W('washhouse'),
    zu2 = R.schliesse(null, L2, 'W0').c,
    P2 = GBHPLAN.plan(L2, zu2, GBHPLAN.auftraege(L2, zu2)[0], STIL('washhouse'));
  gesetze(P2, 'W0: ');
  assert.ok(P2.teile.filter(t => /^gefach/.test(t.id)).every(t => t.p[0].g === 'x') && P2.teile.filter(t => /^neu-brett/.test(t.id)).every(t => t.p[0].g === 'z'));
  // taken to another wall: closed here, set there
  const c = { zu: ['S1'], neu: [{ id: 1, von: 'S1', w: 'W', art: 'fenster', a: 1.8, b: 0.6, s: 1.1, h: 1.8 }] };
  assert.deepEqual(GBHPLAN.auftraege(L, R.norm(c, L)).map(j => j.art + j.w), ['neuW', 'zuS']);
});

test('the laws hold for some hundred changes at random, in both buildings', () => {
  let s = 11,
    n = 0;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647,
    pick = a => a[Math.floor(rnd() * a.length)],
    je = {};
  for (let i = 0; i < 260; i++) {
    const k = pick(['bungalow', 'washhouse']),
      L = W(k);
    let c = null;
    for (let q = 0; q < 1 + Math.floor(rnd() * 3); q++) {
      const w = pick(L),
        e = pick(R.stand(c, L)),
        art = pick(['fenster', 'fenster', 'tuer', 'durch', 'dtuer']),
        r = [
          () => R.dazu(c, L, w.id, art, w.a0 + rnd() * (w.a1 - w.a0), pick(R.ARTEN[art].b)),
          () => e && R.aendere(c, L, e.id, { a: e.a + (rnd() - 0.5) * 1.5 }),
          () => e && R.aendere(c, L, e.id, { b: e.b + (rnd() - 0.5) * 0.8 }),
          () => e && R.aendere(c, L, e.id, { s: e.s + (rnd() - 0.5) * 0.6 }),
          () => e && R.schliesse(c, L, e.id),
        ][Math.floor(rnd() * 5)]();
      if (r) c = r.c;
    }
    const J = GBHPLAN.auftraege(L, c);
    // every change is somebody's job
    assert.equal(J.length, c ? c.neu.length + c.zu.filter(id => !c.neu.some(e => e.von === id && L.find(q => q.id === e.w).ops.some(o => o.id === id))).length : 0);
    for (const j of J) {
      const P = GBHPLAN.plan(L, c, j, STIL(k));
      n++;
      je[j.art] = (je[j.art] || 0) + 1;
      gesetze(P, `${k} ${P.name} ${JSON.stringify(c)}: `);
    }
  }
  assert.ok(n > 200 && Object.keys(je).length === 3 && Object.values(je).every(v => v > 15), n + ' ' + JSON.stringify(je));
});

// ---------------- the draft's side: gbau/gb_huelle.js, last here – it keeps what it applies ----------------
test('in a draft: what is built on finds the openings and the roof as they are now, and all goes back', async () => {
  const { GBHUELLE, HAUSWAENDE } = await lade('garden/site_base.js', 'gbau/gb_huelle.js'),
    zeig = k => HAUSWAENDE[k].map(e => e.oeff.map(o => [o.a, o.b].map(v => v.toFixed(2)).join('-') + (o.tuer ? 'T' : '')).join(' ')),
    heute = zeig('bungalow'),
    vor = jetztKurz('bungalow');
  // the back gable and the annex's south wall are one line there: a window of the annex shows in it at its place
  const u = { bungalow: { zu: ['S1'], neu: [{ id: 1, w: 'AS', art: 'fenster', a: -3.2, b: 0.6, s: 1.25, h: 1.75 }], dach: { W: 0.05 } } };
  assert.ok(GBHUELLE.setze(u));
  assert.deepEqual(GBHUELLE.aend('bungalow'), u.bungalow);
  assert.notDeepEqual(zeig('bungalow'), heute);
  assert.equal(zeig('bungalow')[0], '0.50-1.10 3.60-4.40T');
  assert.ok(!GBHUELLE.setze(u), 'the same again changes nothing');
  assert.match(GBHUELLE.listeText(u), /Bungalow: .*Fenster im Süden neu.*geschlossen.*Dachüberstand im Westen/);
  // the building taken away in the draft: its hull as built
  assert.ok(GBHUELLE.setze(u, k => k === 'bungalow') && GBHUELLE.aend('bungalow') === null);
  assert.ok(GBHUELLE.setze(u) && GBHUELLE.setze({}));
  assert.deepEqual(zeig('bungalow'), heute);
  assert.deepEqual(jetztKurz('bungalow'), vor);
  // a gable says where the ridge post stands
  const S = GBHUELLE.waende('bungalow').find(q => q.id === 'S');
  assert.equal(S.first, 0);
  assert.ok(GBHWERK.rat(S, { neu: true, art: 'fenster', a: 0.1, b: 0.6, s: 1, h: 1.8 }, 9).some(z => z.warn && /Pfosten unter dem First/.test(z.text)));
});

test('watched: the wall bare only where the plan’s pieces stand, the room open from above, and all back to the last vertex', async () => {
  const { GBHUELLE } = await lade('gbau/gb_huelle.js');
  // faces one looks onto from above, over 1.9 m (roof, ceiling, tops of walls), in square metres
  const deckel = k => {
    let f = 0;
    BUILD[k].root.updateMatrixWorld(true);
    BUILD[k].root.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || !o.layers.mask) return;
      const p = o.geometry.attributes.position,
        ix = o.geometry.index,
        m = o.matrixWorld.elements,
        P = i => [0, 1, 2].map(r => m[r] * p.getX(i) + m[4 + r] * p.getY(i) + m[8 + r] * p.getZ(i) + m[12 + r]);
      for (let i = 0; i + 2 < (ix ? ix.count : p.count); i += 3) {
        const q = [0, 1, 2].map(j => P(ix ? ix.getX(i + j) : i + j));
        if (Math.min(...q.map(v => v[1])) < 1.9) continue;
        f += Math.abs((q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2])) / 2;
      }
    });
    return f;
  };
  for (const [k, w, a, s] of [
    ['bungalow', 'W', 1.8, undefined],
    ['washhouse', 'O', 0.6, undefined],
  ]) {
    const vor = jetztKurz(k),
      c = R.dazu(null, W(k), w, 'fenster', a, 0.6, s).c;
    for (const dach of [null, { [Object.keys(W(k).dach)[0]]: 0.05 }]) {
      const ch = dach ? Object.assign({}, c, { dach }) : c;
      GBHUELLE.setze({ [k]: ch });
      const n = drei(k),
        d = deckel(k),
        P = GBHUELLE.plaene(k, ch)[0].plan();
      GBHUELLE.zeige(k, P, ch);
      assert.ok(d > 5 && deckel(k) < d * 0.12, `${k}: ${d.toFixed(1)} → ${deckel(k).toFixed(1)} m²`);
      assert.ok(offen(k, w, 1.2).some(([p, q]) => p < P.feld.a0 + 0.02 && q > P.feld.a1 - 0.02), k + ': the field is open');
      GBHUELLE.zeige(k, null);
      assert.equal(drei(k), n);
      BUILD[k].root.traverse(o => assert.ok(o.layers.mask, o.name));
    }
    GBHUELLE.setze({});
    assert.deepEqual(jetztKurz(k), vor, k);
  }
});
