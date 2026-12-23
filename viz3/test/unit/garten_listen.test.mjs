// feat/garten-listen: year and state of every planned thing, the project list by year with its sums – pure, no browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBPROJ } from '../../src/gbau/gb_projekte.js';

// what GBAU.setOpt does with a thing's options: through the catalogue, only what differs from the type's defaults stays
const keep = (typ, o) => {
  const full = GBKAT.opts(typ, o),
    def = GBKAT.typ(typ).def,
    r = {};
  for (const q of Object.keys(full)) if (full[q] !== def[q]) r[q] = full[q];
  return r;
};
const plant = (id, schicht, schutz = []) => ({ id, name: id, schicht, schutz });

test('the catalogue keeps year and state of a planned thing through every change; nonsense is dropped', () => {
  for (const T of GBKAT.TYPEN) {
    const o = keep(T.id, { jahr: 2031, stand: 'idee' });
    assert.equal(o.jahr, 2031, T.id);
    assert.equal(o.stand, 'idee', T.id);
    // another option changed afterwards: year and state stay
    const o2 = keep(T.id, Object.assign({}, o, { w: T.lim.w[1] }));
    assert.deepEqual([o2.jahr, o2.stand], [2031, 'idee'], T.id + ' after a change');
    // the construction is the same as without them (the year and state change nothing of the building)
    const B = GBBAU.build(T.id, o2),
      B0 = GBBAU.build(T.id, T.frei ? { f: o2.f } : { w: T.lim.w[1] }); // natur-flaechen: a free form is as large as its outline, whatever w says
    assert.equal(B.parts.length, B0.parts.length, T.id + ' parts');
    assert.deepEqual(GBLISTE.summe(B), GBLISTE.summe(B0), T.id + ' list and cost');
    assert.equal(B.o.jahr, 2031);
  }
  for (const bad of [
    { jahr: '2030' },
    { jahr: 2030.5 },
    { jahr: 1990 },
    { jahr: 2200 },
    { jahr: NaN },
    { stand: 'fertig' },
    { stand: 3 },
  ]) {
    const o = keep('laube', bad);
    assert.ok(!('jahr' in o) && !('stand' in o), JSON.stringify(bad));
  }
  assert.deepEqual(keep('laube', {}), {}, 'nothing given: nothing stored – the defaults hold');
});

test('year, state and the next state of a click', () => {
  assert.equal(GBPROJ.jahrOf({ o: {} }, 2027), 2027, 'no year: the current one');
  assert.equal(GBPROJ.jahrOf({ o: { jahr: 2033 } }, 2027), 2033);
  assert.equal(GBPROJ.jahrOf({ o: { jahr: 'x' } }, 2027), 2027);
  assert.equal(GBPROJ.standOf({ o: {} }), 'geplant', 'no state: planned');
  assert.equal(GBPROJ.standOf({ o: { stand: 'gebaut' } }), 'gebaut');
  assert.equal(GBPROJ.standOf({ o: { stand: 'kaputt' } }), 'geplant');
  assert.deepEqual(
    ['idee', 'geplant', 'gebaut', 'unsinn'].map(GBPROJ.weiter),
    ['geplant', 'gebaut', 'idee', 'gebaut'],
    'Idee → geplant → gebaut → Idee'
  );
  assert.deepEqual([GBPROJ.VON, GBPROJ.BIS], [2026, 2040]);
});

test('work: a positive estimate for every type, larger buildings take longer, a sauna longer than an arbour', () => {
  for (const T of GBKAT.TYPEN) {
    const h = GBPROJ.arbeit(GBBAU.build(T.id, {}));
    assert.ok(Number.isInteger(h) && h >= 1 && h < 1000, T.id + ' ' + h);
  }
  const a = GBPROJ.arbeit(GBBAU.build('laube', { w: 2.4, d: 2 })),
    b = GBPROJ.arbeit(GBBAU.build('laube', { w: 4.5, d: 3.5 }));
  // (v25-praxis: the hours are those of the work plan now – foundations, roof edge, door and paint take their time at any size: half as long again, not twice)
  assert.ok(b > a * 1.4, `${a} → ${b}`);
  assert.ok(GBPROJ.arbeit(GBBAU.build('sauna', {})) > GBPROJ.arbeit(GBBAU.build('laube', { w: 2.4, d: 2.2 })));
  assert.ok(
    GBPROJ.arbeit(GBBAU.build('platten', { w: 4, d: 3 })) > GBPROJ.arbeit(GBBAU.build('rasen', { w: 4, d: 3 }))
  );
  assert.equal(GBPROJ.arbeit(null), 0);
});

test('the project list by year: rows in their years, sums per year equal the timber and material list, the whole equals the plan', () => {
  const items = [
    { id: 1, typ: 'laube-veranda', o: { jahr: 2027 } },
    { id: 2, typ: 'hochbeet', o: {} },
    { id: 3, typ: 'sauna', o: { jahr: 2030, stand: 'idee' } },
    { id: 4, typ: 'schuppen', o: { jahr: 2026, stand: 'gebaut' } },
    { id: 5, typ: 'pergola', o: { jahr: 2027, stand: 'gebaut' } },
    { id: 6, typ: 'zaun', o: { jahr: 2045 } },
    { id: 7, typ: 'rasen', o: { jahr: 2026 } },
  ];
  const plants = [
    { i: 0, jahr: 2026, fest: false, p: plant('apfel', 'baum', ['wuehlmauskorb', 'pfahl']) },
    { i: 1, jahr: 2028, fest: false, p: plant('johannisbeere', 'strauch') },
    { i: 2, jahr: 2024, fest: true, p: plant('kirsche', 'baum') },
    { i: 3, jahr: 2025, fest: false, p: plant('lavendel', 'kraut') },
  ];
  const R = GBPROJ.jahre(items, plants, { heute: 2027 });
  assert.equal(R.jahre.length, 15, '2026 … 2040');
  assert.deepEqual(
    R.jahre.map(F => F.jahr),
    Array.from({ length: 15 }, (_, k) => 2026 + k)
  );
  const J = y => R.jahre[y - 2026];
  assert.deepEqual(
    J(2027)
      .dinge.map(r => r.id)
      .sort(),
    [1, 2, 5],
    'a thing without a year stands in the current one'
  );
  assert.deepEqual(
    J(2026).dinge.map(r => r.id),
    [7, 4],
    'planned before built'
  );
  assert.deepEqual(
    J(2030).dinge.map(r => [r.id, r.stand]),
    [[3, 'idee']]
  );
  assert.ok(R.spaeter && R.spaeter.dinge.length === 1 && R.spaeter.dinge[0].id === 6, 'after 2040: its own bucket');
  assert.ok(
    R.frueher && R.frueher.pflanzen.length === 2 && R.frueher.dinge.length === 0,
    'before 2026: plants planted earlier'
  );
  // every year: its sums are the sums of GBLISTE over its things – and all years together are the whole plan (the frame's sum)
  const S = it => GBLISTE.summe(GBBAU.build(it.typ, it.o));
  for (const F of [...R.jahre, R.frueher, R.spaeter]) {
    const mine = items.filter(it => F.dinge.some(r => r.id === it.id));
    const alles = mine.reduce((s, it) => s + S(it).alles, 0),
      eigen = mine.reduce((s, it) => s + S(it).eigen, 0),
      m3 = mine.reduce((s, it) => s + S(it).m3, 0);
    assert.equal(F.summe.alles, alles, F.jahr + ' bought');
    assert.equal(F.summe.eigen, eigen, F.jahr + ' own wood');
    assert.ok(Math.abs(F.summe.m3 - m3) < 1e-9, F.jahr + ' m³');
    assert.equal(F.summe.n, mine.length);
    for (const k of ['n', 'alles', 'eigen', 'std'])
      assert.equal(F.offen[k] + F.ideen[k] + F.gebaut[k], F.summe[k], F.jahr + ' parts of the sum ' + k);
  }
  const all = items.reduce((s, it) => s + S(it).alles, 0);
  assert.equal(R.gesamt.summe.alles, all, 'the whole plan');
  assert.equal(
    R.gesamt.summe.eigen,
    items.reduce((s, it) => s + S(it).eigen, 0)
  );
  assert.equal(R.gesamt.ideen.n, 1);
  assert.equal(R.gesamt.gebaut.n, 2);
  assert.equal(R.gesamt.offen.n, 4);
  assert.equal(
    R.gesamt.summe.std,
    items.reduce((s, it) => s + GBPROJ.arbeit(GBBAU.build(it.typ, it.o)), 0)
  );
  // what this year asks for: planned things of this year and overdue ones, plants not yet in the ground of this year or earlier
  assert.deepEqual(
    R.ansteht.map(r => (r.art === 'bau' ? 'b' + r.id : 'p' + r.i)),
    ['p3', 'b7', 'p0', 'b1', 'b2'],
    'overdue first, things before plants'
  );
  // plants: a rough price with protection, the sums per year
  assert.equal(GBPROJ.pflanzEur(plants[0].p), 45 + 6 + 6);
  assert.equal(J(2028).pflanzN, 1);
  assert.equal(J(2028).pflanzEur, 14);
  assert.equal(R.gesamt.pflanzN, 4);
  assert.equal(R.gesamt.pflanzEur, 57 + 14 + 45 + 4);
  // the years a list shows: those with something, and the current one
  assert.deepEqual(
    GBPROJ.belegt(R).map(F => GBPROJ.fachName(R, F)),
    ['vor 2026', '2026', '2027 (dieses Jahr)', '2028', '2030', 'nach 2040']
  );
});

test('the list as text: years, states, plants, the whole and the note on prices', () => {
  const R = GBPROJ.jahre(
    [
      { id: 1, typ: 'laube', o: { jahr: 2028 } },
      { id: 2, typ: 'kompost', o: { stand: 'gebaut' } },
    ],
    [{ i: 0, jahr: 2026, fest: false, p: plant('apfel', 'baum') }],
    { heute: 2026 }
  );
  const t = GBPROJ.text(R, { datum: '9.12.2026' });
  assert.ok(t.startsWith('Projekte nach Jahren – Garten bei Ratscher, 9.12.2026'), t.slice(0, 80));
  for (const s of [
    '2026 (dieses Jahr)',
    '2028',
    'gebaut   Kompost',
    'geplant  Gartenlaube',
    'pflanzen apfel',
    'Zusammen:',
    'Richtwerte 2026',
  ])
    assert.ok(t.includes(s), s + '\n' + t);
  assert.ok(!t.includes('NaN') && !t.includes('undefined'), t);
  const leer = GBPROJ.jahre([], [], { heute: 2026 });
  assert.equal(leer.gesamt.summe.n, 0);
  assert.deepEqual(
    GBPROJ.belegt(leer).map(F => F.jahr),
    [2026]
  );
  assert.ok(GBPROJ.text(leer).includes('nichts geplant'));
});
