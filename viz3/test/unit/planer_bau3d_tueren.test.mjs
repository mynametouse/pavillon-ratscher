// doors somebody has set, on every kind of building (docs/planer/paket.md: haus.tueren; viz3/src/grund/bau/bau_wand_plan.js, bau_haus.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { BAUHAUS } from '../../src/grund/bau/bau_haus.js';
const RECHTECK = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; // prettier-ignore
// a building alone on its property, the street in the north, the ground rising by `hang` metres a metre towards it
const BAU = {
  haus: { grundriss: RECHTECK(-5, -4, 5, 4), funktion: 'wohnhaus', dach: 'sattel', az: 90, traufe: 4.6, first: 8.2 },
  schuppen: { grundriss: RECHTECK(-2, -1.5, 2, 1.5), funktion: 'schuppen', dach: 'pult', az: 90, traufe: 2.1, first: 2.6 },
  garage: { grundriss: RECHTECK(-2, -3.5, 2, 3.5), funktion: 'garage', dach: 'flach', traufe: 2.6, first: 2.6 },
  scheune: { grundriss: RECHTECK(-8, -5, 8, 5), funktion: 'scheune', dach: 'sattel', az: 90, traufe: 4, first: 9 },
  kirche: { grundriss: RECHTECK(-10, -5, 10, 5), funktion: 'kirche', dach: 'sattel', az: 90, traufe: 7, first: 14 },
  halle: { grundriss: RECHTECK(-12, -7, 12, 7), funktion: 'gewerbe', dach: 'flach', traufe: 5, first: 5 },
}; // prettier-ignore
const umfeld = (d, hang = 0) => ({
  hoehe: (x, y) => hang * y,
  land: 'TH',
  fein: false,
  paket: { grenze: RECHTECK(-15, -20, 15, 12), bestand: [d], umgebung: { haeuser: [], baeume: [], wege: [{ art: 'strasse', linie: [[-60, 20], [60, 20]], breite: 6 }] } }, // prettier-ignore
});
const baut = (was, tueren, hang) => {
  const d = { typ: 'haus', id: 'h1', ...BAU[was], ...(tueren ? { tueren } : {}) };
  return BAUHAUS.netz(d, umfeld(d, hang)).daten.tueren;
};
const stehtAn = (L, x, y) => L.filter(q => Math.hypot(q.x - x, q.y - y) < 0.06);

test('a kind of door somebody has set or taken away is guessed no more, on a shed, a barn, a church and a works hall as on a house', () => {
  // [building, its kind of door in the packet and as it is built, a wall it is not guessed on]
  for (const [was, art, als, x, y] of [
    ['haus', 'haustuer', 'tuer', 5, 0],
    ['haus', 'terrasse', 'terrasse', -5, 0],
    ['schuppen', 'neben', 'bretter', 0.5, 1.5],
    ['garage', 'tor', 'tor', 0, -3.5],
    ['garage', 'neben', 'bretter', 2, 2],
    ['scheune', 'tor', 'tor', 0, -5],
    ['scheune', 'neben', 'bretter', 8, 0],
    ['kirche', 'haustuer', 'tuer', 0, -5],
    ['halle', 'haustuer', 'tuer', 12, 0],
    ['halle', 'tor', 'tor', 0, -7],
  ]) {
    const vor = baut(was);
    assert.ok(vor.some(q => q.art === als), `${was}: ${als} is guessed`); // prettier-ignore
    assert.equal(stehtAn(vor, x, y).length, 0, `${was}: … somewhere else`);
    const L = baut(was, [{ x, y, art }]);
    assert.deepEqual(L.filter(q => q.art === als).map(q => [q.x, q.y].map(v => Math.round(v * 10) / 10 + 0)), [[x, y]], `${was}, ${art}: the one that was set, no other`); // prettier-ignore
    // what nobody has named is guessed as before
    const andere = K => K.filter(q => q.art !== als).map(q => [q.art, q.x, q.y]);
    assert.deepEqual(andere(L), andere(vor), `${was}, ${art}: the other kinds`);
    const W = baut(was, [{ x, y, art, weg: true }]);
    assert.deepEqual(W.filter(q => q.art === als), [], `${was}, ${art}: taken away`); // prettier-ignore
  }
});

test('… it fits under a sloping eave, and where nobody could walk through none is built', () => {
  // (a lean-to roof: its side walls slope from 2.1 to 2.6 m)
  for (const x of [-2, 2]) {
    const [q] = baut('schuppen', [{ x, y: 0, art: 'neben' }]);
    assert.ok(q && Math.abs(q.x - x) < 0.01, 'in the side wall of the shed');
  }
  const flach = { ...BAU.schuppen, traufe: 1.2, first: 1.4 };
  BAU.flach = flach;
  assert.deepEqual(baut('flach', [{ x: 0, y: -1.5, art: 'neben' }]).filter(q => Math.abs(q.x) < 0.1), []); // prettier-ignore
  delete BAU.flach;
});

test('where steps run along the wall, the 3D house names the door itself, too', () => {
  for (const hang of [0.09, 0.12, 0.15, 0.17]) {
    const t = baut('haus', [{ x: 0, y: -4, art: 'terrasse' }], hang).find(q => q.art === 'terrasse');
    assert.ok(Math.abs(t.x) > 2, `${hang}: one arrives beside it`);
    assert.deepEqual(t.an.map(v => Math.round(v * 100) / 100 + 0), [0, -4]); // prettier-ignore
  }
});
