// a house somebody has drawn themselves is one no map knows yet: it looks as houses of these years do (bau/bau_look.js). Everything else looks as it did
import test from 'node:test';
import assert from 'node:assert/strict';
import { BAULOOK } from '../../src/grund/bau/bau_look.js';
const LAENDER = Object.keys(BAULOOK.LAND),
  haus = (i, mehr = {}) => {
    const x = (i * 7) % 31,
      y = (i * 13) % 37;
    return {
      typ: 'haus',
      funktion: 'wohnhaus',
      traufe: 4.2,
      first: 8,
      dach: 'sattel',
      grundriss: [
        [x, y],
        [x + 11, y],
        [x + 11, y + 9],
        [x, y + 9],
      ],
      ...mehr,
    };
  },
  alle = f => LAENDER.flatMap(land => Array.from({ length: 40 }, (_, i) => f(i, land)));
test('drawn by hand: no half-timbering, no shutters, no glazing bars, large windows, a floor one enters without steps', () => {
  for (const L of alle((i, land) => BAULOOK.von(haus(i, { quelle: 'hand' }), { land }))) {
    assert.equal(L.art, 'wohnhaus');
    assert.equal(L.alter, 'neu');
    for (const k of ['fachwerk', 'laeden', 'faschen', 'giebel']) assert.equal(L[k], null, k);
    assert.equal(L.sprossen, 0);
    assert.ok(L.fenster.b >= 1.4 && L.fenster.h >= 1.4 && L.eg <= 0.2 && L.sockel.hoehe === L.eg);
    assert.match(L.wand.stoff, /^(putz|klinker)$/);
  }
});
test('… mostly with a dark roof, red where nearly all are red; bricks where the land builds with bricks', () => {
  const L = alle((i, land) => ({ land, L: BAULOOK.von(haus(i, { quelle: 'hand' }), { land }) })),
    dunkel = l => l.filter(q => q.L.dach.farbe[0] < 1.5 * q.L.dach.farbe[2]).length / l.length;
  assert.ok(dunkel(L) > 0.6, String(dunkel(L)));
  assert.ok(dunkel(L.filter(q => q.land === 'BY')) < dunkel(L.filter(q => q.land === 'NW')));
  const ziegel = land => L.filter(q => q.land === land && q.L.wand.stoff === 'klinker').length;
  assert.ok(ziegel('SH') > 8 && ziegel('BY') < 4, `${ziegel('SH')} ${ziegel('BY')}`);
});
test('the colour the photo shows of it holds, one borrowed from the neighbours does not; what somebody says of it holds', () => {
  const o = { land: 'BY' },
    von = (i, m) => BAULOOK.von(haus(i, { quelle: 'hand', ...m }), o);
  for (let i = 0; i < 30; i++) {
    const ohne = von(i),
      foto = von(i, { dachfarbe: '#8f4a34' }),
      nachbar = von(i, { dachfarbe: '#8f4a34', dachfarbeGeschaetzt: true });
    assert.deepEqual(nachbar.dach, ohne.dach);
    assert.ok(foto.dach.farbe[0] > 2 * foto.dach.farbe[2]);
    assert.equal(von(i, { aussehen: { wand: { stoff: 'holz' } } }).wand.stoff, 'holz');
  }
});
test('nothing else changes: houses of the maps, sheds and garages drawn by hand, a gap in an old town', () => {
  alle((i, land) => {
    const amt = haus(i, { quelle: 'alkis' });
    assert.notEqual(BAULOOK.von({ ...amt, first: 9.5 }, { land }), null);
    for (const f of ['garage', 'schuppen', 'carport']) {
      const klein = haus(i, { funktion: f, traufe: 2.4, first: 2.9 });
      assert.deepEqual(BAULOOK.von({ ...klein, quelle: 'hand' }, { land }), BAULOOK.von(klein, { land }));
    }
    assert.deepEqual(BAULOOK.von({ ...amt, quelle: 'hand' }, { land, stadt: true }), BAULOOK.von(amt, { land, stadt: true })); // prettier-ignore
  });
});
