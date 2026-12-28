// the picture of the ground (src/grund/welt/boden_bild.js): what of a packet is painted where, and what it costs
import { test } from 'node:test';
import assert from 'node:assert/strict';

// a sheet that writes down what is drawn on it: { was, farbe, filter, blatt }
const LOG = [];
const blatt = name => {
  const c = { name, width: 3072, height: 3072 };
  const g = { canvas: c, filter: 'none', fillStyle: '', strokeStyle: '', lineWidth: 1 };
  const alt = [];
  for (const n of ['beginPath', 'closePath', 'moveTo', 'lineTo', 'scale', 'clip', 'translate', 'rotate']) g[n] = () => {}; // prettier-ignore
  g.save = () => alt.push(g.filter);
  g.restore = () => (g.filter = alt.pop());
  g.createRadialGradient = () => ({ addColorStop() {} });
  g.fillRect = (x, y, w, h) => LOG.push({ was: 'rect', farbe: g.fillStyle, h, blatt: c.name });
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
test('the picture gives every surface its colour, a meadow a green of its own', () => {
  LOG.length = 0;
  BODENBILD.male(blatt('bild').getContext('2d'), px, 12);
  const f = new Set(LOG.map(l => l.farbe)),
    n = LOG.filter(l => l.was === 'fill');
  for (const a of ['asphalt', 'terrasse', 'hof', 'acker', 'wasser']) assert.ok(f.has(BODENBILD.FARBE[a]), a);
  assert.equal(n.length, 4);
  assert.match(n[0].farbe, /^hsl\(/, 'the grass first, ways and yards lie on it');
  assert.equal(LOG.filter(l => l.was === 'rect').length, 0, 'nobody mows a meadow in tracks');
});
test('the neighbours’ lawns differ and are mown in tracks; houses, hedges and trees have a dark foot, a fence has none', async () => {
  const U = window.GRUNDSTUECK.umgebung,
    alt = { ...U };
  for (const k of Object.keys(U)) delete U[k];
  Object.assign(U, { flaechen: [platz(20, 'rasen'), platz(30, 'rasen')] });
  const male = () => (LOG.length = 0, BODENBILD.male(blatt('bild').getContext('2d'), px, 12), LOG.slice()); // prettier-ignore
  let L = male();
  const [a, b] = L.filter(l => l.was === 'fill' && /^hsl/.test(l.farbe)).map(l => l.farbe);
  assert.ok(a && b && a !== b, a + ' / ' + b);
  const bahn = L.filter(l => l.was === 'rect');
  assert.ok(bahn.length > 10 && bahn.every(l => Math.abs(l.h / 12 - 0.55) < 1e-9), 'the mower is 55 cm wide');
  const dunkel = () => male().filter(l => /^rgba\(34,40,16/.test(l.farbe) || (l.was === 'rect' && typeof l.farbe === 'object')).length; // prettier-ignore
  Object.assign(U, { flaechen: [], linien: [{ typ: 'zaun', linie: [[0, 0], [9, 0]], breite: 0.1 }] }); // prettier-ignore
  assert.equal(dunkel(), 0);
  U.linien[0].typ = 'hecke';
  assert.ok(dunkel() > 0);
  Object.assign(U, { linien: [], haeuser: [{ grundriss: [[0, 0], [9, 0], [9, 9]] }] }); // prettier-ignore
  assert.ok(dunkel() > 0);
  Object.assign(U, { haeuser: [], baeume: [[3, 3, 5, 6]] });
  assert.equal(dunkel(), 1);
  for (const k of Object.keys(U)) delete U[k];
  Object.assign(U, alt);
});
