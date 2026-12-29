// V42: a thing of the planner for every place of the film, set where the film has it and found there again (fert/fert_platz.js, fert_mod_platz.js, fert_typen.js, fert_dach.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FBRETT } from '../../src/fert/fert_brett.js';
import { FDACH } from '../../src/fert/fert_dach.js';
import { FHALLE } from '../../src/fert/fert_halle.js';
import { FMPLATZ } from '../../src/fert/fert_mod_platz.js';
import { FZELLE } from '../../src/fert/fert_mod_zelle.js';
import { FPLATZ } from '../../src/fert/fert_platz.js';
import { FSTATION } from '../../src/fert/fert_station.js';
import { FABLAUF } from '../../src/fert/fert_ablauf.js';
import { FVORSCHLAG } from '../../src/fert/fert_vorschlag.js';
import { WPREIN } from '../../src/werk/platz_rein.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBBUDGET } from '../../src/gbau/gb_budget.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import '../../src/gbau/gb_innen.js';
for (const s of ['leim', 'saege', 'tisch', 'oel', 'laser', 'packen', 'arm', 'fraese', 'idee', 'teilen', 'handfraes'])
  await import(`../../src/fert/fert_st_${s}.js`);
const SITE = JSON.parse(fs.readFileSync(new URL('./fixtures/garten_site0.json', import.meta.url), 'utf8')),
  P = { x: -1.5, y: -34.1, az: 180 }, // the mill there
  B = FBRETT.ok({ l: 398, b: 250, h: 30, holz: 'raeucher', gravur: 'Name', rille: true, unten: 'schweizer' }),
  sperr = SITE.trees
    .filter(t => Math.hypot(t[0] - P.x, t[1] - P.y) < 30)
    .map(t => (q => ({ x: q[0], y: q[1], az: 0, w: 0.8, d: 0.8 }))(WPREIN.lokal(P, t[0], t[1])));
const STUFEN = [...FABLAUF.STUFEN, FABLAUF.GANZ, FABLAUF.PLATZ].map(st => {
  const F = FVORSCHLAG.folge(B, st.wege);
  return { st, F, plan: FHALLE.plan(F, { stufe: st.id, sperr, arm: st.wege.wenden === 'arm' }) };
});
const masse = q => GBKAT.typ(q.typ).masch.masse(GBKAT.opts(q.typ, q.o));
// a thing in the frame of the mill as the garden has it
const imGarten = q => {
  const p = WPREIN.welt(P, q.x, q.y);
  return { x: p[0], y: p[1], az: WPREIN.n360(P.az + q.az) };
};

test('every place and every scene of the film has a thing of the planner, with a price, a size and words', () => {
  for (const [id, O] of Object.entries(FHALLE.ORT)) {
    if (O.aussen || id === 'saege' || id === 'trommel' || id === 'kreis') continue;
    assert.ok(GBKAT.typ(O.typ), `${id}: no thing ${O.typ}`);
    for (const key of Object.keys(O.szenen)) {
      const [szene, weg = ''] = key.split(':');
      if (szene === 'zelle') continue; // (the cell itself: its arm)
      const L = FPLATZ.dinge({ ort: id, szene, weg }, { leimen: 'zwingen' });
      assert.ok(L.length && !L[0].nur && !L[0].mit, `${id} ${key}: nothing to set there`);
      for (const e of L) {
        const T = GBKAT.typ(e.typ);
        assert.ok(T && T.masch && T.text.length > 30 && T.masch.technik({}).preis[1] > 0, e.typ);
        for (const [k, v] of Object.entries(e.o))
          assert.equal(String(GBKAT.opts(e.typ, e.o)[k]), v, `${e.typ} knows no ${k}: ${v}`);
      }
    }
  }
  // and the other way round: no entry without its scene
  for (const key of Object.keys(FPLATZ.DING)) {
    const szene = key.replace(/^[a-z]+\//, '').split(':')[0];
    assert.ok(/^(film|filmarm|park)$/.test(szene) || /^park/.test(key) || FSTATION.L.some(s => s.id === szene), key);
  }
});

test('the middle of every thing is the middle of the ground its nets take in the frame of the scene', () => {
  for (const id of [
    'fert-schleifbank',
    'fert-oeltisch',
    'fert-waesserhaube',
    'fert-raeucherschrank',
    'fert-fraestisch',
    'fert-fraesplatz',
    'fert-leimplatz',
    'fert-rollwagen',
    'fert-hubtisch',
    'fert-palette',
    'fert-laser',
    'fert-tauchbad',
    'fert-kamera',
  ]) {
    const T = GBKAT.typ(id),
      W = (T.wahl || []).reduce((L, w) => L.flatMap(o => w.opt.map(q => ({ ...o, [w.k]: q.id }))), [{}]);
    for (const o of W) {
      const m = masse({ typ: id, o }),
        b = [9, -9, 9, -9, 9, -9];
      for (const p of GBBAU.build(id, GBKAT.opts(id, o)).parts) {
        const a = p.t === 'netz' ? p.pos : null;
        if (a) for (let i = 0; i < a.length; i++) ((b[2 * (i % 3)] = Math.min(b[2 * (i % 3)], a[i])), (b[2 * (i % 3) + 1] = Math.max(b[2 * (i % 3) + 1], a[i]))); // prettier-ignore
        if (p.mw) for (let j = 0; j < 3; j++) ((b[2 * j] = Math.min(b[2 * j], p.mw.a[2 * j])), (b[2 * j + 1] = Math.max(b[2 * j + 1], p.mw.a[2 * j + 1]))); // prettier-ignore
      }
      const rampe = id === 'fert-raeucherschrank' ? 0.4 : 0, // (one steps over it)
        luft = [b[0] + m.w / 2, m.w / 2 - b[1], b[2] + m.d / 2, m.d / 2 - b[3] + rampe, m.h - b[5]];
      assert.ok(
        luft.every(v => v > -0.03 && v < 0.1),
        `${id} ${JSON.stringify(o)}: ${luft.map(v => v.toFixed(2))}`
      );
    }
  }
});

test('a stage set up: once for every place, nothing in anything else, and the film finds each thing where it has put it', () => {
  for (const { st, F, plan } of STUFEN) {
    const L = FPLATZ.stelle(plan, F, st.wege);
    for (const was of ['bretter', 'block']) {
      const [x, y, az] = plan.park[was];
      for (const e of FPLATZ.dinge('park:' + was)) if (was === 'bretter' || st.id !== 'heute') L.push({ typ: e.typ, o: e.o, ort: was, ...FPLATZ.da({ x, y, az }, e) }); // prettier-ignore
    }
    const orte = new Set(plan.L.filter(e => !e.aussen && !/^(saege|trommel|kreis)$/.test(e.id)).map(e => e.id));
    for (const id of orte) assert.ok(L.some(q => q.ort === id || (id === 'arm' && q.typ === 'fert-arm')), `${st.id}: nothing at ${id}`); // prettier-ignore
    assert.equal(
      L.filter(q => q.typ === 'fert-arm').length,
      orte.has('arm') || st.wege.wenden === 'arm' ? 1 : 0,
      st.id + ': one arm'
    );
    const E = L.map((q, i) => ({ key: 'n' + i, name: q.typ, ...imGarten(q), ...masse(q), freiR: GBKAT.typ(q.typ).masch.frei(GBKAT.opts(q.typ, q.o)).flaechen })), // prettier-ignore
      r = e => WPREIN.viereck(e, [-e.w / 2, e.w / 2, -e.d / 2, e.d / 2]);
    for (let i = 0; i < E.length; i++)
      for (let j = 0; j < i; j++)
        assert.ok(WPREIN.schnitt(r(E[i]), r(E[j])) < 0.02, `${st.id}: ${E[i].name} stands in ${E[j].name}`);
    // (the magazine stands behind the arm: there only the arm reaches)
    assert.deepEqual(
      WPREIN.eng(E)
        .filter(w => !/fert-magazin/.test(w.text))
        .map(w => w.text),
      [],
      st.id
    );
    // … the garden rounds to a centimetre
    const rund = v => Math.round(v * 100) / 100,
      S = FPLATZ.suche(
        F,
        st.wege,
        L.map((q, i) => ({
          key: 'g:' + i,
          typ: q.typ,
          o: GBKAT.opts(q.typ, q.o),
          x: rund(q.x),
          y: rund(q.y),
          az: q.az,
        }))
      );
    for (const id of orte) {
      if (id === 'arm') continue; // (it goes with the router)
      const a = plan.ort[id],
        q = S.fest[id];
      assert.ok(q, `${st.id}: ${id} not found again`);
      assert.ok(
        Math.hypot(q.x - a.x, q.y - a.y) < 0.011 && Math.abs(((q.az - a.az + 540) % 360) - 180) < 0.01,
        `${st.id} ${id}`
      );
    }
    assert.equal(FPLATZ.stelle(plan, F, st.wege, S.dinge).length, 0, st.id + ': set twice nothing comes twice');
  }
});

test('the cell of the arm: its parts stand where the ground plan keeps the ground for them, and go where the arm goes', () => {
  const O = FHALLE.ORT.arm,
    mitte = r => [(r[0] + r[1]) / 2, (r[2] + r[3]) / 2],
    nah = (a, b) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-9, `${a} / ${b}`);
  nah(FZELLE.HEBER, mitte(O.heber));
  nah([FZELLE.AB.x, 0], [mitte(O.ablage)[0], 0]);
  const wege = FABLAUF.STUFEN.find(s => s.id === 'linie').wege,
    E = FPLATZ.dinge('arm_schleif', wege),
    platz = { dock: O.dock, halter: O.halter, heber: [O.heber[0], O.heber[1], O.heber[2], O.ablage[3]] };
  assert.deepEqual(E.map(e => e.typ + (e.o.teil || '')), ['fert-arm', 'fert-armplatzdock', 'fert-armplatzhalter', 'fert-armplatzheber', 'fert-tauchbad', 'fert-laser']); // prettier-ignore
  for (const e of E.slice(1)) {
    const m = masse(e),
      q = e.az % 180 ? [m.d, m.w] : [m.w, m.d],
      r = platz[e.o.teil] || O.park,
      luft = [e.x - q[0] / 2 - r[0], r[1] - e.x - q[0] / 2, e.y - q[1] / 2 - r[2], r[3] - e.y - q[1] / 2];
    assert.ok(
      luft.every(v => v > -0.05),
      `${e.typ} ${e.o.teil || ''}: ${luft.map(v => v.toFixed(2))}`
    );
  }
  // no bath without the way that dips
  assert.equal(FPLATZ.dinge('arm_schleif', { ...wege, oelen: 'regal', gravur: 'stempel' }).length, 4);
  // it stands beside the router with the arm: found there, each part as what it is
  const st = STUFEN.find(q => q.st.id === 'linie'),
    L = FPLATZ.stelle(st.plan, st.F, wege).map((q, i) => ({ ...q, key: 'g:' + i, o: GBKAT.opts(q.typ, q.o) })),
    S = FPLATZ.suche(st.F, wege, L.slice().reverse());
  for (const [i, e] of E.entries()) {
    const t = L.find(q => q.key === S.dinge[i ? 'arm+' + i : 'arm']);
    assert.ok(t && t.typ === e.typ && (!e.o.teil || t.o.teil === e.o.teil), `${e.typ} ${e.o.teil || ''}`);
  }
});

test('whoever moves a machine finds the scene at its new place, whoever has another one of that kind as well', () => {
  const F = [{ ort: 'oel', szene: 'oelregal', weg: '' }],
    w = { oelen: 'regal' },
    t = { key: 'g:1', typ: 'fert-oeltisch', o: { mit: 'regal' }, x: 2, y: 3, az: 90 },
    q = FPLATZ.suche(F, w, [t]).fest.oel,
    e = FPLATZ.dinge(F[0], w)[0];
  assert.equal(q.az, 90);
  assert.ok(Math.hypot(FPLATZ.da(q, e).x - 2, FPLATZ.da(q, e).y - 3) < 1e-9);
  // the rack alone: the place is laid round it
  const r = FPLATZ.suche(F, w, [{ key: 'g:2', typ: 'ws-trockenregal', o: {}, x: 5, y: 0, az: 0 }]).fest.oel;
  assert.deepEqual([r.x, r.y, r.az], [3.8, 0, 0]);
  // one's own router somewhere else: magazine and arm come to it
  const st = FABLAUF.STUFEN.find(s => s.id === 'zelle'),
    G = FVORSCHLAG.folge(B, st.wege),
    S = FPLATZ.suche(G, st.wege, [{ key: 'g:3', typ: 'fert-fraese', o: {}, x: -4, y: 9, az: 270 }]),
    plan = FHALLE.plan(G, { stufe: 'zelle', arm: true, fest: S.fest }),
    L = FPLATZ.stelle(plan, G, st.wege, S.dinge);
  assert.ok(!L.some(v => v.typ === 'fert-fraese'));
  const a = L.find(v => v.typ === 'fert-arm'),
    d = WPREIN.lokal({ x: -4, y: 9, az: 270 }, a.x, a.y);
  assert.ok(Math.hypot(d[0] - FPLATZ.ZELLE.arm[1], d[1] - FPLATZ.ZELLE.arm[0]) < 3, JSON.stringify(d));
});

test('a roof: over all that needs one, over no trunk, no post in a machine, and it costs what the planner says at most', () => {
  for (const [w, d] of [
    [2.5, 2],
    [3.5, 2.9],
    [4.7, 3.75],
    [6.2, 5.5],
    [8.2, 4],
    [9.8, 5.2],
    [11.2, 5.5],
    [12, 5.5],
  ]) {
    // prettier-ignore
    const o = GBBUDGET.solide('werkschuppen', { w, d, h: 2.4, zu: 'dach', licht: 'eins', boden: 'kies' }),
      p = GBLISTE.summe(GBBAU.build('werkschuppen', GBKAT.opts('werkschuppen', o))).alles,
      [a, b] = FDACH.eur(w, d);
    assert.ok(Math.abs(b / p - 1) < 0.13, `${w} × ${d}: ${b} € here, ${p} € in the planner's list`);
    assert.ok(a < b && a / w / d > 40, `${w} × ${d}: ${a} €`);
  }
  // two machines side by side, a trunk behind them, a roof that stands there
  const R = [[0, 2, 0, 1.5], [2.3, 4, 0, 1.6]], // prettier-ignore
    D = FDACH.decke(R, { moebel: R, baum: [[1, 3]], da: [[-3, -0.2, -1, 2]] });
  assert.equal(D.length, 1);
  assert.ok(
    FDACH.unter([0, 4, 0, 1.6], [D[0].r]) > 0.97 && D[0].r[3] <= 2.6 && D[0].r[0] >= -0.2 - 0.02,
    JSON.stringify(D)
  );
  assert.ok(D[0].w >= 2.5 && D[0].d >= 2);
  for (const [x, y] of FDACH.pfosten(D[0].w, D[0].d)) assert.ok(!R.some(r => D[0].x + x > r[0] && D[0].x + x < r[1] && D[0].y + y > r[2] && D[0].y + y < r[3])); // prettier-ignore
  assert.equal(FDACH.braucht('fert-fraese'), 'muss');
  assert.equal(FDACH.braucht('ws-kappsaege'), 'muss');
  assert.equal(FDACH.braucht('fert-raeucherkiste'), 'egal');
  assert.equal(FDACH.braucht('fert-aggregat'), 'egal');
  assert.equal(FDACH.braucht('werkschuppen'), 'egal');
});

test('the tent: any size, the back and both ends closed, open in front', () => {
  for (const [w, d] of [
    [4, 3],
    [8, 4],
    [12, 6],
  ]) {
    // prettier-ignore
    const T = GBBAU.build('fert-zelt', GBKAT.opts('fert-zelt', { w, d }));
    let n = 0;
    for (const p of T.parts) {
      n += p.tri.length / 3;
      for (let i = 0; i < p.pos.length; i += 3) {
        assert.ok(Math.abs(p.pos[i]) < w / 2 + 0.03 && Math.abs(p.pos[i + 1]) < d / 2 + 0.03);
        // nothing hangs where one goes in
        if (p.m === 'fert_matt' && p.pos[i + 1] > d / 2 - 0.02) assert.ok(p.pos[i + 2] > 1.7 || Math.abs(p.pos[i]) > w / 2 - 0.02); // prettier-ignore
      }
    }
    assert.ok(n < 2000, String(n));
  }
  assert.deepEqual(FDACH.plane(8, 4), [610, 860]);
  assert.ok(!GBKAT.typ('fert-zelt').masch);
});
assert.ok(FMPLATZ.RAHMEN);
