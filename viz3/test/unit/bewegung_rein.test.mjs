// bewegungs-stufe (E5.6): the pure calculation of world/bewegung_rein.js, invented numbers
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { N, K, median, stufe, auswahl, weite } from '../../src/world/bewegung_rein.js';

test('stufe: the thresholds 8/12/16/20/24 ms and the stages above them', () => {
  assert.equal(stufe(0.5), 0);
  assert.equal(stufe(8), 0);
  assert.equal(stufe(8.1), 1);
  assert.equal(stufe(12), 1);
  assert.equal(stufe(16), 2);
  assert.equal(stufe(20), 3);
  assert.equal(stufe(24), 4);
  assert.equal(stufe(26), 5); // the measured laptop: 26 ms, 37 frames/s (20.12.)
  assert.equal(stufe(100), 5);
});

test('stufe: no or an invalid measurement → stage 0 (nothing to spare)', () => {
  assert.equal(stufe(0), 0);
  assert.equal(stufe(-5), 0);
  assert.equal(stufe(NaN), 0);
  assert.equal(stufe(Infinity), 0);
  assert.equal(stufe(undefined), 0);
});

test('K: six stages, full sight distance at stage 0, decreasing steps, floor at 50 %', () => {
  assert.equal(K.length, 6);
  assert.equal(K[0], 1);
  assert.equal(K[1], 1);
  for (let i = 1; i < K.length; i++) assert.ok(K[i] <= K[i - 1]);
  assert.equal(K[5], 0.5);
});

test('median: as MOTION (sorted, the middle value; for an even count the second of the two middle ones)', () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([5]), 5);
  assert.equal(median([1, 2, 3, 4]), 3);
});

test('auswahl: fewer than N values give null (no decision yet), exactly N values decide', () => {
  assert.equal(auswahl([]), null);
  assert.equal(auswahl(Array(N - 1).fill(26)), null);
  assert.equal(auswahl(Array(N).fill(26)), 5);
});

test('auswahl: values outside (0, 250) fall out (tab switch, hitch)', () => {
  const L = [...Array(N).fill(8), 0, 300, NaN];
  assert.equal(auswahl(L), 0); // 30 valid values of 8 ms → stage 0
  assert.equal(auswahl([...Array(29).fill(8), 1000]), null); // 1000 ms does not count
});

test('auswahl: the median decides – neither the mean (16.4 ms → stage 2) nor the maximum (26 ms → stage 5)', () => {
  assert.equal(auswahl([...Array(16).fill(8), ...Array(14).fill(26)]), 0); // median 8
  assert.equal(auswahl([...Array(14).fill(8), ...Array(16).fill(26)]), 5); // median 26
});

test('weite: the core formula max(20, r × koeff), the stage factor on top, glow four times as far', () => {
  const r = 0.1; // a cup, 20 cm
  assert.equal(weite(r, 0), 24); // max(20, 24) = 24 m
  assert.equal(weite(r, 5), 12); // 24 × 0.5
  assert.equal(weite(r, 0, true), 96); // glow: 24 × 4
  assert.equal(weite(r, 5, true), 48); // 24 × 0.5 × 4
  assert.equal(weite(0.5, 3), 120 * 0.72); // 50 cm: 120 × 72 %
  assert.equal(weite(0.5, 0, false, 170), 85); // phone: 0.5 × 170 = 85 m
});

test('weite: the floor of 20 m scales with the stage too (stage 5: 10 m)', () => {
  assert.equal(weite(0.05, 0), 20); // max(20, 12) = 20 m
  assert.equal(weite(0.05, 5), 10); // 20 × 0.5
});

test('weite: monotonically non-increasing over the stages (the slower, the thinner the scene)', () => {
  for (const r of [0.05, 0.1, 0.5, 1.5])
    for (let s = 1; s < 6; s++) assert.ok(weite(r, s) <= weite(r, s - 1), `r=${r}, s=${s}`);
});

test('the measured laptop (26 ms, 37 frames/s, 20.12.): the thinnest stage, half the sight distance of small things', () => {
  const s = stufe(26);
  assert.equal(s, 5);
  assert.equal(weite(0.1, s), 12);
});
