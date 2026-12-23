// natur-aussen: where on a wall there is room – beside a window and its shutters, under it, not on a door, not over what hangs there already; never „geht nicht“
// while the wall has room anywhere (gg/gg_dinge_wand_rein.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { GGWANDREIN as W } from '../../src/gg/gg_dinge_wand_rein.js';

const GRUEN = 1,
  WEISS = 2;
const flaeche = (K, u0, u1, z0, z1, t, art = 0, stoff = GRUEN) => {
  W.male(K, [u0, z0, t], [u1, z0, t], [u1, z1, t], art, stoff);
  W.male(K, [u0, z0, t], [u1, z1, t], [u0, z1, t], art, stoff);
};
// a front of 5 m: boards with grooves, a window (its pane is seen through: a hole with the sash deep in it) with frame, sill and open shutters 3.6 cm
// thick, a door in its frame, a bell beside it
function front() {
  const K = W.neu(-4, 4, 0, 3.2);
  for (let u = -2.5; u < 2.5 - 1e-6; u += 0.1) {
    const m = u + 0.05,
      tief = Math.round(u / 0.1) % 3 ? 0 : -0.012;
    if (m > 0.4 && m < 1.3) flaeche(K, u, u + 0.1, 2.0, 3.0, tief);
    else if (m > -1.6 && m < -0.8) {
      flaeche(K, u, u + 0.1, 0, 0.95, tief);
      flaeche(K, u, u + 0.1, 1.8, 3.0, tief);
    } else flaeche(K, u, u + 0.1, 0, 3.0, tief);
  }
  flaeche(K, -1.22, -1.18, 0.95, 1.8, -0.09, 0, WEISS); // the sash
  for (const [a, b] of [[-1.65, -1.58], [-0.82, -0.75]]) flaeche(K, a, b, 0.92, 1.83, 0.024, 0, WEISS);
  flaeche(K, -1.65, -0.75, 0.9, 0.95, 0.06, 0, WEISS);
  flaeche(K, -2.05, -1.65, 0.93, 1.82, 0.03, 0, WEISS); // the shutters, open
  flaeche(K, -0.75, -0.35, 0.93, 1.82, 0.03, 0, WEISS);
  flaeche(K, 0.4, 1.3, 0, 2.0, 0.45, 2, 0); // the door leaf
  for (const [a, b] of [[0.32, 0.4], [1.3, 1.38]]) flaeche(K, a, b, 0, 2.08, 0.02, 0, WEISS);
  flaeche(K, 0.32, 1.38, 2.0, 2.08, 0.02, 0, WEISS);
  return K;
}
const LAMPE = [0.07, 0, 0.42],
  KASTEN = [0.5, 0.05, 0.35],
  frei = (u, a, b) => u - 0.07 >= a - 1e-6 && u + 0.07 <= b + 1e-6;

test('the bare wall is found – its boards, not the white of shutters and frames', () => {
  const w = W.wand(front());
  assert.equal(w.stoff, GRUEN);
  assert.ok(Math.abs(w.t) <= 0.011, 'at ' + w.t);
  assert.equal(W.wand(W.neu(0, 1, 0, 1)), null);
});

test('a lamp held to a window or a shutter goes beside them, at the same height; one held to bare wall stays', () => {
  const K = front();
  assert.deepEqual(W.platz(K, 2.0, 1.45, LAMPE).slice(0, 2), [0, 0]);
  for (const u0 of [-1.2, -0.55, -1.9]) {
    const q = W.platz(K, u0, 1.3, LAMPE),
      u = u0 + q[0];
    assert.equal(q[1], 0, 'its height');
    assert.ok(frei(u, -2.5, -2.05) || frei(u, -0.35, 0.32), 'at ' + u);
    assert.ok(Math.abs(q[2]) < 0.013, 'its back on the boards: ' + q[2]);
  }
});

test('a strip between shutter and door as wide as a hand is enough; is it taken, a little higher, then farther along the wall', () => {
  const K = front();
  flaeche(K, -0.35, 0.12, 0, 3.0, 0.03, 0, WEISS); // only 20 cm of boards are left beside the door
  let u = 0.8 + W.platz(K, 0.8, 1.4, LAMPE)[0];
  assert.ok(frei(u, 0.12, 0.32), 'at ' + u);
  flaeche(K, 0.12, 0.32, 1.3, 1.5, 0.03, 0, WEISS); // a bell plate in it
  const q = W.platz(K, 0.3, 1.4, LAMPE);
  assert.ok(frei(0.3 + q[0], 0.12, 0.32) && q[1] >= 0.1 - 1e-6 && q[1] < 0.16 && Math.abs(q[2]) < 0.013, 'above the bell: ' + q);
  flaeche(K, 0.12, 0.32, 0, 3.0, 0.45, 3, 0); // a lamp and a wreath hang there
  u = 0.3 + W.platz(K, 0.3, 1.4, LAMPE)[0];
  assert.ok(u - 0.07 >= 1.38 - 1e-6, 'on the other side of the door: ' + u);
});

test('room only far away or only above the window: there it hangs – null only where a wall has none at all', () => {
  const K = W.neu(-7, 7, 0, 3.2);
  flaeche(K, -5, 6, 0, 3.0, 0);
  flaeche(K, -5, 5.6, 0.3, 2.9, 0.45, 2, 0); // one door beside the other, up to the eaves
  const q = W.platz(K, 0, 1.4, LAMPE);
  assert.ok(q && q[0] >= 5.6, 'five metres on: ' + q);
  const O = W.neu(-7, 7, 0, 3.2);
  flaeche(O, -2, 2, 0, 3.0, 0);
  flaeche(O, -2, 2, 0.5, 2.1, 0.45, 2, 0);
  const o = W.platz(O, 0.3, 1.2, LAMPE);
  assert.ok(o && Math.abs(o[0]) < 0.1 && 1.2 + o[1] >= 2.1 - 1e-6, 'above it: ' + o);
  const N = W.neu(-7, 7, 0, 3.2);
  flaeche(N, -2, 2, 0, 3.0, 0, 2);
  assert.equal(W.platz(N, 0, 1.5, LAMPE), null);
});

test('a roof on posts: a lamp hangs on a post, not in the air between them; a flower box does not', () => {
  const K = W.neu(-7, 7, 0, 3.2);
  for (const u of [-3, 0, 3]) flaeche(K, u - 0.06, u + 0.06, 0, 2.4, 0);
  const q = W.platz(K, 1.1, 1.4, LAMPE);
  assert.ok(q && Math.abs(1.1 + q[0]) < 0.03 && q[1] === 0, JSON.stringify(q));
  assert.equal(W.platz(K, 1.1, 0.8, KASTEN, { unter: true }), null);
  // … but not on the bar of a window
  const F = W.neu(-2, 2, 0, 3.2);
  flaeche(F, -0.06, 0.06, 0, 2.4, 0);
  for (const s of [-1, 1]) flaeche(F, s * 0.06, s * 0.1, 0, 2.4, -0.09, 0, WEISS);
  assert.equal(W.platz(F, 0, 1.4, LAMPE), null);
});

test('a flower box held to the window goes under its sill, in the middle of it', () => {
  const K = front(),
    q = W.platz(K, -1.2, 1.1, KASTEN, { unter: true });
  assert.ok(Math.abs(q[0]) < 0.11, 'aside ' + q[0]);
  assert.ok(1.1 + q[1] + 0.35 <= 0.93 && 1.1 + q[1] > 0.4, 'its foot at ' + (1.1 + q[1]));
  assert.ok(Math.abs(q[2]) < 0.013);
});

test('waves of sheet metal and battens are wall too', () => {
  const K = W.neu(-3, 3, 0, 3);
  for (let i = 0; i < 160; i++) {
    const u = -2 + i * 0.025;
    flaeche(K, u, u + 0.025, 0, 2.4, 0.009 * Math.sin(u * 82));
  }
  assert.deepEqual(W.platz(K, 0.4, 1.4, LAMPE).slice(0, 2), [0, 0]);
  const B = W.neu(-3, 3, 0, 3);
  flaeche(B, -2, 2, 0, 2.4, 0);
  for (let u = -2; u < 2; u += 0.2) flaeche(B, u, u + 0.05, 0, 2.4, 0.022);
  assert.deepEqual(W.platz(B, 0.4, 1.4, LAMPE).slice(0, 2), [0, 0]);
});
