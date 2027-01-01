// „Grundstück ändern“: what stands on a property and what was planned there, after its border, a house or a tree was put right (src/grund/ablage/aendern_rein.js)
// Run: node --test viz3/test/unit/planer_aendern.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AENDERN } from '../../src/grund/ablage/aendern_rein.js';
import { FUNDEREIN } from '../../src/grund/baeume/funde_rein.js';
import { GRUND } from '../../src/grund/grund_schema.js';
import { ortVon } from '../../src/grund/grund_ort.js';

const HAUS = (x, y, b, t, mehr) => ({ typ: 'haus', grundriss: [[x, y], [x + b, y], [x + b, y + t], [x, y + t]], traufe: 3, first: 7, ...mehr }); // prettier-ignore
// an invented property of 20 × 30 m; a neighbour's shed and two trees stand just beyond its eastern border
function garten(lager) {
  const r = GRUND.lies({
    v: 1, id: 'g-probe', name: 'Probe', ort: { lat: 51, lon: 10, land: 'DE', bundesland: 'TH' }, // prettier-ignore
    grenze: [[-10, -15], [10, -15], [10, 15], [-10, 15]], // prettier-ignore
    gelaende: { x0: -20, y0: -25, schritt: 5, nx: 9, ny: 11, z: Array(99).fill(0) },
    bestand: [
      HAUS(-5, 4, 9, 8, { id: 'haus1', funktion: 'wohnhaus', quelle: 'basemap', sicher: 0.6, dachfarbe: '#884422', tueren: [{ x: 0, y: 4, art: 'terrasse' }], aussehen: { wand: '#fff' } }), // prettier-ignore
      { id: 'baum1', typ: 'baum', x: -7, y: -10, krone: 5, hoehe: 7, quelle: 'luftbild', sicher: 0.3 },
      { id: 'baum2', typ: 'baum', x: 0, y: -8, krone: 6, hoehe: 9, art: 'apfel', sicher: 1 },
      { id: 'baum3', typ: 'baum', x: 8, y: -12, krone: 4, hoehe: 6, sicher: 1 },
      { id: 'weg1', typ: 'weg', linie: [[2, 15.5], [2, 22]], breite: 1.2, quelle: 'hand', sicher: 1 }, // prettier-ignore
      { id: 'zaun1', typ: 'zaun', linie: [[10, -15], [10, 15]], hoehe: 1.2, sicher: 1 }, // prettier-ignore
    ],
    umgebung: { radius: 120, haeuser: [HAUS(12, -2, 4, 3, { funktion: 'schuppen', quelle: 'basemap' }), HAUS(40, 0, 10, 10, { quelle: 'basemap' })], baeume: [[13, 8, 5, 8], [30, 30, 8, 12, 'eiche']], wege: [], wasser: [], flaechen: [], linien: [] }, // prettier-ignore
    quellen: [{ was: 'Häuser', von: 'basemap.de', lizenz: 'CC BY 4.0', stand: '', link: '' }],
    ...(lager && { entwurf: { v: 1, stand: 5, lager: Object.fromEntries(Object.entries(lager).map(([k, v]) => [k, JSON.stringify(v)])) } }), // prettier-ignore
  });
  assert.ok(r.paket, r.fehler.join());
  return r.paket;
}
const BREIT = [[-10, -15], [18, -15], [18, 15], [-10, 15]], // prettier-ignore
  SCHMAL = [[-10, -15], [6, -15], [6, 15], [-10, 15]], // prettier-ignore
  ids = p => p.bestand.map(d => d.id).join(' '),
  ding = (p, id) => p.bestand.find(d => d.id === id),
  plan = p => JSON.parse(p.entwurf.lager['gbau-v1']),
  // the tree the 3D garden finds under this number
  baum = (p, i) => ortVon(p).trees[i].slice(0, 2);

test('the map begins with the border as it was put right in the 3D garden last, and that correction is in the packet from then on', () => {
  const echt = [[-9, -15], [18, -15], [18, 15], [-9, 15]], // prettier-ignore
    p = garten({ site: { heute: { grenze: { echt }, haus: { a: 1 } } } }),
    q = AENDERN.auf(p);
  assert.ok(AENDERN.gleich(q.grenze, echt));
  assert.deepEqual(JSON.parse(q.entwurf.lager.site), { heute: { haus: { a: 1 } } });
  assert.equal(ids(q), 'haus1 baum1 baum2 baum3 weg1 zaun1 haus2 baum4', 'what lies in it now belongs to the property');
  assert.ok(AENDERN.gleich(p.grenze, garten().grenze), 'the garden it was made from is untouched');
  assert.ok(AENDERN.gleich(AENDERN.auf(garten({ site: { heute: { grenze: { echt: 'kaputt' } } } })).grenze, garten().grenze)); // prettier-ignore
  // (and it is kept: nobody finds the old one again in 3D)
  assert.deepEqual(JSON.parse(AENDERN.fertig(q, AENDERN.umgrenzt(q, SCHMAL)).entwurf.lager.site), { heute: { haus: { a: 1 } } }); // prettier-ignore
});
test('is anything planned in it? Then it is not simply moved to another property', () => {
  const G = AENDERN.geplant,
    ding = { id: 1, typ: 'gartenbank', x: 1, y: 2 };
  assert.ok(!G(garten()));
  assert.ok(!G(garten({ 'gbau-v1': { v: 1, items: [] }, site: { heute: {} }, 'ankunft-v1': { v: 1 } })));
  assert.ok(G(garten({ 'gbau-v1': { v: 1, items: [ding] } })));
  assert.ok(G(garten({ 'gplan-v1': { v: 2, items: [{ id: 'sonnenhut', x: 1, y: 2 }] } })));
  assert.ok(G(garten({ 'gbau-v1': { v: 1, items: [], best: { baeume: [1] } } })), 'a tree that is to be felled');
  assert.ok(!G(garten({ 'gbau-v1': { v: 1, items: [], best: { baeume: [], dinge: {} } } })));
  assert.ok(G(garten({ 'gbau-v1': { v: 1, items: [], entw: { rest: { 2: { items: [ding] } } } } })), 'in another draft');
});
test('the same border changes nothing, wherever it begins and whichever way round it goes', () => {
  const p = garten(),
    G = p.grenze;
  assert.equal(AENDERN.umgrenzt(p, [...G.slice(2), ...G.slice(0, 2)]), p);
  assert.equal(AENDERN.umgrenzt(p, G.slice().reverse()), p);
  assert.ok(!AENDERN.gleich(G, BREIT));
});
test('a larger property: what stands there belongs to it now, everything keeps its name and all that hangs on it', () => {
  const p = garten(),
    q = AENDERN.umgrenzt(p, BREIT);
  assert.equal(ids(q), 'haus1 baum1 baum2 baum3 weg1 zaun1 haus2 baum4');
  for (const d of p.bestand) assert.deepEqual(ding(q, d.id), { ...d, sicher: 1 }, d.id);
  assert.deepEqual([ding(q, 'haus2').funktion, ding(q, 'baum4').krone], ['schuppen', 5]);
  assert.deepEqual([q.umgebung.haeuser.length, q.umgebung.baeume], [1, [[30, 30, 8, 12, 'eiche']]]);
  assert.deepEqual([q.ort, q.id, q.quellen], [p.ort, p.id, p.quellen]);
  assert.ok(!JSON.stringify(q).includes('gpId'));
  assert.equal(Math.round(AENDERN.flaeche(p.grenze, BREIT)), 240);
  assert.ok(GRUND.lies(q).paket, 'the packet is a packet');
});
test('a tree that was taken away on the map: nobody else gets its name, the plan still means it by that', () => {
  const p = garten({ 'gbau-v1': { v: 1, items: [], best: { baeume: [0, 3] } } }), // (the first one of the garden, and the neighbour's)
    ohne = { ...p, bestand: p.bestand.filter(d => d.id !== 'baum1') },
    q = AENDERN.umgrenzt(ohne, BREIT, p.bestand.map(d => d.id)); // prettier-ignore
  assert.equal(ids(q), 'haus1 baum2 baum3 weg1 zaun1 haus2 baum4');
  const n = AENDERN.fertig(p, q);
  assert.deepEqual(plan(n).best.baeume.map(i => baum(n, i).join()), ['13,8']);
  // … nor does what is set anew by hand
  const Z = FUNDEREIN.neu(ohne, ['baum1']);
  Z.setze({ typ: 'baum', x: 1, y: 1, krone: 3, hoehe: 4 });
  assert.ok(Z.dinge.length === 6 && !Z.dinge.some(d => d.id === 'baum1'), Z.dinge.map(d => d.id).join());
});
test('is anything different? What the map hands back untouched is not', () => {
  const p = AENDERN.auf(garten());
  assert.ok(!AENDERN.anders(p, FUNDEREIN.neu(p).paket()));
  assert.ok(!AENDERN.anders(p, { ...p, grenze: [...p.grenze.slice(1), p.grenze[0]] }));
  assert.ok(AENDERN.anders(p, AENDERN.umgrenzt(p, BREIT)));
  assert.ok(AENDERN.anders(p, { ...p, bestand: p.bestand.slice(1) }));
});
test('a smaller one: what lies outside is the neighbours’ now and still there; the way from the street, drawn by hand, stays', () => {
  const q = AENDERN.umgrenzt(garten(), SCHMAL);
  assert.equal(ids(q), 'haus1 baum1 baum2 weg1');
  assert.ok(q.umgebung.baeume.some(b => b[0] === 8 && b[1] === -12 && b[2] === 4) && q.umgebung.linien.length === 1);
  // … and back again
  const z = AENDERN.umgrenzt(q, garten().grenze);
  assert.deepEqual([z.bestand.filter(d => d.typ === 'baum').length, z.umgebung.baeume.length], [3, 2]);
});
test('a felled tree stays that tree, in every draft, whatever was added, taken away or lies beyond the border now', () => {
  const p = garten({ 'gbau-v1': { v: 1, items: [], best: { baeume: [2, 3] }, entw: { cur: 'A', rest: { B: { items: [], best: { baeume: [1, 5], umbau: { haus1: { farbe: 'x' } } } } } } } }); // prettier-ignore
  const wo = [2, 3, 1].map(i => baum(p, i).join());
  assert.deepEqual(wo, ['8,-12', '13,8', '0,-8']);
  for (const [was, neu] of [
    ['wider', AENDERN.umgrenzt(p, BREIT)],
    ['narrower', AENDERN.umgrenzt(p, SCHMAL)],
    ['the first tree is gone', { ...p, bestand: p.bestand.filter(d => d.id !== 'baum1') }],
    ['one more', { ...p, bestand: [{ id: 'baum9', typ: 'baum', x: 1, y: 1, krone: 3 }, ...p.bestand] }],
  ]) {
    const q = AENDERN.fertig(p, neu),
      A = plan(q).best.baeume.map(i => baum(q, i).join()),
      B = plan(q).entw.rest.B.best;
    assert.deepEqual(A.sort(), [wo[1], wo[0]], was);
    assert.equal(baum(q, B.baeume[0]).join(), wo[2], was);
    // (a tree set in 3D counts on from the last one of the packet: the first one stays the first one)
    assert.equal(B.baeume[1], ortVon(q).trees.length, was);
    assert.deepEqual(B.umbau, { haus1: { farbe: 'x' } });
    // (the room of the garden takes a newer plan only: grund/ablage/raum.js)
    assert.equal(q.entwurf.stand > p.entwurf.stand, q.entwurf.lager['gbau-v1'] !== p.entwurf.lager['gbau-v1'], was);
    assert.equal(q.id, p.id);
  }
  // the tree itself is gone: nothing else is felled for it
  const o = AENDERN.fertig(p, { ...p, bestand: p.bestand.filter(d => d.id !== 'baum3') });
  assert.deepEqual(plan(o).best.baeume.map(i => baum(o, i).join()), ['13,8']);
  // … one that was moved on the map is known by its name
  const m = AENDERN.fertig(p, { ...p, bestand: p.bestand.map(d => (d.id === 'baum3' ? { ...d, x: 3, y: 0 } : d)) });
  assert.ok(plan(m).best.baeume.map(i => baum(m, i).join()).includes('3,0'));
});
test('nothing about the plan changes, nothing is written', () => {
  const p = garten({ 'gbau-v1': { v: 1, items: [{ id: 1, typ: 'bank', x: 0, y: 0 }], best: {} } });
  assert.equal(AENDERN.fertig(p, AENDERN.umgrenzt(p, BREIT)).entwurf, p.entwurf);
  assert.equal('entwurf' in AENDERN.fertig(garten(), garten()), false);
});
test('what was put right in 3D is on the map, and only there: moved, larger, not there at all; what was set in 3D stays 3D’s', () => {
  const p = garten({
    'gbau-v1': { v: 1, items: [], best: { baeume: [2, 5] } },
    site: { v: 1, bld: {}, fences: null, heute: { baum: [[-7, -10, 1, 0.5], [0, -8, 0, 0, 12, 4], [8, -12, 0, 0, 0, 0, 1], [30, 30, -2, 0], ['neu', 0, 4, 4, 'eiche', 9, 3]], ding: { x: 1 } } }, // prettier-ignore
  });
  const vorher = JSON.stringify(p),
    q = AENDERN.auf(p);
  assert.equal(JSON.stringify(p), vorher, 'the garden itself is not touched');
  assert.equal(ids(q), 'haus1 baum1 baum2 weg1 zaun1');
  assert.deepEqual([ding(q, 'baum1').x, ding(q, 'baum1').y], [-6, -9.5]);
  assert.deepEqual([ding(q, 'baum2').hoehe, ding(q, 'baum2').krone], [12, 8]);
  assert.deepEqual(q.entfernt, [{ typ: 'baum', x: 8, y: -12 }]);
  assert.deepEqual(q.umgebung.baeume[1].slice(0, 2), [28, 30]);
  const site = JSON.parse(q.entwurf.lager.site);
  assert.deepEqual(site.heute, { baum: [['neu', 0, 4, 4, 'eiche', 9, 3]], ding: { x: 1 } });
  // the felled one did not stand there: nothing is felled for it; the one set in 3D is still felled
  assert.deepEqual(plan(q).best.baeume, [ortVon(q).trees.length]);
  assert.ok(q.bestand.every(d => d.sicher === undefined || d.sicher === 1), 'somebody has lived with it: confirmed');
});
test('fences somebody changed in 3D stay changed; those that changed on the map follow the map', () => {
  const alt = [{ kind: 'mesh', pts: [[10, -15], [10, 15]], gate: null, id: 'zaun1', builtin: true, doorKey: 'zaun1' }, { kind: 'wood', pts: [[0, 0], [5, 0]], gate: null }], // prettier-ignore
    p = garten({ site: { v: 1, bld: {}, fences: alt } }),
    F = q => JSON.parse(AENDERN.fertig(p, q).entwurf.lager.site).fences;
  assert.deepEqual(F(p), alt);
  assert.deepEqual(F({ ...p, bestand: p.bestand.filter(d => d.id !== 'zaun1') }), [alt[1]]);
  const neu = F({ ...p, bestand: [...p.bestand.map(d => (d.id === 'zaun1' ? { ...d, linie: [[9, -15], [9, 15]] } : d)), { id: 'zaun2', typ: 'zaun', linie: [[0, 9], [3, 9]], art: 'latte' }] }); // prettier-ignore
  assert.deepEqual([neu.length, neu[0].pts[0][0], neu[1].kind, neu[2].id, neu[2].kind], [3, 9, 'wood', 'zaun2', 'wood']);
});
test('does the measured ground reach? Is it another property altogether? Is there a photo of it?', () => {
  const p = garten();
  assert.ok(AENDERN.bodenReicht(p) && AENDERN.bodenReicht({ ...p, grenze: BREIT.map(q => [Math.min(q[0], 15), q[1]]) }));
  assert.ok(!AENDERN.bodenReicht({ ...p, grenze: BREIT }) && !AENDERN.bodenReicht({ grenze: BREIT }));
  // fetched anew: from the same service it takes the place of the old one, from a coarser one it does not
  const fein = { was: 'Gelände', von: '© Mapterhorn, offene Geländemodelle der Länder' },
    grob = { was: 'Gelände', von: '© Terrain Tiles' },
    neu = { gelaende: { ...p.gelaende, x0: -60 }, hoehe: 212.4 },
    mit = q => ({ ...p, quellen: [{ was: 'Bäume', von: 'x' }, q] });
  const gleich = AENDERN.mitBoden(mit(fein), { ...neu, quelle: { ...fein, stand: '2026' } });
  assert.ok(gleich.gelaende.x0 === -60 && gleich.ort.hoehe === 212.4 && gleich.ort.lat === p.ort.lat);
  assert.deepEqual(gleich.quellen, [{ was: 'Bäume', von: 'x' }, { ...fein, stand: '2026' }]);
  for (const g of [{ ...neu, quelle: grob }, { gelaende: null, hoehe: null, quelle: null }, null]) {
    const v = mit(fein);
    assert.equal(AENDERN.mitBoden(v, g), v);
  }
  assert.equal(AENDERN.mitBoden(mit(grob), { ...neu, quelle: fein }).quellen[1], fein, 'the better one is welcome');
  assert.ok(AENDERN.traf(p.grenze, BREIT) && !AENDERN.traf(p.grenze, BREIT.map(q => [q[0] + 60, q[1]]))); // prettier-ignore
  assert.ok(!GRUND.erfunden(p));
  for (const b of ['eben', 'hang', 'l-form']) assert.ok(GRUND.erfunden(JSON.parse(fs.readFileSync(new URL(`../../planer/beispiele/${b}.json`, import.meta.url)))), b); // prettier-ignore
});

test('doors: one somebody has set goes with its house; guessed ones stay as the garden knows them, though the map has guessed anew', () => {
  const W = { x: 0, y: 4, art: 'terrasse' },
    H = HAUS(-5, 4, 9, 8, { id: 'haus1', funktion: 'wohnhaus', quelle: 'basemap', sicher: 1 }),
    mit = tueren => ({ ...garten(), bestand: [tueren ? { ...H, tueren } : H] }),
    neu = [{ ...W, x: 3, geschaetzt: true }];
  // an older garden knows no doors: the 3D house goes on guessing them as it did
  const a = AENDERN.fertig(mit(), mit(neu));
  assert.ok(!('tueren' in a.bestand[0]) && !AENDERN.anders(mit(), mit(neu)));
  // the guess kept the first time stays, whatever the map guesses today
  const alt = mit([{ ...W, geschaetzt: true }]);
  assert.deepEqual(AENDERN.fertig(alt, mit(neu)).bestand[0].tueren, [{ ...W, geschaetzt: true }]);
  assert.ok(!AENDERN.anders(alt, mit(neu)));
  // somebody has pulled the door: that counts, and what was guessed besides it is the guess of today
  const gezogen = mit([{ ...W, x: 2 }, { x: -5, y: 8, art: 'haustuer', geschaetzt: true }]);
  assert.deepEqual(AENDERN.fertig(alt, gezogen).bestand[0].tueren, gezogen.bestand[0].tueren);
  assert.ok(AENDERN.anders(alt, gezogen));
  // the house stands elsewhere now: the guess goes by the new place
  const fort = { ...mit(neu), bestand: [{ ...H, ...HAUS(-9, 4, 9, 8), tueren: neu }] };
  assert.deepEqual(AENDERN.fertig(alt, fort).bestand[0].tueren, neu);
});
