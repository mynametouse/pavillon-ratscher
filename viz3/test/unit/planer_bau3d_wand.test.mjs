// bau3d: walls, windows, doors and looks (src/grund/bau/bau_wand*.js, bau_look.js) – the geometry without three
//   node --no-warnings --test viz3/test/unit/planer_bau3d_wand.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BAUNETZ } from '../../src/grund/bau/bau_netz.js';
import { BAULOOK } from '../../src/grund/bau/bau_look.js';
import { BAUWAND } from '../../src/grund/bau/bau_wand.js';
import { BAUHAUS } from '../../src/grund/bau/bau_haus.js';
import { GRUND } from '../../src/grund/grund_schema.js';

const rechteck = (b, t, x = 0, y = 0) => [[x, y], [x + b, y], [x + b, y + t], [x, y + t]]; // prettier-ignore
// a gable roof over a rectangle, ridge along x: the upper edge of its four walls
const sattel = (P, traufe, first) => i => {
  const a = P[i],
    b = P[(i + 1) % P.length],
    l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return Math.abs(a[0] - b[0]) < 1e-9 ? [[0, traufe], [l / 2, first], [l, traufe]] : [[0, traufe], [l, traufe]]; // prettier-ignore
};
function haus(d, o = {}) {
  const P = d.grundriss,
    look = BAULOOK.von(d, { land: o.land || 'TH' }),
    N = BAUNETZ.neu(),
    E = BAUWAND.baue(N, { P, boden: () => 0, z0: 0, oben: sattel(P, d.traufe, d.first), traufe: d.traufe, first: d.first, look, fein: true, ...o }); // prettier-ignore
  return { N, E, look, P };
}
const HAEUSER = [];
for (const land of ['BY', 'NI', 'TH'])
  for (const [b, t, traufe, first, funktion] of [
    [11, 9, 4.4, 8.6, 'Wohnhaus'],
    [9, 8.5, 3.0, 7.4, 'Wohnhaus'],
    [10, 9, 5.9, 9.6, 'Wohnhaus'],
    [18, 12, 8.9, 12.4, 'Mehrfamilienhaus'],
    [5.8, 3.2, 2.4, 3.3, 'Garage'],
    [4, 3, 2.2, 2.9, 'Schuppen'],
    [14, 10, 4.6, 9, 'Scheune'],
    [24, 14, 5.5, 6.5, 'Gebäude für Wirtschaft oder Gewerbe'],
    [18, 10, 7.5, 13, 'Kirche'],
  ])
    HAEUSER.push({ land, d: { typ: 'haus', grundriss: rechteck(b, t, b * 3 + traufe, t), traufe, first, dach: 'sattel', az: 90, funktion } }); // prettier-ignore

test('openings lie inside their wall and never touch each other', () => {
  for (const { land, d } of HAEUSER) {
    const { E } = haus(d, { land });
    assert.ok(E.O.length > 0, d.funktion + ' has openings');
    for (const w of E.W) {
      for (const q of w.L) {
        assert.ok(q.t0 > 0.05 && q.t1 < w.l - 0.05 && q.z0 < q.z1, `${d.funktion}: ${q.art} inside wall ${w.i}`);
        for (const t of [q.t0, (q.t0 + q.t1) / 2, q.t1]) assert.ok(w.oben(t) > q.z1 + 0.05, `${d.funktion}: ${q.art} under the edge`); // prettier-ignore
      }
      for (const a of w.L)
        for (const b of w.L)
          if (a !== b)
            assert.ok(
              a.t1 < b.t0 - 0.05 || b.t1 < a.t0 - 0.05 || a.z1 < b.z0 - 0.05 || b.z1 < a.z0 - 0.05,
              `${d.funktion}: ${a.art} and ${b.art} apart`
            );
    }
  }
});

test('a dwelling has one front door, more windows than doors, and the same raster on every storey', () => {
  const { E } = haus(HAEUSER[2].d, { land: 'BY' });
  assert.equal(E.O.filter(q => q.art === 'tuer').length, 1);
  assert.ok(E.O.filter(q => q.art === 'fenster').length >= 8);
  for (const w of E.W) {
    const mitten = q => (q.t0 + q.t1) / 2,
      eg = w.L.filter(q => q.z0 < 2.5).map(mitten),
      og = w.L.filter(q => q.art === 'fenster' && q.z0 > 3 && q.z1 < 5.9).map(mitten);
    for (const m of og) if (eg.length === og.length) assert.ok(eg.some(e => Math.abs(e - m) < 0.75), 'over a window or door below'); // prettier-ignore
  }
});

test('a museum, a school, a parish hall: storeys as high as the wall divides, windows on each of them, tall ones in a hall', () => {
  for (const [traufe, n, hoch] of [
    [3.2, 1, 1.3],
    [4.6, 1, 2],
    [5.58, 2, 1.25],
    [7.4, 2, 1.6],
    [9, 3, 1.5],
    [12.6, 4, 1.6],
  ]) {
    // prettier-ignore
    const { E } = haus({ typ: 'haus', grundriss: rechteck(16, 11), traufe, first: traufe + 3.4, dach: 'sattel', az: 90, funktion: 'oeffentlich' }), // prettier-ignore
      lang = E.W.filter(w => w.l > 12).flatMap(w => w.L.filter(q => q.art === 'fenster' && q.t1 - q.t0 > 1)),
      reihen = [...new Set(lang.map(q => q.z0.toFixed(2)))];
    assert.equal(reihen.length, n, `eaves at ${traufe} m: rows at ${reihen}`);
    for (const q of lang)
      assert.ok(q.z1 - q.z0 >= hoch, `eaves at ${traufe} m: a window ${(q.z1 - q.z0).toFixed(2)} m high`);
  }
});

test('a gable with room for it has a window right up in the attic, a lower one or a small one where it gets narrow', () => {
  for (const [b, t, traufe, first, funktion] of [
    [9.1, 8.6, 7.24, 10.44, 'oeffentlich'],
    [11, 9, 4.4, 8.6, 'Wohnhaus'],
    [10, 9, 5.9, 9.6, 'Wohnhaus'],
    [10, 9, 3.4, 7.3, 'Wohnhaus'],
    [18, 12, 8.9, 13.4, 'Mehrfamilienhaus'],
  ]) {
    // prettier-ignore
    // (the wall ends under the roof, a hand's breadth below the heights of the data)
    const P = rechteck(b, t),
      { E } = haus({ typ: 'haus', grundriss: P, traufe, first, dach: 'sattel', az: 90, funktion }, { oben: sattel(P, traufe - 0.15, first - 0.15) }), // prettier-ignore
      giebel = E.W.filter(w => w.hoch > traufe + 1);
    assert.equal(giebel.length, 2);
    for (const w of giebel) {
      const oben = [...w.L].sort((p, q) => q.z1 - p.z1)[0];
      // (the last bare metres under the ridge are no more than a storey)
      assert.ok(
        first - oben.z1 < 2.4,
        `${funktion} ${traufe}/${first}: the highest window ends at ${oben.z1.toFixed(2)} m`
      );
      const sp = w.spanne(oben.z1 + 0.25);
      assert.ok(sp && sp[0] < oben.t0 && sp[1] > oben.t1, 'with wall round it');
    }
  }
});

test('a wall above a lower roof has windows too: over the lower part, under the upper edge; a garage has none', () => {
  const P = rechteck(16, 8),
    teil = (x0, x1, z) => [[x0, 0, z], [x1, 0, z], [x1, 8, z], [x0, 8, z]], // prettier-ignore
    glas = (d, fein) => {
      const N = BAUHAUS.netz(d, { hoehe: () => 0, land: 'TH', fein, fern: !fein }),
        t = N.teile.get(fein ? 'scheibe' : 'glas') || { pos: [] },
        Z = [];
      // (the wall between the two roofs stands at x = 10 and looks east)
      for (let i = 0; i < t.pos.length; i += 3) if (Math.abs(t.pos[i] - 10) < 0.3 && t.pos[i + 1] > 0.3 && t.pos[i + 1] < 7.7) Z.push(t.pos[i + 2]); // prettier-ignore
      return Z;
    },
    d = (funktion, oben, unten) => ({ typ: 'haus', grundriss: P, traufe: unten, first: oben, funktion, flaechen: [teil(0, 10, oben), teil(10, 16, unten)] }); // prettier-ignore
  for (const fein of [true, false]) {
    for (const [oben, unten] of [
      [6.2, 3],
      [8.9, 3],
      [5, 3.1],
    ]) {
      // prettier-ignore
      const Z = glas(d('Wohnhaus', oben, unten), fein);
      assert.ok(Z.length > 0, `${fein ? 'near' : 'far'}: windows between ${unten} and ${oben} m`);
      assert.ok(Math.min(...Z) > unten + 0.15 && Math.max(...Z) < oben - 0.1, `${fein ? 'near' : 'far'}: ${Math.min(...Z)} … ${Math.max(...Z)} between ${unten} and ${oben}`); // prettier-ignore
    }
    assert.ok(Math.max(...glas(d('Wohnhaus', 8.9, 3), fein)) - Math.min(...glas(d('Wohnhaus', 8.9, 3), fein)) > 3, 'two storeys above the roof: two rows'); // prettier-ignore
    assert.equal(glas(d('Wohnhaus', 3.9, 3), fein).length, 0, 'too low for a window');
    assert.equal(glas(d('Garage', 6.2, 3), fein).length, 0, 'none in a garage');
  }
});

// every edge of a surface without holes belongs to two triangles, once in each direction
function offeneKanten(teile) {
  const E = new Map(),
    k = p => p.map(v => (Math.round(v * 2000) / 2000 + 0).toFixed(4)).join(',');
  for (const t of teile)
    for (let i = 0; i < t.idx.length; i += 3) {
      const P = [0, 1, 2].map(j => t.pos.slice(t.idx[i + j] * 3, t.idx[i + j] * 3 + 3));
      for (let j = 0; j < 3; j++) {
        const a = k(P[j]),
          b = k(P[(j + 1) % 3]);
        if (E.get(b + '|' + a)) E.set(b + '|' + a, E.get(b + '|' + a) - 1);
        else E.set(a + '|' + b, (E.get(a + '|' + b) || 0) + 1);
      }
    }
  return [...E].filter(([, n]) => n > 0).map(([s]) => s.split('|').map(p => p.split(',').map(Number)));
}
test('a wall is closed: between wall, openings and reveals there is no crack', () => {
  const P = rechteck(10, 8),
    look = BAULOOK.von({ grundriss: P, traufe: 4.4, first: 8.4 }, { land: 'TH' }),
    { W } = BAUWAND.plan({ P, boden: () => 0, z0: 0, oben: sattel(P, 4.4, 8.4), traufe: 4.4, look });
  for (const w of W) {
    const N = BAUNETZ.neu(),
      S = BAUWAND.flaeche(N, w, 0),
      R = BAUWAND.band(N, w, 0, { stoff: 'putz', za: -0.5, zb: 1e5, ton: () => [1, 1, 1], L: w.L, stufen: [0.9, 3.9] });
    assert.equal(R.length, w.L.length);
    for (const r of R) BAUWAND.laibung(N, S, 'putz', r, 0, 0.13, [1, 1, 1]);
    for (const [a, b] of offeneKanten(N.teile.values())) {
      const tief = p => -((p[0] - w.a[0]) * w.n[0] + (p[1] - w.a[1]) * w.n[1]),
        t = p => (p[0] - w.a[0]) * w.d[0] + (p[1] - w.a[1]) * w.d[1];
      if (tief(a) > 0.129 && tief(b) > 0.129) continue; // the inner edge of a reveal: the frame begins there
      const m = [0, 1, 2].map(i => (a[i] + b[i]) / 2),
        rand = Math.abs(t(m)) < 0.002 || Math.abs(t(m) - w.l) < 0.002 || Math.abs(m[2] + 0.5) < 0.002 || Math.abs(m[2] - w.oben(t(m))) < 0.004; // prettier-ignore
      assert.ok(rand, `open edge at ${m.map(v => v.toFixed(3))} of wall ${w.i}`);
    }
    // the wall's face is the whole wall without its openings
    let F = 0;
    const T = N.teile.get('putz');
    for (let i = 0; i < T.idx.length; i += 3) {
      const Q = [0, 1, 2].map(j => T.pos.slice(T.idx[i + j] * 3, T.idx[i + j] * 3 + 3)),
        n = BAUNETZ.kreuz(BAUNETZ.minus(Q[1], Q[0]), BAUNETZ.minus(Q[2], Q[0]));
      if (Math.abs(n[0] * w.n[0] + n[1] * w.n[1]) > 0.999 * Math.hypot(...n)) F += Math.hypot(...n) / 2;
    }
    const ganz = w.l * 4.9 + (w.hoch > 5 ? (w.l * 4) / 2 : 0),
      loch = w.L.reduce((s, q) => s + (q.t1 - q.t0) * (q.z1 - q.z0), 0);
    assert.ok(Math.abs(F - (ganz - loch)) < 0.01, `area of wall ${w.i}: ${F} instead of ${ganz - loch}`);
  }
});

test('triangles face the way their normals point, walls face outwards', () => {
  for (const { land, d } of HAEUSER.slice(9))
    for (const fein of [true, false]) {
      const { N, P } = haus(d, { land, fein }),
        m = [0, 1].map(i => P.reduce((s, p) => s + p[i], 0) / P.length);
      for (const [stoff, t] of N.teile) {
        assert.ok(t.pos.every(Number.isFinite) && t.uv.every(Number.isFinite) && t.col.every(Number.isFinite));
        for (let i = 0; i < t.idx.length; i += 3) {
          const Q = [0, 1, 2].map(j => t.pos.slice(t.idx[i + j] * 3, t.idx[i + j] * 3 + 3)),
            n = BAUNETZ.kreuz(BAUNETZ.minus(Q[1], Q[0]), BAUNETZ.minus(Q[2], Q[0])),
            e = t.nor.slice(t.idx[i] * 3, t.idx[i] * 3 + 3);
          if (Math.hypot(...n) > 1e-7) assert.ok(BAUNETZ.punkt(n, e) > 0, `${stoff}: triangle and normal agree`);
          // the wall itself (on the outline): away from the middle of the house
          const auf = Math.abs(Q[0][0] - P[0][0]) < 1e-6 || Math.abs(Q[0][0] - P[1][0]) < 1e-6;
          if (auf && Math.abs(e[0]) > 0.99 && Q.every(q => Math.abs(q[0] - Q[0][0]) < 1e-6)) assert.ok((Q[0][0] - m[0]) * e[0] > 0, `${stoff}: outwards`); // prettier-ignore
        }
      }
    }
});

test('the same house always looks the same, whichever corner its outline begins with; neighbours differ', () => {
  const d = HAEUSER[0].d,
    A = haus(d, { land: 'BY' }),
    B = haus(d, { land: 'BY' });
  assert.deepEqual([...A.N.teile], [...B.N.teile]);
  const g = { ...d, grundriss: [...d.grundriss.slice(2), ...d.grundriss.slice(0, 2)] };
  assert.deepEqual(BAULOOK.von(g, { land: 'BY' }), A.look);
  assert.equal(haus(g, { land: 'BY' }).E.O.length, A.E.O.length);
  const farben = new Set();
  for (let i = 0; i < 12; i++) farben.add(JSON.stringify(BAULOOK.von({ ...d, grundriss: rechteck(10, 9, i * 17, 3) }, { land: 'BB' }).wand)); // prettier-ignore
  assert.ok(farben.size >= 5, farben.size + ' different walls among twelve');
});

test('on a slope the walls reach into the ground everywhere and no window drowns in it', () => {
  const P = rechteck(10, 9),
    boden = (x, y) => 0.22 * (y - 4.5),
    d = { grundriss: P, traufe: 4.6, first: 8.6, funktion: 'Wohnhaus' },
    { N, E } = haus(d, { land: 'TH', boden });
  for (const w of E.W)
    for (const q of w.L)
      if (q.art === 'fenster' || q.art === 'keller') assert.ok(q.z0 > Math.max(w.boden(q.t0), w.boden(q.t1)) + 0.15, `${q.art} above the ground`); // prettier-ignore
  assert.ok(N.grenzen()[0][2] < -0.99 - 0.5, 'below the lowest ground');
  assert.ok(
    E.O.some(q => q.art === 'keller'),
    'cellar windows down the slope'
  );
  const t = E.O.find(q => q.art === 'tuer');
  assert.ok(E.W[t.wand].boden((t.t0 + t.t1) / 2, -0.5) < t.z0 + 0.15, 'the door is not under the ground');
});

// a house on a slope, `neig` metres up per metre towards the north; the street runs on the side `strasse` (1 north, above it; -1 south, below it)
const amHang = (neig, strasse, d = {}, land = 'TH') => {
  const D = { typ: 'haus', grundriss: rechteck(10, 8, -5, -4), traufe: 4.6, first: 8.2, dach: 'sattel', az: 90, funktion: 'wohnhaus', ...d }, // prettier-ignore
    boden = (x, y) => neig * y,
    paket = {
      grenze: strasse > 0 ? rechteck(22, 40, -11, -32) : rechteck(22, 40, -11, -8),
      bestand: [D],
      umgebung: { haeuser: [], baeume: [], wege: [{ typ: 'weg', linie: [[-60, 13 * strasse], [60, 13 * strasse]], breite: 5 }] }, // prettier-ignore
    },
    r = haus(D, { boden, paket, land }),
    E = r.E,
    tuer = E.O.find(q => q.art === 'tuer'),
    garten = E.O.find(q => q.art === 'terrasse'),
    ueber = q => q.z0 - E.W[q.wand].boden((q.t0 + q.t1) / 2, -0.6); // the sill above the ground before it
  return { ...r, tuer, garten, ueber, boden };
};
test('a house on a steep slope opens to its garden: one storey lower where the garden lies below, and one goes in from the street without a ladder', () => {
  for (const land of ['TH', 'BY', 'NI'])
    for (const neig of [0.21, 0.25, 0.3, 0.35]) {
      const wo = `${land}, ${neig * 100} %`;
      // the street above, the garden below
      let q = amHang(neig, 1, {}, land);
      assert.ok(q.garten, `${wo}: there is a way into the garden`);
      assert.ok(q.E.W[q.garten.wand].n[1] < -0.99, `${wo}: on the side of the garden`);
      assert.ok(q.ueber(q.garten) > -0.02 && q.ueber(q.garten) < 0.75, `${wo}: level with it (${q.ueber(q.garten).toFixed(2)} m)`); // prettier-ignore
      assert.ok(q.garten.z1 - q.garten.z0 >= 1.95, `${wo}: tall enough to walk through`);
      assert.ok(q.E.W[q.tuer.wand].n[1] > 0.99, `${wo}: the front door towards the street`);
      assert.ok(q.ueber(q.tuer) > -0.02 && q.ueber(q.tuer) < 1.05, `${wo}: a few steps up at most (${q.ueber(q.tuer).toFixed(2)} m)`); // prettier-ignore
      assert.ok(q.tuer.z0 > q.garten.z1 + 0.15, `${wo}: a storey above the garden door, with a ceiling between them`);
      // light in the lower storey: a window beside the garden door that looks into the garden
      assert.ok(q.E.O.some(o => o.wand === q.garten.wand && o.art === 'fenster' && o.z1 < q.tuer.z0), `${wo}: a window beside it`); // prettier-ignore
      // the other way round: the street below, the garden above
      q = amHang(neig, -1, {}, land);
      assert.ok(q.garten && q.E.W[q.garten.wand].n[1] > 0.99, `${wo}: the garden above the house`);
      assert.ok(q.ueber(q.garten) > -0.02 && q.ueber(q.garten) < 1.05, `${wo}: out to it (${q.ueber(q.garten).toFixed(2)} m)`); // prettier-ignore
      assert.ok(q.E.W[q.tuer.wand].n[1] < -0.99 && q.ueber(q.tuer) < 0.75, `${wo}: in from the street below (${q.ueber(q.tuer).toFixed(2)} m)`); // prettier-ignore
      for (const w of q.E.W)
        for (const o of w.L) assert.ok(o.z0 > Math.max(w.boden(o.t0), w.boden(o.t1)) - 0.03, `${wo}: ${o.art} is not under the ground`); // prettier-ignore
    }
});
test('on a gentle slope a house is what it always was, on a steeper one steps lead into the garden, and a bungalow gets no second storey', () => {
  const eben = amHang(0, 1);
  for (const neig of [0, 0.05])
    assert.equal(amHang(neig, 1).E.look.eg, eben.look.eg, `${neig * 100} %: the same floor`);
  for (const neig of [0.05, 0.09, 0.12, 0.15, 0.17]) {
    const q = amHang(neig, 1),
      wo = `${neig * 100} %`,
      w = q.garten && q.E.W[q.garten.wand];
    assert.ok(w && w.n[1] < -0.99, `${wo}: the French window towards the garden`);
    assert.ok(q.ueber(q.garten) < 1.95, `${wo}: not too high above it (${q.ueber(q.garten).toFixed(2)} m)`);
    assert.ok(q.E.W[q.tuer.wand].n[1] > 0.99 && q.ueber(q.tuer) > -0.02, `${wo}: the front door towards the street, clear of the ground`); // prettier-ignore
    // one arrives beside the flight, on the ground, in front of the same wall
    const F = q.garten.fuss,
      T = q.garten.stufen;
    if (q.ueber(q.garten) > 0.75) {
      assert.ok(Math.abs(F.z - w.boden(F.t, -0.7)) < 0.12, `${wo}: the flight ends on the ground (${F.z.toFixed(2)})`); // prettier-ignore
      assert.ok(F.t > 0.3 && F.t < w.l - 0.3, `${wo}: before the corner of the house`);
      assert.ok(
        T.every(([, , d0, d1]) => d0 === 0 && d1 < 1.2),
        `${wo}: beside the wall, not across the terrace`
      );
      for (let k = 1; k < T.length; k++) assert.ok(T[k - 1][4] - T[k][4] > 0.1 && T[k - 1][4] - T[k][4] < 0.19, `${wo}: a step one can climb`); // prettier-ignore
    }
  }
  const b = amHang(0.25, 1, { traufe: 2.7, first: 5.2 });
  assert.equal(b.E.look.eg, b.look.eg);
});

test('a door that is known stands where it is, the guess only fills in what nobody said', () => {
  const D = { typ: 'haus', grundriss: rechteck(10, 8, -5, -4), traufe: 4.6, first: 8.2, dach: 'sattel', az: 90, funktion: 'wohnhaus' }, // prettier-ignore
    paket = { grenze: rechteck(22, 40, -11, -32), bestand: [D], umgebung: { haeuser: [], baeume: [], wege: [{ typ: 'weg', linie: [[-60, 13], [60, 13]], breite: 5 }] } }, // prettier-ignore
    tueren = (T, neig = 0) =>
      BAUHAUS.netz({ ...D, tueren: T }, { hoehe: (x, y) => neig * y, land: 'TH', paket, fein: true }).daten.tueren,
    nah = (q, x, y) => Math.hypot(q.x - x, q.y - y);
  // (guessed: into the garden in the south, from the street in the north)
  const g = tueren([]);
  assert.deepEqual(g.map(q => q.art).sort(), ['terrasse', 'tuer']);
  assert.ok(g.every(q => Math.abs(q.x) < 4.9));
  // the French window is in the east wall
  let T = tueren([{ x: 5.4, y: 1.2, art: 'terrasse' }]);
  assert.equal(T.filter(q => q.art === 'terrasse').length, 1, 'one, not a second guessed one');
  assert.ok(
    nah(
      T.find(q => q.art === 'terrasse'),
      5,
      1.2
    ) < 0.05,
    'on the wall, where somebody pointed'
  );
  assert.ok(Math.abs(T.find(q => q.art === 'terrasse').az - 90) < 1);
  assert.ok(
    T.some(q => q.art === 'tuer' && q.y > 3.9),
    'the front door is still the guessed one'
  );
  // both are known, and a side door
  T = tueren([{ x: 2, y: 4.1, art: 'haustuer' }, { x: -3, y: -4, art: 'terrasse' }, { x: -5, y: 2, art: 'neben' }]); // prettier-ignore
  assert.equal(T.length, 3);
  assert.ok(nah(T.find(q => q.art === 'tuer' && q.y > 3.9), 2, 4) < 0.05 && nah(T.find(q => q.art === 'terrasse'), -3, -4) < 0.05); // prettier-ignore
  assert.ok(
    T.some(q => nah(q, -5, 2) < 0.05),
    'the side door'
  );
  // somebody points at the very corner: it moves in until it fits
  T = tueren([{ x: 4.95, y: -4, art: 'terrasse' }]);
  const e = T.find(q => q.art === 'terrasse');
  assert.ok(e && e.y < -3.9 && e.x < 4.3 && e.x > 3, `beside the corner (${e && e.x.toFixed(2)})`);
  // one that was guessed and is not there: none of its kind any more, the other kind is still guessed; and whoever sets one afterwards has it
  T = tueren([{ x: 0, y: -4, art: 'terrasse', weg: true }]);
  assert.deepEqual(
    T.map(q => q.art),
    ['tuer']
  );
  T = tueren([{ x: 0, y: -4, art: 'terrasse', weg: true }, { x: 5, y: 1.2, art: 'terrasse' }]); // prettier-ignore
  assert.deepEqual(T.map(q => q.art).sort(), ['terrasse', 'tuer']);
  // on a slope it opens from the floor that fits the ground there
  T = tueren([{ x: 0, y: -4, art: 'terrasse' }, { x: 0, y: 4, art: 'haustuer' }], 0.25); // prettier-ignore
  const q = T.find(p => p.art === 'terrasse'),
    o = T.find(p => p.art === 'tuer');
  assert.ok(Math.abs(q.z - 0.25 * -4.7) < 0.5 && o.z - q.z > 1.4, `down in the garden (${q.z.toFixed(2)}), up at the street (${o.z.toFixed(2)})`); // prettier-ignore
});

test('the three examples: budgets, the front door by the path or the street, the French window by the terrace', () => {
  for (const b of ['eben', 'hang', 'l-form']) {
    const { paket } = GRUND.lies(fs.readFileSync(new URL(`../../planer/beispiele/${b}.json`, import.meta.url), 'utf8')),
      hoehe = GRUND.hoehe(paket);
    for (const d of [...paket.bestand.filter(d => d.typ === 'haus'), ...paket.umgebung.haeuser]) {
      const P = GRUND.inhalt(d.grundriss) < 0 ? [...d.grundriss].reverse() : d.grundriss,
        z0 = hoehe(P[0][0], P[0][1]),
        fein = !!d.id,
        look = BAULOOK.von(d, { land: paket.ort.bundesland }),
        N = BAUNETZ.neu(),
        E = BAUWAND.baue(N, { P, boden: hoehe, z0, oben: i => [[0, d.traufe], [Math.hypot(P[(i + 1) % P.length][0] - P[i][0], P[(i + 1) % P.length][1] - P[i][1]), d.traufe]], traufe: d.traufe, first: d.first, look, fein, paket }); // prettier-ignore
      assert.ok(N.zahl() <= (fein ? 15000 : 500), `${b}: ${N.zahl()} triangles`);
      assert.ok(N.teile.size <= 8, `${b}: ${[...N.teile.keys()]}`);
      if (b === 'eben' && d.id === 'haus1') {
        const t = E.O.find(q => q.art === 'tuer'),
          w = E.W[t.wand],
          g = E.W[E.garten];
        assert.ok(w.n[0] > 0.99, 'the door in the east wall, where the path runs');
        assert.ok(g.n[1] < -0.99, 'the French window in the south wall, at the terrace');
      }
    }
  }
});

test('from afar: whole walls with the openings in front of them, few triangles and materials, half-timbering too', () => {
  let fach = 0;
  for (let i = 0; i < 90; i++) {
    const land = ['HE', 'TH', 'NI'][i % 3],
      { N, E, look } = haus({ grundriss: rechteck(9 + (i % 6), 8 + (i % 4), i * 13.5, (i % 7) * 7.5), traufe: 3 + (i % 3) * 1.4, first: 7.4 + (i % 3) * 1.4, funktion: 'Wohnhaus' }, { land, fein: false }); // prettier-ignore
    if (look.fachwerk) fach++;
    assert.ok(N.zahl() <= 500, `house ${i}: ${N.zahl()} triangles`);
    assert.ok(N.teile.size <= 4, `house ${i}: ${[...N.teile.keys()]}`);
    // every pane stands in front of the wall it belongs to
    const t = N.teile.get('glas');
    for (let k = 0; k < t.pos.length; k += 3) {
      const aus = Math.max(...E.W.map(w => (t.pos[k] - w.a[0]) * w.n[0] + (t.pos[k + 1] - w.a[1]) * w.n[1]));
      assert.ok(aus > 0.03 && aus < 0.12, `house ${i}: a pane ${aus.toFixed(3)} m in front`);
    }
  }
  assert.ok(fach >= 5, fach + ' half-timbered houses among ninety');
});

test('uses in words and codes of the official data', () => {
  const g = rechteck(10, 9),
    a = (funktion, o = {}) => BAULOOK.art({ grundriss: g, traufe: 4, funktion, ...o });
  assert.equal(a('Wohnhaus'), 'wohnhaus');
  assert.equal(a('31001_1010'), 'wohnhaus');
  assert.equal(a('31001_2463'), 'garage');
  assert.equal(a('Garage'), 'garage');
  assert.equal(a('Gebäude für Wirtschaft oder Gewerbe'), 'gewerbe');
  assert.equal(a('Land- und forstwirtschaftliches Betriebsgebäude'), 'scheune');
  assert.equal(a('Gebäude für religiöse Zwecke'), 'kirche');
  assert.equal(a('Allgemein bildende Schule'), 'oeffentlich');
  assert.equal(a('shed'), 'schuppen');
  assert.equal(a('', { grundriss: rechteck(3, 3), traufe: 2.2 }), 'schuppen');
  assert.equal(a('', { grundriss: rechteck(6, 3.5), traufe: 2.6 }), 'garage');
  assert.equal(a(undefined), 'wohnhaus');
  assert.equal(a('Wohngebäude', { grundriss: rechteck(24, 12), traufe: 9 }), 'mehrfamilienhaus');
});

test('trade and industry: a hall is a hall, but a tall house is a house, and in an old town every steep roof is one', () => {
  const a = (o, stadt) => BAULOOK.art({ grundriss: rechteck(12, 12), traufe: 5.6, first: 10.5, dach: 'sattel', funktion: 'gewerbe', ...o }, stadt); // prettier-ignore
  assert.equal(a({ traufe: 9, first: 15 }), 'wohnhaus');
  assert.equal(a({ traufe: 9.2, first: 15, grundriss: rechteck(18, 14) }), 'mehrfamilienhaus');
  assert.equal(a({ traufe: 9, first: 9, dach: 'flach' }), 'wohnhaus');
  assert.equal(a({ grundriss: rechteck(8, 9) }), 'wohnhaus', 'narrow and tall: no barn');
  assert.equal(a({}), 'scheune', 'in a village');
  assert.equal(a({}, true), 'wohnhaus', 'in a town');
  assert.equal(a({ grundriss: rechteck(8, 9), traufe: 3.2, first: 6.4 }, true), 'scheune', 'low, in a yard');
  for (const stadt of [false, true]) {
    const gross = stadt ? 'oeffentlich' : 'gewerbe'; // (a department store, a bank)
    assert.equal(a({ funktion: 'Lagerhalle', traufe: 9 }, stadt), 'gewerbe');
    assert.equal(a({ grundriss: rechteck(40, 20), traufe: 6, first: 6, dach: 'flach' }, stadt), gross);
    assert.equal(a({ grundriss: rechteck(40, 20), traufe: 6, first: 8.2 }, stadt), gross, 'a flat pitch over a hall');
    assert.equal(a({ grundriss: rechteck(60, 40), traufe: 9, first: 9, dach: 'flach' }, stadt), gross);
    assert.equal(
      a({ grundriss: rechteck(40, 20), traufe: 4, first: 4, dach: 'flach' }, stadt),
      'gewerbe',
      'low: a market'
    );
    assert.equal(a({ grundriss: rechteck(6, 4), traufe: 2.4, first: 2.4, dach: 'flach' }, stadt), 'schuppen');
  }
});

test('an old town is old: most of its steep roofs stand on old houses, in the timber-framing states every fourth or so is timber-framed', () => {
  const zahl = (land, stadt) => {
    const L = Array.from({ length: 300 }, (_, i) => BAULOOK.von({ grundriss: rechteck(10, 11, i * 17, 3), traufe: 7.4, first: 13, dach: 'sattel', funktion: i % 2 ? 'wohnhaus' : 'gewerbe' }, { land, stadt })); // prettier-ignore
    return [L.filter(l => l.alter === 'alt').length / 300, L.filter(l => l.fachwerk).length / 300];
  };
  const [alt, fach] = zahl('ST', true);
  assert.ok(alt > 0.75, `old: ${alt.toFixed(2)}`);
  assert.ok(fach > 0.2 && fach < 0.5, `timber-framed: ${fach.toFixed(2)}`);
  assert.ok(zahl('ST', false)[1] < fach / 2, 'fewer in a suburb');
  assert.equal(zahl('SH', true)[1], 0, 'none where nobody built so');
});

test('a large state has two faces: brick in the north of Lower Saxony, timber framing at the Harz; Muensterland is brick, Siegerland is not', () => {
  const zahl = ort => {
    const L = Array.from({ length: 300 }, (_, i) => BAULOOK.von({ grundriss: rechteck(10, 11, i * 17, 3), traufe: 7.4, first: 13, dach: 'sattel', funktion: 'wohnhaus' }, { land: BAULOOK.land(ort), stadt: true })); // prettier-ignore
    return {
      klinker: L.filter(l => l.wand.stoff === 'klinker').length / 300,
      fach: L.filter(l => l.fachwerk).length / 300,
    };
  };
  const nord = zahl({ lat: 53.2, lon: 8.2, bundesland: 'NI' }),
    harz = zahl({ lat: 51.9, lon: 10.4, bundesland: 'NI' }),
    muenster = zahl({ lat: 51.96, lon: 7.6, bundesland: 'NW' }),
    siegen = zahl({ lat: 50.9, lon: 8.0, bundesland: 'NW' });
  assert.ok(
    nord.klinker > 0.4 && harz.klinker < 0.15,
    `brick: ${nord.klinker} in the north, ${harz.klinker} at the Harz`
  );
  assert.ok(harz.fach > 0.3 && nord.fach < 0.12, `timber: ${harz.fach} at the Harz, ${nord.fach} in the north`);
  assert.ok(muenster.klinker > 0.4 && siegen.klinker < 0.15 && siegen.fach > 0.3, JSON.stringify([muenster, siegen]));
  assert.equal(BAULOOK.land({ lat: 0, lon: 0, bundesland: 'NI' }), 'NI', 'no place known: the state alone');
  assert.equal(BAULOOK.land(null), '');
});

test('a department store in an old town is no factory hall: no painted sheet metal on walls and roofs', () => {
  for (let i = 0; i < 60; i++) {
    const d = { grundriss: rechteck(28, 30, i * 41, 5), traufe: 9, first: i % 2 ? 9 : 15, dach: i % 2 ? 'flach' : 'sattel', funktion: 'gewerbe' }, // prettier-ignore
      L = BAULOOK.von(d, { stadt: true });
    assert.notEqual(L.wand.stoff, 'blech');
    assert.notEqual(L.dach.stoff, 'blech');
    assert.ok(L.fenster.h > 1.2, 'windows of a house, no strip under the roof');
    assert.equal(BAULOOK.von(d).art, 'gewerbe', 'at the edge of the town it is a hall');
    assert.equal(
      BAULOOK.von({ ...d, traufe: 16, first: 21 }).art,
      'oeffentlich',
      '… with five storeys an office house'
    );
    assert.equal(BAULOOK.art({ ...d, funktion: 'lagerhalle' }, true), 'gewerbe', 'and so is what calls itself one');
  }
});

test('brick walls are as calm as brick is in a photo: brown red, some nearly grey, never signal red', () => {
  const srgb = v => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055),
    W = [];
  for (let i = 0; i < 300; i++) {
    const { wand } = BAULOOK.von({ grundriss: rechteck(10, 9, i * 17, 3), traufe: 4.4, first: 8.6, funktion: 'Wohnhaus' }, { land: 'SH' }); // prettier-ignore
    if (wand.stoff === 'klinker') W.push(wand.farbe.map(srgb));
  }
  const satt = W.map(c => 1 - Math.min(...c) / Math.max(...c));
  assert.ok(W.length > 100, `${W.length} of 300`);
  assert.ok(Math.max(...satt) <= 0.5, `most colourful: ${Math.max(...satt).toFixed(2)}`);
  assert.ok(Math.min(...satt) < 0.32, `calmest: ${Math.min(...satt).toFixed(2)}`);
});

test('a hall of sheet metal may be red, but weathered: no wall in the neighbourhood shouts', () => {
  const srgb = v => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
  let laut = 0;
  for (const funktion of ['Gebäude für Wirtschaft oder Gewerbe', 'Scheune', 'Garage', 'Wohnhaus'])
    for (const land of ['TH', 'NI', 'BY'])
      for (let i = 0; i < 120; i++) {
        const c = BAULOOK.von({ grundriss: rechteck(24, 14, i * 17, 3), traufe: 5.5, first: 6.5, funktion }, { land }).wand.farbe.map(srgb); // prettier-ignore
        laut = Math.max(laut, c[0] > c[1] ? 1 - c[2] / c[0] : 0);
      }
  assert.ok(laut <= 0.52, `most colourful: ${laut.toFixed(2)}`);
});
