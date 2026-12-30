// V65 zu Fuß: the rules of moving things while one stands in the garden (src/gg/gg_zufuss_rein.js) – when something offers itself, what is meant, how it lies in the hand,
// where it settles, why it does not fit
import test from 'node:test';
import assert from 'node:assert/strict';
import { GGFUSSREIN as R } from '../../src/gg/gg_zufuss_rein.js';
import { GGGENREIN } from '../../src/gg/gg_geniessen_rein.js';
import { GGFINGER } from '../../src/gg/gg_finger.js';

const kasten = (x, y, w, d, h, z = 0) =>
  [-1, 1].flatMap(i => [-1, 1].flatMap(j => [z, z + h].map(k => [x + (i * w) / 2, y + (j * d) / 2, k])));
const auge = [0, 0, 1.65],
  nach = (x, y, z) => {
    const v = [x - auge[0], y - auge[1], z - auge[2]],
      l = Math.hypot(...v);
    return v.map(q => q / l);
  };
const K = (d, L) =>
  L.map(q => ({
    liegt: false,
    gross: Math.max(q.w || 0.5, q.t || 0.5),
    ...q,
    d: Math.hypot(q.x, q.y) - 0.25,
    s: R.sicht(auge, d, kasten(q.x, q.y, q.w || 0.5, q.t || 0.5, q.h || 0.9)),
  }));

test('words: what happens to it, never „anfassen“', () => {
  assert.equal(R.wort(R.art({})), 'umstellen');
  assert.equal(R.wort(R.art({ pflanze: true })), 'umpflanzen');
  assert.equal(R.wort(R.art({ haus: true })), 'versetzen');
  assert.equal(R.wort(R.art({ liegt: true })), 'Form ändern');
  assert.equal(R.wort(R.art({ linie: true })), 'Form ändern');
  // … and none of them reaches the garden one only enjoys
  for (const w of ['umstellen', 'umpflanzen', 'versetzen', 'Form ändern'])
    assert.equal(GGGENREIN.erlaubt('x', 'Gartenbank ' + w), false, w);
  assert.equal(GGGENREIN.erlaubt('gginnen:3:0', 'Hinsetzen · Gartenbank'), true);
});

test('nothing offers itself while one walks or lets the eye wander', () => {
  let r = null;
  for (let i = 0; i < 20; i++) r = R.ruht(r, { v: 1.4, w: 0, dt: 0.1 });
  assert.equal(r.still, false);
  assert.equal(R.ruht(null, { v: 0, w: 60, dt: 0.1 }).still, false);
  assert.equal(R.ruht(null, { v: 0, w: 8, dt: 0.1 }).still, true);
  let A = null;
  for (let i = 0; i < 30; i++) A = R.angebot(A, { k: 'bau:1', still: false, dt: 0.1 });
  assert.equal(A.da, '');
});

test('a thing one looks at offers itself after a third of a second, what lies after a second', () => {
  const wann = nach => {
    let A = null;
    for (let i = 1; i < 40; i++) {
      A = R.angebot(A, { k: 'x', nach, still: true, dt: 0.05 });
      if (A.da) return i * 0.05;
    }
    return Infinity;
  };
  assert.ok(Math.abs(wann(R.NACH) - 0.4) < 0.06, String(wann(R.NACH)));
  assert.ok(Math.abs(wann(R.NACHLIEGT) - 1.05) < 0.06, String(wann(R.NACHLIEGT)));
  // looked for only after a moment of rest: that moment counts
  assert.equal(R.angebot(null, { k: 'x', schon: 0.2 }).t, 0.2);
  assert.equal(R.angebot({ k: 'y', t: 1, da: '', weg: 0 }, { k: 'x', schon: 0.2 }).t, 0);
  // another thing: it begins anew, and the old one is gone at once
  let A = { k: 'x', t: 3, da: 'x', weg: 0 };
  A = R.angebot(A, { k: 'y', dt: 0.05 });
  assert.equal(A.da, '');
  // one walks off: a moment more, then it is gone
  let B = { k: 'x', t: 3, da: 'x', weg: 0 };
  B = R.angebot(B, { still: false, dt: 0.1 });
  assert.equal(B.da, 'x');
  for (let i = 0; i < 3; i++) B = R.angebot(B, { still: false, dt: 0.1 });
  assert.equal(B.da, '');
});

test('what the eye rests on: not what lies a little nearer, nor the bed behind the bench', () => {
  // a table at 3.4 m, a chair before it a little to the side: the look goes past its back to the middle of the table
  const d = nach(0, 3.4, 0.7),
    L = K(d, [
      { x: 0.42, y: 2.4, h: 0.95 },
      { x: 0, y: 3.4, w: 1, t: 1, h: 0.75 },
    ]);
  assert.equal(R.waehle(L), 1);
  // straight at the chair: the chair
  assert.equal(
    R.waehle(
      K(nach(0.42, 2.4, 0.5), [
        { x: 0.42, y: 2.4, h: 0.95 },
        { x: 0, y: 3.4, w: 1, t: 1, h: 0.75 },
      ])
    ),
    0
  );
  // a small lantern three degrees beside the crosshair is found; a house must be looked at
  const v = nach(0.17, 3, 0.2);
  assert.equal(R.waehle(K(v, [{ x: 0, y: 3, w: 0.15, t: 0.15, h: 0.3 }])), 0);
  // too far away: nothing
  assert.equal(R.waehle(K(nach(0, 9, 0.5), [{ x: 0, y: 9 }])), -1);
  // the bed under the bench only when no bench is there, and only when one looks down
  const beet = { liegt: true, gross: 4, bei: 2.5, d: 0, s: { neben: 0, mitte: [0, 0], r: 9 } },
    bank = K(nach(0, 2.6, 0.4), [{ x: 0, y: 2.6, w: 1.5, h: 0.8 }])[0];
  assert.equal(R.waehle([beet, bank], { tief: -26 }), 1);
  assert.equal(R.waehle([beet], { tief: -26 }), 0);
  assert.equal(R.waehle([beet], { tief: -6 }), -1);
  assert.equal(R.waehle([{ ...beet, bei: 8 }], { tief: -20 }), -1);
  // what lies on something else is the one meant
  assert.equal(
    R.waehle(
      [
        { ...beet, gross: 12 },
        { ...beet, gross: 2 },
      ],
      { tief: -30 }
    ),
    1
  );
});

test('sicht: on it, beside it, behind one', () => {
  const s = R.sicht(auge, nach(0, 3, 0.45), kasten(0, 3, 0.5, 0.5, 0.9));
  assert.equal(s.neben, 0);
  assert.ok(Math.hypot(...s.mitte) < 3, JSON.stringify(s.mitte));
  const t = R.sicht(auge, nach(1.2, 3, 0.45), kasten(0, 3, 0.5, 0.5, 0.9));
  assert.ok(t.neben > 10 && t.mitte[0] < 0, JSON.stringify([t.neben, t.mitte]));
  assert.equal(R.sicht(auge, [0, -1, 0], kasten(0, 3, 0.5, 0.5, 0.9)), null);
});

test('in the hand: never under one’s feet, never too far, and looking up it stays where it was held', () => {
  const M = R.mass(0.45);
  assert.equal(M.nah, 1.45);
  assert.equal(M.fern, 9.5);
  assert.ok(R.mass(3).nah === 4 && R.mass(7).fern === 12);
  let W = { d: 3, dr: 3, t: 0 };
  for (let i = 0; i < 20; i++) W = R.weite(W, 3, M, 0.016);
  assert.equal(R.weite(W, 0.3, M).d, 1.45);
  // the look flies up over the horizon: the far end for a frame or two, then where it was held
  W = R.weite(W, 7, M, 0.016);
  W = R.weite(W, 9.4, M, 0.016);
  W = R.weite(W, null, M, 0.016);
  assert.equal(W.d, 3);
  // held far away for a while: it stays there
  for (let i = 0; i < 30; i++) W = R.weite(W, 8, M, 0.016);
  assert.equal(R.weite(W, null, M).d, 8);
});

test('nothing jumps: it stays until one looks or walks, then it closes up and never by itself', () => {
  const h = { yaw: 90, pitch: -20, x: 0, y: 0 };
  assert.equal(R.los(h, { yaw: 90.6, pitch: -20.3, x: 0.02, y: 0 }), false);
  assert.equal(R.los(h, { yaw: 93, pitch: -20, x: 0, y: 0 }), true);
  assert.equal(R.los(h, { yaw: 90, pitch: -20, x: 0.4, y: 0 }), true);
  // pushed with the arrows it takes a real turn
  assert.equal(R.los(h, { yaw: 94, pitch: -20, x: 0, y: 0 }, true), false);
  assert.equal(R.los(h, { yaw: 101, pitch: -20, x: 0, y: 0 }, true), true);
  let v = [6, -1.2];
  for (let i = 0; i < 100; i++) v = R.folge(v, 0, 0);
  assert.deepEqual(v, [6, -1.2]);
  for (let i = 0; i < 12; i++) v = R.folge(v, 2, 0);
  assert.ok(Math.abs(v[0]) < 0.4 && Math.abs(v[1]) < 0.1, JSON.stringify(v));
  assert.ok(Math.abs(R.weich(0, 1, 0.07) - 0.632) < 0.01);
  // over north: the short way round
  assert.ok(R.weichAz(350, 10, 0.07) > 355 || R.weichAz(350, 10, 0.07) < 10);
});

test('the arrows: ten centimetres along the garden, as the picture shows it', () => {
  assert.deepEqual(R.schub('ArrowUp', 4), [0, 0.1]);
  assert.deepEqual(R.schub('ArrowRight', 4), [0.1, 0]);
  assert.deepEqual(
    R.schub('ArrowUp', 100).map(v => v + 0),
    [0.1, 0]
  );
  const [x, y] = R.schub('ArrowUp', 30, 23.5);
  assert.ok(Math.abs(Math.hypot(x, y) - 0.1) < 1e-3 && Math.abs((Math.atan2(x, y) * 180) / Math.PI - 23.5) < 0.2);
  assert.equal(R.schub('w', 0), null);
});

test('it settles at the nearest right place, else it stays there in red', () => {
  // a wall along x = 0: what is less than 0.3 m from it does not fit
  const wand = x => (x > 0.3 ? { lv: 0, text: '' } : { lv: 2, text: 'überschneidet sich mit Holzhaus' }),
    r = R.platz([0.05, 5], wand, {});
  assert.ok(r.lv === 0 && r.x > 0.3 && r.x < 0.5 && Math.abs(r.y - 5) < 0.2 && r.weg < 0.45, JSON.stringify(r));
  // it fits: exactly there
  assert.deepEqual([R.platz([1, 5], wand, {}).x, R.platz([1, 5], wand, {}).weg], [1, 0]);
  // no place within a metre: there, with the reason
  const n = R.platz([-3, 5], wand, {});
  assert.ok(n.lv === 2 && n.x === -3 && /Holzhaus/.test(n.text));
  // the place of a moment ago is kept while it is as good: no jumping to and fro
  const w = R.platz([0.05, 5], wand, {}, { war: [0.42, 5.1] });
  assert.deepEqual([w.x, w.y], [0.42, 5.1]);
  // in small portions: it goes on where it stopped
  const S = {};
  let k = 0,
    mal = 0,
    e;
  do {
    k = 0;
    e = R.platz([0.05, 5], wand, S, { zeit: () => k++ < 3 });
    mal++;
  } while (e.offen && mal < 200);
  assert.ok(!e.offen && e.lv === 0 && mal > 1, String(mal));
});

test('why it does not fit: one short sentence', () => {
  assert.equal(R.grund('überschneidet sich mit Lagerfeuer'), 'kein Platz: Lagerfeuer');
  assert.equal(
    R.grund('Gartenlaube: nur 2,4 m von der Grenze – 3 m Abstand halten.'.replace('Gartenlaube: ', '')),
    '60 cm zu nah an der Grenze'
  );
  assert.equal(R.grund('3,1 m vom Bach – im Gewässerrandstreifen'), '1,9 m zu nah am Bach');
  assert.equal(R.grund('steht nicht ganz auf dem Grundstück'), 'steht über der Grenze');
  assert.equal(R.grund('steht auf dem Weg'), 'steht auf dem Weg');
  assert.equal(R.grund('steht im Beet'), 'steht im Beet');
  assert.equal(R.grund(''), 'hier geht es nicht');
  assert.equal(R.zuNah(0.2, 0.5, 'am Haus'), '30 cm zu nah am Haus');
});

test('a table takes its chairs and what stands on it along', () => {
  const t = { x: 0, y: 0, hx: 0.5, hy: 0.5 },
    L = [
      { id: 1, x: 0.9, y: 0, sitz: true, hx: 0.3, hy: 0.3 },
      { id: 2, x: -1.1, y: 0.2, sitz: true, hx: 0.3, hy: 0.3 },
      { id: 3, x: 3, y: 0, sitz: true, hx: 0.3, hy: 0.3 },
      { id: 4, x: 0.1, y: 0.1, sitz: false, hx: 0.1, hy: 0.1, auf: true },
      { id: 5, x: 1, y: 1, sitz: false, hx: 0.2, hy: 0.2, auf: true },
    ];
  assert.deepEqual(R.gedeck(t, L), [1, 2, 4]);
  assert.equal(R.mitStuehlen('Runder Tisch', 4), 'Runder Tisch mit vier Stühlen');
  assert.equal(R.mitStuehlen('Runder Tisch', 1), 'Runder Tisch mit einem Stuhl');
  assert.equal(R.mitStuehlen('Runder Tisch', 0), 'Runder Tisch');
});

test('fingers: the hints for new things say nothing of keys', () => {
  const F = GGFINGER.lies('Bank · Mausrad dreht · Klick setzt · Q abbrechen · Alt Maus frei');
  assert.equal(F.text, 'Bank · Tippen setzt');
});
