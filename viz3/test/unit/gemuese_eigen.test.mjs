// E4.3 (V21o): Grünkohl, Mangold, Liebstöckel have their own drawing instead of the borrowed pictures (before: cabbage,
// rhubarb, carrot – the KARTE mapping in gplan_3d.js). This test (no browser) checks the species table entries: that they exist,
// that their picture is a code cell (gbau/gb_karten.js) and not the atlas cell of the old model, that height and spacing are
// reasonable, that the year covers growth and harvest, that the three are in a template, that the mapping in gplan_3d.js points
// at the new species, and that the three have different code cells from one another. Run: node --test viz3/test/unit/gemuese_eigen.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BWARTEN as B } from '../../src/bewuchs/bw_arten.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ARTE = ['gruenkohl', 'mangold', 'liebstoeckel'];
const VORBILD = { gruenkohl: 'kohl', mangold: 'rhabarber', liebstoeckel: 'moehre' };
const num = v => typeof v === 'number' && Number.isFinite(v);

test('three vegetables are in the species table with their own code picture, not the borrowed cell', () => {
  for (const k of ARTE) {
    const f = B.beet[k];
    assert.ok(f, k + ': not in B.beet');
    assert.ok(f.name.length > 2 && f.latein.length > 2, k + ' name/Latin name');
    assert.equal(f.gruppe, 'gemuese', k + '.gruppe');
    assert.ok(num(f.hoehe_m[0]) && num(f.hoehe_m[1]) && f.hoehe_m[0] >= 0.2 && f.hoehe_m[1] <= 2.5 && f.hoehe_m[0] <= f.hoehe_m[1], k + ' height');
    assert.ok(num(f.abstand_m) && f.abstand_m >= 0.1 && f.abstand_m <= 0.8, k + ' spacing');
    const b = f.bilder.blatt;
    assert.ok(b && b.code === true && b.zelle === undefined, k + ': picture should be a code cell, not an atlas cell');
    const v = B.beet[VORBILD[k]];
    assert.ok(v && Object.values(v.bilder).every(x => Array.isArray(x.zelle)), VORBILD[k] + ' has an atlas cell');
  }
});

test('the year covers growth and harvest (up in summer, window of at least 8 weeks)', () => {
  for (const k of ARTE) {
    const f = B.beet[k];
    assert.ok(Array.isArray(f.jahr) && f.jahr.length >= 1, k + ' year');
    assert.ok(f.jahr.some(([, a, e]) => a <= 180 && e >= 180), k + ': not up in summer (growth and harvest)');
    const [fr, a, e] = f.jahr[0];
    assert.ok(f.bilder[fr] && e - a >= 56, k + ': window or phase picture');
  }
});

test('the three are in a bed template and the mapping points at them, with different code cells', () => {
  const inTpl = new Set();
  for (const v of Object.values(B.beetvorlagen)) for (const ph of v.phasen) for (const k of Object.keys(ph.pflanzen)) inTpl.add(k);
  for (const k of ARTE) assert.ok(inTpl.has(k), k + ': not in any template');
  const gp = fs.readFileSync(path.join(HERE, '../../src/gplan/gplan_3d.js'), 'utf8');
  for (const k of ARTE) {
    assert.ok(gp.includes(k + ": '" + k + "'"), 'KARTE: ' + k + ' → ' + k);
    assert.ok(!gp.includes(k + ": '" + VORBILD[k] + "'"), 'KARTE: ' + k + ' still borrows ' + VORBILD[k]);
  }
  const gk = fs.readFileSync(path.join(HERE, '../../src/gbau/gb_karten.js'), 'utf8');
  const m = gk.match(/CODE\s*=\s*\{([\s\S]*?)\}/);
  assert.ok(m, 'CODE map in gb_karten.js');
  const idx = {};
  for (const k of ARTE) {
    const mm = m[1].match(new RegExp(k + "\\s*:\\s*(\\d+)"));
    assert.ok(mm, k + ': in the CODE map');
    idx[k] = +mm[1];
  }
  assert.notEqual(idx.gruenkohl, idx.mangold, 'same cell: Grünkohl/Mangold');
  assert.notEqual(idx.mangold, idx.liebstoeckel, 'same cell: Mangold/Liebstöckel');
  assert.notEqual(idx.gruenkohl, idx.liebstoeckel, 'same cell: Grünkohl/Liebstöckel');
});
