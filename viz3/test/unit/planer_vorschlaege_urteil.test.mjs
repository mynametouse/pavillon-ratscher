// what the program's own advisers and the judge of the ready-made gardens (src/grund/entwuerfe/entw_pruef.js) say about the gardens of the design engine (viz3/src/entwurf/)
// Run: node --test viz3/test/unit/planer_vorschlaege_urteil.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DB,
  ENTWLAGE,
  GBFORM,
  GBIDEEN,
  GBREGELN,
  grundstueck,
  hol,
  ideenOrt,
  urteil,
} from './planer_entwuerfe_hilfe.mjs';
const { ENTWURF } = await hol('entwurf/entwurf.js'),
  { ENTVORLAGEN } = await hol('entwurf/entwurf_vorlagen.js'),
  { ENTDINGE } = await hol('entwurf/entwurf_dinge.js'),
  { ENTWMOTOR } = await hol('grund/entwuerfe/entw_motor.js'),
  { GBLAST } = await hol('gbau/gb_last.js'),
  { GBLASTHILF } = await hol('gbau/gb_last_hilf.js');
const ort = p => ((globalThis.GRUNDSTUECK = p), ideenOrt(p));
// the lines of a garden → the template of the library that is known by them (entwurf/entwurf_vorlagen.js)
const VORLAGE = { klar: 'modern', ernte: 'selbstversorger', wild: 'waldgarten', fluss: 'naturgarten', achse: 'bauerngarten', kreise: 'abendgarten', diagonal: 'tafelgarten' }, // prettier-ignore
  vorlage = form => ENTVORLAGEN.mitForm(ENTVORLAGEN.finde(VORLAGE[form]), form),
  entwurf = (site, form, antworten = {}, o = {}) => ENTWURF.zeichne(ENTWURF.lies(site, {}), vorlage(form), antworten, { ...ENTWMOTOR.haken(site, DB), versuche: 2, ...o }); // prettier-ignore
function garten(site, form) {
  const D = entwurf(site, form);
  return D && ENTWMOTOR.idee(D, site);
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
      // (outlines are drawn in whole centimetres: what lies less than two of them on another one only touches it)
      for (let x = B[0]; x < B[1]; x += 0.25)
        for (let y = B[2]; y < B[3]; y += 0.25)
          if (GBFORM.drin(U, x, y) && [...haus, ...(weich ? hart : [])].some(P => GBFORM.abstand(P, x, y) > 0.02)) auf += 1 / 16; // prettier-ignore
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
  [5, 'achse', 'a seat in the evening sun, though the axis ends in the shade'],
  [6, 'klar', 'a terrace at the garden door'],
  [7, 'ernte', 'room round the greenhouse'],
  [7, 'wild', 'no crown over a way'],
  [40, 'ernte', 'no terrace over the border, not by a millimetre'],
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

test('a garden reaches to the far end of a very big plot', () => {
  const bd = [[-120, -110], [120, -110], [120, 110], [-120, 110]], // prettier-ignore
    kasten = (x, y, w, d) => [[x, y, 1], [x + w, y, 1], [x + w, y + d, 1], [x, y + d, 1]], // prettier-ignore
    teile = flaechen => ENTDINGE.idee(klein(bd, flaechen)).items,
    m2 = L => L.reduce((s, it) => s + GBFORM.inhalt(GBFORM.welt(it, GBFORM.umriss(it.o.f))), 0),
    lang = L => L.reduce((s, it) => s + GBFORM.laenge(it.o.f.p), 0);
  // a bed and a way a hundred metres from the middle
  assert.ok(Math.abs(m2(teile([{ id: 'beet', art: 'beet', P: kasten(95, 88, 12, 9), m2: 108 }])) - 108) < 1);
  assert.ok(Math.abs(lang(teile([{ id: 'weg', art: 'weg', linie: [[-100, 90, 1], [-70, 100, 1]], b: 1, m2: 31 }])) - 31.6) < 0.2); // prettier-ignore
  // a meadow and a way longer than one thing can be
  const wiese = teile([{ id: 'wiese', art: 'wiese', P: kasten(-110, -100, 215, 190), m2: 215 * 190 }]);
  assert.ok(Math.abs(m2(wiese) - 215 * 190) < 40, `${m2(wiese)} statt ${215 * 190}`);
  const weg = teile([{ id: 'weg', art: 'weg', linie: [[-110, 0, 1], [-40, 10], [30, -10], [110, 0, 1]], b: 1.2, m2: 260 }]); // prettier-ignore
  assert.ok(Math.abs(lang(weg) - 222.6) < 3, `${lang(weg)}`);
  for (const it of [...wiese, ...weg]) assert.ok(it.o.f.p.every(p => Math.abs(p[0]) <= 80 && Math.abs(p[1]) <= 80));
});

test('a new way begins where the way of today ends, however wide that one is', () => {
  // a drive six metres wide that comes in at the gate and stops there
  const p = grundstueck('hof'),
    s0 = ort(p),
    g = s0.gate,
    m = GBFORM.mitte(p.grenze),
    l = Math.hypot(m[0] - g[0], m[1] - g[1]),
    an = t => [g[0] + ((m[0] - g[0]) / l) * t, g[1] + ((m[1] - g[1]) / l) * t],
    site = ort({ ...p, bestand: [...p.bestand.filter(d => d.typ !== 'weg'), { id: 'zufahrt', typ: 'weg', linie: [an(-14), an(0.6)], breite: 6, belag: 'asphalt' }] }), // prettier-ignore
    I = garten(site, 'kreise'),
    ende = an(0.6),
    n = I.items
      .filter(it => it.typ === 'weg-frei')
      .flatMap(it => [it.o.f.p[0], it.o.f.p[it.o.f.p.length - 1]].map(q => GBFORM.welt(it, [q])[0]));
  assert.ok(n.length > 1);
  const d = Math.min(...n.map(q => Math.hypot(q[0] - ende[0], q[1] - ende[1])));
  assert.ok(d < 1.2, `the nearest new way begins ${d.toFixed(1)} m from its end`);
});

test('the low hedge of the front garden stands right behind its strip to cut it from, not where a high one would', () => {
  let n = 0;
  for (const nr of ['hof', 'steil', 4, 5, 7]) {
    // (a template with a hedge one cuts)
    const site = ort(grundstueck(nr)),
      D = ENTWURF.zeichne(ENTWURF.lies(site, {}), ENTVORLAGEN.mitForm(ENTVORLAGEN.finde('familiengarten'), 'fluss'), {}, { versuche: 2 }); // prettier-ignore
    for (const h of D ? D.hecken.filter(q => q.vorn) : []) {
      n++;
      assert.ok(h.h <= 0.9 && h.b <= 0.8);
      for (const p of h.L) {
        const d = GBFORM.abstand(site.boundary, p[0], p[1]);
        assert.ok(d > 0.85 && d < 1.02, `${nr}: ${d.toFixed(2)} m`);
      }
    }
  }
  assert.ok(n > 2, `${n} low hedges`);
});

test('every hut takes the snow and the storm of the place from the start', () => {
  const da = new Set();
  for (const [nr, id, will] of [
    ['hof', 'ernte', 'gewaechs'],
    [3, 'fluss', 'pavillon'],
    [5, 'klar', 'sauna'],
    ['hof', 'wild', 'werkstatt'],
  ]) {
    // prettier-ignore
    const site = ort(grundstueck(nr));
    for (const it of ENTWMOTOR.idee(entwurf(site, id, { haus: will }), site).items) {
      const B = /^(schuppen|laube|sauna|pulthaus|gewaechshaus)$/.test(it.typ) && GBIDEEN.bau(it.typ, it.o);
      if (!B) continue;
      da.add(it.typ);
      assert.equal(GBLASTHILF.satz(GBLAST.von(B), it.typ), null, `${nr}/${id}: ${it.typ}`);
    }
  }
  for (const typ of ['gewaechshaus', 'laube', 'pulthaus', 'sauna']) assert.ok(da.has(typ), typ);
});

test('a hut somebody asks for comes smaller rather than not at all', () => {
  for (const [nr, id] of [
    [3, 'fluss'],
    [6, 'klar'],
    ['teich', 'wild'],
  ])
    // prettier-ignore
    for (const [will, typ] of [['pavillon', /^gartenlaube$/], ['sauna', /^saunahaus$/], ['werkstatt', /^(gartenhaus-pult|geraeteschuppen)$/]]) { // prettier-ignore
      const D = entwurf(ort(grundstueck(nr)), id, { haus: will }),
        b = D.bauten.find(q => typ.test(q.typ) && !/^Schuppen$/.test(q.name));
      assert.ok(b && b.w >= 2.4 && b.d >= 2, `${nr}/${id}: ${will}`);
    }
});

// one more look at a design after a hook has taken trees away: what is left has to bear by itself
test('an apple whose partner had to go gives way to a fruit that bears alone', () => {
  const site = ort(grundstueck('hof')),
    lauf = nachsehen => {
      return entwurf(site, 'ernte', {}, { abstand: undefined, licht: undefined, darf: undefined, nachsehen })
        .baeume.filter(b => b.wozu === 'obst')
        .map(b => b.id);
    },
    vorher = lauf(() => []);
  assert.ok(vorher.includes('apfel-rewena') && vorher.includes('apfel-remo'), vorher.join());
  const da = lauf(P => P.flatMap((p, i) => (p.id === 'apfel-remo' || p.id === 'apfel-topaz' ? [{ k: 'platz', i: [i] }] : []))); // prettier-ignore
  assert.ok(da.length > 0 && !da.some(id => id.startsWith('apfel-')), da.join());
});

test('a house whose door is known gets no second one made up', () => {
  const p = grundstueck('reihe'),
    h = p.bestand.find(d => d.typ === 'haus'),
    site = ort({ ...p, bestand: [{ ...h, tueren: h.tueren.filter(t => t.art === 'terrasse') }, ...p.bestand.filter(d => d.typ !== 'haus')] }); // prettier-ignore
  assert.equal(site.doors.length, 1);
  assert.equal(ENTWURF.lies(site, {}).eingang, null);
  // nobody knows a door: the wall that looks at the gate
  assert.ok(ENTWURF.lies({ ...site, doors: [] }, {}).eingang);
});

test('a table never stands on a way of today', () => {
  const p = grundstueck('reihe'),
    s0 = ort(p),
    t = s0.doors[0],
    n = [(t.ax - t.x) / 1.3, (t.ay - t.y) / 1.3],
    an = (l, q) => [t.x + n[0] * l - n[1] * q, t.y + n[1] * l + n[0] * q],
    // a way along the house, two metres from its wall
    site = ort({ ...p, bestand: [...p.bestand, { id: 'quer', typ: 'weg', linie: [an(2.2, -20), an(2.2, 20)], breite: 1.6, belag: 'kies' }] }), // prettier-ignore
    w = site.wege.find(q => q.b === 1.6);
  let n0 = 0;
  for (const id of ['klar', 'wild', 'kreise']) {
    const I = garten(site, id);
    for (const it of I ? I.items : []) {
      if (it.st !== 'terrasse' || it.typ !== 'ding') continue;
      n0++;
      const d = GBREGELN.corners(it, [-it.o.w / 2, it.o.w / 2, -it.o.d / 2, it.o.d / 2]).map(q => GBFORM.abstand(GBFORM.band(w.L, w.b).P, q[0], q[1])); // prettier-ignore
      assert.ok(Math.max(...d) < 0.02, `${id}: ${it.o.moebel[0].d} ${d.map(v => v.toFixed(2))}`);
    }
  }
  assert.ok(n0 > 0, 'somebody can sit there');
});

// ---------------- with wishes ----------------
const mit = (site, antworten, form) => entwurf(site, form, antworten);
test('the fence for a dog stands on the plot and leaves no gap but the gate', () => {
  for (const nr of [1, 3, 'teich', 'hof']) {
    const site = ort(grundstueck(nr)),
      I = ENTWMOTOR.idee(mit(site, { wer: ['hund'] }, 'klar'), site),
      Z = I.items.filter(it => it.typ === 'zaun-frei'),
      U = Z.map(it => GBFORM.welt(it, GBFORM.umriss(it.o.f)));
    for (const P of U) assert.ok(P.every(p => GBFORM.abstand(site.boundary, p[0], p[1]) > 0), `${nr}: not over the border`); // prettier-ignore
    assert.deepEqual(einwaende(I, site), [], `${nr}`);
    site.boundary.forEach((a, i) => {
      const b = site.boundary[(i + 1) % site.boundary.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let t = 0; t < l; t += 0.5) {
        const p = [a[0] + ((b[0] - a[0]) * t) / l, a[1] + ((b[1] - a[1]) * t) / l],
          nah = [...U, ...site.buildings.map(q => q.foot)].some(P => GBFORM.abstand(P, p[0], p[1]) > -0.75);
        assert.ok(nah || Math.hypot(p[0] - site.gate[0], p[1] - site.gate[1]) < 1.3, `${nr}: a gap at ${p.map(v => v.toFixed(1))}`); // prettier-ignore
      }
    });
  }
});
test('a swing has two metres free before and behind it and never goes over the sand', () => {
  for (const [nr, id] of [
    [2, 'klar'],
    [5, 'ernte'],
    [8, 'diagonal'],
    ['hof', 'kreise'],
    ['steil', 'klar'],
  ]) {
    const site = ort(grundstueck(nr)),
      I = ENTWMOTOR.idee(mit(site, { wer: ['kinder'], wofuer: ['spiel'] }, id), site),
      s = I.items.find(it => it.typ === 'schaukel'),
      sand = I.items.find(it => it.typ === 'sandkasten'),
      wo = `${nr} ${id}`;
    assert.ok(s && sand, `${wo}: sand and a swing`);
    const g = (s.az * Math.PI) / 180,
      vor = [-Math.cos(g), Math.sin(g)], // (az: where the width of a thing points)
      hart = I.items
        .filter(it => /^(platz|teich|weg)-frei$/.test(it.typ))
        .map(it => GBFORM.welt(it, GBFORM.umriss(it.o.f)));
    for (const t of [-2.8, -2, -1.2, 1.2, 2, 2.8]) {
      const p = [s.x + vor[0] * t, s.y + vor[1] * t];
      assert.ok(GBFORM.abstand(site.boundary, p[0], p[1]) > 0.4, `${wo}: ${t} m from the swing is the border`);
      assert.ok(!site.buildings.some(b => GBFORM.drin(b.foot, p[0], p[1])), `${wo}: ${t} m from the swing is a house`);
      assert.ok(!hart.some(P => GBFORM.drin(P, p[0], p[1])), `${wo}: ${t} m from the swing is paving or water`);
    }
    // the sand lies beside the swing, along its beam
    assert.ok(Math.abs((sand.x - s.x) * vor[0] + (sand.y - s.y) * vor[1]) < 0.3, `${wo}: the sand is before the swing`);
    assert.ok(Math.hypot(sand.x - s.x, sand.y - s.y) > 1.2 + sand.o.w / 2, `${wo}: the sand is under the swing`);
    assert.deepEqual(einwaende(I, site), [], wo);
  }
});
const ALT = { wer: ['alt'], wofuer: ['wasser', 'natur'] },
  HUND = { wer: ['hund'], wofuer: ['obst'] },
  GAST = { wer: ['gaeste'], wofuer: ['feuer', 'gemuese'] },
  ALLES = { wofuer: ['gemuese', 'obst', 'spiel', 'wasser', 'feuer', 'natur'], pflege: 'viel' };
test('gardens with wishes pass the advisers as those without do', () => {
  for (const [nr, id, antworten] of [
    [4, 'klar', ALT], // a wide way along a wall
    [2, 'fluss', ALT], // … and past a trunk
    [8, 'achse', ALT], // two places that meet on a slope
    [8, 'wild', ALT],
    [1, 'fluss', ALT], // a pond before the door of the garage
    [10, 'achse', HUND], // shed and compost in a narrow yard
    [10, 'klar', GAST], // a crown over the shed
    [2, 'klar', ALLES],
    ['steil', 'kreise', ALLES],
    ['hof', 'ernte', GAST],
  ]) {
    const site = ort(grundstueck(nr));
    assert.deepEqual(einwaende(ENTWMOTOR.idee(mit(site, antworten, id), site), site), [], `${nr} ${id}`);
  }
});
test('a wish comes smaller rather than not at all, and one that finds no place says why', () => {
  const RAUM = { gemuese: 'kueche', spiel: 'spiel', wasser: 'wasser', feuer: 'feuer' };
  let da = 0,
    alle = 0;
  for (const nr of [1, 4, 9, 'klein']) {
    const site = ort(grundstueck(nr)),
      g = ENTWURF.alle(ENTWURF.lies(site, {}), { wer: ['gaeste'], wofuer: Object.keys(RAUM) }, ENTWMOTOR.haken(site, DB)); // prettier-ignore
    let s;
    while (!(s = g.next()).done);
    for (const D of s.value)
      for (const [w, r] of Object.entries(RAUM)) {
        alle++;
        const schale = w === 'feuer' && D.raum.ziel && D.raum.ziel.feuerschale;
        if (D.raum[r] || schale) da++;
        else assert.ok(D.guete.maengel.some(m => { return { gemuese: /Gemüsebeet/, spiel: /Spielplatz/, wasser: /Teich/, feuer: /Feuer/ }[w].test(m); }), `${nr} ${D.K.id}: ${w} is missing without a word`); // prettier-ignore
      }
  }
  assert.ok(da / alle > 0.88, `${da} of ${alle} wishes`);
  // small children and open water: left out, but not silently
  const site = ort(grundstueck(2)),
    D = mit(site, { wer: ['kinder'], wofuer: ['wasser'] }, 'klar');
  assert.ok(!D.raum.wasser);
  assert.ok(D.guete.maengel.some(m => /kein offenes Wasser/.test(m)));
});
