// natur-fertigung: the end-grain board, the program of the router and the workpiece without a browser – measures, seconds, wood that really goes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FBRETT } from '../../src/fert/fert_brett.js';
import { FFELD } from '../../src/fert/fert_feld.js';
import { FBAHN } from '../../src/fert/fert_bahn.js';
import { FFRAESE } from '../../src/fert/fert_mod_fraese.js';
import { FNETZ } from '../../src/fert/fert_netz.js';
import { FERTIGUNG } from '../../src/fert/fert_typen.js';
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
test('any wish becomes a board that can be made', () => {
  assert.deepEqual(FBRETT.ok({}), FBRETT.ok(FBRETT.VOR));
  const B = FBRETT.ok({ l: 9000, b: -3, h: 'x', rt: 40, tief: 90, rr: 7, muster: 'nix', gravur: 'a'.repeat(99) });
  assert.equal(B.l, 500);
  assert.equal(B.b, 150);
  assert.equal(B.h, 35);
  assert.ok(B.rt <= B.rr && B.tief <= B.h - B.rt - 9);
  assert.equal(B.gravur.length, 24);
  assert.equal(FBRETT.leisten(FBRETT.ok({})).length, 22); // 20 strips to half a metre, one more at either end for the rim
});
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
test('step by step: rough as glued, planed lane by lane, the rim holds until the board is turned', () => {
  const B = FBRETT.ok({}),
    R = FBRETT.roh(B),
    F0 = FFELD.neu(B);
  assert.ok(F0.hoehe('A', 60, 0) > R.h - 1.2 && F0.hoehe('A', 60, 0) < R.h + 1.8);
  assert.notEqual(F0.hoehe('A', 60, 0).toFixed(2), F0.hoehe('A', 90, 0).toFixed(2));
  const { F } = fraes(B, 'kontur-A');
  assert.ok(Math.abs(F.hoehe('A', 0, B.b / 2 + 3) - R.flansch) < 0.01, 'the jaws still hold a rim of ' + R.flansch);
  assert.ok(F.weg > 400000 && F.weg < 800000);
});
test('the program: the right tools in the right order, times of a machine that goes 3 m a minute', () => {
  const P = FBAHN.programm(FBRETT.ok({})),
    ids = P.schritte.map(s => s.id);
  assert.deepEqual(FBAHN.werkzeuge(P), ['plan', 'kehl', 'schaft', 'rund', 'fase']);
  assert.ok(
    ids.indexOf('planen-A') < ids.indexOf('rille') &&
      ids.indexOf('kante-A') < ids.indexOf('wenden') &&
      ids.indexOf('wenden') < ids.indexOf('schweizer')
  );
  for (const s of P.schritte)
    if (s.P)
      for (let i = 1; i < s.P.length; i++) {
        const l = Math.hypot(...[0, 1, 2].map(k => s.P[i][k] - s.P[i - 1][k]));
        assert.ok(l / Math.max(1e-9, s.T[i] - s.T[i - 1]) <= FBAHN.EIL / 60 + 0.01, s.id + ' ' + i);
      }
  const z = FBAHN.zeiten(P);
  assert.ok(P.t / 60 > 20 && P.t / 60 < 45, 'minutes ' + P.t / 60);
  assert.ok(z.mensch < 2 && z.fraesen > z.wechsel);
  // the place at any second is a place of the machine
  const o = {};
  for (let t = 0; t <= P.t; t += 3.7) {
    FBAHN.stelle(P, t, o);
    assert.ok([o.x, o.y, o.n].every(Number.isFinite));
    assert.ok(
      Math.abs(o.x) < 0.41 && o.y > -0.41 && o.y < 0.5 && o.n > 0.9 && o.n < 1.1,
      JSON.stringify([t, o.x, o.y, o.n, o.s.id])
    );
  }
  // no juice groove, no bevel: fewer tools
  assert.deepEqual(FBAHN.werkzeuge(FBAHN.programm(FBRETT.ok({ rille: false, unten: 'rund' }))), [
    'plan',
    'schaft',
    'rund',
  ]);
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
    for (const l of FBRETT.leisten(FBRETT.ok({ muster: m, b: 280 })))
      for (const s of l.stuecke) assert.ok(Math.abs(Math.abs(s.y1) - 140) >= 17.9 || s.y1 > 140, m + ' ' + s.y1);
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
    assert.ok(f.flaechen.length && f.op && f.ein && f.aus, id);
    assert.ok(t.preis[0] > 0 && t.preis[1] >= t.preis[0] && t.quelle, id);
  }
});
