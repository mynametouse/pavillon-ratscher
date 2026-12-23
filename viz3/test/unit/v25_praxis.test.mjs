// v25-praxis: does it help in the real garden? What the booklet tells one to buy (gbau/gb_heft.js, gb_kauf.js), what it costs (gb_liste.js), how long it takes
// (gb_projekte.js) – read like a craftsman reads it. Pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import '../../src/gbau/gb_innen.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBKAUF } from '../../src/gbau/gb_kauf.js';
import { GBPROJ } from '../../src/gbau/gb_projekte.js';
import { GBTRUPP } from '../../src/gbau/gb_trupp.js';
import { GBWERK } from '../../src/gbau/gb_werk.js';
import { GBHEFT } from '../../src/gbau/gb_heft.js';
import { VSKERN } from '../../src/vs/vs_kern.js';

const PROBE = [
  'hochbeet',
  'gartenbank',
  'schuppen',
  'laube',
  'pergola',
  'holzdeck',
  'kompost',
  'kies',
  'grill',
  'sitzplatz',
  'sandkasten',
];
const FALL = new Map();
function fall(typ, o = {}) {
  const k = typ + JSON.stringify(o);
  if (!FALL.has(k)) {
    const B = GBBAU.build(typ, o),
      W = GBWERK.planVon(B),
      P = GBHEFT.positionen(W),
      SP = GBHEFT.saege(P);
    FALL.set(k, { B, W, P, SP, E: GBHEFT.einkauf(B, W, P, SP), roh: GBHEFT.einkauf(B, W, P, SP, { roh: true }) });
  }
  return FALL.get(k);
}
const zeilen = E => E.gruppen.flatMap(g => g.zeilen.map(z => ({ ...z, g: g.id })));

test('the small things of the steps are in the price: gravel, screws, brackets, paint – not a flat 8 %', () => {
  for (const typ of PROBE) {
    const { B, roh } = fall(typ),
      R = GBLISTE.rows(B),
      basis = [...R.holz, ...R.fl].reduce((s, r) => s + GBLISTE.preis(r, B.o)[0], 0),
      klein = zeilen(roh)
        .filter(z => z.neben)
        .reduce((s, z) => s + (z.eur || 0), 0),
      soll = klein / basis + 0.05;
    assert.ok(
      Math.abs(GBKAUF.anteil(typ) - soll) < 0.1 + soll * 0.12,
      `${typ}: the list allows ${GBKAUF.anteil(typ)} for small things, the steps ask for ${soll.toFixed(2)}`
    );
  }
  assert.ok(GBLISTE.summe(fall('schuppen').B).alles > 1700, 'a shed is not built for 1470 €');
  assert.ok(GBLISTE.summe(fall('gartenbank').B).alles >= 60, 'nor a bench of larch for 30 €');
});

test('the shopping list: the sum is the list’s, no timber twice, no door as a beam, nothing to buy that merely moves in', () => {
  for (const typ of PROBE) {
    const { E, SP, B } = fall(typ),
      Z = zeilen(E);
    assert.ok(Math.abs(E.gruppen.reduce((s, g) => s + g.eur, 0) - GBLISTE.summe(B).alles) < 0.5, typ + ': the sum');
    for (const z of Z) assert.ok(!(z.eur < 0), `${typ}: ${z.was} costs ${z.eur}`);
    for (const g of SP.gruppen)
      assert.ok(g.q[0] <= 24 && g.q[1] <= 26, `${typ}: no saw mill cuts ${g.name} (${g.pos.map(p => p.name)})`);
    for (const g of E.gruppen)
      assert.equal(new Set(g.zeilen.map(z => z.was)).size, g.zeilen.length, `${typ}: ${g.name}`);
  }
  // the planks of the raised bed: once, as one buys them
  const H = zeilen(fall('hochbeet').E).filter(z => /bohle/i.test(z.was));
  assert.equal(H.length, 1, H.map(z => z.was).join(' | '));
  assert.ok(/Lärche/.test(H[0].was) && H[0].eur > 100 && /× \d m/.test(H[0].menge));
  // spade and broom of the shed are at home, its roofing felt is bought with the overlap
  const S = zeilen(fall('schuppen').E);
  assert.ok(!S.some(z => z.g !== 'da' && /^(Spaten|Besen|Rechen|Gießkanne|× Werkzeugkasten)$/.test(z.was)));
  assert.ok(S.some(z => z.g === 'da' && /Spaten/.test(z.was)));
  const pappe = S.find(z => /^Dachpappe/.test(z.was));
  assert.ok(parseFloat(pappe.menge.replace(',', '.')) >= 6.5, pappe.menge);
  // the narrow wedges under the roof come out of the boards, not out of a board of 4 m each
  assert.ok(!fall('schuppen').SP.gruppen.some(g => g.brett && g.lfm < 700), 'a board of 4 m for two pieces of 16 cm');
});

test('everything once: a table the plan builds itself, the gravel of a place, the concrete of a foundation; no board without a price', () => {
  for (const typ of PROBE)
    for (const z of zeilen(fall(typ).E).filter(q => q.g === 'holz'))
      assert.ok(z.eur > 0.5 || /im Preis von/.test(z.genau), `${typ}: ${z.menge} ${z.was} – ${z.eur} €`);
  for (const typ of ['sitzplatz', 'pergola']) {
    const Z = zeilen(fall(typ).E);
    assert.ok(!Z.some(z => /^Tisch und zwei Bänke/.test(z.was)), typ + ': a finished set besides its timber');
    const tisch = Z.filter(z => /^(Balken 5 × [58]|Bretter 2,8 × 9) cm/.test(z.was));
    assert.equal(tisch.length, 3, typ + ': ' + tisch.map(z => z.was).join(' | '));
    assert.ok(Math.abs(tisch.reduce((s, z) => s + z.eur, 0) - 190) < 1, typ);
  }
  const mal = (typ, re) => zeilen(fall(typ).E).filter(z => re.test(z.was));
  for (const typ of ['sitzplatz', 'kies']) assert.equal(mal(typ, /^Kies/).length, 1, typ);
  assert.equal(mal('sitzplatz', /einfassung/i).length, 1);
  for (const typ of ['holzdeck', 'grill']) assert.equal(mal(typ, /^(Zement|Schotter|Kies)/).length, 0, typ);
  // … and what stands in the row of the foundation still has to be carried
  assert.ok(fall('holzdeck').E.fracht.kg > 1900 && /^Kies/.test(fall('holzdeck').E.fracht.loses));
  // as many bricks as the steps lay, bolts for every post and not only for the first
  const K = mal('grill', /^Klinker/)[0],
    S = fall('grill').W.schritte.find(q => q.material.some(m => /Klinker/.test(m)));
  assert.equal(
    parseInt(K.menge, 10),
    parseInt(
      S.material.find(m => /Klinker/.test(m)),
      10
    )
  );
  assert.equal(mal('pergola', /^Schlossschrauben/)[0].menge, '12');
});

test('how it gets here: weight, trips with the trailer, what is delivered', () => {
  const H = fall('hochbeet').E.fracht;
  assert.ok(H.kg > 800 && H.kg < 1400 && H.fahrten >= 2 && !H.liefern, JSON.stringify(H));
  const S = fall('schuppen').E.fracht;
  assert.ok(S.liefern && S.lose > 1100 && /liefern lassen/.test(S.text), S.text);
  assert.deepEqual(GBKAUF.fracht([{ was: 'Schrauben', kg: 3 }]).text, '');
  // screws: thicker, longer and stainless ones cost more; a handful still costs a pack
  assert.ok(GBKAUF.schraube('Schrauben 6 × 140', 100) < GBKAUF.schraube('Edelstahlschrauben 6 × 140', 100));
  assert.ok(GBKAUF.schraube('Schrauben 5 × 50', 4) >= 4);
});

test('list and booklet speak of the same hours', () => {
  for (const typ of [...PROBE, 'vs-melder', 'vs-regentank', 'sauna', 'gewaechshaus']) {
    const B = GBBAU.build(typ, {}),
      h = GBTRUPP.arbeit(GBWERK.planVon(B)),
      a = GBPROJ.arbeit(B);
    assert.ok(Math.abs(a - h) <= Math.max(1, h * 0.08), `${typ}: list ${a}, plan ${h.toFixed(1)}`);
  }
  const gross = GBBAU.build('schuppen', { w: 3.2, d: 2.2 });
  assert.ok(Math.abs(GBPROJ.arbeit(gross) - GBTRUPP.arbeit(GBWERK.planVon(gross))) < 14);
});

test('the raised bed holds its soil: a post at least every 1.25 m of a long side, inside the planks; soil only above the branches', () => {
  for (const w of [1.2, 2, 3]) {
    const B = GBBAU.build('hochbeet', { w }),
      P = B.parts.filter(p => /pfosten/i.test(p.bt || '')),
      vorn = P.filter(p => p.a[2] > 0).map(p => (p.a[0] + p.a[1]) / 2),
      X = vorn.sort((a, b) => a - b);
    for (let i = 1; i < X.length; i++) assert.ok(X[i] - X[i - 1] <= 1.3, `${w} m: ${X}`);
    for (const p of P)
      assert.ok(p.a[3] <= B.o.d / 2 - 0.039 && p.a[1] <= B.o.w / 2 - 0.039, 'a post stands in the plank');
  }
  const erde = GBBAU.build('hochbeet', {}).list.find(r => /^Erde/.test(r.bez));
  assert.ok(erde.m2 >= 0.7 && erde.m2 <= 0.9, 'soil ' + erde.m2);
});

test('a drip line on a rain butt with no pump: said before it is bought', () => {
  const R = (x0, x1, y0, y1) => [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    ort = {
      boundary: R(-30, 30, -30, 30),
      buildings: [{ key: 'bungalow', name: 'Bungalow', h: 3.3, foot: R(-20, -13, 5, 10) }],
      paths: [],
      trees: [],
    },
    items = [
      { id: 1, typ: 'vs-regentank', x: -8, y: 7, az: 90, o: {} },
      { id: 2, typ: 'vs-tropf', x: 0, y: -8, az: 0, o: {} },
    ];
  assert.ok(GBKAT.typ('vs-tropf'));
  items.push({ id: 3, ...VSKERN.leitung(VSKERN.netz(items, ort), 'kalt', [1, 'ab'], [2, 'zu']) });
  const N = VSKERN.netz(items, ort),
    W = VSKERN.pruefe(N).filter(w => w.wo === 2 && /Regenspeicher/.test(w.text));
  assert.equal(W.length, 1);
  assert.equal(W[0].lv, 2);
  // at the pump of today it is all right
  const M = items.slice(1, 2);
  M.push({ id: 3, ...VSKERN.leitung(VSKERN.netz(M, ort), 'kalt', ['h:pumpe', 'ab'], [2, 'zu']) });
  assert.ok(!VSKERN.pruefe(VSKERN.netz(M, ort)).some(w => /hängt nur am Regenspeicher/.test(w.text)));
});

test('paths and places: stone takes longer than bark, and gravel for a garden path is tons', () => {
  const h = (typ, belag) => {
    const B = GBBAU.build(typ, { belag });
    return GBPROJ.arbeit(B) / B.facts.grund;
  };
  assert.ok(
    h('weg-frei', 'gras') < h('weg-frei', 'mulch') &&
      h('weg-frei', 'mulch') < h('weg-frei', 'splitt') &&
      h('weg-frei', 'splitt') < h('weg-frei', 'platten')
  );
  assert.ok(h('platz-frei', 'platten') > 2 * h('platz-frei', 'kies') - 0.2);
  const f = { p: Array.from({ length: 11 }, (_, i) => [i * 4 - 20, Math.sin(i) * 1.5]), b: 1.3 },
    B = GBBAU.build('weg-frei', { belag: 'splitt', f }),
    kg = GBLISTE.rows(B).fl.reduce((s, r) => s + GBKAUF.gewicht({ was: r.bez, menge: r.m2, einheit: r.einheit }), 0);
  assert.ok(kg > 12000 && kg < 18000, Math.round(kg) + ' kg');
  assert.ok(GBPROJ.arbeit(B) > 30 && GBPROJ.arbeit(B) < 50, GBPROJ.arbeit(B) + ' h for forty metres');
  // sandstone is no sand
  assert.ok(GBKAUF.gewicht({ was: 'Decksteine Naturstein (Sandstein), 7 cm stark', menge: 6, einheit: 'm' }) > 200);
});
