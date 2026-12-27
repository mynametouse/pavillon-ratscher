// Which plant suits a place (src/grund/klima/passt.js): frost, light, soil, pH, water, season – with the reason in words. Real plants of the planner, made-up places.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PASST } from '../../src/grund/klima/passt.js';

const alle = JSON.parse(
    fs.readFileSync(new URL('../../extra/pflanzen/dist/gartenplaner/pflanzen.json', import.meta.url), 'utf8')
  ).arten,
  P = id => alle.find(p => p.id === id);
const klima = (o = {}) => ({ zone: '7b', tmin: -13.4, frostfrei: ['04-22', '10-20'], spaet: '05-08', regen: [40, 35, 45, 45, 65, 70, 80, 70, 50, 45, 45, 45], sonne: Array(12).fill(4.5), heiss: 8, ...o }), // prettier-ignore
  mild = klima({ zone: '8b', tmin: -8, frostfrei: ['04-05', '11-05'], spaet: '04-22' }),
  berg = klima({ zone: '5b', tmin: -24, frostfrei: ['05-18', '10-01'], spaet: '06-04' }),
  lehm = { art: 'lehm', ph: 6.8 },
  ort = (o = {}) => ({ klima: klima(), boden: lehm, licht: 'sonne', ...o });
const wie = (id, o) => PASST.pflanze(P(id), o);
const grund = (r, was) => r.gruende.find(g => g.was === was);

test('a hardy tree in good soil and sun: yes, and why', () => {
  const r = wie('apfel-topaz', ort());
  assert.equal(r.passt, 'ja', r.warum);
  assert.match(r.warum, /winterhart/i);
  assert.match(r.warum, /Lehm/);
  assert.ok(r.warum.length < 140, r.warum);
});

test('frost: safe, on the edge, too cold', () => {
  const fig = { id: 'x', name: 'Feige', form: 'strauch', laub: 'sommergruen', licht: ['sonne'], boden: { art: ['lehm'], ph: [6, 8], feuchte: ['frisch'], staunaesse: 'nein' }, frosthaerte_c: -15, bluete: null }; // prettier-ignore
  assert.equal(PASST.pflanze(fig, ort({ klima: mild })).passt, 'ja');
  const r = PASST.pflanze(fig, ort());
  assert.equal(r.passt, 'knapp');
  assert.match(r.warum, /Winterschutz|geschützt/);
  const n = PASST.pflanze(fig, ort({ klima: berg }));
  assert.equal(n.passt, 'nein');
  assert.match(n.warum, /−15 °C/);
  assert.match(n.warum, /−24 °C/);
});

test('a tender herb is told to go into a pot', () => {
  const r = wie('rosmarin', ort());
  assert.equal(r.passt, 'nein');
  assert.match(r.warum, /Topf|Kübel/);
});

test('annuals do not have to survive the winter, but want a summer', () => {
  const r = wie('tomate', ort());
  assert.equal(r.passt, 'ja', r.warum);
  assert.match(r.warum, /15\. Mai/, 'when it may go outside: a week after the last frost of nine years in ten');
  assert.equal(grund(r, 'frost'), undefined);
  assert.equal(wie('tomate', ort({ klima: berg })).passt, 'knapp');
  assert.equal(wie('erbse', ort({ klima: berg })).passt, 'ja');
  assert.equal(wie('petersilie', ort()).passt, 'ja', 'sown again every year or two');
});

test('light: in the list, one step off, two steps off', () => {
  const sand = { art: 'sand', ph: 6.8 };
  assert.equal(wie('lavendel', ort({ licht: 'sonne', boden: sand })).passt, 'ja');
  const r = wie('lavendel', ort({ licht: 'halbschatten', boden: sand }));
  assert.equal(r.passt, 'knapp');
  assert.match(r.warum, /Sonne/);
  assert.equal(wie('lavendel', ort({ licht: 'schatten' })).passt, 'nein');
  assert.equal(wie('funkie', ort({ licht: 'schatten' })).passt, 'ja');
  assert.match(grund(wie('funkie', ort({ licht: 'sonne' })), 'licht')?.text || 'schattiger', /schattig/);
});

test('light may come as hours of sun', () => {
  assert.equal(PASST.licht(8), 'sonne');
  assert.equal(PASST.licht(6), 'sonne');
  assert.equal(PASST.licht(4), 'halbschatten');
  assert.equal(PASST.licht(1.5), 'schatten');
  assert.equal(wie('lavendel', ort({ licht: 1 })).passt, 'nein');
  assert.equal(wie('lavendel', ort({ licht: 9, boden: { art: 'sand', ph: 6.8 } })).passt, 'ja');
});

test('soil: what to do when it is too heavy or too light', () => {
  const r = wie('lavendel', ort({ boden: { art: 'ton', ph: 7 } }));
  assert.equal(r.passt, 'knapp');
  assert.match(grund(r, 'boden').text, /Sand|Hochbeet/);
  const s = wie('rotbuche', ort({ boden: { art: 'sand', ph: 6 } }));
  assert.equal(s.passt, 'knapp');
  assert.match(grund(s, 'boden').text, /Kompost/);
  assert.equal(wie('hundsrose', ort({ boden: { art: 'schluff', ph: 7 } })).passt, 'ja');
});

test('pH: blueberries want it sour', () => {
  const r = wie('kulturheidelbeere', ort());
  assert.equal(r.passt, 'nein');
  assert.match(r.warum, /Moorbeet|Kübel/);
  assert.equal(wie('kulturheidelbeere', ort({ boden: { art: 'sand', ph: 4.4 } })).passt, 'ja');
  const u = wie('kulturheidelbeere', ort({ boden: { art: 'lehm', ph: null } }));
  assert.equal(u.passt, 'knapp', 'nobody knows the pH: a common garden soil is not that sour');
  assert.match(u.warum, /sauren Boden/);
  const p = wie('gartenerdbeere', ort({ boden: { art: 'lehm', ph: 7.3 } }));
  assert.equal(p.passt, 'knapp');
  assert.match(p.warum, /pH/);
});

test('a guessed pH is no reason to say no', () => {
  const p = { ...P('apfel-topaz'), boden: { ...P('apfel-topaz').boden, ph: [6, 6.5] } };
  assert.equal(PASST.pflanze(p, ort({ boden: { art: 'lehm', ph: 7.6 } })).passt, 'nein');
  const r = PASST.pflanze(p, ort({ boden: { art: 'lehm', ph: 7.6, quelle: 'SoilGrids' } }));
  assert.equal(r.passt, 'knapp');
  assert.equal(wie('mangold', ort({ boden: { art: 'lehm', ph: 5.2 } })).passt, 'knapp', 'too sour: lime helps');
  assert.equal(wie('mangold', ort({ boden: { art: 'lehm', ph: 4.2 } })).passt, 'nein');
});

test('water: a tree of the river bank on dry sand', () => {
  const r = wie('schwarzerle', ort({ klima: klima({ regen: Array(12).fill(38) }), boden: { art: 'sand', ph: 6 } }));
  assert.equal(r.passt, 'knapp');
  assert.match(grund(r, 'wasser').text, /feucht|nass/);
  assert.equal(grund(wie('lavendel', ort({ klima: klima({ regen: Array(12).fill(38) }), boden: { art: 'sand', ph: 6.8 } })), 'wasser').passt, 'ja'); // prettier-ignore
});

test('much rain is no harm: at the foot of the Alps most plants suit as well', () => {
  const nass = klima({ regen: [60, 52, 61, 56, 101, 105, 115, 112, 83, 68, 63, 63] }),
    gut = PASST.liste(alle, ort({ klima: nass }), { nur: 'ja' }).length;
  assert.ok(gut >= PASST.liste(alle, ort(), { nur: 'ja' }).length - 5, String(gut));
  const r = wie('lavendel', ort({ klima: nass, boden: { art: 'ton', ph: 7 } }));
  assert.equal(grund(r, 'wasser').passt, 'knapp', 'but on clay the water stays');
  assert.equal(grund(wie('rosmarin', ort({ klima: mild, boden: lehm })), 'wasser').passt, 'knapp', 'wants it dry');
});

test('a blossom that freezes: in the cold valley a risk, on the Rhine not', () => {
  const r = wie('birne-conference', ort({ klima: klima({ frostfrei: ['05-02', '10-10'], spaet: '05-18' }) }));
  assert.equal(r.passt, 'knapp');
  assert.match(r.warum, /Blüte/);
  assert.equal(wie('birne-conference', ort({ klima: mild })).passt, 'ja');
  assert.equal(grund(wie('hasel', ort({ klima: berg })), 'bluete'), undefined, 'the hazel blossoms in winter anyway');
});

test('what is not known is left out, not guessed', () => {
  const r = PASST.pflanze(P('apfel-topaz'), {});
  assert.equal(r.passt, 'ja');
  assert.equal(r.gruende.length, 0);
  assert.match(r.warum, /fehlen|weiß/);
  assert.equal(
    PASST.pflanze(P('apfel-topaz'), { klima: klima() }).gruende.some(g => g.was === 'licht'),
    false
  );
  assert.throws(() => PASST.pflanze(null, ort()), TypeError);
});

test('all plants of the planner get a verdict and a sentence, for every kind of place', () => {
  for (const k of [klima(), mild, berg])
    for (const art of ['sand', 'lehm', 'ton', 'schluff'])
      for (const licht of ['sonne', 'halbschatten', 'schatten'])
        for (const p of alle) {
          const r = PASST.pflanze(p, { klima: k, boden: { art, ph: 6.5 }, licht });
          assert.ok(['ja', 'knapp', 'nein'].includes(r.passt));
          assert.ok(r.warum.length > 10 && !/undefined|NaN|null|\{|  /.test(r.warum), p.id + ': ' + r.warum);
          assert.match(r.warum, /[.!]$/, p.id + ': ' + r.warum);
        }
});

test('the list: what suits comes first, with the reason', () => {
  const L = PASST.liste(alle, ort());
  assert.equal(L.length, alle.length);
  const rang = { ja: 0, knapp: 1, nein: 2 };
  for (let i = 1; i < L.length; i++) assert.ok(rang[L[i - 1].passt] <= rang[L[i].passt]);
  assert.ok(
    L.filter(p => p.passt === 'ja').length > 60,
    'a common garden suits most of them: ' + L.filter(p => p.passt === 'ja').length
  );
  assert.ok(L[0].id && L[0].name && L[0].warum);
  assert.equal(L.find(p => p.id === 'kulturheidelbeere').passt, 'nein');
  const nur = PASST.liste(alle, ort({ licht: 'schatten' }), { nur: 'ja' });
  assert.ok(nur.length > 5 && nur.every(p => p.passt === 'ja'));
  assert.ok(nur.some(p => p.id === 'funkie'));
});

test('south of the equator the blossom and the summer are half a year later', () => {
  const nord = {
      zone: '7b',
      tmin: -14,
      frostfrei: ['04-28', '10-12'],
      spaet: '05-14',
      regen: [80, 80, 80, 80, 20, 20, 20, 20, 80, 80, 80, 80],
      sonne: Array(12).fill(5),
      heiss: 5,
    },
    sued = {
      ...nord,
      frostfrei: ['10-28', '04-12'],
      spaet: '11-14',
      regen: [20, 20, 80, 80, 80, 80, 80, 80, 80, 80, 20, 20],
    },
    pfirsich = {
      id: 'x',
      name: 'X',
      schicht: 'baum',
      frosthaerte_c: -25,
      bluete: { monate: [4, 4], spaetfrost: 'hoch' },
      boden: { feuchte: ['feucht'] },
    },
    tomate = { id: 'y', name: 'Y', schicht: 'kraut', lebensdauer_j: 1, frosthaerte_c: 1, boden: {} },
    lies = (p, k) => Object.fromEntries(PASST.pflanze(p, { klima: k }).gruende.map(g => [g.was, g])),
    N = lies(pfirsich, nord),
    S = lies(pfirsich, sued);
  assert.match(N.bluete.text, /April/);
  assert.match(S.bluete.text, /Oktober/);
  assert.deepEqual([S.wasser.passt, S.wasser.text], [N.wasser.passt, N.wasser.text]);
  assert.notEqual(N.wasser.passt, 'ja');
  assert.equal(lies(tomate, sued).sommer.passt, lies(tomate, nord).sommer.passt);
});
