// The bars of the garden mode on a phone (src/gg/gg_daumen.js): what stands in them, and that the buttons carry the marks the frame, the clips and the lessons look for.
import test from 'node:test';
import assert from 'node:assert/strict';
let voll = { enabled: false };
globalThis.window = globalThis.window || globalThis;
globalThis.matchMedia = globalThis.matchMedia || (() => ({ matches: false }));
globalThis.document = {
  documentElement: { dataset: { handy: '1' }, requestFullscreen() {} },
  get fullscreenEnabled() { return voll.enabled; },
  addEventListener() {},
  querySelector: () => null,
  querySelectorAll: () => [],
}; // prettier-ignore
const { GGDAUMEN } = await import('../../src/gg/gg_daumen.js');
const Z = (o = {}) => ({
  ic: n => `<svg data-n="${n}"></svg>`,
  esc: t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
  k: 'B', name: 'Kiesgarten', n: 12, summe: '16.810 €', zurueck: true, vor: false, werkstatt: false, warnt: false, rat: '4 Tipps', ...o,
}); // prettier-ignore
const knoepfe = h => [...h.matchAll(/<button[^>]*>/g)].map(m => m[0]);

test('above: the name of the draft with its costs, one step back, and one forward only when there is one', () => {
  const h = GGDAUMEN.oben(Z());
  assert.match(h, /<b>Kiesgarten<\/b><small>Entwurf B · 16\.810 €<\/small>/);
  assert.match(h, /data-gg="undo"[^>]*aria-label="Rückgängig">/);
  assert.doesNotMatch(h, /data-gg="redo"/);
  assert.match(GGDAUMEN.oben(Z({ vor: true })), /data-gg="redo"/);
  assert.match(GGDAUMEN.oben(Z({ zurueck: false })), /data-gg="undo"[^>]* disabled>/); // (a door that is shut stays to be seen)
  assert.match(GGDAUMEN.oben(Z({ name: '', n: 0 })), /<b>Entwurf B<\/b><small>noch nichts geplant<\/small>/);
  assert.match(GGDAUMEN.oben(Z({ name: '<b>x' })), /&lt;b&gt;x/);
});
test('… and out of the workshop it is the way back', () => {
  const h = GGDAUMEN.oben(Z({ werkstatt: true }));
  assert.match(h, /data-bereich="garten"/);
  assert.match(h, /Zurück zum Garten/);
});
test('a browser that knows no full screen has no button for it', () => {
  voll.enabled = false;
  assert.doesNotMatch(GGDAUMEN.oben(Z()), /data-gd="voll"/);
  voll.enabled = true;
  assert.match(GGDAUMEN.oben(Z()), /data-gd="voll" aria-pressed="false" aria-label="Vollbild"/);
});
test('below: the three views, the library and „Mehr“, each with a word; the one that is on says so', () => {
  const h = GGDAUMEN.unten({ ...Z(), ansicht: 'vogel', ansichten: { plan: 'Plan', vogel: 'Vogelblick', fuss: 'Zu Fuß' }, bibliothek: true, mehr: false }); // prettier-ignore
  assert.equal(knoepfe(h).length, 5);
  assert.match(h, /data-v="vogel" aria-pressed="true"/);
  assert.match(h, /data-v="plan" aria-pressed="false"/);
  assert.match(h, /data-gd="bibliothek" aria-expanded="true"/);
  for (const w of ['Plan', 'Vogelblick', 'Zu Fuß', 'Bibliothek', 'Mehr'])
    assert.match(h, new RegExp(`<span>${w}</span>`));
});
test('„Mehr“: what stands in the bar of a laptop, with the same marks; what a garden does not have is not there', () => {
  const W = [{ name: 'Messen', satz: 'Abstände & Längen', an: true, bild: '<svg></svg>', wie: 'data-w="messen"' }];
  const h = GGDAUMEN.mehr({ ...Z(), jeder: true, zeit: '15:50 Uhr', geniessen: true, teilen: true, werkzeuge: W, fuss: [['data-gg="ende"', 'Meine Gärten']] }); // prettier-ignore
  for (const m of ['data-knopf="jahreszeit"', 'data-gg="listen"', 'data-gg="hinweise"', 'data-bereich="geniessen"', 'data-akt="teilen"', 'data-nur', 'data-hilfe', 'data-gg="menu"', 'data-gg="ende"', 'data-w="messen"']) assert.ok(h.includes(m), m); // prettier-ignore
  assert.match(h, /gd-zeile on" data-w="messen"/);
  assert.match(h, /Abstände &amp; Längen/);
  assert.ok(!h.includes('data-bereich="werkstatt"') && !h.includes('data-gg="vorschlaege"'));
  assert.match(GGDAUMEN.mehr({ ...Z({ warnt: true, rat: '2 Hinweise' }), werkzeuge: [], fuss: [] }), /<b>Hinweise<\/b><small>2 Hinweise/); // prettier-ignore
});
