// natur-linien: where hedges, fences and walls meet each other or a building (gbau/gb_linie_stoss.js) – one post for two fences, no gap, nothing standing in the other
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBFORM as F } from '../../src/gbau/gb_form.js';
import { GBLINIE as L } from '../../src/gbau/gb_linie.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBSTOSS } from '../../src/gbau/gb_linie_stoss.js';

let nid = 1;
// a line through site points, as the drawing tool lays it (az: how its own frame is turned)
const neu = (typ, P, o = {}, b = 0.12, az = 90) => {
  const r = F.legen(P, { b, az });
  return { id: nid++, typ, x: r.x, y: r.y, az: r.az, o: { ...o, ...r.o } };
};
const haus = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// the lines with their joints, built: [{ it, B, p: the corners of a material's triangles on the site [[x, y, z] …] }]
const bau = (items, haeuser = []) => {
  const M = GBSTOSS.finde(items, { haeuser });
  return items.map(it => {
    const an = M.get(it.id), B = GBBAU.build(it.typ, an ? { ...it.o, stoss: an } : it.o);
    const p = m => B.parts.filter(q => q.pos && m.test(q.m)).flatMap(q => {
      const N = [];
      for (let i = 0; i < q.pos.length; i += 3) N.push([q.pos[i], -q.pos[i + 2], q.pos[i + 1]]);
      return q.t === 'netz' && q.tri ? netzOrt(q) : N;
    });
    const welt = N => N.map(q => [...F.welt({ x: it.x, y: it.y, az: it.az }, [[q[0], q[1]]])[0].slice(0, 2), q[2]]);
    return { it, an, B, p: m => welt(p(m)) };
  });
};
// (a net of K.netz: pos in the thing's own frame, x, y, z up)
const netzOrt = q => {
  const N = [];
  for (let i = 0; i < q.pos.length; i += 3) N.push([q.pos[i], q.pos[i + 1], q.pos[i + 2]]);
  return N;
};
const abst = (P, x, y) => (F.drin(P, x, y) ? -1 : 1) * Math.min(...P.map((a, i) => F.fuss([x, y], a, P[(i + 1) % P.length]).d));
const nah = (N, x, y, zu = 9) => N.reduce((m, q) => (q[2] < zu ? Math.min(m, Math.hypot(q[0] - x, q[1] - y)) : m), 9);

test('two fences that end in one place share a post, whatever their kinds, also where the hand missed by a palm or two', () => {
  for (const zaun of Object.keys(L.ZAEUNE)) for (const [ex, ey] of [[0, 0], [0.22, 0.16]]) {
    const a = neu('zaun-frei', [[-4, 0], [0, 0]], { zaun: 'lattenzaun' }), b = neu('zaun-frei', [[ex, ey], [0.2, 4]], { zaun });
    const allein = [a, b].map(it => GBBAU.build(it.typ, it.o).extra.pfosten), [A, B] = bau([a, b]);
    assert.equal(A.an, undefined, 'the first stays as it is');
    assert.equal(B.an.a.ohne, true, zaun);
    assert.ok(A.B.extra.pfosten === allein[0] && B.B.extra.pfosten <= allein[1] && B.B.extra.pfosten >= allein[1] - 1, `${zaun}: ${B.B.extra.pfosten} of ${allein[1]}`);
    // what fills it begins at that post: no gap
    assert.ok(nah(B.p(/^ln_|^maschen|^zaunpf/), 0, 0) < 0.12, `${zaun}: ${nah(B.p(/./), 0, 0)}`);
  }
});

test('a fence that begins in the middle of another: a post stands there, in the first one; at its gate it takes the gate’s post', () => {
  const a = neu('zaun-frei', [[-4, 0], [4, 0]], { zaun: 'lattenzaun' }), b = neu('zaun-frei', [[1.1, 0.04], [1.3, 4]], { zaun: 'zaun' });
  const [A, B] = bau([a, b]);
  assert.deepEqual(A.an.m.map(m => +m.toFixed(1)), [5.1]);
  assert.equal(B.an.a.ohne, true);
  const W = L.linie(A.B.o.f, 0.1), P = L.posten(W, { feld: 2, fest: A.an.m });
  assert.ok(P.some(p => Math.abs(p.s - 5.1) < 0.05) && P.length === 6, P.map(p => p.s.toFixed(2)).join());
  assert.equal(A.B.extra.pfosten, 6);
  // the gate from 4.5 to 5.6 m: not in the middle of the way through
  const c = neu('zaun-frei', [[-4, 0], [4, 0]], { zaun: 'lattenzaun', tor: 5, torw: 1 }), [C, D] = bau([c, { ...b }]);
  assert.equal(C.an, undefined);
  const s = F.welt(b, [D.an.a.q])[0];
  assert.ok(Math.abs(s[0] - 1.55) < 0.06 && Math.abs(s[1]) < 0.02, s.join());
});

test('a fence at a building: its last post stands at the wall, none of it in the wall – every kind, from every side', () => {
  const H = haus(-2, 2, -2, 2);
  for (const zaun of Object.keys(L.ZAEUNE)) for (const w of [0, 25, -40]) for (const vor of [0.02, 0.35, -0.2]) {
    const c = Math.cos((w * Math.PI) / 180), s = Math.sin((w * Math.PI) / 180), [B] = bau([neu('zaun-frei', [[2 + vor * c, 0.5 + vor * s], [2 + 5 * c, 0.5 + 5 * s]], { zaun })], [H]);
    const N = B.p(/^ln_|^zaunpf/).map(q => abst(H, q[0], q[1])), m = N.reduce((x, v) => Math.min(x, v), 9);
    assert.ok(m > -0.005 && m < 0.065, `${zaun} ${w}° ${vor}: ${m.toFixed(3)}`);
  }
});

test('a fence at a hedge ends in its leaves, at a wall before its stones', () => {
  for (const [typ, o, b, tief] of [['hecke-frei', { hecke: 'schnitt', h: 1.3 }, 0.7, [0.02, 0.26]], ['mauer-frei', { mauer: 'trocken', h: 0.8 }, 0.55, [-0.06, 0.06]]])
    for (const P of [[[0, 0], [0.2, -4]], [[-2, 0.1], [-2.2, -4]]]) {
      // (at its end and in its middle)
      const [A, B] = bau([neu(typ, [[-5, 0], [0, 0]], o, b), neu('zaun-frei', P, { zaun: 'lattenzaun' })]);
      const D = L.halb && typ === 'mauer-frei' ? L.halb(A.B.o) : b / 2, U = F.band(F.kurve([[-5, 0], [0, 0]], false, 0.2), 2 * D, { kappe: 0 }).P;
      const t = -B.p(/^ln_holz/).reduce((x, q) => Math.min(x, abst(U, q[0], q[1])), 9);
      assert.ok(t > tief[0] && t < tief[1], `${typ} ${P[0]}: ${t.toFixed(3)} deep`);
      assert.ok(!B.an.a.ohne, 'it has its own post there');
    }
});

test('two hedges and two walls round a corner: the outer corner is filled, neither stands in the other', () => {
  for (const [typ, o, b] of [['hecke-frei', { hecke: 'schnitt', h: 1.3 }, 0.7], ['mauer-frei', { mauer: 'trocken', h: 0.8, wuchs: 'ohne' }, 0.55]]) {
    const [A, B] = bau([neu(typ, [[-5, 0], [0, 0]], o, b), neu(typ, [[0, 0], [0, 5]], o, b)]), kern = typ === 'mauer-frei' ? /^ln_stein/ : /^ln_kern/;
    assert.equal(A.an.e.k, 'ecke');
    assert.ok(nah(A.p(kern), b / 2 - 0.1, -b / 2 + 0.1, 0.4) < 0.2, typ + ': its outer corner');
    // the second begins at the first one's side
    const y = B.p(kern).reduce((m, q) => Math.min(m, q[1]), 9), soll = typ === 'mauer-frei' ? b / 2 : b / 2 - 0.06;
    assert.ok(Math.abs(y - soll) < 0.12, `${typ}: begins at ${y.toFixed(2)}, the first one ends at ${soll.toFixed(2)}`);
  }
  // one line in two pieces: they grow into each other, no waist
  const [A, B] = bau([neu('hecke-frei', [[-5, 0], [0, 0]], { h: 1.3 }, 0.7), neu('hecke-frei', [[0, 0], [5, 0.3]], { h: 1.3 }, 0.7)]);
  assert.ok(A.an.e.stumpf && B.an.a.stumpf);
  for (const N of [A.p(/^ln_kern/), B.p(/^ln_kern/)]) assert.ok(N.some(q => Math.abs(q[0]) < 0.2 && Math.abs(q[1]) > 0.22 && q[2] > 0.3), 'as broad at the joint as elsewhere');
});

test('a hedge and a wall at a building: close to it, not in it – also where they meet it at an angle: cut along the wall, no wedge left open', () => {
  const H = haus(-2, 2, -2, 2);
  for (const w of [0, 25, -40]) for (const [typ, o, b, m, weit] of [['hecke-frei', { hecke: 'schnitt', h: 1.3 }, 0.7, /^ln_kern/, 0.16], ['mauer-frei', { mauer: 'trocken', h: 0.8, wuchs: 'ohne' }, 0.55, /^ln_stein/, 0.06], ['mauer-frei', { mauer: 'friesen', h: 0.8, wuchs: 'ohne' }, 0.9, /^ln_stein/, 0.06]]) {
    const c = Math.cos((w * Math.PI) / 180), s = Math.sin((w * Math.PI) / 180), [B] = bau([neu(typ, [[2.2, 0.2 * s], [2.2 + 5 * c, 5 * s]], o, b)], [H]), N = B.p(m).map(q => [abst(H, q[0], q[1]), q[1], q[2]]);
    const n = N.reduce((x, q) => Math.min(x, q[0]), 9), am = N.filter(q => q[0] < weit + 0.05 && q[2] > 0.15);
    assert.ok(n > -0.005 && n < weit, `${typ} ${w}°: ${n.toFixed(3)}`);
    // on both sides of its middle it reaches the wall
    const breit = am.reduce((x, q) => Math.max(x, q[1]), -9) - am.reduce((x, q) => Math.min(x, q[1]), 9);
    assert.ok(breit > b * 0.6, `${typ} ${w}°: ${breit.toFixed(2)} of ${b} at the wall`);
  }
});

test('no leaf, no flower of a hedge grows into the house it ends at', () => {
  const H = haus(-2, 2, -2, 2);
  for (const [hecke, b] of [['schnitt', 0.7], ['wolke', 1], ['buchs', 0.32], ['wild', 1.6], ['benjes', 0.9]]) for (const w of [0, 30, -20]) {
    const c = Math.cos((w * Math.PI) / 180), s = Math.sin((w * Math.PI) / 180), [B] = bau([neu('hecke-frei', [[2.05, 0], [2.05 + 5 * c, 5 * s]], { hecke }, b)], [H]);
    const N = B.p(/^ln_/).map(q => abst(H, q[0], q[1])), tief = N.reduce((m, v) => Math.min(m, v), 9), n = N.filter(v => v < -0.05).length;
    assert.ok(tief > -0.12 && n < N.length * 0.004, `${hecke} ${w}°: ${tief.toFixed(2)} m, ${n} of ${N.length} corners`);
  }
});

test('only what is meant: nothing takes hold of a wall it runs along, of a line beside it or of one further away', () => {
  const H = haus(-2, 2, -2, 2);
  const frei = (items, h = []) => assert.equal(GBSTOSS.finde(items, { haeuser: h }).size, 0);
  frei([neu('hecke-frei', [[2.5, -1.5], [2.5, 1.5]], {}, 0.5)], [H]);
  frei([neu('hecke-frei', [[0, 0], [5, 0]], {}, 0.4), neu('hecke-frei', [[0, 0.65], [5, 0.65]], {}, 0.4)]);
  frei([neu('zaun-frei', [[0, 0], [4, 0]]), neu('zaun-frei', [[5, 0], [5, 5]])]);
  frei([neu('zaun-frei', [[3, 0], [8, 0]])], [H]);
  // a new fence drawn by hand over the wire fence of today keeps its length, one that ends at it does not cross it
  const draht = F.band([[0, 0], [6, 0.3], [14, 0]], 0.05, { kappe: 0 }).P;
  frei([neu('zaun-frei', [[0.05, 0.08], [1.2, -0.12], [3, 0.3], [6, 0.2], [10, 0.25], [13.9, -0.07]])], [draht]);
  const [Q] = bau([neu('zaun-frei', [[3, 0.3], [3.2, 5]], { zaun: 'lattenzaun' })], [draht]), nahe = Q.p(/^ln_/).reduce((m, q) => Math.min(m, abst(draht, q[0], q[1])), 9);
  assert.ok(Q.an.a.k === 'haus' && nahe > -0.005 && nahe < 0.065, nahe.toFixed(3));
  // a fence close before a hedge, or in the middle of it, as long as the hedge: not bent into it, not cut
  frei([neu('hecke-frei', [[0, 0], [8, 0]], {}, 0.6), neu('zaun-frei', [[0.05, 0.36], [8, 0.38]])]);
  const hz = [neu('hecke-frei', [[0, 0], [8, 0]], {}, 0.6), neu('zaun-frei', [[0.2, 0.05], [2, 0.1], [7.8, -0.1]])], M = GBSTOSS.finde(hz, { haeuser: [] }), W = o => L.linie(o.f, 0.1, o.stoss).G;
  assert.ok(Math.abs(W({ ...hz[1].o, stoss: M.get(hz[1].id) }) - W(hz[1].o)) < 0.05);
  // along a wall, a palm before it
  frei([neu('zaun-frei', [[2.08, -1.6], [2.1, 1.6]])], [H]);
  // whatever is drawn: no end is moved by more than it takes to get to or through what it meets
  for (let i = 0; i < 60; i++) {
    const w = i * 0.7, r = 0.4 + ((i * 37) % 23) / 10, a = neu('zaun-frei', [[-6, 0], [6, 0.4]]), b = neu(i % 3 ? 'zaun-frei' : 'hecke-frei', [[r * Math.cos(w), r * Math.sin(w) * 0.3], [r * Math.cos(w) + 5 * Math.cos(w * 1.7), 5 * Math.sin(w * 1.7)]], {}, i % 3 ? 0.12 : 0.6), an = GBSTOSS.finde([a, b], { haeuser: [] }).get(b.id);
    const v = L.linie(b.o.f), n = L.linie(b.o.f, 0.1, an);
    assert.ok(Math.hypot(v.at(0).x - n.at(0).x, v.at(0).y - n.at(0).y) < 1.05 && n.G > v.G - 1.05, `${i}: ${v.G.toFixed(2)} → ${n.G.toFixed(2)} ${JSON.stringify(an)}`);
  }
});

test('worked out from the plan: the same twice, gone when they part; the gate stays where it is; a fence is stronger than its option', () => {
  globalThis.window = globalThis.window || {};
  const a = neu('zaun-frei', [[-4, 0], [0, 0]]), b = neu('zaun-frei', [[0.2, 0.1], [0, 5]], { tor: 2.5 }), items = [a, b], gebaut = it => GBBAU.build(it.typ, it.o);
  const tor = it => { const D = GBBAU.build(it.typ, it.o).doors[0]; return F.welt(it, [[D.x, D.y]])[0]; };
  const vorher = tor(b);
  assert.equal(GBSTOSS.setze(items, gebaut), true);
  assert.equal(GBSTOSS.setze(items, gebaut), false);
  assert.ok(b.o.stoss && !a.o.stoss);
  const nachher = tor(b);
  assert.ok(Math.hypot(nachher[0] - vorher[0], nachher[1] - vorher[1]) < 0.25, 'the gate moved ' + Math.hypot(nachher[0] - vorher[0], nachher[1] - vorher[1]));
  b.x += 3;
  assert.equal(GBSTOSS.setze(items, gebaut), true);
  assert.equal(b.o.stoss, undefined);
  // the option is cleaned like every other
  const r = GBKAT.opts('zaun-frei', { f: a.o.f, stoss: { a: { s: 'x', q: [1, 'y'], ohne: 1, k: 'zaun' }, e: { s: 0.3, q: [1, 2], ohne: true }, m: [2, -1, 'z'] } });
  assert.deepEqual(r.stoss, { a: { k: 'zaun' }, e: { s: 0.3, q: [1, 2], ohne: true }, m: [2] });
  assert.equal(GBKAT.opts('zaun-frei', { f: a.o.f, stoss: 7 }).stoss, undefined);
});

test('a building’s wall takes hold of an end that comes near', () => {
  const H = [haus(-2, 2, -2, 2)];
  assert.deepEqual(GBSTOSS.wand([2.3, 1], 0.5, H).p, [2, 1]);
  assert.equal(GBSTOSS.wand([2.7, 1], 0.5, H), null);
  assert.ok(GBSTOSS.wand([1.9, 1], 0.5, H), 'also from inside, near the wall');
});
