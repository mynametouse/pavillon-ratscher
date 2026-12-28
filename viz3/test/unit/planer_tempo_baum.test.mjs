// planer/tempo: a kind of tree is grown when the garden has one of it (grund/tempo/baum_spaet.js)
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window = { SITE: { tempo: true } };
const { BAUMSPAET } = await import('../../src/grund/tempo/baum_spaet.js');

const eiche = { key: 'oakA', hoch: 7 },
  zaehler = () => {
    const n = { mal: 0 };
    n.baue = k => (n.mal++, { bg: 'boughs of ' + k.key, lg: 'leaves', H: 9, items: [], hoch: k.hoch, strauch: false });
    return n;
  };

test('a kind nobody plants is never grown, though it can be looked through', () => {
  const n = zaehler(),
    K = BAUMSPAET.huelle(eiche, n.baue);
  assert.deepEqual([K.items.length, K.hoch, K.strauch, K.spaeter], [0, 7, false, true]);
  assert.equal(n.mal, 0);
});

test('it is grown once, when one of its parts is first asked for, and what was planted before stays', () => {
  const n = zaehler(),
    K = BAUMSPAET.huelle(eiche, n.baue);
  K.items.push([1, 2, 9, 3]);
  assert.equal(K.H, 9);
  assert.equal(K.bg, 'boughs of oakA');
  assert.equal(n.mal, 1);
  assert.equal(K.items.length, 1);
  assert.equal(K.spaeter, false);
  K.lg = 'thinner leaves'; // (the season and the planner change parts)
  assert.equal(K.lg, 'thinner leaves');
});

test('whoever follows the kinds hears of one that is grown later', () => {
  const n = zaehler(),
    K = BAUMSPAET.huelle(eiche, n.baue),
    L = [];
  BAUMSPAET.folge(k => L.push(k));
  void K.leaf;
  void K.leaf;
  assert.deepEqual(L, ['oakA']);
});

test('a kind that cannot be grown is told of and does not stop the garden', () => {
  const K = BAUMSPAET.huelle(eiche, () => {
      throw new Error('no such preset');
    }),
    alt = console.warn;
  let gesagt = 0;
  console.warn = () => gesagt++;
  assert.equal(K.leaf, undefined);
  console.warn = alt;
  assert.equal(gesagt, 1);
});
