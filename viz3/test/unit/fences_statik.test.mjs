// fences statik (E5.5): the static fence body in garden/fences.js (panels, posts, rails) is baked in world space, so it stops
// recomputing its matrix every frame (matrixAutoUpdate=false, the GBBUENDEL pattern). What still moves keeps it on: the fence
// group (a fence that gets moved) and the gate leaf (it swings open and closed).
import test from 'node:test';
import assert from 'node:assert/strict';
import { lade } from './fixtures/garten_bauten.mjs';

const M = await lade('core/geo.js', 'garden/workshop.js', 'garden/fences.js');
const { FENCES, mkFence, rmFence, DOORS } = M;
const koerper = f => {
  const ms = [];
  f.group.traverse(o => {
    if (o.isMesh) ms.push(o);
  });
  return ms;
};

test('the boundary fence: every mesh of its body is static; the group and the gate leaf stay movable', () => {
  const f = FENCES.find(q => q.id === 'ronald');
  assert.ok(f, 'the boundary fence is built at start');
  const ms = koerper(f);
  assert.ok(ms.length >= 4, 'two panels, the posts, rails and gate frame, got ' + ms.length);
  assert.ok(ms.every(me => me.matrixAutoUpdate === false), 'every body mesh is static');
  assert.equal(f.group.matrixAutoUpdate, true, 'a fence that gets moved may still need its matrix');
  const D = f.door && DOORS[f.door];
  assert.ok(D, 'the garden gate is a door');
  assert.equal(D.group.matrixAutoUpdate, true, 'the gate leaf swings');
  const identisch = m => m.matrixWorld.elements.join(',') === '1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1';
  f.group.updateMatrixWorld(true);
  for (const me of ms) assert.ok(identisch(me), 'the body is baked in world space');
});

test('a drawn wood fence: same rules, with its gate', () => {
  const f = mkFence({ id: 'statik', kind: 'wood', pts: [[-20, -30], [-16, -30], [-16, -27]], gate: 2.2 });
  try {
    const ms = koerper(f);
    assert.ok(ms.length >= 3, 'panel, posts, rails, got ' + ms.length);
    assert.ok(ms.every(me => me.matrixAutoUpdate === false), 'every body mesh is static');
    assert.equal(f.group.matrixAutoUpdate, true, 'a fence that gets moved may still need its matrix');
    assert.ok(f.door && DOORS[f.door], 'its gate is a door');
    assert.equal(DOORS[f.door].group.matrixAutoUpdate, true, 'the gate leaf swings');
  } finally {
    rmFence(f);
  }
});
