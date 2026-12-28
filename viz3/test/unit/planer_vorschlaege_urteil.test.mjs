// what the program's own advisers and the judge of the ready-made gardens (src/grund/entwuerfe/entw_pruef.js) say about the gardens of the design engine (viz3/src/entwurf/)
// Run: node --test viz3/test/unit/planer_vorschlaege_urteil.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DB, ENTWLAGE, GBFORM, GBIDEEN, grundstueck, hol, ideenOrt, urteil } from './planer_entwuerfe_hilfe.mjs';
const { ENTWURF } = await hol('entwurf/entwurf.js'),
  { ENTDINGE } = await hol('entwurf/entwurf_dinge.js'),
  { ENTWMOTOR } = await hol('grund/entwuerfe/entw_motor.js');
const ort = p => ((globalThis.GRUNDSTUECK = p), ideenOrt(p));
function garten(site, nur) {
  const g = ENTWURF.alle(ENTWURF.lies(site, {}), {}, { ...ENTWMOTOR.haken(site, DB), nur });
  let s;
  while (!(s = g.next()).done);
  return s.value[0] && ENTWMOTOR.idee(s.value[0], site);
}
// (what the law allows is no objection, even when the adviser says so; beds as low as these get sun on both sides whichever way they lie, and a narrow strip leaves no choice)
const ERLAUBT = new Set(['hecke-grenze', 'grenze-ok', 'beet-sonne']),
  einwaende = (I, site) => [
    ...GBIDEEN.pruefe(I, site, ENTWLAGE.recht(DB, site.land), {}).filter(w => !w.ok && !ERLAUBT.has(w.k)).map(w => w.text), // prettier-ignore
    ...urteil(I, site).fehler.filter(q => q.art !== 'berater').map(q => q.text), // prettier-ignore
  ];

test('what is new ends at the walls, the paving and the ways of today, whatever shape they have', async () => {
  // a park with a ring of ways and a round place in the middle of its lawns
  const p = grundstueck('hof'),
    K = GBFORM.kasten(p.grenze),
    M = GBFORM.mitte(p.grenze),
    r = Math.min(K[1] - K[0], K[3] - K[2]) * 0.22,
    ring = Array.from({ length: 25 }, (_, i) => [
      M[0] + Math.cos((i * Math.PI) / 12) * r,
      M[1] + Math.sin((i * Math.PI) / 12) * r,
    ]),
    rund = Array.from({ length: 16 }, (_, i) => [
      M[0] + Math.cos((i * Math.PI) / 8) * 3,
      M[1] + Math.sin((i * Math.PI) / 8) * 3,
    ]);
  const q = {
      ...p,
      bestand: [
        ...p.bestand,
        { id: 'ring', typ: 'weg', linie: ring, breite: 1.8, belag: 'kies' },
        { id: 'rund', typ: 'flaeche', art: 'hof', umriss: rund },
      ],
    },
    site = ort(q);
  assert.ok(site.wege.length > 1 && site.belag.length > 1, 'they are read');
  const hart = [
      ...site.belag.map(b => b.P),
      ...site.wege.map(w => GBFORM.band(GBFORM.kurve(w.L.map(a => [a[0], a[1], 1]), false, 0.3), w.b).P), // prettier-ignore
    ],
    haus = site.buildings.map(b => b.foot);
  const da = new Map();
  let n = 0;
  await ENTWMOTOR.lauf(site, { db: DB }, z => (z.karten || []).forEach(k => da.set(k.id, k)));
  for (const k of da.values())
    for (const it of k.idee.items) {
      if (!it.o.f || !it.o.f.zu) continue;
      const weich = /^(rasen|wiese|beet|teich)-frei$/.test(it.typ),
        U = GBFORM.welt(it, GBFORM.umriss(it.o.f)),
        B = GBFORM.kasten(U);
      let auf = 0;
      for (let x = B[0]; x < B[1]; x += 0.25)
        for (let y = B[2]; y < B[3]; y += 0.25)
          if (GBFORM.drin(U, x, y) && [...haus, ...(weich ? hart : [])].some(P => GBFORM.drin(P, x, y))) auf += 1 / 16;
      assert.ok(auf < 0.35, `${k.id}: ${it.typ} ${it.st} ${auf.toFixed(1)} m² auf dem, was da ist`);
      n++;
    }
  assert.ok(n > 10, `${n} areas`);
});

for (const [n, id, was] of [
  ['reihe', 'klar', 'compost at least a metre from the border'],
  ['steil', 'ernte', 'berries only where they get sun'],
  ['hof', 'ernte', 'fruit only where it gets sun'],
  ['hof', 'wild', 'a hazel only near a second one'],
  ['teich', 'fluss', 'no crown over the fire'],
  ['teich', 'achse', 'no way through the pond'],
  [2, 'ernte', 'berries only where they get sun'],
  [3, 'klar', 'no way through a corner of the house'],
  [3, 'kreise', 'crowns with room for each'],
  [5, 'fluss', 'the fire with room to the border and to trees'],
  [6, 'klar', 'a terrace at the garden door'],
  [7, 'ernte', 'room round the greenhouse'],
  [7, 'wild', 'no crown over a way'],
])
  test(`${n}/${id}: nobody objects (${was})`, () => {
    const site = ort(grundstueck(n)),
      I = garten(site, id);
    assert.ok(I, 'it finds room');
    assert.deepEqual(einwaende(I, site), []);
  });

test('several houses on one plot: the garden begins at the one that is the house', () => {
  const p = grundstueck('hof'),
    K = GBFORM.kasten(p.grenze),
    M = GBFORM.mitte(p.grenze),
    kasten = (x, y, w, d) => [[x, y], [x + w, y], [x + w, y + d], [x, y + d]], // prettier-ignore
    haus = (id, funktion, grundriss, art) => {
      const [a, b] = grundriss;
      return { id, typ: 'haus', funktion, grundriss, traufe: 5, first: 8, dach: 'walm', tueren: [{ x: (a[0] + b[0]) / 2, y: a[1], az: 180, art }] }; // prettier-ignore
    },
    zuerst = (...H) =>
      ort({ ...p, bestand: [...p.bestand.filter(d => d.typ !== 'haus'), ...H] }).doors.map(d => d.key)[0];
  // a villa somebody opened to the public, and the gardener's cottage with its glass door
  const villa = haus('villa', 'oeffentlich', kasten(M[0] - 9, M[1], 18, 14), 'tuer');
  assert.equal(zuerst(haus('klein', 'wohnhaus', kasten(M[0] + 14, M[1], 8, 7), 'terrasse'), villa), 'villa');
  // one that stands half on the neighbour's ground
  assert.equal(
    zuerst(
      haus('halb', 'haus', kasten(K[1] - 7, M[1], 14, 11), 'terrasse'),
      haus('ganz', 'ferienhaus', kasten(M[0] - 6, M[1], 13, 11), 'tuer')
    ),
    'ganz'
  );
  // two of a size: the one with the door into the garden. A barn is never it, however big
  assert.equal(
    zuerst(
      haus('scheune', 'scheune', kasten(M[0] - 24, M[1], 20, 12), 'terrasse'),
      haus('vorn', 'wohnhaus', kasten(M[0] + 2, M[1], 11, 10), 'tuer'),
      haus('hinten', 'wohnhaus', kasten(M[0] + 2, M[1] - 16, 10, 10), 'terrasse')
    ),
    'hinten'
  );
});

// a design as small as it can be: only what ENTDINGE reads
const klein = (boundary, flaechen, mehr = {}) => ({ K: { holz: 'natur', name: 'x', idee: 'x' }, W: {}, L: { site: { boundary, buildings: [], wege: [], belag: [], ...mehr }, gate: null, typ: { az: 0 } }, form: 'gerade', flaechen, raum: {} }); // prettier-ignore

test('a way stays where it was drawn, also past a corner of the border that points inwards', () => {
  const L = [[0, 0], [40, 0], [40, 30], [16, 30], [18.9, 10], [0, 10.2]], // prettier-ignore
    W = [[30, 6, 1], [19.1, 6, 1], [19.1, 4, 1]], // prettier-ignore
    weg = bd => {
      const it = ENTDINGE.idee(klein(bd, [{ id: 'weg', art: 'weg', linie: W, b: 1, m2: 12 }])).items[0];
      return GBFORM.welt(it, it.o.f.p).map(p => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]);
    };
  for (const bd of [L, L.slice().reverse(), [...L.slice(3), ...L.slice(0, 3)]])
    assert.deepEqual(weg(bd), W.map(p => p.slice(0, 2))); // prettier-ignore
  // … and one that comes too near moves in by just as much as it takes
  const it = ENTDINGE.idee(klein(L, [{ id: 'weg', art: 'weg', linie: [[2, 9.9, 1], [12, 9.9, 1]], b: 1, m2: 10 }])).items[0]; // prettier-ignore
  for (const p of GBFORM.welt(it, it.o.f.p)) assert.ok(Math.abs(GBFORM.abstand(L, p[0], p[1]) - 0.58) < 0.06, `${p}`);
});

test('a big lawn with a ragged edge keeps its size, cut by the ways of today or not', () => {
  // a comb of three hundred points: more than a thing can have
  const P = [],
    bd = [[-60, -40], [60, -40], [60, 40], [-60, 40]]; // prettier-ignore
  for (let i = 0; i < 75; i++) P.push([-45 + i * 1.2, i % 2 ? 24 : 25.5, 1], [-44.4 + i * 1.2, i % 2 ? 24 : 25.5, 1]);
  for (let i = 74; i >= 0; i--) P.push([-44.4 + i * 1.2, i % 2 ? -24 : -25.5, 1], [-45 + i * 1.2, i % 2 ? -24 : -25.5, 1]); // prettier-ignore
  const m2 = L => L.reduce((s, it) => s + GBFORM.inhalt(GBFORM.welt(it, GBFORM.umriss(it.o.f))), 0),
    soll = GBFORM.inhalt(P),
    rasen = mehr => ENTDINGE.idee(klein(bd, [{ id: 'mitte', art: 'rasen', P, m2: soll }], mehr)).items;
  assert.ok(Math.abs(m2(rasen()) - soll) < soll * 0.05, `${m2(rasen())} statt ${soll}`);
  const ring = Array.from({ length: 41 }, (_, i) => [30 * Math.cos((i * Math.PI) / 20), 14 * Math.sin((i * Math.PI) / 20)]), // prettier-ignore
    mit = rasen({ wege: [{ L: ring, b: 2 }] }),
    band = GBFORM.inhalt(GBFORM.band(GBFORM.kurve(ring.map(p => [...p, 1]), false, 0.3), 2).P); // prettier-ignore
  assert.ok(mit.length >= 2 && mit.every(it => it.o.f.p.length <= 80), `${mit.map(it => it.o.f.p.length)}`);
  assert.ok(Math.abs(m2(mit) - (soll - band)) < soll * 0.05, `${m2(mit)} statt ${soll - band}`);
});
