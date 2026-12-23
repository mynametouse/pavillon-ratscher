// natur-sinn: kann das so stehen, laufen, wachsen? The checking tool (tools/pruef/sinn.mjs) over the whole catalogue as a fixed test: nothing of severity 1 may
// come back – a part that hangs in the air, a hot pipe on wood, a gutter without a way for the water, a door that hits something. And the other way round: a
// building and a garden made wrong on purpose must be found, or the tool itself has gone blind.
//   node --test viz3/test/unit/v25_sinn.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { bauten, dinge, ecken, garten, module, ordne, raeume, wahlen } from '../../../tools/pruef/sinn.mjs';
import { pruefeBau } from '../../../tools/pruef/stueck.mjs';
import { pruefeGarten } from '../../../tools/pruef/garten.mjs';
import { koerperDing, oben } from '../../../tools/pruef/ding.mjs';
const m = await module(),
  zeig = L => L.map(f => `${f.was}: ${f.text} [${f.wo.join(' ')}]`).join('\n'),
  offen = L => ordne(L).filter(f => !f.ok),
  kopie = x => JSON.parse(JSON.stringify(x));

test('no planned building has a fault that disturbs at once', () => {
  const L = offen(bauten(m));
  assert.equal(zeig(L.filter(f => f.lv === 1)), '');
  // gutters, steps, chimneys: solved everywhere, whatever their severity
  assert.equal(zeig(L.filter(f => ['rinne', 'stufe', 'schornstein', 'tuer', 'durchgang'].includes(f.k))), '');
});
test('a house with every roof, small, usual and large: its door opens under the gutter, its flue stands over the ridge, its porch holds', () => {
  const H = [
      'laube',
      'pulthaus',
      'blockhaus',
      'schuppen',
      'sauna',
      'sauna-veranda',
      'gewaechshaus',
      'orangerie',
      'anbau-raum',
      'werkschuppen',
    ],
    L = offen(wahlen(m, H, /giebel|traufe|klein|groß|veranda/));
  assert.equal(zeig(L.filter(f => f.lv === 1 || f.k === 'schornstein' || f.k === 'rinne')), '');
  // the eave over the door: a lower door, not one that knocks against the gutter
  const D = o => m.GBBAU.build('laube', o).doors[0];
  assert.ok(D({ first: 'traufe' }).z1 < D({}).z1 - 0.05 && D({ first: 'traufe' }).z1 > D({}).z0 + 1.8);
});
test('every machine of workshop and production tells what it draws and costs when one chooses it', () => {
  const L = m.GBKAT.TYPEN.filter(T => T.masch);
  assert.ok(L.length >= 20, 'machines ' + L.length);
  for (const T of L) {
    const z = T.masch.zeile(m.GBKAT.opts(T.id, {}));
    assert.ok(/ kg · neu .* €$/.test(z.text) && z.quelle.length > 8, `${T.id}: ${JSON.stringify(z)}`);
  }
});
test('snow slides from a smooth roof: said for the door, the bench or the way below that eave, and only then', async () => {
  const { GBTRAUFE } = await import('../../src/gbau/gb_traufe_rein.js'),
    ding = (id, typ, x, y, o = {}, art = null, name = typ) => {
      const it = { id, typ, x, y, az: 90, o },
        B = m.GBBAU.build(typ, o);
      return { ...it, B, name, art, P: m.GBREGELN.grundriss(it, B) };
    },
    sag = L => GBTRAUFE.pruefe(L).map(w => w.text);
  // shingles hold it, a gable over the door too
  assert.deepEqual(sag([ding(1, 'laube', 0, 0, { first: 'traufe' })]), []);
  assert.deepEqual(sag([ding(1, 'laube', 0, 0, { deck: 'blech' })]), []);
  assert.deepEqual(sag([ding(1, 'laube', 0, 0, { deck: 'blech', first: 'traufe' }, null, 'Laube')]), [
    'Vom Dach von „Laube“ rutscht der Schnee vor die Tür.',
  ]);
  // a bench at the long side of the glass house, one before its door
  const G = ding(1, 'gewaechshaus', 0, 0, {}, null, 'Gewächshaus'),
    [a] = m.GBREGELN.corners(G, [2.1, 2.1, 0, 0]),
    [b] = m.GBREGELN.corners(G, [0, 0, 3.4, 3.4]);
  const L = GBTRAUFE.pruefe([G, ding(2, 'gartenbank', a[0], a[1], {}, 'sitz', 'Gartenbank')]);
  assert.equal(L.length, 1);
  assert.match(L[0].text, /auf „Gartenbank“/);
  assert.match(L[0].grund, /Glas.*30 cm.* kg je Meter/);
  assert.deepEqual(sag([G, ding(2, 'gartenbank', b[0], b[1], {}, 'sitz')]), []);
});
test('a blossom is a bunch of flowers, seen from every side; the flat ones of elder and rowan are larger', async () => {
  const { GPBLFORM } = await import('../../src/gplan/gp_bluete_form.js'),
    { pos, nor, uv } = GPBLFORM.strauss(),
    n = pos.length / 9;
  assert.ok(n === 60 && nor.length === pos.length && uv.length === (pos.length / 3) * 2);
  for (let i = 0; i < n; i++) {
    const [a, b, c] = [0, 3, 6].map(k => [...pos.slice(9 * i + k, 9 * i + k + 3)]),
      u = b.map((v, k) => v - a[k]),
      w = c.map((v, k) => v - a[k]),
      q = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    assert.ok(q[0] * a[0] + q[1] * a[1] + q[2] * a[2] > 0, 'petal ' + i + ' looks outwards');
    assert.ok(Math.hypot(...b) < 1.12 && Math.hypot(...a) > 0.6);
  }
  const H = GPBLFORM.wie('holunder'),
    R = GPBLFORM.wie('hundsrose');
  assert.ok(H.s > R.s && H.f < 0.6);
  // an umbel is drawn as six small bunches within its own breadth, a rose as one
  const D = GPBLFORM.teile([1, 2, 3, H.s, '#fff', H.f]);
  assert.ok(D.length === 6 && GPBLFORM.teile([1, 2, 3, R.s, '#fff', R.f]).length === 1);
  for (const [x, y, z, s] of D)
    assert.ok(Math.hypot(x - 1, z - 3) + s < H.s * 1.2 && Math.abs(y - 2) < 0.03 && s < 0.035);
});
test('no loose thing hangs in the air', () => {
  assert.equal(zeig(offen(dinge(m)).filter(f => f.lv === 1)), '');
});
test('the ready-made corners: nothing in anything, fire away from what burns, ways and paving free', () => {
  assert.equal(zeig(offen(ecken(m)).filter(f => f.lv < 3)), '');
});
test('no furnished room has what its own adviser warns of, and no fleece under a stove', () => {
  assert.equal(zeig(offen(raeume(m))), '');
  const B = m.GBBAU.build('laube', { einr: 'winterabend' }),
    L = B.innen.liste.map(e => ({ ...e })),
    fell = L.find(e => e.d === 'schaffell'),
    ofen = L.find(e => e.d === 'kaminofen');
  assert.ok(fell && ofen);
  Object.assign(fell, { x: ofen.x + 0.2, y: ofen.y });
  assert.ok(
    m.GBINNEN.pruefe('laube', { einr: 'winterabend' }, L).some(w => w.k === 'ofen' && w.lvl === 'warn'),
    'under the stove it is said'
  );
});
test('three gardens: one gets everywhere from the gate, every way leads somewhere', () => {
  for (const id of ['abendgarten', 'landhaus', 'selbstversorger'])
    assert.equal(
      zeig(
        pruefeGarten(garten(m, id), m.site, m)
          .filter(f => f.lv < 3)
          .map(f => ({ was: id, ...f }))
      ),
      ''
    );
});

// ---------------------------------------------------------------- what is wrong is found ----------------------------------------------------------------
const falsch = (typ, tu) => {
  const B = m.GBBAU.build(typ, {}),
    C = { ...B, parts: B.parts.map(p => ({ ...p })) };
  tu(C);
  return pruefeBau(C, m.GB3D.geoOf).map(f => f.k);
};
test('the tool sees a floating part, a missing downpipe, a pipe in the wood, something before the door', () => {
  assert.ok(
    falsch('laube', B => B.parts.push({ t: 'box', m: 'holz', a: [-0.4, 0.4, 0, 0.2, 1.2, 1.3], bt: 'Brett' })).includes(
      'schwebt'
    )
  );
  assert.ok(falsch('laube', B => (B.parts = B.parts.filter(p => p.bt !== 'Fallrohr'))).includes('rinne'));
  assert.ok(falsch('sauna', B => (B.parts = B.parts.filter(p => p.bt !== 'Dachdurchführung'))).includes('heiss'));
  const vor = falsch('laube', B => {
    const d = B.doors[0],
      x = d.x + (d.dir * d.w) / 2;
    B.parts.push({ t: 'box', m: 'moebel', a: [x - 0.4, x + 0.4, d.y + 0.3, d.y + 0.7, 0, 0.9], bt: 'Kiste' });
  });
  assert.ok(vor.includes('tuer') && vor.includes('durchgang'));
});
test('the tool sees what is wrong in a garden', () => {
  const g = kopie(garten(m, 'abendgarten')),
    k = (tu, was) => {
      const h = kopie(g);
      tu(h);
      const L = pruefeGarten({ items: h.items, pflanzen: h.pflanzen }, m.site, m).map(f => f.k);
      assert.ok(L.includes(was), was + ' fehlt: ' + L);
    },
    ding = (d, x, y, az = 90) => ({ typ: 'ding', x, y, az, o: { w: 1, d: 1, moebel: [{ d, x: 0, y: 0, az: 90 }] } }),
    // the garage of today stands at 0 … 4,2 m
    weg = p => ({ typ: 'weg-frei', x: 0, y: 0, az: 90, o: { belag: 'kies', f: { p, b: 1 } } });
  k(h => h.items.push(ding('lagerfeuer', 6, 2)), 'feuer');
  k(h => h.items.push(ding('bauernstuhl', 2, 2)), 'ineinander');
  k(h => h.items.push(ding('stammbank', 2, 5.7)), 'tuer');
  k(h => h.items.push(ding('steinbank', 5.2, 2, 0)), 'blick');
  k(
    h =>
      h.items.push(
        weg([
          [-2, 2],
          [2, 2],
          [6, 2],
        ])
      ),
    'weg-wand'
  );
  k(
    h =>
      h.items.push(
        weg([
          [-9, -20],
          [-9, -16],
          [-8, -12],
        ])
      ),
    'weg-ende'
  );
  k(
    h =>
      h.pflanzen.push({ id: 'apfel-rebella', x: h.items.find(i => i.typ === 'weg-frei').x, y: 1e9 }) &&
      Object.assign(h.pflanzen.at(-1), mitte(h)),
    'im-weg'
  );
});
// a point on the longest way
function mitte(h) {
  const it = h.items.filter(i => i.typ === 'weg-frei').sort((a, b) => b.o.w - a.o.w)[0],
    L = m.GBFORM.welt(it, m.GBFORM.kurve(it.o.f.p, false, 0.3)),
    p = L[L.length >> 1];
  return { x: p[0], y: p[1] };
}

// ---------------------------------------------------------------- the repairs, each by itself ----------------------------------------------------------------
test('the insect house has a roof one could not see through from above', () => {
  const K = koerperDing(m.GGDATEN, m.K3, m.GGDATEN.byId.get('insektenhaus'));
  for (const x of [-0.35, -0.2, 0, 0.2, 0.35])
    for (const y of [-0.1, 0, 0.1]) assert.ok(oben(K, x, y) > 1.3, `offen bei ${x} ${y}`);
});
test('a shrub of today makes room for walls and paving, not for a meadow or a cable', async () => {
  const { GBSTRAUCHREIN: R } = await import('../../src/gbau/gb_strauch_rein.js'),
    P = [
      [0, 0],
      [3, 0],
      [3, 2],
      [0, 2],
    ],
    T = id => m.GBKAT.typ(id),
    geht = (typ, x, y, r = 1.6, o = {}) => R.weicht(R.art(typ, T(typ), o), P, { x, y, r });
  assert.ok(geht('laube', 1, 1) && geht('laube', 3.9, 1) && !geht('laube', 4.4, 1), 'a wall keeps the crown off');
  assert.ok(geht('platz-frei', 1, 1) && !geht('platz-frei', 3.7, 1), 'beside a seat it may stand');
  assert.ok(geht('weg-frei', 1, 1, 1.6, { belag: 'kies' }) && !geht('weg-frei', 1, 1, 1.6, { belag: 'gras' }));
  assert.ok(!geht('wiese-frei', 1, 1) && !geht('leitung', 1, 1) && !geht('insektenhotel', 1, 1));
  assert.ok(geht('hecke', 1, 1) && !geht('hecke', 3.6, 1));
  const H = R.hinweis([{ kind: 'bushA' }, { kind: 'bushA' }, { kind: 'bushC' }], 'Laube');
  assert.equal(H.text, 'Für „Laube“ weichen drei Sträucher von heute (Haselsträucher, Weißdorn).');
  assert.match(H.grund, /Oktober bis Ende Februar/);
  assert.match(R.hinweis([{ kind: 'bushD' }], 'Sauna').text, /weicht ein Strauch von heute \(Hundsrose\)/);
});
test('a footing or a tree over a cable is said, a cable that ends in the house is not', async () => {
  const { GBSPATEN } = await import('../../src/gbau/gb_spaten_rein.js'),
    r = (x0, x1, y0, y1) => [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    kabel = (von, nach) => ({
      id: 9,
      typ: 'leitung',
      x: 0,
      y: 0,
      az: 90,
      o: {
        netz: 'ac230',
        weg: 'erde',
        tief: 0.6,
        von,
        nach,
        f: {
          p: [
            [-5, 0, 1],
            [8, 0, 1],
          ],
          b: 0.1,
        },
      },
    }),
    haus = { id: 1, typ: 'laube', name: 'Laube', P: r(-2, 1, -1, 1) },
    zaun = { id: 2, typ: 'zaun-frei', name: 'Zaun', P: r(3, 3.1, -4, 4) },
    k = (items, plants) =>
      GBSPATEN.pruefe([kabel([7, 'a'], [8, 'a']), ...items], plants).map(w => w.lvl + ' ' + w.text);
  assert.deepEqual(k([haus]), ['warn Unter „Laube“ läuft das Stromkabel, 3 m lang.']);
  assert.deepEqual(k([zaun]), ['hint Unter „Zaun“ kreuzt das Stromkabel, 60 cm tief.']);
  assert.deepEqual(GBSPATEN.pruefe([kabel([1, 'a'], [8, 'a']), haus]), []);
  assert.deepEqual(k([{ ...haus, P: r(-2, 1, 2, 4) }]), []);
  assert.deepEqual(k([], [{ x: 2, y: 1.1, r: 2, tree: true, name: 'Quitte' }]), [
    'hint Quitte steht 1,1 m neben dem Stromkabel.',
  ]);
  assert.deepEqual(k([], [{ x: 2, y: 0.1, r: 2, tree: true, name: 'Quitte' }]), [
    'warn Quitte steht genau auf dem Stromkabel.',
  ]);
  assert.deepEqual(
    k(
      [],
      [
        { x: 2, y: 2.6, r: 2, tree: true, name: 'Quitte' },
        { x: 2, y: 0, r: 0.2, tree: false, name: 'Salbei' },
      ]
    ),
    []
  );
});
test('every saddle roof with gutters leads its water down on both sides, and the lists know it', () => {
  for (const typ of ['laube', 'blockhaus', 'gewaechshaus', 'orangerie', 'sitzpavillon']) {
    const B = m.GBBAU.build(typ, {}),
      n = bt => B.parts.filter(p => p.bt === bt).length;
    assert.deepEqual([n('Dachrinne'), n('Fallrohr'), n('Regentonne')], [2, 2, 4], typ);
    assert.equal(
      B.list.filter(r => r.bez.startsWith('Regentonne')).reduce((s, r) => s + r.m2, 0),
      2,
      typ
    );
  }
});
