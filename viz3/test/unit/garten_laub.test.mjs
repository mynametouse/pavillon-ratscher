// garten-realismus (V21a): the leaves of the garden's trees through the year (garden/laub_jahr_rein.js). Pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LAUBREIN } from '../../src/garden/laub_jahr_rein.js';

const { zustand, gruen, doy, ARTEN, TAGE } = LAUBREIN;
const D = (m, d) => doy(new Date(Date.UTC(2026, m - 1, d)));

test('the day of the year', () => {
  assert.equal(D(1, 1), 1);
  assert.equal(D(6, 1), 152);
  assert.equal(D(12, 31), 365);
  assert.equal(doy(new Date(Date.UTC(2028, 11, 31))), 366);
});

test('bare in winter, leafing out in spring, green in summer, coloured in October, bare again in late November', () => {
  for (const [m, d, phase] of [
    [1, 15, 'kahl'],
    [3, 20, 'kahl'],
    [4, 25, 'austrieb'],
    [6, 1, 'sommer'],
    [8, 15, 'sommer'],
    [10, 15, 'herbst'],
    [12, 11, 'kahl'],
  ])
    assert.equal(zustand(D(m, d)).phase, phase, m + '/' + d);
  const juni = zustand(D(6, 1));
  assert.ok(juni.sichtbar && juni.anteil === 1 && juni.gelb === 0);
  assert.deepEqual(juni.farbe, [1, 1, 1]);
  assert.equal(zustand(D(1, 15)).sichtbar, false);
  // every kind of the garden is green on the first of June and bare on the eleventh of December
  for (const k of Object.keys(ARTEN)) {
    assert.equal(zustand(D(6, 1), k).phase, 'sommer', k);
    assert.equal(zustand(D(12, 11), k).phase, 'kahl', k);
    assert.equal(zustand(D(2, 1), k).sichtbar, false, k);
  }
});

test('leafing out: the first yellowish leaves, more of them day by day, turning to the summer green without a jump', () => {
  let last = null;
  for (let d = TAGE.AUS0; d <= TAGE.AUS1; d++) {
    const z = zustand(d);
    if (d < TAGE.AUS1) {
      assert.equal(z.phase, 'austrieb');
      // fresh: more yellow (red and green up, blue down) than in summer
      assert.ok(z.farbe[1] >= 1 && z.farbe[2] <= 1 && z.gelb === 0, d + ' ' + z.farbe);
    }
    if (last) {
      assert.ok(z.anteil >= last.anteil - 1e-9, 'the leaves only get more');
      assert.ok(
        Math.abs(z.anteil - last.anteil) < 0.05 && z.farbe.every((v, i) => Math.abs(v - last.farbe[i]) < 0.05),
        'no jump at day ' + d
      );
    }
    last = z;
  }
  assert.ok(zustand(TAGE.AUS0).anteil < 0.25 && zustand(TAGE.AUS0).anteil > 0.1 && zustand(TAGE.AUS1).anteil === 1);
  assert.equal(zustand(TAGE.AUS0 - 1).anteil, 0);
});

test('autumn: first the colour (yellow, gold), then the fall – fewer leaves, and browner', () => {
  const a = zustand(TAGE.HERBST0 + 3),
    b = zustand(TAGE.FALL0 - 1),
    c = zustand(TAGE.KAHL - 2);
  assert.ok(a.phase === 'herbst' && a.anteil === 1 && a.gelb > 0 && a.gelb < 0.3);
  // gold: red up, blue far down
  assert.ok(b.gelb > 0.9 && b.anteil === 1 && b.farbe[0] > 1.7 && b.farbe[2] < 0.45, JSON.stringify(b));
  assert.ok(
    c.anteil < 0.25 && c.anteil >= 0.1 && c.farbe[0] < b.farbe[0] && c.farbe[1] < b.farbe[1],
    JSON.stringify(c)
  );
  let last = null;
  for (let d = TAGE.HERBST0; d < TAGE.KAHL; d++) {
    const z = zustand(d);
    if (last)
      assert.ok(z.gelb >= last.gelb - 1e-9 && z.anteil <= last.anteil + 1e-9 && z.f > last.f, 'monotone at ' + d);
    last = z;
  }
});

test('each kind keeps its own days: hazel and alder early, oak and ash late; ash and alder drop their leaves green', () => {
  // mid-April: the hedge bushes and the alder have leaves, the oaks and the ash not yet
  const d = D(4, 14);
  assert.equal(zustand(d, 'bushA').sichtbar, true);
  assert.equal(zustand(d, 'alder').sichtbar, true);
  assert.equal(zustand(d, 'oakB').sichtbar, false);
  assert.equal(zustand(d, 'ash').sichtbar, false);
  // late October: the oak is gold, the ash still green (and duller), the bushes thin
  const o = D(10, 28);
  assert.ok(zustand(o, 'oakA').gelb > 0.6);
  assert.ok(zustand(o, 'ash').gelb === 0 && zustand(o, 'ash').farbe[0] < 1);
  assert.ok(zustand(o, 'alder').gelb === 0);
  // the ash is bare before the oak
  const n = D(11, 12);
  assert.equal(zustand(n, 'ash').sichtbar, false);
  assert.equal(zustand(n, 'oakB').sichtbar, true);
  // an unknown kind: the plain days
  assert.deepEqual(zustand(d, 'palme'), zustand(d));
});

test('the yellow twig in green: yellow and orange leaves turn green, bark and shadow stay', () => {
  for (const [r, g, b] of [
    [226, 170, 40], // gold
    [240, 200, 60], // yellow
    [214, 140, 35], // orange
    [190, 180, 50], // yellow-green
  ]) {
    const [R, G, B] = gruen(r, g, b);
    assert.ok(G > R * 1.25 && G > B * 1.5, `${[r, g, b]} → ${[R, G, B]}`);
    // darker than the yellow leaf, not black
    assert.ok(G < g && G > 70, `${[r, g, b]} → ${[R, G, B]}`);
  }
  // the brown twig, a grey and a dark pixel keep their colour
  for (const c of [
    [120, 95, 70],
    [128, 128, 128],
    [40, 30, 10],
    [70, 110, 40], // already green
  ])
    assert.deepEqual(gruen(...c), c);
});
