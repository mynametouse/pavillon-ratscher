// natur-szenen: the ready-made corners (gbau/gb_szenen.js, gb_szenen_daten.js) on the site of today (fixtures/garten_site0.json) – every corner in three
// sizes and many mixtures: every thing there, nothing in anything, the adviser silent, a sensible price; fitted in it gives way to houses and trees, turns to
// the sun and the brook, and there is a good place for each on this plot. Run: node --test viz3/test/unit/natur_szenen.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GBSZENEN as G } from '../../src/gbau/gb_szenen.js';
import { GBSZDATEN } from '../../src/gbau/gb_szenen_daten.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { GGDATEN } from '../../src/gg/gg_dinge_daten.js';
import { GBINNEN } from '../../src/gbau/gb_innen.js';
import { GPMODEL } from '../../src/gplan/gplan_model.js';
import { GPRULES } from '../../src/gplan/gplan_rules.js';
import { GPSUN } from '../../src/gplan/gplan_sun.js';
import { GGSZBILD } from '../../src/gg/gg_szenen_bild.js';

const HERE = path.dirname(fileURLToPath(import.meta.url)),
  SITE = JSON.parse(fs.readFileSync(path.join(HERE, 'fixtures/garten_site0.json'), 'utf8')),
  PF = path.join(HERE, '../../extra/pflanzen/dist/gartenplaner/'),
  J = f => JSON.parse(fs.readFileSync(path.join(PF, f), 'utf8')),
  DB = GPMODEL.index({ pflanzen: J('pflanzen.json'), regeln: J('regeln.json'), gilden: J('gilden.json') });
const segD = (p, a, b) => {
  const ux = b[0] - a[0],
    uy = b[1] - a[1],
    l2 = ux * ux + uy * uy,
    t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / l2)) : 0;
  return Math.hypot(a[0] + ux * t - p[0], a[1] + uy * t - p[1]);
};
const brook = (x, y) => {
  let d = Infinity;
  for (let i = 0; i + 1 < SITE.bach.line.length; i++)
    d = Math.min(d, segD([x, y], SITE.bach.line[i], SITE.bach.line[i + 1]));
  return d;
};
const WEGE = SITE.paths.map(p => p.pts || p).filter(p => Array.isArray(p) && Array.isArray(p[0]));
const BERATER = {
  boundary: SITE.boundary,
  buildings: [...SITE.buildings, ...SITE.reserve],
  paths: SITE.paths,
  pathW: SITE.pathW,
  bridge: SITE.bridge,
  brook,
  ditch: SITE.bach.ditch,
  wet: SITE.bach.wet,
  trees: SITE.trees,
};
const U = {
  grenze: SITE.boundary,
  bauten: BERATER.buildings.map(b => ({ key: b.key, name: b.name, gen: b.gen, h: b.h, P: b.foot })),
  baeume: SITE.trees.map(t => ({ x: t[0], y: t[1], R: t[2] || 1.5, h: t[3] || 6, r: 0.25, name: 'dem Baum' })),
  dinge: [],
  geplant: [],
  wege: WEGE,
  bach: brook,
  boden: () => 0,
  nord: 0,
  sonne: (m, h) => GPSUN.sun(2026, m, 15, h),
};
const alle = (f, K = [0, 1, 2, 3, 4, 5]) => {
  for (const Z of G.LISTE) for (const g of [0, 1, 2]) for (const k of K) f(Z, G.baue(Z.id, { g, k }), g, k);
};
// what the adviser may say anywhere: tips that belong to a thing itself
const MIT = new Set([
  'feuer-regel',
  'bach',
  'bach-teich',
  'bach-beet',
  'beet-schatten',
  'teich-laub',
  'anbau-frei',
  'sonne-klein',
]);
function rat(items, pflanzen = [], site = BERATER) {
  const I = items.map((it, i) => ({
      id: i + 1,
      typ: it.typ,
      x: it.x,
      y: it.y,
      az: it.az,
      o: it.o,
      B: GBBAU.build(it.typ, it.o),
    })),
    plants = pflanzen.map(q => {
      const p = DB.byId.get(q.id);
      return { x: q.x, y: q.y, r: GPMODEL.sizeAt(p, 999, 1).w / 2, tree: GPMODEL.isTree(p), name: p.name };
    });
  return GBREGELN.check(I, site, { plants }).filter(w => w.lvl === 'warn');
}

const inP = (p, Q) => {
  let c = false;
  for (let i = 0, j = Q.length - 1; i < Q.length; j = i++)
    if (
      Q[i][1] > p[1] !== Q[j][1] > p[1] &&
      p[0] < ((Q[j][0] - Q[i][0]) * (p[1] - Q[i][1])) / (Q[j][1] - Q[i][1]) + Q[i][0]
    )
      c = !c;
  return c;
};

test('24 corners and eight plant islands, and up to four more where their themes are there, each with a name, a sentence, a group and a direction of its own', () => {
  // (the cinema, the shepherd's wagon, the boules lane, the playground at the brook are made round things of other branches: on the shelf only with them)
  const da = id => !!GBKAT.typ(id) || !!GGDATEN.byId.get(id),
    mehr = GBSZDATEN.SZENEN.filter(z => z.braucht);
  // (v27-insel: eight islands of plants that help one another, a group of their own; they take the place of the five guild cards)
  const inseln = GBSZDATEN.SZENEN.filter(z => z.gruppe === 'insel');
  assert.equal(inseln.length, 8);
  assert.equal(GBSZDATEN.SZENEN.length, 24 + 8 + mehr.length);
  assert.ok(mehr.length <= 4, 'no more than four: not too much of a good thing');
  assert.equal(G.LISTE.length, 24 + 8 + mehr.filter(z => z.braucht.every(da)).length);
  assert.equal(new Set(G.LISTE.map(z => z.id)).size, G.LISTE.length);
  const gr = new Set(G.GRUPPEN.map(g => g[0]));
  for (const Z of G.LISTE) {
    assert.ok(Z.name.length > 5 && Z.name.length < 38, Z.id + ' name');
    assert.ok(Z.kurz.length > 14 && Z.kurz.length < 60, Z.id + ' kurz ' + Z.kurz.length);
    assert.ok(/[.!?]$/.test(Z.gut) && Z.gut.length > 50 && Z.gut.length < 170, Z.id + ' gut ' + Z.gut.length);
    assert.ok(gr.has(Z.gruppe), Z.id);
    assert.ok(['morgen', 'abend', 'sued', 'blick', 'bach', 'wand', 'baum', 'sterne'].includes(Z.sucht), Z.id);
  }
});

test('every thing and every plant of a corner exists, and what stands on a table lies on it', () => {
  alle((Z, L, g, k) => {
    const n = `${Z.id} ${g}/${k}`;
    assert.ok(L.teile.length >= 5, n + ': ' + L.teile.length + ' parts');
    for (const t of L.teile) {
      assert.ok(GBKAT.typ(t.typ), n + ' ' + t.typ);
      if (t.typ !== 'ding') continue;
      const d = GGDATEN.byId.get(t.d);
      assert.ok(d, n + ' ' + t.d);
      for (const m of t.o.moebel.slice(1)) {
        const q = GGDATEN.byId.get(m.d);
        assert.ok(q, n + ' ' + m.d);
        assert.ok(
          Math.abs(m.x) <= d.mass[0] / 2 + 0.02 && Math.abs(m.y) <= d.mass[2] / 2 + 0.02,
          `${n}: ${m.d} beside ${t.d}`
        );
        assert.ok(m.z >= 0 && m.z < 1.2, `${n}: ${m.d} at ${m.z}`);
      }
      // the plan keeps the thing as it is
      const o = GBKAT.opts('ding', t.o);
      assert.equal(o.moebel.length, t.o.moebel.length, n);
      assert.ok(Math.abs(o.w - t.o.w) < 1e-9 && Math.abs(o.d - t.o.d) < 1e-9, n + ' size');
    }
    for (const p of L.pflanzen) assert.ok(DB.byId.has(p.id), n + ' plant ' + p.id);
  });
});

test('nothing stands in anything, nothing important was left out', () => {
  alle((Z, L, g, k) => {
    const n = `${Z.id} ${g}/${k}`,
      S = L.teile.filter(t => !t.fl && !t.linie && !t.los);
    for (let i = 0; i < S.length; i++)
      for (let j = i + 1; j < S.length; j++) {
        if (!!S[i].dach !== !!S[j].dach) continue;
        const q = G.schub(G.ecken(S[i], -0.005), G.ecken(S[j], -0.005));
        assert.ok(!q, `${n}: ${S[i].name} in ${S[j].name} (${q && q.t.toFixed(2)})`);
      }
    assert.ok(L.fehlt.length === 0, `${n}: left out ${L.fehlt}`);
  });
});

test('on open ground the adviser has no word against any corner', () => {
  const frei = Object.assign({}, BERATER, {
    boundary: [
      [-60, -60],
      [60, -60],
      [60, 60],
      [-60, 60],
    ],
    buildings: [],
    paths: [],
    trees: [],
    brook: () => 50,
  });
  alle(
    (Z, L, g, k) => {
      const E = G.setze(L, { x: 0, y: 0, az: 90 }, { grenze: frei.boundary });
      assert.equal(E.lv, 0, `${Z.id} ${g}/${k}: ${E.text}`);
      // (lanterns in the boughs need a tree: none on open ground, there under the one it leans on)
      const imBaum = L.teile.filter(t => t.seil === 'baum' || t.ufer).length; // (and what belongs to a brook's bank a brook)
      assert.equal(E.items.length, L.teile.length - imBaum);
      const w = rat(E.items, E.pflanzen, frei);
      assert.deepEqual(
        w.map(q => q.text),
        [],
        `${Z.id} ${g}/${k}`
      );
    },
    [0]
  );
});

test('a reading corner under a tree has lanterns in its boughs, strings of lights hang from post to post with nothing standing in a post', () => {
  const baum = { x: 0, y: 0, r: 0.2, R: 2.5, h: 7, name: 'dem Apfelbaum' },
    U2 = {
      grenze: [
        [-40, -40],
        [40, -40],
        [40, 40],
        [-40, 40],
      ],
      baeume: [baum],
    },
    E = G.setze(G.baue('leseecke', { g: 1, k: 0 }), { x: 0, y: 0, az: 90 }, U2, { baum });
  assert.ok(
    E.items.some(it => it.typ === 'lichterkette-frei' && it.o.kette === 'baum'),
    'lanterns in the tree'
  );
  assert.ok(!E.pflanzen.some(p => /^apfel/.test(p.id)), 'no second tree on it');
  let n = 0;
  alle((Z, L) => {
    for (const t of L.teile.filter(q => q.seil && q.seil !== 'baum')) {
      n++;
      for (const p of t.o.f.p)
        for (const q of L.teile.filter(q => !q.fl && !q.linie && !q.los)) {
          const P = G.ecken(q),
            x = p[0] + t.x,
            y = p[1] + t.y;
          assert.ok(!inP([x, y], P), `${Z.id}: a post in ${q.name}`);
        }
    }
  });
  assert.ok(n > 20, 'strings: ' + n);
});

test('no two mixtures alike, the same one always the same', () => {
  for (const Z of G.LISTE) {
    const s = k => JSON.stringify(G.baue(Z.id, { g: 1, k }).teile.map(t => [t.typ, t.d, t.x, t.y, t.w]));
    assert.notEqual(s(0), s(1), Z.id);
    assert.equal(s(2), s(2));
  }
});

test('nothing in rank and file: turns and distances differ', () => {
  for (const Z of G.LISTE) {
    const L = G.baue(Z.id, { g: 2, k: 1 }).teile.filter(t => t.typ === 'ding'),
      w = new Set(L.map(t => Math.round((((t.w % 90) + 90) % 90) * 2) / 2));
    assert.ok(w.size >= Math.min(4, L.length * 0.5), `${Z.id}: ${[...w]}`);
  }
});

test('a price and an effort one can believe', () => {
  alle(
    (Z, L, g, k) => {
      const c = G.kosten(L, DB.byId);
      assert.ok(c.eur >= 80 && c.eur < (Z.haus ? 14000 : 5000), `${Z.id} ${g}/${k}: ${c.eur} €`);
      assert.ok(c.std >= 2 && c.std < (Z.haus ? 320 : 160), `${Z.id} ${g}/${k}: ${c.std} h`);
    },
    [0]
  );
  for (const Z of G.LISTE) {
    const e = [0, 1, 2].map(g => G.baue(Z.id, { g, k: 0 })).map(l => l.teile.length + l.pflanzen.length);
    assert.ok(e[0] < e[2], `${Z.id}: larger has more in it ${e}`);
  }
});

test('a table with things on it costs what all of it costs', () => {
  const L = G.baue('kerzentisch', { g: 1, k: 0 }),
    t = L.teile.find(q => q.d === 'tisch-rund'),
    B = GBBAU.build('ding', t.o);
  assert.ok(GBINNEN && B.innen.preis > GGDATEN.byId.get('tisch-rund').preis);
});

test('there is a good place for every corner on this plot, and it stands there without a word against it', () => {
  for (const Z of G.LISTE) {
    const O = G.plaetze(Z.id, U, 3);
    assert.ok(O.length >= 1, Z.id + ': no place');
    for (const o of O.slice(0, 2)) {
      assert.ok(o.text.length > 12, Z.id);
      const L = G.baue(Z.id, { g: 1, k: 0 }),
        a = G.anker(Z.id, o.x, o.y, U),
        E = G.setze(L, o, U, a.baum ? { baum: a.baum } : null);
      assert.ok(E.lv < 2, `${Z.id}: ${E.text}`);
      const w = rat(E.items, E.pflanzen).filter(q => !MIT.has(q.k));
      assert.deepEqual(
        w.map(q => q.text),
        [],
        `${Z.id} at ${o.x}, ${o.y}`
      );
    }
  }
});

test('it gives way to a tree and a house, and says no where there is no room', () => {
  const L = G.baue('feuerplatz', { g: 1, k: 0 }),
    frei = [
      [-40, -40],
      [40, -40],
      [40, 40],
      [-40, 40],
    ],
    t = L.teile.find(q => q.kern && q.d !== 'feuerkorb' && q.typ === 'ding'),
    S = { x: 0, y: 0, az: 90 },
    p = G.welt(S, t.x, t.y);
  const E = G.setze(L, S, { grenze: frei, baeume: [{ x: p[0] + 0.1, y: p[1], r: 0.3, R: 2, h: 7 }] });
  assert.ok(E.lv < 2 && E.bewegt > 0.1, JSON.stringify([E.lv, E.bewegt, E.text]));
  const w = rat(
    E.items,
    [],
    Object.assign({}, BERATER, {
      boundary: frei,
      buildings: [],
      paths: [],
      brook: () => 50,
      trees: [[p[0] + 0.1, p[1], 2, 7]],
    })
  );
  assert.deepEqual(
    w.map(q => q.text),
    []
  );
  const H = G.setze(L, S, {
    grenze: frei,
    bauten: [
      {
        key: 'x',
        name: 'Haus',
        h: 4,
        P: [
          [-3, -3],
          [3, -3],
          [3, 3],
          [-3, 3],
        ],
      },
    ],
  });
  assert.equal(H.lv, 2);
  const R = G.setze(L, { x: 39, y: 0, az: 90 }, { grenze: frei });
  assert.equal(R.lv, 2);
});

test('it turns to the morning, the evening, the brook, away from the wall, and holds on to a tree', () => {
  const bl = (id, x, y, V = {}) => G.blickVon(G.richtung(id, x, y, V).az),
    nah = (a, b, t = 25) => Math.abs(((a - b + 540) % 360) - 180) <= t;
  assert.ok(nah(bl('fruehstueck', 0, 0), 100));
  assert.ok(nah(bl('kerzentisch', 0, 0), 278));
  assert.ok(nah(bl('kerzentisch', 0, 0, { nord: 23 }), 301));
  assert.ok(nah(bl('bachbank', 0, 0, { bach: x => Math.abs(x - 8) }), 90));
  const wand = {
      bauten: [
        {
          key: 'h',
          name: 'Haus',
          h: 4,
          P: [
            [-3, 0],
            [3, 0],
            [3, 5],
            [-3, 5],
          ],
        },
      ],
    },
    a = G.anker('regenplatz', 0.4, -1.8, wand);
  assert.equal(a.fang, 'wand');
  assert.ok(nah(G.blickVon(a.az), 180, 1) && a.y < -0.5 && a.y > -2, JSON.stringify(a));
  const b = G.anker('leseecke', 1.4, 0.8, { baeume: [{ x: 2, y: 2, r: 0.2, R: 3, h: 6 }] });
  assert.deepEqual([b.x, b.y, b.fang], [2, 2, 'baum']);
  // under a tree that stands no second one is planted
  const L = G.baue('leseecke', { g: 1, k: 0 }),
    E = G.setze(L, { x: 2, y: 2, az: 90 }, { baeume: [{ x: 2, y: 2, r: 0.2, R: 3, h: 6 }] }, { baum: {} });
  assert.ok(
    !E.pflanzen.some(p => p.id === 'apfel-rebella') &&
      G.setze(L, { x: 2, y: 2, az: 90 }, {}).pflanzen.some(p => p.id === 'apfel-rebella')
  );
  // … nor the second kind the first one needs for its blossom, not even when nobody says which tree it is (another mixture, set anew)
  for (const q of [{ baum: {} }, null]) {
    const M = G.setze(L, { x: 2, y: 2, az: 90 }, { baeume: [{ x: 2, y: 2, r: 0.2, R: 3, h: 6 }] }, q);
    assert.ok(!M.pflanzen.some(p => p.id.startsWith('apfel-')), JSON.stringify(M.pflanzen));
  }
});

test('at its best places both advisers have nothing against a corner', () => {
  const GB = Object.assign({}, BERATER, {
    bach: brook,
    things: [],
    doors: [],
    neigh: [],
    fences: [],
    young: [],
    orte: [],
    lane: [],
    reserve: [],
  });
  for (const Z of G.LISTE)
    for (const g of [0, 1, 2]) {
      const L = G.baue(Z.id, { g, k: 0 });
      for (const p of G.plaetze(Z.id, U, 3, L)) {
        const E = G.setze(L, p, U);
        if (E.lv > 1) continue;
        const items = E.items.map((it, i) => ({
            id: i + 1,
            typ: it.typ,
            x: it.x,
            y: it.y,
            az: it.az,
            o: it.o,
            B: GBBAU.build(it.typ, it.o),
          })),
          plan = { items: E.pflanzen.map(q => ({ id: q.id, x: q.x, y: q.y, jahr: 2026 })) },
          W = GBREGELN.check(items, GB).filter(w => w.lvl === 'warn'),
          P = [0, 10].flatMap(age =>
            GPRULES.check(plan, DB, BERATER, { year: 2026, age, light: false }).filter(w => w.level === 'warn')
          );
        assert.deepEqual(
          [...W, ...P].map(w => w.text),
          [],
          `${Z.id} ${g} bei ${p.x}/${p.y}`
        );
      }
    }
});

test('what grows there suits loam by a brook, harms no goat, and keeps off the walls', () => {
  for (const Z of G.LISTE)
    for (const g of [0, 1, 2])
      for (const k of [0, 1, 2])
        for (const q of G.baue(Z.id, { g, k }).pflanzen) {
          const p = DB.byId.get(q.id);
          assert.ok(p, q.id);
          assert.ok(!['eibe', 'pfaffenhuetchen', 'liguster'].includes(q.id), `${Z.id}: ${q.id} ist giftig für Ziegen`);
          assert.ok(!p.boden.ph || p.boden.ph[0] <= 6.4, `${Z.id}: ${p.name} braucht Kalk`);
          assert.ok(!(p.boden.feuchte || []).every(f => f === 'trocken'), `${Z.id}: ${p.name} braucht es trocken`);
        }
  // a house 1 m behind the corner: no shrub at its wall, whatever grows there
  const haus = {
    bauten: [
      {
        key: 'h',
        name: 'Haus',
        h: 3,
        P: [
          [-9, -4.4],
          [9, -4.4],
          [9, -9],
          [-9, -9],
        ],
      },
    ],
  };
  for (const id of ['kompostecke', 'haengematte', 'bachbank', 'bienenplatz', 'winter'])
    for (const g of [0, 1, 2])
      for (const p of G.setze(G.baue(id, { g, k: 0 }), { x: 0, y: 0, az: 90 }, haus).pflanzen) {
        const e = DB.byId.get(p.id);
        if (e.schicht === 'strauch' || e.schicht === 'kleinbaum' || e.schicht === 'baum')
          assert.ok(p.y > -4.4 + 0.9, `${id} ${g}: ${p.id} ${p.y}`);
        else assert.ok(p.y > -4.4 + 0.15, `${id} ${g}: ${p.id} ${p.y}`);
      }
});

test('no corner looks into a bush: the view ahead is free, a shrub of today stays, a wild one goes', () => {
  // a plot of 40 × 40 m, a hedge along its north and west side, single bushes on the lawn
  const busch = (x, y, r = 1.6, h = 3) => ({ x, y, r, h }),
    V = {
      grenze: [
        [-20, -20],
        [20, -20],
        [20, 20],
        [-20, 20],
      ],
      straeucher: [
        ...Array.from({ length: 22 }, (_, i) => busch(-18 + i * 1.7, 18.6)),
        ...Array.from({ length: 22 }, (_, i) => busch(-18.6, -18 + i * 1.7)),
        busch(2, 4),
        busch(-6, -3, 1.2, 2),
        busch(9, -8, 1.4, 1.8),
      ],
    };
  for (const id of ['feuerplatz', 'abendbank', 'fruehstueck', 'kompostecke', 'kraeuterspirale', 'grillabend']) {
    const L = G.baue(id, { g: 1, k: 0 }),
      P = G.plaetze(id, V, 3, L);
    assert.ok(P.length >= 1, id);
    for (const p of P) {
      assert.ok(!G.zugestellt(p.x, p.y, G.blickVon(p.az), L.r, V), `${id} schaut bei ${p.x}/${p.y} in einen Strauch`);
      const E = G.setze(L, p, V);
      for (const it of E.items.filter(i => !i.o.f))
        for (const b of V.straeucher)
          assert.ok(Math.hypot(it.x - b.x, it.y - b.y) > b.r * 0.5, `${id}: ${it.name} im Strauch`);
    }
  }
  // where nothing else is known the widest view turns away from the hedge
  const w = G.blickVon(G.richtung('feuerplatz', 0, 14, V).az);
  assert.ok(Math.cos((w * Math.PI) / 180) < 0.5, 'schaut nach ' + w);
  // a shrub in the middle of a corner: it gives way to one that stands, not to one that grew wild
  const L = G.baue('kerzentisch', { g: 1, k: 0 }),
    S = { x: 10, y: 10, az: 90 },
    mit = wild => G.setze(L, S, { straeucher: [{ x: 11.2, y: 9.6, r: 1.3, h: 2, wild }] });
  const ort = E => E.items.map(i => [i.name, i.x, i.y]),
    frei = ort(G.setze(L, S, {}));
  assert.notDeepEqual(ort(mit(false)), frei);
  assert.deepEqual(ort(mit(true)), frei);
});

test('under the canopy no post stands in the view of a seat', () => {
  for (const g of [0, 1, 2])
    for (const k of [0, 1, 2, 3]) {
      const T = G.baue('regenplatz', { g, k }).teile,
        d = T.find(t => t.typ === 'anbau-vordach'),
        // (standing free: two rows of posts – the most there can be)
        pf = GBBAU.build(d.typ, d.o)
          .parts.filter(p => p.t === 'box' && p.m === 'holz' && p.a[5] - p.a[4] > 1.5)
          .map(p => [d.x + (p.a[0] + p.a[1]) / 2, d.y + (p.a[2] + p.a[3]) / 2]),
        sitze = T.filter(
          t => t.typ === 'ding' && ['sz-gartenbank', 'gartensessel', 'lehnsessel'].includes(t.o.moebel[0].d)
        );
      assert.ok(pf.length >= 4 && sitze.length >= 1, `${g} ${k}: ${pf.length} Pfosten, ${sitze.length} Sitze`);
      for (const s of sitze)
        for (const [x, y] of pf) {
          // how far ahead of who sits there the post stands, and how far beside the line of sight
          const c = Math.cos((s.w * Math.PI) / 180),
            q = Math.sin((s.w * Math.PI) / 180),
            vor = (x - s.x) * q + (y - s.y) * c,
            neben = Math.abs((x - s.x) * c - (y - s.y) * q);
          assert.ok(
            neben > (vor > 0.3 ? 0.5 : 0.9) || vor < -0.3,
            `${g} ${k}: ein Pfosten vor ${s.o.moebel[0].d} (${vor.toFixed(2)} m weit, ${neben.toFixed(2)} m daneben)`
          );
        }
    }
});

test('the plants of a corner get on with each other', () => {
  for (const Z of G.LISTE)
    for (const g of [0, 1, 2]) {
      const L = G.baue(Z.id, { g, k: 0 });
      if (!L.pflanzen.length) continue;
      const plan = { items: L.pflanzen.map(q => ({ id: q.id, x: q.x, y: q.y, jahr: 2026 })) },
        frei = Object.assign({}, BERATER, {
          boundary: [
            [-60, -60],
            [60, -60],
            [60, 60],
            [-60, 60],
          ],
          buildings: [],
          paths: [],
          trees: [],
          brook: () => 50,
        }),
        w = GPRULES.check(plan, DB, frei, { year: 2026, age: 10, light: false }).filter(q => q.level === 'warn');
      assert.deepEqual(
        w.map(q => q.text),
        [],
        `${Z.id} ${g}`
      );
    }
});

test('it is laid out and fitted in fast enough to follow the pointer', () => {
  const L = G.LISTE.map(Z => G.baue(Z.id, { g: 2, k: 0 }));
  // (its own processor time: a busy machine makes nobody wait here)
  const t0 = process.cpuUsage();
  let n = 0;
  for (let r = 0; r < 4; r++) for (const l of L) (G.setze(l, { x: r * 2 - 3, y: -15 + r, az: 40 * r }, U), n++);
  const ms = process.cpuUsage(t0).user / 1000 / n;
  assert.ok(ms < 25, ms.toFixed(1) + ' ms');
});

test('it leans only on what is a wall: a canopy where it can be fixed, a warm corner on the sunny side', () => {
  // a house of 6 × 5 m in the open: its north and south wall can carry a canopy, the others not
  const P = [
      [-3, -2.5],
      [3, -2.5],
      [3, 2.5],
      [-3, 2.5],
    ],
    haus = { key: 'haus', name: 'Haus', gen: 'des Hauses', h: 3, P },
    n = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ],
    W = P.map((p, i) => ({ p, q: P[(i + 1) % 4], n: n[i], bau: haus, dock: i % 2 === 0 })),
    g = 30,
    U2 = {
      grenze: [
        [-g, -g],
        [g, -g],
        [g, g],
        [-g, g],
      ],
      bauten: [haus],
      waende: W,
      nord: 0,
    };
  // in front of the east wall: a bench finds it, a canopy does not
  assert.ok(Math.abs(G.wandBei(4, 0, U2, 3).aus - 90) < 0.1);
  assert.equal(G.wandBei(4, 0, U2, 1.2, true), null);
  for (const q of G.plaetze('regenplatz', U2, 2))
    assert.ok(Math.abs(Math.cos((G.blickVon(q.az) * Math.PI) / 180)) > 0.99, 'canopy at ' + G.blickVon(q.az));
  const s = G.plaetze('sueden', U2, 1)[0];
  assert.ok(
    s && Math.abs(G.blickVon(s.az) - 180) < 0.1 && s.text.startsWith('an der Wand des Hauses'),
    JSON.stringify(s)
  );
  // a shelter without walls is none
  assert.ok(
    !G.plaetze('werkbank', Object.assign({}, U2, { waende: [] }), 1).some(q => q.text.startsWith('an der Wand'))
  );
});

test('one corner is made for the cold: it says so, and only it', () => {
  assert.deepEqual(
    G.LISTE.filter(z => z.winter).map(z => z.id),
    ['winter']
  );
});

test('a corner at a wall brings lamps for the wall, and they are in its price', () => {
  for (const Z of G.LISTE) {
    const L = G.baue(Z.id, { g: 1, k: 0 });
    if (Z.sucht !== 'wand') {
      assert.equal(L.wand.length, 0, Z.id + ': no wall, no lamp on it');
      continue;
    }
    assert.ok(Z.tief > 1 && L.wand.length >= 1, Z.id);
    for (const q of L.wand) {
      const d = GGDATEN.byId.get(q.d);
      assert.ok(d.wand && d.hoch && q.z > 1.5 && q.z < 2.1 && Math.abs(q.x) < L.r, Z.id + ': ' + q.d);
    }
    const ohne = Object.assign({}, L, { wand: [] });
    assert.ok(G.kosten(L).eur > G.kosten(ohne).eur + 40, Z.id + ': the lamps cost something');
  }
});

test('the pictures of the shelf: two for each corner that says it has them, small, none blank, none left over', () => {
  const D = path.join(HERE, '../../extra/natur-szenen/dist/gbau/szenen'),
    da = fs.existsSync(D) ? fs.readdirSync(D) : [],
    soll = G.LISTE.flatMap(Z =>
      ['tag', 'abend'].filter(w => GGSZBILD.url(Z.id, w)).map(w => GGSZBILD.url(Z.id, w).split('/').pop())
    );
  assert.deepEqual(da.slice().sort(), soll.slice().sort());
  assert.ok(soll.length % 2 === 0);
  for (const f of da) {
    const b = fs.readFileSync(path.join(D, f));
    assert.ok(b[0] === 0xff && b[1] === 0xd8 && b.length > 7000 && b.length <= 38000, f + ': ' + b.length + ' bytes');
  }
});

test('without a picture a corner is drawn from above, day and evening', () => {
  for (const Z of G.LISTE)
    for (const a of [false, true]) {
      const s = GGSZBILD.skizze(G.baue(Z.id, { g: 1, k: 0 }), a);
      assert.ok(s.startsWith('<svg') && s.length > 400 && !/NaN|undefined/.test(s), Z.id);
    }
  assert.ok(GBFORM);
});
