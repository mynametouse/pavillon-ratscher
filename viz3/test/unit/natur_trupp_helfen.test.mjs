// natur-trupp: how the people of a crew help each other, and what one alone does instead (gg/gg_schau_buch.js, gg/gg_hand_dabei.js, gbau/gb_trupp.js):
// a raised wall is held until its props sit, alone they hang at the frame before it goes up, a fork of boards holds the far end of a beam;
// the hammer stays in the hand from nail to nail; a break with mugs, a sign to the others only with free hands; the sentence with the days.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
globalThis.window = globalThis;
const GG = new URL('../../src/gg/', import.meta.url).href,
  { GBBAU } = await import('../../src/gbau/gb_bau.js'),
  { GBWERK } = await import('../../src/gbau/gb_werk.js'),
  { GBTRUPP: T } = await import('../../src/gbau/gb_trupp.js'),
  { GGSCHREIN: R } = await import(GG + 'gg_schau_rein.js'),
  { GGSCHBUCH: Q } = await import(GG + 'gg_schau_buch.js'),
  { GGDABEI } = await import(GG + 'gg_hand_dabei.js'),
  { GGGRIFFE } = await import(GG + 'gg_hand_griffe.js'),
  { GGGESTEN } = await import(GG + 'gg_hand_gesten.js');
const W = GBWERK.planVon(GBBAU.build('laube', {})),
  WAND = W.schritte.findIndex(s => s.richtet);
// the step i of the garden house with n people, played from three steps before (nobody comes from far away)
const spiele = (n, i, w = W) => {
  const P = R.plane(w, { leute: n });
  let D = null;
  for (let k = Math.max(0, i - 2); k <= i; k++) D = Q.drehbuch(P, k, D && D.ende);
  return { P, D };
};

test('a raised wall: with two somebody holds it until both props are nailed, alone the props go up with the frame', () => {
  for (const n of [1, 2, 4]) {
    const { P, D } = spiele(n, WAND),
      hoch = Math.max(
        ...D.leute
          .flat()
          .filter(q => q.art === 'richten')
          .map(q => q.b)
      ),
      nagel = D.griffe.filter(g => g.art === 'haemmern' && !g.neben);
    assert.ok(hoch > 0 && nagel.length >= 2, `${n}: the wall goes up and is nailed`);
    const fest = Math.max(...nagel.map(g => g.b)),
      haelt = D.griffe.filter(g => g.lang && g.a < hoch + 1 && g.b > fest - 0.6);
    if (n > 1) assert.ok(haelt.length >= 1, `${n} people: nobody holds the wall while the others nail`);
    else {
      assert.equal(haelt.length, 0, 'alone nobody can hold it');
      // both props screwed on while it still lies there
      const an = D.griffe.filter(g => g.art === 'schrauben' && g.b < hoch - 2).map(g => g.teil);
      assert.equal(new Set(an).size, 2, an.join());
      // … and from then on they move with it: at the end they stand in their places
      const S = Q.neuerStand();
      Q.stand(P, D, D.T, S);
      for (const id of new Set(an)) {
        const o = S.teile.get(id),
          z = R.masseJetzt(P, id, WAND).c;
        assert.ok(o && Math.hypot(...o.m.map((v, k) => v - z[k])) < 1e-6, id + ' does not end at its place');
      }
    }
  }
});

test('alone with a purlin: a fork of two boards on the post holds the end that is up first; two need none', () => {
  const w = GBWERK.planVon(GBBAU.build('pergola', {})),
    i = w.schritte.findIndex(s => /Pfetten/.test(s.titel)),
    G = spiele(1, i, w).D.hilfen.filter(h => h.art === 'gabel');
  assert.equal(G.length, 2, 'one fork for each purlin');
  for (const g of G) {
    assert.ok(g.z > 1.8 && g.l > 0.02 && g.l < 0.1 && g.h > 0.08, JSON.stringify(g));
    // on a post that stands
    assert.ok(
      w.teile.some(t => {
        const m = R.masse(t);
        return (
          Math.hypot(m.c[0] - g.x, m.c[1] - g.y) < 0.13 && Math.abs(m.box[5] - g.z) < 0.07 && m.box[5] - m.box[4] > 1.5
        );
      }),
      'the fork hangs in the air'
    );
  }
  assert.equal(spiele(2, i, w).D.hilfen.filter(h => h.art === 'gabel').length, 0);
});

test('the tool stays in the hand between two places of the same work, never while something is carried', () => {
  let n = 0;
  for (const [leute, i] of [
    [1, WAND],
    [3, WAND - 1],
    [4, WAND - 2],
  ]) {
    const { D } = spiele(leute, i);
    for (const L of D.leute)
      for (let k = 0; k < L.length; k++) {
        if (!L[k].werk) continue;
        n++;
        assert.ok(!L[k].g && !(L[k].trag && L[k].trag.length), 'a tool and a beam in the same hands');
        const vor = L.slice(0, k)
            .filter(q => q.g)
            .pop(),
          nach = L.slice(k).find(q => q.g);
        assert.equal(vor.g.art, nach.g.art);
      }
  }
  assert.ok(n >= 6, n + ' ways with the tool in the hand');
});

test('the tool goes with the hand: on the way to the work, back to the hip, and not a millimetre away from it', () => {
  const V3 = THREE.Vector3,
    QT = THREE.Quaternion;
  const hand = { wp: new V3(0.2, 1.1, 0.4), wq: new QT().setFromEuler(new THREE.Euler(0.4, -0.8, 1.2)) },
    zeug = { g: new THREE.Object3D() },
    H = {
      R: { w: 1, qw: zeug.g.quaternion, h: 'greif', P: new V3(0.2, 1.05, 0.47) },
      L: { w: 0, qw: null, h: 'locker' },
    },
    RIG = { hand: { R: { H: hand }, L: { H: hand } }, mess: { R: { d: 0 }, L: { d: 0 } }, finger() {} },
    K = { W: zeug, W2: null },
    X = GGDABEI.neu();
  X.abstand(); // (from now on it measures)
  zeug.g.position.set(0.25, 1.0, 0.6);
  zeug.g.quaternion.setFromEuler(new THREE.Euler(0.1, 0.5, -0.3));
  X.vor(RIG, H, K);
  // the body is still on its way: the hand hangs somewhere else
  const p0 = zeug.g.position.clone().sub(hand.wp).applyQuaternion(hand.wq.clone().invert());
  hand.wp.set(-0.3, 0.8, 0.05);
  hand.wq.setFromEuler(new THREE.Euler(-1.1, 0.2, 0.7));
  X.nach(K, 0.3, false);
  const p1 = zeug.g.position.clone().sub(hand.wp).applyQuaternion(hand.wq.clone().invert());
  assert.ok(p0.distanceTo(p1) < 1e-9, 'it lies in the hand as at the work');
  assert.ok(X.abstand().R < 1e-9 && X.abstand().L === -1);
  // let go: with the hand to the hip, then away; carried on, it stays
  X.nach(null, 0.5, false);
  assert.equal(zeug.g.visible, true);
  X.nach(null, 1, true);
  assert.equal(zeug.g.visible, true, 'between two nails');
  X.nach(null, 0.8, false);
  assert.equal(zeug.g.visible, false, 'put away at the hip');
});

test('floorboards: the bundle is put down where the last one belongs, then each is pushed to its place – none hangs over somebody who kneels', () => {
  const i = W.schritte.findIndex(s => /Dielen/.test(s.titel)),
    { P, D } = spiele(2, i),
    S = Q.neuerStand(),
    boden = Math.min(...W.schritte[i].setzt.map(id => R.masseJetzt(P, id, i).box[4]));
  let n = 0;
  for (const L of D.leute)
    for (const q of L) {
      if (!q.g || !q.setzt || !q.setzt.stoss || q.trag.length > 1) continue;
      n++;
      Q.stand(P, D, (q.a + q.b) / 2, S);
      for (const [id, T] of D.teile) {
        const ab = T.find(e => e.art === 'ablegen'),
          o = S.teile.get(id);
        if (ab && ab.X.leute[0] === q.g.wer && q.a > ab.b && o.m[2] > boden + 0.45)
          assert.fail(id + ' hangs at ' + o.m[2].toFixed(2) + ' m');
      }
    }
  assert.ok(n >= 6, n + ' boards from a pile');
});

test('the bath barrel: one pushes it, two carry it, nobody stands in it – and the water runs in, nobody brings it', () => {
  const w = GBWERK.planVon(GBBAU.build('badezuber', {})),
    r = R.masse(w.teile.find(t => t.id === 'fass')).l[0] / 2;
  for (const n of [1, 2]) {
    const P = R.plane(w, { leute: n }),
      S = Q.neuerStand();
    assert.ok(!P.stapel.some(q => /wasser/.test(q.haufen || '')), 'a heap of water');
    let D = null,
      gesehen = 0;
    for (let i = 0; i < w.schritte.length; i++) {
      D = Q.drehbuch(P, i, D && D.ende);
      const L = D.teile.get('wasser');
      if (L) assert.deepEqual([...new Set(L.map(q => q.art))], ['wachsen'], 'the water is carried');
      for (const wer of P.da)
        for (const q of D.leute[wer]) {
          if (!q.trag || !q.trag.length || q.trag[0].id !== 'fass') continue;
          gesehen++;
          Q.stand(P, D, q.b - 0.05, S);
          const o = S.leute[wer],
            f = S.teile.get('fass');
          assert.ok(
            Math.hypot(o.x - f.m[0], o.y - f.m[1]) > r + 0.15,
            `${n} people, ${q.art}: somebody stands in the barrel`
          );
        }
    }
    assert.ok(gesehen >= 3 * n);
  }
});

test('a break now and then: everybody at the table with a mug; signs only with free hands and never instead of work', () => {
  const P = R.plane(W, { leute: 4 }),
    i = [...P.rast][0];
  assert.ok(P.rast.size >= 2 && P.rast.size <= 6, [...P.rast].join());
  const D = Q.drehbuch(P, i, null);
  assert.ok(D.rast && D.rast.b - D.rast.a > 4, 'it lasts long enough to see');
  const M = D.griffe.filter(g => g.art === 'trinken' && g.becher);
  assert.equal(new Set(M.map(g => g.wer)).size, 4, 'all four drink');
  let zeichen = 0,
    E = null;
  const LEISTEN = W.schritte.findIndex(s => /Traufbretter/.test(s.titel));
  for (let k = LEISTEN - 1; k < LEISTEN + 2; k++) {
    E = Q.drehbuch(P, k, E && E.ende);
    for (const L of E.leute)
      for (const q of L)
        if (q.g && q.g.geste) {
          zeichen++;
          assert.ok(!(q.trag && q.trag.length), 'a sign with a beam in the hands');
          assert.ok(q.g.neben, 'a sign is not a step of the plan');
        }
  }
  assert.ok(zeichen > 0, 'somebody free shows the two with the long board how far');
  // … and nobody climbs a platform for it (gg/gg_hand.js griffStart)
  for (const g of GGGESTEN.ART) assert.equal(GGGRIFFE.ART[g].geste, true, g);
});

test('how much longer alone: the sentence, the comparison, and where a second pair of hands is needed', () => {
  assert.equal(T.vergleich(W).length, 6);
  const t = T.alsText(W);
  assert.match(t, /^Allein etwa \d+ Tage, zu zweit \d+(, zu (dritt|viert|fünft|sechst) \d+)+\.$/, t);
  const z = t.match(/\d+/g).map(Number);
  for (let k = 1; k < z.length; k++) assert.ok(z[k] < z[k - 1], t);
  assert.ok(z[1] > z[0] / 2, 'two are not twice as fast: ' + t);
  assert.match(T.alsText(GBWERK.planVon(GBBAU.build('hochbeet', {}))), /Stunden/);
  const L = T.hilfe(W);
  assert.ok(
    L.some(q => q.i === WAND && q.n >= 2 && /Anschlaglatte/.test(q.text)),
    'the wall'
  );
  for (const q of L) {
    assert.match(q.text, /^[A-ZÄÖÜ0-9].*\.$/);
    assert.doesNotMatch(q.text, /undefined|NaN|Wasser wiegt/);
  }
});
