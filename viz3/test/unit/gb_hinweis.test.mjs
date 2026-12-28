// V48: the adviser's remarks, one matter once (gbau/gb_hinweis_rein.js); the sentences are his own
// Run: node --test viz3/test/unit/gb_hinweis.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBHINWEIS as H } from '../../src/gbau/gb_hinweis_rein.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
const w = (text, id, lv = 'warn', art = 'bau', grund = 'G') => ({ lv, text, id, art, grund });
test('whom a sentence speaks of', () => {
  for (const [text, name, rest] of [
    ['Wildobst-Hecke steht nicht ganz auf dem Grundstück.', 'Wildobst-Hecke', 'steht nicht ganz auf dem Grundstück.'],
    [
      'Sauna: nur 1,2 m von der Grenze – 3 m Abstand halten.',
      'Sauna',
      'nur 1,2 m von der Grenze – 3 m Abstand halten.',
    ],
    ['Pergola und Hochbeet überschneiden sich.', 'Pergola und Hochbeet', 'überschneiden sich.'],
    [
      'Pergola und Hochbeet stehen weniger als 1 m auseinander.',
      'Pergola und Hochbeet',
      'stehen weniger als 1 m auseinander.',
    ],
    ['Das Dach von „Lange Halle“ ragt über die Grenze.', 'Lange Halle', 'Das Dach ragt über die Grenze.'],
    ['„Anlehndach“ steht 0,05 m vor der Wand.', 'Anlehndach', 'steht 0,05 m vor der Wand.'],
    [
      'Apfel ‘Topaz’: die Krone reicht ausgewachsen 1,1 m über das Gartenhaus.',
      'Apfel ‘Topaz’',
      'die Krone reicht ausgewachsen 1,1 m über das Gartenhaus.',
    ],
    [
      'Süßkirsche und Walnuss vertragen sich nicht (3 m, besser ab 8 m).',
      'Süßkirsche und Walnuss',
      'vertragen sich nicht (3 m, besser ab 8 m).',
    ],
  ])
    assert.deepEqual(H.teile(text), { name, rest }, text);
  assert.equal(H.teile('Der Teich liegt unter Linde.').name, '', 'one of its kind stands for itself');
});
test('what is to be done is no name: two jobs for the same trees stay two lines, each with its reason', () => {
  const L = [w('Beim Pflanzen einen Wühlmauskorb um den Ballen: Apfel, Quitte.', 1, 'hint', 'g', 'Mäuse'), w('Mit Pfahl pflanzen und anbinden: Apfel, Quitte.', 2, 'hint', 'g', 'Wind')], // prettier-ignore
    G = H.gruppen(L);
  assert.deepEqual(G.map(g => [g.kopf, g.grund, g.L.length]), L.map(q => [q.text, q.grund, 1])); // prettier-ignore
});
test('one matter, one line; the places behind it, each with a name of its own', () => {
  const L = [
      w('Wildobst-Hecke steht nicht ganz auf dem Grundstück.', 1),
      w('Pergola und Hochbeet überschneiden sich.', 2),
      w('Wildobst-Hecke steht nicht ganz auf dem Grundstück.', 3),
      w('Lange Halle steht nicht ganz auf dem Grundstück.', 4),
      w('Sauna: nur 1,2 m von der Grenze – 3 m Abstand halten.', 5),
      w('Gartenhaus: nur 0,4 m von der Grenze – 3 m Abstand halten.', 6),
      w('Gartenhaus: nur 0,4 m von der Grenze – 3 m Abstand halten.', 7, 'hint'),
    ],
    G = H.gruppen(L);
  assert.deepEqual(
    G.map(g => [g.lv, g.kopf, g.L.map(q => [q.w.id, q.kurz])]),
    [
      [
        'warn',
        'Steht nicht ganz auf dem Grundstück',
        [
          [1, 'Wildobst-Hecke 1'],
          [3, 'Wildobst-Hecke 2'],
          [4, 'Lange Halle'],
        ],
      ],
      ['warn', 'Pergola und Hochbeet überschneiden sich.', [[2, 'Pergola und Hochbeet']]],
      [
        'warn',
        'Nur 0,4 bis 1,2 m von der Grenze – 3 m Abstand halten',
        [
          [5, 'Sauna'],
          [6, 'Gartenhaus'],
        ],
      ],
      ['hint', 'Gartenhaus: nur 0,4 m von der Grenze – 3 m Abstand halten.', [[7, 'Gartenhaus']]],
    ]
  );
  assert.equal(
    G.reduce((s, g) => s + g.L.length, 0),
    L.length,
    'nothing is lost'
  );
});
test('a remark may say where more stands about it; without that nothing is added', () => {
  const { mehr } = GBREGELN;
  assert.deepEqual([mehr({ text: 'x' }), mehr({ link: null })], ['', '']);
  assert.equal(mehr({ link: { wort: 'Plan ansehen', url: 'https://a.de/x?a=1&b="2"' } }), '<a class="gb-mehr" href="https://a.de/x?a=1&#38;b=&#34;2&#34;" target="_blank" rel="noopener">Plan ansehen</a>'); // prettier-ignore
  // (whose page it is, where that is not to be seen otherwise; no sentence for the translator)
  assert.match(mehr({ link: { wort: 'Plan <b>', url: 'http://a.de/', wo: 'a.de' } }), />Plan &#60;b&#62;<\/a><span class="gb-mehr" translate="no"> \(a\.de\)<\/span>$/); // prettier-ignore
  assert.equal(mehr({ link: { wort: 'x', url: 'javascript:alert(1)' } }), '');
  // one matter in one line: its link goes with it
  const G = H.gruppen([{ ...w('Für das Grundstück gilt: Plan 5.', 0, 'hint'), link: { wort: 'W', url: 'https://a.de/' } }, w('Sauna: zu nah.', 1)]); // prettier-ignore
  assert.deepEqual(G.map(g => mehr(g)), ['<a class="gb-mehr" href="https://a.de/" target="_blank" rel="noopener">W</a>', '']); // prettier-ignore
});
