// The roof of a shed, a garage, a hut: what the photo and the measured heights show of it (src/grund/daten/kleinblick.js), and the one somebody has named (kleindach.js). Every building here is made up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KLEINBLICK } from '../../src/grund/daten/kleinblick.js';
import { KLEINDACH } from '../../src/grund/daten/kleindach.js';
import { HAEUSER } from '../../src/grund/daten/haeuser.js';
import { BAUDACH } from '../../src/grund/bau/bau_dach.js';
import { FUNDEREIN } from '../../src/grund/baeume/funde_rein.js';
import { FOTO } from './planer_daten_foto.mjs';

const { eck, haus, von, hoehen } = FOTO,
  nah = (a, b, d, was) => assert.ok(Math.abs(a - b) < d, `${was}: ${a}, not ${b}`),
  schuppen = (grundriss, o = {}) => ({ typ: 'haus', funktion: 'schuppen', grundriss, ...o }),
  gedreht = (P, grad) => P.map(([x, y]) => (([c, s]) => [x * c + y * s, y * c - x * s])([Math.cos((grad * Math.PI) / 180), Math.sin((grad * Math.PI) / 180)])); // prettier-ignore

test('what is small: a shed and a garage, no house, no box, no tower, nothing with a court', () => {
  assert.ok(KLEINDACH.klein(schuppen(eck(0, 0, 4, 3))) && KLEINDACH.klein(schuppen(eck(0, 0, 6, 6))));
  for (const h of [
    schuppen(eck(0, 0, 8, 5)),
    schuppen(eck(0, 0, 1.5, 1.5)),
    schuppen(eck(0, 0, 4, 4), { funktion: 'wasserturm' }),
    schuppen(eck(0, 0, 6, 6), { loecher: [eck(2, 2, 1, 1)] }),
    { typ: 'baum', x: 0, y: 0, krone: 4 },
  ])
    // prettier-ignore
    assert.ok(!KLEINDACH.klein(h), JSON.stringify(h));
});

test('the photo: a gable along a garage and across a shed is seen, with its ridge; a flat roof and a pent roof look the same, so nothing is said', () => {
  for (const [h, soll] of [
    [haus(-3, -2, 6, 4, 'sattel', 2.3, 4, { az: 90 }), { dach: 'sattel', az: 90 }],
    [haus(-3, -2.2, 6, 4.4, 'sattel', 2.3, 4.6, { az: 0 }), { dach: 'sattel', az: 0 }],
    [haus(-3, -2, 6, 4, 'flach', 2.6, 2.6), null],
  ])
    assert.deepEqual(KLEINBLICK.foto(von([h]))(h), soll, h.dach + ' ' + h.az);
  // half of it under a tree: the two halves are no two slopes
  const h = haus(-3, -2, 6, 4, 'flach', 2.6, 2.6),
    foto = von([h]),
    { width: b, data: D } = foto.data;
  for (let j = 0; j < b; j++) for (let i = 0; i < b; i++) if (Math.hypot((i + 0.5) * 0.2 - 60 - 3, 60 - (j + 0.5) * 0.2) < 3) D.set([52, 78, 40], 4 * (j * b + i)); // prettier-ignore
  assert.equal(KLEINBLICK.foto(foto)(h), null);
  assert.equal(KLEINBLICK.foto(null)(h), null, 'no photo');
  assert.equal(KLEINBLICK.foto(foto)(schuppen(eck(57, 57, 3, 3))), null, 'not in the photo');
});

test('heights in fine cells: flat, pent and gable are told for sure, with eaves, top and the side the rain runs to', () => {
  const eins = (h, o) => KLEINBLICK.hoehen(hoehen([h], { m: 0.25, ...o }))(h);
  for (const az of [0, 90, 180, 270]) {
    const h = haus(-3, -2.5, 6, 5, 'pult', 2.3, 3.5, { az }),
      M = eins(h);
    assert.equal(M && M.dach, 'pult', 'falls to ' + (az + 90));
    assert.ok(M.sicher);
    nah(M.az, az, 0.2, 'az');
    nah(M.traufe, 2.3, 0.3, 'eaves');
    nah(M.first, 3.5, 0.35, 'top');
    assert.equal(KLEINDACH.weg(M), (az + 90) % 360, 'the rain');
  }
  for (const az of [90, 0]) {
    const M = eins(haus(-3, -2.5, 6, 5, 'sattel', 2.3, 4.2, { az }));
    assert.deepEqual([M && M.dach, M && M.az, M && M.sicher], ['sattel', az, true], 'ridge ' + az);
  }
  const M = eins(haus(-3, -2.5, 6, 5, 'flach', 2.7, 2.7));
  assert.deepEqual([M.dach, M.sicher, 'az' in M], ['flach', true, false]);
  nah(M.first, 2.7, 0.35, 'as high as it is');
  // nothing stands there, nobody has measured there, or a tree over a corner
  assert.equal(KLEINBLICK.hoehen(hoehen([], { m: 0.25 }))(schuppen(eck(-3, -2, 6, 4))), null);
  assert.equal(KLEINBLICK.hoehen(null)(schuppen(eck(-3, -2, 6, 4))), null);
});

test('heights in cells of a metre only hint at it', () => {
  const h = haus(-3, -3, 6, 6, 'pult', 2.3, 4, { az: 180 }),
    M = KLEINBLICK.hoehen(hoehen([h], { m: 1 }))(h);
  assert.deepEqual([M && M.dach, M && M.sicher], ['pult', false]);
  nah(M.az, 180, 0.2, 'az');
  // … and the photo decides where it can
  const g = haus(-3, -2, 6, 4, 'sattel', 2.3, 4, { az: 90 }),
    rat = KLEINBLICK.rat(g, { sieht: KLEINBLICK.foto(von([g])), misst: () => M });
  assert.deepEqual(rat, { dach: 'sattel', az: 90, sicher: true });
  assert.equal(KLEINBLICK.rat(h, { sieht: () => null, misst: () => M }), M);
  assert.equal(KLEINBLICK.rat(h, {}), null);
  // fine heights are believed before it
  assert.equal(KLEINBLICK.rat(h, { sieht: () => ({ dach: 'sattel', az: 0 }), misst: () => ({ ...M, sicher: true }) }).dach, 'pult'); // prettier-ignore
});

test('a roof somebody names: the walls stay, the low side lies where he says', () => {
  const h = schuppen(eck(0, 0, 4, 3), { dach: 'flach', traufe: 2.6, first: 2.6, dachGeschaetzt: true, hoeheGeschaetzt: true }); // prettier-ignore
  assert.deepEqual(KLEINDACH.mit(h, 'flach'), { dach: 'flach', az: undefined, traufe: 2.6, first: 2.6 });
  for (const wohin of KLEINDACH.wege(h, 'pult')) {
    const q = { ...h, ...KLEINDACH.mit(h, 'pult', wohin) },
      [F] = HAEUSER.dachflaechen(q),
      w = (wohin * Math.PI) / 180,
      vorn = p => (p[0] - 2) * Math.sin(w) + (p[1] - 1.5) * Math.cos(w);
    assert.equal(KLEINDACH.weg(q), wohin);
    assert.equal(q.traufe, 2.3);
    nah(q.first - q.traufe, 0.18 * (wohin % 180 ? 4 : 3), 0.02, 'so much it climbs');
    for (const p of F) assert.equal(p[2], vorn(p) > 0 ? q.traufe : q.first, `falls to ${wohin}: ${p}`);
  }
  const s = { ...h, ...KLEINDACH.mit(h, 'sattel', 0) };
  assert.deepEqual([s.dach, s.az, s.traufe, s.first], ['sattel', 0, 2.3, 3.2]);
  assert.equal(HAEUSER.dachflaechen(s).length, 2);
  // … and back to a flat one it is as high as it was
  assert.deepEqual(KLEINDACH.mit(s, 'flach'), { dach: 'flach', az: undefined, traufe: 2.6, first: 2.6 });
  // what was measured stays measured, what nobody knows gets walls one can stand at
  assert.equal(KLEINDACH.mit({ ...h, traufe: 3, first: 3 }, 'pult', 0).traufe, 2.7);
  assert.equal(KLEINDACH.mit(schuppen(eck(0, 0, 4, 3)), 'sattel').traufe, 2.3);
  assert.equal(KLEINDACH.mit({ ...h, traufe: 9, first: 9 }, 'pult', 0).traufe, 4.5, 'no tower');
  // the same form once more: its direction stays
  assert.equal(KLEINDACH.weg({ ...h, ...KLEINDACH.mit({ ...h, ...KLEINDACH.mit(h, 'pult', 270) }, 'pult') }), 270);
});

test('the ways to choose from begin up the picture and go round to the right', () => {
  assert.deepEqual(KLEINDACH.wege(schuppen(eck(0, 0, 4, 3)), 'pult'), [0, 90, 180, 270]);
  assert.deepEqual(KLEINDACH.wege(schuppen(gedreht(eck(0, 0, 4, 3), 30)), 'pult'), [30, 120, 210, 300]);
  assert.deepEqual(KLEINDACH.wege(schuppen(gedreht(eck(0, 0, 4, 3), 60)), 'pult'), [330, 60, 150, 240]);
  assert.deepEqual(KLEINDACH.wege(schuppen(eck(0, 0, 4, 3)), 'sattel'), [90, 0], 'along it first');
  assert.deepEqual(KLEINDACH.wege(schuppen(eck(0, 0, 4, 3)), 'flach'), []);
});

test('the likeliest way: over its short side, and away from the house it leans against', () => {
  const S = schuppen(eck(0, 0, 4, 3));
  assert.equal(KLEINDACH.ueblich(S, 'pult'), 0);
  assert.equal(KLEINDACH.ueblich(S, 'sattel'), 90);
  for (const [P, soll] of [
    [eck(4, -4, 10, 9), 270],
    [eck(-10, -4, 10, 9), 90],
    [eck(-3, 3, 10, 9), 180],
    [eck(-3, -9, 10, 9), 0],
  ])
    // prettier-ignore
    assert.equal(KLEINDACH.ueblich(S, 'pult', [S, { typ: 'haus', grundriss: P }]), soll);
  // a house that stands apart, or a hut no larger than it: neither
  assert.equal(
    KLEINDACH.ueblich(S, 'pult', [{ typ: 'haus', grundriss: eck(8, -4, 10, 9) }, schuppen(eck(4, 0, 4, 3))]),
    0
  );
});

test('the small drawing: inside its frame, walls below the roof, an arrow where the rain runs', () => {
  const zahlen = t => t.d.match(/-?\d+(\.\d+)?/g).map(Number);
  for (const grad of [0, 20, 45, 71, 90])
    for (const form of ['flach', 'pult', 'sattel']) {
      const h = schuppen(gedreht(eck(0, 0, 5, 3), grad).map(p => [p[0] + 30, p[1] - 12]));
      for (const w of form === 'flach' ? [undefined] : KLEINDACH.wege(h, form)) {
        const B = KLEINDACH.bild(h, form, w, { b: 60, h: 50 }),
          arten = B.map(t => t.art);
        for (const t of B) zahlen(t).forEach((z, i) => assert.ok(z >= 1 && z <= (i % 2 ? 49 : 59), `${form} ${grad} ${w}: ${t.d}`)); // prettier-ignore
        for (const t of B) assert.ok(t.hell >= 0 && t.hell <= 1, t.art + ' ' + t.hell);
        assert.equal(arten.filter(a => a === 'dach').length, form === 'sattel' ? 2 : 1);
        assert.ok(arten.filter(a => a === 'wand').length >= 2 && arten.lastIndexOf('wand') < arten.indexOf('dach'));
        assert.equal(arten.filter(a => a === 'pfeil').length, form === 'pult' ? 2 : 0);
        assert.equal(arten.filter(a => a === 'first').length, form === 'sattel' ? 1 : 0);
        if (form !== 'pult') continue;
        const [x0, y0, x1, y1] = zahlen(B.find(t => t.art === 'pfeil')),
          r = (w * Math.PI) / 180;
        // (on the page a slope that falls away from us is short, but it points there all the same)
        assert.ok((x1 - x0) * Math.sin(r) - (y1 - y0) * Math.cos(r) > 0, `the arrow to ${w}`);
      }
    }
  const quer = schuppen(eck(0, 0, 4, 3));
  assert.equal(KLEINDACH.schau(quer, 'pult'), 90, 'a pent roof from its side');
  assert.equal(KLEINDACH.schau(quer, 'sattel'), 0, 'a gable from its end');
  assert.equal(KLEINDACH.schau(quer, 'flach'), null);
});

test('the 3D garden builds it just so, whatever the shape of the outline: low where the rain runs, the ridge where it was said', () => {
  // (each with a place well inside)
  const U = [[eck(0, 0, 4, 3), [2, 1.5]], [eck(0, 0, 5, 3), [2.5, 1.5], 33], [[[0, 0], [5, 0], [5, 3], [2, 3], [2, 4.5], [0, 4.5]], [3, 1.5], 12]]; // prettier-ignore
  for (const [Q, ort, grad = 0] of U) {
    const P = gedreht(Q, grad),
      [m] = gedreht([ort], grad);
    for (const form of ['flach', 'pult', 'sattel'])
      for (const w of form === 'flach' ? [undefined] : KLEINDACH.wege(schuppen(P), form)) {
        const h = {
            ...schuppen(P, { dach: 'flach', traufe: 2.6, first: 2.6 }),
            ...KLEINDACH.mit(schuppen(P), form, w),
          },
          D = BAUDACH.neu(h, {}),
          r = ((w || 0) * Math.PI) / 180,
          bei = (u, v) => D.hoehe(m[0] + u * Math.sin(r) + v * Math.cos(r), m[1] + u * Math.cos(r) - v * Math.sin(r)),
          was = `${P.length} corners, ${form} ${w}`;
        if (form === 'flach') nah(bei(0.6, 0.6), bei(-0.6, -0.6), 0.02, was);
        else if (form === 'pult') {
          assert.ok(bei(0.8, 0) < bei(-0.8, 0) - 0.2, was + ': it falls');
          nah(bei(0, 0.6), bei(0, -0.6), 0.03, was + ', level across');
        } else {
          nah(bei(0.5, 0), bei(-0.5, 0), 0.25, was + ', level along the ridge');
          assert.equal(D.flaechen.length >= 2, true, was);
        }
      }
  }
});

test('on the list: the answer is a step that can be taken back, a turned roof goes along with its walls, nobody is asked twice', () => {
  const Z = FUNDEREIN.neu({ v: 1, id: 'p', ort: { lat: 50, lon: 10 }, grenze: eck(-15, -15, 30, 30), bestand: [schuppen(eck(0, 0, 4, 3), { id: 'haus1', quelle: 'basemap', dach: 'pult', traufe: 2.3, first: 2.7, dachGeschaetzt: true, hoeheGeschaetzt: true })] }), // prettier-ignore
    h = () => Z.ding('haus1');
  Z.aendere('haus1', KLEINDACH.mit(h(), 'pult', 270));
  assert.deepEqual([h().dach, KLEINDACH.weg(h()), h().geaendert, h().dachGeschaetzt], ['pult', 270, true, undefined]);
  Z.aendere('haus1', KLEINDACH.mit(h(), 'flach'));
  assert.deepEqual([h().dach, 'az' in h(), h().traufe === h().first], ['flach', false, true]);
  (Z.zurueck(), Z.zurueck());
  assert.deepEqual([h().az, h().geaendert, h().dachGeschaetzt], [undefined, undefined, true]);
  Z.gefragtNach('haus1');
  assert.ok(
    h().dachGefragt && !h().geaendert && h().dachGeschaetzt && h().quelle === 'basemap',
    'the offices may still tell it'
  );
  assert.ok(Z.paket().bestand[0].dachGefragt, 'kept');
  // drawn by hand: until somebody has turned it the ridge runs along the longer side …
  let d = { ...FUNDEREIN.gebaeude('schuppen', 0, 0, 4, 3, 0), quelle: 'hand' };
  assert.equal(d.az, 90);
  assert.equal(FUNDEREIN.mitMassen(d, 3, 5).az, 0);
  // … then it goes along with the walls
  d = { ...d, ...KLEINDACH.mit(d, 'pult', 0) };
  assert.equal(KLEINDACH.weg(d), 0);
  for (const [g, soll] of [[30, 330], [-30, 30], [180, 180]]) nah(KLEINDACH.weg(FUNDEREIN.gedreht(d, g)) % 360, soll, 0.3, 'turned by ' + g); // prettier-ignore
  assert.equal(KLEINDACH.weg(FUNDEREIN.mitMassen(d, 3, 5)), 0, 'another size');
});
