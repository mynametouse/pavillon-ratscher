// natur-fertigung: the end-grain board, the machines, the chain and the layouts without a browser. The router's program and its cuts: fert_bahn.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FBRETT } from '../../src/fert/fert_brett.js';
import { FFELD } from '../../src/fert/fert_feld.js';
import { FBAHN } from '../../src/fert/fert_bahn.js';
import { FFRAESE } from '../../src/fert/fert_mod_fraese.js';
import { FNETZ } from '../../src/fert/fert_netz.js';
import { FERTIGUNG } from '../../src/fert/fert_typen.js';
import { FZELLE } from '../../src/fert/fert_mod_zelle.js';
import { FABLAUF } from '../../src/fert/fert_ablauf.js';
import { FPLATZ } from '../../src/fert/fert_platz.js';
import { FWEG } from '../../src/fert/fert_weg.js';
import { WPREIN } from '../../src/werk/platz_rein.js';
import fs from 'node:fs';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBLAST } from '../../src/gbau/gb_last.js';
import { GBLASTHILF } from '../../src/gbau/gb_last_hilf.js';
import '../../src/gbau/gb_innen.js'; // (loose furniture is a list, no parts of the building)
const fraes = (B, bis) => {
  const F = FFELD.neu(B),
    P = FBAHN.programm(B);
  for (const s of P.schritte) {
    if (s.art !== 'bahn') continue;
    const W = Object.assign({ art: s.wz }, FFELD.WERK[s.fein ? 'fein' : s.wz](B));
    for (let i = 1; i < s.P.length; i++) F.schnitt(s.seite, W, s.P[i - 1], s.P[i]);
    if (s.id === bis) break;
  }
  F.frisch();
  return { F, P };
};
const gut = n => {
  for (const k of ['pos', 'nor', 'col']) for (const v of n[k]) if (!Number.isFinite(v)) return false;
  return n.idx.every(i => i < n.pos.length / 3);
};
test('the finished board has its measures on both sides', () => {
  for (const o of [
    {},
    { l: 300, b: 200, h: 28, rille: false, unten: 'rund', ecke: 30 },
    { kante: 'fase', unten: 'fase', rr: 8, rt: 6 },
    { winkel: 30, tief: 9, h: 40 },
  ]) {
    const B = FBRETT.ok(o),
      { F } = fraes(B),
      n = F.netz(),
      a = [9, 9, 9],
      b = [-9, -9, -9];
    assert.ok(gut(n));
    for (let i = 0; i < n.pos.length; i++) {
      a[i % 3] = Math.min(a[i % 3], n.pos[i]);
      b[i % 3] = Math.max(b[i % 3], n.pos[i]);
    }
    assert.ok(Math.abs(b[0] - a[0] - B.l / 1000) < 1e-5, JSON.stringify([o, a, b]));
    assert.ok(Math.abs(b[2] - a[2] - B.b / 1000) < 1e-5);
    assert.ok(Math.abs(b[1] - a[1] - B.h / 1000) < 1e-5, 'thick ' + (b[1] - a[1]));
    assert.ok(Math.abs(F.hoehe('B', 0, 0) - B.h) < 0.01);
    if (B.rille)
      assert.ok(
        Math.abs(F.T - F.hoehe('A', 0, B.b / 2 - B.ra) - B.rt) < 0.25,
        'groove ' + (F.T - F.hoehe('A', 0, B.b / 2 - B.ra))
      );
    else assert.ok(Math.abs(F.hoehe('A', 0, B.b / 2 - B.ra) - F.T) < 0.01);
  }
});
test('the grain is the board’s own: the same again for the same board, joints dark, never a sliver at the edge', () => {
  const B = FBRETT.ok({}),
    a = FBRETT.bild(B, 0.5),
    p = new Uint8ClampedArray(a.W * a.H * 4),
    q = new Uint8ClampedArray(a.W * a.H * 4);
  for (let j = 0; j < a.H; j++) a.zeile(j, p, j * a.W * 4);
  const b = FBRETT.bild(FBRETT.ok({}), 0.5);
  for (let j = 0; j < b.H; j++) b.zeile(j, q, j * b.W * 4);
  assert.deepEqual(p, q);
  for (const m of Object.keys(FBRETT.MUSTER))
    for (const g of [{}, { b: 280 }, { l: 300, b: 200 }]) {
      // (nobody glues a sliver to the edge of a panel)
      const { L, w } = FBRETT.lagen(FBRETT.ok(Object.assign({ muster: m }, g)));
      for (const e of L) for (const s of e.stuecke) assert.ok(w / 2 - s.u1 >= 13.9 || s.u1 >= w / 2, m + ' ' + s.u1);
    }
});
test('the machine: every net sound, light enough for the laptop, in the catalogue with its room and its current', () => {
  const N = FFRAESE.bau().netze;
  for (const [k, n] of Object.entries(N)) assert.ok(gut(n), k);
  assert.ok(FNETZ.dreiecke(N) < 24000, String(FNETZ.dreiecke(N)));
  for (const w of FBAHN.SLOT) assert.ok(gut(Object.values(FFRAESE.werkzeug(w, { r: 6 }).netze)[0]), w);
  for (const [id, M] of Object.entries(FERTIGUNG.masch)) {
    const m = M.masse({}),
      f = M.frei({}),
      t = M.technik({});
    assert.ok(m.w > 0.2 && m.d > 0.2 && m.h > 0.2, id);
    assert.ok(f.flaechen.length && f.op && (id !== 'fert-fraese' || (f.ein && f.aus)), id);
    assert.ok(t.preis[0] > 0 && t.preis[1] >= t.preis[0] && t.quelle, id);
  }
});

test('the chain: every step has its ways, every stage names one of them, machines exist', () => {
  assert.equal(FABLAUF.SCHRITTE.length, 18);
  for (const s of FABLAUF.SCHRITTE) {
    assert.ok(s.wege.length >= (s.id === 'platten' ? 2 : 3) && s.wege.length <= (/^planen/.test(s.id) ? 6 : 5), s.id);
    assert.equal(new Set(s.wege.map(w => w.k)).size, s.wege.length, s.id);
    for (const w of s.wege) {
      assert.ok(w.f && w.n && ['hand', 'hilfe', 'maschine', 'auto'].includes(w.art), s.id + ' ' + w.k);
      for (const [typ] of w.mit) assert.ok(FABLAUF.masch(typ) && GBKAT.typ(typ), s.id + ' ' + w.k + ' needs ' + typ);
    }
  }
  for (const z of FABLAUF.STUFEN)
    for (const s of FABLAUF.SCHRITTE)
      assert.ok(
        s.wege.some(w => w.k === z.wege[s.id]),
        z.id + ' ' + s.id
      );
  // the router does six of them and no more (V28: it trims the sides too); laying in and turning over is for hands or an arm
  assert.deepEqual(FABLAUF.FRAES, ['format', 'planen-o', 'rille', 'kante', 'planen-u', 'schweizer']);
  const ids = FABLAUF.SCHRITTE.map(s => s.id);
  // the block, its blanks, the router; the sanded board is smoked, last before the oil
  assert.deepEqual(ids.slice(0, 4), ['platten', 'leimen', 'saegen', 'format']);
  assert.ok(
    ids.indexOf('schleifen') < ids.indexOf('raeuchern') && ids.indexOf('raeuchern') === ids.indexOf('oelen') - 1
  );
  // what cannot be bought says so, and only the stage of the future is built on it
  const neu = z => FABLAUF.SCHRITTE.filter(s => s.wege.find(w => w.k === z.wege[s.id]).neu).map(s => s.id);
  for (const z of FABLAUF.STUFEN) z.zukunft ? assert.ok(neu(z).length > 5) : assert.deepEqual(neu(z), [], z.id);
});
test('the reckoning says what the shop would say: not the router is the limit but places, days and hands', () => {
  const [heute, schnell, halb, zelle, linie] = FABLAUF.STUFEN.map(z => FABLAUF.stufe(z.id));
  // work per board falls from stage to stage, boards per day grow
  assert.ok(
    heute.m > schnell.m * 1.5 && schnell.m > halb.m * 1.5 && halb.m > zelle.m && zelle.m > linie.m * 2,
    [heute.m, schnell.m, halb.m, zelle.m, linie.m].join()
  );
  assert.ok(heute.proTag < schnell.proTag && schnell.proTag < halb.proTag);
  assert.ok(halb.proTag < zelle.proTag && zelle.proTag < linie.proTag);
  // the block is shared by eighteen boards: it is one's hands that are the limit then, and where hands have hardly anything left to do, the router
  for (const J of [halb, zelle]) assert.ok(J.klemmt.art === 'mensch' && J.cnc.kap > J.proTag, J.klemmt.name);
  assert.ok(linie.klemmt.cnc);
  // (V35: today, too – all boards of a block dry at once; with room for four of them only it is the oil again)
  assert.equal(heute.klemmt.art, 'mensch');
  const eng = FABLAUF.rechne({ zahlen: { 'oelen.lappen.p': 4 } });
  assert.ok(eng.klemmt.art === 'platz' && eng.klemmt.id === 'oelen' && eng.proTag < heute.proTag, eng.klemmt.name);
  // setting up counts once for a block, not once for every few boards
  assert.ok(heute.m - heute.hand < 0.12 * heute.hand && Math.abs(eng.m - heute.m) < 1e-9, String(heute.m - heute.hand));
  // more than two days of waiting stay, however many machines there are
  for (const J of [heute, schnell, halb, zelle]) assert.ok(J.warten >= 2 * 1440, String(J.warten));
  // the router's minutes are the program's
  const P = FBAHN.programm(FBRETT.ok({}));
  assert.ok(Math.abs(halb.cnc.min - P.maschine / 60) < 1e-9);
  // … and all of them stand at one of the six steps, but for the changes of tools and the ways back to its waiting place
  const im = FABLAUF.FRAES.reduce((n, id) => n + halb.S[id].a, 0),
    rest = P.schritte.filter(s => s.art === 'wechsel' || s.art === 'heim').reduce((n, s) => n + s.t / 60, 0);
  assert.ok(FABLAUF.FRAES.every(id => halb.S[id].a > 0.5));
  assert.ok(Math.abs(im + rest - halb.cnc.min) < 1e-6, `${im} + ${rest} = ${halb.cnc.min}`);
  // one place on its table: while hands are at the board it stands still
  assert.ok(Math.abs(halb.cnc.kap - (8 * 60) / (halb.cnc.min + halb.S.wenden.m)) < 1e-9);
  assert.ok(halb.S.wenden.m >= P.mensch / 60, 'the hands need no less than the program says');
  // from how many boards on it pays: the router soon, the arm hardly ever
  const a = FABLAUF.lohnt(heute, halb),
    b = FABLAUF.lohnt(halb, zelle);
  assert.ok(a.ab[0] > 60 && a.ab[1] < 500, JSON.stringify(a.ab));
  assert.ok(b.ab[0] > 5 * a.ab[1], JSON.stringify(b.ab));
  // the router alone: its own price, nothing else bought, the minutes it spares
  const f = FABLAUF.allein();
  assert.deepEqual(
    f.L.map(q => q.typ),
    ['fert-fraese']
  );
  assert.deepEqual(f.eur, FABLAUF.masch('fert-fraese').technik({}).preis);
  assert.ok(f.minuten > 40 && f.minuten < 80 && f.ab[0] > 100 && f.ab[1] < 450, JSON.stringify([f.minuten, f.ab]));
});
test('one’s own numbers count, a smaller board takes less, no groove takes no time', () => {
  const ST = id => FABLAUF.STUFEN.find(z => z.id === id).wege,
    E = { wege: ST('halb') },
    J = FABLAUF.rechne(E),
    K = FABLAUF.rechne(Object.assign({ zahlen: { 'schleifen.zwei.m': 30 } }, E));
  assert.ok(Math.abs(K.hand - J.hand - (30 - J.S.schleifen.m)) < 1e-9);
  assert.ok(K.proTag < J.proTag);
  const L = FABLAUF.rechne(Object.assign({ B: { l: 300, b: 200, rille: false, unten: 'rund' } }, E));
  assert.ok(L.hand < J.hand && L.cnc.min < J.cnc.min - 8, L.cnc.min + ' ' + J.cnc.min);
  assert.equal(L.S.rille.m + L.S.rille.a, 0);
  assert.equal(L.S.schweizer.da, false);
  // round corners are ground by hand where the table saw trims, the router drives round them; the radio probe spares the typing and costs its own way
  const H = { wege: FABLAUF.STUFEN[0].wege },
    R = FABLAUF.rechne(Object.assign({ B: { ecke: 14 } }, H)),
    T = FABLAUF.rechne(Object.assign({ mass: 'taster' }, E));
  assert.ok(Math.abs(R.S.format.m - FABLAUF.rechne(H).S.format.m - 2.5) < 1e-9);
  assert.equal(FABLAUF.rechne(Object.assign({ B: { ecke: 14 } }, E)).S.format.m, 0);
  assert.ok(T.S.wenden.m < J.S.wenden.m && T.cnc.min > J.cnc.min + 0.3 && T.cnc.min < J.cnc.min + 3);
  // a board the arm cannot serve: hands lay it in, the router waits for them and does not go on in the evening
  const Z = { wege: ST('zelle') },
    G = FABLAUF.rechne(Object.assign({ B: { l: 500, b: 400, h: 42 } }, Z)),
    U = FABLAUF.rechne(Z);
  assert.equal(U.nein, '');
  assert.equal(G.nein, 'schwer');
  assert.ok(
    U.cnc.arm && !G.cnc.arm && G.S.wenden.m > 2 && Math.abs(G.cnc.kap - 480 / (G.cnc.min + G.S.wenden.m)) < 1e-9
  );
  assert.ok(
    G.maschinen.some(q => q.typ === 'fert-arm'),
    'it stands there all the same'
  );
  // shorter days: a smaller number of boards, never a negative one
  for (const h of [1, 2, 4, 10]) assert.ok(FABLAUF.rechne(Object.assign({ stunden: h }, E)).proTag > 0, h + ' hours');
});
test('the proposals: each brings what it says, all of them are the stage „Schneller“, none of them needs a new machine', () => {
  for (const g of [{}, { l: 398, b: 250, h: 30 }, { l: 300, b: 198, h: 25 }]) {
    const T = FABLAUF.tipps({ B: g }),
      H = FABLAUF.stufe('heute', { B: g }),
      S = FABLAUF.stufe('schnell', { B: g });
    assert.deepEqual(
      T.da.map(t => t.id),
      FABLAUF.TIPPS.map(t => t.id)
    );
    for (const t of T.da) {
      assert.ok(!t.an && t.wie.length > 40 && t.eur[1] <= 420, t.id);
      assert.ok(t.minuten > -0.4 && (t.minuten > 1 || t.mehr > 0 || t.id === 'presse'), `${t.id} ${t.minuten}`);
      // switched on it is off the list of what is still to do, switched off again it is as before
      const an = FABLAUF.tipps({ B: g, wege: Object.assign({}, H.wege, t.wege) }).da.find(q => q.id === t.id);
      const ohne = FABLAUF.TIPPS.find(q => q.id === t.id).ohne;
      assert.ok(an.an && (ohne ? an.minuten < t.minuten - 1 : Math.abs(an.minuten - t.minuten) < 1e-9), t.id);
      // (the coarse belt goes on top of board after board: without it that stays)
      assert.deepEqual(Object.assign({}, H.wege, t.wege, an.wege), Object.assign({}, H.wege, ohne));
    }
    assert.deepEqual(Object.assign({}, H.wege, ...T.da.map(t => t.wege)), S.wege);
    // the machines are those of today: jigs, timber, a hand planer, a bench to pack on, no more
    assert.deepEqual(S.maschinen.map(q => q.typ).filter(t => t !== 'ws-packtisch').sort(), H.maschinen.map(q => q.typ).sort()); // prettier-ignore
    // two more boards out of one block (or three: thinner blanks), and they really fit under the blade
    assert.ok([2, 3].includes(S.block.n - H.block.n) && S.block.rest >= 18, JSON.stringify([H.block.n, S.block.n, S.block.rest])); // prettier-ignore
    // a new machine: with a price, paid the later the better one works already
    const f = T.neu.find(t => t.id === 'fraese'),
      f2 = FABLAUF.tipps({ B: g, wege: S.wege }).neu.find(t => t.id === 'fraese');
    assert.ok(f.eur[0] > 5000 && f.ab[0] < f2.ab[0] && f.minuten > f2.minuten, JSON.stringify([f.ab, f2.ab]));
  }
  // the drum sander (Falko, 24.12.2026, 14:06: „… mit zwei 80er Schleifbändern … Es dauert aber“): board after board, a coarse belt on top of that, or given away
  {
    const B = { l: 398, b: 250, h: 30 },
      W = k => Object.assign({}, FABLAUF.STUFEN[0].wege, { 'planen-o': k, 'planen-u': k }),
      m = k => FABLAUF.rechne({ B, wege: W(k) }).m;
    assert.ok(m('trommel') > m('serie') + 4 && m('serie') > m('grob') + 1.5 && m('grob') > m('lohn'), ['trommel', 'serie', 'grob', 'lohn'].map(m).join()); // prettier-ignore
    const T = FABLAUF.tipps({ B, wege: W('grob') }),
      von = id => T.da.find(q => q.id === id);
    assert.ok(von('serie').an && von('grob').an, 'the coarse belt takes in the other proposal');
    assert.deepEqual(von('serie').wege, { 'planen-o': 'trommel', 'planen-u': 'trommel' });
    assert.ok(Math.abs(von('serie').minuten + von('grob').minuten - (m('trommel') - m('grob'))) < 1e-9, 'counted once');
    const L = FABLAUF.tipps({ B }).neu.find(q => q.id === 'lohn');
    assert.ok(L && L.minuten > 5 && /€ je Brett/.test(L.je));
    assert.ok(!FABLAUF.tipps({ B, wege: W('lohn') }).da.some(q => /^(serie|grob|zugabe)$/.test(q.id)), 'given away: nothing to propose for the drums'); // prettier-ignore
  }
  // … and its cause („… und sind nicht immer ganz plan“): blanks sawn straight need two millimetres instead of three, a third less to take off, at the drums only
  {
    const B = { l: 498, b: 300, h: 35 },
      W = Object.assign({}, FABLAUF.STUFEN[0].wege, { zugabe: 2 }),
      H = FABLAUF.stufe('heute', { B }),
      J = FABLAUF.rechne({ B, wege: W });
    assert.ok(H.block.dicke === 38 && J.block.dicke === 37 && J.block.n === H.block.n + 1);
    for (const id of ['planen-o', 'planen-u']) assert.ok(Math.abs(J.S[id].m / H.S[id].m - 2 / 3) < 1e-9, id);
    assert.equal(J.S.schleifen.m, H.S.schleifen.m);
    for (const k of ['lohn', 'breitband', 'cnc']) {
      const w = z => ({ B, wege: Object.assign({}, W, { zugabe: z, 'planen-o': k, 'planen-u': k }) });
      assert.equal(FABLAUF.rechne(w(2)).S['planen-o'].m, FABLAUF.rechne(w(3)).S['planen-o'].m, k);
      assert.ok(!FABLAUF.tipps(w(3)).da.some(q => q.id === 'zugabe'), k);
      assert.equal(FABLAUF.rechne(w(2)).block.mehr, k === 'cnc' ? 3 : 2, k); // (the router's program is made for three)
    }
  }
  // … and their own time for a whole block: every way with the drum sander goes with it, the others do not
  {
    const B = { l: 398, b: 250, h: 30 },
      W = k => Object.assign({}, FABLAUF.STUFEN[0].wege, { 'planen-o': k, 'planen-u': k }),
      S = (k, plan) => FABLAUF.rechne({ B, wege: W(k), plan }).S['planen-o'].m,
      H = FABLAUF.rechne({ B, wege: W('trommel') });
    assert.ok(Math.abs(FABLAUF.planen(B) - ((H.S['planen-o'].m + H.S['planen-u'].m) * H.block.n) / 60) < 1e-9);
    for (const k of FABLAUF.TROMMEL) assert.ok(Math.abs(S(k, 1.6) - 1.6 * S(k)) < 1e-9, k);
    for (const k of ['lohn', 'breitband']) assert.equal(S(k, 1.6), S(k), k);
    const mehr = p => FABLAUF.tipps({ B, plan: p }).da.find(q => q.id === 'grob').minuten;
    assert.ok(mehr(2) > 1.7 * mehr(1), 'who takes twice as long gains twice as much');
  }
  // where the router does it nobody is told to build a jig for it
  assert.deepEqual(FABLAUF.tipps({ wege: FABLAUF.STUFEN.find(z => z.id === 'halb').wege }).neu, []);
  // every way that is said to go with today's machines names none but those
  const da = new Set(FABLAUF.stufe('heute').maschinen.map(q => q.typ));
  for (const s of FABLAUF.SCHRITTE)
    for (const w of s.wege) if (w.da) for (const [typ] of w.mit) assert.ok(da.has(typ), `${s.id} ${w.k} ${typ}`);
});
test('the machines of the cell: finite, inside their boxes, light enough, each with its words', () => {
  for (const id of FERTIGUNG.KENN) {
    const T = GBKAT.typ(id);
    for (const o of [{}, ...(T.wahl || []).flatMap(w => w.opt.map(q => ({ [w.k]: q.id })))]) {
      const B = GBBAU.build(id, o),
        m = T.masch.masse(o),
        P = B.parts.filter(p => p.t === 'netz');
      let n = 0;
      for (const p of P) {
        n += p.tri.length / 3;
        for (let i = 0; i < p.pos.length; i += 3) {
          const q = [p.pos[i], p.pos[i + 1], p.pos[i + 2]];
          assert.ok(q.every(Number.isFinite), id);
          // (the arm reaches over its column's plate: its circle is kept free, not filled)
          if (id !== 'fert-arm')
            assert.ok(
              Math.abs(q[0]) <= m.w / 2 + (id === 'fert-fraese' ? 0.25 : 0.03) &&
                q[1] <= m.d / 2 + 0.12 &&
                // (the router's hose swings behind it, that room the layouts keep free)
                q[1] >= -m.d / 2 - (id === 'fert-fraese' ? 0.35 : 0.12) &&
                q[2] > -0.01 &&
                q[2] < m.h + 0.04,
              id + ' ' + JSON.stringify([o, m, q])
            );
        }
      }
      assert.ok(n > 900 && n < 46000, id + ' ' + n + ' triangles');
      assert.ok(T.auf.schritte.length >= 4 && Object.keys(B.phasen).length === 2, id);
      const t = T.masch.technik(o);
      assert.ok(t.preis[0] > 0 && t.preis[1] > t.preis[0] && /[Aa]ngenommen|Herstellerangabe/.test(t.quelle), id);
    }
  }
});
test('the arm reaches where it shall, its last link level', () => {
  for (const p of [
    [0.7, 0.1, 0.95],
    [0.5, -0.5, 1.1],
    [0.45, 0.3, 0.8],
  ]) {
    const w = FZELLE.winkel(p),
      M = FZELLE.pose(w).greif,
      L = FZELLE.ARM.greif,
      q = [0, 3, 6].map((r, j) => M[r] * L + M[9 + j]);
    assert.ok(Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 1e-9, JSON.stringify([p, q]));
    assert.ok(Math.abs(M[6]) < 1e-9);
  }
});

// ---- set up: the layouts and the search for their place on the real plot of today ----
const SITE = JSON.parse(fs.readFileSync(new URL('./fixtures/garten_site0.json', import.meta.url), 'utf8'));
const alsListe = L =>
  L.map((q, i) => {
    const M = FABLAUF.masch(q.typ),
      m = M.masse(q.o),
      f = M.frei(q.o);
    return Object.assign({ key: 'n' + i, name: M.name, w: m.w, d: m.d, h: m.h, freiR: f.flaechen, rang: M.rang }, q);
  });
test('every layout: what the stage needs to buy stands in it once, under the roof, nothing in the way of anything', () => {
  const heute = FABLAUF.stufe('heute');
  for (const id of ['halb', 'zelle', 'linie']) {
    const A = FPLATZ.aufstellung(id),
      L = FPLATZ.setze(id, { x: 0, y: 0, az: 270 }),
      E = alsListe(L);
    // (a machine the shop has today already is not bought again)
    for (const q of FABLAUF.dazu(heute, FABLAUF.stufe(id)).L)
      if (q.typ)
        assert.ok(
          L.some(e => e.typ === q.typ),
          id + ' misses ' + q.typ
        );
    for (const e of E) {
      const [x, y] = WPREIN.lokal({ x: 0, y: 0, az: 270 }, e.x, e.y);
      assert.ok(Math.abs(x) < A.w / 2 && Math.abs(y) < A.d / 2, id + ' ' + e.typ + ' stands outside');
      for (const p of WPREIN.viereck(e, [-e.w / 2, e.w / 2, -e.d / 2, e.d / 2])) {
        const q = WPREIN.lokal({ x: 0, y: 0, az: 270 }, p[0], p[1]);
        assert.ok(Math.abs(q[0]) < A.w / 2 && Math.abs(q[1]) < A.d / 2 + 0.05, id + ' ' + e.typ + ' sticks out ' + q);
      }
    }
    // the router: 35 cm between its back and the wall (there its hose swings), and nobody and nothing where one stands before it – not even the arm
    const f = L.find(e => e.typ === 'fert-fraese'),
      m = FABLAUF.masch('fert-fraese').masse({}),
      hinten = WPREIN.lokal({ x: 0, y: 0, az: 270 }, f.x, f.y)[1] - m.d / 2;
    assert.ok(hinten + A.d / 2 - 0.14 >= 0.345, `${id}: ${hinten + A.d / 2} behind the router`);
    const davor = FABLAUF.masch('fert-fraese')
        .frei({})
        .flaechen.find(q => q.art === 'person'),
      steh = WPREIN.viereck(f, davor.r);
    for (const e of E)
      if (e.typ !== 'fert-fraese')
        assert.ok(
          WPREIN.schnitt(steh, WPREIN.viereck(e, [-e.w / 2, e.w / 2, -e.d / 2, e.d / 2])) < 0.02,
          `${id}: ${e.typ} stands in the way`
        );
    // where hands lay in, a little table on castors stands right of the router (gg/gg_fertigung_fraese.js WAG_HAND): room for it
    if (id === 'halb') {
      const tisch = WPREIN.viereck(f, [-1.25, -0.56, 0, 0.6]);
      for (const e of E)
        if (e.typ !== 'fert-fraese')
          assert.ok(
            WPREIN.schnitt(tisch, WPREIN.viereck(e, [-e.w / 2, e.w / 2, -e.d / 2, e.d / 2])) < 1e-6,
            `${id}: ${e.typ} stands where the little table goes`
          );
    }
    // only the arm stands where a person would – that is what it is for
    const eng = WPREIN.eng(E).filter(w => !/Greifarm/.test(w.text));
    assert.deepEqual(
      eng.map(w => w.text),
      [],
      id
    );
  }
});
test('the place: free of buildings, trunks and planned things, three metres from the neighbour, found in a moment', () => {
  const S = { boundary: SITE.boundary, buildings: SITE.buildings, paths: SITE.paths, trees: SITE.trees };
  for (const id of ['fraese', 'halb', 'zelle', 'linie']) {
    const A = FPLATZ.aufstellung(id),
      t0 = performance.now(),
      P = FPLATZ.finde(S, { w: A.w, d: A.d, nahe: [-2.2, -37.5] });
    assert.ok(P, id + ' finds a place');
    assert.ok(performance.now() - t0 < 6000, id + ' in time');
    const K = WPREIN.viereck(P, [-A.w / 2, A.w / 2, -A.d / 2, A.d / 2]);
    for (const p of K) assert.ok(FPLATZ.drin(p, S.boundary), id);
    for (const b of S.buildings) assert.ok(FPLATZ.abstand(K, b.foot) > 0.7, id + ' ' + b.name);
    for (const t of S.trees) assert.ok(!FPLATZ.drin(t, K), id + ' a trunk');
    // something planned there: the next place
    const Q = FPLATZ.finde(S, { w: A.w, d: A.d, nahe: [-2.2, -37.5], items: [K] });
    if (Q) assert.ok(FPLATZ.abstand(WPREIN.viereck(Q, [-A.w / 2, A.w / 2, -A.d / 2, A.d / 2]), K) > 0.3, id);
  }
});

test('any mixture of ways gives sound numbers: nothing negative, nothing endless, the narrowest place is the one named', () => {
  let z = 41;
  const r = () => (z = (z * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 400; i++) {
    const wege = Object.fromEntries(FABLAUF.SCHRITTE.map(s => [s.id, s.wege[Math.floor(r() * s.wege.length)].k])),
      J = FABLAUF.rechne({
        wege,
        stunden: 1 + Math.floor(r() * 12),
        B: { l: 200 + r() * 300, b: 150 + r() * 150, rille: r() > 0.3, unten: r() > 0.4 ? 'schweizer' : 'rund' },
      }),
      tag = JSON.stringify(wege);
    for (const v of [J.m, J.hand, J.proTag, J.kwh, J.vb, J.eur[0], J.eur[1], J.platz, J.warten])
      assert.ok(Number.isFinite(v) && v >= 0, tag + ' ' + v);
    assert.ok(J.m > 1 && J.m < 1200 && J.proTag > 0 && J.proTag < 300, tag + ' ' + J.m + ' ' + J.proTag);
    assert.ok(
      J.grenzen.every(g => g.kap >= J.klemmt.kap && Number.isFinite(g.kap)),
      tag
    );
    assert.ok(
      J.gruppen.every(g => g.kap >= J.proTag - 1e-9 && g.von),
      tag
    );
    if (J.cnc) assert.ok(J.cnc.min > 2 && J.cnc.min < 60, tag + ' ' + J.cnc.min);
  }
});

test('every hall bears the snow and the gusts of the place, with the rafters and braces that are written down', () => {
  for (const id of ['fraese', 'halb', 'zelle', 'linie']) {
    const A = FPLATZ.aufstellung(id),
      [h] = FPLATZ.setze(
        id,
        { x: 0, y: 0, az: 270 },
        { halle: { typ: 'werkschuppen', o: { h: 2.6, zu: 'drei', licht: 'halb', boden: 'beton', stark: A.stark } } }
      );
    assert.equal(GBLASTHILF.befund(GBLAST.pruefe(GBBAU.build(h.typ, h.o))), '', id);
    // … and without them it would not, or they would be paid for nothing
    assert.notEqual(
      GBLASTHILF.befund(GBLAST.pruefe(GBBAU.build(h.typ, Object.assign({}, h.o, { stark: null })))),
      '',
      id
    );
  }
});

test('the real garden: no young tree or planting hole under the roof, and a view into it that no crown stands before', () => {
  const S = JSON.parse(fs.readFileSync(new URL('./fixtures/garten_site_echt.json', import.meta.url), 'utf8')),
    KL = S.klein.map(k => k.P);
  for (const nahe of [
    [-1, -26],
    [-2, -9],
    [-8, -14],
  ])
    for (const id of ['halb', 'zelle', 'linie']) {
      const A = FPLATZ.aufstellung(id),
        P = FPLATZ.finde(S, { w: A.w, d: A.d, nahe, klein: KL });
      assert.ok(P, id);
      const K = WPREIN.viereck(P, [-A.w / 2, A.w / 2, -A.d / 2, A.d / 2]);
      for (const k of KL) assert.ok(FPLATZ.abstand(K, k) > 0.29, `${id} ${nahe}`);
      const b = FPLATZ.blick(S, P, { w: A.w, d: A.d, r: Math.max(9.5, A.w * 1.22), seite: 0.31 });
      assert.ok(b.zu < 0.21, `${id} ${nahe}: ${b.zu} hidden`);
      assert.ok(b.r > 8 && b.r < 18 && b.el >= 13 && b.el <= 34, id);
    }
  // a tree right before the open side: another angle, or beneath the crown
  const P = { x: 0, y: 0, az: 270 },
    frei = FPLATZ.blick({}, P, { w: 11, d: 5.4, r: 13 }),
    a = (frei.az * Math.PI) / 180,
    baum = [Math.sin(a) * 9, Math.cos(a) * 9, 3.4, 8],
    um = FPLATZ.blick({ trees: [baum] }, P, { w: 11, d: 5.4, r: 13 });
  assert.equal(frei.zu, 0);
  assert.ok(um.zu < 0.15 && (um.az !== frei.az || um.el !== frei.el), JSON.stringify(um));
});

test('following the wood: every step once, the sum of the sheet, a clear view of every machine, no way through one', () => {
  for (const id of ['halb', 'zelle', 'linie']) {
    const st = FABLAUF.STUFEN.find(s => s.id === id),
      J = FABLAUF.rechne({ wege: st.wege }),
      A = FPLATZ.aufstellung(id),
      P = { x: 3, y: -7, az: 123 },
      H = Object.assign({ w: A.w, d: A.d }, P),
      L = FPLATZ.setze(id, P).map(q => {
        const m = FABLAUF.masch(q.typ).masse(q.o);
        return { typ: q.typ, x: q.x, y: q.y, az: q.az, w: m.w, d: m.d, h: m.h };
      }),
      W = FWEG.halte(
        J,
        L.map(q => q.typ)
      );
    assert.deepEqual(W.flatMap(h => h.ids).sort(), J.schritte.filter(z => z.da).map(z => z.id).sort(), id); // prettier-ignore
    assert.ok(W.length >= 5 && W.length <= 12, id + ' ' + W.length); // (no stop at the laser unless a name is ordered)
    const Z = W[W.length - 1];
    assert.ok(Math.abs(Z.bisM - J.m) < 0.01 && Z.bisW === J.warten, `${id}: ${Z.bisM} ${J.m} ${Z.bisW} ${J.warten}`);
    assert.ok(W.every((h, i) => !i || h.stand >= W[i - 1].stand) && Z.stand === 5, id + ': the piece only gets on');
    assert.ok(
      W.some(h => h.cnc && h.a > 20 && h.a < 45),
      id + ': the router with all its minutes'
    );
    const O = W.map(h =>
      FWEG.stand(
        L,
        L.findIndex(q => q.typ === h.typ),
        H
      )
    );
    for (const [i, o] of O.entries()) {
      assert.ok(o.zu < 0.2, `${id} ${W[i].typ}: ${o.zu} hidden`);
      for (const E of L)
        assert.ok(!FWEG.trifft([o.p[0], o.p[1], 0.4], o.p, E, 0.1), `${id} ${W[i].typ}: one stands in ${E.typ}`);
      if (!i) continue;
      const f = FWEG.bahn(O[i - 1].p, o.p, H, L);
      for (let k = 0; k <= 50; k++) {
        const p = f(k / 50);
        for (const E of L)
          assert.ok(!FWEG.trifft(p, [p[0], p[1], p[2] + 0.01], E, 0.05), `${id} to ${W[i].typ}: through ${E.typ}`);
      }
      assert.ok(Math.hypot(...f(1).map((v, j) => v - o.p[j])) < 1e-6, id);
    }
  }
});
