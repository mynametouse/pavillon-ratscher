// feat/garten-zonen: the place finder's field (gbau/gb_zonen.js) – pure, no browser. The field must say what the adviser says when it
// is asked directly with everything at every cell; it must be fast; the picture must show it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBZONEN } from '../../src/gbau/gb_zonen.js';

// the fixture site of gbau.test.mjs: 40 × 40 m, the bungalow in the north-east, the brook 6 m beyond the north boundary
const fix = () => ({
  boundary: [[-20, -20], [20, -20], [20, 20], [-20, 20]],
  buildings: [{ key: 'bungalow', name: 'Bungalow', foot: [[8, 8], [14, 8], [14, 13], [8, 13]] }],
  paths: [],
  brook: (x, y) => Math.abs(y - 26),
  wet: 6,
});
// a plot shaped like the real one: boundary, trees and buildings of viz3/site.json, the garden path, a brook along the north-east
const real = () => {
  const S0 = JSON.parse(fs.readFileSync(new URL('../../site.json', import.meta.url), 'utf8'));
  const rc = r => {
    const a = (r.az * Math.PI) / 180, c = Math.sin(a), s = Math.cos(a);
    return [[-r.hx, -r.hy], [r.hx, -r.hy], [r.hx, r.hy], [-r.hx, r.hy]].map(([lx, ly]) => [r.c[0] + lx * c - ly * s, r.c[1] + lx * s + ly * c]);
  };
  const NM = { carport: 'Carport', bungalow: 'Bungalow', holzhaus: 'Holzhaus', greenhouse: 'Gewächshaus', washhouse: 'Waschhaus' };
  const buildings = [{ key: 'pavillon', name: 'Pavillon', foot: rc({ c: [2.95, 2], az: 90, hx: 3.95, hy: 3.05 }) }];
  for (const [k, b] of Object.entries(S0.bld)) buildings.push({ key: k, name: NM[k] || k, foot: rc({ c: b.c, az: b.az, hx: b.L / 2, hy: b.W / 2 }) });
  buildings.push({ key: 'garage', name: 'Garage', foot: S0.garage });
  const BR = [[-14, 38], [-6, 33.5], [0, 30], [6, 28.5], [13, 26], [18, 22]];
  const sd = (px, py, a, b) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * ux + (py - a[1]) * uy) / (ux * ux + uy * uy)));
    return Math.hypot(a[0] + ux * t - px, a[1] + uy * t - py);
  };
  return {
    boundary: S0.garden,
    buildings,
    paths: [[[-4.2, 30.1], [2.35, 21.9], [3.1, 18.6], [3.6, 14.5], [4.2, 10.5], [5.6, 7.2], [7.1, 4.8], [7.45, 3.1]], [[3.73, 13.6], [6.3, 13.2], [9.5, 12.55]], [[9.4, 4.1], [9.05, 0.4], [8.75, -1.4], [7.3, -2.5], [6.6, -5.55]]],
    brook: (x, y) => Math.min(...BR.slice(1).map((b, i) => sd(x, y, BR[i], b))),
    wet: 6,
    trees: S0.trees,
  };
};
const PLAN = [
  { id: 1, typ: 'sauna-veranda', x: 8, y: -29, az: 270, o: {} },
  { id: 2, typ: 'badezuber', x: 12.9, y: -27.4, az: 270, o: {} },
  { id: 3, typ: 'feuerstelle', x: -2, y: -8, az: 270, o: {} },
  { id: 4, typ: 'schuppen', x: -8.3, y: -15, az: 0, o: {} },
  { id: 5, typ: 'rasen', x: 0, y: -14, az: 270, o: {} },
  { id: 6, typ: 'hochbeet', x: 10, y: 14, az: 0, o: {} },
];
const PLANTS = [{ x: -5.5, y: 9, r: 3.5, tree: true, name: 'Apfel' }, { x: 10.5, y: -8.5, r: 2.5, tree: true, name: 'Zwetschge' }, { x: 1, y: -18, r: 0.4, tree: false, name: 'Rhabarber' }];

// the adviser asked directly: the thing with all the others on the whole site at every cell inside the boundary – no layers, no reach,
// no coarse grid. What it says about the thing alone and about the others without it does not count; tips and praise do not count.
function direkt(spec, others, plants, site, F, jede = 1) {
  const K = GBZONEN.kandidat(spec, 15),
    put = (x, y) => {
      const a = (K.az * Math.PI) / 180, c = Math.sin(a), s = Math.cos(a);
      K.teile.forEach((t, i) => Object.assign(K.items[i], { x: x + t.lx * c - t.ly * s, y: y + t.lx * s + t.ly * c, az: (((K.az + t.daz) % 360) + 360) % 360 }));
    };
  put(0, 0);
  const A = new Set(GBREGELN.check(K.items, null, {}).map(w => w.id + '|' + w.k)),
    ad = others.map(o => ({ id: o.id, typ: o.typ, x: o.x, y: o.y, az: o.az, B: GBBAU.build(o.typ, o.o) })),
    B0 = new Set(GBREGELN.check(ad, site, { plants }).map(w => w.id + '|' + w.k)),
    lv = new Uint8Array(F.nx * F.ny);
  for (let j = 0; j < F.ny; j++)
    for (let i = 0; i < F.nx; i++) {
      const x = F.x0 + (i + 0.5) * F.st, y = F.y0 + (j + 0.5) * F.st;
      if ((i * 7 + j * 13) % jede || !GBREGELN.inP([x, y], site.boundary)) continue;
      put(x, y);
      let l = 1;
      for (const w of GBREGELN.check(K.items.concat(ad), site, { plants })) {
        const q = w.lvl === 'warn' ? 3 : w.lvl === 'hint' ? 2 : 0;
        if (q > l && !A.has(w.id + '|' + w.k) && !B0.has(w.id + '|' + w.k)) l = q;
      }
      lv[j * F.nx + i] = l;
    }
  return lv;
}
const anders = (F, ref) => {
  const r = { n: 0, mild: 0, streng: 0, von: 0 };
  for (let i = 0; i < ref.length; i++) {
    if (ref[i]) r.von++;
    if (ref[i] && ref[i] !== F.lv[i]) {
      r.n++;
      F.lv[i] < ref[i] ? r.mild++ : r.streng++;
    }
  }
  return r;
};
// the least processor time of n runs in ms (not the clock: the machine may be busy with other things)
const best = (n, f) => {
  let b = Infinity, v;
  for (let i = 0; i < n; i++) {
    const c0 = process.cpuUsage();
    v = f();
    const c = process.cpuUsage(c0);
    b = Math.min(b, (c.user + c.system) / 1000);
  }
  return [b, v];
};

test('a sauna on the fixture site: red near the boundary, green in the middle, yellow in the brook strip; a tool shed may stand at the boundary', () => {
  const site = fix(),
    F = GBZONEN.feld({ typ: 'sauna' }, [], site, {}),
    at = (x, y) => GBZONEN.stufe(F, x, y);
  assert.equal(F.st, 0.5);
  assert.ok(F.nx === 84 && F.ny === 84 && F.x0 === -21 && F.lv.length === F.nx * F.ny && F.fertig && F.zellen === 6400, JSON.stringify([F.nx, F.ny, F.x0, F.zellen]));
  // the cell of a place: lv[j * nx + i], j runs north
  assert.equal(F.lv[Math.floor((0.2 - F.y0) / 0.5) * F.nx + Math.floor((0.2 - F.x0) / 0.5)], 1);
  assert.deepEqual(at(0, 0), { lv: 1, text: 'hier passt es' });
  // 1 m inside each boundary: not allowed (the wall would stand on the boundary); a little farther in, in the adviser's words: 3 m
  for (const [x, y] of [[-19, 0], [19, -3], [0, -19], [-5, 19]]) assert.equal(at(x, y).lv, 3, x + ',' + y);
  assert.equal(GBZONEN.punkt({ typ: 'sauna' }, [], site, {}, -19, 0).text, 'nicht ganz auf dem Grundstück');
  for (const [x, y] of [[-17.25, 0], [17.25, -3], [0, -17.25], [-5, 17.75]]) {
    assert.equal(at(x, y).lv, 3, x + ',' + y);
    assert.equal(GBZONEN.punkt({ typ: 'sauna' }, [], site, {}, x, y).text, 'unter 3 m zur Grenze', x + ',' + y);
  }
  // inside the red the field's reason is that of the coarse cell nearby: one of the boundary's
  assert.ok(F.gruende.includes('unter 3 m zur Grenze') && /Grenze|Grundstück/.test(at(-5, 17.75).text), at(-5, 17.75).text);
  // the wall 3 m from the boundary is the limit: the sauna is 2.4 m wide and stands with its side to the west boundary (az 270)
  const hx = GBBAU.build('sauna', {}).foot.hx;
  assert.equal(at(-20 + 3 + hx - 0.3, 0).lv, 3);
  assert.equal(at(-20 + 3 + hx + 0.3, 0).lv, 1);
  // the brook runs 6 m beyond the north boundary: its strip of 10 m reaches 4 m into the plot – a hint where the boundary allows it
  assert.deepEqual(at(0, 15.25), { lv: 2, text: 'im Gewässerrandstreifen' });
  assert.equal(at(0, 13).lv, 1);
  // on the bungalow, and beside it within reach of the stove's sparks
  assert.deepEqual(at(11, 10.5), { lv: 3, text: 'überschneidet sich mit Bungalow' });
  assert.equal(F.bau[F.lv.length - 1], 0);
  assert.equal(F.bau[Math.floor((10.5 - F.y0) / 0.5) * F.nx + Math.floor((11 - F.x0) / 0.5)], 1);
  assert.deepEqual(at(4.5, 10.5), { lv: 2, text: 'Funkenflug: zu nah an Bungalow' });
  // outside
  assert.equal(at(-20.3, 0).lv, 0);
  assert.equal(at(-40, 0).lv, 0);
  assert.equal(at(0, 21).text, 'außerhalb des Grundstücks');
  // what the adviser says about a sauna anywhere (the stove, the permit) is no matter of the place
  assert.ok(!F.gruende.some(t => /Schornstein|Genehmigung|Außenbereich/.test(t)), F.gruende.join(' | '));
  // a tool shed 1 m from the boundary, its door to the garden: allowed there (a hint), a summer house is not; in the middle both fit
  const S = GBZONEN.feld({ typ: 'schuppen', az: 90 }, [], site, {}),
    L = GBZONEN.feld({ typ: 'laube', az: 90 }, [], site, {});
  assert.deepEqual(GBZONEN.stufe(S, 0, -18.25), { lv: 2, text: 'an der Grenze – ohne Aufenthaltsraum zulässig' });
  assert.equal(GBZONEN.stufe(L, 0, -18.25).lv, 3);
  assert.equal(GBZONEN.stufe(S, 0, 0).lv, 1);
  assert.equal(GBZONEN.stufe(L, 0, 0).lv, 1);
  // not on the plot at all: red also for the shed; its door towards the boundary: no room before it
  assert.deepEqual(GBZONEN.stufe(S, 0, -19.75), { lv: 3, text: 'nicht ganz auf dem Grundstück' });
  assert.deepEqual(GBZONEN.stufe(GBZONEN.feld({ typ: 'schuppen', az: 270 }, [], site, {}), 0, -18.25), { lv: 3, text: 'kein Platz vor der Tür' });
});

test('fast: a hut over the whole plot in a moment, with far fewer questions than cells', () => {
  // the best of a few runs, each on a new site object (nothing kept). Measured alone it takes 40 to 60 ms; the limit is wide because the CI
  // machine runs several test files at once (23.12.: 151 ms against a limit of 150). What really counts is the number of questions below.
  let [ms, F] = best(4, () => GBZONEN.feld({ typ: 'sauna' }, [], fix(), {}));
  assert.ok(ms < 400, 'sauna on the fixture site: ' + ms.toFixed(0) + ' ms');
  assert.ok(F.n < F.zellen * 0.35, F.n + ' questions for ' + F.zellen + ' cells');
  // the plot shaped like the real one: 48 corners, eight buildings, 29 trees, paths – 7 100 cells of half a metre
  [ms, F] = best(4, () => GBZONEN.feld({ typ: 'laube' }, [], real(), {}));
  assert.ok(F.zellen > 6500 && ms < 400, 'laube on the real-shaped plot: ' + ms.toFixed(0) + ' ms, ' + F.n + ' questions, ' + F.zellen + ' cells');
  assert.ok(F.n < F.zellen * 0.4, F.n + ' questions for ' + F.zellen + ' cells');
  // a second time it is there at once (kept per type, options, turn, site and plan)
  const site = real();
  GBZONEN.feld({ typ: 'laube' }, PLAN, site, { plants: PLANTS });
  const [again, F2] = best(3, () => GBZONEN.feld({ typ: 'laube' }, PLAN, site, { plants: PLANTS }));
  assert.ok(again < 120 && F2.fertig, 'again: ' + again.toFixed(1) + ' ms');
});

test('the field says what the adviser says when asked directly – empty plot and a plan with other things and plants', () => {
  const small = [{ id: 1, typ: 'laube', x: -8, y: -6, az: 270, o: {} }, { id: 2, typ: 'feuerstelle', x: 6, y: -8, az: 270, o: {} }, { id: 3, typ: 'rasen', x: -2, y: 6, az: 0, o: {} }];
  // [site, the other things, plants, every n-th cell asked directly, the things tried]
  const runs = [
    ['fixture', fix(), [], [], 2, [{ typ: 'sauna' }, { typ: 'schuppen', az: 90 }, { typ: 'insektenhotel' }, { typ: 'hecke', az: 0 }]],
    ['fixture', fix(), small, PLANTS.slice(0, 2), 3, [{ typ: 'sauna' }, { typ: 'feuerstelle' }]],
    ['real', real(), [], [], 7, [{ typ: 'laube-veranda', az: 30 }, { typ: 'insektenhotel' }, { typ: 'gemuese' }]],
    ['real', real(), PLAN, PLANTS, 11, [{ typ: 'laube' }, { typ: 'hochbeet' }]],
  ];
  for (const [name, site, others, plants, jede, specs] of runs)
    for (const spec of specs) {
      const F = GBZONEN.feld(spec, others, site, { plants }),
        d = anders(F, direkt(spec, others, plants, site, F, jede)),
        what = name + ' ' + spec.typ + (others.length ? ' with a plan' : '') + ': ' + JSON.stringify(d);
      assert.ok(d.von > 600, what);
      // green or yellow where the adviser forbids: not more than a cell or two (slivers one cell wide between two red areas may stay red)
      assert.ok(d.mild <= 2, 'too mild – ' + what);
      assert.ok(d.n <= Math.max(2, d.von * 0.004), 'differs – ' + what);
    }
});

test('the site cut to the reach of a block gives the same answers as the whole site; a coarser cell; the turn in steps of 15°', () => {
  const site = real();
  for (const [spec, on] of [[{ typ: 'schuppen', az: 45 }, site], [{ typ: 'kompost' }, site], [{ typ: 'v:werkhof' }, fix()]]) {
    const a = GBZONEN.feld(spec, PLAN, on, { plants: PLANTS }),
      b = GBZONEN.feld(spec, PLAN, on, { plants: PLANTS }, { ganz: true });
    assert.deepEqual(Array.from(a.lv), Array.from(b.lv), spec.typ);
    assert.deepEqual(a.gruende, b.gruende);
  }
  const c = GBZONEN.feld({ typ: 'sauna' }, [], fix(), {}, { st: 1 });
  assert.ok(c.st === 1 && c.zellen === 1600 && GBZONEN.stufe(c, 0, 0).lv === 1 && GBZONEN.stufe(c, -19, 0).lv === 3);
  assert.equal(GBZONEN.feld({ typ: 'laube', az: 20 }, [], site, {}).az, 15);
  assert.equal(GBZONEN.feld({ typ: 'laube', az: 353 }, [], site, {}).az, 0);
  assert.equal(GBZONEN.feld({ typ: 'laube' }, [], site, {}).az, 270);
  // nothing to show: an unknown type, no site
  assert.equal(GBZONEN.feld({ typ: 'nix' }, [], site, {}).nx, 0);
  assert.equal(GBZONEN.feld({ typ: 'laube' }, [], null, {}).nx, 0);
  assert.equal(GBZONEN.auftrag({ typ: 'nix' }, [], site, {}), null);
  assert.deepEqual(GBZONEN.stufe(GBZONEN.feld({ typ: 'nix' }, [], site, {}), 0, 0), { lv: 0, text: '' });
});

test('other planned things and plants: overlap, too near, sparks, a crown – and the thing being moved is left out', () => {
  const site = fix(),
    plan = [{ id: 7, typ: 'laube', x: -8, y: -6, az: 270, o: {} }, { id: 8, typ: 'feuerstelle', x: 6, y: -8, az: 270, o: {} }],
    plants = [{ x: -2, y: 8, r: 3, tree: true, name: 'Walnuss' }, { x: 3, y: 2, r: 0.3, tree: false, name: 'Rhabarber' }],
    F = GBZONEN.feld({ typ: 'gewaechshaus' }, plan, site, { plants }),
    at = (x, y) => GBZONEN.stufe(F, x, y);
  assert.deepEqual(at(-8, -6), { lv: 3, text: 'überschneidet sich mit Gartenlaube' });
  assert.deepEqual(at(-8, -9.25), { lv: 2, text: 'unter 1 m neben Gartenlaube' });
  assert.deepEqual(at(3, 2), { lv: 3, text: 'Pflanze im Grundriss' });
  // under the walnut's crown a glass house is warned
  assert.deepEqual(at(-2, 11.5), { lv: 3, text: 'unter einer späteren Baumkrone' });
  assert.equal(at(-12, 8).lv, 1);
  // the fire place complains about a hut within five metres: the remark hangs on the fire place, the cause is the new thing
  assert.deepEqual(at(6, -4.25), { lv: 2, text: 'Funkenflug: zu nah an Feuerstelle' });
  assert.equal(at(13, -15).lv, 1);
  // where could the summer house itself go: it does not stand in its own way
  const self = GBZONEN.feld({ typ: 'laube' }, plan, site, { plants }, { ohne: 7 });
  assert.equal(GBZONEN.stufe(self, -8, -6).lv, 1);
  assert.equal(GBZONEN.stufe(GBZONEN.feld({ typ: 'laube' }, plan, site, { plants }), -8, -6).lv, 3);
  // areas collide with nothing
  assert.equal(GBZONEN.stufe(GBZONEN.feld({ typ: 'rasen' }, plan, site, { plants }), -8, -6).lv, 1);
});

test('remarks on the whole plan: more than 9 m of buildings at the boundary turn the strip red for one shed more', () => {
  const site = fix(),
    two = [{ id: 1, typ: 'schuppen', x: -8, y: -18.6, az: 90, o: { w: 4 } }, { id: 2, typ: 'schuppen', x: 4, y: -18.6, az: 90, o: { w: 4 } }],
    spec = { typ: 'schuppen', az: 90 },
    alone = GBZONEN.feld(spec, [], site, {}),
    more = GBZONEN.feld(spec, two, site, {});
  assert.equal(GBZONEN.stufe(alone, 14, -18.25).lv, 2);
  assert.deepEqual(GBZONEN.stufe(more, 14, -18.25), { lv: 3, text: 'mehr als 9 m Gebäude an der Grenze' });
  assert.deepEqual(GBZONEN.stufe(more, -18.25, 6), { lv: 3, text: 'mehr als 9 m Gebäude an der Grenze' });
  assert.equal(GBZONEN.stufe(more, 12, 0).lv, 1);
  assert.ok(more.fragen.ganz >= 1 && more.fragen.ganz <= 12, JSON.stringify(more.fragen));
  // the same at one place, exactly
  const P = GBZONEN.punkt(spec, two, site, {}, 14, -18.25);
  assert.ok(P.lv === 3 && P.k === 'grenze-9m' && /9 m/.test(P.satz), JSON.stringify(P));
  assert.equal(GBZONEN.punkt(spec, [], site, {}, 14, -18.25).lv, 2);
  // and against the adviser asked directly
  const d = anders(more, direkt(spec, two, [], site, more, 2));
  assert.deepEqual([d.n, d.mild, d.von > 3000], [0, 0, true]);
});

test('one place exactly: the level, the short reason, the adviser\'s sentence, every remark that counts', () => {
  const site = fix();
  let P = GBZONEN.punkt({ typ: 'sauna' }, [], site, {}, 0, 0);
  assert.deepEqual([P.lv, P.text, P.k, P.alle.length, P.aussen], [1, 'hier passt es', '', 0, false]);
  P = GBZONEN.punkt({ typ: 'sauna', az: 270 }, [], site, {}, -18, 0);
  assert.deepEqual([P.lv, P.text, P.k], [3, 'unter 3 m zur Grenze', 'grenze-3m']);
  assert.ok(/nur 0,8 m von der Grenze/.test(P.satz), P.satz);
  P = GBZONEN.punkt({ typ: 'sauna' }, [], site, {}, -22, 0);
  assert.ok(P.lv === 3 && P.aussen && P.text === 'nicht ganz auf dem Grundstück');
  // its own turn, not rounded: a garden house 3.6 m long needs more room towards the boundary when it stands across
  const a = GBZONEN.punkt({ typ: 'pulthaus', az: 270 }, [], site, {}, 0, -15.6),
    b = GBZONEN.punkt({ typ: 'pulthaus', az: 5 }, [], site, {}, 0, -15.6);
  assert.ok(a.lv === 1 && b.lv === 3, JSON.stringify([a.lv, b.lv]));
  // several remarks: the worst first counts, all are listed
  P = GBZONEN.punkt({ typ: 'sauna' }, [{ id: 3, typ: 'laube', x: 0, y: 14, az: 270, o: {} }], site, {}, 0.5, 15.2);
  assert.ok(P.lv === 3 && P.alle.length >= 2 && P.alle.some(e => e.k === 'bach') && P.alle.some(e => e.k === 'ueber-3'), JSON.stringify(P.alle));
  // the field and the place agree at the middle of a cell
  const F = GBZONEN.feld({ typ: 'sauna' }, [], site, {});
  for (const [x, y] of [[-17.25, 3.25], [-15.75, 3.25], [9.75, 5.25], [3.25, 16.75], [0.25, 0.25]])
    assert.equal(GBZONEN.punkt({ typ: 'sauna' }, [], site, {}, x, y).lv, GBZONEN.stufe(F, x, y).lv, x + ',' + y);
});

test('a ready-made group: every part must fit; a remark the table does not know is cut from the adviser\'s sentence', () => {
  const site = fix(),
    F = GBZONEN.feld({ typ: 'v:werkhof' }, [], site, {}),
    d = anders(F, direkt({ typ: 'v:werkhof' }, [], [], site, F));
  assert.ok(F.name === 'Holz und Geräte' && d.mild === 0 && d.n <= 6, JSON.stringify(d));
  assert.equal(GBZONEN.stufe(F, -6, -6).lv, 1);
  // the group is wider than its first part: near the west boundary the wood store is outside
  assert.equal(GBZONEN.stufe(F, -15, 6).lv, 3);
  assert.equal(GBZONEN.stufe(GBZONEN.feld({ typ: 'schuppen' }, [], site, {}), -15, 6).lv, 1);
  assert.equal(GBZONEN.kurz({ id: -1, lvl: 'hint', k: 'neu-xy', text: 'Gartenlaube: steht im Wind – besser an die Hecke rücken.' }), 'steht im Wind');
  assert.equal(GBZONEN.kurz({ id: -1, lvl: 'warn', k: 'bach', text: 'x' }), 'zu nah am Bach');
  assert.equal(GBZONEN.kurz({ id: -1, lvl: 'warn', k: 'neu', text: 'x', kurz: 'vom Berater' }), 'vom Berater');
});

test('step by step: a coarse picture first, the borders after; the result is the same', () => {
  const site = real(),
    J = GBZONEN.auftrag({ typ: 'laube' }, PLAN, site, { plants: PLANTS });
  assert.ok(J && !J.fertig && J.feld.lv.every(v => v === 0));
  let steps = 0,
    grobAt = 0;
  while (!J.schritt(2)) {
    steps++;
    if (J.feld.grob && !grobAt) {
      grobAt = J.feld.n;
      // coarse: every cell inside has an answer already
      let known = 0;
      for (let i = 0; i < J.feld.lv.length; i++) if (J.feld.lv[i]) known++;
      assert.equal(known, J.feld.zellen);
    }
    assert.ok(steps < 5000);
  }
  assert.ok(J.fertig && J.feld.fertig && steps >= 2 && grobAt > 0 && grobAt < J.feld.n, JSON.stringify([steps, grobAt, J.feld.n]));
  assert.ok(J.schritt(2));
  const F = GBZONEN.feld({ typ: 'laube' }, PLAN, Object.assign({}, site), { plants: PLANTS });
  assert.deepEqual(Array.from(J.feld.lv), Array.from(F.lv));
  assert.deepEqual(J.feld.fragen, F.fragen);
});

test('the picture: north up, red inside the boundary, a light green in the middle, nothing outside and on buildings of today, soft edges', () => {
  const site = fix(),
    F = GBZONEN.feld({ typ: 'sauna' }, [], site, {}),
    B = GBZONEN.bild(F, { f: 2 }),
    px = (x, y) => {
      const i = Math.floor(((x - F.x0) / F.st) * B.f),
        j = B.h - 1 - Math.floor(((y - F.y0) / F.st) * B.f),
        p = (j * B.w + i) * 4;
      return Array.from(B.data.slice(p, p + 4));
    };
  assert.deepEqual([B.w, B.h, B.data.length], [F.nx * 2, F.ny * 2, F.nx * F.ny * 16]);
  const red = px(-19, 0),
    green = px(0, 0),
    yellow = px(0, 15.25);
  assert.ok(red[0] > 190 && red[1] < 90 && red[3] > 80, 'red 1 m inside the west boundary ' + red);
  assert.ok(green[1] > green[0] + 60 && green[3] > 20 && green[3] < 70, 'a light green in the middle ' + green);
  assert.ok(yellow[0] > 200 && yellow[1] > 140 && yellow[2] < 90 && yellow[3] > 80, 'yellow in the brook strip ' + yellow);
  // red is strongest along its border towards the green (there the eye needs it), lighter deep inside
  let edge = 0;
  for (let x = -17.4; x < -15.6; x += 0.25) edge = Math.max(edge, px(x, 0)[3]);
  assert.ok(GBZONEN.stufe(F, -16.1, 0).lv === 3 && GBZONEN.stufe(F, -15.4, 0).lv === 1 && edge > red[3] + 25, 'the red\'s border ' + edge + ' against ' + red[3]);
  // outside: fading out within half a metre, nothing at the picture's edge; nothing on the bungalow
  assert.ok(px(-20.2, 0)[3] > 0 && px(-20.2, 0)[3] < red[3] && px(-20.9, 0)[3] === 0, px(-20.2, 0) + ' / ' + px(-20.9, 0));
  assert.ok(B.data[3] === 0 && B.data[B.data.length - 1] === 0);
  assert.equal(px(11, 10.5)[3], 0);
  // north is up: the yellow strip is in the upper rows of the picture
  assert.ok(B.h - 1 - Math.floor(((15.25 - F.y0) / F.st) * B.f) < B.h / 4);
  // soft: across the border between red and green the opacity falls step by step, not at once
  const row = [];
  for (let x = -17.2; x < -14.2; x += 0.25) row.push(px(x, 0)[3]);
  assert.ok(new Set(row).size >= 4 && row[0] > row[row.length - 1], row.join(' '));
  // hard edges on request
  const H = GBZONEN.bild(F, { f: 1, weich: 0 });
  assert.equal(H.w, F.nx);
  // nothing, green, yellow, and red from its border (strongest) to deep inside
  const alphas = new Set(Array.from({ length: H.w * H.h }, (_, i) => H.data[i * 4 + 3]));
  assert.ok(alphas.size >= 5 && alphas.size <= 8 && alphas.has(0) && Math.max(...alphas) === Math.round(0.66 * 255), [...alphas].join(' '));
  // the legend names what is shown; one reason alone is named
  const Lg = GBZONEN.legende(F);
  assert.deepEqual(Lg.map(e => e.lv), [1, 2, 3]);
  assert.equal(Lg[0].text, 'hier passt es');
  assert.equal(Lg[2].text, 'nicht erlaubt');
  assert.ok(Lg[2].gruende[0].text === 'unter 3 m zur Grenze' && Lg[2].n > Lg[1].n);
  const R = GBZONEN.legende(GBZONEN.feld({ typ: 'rasen' }, [], { boundary: site.boundary, buildings: [], paths: [], brook: site.brook }, {}));
  assert.deepEqual(R.map(e => [e.lv, e.text]), [[1, 'hier passt es'], [2, 'am Bach: nicht düngen'], [3, 'nicht ganz auf dem Grundstück']]);
});
