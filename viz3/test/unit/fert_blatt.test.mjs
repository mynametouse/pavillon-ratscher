// V27c: what the router can take, and the printed sheet – the sentences are plain, the numbers are those of the program, no board is made smaller in silence.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FBLATT } from '../../src/fert/fert_blatt.js';
import { FBRETT } from '../../src/fert/fert_brett.js';
import { FBAHN } from '../../src/fert/fert_bahn.js';
import { FMASS } from '../../src/fert/fert_mass.js';
const text = h =>
  h
    .replace(/<style>[^]*?<\/style>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ');
test('too large, turned the wrong way, too small, too thick: a sentence and a board that does fit', () => {
  for (const [W, was, nimm] of [
    [{ l: 700, b: 450, h: 35 }, /70 × 45 cm ist zu groß.*bis 60 × 40 cm/, [600, 400, 35]],
    [{ l: 300, b: 500, h: 35 }, /30 × 50 cm passt nur gedreht/, [500, 300, 35]],
    [{ l: 450, b: 800, h: 35 }, /zu groß/, [600, 400, 35]],
    [{ l: 100, b: 100, h: 35 }, /zu klein/, [200, 120, 35]],
    [{ l: 500, b: 300, h: 90 }, /9 cm Dicke geht nicht/, [500, 300, 60]],
  ]) {
    const g = FBLATT.grenze(W);
    assert.match(g.satz, was);
    assert.deepEqual(g.nimm, nimm);
    // what is proposed fits, and the model takes it over to the millimetre
    const [l, b, h] = g.nimm;
    assert.equal(FBLATT.grenze({ l, b, h }), null);
    assert.equal(FMASS.passt(l, b), '');
    const B = FBRETT.ok({ l, b, h });
    // (as wide as a panel it does not stay: a millimetre goes off all round)
    assert.ok(l - B.l <= 2 && b - B.b <= 2 && B.h === h && l >= B.l && b >= B.b, JSON.stringify([l, b, B]));
  }
  for (const [l, b] of [
    [600, 400],
    [500, 300],
    [203, 121],
  ])
    assert.equal(FBLATT.grenze({ l, b, h: 35 }), null);
});
test('the sheet: the blank sawn to size, the corner, three measures to type in, the magazine, the air, every step with its time', () => {
  for (const o of [
    {},
    { l: 600, b: 400, h: 40, kante: 'fase' },
    { l: 300, b: 200, rille: false, unten: 'rund', ecke: 14 },
    { winkel: 30, tief: 9 },
  ]) {
    const B = FBRETT.ok(o),
      R = FBRETT.roh(B),
      Q = FBAHN.programm(B, { mass: 'tippen' }),
      t = text(FBLATT.blatt(B));
    assert.ok(!/undefined|NaN|null/.test(t), JSON.stringify(o));
    assert.match(t, /Rohling: eine Scheibe vom Block/);
    assert.ok(t.includes(`${R.l} × ${R.b} × ${R.h}`), 'the blank');
    assert.match(t, /Rundum besäumt die Fräse ihn selbst/);
    for (const [n, v] of [
      ['Länge', R.l],
      ['Breite', R.b],
      ['Dicke', R.h],
    ])
      assert.match(t, new RegExp(`${n} ${v} mm eintippen, gemessen`));
    for (const w of [
      '8 bar',
      '9 bis 10 bar',
      'Not-Halt',
      'Absaugung an',
      'Brille und Gehörschutz',
      'Ecke am Anschlag',
      'Vorn links',
    ])
      assert.ok(t.includes(w), w);
    // every cutter of the program with its place, its shank, its speed
    for (const k of FBAHN.werkzeuge(Q)) {
      const w = FBAHN.WZ[k];
      assert.match(
        t,
        new RegExp(
          ` ${FMASS.NR[k]} ${FBLATT.wzName(k, B)} ${FBLATT.wzMass(k, B)} 8 mm ${w.schneiden} ${w.rpm.toLocaleString('de-DE')} `
        ),
        k
      );
    }
    assert.ok(!t.includes('Funk-Taster'), 'no word of the probe where one types');
    for (const s of Q.schritte) if (s.hand || s.art === 'bahn') assert.ok(t.includes(s.text), s.text);
    // nothing of the machine it is not: no hood, no cupboard, no sacrificial board
    assert.ok(!/Haube|Opferplatte|Schrank|Backen|Tellerschleifer/.test(t));
  }
});
test('the radio probe: it says that it needs a program of its own, and what to do until then', () => {
  const t = text(FBLATT.blatt(FBRETT.ok({}), { mass: 'taster' }));
  assert.match(t, /eigenes Messprogramm, von Haus aus hat sie keins/);
  assert.match(t, /Solange es fehlt: diese Maße eintippen/);
  assert.match(t, / 10 Funk-Taster /);
  assert.match(t, /Taster misst das Brett/);
});
test('the drawing: the board lies front left in the corner of the stop, inside the table, in front of the magazine', () => {
  const zahl = (h, art) =>
    [...h.matchAll(/<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.]+)" height="([\d.]+)" class="([^"]+)"/g)]
      .filter(m => m[5].startsWith(art))
      .map(m => m.slice(1, 5).map(Number));
  for (const [l, b] of [
    [600, 400],
    [500, 300],
    [200, 120],
  ]) {
    const R = FBRETT.roh(FBRETT.ok({ l, b })),
      h = FBLATT.tischbild(FBRETT.ok({ l, b })),
      [[tx, ty, tw, th]] = zahl(h, 'tisch'),
      [[mx, my, , mh]] = zahl(h, 'mag'),
      [[x, y, w, t]] = zahl(h, 'holz');
    assert.ok(x > tx && x + w < tx + tw && y > my + mh && y + t < ty + th, `${l} × ${b}`);
    // seen by the one who stands before it: near the left edge and the front one
    assert.ok(x - tx < 0.2 * tw && ty + th - (y + t) < 0.12 * th, 'front left');
    assert.ok(Math.abs(t / w - R.l / R.b) < 0.02 && mx === tx);
  }
});
