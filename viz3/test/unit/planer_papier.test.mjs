// the garden on paper (gg/gg_papier_rein.js, _plan.js, _blatt.js): scales, sheets, numbers, sums. The window itself: viz3/test/planer_papier.py
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window = globalThis;
const { GGPAPIERREIN: R } = await import('../../src/gg/gg_papier_rein.js');
const { GGPAPIERPLAN: P } = await import('../../src/gg/gg_papier_plan.js');
const { GGPAPIERBLATT: B } = await import('../../src/gg/gg_papier_blatt.js');

const kasten = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; // prettier-ignore
let nr = 0;
const ding = (typ, name, gruppe, x, y, w, d, o = {}) => ({ id: 'd' + ++nr, typ, name, gruppe, kind: 'klein', P: kasten(x, y, w, d), m2: w * d, w, d, h: 0.1, jahr: 2026, stand: 'geplant', eur: 100, eigen: 60, std: 5, ...o }); // prettier-ignore
const strauch = (x, y, o = {}) => ({ key: 'aronia', name: 'Aronia', latein: 'Aronia melanocarpa', x, y, h: 2, w: 2, bl: { monate: [5, 5], farbe: '#ffffff' }, ernte: [8, 9], pflanz: [10, 3], eur: 20, jahr: 2026, ...o }); // prettier-ignore
// a garden b × h metres, its house, two beds of one kind, a path, two raised beds, a table, some bushes and a tree
function garten(b = 20, h = 40, o = {}) {
  nr = 0;
  const BEETE = 'Beete, Rasen und Wiesen',
    dinge = [
      ding('gewaechshaus', 'Gewächshaus', 'Bauten', 2, 2, 3.6, 2.6, { kind: 'haus', h: 2.4, eur: 4190 }),
      ding('platz-frei', 'Splittplatz', 'Wege und Plätze', 1, 1, 6, 5, { flaeche: true }),
      ding('weg-frei', 'Splittweg', 'Wege und Plätze', 8, 1, 1.2, 9, { flaeche: true, lang: 9, breit: 1.2 }),
      ding('weg-frei', 'Splittweg', 'Wege und Plätze', 8, 11, 1.2, 4, { flaeche: true, lang: 4, breit: 1.2 }),
      ding('stauden-frei', 'Blumenbeet', BEETE, 11, 1, 2, 4, { flaeche: true, arten: { lavendel: 12, aster: 20 } }),
      ding('stauden-frei', 'Blumenbeet', BEETE, 11, 11, 2, 3, { flaeche: true, arten: { lavendel: 8, aster: 16, unbekannt: 5 } }), // prettier-ignore
      ding('wiese-frei', 'Blumenwiese', BEETE, 11, 6, 6, 4, { flaeche: true, arten: { margerite: 900 } }),
      ding('hochbeet', 'Hochbeet', BEETE, 14, 1, 1.2, 2.4, { h: 0.45 }),
      ding('hochbeet', 'Hochbeet', BEETE, 16, 1, 1.2, 2.4, { h: 0.45 }),
      ding('ding', 'Runder Tisch', 'Zum Sitzen, Kochen, Spielen', 4, 8, 0.8, 0.8),
    ],
    gehoelze = [strauch(1.5, 9), strauch(1.5, 12), strauch(b - 1.5, h - 2), { ...strauch(9, 18), key: 'apfel', name: 'Apfel', latein: 'Malus domestica', wuchs: "baum", h: 6, w: 6, eur: 60 }]; // prettier-ignore
  return {
    name: 'Mustergarten', entwurf: 'A', titel: 'Muster', tag: '2026-12-28', grenze: kasten(0, 0, b, h),
    haus: [{ name: 'Haus', nachbar: false, h: 8, P: kasten(4, h - 12, 10, 8) }, { name: 'Nachbarhaus', nachbar: true, h: 8, P: kasten(b + 4, h - 12, 10, 8) }],
    alt: { flaechen: [{ art: 'terrasse', P: kasten(5, h - 15, 6, 3) }], wege: [{ L: [[12, h - 12], [12, h]], b: 1 }] },
    baeume: [[15, 20, 3, 8, null]], dinge, gehoelze,
    arten: { lavendel: { name: 'Lavendel', latein: 'Lavandula angustifolia', h: 0.45, bl: [[170, 220, 1]], farbe: '#7a5bb0' }, aster: { name: 'Herbst-Aster', latein: '', h: 0.7, bl: [[240, 290, 1]], farbe: '#8a7bc0' }, margerite: { name: 'Margerite', latein: '', h: 0.6, bl: [[150, 190, 1]], farbe: '#ffffff' } },
    einkauf: { eur: 454, fracht: '', gruppen: [
      { id: 'lose', name: 'Erde, Kies und Steine', wo: 'Kieswerk', eur: 230, kg: 8100, zeilen: [{ was: 'Schotter 0/32', menge: 4.52, einheit: 'm³', dazu: '', kg: 8100, eur: 230, fuer: [['Splittplatz', 1]], laengen: [] }] },
      { id: 'holz', name: 'Holz', wo: 'Holzhandel', eur: 30, kg: 0, zeilen: [{ was: 'Brett 2,2 × 14 cm, Lärche', menge: 10.8, einheit: 'm', dazu: '5 Stück, bis 2,80 m', kg: 0, eur: 30, fuer: [['Gewächshaus', 1], ['Hochbeet', 2]], laengen: [[2.8, 3], [1.2, 2]] }] },
      { id: 'pflanzen', name: 'Pflanzen und Saatgut', wo: 'Gärtnerei', eur: 194, kg: 0, zeilen: [{ was: 'Lavendel', topf: true, menge: 20, einheit: 'Stück', dazu: '9-cm-Topf', kg: 0, eur: 70, fuer: [['Blumenbeet', 2]], laengen: [] }, { was: 'Herbst-Aster', topf: true, menge: 36, einheit: 'Stück', dazu: '9-cm-Topf', kg: 0, eur: 124, fuer: [['Blumenbeet', 2]], laengen: [] }] },
    ] },
    jahre: [{ jahr: 2026, titel: '2026' }], umbau: [], heute: 2026,
    summe: { eur: 5210, eigen: 3000, holz: 30, m3: 0.03, std: 50 },
    hinweise: [], hoehen: [], hoehenWas: '', quellen: [], amt: '', ...o,
  }; // prettier-ignore
}

test('the scale is the largest that fits, and one can measure from it', () => {
  assert.equal(R.massstab(10, 10, 186, 246), 100);
  assert.equal(R.massstab(9, 12, 186, 246), 50);
  assert.equal(R.massstab(30, 40, 186, 246), 200);
  assert.equal(R.massstab(100, 80, 186, 246, R.BILD), 750);
});

test('a drawing is true to scale: a metre is as many millimetres as it says', () => {
  const D = garten(),
    E = B.entwurf(D),
    L = E.werk.L[0],
    h = P.werk(D, E.Z, L, { raster: E.werk.raster, id: 0 }),
    [, w, q] = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(h).map(Number);
  assert.ok(Math.abs(w - ((L.x1 - L.x0) * 1000) / L.m) < 0.02 && Math.abs(q - ((L.y1 - L.y0) * 1000) / L.m) < 0.02);
  assert.match(h, new RegExp(`style="width:${w}mm;height:${q}mm"`));
  // the house, ten metres wide
  const S = P.lage(L);
  assert.ok(Math.abs(S.X(14) - S.X(4) - 10000 / L.m) < 1e-9);
  // … and the bar under the title says the same
  for (const m of [50, 100, 200, 500, 1000]) {
    const b = P.balken(m),
      l = +/<text x="([\d.]+)" y="3.7">(\d+) m/.exec(b)[1],
      n = +/<text x="([\d.]+)" y="3.7">(\d+) m/.exec(b)[2];
    assert.ok(Math.abs(l - (n * 1000) / m) < 0.02, `1:${m}`);
  }
});

test('every size of garden gets sheets it fits on', () => {
  for (const [b, h, soll] of [
    [10, 17, 100],
    [17, 10, 100],
    [24, 40, 200],
    [40, 60, 200],
    [80, 100, 200],
    [160, 50, 200],
    [300, 260, 500],
  ]) {
    // prettier-ignore
    const D = garten(b, h),
      E = B.entwurf(D);
    assert.ok(E.plan.w <= B.W + 0.01 && E.plan.h <= B.H + 0.01, `${b}×${h}: the plan ${E.plan.w}×${E.plan.h}`);
    assert.ok(
      (b * 1000) / E.plan.m <= E.plan.w && (h * 1000) / E.plan.m <= E.plan.h,
      `${b}×${h}: all of it is in the plan`
    );
    assert.equal(E.werk.m, soll, `${b}×${h}: the drawing's scale`);
    assert.ok(E.werk.L.length <= 12);
    // no point of the property without a sheet: of a large garden there is one over the whole, and larger the parts with something to build
    const L = [...E.werk.L, ...(E.werk.ueber ? [E.werk.ueber] : [])];
    assert.equal(!!E.werk.ueber, E.werk.L.length < E.werk.alle.length, `${b}×${h}: a sheet over the whole`);
    if (b * h >= 8000) assert.ok(E.werk.ueber && E.werk.L.length + 1 < E.werk.alle.length, `${b}×${h}: fewer sheets than parts`); // prettier-ignore
    for (let i = 0; i <= 10; i++)
      for (let j = 0; j <= 10; j++)
        assert.ok(L.some(q => (b * i) / 10 >= q.x0 - 1e-6 && (b * i) / 10 <= q.x1 + 1e-6 && (h * j) / 10 >= q.y0 - 1e-6 && (h * j) / 10 <= q.y1 + 1e-6)); // prettier-ignore
    for (const q of L) assert.ok(((q.x1 - q.x0) * 1000) / q.m <= B.W && ((q.y1 - q.y0) * 1000) / q.m <= B.H);
  }
});

test('a large garden: the whole on one sheet, larger only where things lie close together, and nothing without its number', () => {
  const D = garten(120, 100),
    E = B.entwurf(D),
    h = B.heft(D, E, {}, {}),
    U = h.split('<section class="blatt').find(s => /Übersicht, dazu/.test(s));
  assert.ok(E.werk.L.length < E.werk.alle.length - 1, `${E.werk.L.length} of ${E.werk.alle.length} parts`);
  for (const q of E.werk.alle) assert.equal(E.werk.L.includes(q), R.dicht(D, q) >= 1);
  assert.equal(E.werk.ueber.m, 1000);
  assert.match(U, /Maßstab 1:1\.000/);
  assert.match(U, />Teil 1</);
  // a shrub far away has its number on the sheet over the whole, one on a part has it there
  const weit = E.Z.gehoelze.flatMap(z => z.L.map(g => ({ z, g }))).filter(({ g }) => !E.werk.L.some(q => g.x > q.x0 && g.x < q.x1 && g.y > q.y0 && g.y < q.y1)); // prettier-ignore
  assert.ok(weit.length, 'one shrub is far away');
  for (const { z } of weit) assert.match(U, new RegExp(`font-weight="600"[^>]*>${z.nr}</text>`));
});

test('an empty garden: three sheets, the last one to draw into, however large it is', () => {
  for (const [b, h, m] of [
    [20, 40, 200],
    [120, 100, 1000],
  ]) {
    const D = garten(b, h, { dinge: [], gehoelze: [], einkauf: { gruppen: [], fracht: '' } }),
      E = B.entwurf(D),
      d = B.heft(D, E, {}, {});
    assert.deepEqual([E.werk.L.length, E.werk.m, d.match(/<section class="blatt(?! *folge)/g).length], [1, m, 3]); // prettier-ignore
    assert.match(d, /noch nichts geplant/);
    assert.match(d, />Zum Einzeichnen</);
    assert.doesNotMatch(d, /Nichts einzuwenden|Material zum Bestellen/);
    assert.equal(d.match(/keine Rechtsberatung/g).length, 1);
  }
});

test('a narrow garden is drawn at 1:100 in two parts beside each other, a large one gets the whole sheet for its plan', () => {
  const D = garten(6.2, 34, { baeume: [], gehoelze: [strauch(1.5, 9)] });
  D.haus = [{ name: 'Haus', nachbar: false, h: 8, P: kasten(0, 19, 6.2, 9) }];
  const E = B.entwurf(D),
    [o, u] = E.werk.L;
  assert.deepEqual([E.werk.m, E.werk.L.length, E.werk.je], [100, 2, 2]);
  assert.ok(Math.abs(o.y0 - u.y1) < 1e-9);
  // cut where there is nothing or through the house of today, not through the glasshouse and the tables
  const an = R.naht(D);
  assert.ok(an.y(o.y0) <= 0.1 + 1e-9 && an.y(3) > 1, `cut at ${o.y0}: ${an.y(o.y0)}`);
  const h = B.heft(D, E, {}, {});
  assert.equal(h.match(/>Bauen und pflanzen</g).length, 1);
  assert.match(h, /<h3>Teil 1<\/h3>/);
  assert.match(h, /weiter in Teil 2/);
  assert.match(h, /weiter in Teil 1/);
  assert.doesNotMatch(h, /Teil 1 von 2/);
  // two parts too wide for one sheet have one each, and say which
  const D2 = garten(16, 34);
  D2.dinge.push(ding('hochbeet', 'Hochbeet', 'Beete, Rasen und Wiesen', 3, 30, 2, 1));
  const E2 = B.entwurf(D2);
  assert.deepEqual([E2.werk.m, E2.werk.L.length, E2.werk.je, E2.werk.ueber], [100, 2, 1, null]); // prettier-ignore
  assert.match(B.heft(D2, E2, {}, {}), /Teil 1 von 2/);
  // … and where nothing is planned in one of them, a sheet over the whole takes its place
  const E3 = B.entwurf(garten(16, 34)),
    h3 = B.heft(garten(16, 34), E3, {}, {});
  assert.deepEqual([E3.werk.L.length, E3.werk.m, E3.werk.ueber.m], [1, 100, 200]);
  assert.match(h3, /Übersicht, dazu 1 Teil im Maßstab 1:100/);
  assert.match(h3, /siehe Übersicht/);
  const G = B.entwurf(garten(85, 100));
  assert.deepEqual([G.plan.wo, G.plan.m], ['knapp', 500]);
});

test('a length is cut into pieces that fit, where a cut costs least', () => {
  assert.deepEqual(R.schnitte(0, 10, 1, 20), [0, 10]);
  assert.deepEqual(R.schnitte(0, 10, 2, 6), [0, 5, 10]);
  // a thing from 4 to 5.4
  const L = R.schnitte(0, 10, 2, 6, v => (v > 4 && v < 5.4 ? 1 : 0));
  assert.ok(L[1] >= 5.4 && L[1] <= 6, String(L));
  const M = R.schnitte(-3, 87, 4, 24, v => Math.abs(Math.sin(v)));
  assert.equal(M.length, 5);
  for (let i = 1; i < 5; i++) assert.ok(M[i] > M[i - 1] && M[i] - M[i - 1] <= 24 + 1e-6);
});

test('what a view shows: the garden or a wall', () => {
  const D = garten(20, 40),
    // from the terrace down the garden, from the garden at the house's wall
    a = R.eigen({ p: [8, 26, 1.6], b: [8, 10, 0.6], fov: 50 }, D),
    b = R.eigen({ p: [9, 25, 1.6], b: [9, 30, 1.6], fov: 50 }, D),
    c = R.eigen({ p: [10, -2, 1.6], b: [10, -20, 1], fov: 50 }, D);
  assert.ok(a.garten > 0.45 && a.wand === 0, JSON.stringify(a));
  assert.ok(b.wand > 0.6 && b.garten < 0.3, JSON.stringify(b));
  assert.deepEqual(c, { garten: 0, wand: 0 });
});

test('one number for a kind, for things and plants alike; furniture has none', () => {
  const Z = R.sorten(garten()),
    N = [...Z.dinge.filter(z => z.nr), ...Z.gehoelze].map(z => z.nr);
  assert.deepEqual(N, N.map((q, i) => i + 1)); // prettier-ignore
  assert.equal(Z.dinge.filter(z => z.name === 'Blumenbeet').length, 1);
  assert.equal(Z.dinge.find(z => z.name === 'Runder Tisch').nr, undefined);
  assert.equal(Z.gehoelze[0].name, 'Apfel');
  assert.equal(Z.gehoelze[1].n, 3);
});

test('measures as one needs them to build', () => {
  const Z = R.sorten(garten()).dinge,
    m = n => R.masse(Z.find(z => z.name === n));
  assert.equal(m('Gewächshaus'), '3,6 × 2,6 m, 2,4 m hoch');
  assert.equal(m('Splittweg'), '13 m lang in 2 Stücken, 1,2 m breit');
  assert.equal(m('Hochbeet'), '2 Stück, je 1,2 × 2,4 m, 45 cm hoch');
  assert.equal(m('Splittplatz'), '30 m²');
});

test('the fields of the grid read like a map', () => {
  const G = R.raster([0, 0, 20, 40], 200);
  assert.equal(G.s, 5);
  assert.equal(G.feld(1, 39), 'A1');
  assert.equal(G.feld(19, 1), 'D8');
  assert.deepEqual(R.felder([[11, 39], [1, 39], [2, 38], [1, 1]], G), [{ feld: 'A1', n: 2 }, { feld: 'A8', n: 1 }, { feld: 'C1', n: 1 }]); // prettier-ignore
});

test('the plants to buy: field by field they add up to the recipe; what is sown is not counted', () => {
  const D = garten(),
    S = R.stauden(D, R.sorten(D)),
    b = S.beete[0];
  assert.equal(S.beete.length, 1);
  assert.deepEqual(S.arten.map(a => [a.name, a.n]), [['Lavendel', 20], ['Herbst-Aster', 36]]); // prettier-ignore
  assert.equal(b.pflanzen, 56);
  assert.equal(b.L.reduce((s, q) => s + q.n, 0), 56); // prettier-ignore
  // as many as the pots on the list of what to buy
});

test('what to buy: the perennials in one line, trees in another, timber with its lengths; its sum is that of the list and the trees', () => {
  const D = garten(),
    M = R.bestellung(D),
    P = M.gruppen.find(g => g.id === 'pflanzen'),
    H = M.gruppen.find(g => g.id === 'holz').zeilen[0];
  assert.deepEqual(P.zeilen.map(z => [z.n, z.arten, z.liste]), [[4, 2, 'Bäume und Sträucher'], [56, 2, 'Stauden, Gräser und Kräuter']]); // prettier-ignore
  assert.equal(M.eur, 454 + 120);
  assert.deepEqual(H.laengen, [[2.8, 3], [1.2, 2]]); // prettier-ignore
  const h = B.heft(D, B.entwurf(D), {}, {});
  assert.match(h, /3\u00a0×\u00a02,80\u00a0m, 2\u00a0×\u00a01,20\u00a0m/);
  assert.match(h, /Schotter 0\/32<\/b><small>Splittplatz; 8,1\u00a0t</);
  assert.match(h, /2 Arten, die Liste steht unter „Stauden, Gräser und Kräuter“/);
  // … and without any perennials the trees have their place all the same; one that grows there already is not bought
  D.einkauf.gruppen.pop();
  D.gehoelze[0].fest = true;
  const Q = R.bestellung(D).gruppen;
  assert.deepEqual(Q.map(g => g.id), ['lose', 'holz', 'pflanzen']); // prettier-ignore
  assert.equal(Q[2].zeilen[0].n, 3);
});

test('a herb that stands alone is no shrub: a number, a table and a line of its own', () => {
  const D = garten();
  D.gehoelze.push(strauch(4, 4, { key: 'rhabarber', name: 'Rhabarber', wuchs: 'kraut', h: 1.2, eur: 9 }), strauch(5, 4, { key: 'rhabarber', name: 'Rhabarber', wuchs: 'kraut', h: 1.2, eur: 9 })); // prettier-ignore
  const Z = R.sorten(D).gehoelze,
    h = B.heft(D, B.entwurf(D), {}, {}),
    P = R.bestellung(D).gruppen.find(g => g.id === 'pflanzen').zeilen;
  assert.deepEqual(Z.map(z => [z.name, z.baum, z.kraut]).slice(-1), [['Rhabarber', false, true]]); // prettier-ignore
  assert.match(h, /1 Baum, 3 Sträucher und 2 einzelne Stauden/);
  assert.match(h, /<h2>Bäume und Sträucher<\/h2>[^]*<h3>Stauden und Kräuter, einzeln gesetzt<\/h3>[^]*Rhabarber/);
  assert.deepEqual(P.slice(0, 2).map(z => [z.name, z.n, z.eur]), [['Bäume und Sträucher', 4, 120], ['Stauden und Kräuter, einzeln gesetzt', 2, 18]]); // prettier-ignore
  assert.match(B.heft({ ...D, gehoelze: D.gehoelze.slice(-2) }, B.entwurf({ ...D, gehoelze: D.gehoelze.slice(-2) }), {}, {}), /<h2>Stauden und Kräuter, einzeln gesetzt<\/h2>/); // prettier-ignore
});

test('the groups of the first sheet add up to the whole', () => {
  const D = garten(20, 40, { umbau: [{ name: 'Haus neu streichen', eur: 900, std: 30, jahr: 2027 }] }),
    G = R.gruppen(D, R.sorten(D));
  assert.deepEqual(G.map(g => g.titel), ['Bauten', 'Zum Sitzen, Kochen, Spielen', 'Wege und Plätze', 'Beete, Rasen und Wiesen', 'Bäume und Sträucher', 'Umbau']); // prettier-ignore
  assert.equal(G.reduce((s, g) => s + g.eur, 0), 4190 + 9 * 100 + 120 + 900); // prettier-ignore
});

test('what goes is crossed out and no longer counted among what is there', () => {
  const D = garten(20, 40, { baeume: [[15, 20, 3, 8, null, true], [4, 22, 2, 6, null, false], [25, 20, 3, 8, null, false]] }); // prettier-ignore
  D.haus.push({ name: 'Schuppen', nachbar: false, weg: true, h: 2.5, P: kasten(15, 2, 3, 3) });
  const h = B.heft(D, B.entwurf(D), {}, {});
  assert.match(h, /Schon da<\/h3><p class="dazu">Haus, Terrasse, Weg und 1 Baum</);
  assert.match(h, /Kommt weg<\/h3><p class="dazu">Schuppen und 1 Baum</);
  assert.match(h, /Schuppen kommt weg/);
});

test('the picture from the air holds the whole garden', () => {
  const Q = [[0, 0, 0], [20, 0, 1], [20, 40, 3], [0, 40, 2], [4, 30, 10], [14, 36, 10]]; // prettier-ignore
  for (const az of [0, 77, 200, 311]) {
    const k = R.flug(Q, { az, el: 42, fov: 28, seite: 1.22, rand: 0.01 }),
      v = k.b.map((q, i) => (q - k.p[i]) / Math.hypot(...k.b.map((b, j) => b - k.p[j]))),
      r = [v[1], -v[0], 0].map(q => q / Math.hypot(v[0], v[1])),
      o = [r[1] * v[2] - r[2] * v[1], r[2] * v[0] - r[0] * v[2], r[0] * v[1] - r[1] * v[0]],
      mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
      ty = Math.tan((14 * Math.PI) / 180);
    let weit = 0;
    for (const q of Q) {
      const w = q.map((c, i) => c - k.p[i]),
        t = mal(w, v),
        x = Math.abs(mal(w, r) / t / (ty * 1.22)),
        y = Math.abs(mal(w, o) / t / ty);
      weit = Math.max(weit, x, y);
      assert.ok(x < 1 && y < 1, `az ${az}`);
    }
    assert.ok(weit > 0.9, 'and as near as that goes');
  }
});

test('the document says everything once and nothing broken', () => {
  for (const D of [
    garten(),
    garten(10, 17),
    garten(80, 100),
    garten(20, 40, { dinge: [], gehoelze: [], einkauf: { eur: 0, fracht: '', gruppen: [] } }),
    garten(20, 40, { grenze: [] }),
  ]) {
    // prettier-ignore
    const E = B.entwurf(D),
      h = B.heft(D, E, { titel: 'data:,', plan: 'data:,', blicke: [{ titel: 'Auf der Bank', url: 'data:,', breit: true }] }, {}); // prettier-ignore
    assert.doesNotMatch(h, /undefined|NaN|Infinity|\[object/);
    assert.ok(h.includes('Mustergarten'));
    for (const m of new Set([E.plan.m, E.werk.m])) assert.ok(h.includes(`Maßstab 1:${m}`), `1:${m} is written on it`);
    for (const z of [...E.Z.dinge.filter(q => q.nr), ...E.Z.gehoelze]) assert.ok(h.includes(`<i class="nr">${z.nr}</i>`), z.name); // prettier-ignore
  }
});

test('whose data it is, on one line: on paper „siehe Link“ becomes the address', () => {
  const q = { was: ['Gelände'], von: '© Mapterhorn', lizenz: 'offene Daten, je Land (siehe Link)', stand: '', link: 'https://www.mapterhorn.com/attribution/' }; // prettier-ignore
  assert.equal(R.quelle(q), 'Gelände: © Mapterhorn, offene Daten, je Land (mapterhorn.com/attribution)');
  assert.equal(R.quelle({ ...q, lizenz: 'open data (see link)', link: '' }), 'Gelände: © Mapterhorn, open data');
  assert.equal(R.quelle({ was: ['Luftbild', 'Flurstücke'], von: '© Amt', lizenz: 'CC BY 4.0', stand: '7.4.2024' }), 'Luftbild, Flurstücke: © Amt, CC BY 4.0, 7.4.2024'); // prettier-ignore
});

test('the drawing opens the hedge of today where its gate is: the leaf, the arc it swings along, two posts', () => {
  const D = garten(),
    hecke = { typ: 'hecke', L: [[0, 0.4], [20, 0.4]], b: 0.8 }, // prettier-ignore
    tor = { p: [9.4, 0.4], q: [10.6, 0.4], b: 0.8, zug: [[[9.45, 0.4], [9.6, 1.4], [10.1, 1.2], [10.45, 0.4]]] }, // prettier-ignore
    L = { m: 100, x0: -1, y0: -1, x1: 21, y1: 41 },
    Z = B.entwurf(D).Z,
    bild = (alt, blatt = L) => P.werk({ ...D, alt }, Z, blatt, {}),
    ohne = bild({ ...D.alt, linien: [hecke] }),
    mit = bild({ ...D.alt, linien: [hecke], tore: [tor] });
  assert.equal(bild({ ...D.alt, linien: [hecke], tore: [] }), ohne);
  const neu = /<g class="tor">.*?<\/g>/.exec(mit)[0];
  assert.equal(mit.replace(neu, ''), ohne); // (nothing else changes)
  // at 1:100 a metre is ten millimetres; the sheet begins a metre before the garden
  assert.match(neu, /M104 406L116 406/); // the gap is laid open, from post to post
  assert.match(neu, /M104.5 406L106 396/); // the leaf
  assert.equal(neu.match(/<circle/g).length, 2);
  // what lies beside this sheet is not drawn on it
  assert.doesNotMatch(bild({ ...D.alt, linien: [hecke], tore: [tor] }, { ...L, y0: 10 }), /class="tor"/);
});

test('on a phone a sheet is as wide as the screen; on a laptop it has its own size', () => {
  const B210 = (210 * 96) / 25.4;
  for (const b of [320, 375, 430, 740]) assert.ok(Math.abs(B.zoom(b) * B210 - (b - 16)) < 1, String(b));
  for (const b of [0, undefined, 1000, 1280]) assert.equal(B.zoom(b), 1);
});
