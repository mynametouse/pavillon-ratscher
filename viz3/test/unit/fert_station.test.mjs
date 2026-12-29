// V39: from the panel to the parcel somebody is seen at every machine one can choose (fert/fert_station.js): no way without a picture, the scenes well told
import test from 'node:test';
import assert from 'node:assert/strict';
import { FBLOCK } from '../../src/fert/fert_block.js';
import { FBRETT } from '../../src/fert/fert_brett.js';
import { FHANDW } from '../../src/fert/fert_hand.js';
import { FSTATION } from '../../src/fert/fert_station.js';
import { FWEGE } from '../../src/fert/fert_wege.js';
for (const n of ['leim', 'saege', 'tisch', 'oel', 'laser', 'packen', 'arm', 'idee', 'teilen', 'handfraes'])
  await import(`../../src/fert/fert_st_${n}.js`);
// ways the film shows with pictures of its own (gg/gg_fertigung_block.js, gg_fertigung_hand.js), the router's (gg/gg_fertigung_fraese.js), and those still to come
const FILM = {
  platten: [],
  leimen: ['zwingen', 'rahmen'],
  saegen: ['zwei', 'klotz', 'hub', 'mass'],
  format: ['schlitten', 'hobel'],
  'planen-o': ['trommel', 'serie', 'grob'],
  'planen-u': ['trommel', 'serie', 'grob'],
  rille: ['schablone', 'rahmen'],
  kante: ['kantenfraese'],
  wenden: ['hand', 'anschlag', 'arm'],
  schweizer: ['blatt', 'serie'],
  schleifen: ['hand', 'trommel', 'fein'],
  waessern: ['schwamm', 'spitzen'],
  fein: ['hand', 'kurz', 'eins240'],
  raeuchern: ['kiste'],
  oelen: ['lappen'],
};
const NOCH = (process.env.NOCH || '').split(' ');
const B = FBRETT.ok({ l: 398, b: 250, h: 30, holz: 'raeucher', gravur: 'Ratscher', rille: true, unten: 'schweizer' });
test('no way without a picture', () => {
  const ohne = [];
  for (const s of FWEGE.SCHRITTE)
    for (const w of s.wege)
      if (w.k !== 'cnc' && !(FILM[s.id] || []).includes(w.k) && !FSTATION.fuer(s.id, w.k)) ohne.push(s.id + ':' + w.k);
  assert.deepEqual(
    ohne.filter(q => !NOCH.includes(q)),
    []
  );
});
test('every scene is well told: parts of a few seconds, words for each, a chapter that exists', () => {
  const kap = FBLOCK.KAPITEL.map(k => k[0]);
  for (const D of FSTATION.L)
    for (const weg of D.wege) {
      const S = D.schritte0(B, weg, {}),
        d = S.reduce((n, s) => n + s[1], 0);
      assert.ok(kap.includes(D.kap), D.id + ' ' + D.kap);
      assert.ok(d >= 9 && d <= 60, `${D.id}/${weg}: ${d} s`);
      assert.equal(new Set(S.map(s => s[0])).size, S.length, D.id + ': two parts of one name');
      for (const [teil, s, text, tun] of S) {
        assert.ok(s >= 1.5 && s <= 16, `${D.id}:${teil} ${s} s`);
        assert.ok(text.length > 3 && text.length < 60, `${D.id}:${teil} „${text}“`);
        assert.ok(tun.length > 10 && tun.length < 230, `${D.id}:${teil} „${tun}“ ${tun.length}`);
      }
    }
});
test('every stage is a whole story up to the parcel, the two beside the row as well', () => {
  for (const q of [...FWEGE.STUFEN, ...FWEGE.NEBEN]) {
    const we = q.wege,
      A = FBLOCK.ablauf(B, { rauch: true, presse: we.leimen === 'zwingen' ? 'zwingen' : 'rahmen', fraese: we['planen-o'] === 'cnc', hand: FHANDW.schritte(B, we, () => 1), wege: we, min: () => 1 }), // prettier-ignore
      ids = A.schritte.map(s => s.id);
    assert.equal(new Set(ids).size, ids.length, q.id + ': every step has a name of its own');
    assert.match(ids.at(-1), /^(arm_)?packen:/, q.id);
    assert.deepEqual(A.kapitel.map(k => k.id).slice(-4), ['rauch', 'oel', 'gravur', 'packen'], q.id);
    assert.ok(A.d > 240 && A.d < 660, `${q.id}: ${A.d} s`);
    for (const [id, s] of A.fuer) assert.ok(!ids.includes(id) && ids.includes(s.id), id);
  }
});
test('today is shown as it is done today, only checking and packing come from a scene', () => {
  const we = FWEGE.STUFEN[0].wege,
    A = FBLOCK.ablauf(B, {
      rauch: true,
      presse: 'zwingen',
      fraese: false,
      hand: FHANDW.schritte(B, we, () => 1),
      wege: we,
      min: () => 1,
    }),
    szenen = [...new Set(A.schritte.filter(s => s.szene).map(s => s.szene))];
  assert.deepEqual(szenen, ['plattenwagen', 'laser', 'pruefen', 'packen']);
  for (const id of [
    'leim-1',
    'pressen',
    'heben',
    'scheibe-1',
    'trommel-o',
    'saeumen',
    'fase',
    'rille',
    'schweizer',
    'g120',
    'wasser',
    'k320',
    'kiste',
    'nacht',
    'oelen',
  ])
    assert.ok(A.von ? A.von.has(id) : A.schritte.some(s => s.id === id), id);
});
test('one arm: every scene of it is told how the one before has left it', () => {
  const ruf = [],
    neu = (id, mehr) =>
      FSTATION.neu(Object.assign({ id, schritt: 's_' + id, wege: ['x'], kap: 'hand', schritte: (B, weg, o) => (ruf.push([id, o.vor, o.laden]), [['los', 3, 'Los geht es', 'Es geht los.'], ['fertig', 3, 'Fertig', 'Es ist fertig.']]) }, mehr)); // prettier-ignore
  neu('p1', { kopf: 'schleifer', dock: 'schleiftisch' });
  neu('p2', {});
  neu('p3', { kopf: 'greifer', dock: 'tauchbad' });
  const S = ['s_p1', 's_p2', 's_p11', 's_p3'].map(id => ({ id, kap: 'hand', d: 1 })),
    we = { s_p1: 'x', s_p2: 'x', s_p3: 'x' },
    K = FSTATION.kette(
      S,
      id => ({ s_p11: 's_p1' })[id] || id,
      {},
      we,
      () => 1,
      [],
      { laden: 'l' }
    ),
    eins = { kopf: 'schleifer', dock: 'schleiftisch' };
  FSTATION.L.splice(-3);
  assert.deepEqual(ruf, [
    ['p1', null, 'l'],
    ['p2', undefined, 'l'],
    ['p1', eins, 'l'],
    ['p3', eins, 'l'],
  ]);
  assert.deepEqual(
    K.L.map(s => [s.id, s.vor]),
    [
      ['p1:los', null],
      ['p1:fertig', null],
      ['p2:los', undefined],
      ['p2:fertig', undefined],
      ['p1:los#2', eins],
      ['p1:fertig#2', eins],
      ['p3:los', eins],
      ['p3:fertig', eins],
    ]
  );
});
