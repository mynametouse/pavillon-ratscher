// natur-aussen: where on a wall there is room – beside a window and its shutters, under it, not on a door (gg/gg_dinge_wand_rein.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { GGWANDREIN as W } from '../../src/gg/gg_dinge_wand_rein.js';

// a front of 5 m: boards with grooves, a window with its pane, frame and open shutters, a door with a light in it
const flaeche = (K, u0, u1, z0, z1, t, art = 0) => {
  W.male(K, [u0, z0, t], [u1, z0, t], [u1, z1, t], art);
  W.male(K, [u0, z0, t], [u1, z1, t], [u0, z1, t], art);
};
function front() {
  const K = W.neu(-2.5, 2.5, 0, 3.2);
  // the wall round the openings, set back a little at every joint
  for (let u = -2.5; u < 2.5; u += 0.14) {
    const mitte = u + 0.07,
      fenster = mitte > -1.6 && mitte < -0.8,
      tuer = mitte > 0.3 && mitte < 1.2,
      tief = Math.round(u / 0.14) % 2 ? 0 : -0.012;
    if (tuer) flaeche(K, u, u + 0.14, 2.0, 3.0, tief);
    else if (fenster) (flaeche(K, u, u + 0.14, 0, 0.95, tief), flaeche(K, u, u + 0.14, 1.8, 3.0, tief));
    else flaeche(K, u, u + 0.14, 0, 3.0, tief);
  }
  flaeche(K, -1.6, -0.8, 0.95, 1.8, -0.09, 1); // the pane
  for (const [a, b] of [[-1.65, -1.58], [-0.82, -0.75]]) flaeche(K, a, b, 0.92, 1.83, 0.024); // its frame
  flaeche(K, -1.65, -0.75, 0.9, 0.95, 0.06); // the sill
  flaeche(K, -2.05, -1.65, 0.93, 1.82, 0.036); // the shutters, open
  flaeche(K, -0.75, -0.35, 0.93, 1.82, 0.036);
  flaeche(K, 0.3, 1.2, 0, 2.0, -0.02, 2); // the door leaf
  return K;
}
const LAMPE = [0.1, 0, 0.43],
  KASTEN = [0.5, 0.05, 0.35];

test('the bare wall is found, not what stands on it', () => {
  assert.ok(Math.abs(W.ebene(front()) + 0.005) <= 0.011, 'at ' + W.ebene(front()));
  assert.equal(W.ebene(W.neu(0, 1, 0, 1)), null);
});

test('a lamp held to a window goes beside its shutters, at the same height; one held to bare wall stays', () => {
  const K = front();
  assert.deepEqual(W.platz(K, 2.0, 1.45, LAMPE), [0, 0]);
  const q = W.platz(K, -1.2, 1.45, LAMPE),
    u = -1.2 + q[0];
  assert.equal(q[1], 0, 'its height');
  assert.ok(u + 0.1 <= -2.05 + 0.03 || (u - 0.1 >= -0.35 - 0.03 && u + 0.1 <= 0.3 + 0.03), 'at ' + u);
  // … on a shutter: the same
  const v = -0.55 + W.platz(K, -0.55, 1.45, LAMPE)[0];
  assert.ok(v - 0.1 >= -0.38 && v + 0.1 <= 0.33, 'at ' + v);
});

test('held to the door it goes to its frame’s side; no place far and wide: none', () => {
  const K = front(),
    u = 0.75 + W.platz(K, 0.75, 1.5, LAMPE)[0];
  assert.ok(u + 0.1 <= 0.33 || u - 0.1 >= 1.17, 'at ' + u);
  const T = W.neu(-2.5, 2.5, 0, 3.2);
  flaeche(T, -2.5, 2.5, 0, 0.6, 0);
  flaeche(T, -2.5, 2.5, 0.6, 3.2, 0, 2);
  assert.equal(W.platz(T, 0, 1.5, LAMPE), null);
});

test('a flower box held to the window goes under its sill, in the middle of it', () => {
  const K = front(),
    q = W.platz(K, -1.2, 1.1, KASTEN, { unter: true });
  assert.ok(Math.abs(q[0]) < 0.11, 'aside ' + q[0]);
  assert.ok(1.1 + q[1] + 0.35 <= 0.96 && 1.1 + q[1] > 0.4, 'its foot at ' + (1.1 + q[1]));
  assert.ok(Math.abs(W.vorn(K, -1.2, 1.1 + q[1], KASTEN, W.ebene(K))) < 0.013);
});
