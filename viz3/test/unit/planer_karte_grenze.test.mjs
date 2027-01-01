// Whose photo is asked for a tile of the map (src/grund/karte/luftbild.js lagen(), laender.js rund()). Up to 1 January 2027 every tile of Berlin and Bremen came twice, and as PNG:
// the outlines have no holes, so each place there lies in two states. At the Lustgarten that were 10 MB for one look at the map.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { LAND } from '../../src/grund/karte/laender.js';
import { LUFTBILD } from '../../src/grund/karte/luftbild.js';

const FOTO = LUFTBILD.lagen().find(l => l.id === 'luftbild'),
  HALB = Math.PI * 6378137,
  // the tile a place lies in, and those around it
  kachel = (lon, lat, z) => {
    const [x, y] = GRUNDGEO.merc(lon, lat),
      n = 2 ** z / (2 * HALB);
    return [Math.floor((x + HALB) * n), Math.floor((HALB - y) * n)];
  },
  rings = (lon, lat, z, r) => {
    const [x, y] = kachel(lon, lat, z),
      L = [];
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) L.push([x + i, y + j]);
    return L;
  },
  // from the lowest to the topmost: „BB jpeg, BE png“
  wer = (z, x, y) => FOTO.adressen(z, x, y).map(a => a.quelle + (/image\/png/.test(a.url) ? ' png' : ' jpeg')).join(', '), // prettier-ignore
  mitte = (z, x, y) => GRUNDGEO.kachelGrad(z, x + 0.5, y + 0.5);

test('in the middle of Berlin and of Bremen each tile is asked for once, and not as a PNG', () => {
  for (const [was, lon, lat, z, r, land] of [
    ['Lustgarten', 13.3995, 52.5186, 18, 3, 'BE'],
    ['Tiergarten', 13.3501, 52.5145, 15, 2, 'BE'],
    ['Museum am See', 13.165, 52.4286, 18, 2, 'BE'],
    ['Bürgerpark', 8.833, 53.095, 17, 2, 'HB'],
  ])
    for (const [x, y] of rings(lon, lat, z, r)) assert.equal(wer(z, x, y), land + ' jpeg', `${was} ${z}/${x}/${y}`);
});

test('most tiles of Berlin come from Berlin alone', () => {
  let n = 0,
    allein = 0;
  const [x0, y0] = kachel(13.0883, 52.6755, 16),
    [x1, y1] = kachel(13.7611, 52.3383, 16);
  for (let x = x0; x <= x1; x++)
    for (let y = y0; y <= y1; y++) {
      if (LAND.bei(...mitte(16, x, y), 0)[0] !== 'BE') continue;
      n++;
      if (wer(16, x, y) === 'BE jpeg') allein++;
    }
  assert.ok(n > 2000, n);
  assert.ok(allein > n * 0.85, `${allein} of ${n}`);
});

test('on the line between two states both are asked: the neighbour below as JPEG, the own one on top as PNG', () => {
  // the Glienicke bridge: both on Berlin's side. Brandenburg's photo has Berlin in it, so on its own side one picture is enough
  for (const [x, y] of rings(13.0903, 52.4134, 17, 1)) {
    const [land] = LAND.bei(...mitte(17, x, y), 0);
    assert.equal(wer(17, x, y), land === 'BE' ? 'BB jpeg, BE png' : 'BB jpeg');
  }
  // Mödlareuth, through which the border of Thuringia and Bavaria runs
  for (const [x, y] of rings(11.882, 50.4153, 18, 1)) {
    const [land] = LAND.bei(...mitte(18, x, y), 0);
    assert.equal(wer(18, x, y), land === 'TH' ? 'BY jpeg, TH png' : 'TH jpeg, BY png');
  }
});

test('a tile that may reach into the neighbour’s ground is asked of both, wherever it lies', () => {
  // (the outlines leave the true border by some 220 metres: they are shifted by as much here, and still no tile lacks the state that is there then)
  const R = (lon, lat) => LAND.bei(lon, lat, 0);
  let n = 0;
  for (const z of [15, 17])
    for (const [lon, lat] of [
      [13.0903, 52.4134],
      [11.882, 50.4153],
      [8.47, 49.49],
      [10.79, 53.87],
      [9.72, 53.62],
      [8.93, 53.13],
    ])
      // prettier-ignore
      for (const [x, y] of rings(lon, lat, z, 6)) {
        const da = new Set(FOTO.adressen(z, x, y).map(a => a.quelle));
        for (const [i, j] of [[0.01, 0.01], [0.99, 0.01], [0.01, 0.99], [0.99, 0.99], [0.5, 0.5]]) { // prettier-ignore
          const [a, b] = GRUNDGEO.kachelGrad(z, x + i, y + j);
          for (const [dx, dy] of [[0, 0], [0.003, 0], [-0.003, 0], [0, 0.0018], [0, -0.0018]]) { // prettier-ignore
            const [land] = R(a + dx, b + dy);
            if (!land || da.has(land) || (land === 'BE' && da.has('BB'))) continue;
            assert.fail(`${z}/${x}/${y} at ${a.toFixed(4)}, ${b.toFixed(4)}: ${land} is missing in ${[...da]}`);
          }
        }
        n++;
      }
  assert.ok(n > 1500, n);
});

test('where the country ends as well, the map below still shines through: no white JPEG at the bottom', () => {
  let weit = 0,
    innen = 0;
  // Baden, Bavaria and the lake of Constance; Palatinate, Saarland and Luxembourg
  for (const [x, y] of [...rings(9.59, 47.58, 15, 5), ...rings(6.37, 49.55, 15, 5)]) {
    const A = FOTO.adressen(15, x, y),
      ecken = km => [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => LAND.bei(...GRUNDGEO.kachelGrad(15, x + i, y + j), km).length); // prettier-ignore
    if (A.length < 2) continue;
    assert.ok(A.slice(1).every(a => /image\/png/.test(a.url)));
    if (ecken(0.4).includes(0)) (weit++, assert.match(A[0].url, /image\/png/, `${x}/${y}`));
    else if (!ecken(0).includes(0)) (innen++, assert.match(A[0].url, /image\/jpeg/, `${x}/${y}`));
  }
  assert.ok(weit > 1 && innen > 5, [weit, innen]);
});

test('what the map has to know of them: whose JPEG is white where the other one lies, and who steps in', () => {
  const [x, y] = kachel(13.3995, 52.5186, 18),
    [berlin] = FOTO.adressen(18, x, y);
  // Berlin's service does not answer: Brandenburg's photo has Berlin in it
  assert.equal(berlin.sonst.quelle, 'BB');
  assert.match(berlin.sonst.url, /geobasis-bb.*image\/jpeg/);
  assert.equal(new URL(berlin.sonst.url).searchParams.get('BBOX'), new URL(berlin.url).searchParams.get('BBOX'));
  const grenze = rings(13.0903, 52.4134, 17, 3).map(q => FOTO.adressen(17, ...q)).find(A => A.length > 1); // prettier-ignore
  assert.ok(!grenze[0].weiss, 'Brandenburg below Berlin is whole');
  const dorf = FOTO.adressen(18, ...kachel(11.882, 50.4153, 18));
  assert.ok(dorf[0].weiss);
  assert.ok(!dorf[1].weiss);
  assert.ok(!dorf[1].sonst);
});

test('the line of sources names those whose photo is on the screen', () => {
  const namen = (ort, da) => FOTO.quellen(ort, da).map(q => q.text);
  const L = { lon: 13.3995, lat: 52.5186 };
  assert.deepEqual(
    namen(L, ['BE']).map(t => /Berlin/.test(t)),
    [true]
  );
  assert.deepEqual(
    namen(L).map(t => /Geoportal Berlin/.test(t)),
    [true],
    'nothing is there yet: who is going to be asked'
  );
  assert.match(namen(L, ['BB'])[0], /GeoBasis-DE\/LGB/);
  // the state one looks at comes first, whatever came first
  const B = { lon: 13.0903, lat: 52.4134 };
  assert.match(namen(B, ['BE', 'BB'])[0], /GeoBasis-DE\/LGB/);
  assert.equal(namen(B, ['BE', 'BB']).length, 2);
});
