// Several things on one sheet (src/grund/ideen/id_viele.js): one order for a chat, one answer, every plan to its number; how the photographs are dealt out to sheets and lie on them.
//      node --test viz3/test/unit/planer_ideenviele.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { IDAUFTRAG } from '../../src/grund/ideen/id_auftrag.js';
import { IDVIELE } from '../../src/grund/ideen/id_viele.js';
import { BAUPLAN } from '../../src/grund/ideen/bau_plan.js';

const P = (n, k = 3) => ({ v: 1, name: `Ding ${n}`, size: [k, 1, 1], view: { turn: 10, tilt: 10 }, mats: { m: { kind: 'wood', color: '#a07040' } }, parts: Array.from({ length: k }, (_, i) => ({ is: 'box', at: [i, 0.5, 0], size: [1, 1, 1], mat: 'm' })) }), // prettier-ignore
  liest = (t, N) => IDVIELE.teile(typeof t === 'string' ? t : JSON.stringify(t), N).map(q => [q.nr, q.plan.name, q.plan.parts.length, q.ganz]); // prettier-ignore

// ---------------- what is asked ----------------
test('the order for a sheet stays a text, names its numbers, and asks for what the order for one thing asks for', () => {
  for (const sprache of ['de', 'en', 'fr', 'it', 'es', 'nl', 'pl', 'da', 'sv', 'cs', 'pt', 'tr', 'xx', ''])
    for (const nummern of [[1, 2, 3, 4], [97, 98, 99, 100], [5]]) {
      // (a ring in some of them takes most words)
      const t = IDVIELE.text({ sprache, nummern, ringe: nummern.slice(0, 3) });
      assert.ok(t.length < IDAUFTRAG.MAX, `${sprache} ${nummern}: ${t.length}`);
    }
  const t = IDVIELE.text({ nummern: [5, 6, 7] });
  assert.match(t, /^Bitte beschreibe die 3 Dinge/);
  assert.match(t, /\{"5":plan,"6":plan,"7":plan\}/);
  assert.match(t, /what it is, in German/);
  assert.match(IDVIELE.text({ sprache: 'en', nummern: [1, 2] }), /^Please describe the 2 things[^]*in English/);
  // (every form, material and plant of the single one is there)
  const eins = IDAUFTRAG.text(),
    formen = eins.split('\n').filter(z => /^(box|bar|tube|chain|lathe|plate|panel|loft|ball|plant|group|mats|Any part|Metres|[1-6]\.)/.test(z)); // prettier-ignore
  assert.ok(formen.length > 18);
  for (const z of formen) assert.ok(t.includes(z), z);
  const { plan, hinweise, fehler } = BAUPLAN.lies(t.split('\n').pop());
  assert.ok(!fehler && !hinweise.length && plan.parts.length > 3, 'its example is a plan');
  assert.ok(IDAUFTRAG.ist(t), 'it is our own question');
  assert.equal(IDAUFTRAG.danach(`Du\n${t}\nClaude\nHier: {}`), '\nClaude\nHier: {}');
});

test('the photographs lie there as they are: nothing is said about a cut, and a ring only where there is one', () => {
  const t = IDVIELE.text({ nummern: [1, 2, 3, 4] });
  assert.ok(!/full colour|faded|"cut"|nearer\./.test(t), 'nothing is faded, nothing is there twice');
  assert.ok(!/ring/.test(t.replace(/"closed" true for a ring|"rings"/g, '')), 'no ring');
  assert.match(IDVIELE.text({ nummern: [1, 2, 3, 4], ringe: [2, 4] }), /A thin pink ring in 2, 4 marks/);
});

test('what such a thing costs is asked for with each plan, and comes through', () => {
  assert.match(IDVIELE.text({ nummern: [1, 2] }), /"guess":"[^"]*","price":\[from,to in euros, new in Germany\],"mats"/);
  const [a, b] = IDVIELE.teile(JSON.stringify({ 1: { ...P(1), price: [900, 1400] }, 2: P(2) }), [1, 2]).map(q => BAUPLAN.lies(q.plan).plan); // prettier-ignore
  assert.deepEqual([a.price, b.price], [[900, 1400], undefined]);
});

// ---------------- what comes back ----------------
test('an answer for a sheet is taken apart, however a chat writes it', () => {
  const soll = [[5, 'Ding 5', 3, true], [6, 'Ding 6', 2, true], [7, 'Ding 7', 4, true]], // prettier-ignore
    A = { 5: P(5), 6: P(6, 2), 7: P(7, 4) },
    N = [5, 6, 7],
    z = q => '```json\n' + JSON.stringify(q, null, 1) + '\n```',
    WIE = {
      'as it was asked for': A,
      'with words round it': 'Gern, hier sind alle drei:\n' + z(A) + '\nViel Freude {und} Spaß!',
      'copied with the button of the page': 'json\nCode kopieren\n' + JSON.stringify(A),
      'each in a block of its own': N.map(n => z({ [n]: A[n] })).join('\n\n'),
      'each under its number': N.map(n => `### ${n}. Ding\n${z(A[n])}`).join('\n'),
      'each under its number, without blocks': N.map(n => `**Nummer ${n}**\njson\n${JSON.stringify(A[n])}`).join('\n'), // prettier-ignore
      'as a list': Object.values(A),
      'as a list with a name': { v: 1, plans: Object.values(A) },
      'one deeper': { plans: A },
      'the plan beside its number': N.map(n => ({ number: n, plan: A[n] })),
      'with curly marks': JSON.stringify(A).replace(/"([^"]*)"/g, '“$1”'),
      'names without marks': JSON.stringify(A).replace(/"(\w+)":/g, '$1: '),
      'counted from one again': { 1: A[5], 2: A[6], 3: A[7] },
      'its number among words': { 'Nr. 5': A[5], 'photo 6': A[6], '#7': A[7] },
    };
  for (const [wie, q] of Object.entries(WIE)) assert.deepEqual(liest(q, N), soll, wie);
  assert.deepEqual(liest(N.map(n => ({ nr: n, ...A[n] })).reverse(), N).sort(), soll, 'with the number in the plan');
});

test('of an answer that broke off, or is still being written, what is there is taken, and one knows what is missing', () => {
  const t = JSON.stringify({ 1: P(1), 2: P(2, 6), 3: P(3) }),
    im = t.indexOf('"at":[4,');
  assert.deepEqual(liest(t.slice(0, im), [1, 2, 3]), [[1, 'Ding 1', 3, true], [2, 'Ding 2', 4, false]]); // prettier-ignore
  // (nothing of the second is there that could be built)
  assert.deepEqual(liest(t.slice(0, t.indexOf('"mats"', t.indexOf('Ding 2')) + 12), [1, 2, 3]), [[1, 'Ding 1', 3, true]]); // prettier-ignore
  assert.deepEqual(liest('', [1, 2]), []);
  assert.deepEqual(liest('Das kann ich leider nicht.', [1, 2]), []);
});

test('one plan for a sheet: with its number, or with none when nobody can know', () => {
  assert.deepEqual(liest(P(9), [4]), [[4, 'Ding 9', 3, true]]);
  assert.deepEqual(liest(P(9), [3, 4]), [[null, 'Ding 9', 3, true]]);
  assert.deepEqual(liest({ 4: P(9) }, [3, 4]), [[4, 'Ding 9', 3, true]]);
  // (an answer for another sheet keeps its numbers)
  assert.deepEqual(
    liest({ 9: P(9), 10: P(10) }, [5, 6, 7, 8]).map(q => q[0]),
    [9, 10]
  );
  // (two for a sheet of four, counted from one: the first two)
  assert.deepEqual(
    liest({ 1: P(1), 2: P(2) }, [5, 6, 7, 8]).map(q => q[0]),
    [5, 6]
  );
});

test('a number stays one even where the answer is for several sheets at once', () => {
  const alle = [1, 2, 3, 4, 5, 6];
  assert.deepEqual(
    liest({ 4: P(4), 5: P(5), 6: P(6) }, alle).map(q => q[0]),
    [4, 5, 6]
  );
});

test('what is missing is asked for in one sentence, in the language of the page', () => {
  assert.match(IDVIELE.fehlt([7]), /Nummer 7/);
  assert.match(IDVIELE.fehlt([7, 8, 9]), /Nummern 7, 8 und 9/);
  assert.match(IDVIELE.fehlt([7, 8], 'en'), /numbers 7 and 8/);
  assert.match(IDVIELE.fehlt([7], 'fr'), /number 7/);
});

// ---------------- how they are dealt out, and how they lie there ----------------
test('four to a sheet at the most, and no sheet with a single one left over', () => {
  const je = n => IDVIELE.blaetter(Array.from({ length: n }, (_, i) => i + 1)).map(b => b.length);
  assert.deepEqual([1, 2, 4, 5, 6, 8, 9, 13].map(je), [[1], [2], [4], [3, 2], [3, 3], [4, 4], [3, 3, 3], [4, 3, 3, 3]]); // prettier-ignore
  assert.deepEqual(je(0), []);
  assert.deepEqual(IDVIELE.blaetter([2, 3, 7, 8, 9]), [[2, 3, 7], [8, 9]]); // prettier-ignore
});

test('the photographs fill their sheet, keep their shape, and none is much smaller than the others', () => {
  const KOPF = IDVIELE.KOPF;
  for (const V of [[1.33, 1.5, 0.75, 1], [0.56, 0.6, 0.7, 0.66], [1.5, 1.5, 1.5, 1.5], [3, 0.4, 1, 1], [1.4], [0.7, 1.5], [1, 1, 1]]) { // prettier-ignore
    const A = IDVIELE.anordnung(V),
      wo = `${V}: ${JSON.stringify(A)}`;
    assert.ok(Math.max(A.b, A.h) <= 2048 && A.b * A.h <= 2.6e6, wo);
    assert.equal(A.L.length, V.length);
    let flaeche = 0;
    A.L.forEach((q, i) => {
      assert.ok(Math.abs(q.b / q.h / V[i] - 1) < 0.02, `${i} its shape: ${wo}`);
      assert.ok(q.x >= 0 && q.y >= KOPF && q.x + q.b <= A.b && q.y + q.h <= A.h, `${i} inside, with room for its number above: ${wo}`); // prettier-ignore
      A.L.slice(0, i).forEach(r => assert.ok(r.x + r.b <= q.x || r.y + r.h + KOPF <= q.y || q.x + q.b <= r.x, `${i} lies over another: ${wo}`)); // prettier-ignore
      flaeche += q.b * q.h;
    });
    const G = A.L.map(q => q.b * q.h);
    assert.ok(Math.max(...G) < 6 * Math.min(...G), `sizes: ${wo}`);
    if (V.length > 1) assert.ok(flaeche > 0.72 * A.b * A.h, `${(flaeche / A.b / A.h).toFixed(2)} of it is photographs: ${wo}`); // prettier-ignore
    // (read from the left to the right, from above down)
    A.L.slice(1).forEach((q, i) => assert.ok(q.y > A.L[i].y || q.x > A.L[i].x, `order: ${wo}`));
  }
});
