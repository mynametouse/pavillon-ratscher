// what grows where on a property and round it: the classes of the vegetation (bewuchs/bw_karte.js) read off the packet (src/grund/welt/wuchs_rein.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WUCHS } from '../../src/grund/welt/wuchs_rein.js';
const eck = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; // prettier-ignore
const P = {
  grenze: eck(-10, -20, 10, 20),
  bestand: [
    { typ: 'haus', grundriss: eck(-8, 5, 0, 15) },
    { typ: 'weg', belag: 'kies', breite: 2, linie: [[0, -20], [0, 0], [6, 0]] }, // prettier-ignore
    { typ: 'weg', belag: 'gras', breite: 2, linie: [[-9, -20], [-9, 0]] }, // prettier-ignore
    { typ: 'flaeche', art: 'beet', umriss: eck(5, 10, 9, 12) },
    { typ: 'flaeche', art: 'wiese', umriss: eck(2, -18, 9, -10) },
    { typ: 'wasser', art: 'teich', umriss: eck(4, 3, 8, 6) },
    { typ: 'baum', x: 5, y: -5, krone: 6 },
  ],
  umgebung: {
    flaechen: [{ art: 'acker', umriss: eck(20, -50, 60, 50) }, { art: 'wald', umriss: eck(-60, -50, -20, 50) }], // prettier-ignore
    wege: [{ belag: 'asphalt', breite: 5, linie: [[-100, -24], [100, -24]] }], // prettier-ignore
    haeuser: [{ grundriss: eck(12, 0, 18, 8) }],
    wasser: [],
  },
};
const G = WUCHS.raster(P, { x0: -120, y0: -120, w: 480, h: 480, res: 0.5 }),
  an = (x, y) => WUCHS.K[G[Math.floor((y + 120) / 0.5) * 480 + Math.floor((x + 120) / 0.5)] & 31];

test('inside the border grows a lawn, outside what the surroundings say, else public green', () => {
  assert.equal(an(-5, -15), 'zierrasen');
  assert.equal(an(5, -5), 'zierrasen', 'a tree does not take the lawn away');
  assert.equal(an(15, 30), 'oeffentlich');
  assert.equal(an(40, 0), 'acker');
  assert.equal(an(-40, 0), 'waldboden');
});
test('nothing grows on ways, in houses, on the water and in a bed; on a way of grass it does', () => {
  for (const [x, y] of [[0.3, -10], [4, 0.4], [-4, 10], [7, 11], [6, 4], [15, 4], [50, -23]]) assert.equal(an(x, y), 'nichts', `${x} ${y}`); // prettier-ignore
  assert.equal(an(-9, -10), 'zierrasen');
});
test('a meadow in the garden is one, and a way ends at half its width', () => {
  assert.equal(an(5, -15), 'maehwiese');
  assert.equal(an(1.6, -8), 'zierrasen');
  assert.equal(an(0, 0.6), 'nichts');
  assert.equal(an(0, 1.7), 'zierrasen');
});
test('the vigour is there wherever something grows', () => {
  for (const c of G) assert.ok((c & 31) === 0 ? c === 0 : c >> 5 >= 3);
});
