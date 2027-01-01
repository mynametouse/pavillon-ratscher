// v26-praxis (Falko, 23.12.2026: „Schön glätten, zusammenführen, Ordnung reinbringen“): ten tools instead of twenty (gg/gg_ordnung.js WERKZEUG, REITER).
// At most ten, every old name leads somewhere, every window has the one head, no visible text sends somebody to a name that is gone.
// Run: node --test viz3/test/unit/v26_werkzeuge.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GGORD as O } from '../../src/gg/gg_ordnung.js';
import { GGWOREIN } from '../../src/gg/gg_wochenende_rein.js';

const SRC = new URL('../../src/', import.meta.url),
  lies = f => fs.readFileSync(new URL(f, SRC), 'utf8'),
  // what stood in „Werkzeuge“ until V25, by the names in GG.tue(…)
  ALT = ['rundgang', 'vorher', 'jahre', 'bluete', 'verweilen', 'musik', 'gaeste', 'messen', 'zonen', 'sonne', 'pfade', 'luftbild', 'projekte', 'wochenende', 'versorgung', 'pflege', 'ernte', 'fertigung', 'tagebuch'];

test('at most ten tools, in three columns, each name once', () => {
  // (still: it has its place elsewhere on the screen, the window „Werkzeuge“ leaves it out)
  const W = Object.entries(O.WERKZEUG).filter(([, w]) => !w.still);
  assert.ok(W.length <= 10, W.map(([id]) => id).join(', '));
  assert.equal(new Set(W.map(([, w]) => w.name)).size, W.length);
  for (const [k] of O.SPALTEN) assert.ok(W.filter(([, w]) => w.s === k).length <= 4, k + ': no more than four in a column');
  // at most three parts – four pages in „Waldgarten“ (V27, the lead's brief) –, and no part in two tools
  const T = W.flatMap(([, w]) => w.teile || []);
  assert.equal(new Set(T).size, T.length);
  for (const [id, w] of W) assert.ok(!w.teile || (w.teile.length >= 2 && w.teile.length <= (id === 'waldgarten' ? 4 : 3)), id);
  assert.deepEqual([...T].sort(), Object.keys(O.REITER).sort());
  for (const [id, t] of Object.entries(O.REITER)) {
    assert.ok(O.WERKZEUG[t.g].teile.includes(id), id);
    assert.ok(t.name.length <= 11 && !/[A-Z].*[A-Z]/.test(t.name.slice(1)), `${id}: a word for a tab, not „${t.name}“`);
    assert.ok(t.satz.length >= 10 && t.satz.length <= 50, `${id}: ${t.satz}`);
  }
  // no two tabs of the whole program are called the same
  const N = Object.values(O.REITER).map(t => t.name);
  assert.equal(new Set(N).size, N.length, N.join(', '));
});

test('every old name leads to one place, and the search knows the words of before', () => {
  for (const id of ALT) assert.ok(O.WERKZEUG[id] || O.REITER[id], id);
  const L = [...Object.keys(O.REITER), ...Object.keys(O.WERKZEUG).filter(k => !O.WERKZEUG[k].teile)].map(id => {
    const w = O.werkzeug(id);
    return { id, name: w.voll || w.name, text: w.satz, such: w.such };
  });
  const findet = (wort, id) => {
    const F = O.finde(wort, L).treffer.map(t => (typeof t === 'number' ? L[t] : t).id);
    assert.ok(F.includes(id), `„${wort}“ finds ${F.join(', ') || 'nothing'}, not ${id}`);
  };
  for (const [wort, id] of [
    ['Blühkalender', 'bluete'],
    ['Vorher', 'vorher'],
    ['Nachher', 'vorher'],
    ['Verweilen', 'verweilen'],
    ['Radio', 'musik'],
    ['Musikbox', 'musik'],
    ['Fest', 'gaeste'],
    ['Platz-Finder', 'zonen'],
    ['Sonnenkarte', 'sonne'],
    ['Laufwege', 'pfade'],
    ['Luftbild', 'luftbild'],
    ['Dieses Wochenende', 'wochenende'],
    ['Projekte', 'projekte'],
    ['Bautagebuch', 'tagebuch'],
    ['Ernten', 'ernte'],
    ['Gartenkalender', 'arbeiten'],
    ['Versorgung', 'versorgung'],
    ['Strom', 'versorgung'],
    ['Pflege', 'pflege'],
    ['Messen', 'messen'],
    ['Rundgang', 'rundgang'],
    ['Jahre', 'jahre'],
    ['Zeitraffer', 'jahre'],
    ['Nährstoffe', 'miteinander'],
    ['Selbstversorgung', 'essen'],
    ['Totholz', 'tiere'],
    ['Stockwerke', 'aufbau'],
    ['Waldgarten', 'miteinander'],
    ['Permakultur', 'miteinander'],
    ['Fertigung', 'fertigung'],
  ])
    findet(wort, id);
});

test('one head for all windows: name, tabs, one ×; the tab one stands on is marked', () => {
  for (const [id, t] of Object.entries(O.REITER)) {
    if (t.ohne) continue;
    const h = O.kopf(id, 'data-x="zu"', 'dazu'),
      F = O.fenster(id);
    assert.equal((h.match(/class="gg-sq sm gg-kopf-x" data-x="zu"/g) || []).length, 1, id);
    assert.equal((h.match(/data-reiter="/g) || []).length, F.length > 1 ? F.length : 0, id);
    if (F.length > 1) {
      assert.equal((h.match(/aria-selected="true"/g) || []).length, 1, id);
      assert.ok(h.includes(`data-reiter="${id}" aria-selected="true"`) && h.includes(`<b>${O.WERKZEUG[t.g].name}</b>`), id);
    } else assert.ok(h.includes(`<b>${t.name}</b>`), id);
  }
  // music and sitting down are switches: no tab leads to them
  assert.deepEqual(O.fenster('gaeste'), ['gaeste']);
  // the modules take it from there and draw no head of their own
  for (const [f, id] of [
    ['gg/gg_bluete.js', 'bluete'],
    ['gg/gg_arbeiten.js', 'arbeiten'],
    ['gg/gg_ernte.js', 'ernte'],
    ['gg/gg_wochenende.js', 'wochenende'],
    ['gg/gg_projekte.js', 'projekte'],
    ['gg/gg_tagebuch.js', 'tagebuch'],
    ['gg/gg_pflege.js', 'pflege'],
    ['gg/gg_versorgung.js', 'versorgung'],
    ['gg/gg_sonne.js', 'sonne'],
    ['gg/gg_pfade_plan.js', 'pfade'],
    ['gg/gg_luftbild.js', 'luftbild'],
    ['gg/gg_gaeste_fenster.js', 'gaeste'],
    ['gg/gg_fertigung.js', 'fertigung'],
    ['gg/gg_jahre.js', 'jahre'],
  ])
    assert.match(lies(f), new RegExp(`GGORD\\.(kopf|reiter)\\(\\s*'${id}'`), f);
});

test('„Arbeiten“ has something to say in every month', () => {
  for (let m = 1; m <= 12; m++) {
    const L = GGWOREIN.GARTEN[m];
    assert.ok(L && L.length >= 3, m);
    for (const q of L) assert.ok(typeof q[0] === 'string' && q[0].length > 8 && q[1] >= 10 && q[1] <= 300, `${m}: ${q[0]}`);
  }
});

test('no text on the screen names a window that is gone', () => {
  const gone = /Blühkalender|Platz-Finder|Vorher \| Nachher|„Verweilen“|Garten gestalten/,
    D = ['gg', 'gbau', 'gplan', 'vs', 'modus'],
    F = [];
  for (const d of D)
    for (const f of fs.readdirSync(new URL(d + '/', SRC))) {
      if (!f.endsWith('.js')) continue;
      lies(`${d}/${f}`)
        .split('\n')
        .forEach((z, i) => {
          // (comments, the names under which something is kept in the browser)
          const q = z.replace(/\/\/ .*$/, '').replace(/\/\*.*?\*\//g, '');
          if (gone.test(q) && !/owner:/.test(q) && !/^\s*\*/.test(q)) F.push(`${d}/${f}:${i + 1} ${q.trim().slice(0, 90)}`);
        });
    }
  assert.deepEqual(F, []);
});

test('who asks whether something is a tool asks for the parts as well; „Was ist neu?“ leads to places that are there', () => {
  // (the help line of „Blüte“ stood among the gestures, because only the ten names were looked at)
  const r = lies('gg/gg_rahmen.js');
  for (const z of r.split('\n').filter(l => /GGORD\.WERKZEUG\[/.test(l))) assert.ok(/GGORD\.REITER\[/.test(z), z.trim());
  const fest = /else if \(\[([^\]]+)\]\.includes\(id\)\) return api\.zeigeFenster/.exec(r)[1].match(/[a-z]+/g);
  for (const [, id] of lies('gg/gg_neu.js').matchAll(/GG\.tue\('([a-z-]+)'\)/g)) assert.ok(O.WERKZEUG[id] || O.REITER[id] || fest.includes(id), id);
});
