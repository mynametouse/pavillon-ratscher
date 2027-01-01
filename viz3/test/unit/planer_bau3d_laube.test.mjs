// the hut of an allotment in 3D (src/grund/bau/bau_look.js): somebody spends the summer there, it is no grey tool shed. Every other house looks as it did
//   node --test viz3/test/unit/planer_bau3d_laube.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { BAULOOK } from '../../src/grund/bau/bau_look.js';
import { WANDPLAN } from '../../src/grund/bau/bau_wand_plan.js';
const kasten = (x, y, b, t) => [[x, y], [x + b, y], [x + b, y + t], [x, y + t]], // prettier-ignore
  laube = (i, mehr) => ({ typ: 'haus', funktion: 'laube', grundriss: kasten(7.3 * (i % 13), 9.1 * Math.floor(i / 13), 5.5, 4.2), dach: 'sattel', traufe: 2.2, first: 3.04, ...mehr }), // prettier-ignore
  // grey, as boards that nobody has painted: red, green and blue lie close together
  grau = ([r, , b]) => Math.max(r, b) / Math.min(r, b) < 1.55 && r < 0.3;

// the walls of a house with a gable along its first side, and what is in them
const waende = (d, o) => {
  const P = d.grundriss,
    lang = [0, 1].map(i => Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1])),
    oben = i => (i % 2 ? [[0, d.traufe], [lang[1] / 2, d.first], [lang[1], d.traufe]] : [[0, d.traufe], [lang[0], d.traufe]]); // prettier-ignore
  return WANDPLAN.plan({ P, boden: () => 0, z0: 0, oben, traufe: d.traufe, look: BAULOOK.von(d, o), paket: null, attika: 0 }); // prettier-ignore
};
const summe = L => createHash('sha1').update(JSON.stringify(L, (k, v) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v))).digest('hex').slice(0, 16); // prettier-ignore

test('every other house looks as it did before huts had a look of their own', () => {
  const L = [],
    W = [],
    WORTE = ['', 'wohnhaus', 'mehrfamilienhaus', 'garage', 'schuppen', 'gartenhaus', 'gartenlaube', 'wochenendhaus', 'huette', 'scheune', 'gewerbe', 'kirche', 'gewaechshaus', 'technik', 'ueberdachung', '31001_2723']; // prettier-ignore
  let i = 0;
  for (const funktion of WORTE)
    for (const [b, t] of [
      [2.5, 2],
      [5, 4],
      [11, 9],
      [12, 8.2],
      [30, 12],
    ])
      // prettier-ignore
      for (const [dach, traufe, first] of [['flach', 2.3, 2.3], ['sattel', 2.2, 3.1], ['sattel', 4.2, 7.9], ['unbekannt', 6.1, 9.4]]) // prettier-ignore
        for (const mehr of [{}, { dachfarbe: '#8f4a34' }, { quelle: 'hand' }]) {
          const d = { typ: 'haus', funktion, grundriss: kasten(3.7 * (i % 29), 5.3 * (i % 31), b, t), dach, traufe, first, ...mehr }, // prettier-ignore
            o = { land: ['', 'SN', 'BY', 'NI-S'][i % 4], stadt: i % 7 === 0, fern: i % 5 === 0 };
          L.push(BAULOOK.von(d, o));
          W.push(waende(d, o).O);
          i++;
        }
  // (the sums over all of them as they were on 1 January 2027. Whoever changes other houses on purpose writes down the new ones)
  assert.deepEqual([L.length, summe(L), summe(W)], [960, '8dba54058fa071e1', 'f9e129d26a87620d']);
});

test('a hut is stained, painted or plastered, and one looks out of its windows', () => {
  const L = Array.from({ length: 120 }, (_, i) => BAULOOK.von(laube(i), { land: 'SN' })),
    holz = L.filter(l => l.wand.stoff === 'holz');
  // about three in five are of wood, and hardly one of them is grey
  assert.ok(holz.length > 54 && holz.length < 90, `${holz.length} of wood`);
  assert.ok(holz.filter(l => grau(l.wand.farbe)).length <= 0.2 * holz.length, 'grey boards');
  assert.ok(new Set(L.map(l => JSON.stringify(l.wand))).size >= 10, 'no two neighbours alike');
  for (const l of L) {
    assert.ok(l.fenster.b >= 0.9 && l.fenster.h >= 0.85 && l.fenster.bruestung + l.fenster.h < 2.05, JSON.stringify(l.fenster)); // prettier-ignore
    assert.equal(l.art, 'schuppen'); // (for doors, curtains and lights it is a small house as before)
  }
  const laeden = L.filter(l => l.laeden).length;
  assert.ok(laeden > 12 && laeden < 50, `${laeden} with shutters`);
  // the same hut looks the same each time, also the largest
  assert.deepEqual(BAULOOK.von(laube(5)), BAULOOK.von(laube(5)));
  assert.equal(BAULOOK.art(laube(0, { grundriss: kasten(0, 0, 11, 9) })), 'schuppen');
  assert.equal(BAULOOK.art(laube(0, { funktion: 'gartenhaus', grundriss: kasten(0, 0, 11, 9) })), 'scheune');
});

test('its roof has the colour the photo shows, whatever it is made of; a flat one has no tiles', () => {
  for (let i = 0; i < 60; i++) {
    const l = BAULOOK.von(laube(i, { dachfarbe: '#8f4a34' })),
      c = l.dach.farbe;
    assert.ok(c[0] > 2 * c[2], `${l.dach.stoff} ${c}`);
    assert.notEqual(BAULOOK.von(laube(i, { dach: 'flach', first: 2.2 })).dach.stoff, 'ziegel');
  }
  // (a shed beside a dwelling keeps its felt)
  const s = BAULOOK.von(laube(3, { funktion: 'schuppen', dach: 'pult', dachfarbe: '#8f4a34' }));
  assert.deepEqual(s, { ...BAULOOK.von(laube(3, { funktion: 'schuppen', dach: 'pult' })), ...(s.dach.stoff === 'ziegel' && { dach: s.dach }) }); // prettier-ignore
});

test('one can look out of a hut on the side of its garden, and sit in the door of some', () => {
  let glas = 0,
    bretter = 0;
  for (let i = 0; i < 90; i++) {
    const d = laube(i, { grundriss: kasten(7.3 * (i % 13), 9.1 * Math.floor(i / 13), [5.5, 9.6, 3.2][i % 3], [4.2, 4.4, 2.8][i % 3]) }), // prettier-ignore
      { W, O, haustuer } = waende(d),
      w = W[haustuer],
      n = w.L.filter(q => q.art === 'fenster').length,
      tuer = O.filter(q => /^(bretter|terrasse|tuer)$/.test(q.art));
    assert.equal(tuer.length, 1);
    if (w.l > 9) assert.ok(n >= 2, `${n} windows beside the door of a wall of ${w.l} m`);
    if (w.l < 9) assert.ok(n <= 2);
    tuer[0].art === 'terrasse' ? glas++ : bretter++;
    assert.ok(tuer[0].z1 - tuer[0].z0 > 1.75);
  }
  assert.ok(glas > 12 && glas < 50, `${glas} of glass, ${bretter} of boards`);
});
