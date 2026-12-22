// natur-trupp: how many build along (gbau/gb_trupp.js) and what the building site makes of it (gg/gg_schau_rein.js, gg_schau_buch.js): the
// timetable of one to six, what goes on at the same time, what one does alone – and that with any number every part gets to its place, nobody
// jumps, nobody walks through what stands. No browser.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window = globalThis;
const GG = new URL('../../src/gg/', import.meta.url).href,
  { GBBAU } = await import('../../src/gbau/gb_bau.js'),
  { GBWERK } = await import('../../src/gbau/gb_werk.js'),
  { GBTRUPP: T } = await import('../../src/gbau/gb_trupp.js'),
  { GGSCHREIN: R } = await import(GG + 'gg_schau_rein.js'),
  { GGSCHBUCH: Q } = await import(GG + 'gg_schau_buch.js');
const PL = new Map(),
  werk = (typ, o = {}) => {
    const k = typ + JSON.stringify(o);
    if (!PL.has(k)) PL.set(k, GBWERK.planVon(GBBAU.build(typ, o)));
    return PL.get(k);
  },
  TYPEN = ['laube', 'pergola', 'hochbeet', 'schuppen', 'badezuber', 'holzdeck'],
  N = [1, 2, 3, 4, 5, 6];

test('hands: a part of 25 kg one carries alone, a long one two, a barrel of 160 kg four', () => {
  assert.deepEqual(
    [T.haende(8), T.haende(25), T.haende(26), T.haende(12, 4.1), T.haende(70), T.haende(160)],
    [1, 1, 2, 2, 3, 4]
  );
  assert.equal(T.haendeRahmen(20), 2, 'a wall is never raised by one alone without a trick');
  assert.equal(T.haendeRahmen(120), 4);
});

test('the more, the faster – but not twice as fast with twice as many, and at a small thing they stand in each other’s way', () => {
  for (const typ of TYPEN) {
    const W = werk(typ),
      h = N.map(n => T.plan(W, { n }).stunden);
    assert.ok(h[0] > h[1] * 1.5 && h[0] < h[1] * 2.4, `${typ}: alone ${h[0].toFixed(1)} h, two ${h[1].toFixed(1)} h`);
    for (let k = 1; k < 6; k++)
      assert.ok(h[k] <= h[k - 1] * 1.06, `${typ}: ${k + 1} people need longer (${h.map(v => v.toFixed(1))})`);
    assert.ok(h[3] > h[1] * 0.5, `${typ}: four are no miracle`);
  }
  // a raised bed: the fifth and the sixth bring nothing
  const b = N.map(n => T.plan(werk('hochbeet'), { n }).stunden);
  assert.ok(b[5] > b[3] * 0.97, b.join());
  // a garden house: they still help, a little
  const l = N.map(n => T.plan(werk('laube'), { n }).stunden);
  assert.ok(l[5] < l[3] * 0.95, l.join());
});

test('the timetable: steps one after the other, in working hours, no Sunday, concrete rests, the sentence says it', () => {
  for (const typ of TYPEN)
    for (const n of N)
      for (const tempo of Object.keys(T.TEMPO)) {
        const W = werk(typ),
          E = T.plan(W, { n, tempo }),
          t = T.TEMPO[tempo];
        let vor = -1;
        assert.equal(E.schritte.length, W.schritte.length);
        for (const q of E.schritte)
          for (const e of q.L) {
            const a = e.tag * 24 + e.a;
            assert.ok(
              a >= vor - 1e-6 && e.b > e.a - 1e-9,
              `${typ} ${n} ${tempo}: step ${q.i + 1} begins before the one before it ends`
            );
            assert.ok(e.a >= t.ab - 1e-6 && e.b <= t.bis + 1e-6, 'outside working hours');
            for (const [p, d] of t.pausen) assert.ok(e.b <= p + 1e-6 || e.a >= p + d - 1e-6, 'work in the break');
            assert.notEqual(E.wochentag(e.tag), 'Sonntag');
            vor = e.tag * 24 + e.b;
          }
        W.schritte.forEach((s, i) => {
          if (!(s.warten >= 20) || i === W.schritte.length - 1) return;
          const a = E.schritte[i].bis,
            b = E.schritte[i + 1].ab;
          assert.ok(
            (b.tag - a.tag) * 24 + b.h - a.h >= s.warten - 1e-6,
            `${typ}: the concrete of step ${i + 1} has no time to harden`
          );
        });
        assert.match(E.satz, /^(Allein|Zu (zweit|dritt|viert|fünft|sechst)) in .+ fertig/);
        assert.doesNotMatch(E.satz, /NaN|undefined|\d\.\d/);
        // the clock runs on through a step
        const u = [0, 0.5, 1].map(k => E.uhr(0, k));
        assert.ok(u[0].tag * 24 + u[0].h <= u[1].tag * 24 + u[1].h && u[1].tag * 24 + u[1].h <= u[2].tag * 24 + u[2].h);
      }
  assert.match(T.plan(werk('pergola'), { n: 2 }).satz, /Am \S+(vormittag|mittag|nachmittag|abend) steht das Gerippe\./);
});

test('borrowed machines save time where they work, an easy pace takes more days, rain costs a day', () => {
  const W = werk('laube'),
    a = T.plan(W, { n: 2 }),
    m = T.plan(W, { n: 2, werkzeug: 'geliehen' }),
    r = T.plan(W, { n: 2, tempo: 'ruhig' }),
    x = T.plan(W, { n: 2, wetter: 'regen' }),
    P = werk('pergola'),
    [p0, p1] = ['trocken', 'regen'].map(wetter => T.plan(P, { n: 1, wetter }));
  assert.ok(m.stunden < a.stunden * 0.85 && m.stunden > a.stunden * 0.4, `${m.stunden} / ${a.stunden}`);
  assert.ok(r.tage > a.tage);
  assert.ok(x.regenTag > 0 && x.stunden > a.stunden, 'under the tarpaulin it goes on, slower');
  // where holes are dug or concrete is poured that day, nothing goes on at all
  const nass = p1.schritte.some(q => q.L.some(e => e.tag === p1.regenTag));
  assert.ok(
    p1.regenTag > 0 && (nass || p1.ende.tag * 24 + p1.ende.h > p0.ende.tag * 24 + p0.ende.h),
    'the rain costs a day'
  );
});

test('what to do with too few hands, and with too many', () => {
  const W = werk('laube'),
    i = W.schritte.findIndex(s => s.richtet),
    s = W.schritte[i];
  assert.equal(T.rat(W, s, 1).art, 'bock');
  assert.match(T.rat(W, s, 1).text, /Anschlaglatte/);
  assert.equal(T.rat(W, s, 4).art, 'alle');
  const P = werk('pergola'),
    p = P.schritte.find(q => /Pfetten/.test(q.titel));
  assert.equal(T.rat(P, p, 1).art, 'stuetze');
  assert.equal(T.rat(P, p, 2), null, 'two carry a purlin as it is');
  assert.equal(T.rat(werk('hochbeet'), werk('hochbeet').schritte[1], 6).art, 'eng');
  // every text a whole sentence, nothing left over from reckoning
  for (const typ of TYPEN)
    for (const q of werk(typ).schritte)
      for (const n of N) {
        const r = T.rat(werk(typ), q, n);
        if (r) (assert.match(r.text, /^[A-ZÄÖÜ0-9].*\.$/), assert.doesNotMatch(r.text, /undefined|NaN/));
      }
});

test('the site with one to six: everybody of them there, every part at its place, no way through what stands, nobody jumps', () => {
  for (const [typ, L] of [
    ['pergola', N],
    ['schuppen', [1, 5]],
    ['badezuber', [1, 6]],
  ])
    for (const n of L) {
      const P = R.plane(werk(typ), { leute: n }),
        S = Q.neuerStand();
      assert.equal(P.da.length, n);
      let start = null;
      for (let i = 0; i < P.W.schritte.length; i++) {
        const D = Q.drehbuch(P, i, start),
          tag = `${typ}, ${n} people, step ${i + 1}: `;
        start = D.ende;
        assert.equal(D.geister, 0, tag + 'a way through something');
        for (const g of D.griffe) assert.ok(P.da.includes(g.wer), tag + 'somebody works who is not there');
        let vor = null;
        for (let t = 0; t <= D.T; t += 0.2) {
          Q.stand(P, D, t, S);
          const o = P.da.map(w => [S.leute[w].x, S.leute[w].y]);
          for (const [k, q] of o.entries()) {
            assert.ok(Math.abs(q[0]) < 60 && Math.abs(q[1]) < 60, tag + 'far away');
            if (vor)
              assert.ok(
                Math.hypot(q[0] - vor[k][0], q[1] - vor[k][1]) < 0.95,
                `${tag}${t.toFixed(1)} s: person ${P.da[k]} jumps`
              );
          }
          vor = o;
        }
        Q.stand(P, D, D.T, S);
        for (const id of P.W.schritte[i].setzt) {
          const o = S.teile.get(id),
            z = R.masseJetzt(P, id, i).c;
          assert.ok(
            o && o.da && Math.hypot(o.m[0] - z[0], o.m[1] - z[1], o.m[2] - z[2]) < 1e-6,
            tag + id + ' is not at its place'
          );
        }
        S.teile.clear();
      }
    }
});

test('alone one needs longer for the same step, and sets a long beam up high one end after the other', () => {
  const W = werk('pergola'),
    i = W.schritte.findIndex(s => /Pfetten/.test(s.titel)),
    T1 = Q.drehbuch(R.plane(W, { leute: 1 }), i, null),
    T4 = Q.drehbuch(R.plane(W, { leute: 4 }), i, null);
  assert.ok(T1.T > T4.T * 1.6, `${T1.T.toFixed(0)} s against ${T4.T.toFixed(0)} s`);
  const id = W.schritte[i].setzt.find(q => /pfette/i.test(q)),
    L = T1.teile.get(id);
  assert.ok(
    L.some(q => q.art === 'kippen'),
    'the second end goes up after the first'
  );
  // half way: one end is up, the other low
  const P = R.plane(W, { leute: 1 }),
    D = Q.drehbuch(P, i, null),
    k = D.teile.get(id).find(q => q.art === 'kippen'),
    S = Q.neuerStand();
  Q.stand(P, D, k.a, S);
  const o = S.teile.get(id);
  assert.ok(o.m[2] < P.M.get(id).c[2] - 0.4 && Math.abs(o.q[3]) < 0.999, 'it leans');
});

test('others come or go on the same site: the stacks stay, the places to wait are found anew', () => {
  const P = R.plane(werk('pergola'), { leute: 4 }),
    q = JSON.stringify([...P.pose].map(([id, p]) => [id, p.m]));
  R.besetze(P, R.trupp(6));
  assert.equal(P.heim.filter(h => h.x < R.FORT / 2).length, 6);
  R.besetze(P, R.trupp(2, 2));
  assert.deepEqual(P.da, [2, 0], 'who one plays is always there');
  assert.equal(JSON.stringify([...P.pose].map(([id, p]) => [id, p.m])), q);
});
