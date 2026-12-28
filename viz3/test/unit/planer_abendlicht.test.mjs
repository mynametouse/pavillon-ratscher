// the evening round the houses of today (viz3/src/grund/welt/abendlicht_rein.js) and where their light comes from (viz3/src/grund/bau/bau_haus.js lichter)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GRUND } from '../../src/grund/grund_schema.js';
import { BAUHAUS } from '../../src/grund/bau/bau_haus.js';
import { ABENDLICHTREIN as A } from '../../src/grund/welt/abendlicht_rein.js';
const lade = b => GRUND.lies(readFileSync(new URL(`../../planer/beispiele/${b}.json`, import.meta.url), 'utf8')).paket;
const vor = (q, [x, y]) => {
  const w = (q.az * Math.PI) / 180;
  return (x - q.x) * Math.sin(w) + (y - q.y) * Math.cos(w); // m before the wall
};

test('by day nothing is changed, at dusk grey things are less blue and crowns lose what no sun throws on', () => {
  const tag = A.farbe({ tief: 0, blau: 0, nacht: 0 });
  assert.deepEqual([tag.bild, tag.k, tag.laub], [[1, 1, 1], 0, 1]);
  assert.equal(A.farbe({ tief: 1 }).laub, 1, 'as long as the sun shines the leaves throw it on');
  const blau = A.farbe({ blau: 1 });
  assert.ok(blau.bild[0] > blau.bild[1] && blau.bild[1] > blau.bild[2], 'warmer');
  assert.ok(blau.schatten[2] <= 1.1 && blau.laub < 0.6);
  let vorher = 1;
  for (let k = 0; k <= 1; k += 0.1) {
    const { laub, k: wie } = A.farbe({ blau: k, nacht: 1 - k });
    assert.ok(laub >= 0.4 && laub <= 0.5 && Math.abs(wie - 1) < 1e-9, `${k}: ${laub}`);
    const { laub: l } = A.farbe({ nacht: k });
    assert.ok(l <= vorher, 'darker and darker');
    vorher = l;
  }
});

test('the light of a window lies before its wall, wider and further off the bigger and higher it is', () => {
  const q = { x: 10, y: 20, az: 135, breite: 1.2, unten: 0.9, oben: 2.2, licht: true };
  const F = A.flecken(q);
  assert.equal(F.length, 1);
  assert.equal(F[0].feld, 0);
  const P = F[0].N.flat();
  assert.ok(
    P.every(p => vor(q, p) > 0.1),
    'none of it in the house'
  );
  const b = r => Math.hypot(r[0][0] - r.at(-1)[0], r[0][1] - r.at(-1)[1]);
  assert.ok(b(F[0].N.at(-1)) > b(F[0].N[0]), 'it opens');
  const fern = A.flecken(q, true)[0].N,
    ecken = N => [N[0][0], N[0].at(-1), N.at(-1)[0], N.at(-1).at(-1)];
  assert.deepEqual(ecken(fern), ecken(F[0].N), "a neighbour's: the same outline");
  assert.ok((fern.length - 1) * (fern[0].length - 1) * 2 <= 12, 'in few triangles');
  const hoch = A.flecken({ ...q, unten: 2.6, oben: 3.9 })[0];
  assert.ok(
    vor(q, hoch.N[0][0]) > vor(q, F[0].N[0][0]) + 1 && hoch.stark < 0.5 * F[0].stark,
    'from upstairs: further off, weaker'
  );
  assert.ok(P.every(p => p[2] >= 0 && p[2] <= 1 && p[3] >= 0 && p[3] <= 1));
});

test('the lamp beside a door lights the wall as far as the wall goes, and not above the canopy', () => {
  const q = { x: 0, y: 0, az: 180, breite: 1.1, unten: 0.2, oben: 2.4, tuer: true, lampe: { ort: [0.9, 0, 2.3], wand: [-3, 0.6, 5], schirm: [-1.8, 0.25, 0.3] } }; // prettier-ignore
  const { F } = A.schimmer(q),
    R = F.map(([x, y, z]) => [x - 0.9, z - 2.3, -y]);
  assert.deepEqual(
    R[0].map(v => +v.toFixed(3)),
    [0, 0, 0.04]
  );
  for (const [s, h, v] of R) {
    assert.ok(Math.hypot(s, h) < 1.601 && Math.abs(v - 0.04) < 1e-9);
    assert.ok(s < 0.601, 'not beyond the corner of the house');
    if (s > -1.8 && s < 0.25) assert.ok(h < 0.301, `above the canopy at ${s}: ${h}`);
  }
  assert.ok(R.some(([s, h]) => s > 0.5 && h > 0.6), 'beside the canopy it goes up'); // prettier-ignore
  // a fan: every triangle is seen from outside
  for (let i = 1; i + 1 < R.length; i++) {
    const [a, b] = [R[i], R[i + 1]];
    assert.ok(a[0] * b[1] - a[1] * b[0] > -1e-9, `triangle ${i} looks into the house`);
  }
  assert.equal(R.length > 36, true);
  // without a lamp: only what the panes let through, weaker
  const mit = A.flecken(q)[0],
    ohne = A.flecken({ ...q, lampe: undefined })[0];
  assert.ok(mit.feld === 2 && ohne.feld === 2 && ohne.stark < 0.7 * mit.stark);
  for (const n of [mit, ohne]) assert.ok(n.N.flat().every(p => vor(q, p) > 0.02), 'before the wall'); // prettier-ignore
});

for (const b of ['eben', 'hang', 'l-form'])
  test(`${b}: the houses say where their light comes from`, () => {
    const p = lade(b),
      hoehe = GRUND.hoehe(p),
      H = { hoehe, land: p.ort.bundesland, paket: p, fein: true },
      haus = p.bestand.find(d => d.typ === 'haus' && d.funktion === 'wohnhaus'),
      { lichter, tueren, fuss } = BAUHAUS.netz(haus, H).daten,
      tuer = lichter.filter(q => q.tuer);
    assert.ok(lichter.length > tuer.length, 'a lit window of the ground floor');
    assert.equal(tuer.length, tueren.filter(t => t.art === 'tuer').length);
    for (const q of lichter) {
      assert.ok(q.unten <= 3.2 && q.oben > 0.6 && q.breite > 0.2);
      const w = (q.az * Math.PI) / 180;
      assert.equal(BAUHAUS.offen(haus), false);
      assert.ok(Number.isFinite(hoehe(q.x + Math.sin(w), q.y + Math.cos(w))));
    }
    const l = tuer[0].lampe;
    assert.ok(l, 'a lamp beside the front door');
    assert.ok(
      Math.hypot(l.ort[0] - tuer[0].x, l.ort[1] - tuer[0].y) < 1.6 && l.ort[2] > fuss + 1.5 && l.ort[2] < fuss + 3.5
    );
    assert.ok(l.wand[0] < 0 && l.wand[1] > 0 && l.wand[2] > 0);
    // from across the street: the same windows, no lamp
    const fern = BAUHAUS.netz(haus, { ...H, fein: false, fern: true }).daten.lichter;
    assert.ok(fern.length === lichter.length && fern.every(q => !q.lampe));
  });
