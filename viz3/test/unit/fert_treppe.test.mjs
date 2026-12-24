// V35: from today's workshop to tomorrow's, one step after the other (fert/fert_treppe.js FTREPPE, fert/fert_wege.js FWEGE.stand)
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { FTREPPE } from '../../src/fert/fert_treppe.js';
import { FABLAUF as A } from '../../src/fert/fert_ablauf.js';

const MITTEL = { l: 398, b: 250, h: 30 },
  GROSS = { l: 498, b: 300, h: 35 },
  stufe = id => A.STUFEN.find(s => s.id === id).wege,
  bau = (B, hat = []) => (A.stand(hat), FTREPPE.bau({ B }, hat));
afterEach(() => A.stand([]));

test('every step stands on those before it, and together they make up the whole way', () => {
  for (const B of [MITTEL, GROSS]) {
    const T = bau(B);
    let m = T.heute.m,
      eur = T.heute.kosten.alles,
      s0 = 0;
    assert.ok(T.L.length >= 8, String(T.L.length));
    for (const s of T.L) {
      assert.ok(s.J.m < m, s.id);
      assert.ok(Math.abs(m - s.J.m - s.minuten) < 1e-9 && Math.abs(eur - s.J.kosten.alles - s.jeBrett) < 1e-9, s.id);
      assert.ok(s.summe[0] >= s0 && s.summe[1] >= s.summe[0], s.id);
      assert.equal(s.ab, Math.ceil((s.eur[0] + s.eur[1]) / 2 / s.jeBrett), s.id);
      [m, eur, s0] = [s.J.m, s.J.kosten.alles, s.summe[0]];
    }
    assert.equal(T.ziel.m, m);
  }
});

test('first what costs nothing, then the rest of today’s machines, the new ones last', () => {
  const L = bau(MITTEL).L,
    neu = L.findIndex(s => s.neu);
  assert.equal(L[0].ab, 0);
  assert.ok(neu > 5 && L.slice(neu).every(s => s.neu), L.map(s => s.id).join(' '));
  const frei = L.slice(0, neu).map(s => s.ab === 0);
  assert.equal(
    frei.lastIndexOf(true),
    frei.filter(Boolean).length - 1,
    'nothing to buy comes before all that has a price'
  );
  assert.equal(L[L.length - 1].id, 'fraese');
  assert.ok(
    L.findIndex(s => s.id === 'grob') > L.findIndex(s => s.id === 'serie'),
    'one belt coarser only once they go through in one row'
  );
});

test('what only holds better is no step, and what needs the frame is not offered without it', () => {
  const T = bau(MITTEL);
  assert.ok(
    T.ohne.includes('presse') &&
      !T.L.some(s => s.id === 'presse' || s.id === 'walze') &&
      !T.anders.some(s => s.id === 'walze')
  );
  assert.ok(bau(GROSS, ['presse']).L.some(s => s.id === 'walze'));
});

test('other ways of the same work are reckoned against today', () => {
  const T = bau(MITTEL);
  assert.ok(T.anders.some(s => s.id === 'lohn') && T.anders.some(s => s.id === 'tisch'));
  for (const s of T.anders)
    assert.ok(Math.abs(T.heute.m - s.J.m - s.minuten) < 1e-9 && !T.L.some(q => q.id === s.id), s.id);
});

test('„Haben wir jetzt“: today goes along, the quicker way keeps what is there', () => {
  const vor = bau(MITTEL),
    h0 = Object.assign({}, stufe('heute')),
    s0 = Object.assign({}, stufe('schnell'));
  assert.deepEqual(h0, A.ANFANG);
  const hat = ['serie', 'fein'],
    T = bau(MITTEL, hat);
  assert.equal(stufe('heute')['planen-o'], 'serie');
  assert.equal(stufe('heute').fein, 'kurz');
  assert.deepEqual(Object.assign({}, stufe('schnell')), s0, 'all proposals together are what they were');
  assert.ok(T.heute.m < vor.heute.m - 5 && !T.L.some(s => hat.includes(s.id)));
  assert.deepEqual(
    T.davor.map(d => d.id),
    ['', 'serie'],
    'where they began, and every step but the last, which is today'
  );
  assert.ok(Math.abs(T.davor[0].m - vor.heute.m) < 1e-9 && T.davor[1].m < T.davor[0].m && T.heute.m < T.davor[1].m);
  assert.ok(Math.abs(T.ziel.m - vor.ziel.m) < 1e-9, 'the way ends where it ended before');
  A.stand([]);
  assert.deepEqual(Object.assign({}, stufe('heute')), h0);
});

test('once the router is there its steps stay with it', () => {
  const T = bau(MITTEL, ['serie', 'fraese']);
  assert.ok(T.heute.cnc);
  for (const w of [stufe('heute'), stufe('schnell')])
    assert.ok(w['planen-o'] === 'cnc' && w.rille === 'cnc' && w.zugabe === 3);
  assert.ok(
    T.L.length > 0 && T.L.every(s => Object.keys(s.wege).every(k => A.STUFEN[0].wege[k] !== 'cnc')),
    T.L.map(s => s.id).join(' ')
  );
});
