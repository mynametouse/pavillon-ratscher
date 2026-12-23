// v25-pflege: how much work a garden is (pflege/pf_aufwand.js), the rates and where they come from (pf_werte.js), who works when (pf_plan.js) – pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GPJAHRE } from '../../src/gplan/gp_jahre.js';
import { PFWERT } from '../../src/pflege/pf_werte.js';
import { PFAUF } from '../../src/pflege/pf_aufwand.js';
import { PFGERAET } from '../../src/pflege/pf_geraete.js';
import { PFPLAN } from '../../src/pflege/pf_plan.js';

const HEUTE = {
  gras: 900,
  kante: 200,
  obst: 2,
  hecke: 40,
  laub: 375,
  wand: 110,
  rinne: 24,
  glas: 1.8,
  glashaus: 1,
  moebel: 3,
};
const ding = (typ, o = {}, id = 1) => {
  const T = GBKAT.typ(typ),
    B = GBBAU.build(typ, o);
  return Object.assign({ id, typ, name: T.name, o: B.o }, T.kind === 'haus' || T.kind === 'offen' ? PFAUF.haus(B) : {});
};
const mit = (items, o = {}) =>
  PFAUF.rechne(Object.assign({ items, wer: 'wochenende', geraete: PFPLAN.team(items) }, o));
const h = (R, id) => (R.A.find(q => q.id === id) || { h: 0 }).h;
const nah = (a, b, e = 0.02) => Math.abs(a - b) <= e * Math.max(1, Math.abs(b));

test('the garden of today: about two hours a week in summer, mowing first, every work with a range and where it comes from', () => {
  const R = PFAUF.rechne({ heute: HEUTE, wer: 'wochenende' });
  assert.ok(R.woche > 1 && R.woche < 4, String(R.woche));
  assert.equal(R.A[0].id, 'rasen');
  for (const q of R.A) {
    assert.ok(q.von < q.h + 1e-9 && q.h < q.bis + 1e-9, `${q.id}: ${q.von} ${q.h} ${q.bis}`);
    assert.ok(q.woher[0].length > 20 && typeof q.woher[1] === 'string', q.id);
    assert.ok(
      nah(
        q.mon.reduce((s, v) => s + v, 0),
        q.h
      ) && q.teile.length,
      q.id
    );
    assert.ok(
      nah(
        q.teile.reduce((s, t) => s + t.h, 0),
        q.h
      ),
      q.id + ': its parts make the whole'
    );
  }
  assert.ok(
    nah(
      R.h,
      R.mon.reduce((s, v) => s + v, 0)
    )
  );
  assert.deepEqual(
    R.A.map(q => q.h),
    R.A.map(q => q.h).sort((a, b) => b - a)
  );
  assert.equal(PFAUF.rechne({}).h, 0, 'nothing there, nothing to do');
});

test('„Jahre“ and „Pflege“ tell one story: the same hours for lawn, meadow, beds, vegetables, hedges, paths', () => {
  const items = [
    ding('rasen', { w: 12, d: 10 }, 1),
    ding('wiese', { w: 10, d: 8 }, 2),
    ding('stauden', { w: 5, d: 2 }, 3),
    ding('gemuese', { w: 4, d: 3 }, 4),
    ding('hecke', { w: 10 }, 5),
    ding('kies', { w: 5, d: 4 }, 6),
  ];
  const R = mit(items),
    P = GPJAHRE.pflege(GPJAHRE.plan(items, []), 2, 'normal');
  for (const id of ['rasen', 'wiese', 'stauden', 'gemuese', 'hecke', 'kies', 'giessen', 'mulchen']) {
    const a = P.aufgaben.find(q => q.id === id);
    assert.ok(a && nah(h(R, id), a.h), `${id}: ${h(R, id)} ${a && a.h}`);
  }
});

test('what is planned changes the work the way it does in a garden', () => {
  const beet = p => h(mit([ding('beet-frei', { pflanzung: p })]), 'stauden');
  assert.ok(
    beet('praerie') < beet('stauden') && beet('stauden') < beet('rosen'),
    'a dense mixture asks for less, roses for more'
  );
  const hecke = a => mit([ding('hecke-frei', { hecke: a })]);
  // (wider, but 5 to 8 minutes a m² instead of 15 to 25)
  assert.ok(h(hecke('schnitt'), 'hecke') > h(hecke('wild'), 'wildhecke') * 1.2, 'a hedge that may grow asks for less');
  const kante = r => h(mit([ding('rasen', { w: 12, d: 10 }, 1), ding('beet-frei', { rand: r }, 2)]), 'kanten');
  assert.ok(kante('weich') > 0 && kante('klinker') < kante('weich'), 'the mower runs over a flush edge');
  // a meadow in the place of a lawn
  assert.ok(mit([ding('wiese', { w: 12, d: 10 })]).h < mit([ding('rasen', { w: 12, d: 10 })]).h);
  // a house: its boards, its gutter
  const H = mit([ding('laube')]);
  assert.ok(h(H, 'holz') > 0.2 && h(H, 'rinne') > 0, JSON.stringify(H.A.map(q => [q.id, q.h])));
});

test('devices take their share, never all of it, and are work themselves', () => {
  const rasen = ding('rasen', { w: 14, d: 12 }, 1),
    ohne = mit([rasen]),
    R = mit([rasen, ding('vs-maeher', { produkt: 'draht' }, 2)]);
  assert.ok(h(R, 'rasen') < h(ohne, 'rasen') * 0.2 && h(R, 'rasen') > 0, `${h(ohne, 'rasen')} → ${h(R, 'rasen')}`);
  assert.ok(h(R, 'technik') > 1, 'somebody cleans the mower');
  assert.ok(R.h < ohne.h);
  const beet = ding('gemuese', { w: 4, d: 3 }, 1),
    T = mit([beet, ding('vs-tropf', { w: 4, d: 3 }, 2)]);
  assert.ok(h(T, 'giessen') < h(mit([beet]), 'giessen') * 0.6);
  for (const [key, G] of Object.entries(PFGERAET)) {
    assert.ok(
      G.name &&
        G.typ &&
        G.tut.length &&
        G.grenze &&
        ['kaufbar', 'selbst bauen', 'versuch', 'zukunft'].includes(G.stand),
      key
    );
    assert.ok(G.preis[0] <= G.preis[1] && (G.quelle === 'angenommen' || G.quelle.length), key);
    const S = G.spart({
      h: { rasen: 20, giessen: 10, stauden: 8, beet: 8, gemuese: 8, ernten: 6, laub: 5, lueften: 4 },
      m2: { rasen: 500, giessen: 20 },
      n: {},
      hat: () => false,
      o: {},
      fl: null,
      zahl: 1,
      wer: 'wochenende',
    });
    // („beet“ is the contract's word for „stauden“)
    for (const [k, v] of Object.entries(S))
      assert.ok((k === 'beet' || PFWERT.ARBEIT[k]) && Number.isFinite(v), `${key}: ${k}`);
  }
});

test('the week: the mower never at dusk, in the rain or on a Sunday, the sprinkler before it, nothing with water in the frost', () => {
  const L = [
    { id: 1, typ: 'vs-maeher', o: { produkt: 'frei' } },
    { id: 2, typ: 'vs-regner', o: { weite: '8' } },
    { id: 3, typ: 'vs-tropf', o: { w: 4, d: 1.2 } },
    { id: 4, typ: 'vs-zapfstelle', o: { bauart: 'uhr' } },
    { id: 5, typ: 'vs-zapfstelle', o: { bauart: 'einfach' } },
  ];
  const Q = PFPLAN.quelle,
    alt = Object.assign({}, Q);
  Object.assign(Q, { geraete: () => L, wer: () => 'jahr', wetter: () => ({ temp: 19 }) });
  try {
    assert.equal(PFPLAN.team(L).length, 4, 'a plain tap is no device');
    for (let m = 1; m <= 12; m++) {
      const S = PFPLAN.sonne(PFPLAN.tag({ m, d: 15 })),
        W = PFPLAN.woche(m);
      assert.equal(W[0].tage[6], null, 'Sunday');
      for (const E of W) {
        assert.ok(E.satz.endsWith('.'), E.satz);
        for (const t of E.tage) if (t) assert.ok(t[1] > t[0] && t[0] >= 0 && t[1] <= 24, `${m} ${E.name} ${t}`);
      }
      for (const t of W[0].tage) if (t) assert.ok(t[0] >= S.auf + 2 && t[1] <= S.unter - 2, 'keeps away from dusk');
      if (m < 4 || m > 10)
        assert.ok(
          W.every(E => E.tage.every(t => !t)),
          'winter ' + m
        );
    }
    const J = W0 => PFPLAN.woche(7)[W0].tage;
    assert.ok(J(1)[3] && J(0)[3][0] >= 14, 'the day of the sprinkler: the mower in the afternoon');
    // one circle after the other, the clock at the tap opens for both of them
    const a = J(1)[3],
      b1 = J(2)[3],
      c = J(3)[3];
    assert.ok(a[1] <= b1[0] && c[0] === a[0] && c[1] === b1[1], JSON.stringify([a, b1, c]));
    assert.deepEqual(J(3)[1], J(2)[1], 'without the sprinkler only for the drip line');
    // the list is one's own: what a page adds to it is gone the next time
    PFPLAN.woche(7).push({ id: 0, name: 'Fensteröffner' });
    assert.equal(PFPLAN.woche(7).length, 4);
    const di = new Date(Date.UTC(2026, 6, 7)); // a Tuesday in July
    assert.ok(PFPLAN.fuer(1, di, 11).an);
    assert.match(PFPLAN.fuer(1, di, 22).warum, /Igel/);
    assert.match(PFPLAN.fuer(1, di, 22).naechst, /^morgen ab 10 Uhr/);
    Q.wetter = () => ({ temp: 16, regen: 1.2 });
    assert.ok(!PFPLAN.fuer(1, di, 11).an && /regnet/.test(PFPLAN.fuer(1, di, 11).warum));
    Q.wetter = () => ({ temp: 16, nass: 0.8 });
    assert.ok(!PFPLAN.fuer(3, di, 7.3).an && /feucht/.test(PFPLAN.fuer(3, di, 7.3).warum));
    Q.wetter = () => ({ temp: 1 });
    assert.match(PFPLAN.fuer(3, di, 7.3).warum, /frieren/);
    assert.equal(PFPLAN.fuer(99, di, 11), null);
  } finally {
    Object.assign(Q, alt);
  }
});

test('hours as one says them', () => {
  const W = {
    0: 'keine Minute',
    0.2: '10 Minuten',
    0.5: 'eine halbe Stunde',
    0.75: 'eine Dreiviertelstunde',
    1.1: 'eine Stunde',
    1.5: '1½ Stunden',
    4.4: '4½ Stunden',
    9.9: '10 Stunden',
    24.3: '24 Stunden',
  };
  for (const [k, v] of Object.entries(W)) assert.equal(PFAUF.wort(+k), v);
});
