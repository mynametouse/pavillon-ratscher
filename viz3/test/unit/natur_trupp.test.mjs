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

// what two do side by side is heard twice, what somebody does beside the work of the step stays behind it
test('every kind of work is heard with one, two and six people, never more than nine sounds in a second', async () => {
  const THREE = await import('three'),
    { GGHAND } = await import(GG + 'gg_hand.js'),
    { GGSCHKERN } = await import(GG + 'gg_schau_kern.js'),
    { GGTON } = await import(GG + 'gg_schau_ton.js'),
    { KERN } = await import('../../src/core/kern.js'),
    node = () => ({
      connect() {},
      gain: { value: 0, setTargetAtTime() {} },
      frequency: {},
      Q: {},
      pan: {},
      playbackRate: { value: 1, setTargetAtTime() {} },
      start() {},
      stop() {},
    }),
    netz = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(),
    KLINGT = {
      saegen: ['saege'],
      schrauben: ['schrauber'],
      haemmern: ['nagel', 'schlag'],
      graben: ['spaten', 'erdwurf'],
      stampfen: ['stampfer'],
      giessen: ['beton', 'kies', 'wasser'],
      mischen: ['mischen'],
      abziehen: ['abziehen'],
    };
  let uhr = 0,
    B = null;
  const laeuft = [], // what the sound card plays just now: [end, source]
    ctx = {
      currentTime: 0,
      createBuffer: (a, l, sr) => ({ duration: l / sr, copyToChannel() {} }),
      createBufferSource() {
        const s = node();
        s.start = () => laeuft.push([uhr + (s.buffer ? s.buffer.duration : 0), s]);
        return s;
      },
      createGain: node,
      createBiquadFilter: node,
      createStereoPanner: node,
    },
    r = { ctx, sfx: node() };
  GGTON.umgebung({
    raw: () => r,
    ohr: () => ({ p: [6, -8, 4], r: [1, 0] }),
    leerlauf: () => {},
    tempo: () => (B && B.D && B.laeuft ? Q.raffer(B.D, B.tn) * B.tempoK : 0),
  });
  GGTON.verbinde(KERN);
  for (const n of [1, 2, 6]) {
    const griffe = [],
      ton = [],
      W = werk('pergola');
    B = GGSCHKERN.buehne(
      {
        scene: { add() {}, remove() {} },
        geoOf: () => netz,
        mat: () => new THREE.MeshBasicMaterial(),
        figur: () => null,
        schlaege: (a, d) => GGHAND.schlaege(a, d),
        boden: () => 0,
        dirty() {},
        melde: (k, d) => KERN.emit(k, d),
        kamera: null,
        leute: R.trupp(n),
      },
      W,
      { x: 0, y: 0, az: 180, z: 0 }
    );
    const ab = [
      KERN.tick(dt => B.takt(dt), 'test/trupp'),
      KERN.on('schau:griff', d => griffe.push({ art: d.art, a: uhr, b: uhr + d.dauer / d.takt })),
    ];
    KERN.emit('schau:start', { id: 1, name: W.name, art: 'zuschauen', plan: W });
    B.zu(1);
    B.spiel(true);
    GGTON.S.gespielt.length = 0;
    GGTON.S.stimmen = 0;
    for (const bis = uhr + 400; B.i < 7 && uhr < bis; uhr += 0.05) {
      KERN.update(0.05);
      while (GGTON.S.gespielt.length) ton.push({ t: uhr, ...GGTON.S.gespielt.shift() });
      for (let i = laeuft.length; i--;) if (laeuft[i][0] <= uhr) laeuft.splice(i, 1)[0][1].onended();
    }
    for (const f of ab) f();
    KERN.emit('schau:ende', { fertig: false, art: 'zuschauen', minuten: 1 });
    KERN.update(0.05);
    B.ende();
    // (a grip that the time lapse makes shorter than a third of a second is not to be told from the one before it)
    const G = griffe.filter(g => KLINGT[g.art] && g.b - g.a > 0.33);
    assert.ok(G.length > 12, n + ' people: hardly any work');
    for (const g of G)
      assert.ok(
        ton.some(x => x.da && KLINGT[g.art].includes(x.art) && x.t > g.a - 1 && x.t < Math.max(g.b, g.a + 0.6) + 0.6),
        `${n} people: ${g.art} at ${g.a.toFixed(1)} … ${g.b.toFixed(1)} s is silent (the film ends at ${uhr.toFixed(1)}), heard: ${ton
          .filter(x => Math.abs(x.t - g.a) < 1.5)
          .map(x => x.art + '@' + x.t.toFixed(1) + (x.da ? '' : '-'))}`
      );
    for (const x of ton)
      assert.ok(ton.filter(y => y.t >= x.t && y.t < x.t + 0.95).length <= 9, n + ' people: too many sounds at once');
  }
});

// Falko: „niemand steht im anderen“ – how long two are in each other, and what somebody carries in somebody else, over the film of a garden house
test('nobody stands in somebody else, no beam goes through anybody: hardly ever in the whole film, with two, four and six', () => {
  for (const [n, eng, balken] of [
    [2, 0.006, 0.01],
    [4, 0.012, 0.022],
    [6, 0.015, 0.035],
  ]) {
    const P = R.plane(werk('laube'), { leute: n }),
      S = Q.neuerStand(),
      v = [0, 0, 0];
    let start = null,
      film = 0,
      ineinander = 0,
      durch = 0,
      schnell = 0;
    for (let i = 0; i < P.W.schritte.length; i++) {
      const D = Q.drehbuch(P, i, start);
      start = D.ende;
      Q.entzerrer(P, D).weiter();
      let vor = null,
        tv = 0;
      for (let tf = 0; tf < D.dauer; tf += 0.1) {
        const t = Q.natur(D, tf);
        Q.stand(P, D, t, S);
        film += 0.1;
        const L = P.da.map(w => S.leute[w]);
        if (vor && t - tv < 0.3)
          L.forEach(
            (o, k) =>
              (schnell = Math.max(schnell, Math.hypot(o.x - vor[k][0], o.y - vor[k][1]) / Math.max(0.1, t - tv)))
          );
        vor = L.map(o => [o.x, o.y]);
        tv = t;
        for (const a of L)
          for (const b of L) {
            if (a === b) continue;
            const zusammen = a.trag && b.trag && a.trag[0] === b.trag[0];
            if (a.h && L.indexOf(b) > L.indexOf(a) && !zusammen && Math.hypot(a.x - b.x, a.y - b.y) < 0.28)
              ineinander += 0.1;
            if (zusammen || !b.trag || !b.hand || b.trag[0].art === 'karre') continue;
            const X = b.trag[0],
              o = S.teile.get(X.id);
            R.dreheQ(o.q, X.m.a[0], v);
            for (let k = -1; k <= 1; k += 0.1) {
              const l = (X.m.l[0] / 2) * k,
                z = o.m[2] + v[2] * l - a.z;
              if (z > 0.4 && z < 1.75 && Math.hypot(o.m[0] + v[0] * l - a.x, o.m[1] + v[1] * l - a.y) < 0.2) {
                durch += 0.1;
                break;
              }
            }
          }
      }
      S.teile.clear();
    }
    assert.ok(ineinander / film < eng, `${n} people: ${ineinander.toFixed(1)} s of ${film.toFixed(0)} in each other`);
    assert.ok(durch / film < balken, `${n} people: ${durch.toFixed(1)} s of ${film.toFixed(0)} a beam in somebody`);
    assert.ok(schnell < 3.6, `${n} people: somebody moves at ${schnell.toFixed(1)} m/s`);
  }
});
