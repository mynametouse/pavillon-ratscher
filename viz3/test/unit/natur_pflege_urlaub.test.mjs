// v25-pflege: nobody is there for some weeks (pflege/pf_urlaub.js) and what the mower reaches first (pf_ort.js umkreis) – pure.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { PFAUF } from '../../src/pflege/pf_aufwand.js';
import { PFGERAET } from '../../src/pflege/pf_geraete.js';
import { PFORT } from '../../src/pflege/pf_ort.js';
import { PFURLAUB } from '../../src/pflege/pf_urlaub.js';

const F = JSON.parse(
  fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures/garten_site_echt.json'), 'utf8')
);
// a garden with the usual beds; `mehr` adds devices and habits to it
const garten = (mehr = {}) =>
    Object.assign(
      {
        items: [
          { id: 1, typ: 'hochbeet', name: 'Hochbeet', x: 0, y: 0, o: { w: 2, d: 1 } },
          { id: 2, typ: 'gemuese', name: 'Gemüsebeet', x: 5, y: 0, o: { w: 4, d: 1.2 } },
          { id: 3, typ: 'stauden', name: 'Staudenbeet', x: 10, y: 0, o: { w: 4, d: 1.5 } },
        ],
        plants: [],
        heute: { gras: 1200, glas: 1.8, glasOrt: { x: 20, y: 0 } },
        geraete: [],
        gewohnt: [],
        wer: 'wochenende',
      },
      mehr
    ),
  geraet = (key, id, x, y, o = {}) => ({ id, key, o, R: PFGERAET[key], it: { id, x, y } }),
  lauf = (E, o) => PFURLAUB.rechne(E, PFAUF.rechne(E), o),
  bei = (V, id) => V.beete.find(b => b.id === id);

test('the weather: July takes about as much as a real one, winter hardly anything; hot and dry has one thunderstorm in three weeks', () => {
  const et = (m, t) => PFURLAUB.wetter(m - 1, 30, t).reduce((s, q) => s + q.et, 0);
  assert.ok(et(7, false) > 85 && et(7, false) < 130, 'July ' + et(7, false));
  assert.ok(et(1, false) < 15, 'January ' + et(1, false));
  assert.ok(et(7, true) > et(7, false) * 1.2);
  assert.equal(PFURLAUB.wetter(6, 28, true).filter(q => q.regen > 1).length, 1);
});
test('beds: small stores first, the heat shortens all of it, a watered one never hangs', () => {
  const N = lauf(garten(), { m: 7, wochen: 4 }).ohne,
    H = lauf(garten(), { m: 7, wochen: 4, trocken: true }).ohne;
  for (const id of [1, 2]) {
    assert.ok(bei(H, id).haengt > 0, 'a vegetable bed hangs in the heat');
    assert.ok(!bei(N, id).haengt || bei(H, id).haengt < bei(N, id).haengt);
  }
  assert.ok(bei(H, 1).haengt <= bei(H, 2).haengt, 'a raised bed dries no later than the ground');
  assert.ok(!bei(H, 3).haengt || bei(H, 3).haengt > bei(H, 2).haengt, 'perennials hold longer');
  // a clock at the tap and drip lines at the raised bed
  const E = garten({ geraete: [geraet('giessuhr', 9, 1, 3), geraet('tropfrohr', 10, 0.3, 0)] });
  E.items.push({ id: 10, typ: 'vs-tropf', x: 0.3, y: 0, o: { l: 2 } });
  const V = lauf(E, { m: 7, wochen: 4, trocken: true, wasser: { art: 'pumpe' } });
  assert.equal(bei(V.mit, 1).haengt, 0);
  assert.ok(V.mit.liter > 50 && bei(V.ohne, 1).haengt > 0, V.mit.liter + ' l');
  // a small tank runs dry in the heat, and the page says so
  const T = lauf(E, { m: 7, wochen: 4, trocken: true, wasser: { art: 'tank', l: 80, dach: 0 } });
  assert.ok(T.mit.leer > 0 && T.mit.saetze.some(s => s.includes('ist der Speicher leer')), T.mit.saetze.join(' '));
});
test('grass and glass: the mower keeps it short, an opener keeps the house from burning', () => {
  const E = garten({ geraete: [geraet('maehroboter', 8, 12, 12)], gewohnt: ['oeffner'] }),
    V = lauf(E, { m: 6, wochen: 3 });
  assert.ok(V.ohne.gras.at(-1) > 10 && V.ohne.robo === null);
  assert.ok(V.mit.robo && Math.max(...V.mit.robo) < 6.5 && V.mit.fahrten > 5);
  assert.ok(V.mit.heiss < V.ohne.heiss, V.ohne.heiss + ' → ' + V.mit.heiss);
  assert.ok(V.mit.stunden < V.ohne.stunden);
  assert.ok(!V.rat.includes('maeher') && !V.rat.includes('oeffner'));
  // no power: it stays where it is
  assert.equal(lauf(E, { m: 6, wochen: 3, strom: 0.3 }).mit.robo, null);
});
test('the story: whole sentences, winter rests, what has dried up is not harvested', () => {
  for (let m = 1; m <= 12; m++)
    for (const trocken of [false, true])
      for (const w of ['ohne', 'mit']) {
        const S = lauf(garten(), { m, wochen: 3, trocken })[w].saetze;
        assert.ok(S.length >= 1 && S.length <= 7, m + ': ' + S.length);
        for (const s of S) assert.ok(/^[A-ZÄÖÜ].*\.$/.test(s) && !/undefined|NaN|und und|\.\./.test(s), s);
      }
  const W = lauf(garten(), { m: 1, wochen: 3 }).ohne;
  assert.ok(W.saetze.includes('In den Beeten ruht alles.') && W.ernte.kg < 0.5);
  const H = lauf(garten({ items: [] }), { m: 7, wochen: 3, trocken: true }).ohne;
  assert.ok(bei(H, 'h:glas').trocken > 0 && H.ernte.kg < 0.3, 'the tomatoes are gone with their house');
});
test('hens: they last a week, with helpers and without', () => {
  const E = garten();
  E.items.push({ id: 7, typ: 'pf-huehner', name: 'Hühnerstall', x: 30, y: 0, o: {} });
  const V = lauf(E, { m: 7, wochen: 3 });
  for (const w of ['ohne', 'mit'])
    assert.ok(
      V[w].saetze.some(s => s.startsWith('Die Hühner halten eine Woche durch.')),
      w
    );
});
test('how it looks on a day: from fresh to dry, never backwards while no rain falls', () => {
  const V = lauf(garten(), { m: 7, wochen: 3, trocken: true }).ohne;
  let vor = -1;
  for (let d = 1; d <= 20; d++) {
    const Z = PFURLAUB.zustand(V, d),
      w = Z.beete.get(1);
    assert.ok(w >= 0 && w <= 1 && w >= vor - 1e-9, 'day ' + d + ': ' + vor + ' → ' + w);
    vor = w;
  }
  assert.equal(vor, 1);
  assert.equal(PFURLAUB.zustand(V, 99).gras, V.gras.at(-1));
});
test('what a mower reaches first: about as much as it can do, all of it lawn, joined to where it stands', () => {
  const segD = (x, y, a, b) => {
      const u = b[0] - a[0],
        v = b[1] - a[1],
        t = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1)));
      return Math.hypot(a[0] + u * t - x, a[1] + v * t - y);
    },
    S = {
      boundary: F.boundary,
      buildings: F.buildings,
      paths: F.paths,
      pathW: F.pathW,
      trees: F.trees,
      brook: (x, y) => {
        let d = Infinity;
        for (let i = 0; i + 1 < F.bach.line.length; i++)
          d = Math.min(d, segD(x, y, F.bach.line[i], F.bach.line[i + 1]));
        return d;
      },
    },
    R = PFORT.raster(S, [], {}),
    [x0, x1, y0, y1] = GBFORM.kasten(F.boundary),
    [P] = PFORT.umkreis(R, (x0 + x1) / 2, (y0 + y1) / 2, 250);
  assert.ok(P && P.length > 3);
  const m2 = Math.abs(
    GBFORM.flaeche
      ? GBFORM.flaeche(P)
      : P.reduce((s, q, i) => s + (q[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * q[1]) / 2, 0)
  );
  assert.ok(m2 > 150 && m2 < 420, m2 + ' m²');
  for (const h of F.buildings || []) {
    const H = h.P || h.poly || h.outline;
    if (!H) continue;
    const c = H.reduce((s, q) => [s[0] + q[0] / H.length, s[1] + q[1] / H.length], [0, 0]);
    assert.ok(!GBFORM.drin(P, ...c), 'no house in it');
  }
  assert.deepEqual(PFORT.umkreis(R, x0 - 500, y0 - 500, 250), []);
});
