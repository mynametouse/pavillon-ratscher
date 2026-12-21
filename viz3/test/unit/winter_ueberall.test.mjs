// winter everywhere (E4.1): the dandelion and the ferns of the pavilion – the pure calculation
// (garden/laub_jahr_rein.js: LOEWENZAHN, FARN). Pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LAUBREIN } from '../../src/garden/laub_jahr_rein.js';

const { loewenzahn, farn, doy, LOEWENZAHN, FARN } = LAUBREIN;
const D = (m, d) => doy(new Date(Date.UTC(2026, m - 1, d)));

test('the dandelion by the pavilion: blooming from 1 April to 31 October, the rest of the year only its flat leaves', () => {
  assert.equal(loewenzahn(D(3, 31)), false, '31 March');
  assert.equal(loewenzahn(D(4, 1)), true, '1 April');
  assert.equal(loewenzahn(D(6, 21)), true, '21 June');
  assert.equal(loewenzahn(D(10, 31)), true, '31 October');
  assert.equal(loewenzahn(D(11, 1)), false, '1 November');
  assert.equal(loewenzahn(D(1, 15)), false, '15 January');
  // the days are their own constants, in order
  assert.ok(LOEWENZAHN.auf >= 1 && LOEWENZAHN.auf < LOEWENZAHN.zu && LOEWENZAHN.zu <= 366);
});

test('the ferns by the pavilion: brown and laid down in winter, green and full in summer, green again in spring', () => {
  // winter (the season button's 15 January): brown and low
  const W = farn(D(1, 15));
  assert.ok(W.braun >= 0.95 && W.hoehe <= 0.4, JSON.stringify(W));
  // summer (the first of June, the season button's 21 June): green and full
  for (const [m, d] of [
    [6, 1],
    [6, 21],
  ]) {
    const S = farn(D(m, d));
    assert.equal(S.braun, 0, m + '/' + d);
    assert.equal(S.hoehe, 1, m + '/' + d);
  }
  // 1 September still green; 15 November fully brown
  assert.equal(farn(D(9, 1)).braun, 0, '1 September');
  assert.equal(farn(D(11, 15)).braun, 1, '15 November');
  // spring (15 May): the fern is green again, nearly standing – the new fronds unfurl through May
  const F = farn(D(5, 15));
  assert.equal(F.braun, 0, '15 May');
  assert.ok(F.hoehe >= 0.9, JSON.stringify(F));
  // the days are their own constants, in order (wilting, then the regrowth, then the full height)
  assert.ok(
    FARN.welk0 < FARN.welk1 && FARN.treib0 < FARN.treib1 && FARN.treib1 <= FARN.hoehe1 && FARN.hoehe1 < FARN.welk0
  );
});

test('the ferns: no jumps from day to day through the year, all values in their ranges', () => {
  let b = farn(366).braun,
    h = farn(366).hoehe;
  for (let d = 1; d <= 366; d++) {
    const Z = farn(d);
    assert.ok(Number.isFinite(Z.braun) && Number.isFinite(Z.hoehe), 'day ' + d);
    assert.ok(Z.braun >= 0 && Z.braun <= 1, 'braun day ' + d);
    assert.ok(Z.hoehe >= 0.35 && Z.hoehe <= 1, 'hoehe day ' + d);
    assert.ok(Math.abs(Z.braun - b) <= 0.1 && Math.abs(Z.hoehe - h) <= 0.1, 'jump at day ' + d);
    b = Z.braun;
    h = Z.hoehe;
  }
});
