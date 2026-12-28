// the picture of the ground (src/grund/welt/boden_bild.js): what of a packet is painted where, and what it costs
import { test } from 'node:test';
import assert from 'node:assert/strict';

// a sheet that writes down what is drawn on it: { was, farbe, filter, blatt }
const LOG = [];
const blatt = name => {
  const c = { name, width: 3072, height: 3072 };
  const g = { canvas: c, filter: 'none', fillStyle: '', strokeStyle: '', lineWidth: 1 };
  const alt = [];
  for (const n of ['beginPath', 'closePath', 'moveTo', 'lineTo', 'scale']) g[n] = () => {};
  g.save = () => alt.push(g.filter);
  g.restore = () => (g.filter = alt.pop());
  g.fill = () => LOG.push({ was: 'fill', farbe: g.fillStyle, filter: g.filter, blatt: c.name });
  g.stroke = () =>
    LOG.push({ was: 'stroke', farbe: g.strokeStyle, filter: g.filter, breite: g.lineWidth, blatt: c.name });
  g.drawImage = (q, x, y, b, h) =>
    LOG.push({ was: 'bild', von: q.name, filter: g.filter, blatt: c.name, breit: [q.width, b], hoch: [q.height, h] });
  c.getContext = () => g;
  return c;
};
globalThis.document = { createElement: () => blatt('hilfe') };
const weg = (x, belag = 'asphalt') => ({ typ: 'weg', linie: [[x, 0], [x, 9]], breite: 3, belag }); // prettier-ignore
const platz = (x, art) => ({ typ: 'flaeche', umriss: [[x, 0], [x + 4, 0], [x + 4, 4]], art }); // prettier-ignore
globalThis.window = globalThis;
window.GRUNDSTUECK = {
  bestand: [platz(0, 'terrasse')],
  umgebung: {
    wege: Array.from({ length: 60 }, (_, i) => weg(i * 5)),
    flaechen: [platz(20, 'acker'), platz(30, 'hof'), platz(40, 'wiese')],
    wasser: [{ linie: [[0, 0], [9, 9]], breite: 2 }], // prettier-ignore
  },
};
const { BODENBILD } = await import('../../src/grund/welt/boden_bild.js');
const px = (x, y) => [x * 12, y * 12];

test('the soft edge costs no blur over the sheet: painted at half the size and laid over once, however many ways a village has', () => {
  LOG.length = 0;
  const g = blatt('maske').getContext('2d');
  g.filter = 'blur(2px)';
  BODENBILD.maske(g, px, 12);
  assert.equal(LOG.filter(l => l.filter !== 'none').length, 0, 'nothing is drawn through the filter');
  const auf = LOG.filter(l => l.blatt === 'maske');
  assert.deepEqual(auf, [
    { was: 'bild', von: 'hilfe', filter: 'none', blatt: 'maske', breit: [1536, 3072], hoch: [1536, 3072] },
  ]);
  assert.equal(g.filter, 'blur(2px)', 'the caller’s filter stays');
});
test('ways, yards and water are bare in the mask; a field, a wood and a meadow are not', () => {
  LOG.length = 0;
  BODENBILD.maske(blatt('maske').getContext('2d'), px, 12);
  const n = LOG.filter(l => l.was !== 'bild');
  assert.equal(n.filter(l => l.was === 'stroke').length, 61);
  assert.equal(n.filter(l => l.was === 'fill').length, 2);
  assert.ok(n.every(l => l.farbe === 'rgb(255,255,0)'));
  assert.ok(n.some(l => l.breite === 36));
});
test('the picture gives every surface its colour, grass has none', () => {
  LOG.length = 0;
  BODENBILD.male(blatt('bild').getContext('2d'), px, 12);
  const f = new Set(LOG.map(l => l.farbe));
  for (const a of ['asphalt', 'terrasse', 'hof', 'acker', 'wasser']) assert.ok(f.has(BODENBILD.FARBE[a]), a);
  assert.equal(LOG.filter(l => l.was === 'fill').length, 3);
});
