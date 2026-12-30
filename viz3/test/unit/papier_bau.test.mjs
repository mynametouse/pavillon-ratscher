// the garden on paper: the order of the work, its months, what to do before, the work of a year (gg/gg_papier_bau.js)
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window = globalThis;
const { GGPAPIERBAU: BAU } = await import('../../src/gg/gg_papier_bau.js');
const { GGPAPIERREIN: R } = await import('../../src/gg/gg_papier_rein.js');
const { GGPAPIERBLATT: BLATT } = await import('../../src/gg/gg_papier_blatt.js');
const Q = (x, y, w, d) => [[x, y], [x + w, y], [x + w, y + d], [x, y + d]]; // prettier-ignore
let id = 0;
const ding = (typ, gruppe, name, std, eur, o = {}) => ({ id: ++id, typ, gruppe, name, kind: 'klein', P: Q(id * 3, 2, 2.4, 2), m2: 4.8, w: 2.4, d: 2, h: 1, jahr: 2026, fertig: false, eur, eigen: eur, std, flaeche: true, ...o }); // prettier-ignore
const garten = (dinge, gehoelze = [], o = {}) => ({
  name: 'Probe',
  entwurf: 'A',
  titel: 'Naturgarten',
  tag: '2026-12-30',
  grenze: Q(0, 0, 60, 30),
  haus: [{ name: 'Haus', nachbar: false, weg: false, h: 6, P: Q(4, 20, 9, 7) }],
  alt: { flaechen: [], wege: [] },
  baeume: [],
  dinge,
  gehoelze,
  arten: {},
  einkauf: { eur: 100, fracht: '', gruppen: [{ id: 'lose', name: 'Erde, Kies und Steine', wo: 'Kieswerk', eur: 500, zeilen: [{ was: 'Schotter 0/32', menge: 12, einheit: 'm³', eur: 500, fuer: [], laengen: [] }] }] }, // prettier-ignore
  bestellen: { fest: [{ was: 'Schotter 0/32', menge: 12, einheit: 'm³' }] },
  jahre: [],
  umbau: [],
  heute: 2026,
  summe: { eur: 100, eigen: 100, std: 100 },
  hinweise: [],
  hoehen: [],
  quellen: [],
  amt: 'das Bauamt',
  ...o,
});
const alles = () => [
  ding('boden-eben', 'Gelände und Stufen', 'Ebene Fläche', 30, 100),
  ding('strom-kabel', 'Technik', 'Kabel', 8, 90),
  ding('platz-frei', 'Wege und Plätze', 'Kiesplatz', 40, 300),
  ding('weg-frei', 'Wege und Plätze', 'Gemähter Pfad', 1, 0),
  ding('laube', 'Bauten', 'Laube', 90, 3000, { kind: 'bau', flaeche: false }),
  ding('hochbeet', 'Beete, Rasen und Wiesen', 'Hochbeet', 14, 200, { flaeche: false }),
  ding('beet-frei', 'Beete, Rasen und Wiesen', 'Schmetterlingsbeet', 20, 400),
  ding('wiese-frei', 'Beete, Rasen und Wiesen', 'Blumenwiese', 25, 80),
  ding('teich-frei', 'Teich und Bach', 'Naturteich', 50, 900),
  ding('hecke-frei', 'Zaun, Hecke, Mauer', 'Blütenhecke', 6, 200, { linie: true }),
  ding('zaun-frei', 'Zaun, Hecke, Mauer', 'Staketenzaun', 10, 300, { linie: true, flaeche: false }),
  ding('mauer-frei', 'Zaun, Hecke, Mauer', 'Trockenmauer', 40, 700, { linie: true, flaeche: false }),
  ding('ding', 'Licht und Kleines', 'Laterne', 1, 30, { flaeche: false }),
];
const baum = (key, o = {}) => ({ key, name: key, latein: '', wuchs: 'baum', x: 30, y: 10, h: 5, w: 4, bl: null, ernte: [8, 9], pflanz: [10, 4], immer: false, eur: 60, jahr: 2026, fest: false, ...o }); // prettier-ignore

test('every thing has its step, and none is lost or counted twice', () => {
  const D = garten(alles(), [baum('Kornelkirsche'), baum('Salbei', { wuchs: 'kraut', ernte: null })]),
    Z = R.sorten(D),
    A = BAU.plan(D, Z);
  assert.deepEqual(A.L.map(s => s.id), ['erde', 'technik', 'fest', 'teich', 'bau', 'gehoelz', 'stauden', 'saat', 'fertig']); // prettier-ignore
  const wo = n => A.L.find(s => s.Z.some(z => z.name === n)).id;
  for (const [n, s] of Object.entries({ Trockenmauer: 'fest', Staketenzaun: 'bau', Blütenhecke: 'gehoelz', Hochbeet: 'bau', 'Gemähter Pfad': 'saat', Kornelkirsche: 'gehoelz', Salbei: 'stauden', Laube: 'bau', Laterne: 'fertig' })) assert.equal(wo(n), s, n); // prettier-ignore
  assert.equal(
    A.L.reduce((n, s) => n + s.Z.length, 0),
    Z.dinge.length + Z.gehoelze.length
  );
  assert.equal(
    Math.round(A.L.reduce((n, s) => n + s.eur, 0)),
    Math.round(D.dinge.reduce((n, d) => n + d.eur, 0) + 120)
  );
  assert.equal(A.L.find(s => s.id === 'fest').kauf[0].was, 'Schotter 0/32');
});
test('the order of the trade: each step in its months, after what has to be finished before, never more hours than hands', () => {
  for (const tag of ['2026-12-30', '2026-06-15', '2026-09-01', '2027-03-20'])
    for (const leute of [1, 2, 5]) {
      const D = garten(alles(), [baum('Apfel')], { tag, leute }),
        A = BAU.plan(D, R.sorten(D)),
        n = new Map();
      for (const s of A.L) {
        assert.ok(s.da && s.da.length, `${tag} ${s.id} never comes`);
        for (const q of s.da) {
          const m = BAU.wann(A.start, q).monat;
          assert.ok(s.m.some(([a, b]) => (a <= b ? m >= a && m <= b : m >= a || m <= b)), `${tag}: ${s.id} in month ${m}`); // prettier-ignore
          n.set(q, (n.get(q) || 0) + 1);
        }
        for (const v of s.nach) {
          const w = A.L.find(q => q.id === v);
          if (w) assert.ok(w.bis <= s.von, `${tag} ${s.id} begins before ${v} is finished`);
        }
      }
      assert.equal(A.ende, Math.max(...A.L.map(s => s.bis)));
      assert.ok(A.monate > A.ende && A.monate % 6 === 0);
      assert.match(A.satz, /^(Allein|Zu zweit|Zu fünft) /);
    }
  const lang = l => ((D => BAU.plan(D, R.sorten(D)).ende))(garten(alles(), [], { leute: l })); // prettier-ignore
  assert.ok(lang(1) > lang(4), 'four are done sooner than one');
});
test('what is built already asks for nothing; an empty garden has no timetable', () => {
  const D = garten(alles().map(d => ({ ...d, fertig: true })));
  assert.equal(BAU.plan(D, R.sorten(D)), null);
  const nur = garten([ding('hochbeet', 'Beete, Rasen und Wiesen', 'Hochbeet', 14, 200, { flaeche: false })]),
    A = BAU.plan(nur, R.sorten(nur));
  assert.equal(A.L[0].name, 'Hochbeete');
  assert.match(A.satz, /wenigen Samstagen/);
});
test('before the first spade: what the garden asks for, and nothing else', () => {
  const kopf = D => BAU.plan(D, R.sorten(D)).vorher.map(q => q[0]);
  assert.deepEqual(kopf(garten(alles(), [baum('Apfel')])), [
    'Abstecken',
    'Leitungen',
    'Genehmigung',
    'Hecken',
    'Lieferung',
  ]);
  assert.deepEqual(kopf(garten([ding('beet-frei', 'Beete, Rasen und Wiesen', 'Schmetterlingsbeet', 20, 400)], [], { einkauf: { gruppen: [] } })), ['Abstecken']); // prettier-ignore
  assert.ok(kopf(garten(alles(), [], { baeume: [[3, 3, 2, 6, 0, true]] })).includes('Fällen'));
});
test('the year: only the work there is, each in its months, in the order of the year', () => {
  const D = garten(alles(), [baum('Apfel')]),
    L = BAU.pflege(D, R.sorten(D)),
    W = L.map(q => q.was);
  for (const w of ['Beete jäten', 'Wiese mähen', 'Teich', 'Obstbäume schneiden', 'Gemüse säen und pflanzen']) assert.ok(W.includes(w), w); // prettier-ignore
  assert.ok(!W.includes('Rasen mähen') && !W.includes('Schnitthecke in Form schneiden'));
  for (const q of L) assert.ok(q.m.every(([a, b]) => a >= 1 && b <= 12 && a <= b) && /[.!?]$/.test(q.wie), q.was);
  const erst = L.map(q => Math.min(...q.m.map(m => m[0])));
  assert.deepEqual(
    erst,
    erst.slice().sort((a, b) => a - b)
  );
});
test('the sheets: idea, timetable, year – whole sentences, no holes', () => {
  const D = garten(alles(), [baum('Apfel')], { idee: { name: 'Naturgarten', satz: 'Ein Teich & eine Wiese.', warum: [{ was: 'Terrasse', m2: 33, satz: 'Direkt an der Tür.' }, { was: 'Ohne Fläche', satz: 'Auch das geht.' }] } }), // prettier-ignore
    h = BLATT.heft(D, BLATT.entwurf(D), {}, {});
  for (const w of ['Die Idee', 'So entsteht der Garten', 'Vor dem ersten Spatenstich', 'Das Jahr im Garten', 'Ein Teich &amp; eine Wiese.', '33\u00a0m²', 'Vorher bestellen: 12 m³ Schotter 0/32']) assert.ok(h.includes(w), w); // prettier-ignore
  assert.ok(!/undefined|NaN|\[object/.test(h.replace(/<style>[\s\S]*?<\/style>/, '')));
  const ohne = BLATT.heft(garten(alles()), BLATT.entwurf(garten(alles())), {}, {});
  assert.ok(!ohne.includes('Die Idee'), 'a garden of one’s own has no words of a template');
});

test('spread over years: every piece in its year, and a late one holds up nothing of an earlier year', () => {
  const D = garten(
    alles().map(d => (d.typ === 'platz-frei' ? { ...d, jahr: 2029 } : { ...d, jahr: 2026 })),
    []
  );
  const P = BAU.plan(D, R.sorten(D)),
    jahr = n => BAU.wann(P.start, n).jahr,
    fest = P.L.find(s => s.id === 'fest'),
    bau = P.L.find(s => s.id === 'bau');
  assert.ok(
    fest.da.some(n => jahr(n) === 2029),
    'the place of gravel waits for its year'
  );
  assert.ok(jahr(bau.von) < 2029, 'the hut does not wait for it');
  assert.ok(jahr(P.ende) === 2029 && P.satz.includes('2029') && P.satz.includes('jedes Stück in dem Jahr'), P.satz);
  assert.ok(P.monate >= 25 && P.monate % 6 === 0);
});
