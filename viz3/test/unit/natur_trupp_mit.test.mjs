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
  resolve: (s, c, next) => (/\/gg_mitbau\.js$/.test(c.parentURL || '') && SPIEL.test(s) ? next(ERSATZ, c) : next(s, c)),
});
const E = await import(ERSATZ),
  THREE = await import('three'),
  { GBBAU } = await import('../../src/gbau/gb_bau.js'),
  { GBWERK } = await import('../../src/gbau/gb_werk.js'),
  { GGSCHREIN: R } = await import(GG + 'gg_schau_rein.js'),
  { GGSCHKERN } = await import(GG + 'gg_schau_kern.js'),
  { GGMIT } = await import(GG + 'gg_mitbau.js'),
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
