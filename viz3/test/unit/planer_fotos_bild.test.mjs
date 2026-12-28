// „vorher und nachher“ as one picture (src/grund/fotos/foto_blatt.js): where photo and plan lie on the sheet, what stands under them, what the file is called.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FOTOBLATT as B } from '../../src/grund/fotos/foto_blatt.js';

const A = { quer: 4 / 3, hoch: 3 / 4, breit: 16 / 9 },
  drin = (r, m) => r.x >= 0 && r.y >= 0 && r.x + r.w <= m.w && r.y + r.h <= m.h,
  frei = (r, s) => r.x + r.w <= s.x || s.x + s.w <= r.x || r.y + r.h <= s.y || s.y + s.h <= r.y;

test('beside each other, one below the other: both pictures whole, equal in size, on the sheet, not on top of each other, the line for the words below', () => {
  for (const art of ['neben', 'unter'])
    for (const [n, a] of Object.entries(A)) {
      const m = B.mass(art, a, 1200),
        [v, p] = m.bilder,
        wo = `${art} ${n} ${JSON.stringify(m)}`;
      assert.ok(Object.values(v).every(Number.isInteger) && Number.isInteger(m.w) && Number.isInteger(m.h), wo);
      assert.deepEqual([v.w, v.h], [p.w, p.h], wo);
      assert.ok(Math.abs(v.w / v.h - a) < 0.005, wo);
      assert.ok(drin(v, m) && drin(p, m) && frei(v, p), wo);
      assert.ok(m.fuss.h >= 30 && m.fuss.y >= Math.max(v.y + v.h, p.y + p.h) && m.fuss.y + m.fuss.h <= m.h, wo);
      if (art === 'neben') assert.ok(p.x > v.x + v.w && p.y === v.y, wo + ': before at the left');
      else assert.ok(p.y > v.y + v.h && p.x === v.x, wo + ': before above');
    }
});
test('cut at the slider: one picture, before to the left of the line, after to the right', () => {
  const m = B.mass('schnitt', 4 / 3, 1200, 0.3);
  assert.deepEqual(m.bilder[0], m.bilder[1]);
  assert.equal(m.schnitt, m.bilder[0].x + Math.round(0.3 * m.bilder[0].w));
  // a slider pushed to the very edge would leave one of the two out
  for (const [t, soll] of [
    [0, 0.5],
    [1, 0.5],
    [0.04, 0.5],
    [0.2, 0.2],
  ]) {
    const n = B.mass('schnitt', 4 / 3, 1000, t);
    assert.equal(n.schnitt - n.bilder[0].x, Math.round(soll * n.bilder[0].w), String(t));
  }
});
test('a small sheet is the large one seen from afar', () => {
  const g = B.mass('neben', 4 / 3, 1600),
    k = B.mass('neben', 4 / 3, 160);
  assert.ok(Math.abs(g.w / g.h - k.w / k.h) < 0.05);
});
test('the words are broken into lines that fit, no word is lost, none that is too long hangs over alone', () => {
  const breit = s => s.length * 10,
    text = 'Daten: © GDI-Th (dl-de/by-2-0) · © OpenStreetMap-Mitwirkende (ODbL)',
    Z = B.zeilen(text, 300, breit);
  assert.ok(Z.length > 1 && Z.every(z => breit(z) <= 300), JSON.stringify(Z));
  assert.equal(Z.join(' '), text);
  assert.deepEqual(B.zeilen('', 300, breit), []);
  assert.deepEqual(B.zeilen('Donaudampfschifffahrtsgesellschaft', 100, breit), ['Donaudampfschifffahrtsgesellschaft']);
});
test('whose data the plan shows stands on the picture, once each; what is one’s own or invented needs no name', () => {
  const Q = [
    { was: 'Grenze', von: 'von Hand gezeichnet', lizenz: '' },
    { was: 'Häuser', von: '© GDI-Th', lizenz: 'dl-de/by-2-0' },
    { was: 'Gelände', von: '© GDI-Th', lizenz: 'dl-de/by-2-0' },
    { was: 'Bäume', von: '© OpenStreetMap-Mitwirkende', lizenz: 'ODbL' },
    { was: 'Hecke', von: 'erfunden für Tests', lizenz: 'frei' },
  ];
  assert.equal(B.quellen(Q), '© GDI-Th (dl-de/by-2-0) · © OpenStreetMap-Mitwirkende (ODbL)');
  assert.equal(B.quellen([Q[0], Q[4]]), '');
  assert.equal(B.quellen(undefined), '');
});
test('the file has a name every computer takes', () => {
  assert.equal(
    B.name('Blick zum „Häuschen“ / Süd', '2027-06-01'),
    'Vorher-nachher-Blick-zum-Häuschen-Süd-2027-06-01.jpg'
  );
  assert.equal(B.name('', '2027-06-01'), 'Vorher-nachher-2027-06-01.jpg');
  assert.ok(B.name('x'.repeat(200), '2027-06-01').length < 90);
});
