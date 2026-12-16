// garten-umbau2 (night of 15./16.12.2026): the rebuild's material and jobs, a roof measured from its triangles
// (gbau/gb_umbau_rein.js). Pure, no browser; the model's part is tested in viz3/test/garten_umbau.py.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBUMBAUREIN } from '../../src/gbau/gb_umbau_rein.js';

const { norm, kosten, dachMasse, dachRat, achtung, material, arbeit, jobs, mitJob, text, art, farben, was, OHNE, KEYS, DACH, HEUTE_DACH, NAME } =
  GBUMBAUREIN;
const nah = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

// a box w (x) × t (y) × len (z) turned about the x axis by a (radians: positive lifts its −z end) and set with its middle at
// (cx, cy, cz) – twelve triangles, wound so that their normals look outwards (as three's BoxGeometry)
function platte(w, t, len, a, cx, cy, cz) {
  const X = [-w / 2, w / 2],
    Y = [-t / 2, t / 2],
    Z = [-len / 2, len / 2],
    c = Math.cos(a),
    s = Math.sin(a),
    P = (i, j, k) => [X[i] + cx, Y[j] * c - Z[k] * s + cy, Y[j] * s + Z[k] * c + cz],
    Q = [
      [P(0, 1, 0), P(0, 1, 1), P(1, 1, 1), P(1, 1, 0)], // top
      [P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1)], // bottom
      [P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1)], // +z end
      [P(0, 0, 0), P(0, 1, 0), P(1, 1, 0), P(1, 0, 0)], // −z end
      [P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), P(1, 0, 1)], // +x side
      [P(0, 0, 0), P(0, 0, 1), P(0, 1, 1), P(0, 1, 0)], // −x side
    ],
    T = [];
  for (const [p, q, r, u] of Q) T.push([...p, ...q, ...r], [...p, ...r, ...u]);
  return T;
}

test('a gable roof of two slabs over the body of the roof: the area the rain meets, ridge, eaves, verges – the body below does not count', () => {
  const a = Math.atan(0.42),
    len = 3.2,
    zc = (len / 2) * Math.cos(a),
    yc = 3.2 - (len / 2) * Math.sin(a);
  const T = [...platte(6.75, 0.06, len, a, 0, yc, zc), ...platte(6.75, 0.06, len, -a, 0, yc, -zc)];
  const nur = dachMasse(T);
  nah(nur.flaeche, 2 * 6.75 * len, 0.2);
  nah(nur.neig, 22.8, 0.3);
  nah(nur.first, 6.75, 0.05);
  nah(nur.traufe, 13.5, 0.05);
  nah(nur.ortgang, 4 * len, 0.05);
  assert.equal(nur.pult, 0);
  assert.equal(nur.flaechen.length, 2);
  // the gable prism under the slabs: its two sloping faces lie 4 cm below the slabs
  const yr = 3.2 - 0.03 - 0.04 / Math.cos(a) - 0.03,
    y0 = yr - 2.5 * 0.42;
  T.push([-2.5, yr, 0, -2.5, y0, 2.5, 2.5, y0, 2.5], [-2.5, yr, 0, 2.5, y0, 2.5, 2.5, yr, 0]);
  T.push([-2.5, yr, 0, 2.5, y0, -2.5, -2.5, y0, -2.5], [-2.5, yr, 0, 2.5, yr, 0, 2.5, y0, -2.5]);
  const mit = dachMasse(T);
  nah(mit.flaeche, nur.flaeche, 0.01);
  assert.equal(mit.flaechen.length, 2);
  nah(mit.first, 6.75, 0.05);
});

test('a single slope has no ridge but an upper edge; two slabs in one plane are one face; a flat roof has edges all round', () => {
  const a = (6 * Math.PI) / 180;
  const pult = dachMasse(platte(3.94, 0.02, 3.88, a, 10, 2.6, -4));
  nah(pult.flaeche, 3.94 * 3.88, 0.05);
  nah(pult.neig, 6, 0.2);
  assert.equal(pult.first, 0);
  nah(pult.pult, 3.94, 0.02);
  nah(pult.traufe, 3.94, 0.02);
  nah(pult.ortgang, 2 * 3.88, 0.02);
  // two slabs side by side in the same plane
  const b = Math.atan(0.42),
    zwei = dachMasse([...platte(2, 0.06, 3, b, -1, 3, 0), ...platte(4, 0.06, 3, b, 2, 3, 0)]);
  assert.equal(zwei.flaechen.length, 1);
  nah(zwei.flaeche, 18, 0.05);
  nah(zwei.traufe, 6, 0.02);
  nah(zwei.ortgang, 6, 0.02);
  nah(zwei.pult, 6, 0.02);
  const flach = dachMasse(platte(4, 0.1, 2.5, 0, 0, 2.4, 0));
  nah(flach.flaeche, 10, 0.01);
  nah(flach.neig, 0, 0.01);
  nah(flach.rand, 13, 0.02);
  assert.equal(flach.traufe + flach.first + flach.ortgang + flach.pult, 0);
  // a ridge cap – a strip 22 cm wide on top of a gable roof – is no roof face of its own
  const c = Math.atan(0.47),
    zc = 1.6 * Math.cos(c),
    yc = 3 - 1.6 * Math.sin(c),
    giebel = [...platte(9, 0.012, 3.2, c, 0, yc, zc), ...platte(9, 0.012, 3.2, -c, 0, yc, -zc)],
    ohne = dachMasse(giebel),
    kappe = dachMasse([...giebel, ...platte(9.2, 0.08, 0.22, 0, 0, 3.2, 0)]);
  nah(kappe.flaeche, ohne.flaeche, 0.01);
  assert.equal(kappe.rand, 0);
  nah(kappe.first, 9, 0.05);
  // nothing: no roof
  assert.equal(dachMasse([]).flaeche, 0);
  assert.equal(dachMasse(null).flaeche, 0);
});

test('year and state of the two jobs are kept beside their change – and only there', () => {
  assert.deepEqual(norm({ bungalow: { farbe: 'rot', fj: 2028, fs: 'idee', dj: 2030, ds: 'gebaut' } }), {
    bungalow: { farbe: 'rot', fj: 2028, fs: 'idee' },
  });
  assert.deepEqual(norm({ bungalow: { dach: 'ziegel', dj: 2030, ds: 'geplant', fj: 2027 } }), { bungalow: { dach: 'ziegel', dj: 2030 } });
  assert.deepEqual(norm({ bungalow: { dach: 'ziegel', dj: 1492, ds: 'fertig' } }), { bungalow: { dach: 'ziegel' } });
  const u = norm({ holzhaus: { farbe: 'grau', dach: 'blech', fj: 2027, dj: 2029, ds: 'gebaut' } });
  assert.deepEqual(norm(u), u);
  assert.equal(JSON.stringify(norm(JSON.parse(JSON.stringify(u)))), JSON.stringify(u));
  // one job changed: the other stays
  assert.deepEqual(mitJob(u, 'holzhaus', 'farbe', { stand: 'gebaut' }).holzhaus, { farbe: 'grau', dach: 'blech', fj: 2027, fs: 'gebaut', dj: 2029, ds: 'gebaut' });
  assert.deepEqual(mitJob(u, 'holzhaus', 'dach', { jahr: 2031, stand: 'geplant' }).holzhaus, { farbe: 'grau', dach: 'blech', fj: 2027, dj: 2031 });
  // no such job: nothing changes
  assert.deepEqual(mitJob({ bungalow: { farbe: 'rot' } }, 'bungalow', 'dach', { jahr: 2030 }), { bungalow: { farbe: 'rot' } });
});

const M = { fassade: 44.2, dachfl: 54, neig: 20, traufe: 22, first: 6.75, ortgang: 19, pult: 8.5, rand: 0 };

test('a roofing must suit every face of a roof: the bungalow’s main roof takes tiles, its annex roofs do not', () => {
  const F = [
    { a: 21.6, neig: 23 },
    { a: 19.3, neig: 23 },
    { a: 6, neig: 10 },
    { a: 7.1, neig: 2 },
  ];
  // by the mean pitch alone (21°, with 22° asked for and half a degree of grace): no; one face: as before
  assert.equal(dachRat('ziegel', 22).ok, true);
  assert.equal(dachRat('ziegel', 22, [{ a: 40, neig: 23 }]).ok, true);
  const z = dachRat('ziegel', 20, F);
  assert.equal(z.ok, false);
  assert.ok(Math.abs(z.zuFlach - 13.1) < 0.01 && z.zuSteil === 0 && z.alle === false);
  assert.equal(achtung('ziegel', { neig: 20, flaechen: F }), 'Achtung: Dachziegel brauchen mindestens 22° – 13 m² dieses Dachs sind flacher.');
  // shingles from 15°: the same two faces; felt from 2°: fine everywhere
  assert.equal(achtung('schindel', { neig: 20, flaechen: F }), 'Achtung: Bitumenschindeln brauchen mindestens 15° – 13 m² dieses Dachs sind flacher.');
  assert.equal(achtung('pappe', { neig: 20, flaechen: F }), '');
  // a green roof slides off the steep faces
  assert.equal(achtung('gruen', { neig: 20, flaechen: F }), 'Achtung: Gründach (Sedum) hält nur bis 15° – 41 m² dieses Dachs sind steiler.');
  // one face, all of it too flat: its pitch is said; without faces the mean pitch
  assert.equal(achtung('ziegel', { neig: 6, flaechen: [{ a: 15.3, neig: 6 }] }), 'Achtung: Dachziegel brauchen mindestens 22° – dieses Dach hat 6°.');
  assert.equal(achtung('ziegel', { neig: 6 }), 'Achtung: Dachziegel brauchen mindestens 22° – dieses Dach hat 6°.');
  assert.equal(achtung('blech', { neig: 6, flaechen: [{ a: 15.3, neig: 6 }] }), '');
  assert.equal(achtung('stroh', { neig: 6 }), '');
  assert.equal(achtung('ziegel', null), '');
});

test('the paint by litres for two coats, every roofing with what it needs – and the old covering as a note', () => {
  const f = material(M, { farbe: 'rot' }, 'bungalow');
  assert.deepEqual(
    f.zeilen.map(z => [z.teil, z.menge, z.einheit]),
    [
      ['Fassade', 11.5, 'l'],
      ['Fassade', 4.5, 'l'],
      ['Fassade', 1, 'Satz'],
    ]
  );
  assert.match(f.zeilen[0].bez, /Schwedenrot.*zwei Anstriche/);
  assert.ok(f.hinweise.some(h => /ohne Fenster und Türen/.test(h)));
  for (const id of DACH) {
    const m = material(M, { dach: id }, 'bungalow'),
      d = GBKAT.DECKUNG.find(e => e.id === id);
    assert.ok(m.zeilen.length >= 5, id + ' has its parts');
    assert.ok(m.zeilen.every(z => z.teil === 'Dach' && z.menge > 0 && Number.isFinite(z.menge) && z.einheit), id);
    // the covering itself: at least the roof's area
    const haupt = m.zeilen[0];
    assert.ok(haupt.einheit === 'Stück' ? haupt.menge >= 54 * 10 : haupt.menge >= 54, id + ' covers the roof');
    assert.ok(m.hinweise.some(h => /alte Deckung \(Bitumenschindeln, etwa 54 m², rund 650 kg\)/.test(h)), id + ' names the old covering');
    assert.equal(m.hinweise.some(h => /Sparren/.test(h)), d.kg > 20, id + ' heavy');
  }
  const z = material(M, { dach: 'ziegel' }, 'bungalow');
  assert.deepEqual(
    z.zeilen.map(q => [q.bez.split(' (')[0].split(',')[0], q.menge, q.einheit]),
    [
      ['Dachziegel', 570, 'Stück'],
      ['Unterspannbahn', 60, 'm²'],
      ['Konterlatten 30/50 auf den Sparren', 79, 'm'],
      ['Dachlatten 30/50', 162, 'm'],
      ['Firstziegel mit Klammern', 21, 'Stück'],
      ['Firstlatte mit Haltern', 7, 'm'],
      ['Ortgangziegel', 57, 'Stück'],
      ['Traufblech mit Lüftungsgitter', 22, 'm'],
      ['Sturmklammern', 200, 'Stück'],
      ['Nägel und Schrauben für die Latten', 3, 'kg'],
    ]
  );
  // tiles on a roof of 20°: too flat – said in the notes; shingles are fine
  assert.ok(z.hinweise.some(h => /Achtung: Dachziegel brauchen mindestens 22°/.test(h)));
  assert.ok(!material(M, { dach: 'schindel' }, 'bungalow').hinweise.some(h => /Achtung/.test(h)));
  // a single slope without ridge: no ridge parts; sheet metal goes to the scrap dealer
  const p = material({ fassade: 0, dachfl: 6.6, neig: 6, traufe: 2.9, first: 0, ortgang: 4.6, pult: 2.9, rand: 0 }, { dach: 'blech', farbe: 'rot' }, 'garage');
  assert.ok(!p.zeilen.some(q => /First/.test(q.bez)));
  assert.ok(p.zeilen.every(q => q.teil === 'Dach'));
  assert.ok(p.hinweise.some(h => /Wellblech.*Schrotthändler/.test(h)));
  // a covering taken over as today is what comes off next time (48 kg per m² of tiles)
  assert.ok(material(Object.assign({}, M, { altDach: 'ziegel' }), { dach: 'blech' }, 'bungalow').hinweise.some(h => /alte Deckung \(Dachziegel, etwa 54 m², rund 2590 kg\)/.test(h)));
  // nothing to do: nothing
  assert.deepEqual(material(M, {}, 'bungalow'), { zeilen: [], hinweise: [] });
  assert.deepEqual(material(null, { dach: 'ziegel' }, 'bungalow'), { zeilen: [], hinweise: [] });
  assert.deepEqual(Object.keys(HEUTE_DACH).filter(k => !NAME[k]), []);
});

test('the jobs of a rebuilding: one for the paint, one for the roof – with year, state, cost and hours; their cost is the plan’s', () => {
  const u = { bungalow: { farbe: 'rot', dach: 'ziegel', dj: 2028, ds: 'idee' }, holzhaus: { dach: 'blech' } },
    masse = k => (k === 'bungalow' ? M : { fassade: 26.4, dachfl: 15.4, neig: 6 }),
    J = jobs(u, masse, { heute: 2026 });
  assert.deepEqual(
    J.map(j => [j.key, j.was, j.name, j.zusatz, j.jahr, j.stand]),
    [
      ['bungalow', 'farbe', 'Bungalow neu streichen', 'Schwedenrot', 2026, 'geplant'],
      ['bungalow', 'dach', 'Bungalow neu decken', 'Dachziegel', 2028, 'idee'],
      ['holzhaus', 'dach', 'Holzhaus neu decken', 'Stehfalzblech', 2026, 'geplant'],
    ]
  );
  const K = kosten(M, u.bungalow);
  assert.equal(J[0].eur + J[1].eur, K.summe);
  assert.equal(J[2].eur, kosten(masse('holzhaus'), u.holzhaus).summe);
  assert.deepEqual([J[0].std, J[1].std], [arbeit(M, u.bungalow).farbe, arbeit(M, u.bungalow).dach]);
  assert.ok(J[0].std >= 10 && J[1].std >= 50);
  assert.deepEqual(jobs(null, masse), []);
  // without measures (the model not read): the jobs are there, at no cost
  assert.deepEqual(jobs(u, null).map(j => j.eur), [0, 0, 0]);
});

test('the rebuild’s part of the material list as text', () => {
  const t = text([{ key: 'bungalow', c: { farbe: 'rot', dach: 'ziegel' }, M }]);
  assert.match(t, /^Umbau am Bestand\n\nBungalow – Umbau: Fassade Schwedenrot, Dach Dachziegel\n {2}Fassade\n {4}Farbe oder Lasur „Schwedenrot“, zwei Anstriche – 11,5 l\n/);
  assert.match(t, /\n {2}Dach\n {4}Dachziegel \(etwa 10 je m², mit 5 % Bruch\) – 570 Stück\n/);
  assert.match(t, /Dachlatten 30\/50, alle 34 cm – 162 m\n/);
  const K = kosten(M, { farbe: 'rot', dach: 'ziegel' });
  assert.ok(t.includes(`Kosten grob: etwa ${K.summe} € Material (Farbe ${K.farbe} €, Dach ${K.dach} €); Arbeit etwa`));
  assert.ok(!/Umbau zusammen/.test(t));
  const zwei = text([
    { key: 'bungalow', c: { dach: 'ziegel' }, M },
    { key: 'holzhaus', c: { farbe: 'grau' }, M: { fassade: 26.4, dachfl: 15.4, neig: 6 } },
  ]);
  assert.match(zwei, /Holzhaus – Umbau: Fassade Silbergrau/);
  assert.match(zwei, /Umbau zusammen: etwa \d+ € Material\./);
  assert.equal(text([]), '');
  assert.equal(text([{ key: 'bungalow', c: {}, M }]), '');
});

test('garage, carport, greenhouse: what is honest for each – paint for the sheet, paint and a roofing for the carport, nothing for glass', () => {
  assert.deepEqual([art('bungalow'), art('garage'), art('carport')], [
    { fass: 'bretter', dach: true, schalung: true },
    { fass: 'blech', dach: false, schalung: true },
    { fass: 'gebaelk', dach: true, schalung: false },
  ]);
  assert.ok(!KEYS.includes('greenhouse') && /Glas/.test(OHNE.greenhouse) && !OHNE.garage);
  // the wood tones only on boards; black is plain black on sheet and timber
  assert.equal(farben('bungalow').length, GBKAT.FARBEN.length);
  assert.deepEqual(farben('garage').map(f => f.id), ['grau', 'schwarz', 'rot', 'ocker', 'gruen', 'blau', 'weiss']);
  assert.equal(farben('carport').find(f => f.id === 'schwarz').name, 'Schwarz');
  assert.equal(farben('holzhaus').find(f => f.id === 'schwarz').name, 'Schwarz geflämmt');
  // the garage: paint yes, a wood glaze or a roofing no
  assert.deepEqual(norm({ garage: { farbe: 'gruen', dach: 'pappe' }, carport: { farbe: 'honig', dach: 'well' } }), {
    garage: { farbe: 'gruen' },
    carport: { dach: 'well' },
  });
  assert.equal(norm({ garage: { farbe: 'natur' } }), null);
  assert.equal(was('garage', { farbe: 'gruen' }), 'Wände Tannengrün');
  assert.equal(was('carport', { farbe: 'schwarz', dach: 'schindel' }), 'Gebälk Schwarz, Dach Bitumenschindeln');
  assert.equal(was('bungalow', { farbe: 'rot', dach: 'ziegel' }), 'Fassade Schwedenrot, Dach Dachziegel');
  // sheet: metal paint, a fifth more for the ribs, ten m² a litre
  const g = material({ fassade: 30, art: 'blech' }, { farbe: 'gruen' }, 'garage');
  assert.deepEqual(
    g.zeilen.map(z => [z.teil, z.bez.split(',')[0], z.menge, z.einheit]),
    [
      ['Wände', 'Metallschutzlack „Tannengrün“', 7.5, 'l'],
      ['Wände', 'Haftgrund für verzinktes Blech', 4, 'l'],
      ['Wände', 'Pinsel', 1, 'Satz'],
    ]
  );
  assert.ok(g.hinweise.some(h => /Rost abbürsten/.test(h)));
  // the carport: its timber, and a roofing – shingles need boards on the rafters first, corrugated sheet does not; the old sheet
  // goes to the scrap dealer
  const C = { fassade: 22, dachfl: 28.4, neig: 4, traufe: 6.3, first: 0, ortgang: 9, pult: 6.3, rand: 0, ohneSchalung: true, flaechen: [{ a: 28.4, neig: 4 }] },
    cs = material(C, { farbe: 'weiss', dach: 'schindel' }, 'carport'),
    cw = material(C, { dach: 'well' }, 'carport');
  assert.equal(cs.zeilen[0].teil, 'Gebälk');
  assert.match(cs.zeilen[0].bez, /^Holzfarbe „Weiß“, zwei Anstriche$/);
  assert.deepEqual([cs.zeilen[3].bez, cs.zeilen[3].menge, cs.zeilen[3].einheit], ['Dachschalung aus Rauspund 24 mm auf die Sparren', 30, 'm²']);
  assert.ok(cs.hinweise.some(h => /ohne Schalung auf den Sparren – diese Deckung braucht eine/.test(h)));
  assert.ok(cs.hinweise.some(h => /Achtung: Bitumenschindeln brauchen mindestens 15° – dieses Dach hat 4°/.test(h)));
  assert.ok(cs.hinweise.some(h => /alte Deckung \(Wellblech, etwa 28 m², rund 170 kg\).*Schrotthändler/.test(h)));
  assert.ok(!cw.zeilen.some(z => /Dachschalung/.test(z.bez)));
  // the boards cost: shingles on the carport more than on a boarded roof of the same size
  assert.ok(kosten(C, { dach: 'schindel' }).dach > kosten(Object.assign({}, C, { ohneSchalung: false }), { dach: 'schindel' }).dach + 400);
  assert.equal(kosten(C, { dach: 'well' }).dach, kosten(Object.assign({}, C, { ohneSchalung: false }), { dach: 'well' }).dach);
  // their jobs
  assert.deepEqual(
    jobs({ garage: { farbe: 'gruen' }, carport: { farbe: 'weiss', dach: 'well' } }, () => C, { heute: 2026 }).map(j => j.name + ' (' + j.zusatz + ')'),
    ['Garage neu streichen (Tannengrün)', 'Carport neu streichen (Weiß)', 'Carport neu decken (Wellblech)']
  );
});
