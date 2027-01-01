// the hut of an allotment in 3D (src/grund/bau/bau_look.js): somebody spends the summer there, it is no grey tool shed. Every other house looks as it did
//   node --test viz3/test/unit/planer_bau3d_laube.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { BAULOOK } from '../../src/grund/bau/bau_look.js';
import { WANDPLAN } from '../../src/grund/bau/bau_wand_plan.js';
const kasten = (x, y, b, t) => [[x, y], [x + b, y], [x + b, y + t], [x, y + t]], // prettier-ignore
  laube = (i, mehr) => ({ typ: 'haus', funktion: 'laube', grundriss: kasten(7.3 * (i % 13), 9.1 * Math.floor(i / 13), 5.5, 4.2), dach: 'sattel', traufe: 2.2, first: 3.04, ...mehr }), // prettier-ignore
  // grey, as boards that nobody has stained or painted
  grau = ([r, g, b]) => r >= g && g >= b && r / b < 1.6 && r < 0.4;

// the walls of a house with a gable along its first side, and what is in them
const waende = (d, o, paket = null) => {
  const P = d.grundriss,
    lang = [0, 1].map(i => Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1])),
    oben = i => (i % 2 ? [[0, d.traufe], [lang[1] / 2, d.first], [lang[1], d.traufe]] : [[0, d.traufe], [lang[0], d.traufe]]); // prettier-ignore
  return WANDPLAN.plan({ P, boden: () => 0, z0: 0, oben, traufe: d.traufe, look: BAULOOK.von(d, o), paket, attika: 0, tueren: d.tueren }); // prettier-ignore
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

test('two huts side by side never look alike', () => {
  const wand = (x, y) => JSON.stringify(BAULOOK.von(laube(0, { grundriss: kasten(x, y, 5.5, 4.2) })).wand.farbe);
  for (let i = 0; i < 40; i++) {
    const [x, y] = [i * 17.3 - 300, i * 11.9 - 200];
    for (const [u, v] of [
      [6, 0],
      [0, 5],
      [11, 0],
      [0, 11],
      [7, 7],
      [-8, 6],
      [3, 9],
    ])
      // prettier-ignore
      assert.notEqual(wand(x, y), wand(x + u, y + v), `at ${x}, ${y} and ${u}, ${v} beside it`);
  }
});

test('one can look out of a hut on the side of its garden, and sit in the door of some', () => {
  let glas = 0,
    bretter = 0;
  for (let i = 0; i < 90; i++) {
    const d = laube(i, { grundriss: kasten(7.3 * (i % 13), 9.1 * Math.floor(i / 13), [5.5, 9.6, 3.2][i % 3], [4.2, 4.4, 2.8][i % 3]), traufe: [2.2, 1.95, 2.6][(i / 3) % 3 | 0], first: 3.1 }), // prettier-ignore
      { W, O, haustuer } = waende(d),
      w = W[haustuer],
      n = w.L.filter(q => q.art === 'fenster').length,
      tuer = O.filter(q => /^(bretter|terrasse|tuer)$/.test(q.art));
    assert.equal(tuer.length, 1);
    if (w.l > 9) assert.ok(n >= 2, `${n} windows beside the door of a wall of ${w.l} m`);
    if (w.l < 9) assert.ok(n <= 2);
    tuer[0].art === 'terrasse' ? glas++ : bretter++;
    assert.ok(tuer[0].z1 - tuer[0].z0 > 1.6);
    for (const v of W)
      for (const q of v.L) {
        assert.ok(q.z1 <= d.traufe - 0.1, `${q.art} up to ${q.z1}, the eaves at ${d.traufe}`);
        if (q.art === 'fenster' && v.l > 3) assert.ok(q.t0 > 0.7 && q.t1 < v.l - 0.7, `a window in the corner: ${q.t0} of ${v.l}`); // prettier-ignore
      }
  }
  assert.ok(glas > 12 && glas < 50, `${glas} of glass, ${bretter} of boards`);
});

test('beside its door there is a window wherever the wall has room for one, clear of the door and of the corner', () => {
  let leer = 0,
    neben = 0;
  for (let i = 0; i < 150; i++) {
    const d = laube(i, { grundriss: kasten(7.3 * (i % 13), 9.1 * Math.floor(i / 13), 2.6 + (i % 23) * 0.33, 2.5 + (i % 7) * 0.45) }), // prettier-ignore
      { W, haustuer } = waende(d),
      w = W[haustuer],
      t = w.L.find(q => q.art !== 'fenster'),
      F = w.L.filter(q => q.art === 'fenster');
    for (const q of F) {
      assert.ok(q.t1 < t.t0 - 0.3 || q.t0 > t.t1 + 0.3, `a window at the door: ${q.t0} to ${q.t1}, door ${t.t0} to ${t.t1}`); // prettier-ignore
      assert.ok(q.t1 - q.t0 >= 0.7, `${q.t1 - q.t0} wide`);
    }
    for (const [a, b] of [
      [0, t.t0],
      [t.t1, w.l],
    ]) {
      if (b - a < 1.95) continue;
      neben++;
      const hier = F.filter(q => q.t0 > a && q.t1 < b).sort((p, q) => p.t0 - q.t0);
      if (!hier.length) leer++;
      // … and none of them far away from the next one
      for (const [p, q] of hier.slice(1).map((q, k) => [hier[k], q])) assert.ok(q.t0 - p.t1 < 3.2 && q.t0 - p.t1 > 0.6);
    }
  }
  assert.ok(neben > 100, String(neben));
  assert.equal(leer, 0, `${leer} of ${neben} are blank`);
});

test('the door that step 3 shows on the photo is the one of the 3D garden, and the hut is the same with it', () => {
  const r = v => Math.round(v * 100) / 100;
  let glas = 0;
  for (let i = 0; i < 150; i++) {
    const d = laube(i, { grundriss: kasten(7.3 * (i % 13), 9.1 * Math.floor(i / 13), 2.6 + (i % 23) * 0.33, 2.5 + (i % 7) * 0.45) }), // prettier-ignore
      A = waende(d),
      q = A.O.find(o => o.art !== 'fenster'),
      w = A.W[q.wand],
      [x, y] = [0, 1].map(k => r(w.a[k] + (w.d[k] * (q.t0 + q.t1)) / 2)),
      B = waende({ ...d, tueren: [{ x, y, art: q.art, geschaetzt: true }] }),
      zeig = E => E.O.map(o => [o.wand, o.art, o.licht, ...[o.t0, o.t1, o.z0, o.z1].map(v => Math.round(v * 20) / 20)].join(' ')).sort(); // prettier-ignore
    assert.equal(B.O.length, A.O.length, `${i}: ${zeig(A)} and with its door ${zeig(B)}`);
    A.O.forEach((o, k) => {
      const p = B.O[k];
      assert.ok(p.art === o.art && p.wand === o.wand && Math.abs(p.t0 - o.t0) + Math.abs(p.t1 - o.t1) + Math.abs(p.z1 - o.z1) < 0.04, `${i}: ${zeig(A)} and with its door ${zeig(B)}`); // prettier-ignore
    });
    assert.equal(B.haustuer, A.haustuer);
    glas += q.art === 'terrasse';
  }
  assert.ok(glas > 20, `${glas} of glass`);
});

test('its door opens where there is room, never against the hedge, and rather into the sun', () => {
  const G = [[-10, -15], [10, -15], [10, 15], [-10, 15]], // prettier-ignore
    hecken = [[[-9.6, -15], [-9.6, 15]], [[-10, 14.6], [10, 14.6]]].map((linie, i) => ({ id: 'h' + i, typ: 'hecke', linie, breite: 0.8, hoehe: 1.2 })), // prettier-ignore
    wohin = (P, mehr = {}) => {
      const d = laube(3, { grundriss: P }),
        { W, haustuer } = waende(d, {}, { grenze: G, bestand: [d, ...hecken], umgebung: { haeuser: [], wege: [], linien: [] }, ...mehr }); // prettier-ignore
      return W[haustuer].n.map(v => Math.round(v) || 0);
    };
  // along the hedge in the north: to the south. Along the one in the west: to the east, also where the long walls look north and south
  assert.deepEqual(wohin(kasten(-4, 9.5, 8, 4)), [0, -1]);
  assert.deepEqual(wohin(kasten(-8.8, -4, 3.6, 8)), [1, 0]);
  assert.deepEqual(wohin(kasten(-8.9, 9.8, 7, 4)), [0, -1]);
  // one in the south, its long wall against the border: not out over it
  assert.deepEqual(wohin(kasten(-4, -14.6, 8, 4)), [0, 1]);
  // a neighbour's, of whose garden nothing is known: into the sun, but not against the wall of the next hut
  const nah = { typ: 'haus', funktion: 'laube', grundriss: kasten(20, -3.9, 6, 3.4), traufe: 2.2, first: 3 };
  assert.deepEqual(wohin(kasten(20, 0, 6, 4)), [0, -1]);
  assert.notDeepEqual(wohin(kasten(20, 0, 6, 4), { umgebung: { haeuser: [nah], wege: [], linien: [] } }), [0, -1]);
});
