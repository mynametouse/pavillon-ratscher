// the packet of a property as the site the 3D program knows (src/grund/grund_ort.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GRUND } from '../../src/grund/grund_schema.js';
import { ortVon } from '../../src/grund/grund_ort.js';
import { ideenOrt } from '../../src/grund/grund_ideen.js';
import { GBFORM } from '../../src/gbau/gb_form.js';
const B = n => GRUND.lies(fs.readFileSync(new URL(`../../planer/beispiele/${n}.json`, import.meta.url), 'utf8')).paket;

test('the border of the packet is the border of the site, for each of the three', () => {
  for (const n of ['eben', 'hang', 'l-form']) assert.deepEqual(ortVon(B(n)).garden, B(n).grenze);
});
test('its trees come with the radius of the crown, not the diameter', () => {
  const p = GRUND.leer({ id: 'g1', name: 'Probe', ort: { lat: 51, lon: 10, land: 'DE' }, grenze: [[0, 0], [20, 0], [20, 20], [0, 20]] }); // prettier-ignore
  p.bestand = [{ id: 'baum1', typ: 'baum', x: 5, y: 6, krone: 7, hoehe: 9, art: 'apfel' }];
  p.umgebung = { radius: 100, baeume: [[40, 3, 8, 14]] };
  const S = ortVon(p);
  assert.deepEqual(S.trees[0], [5, 6, 3.5, 9, 'apple']);
  assert.deepEqual(S.trees[1].slice(0, 4), [40, 3, 4, 14]);
});
test('nothing of another garden is left: no neighbours by hand, no buildings by name, the track far away', () => {
  const S = ortVon(B('eben'));
  assert.deepEqual([S.neigh, S.bld, S.garage], [[], {}, null]);
  assert.ok(S.path.every(p => Math.hypot(...p) > 5000));
});
test('changing the site does not change the packet', () => {
  const p = B('eben'),
    S = ortVon(p);
  S.garden[0][0] += 5;
  assert.notDeepEqual(S.garden[0], p.grenze[0]);
});
test('the visitor starts inside the garden, off every wall and trunk, and looks across it', () => {
  for (const n of ['eben', 'hang', 'l-form']) {
    const p = B(n),
      { start } = ortVon(p),
      [x, y] = start.pos,
      drin = P => {
        let c = false;
        for (let i = 0, j = P.length - 1; i < P.length; j = i++)
          if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0])
            c = !c;
        return c;
      };
    assert.ok(drin(p.grenze), n + ': inside the border');
    for (const d of p.bestand) {
      if (d.typ === 'haus') assert.ok(!drin(d.grundriss), n + ': not in a house');
      if (d.typ === 'baum') assert.ok(Math.hypot(d.x - x, d.y - y) > 1, n + ': not in a tree');
    }
    // the point eight metres ahead still lies in the garden or just beyond
    const a = (start.yaw * Math.PI) / 180,
      vor = [x + Math.sin(a) * 8, y + Math.cos(a) * 8];
    assert.ok(Math.min(...p.grenze.map(q => Math.hypot(q[0] - vor[0], q[1] - vor[1]))) < 40);
    assert.ok(start.weit >= 8, n + ': a view of at least eight metres, here ' + start.weit);
  }
});
test('a fence of the packet becomes a fence of the site: wire or wood, the same line', () => {
  const S = ortVon(B('l-form')),
    z = B('l-form').bestand.find(d => d.typ === 'zaun');
  assert.deepEqual([S.zaeune.length, S.zaeune[0].kind, S.zaeune[0].pts], [1, 'wood', z.linie]);
  assert.equal(ortVon(B('eben')).zaeune[0].kind, 'mesh');
});
test("the houses come with a name the adviser can use in a sentence, the neighbours' as such, those far away not at all", () => {
  const p = B('eben'),
    S = ortVon(p),
    [a, b] = S.haeuser;
  assert.deepEqual(
    [a.key, a.name, a.g, a.gen, a.h, a.foot],
    ['haus1', 'Haus', 'n', 'des Hauses', 8.4, p.bestand[0].grundriss]
  );
  assert.deepEqual([b.name, b.g, b.gen], ['Schuppen', 'm', 'des Schuppens']);
  const n = S.haeuser.filter(h => h.nachbar);
  assert.ok(n.length >= 2 && n.length < p.umgebung.haeuser.length);
  assert.ok(n.every(h => h.name === 'Nachbarhaus' && /^nachbar\d+$/.test(h.key)));
});
test("a name of one's own brings its own article, one nobody can bend stands in quotes behind the building's word", () => {
  const haus = (name, funktion) => {
    const p = GRUND.leer({ id: 'g1', name: 'Probe', ort: { lat: 51, lon: 10, land: 'DE' }, grenze: [[0, 0], [24, 0], [24, 34], [0, 34]] }); // prettier-ignore
    p.bestand.push({ typ: 'haus', id: 'haus1', grundriss: [[4, 4], [12, 4], [12, 12], [4, 12]], traufe: 3, first: 5, dach: 'sattel', ...(name && { name }), ...(funktion && { funktion }) }); // prettier-ignore
    const [h] = ortVon(p).haeuser;
    return [h.name, h.g, h.gen];
  };
  assert.deepEqual(haus('Halle'), ['Halle', 'f', 'der Halle']);
  assert.deepEqual(haus('Atelier', 'garage'), ['Atelier', 'n', 'des Ateliers']);
  assert.deepEqual(haus('Pferdestall'), ['Pferdestall', 'm', 'des Pferdestalls']);
  assert.deepEqual(haus('Backhaus', 'schuppen'), ['Backhaus', 'n', 'des Backhauses']);
  assert.deepEqual(haus('Omas Reich', 'garage'), ['Garage „Omas Reich“', 'f', 'der Garage „Omas Reich“']);
  assert.deepEqual(haus('Große Halle'), ['Gebäude „Große Halle“', 'n', 'des Gebäudes „Große Halle“']);
  assert.deepEqual(haus('Garage', 'garage'), ['Garage', 'f', 'der Garage']);
  assert.deepEqual(haus('', 'schuppen'), ['Schuppen', 'm', 'des Schuppens']);
});
test('how far it is to the water, from its bank; without water very far', () => {
  const hang = ortVon(B('hang')),
    w = B('hang').bestand.find(d => d.typ === 'wasser'),
    [a, b] = w.linie,
    mitte = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  assert.equal(hang.wasser(...mitte), 0);
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    neben = [mitte[0] - ((b[1] - a[1]) / l) * 3, mitte[1] + ((b[0] - a[0]) / l) * 3];
  assert.ok(Math.abs(hang.wasser(...neben) - (3 - w.breite / 2)) < 0.3);
  assert.ok(ortVon(B('eben')).wasser(0, 0) > 1000);
});
test('the ways of the garden, for what keeps clear of them', () => {
  const p = B('hang');
  assert.deepEqual(ortVon(p).wege, [p.bestand.find(d => d.typ === 'weg').linie]);
});
test('one comes in at the gate: from a step outside the border, through it, and on into the garden', () => {
  for (const n of ['eben', 'hang', 'l-form']) {
    const p = B(n),
      A = ortVon(p).ankunft;
    assert.ok(!GBFORM.drin(p.grenze, ...A.vor), n + ': the first step lies outside');
    assert.ok(Math.hypot(A.vor[0] - A.tor[0], A.vor[1] - A.tor[1]) < 3, n + ': a step before the gate');
    assert.deepEqual(A.tor, ideenOrt(p).gate);
    assert.ok(A.weg.length >= 2, n);
    const e = A.weg[A.weg.length - 1];
    assert.ok(GBFORM.drin(p.grenze, ...e), n + ': the way ends in the garden');
    let l = 0;
    [A.tor, ...A.weg].forEach((q, i, L) => (l += i ? Math.hypot(q[0] - L[i - 1][0], q[1] - L[i - 1][1]) : 0));
    assert.ok(l >= 8, n + ': long enough to stand behind the gate, ' + l);
  }
});
test('without a fence, a way or a street there is a way in, too', () => {
  const p = GRUND.leer({ id: 'g1', name: 'Probe', ort: { lat: 51, lon: 10, land: 'DE' }, grenze: [[0, 0], [24, 0], [24, 34], [0, 34]] }); // prettier-ignore
  const A = ortVon(p).ankunft;
  assert.ok([...A.vor, ...A.tor, ...A.weg.flat()].every(Number.isFinite));
  assert.ok(!GBFORM.drin(p.grenze, ...A.vor) && GBFORM.drin(p.grenze, ...A.weg[A.weg.length - 1]));
});
test('one may walk round the whole property and a bit further, however large it is', () => {
  const p = B('eben'),
    S = ortVon(p),
    weit = Math.max(...p.grenze.map(q => Math.hypot(q[0] - S.mitte[0], q[1] - S.mitte[1])));
  assert.ok(S.umkreis >= weit + 20 && S.umkreis <= 112);
});
