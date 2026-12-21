// garten-umbau (V21u, Falko 20.12.2026: „Ich will einstellen können, was bleibt oder vielleicht angebaut und verändert werden kann“):
// a style garden may move a building of today (opt.versetzen) – it finds a place on the plot, the planned things keep clear of it,
// the adviser finds nothing with the building at its new place; GBIDEEN.wert weighs the variants.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GBIDEEN as G } from '../../src/gbau/gb_ideen.js';
import { GPMODEL } from '../../src/gplan/gplan_model.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';

const S0 = JSON.parse(fs.readFileSync(new URL('./fixtures/garten_site0.json', import.meta.url), 'utf8'));
const PF = new URL('../../extra/pflanzen/dist/gartenplaner/', import.meta.url);
const J = f => JSON.parse(fs.readFileSync(new URL(f, PF), 'utf8'));
const DB = GPMODEL.index({ pflanzen: J('pflanzen.json'), regeln: J('regeln.json'), gilden: J('gilden.json') });
const ohne = (s, k) =>
  Object.assign({}, s, {
    buildings: s.buildings.filter(b => b.key !== k),
    doors: s.doors.filter(d => !d.key.startsWith(k)),
  });
const V = (k, ex = {}) => {
  const d = S0.doors.find(x => x.key.startsWith(k));
  return {
    key: k,
    name: k,
    rects: S0.buildings.filter(b => b.key === k).map(b => b.foot),
    tuer: d ? [d.x, d.y] : null,
    nah: null,
    ...ex,
  };
};
// the generator's move: turned by da round the old centre, then shifted
const bewegt = (P, v) => {
  const th = (v.da * Math.PI) / 180,
    cs = Math.cos(th),
    sn = Math.sin(th);
  return P.map(([x, y]) => [
    v.cx + (x - v.cx) * cs - (y - v.cy) * sn + v.dx,
    v.cy + (x - v.cx) * sn + (y - v.cy) * cs + v.dy,
  ]);
};

test('a building of today moved by a style garden: on the plot, clear of everything, the adviser content', () => {
  let n = 0;
  for (const [k, ex] of [
    ['garage', {}],
    ['greenhouse', { sonne: true }],
    ['washhouse', {}],
  ])
    for (const [st, seed] of [
      ['modern', 5],
      ['bauerngarten', 2],
      ['japanisch', 3],
    ]) {
      const site = ohne(S0, k),
        g = G.erzeuge({ site, db: DB, gestalt: st, seed, zeit: 20000, versetzen: [V(k, ex)] });
      if (!g.versetzt.length) continue;
      n++;
      const v = g.versetzt[0],
        feet = S0.buildings.filter(b => b.key === k).map(b => bewegt(b.foot, v));
      assert.equal(v.key, k);
      for (const P of feet)
        for (const p of P) assert.ok(GBREGELN.inP(p, S0.boundary), `${k}/${st}/${seed}: on the plot`);
      // the adviser with the building at its new place: nothing to warn
      const site2 = Object.assign({}, site, {
        buildings: [
          ...site.buildings,
          ...feet.map(foot =>
            Object.assign(
              {},
              S0.buildings.find(b => b.key === k),
              { foot }
            )
          ),
        ],
      });
      const warn = G.pruefe({ items: g.items, pflanzen: g.pflanzen }, site2, DB, {}).filter(m => m.lvl === 'warn');
      assert.deepEqual(
        warn.map(m => m.k + ': ' + (m.text || '').slice(0, 80)),
        [],
        `${k}/${st}/${seed}`
      );
    }
  assert.ok(n >= 6, 'moved in most gardens: ' + n);
});

test('the workshop moves a little at most; GBIDEEN.wert weighs an idea', () => {
  const g = G.erzeuge({
    site: ohne(S0, 'werkstatt'),
    db: DB,
    gestalt: 'wald',
    seed: 8,
    zeit: 20000,
    versetzen: [V('werkstatt', { nah: 2 })],
  });
  for (const v of g.versetzt) assert.ok(Math.hypot(v.dx, v.dy) <= 2.01 && v.da === 0, JSON.stringify(v));
  const a = G.erzeuge({ site: S0, db: DB, gestalt: 'modern', seed: 5, zeit: 20000 });
  assert.ok(Number.isFinite(G.wert(a)) && G.wert(a) > 100, String(G.wert(a)));
  assert.equal(G.wert(null), -Infinity);
});
