// natur-trupp: building along oneself (gg/gg_mitbau.js) with one to six people – alone nothing asks for a second pair of hands, somebody comes or
// goes in the middle of a step and what was done stays done, with six it goes to the end as well. The game as stand-ins (daten/spiel_ersatz.mjs),
// a runner with one button (daten/laeufer.mjs). No browser.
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
  resolve: (s, c, next) =>
    /\/gg_(mitbau|schau_trupp)\.js$/.test(c.parentURL || '') && SPIEL.test(s) ? next(ERSATZ, c) : next(s, c),
});
const E = await import(ERSATZ),
  THREE = await import('three'),
  { GBBAU } = await import('../../src/gbau/gb_bau.js'),
  { GBWERK } = await import('../../src/gbau/gb_werk.js'),
  { GGSCHREIN: R } = await import(GG + 'gg_schau_rein.js'),
  { GGSCHKERN } = await import(GG + 'gg_schau_kern.js'),
  { GGMIT } = await import(GG + 'gg_mitbau.js'),
  { GGTRUPP } = await import(GG + 'gg_schau_trupp.js'),
  { laeufer } = await import('./daten/laeufer.mjs');
globalThis.GGSCHAU = { ende() {}, wechsle() {} };
const ui = { schritt() {}, geschafft() {}, auf() {}, ziel() {}, klapp() {}, weg() {} };
function baustelle(typ, n) {
  return GGSCHKERN.buehne(
    {
      scene: new THREE.Scene(),
      geoOf: () => new THREE.BoxGeometry(0.1, 0.1, 0.1),
      mat: () => new THREE.MeshStandardMaterial(),
      figur: () => null,
      schlaege: null,
      boden: () => 0,
      frei: null,
      dirty() {},
      melde: (k, d) => E.EREIGNISSE.push([k, d]),
      kamera: null,
      leute: R.trupp(n),
    },
    GBWERK.planVon(GBBAU.build(typ, {})),
    { x: 3, y: -4, az: 200, z: 0 }
  );
}
// the parts that should stand before step i and do not, or stand and should not
const falsch = (B, i) =>
  B.W.teile
    .filter(T => B.Z.TE.get(T.id))
    .filter(T => {
      const z = B.Z.TE.get(T.id).z,
        m = R.masseJetzt(B.P, T.id, i).c,
        da = Math.hypot(z[0] - m[0], z[1] - m[1], z[2] - m[2]) < 1e-6 && z[8] === 1;
      return R.zustand(B.P, T.id, i) === 'steht' ? !da : false;
    })
    .map(T => T.id);
function los(typ, n, schritt = 0) {
  const B = baustelle(typ, n),
    h = B.zuOrt(B.P.heim[0].x, B.P.heim[0].y);
  Object.assign(E.P, { x: h[0], y: h[1], feet: 0, mode: 'walk' });
  E.EREIGNISSE.length = 0;
  GGMIT.starte({ B, L: { it: { typ, x: 1, y: 2 } }, name: typ }, { schritt, ui });
  return B;
}

test('alone and with six: a runner builds a pergola by hand to the end, alone nothing asks for a second one', () => {
  for (const n of [1, 6]) {
    const B = los('pergola', n),
      L = laeufer(GGMIT, B, E, R);
    assert.equal(GGMIT.M.DA.length, n);
    for (let k = 0; k < 90000 && L.takt(0.05); k++)
      if (n === 1 && GGMIT.M) assert.ok(!GGMIT.M.J.some(u => u.zwei), 'step ' + (GGMIT.M.i + 1) + ' asks for two');
    assert.equal(L.fehler, null, n + ' people: ' + L.fehler);
    assert.ok(B.fertig, n + ' people: not finished after ' + (L.t / 60).toFixed(0) + ' minutes');
    assert.deepEqual(falsch(B, B.N), [], n + ' people');
    GGMIT.ende();
    B.ende();
  }
});

test('others come and go in the middle of a step: what is done stays done, nothing is set twice, nothing gets lost', () => {
  const B = los('pergola', 1, 6), // „Die übrigen Pfosten“: many parts and grips
    i = GGMIT.M.i,
    fertig = () => GGMIT.M.J.filter(u => u.stand === 'fertig').length,
    steht = () => new Set(GGMIT.M.gesetzt);
  for (let k = 0; k < 4; k++) GGMIT.lass();
  const f1 = fertig(),
    s1 = steht();
  assert.ok(f1 >= 4 && s1.size > 0);
  // two come
  assert.ok(GGMIT.leute([0, 1, 2]));
  assert.deepEqual(
    GGMIT.M.DA.map(a => a.w),
    [0, 1, 2]
  );
  assert.equal(GGMIT.M.i, i, 'the same step');
  assert.ok(fertig() >= f1, `${fertig()} of ${f1} units are still done`);
  for (const id of s1) assert.ok(steht().has(id), id + ' was set and is gone');
  assert.equal(falsch(B, i).length, 0);
  // they work: something is set that is not mine
  const meine = () => GGMIT.M.mein && GGMIT.M.mein.nr;
  let andere = false;
  for (let k = 0; k < 2400 && !andere && GGMIT.M.i === i; k++) {
    GGMIT.takt(0.05);
    andere = GGMIT.M.J.some(u => u.stand !== 'offen' && u.trupp.length && !u.trupp.includes(0) && u.nr !== meine());
    if (k % 100 === 99) GGMIT.lass(); // (my own part of it)
  }
  assert.ok(andere, 'the others do nothing');
  // one goes, one is alone again
  assert.ok(GGMIT.leute([0]));
  assert.equal(GGMIT.M.DA.length, 1);
  if (GGMIT.M.i === i) GGMIT.lassSchritt();
  for (let k = 0; k < 80 && GGMIT.M.i === i; k++) GGMIT.takt(0.05);
  assert.equal(GGMIT.M.i, i + 1);
  assert.deepEqual(falsch(B, i + 1), []);
  const S = E.EREIGNISSE.filter(e => e[0] === 'schau:teil').map(e => e[1].id);
  assert.equal(new Set(S).size, S.length, 'a part told twice');
  // the same people again: nothing happens
  assert.equal(GGMIT.leute([0]), false);
  GGMIT.ende();
  B.ende();
});

test('a frame that was raised already stays up when somebody comes', () => {
  const W = GBWERK.planVon(GBBAU.build('schuppen', {})),
    k = W.schritte.findIndex(s => s.richtet),
    B = los('schuppen', 2, k),
    id = B.W.schritte[k].richtet.teile[0];
  assert.equal(GGMIT.M.J[0].art, 'richten');
  assert.ok(GGMIT.lass(), 'raised');
  const m = B.P.M.get(id).c,
    oben = () => {
      const z = B.Z.TE.get(id).z;
      return Math.hypot(z[0] - m[0], z[1] - m[1], z[2] - m[2]) < 1e-6;
    };
  assert.ok(oben());
  assert.ok(GGMIT.leute([0, 1, 2, 3]));
  assert.ok(oben(), 'it lies on the ground again');
  assert.equal(GGMIT.M.J[0].stand, 'fertig');
  GGMIT.ende();
  B.ende();
});

// ---- the interface for gg/gg_selbst*.js (docs/features/natur-trupp.md) ----
test('who builds what just now: GGTRUPP.jetzt() while one watches and while one builds along', () => {
  assert.equal(GGTRUPP.jetzt(), null, 'nobody builds');
  const B = baustelle('pergola', 3),
    alt = globalThis.GGSCHAU;
  globalThis.GGSCHAU = { an: true, B, S: { art: 'zuschauen' } };
  B.zu(1);
  B.spiel(true);
  const tut = new Set();
  let zuZweit = 0;
  for (let k = 0; k < 900 && B.i < 6; k++) {
    B.takt(0.05);
    const J = GGTRUPP.jetzt();
    assert.equal(J.leute.length, 3);
    assert.ok(
      J.k >= 0 && J.k <= 1 && J.i === B.i && J.titel && /^\S\S \d+:\d\d$/.test(J.uhr),
      JSON.stringify(J).slice(0, 200)
    );
    for (const p of J.leute) {
      tut.add(p.tut);
      assert.ok(Number.isFinite(p.x + p.y + p.z + p.az) && p.k >= 0 && p.k <= 1 && !p.ich);
      if (p.an)
        assert.ok(Math.hypot(p.an[0] - p.x, p.an[1] - p.y) < 3.5, p.name + ' works far from where he stands: ' + p.tut);
      for (const w of p.mit) {
        const q = J.leute.find(e => e.w === w);
        assert.ok(q, 'with somebody who is not there');
        if (p.tut === 'tragen' && q.tut === 'tragen') zuZweit++;
      }
    }
  }
  for (const a of ['geht', 'wartet', 'tragen', 'graben']) assert.ok(tut.has(a), a + ' of ' + [...tut]);
  B.ende();
  // building along: one of them is I
  const B2 = los('pergola', 3, 6);
  globalThis.GGSCHAU = { an: true, B: B2, S: { art: 'selbst' }, ende() {}, wechsle() {} };
  for (let k = 0; k < 40; k++) GGMIT.takt(0.05);
  const J = GGTRUPP.jetzt();
  assert.deepEqual(
    J.leute.map(p => p.ich),
    [true, false, false]
  );
  assert.ok(Math.hypot(J.leute[0].x - E.P.x, J.leute[0].y - E.P.y) < 0.01, 'I stand where I stand');
  assert.equal(J.art, 'selbst');
  GGMIT.ende();
  B2.ende();
  globalThis.GGSCHAU = alt;
});

test('a grip with one’s own hands: asked at the place, it goes as far as they say, is done, or waits again', () => {
  const B = los('pergola', 2, 6),
    A = GGMIT.AKT,
    P = E.P,
    gerufen = [];
  let nimmt = true,
    G = null;
  for (const art of ['schrauben', 'messen', 'wasserwaage', 'haemmern', 'stampfen'])
    GGMIT.handwerk(art, g => {
      gerufen.push(g.art);
      G = g;
      g.aus = () => gerufen.push('aus');
      return nimmt;
    });
  // to the next grip of mine: what is to be carried the others do
  const bis = () => {
    for (let k = 0; k < 4000; k++) {
      GGMIT.takt(0.05);
      const M = GGMIT.M,
        u = M.mein;
      if (!u) continue;
      if (u.art !== 'griff') GGMIT.lass();
      else if (M.tat && ['schrauben', 'messen', 'wasserwaage', 'haemmern', 'stampfen'].includes(M.tat.art)) {
        const w = B.zuOrt(u.Z[0].x, u.Z[0].y);
        P.x = w[0];
        P.y = w[1];
        GGMIT.takt(0.05);
        return u;
      } else if (M.tat) GGMIT.lass();
    }
    return null;
  };
  let u = bis();
  assert.ok(u, 'a grip of mine');
  A.pos();
  assert.equal(A.hold(), 0, 'no bar: one’s own hands');
  A.run();
  assert.equal(gerufen.length, 1);
  assert.equal(u.ph, 'tun');
  GGMIT.takt(0.05);
  assert.equal(GGMIT.M.tat, null, 'nothing else to press meanwhile');
  assert.ok(Math.hypot(G.an[0] - G.ort.x, G.an[1] - G.ort.y) < 1.6 && Math.abs(Math.hypot(...G.n) - 1) < 1e-6);
  G.weit(0.5);
  GGMIT.takt(0.05);
  assert.ok(Math.abs(u.t / u.dauer - 0.5) < 0.01 && u.stand === 'dran', 'half way, and it stays there');
  G.fertig();
  assert.equal(u.stand, 'fertig');
  G.fertig(); // twice: nothing
  // walking off: it is told and waits
  u = bis();
  A.pos();
  A.run();
  P.x += 3;
  GGMIT.takt(0.05);
  assert.equal(gerufen.at(-1), 'aus');
  assert.ok(u.stand === 'dran' && u.ph === 'hin' && !GGMIT.M.hand);
  // declined: the figure does it by itself
  nimmt = false;
  u = bis();
  A.pos();
  A.run();
  for (let k = 0; k < 200 && u.stand !== 'fertig'; k++) GGMIT.takt(0.05);
  assert.equal(u.stand, 'fertig');
  for (const art of ['schrauben', 'messen', 'wasserwaage', 'haemmern', 'stampfen']) GGMIT.handwerk(art, null);
  GGMIT.ende();
  B.ende();
});

// ---- the choice on the panels ----
test('the row: six heads and one line; what another number would mean is told by its own head only', () => {
  const W = GBWERK.planVon(GBBAU.build('laube', {}));
  GGTRUPP.setze({ n: 4 });
  const z = GGTRUPP.zeile(W),
    zeilen = [...z.matchAll(/<p [^>]*>([^<]*)<\/p>/g)].map(m => m[1]),
    koepfe = [...z.matchAll(/<button [^>]*data-trupp="(\d)"[^>]*>.*?<i>([^<]*)<\/i><\/button>/g)].map(m => [
      +m[1],
      m[2],
    ]);
  assert.deepEqual(zeilen, [GGTRUPP.kurz(W)]);
  assert.match(zeilen[0], /^Zu viert etwa \d+ Tage$/);
  assert.deepEqual(
    koepfe.map(k => k[0]),
    [1, 2, 3, 4, 5, 6]
  );
  assert.match(koepfe[0][1], /^Allein etwa \d+ Tage$/);
  assert.equal(koepfe[3][1], zeilen[0]);
  // the long sentence only when one asks for it
  assert.match(z, /title="Zu viert in \d+ Tagen fertig\. Am [^"]+ steht das Gerippe\. Angenommen: /);
  assert.equal((z.match(/Gerippe/g) || []).length, 1);
  assert.match(GGTRUPP.kurz(GBWERK.planVon(GBBAU.build('hochbeet', {}))), /^Zu viert etwa \d+ Stunden?$/);
  // nothing to build: a row without numbers
  assert.equal(GGTRUPP.kurz(null), '');
});
