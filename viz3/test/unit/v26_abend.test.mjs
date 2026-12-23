// v26: the lights of the evening have one clock, one switch, one strength (time/abend_rein.js, time/abend.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ABENDREIN as R } from '../../src/time/abend_rein.js';

test('by day nothing burns, a room is dark before the garden is, by night everything shows in full', () => {
  assert.deepEqual(R.stufe(20), { nacht: false, drin: false, dunkel: 0, tief: 0 });
  assert.deepEqual([R.stufe(2).drin, R.stufe(2).nacht], [true, false]);
  assert.deepEqual([R.stufe(-1.3).drin, R.stufe(-1.3).nacht], [true, true]);
  assert.equal(R.stufe(-4).dunkel, 1);
  assert.equal(R.stufe(-9).tief, 1);
});

test('no jump and no step back while the sun goes down', () => {
  let a = R.stufe(10);
  for (let el = 10; el > -15; el -= 0.05) {
    const b = R.stufe(el);
    for (const k of ['dunkel', 'tief']) {
      assert.ok(b[k] >= a[k], `${k} falls at ${el}`);
      assert.ok(b[k] - a[k] < 0.02, `${k} jumps at ${el}`);
    }
    a = b;
  }
  // what shines itself is seen before its light wins over the sky
  assert.ok(R.stufe(-3).dunkel > R.stufe(-3).tief + 0.3);
});

test('what somebody chose holds until the day turns', () => {
  const aus = { an: false, nacht: true };
  assert.equal(R.gilt(aus, true), aus);
  assert.equal(R.gilt(aus, false), null);
  assert.equal(R.gilt(null, true), null);
});

test('coming on and going out reach their end and never pass it', () => {
  let w = 0,
    n = 0;
  while (w !== 1 && n++ < 100) {
    w = R.gleite(w, 1, 0.05, 1.2);
    assert.ok(w <= 1);
  }
  assert.ok(n >= 23 && n <= 25, 'steps ' + n);
  assert.equal(R.gleite(0.02, 0, 0.05, 0.5), 0);
});

// eight places had a dusk of their own, and the switch reached one of them: whoever lights something in the garden asks ABEND
test('no light of the garden works out its own evening', () => {
  const src = f => fs.readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  for (const f of [
    'gg/gg_dinge_abend.js',
    'gg/gg_bachlicht.js',
    'gg/gg_innen_fenster.js',
    'gg/gg_musik.js',
    'gg/gg_hirnholz.js',
    'gbau/gb_haus_schein.js',
    'vs/vs_strom_leben.js',
    'render/stimmung_lampen.js',
    'garden/details_haus1_licht.js',
    'garden/details_haus2.js',
  ]) {
    const t = src(f);
    assert.match(t, /\bABEND\b/, f + ' asks the common evening');
    assert.doesNotMatch(t, /\bsunEl\b|DN\.mode|sun\.intensity/, f + ' has a dusk of its own');
  }
  assert.match(src('gg/gg_innen_raum.js'), /nacht = ABEND\.drin/);
  assert.match(src('gg/gg_nutzen.js'), /const nacht = \(\) => ABEND\.nacht/);
});
