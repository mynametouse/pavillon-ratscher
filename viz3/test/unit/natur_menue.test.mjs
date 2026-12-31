// natur-menue: the rules of windows that keep out of the way (gg/gg_fenster_rein.js – pure)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GGFREIN as F } from '../../src/gg/gg_fenster_rein.js';
import { MODGREIN as M } from '../../src/modus/modus_garten_rein.js';

test('the window opened last is on top, whatever order the modules have; what was closed is gone', () => {
  let r = F.reihe([], ['projekte']);
  r = F.reihe(r, ['luftbild', 'projekte']); // (asked in the order of the modules)
  assert.deepEqual(r, ['projekte', 'luftbild']);
  r = F.reihe(r, ['luftbild', 'gaeste', 'projekte']);
  assert.equal(r.at(-1), 'gaeste');
  r = F.reihe(r, ['luftbild', 'projekte']);
  assert.deepEqual(r, ['projekte', 'luftbild']);
  assert.deepEqual(F.reihe(r, []), []);
});

test('one place, one window: the new one takes it, a list of the bar goes with every window', () => {
  const W = [
    { id: 'projekte', platz: 'rechts' },
    { id: 'gaeste', platz: 'rechts' },
    { id: 'werkzeuge', platz: 'menue' },
    { id: 'ernte', platz: 'unten' },
  ];
  assert.deepEqual(F.weicht(W[1], W), ['projekte', 'werkzeuge']);
  assert.deepEqual(F.weicht(W[3], W), ['werkzeuge']);
  assert.deepEqual(F.weicht(null, W), []);
  // V60: a phone held upright has one place for all of them; a list only lies over the window, what has the whole screen is no neighbour, and one can say that it stays
  const N = [{ id: 'jahre', platz: 'oben' }, { id: 'bluete', platz: 'unten' }, { id: 'gast', platz: 'oben', fest: true }, { id: 'neu', platz: 'ganz' }, { id: 'liste', platz: 'menue' }, { id: 'pflege', platz: 'links' }]; // prettier-ignore
  assert.deepEqual(F.weicht(N[5], N), ['liste']);
  assert.deepEqual(F.weicht(N[5], N, true), ['jahre', 'bluete', 'liste']);
  assert.deepEqual(F.weicht(N[4], N, true), []);
  assert.deepEqual(F.weicht(N[3], N, true), ['liste']);
});

test('planning and walking remember for themselves', () => {
  assert.equal(F.welt('plan'), F.welt('vogel'));
  assert.notEqual(F.welt('fuss'), F.welt('vogel'));
});

test('the library folds when a window lies over it or the garden between the windows gets narrow (1280 × 631)', () => {
  const bib = [12, 72, 312, 617];
  assert.equal(F.eng(1280, bib, []), false);
  assert.equal(F.eng(1280, bib, [[956, 72, 1268, 600]]), false, 'the properties alone leave half of the width');
  assert.equal(F.eng(1280, bib, [[828, 68, 1268, 560]]), true, '„Plan & Listen“');
  assert.equal(F.eng(1920, bib, [[1468, 68, 1908, 700]]), false, 'a wide screen has room for both');
  assert.equal(F.eng(1280, bib, [[12, 420, 1268, 619]]), true, 'a strip over the whole width lies on it');
  // the properties have changed to the left: alone they leave half of the picture, together with „Gäste“ at the right they do not
  assert.equal(F.eng(1280, bib, [], 324), false);
  assert.equal(F.eng(1280, bib, [[896, 72, 1268, 617]], 324), true);
  assert.equal(F.eng(1000, bib, [], 324), true);
  assert.equal(F.eng(1280, bib, [[372, 72, 1220, 142]]), false, 'a low bar on top is no wall');
  assert.equal(F.eng(1280, null, [[828, 68, 1268, 560]]), false);
});

test('the properties give way to the thing, and do not hop to and fro', () => {
  const R = [956, 72, 1268, 600],
    L = [324, 72, 636, 600];
  assert.equal(F.seite('rechts', [600, 300, 700, 380], R, L), 'rechts');
  assert.equal(F.seite('rechts', [1000, 200, 1100, 300], R, L), 'links');
  assert.equal(F.seite('links', [1000, 200, 1100, 300], R, L), 'links', 'it stays where it went');
  assert.equal(F.seite('links', [700, 200, 800, 300], R, L), 'links');
  assert.equal(F.seite('links', [400, 200, 500, 300], R, L), 'rechts');
  assert.equal(
    F.seite('rechts', [330, 200, 1260, 300], R, L),
    'rechts',
    'a way through the whole garden: no better place'
  );
  assert.equal(F.seite('links', null, R, L), 'links');
});

test('a pointer that is down: a thing is moved when the view stands still, a click stays a click', () => {
  const ab = { x: 100, y: 100, kam: [1, 2, 3] };
  assert.equal(F.zug(ab, { x: 104, y: 103, kam: [1, 2, 3] }), '');
  assert.equal(F.zug(ab, { x: 130, y: 100, kam: [1, 2, 3] }), 'ding');
  assert.equal(F.zug(ab, { x: 130, y: 100, kam: [1.4, 2, 3] }), 'blick');
  assert.equal(F.zug(null, { x: 130, y: 100, kam: [] }), '');
});

test('what lies on what, and how much of the picture is covered', () => {
  const B = { a: [0, 0, 100, 100], b: [90, 50, 200, 80], c: [300, 0, 400, 50] };
  assert.deepEqual(F.ueberlappt(B), [['a', 'b', 300]]);
  assert.ok(Math.abs(F.bedeckt([0, 0, 400, 100], { a: B.a, c: B.c }) - 0.375) < 0.02);
  assert.equal(F.bedeckt([0, 0, 400, 100], {}), 0);
});

test('the workplace opens in a laptop window pulled narrow (712 × 1182), on a phone the old windows stay', () => {
  assert.equal(F.passt(712, 1182, true), true, 'the window of 23.12.2026');
  assert.equal(F.passt(900, 631, true), true);
  assert.equal(F.passt(1000, 480, true), true);
  assert.equal(F.passt(853, 421, true), true, 'a laptop with the page enlarged to 150 per cent');
  assert.equal(F.passt(853, 340, true), false);
  assert.equal(F.passt(412, 915, false), false, 'a phone');
  assert.equal(F.passt(915, 412, false), false, 'a phone lying on its side');
  assert.equal(F.passt(768, 1024, false), false, 'a tablet held upright, as before');
  assert.equal(F.passt(1024, 768, false), true, 'a tablet lying on its side, as before');
  assert.equal(F.passt(600, 900, true), false);
  // where the workplace speaks to fingers (the planner), a phone has it too
  assert.equal(F.passt(390, 780, false, true), true, 'a phone, the workplace for fingers');
  assert.equal(F.passt(780, 360, false, true), true, 'the same lying on its side');
  assert.equal(F.passt(568, 230, false, true), false, 'a small phone on its side, with the bars of the browser');
});

test('the start page finds the garden one has begun: the draft shown last, else the fullest of the others', () => {
  const it = (id, typ = 'laube') => ({ id, typ, x: 1, y: 2, az: 0, o: {} });
  assert.equal(M.entwurf(null, null), null);
  assert.equal(M.entwurf({ v: 1, items: [], entw: { cur: 'A', rest: {} } }, { items: [] }), null);
  // plants in the ground already are not a plan
  assert.equal(M.entwurf({ items: [] }, { items: [{ id: 'apfel', st: 'gepflanzt' }] }), null);
  const d = M.entwurf(
    { items: [it(1), it(2), it(3, 'leitung')], best: {}, entw: { cur: 'B', rest: {}, namen: { B: ' Am Bach ' } } },
    {
      items: [
        { id: 'apfel', x: 1, y: 1 },
        { id: 'linde', st: 'gepflanzt' },
      ],
    }
  );
  assert.deepEqual(d, { k: 'B', name: 'Am Bach', dinge: 2, pflanzen: 1, bestand: 0 });
  const e = M.entwurf(
    {
      items: [],
      entw: {
        cur: 'A',
        rest: { B: { items: [it(1)] }, C: { items: [it(1), it(2)], pfl: [{ id: 'apfel', x: 0, y: 0 }] }, D: null },
      },
    },
    null
  );
  assert.equal(e.k, 'C');
  assert.equal(e.name, '');
  // only something of today changed: a painted house, two trees felled
  const f = M.entwurf({ items: [], best: { umbau: { bungalow: { farbe: 'rot' } }, baeume: [3, 5] } }, null);
  assert.equal(f.bestand, 3);
  assert.equal(M.satz(f, 0, 0), 'Umbau an dem, was heute steht');
});

test('… and says it in one line', () => {
  const T = (y, m, d, h) => new Date(y, m, d, h).getTime(),
    jetzt = T(2026, 11, 23, 9);
  assert.equal(
    M.satz({ dinge: 18, pflanzen: 42 }, T(2026, 11, 22, 23), jetzt),
    '18 Dinge und 42 Pflanzen geplant, zuletzt gestern'
  );
  assert.equal(M.satz({ dinge: 1, pflanzen: 0 }, T(2026, 11, 23, 1), jetzt), 'ein Ding geplant, zuletzt heute');
  assert.equal(
    M.satz({ dinge: 0, pflanzen: 1 }, T(2026, 10, 3, 8), jetzt),
    'eine Pflanze geplant, zuletzt am 3. November'
  );
  assert.equal(M.satz({ dinge: 2, pflanzen: 0 }, 0, jetzt), '2 Dinge geplant');
});

test('V54: the general planner lies beside the garden, from a preview too, on a test server and in a saved page', () => {
  const an = u => M.planer(new URL(u)),
    web = 'https://mynametouse.github.io/pavillon-ratscher/planer/?von=ratscher';
  for (const u of ['', 'index.html?modus=garten#x', 'vorschau/V54/', 'vorschau/V54/index.html'])
    assert.equal(
      new URL(an('https://mynametouse.github.io/pavillon-ratscher/' + u), 'https://mynametouse.github.io/').href,
      web,
      u
    );
  assert.equal(an('http://localhost:8965/index.html?modus=garten'), '/planer/?von=ratscher');
  assert.equal(an('file:///home/x/index.html'), web);
  assert.equal(an('https://example.org/copy/'), web);
});
