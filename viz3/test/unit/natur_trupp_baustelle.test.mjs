// natur-trupp: the building site is mown as long as somebody builds (gg/gg_schau_mahd.js): two metres round the building, a step round the
// stacks, never over the border of the plot, the list of the vegetation template afterwards as it was before. No browser.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window = globalThis;
const GG = new URL('../../src/gg/', import.meta.url).href,
  { GBBAU } = await import('../../src/gbau/gb_bau.js'),
  { GBWERK } = await import('../../src/gbau/gb_werk.js'),
  { GGSCHREIN: R } = await import(GG + 'gg_schau_rein.js'),
  { GGMAHD } = await import(GG + 'gg_schau_mahd.js');
const P = R.plane(GBWERK.planVon(GBBAU.build('laube', {})), { leute: 2 }),
  // the building at (4, -30), turned by 30 degrees
  W = (30 * Math.PI) / 180,
  zuOrt = (x, y) => [4 + x * Math.cos(W) - y * Math.sin(W), -30 + x * Math.sin(W) + y * Math.cos(W)],
  B = { P, zuOrt };
const drin = (L, x, y) => {
  let d = false;
  for (let i = 0, j = L.length - 1; i < L.length; j = i++)
    if (L[i][1] > y !== L[j][1] > y && x < ((L[j][0] - L[i][0]) * (y - L[i][1])) / (L[j][1] - L[i][1]) + L[i][0])
      d = !d;
  return d;
};
const gemaeht = (PP, x, y) => PP.some(L => drin(L, x, y));

test('mown: two metres round the building, a step round every stack, the saw and the table – and the ways between them', () => {
  const PP = GGMAHD.flaeche(P, zuOrt, null),
    [x0, x1, y0, y1] = P.bau;
  assert.equal(PP.length, 1);
  for (const [x, y] of [
    [x0 - 1.95, y0 - 1.95],
    [x1 + 1.95, y0 - 1.95],
    [x1 + 1.95, y1 + 1.95],
    [x0 - 1.95, y1 + 1.95],
    [0, 0],
  ])
    assert.ok(gemaeht(PP, ...zuOrt(x, y)), `(${x.toFixed(1)}, ${y.toFixed(1)}) in the meadow`);
  assert.ok(P.stapel.length > 4);
  for (const q of P.stapel) {
    const vorn = q.stell0(0, 0.75),
      hinten = q.stell0(0, -q.d - 0.7);
    assert.ok(
      gemaeht(PP, ...zuOrt(vorn[0], vorn[1])) && gemaeht(PP, ...zuOrt(hinten[0], hinten[1])),
      'a stack in the meadow'
    );
    // half way to the building
    assert.ok(gemaeht(PP, ...zuOrt(vorn[0] / 2, vorn[1] / 2)), 'through the meadow with a beam');
  }
  // not the whole garden
  const xs = PP[0].map(p => p[0]),
    ys = PP[0].map(p => p[1]);
  assert.ok(Math.max(...xs) - Math.min(...xs) < 30 && Math.max(...ys) - Math.min(...ys) < 30);
});

test('not over the border: the neighbour’s meadow stands – unless the building itself lies across it', () => {
  // a plot that ends a metre and a half behind the wall, with a corner cut out of it (not convex)
  const grenze = [
      [-40, -60],
      [8.8, -60],
      [8.8, -33],
      [8, -33],
      [8, -20],
      [8.8, -20],
      [8.8, 20],
      [-40, 20],
    ],
    PP = GGMAHD.flaeche(P, zuOrt, grenze);
  let innen = 0;
  for (let x = -12; x < 22; x += 0.37)
    for (let y = -46; y < -14; y += 0.41) {
      if (!gemaeht(PP, x, y)) continue;
      innen++;
      assert.ok(drin(grenze, x, y), `(${x.toFixed(1)}, ${y.toFixed(1)}) is not his`);
    }
  assert.ok(innen > 300, innen + ' places mown');
  // the border through the building: its two metres all the same
  const knapp = [
      [-40, -60],
      [4.5, -60],
      [4.5, 20],
      [-40, 20],
    ],
    Q = GGMAHD.flaeche(P, zuOrt, knapp);
  assert.equal(Q.length, 2);
  assert.ok(gemaeht(Q, ...zuOrt(P.bau[1] + 1.5, 0)));
  // … and wholly outside
  assert.ok(
    gemaeht(
      GGMAHD.flaeche(P, zuOrt, [
        [100, 100],
        [120, 100],
        [120, 120],
      ]),
      4,
      -30
    )
  );
});

test('told to the vegetation template and taken back: the list is the same one, with what others put into it', () => {
  let rufe = 0;
  globalThis.GRASS = { onFoot: () => rufe++ };
  const fremd = { id: 'gbau:7', k: 4 },
    KL = (globalThis.SITE_KLASSE = [fremd]);
  assert.equal(GGMAHD.an(B, null), true);
  assert.equal(globalThis.SITE_KLASSE, KL, 'the list others hold on to');
  assert.equal(KL.length, 2);
  const q = KL[1];
  assert.ok(
    q.k === 17 && q.rang > 0 && !q.nur.includes(0) && q.nur.includes(4) && q.nur.includes(18),
    JSON.stringify(q).slice(0, 120)
  );
  for (const L of q.r.PP)
    for (const [x, y] of L) assert.ok(x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1, 'the box is too small');
  // from watching to building along: not twice in it
  GGMAHD.an(B, null);
  assert.equal(KL.length, 2);
  assert.equal(GGMAHD.aus(), true);
  assert.deepEqual(KL, [fremd]);
  assert.equal(GGMAHD.aus(), false);
  assert.equal(rufe, 4, 'the template hears of every change, and only of changes');
  delete globalThis.GRASS;
  delete globalThis.SITE_KLASSE;
  GGMAHD.an(B, null);
  assert.equal(globalThis.SITE_KLASSE.length, 1, 'nobody asked for it yet');
  GGMAHD.aus();
});

test('gravel, slabs, a pond lie on the ground: no blade through them, as with the finished thing; a house on stones needs none of it', () => {
  const plan = typ => R.plane(GBWERK.planVon(GBBAU.build(typ, {})), { leute: 2 }),
    FLACH = ['kies', 'platten', 'sitzplatz', 'feuerstelle', 'teich', 'sandkasten', 'gewaechshaus'];
  for (const t of FLACH) assert.equal(GGMAHD.flach(plan(t)), true, t);
  for (const t of ['laube', 'pergola', 'holzdeck', 'schuppen']) assert.equal(GGMAHD.flach(plan(t)), false, t);
  // the finished thing keeps the grass out at two places, a house of today (pad) and another plan at others
  const L = new Map(),
    haus = { r: { c: [9, 9] }, pad: -0.1 },
    fremd = { c: [1, 1] },
    eins = { c: [4, -30] },
    zwei = { c: [4, -27] };
  L.set('gbau:1', fremd).set('gbau:7:0', eins).set('gbau:7:1', zwei);
  globalThis.SITE_KLASSE = [];
  globalThis.GRASS = {
    onFoot() {},
    footRects: () => [...[...L.values()].map(r => ({ r })), haus],
    bare: (id, r) => void (r ? L.set(id, r) : L.delete(id)),
  };
  const kahl = GGMAHD.kahl();
  assert.deepEqual(kahl, [fremd, eins, zwei]);
  // … it is hidden for the film
  L.delete('gbau:7:0');
  L.delete('gbau:7:1');
  GGMAHD.an({ P: plan('platten'), zuOrt }, null, kahl);
  assert.deepEqual([...L.values()], [fremd, eins, zwei], 'its two places stay bare, nothing else');
  GGMAHD.aus();
  assert.deepEqual([...L.values()], [fremd]);
  GGMAHD.an(B, null, kahl);
  assert.deepEqual([...L.values()], [fremd], 'a house on stones: the grass is only short');
  GGMAHD.aus();
  delete globalThis.GRASS;
  delete globalThis.SITE_KLASSE;
});
