// „Was alles geht“ (…/planer/alles.html): the list itself. That every entry opens where it says: viz3/test/planer_alles.py
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HIER = path.dirname(fileURLToPath(import.meta.url)),
  VIZ = path.join(HIER, '../..'),
  EN = path.join(VIZ, 'src/grund/sprache/en');
const SPEICHER = new Map();
globalThis.localStorage = {
  getItem: k => (SPEICHER.has(k) ? SPEICHER.get(k) : null),
  setItem: (k, v) => SPEICHER.set(k, String(v)),
};
const { ALLES } = await import('../../src/grund/pruefer/alles_liste.js');
const { GGORD } = await import('../../src/gg/gg_ordnung.js');
const { UEBERSETZER } = await import('../../src/grund/sprache/uebersetzer.js');
const { FINGERWORT } = await import('../../src/grund/sprache/finger.js');

test('every entry says what it is, what one gets, where it stands, and opens something', () => {
  const ids = ALLES.L.map(e => e.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.length >= 20 && ALLES.GRUPPEN.every(g => g.name && g.L.length));
  for (const e of ALLES.L) {
    assert.match(e.id, /^[a-z]+$/);
    for (const k of ['name', 'satz', 'weg']) assert.ok(e[k], `${e.id}: ${k}`);
    assert.ok(!!e.seite !== !!e.auf, `${e.id}: a page or a place in the garden`);
    if (e.seite) assert.ok(fs.existsSync(path.join(VIZ, 'planer', e.seite)), e.seite);
    else assert.ok(e.tu, `${e.id}: what to do there`);
    assert.ok(e.name.length <= 32 && e.satz.length <= 90, `${e.id} is too long for its line`);
    assert.ok([undefined, 'platz', 'garten'].includes(e.braucht), e.id);
  }
});
test('every entry has a sign of its own on the page', () => {
  const S = fs.readFileSync(path.join(VIZ, 'src/grund/pruefer/alles_seite.js'), 'utf8'),
    T = S.slice(S.indexOf('BILD = {'));
  for (const e of ALLES.L) assert.match(T, new RegExp(`\\n      ${e.id}:`), `${e.id} has no picture`);
});
test('on a phone an entry speaks of no side, no key and no mouse', () => {
  for (const e of ALLES.L.filter(e => e.auf)) {
    const da = e.finger || FINGERWORT.de(e.tu);
    assert.doesNotMatch(
      da,
      /[Kk]lick|\b[Ll]inks auf|\b[Rr]echts (stellst|änderst|entstehen|ins|auf)|Taste|Maus|\b(Esc|R|X|E)\b/,
      e.id
    );
    if (e.finger) assert.notEqual(e.finger, FINGERWORT.de(e.tu), `${e.id}: that word turns by itself`);
  }
});
test('the shelves and tools named are those of the garden', () => {
  const eigene = new Set(['foto', 'hoehenlinien', 'Boden formen']); // (the planner's own: viz3/planer/naht_fotos.py, naht_formen.py)
  for (const { id, auf } of ALLES.L.filter(e => e.auf)) {
    const [art, wo, gruppe] = auf;
    if (art === 'regal') {
      assert.ok(GGORD.fach(wo), `${id}: shelf ${wo}`);
      if (gruppe && !eigene.has(gruppe)) assert.equal(GGORD.gruppe(wo, gruppe), gruppe, `${id}: ${gruppe}`);
    } else if (art === 'werk')
      assert.ok(eigene.has(wo) || GGORD.WERKZEUG[wo] || GGORD.REITER[wo], `${id}: tool ${wo}`); // prettier-ignore
    else if (art === 'suche') assert.ok(wo.length > 3, id);
    else if (art === 'fenster') assert.ok(['listen', 'hinweise', 'entwplus'].includes(wo), id);
    else assert.equal(art, 'tu', id);
  }
});
test('„Weiter“ leads once through all that opens in the garden', () => {
  const L = [];
  for (let e = ALLES.nach(''); e && L.length < 100; e = ALLES.nach(e.id)) L.push(e.id);
  assert.deepEqual(L, ALLES.L.filter(e => e.auf).map(e => e.id)); // prettier-ignore
  assert.equal(ALLES.von('gibt-es-nicht'), null);
});
test('what was looked at is remembered, once; what does not belong there does no harm', () => {
  assert.deepEqual(ALLES.lies(), { gesehen: [], garten: '' });
  ALLES.merke('boden');
  ALLES.merke('boden');
  ALLES.gartenIst('g1');
  ALLES.merke('teilen');
  assert.deepEqual(ALLES.lies(), { gesehen: ['boden', 'teilen'], garten: 'g1' });
  SPEICHER.set('gp-alles', JSON.stringify({ gesehen: ['weg', 'boden'], garten: 3 }));
  assert.deepEqual(ALLES.lies(), { gesehen: ['boden'], garten: '3' });
  SPEICHER.set('gp-alles', '{');
  assert.deepEqual(ALLES.lies().gesehen, ['boden']);
});
test('the garden at the main address is named only to whoever came from there', () => {
  const da = () =>
    ALLES.sicht()
      .flatMap(g => g.L)
      .map(e => e.id);
  assert.ok(!da().includes('ratscher') && da().length === ALLES.L.length - 1);
  SPEICHER.set('gp-von', 'ratscher'); // (grund/ablage/zurueck.js)
  assert.deepEqual(
    da(),
    ALLES.L.map(e => e.id)
  );
  SPEICHER.delete('gp-von');
});

test('all of it can be read in English', () => {
  // (as the page does it: sentence by sentence, notes on what has no English)
  const T = {},
    offen = new Set();
  for (const f of fs.readdirSync(EN)) if (f !== 'ohne.json') Object.assign(T, JSON.parse(fs.readFileSync(path.join(EN, f), 'utf8'))); // prettier-ignore
  const u = UEBERSETZER.baue(T, { offen }),
    S = [...ALLES.GRUPPEN.map(g => g.name), ...ALLES.L.flatMap(e => [e.name, e.satz, e.weg, e.tu, e.finger, e.fehlt])].filter(Boolean); // prettier-ignore
  assert.deepEqual(S.filter(s => u(s) === s), []); // prettier-ignore
  assert.deepEqual([...offen], []);
});
