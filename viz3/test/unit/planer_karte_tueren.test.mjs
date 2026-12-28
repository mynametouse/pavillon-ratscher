// the doors of a house in step 3: where on a wall one can stand, and what becomes of them (viz3/src/grund/karte/tueren_rein.js, baeume/funde_rein.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { FUNDEREIN as F } from '../../src/grund/baeume/funde_rein.js';
import { TUERENREIN as T } from '../../src/grund/karte/tueren_rein.js';
import { BAUHAUS } from '../../src/grund/bau/bau_haus.js';
import { FRISCH } from '../../src/grund/daten/frisch.js';
import { RECHTECK } from './planer_karte_bfg.mjs';
// 10 × 8 m, and one like an L with a bay of 1.2 m at its south side
const HAUS = { typ: 'haus', id: 'h1', grundriss: RECHTECK(-5, -4, 5, 4), dach: 'sattel', traufe: 4, first: 8 },
  WINKEL = { ...HAUS, grundriss: [[0, 0], [4, 0], [4, -1], [5.2, -1], [5.2, 0], [9, 0], [9, 5], [4, 5], [4, 9], [0, 9]] }; // prettier-ignore
const nah = (a, b, e = 0.011) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
const ort = (s, x, y) => (nah(s.x, x), nah(s.y, y));

test('a door stands on the wall nearest to the pointer, inside or outside, and looks away from the house', () => {
  const W = T.waende(HAUS);
  assert.equal(W.length, 4);
  for (const [p, x, y, n] of [
    [[1, -6], 1, -4, [0, -1]],
    [[1, -3], 1, -4, [0, -1]],
    [[7, 0.5], 5, 0.5, [1, 0]],
    [[-4.2, 1], -5, 1, [-1, 0]],
    [[0.3, 4.4], 0.3, 4, [0, 1]],
  ]) {
    const s = T.stelle(W, p, 1);
    ort(s, x, y);
    assert.deepEqual(
      s.n.map(v => Math.round(v) + 0),
      n
    );
  }
});

test('… however the outline runs round, with a point too many in a wall or with the first one twice', () => {
  const P = HAUS.grundriss,
    G = [
      [...P].reverse(),
      [P[0], [0, -4], ...P.slice(1)],
      [...P, P[0]],
      P.map(q => [...q, 3]), // (measured outlines bring a height)
    ];
  for (const grundriss of G) {
    const W = T.waende({ grundriss });
    assert.equal(W.length, 4);
    const s = T.stelle(W, [1, -6], 1);
    ort(s, 1, -4);
    assert.deepEqual(s.n.map(v => Math.round(v) + 0), [0, -1]); // prettier-ignore
  }
});

test('round the corner it goes on along the next wall; it never stands half round it', () => {
  const W = T.waende(HAUS),
    b = 1.8;
  let vorher = null;
  // a hand that draws a circle round the house
  for (let g = 0; g < 360; g += 3) {
    const a = (g * Math.PI) / 180,
      s = T.stelle(W, [7 * Math.cos(a), 6 * Math.sin(a)], b),
      w = W[s.wand];
    assert.ok(s.t - b / 2 >= 0.2 && s.t + b / 2 <= w.l - 0.2, `${g}°: ${s.t} of ${w.l}`);
    if (vorher) assert.ok(Math.hypot(s.x - vorher.x, s.y - vorher.y) < 2.1, `${g}°: a leap`);
    vorher = s;
  }
});

test('a wall too short for it, or one a neighbour stands against, is left out', () => {
  const W = T.waende(WINKEL);
  // in front of the bay: a narrow door goes in, a wide one beside it
  ort(T.stelle(W, [4.6, -2], 0.6), 4.6, -1);
  const s = T.stelle(W, [4.6, -2], 1.6);
  assert.equal(s.n[1], -1);
  nah(s.y, 0);
  // party walls: the numbers BAUHAUS.angebaut gives
  const Z = T.waende(HAUS, [0]);
  assert.ok(T.stelle(Z, [1, -6], 1).y > -4);
  // nowhere any room
  assert.equal(T.stelle(T.waende(HAUS, [0, 1, 2, 3]), [0, 0], 1), null);
  assert.equal(T.stelle(T.waende({ grundriss: RECHTECK(0, 0, 0.9, 0.9) }), [0, 0], 1), null);
});

test('a shed that is moved, turned or pulled larger takes its doors along', () => {
  const d = { ...F.gebaeude('schuppen', 0, 0, 4, 3, 0), quelle: 'hand', id: 'h2', tueren: [{ x: -1, y: -1.5, art: 'neben' }] };
  assert.deepEqual(F.verschoben(d, 2, 1).tueren, [{ x: 1, y: -0.5, art: 'neben' }]);
  assert.deepEqual(d.tueren, [{ x: -1, y: -1.5, art: 'neben' }]);
  const g = F.gedreht(d, 90).tueren[0];
  ort(g, 1.5, -1);
  assert.equal(g.art, 'neben');
  // (the corner opposite stays: 4 × 3 becomes 8 × 3, a quarter along the wall stays a quarter)
  const e = F.mitEcke(d, 1, [6, -1.5]);
  assert.deepEqual(e.grundriss[1], [6, -1.5]);
  ort(e.tueren[0], 0, -1.5);
  assert.ok(!('tueren' in F.verschoben(HAUS, 1, 1)) && !('tueren' in F.gedreht(F.gebaeude('schuppen', 0, 0), 10)));
});

// ---------------- in the list of step 3 ----------------
const paket = (bestand, mehr = {}) => ({ v: 1, id: 'g1', ort: { lat: 50.98, lon: 11.33, bundesland: 'TH' }, grenze: RECHTECK(-15, -20, 15, 12), bestand, umgebung: { radius: 60, haeuser: [], wege: [] }, ...mehr }); // prettier-ignore

test('doors set by hand are kept with the house, a step at a time; the rest of the house stays what it was', () => {
  const haus = { ...HAUS, funktion: 'wohnhaus', quelle: 'basemap' },
    Z = F.neu(paket([haus]));
  Z.tueren('h1', [{ x: 1.004, y: -4, art: 'terrasse' }]);
  assert.deepEqual(Z.paket().bestand[0], { ...haus, tueren: [{ x: 1, y: -4, art: 'terrasse' }] });
  Z.tueren('h1', [{ x: 1, y: -4, art: 'terrasse' }, { x: 5, y: 0, art: 'haustuer' }]); // prettier-ignore
  assert.equal(Z.ding('h1').tueren.length, 2);
  Z.zurueck();
  assert.equal(Z.ding('h1').tueren.length, 1);
  Z.zurueck();
  assert.deepEqual(Z.ding('h1'), haus);
  Z.vor();
  Z.tueren('h1', []);
  assert.ok(!('tueren' in Z.ding('h1')), 'none set: the 3D house guesses again');
  // (a tree has none, and nobody trips over a thing that is gone)
  const B = F.neu(paket([haus, { typ: 'baum', id: 'b1', x: 9, y: 9, krone: 4 }]));
  B.tueren('b1', [{ x: 0, y: 0, art: 'neben' }]);
  B.tueren('weg', [{ x: 0, y: 0, art: 'neben' }]);
  assert.ok(!B.kann.zurueck);
});

// ---------------- the 3D house and the signs together ----------------
// a building alone on its property, the street in the north, the ground rising by `hang` metres a metre towards it
const umfeld = (d, hang = 0) => ({
  hoehe: (x, y) => hang * y,
  land: 'TH',
  fein: false,
  paket: paket([d], { umgebung: { radius: 60, haeuser: [], wege: [{ art: 'strasse', linie: [[-60, 20], [60, 20]], breite: 6 }] } }), // prettier-ignore
});
// invented buildings of every kind and size, turned, on slopes, some of them with a neighbour against a wall
function haeuser(n, saat) {
  let s = saat;
  const r = () => ((s = (s * 1103515245 + 12345) % 2147483648), s / 2147483648),
    u = (a, b) => a + (b - a) * r(),
    ART = ['wohnhaus', 'wohnhaus', 'wohnhaus', 'mehrfamilienhaus', 'garage', 'schuppen', 'scheune', 'gewerbe', 'kirche', 'schule']; // prettier-ignore
  return Array.from({ length: n }, (_, i) => {
    const funktion = ART[i % ART.length],
      klein = /garage|schuppen/.test(funktion),
      [b, t] = klein ? [u(2.4, 4), u(2.9, 9)] : [u(8, i % 20 === 3 ? 34 : 16), u(6.5, 12)],
      g = u(0, 6.28),
      dreh = ([x, y]) => [x * Math.cos(g) - y * Math.sin(g), x * Math.sin(g) + y * Math.cos(g)].map(v => Math.round(v * 100) / 100), // prettier-ignore
      dach = ['sattel', 'walm', 'flach', 'pult'][Math.floor(r() * 4)],
      traufe = klein ? u(2.1, 2.7) : u(2.7, 7),
      grundriss = (!klein && r() < 0.3 ? [[-b / 2, -t / 2], [b / 6, -t / 2], [b / 6, 0], [b / 2, 0], [b / 2, t / 2], [-b / 2, t / 2]] : RECHTECK(-b / 2, -t / 2, b / 2, t / 2)).map(dreh), // prettier-ignore
      d = { typ: 'haus', id: 'h1', quelle: 'basemap', grundriss, funktion, dach, az: (((g * -180) / Math.PI + 90) % 360 + 360) % 360, traufe, first: dach === 'flach' ? traufe : traufe + t * 0.35 }, // prettier-ignore
      H = umfeld(d, r() < 0.4 ? 0 : u(-0.25, 0.25));
    if (r() < 0.3) H.paket.umgebung.haeuser.push({ grundriss: RECHTECK(-b / 2 - 9, -t / 2, -b / 2, t / 2).map(dreh), traufe, first: traufe + 3 }); // prettier-ignore
    return { d, H, wo: `${funktion} ${i}, ${b.toFixed(1)} × ${t.toFixed(1)} m` };
  });
}
const sieh = ({ d, H }, tueren) => {
  const q = { ...d, ...(tueren ? { tueren } : {}) },
    W = T.waende(q, BAUHAUS.angebaut(q, H)),
    B = BAUHAUS.netz(q, H).daten.tueren;
  return { q, W, B, L: T.zeichen(q, W, B, H.hoehe) };
};

test('„Stimmt“ on any guess changes nothing about the house, but that it is no guess any more', () => {
  let n = 0;
  for (const h of haeuser(120, 7)) {
    const { L, B } = sieh(h);
    L.forEach((s, i) => {
      const neu = sieh(h, T.dort(h.d, L, i));
      n += 1;
      assert.equal(neu.B.length, B.length, `${h.wo}, ${s.art}: as many doors as before`);
      for (const b of B) {
        const da = neu.B.find(q => q.art === b.art && Math.hypot(q.x - b.x, q.y - b.y, q.z - b.z) < 0.03);
        assert.ok(da, `${h.wo}, ${s.art} confirmed: ${b.art} stands where it stood`);
        // (the gates of a pair of garages are 10 cm narrower than a single one)
        assert.ok(Math.abs(da.breite - b.breite) < (b.art === 'tor' ? 0.11 : 0.01), `${h.wo}, ${b.art}: ${b.breite} → ${da.breite} m wide`); // prettier-ignore
      }
      const t = neu.L.filter(q => q.nr >= 0);
      assert.ok(t.length && t.every(q => q.art === s.art), `${h.wo}: ${s.art} is set now`);
      assert.deepEqual(neu.L.map(q => q.art).sort(), L.map(q => q.art).sort());
    });
  }
  assert.ok(n > 150, `${n} doors looked at`);
});

test('a door pulled round the house stands in 3D where its sign is, close to the hand, and no other door is lost', () => {
  let n = 0,
    nein = 0,
    weit = 0;
  for (const h of haeuser(80, 11)) {
    const { L, W } = sieh(h),
      baue = d => BAUHAUS.netz(d, h.H).daten.tueren;
    L.forEach((s, i) => {
      for (let g = 20; g < 360; g += 80) {
        const p = T.stelle(W, [20 * Math.sin(g), 20 * Math.cos(g)], 0.9);
        if (!p) continue;
        const v = T.versuch(h.d, W, L, i, p, baue, h.H.hoehe);
        n += 1;
        if (!v) {
          nein += 1;
          continue;
        }
        if (Math.hypot(v.s.x - p.x, v.s.y - p.y) > 1.7) weit += 1;
        // kept in the packet and built again: the very same place, on a wall that is free
        const { L: M } = sieh(h, v.tueren),
          da = M.filter(q => q.nr === v.tueren.length - 1);
        assert.deepEqual(da.map(q => q.art), [s.art], h.wo); // prettier-ignore
        nah(da[0].x, v.s.x, 0.016);
        nah(da[0].y, v.s.y, 0.016);
        assert.ok(T.stelle(W, [v.s.x, v.s.y], 0).fern < 0.05, `${h.wo}: not in a party wall`);
        for (const a of new Set(L.map(q => q.art))) assert.ok(M.filter(q => q.art === a).length >= L.filter(q => q.art === a).length, `${h.wo}: ${a} lost`); // prettier-ignore
      }
    });
  }
  assert.ok(n > 400 && nein < n * 0.1 && weit < n * 0.05, `${nein} of ${n} refused, ${weit} on another wall`);
});

// ---------------- the signs on the photo, and what a hand does with them ----------------
// what the 3D house says about its doors (BAUHAUS.netz(…).daten.tueren)
const gebaut = (...L) => L.map(([art, x, y, az, breite = 1.04, z = 0.2]) => ({ art, x, y, az, breite, z }));
const zeichen = (d, B) => T.zeichen(d, T.waende(d), B);
const kurz = L => L.map(s => [s.art, s.x, s.y, s.nr]);

test('a sign for each door of the ground floor: what somebody has set, and what is only guessed', () => {
  const B = gebaut(['tuer', 5, 1, 90], ['terrasse', 0, -4, 180, 2.3], ['terrasse', 3, -4, 180, 1.8, 3.1], ['tor', -5, 0, 270, 2.5]), // prettier-ignore
    L = zeichen(HAUS, B);
  // (the balcony upstairs is nobody's way into the garden)
  assert.deepEqual(kurz(L), [['haustuer', 5, 1, -1], ['terrasse', 0, -4, -1], ['tor', -5, 0, -1]]); // prettier-ignore
  assert.deepEqual(L[1].n.map(v => Math.round(v) + 0), [0, -1]); // prettier-ignore
  assert.equal(L[1].breite, 2.3);
  // one is set: the list says which, also if the 3D house has moved it a little
  const d = { ...HAUS, tueren: [{ x: 0, y: 4, art: 'neben', weg: true }, { x: -5, y: 1.1, art: 'terrasse' }] }; // prettier-ignore
  assert.deepEqual(kurz(zeichen(d, gebaut(['tuer', 5, 1, 90], ['terrasse', -5, 1.3, 270]))), [['haustuer', 5, 1, -1], ['terrasse', -5, 1.3, 1]]); // prettier-ignore
  // two of a kind: each its own
  const z = { ...HAUS, tueren: [{ x: 3, y: -4, art: 'terrasse' }, { x: -3, y: -4, art: 'terrasse' }] }; // prettier-ignore
  assert.deepEqual(kurz(zeichen(z, gebaut(['terrasse', -3, -4, 180], ['terrasse', 3, -4, 180]))), [['terrasse', -3, -4, 1], ['terrasse', 3, -4, 0]]); // prettier-ignore
  assert.deepEqual(zeichen(HAUS, []), []);
});

test('a side door and the front door are built alike: the packet says which is which, and who is set where', () => {
  const d = { ...HAUS, tueren: [{ x: -5, y: 1, art: 'neben' }] };
  assert.deepEqual(kurz(zeichen(d, gebaut(['tuer', 5, 1, 90], ['tuer', -5, 1, 270]))), [['haustuer', 5, 1, -1], ['neben', -5, 1, 0]]); // prettier-ignore
  // one that the 3D house could not build where it was set, and guesses elsewhere: that is a guess
  assert.deepEqual(kurz(zeichen({ ...HAUS, tueren: [{ x: 5, y: 3, art: 'terrasse' }] }, gebaut(['terrasse', 0, -4, 180]))), [['terrasse', 0, -4, -1]]); // prettier-ignore
});

test('on a slope the 3D house names the foot of the steps: the sign stands at the door all the same', () => {
  const [s] = zeichen(HAUS, [{ ...gebaut(['terrasse', 4.4, -4, 180, 1.35, 1.6])[0], an: [1, -4] }]);
  ort(s, 1, -4);
  assert.deepEqual(s.n.map(v => Math.round(v) + 0), [0, -1]); // prettier-ignore
});

test('pulled somewhere, a guess becomes a door somebody has set; the others of its kind stay where they are', () => {
  const L = zeichen(HAUS, gebaut(['tuer', 5, 1, 90], ['terrasse', 0, -4, 180]));
  assert.deepEqual(T.dort(HAUS, L, 1, { x: 3, y: -4 }), [{ x: 3, y: -4, art: 'terrasse' }]);
  // set already: moved
  const d = { ...HAUS, tueren: [{ x: 5, y: 1, art: 'haustuer' }, { x: 3, y: -4, art: 'terrasse' }] }, // prettier-ignore
    M = zeichen(d, gebaut(['tuer', 5, 1, 90], ['terrasse', 3, -4, 180]));
  assert.deepEqual(T.dort(d, M, 1, { x: -5, y: 0 }), [{ x: 5, y: 1, art: 'haustuer' }, { x: -5, y: 0, art: 'terrasse' }]); // prettier-ignore
  // a long house with two front doors guessed: a kind that is named is not guessed any more, so the second is named, too
  const Z = zeichen(HAUS, gebaut(['tuer', -3, 4, 0], ['tuer', 3, 4, 0]));
  assert.deepEqual(T.dort(HAUS, Z, 0, { x: -5, y: 2 }), [{ x: 3, y: 4, art: 'haustuer' }, { x: -5, y: 2, art: 'haustuer' }]); // prettier-ignore
  // „Stimmt“: it stays where it is, and is no guess any more
  assert.deepEqual(T.dort(HAUS, L, 1), [{ x: 0, y: -4, art: 'terrasse' }]);
  // another kind of door, the same place
  assert.deepEqual(T.dort(d, M, 1, { art: 'neben' }), [{ x: 5, y: 1, art: 'haustuer' }, { x: 3, y: -4, art: 'neben' }]); // prettier-ignore
});

test('a new door takes the place of the guess of its kind, and of „there is none“; a house has one front door', () => {
  const L = zeichen(HAUS, gebaut(['tuer', 5, 1, 90], ['terrasse', 0, -4, 180]));
  assert.deepEqual(T.dort(HAUS, L, -1, { x: 3, y: -4, art: 'terrasse' }), [{ x: 3, y: -4, art: 'terrasse' }]);
  const d = { ...HAUS, tueren: [{ x: 0, y: -4, art: 'terrasse', weg: true }, { x: 5, y: 1, art: 'haustuer' }] }, // prettier-ignore
    M = zeichen(d, gebaut(['tuer', 5, 1, 90]));
  assert.deepEqual(T.dort(d, M, -1, { x: 3, y: -4, art: 'terrasse' }), [{ x: 5, y: 1, art: 'haustuer' }, { x: 3, y: -4, art: 'terrasse' }]); // prettier-ignore
  assert.deepEqual(T.dort(d, M, -1, { x: 0, y: 4, art: 'haustuer' }), [d.tueren[0], { x: 0, y: 4, art: 'haustuer' }]);
  // a second way into the garden and a second side door are fine, and so is a second entrance of a block of flats
  const zwei = { ...HAUS, tueren: [{ x: 3, y: -4, art: 'terrasse' }] };
  assert.equal(T.dort(zwei, zeichen(zwei, gebaut(['terrasse', 3, -4, 180])), -1, { x: -3, y: -4, art: 'terrasse' }).length, 2); // prettier-ignore
  const block = { ...d, funktion: 'mehrfamilienhaus' };
  assert.equal(T.dort(block, M, -1, { x: 0, y: 4, art: 'haustuer' }).filter(t => t.art === 'haustuer').length, 2);
});

test('a door taken away is gone: a guess does not come back, and none is guessed instead of one that was set', () => {
  const L = zeichen(HAUS, gebaut(['tuer', 5, 1, 90], ['terrasse', 0, -4, 180]));
  assert.deepEqual(T.ohne(HAUS, L, 1), [{ x: 0, y: -4, art: 'terrasse', weg: true }]);
  const d = { ...HAUS, tueren: [{ x: 5, y: 1, art: 'haustuer' }, { x: 3, y: -4, art: 'terrasse' }] }, // prettier-ignore
    M = zeichen(d, gebaut(['tuer', 5, 1, 90], ['terrasse', 3, -4, 180]));
  assert.deepEqual(T.ohne(d, M, 0), [{ x: 3, y: -4, art: 'terrasse' }, { x: 5, y: 1, art: 'haustuer', weg: true }]); // prettier-ignore
  // one of two: the other is left, and says enough
  const z = { ...HAUS, tueren: [{ x: 3, y: -4, art: 'terrasse' }, { x: -3, y: -4, art: 'terrasse' }] }; // prettier-ignore
  assert.deepEqual(T.ohne(z, zeichen(z, gebaut(['terrasse', 3, -4, 180], ['terrasse', -3, -4, 180])), 0), [z.tueren[1]]); // prettier-ignore
  const Z = zeichen(HAUS, gebaut(['tuer', -3, 4, 0], ['tuer', 3, 4, 0]));
  assert.deepEqual(T.ohne(HAUS, Z, 0), [{ x: 3, y: 4, art: 'haustuer' }]);
});

test('the true roof laid over the house when the garden opens leaves its doors; where it comes in two parts, each belongs to the one it is at', () => {
  const tueren = [{ x: 6, y: -4, art: 'terrasse' }, { x: -3, y: 4, art: 'haustuer', weg: true }], // prettier-ignore
    h = { ...HAUS, grundriss: RECHTECK(-10, -4, 10, 4), quelle: 'basemap', tueren },
    p = { v: 1, id: 'p', name: 'P', grenze: RECHTECK(-20, -20, 20, 20), bestand: [h], umgebung: { radius: 120, haeuser: [] } }, // prettier-ignore
    amt = (x0, x1) => ({ ...HAUS, id: undefined, grundriss: RECHTECK(x0, -4.2, x1, 4.2), quelle: 'lod2' }),
    lege = (...H) => FRISCH.lege(p, H).bestand;
  const [ganz, ...mehr] = lege(amt(-10.2, 10.2));
  assert.equal(mehr.length, 0);
  assert.equal(ganz.quelle, 'lod2');
  assert.deepEqual(ganz.tueren, tueren);
  const L = lege(amt(-10, 1), amt(1, 10));
  assert.deepEqual(L.map(d => [d.id, d.tueren.map(t => [t.art, !!t.weg])]), [['h1', [['terrasse', true], ['haustuer', true]]], ['h1-2', [['terrasse', false], ['haustuer', true]]]]); // prettier-ignore
  const gebaut = L.map(d => BAUHAUS.netz(d, { hoehe: () => 0, paket: { ...p, bestand: L }, fein: false }).daten.tueren);
  assert.deepEqual(gebaut.map(T => T.map(t => t.art)), [[], ['terrasse']]); // prettier-ignore
  // (nobody has said anything about its doors: each part has its own, as ever)
  const { tueren: _, ...ohne } = h;
  assert.ok(FRISCH.lege({ ...p, bestand: [ohne] }, [amt(-10, 1), amt(1, 10)]).bestand.every(d => !('tueren' in d)));
});

test('what the photo showed is what the garden has: the guesses go along as such, and are guessed anew when somebody comes back', () => {
  const L = zeichen(HAUS, gebaut(['tuer', 5, 1, 90], ['terrasse', 0, -4, 180]));
  assert.deepEqual(T.gemerkt(HAUS, L), [{ x: 5, y: 1, art: 'haustuer', geschaetzt: true }, { x: 0, y: -4, art: 'terrasse', geschaetzt: true }]); // prettier-ignore
  // what was set or taken away stays as it is
  const d = { ...HAUS, tueren: [{ x: 3, y: -4, art: 'terrasse' }, { x: 1, y: 4, art: 'neben', weg: true }] }, // prettier-ignore
    M = zeichen(d, gebaut(['tuer', 5, 1, 90], ['terrasse', 3, -4, 180])),
    alle = T.gemerkt(d, M);
  assert.deepEqual(alle, [...d.tueren, { x: 5, y: 1, art: 'haustuer', geschaetzt: true }]);
  assert.deepEqual(T.gemerkt(HAUS, []), []);
  // (a packet holds no more than twenty: grund_schema.js)
  const viele = zeichen(HAUS, gebaut(...Array.from({ length: 30 }, (_, i) => ['terrasse', -4.4 + i * 0.3, -4, 180])));
  assert.equal(T.gemerkt(HAUS, viele).length, 20);
  // back in step 3
  const p = q => ({ v: 1, id: 'p', name: 'P', grenze: RECHTECK(-20, -20, 20, 20), bestand: [q] });
  assert.deepEqual(F.neu(p({ ...d, tueren: alle })).ding('h1').tueren, d.tueren);
  const nur = F.neu(p({ ...HAUS, tueren: T.gemerkt(HAUS, L) }));
  assert.ok(!('tueren' in nur.ding('h1')) && !('tueren' in nur.paket().bestand[0]));
});

test('a guess that goes along stands where it stood, whatever roof the house gets in the garden', () => {
  const p = { v: 1, id: 'p', name: 'P', grenze: RECHTECK(-20, -20, 20, 20), umgebung: { radius: 120, haeuser: [] } },
    baue = d => BAUHAUS.netz(d, { hoehe: () => 0, paket: { ...p, bestand: [d] }, fein: false }).daten.tueren,
    wo = (L, art) => L.filter(t => t.art === art).map(t => t.an || [t.x, t.y]);
  let gesprungen = 0;
  for (let i = 0; i < 40; i++) {
    const b = 7 + (i % 7),
      k = -b / 2 + b * (0.3 + (i % 5) / 12),
      h = { ...HAUS, grundriss: RECHTECK(-b / 2, -4, b / 2, 4), traufe: 3.1, first: 7, quelle: 'basemap' },
      // the official one is higher, and its wall towards the garden steps back somewhere
      amt = { ...h, id: undefined, grundriss: [[-b / 2, -4], [k, -4], [k, -3.6], [b / 2, -3.6], [b / 2, 4], [-b / 2, 4]], traufe: 5.6 + (i % 4), first: 9 + (i % 4), quelle: 'lod2' }, // prettier-ignore
      L = T.zeichen(h, T.waende(h), baue(h)),
      im = q => baue(FRISCH.lege({ ...p, bestand: [q] }, [amt]).bestand[0]),
      da = im({ ...h, tueren: T.gemerkt(h, L) });
    for (const art of ['tuer', 'terrasse']) {
      const [a] = wo(baue(h), art),
        [n, ...mehr] = wo(da, art),
        [z] = wo(im(h), art);
      assert.ok(a && n && !mehr.length, `${i} ${art}`);
      // (a door does not stand across the step: it makes way)
      assert.ok(Math.hypot(n[0] - a[0], n[1] - a[1]) < 1.5, `${i} ${art} ${a} ${n}`);
      if (!z || Math.hypot(z[0] - a[0], z[1] - a[1]) > 1.5) gesprungen++;
    }
  }
  assert.ok(gesprungen > 3, `only ${gesprungen} would have moved: this test shows nothing`);
});
