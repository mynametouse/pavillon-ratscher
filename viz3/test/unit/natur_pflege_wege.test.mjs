// v25-pflege: ways to less work (pflege/pf_wege.js), where on the lawn they can be (pf_ort.js), what they cost (pf_kit.js) – pure, on the real plot and a generated garden.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBIDEEN } from '../../src/gbau/gb_ideen.js';
import { GPMODEL } from '../../src/gplan/gplan_model.js';
import { PFAUF } from '../../src/pflege/pf_aufwand.js';
import { PFKIT } from '../../src/pflege/pf_kit.js';
import { PFORT } from '../../src/pflege/pf_ort.js';
import { PFPLAN } from '../../src/pflege/pf_plan.js';
import { PFWEGE } from '../../src/pflege/pf_wege.js';

const HIER = path.dirname(fileURLToPath(import.meta.url)),
  F = JSON.parse(fs.readFileSync(path.join(HIER, 'fixtures/garten_site_echt.json'), 'utf8')),
  J = f => JSON.parse(fs.readFileSync(path.join(HIER, '../../extra/pflanzen/dist/gartenplaner', f), 'utf8')),
  DB = GPMODEL.index({ pflanzen: J('pflanzen.json'), regeln: J('regeln.json'), gilden: J('gilden.json') });
const segD = (x, y, a, b) => {
  const u = b[0] - a[0],
    v = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1)));
  return Math.hypot(a[0] + u * t - x, a[1] + v * t - y);
};
const linie = (L, x, y) => {
  let d = Infinity;
  for (let i = 0; i + 1 < L.length; i++) d = Math.min(d, segD(x, y, L[i], L[i + 1]));
  return d;
};
const S = {
  boundary: F.boundary,
  buildings: F.buildings,
  paths: F.paths,
  pathW: F.pathW,
  trees: F.trees,
  brook: (x, y) => linie(F.bach.line, x, y),
};
const KLEIN = F.klein.map(k => ({ P: k.P, rand: 0.6, ort: /feuer|tisch|bank/.test(k.key) }));
const HEUTE = {
  gras: 1200,
  kante: 200,
  obst: 2,
  hecke: 47,
  laub: 375,
  wand: 113,
  rinne: 24,
  glas: 1.8,
  glashaus: 1,
  moebel: 3,
};
const heute = () => ({
  items: [],
  plants: [],
  heute: Object.assign({}, HEUTE),
  wer: 'wochenende',
  geraete: [],
  gewohnt: [],
});
const kit = E =>
  PFKIT.neu({
    S,
    belegt: () =>
      KLEIN.concat(
        E.items
          .filter(i => i.x !== undefined)
          .map(i => ({ P: GBREGELN.grundriss(i, GBBAU.build(i.typ, i.eigen)), rand: 0.5 }))
      ),
    orte: () => F.doors.map(d => [d.ax, d.ay, 2]),
  });
const garten = (thema, seed) => {
  const I = GBIDEEN.erzeuge({ site: F, db: DB, thema, seed, dichte: 0.6, zeit: 1e9 }),
    items = I.items.map((it, i) => PFKIT.eintrag(Object.assign({ id: i + 1 }, it), GBBAU.build(it.typ, it.o || {})));
  return Object.assign(heute(), {
    items,
    plants: I.pflanzen.map(q => ({ p: DB.byId.get(q.id), x: q.x, y: q.y, seed: GPMODEL.seedOf(q), ab: 0, alt: 0 })),
    geraete: PFPLAN.team(items),
  });
};

test('a meadow lies where nobody walks: off the houses, the ways, the brook, the seats; soft, and never the whole lawn', () => {
  const R = PFORT.raster(S, KLEIN, { orte: F.doors.map(d => [d.ax, d.ay, 2]) });
  assert.ok(R.gras > 900 && R.gras < 1500, `lawn ${R.gras} m²`);
  assert.ok(R.m2 < R.gras);
  for (const a of [0.3, 0.6]) {
    const W = PFORT.wiesen(R, a, 3);
    assert.ok(W.length >= 1 && W.length <= 3);
    const m2 = W.reduce((s, w) => s + w.m2, 0);
    assert.ok(m2 > 60 && m2 < R.gras * 0.75, `${a}: ${m2}`);
    for (const w of W) {
      const o = GBKAT.opts('wiese-frei', w.o),
        P = GBFORM.welt(w, GBFORM.umriss(o.f));
      assert.ok(o.f && o.f.zu && o.f.p.length >= 4 && o.f.p.length <= 24, 'a few points one can take hold of');
      for (const [x, y] of P) {
        assert.ok(GBFORM.drin(S.boundary, x, y), 'on the plot');
        assert.ok(S.brook(x, y) > 1.2);
        for (const b of S.buildings) assert.ok(PFORT.zu(b.foot, x, y) > 0.6, `${b.key} ${PFORT.zu(b.foot, x, y)}`);
        for (const L of S.paths) assert.ok(linie(L, x, y) > 0.35, 'the way keeps its short grass');
        for (const k of KLEIN) assert.ok(PFORT.zu(k.P, x, y) > 0.1);
      }
    }
  }
  assert.deepEqual(PFORT.wiesen(R, 0.6, 3), PFORT.wiesen(R, 0.6, 3), 'the same every time');
  const e = PFORT.ecke(R, 1.8, 1.4);
  assert.ok(e && GBFORM.drin(S.boundary, e.x, e.y));
});

test('today: nature first, then the clever small thing, then the device; every way says what it saves here', () => {
  const E = heute(),
    K = kit(E),
    R = PFAUF.rechne(E),
    L = PFWEGE.liste(E, R, K);
  const art = L.map(w => PFWEGE.RANG[w.art]);
  assert.deepEqual(
    art,
    art.slice().sort((a, b) => a - b)
  );
  for (const id of ['wiese', 'seltener', 'laub', 'oeffner', 'maeher'])
    assert.ok(
      L.some(w => w.id === id),
      id
    );
  assert.ok(L.filter(w => w.zu === 'rasen').length >= 3);
  for (const w of L) {
    assert.ok(w.h >= 0.4 && w.satz.endsWith('.') && w.satz.length < 190, `${w.id}: ${w.h} ${w.satz}`);
    assert.ok(w.preis[0] <= w.preis[1] && w.preis[0] >= 0, w.id);
    const R2 = PFAUF.rechne(PFWEGE.nach(E, w.tun, K));
    assert.ok(Math.abs(R.h - R2.h - w.h) < 1e-9, w.id + ': the difference of two reckonings');
  }
  const wiese = L.find(w => w.id === 'wiese'),
    E2 = PFWEGE.nach(E, wiese.tun, K);
  assert.ok(E2.heute.gras < E.heute.gras - 200 && E2.items.every(it => it.typ === 'wiese-frei'));
  // a habit is known afterwards and can be taken back
  const E3 = PFWEGE.nach(E, L.find(w => w.id === 'seltener').tun, K);
  assert.ok(PFWEGE.liste(E3, PFAUF.rechne(E3), K).find(w => w.id === 'seltener').an);
});

test('a kitchen garden: drip lines on every bed, things exchanged one for one, nothing offered that the catalogue does not know', () => {
  const E = garten('selbstversorger', 3),
    K = kit(E),
    R = PFAUF.rechne(E),
    L = PFWEGE.liste(E, R, K),
    beete = E.items.filter(it => /^(gemuese|hochbeet|fruehbeet|gewaechshaus)$/.test(it.typ)).length,
    t = PFWEGE.eins('tropf', E, R, K);
  if (t) assert.equal(t.tun.dazu.filter(d => d.typ === 'vs-tropf').length, beete);
  for (const w of L) {
    for (const d of w.tun.dazu || []) {
      assert.ok(GBKAT.typ(d.typ), d.typ);
      assert.ok(GBKAT.opts(d.typ, d.o), w.id);
      assert.ok(Number.isFinite(d.x) && Number.isFinite(d.y) && Number.isFinite(d.az), w.id);
    }
    if (w.tun.weg) assert.equal(w.tun.weg.length, w.tun.dazu.length, w.id);
  }
});

test('so much time we have: the cheapest bundle that is enough, nothing in it that is not needed, and honest when it is not enough', () => {
  for (const E of [heute(), garten('wellness', 3)]) {
    const K = kit(E),
      R = PFAUF.rechne(E),
      L = PFWEGE.liste(E, R, K),
      T = PFWEGE.leiter(E, R, K, L);
    for (let i = 1; i < T.length; i++) assert.ok(T[i].woche <= T[i - 1].woche + 1e-9 && T[i].h < T[i - 1].h);
    assert.deepEqual(PFWEGE.fuer(T, E, R, K, 8).L, [], 'there is time enough');
    const ende = T[T.length - 1].woche;
    let teuer = -1;
    for (const z of [R.woche * 0.85, R.woche * 0.75, ende + 0.03]) {
      const F = PFWEGE.fuer(T, E, R, K, z);
      assert.ok(F.reicht && F.woche <= z + 0.021, `${z}: ${F.woche}`);
      for (const w of F.L) {
        const M = F.L.filter(q => q !== w);
        if (M.length)
          assert.ok(
            PFAUF.rechne(M.reduce((e, q) => PFWEGE.nach(e, q.tun, K), E)).woche > z + 0.02,
            w.id + ' is not needed'
          );
      }
      assert.ok(F.preis[1] >= teuer, 'less time costs more');
      teuer = F.preis[1];
    }
    const N = PFWEGE.fuer(T, E, R, K, 0.05);
    assert.ok(!N.reicht && N.L.length >= 2 && N.woche < R.woche);
  }
});

test('the adviser agrees: drip lines lie in their beds, the places found keep five metres from the brook', () => {
  const E = heute(),
    setze = (typ, w, d, o = {}) => {
      const p = PFORT.ecke(kit(E).raster(), w, d, { sonne: true });
      assert.ok(p && S.brook(p.x, p.y) > 5.2, typ + ' ' + (p && S.brook(p.x, p.y)));
      assert.ok(!S.trees.some(t => Math.hypot(t[0] - p.x, t[1] - p.y) < t[2] * 0.5), typ + ' not under a tree');
      E.items.push(PFKIT.eintrag({ id: E.items.length + 1, typ, x: p.x, y: p.y, az: p.az, o }, GBBAU.build(typ, o)));
    };
  setze('gemuese', 6.4, 2, { w: 6, d: 1.6 });
  setze('hochbeet', 2.4, 1.6);
  const K = kit(E),
    w = PFWEGE.eins('tropf', E, PFAUF.rechne(E), K, true);
  assert.equal(w.tun.dazu.filter(d => d.typ === 'vs-tropf').length, 2);
  for (const d of w.tun.dazu)
    E.items.push(
      PFKIT.eintrag({ id: E.items.length + 1, typ: d.typ, x: d.x, y: d.y, az: d.az, o: d.o }, GBBAU.build(d.typ, d.o))
    );
  const W = GBREGELN.check(
    E.items.map(it => ({
      id: it.id,
      typ: it.typ,
      x: it.x,
      y: it.y,
      az: it.az,
      o: it.eigen,
      B: GBBAU.build(it.typ, it.eigen),
    })),
    Object.assign({ ditch: 2 }, S),
    {}
  );
  assert.deepEqual(
    W.filter(q => q.lvl === 'warn').map(q => q.text),
    []
  );
});
