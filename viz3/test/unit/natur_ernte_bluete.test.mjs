// natur-ernte: the bloom calendar without a browser – every plant of the planner has its blossom, times fit the valley at 400 m, gaps are found, what fills
// them suits the ground, one click finds a good place (gplan/gp_bluete.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GPBLUETE as B } from '../../src/gplan/gp_bluete.js';
import { GPMODEL as M } from '../../src/gplan/gplan_model.js';
import { GPRULES } from '../../src/gplan/gplan_rules.js';
import { GBARTEN } from '../../src/gbau/gb_gruen_arten.js';
import { BWARTEN } from '../../src/bewuchs/bw_arten.js';
import { ARTENNEU } from '../../src/grund/klima/arten_neu.js'; // V54: gplan/gplan.js joins them
const J = n => JSON.parse(readFileSync(new URL('../../extra/pflanzen/dist/gartenplaner/' + n, import.meta.url)));
const db = M.index({ pflanzen: J('pflanzen.json'), regeln: J('regeln.json'), gilden: J('gilden.json') });
const tag = d => {
  const m = B.TAG1.findIndex((x, i) => d < B.TAG1[i + 1]);
  return d - B.TAG1[m] + 1 + '.' + (m + 1) + '.';
};
const HEUTE = [
  { art: 'apple', x: 0, y: 0 },
  { art: 'cherry', x: 5, y: 0 },
  { art: 'willow', x: 9, y: 0 },
  { art: 'alder', x: 12, y: 0 },
];
const planze = id => ({ p: db.byId.get(id), x: 0, y: 0 });

test('every plant of the planner has its blossom, every line of the table a plant', () => {
  const alle = [...db.list, ...ARTENNEU.arten],
    ids = new Set(alle.map(p => p.id));
  assert.equal(ids.size, alle.length);
  assert.deepEqual(
    alle.filter(p => !B.DATEN.ART[p.id]).map(p => p.id),
    []
  );
  assert.deepEqual(
    Object.keys(B.DATEN.ART).filter(k => !ids.has(k)),
    []
  );
  for (const [k, e] of [
    ...Object.entries(B.DATEN.ART),
    ...Object.entries(B.DATEN.BEETE).map(([k, e]) => [k, e.slice(1, 6)]), // (a seventh value: the blossom's own colour)
  ]) {
    assert.equal(e.length, 5, k);
    assert.match(e[1], /^#[0-9a-f]{6}$/, k);
    assert.ok([0, 1, 2].includes(e[2]) && [0, 1, 2].includes(e[3]) && [0, 1, 2].includes(e[4]), k);
    const s = B.bluete(e[0], '#c25f92', e[1]);
    assert.ok(s.length > 200 && !/NaN|undefined/.test(s), k + ' ' + e[0]);
  }
});

test('what flowers in the planner’s own beds has a name in the calendar', () => {
  const fehlt = [];
  for (const [k, a] of Object.entries(GBARTEN))
    if (a.bau !== 'gras' && (a.zeit.bl || []).length && !B.DATEN.BEETE[k]) fehlt.push(k);
  for (const [k, a] of Object.entries(BWARTEN.beet))
    if ((a.jahr || []).some(q => q[0] === 'bluete') && !B.DATEN.BEETE[k]) fehlt.push(k);
  assert.deepEqual(fehlt, []);
});

test('the kinds that name no colour themselves have one in the calendar; the kitchen garden’s kinds count under their garden names', () => {
  for (const [k, a] of Object.entries(GBARTEN)) {
    if (a.bau !== 'eigen' || !(a.zeit.bl || []).length || a.fb || a.farben) continue;
    assert.ok(/^#[0-9a-f]{6}$/.test(B.DATEN.BEETE[k][6] || (BWARTEN.beet[k] || {}).farbe || ''), k);
  }
  const Z = B.zeilen({ beete: [{ name: 'Küchengarten', art: 'k_ringelblume', tage: [[162, 290]], farben: ['#ea8a16'], n: 3 }, { name: 'Beet', art: 'ringelblume', tage: [[156, 292]], farben: [], n: 2 }] });
  assert.equal(Z.length, 1);
  assert.equal(Z[0].name, 'Ringelblume');
  assert.equal(Z[0].n, 5);
});

test('the harvest’s days come from its own words', () => {
  const t = id => B.erntetage(db.byId.get(id)).map(tag).join(' ');
  assert.equal(t('apfel-rebella'), '11.9. 29.9.');
  assert.equal(t('johannisbeere-rot'), '21.7. 20.8.');
  assert.equal(t('stachelbeere'), '1.7. 20.7.');
  assert.equal(t('brombeere-dornenlos'), '11.7. 30.9.');
  assert.equal(t('zwetsche-wangenheim'), '21.8. 10.9.');
  assert.equal(t('tomate'), '21.7. 31.10.');
  assert.equal(t('thymian'), '1.5. 31.10.');
  // leek over the winter: the days wrap
  const l = B.erntetage(db.byId.get('lauch'));
  assert.ok(l[0] > l[1]);
  assert.equal(B.tageImMonat(l, 1), 31);
  assert.equal(B.tageImMonat(l, 6), 0);
  // all of them inside (or close to) the months the data give
  for (const p of db.list)
    if (p.ernte) {
      const [a, b] = B.erntetage(p),
        m = B.TAG1.findIndex((x, i) => a < B.TAG1[i + 1]) + 1;
      assert.ok(a >= 1 && a <= 366 && b >= 1 && b <= 366, p.id);
      assert.ok(M.inMonths(m, p.ernte.monate) || M.inMonths((m % 12) + 1, p.ernte.monate), p.id + ' ' + tag(a));
    }
});

test('the garden of today: willow, cherry and apple, then nothing from June to October', () => {
  const Z = B.zeilen({ baeume: HEUTE }),
    Mo = B.monate(Z);
  assert.deepEqual(
    Z.map(z => z.name),
    ['Erle am Bach', 'Weide am Bach', 'Kirschbaum', 'Apfelbaum']
  );
  assert.deepEqual(B.luecken(Mo), [6, 7, 8, 9, 10]);
  assert.equal(Mo[2].stand, 'wenig');
  assert.equal(Mo[4].stand, 'voll');
  assert.equal(Mo[0].stand, 'ruhe');
  assert.match(B.satz(Mo, 7), /Juli: Es blüht nichts/);
  assert.match(B.satz(Mo, 5), /Mai: 2 Arten blühen/);
});

test('kitchen plants picked before they flower show their harvest, no blossom', () => {
  const Z = B.zeilen({ pflanzen: ['moehre', 'lauch', 'salbei'].map(planze) }),
    by = Object.fromEntries(Z.map(z => [z.id, z]));
  assert.deepEqual(by.moehre.tage, []);
  assert.ok(by.moehre.ernte);
  assert.equal(by.salbei.tage.length, 1);
  assert.equal(B.monate(Z)[6].arten, 1);
});

test('three plants for every gap: they bloom then, like the loam, bear the frost, and are not there yet', () => {
  const Z = B.zeilen({ baeume: HEUTE, pflanzen: [planze('kapuzinerkresse')] });
  for (let m = 3; m <= 10; m++) {
    const L = B.vorschlaege(db, Z, m, 3);
    assert.ok(L.length >= (m === 3 || m === 10 ? 2 : 3), 'month ' + m + ': ' + L.length);
    assert.equal(new Set(L.map(v => v.p.name)).size, L.length);
    for (const v of L) {
      assert.ok(M.inMonths(m, v.p.bluete.monate), v.name + ' in ' + m);
      assert.ok(
        !['kapuzinerkresse', 'kulturheidelbeere', 'winterlinde', 'stieleiche', 'moehre'].includes(v.p.id),
        v.p.id
      );
      assert.ok(v.p.form === 'einjaehrig' || v.p.frosthaerte_c <= -17, v.p.id);
      assert.ok(v.text.length > 8);
    }
  }
});

test('a few of them close all gaps', () => {
  const pf = [];
  for (let i = 0; i < 8; i++) {
    const Z = B.zeilen({ baeume: HEUTE, pflanzen: pf }),
      L = B.luecken(B.monate(Z));
    if (!L.length) break;
    pf.push({ p: B.vorschlaege(db, Z, L[0], 1)[0].p, x: 0, y: 0 });
  }
  assert.deepEqual(B.luecken(B.monate(B.zeilen({ baeume: HEUTE, pflanzen: pf }))), []);
  assert.ok(pf.length <= 4, pf.map(e => e.p.id).join(' '));
});

test('beds and meadows count with their own days', () => {
  const Z = B.zeilen({
    beete: [
      { name: 'Staudenbeet', art: 'sonnenhut_rot', n: 7, tage: [[190, 255]], farben: ['#c25f92'] },
      { name: 'Präriebeet', art: 'sonnenhut_rot', n: 5, tage: [[190, 255]], farben: ['#c25f92'] },
      { name: 'Staudenbeet', art: 'chinaschilf', n: 1, tage: [[242, 280]], farben: ['#a8685a'] },
      {
        name: 'Grab',
        art: 'heide',
        n: 3,
        tage: [
          [245, 366],
          [1, 40],
        ],
        farben: ['#c05a9a'],
      },
    ],
  });
  assert.equal(Z.length, 2); // a grass has no blossom one would call one
  const s = Z.find(z => z.id === 'sonnenhut_rot');
  assert.equal(s.n, 12);
  assert.equal(s.im, 'Staudenbeet, Präriebeet');
  assert.deepEqual(s.monate.map(d => (d >= 7 ? 1 : 0)).join(''), '000000111000');
});

// a small garden: 26 × 60 m, a house, a way beside it, the brook along the east, one old tree
const S = {
  boundary: [
    [0, 0],
    [26, 0],
    [26, 60],
    [0, 60],
  ],
  buildings: [
    {
      key: 'bungalow',
      name: 'Bungalow',
      g: 'm',
      foot: [
        [8, 30],
        [13, 30],
        [13, 35],
        [8, 35],
      ],
      h: 3.3,
    },
  ],
  paths: [
    [
      [6, 0],
      [6, 60],
    ],
  ],
  pathW: 0.6,
  bridge: null,
  brook: x => 26 - x,
  ditch: 2.25,
  wet: 6,
  trees: [[18, 12, 3.4, 9, 'apple']],
};
test('a good place: inside the border with the legal distance, off house, way, brook and crown', () => {
  for (const id of ['salbei', 'phlox', 'hundsrose', 'mirabelle', 'narzisse', 'kapuzinerkresse', 'weissdorn']) {
    const p = db.byId.get(id),
      W = B.platz(p, S, { legal: db.legal });
    assert.ok(W, id);
    assert.equal(W.punkte.length, B.anzahl(p), id);
    const g = db.legal.get(p.nachbarrecht);
    for (const [x, y] of W.punkte) {
      assert.ok(GPRULES.inPoly(x, y, S.boundary), id + ' inside');
      if (g) assert.ok(GPRULES.edgeDist(W.x, W.y, S.boundary) >= g.abstand_m, id + ' border');
      assert.ok(!GPRULES.inPoly(x, y, S.buildings[0].foot), id + ' house');
      assert.ok(Math.abs(x - 6) > 0.6, id + ' way ' + x);
      assert.ok(26 - x > 2.25, id + ' brook ' + x);
    }
    assert.ok(W.grund.length > 6);
  }
  // perennials by the way, in a loose group
  const W = B.platz(db.byId.get('salbei'), S, { legal: db.legal });
  assert.ok(Math.abs(W.x - 6) < 3, 'beside the way: ' + W.x);
  const r = W.punkte.map(q => q[1]);
  assert.ok(new Set(r.map(v => v.toFixed(2))).size === r.length, 'no row');
});
test('the sun decides, an empty bed calls, a full garden says no', () => {
  const p = db.byId.get('salbei'),
    schatten = B.platz(p, S, { legal: db.legal, sonne: (x, y) => (y > 40 ? 9 : 1.5) });
  assert.ok(schatten.y > 38, 'where the sun is: ' + schatten.y);
  assert.match(schatten.grund, /9 Stunden Sonne/);
  const beet = [
      [14, 44],
      [18, 44],
      [18, 47],
      [14, 47],
    ],
    W = B.platz(p, S, { legal: db.legal, leer: [beet] });
  assert.ok(GPRULES.inPoly(W.x, W.y, beet));
  assert.match(W.grund, /leeren Beet/);
  assert.equal(B.platz(p, S, { legal: db.legal, sperren: [S.boundary] }), null);
});

test('under old trees: what needs the sun gets it, by the adviser’s own reckoning', () => {
  // the way near the house lies under four big crowns, the south of the garden is open
  const T = Object.assign({}, S, {
      trees: [
        [2.5, 26, 4.6, 13, 'walnut'],
        [10, 24, 4.6, 13, 'walnut'],
        [2.5, 35, 4.6, 13, 'walnut'],
        [10, 41, 4.6, 13, 'walnut'],
      ],
    }),
    licht = (id, W) =>
      GPRULES.check({ v: 1, items: W.punkte.map(([x, y]) => ({ id, x, y })) }, db, T, { year: 2026, age: 0 }).filter(
        w => w.key === 'licht'
      );
  for (const id of ['salbei', 'lavendel', 'thymian', 'phlox']) {
    const W = B.platz(db.byId.get(id), T, { legal: db.legal });
    assert.deepEqual(
      licht(id, W).map(w => w.text),
      [],
      id + ' at ' + W.x + ',' + W.y
    );
  }
  // … and the adviser would have said so in the shade
  assert.equal(licht('salbei', { punkte: [[5, 30]] }).length, 1);
});

test('the stripe lies where the days are; blossoms stay on it', () => {
  const Z = B.zeilen({
      pflanzen: [planze('salbei'), planze('hundsrose')],
      beete: [
        {
          name: 'x',
          art: 'heide',
          n: 1,
          tage: [
            [245, 366],
            [1, 40],
          ],
          farben: ['#c05a9a'],
        },
      ],
    }),
    W = 730;
  for (const z of Z) {
    const q = B.band(z, W, 25);
    assert.equal(q.pfade.length, z.tage.length);
    assert.ok(q.blueten.length >= 2, z.name);
    for (const b of q.blueten) {
      const d = (b.x / W) * 365 + 1;
      assert.ok(
        z.tage.some(t => d >= t[0] - 2 && d <= t[1] + 3),
        z.name + ' ' + d
      );
      assert.ok(b.y > 4 && b.y < 21 && b.s > 0.2 && b.s < 1.4);
    }
  }
});
