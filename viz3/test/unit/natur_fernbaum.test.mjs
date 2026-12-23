// v27-ferne: the trees round the garden and today's shrubs put right – numbers, format in the plan of the site, sizes, what a ray meets
// (gbau/gb_fernbaum_rein.js). Pure, no browser; what it does to the world: viz3/test/nachbau/fernbaum.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBFERNREIN as R } from '../../src/gbau/gb_fernbaum_rein.js';
import { GBBESTREIN } from '../../src/gbau/gb_bestand_rein.js';

const rund = L => JSON.parse(JSON.stringify(R.liste(R.lies(L))));

test('one row of numbers: the site’s own, the measured ones, the shrubs', () => {
  assert.equal(R.art(0), '');
  assert.equal(R.art(999999), '');
  assert.equal(R.art(R.FERN), 'fern');
  assert.equal(R.art(R.FERN + 18255), 'fern');
  assert.equal(R.art(R.STRAUCH + 3), 'strauch');
  assert.equal(R.art(R.WILD + 1), 'wild');
  for (const v of [null, undefined, NaN, '1000000', 1000000.5]) assert.equal(R.art(v), '');
});

test('a stored list is read and written back unchanged, in a fixed order', () => {
  const L = [
    ['fern', -40.2, 12.5, 3.25, -1, 0, 0, 0],
    ['fern', 88.1, -7.3, 0, 0, 14, 4.2, 0],
    ['strauch', -9.12, 30.4, 0, 0, 0, 0, 1],
  ];
  assert.deepEqual(rund(L), L);
  assert.deepEqual(rund([L[2], L[1], L[0]]), L);
  // what is missing at the end of an entry is „as measured“
  assert.deepEqual(rund([['fern', 1, 2, 3, 4]]), [['fern', 1, 2, 3, 4, 0, 0, 0]]);
});

test('what is no entry is left out, every value checked', () => {
  const schlecht = [
    ['fern', 'x', 2, 3, 4],
    ['fern', 1, 2, NaN, 4],
    ['fern', 1, 2, 90, 0], // further than a tree is put right
    ['fern', 1, 2, 3, 4, -5, 0, 0],
    ['fern', 1, 2, 3, 4, 0, 0, 2],
    ['fern', 1, 2, 0, 0, 0, 0, 0], // changes nothing
    ['fern', 1e6, 2, 3, 0],
    ['fern', 1, 2],
    ['baum', 1, 2, 3, 4],
    [1, 2, 3, 4],
    ['neu', 0, 1, 2, 'apple', 5, 2.6],
    null,
    7,
    'fern',
    { 0: 'fern' },
  ];
  assert.deepEqual(rund(schlecht), []);
  for (const v of [null, undefined, 3, 'fern', {}]) assert.deepEqual(rund(v), []);
  // one tree is named once
  assert.deepEqual(
    rund([
      ['fern', 1, 2, 3, 4],
      ['fern', 1, 2, 5, 6],
    ]),
    [['fern', 1, 2, 3, 4, 0, 0, 0]]
  );
  // heights and crowns in their limits
  assert.equal(R.lies([['fern', 1, 2, 0, 0, 300, 99, 0]])[0].h, 45);
  assert.equal(R.lies([['strauch', 1, 2, 0, 0, 300, 0, 0]])[0].h, 8);
});

test('a strewn shrub is only taken out: its size is kept for the picture of its place, it is never moved', () => {
  assert.deepEqual(rund([['wild', 70.5, 12, 3, 4, 2.1, 0.9, 1]]), [['wild', 70.5, 12, 0, 0, 2.1, 0.9, 1]]);
  assert.deepEqual(rund([['wild', 70.5, 12, 3, 4, 2.1, 0.9, 0]]), []);
});

test('the garden’s own list passes them over, and they pass over the garden’s (V26 reads such a plan without them)', () => {
  const O = [
      [0, 0],
      [10, 5],
    ],
    eigen = [[10, 5, 1, 2]],
    fern = [['fern', -40.2, 12.5, 3.25, -1, 0, 0, 0]];
  assert.deepEqual(GBBESTREIN.baumListe(GBBESTREIN.baumLies(eigen.concat(fern), O), O), eigen);
  assert.deepEqual(rund(eigen.concat(fern)), fern);
});

test('sizes: pushes of − / + stay in the band and come back', () => {
  let h = 13.7;
  for (let i = 0; i < 60; i++) h = R.hoeheSchritt('fern', h, 1);
  assert.equal(h, 45);
  for (let i = 0; i < 90; i++) h = R.hoeheSchritt('fern', h, -1);
  assert.equal(h, 1.5);
  let s = 1.2;
  assert.equal(R.hoeheSchritt('strauch', s, 1), 1.5);
  for (let i = 0; i < 40; i++) s = R.hoeheSchritt('strauch', s, 1);
  assert.equal(s, 8);
  for (let i = 0; i < 60; i++) s = R.hoeheSchritt('strauch', s, -1);
  assert.equal(s, 0.5);
  const B = R.band('fern', 10, 0.3);
  assert.deepEqual(B.r, [2.25, 3.9]);
  assert.equal(R.krone('fern', 20, 10, 0.3), 3.9);
  assert.equal(R.krone('fern', 0.1, 10, 0.3), 2.25);
  assert.ok(R.kroneSchritt('fern', 3, 1, 10, 0.3) > 3);
  assert.ok(R.kroneSchritt('fern', 3, -1, 10, 0.3) < 3);
});

test('a ray meets the crown, the trunk, or nothing', () => {
  const b = { x: 0, y: 20, z: 0, h: 10, r: 3 },
    d = (z, t = 20) => [0, 1, (z - 5) / t];
  // level at five metres: the front of the crown, about r before the trunk
  const t = R.strahl([0, 0, 5], [0, 1, 0], b);
  assert.ok(t > 17 && t < 18.5, String(t));
  // at a metre and a half: the trunk, not the crown
  const s = R.strahl([0, 0, 1.5], [0, 1, 0], b);
  assert.ok(s > 19.4 && s < 20, String(s));
  // beside the crown, over it, behind the eye
  assert.equal(R.strahl([4, 0, 6], [0, 1, 0], b), -1);
  assert.equal(R.strahl([0, 0, 5], d(14), b), -1);
  assert.equal(R.strahl([0, 40, 5], [0, 1, 0], b), -1);
  // from the slope: the crown stands z higher
  assert.equal(R.strahl([0, 0, 5], [0, 1, 0], { ...b, z: 30 }), -1);
  assert.ok(R.strahl([0, 0, 36], [0, 1, 0], { ...b, z: 30 }) > 0);
  // a direction of any length counts in its own measure
  assert.ok(Math.abs(R.strahl([0, 0, 5], [0, 2, 0], b) * 2 - t) < 1e-9);
  // a shrub from the ground up
  assert.ok(R.strahl([0, 0, 0.4], [0, 1, 0], { x: 0, y: 5, h: 2, r: 1, strauch: true }) > 3.9);
});

test('inside a border, or a few metres outside it', () => {
  const P = [
    [0, 0],
    [10, 0],
    [10, 10],
    [0, 10],
  ];
  assert.ok(R.innen(P, 5, 5));
  assert.ok(!R.innen(P, 11, 5));
  assert.ok(R.innen(P, 11, 5, 1.5));
  assert.ok(!R.innen(P, 13, 5, 1.5));
});
