// echt-bauen „schau“ and „mitbau“: the building site and the screenplay (gg/gg_schau_rein.js, gg_schau_buch.js) of real building plans – that
// every part gets to its place, nobody walks through what stands, a jump shows the same as playing on, a step takes seconds and not minutes;
// and a runner who builds whole things himself with the button (gg/gg_mitbau.js, the game as stand-ins: daten/spiel_ersatz.mjs). No browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
const ERSATZ = new URL('./daten/spiel_ersatz.mjs', import.meta.url).href,
  GG = new URL('../../src/gg/', import.meta.url).href,
  { SPIEL } = await import(ERSATZ);
globalThis.window = globalThis;
globalThis.addEventListener ||= () => {};
globalThis.removeEventListener ||= () => {};
globalThis.document ||= { body: { dataset: {} }, activeElement: null };
registerHooks({
  resolve: (s, c, next) => (/\/gg_mitbau\.js$/.test(c.parentURL || '') && SPIEL.test(s) ? next(ERSATZ, c) : next(s, c)),
});
const E = await import(ERSATZ),
  THREE = await import('three'),
  { GBBAU } = await import('../../src/gbau/gb_bau.js'),
  { GBWERK } = await import('../../src/gbau/gb_werk.js'),
  { GGSCHREIN: R } = await import(GG + 'gg_schau_rein.js'),
  { GGSCHBUCH: Q } = await import(GG + 'gg_schau_buch.js'),
  { GGSCHKERN } = await import(GG + 'gg_schau_kern.js'),
  { GGMIT } = await import(GG + 'gg_mitbau.js'),
  { laeufer } = await import('./daten/laeufer.mjs');
const WIRT = {
  art: 'giebel',
  vor: 0.5,
  uk: [
    [-2.95, 3 - 0.42 * 2.95],
    [0, 3],
    [2.95, 3 - 0.42 * 2.95],
  ],
  first: { x: 0, z: 3, tan: 0.42 },
  wandOk: 2.15,
  oeff: [],
};
const werk = typ =>
    GBWERK.planVon(
      GBBAU.build(
        typ,
        typ === 'anbau-wintergarten' ? { an: 'bungalow', traufe: 1.96, form: 'giebel', wirt: WIRT, w: 3.6, d: 3.1 } : {}
      )
    ),
  frei = (x, y) => y > -1.62 || Math.abs(x) > 3.4, // the house behind the winter garden
  site = typ => R.plane(werk(typ), typ === 'anbau-wintergarten' ? { frei } : {});
const nah = (a, b, tol) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) <= tol;

test('watching: every part gets exactly to its place, every way is free, the film keeps its time', () => {
  for (const [typ, lo, hi] of [
    ['anbau-wintergarten', 6, 10.5],
    ['laube', 8, 15],
    ['trockenmauer', 1.5, 5],
    ['schaukel', 0.8, 3],
  ]) {
    const P = site(typ),
      N = P.W.schritte.length,
      S = Q.neuerStand();
    let start = null,
      film = 0;
    for (let i = 0; i <= N; i++) {
      const D = Q.drehbuch(P, i, start),
        tag = `${typ}, step ${i + 1}: `;
      start = D.ende;
      film += D.dauer;
      assert.equal(D.geister, 0, tag + 'a way through something that stands');
      assert.ok(D.dauer >= 5 && D.dauer < 60, tag + 'takes ' + D.dauer.toFixed(1) + ' s');
      Q.stand(P, D, D.T, S);
      for (const id of (P.W.schritte[i] || { setzt: [] }).setzt) {
        const o = S.teile.get(id),
          z = R.masseJetzt(P, id, i);
        assert.ok(o && o.da && o.s > 0.99 && nah(o.m, z.c, 1e-6), tag + id + ' is not at its place');
      }
      S.teile.clear();
    }
    assert.ok(film / 60 > lo && film / 60 < hi, `${typ}: ${(film / 60).toFixed(1)} minutes`);
  }
});

test('people: nobody jumps, and hardly ever does somebody stand in somebody else (winter garden, garden house)', () => {
  for (const typ of ['anbau-wintergarten', 'laube']) {
    const P = site(typ),
      S = Q.neuerStand();
    let start = null,
      n = 0,
      eng = 0;
    for (let i = 0; i < P.W.schritte.length; i++) {
      const D = Q.drehbuch(P, i, start);
      start = D.ende;
      let vor = null;
      for (let t = 0; t <= D.T; t += 0.1) {
        Q.stand(P, D, t, S);
        const L = S.leute.map(q => [q.x, q.y]);
        if (vor)
          L.forEach((q, w) =>
            assert.ok(
              Math.hypot(q[0] - vor[w][0], q[1] - vor[w][1]) < 0.55,
              `${typ}, step ${i + 1}, ${t.toFixed(1)} s: person ${w} jumps`
            )
          );
        vor = L;
        n++;
        for (let a = 0; a < 4; a++)
          for (let b = a + 1; b < 4; b++) {
            const x = S.leute[a],
              y = S.leute[b];
            if (x.tut === 'griff' || y.tut === 'griff' || (x.trag && y.trag && x.trag[0] === y.trag[0])) continue;
            if (Math.hypot(x.x - y.x, x.y - y.y) < 0.28) eng++;
          }
      }
      S.teile.clear();
    }
    assert.ok(eng / n < 0.02, `${typ}: ${eng} of ${n} moments with two in one place`);
  }
});

test('a frame put together lying goes up: flat before, upright after, its foot stays where it is', () => {
  const P = site('laube'),
    i = P.W.schritte.findIndex(s => s.richtet),
    id = P.W.schritte[i].richtet.teile.find(q => /^raehm/.test(q)),
    m = P.M.get(id);
  assert.ok(i > 0 && P.lieg.size > 10);
  const a = R.lage(P, id, i, 0),
    h = R.lage(P, id, i, 0.5),
    b = R.lage(P, id, i, 1);
  assert.ok(a.m[2] < 0.6 && h.m[2] > a.m[2] + 0.8 && nah(b.m, m.c, 1e-9), JSON.stringify([a.m, h.m, b.m, m.c]));
  assert.equal(R.lage(P, id, i + 1), null);
  const s = P.W.schritte[i].richtet.teile.find(q => /^schwelle/.test(q));
  assert.ok(Math.hypot(R.lage(P, s, i, 0).m[0] - P.M.get(s).c[0], R.lage(P, s, i, 0).m[1] - P.M.get(s).c[1]) < 0.2);
  const D = Q.drehbuch(P, i, null);
  assert.ok(D.hoch && D.leute.filter(L => L.some(q => q.art === 'richten')).length >= 2, 'two at least push');
});

test('what the plan says about standing places is kept', () => {
  const P = site('anbau-wintergarten'),
    i = P.W.schritte.findIndex(s => s.griffe.some(g => g.stand));
  if (i < 0) return;
  const D = Q.drehbuch(P, i, null);
  for (const g of P.W.schritte[i].griffe) {
    if (!g.stand) continue;
    const o = D.orte.get(g) || D.orte.get('setz:' + g.teil);
    if (o)
      assert.ok(
        Math.hypot(o.Z[0].x - g.stand[0], o.Z[0].y - g.stand[1]) < 0.9,
        `step ${i + 1}: stands ${o.Z[0].x.toFixed(2)}, ${o.Z[0].y.toFixed(2)}, wanted ${g.stand}`
      );
  }
});

function baustelle(typ) {
  const W = werk(typ),
    U = {
      scene: new THREE.Scene(),
      geoOf: () => new THREE.BoxGeometry(0.1, 0.1, 0.1),
      mat: () => new THREE.MeshStandardMaterial(),
      figur: () => null,
      schlaege: null,
      boden: () => 0,
      frei: null,
      hindernis: () => [],
      dirty: () => {},
      melde: (n, d) => E.KERN.emit(n, d),
      kamera: null,
    },
    B = GGSCHKERN.buehne(U, W, { x: 40, y: -20, az: 200, z: 0 });
  return B;
}
const amPlatz = (B, i) => {
  const L = [];
  for (const T of B.W.teile) {
    const e = B.Z.TE.get(T.id);
    if (!e || R.zustand(B.P, T.id, i) !== 'steht') continue;
    const z = R.lage(B.P, T.id, i) || { m: B.P.M.get(T.id).c };
    if (!(e.z[8] === 1 && e.z[7] === 1 && nah(e.z, z.m, 1e-6))) L.push(T.id);
  }
  return L;
};

test('a jump to any step shows what stands then, forwards and back, and nothing is left behind at the end', () => {
  const B = baustelle('laube'),
    n = B.G.parent.children.length;
  for (const i of [0, 20, 9, 10, 11, B.N, 3, 0]) {
    B.zu(i);
    assert.deepEqual(amPlatz(B, i), [], `jump to ${i}`);
  }
  const sz = B.G.parent;
  B.ende();
  assert.equal(sz.children.length, n - 1);
});

test('building it oneself: a runner with one button builds the winter garden, a garden house and a dry wall to the end', () => {
  for (const [typ, max] of [
    ['anbau-wintergarten', 32],
    ['laube', 65],
    ['trockenmauer', 14],
  ]) {
    const B = baustelle(typ),
      ui = { schritt() {}, geschafft() {}, auf() {}, ziel() {}, klapp() {}, weg() {} },
      h = B.zuOrt(B.P.heim[0].x, B.P.heim[0].y),
      it = { typ, x: 1, y: 2 };
    globalThis.GGSCHAU = { ende() {}, wechsle() {} };
    Object.assign(E.P, { x: h[0], y: h[1], feet: 0, mode: 'walk' });
    E.EREIGNISSE.length = 0;
    GGMIT.starte({ B, L: { it }, name: typ }, { schritt: 0, ui });
    const L = laeufer(GGMIT, B, E, R);
    let mitte = false;
    for (let k = 0; k < 90000 && L.takt(0.05); k++)
      if (GGMIT.M && GGMIT.M.i === 5 && !mitte) {
        mitte = true;
        assert.equal(GGMIT.stand(it), 5, 'how far one got is kept');
      }
    assert.equal(L.fehler, null, typ + ': ' + L.fehler);
    assert.ok(B.fertig, typ + ' is not finished after ' + (L.t / 60).toFixed(0) + ' minutes');
    assert.ok(L.t / 60 < max, typ + ' took ' + (L.t / 60).toFixed(1) + ' minutes');
    assert.deepEqual(amPlatz(B, B.N), [], typ);
    assert.ok(L.drin < 60, typ + ': in walls ' + L.drin + ' times: ' + L.notiz.slice(0, 3).join('; '));
    // every part that stays was told once
    const S = E.EREIGNISSE.filter(e => e[0] === 'schau:teil').map(e => e[1].id);
    assert.equal(new Set(S).size, S.length, typ + ': a part told twice');
    assert.equal(GGMIT.stand(it), 0);
    GGMIT.ende();
    B.ende();
    assert.equal(E.KERN.acts().length, 0);
    assert.equal(E.KERN.muted.size, 0);
    assert.equal(E.COL.filter(c => c[5] >= c[4]).length, 0, 'no wall is left behind');
  }
});

test('building it oneself: left to the others, broken off and gone on with', () => {
  const B = baustelle('laube'),
    ui = { schritt() {}, geschafft() {}, auf() {}, ziel() {}, klapp() {}, weg() {} };
  const i = B.W.schritte.findIndex(s => s.richtet);
  GGMIT.starte({ B, L: { it: { typ: 'x', x: 0, y: 0 } }, name: '' }, { schritt: i, ui });
  assert.equal(GGMIT.M.J[0].art, 'richten');
  assert.ok(GGMIT.lass());
  assert.ok(GGMIT.M.J[0].stand === 'fertig' && GGMIT.M.i === i);
  assert.ok(GGMIT.lassSchritt());
  for (let k = 0; k < 60; k++) GGMIT.takt(0.05);
  assert.equal(GGMIT.M.i, i + 1);
  assert.deepEqual(amPlatz(B, i + 1), []);
  GGMIT.ende();
  assert.equal(B.hand, null);
  B.ende();
});
