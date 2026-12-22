// lage (22.12.2026): the pavilion with the slab and the old tin garage as blocks at their real place (?lage=echt). The real modules run twice in Node
// (lage_pavillon_lauf.mjs, no browser), as drawn and turned; everything is written down in the drawing's own coordinates, so both runs must say the
// same: every mesh, collider, floor, door, hatch, lamp, piece of furniture, the walker's floor and the walls that stop him – in both variants, with
// the doors shut and open. A part that did not follow the turn shows up here with its place. The walk itself in the page: viz3/test/lage_pavillon.py.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const LAUF = fileURLToPath(new URL('./lage_pavillon_lauf.mjs', import.meta.url));
const lauf = q =>
  JSON.parse(
    execFileSync(process.execPath, ['--no-warnings', LAUF, ...(q ? [q] : [])], { maxBuffer: 1 << 28 }).toString()
  );
const A = lauf(''),
  E = lauf('lage=echt');
const nah = (a, b, eps) =>
  Array.isArray(a) && Array.isArray(b)
    ? a.length === b.length && a.every((v, i) => nah(v, b[i], eps))
    : typeof a === 'number' && typeof b === 'number'
      ? Math.abs(a - b) <= eps
      : a === b;
const art = k => k.replace(/#\d+$/, '');
const gruppen = o => {
  const m = new Map();
  for (const [k, v] of Object.entries(o)) (m.get(art(k)) || m.set(art(k), []).get(art(k))).push(v);
  return m;
};
// both lists hold the same things, in whatever order (the turned run has other groups in its scene)
function fehlend(a, b, eps) {
  const rest = b.slice(),
    out = [];
  for (const v of a) {
    const i = rest.findIndex(w => nah(v, w, eps));
    if (i < 0) out.push(v);
    else rest.splice(i, 1);
  }
  return out;
}
test('the turn is on in one run and off in the other', () => {
  assert.equal(A.an, false);
  assert.equal(E.an, true);
  assert.deepEqual(A.welt, [4, 4]);
  assert.ok(Math.hypot(E.welt[0] - 4, E.welt[1] - 4) > 0.8, 'the slab corner moves');
});
test('a place kept in the browser comes back where it was – also in the strip 48 m around the garden, where it came back 21 m away', () => {
  assert.equal(A.merken.gleich, true); // off: the numbers themselves
  assert.ok(A.merken.weit < 0.08, 'as drawn: ' + A.merken.weit);
  assert.ok(E.merken.weit < 2.5, 'at the real place: ' + E.merken.weit);
  // the car's home before 22.12.2026, still kept in many a browser: by the gate at the edge of the field, not in the middle of the track
  assert.deepEqual(A.merken.auto, [8.6, 33.4, 0]);
  assert.ok(Math.hypot(E.merken.auto[0] - 19.95, E.merken.auto[1] - 26.44) < 0.05, String(E.merken.auto));
});
test('every mesh of pavilion, slab and old garage stands where the garden turns it', () => {
  const a = gruppen(A.netze),
    e = gruppen(E.netze);
  assert.deepEqual([...e.keys()].sort(), [...a.keys()].sort());
  const weg = [];
  for (const [k, L] of a) {
    assert.equal(e.get(k).length, L.length, k);
    for (const v of fehlend(L, e.get(k), 0.004)) weg.push(k + ' ' + JSON.stringify(v[0]));
  }
  assert.ok(Object.keys(A.netze).length > 2000, 'enough meshes looked at: ' + Object.keys(A.netze).length);
  assert.deepEqual(weg.slice(0, 12), []);
});
test('colliders', () => {
  assert.equal(E.kasten.length, A.kasten.length);
  assert.ok(A.kasten.length > 400, A.kasten.length + ' colliders');
  // (furniture: the planner writes a turned box of its real size where the drawing had one along the axes, so only its middle is compared)
  const ding = e => e[3] === 'item' || e[3] === 'furn';
  assert.deepEqual(
    fehlend(
      A.kasten.filter(e => !ding(e)),
      E.kasten.filter(e => !ding(e)),
      0.004
    ).slice(0, 6),
    []
  );
});
test('doors, hatches, lamps, furniture, the garage and its mower', () => {
  assert.deepEqual(Object.keys(E.tueren).sort(), Object.keys(A.tueren).sort());
  for (const k in A.tueren) assert.ok(nah(A.tueren[k], E.tueren[k], 0.004), `${k}: ${A.tueren[k]} | ${E.tueren[k]}`);
  assert.ok(nah(A.lampen, E.lampen, 0.004), JSON.stringify([A.lampen, E.lampen]));
  assert.deepEqual(Object.keys(E.moebel).sort(), Object.keys(A.moebel).sort());
  for (const k in A.moebel)
    assert.ok(nah(A.moebel[k].slice(0, 4), E.moebel[k].slice(0, 4), 0.02), `${k}: ${A.moebel[k]} | ${E.moebel[k]}`);
  for (const k in A.garage) assert.ok(nah(A.garage[k], E.garage[k], 0.1), `${k}: ${A.garage[k]} | ${E.garage[k]}`);
});
test('the walker finds the same floors and walls, phases 0, 14 and 30, both variants, doors shut and open', () => {
  const h = p => Math.hypot(p[0], p[1]);
  for (const k in A.boden) {
    const i = A.boden[k].map((v, n) => n),
      anders = i.filter(n => Math.abs(A.boden[k][n] - E.boden[k][n]) > 0.004),
      frei = i.filter(n => h(A.stoss[k][n]) < 0.03),
      jetztZu = frei.filter(n => h(E.stoss[k][n]) > 0.05),
      drin = i.filter(n => h(A.stoss[k][n]) > 0.215), // in the middle of a wall or a piece of furniture
      jetztFrei = drin.filter(n => h(E.stoss[k][n]) < 0.02);
    assert.ok(frei.length > 2000 && drin.length > 40, `${k}: ${frei.length} free, ${drin.length} in something`);
    assert.equal(anders.length, 0, `${k}: ${anders.length} floors differ`);
    // (three free points beside the old garage's corner: along the drawing's axes the search by cells of half a metre passes by its wall)
    assert.ok(jetztZu.length <= 3, `${k}: ${jetztZu.length} of ${frei.length} free places are blocked now`);
    assert.equal(jetztFrei.length, 0, `${k}: ${jetztFrei.length} of ${drin.length} walls let one through now`);
  }
});
test('ways through the house: doors, ladders, hatches, the spiral stair, the roof', () => {
  const zF = 0.316,
    zO = 2.986;
  for (const k in A.wege) assert.ok(nah(A.wege[k], E.wege[k], 0.12), `${k}: ${A.wege[k]} | ${E.wege[k]}`);
  // … and the ways lead where they should (else both runs could be stuck at the same door)
  const W = E.wege;
  assert.ok(
    W['B Haustür zu'][0] > 4 && W['B Haustür offen'][0] < 3.5 && W['B Haustür offen'][2] >= zF,
    'the front door'
  );
  assert.ok(Math.abs(W['B Leiter hoch'][2] - zO) < 0.02, 'up the ladder stair: ' + W['B Leiter hoch']);
  assert.ok(
    W['B Leiter unter der geschlossenen Luke'][2] < zO - 0.5,
    'the shut hatch: ' + W['B Leiter unter der geschlossenen Luke']
  );
  assert.ok(W['B Dachleiter hoch'][2] > 5.9, 'up to the roof: ' + W['B Dachleiter hoch']);
  assert.ok(W['A Wendeltreppe'][2] > zO - 0.02, 'the spiral stair: ' + W['A Wendeltreppe']);
  assert.ok(W['A Wendeltreppe zum Dach'][2] > 5.9, 'the spiral stair to the roof: ' + W['A Wendeltreppe zum Dach']);
});
test('the pavilion is none of the buildings one moves in the plan', () => {
  assert.deepEqual(E.bauten, A.bauten);
});
