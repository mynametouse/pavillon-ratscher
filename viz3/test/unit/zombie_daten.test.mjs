// Unit tests of the zombie night's data (zombie/z_data.js, the ZDATA object) without a browser: the loot tables are whole
// (every entry names a known item, a chance in (0, 1] and an amount range with min >= 1 and min <= max); the deterministic roll
// only yields items of the container's list, in amounts inside the allowed range, and an unknown container falls back to
// "schrank"; the small rng generator never leaves [0, 1) and its int(a, b) hits both ends of the range and never leaves it; and
// every night is at least as hard as the one before (count, speed, hit, hp non-decreasing), the first night has no special
// zombies, the rare kinds respect their caps, and diffOf() falls back to the normal stage.
// Run: node --test viz3/test/unit/zombie_daten.test.mjs   (tools/check.sh does it)
import { test } from 'node:test';
import assert from 'node:assert/strict';

// the module writes to window – make sure it exists before the import (like kern.test.mjs)
globalThis.window = globalThis;
const { ZDATA } = await import('../../src/zombie/z_data.js');
const { LOOT, ITEMS, DIFF, rng, roll, night, kindsOf, diffOf } = ZDATA;

test('every loot entry names a known item, a chance in (0, 1] and a range with min >= 1 and min <= max', () => {
  for (const [kind, list] of Object.entries(LOOT)) {
    assert.ok(Array.isArray(list) && list.length > 0, kind + ': a non-empty list');
    for (const e of list) {
      assert.equal(e.length, 4, kind + ': entry has four parts ' + JSON.stringify(e));
      const [item, chance, min, max] = e;
      assert.ok(item in ITEMS, kind + ': item "' + item + '" is in ITEMS');
      assert.ok(chance > 0 && chance <= 1, kind + ':' + item + ' chance in (0, 1], got ' + chance);
      assert.ok(min >= 1, kind + ':' + item + ' min >= 1, got ' + min);
      assert.ok(min <= max, kind + ':' + item + ' min <= max, got ' + min + ' > ' + max);
    }
  }
});

test('roll(kind, seed) is deterministic: the same seed always gives the same result', () => {
  for (const kind of Object.keys(LOOT)) {
    for (const seed of [1, 7, 42, 1234, 99999]) {
      assert.deepEqual(roll(kind, seed), roll(kind, seed), kind + ' seed ' + seed);
    }
  }
});

test('roll only yields items of the list, in amounts inside the allowed range (200 seeds per container)', () => {
  for (const [kind, list] of Object.entries(LOOT)) {
    const allowed = new Set(list.map(e => e[0]));
    const range = new Map(list.map(e => [e[0], [e[2], e[3]]]));
    let drops = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const out = roll(kind, seed);
      for (const [item, n] of Object.entries(out)) {
        drops++;
        assert.ok(allowed.has(item), kind + ' seed ' + seed + ': item "' + item + '" is not in the list');
        const [min, max] = range.get(item);
        assert.ok(n >= min && n <= max, kind + ':' + item + ' seed ' + seed + ' amount ' + n + ' outside [' + min + ', ' + max + ']');
      }
    }
    assert.ok(drops > 0, kind + ': something drops within 200 seeds');
  }
});

test('roll with an unknown container behaves like "schrank"', () => {
  for (const seed of [1, 5, 99, 4242, 31337]) {
    assert.deepEqual(roll('does-not-exist', seed), roll('schrank', seed), 'seed ' + seed);
    assert.deepEqual(roll('KEINE_KISTE', seed), roll('schrank', seed), 'seed ' + seed);
  }
});

test('rng(seed) always stays inside [0, 1)', () => {
  for (const seed of [0, 1, 100, 999999, 2147483646]) {
    const r = rng(seed);
    for (let i = 0; i < 2000; i++) {
      const v = r();
      assert.ok(v >= 0 && v < 1, 'seed ' + seed + ' value ' + v + ' outside [0, 1)');
    }
  }
});

test('rng int(a, b) never leaves [a, b] and hits both ends of the range', () => {
  for (const [a, b] of [[1, 2], [2, 5], [6, 12]]) {
    for (const seed of [1, 2, 3, 4, 5]) {
      const r = rng(seed);
      let lo = Infinity;
      let hi = -Infinity;
      for (let i = 0; i < 4000; i++) {
        const v = r.int(a, b);
        assert.ok(v >= a && v <= b, 'int(' + a + ', ' + b + ') seed ' + seed + ' left the range: ' + v);
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
      assert.equal(lo, a, 'int(' + a + ', ' + b + ') never hit the low end ' + a + ' (got ' + lo + ')');
      assert.equal(hi, b, 'int(' + a + ', ' + b + ') never hit the high end ' + b + ' (got ' + hi + ')');
    }
  }
});

test('night(n) never gets easier: count, speed, hit and hp stay non-decreasing from night 1 to 12, for every difficulty', () => {
  for (const [dk] of Object.entries(DIFF)) {
    let prev = null;
    for (let n = 1; n <= 12; n++) {
      const cur = night(n, dk);
      assert.ok(cur.count >= 1, dk + ' night ' + n + ': count at least 1');
      if (prev) {
        assert.ok(cur.count >= prev.count, dk + ' night ' + n + ': count drops ' + prev.count + ' -> ' + cur.count);
        assert.ok(cur.speed >= prev.speed, dk + ' night ' + n + ': speed drops ' + prev.speed + ' -> ' + cur.speed);
        assert.ok(cur.hit >= prev.hit, dk + ' night ' + n + ': hit drops ' + prev.hit + ' -> ' + cur.hit);
        assert.ok(cur.hp >= prev.hp, dk + ' night ' + n + ': hp drops ' + prev.hp + ' -> ' + cur.hp);
      }
      prev = cur;
    }
  }
});

test('kindsOf(1) has no special zombies, and every night respects the caps laeufer <= 0.4, feuerwehr <= 4, schreier <= 3', () => {
  const first = kindsOf(1);
  assert.equal(first.laeufer, 0, 'first night: no runners');
  assert.equal(first.feuerwehr, 0, 'first night: no firefighter');
  assert.equal(first.schreier, 0, 'first night: no screamer');
  for (let n = 1; n <= 12; n++) {
    const k = kindsOf(n);
    assert.ok(k.laeufer <= 0.4, 'night ' + n + ': laeufer cap, got ' + k.laeufer);
    assert.ok(k.feuerwehr <= 4, 'night ' + n + ': feuerwehr cap, got ' + k.feuerwehr);
    assert.ok(k.schreier <= 3, 'night ' + n + ': schreier cap, got ' + k.schreier);
  }
});

test('diffOf returns the normal stage for an unknown key', () => {
  assert.deepEqual(diffOf('no-such-stage'), DIFF.normal);
  assert.deepEqual(diffOf(undefined), DIFF.normal);
  assert.deepEqual(diffOf(''), DIFF.normal);
});
