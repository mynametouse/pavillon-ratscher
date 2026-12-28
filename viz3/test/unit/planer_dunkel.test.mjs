// planer: light or dark as the computer is set, on every page alike (docs/planer/schoenheit.md): what the pages with the four steps, the first page and „Meine Gärten“ need for it
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAERTENSTIL } from '../../src/grund/ablage/gaerten_stil.js';
const lies = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8').replace(/\/\*[^]*?\*\//g, ''),
  STIL = lies('planer/stil.css'),
  ANFANG = lies('planer/index.html'),
  RAHMEN = lies('shell/css/layout.css'),
  DUNKEL = /@media \(prefers-color-scheme: ?dark\) ?\{\s*:root(?::not\(\[data-theme="light"\]\))? ?\{([^}]*)\}/,
  werte = s => Object.fromEntries([...s.matchAll(/(--[a-z-]+):\s*([^;}]+)/g)].map(m => [m[1], m[2].trim()])),
  hell = werte(STIL.match(/^:root \{([^}]*)\}/m)[1]),
  dunkel = werte(STIL.match(DUNKEL)[1]);
const licht = f => {
    const h = f.length === 4 ? [...f.slice(1)].map(c => c + c) : f.slice(1).match(/../g),
      [r, g, b] = h.map(x => parseInt(x, 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  },
  abstand = (a, b) => {
    const [x, y] = [licht(a), licht(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };

test('the pages with the four steps: every colour has a dark value too, and no rule has a colour of its own', () => {
  for (const [name, w] of Object.entries(hell))
    if (w[0] === '#' && name !== '--gelb') assert.match(dunkel[name] || '', /^#/, name);
  const regeln = STIL.replace(/:root ?\{[^}]*\}/g, '');
  assert.deepEqual(
    [...new Set(regeln.match(/#[0-9a-f]{3,8}\b/gi))],
    ['#e2a21d', '#0003'],
    'the amber of a hint and a shadow stay as they are'
  );
});

test('what is written can be read, light and dark', () => {
  for (const [wie, w] of [
    ['hell', hell],
    ['dunkel', { ...hell, ...dunkel }],
  ])
    for (const [schrift, grund, wert] of [
      ['--tinte', '--grund', 7],
      ['--tinte', '--papier', 7],
      ['--tinte', '--feld', 7],
      ['--tinte', '--oben', 7],
      ['--tinte', '--hinweis', 7],
      ['--tinte', '--fehler', 7],
      ['--tinte', '--gewaehlt', 7],
      ['--leise', '--grund', 4.5],
      ['--leise', '--papier', 4.5],
      ['--leise', '--feld', 4.5],
      ['--auf', '--tinte', 7],
      ['--auf', '--tinte-hell', 7],
      ['--rot', '--platte', 4.5],
    ])
      assert.ok(
        abstand(w[schrift], w[grund]) >= wert,
        `${wie}: ${schrift} on ${grund} ${abstand(w[schrift], w[grund]).toFixed(2)}`
      );
  // the chosen half of a switch stands out from the other
  assert.ok(abstand(dunkel['--oben'], dunkel['--platte']) > 1.4);
});

test('the first page is dark in the colours of the 3D garden', () => {
  const a = werte(ANFANG.match(DUNKEL)[1]),
    r = werte(RAHMEN.match(DUNKEL)[1]);
  assert.equal(a['--paper'], r['--paper']);
  assert.equal(a['--ink'], r['--ink']);
  assert.equal(dunkel['--grund'], r['--paper']);
  assert.equal(dunkel['--tinte'], r['--ink']);
  // … and „Meine Gärten“ asks for these names, its fields have a dark value of their own
  for (const n of [
    '--paper',
    '--ink',
    '--muted',
    '--line',
    '--gg-feld',
    '--larch',
    '--gg-warnbg',
    '--gg-warnfg',
    '--gg-bad',
  ]) {
    assert.ok(a[n], n);
    assert.ok(GAERTENSTIL.includes(`var(${n},`), n);
  }
  assert.match(
    GAERTENSTIL,
    /prefers-color-scheme:dark\)\{:root:not\(\[data-theme="light"\]\) \.gp-gaerten\{--e:#2a2c27;--et:#e8e9e3\}/
  );
  assert.ok(!/(?:background|color):#(?:fff|23241f|3b3d35)[;}]/.test(GAERTENSTIL.replace(/\.gp-meldung\{[^}]*\}/g, '')));
});
