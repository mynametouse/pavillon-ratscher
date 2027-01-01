// yards, drives, terraces and sheds out of what the net says of the photo (viz3/src/grund/baeume/boden_fund.js). All gardens here are invented.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { ENTSCHNITT } from '../../src/entwurf/entwurf_schnitt.js';
import { BODENFUND } from '../../src/grund/baeume/boden_fund.js';

const KL = { pflaster: 0, dach: 1, rasen: 2, baum: 3, erde: 4, wasser: 5 },
  rechteck = (x, y, b, h) => [[x, y], [x + b, y], [x + b, y + h], [x, y + h]], // prettier-ignore
  dreh = (P, w, [mx, my] = [0, 0]) => P.map(([x, y]) => [mx + (x - mx) * Math.cos(w) - (y - my) * Math.sin(w), my + (x - mx) * Math.sin(w) + (y - my) * Math.cos(w)]); // prettier-ignore

// what the net would say of a place: [class, outline, how sure (1)] one over the other, lawn elsewhere, a little blurred and a little unsure of itself; farbe: of each class;
// rot, hoch: whether the net knew infrared and heights there
function karte(
  L,
  {
    b = 60,
    h = 60,
    unsicher = 0.06,
    grau = { pflaster: 150, dach: 110, rasen: 100, baum: 60, erde: 120, wasser: 90 },
    rot = true,
    hoch = true,
  } = {}
) {
  const [w, v] = [b * 2, h * 2],
    K = { aus: Array.from({ length: 6 }, () => new Float32Array(w * v)), b: w, h: v, m: 0.5, x0: -b / 2, y0: h / 2 };
  let s = 5;
  const z = () => (s = (s * 16807) % 2147483647) / 2147483647,
    art = Array.from({ length: w * v }, (_, q) => {
      const [x, y] = [K.x0 + ((q % w) + 0.5) / 2, K.y0 - (Math.floor(q / w) + 0.5) / 2];
      return L.reduce((a, [name, P, p = 1]) => (GBFORM.drin(P, x, y) ? [name, p] : a), ['rasen', 1]);
    });
  const roh = Object.keys(KL).map(name => art.map(([a, p]) => (a === name ? p : name === 'rasen' ? 1 - p : 0)));
  for (let q = 0; q < w * v; q++) {
    const [x, y] = [q % w, Math.floor(q / w)];
    let summe = 0;
    roh.forEach((F, c) => {
      let t = 0;
      for (let d = -1; d <= 1; d++) for (let e = -1; e <= 1; e++) t += F[Math.min(v - 1, Math.max(0, y + d)) * w + Math.min(w - 1, Math.max(0, x + e))] / 9; // prettier-ignore
      summe += K.aus[c][q] = t + unsicher * z();
    });
    for (const F of K.aus) F[q] /= summe;
  }
  // (grau: how light a class is, or its [r, g, b]; the yards may have another colour than the street)
  const [R, G, B] = [0, 1, 2].map(c => Float32Array.from(art, ([a], q) => ((v => v[c] ?? v)(grau.hof && a === 'pflaster' && q < w * v * 0.8 ? grau.hof : grau[a])) + 6 * (z() - 0.5))); // prettier-ignore
  return Object.assign(K, { R, G, B, rot, hoch });
}
// how much two outlines have in common
function gemein(P, Q) {
  const k = [...P, ...Q],
    X = k.map(p => p[0]),
    Y = k.map(p => p[1]);
  let [beide, eins] = [0, 0];
  for (let x = Math.min(...X); x < Math.max(...X); x += 0.1)
    for (let y = Math.min(...Y); y < Math.max(...Y); y += 0.1) {
      const [a, b] = [GBFORM.drin(P, x, y), GBFORM.drin(Q, x, y)];
      ((beide += a && b), (eins += a || b));
    }
  return beide / eins;
}
const inhalt = d => Math.abs(GBFORM.inhalt(d.umriss || d.grundriss)),
  finde = (L, o, wie) => BODENFUND.finde(karte(L, wie), { wege: [], ...o });

// a plot of 24 × 36 m, the street along its south side, a house in the middle
const grenze = rechteck(-12, -18, 24, 36),
  haus = rechteck(-6, -6, 10, 9),
  strasse = ['pflaster', rechteck(-30, -26, 60, 7)],
  haeuser = [{ typ: 'haus', grundriss: haus }],
  wege = [{ typ: 'weg', art: 'fahrweg', linie: [[-30, -22.5], [30, -22.5]], breite: 6 }]; // prettier-ignore

test('a drive from the street along the house: one yard with few corners, it ends at the border and at the wall', () => {
  const soll = rechteck(4, -18, 4, 17),
    L = finde([strasse, ['pflaster', rechteck(4, -20, 4, 19)], ['dach', haus]], { grenze, haeuser, wege });
  assert.equal(L.length, 1, JSON.stringify(L));
  const [d] = L;
  assert.deepEqual([d.typ, d.art, d.quelle], ['flaeche', 'hof', 'luftbild']);
  assert.ok(d.sicher > 0.6 && d.sicher <= 0.95, String(d.sicher));
  assert.ok(gemein(d.umriss, soll) > 0.93, String(gemein(d.umriss, soll)));
  assert.ok(d.umriss.length <= 6, `${d.umriss.length} corners`);
  // flush with the wall (x = 4) and the border (y = −18)
  assert.ok(Math.abs(Math.min(...d.umriss.map(p => p[0])) - 4) < 0.03, JSON.stringify(d.umriss));
  assert.ok(Math.abs(Math.min(...d.umriss.map(p => p[1])) + 18) < 0.03, JSON.stringify(d.umriss));
});

test('… and when everything stands at an angle to the photo, its sides still run with the walls', () => {
  const w = 0.4,
    D = P => dreh(P, w),
    [d, ...rest] = finde([['pflaster', D(rechteck(-26, -26, 52, 7))], ['pflaster', D(rechteck(4, -20, 4, 19))], ['dach', D(haus)]], { grenze: D(grenze), haeuser: [{ grundriss: D(haus) }], wege: [] }); // prettier-ignore
  assert.equal(rest.length, 0);
  assert.ok(gemein(d.umriss, D(rechteck(4, -18, 4, 17))) > 0.92, String(gemein(d.umriss, D(rechteck(4, -18, 4, 17)))));
  assert.ok(d.umriss.length <= 6, `${d.umriss.length} corners`);
  d.umriss.forEach((p, i, P) => {
    const q = P[(i + 1) % P.length],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      a = (Math.atan2(q[1] - p[1], q[0] - p[0]) - w) / (Math.PI / 2);
    if (l > 1.5) assert.ok(Math.abs(a - Math.round(a)) < 0.03, `side ${i} of ${l.toFixed(1)} m is ${(a - Math.round(a)).toFixed(2)} off`); // prettier-ignore
  });
});

test('a terrace behind the house is one, and not part of the drive', () => {
  const L = finde(
      [strasse, ['pflaster', rechteck(4, -20, 4, 19)], ['pflaster', rechteck(-5, 3, 6, 3.5)], ['dach', haus]],
      { grenze, haeuser, wege }
    ),
    T = L.filter(d => d.art === 'terrasse');
  assert.equal(L.length, 2, JSON.stringify(L));
  assert.equal(T.length, 1);
  assert.ok(gemein(T[0].umriss, rechteck(-5, 3, 6, 3.5)) > 0.88, String(gemein(T[0].umriss, rechteck(-5, 3, 6, 3.5))));
  assert.ok(Math.abs(Math.min(...T[0].umriss.map(p => p[1])) - 3) < 0.03);
});

test('the rim of a house, a slab under a dustbin and a doubtful patch are nothing', () => {
  assert.deepEqual(
    finde(
      [strasse, ['pflaster', rechteck(-6.7, -6.7, 11.4, 10.4)], ['pflaster', rechteck(8, 8, 1.5, 2)], ['dach', haus]],
      { grenze, haeuser, wege }
    ),
    []
  );
  const K = karte([
    ['pflaster', rechteck(-10, 6, 8, 8)],
    ['dach', haus],
  ]);
  for (let q = 0; q < K.b * K.h; q++)
    ((K.aus[0][q] *= 0.45), (K.aus[2][q] = 1 - K.aus.reduce((s, F, c) => s + (c === 2 ? 0 : F[q]), 0)));
  assert.deepEqual(BODENFUND.finde(K, { grenze, haeuser, wege: [] }), []);
});

test('a roof reaches beyond its wall: the yard under the eaves still ends at the wall', () => {
  const traufe = rechteck(-6.8, -6.8, 11.6, 10.6),
    [d, ...rest] = finde([strasse, ['pflaster', rechteck(4, -20, 6, 30)], ['dach', traufe]], { grenze, haeuser, wege });
  assert.equal(rest.length, 0, JSON.stringify(rest));
  assert.ok(
    Math.abs(Math.min(...d.umriss.filter(p => p[1] < 2 && p[1] > -5.9).map(p => p[0]), 4) - 4) < 0.03,
    JSON.stringify(d.umriss)
  );
  assert.ok(gemein(d.umriss, rechteck(4, -18, 6, 28)) > 0.93);
});

test('a bed in the middle of a yard stays open, and the yard is whole', () => {
  const L = finde(
    [strasse, ['pflaster', rechteck(-12, -20, 24, 14)], ['rasen', rechteck(5, -14, 4, 4)], ['dach', haus]],
    { grenze, haeuser, wege }
  );
  assert.equal(L.length, 1, JSON.stringify(L));
  assert.ok(!GBFORM.drin(L[0].umriss, 7, -12) && GBFORM.drin(L[0].umriss, 7, -8) && GBFORM.drin(L[0].umriss, 3, -12));
  assert.ok(Math.abs(inhalt(L[0]) - (24 * 12 - 16)) < 12, String(inhalt(L[0])));
});

test('a narrow paved band through the garden is a way', () => {
  const L = finde([strasse, ['pflaster', rechteck(-10, 3, 1.5, 15)], ['dach', haus]], { grenze, haeuser, wege });
  assert.equal(L.length, 1, JSON.stringify(L));
  const [d] = L;
  // … with a line and a width, as one draws it by hand
  assert.deepEqual([d.typ, d.linie.length, d.umriss], ['weg', 2, undefined]);
  assert.ok(Math.abs(d.breite - 1.5) <= 0.2, String(d.breite));
  for (const [x, y] of d.linie)
    assert.ok(Math.abs(x + 9.25) < 0.2 && (Math.abs(y - 3) < 0.6 || Math.abs(y - 18) < 0.05), `${x}, ${y}`);
});

test('a way that goes round a corner has its corner, one at an angle to the photo is straight, one that forks is an area', () => {
  const winkel = [[-10.5, 18], [-10.5, 6], [6, 6], [6, 7.5], [-9, 7.5], [-9, 18]], // prettier-ignore
    [a, ...mehr] = finde([strasse, ['pflaster', winkel], ['dach', haus]], { grenze, haeuser, wege });
  assert.deepEqual([mehr.length, a.typ, a.linie && a.linie.length], [0, 'weg', 3], JSON.stringify([a, ...mehr]));
  const e = a.linie[1];
  assert.ok(Math.hypot(e[0] + 9.75, e[1] - 6.75) < 0.5, JSON.stringify(a.linie));
  for (const w of [0.3, 1]) {
    const D = P => dreh(P, w),
      [d] = finde([['pflaster', D(rechteck(-10, 3, 1.5, 15))], ['dach', D(haus)]], { grenze: D(grenze), haeuser: [{ grundriss: D(haus) }], wege: [] }); // prettier-ignore
    assert.equal(d.linie && d.linie.length, 2, JSON.stringify(d));
    const [p, q] = d.linie,
      ab = (Math.atan2(q[1] - p[1], q[0] - p[0]) - w) / (Math.PI / 2);
    assert.ok(Math.abs(ab - Math.round(ab)) < 0.02, `${ab} at ${w}`);
  }
  const gabel = finde([strasse, ['pflaster', rechteck(-11, 5, 20, 1.5)], ['pflaster', rechteck(-1, 5, 1.5, 13)], ['dach', haus]], { grenze, haeuser, wege }); // prettier-ignore
  assert.deepEqual(gabel.map(d => [d.typ, !!d.umriss]), [['weg', true]]); // prettier-ignore
});

test('a roof no map knows: a shed in the corner, a garage at the street, each with four corners', () => {
  const schuppen = rechteck(-11, 13, 3, 4),
    garage = rechteck(8, -16, 3, 6),
    L = finde([strasse, ['dach', schuppen], ['dach', garage], ['dach', haus]], { grenze, haeuser, wege }),
    H = L.filter(d => d.typ === 'haus');
  assert.deepEqual(H.map(d => d.funktion).sort(), ['garage', 'schuppen']);
  for (const [name, soll] of [
    ['schuppen', schuppen],
    ['garage', garage],
  ]) {
    // prettier-ignore
    const d = H.find(q => q.funktion === name);
    assert.equal(d.grundriss.length, 4);
    assert.equal(d.quelle, 'luftbild');
    assert.ok(gemein(d.grundriss, soll) > 0.8, `${name} ${gemein(d.grundriss, soll)}`);
  }
});

test('a house the map knows is never found a second time, nor its eaves', () => {
  assert.deepEqual(finde([['dach', rechteck(-7.2, -7.2, 12.4, 11.4)]], { grenze, haeuser, wege: [] }), []);
});

test('a tall house leans on the photo: its roof beside its walls is no shed, but a lean-to that reaches out further is one', () => {
  const schraeg = rechteck(-6, -6, 12.2, 9); // two metres beyond the wall on one side
  assert.deepEqual(finde([['dach', schraeg]], { grenze, haeuser, wege: [] }), []);
  const anbau = rechteck(-5, 3, 5, 3.5),
    L = finde(
      [
        ['dach', haus],
        ['dach', anbau],
      ],
      { grenze, haeuser, wege: [] }
    );
  assert.equal(L.length, 1, JSON.stringify(L));
  assert.equal(L[0].typ, 'haus');
  assert.ok(gemein(L[0].grundriss, anbau) > 0.75, String(gemein(L[0].grundriss, anbau)));
});

const rund = (x, y, r) => Array.from({ length: 16 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 8), y + r * Math.sin((i * Math.PI) / 8)]), // prettier-ignore
  // how far the sides of 1.5 m and more are from the directions of the walls (radians, the worst)
  schief = (P, w) => Math.max(0, ...P.map((p, i) => {
    const q = P[(i + 1) % P.length],
      a = (Math.atan2(q[1] - p[1], q[0] - p[0]) - w) / (Math.PI / 2);
    return Math.hypot(q[0] - p[0], q[1] - p[1]) > 1.5 ? (Math.abs(a - Math.round(a)) * Math.PI) / 2 : 0;
  })); // prettier-ignore

test('shrubs that hang over a drive and a car at its rim make no corners', () => {
  for (const w of [0, 0.5]) {
    const D = P => dreh(P, w),
      soll = D(rechteck(4, -18, 4, 17)),
      L = finde([['pflaster', D(rechteck(-30, -26, 60, 7))], ['pflaster', D(rechteck(4, -20, 4, 19))], ['baum', D(rund(8.3, -14, 1.1))], ['baum', D(rund(8.4, -9.5, 1.2))], ['dach', D(rechteck(6.9, -6, 1.3, 2.4))], ['dach', D(haus)]], { grenze: D(grenze), haeuser: [{ grundriss: D(haus) }], wege: [] }); // prettier-ignore
    assert.equal(L.length, 1, JSON.stringify(L));
    assert.ok(L[0].umriss.length <= 6, `${L[0].umriss.length} corners at ${w}: ${JSON.stringify(L[0].umriss)}`);
    assert.ok(gemein(L[0].umriss, soll) > 0.88, `${gemein(L[0].umriss, soll)} at ${w}`);
    assert.ok(schief(L[0].umriss, w) < 0.03, `${schief(L[0].umriss, w)} off at ${w}`);
  }
});

test('a map that is unsure of itself still gives straight sides and few corners', () => {
  for (const w of [0.2, 0.7, 1.2]) {
    const D = P => dreh(P, w),
      hof = [[4, -20], [12, -20], [12, -1], [8, -1], [8, 9], [4, 9]], // prettier-ignore
      soll = [[4, -18], [12, -18], [12, -1], [8, -1], [8, 9], [4, 9]], // prettier-ignore
      L = finde([['pflaster', D(rechteck(-30, -26, 60, 7))], ['pflaster', D(hof)], ['dach', D(haus)]], { grenze: D(grenze), haeuser: [{ grundriss: D(haus) }], wege: [] }, { unsicher: 0.1 }); // prettier-ignore
    assert.equal(L.length, 1, JSON.stringify(L));
    assert.ok(L[0].umriss.length <= 9, `${L[0].umriss.length} corners at ${w}: ${JSON.stringify(L[0].umriss)}`);
    assert.ok(gemein(L[0].umriss, D(soll)) > 0.9, `${gemein(L[0].umriss, D(soll))} at ${w}`);
    assert.ok(schief(L[0].umriss, w) < 0.03, `${schief(L[0].umriss, w)} off at ${w}`);
  }
});

test('the outer edge of a terrace that is in line with the wall beside it lies exactly there', () => {
  const winkel = [[-6, -6], [4, -6], [4, 3], [-1, 3], [-1, 7], [-6, 7]], // prettier-ignore
    [d, ...rest] = finde([['pflaster', rechteck(-1, 3, 5.2, 4.1)], ['dach', winkel]], { grenze, haeuser: [{ grundriss: winkel }], wege: [] }); // prettier-ignore
  assert.equal(rest.length, 0, JSON.stringify(rest));
  assert.ok(d.umriss.length <= 5, JSON.stringify(d.umriss));
  assert.ok(Math.abs(Math.max(...d.umriss.map(p => p[0])) - 4) < 0.03, JSON.stringify(d.umriss));
  assert.ok(Math.abs(Math.max(...d.umriss.map(p => p[1])) - 7) < 0.03, JSON.stringify(d.umriss));
});

test('two houses wall to wall: what is laid along both ends at both walls, wherever they stand', () => {
  // (they share a corner that is the sixth of each. An outline cut twice at exactly the same place vanished, or ran on below the second house)
  const a = [[-8, -6], [-8, -10], [-8, -14], [-4, -14], [0, -14], [0, -6]], // prettier-ignore
    b = [[4, 3], [-2, 3], [-8, 3], [-8, -2], [-8, -6], [0, -6], [4, -6]]; // prettier-ignore
  for (let x = 0; x < 5; x++)
    for (let y = 0; y < 5; y++) {
      const hier = P => P.map(p => [p[0] + x, p[1] + y]),
        L = ENTSCHNITT.ohneAlle(hier([[-3, -20], [9, -20], [9, 0], [-3, 0]]), [hier(a), hier(b)]); // prettier-ignore
      assert.ok(Math.abs(L.reduce((s, P) => s + Math.abs(GBFORM.inhalt(P)), 0) - 174) < 0.5, `at ${x}, ${y}: ${L.map(P => Math.abs(GBFORM.inhalt(P)).toFixed(1))}`); // prettier-ignore
    }
});

// ---------------- rather nothing than something wrong ----------------
test('a yard the net is not sure of is left out, and without infrared it has to be surer', () => {
  const hof = p => [strasse, ['pflaster', rechteck(4, -18, 7, 17), p], ['dach', haus]],
    bei = (p, rot) => finde(hof(p), { grenze, haeuser, wege }, { rot, unsicher: 0 }).length;
  assert.deepEqual([bei(0.62, true), bei(0.72, true), bei(0.68, false), bei(0.8, false)], [0, 1, 0, 1]);
});

test('what lies in deep shadow is left out where no infrared says what it is', () => {
  const dunkel = { pflaster: 42, dach: 110, rasen: 100, baum: 60, erde: 120, wasser: 90 },
    hof = p => [strasse, ['pflaster', rechteck(4, -18, 7, 17), p], ['dach', haus]],
    bei = (p, rot) => finde(hof(p), { grenze, haeuser, wege }, { grau: dunkel, rot, unsicher: 0 }).length;
  assert.deepEqual([bei(0.82, false), bei(0.82, true)], [0, 1]);
});

test('a large roof no map knows is rather asphalt where nobody measured heights: then the ground there is paved', () => {
  const [halle, hof] = [rechteck(-11, 6, 9, 10), rechteck(-2, 3, 13, 13)],
    L = finde([strasse, ['pflaster', hof], ['dach', halle, 0.88], ['dach', haus]], { grenze, haeuser, wege }, { hoch: false }); // prettier-ignore
  assert.deepEqual(L.map(d => d.typ), ['flaeche'], JSON.stringify(L)); // prettier-ignore
  assert.ok(GBFORM.drin(L[0].umriss, -6, 11) && GBFORM.drin(L[0].umriss, 5, 10), JSON.stringify(L[0].umriss));
  const M = finde([strasse, ['pflaster', hof], ['dach', halle, 0.88], ['dach', haus]], { grenze, haeuser, wege }); // prettier-ignore
  assert.deepEqual(M.map(d => d.typ).sort(), ['flaeche', 'haus'], JSON.stringify(M)); // prettier-ignore
});

test('what a yard is made of: its colour against that of the street, for the same sun lies on both', () => {
  const grau = { pflaster: 170, dach: 110, rasen: 100, baum: 60, erde: 120, wasser: 90 },
    bei = (farbe, strasse = 170, w = wege) => finde([strasse_, ['pflaster', rechteck(-12, -17.8, 24, 11.5)], ['dach', haus]], { grenze, haeuser, wege: w }, { grau: { ...grau, pflaster: strasse, hof: farbe } })[0], // prettier-ignore
    strasse_ = ['pflaster', rechteck(-30, -30, 60, 11)];
  const grauer = bei([150, 150, 148]),
    dunkel = bei([118, 117, 117]),
    sand = bei([176, 164, 146]),
    rot = bei([160, 138, 130]);
  assert.deepEqual([grauer.belag, dunkel.belag, sand.belag, rot.belag], [undefined, 'asphalt', 'kies', undefined]);
  // the tone: 1 as usual, darker below; red stones are red
  assert.ok(
    grauer.ton.every(v => Math.abs(v - 1) < 0.06),
    JSON.stringify(grauer.ton)
  );
  assert.ok(rot.ton[0] > 1.1 * rot.ton[1] && rot.ton[1] >= rot.ton[2], JSON.stringify(rot.ton));
  assert.ok(Math.max(...dunkel.ton) <= 1.05);
  // no street, or one in the shade, says nothing
  assert.deepEqual([bei([118, 117, 117], 170, []), bei([118, 117, 117], 60)].map(d => [d.belag, d.ton]), [[undefined, undefined], [undefined, undefined]]); // prettier-ignore
});

test('a car’s shadow or that of the house does not make a yard darker', () => {
  const grau = { pflaster: 170, hof: 150, dach: 110, rasen: 100, baum: 60, erde: 120, wasser: 90 },
    K = karte([['pflaster', rechteck(-30, -30, 60, 11)], ['pflaster', rechteck(-12, -17.8, 24, 11.5)], ['dach', haus]], { grau }); // prettier-ignore
  for (let y = 0; y < K.h; y++) for (let x = 0; x < K.b; x++) if (x < 60 && y > 72 && y < 96) for (const F of [K.R, K.G, K.B]) F[y * K.b + x] *= 0.35; // prettier-ignore
  const [d] = BODENFUND.finde(K, { grenze, haeuser, wege });
  assert.ok(d.ton && d.ton.every(v => Math.abs(v - 1) < 0.1), JSON.stringify(d.ton));
});

test('the sky lights what lies in the shade: its blue is no colour of stones', () => {
  // (1.1.2027: on a photo of April the yards under the trees were as blue in the garden as ponds)
  const bei = hof =>
    finde([['pflaster', rechteck(-30, -30, 60, 11)], ['pflaster', rechteck(-12, -17.8, 24, 11.5)], ['dach', haus]], { grenze, haeuser, wege }, { rot: true, unsicher: 0, grau: { pflaster: 170, dach: 110, rasen: 100, baum: 60, erde: 120, wasser: 90, hof } })[0]; // prettier-ignore
  const schatten = [[62, 82, 108], [90, 105, 128], [128, 138, 150]].map(bei); // prettier-ignore
  assert.deepEqual(schatten.map(d => [d.typ, d.belag, d.ton]), [0, 1, 2].map(() => ['flaeche', undefined, undefined])); // prettier-ignore
  // (slate and basalt are a little blue)
  const schiefer = bei([140, 144, 148]);
  assert.ok(schiefer.ton && schiefer.ton[2] > schiefer.ton[0], JSON.stringify(schiefer));
});

test('a shallow strip along the back of the house is its terrace, a narrow one a way', () => {
  const bei = tiefe => finde([strasse, ['pflaster', rechteck(-5, 3, 7, tiefe)], ['dach', haus]], { grenze, haeuser, wege }).map(d => d.art || d.typ); // prettier-ignore
  assert.deepEqual([bei(2.5), bei(2), bei(1.5)], [['terrasse'], ['terrasse'], ['weg']]); // prettier-ignore
});

test('a yard as large as a farm’s, with narrow ends: a moment’s work, and the page has its turn while it goes on', async () => {
  const grenze = [[-70, -70], [70, -70], [70, 70], [-70, 70]], // prettier-ignore
    haus = [
      [-8, -70.5],
      [8, -70.5],
      [8, 66],
      [-8, 66],
    ], // (the yard goes round it)
    K = karte([['pflaster', rechteck(-62, -62, 124, 124)], ['pflaster', rechteck(-60, 62, 1.5, 9)]], { b: 150, h: 150 }), // prettier-ignore
    o = { grenze, haeuser: [{ typ: 'haus', grundriss: haus }], wege: [] },
    t = performance.now(),
    L = BODENFUND.finde(K, o);
  assert.ok(performance.now() - t < 1500, `${Math.round(performance.now() - t)} ms`);
  assert.ok(L.length);
  let pausen = 0;
  assert.deepEqual(await BODENFUND.nebenbei(K, o, { luft: async () => void pausen++, takt: 0 }), L);
  assert.ok(pausen > 20, `${pausen}`);
});
