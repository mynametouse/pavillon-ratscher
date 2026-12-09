// feat/garten-sonne: the sun map (gplan/gp_sonnenkarte.js, GPSONNE) without a browser – a wall's shadow against the formula, the north
// side of a wall in December, a tree that takes the morning or the evening, the obstacles of the garden (phase, leaves, planned things,
// plants that grow), the sentence for a click, the picture, the budget for the whole plot. Run: node --test "viz3/test/unit/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GPSUN } from '../../src/gplan/gplan_sun.js';
import { GPMODEL } from '../../src/gplan/gplan_model.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GPSONNE as S } from '../../src/gplan/gp_sonnenkarte.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} (expected ${b} ± ${tol})`);
const JUNI = { y: 2026, m: 6, d: 21 },
  DEZ = { y: 2026, m: 12, d: 21 },
  MAERZ = { y: 2026, m: 3, d: 21 };
// a wall 3 m high and 60 m long from west to east, 20 cm thick, its middle at the origin
const WAND = [{ art: 'koerper', pts: [[-30, -0.1], [30, -0.1], [30, 0.1], [-30, 0.1]].flatMap(([x, y]) => [[x, y, 0], [x, y, 3]]), dicht: 1, name: 'Wand' }];
// the moment of the highest sun on a day
function mittag(tag) {
  let best = { el: -90 };
  for (let h = 11; h <= 15; h += 1 / 120) {
    const s = GPSUN.sun(tag.y, tag.m, tag.d, h);
    if (s.el > best.el) best = { ...s, t: h };
  }
  return best;
}
// a day of one step only: this moment
const moment = s => ({ dt: 1, set: null, steps: [{ t0: s.t, t: s.t, az: s.az, el: s.el, auf: true }] });

test('a wall’s shadow at noon on 21 June and 21 December is as long as the formula h / tan(elevation)', () => {
  for (const [tag, el0] of [[JUNI, 62.9], [DEZ, 16.1]]) {
    const s = mittag(tag);
    near(s.el, el0, 0.4, 'noon elevation ' + tag.m);
    const L = 3 / Math.tan((s.el * Math.PI) / 180),
      sh = S.schatten(WAND[0], s.az, s.el)[0].poly,
      ymax = Math.max(...sh.map(p => p[1])) - 0.1;
    near(ymax, L, 0.03, 'shadow length on ' + tag.d + '.' + tag.m);
    // a point just inside the shadow has no sun at that moment, a point just beyond it has
    const innen = S.punkt(0, 0.1 + L - 0.15, tag, WAND, { lauf: moment(s) }),
      aussen = S.punkt(0, 0.1 + L + 0.15, tag, WAND, { lauf: moment(s) });
    assert.equal(innen.h, 0, 'inside the shadow');
    assert.equal(aussen.h, 1, 'beyond the shadow');
  }
  // June about 1.5 m, December about 10 m
  near(3 / Math.tan((mittag(JUNI).el * Math.PI) / 180), 1.53, 0.05, 'June');
  near(3 / Math.tan((mittag(DEZ).el * Math.PI) / 180), 10.4, 0.3, 'December');
});

test('north of a 3 m wall: about no sun in December, sun in the morning and evening in June; south of it: the whole day', () => {
  const nd = S.punkt(0, 1.5, DEZ, WAND),
    sd = S.punkt(0, -1.5, DEZ, WAND);
  assert.ok(nd.h < 0.2, 'north in December ' + nd.h);
  near(sd.h, sd.max, 0.01, 'south in December: every step of the day');
  assert.ok(sd.max > 6 && sd.max < 8, 'a December day with the sun over 3°: ' + sd.max);
  // in June the sun stands in the north in the morning and the evening: the north side gets them, the high noon sun not
  const nj = S.punkt(0, 1.5, JUNI, WAND),
    noon = mittag(JUNI);
  assert.ok(nj.zeiten.length === 2 && nj.zeiten[0][0] < 7 && nj.zeiten[1][1] > 19, 'two times in the sun: ' + nj.text);
  assert.ok(nj.zeiten[0][1] < noon.t && nj.zeiten[1][0] > noon.t, 'none at noon: ' + nj.text);
  const sj = S.punkt(0, -1.5, JUNI, WAND);
  assert.ok(sj.max > 14.5 && sj.max < 16.5 && sj.h > 9, 'June day ' + sj.max + ', south ' + sj.h);
});

test('a tree east of a place takes its morning, a tree west of it its evening', () => {
  const baum = [{ art: 'krone', x: 0, y: 0, c: { zb: 2.4, zc: 5.2, a: 2.8, r: 2.6, tr: 0.2 }, dicht: 0.92, name: 'Baum' }];
  const frei = S.punkt(-6, 0, JUNI, []),
    west = S.punkt(-6, 0, JUNI, baum),
    ost = S.punkt(6, 0, JUNI, baum),
    noon = mittag(JUNI).t;
  // hours in the sun before and after the highest sun
  const vor = p => p.zeiten.reduce((s, z) => s + Math.max(0, Math.min(z[1], noon) - z[0]), 0),
    nach = p => p.zeiten.reduce((s, z) => s + Math.max(0, z[1] - Math.max(z[0], noon)), 0);
  assert.ok(vor(west) < vor(frei) - 1.5, 'west of the tree the morning is shorter: ' + west.text + ' / ' + frei.text);
  near(nach(west), nach(frei), 0.01, 'west of it the afternoon is free');
  assert.ok(nach(ost) < nach(frei) - 1.5, 'east of the tree the afternoon is shorter: ' + ost.text);
  near(vor(ost), vor(frei), 0.01, 'east of it the morning is free');
  assert.ok(west.h < frei.h - 1 && ost.h < frei.h - 1);
  // in winter bare branches let most of the sun through: a December crown stops much less than a June one
  const kahl = [{ ...baum[0], dicht: 0.3 }],
    dz = S.punkt(0, 14, DEZ, baum),
    dk = S.punkt(0, 14, DEZ, kahl);
  const dfrei = S.punkt(0, 14, DEZ, []);
  assert.ok(dz.h < dfrei.h - 0.8 && dk.h > dz.h + 0.4 && dk.h < dfrei.h, 'December: free ' + dfrei.h + ', bare ' + dk.h + ', in leaf ' + dz.h);
});

test('the map says what a place says, cell by cell', () => {
  const R = S.raster([[-10, -10], [10, -10], [10, 10], [-10, 10]], { zelle: 1, rand: 2 }),
    H = WAND.concat([{ art: 'krone', x: 5, y: -5, c: { zb: 2, zc: 4.5, a: 2.5, r: 2.2, tr: 0.15 }, dicht: 0.9 }]);
  assert.equal(R.nx, 24);
  assert.equal(R.ny, 24);
  assert.equal(R.innen[12 * 24 + 12], 1, 'a cell in the plot');
  assert.equal(R.innen[0], 0, 'a corner of the margin is farther than 2 m');
  assert.equal(R.innen[12 * 24 + 1], 2, 'a cell of the margin');
  for (const tag of [JUNI, MAERZ, DEZ]) {
    const K = S.karte(R, H, tag);
    for (const [i, j] of [[12, 12], [12, 14], [12, 16], [6, 9], [17, 7], [3, 20], [20, 3]]) {
      const x = R.x0 + (i + 0.5) * R.st,
        y = R.y0 + (j + 0.5) * R.st,
        p = S.punkt(x, y, tag, H);
      near(K.h[j * R.nx + i], p.h, 1e-3, `cell ${i},${j} on ${tag.d}.${tag.m}`);
      near(S.wert(K, x, y), p.h, 1e-3, 'wert');
    }
    assert.ok(K.max > 0 && K.schritte > 40);
  }
  assert.equal(S.wert(S.karte(R, H, JUNI), 50, 50), null, 'outside the map');
});

test('the sentence for a click and the times', () => {
  const p = { h: 6.43, max: 15.2, text: '9:10–15:40', tag: JUNI };
  assert.equal(S.satz(p), 'Hier 6,5 h Sonne am 21. Juni (9:10–15:40)');
  assert.equal(S.satz({ h: 7.1, max: 15, text: '7:00–9:30, 11:10–15:40' }, JUNI), 'Hier 7 h Sonne am 21. Juni (7:00–9:30, 11:10–15:40)');
  assert.equal(S.satz({ h: 0.1, max: 7, text: '' }, DEZ), 'Hier kaum Sonne am 21. Dezember');
  assert.equal(S.hm(9 + 1 / 6), '9:10');
  assert.equal(S.hm(15 + 40 / 60), '15:40');
  // the times are on the step grid: the morning starts at sunrise (to 10 minutes) when nothing is in the way
  const frei = S.punkt(0, 0, JUNI, []),
    dl = GPSUN.dayLight(2026, 6, 21);
  assert.equal(frei.zeiten.length, 1);
  assert.ok(frei.zeiten[0][0] >= dl.rise && frei.zeiten[0][0] < dl.rise + 1, 'from about sunrise ' + frei.text);
  assert.match(frei.text, /^[45]:\d0–2[01]:\d0$/);
});

test('the obstacles of the garden: the pavilion by phase, leaves by month, planned things, plants that grow', () => {
  const site = {
    boundary: [[-20, -20], [20, -20], [20, 20], [-20, 20]],
    buildings: [
      { key: 'pavillon', name: 'Pavillon', h: 7.2, foot: [[-1, -1.05], [6.9, -1.05], [6.9, 5.05], [-1, 5.05]] },
      { key: 'bungalow', name: 'Bungalow', h: 3.3, foot: [[8, 8], [13, 8], [13, 13], [8, 13]] },
    ],
    trees: [[-10, 10, 3, 9], [-12, -12, 2, 6, 'Fichte']],
  };
  const hoch = q => Math.max(...q.pts.map(p => p[2]));
  const ph = n => S.hindernisse({ site, phase: n, monat: 6 }).filter(q => q.art === 'koerper');
  assert.equal(hoch(ph(0)[0]), 2.4, 'phase 0: the old garage on the slab');
  assert.equal(ph(0)[0].name, 'Alte Garage');
  assert.equal(ph(3).length, 1, 'phase 3: only the bungalow (the piles cast no shade)');
  assert.equal(hoch(ph(7)[0]), 3, 'phase 7: one storey');
  assert.equal(hoch(ph(20)[0]), 7.2, 'phase 20: the whole pavilion');
  const kr = m => S.hindernisse({ site, monat: m }).filter(q => q.art === 'krone');
  assert.ok(kr(6)[0].dicht > 0.85 && kr(12)[0].dicht < 0.4, 'a deciduous crown: in leaf in June, bare in December');
  assert.ok(kr(12)[1].dicht > 0.85, 'a spruce keeps its needles');
  // planned: a sauna with a porch and a hedge shade; a lawn does not
  const items = [
    { id: 1, typ: 'sauna-veranda', x: 0, y: -10, az: 270, o: {} },
    { id: 2, typ: 'hecke', x: 10, y: -10, az: 0, o: {} },
    { id: 3, typ: 'rasen', x: 0, y: 10, az: 0, o: {} },
    { id: 4, typ: 'pergola', x: -10, y: 0, az: 0, o: {} },
  ];
  const H = S.hindernisse({ items, bau: it => GBBAU.build(it.typ, it.o) });
  assert.deepEqual(H.map(q => q.name), ['Sauna mit Ruheveranda', 'Schnitthecke', 'Pergola']);
  assert.ok(Math.abs(hoch(H[0]) - GBBAU.build('sauna-veranda', {}).facts.first) < 1e-9, 'the sauna up to its ridge');
  assert.ok(H[0].pts.some(p => p[2] === 0), 'a house stands on the ground');
  assert.ok(H[2].pts.every(p => p[2] > 2) && H[2].dicht < 0.6, 'a pergola: a roof of slats on posts');
  assert.equal(H[1].dicht, 0.92);
  // the sauna takes the sun north of it in March
  const ohne = S.punkt(0, -6.5, MAERZ, []),
    mit = S.punkt(0, -6.5, MAERZ, H);
  assert.ok(mit.h < ohne.h - 3, 'north of the sauna ' + mit.h + ' < ' + ohne.h);
  // a planned apple tree: young it shades little, in 20 years much more
  const MINI = JSON.parse(fs.readFileSync(new URL('./fixtures/gplan_mini.json', import.meta.url), 'utf8')),
    apfel = GPMODEL.index(MINI).byId.get('apfel-test'),
    alt = n => S.hindernisse({ pflanzen: [{ x: 0, y: 0, p: apfel, age: n, seed: 1 }], monat: 6 });
  assert.equal(S.hindernisse({ pflanzen: [{ x: 0, y: 0, p: apfel, age: null, seed: 1 }] }).length, 0, 'planned for later: nothing yet');
  const r0 = alt(0)[0].c.r,
    r20 = alt(20)[0].c.r;
  assert.ok(r20 > r0 * 3, 'the crown grows ' + r0 + ' → ' + r20);
  const R = S.raster([[-12, -12], [12, -12], [12, 12], [-12, 12]], { rand: 0 }),
    summe = K => K.h.reduce((s, v) => s + v, 0),
    k0 = S.karte(R, alt(0), JUNI),
    k10 = S.karte(R, alt(10), JUNI),
    k20 = S.karte(R, alt(20), JUNI);
  assert.ok(summe(k0) > summe(k10) && summe(k10) > summe(k20), 'more shade with every decade');
});

test('the picture: a pixel per cell, north up, grey-blue to orange, nothing outside the plot', () => {
  const R = S.raster([[0, 0], [4, 0], [4, 3], [0, 3]], { zelle: 1, rand: 2 }),
    K = { ...R, h: new Float32Array(R.nx * R.ny) };
  K.h.forEach((_, c) => (K.h[c] = (c % R.nx) * 3));
  const B = S.bild(K, { alpha: 0.6 });
  assert.equal(B.w, 8);
  assert.equal(B.h, 7);
  assert.equal(B.data.length, R.nx * R.ny * 4);
  const px = (i, j) => Array.from(B.data.slice((j * B.w + i) * 4, (j * B.w + i) * 4 + 4));
  // the south-west cell of the plot (i 2, j 2) is row 7 − 1 − 2 of the picture
  const sw = px(2, 4);
  assert.ok(sw[3] === Math.round(255 * 0.6), 'inside: the full alpha ' + sw);
  assert.ok(px(1, 4)[3] > 0 && px(1, 4)[3] < sw[3], 'the margin fades');
  assert.equal(px(0, 6)[3], 0, 'the corner farther than the margin is empty');
  const kalt = S.farbe(1),
    warm = S.farbe(9);
  assert.ok(kalt[2] > kalt[0] && warm[0] > warm[2] + 120, 'grey-blue little sun, orange much: ' + kalt + ' / ' + warm);
  assert.deepEqual(S.farbe(20), S.farbe(10));
  assert.match(S.verlauf(), /^linear-gradient\(90deg,rgb\(/);
});

test('budget: the whole real plot with today’s buildings and trees, planned things and plants, a June day in ≤ 300 ms', () => {
  const S0 = JSON.parse(fs.readFileSync(new URL('../../site.json', import.meta.url), 'utf8'));
  const rc = r => {
    const a = (r.az * Math.PI) / 180, c = Math.sin(a), s = Math.cos(a);
    return [[-r.hx, -r.hy], [r.hx, -r.hy], [r.hx, r.hy], [-r.hx, r.hy]].map(([lx, ly]) => [r.c[0] + lx * c - ly * s, r.c[1] + lx * s + ly * c]);
  };
  const buildings = [{ key: 'pavillon', name: 'Pavillon', h: 7.2, foot: rc({ c: [2.95, 2], az: 90, hx: 3.95, hy: 3.05 }) }];
  for (const [k, b] of Object.entries(S0.bld)) buildings.push({ key: k, name: k, h: 3, foot: rc({ c: b.c, az: b.az, hx: b.L / 2, hy: b.W / 2 }) });
  buildings.push({ key: 'garage', name: 'Garage', h: 2.4, foot: S0.garage });
  const site = { boundary: S0.garden, buildings, trees: S0.trees };
  const items = [
    { id: 1, typ: 'sauna-veranda', x: 8, y: -29, az: 270, o: {} },
    { id: 2, typ: 'schuppen', x: -8.3, y: -15, az: 0, o: {} },
    { id: 3, typ: 'hecke', x: 0, y: -40, az: 0, o: {} },
    { id: 4, typ: 'pergola', x: 2, y: -20, az: 90, o: {} },
    { id: 5, typ: 'hochbeet', x: 10, y: 14, az: 0, o: {} },
    { id: 6, typ: 'gewaechshaus', x: -6, y: 0, az: 0, o: {} },
  ];
  const MINI = JSON.parse(fs.readFileSync(new URL('./fixtures/gplan_mini.json', import.meta.url), 'utf8')),
    db = GPMODEL.index(MINI),
    pflanzen = [];
  for (let i = 0; i < 12; i++) pflanzen.push({ x: -8 + (i % 4) * 5, y: -35 + Math.floor(i / 4) * 9, p: db.list[i % db.list.length], age: 20, seed: i });
  const H = S.hindernisse({ site, phase: 20, items, bau: it => GBBAU.build(it.typ, it.o), pflanzen, monat: 6 });
  assert.ok(H.length >= 40, 'obstacles ' + H.length);
  const t0 = performance.now(),
    R = S.raster(site.boundary, { zelle: 1, rand: 5 }),
    tR = performance.now() - t0;
  const ms = [];
  let K = null;
  for (let i = 0; i < 3; i++) {
    const t = performance.now();
    K = S.karte(R, H, JUNI);
    ms.push(performance.now() - t);
  }
  ms.sort((a, b) => a - b);
  console.log(`# sun map: ${R.nx}×${R.ny} cells (${R.zellen} in plot + margin), ${K.schritte} steps, ${H.length} obstacles, ${K.schatten} shadows; raster ${tR.toFixed(1)} ms, map ${ms.map(v => v.toFixed(1)).join(' / ')} ms`);
  assert.ok(R.zellen > 2500 && R.zellen < 6000, 'cells ' + R.zellen);
  assert.ok(ms[1] <= 300, 'a June day for the whole plot: ' + ms[1].toFixed(1) + ' ms');
  // sense: the open lawn in the middle of the long garden gets most of the day, inside the bungalow nothing
  const hs = Array.from(K.h).filter((v, c) => R.innen[c] === 1).sort((a, b) => a - b);
  assert.ok(hs[hs.length - 1] > K.max - 0.2, 'somewhere the whole day: ' + hs[hs.length - 1] + ' of ' + K.max);
  assert.ok(hs[0] < 0.5, 'somewhere (under a roof) nothing: ' + hs[0]);
  const b = S0.bld.bungalow;
  assert.ok(S.wert(K, b.c[0], b.c[1]) < 0.01, 'under the bungalow');
});

test('season at one click: the next such day from today', () => {
  const e = (y, m, d) => Date.UTC(y, m - 1, d) / 864e5;
  assert.equal(S.naechster(e(2026, 12, 9), 1, 15), e(2027, 1, 15), 'winter after 9 December: next January');
  assert.equal(S.naechster(e(2026, 12, 9), 6, 21), e(2027, 6, 21), 'summer after December: next June');
  assert.equal(S.naechster(e(2026, 3, 1), 4, 15), e(2026, 4, 15), 'spring in March: this April');
  assert.equal(S.naechster(e(2026, 6, 21), 6, 21), e(2026, 6, 21), 'the day itself');
  assert.equal(S.naechster(e(2026, 10, 11), 10, 10), e(2027, 10, 10), 'a day after: next year');
});
