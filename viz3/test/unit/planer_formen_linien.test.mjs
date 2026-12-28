// contour lines, the cut through the ground, and what is said about an earthwork (src/grund/formen/formen_linien.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FORMENLINIEN as L } from '../../src/grund/formen/formen_linien.js';
import { FORMENREIN as F } from '../../src/grund/formen/formen_rein.js';

const nah = (a, b, q, was = '') => assert.ok(Math.abs(a - b) <= q, `${was} ${a} statt ${b} (± ${q})`),
  F64 = { p: [[-3, -2, 1], [3, -2, 1], [3, 2, 1], [-3, 2, 1]], zu: true }, // prettier-ignore
  hang = (x, y) => 0.2 * y,
  ding = (o, typ = 'boden-eben') => ({ id: 1, typ, x: 0, y: 0, az: 90, o: { f: F64, ...o } });

test('on an even slope the contour lines run straight across it, as far apart as they should', () => {
  const Q = L.hoehenlinien(hang, [-10, 10, -10, 10], { schritt: 1, stufe: 0.5 });
  assert.deepEqual(Q.map(q => q.z).sort((a, b) => a - b), [-1.5, -1, -0.5, 0, 0.5, 1, 1.5]); // prettier-ignore
  for (const q of Q) {
    assert.ok(Math.abs(q.P[0][0] - q.P[q.P.length - 1][0]) > 19.9, 'from edge to edge in one piece');
    for (const [, y] of q.P) nah(y, q.z / 0.2, 1e-6);
    assert.ok(q.P.length < 4, 'a straight line needs no points in between');
  }
});
test('round a hill they are closed, one inside the other', () => {
  const Q = L.hoehenlinien((x, y) => 2 - 0.02 * (x * x + y * y), [-9.7, 9.7, -9.7, 9.7], {
    schritt: 0.5,
    stufe: 0.5,
  }).filter(q => q.z > 0.5);
  assert.equal(Q.length, 2);
  for (const q of Q) {
    assert.ok(q.zu);
    const r = Math.sqrt((2 - q.z) / 0.02);
    for (const [x, y] of q.P) nah(Math.hypot(x, y), r, 0.05);
  }
});
test('a contour line stops at a building and goes on behind it', () => {
  const haus = [[-4, -3], [4, -3], [4, 3], [-4, 3]], // prettier-ignore
    alle = L.hoehenlinien(hang, [-10, 10, -10, 10], { schritt: 1, stufe: 0.5 }),
    Q = L.ohneDach(alle, [haus]);
  assert.equal(alle.length, 7);
  assert.equal(Q.length, 10, 'the three that would cross the roof are in two pieces'); // y = -2.5, 0, 2.5
  const durch = Q.filter(q => Math.abs(q.z) < 0.6).sort((a, b) => a.z - b.z || a.P[0][0] - b.P[0][0]);
  assert.equal(durch.length, 6);
  for (const q of durch) {
    const X = q.P.map(p => p[0]);
    nah(Math.min(...X.map(Math.abs)), 4.5, 0.01, 'half a metre beside the wall: there is the eaves');
    nah(Math.max(...X.map(Math.abs)), 10, 0.01);
  }
  assert.deepEqual(L.ohneDach(alle, []), alle, 'without buildings nothing changes');
  // a ring round a hill with a hut on it: a small one is gone, a larger one is whole
  const berg = L.hoehenlinien((x, y) => 2 - 0.02 * (x * x + y * y), [-9.7, 9.7, -9.7, 9.7], {
      schritt: 0.5,
      stufe: 0.5,
    }),
    auf = L.ohneDach(berg, [haus]);
  assert.ok(berg.some(q => q.z === 1.5) && !auf.some(q => q.z === 1.5 && q.zu), 'r = 5 m runs into the corners');
  assert.ok(
    auf.some(q => q.z === 1 && q.zu),
    'r = 7 m does not'
  );
});
test('the step between two lines follows how much the land rises: never a jungle, never nothing', () => {
  for (const [hoch, stufe] of [[0.3, 0.1], [1.2, 0.1], [2.5, 0.25], [6, 0.5], [12, 1], [40, 5]]) assert.equal(L.stufe(hoch), stufe, String(hoch)); // prettier-ignore
});
test('every fifth line is a strong one with its height, at a level garden there is none', () => {
  const Q = L.hoehenlinien(hang, [-10, 10, -10, 10], { schritt: 1, stufe: 0.1 });
  assert.deepEqual(Q.filter(q => q.haupt).map(q => q.z).sort((a, b) => a - b), [-1.5, -1, -0.5, 0, 0.5, 1, 1.5]); // prettier-ignore
  assert.equal(L.hoehenlinien(() => 0.03, [-10, 10, -10, 10], { schritt: 1, stufe: 0.1 }).length, 0);
});
test('the cut runs down the hill through the middle and shows the land before and after', () => {
  const K = F.aus([ding({})], hang),
    S = L.schnitt(K, 0);
  nah(S.a[0], S.b[0], 0.01, 'straight down the slope');
  const mitte = S.q.filter(q => Math.abs(q.s - S.lang / 2) < 1.5);
  assert.ok(mitte.length > 10);
  for (const q of mitte) nah(q.nach, K.werke[0].z, 0.01);
  nah(S.q[0].vor, S.q[0].nach, 1e-3, 'it begins where nothing changes');
  nah(S.q[S.q.length - 1].vor, S.q[S.q.length - 1].nach, 1e-3);
  assert.ok(Math.max(...S.q.map(q => q.nach - q.vor)) > 0.3 && Math.min(...S.q.map(q => q.nach - q.vor)) < -0.3);
});
test('at a wall the cut jumps, it does not lean', () => {
  const S = L.schnitt(F.aus([ding({ rand: 'mauer' })], hang), 0);
  let sprung = 0;
  for (let i = 1; i < S.q.length; i++)
    if (Math.abs(S.q[i].nach - S.q[i - 1].nach) > 0.3) (nah(S.q[i].s, S.q[i - 1].s, 0.012), sprung++);
  assert.equal(sprung, 2);
});
test('the picture of the cut: earth taken away and put on, both heights in words', () => {
  const s = L.bild(L.schnitt(F.aus([ding({})], hang), 0), { b: 260 });
  assert.ok(/^<svg[^>]*viewBox="0 0 260 /.test(s) && s.endsWith('</svg>'));
  assert.ok(s.includes('class="ab"') && s.includes('class="auf"') && !/NaN|undefined|Infinity/.test(s));
});
test('a wall is seen in the cut, a bank is none; the ends carry the letters they have in the plan', () => {
  const S = o => L.bild(L.schnitt(F.aus([ding(o)], hang), 0), { b: 260 }),
    n = s => (s.match(/class="wand"/g) || []).length;
  assert.deepEqual([n(S({})), n(S({ rand: 'mauer-unten' })), n(S({ rand: 'mauer' }))], [0, 1, 2]);
  assert.match(S({}), /class="ende"[^>]*>A<.*class="ende"[^>]*>B</);
});
const saetze = (o, r = {}, typ) => {
  const K = F.aus([ding(o, typ)], r.hang || hang);
  return L.hinweise(K, 0, { grenze: r.grenze || [[-50, -50], [50, -50], [50, 50], [-50, 50]], baeume: r.baeume || [], haeuser: r.haeuser || [], land: r.land || '', gel: r.gel }); // prettier-ignore
};
test('nothing to say about a small level area in the middle of the garden', () =>
  assert.deepEqual(saetze({ boesch: 'flach' }), []));
test('it says when the bank runs over the boundary, when it never ends, when a wall is high', () => {
  assert.deepEqual(saetze({}, { grenze: [[-50, -2.3], [50, -2.3], [50, 50], [-50, 50]] }).map(q => q.id), ['grenze']); // prettier-ignore
  assert.deepEqual(saetze({ boesch: 'flach' }, { hang: (x, y) => 0.45 * y }).map(q => q.id), ['endlos']); // prettier-ignore
  assert.deepEqual(saetze({ rand: 'mauer', stufe: 'oben' }, { hang: (x, y) => 0.45 * y }).map(q => q.id), ['mauer']); // prettier-ignore
});
test('it says when roots are dug up or buried, when is dug beside a house', () => {
  assert.deepEqual(saetze({}, { baeume: [{ x: 0, y: 2, r: 2 }] }).map(q => q.id), ['wurzeln']); // prettier-ignore
  assert.deepEqual(saetze({}, { baeume: [{ x: 0, y: 12, r: 2 }] }), []);
  assert.deepEqual(saetze({ stufe: 'unten' }, { haeuser: [[[-3, 2.4], [3, 2.4], [3, 8], [-3, 8]]] }).map(q => q.id), ['haus']); // prettier-ignore
});
const steil = { hang: (x, y) => 0.7 * y };
test('what a rule says comes with its source', () => {
  const S = [
    ...saetze({ rand: 'mauer', stufe: 'oben' }, { ...steil, land: 'TH' }),
    ...saetze({}, { baeume: [{ x: 0, y: 2, r: 2 }] }),
    ...saetze({ stufe: 'unten' }, { haeuser: [[[-3, 2.4], [3, 2.4], [3, 8], [-3, 8]]] }), // prettier-ignore
  ];
  assert.deepEqual([...new Set(S.map(q => q.id))].sort(), ['haus', 'mauer', 'recht', 'wurzeln']);
  for (const h of S) assert.ok(/^https:\/\//.test(h.link) && h.von.length > 8, h.id);
});
test('the law of the state: a wall higher than it lets one build needs a permit, a lower one needs no word', () => {
  const recht = (o, r) => saetze(o, r).filter(q => q.id === 'recht');
  const [r, ...mehr] = recht({ rand: 'mauer', stufe: 'oben' }, { ...steil, land: 'TH' });
  assert.match(r.text, /Mauer.*Thüringen/);
  assert.deepEqual(mehr, []);
  assert.deepEqual(recht({ rand: 'mauer', stufe: 'oben' }, steil), [], 'no state, no law');
  assert.deepEqual(recht({ rand: 'mauer' }, { land: 'TH' }), []);
  assert.match(recht({ stufe: 'oben' }, { ...steil, land: 'BY' })[0].text, /Aufschüttung.*Bayern/);
});
test('a hollow tells how large a roof it can take the rain of', () => {
  assert.equal(L.dach(1.8), 60); // m² in a downpour of 30 l/m²
  assert.equal(L.dach(0.02), 0);
});
test('the gravest comes first: what cannot be built, then danger, then law and roots', () => {
  const ids = saetze({ rand: 'mauer', stufe: 'unten' }, { ...steil, land: 'TH', baeume: [{ x: 0, y: 2, r: 2 }], haeuser: [[[-3, 2.4], [3, 2.4], [3, 8], [-3, 8]]] }).map(q => q.id); // prettier-ignore
  assert.deepEqual(ids, ['haus', 'mauer', 'recht', 'wurzeln']);
});

// ---------------- the steps of a way ----------------
// a way 12 m straight up the slope, 1.2 m wide
const WEG = { p: [[0, -6], [0, 6]], b: 1.2 }, // prettier-ignore
  weg = (f = WEG, o = {}, h = (x, y) => 0.25 * y) => F.aus([{ id: 1, typ: 'boden-stufen', x: 0, y: 0, az: 90, o: { f, rand: 'boeschung', ...o } }], h); // prettier-ignore
test('the cut of a way runs along it from its lower end, over the steps as one treads on them', () => {
  for (const p of [WEG.p, [...WEG.p].reverse()]) {
    const K = weg({ ...WEG, p }),
      S = L.schnitt(K, 0);
    nah(S.a[1], -6, 0.01, 'A lies below');
    nah(S.b[1], 6, 0.01);
    nah(S.lang, 12, 0.02);
    assert.equal(S.stufen.length, K.werke[0].stufen.length);
    assert.ok(S.stufen.length > 12);
    S.stufen.forEach((q, i) => {
      assert.ok(q.s1 > q.s0 && q.oben > q.unten, 'a body');
      if (i) assert.ok(q.s0 > S.stufen[i - 1].s0 && q.oben > S.stufen[i - 1].oben, 'upwards one after the other');
      const drauf = S.q.filter(r => r.s > q.s0 + 0.03 && r.s < q.s1 - 0.03);
      assert.ok(drauf.length, 'seen on every step');
      for (const r of drauf) nah(r.nach, q.oben, 0.02, 'the line lies on the stone');
    });
  }
});
test('a way round a corner: its cut is as long as the way, not as the straight line', () => {
  const S = L.schnitt(weg({ p: [[-5, -4], [0, -4], [0, 6]], b: 1.2 }), 0); // prettier-ignore
  assert.ok(S.lang > 14 && S.lang < 15.4, String(S.lang)); // (its uppermost stone reaches on)
  assert.equal(S.linie.length > 2, true, 'and the plan shows its line');
});
test('in the picture every step is a stone; a long way is drawn higher than it is, and says so', () => {
  const s = L.bild(L.schnitt(weg(), 0), { b: 286 });
  assert.equal((s.match(/class="stufe"/g) || []).length, L.schnitt(weg(), 0).stufen.length);
  assert.equal((s.match(/class="wand"/g) || []).length, 0, 'a riser is no wall');
  assert.ok(!/NaN|undefined|Infinity/.test(s));
  const lang = L.schnitt(weg({ p: [[0, -20], [0, 20]], b: 1.2 }, {}, (x, y) => 0.04 * y + (Math.abs(y) < 2 ? 0.2 * y : 0.4 * Math.sign(y))), 0), // prettier-ignore
    t = L.bild(lang, { b: 286 });
  assert.match(t, /Höhe [23]-fach/);
  assert.doesNotMatch(s, /-fach/);
});
test('how many steps, how high, how deep, how much they climb', () => {
  const M = L.stufenmass(weg(), 0);
  assert.equal(M.n, weg().werke[0].stufen.length);
  nah(M.steigt, 3, 0.1);
  assert.ok(M.hoch[0] >= 0.1 && M.hoch[1] <= 0.19 && M.hoch[0] <= M.hoch[1]);
  for (const h of M.hoch) assert.ok(M.tief.some(t => Math.abs(2 * h + t - 0.64) < 0.04 || Math.abs(2 * h + t - 1.27) < 0.05), `${M.hoch} ${M.tief}`); // prettier-ignore
  assert.equal(
    L.stufenmass(
      weg(WEG, {}, (x, y) => 0.05 * y),
      0
    ).n,
    0
  );
});
test('steps too steep to be climbed with ease are named', () => {
  const eng = L.hinweise(weg({ p: [[0, -2], [0, 2]], b: 1.2 }, {}, (x, y) => (y > -0.4 ? (y > 0.4 ? 1.6 : (y + 0.4) * 2) : 0)), 0, { grenze: [[-50, -50], [50, -50], [50, 50], [-50, 50]] }); // prettier-ignore
  assert.ok(
    eng.some(h => h.id === 'eng' && /schräg/.test(h.text)),
    JSON.stringify(eng)
  );
  assert.ok(!L.hinweise(weg(), 0, { grenze: [[-50, -50], [50, -50], [50, 50], [-50, 50]] }).some(h => h.id === 'eng')); // prettier-ignore
});
test('a railing that stands is not asked for, the engineer still is; Bavaria asks for one from half a metre on', () => {
  const oben = { rand: 'mauer', stufe: 'oben' },
    [ohne, mit] = [false, true].map(gel => saetze(oben, { hang: (x, y) => 0.45 * y, gel }).find(q => q.id === 'mauer'));
  assert.match(ohne.text, /Geländer.*Statiker/);
  assert.match(mit.text, /Statiker/);
  assert.doesNotMatch(mit.text, /Geländer/);
  const halb = (land, gel) => saetze(oben, { hang: (x, y) => 0.18 * y, land, gel }).map(q => q.id);
  assert.ok(halb('BY', false).includes('gelaender'));
  assert.ok(!halb('BY', true).includes('gelaender'), 'it stands');
  assert.ok(!halb('TH', false).includes('gelaender'), 'elsewhere from a metre on');
});
test('from three steps on a handrail is spoken of, till there is one', () => {
  const R = { grenze: [[-50, -50], [50, -50], [50, 50], [-50, 50]] }, // prettier-ignore
    ids = (K, o = {}) => L.hinweise(K, 0, { ...R, ...o }).map(q => q.id),
    treppe = weg({ p: [[0, -6], [0, 6]], b: 1.2 }, {}, (x, y) => 0.4 * y); // prettier-ignore
  assert.ok(ids(treppe).includes('handlauf'), JSON.stringify(ids(treppe)));
  assert.ok(!ids(treppe, { gel: true }).includes('handlauf'));
  assert.ok(!ids(weg(WEG, {}, (x, y) => 0.05 * y)).includes('handlauf'), 'no steps');
});
