// heute (Falko, 23.12.2026: „grundsätzlich wollen wir vom jetzigen Heute-Stand ausgehen, wo die Garage noch da steht“): the garage on its slab
// is a building like the others for a draft – the change it starts from (GBBEST.aufPlatte) puts it exactly where it stands, its door on the same side;
// put back there it is today's garage again.
// natur-haus2: and it stays that garage. As long as the garden of today is shown (phase 0) a draft moves the old tin one itself – walls, leaves, colliders,
// lamp, seat, footprint as one rigid body; the garage of the later phases follows by its numbers and is not seen before its phase.
// Run a second time with the garden at its real place: heute_garage_echt.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { lade } from './fixtures/garten_bauten.mjs';

const M = await lade(
  'core/gartenrahmen.js',
  'core/geo.js',
  'pavilion/interior.js',
  'garden/site_base.js',
  'garden/garten_kit.js',
  'garden/huelle.js',
  'garden/garage.js',
  'gbau/gb_bestand.js'
);
const { GBBEST, GARAGE, LAGE, BUILD, COL, WALK, PHN, bldRects, bldEigen, rectCorners, GSEATS, worldOf } = M,
  ALT = GARAGE.GAR.alt;
const mitte = R => [0, 1].map(i => R.reduce((s, r) => s + r.c[i], 0) / R.length);
const dreh = (a, b) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);
const weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// what the block of the later garage looks like from outside: its colliders, floors and parts with their phases
const spaeter = () => {
  const B = BUILD.garage,
    T = [];
  B.root.traverse(o => T.push([o.userData.ph ?? null, o.userData.phEnd ?? null]));
  return JSON.stringify([
    T,
    COL.filter(e => e[9] && B.rotSet.has(e[9])).map(e => e.slice(0, 9)),
    WALK.filter(e => e[9] && B.rotSet.has(e[9])).map(e => e.slice(0, 8)),
  ]);
};
// the old one's colliders in the site, by the frame they share
const waende = () => {
  const L = GARAGE.lage();
  return COL.filter(
    e =>
      e[7] === PHN.bestand &&
      e[8] === PHN.garage &&
      e[9] &&
      weit([e[9].cx, e[9].cy], [L.cx, L.cy]) < 1e-9 &&
      Math.abs(e[9].c - L.c) < 1e-9
  );
};
const FAELLE = [
  [0, [-14, -6]],
  [15, [3.4, 1.2]],
  [-90, [-9, 12.5]],
  [180, [8.25, -11]],
  [47, [-3, -20]],
];

test('the change a draft starts from lies on the slab, the door on the side it has today', () => {
  window.PHASE = 0;
  const heim = GARAGE.headOf(ALT),
    p = GBBEST.aufPlatte();
  assert.ok(p && !p.weg, JSON.stringify(p));
  assert.ok(weit(mitte(GBBEST.rechtecke('garage', p)), LAGE.nach(2, 2)) < 0.02);
  GBBEST.setze({ garage: p });
  assert.equal(GARAGE.stand, 'neu');
  assert.ok(dreh(GARAGE.headOf(ALT), heim) < 0.02 && dreh(GARAGE.headOf(GARAGE.GAR.sued), heim) < 0.02);
  // moved: not on the slab any more, the way back is still known
  assert.equal(GBBEST.aufPlatte(), null);
  const q = GBBEST.aufPlatte(true);
  assert.ok(Math.hypot(q.dx - p.dx, q.dy - p.dy) < 0.02 && dreh(q.da, p.da) < 0.02, JSON.stringify([p, q]));
  GBBEST.setze({});
  assert.equal(GARAGE.stand, '');
  assert.deepEqual(GBBEST.aufPlatte(), p);
});
test('its footprint is the 4 × 4 m of the slab, not the later garage’s', () => {
  const [r] = bldRects(BUILD.garage),
    P = [
      [0, 0],
      [4, 0],
      [4, 4],
      [0, 4],
    ].map(q => LAGE.nach(...q));
  assert.equal(bldRects(BUILD.garage).length, 1);
  rectCorners(r).forEach((q, i) => assert.ok(weit(q, P[i]) < 1e-9, JSON.stringify([q, P[i]])));
  assert.deepEqual(GBBEST.rechtecke('garage'), [r]);
  assert.deepEqual(GBBEST.rechtecke('garage', null), [r]);
  assert.ok(bldEigen(BUILD.garage)[0].hx > 2.5, 'the later one is longer');
});
test('a draft moves and turns the old garage itself: body, leaves, colliders, floor, lamp, seat and outline as one', () => {
  const davor = spaeter(),
    home0 = GARAGE.home(0),
    recht0 = GARAGE.recht(),
    lage0 = GARAGE.lage(),
    alle0 = JSON.stringify(COL),
    heim = GARAGE.headOf(ALT),
    platte = [];
  GARAGE.alt.parent.traverse(o => o.isMesh && /garage:platte/.test(o.name) && platte.push(o));
  assert.ok(platte.length, 'the weeds along the slab');
  const platte0 = JSON.stringify(platte.map(o => (o.updateWorldMatrix(true, false), o.matrixWorld.elements)));
  let n0 = 0;
  for (const [da, m] of FAELLE) {
    const c = GBBEST.garVon(da, m);
    assert.equal(GBBEST.setze({ garage: c }), true);
    const wo = JSON.stringify([da, m, c]);
    assert.equal(GARAGE.stand, 'neu', wo);
    assert.ok(GARAGE.alt.visible && !GARAGE.off, wo);
    // where the draft says: the middle, the door turned counter-clockwise by da – and the later garage stands at the same place by the same numbers
    const r = GARAGE.recht();
    assert.ok(weit(r.c, m) < 0.02 && r.hx === 2 && r.hy === 2, wo + JSON.stringify(r));
    assert.ok(dreh(GARAGE.headOf(ALT), heim - da) < 0.02, wo + GARAGE.headOf(ALT));
    assert.ok(
      weit(mitte(bldEigen(BUILD.garage)), m) < 0.02 && dreh(GARAGE.headOf(GARAGE.GAR.sued), heim - da) < 0.02,
      wo
    );
    for (const R of [bldRects(BUILD.garage), GBBEST.rechtecke('garage'), GBBEST.rechtecke('garage', c)])
      assert.ok(
        R.length === 1 && weit(R[0].c, r.c) < 1e-6 && dreh(R[0].az, r.az) < 1e-6 && R[0].hx === 2,
        wo + JSON.stringify(R)
      );
    // its parts: the group turned as its frame says – the leaves hang in it
    GARAGE.alt.updateMatrixWorld(true);
    const e = GARAGE.alt.matrixWorld.elements,
      o = ALT.toW(0, 0),
      x = ALT.toW(1, 0);
    assert.ok(
      weit([e[12], -e[14]], o) < 1e-6 && weit([e[12] + e[0], -(e[14] + e[2])], x) < 1e-6 && Math.abs(e[13]) < 1e-9,
      wo
    );
    for (const L of ALT.leaves) {
      let p = L.g;
      while (p.parent && p !== GARAGE.alt) p = p.parent;
      assert.equal(p, GARAGE.alt);
    }
    // the colliders go with it: as many as on the slab, the walls exactly under the outline
    const W = waende();
    n0 = n0 || W.length;
    assert.ok(W.length === n0 && n0 > 10, wo + W.length);
    assert.ok(Math.min(...W.map(q => q[0])) <= 0.06 && Math.max(...W.map(q => q[1])) >= 3.94, wo);
    // a floor under it, as high as the slab
    const F = WALK.filter(
      q => q[6] === PHN.bestand && q[7] === PHN.garage && q[9] && weit([q[9].cx, q[9].cy], o) < 1e-9
    );
    assert.ok(F.length === 1 && Math.abs(F[0][4] - GARAGE.Z0) < 0.01, wo + JSON.stringify(F));
    // to and from its own coordinates; the mower and the cans have their places in it, the lamp and the seat hang and stand in it
    assert.ok(weit(ALT.toL(...ALT.toW(1.3, 3.2)), [1.3, 3.2]) < 1e-9, wo);
    const H = GARAGE.home(0);
    for (const k of ['mower', 'petrol', 'diesel']) {
      assert.ok(GARAGE.inside(H[k][0], H[k][1]), wo + k);
      assert.ok(dreh(H[k][3] - home0[k][3], -da) < 0.02, wo + k);
    }
    assert.ok(GARAGE.inside(GARAGE.light[0], GARAGE.light[1]) && GARAGE.inside(GARAGE.switch[0], GARAGE.switch[1]), wo);
    const S = GSEATS.find(q => q.key === 'garage-hocker'),
      s = worldOf(S.b, S.lx, S.ly);
    assert.ok(weit(ALT.toL(...s), [S.lx, S.ly]) < 1e-6, wo + JSON.stringify(s));
    assert.ok(!GARAGE.inside(...LAGE.nach(2, 2)) || weit(m, LAGE.nach(2, 2)) < 3, wo);
    // nothing of the later garage changed but its place; what belongs to the slab stays there
    assert.equal(spaeter(), davor, wo);
    assert.equal(
      JSON.stringify(platte.map(o => (o.updateWorldMatrix(true, false), o.matrixWorld.elements))),
      platte0,
      wo
    );
  }
  // taken back: exactly as before
  GBBEST.setze({});
  assert.equal(GARAGE.stand, '');
  assert.deepEqual(GARAGE.lage(), lage0);
  assert.deepEqual(GARAGE.recht(), recht0);
  assert.deepEqual(GARAGE.home(0), home0);
  assert.equal(JSON.stringify(COL), alle0);
  assert.equal(WALK.filter(q => q[6] === 1e9 && q[7] === PHN.garage).length, 1, 'its own floor is off on the slab');
});
test('taken down it is gone with walls and floor, the slab is free; „Vorher“ shows it, „Nachher“ not', () => {
  const p = GBBEST.aufPlatte(),
    n0 = COL.filter(e => e[7] === PHN.bestand && e[8] === PHN.garage).length;
  for (const c of [
    { weg: true },
    Object.assign({}, p, { weg: true }),
    Object.assign(GBBEST.garVon(30, [9, 9]), { weg: true }),
  ]) {
    GBBEST.setze({ garage: c });
    assert.ok(GARAGE.stand === 'weg' && GARAGE.off && !GARAGE.alt.visible, JSON.stringify(c));
    assert.ok(COL.filter(e => e[7] === PHN.bestand && e[8] === PHN.garage).length < n0);
    assert.ok(GBBEST.weg('garage') && !GBBEST.inWeg(...LAGE.nach(2, 2)), 'what is put on the slab can be used');
    GBBEST.vorher(true);
    assert.ok(GARAGE.stand === '' && GARAGE.alt.visible && weit(GARAGE.recht().c, LAGE.nach(2, 2)) < 1e-9);
    GBBEST.vorher(false);
    assert.equal(GARAGE.stand, 'weg');
  }
  // … and where it was moved before it was taken down it comes back
  assert.ok(weit(GARAGE.recht().c, [9, 9]) < 0.02);
  GBBEST.setze({ garage: Object.assign(GBBEST.garVon(30, [9, 9]), { weg: false }) });
  assert.ok(GARAGE.stand === 'neu' && weit(GARAGE.recht().c, [9, 9]) < 0.02);
  GBBEST.setze({});
  assert.equal(COL.filter(e => e[7] === PHN.bestand && e[8] === PHN.garage).length, n0);
});
test('from the later garage’s phase on the numbers mean that one, as before; once the large house is tried out there is none on the slab', () => {
  const c = GBBEST.garVon(-30, [-12, 7]);
  GBBEST.setze({ garage: c });
  window.PHASE = 5;
  assert.equal(GBBEST.aufPlatte(), null);
  assert.equal(GBBEST.aufPlatte(true), null);
  const R = bldRects(BUILD.garage);
  assert.deepEqual(R, bldEigen(BUILD.garage));
  assert.ok(R[0].hx > 2.5 && weit(R[0].c, [-12, 7]) < 0.02);
  assert.ok(weit(GBBEST.rechtecke('garage')[0].c, R[0].c) < 1e-6 && GBBEST.rechtecke('garage')[0].hx === R[0].hx);
  assert.equal(GARAGE.at(5), GARAGE.GAR.sued);
  window.PHASE = 0;
  assert.equal(GARAGE.at(0), ALT);
  assert.ok(weit(GARAGE.recht().c, [-12, 7]) < 0.02);
  GBBEST.setze({});
});
