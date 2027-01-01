// the worker that draws gardens beside the page, seen from the page (gbau/gb_entwurf.js, docs/planer/tempo.md): it may take its time as long as it says that it goes on; a silent
// one is replaced and asked again. Only when that does not help the page draws itself – fifteen templates on a big plot are more than a minute in pieces that hold up the picture
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
const ERSATZ = {
  'head.js': "export const BASE = './';",
  'gplan.js': 'export const GPLAN = { data: { roh: {} }, loadData: async () => {} };',
  'gb_ideen.js': 'export const GBIDEEN = { quelle: () => ({}) };',
  'gb_gruen.js': 'export const GBGRUEN = { atlas() {} };',
  'gb_wiesenbild.js': 'export const GBWIESENBILD = { bild() {} };',
};
registerHooks({
  resolve(s, c, next) {
    const e = /gb_entwurf\.js$/.test(c.parentURL || '') && ERSATZ[s.split('/').pop()];
    return e ? { url: 'data:text/javascript,' + encodeURIComponent(e), shortCircuit: true } : next(s, c);
  },
});
globalThis.window = globalThis;
globalThis.document = { baseURI: 'http://garten/' };
// (a small machine: one worker for everything; the shelf on a larger one further down)
const kerne = n =>
  Object.defineProperty(globalThis, 'navigator', { value: { hardwareConcurrency: n }, configurable: true });
kerne(2);
const HELFER = [];
globalThis.Worker = class {
  constructor() {
    this.post = [];
    HELFER.push(this);
  }
  postMessage(m) {
    this.post.push(m);
  }
  terminate() {
    this.tot = true;
  }
  // it answers the question for these templates
  sagt(was, m) {
    this.onmessage({ data: { nr: this.fragen(was).at(-1).nr, ...m } });
  }
  fragen(was) {
    return this.post.filter(m => m.vorschlaege && m.vorschlaege.nur === was);
  }
};
// (a garden of the planner whose browser keeps no shelf yet; whether it keeps any is asked once, at the start)
globalThis.GRUNDSTUECK = {};
const SCHRANK = { gefragt: [], da: false };
Object.defineProperty(globalThis, 'caches', {
  value: { has: async n => (SCHRANK.gefragt.push(n), SCHRANK.da) },
  configurable: true,
});
mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
const { GBENTWURF } = await import('../../src/gbau/gb_entwurf.js'),
  ORT = {},
  gleich = () => new Promise(r => setImmediate(r)),
  sekunden = n => mock.timers.tick(n * 1000);
delete globalThis.GRUNDSTUECK;

test('called ahead it starts and waits: nothing is asked, nobody loses patience', () => {
  GBENTWURF.ruf();
  GBENTWURF.ruf();
  assert.deepEqual(HELFER.map(w => w.post.length), [0]); // prettier-ignore
  sekunden(40);
  assert.ok(!HELFER[0].tot);
});

test('however long a garden takes: who says that he goes on is waited for', async () => {
  const L = [],
    p = GBENTWURF.vorschlaege(ORT, { nur: 'wald' }, z => L.push(z)),
    w = HELFER[0];
  sekunden(0.1); // (the leaves are painted once it has its question: a tenth of a second nobody has to wait for)
  assert.deepEqual(w.post.map(m => Object.keys(m)[0]), ['daten', 'site', 'vorschlaege', 'bilder']); // prettier-ignore
  for (let i = 1; i < 30; i++) {
    sekunden(9);
    w.sagt('wald', { mehr: true, schritt: i });
  }
  w.sagt('wald', { mehr: true, karten: [{ id: 'wald' }], reihe: ['wald'] });
  sekunden(60); // (what it costs comes last, nobody waits for that)
  assert.ok(!w.tot);
  w.sagt('wald', { ende: true });
  assert.equal(await p, true);
  assert.equal(L.length, 30);
  assert.equal(GBENTWURF.stand.start, 1);
});

test('a silent one is replaced, and the new one is asked for all that was still to come', async () => {
  // (every single step takes longer on a bigger plot: twenty seconds on 16 000 m²)
  const gross = { boundary: [[0, 0], [100, 0], [100, 160], [0, 160]] }, // prettier-ignore
    alle = GBENTWURF.vorschlaege(gross, {}, () => {}),
    eins = GBENTWURF.vorschlaege(gross, { nur: 'abend' }, () => {});
  sekunden(18);
  await gleich();
  assert.ok(!HELFER[0].tot, 'it is still at it');
  sekunden(4);
  await gleich();
  assert.ok(HELFER[0].tot, 'but nobody waits for ever');
  const w = HELFER[1];
  assert.ok(w && !w.tot, 'a new one is there');
  assert.deepEqual([w.fragen(undefined).length, w.fragen('abend').length], [1, 1]);
  assert.ok(w.post.some(m => m.site) && w.post.some(m => m.daten), 'it got the plot and the plants first');
  w.sagt('abend', { ende: true });
  w.sagt(undefined, { ende: true });
  assert.deepEqual([await alle, await eins], [true, true]);
});

test('a mistake in the drawing itself is no reason to ask again', async () => {
  const p = GBENTWURF.vorschlaege(ORT, { nur: 'kaputt' }, () => {});
  HELFER[1].sagt('kaputt', { fehler: 'TypeError' });
  assert.equal(await p, null);
  assert.ok(!HELFER[1].tot);
});

test('the shelf on a larger machine: several workers share it, and all but the first one go as soon as they are done', async () => {
  kerne(8);
  const L = [],
    vor = HELFER.length,
    p = GBENTWURF.vorschlaege(ORT, { antworten: { wer: 'zwei' } }, z => L.push(z)),
    w = [HELFER[1], ...HELFER.slice(vor)],
    sagt = (i, m) => w[i].onmessage({ data: { nr: w[i].fragen(undefined).at(-1).nr, ...m } });
  assert.equal(w.length, 3);
  for (const [i, h] of w.entries()) {
    const f = h.fragen(undefined).at(-1).vorschlaege;
    assert.deepEqual([f.teil, f.antworten], [[i, 3], { wer: 'zwei' }]);
    assert.ok(f.lauf && f.lauf === w[0].fragen(undefined).at(-1).vorschlaege.lauf, 'one shelf');
    assert.ok(h.post.some(m => m.site) && h.post.some(m => m.daten), 'it got the plot and the plants first');
  }
  // seven gardens: the page counts down from seven, whoever is first
  sagt(1, { mehr: true, rest: 2, von: 7 });
  sagt(1, { mehr: true, karten: [{ id: 'b' }], rest: 1 });
  sagt(0, { mehr: true, rest: 3, von: 7 });
  sagt(2, { mehr: true, rest: 2, von: 7 });
  sagt(0, { mehr: true, karten: [{ id: 'a' }], rest: 2 });
  sagt(2, { mehr: true, karten: [{ id: 'c' }], rest: 1 });
  assert.deepEqual(L.map(z => [z.karten[0].id, z.rest]), [['b', 6], ['a', 5], ['c', 4]]); // prettier-ignore
  // all parts are drawn: each of them hears of all, so that they choose the same ones
  const note = id => ({ id, platz: id.charCodeAt(0), punkte: 80, eignung: 1 });
  sagt(0, { mehr: true, karten: [], rest: 0, noten: [note('a'), note('d')] });
  sagt(1, { mehr: true, karten: [], rest: 0, noten: [note('b')] });
  assert.ok(!w.some(h => h.post.some(m => m.noten)));
  sagt(2, { mehr: true, karten: [], rest: 0, noten: [note('c')] });
  for (const h of w) {
    const m = h.post.at(-1);
    assert.deepEqual([m.noten.map(q => q.id).sort(), m.zu], [['a', 'b', 'c', 'd'], h.fragen(undefined).at(-1).nr]);
  }
  for (const i of [1, 0, 2]) sagt(i, { mehr: true, reihe: ['a', 'c'] });
  assert.equal(L.filter(z => z.reihe).length, 1, 'said once');
  sagt(1, { ende: true });
  assert.ok(w[1].tot && !w[2].tot);
  sagt(2, { mehr: true, preise: { c: 900 } });
  assert.deepEqual(L.at(-1).preise, { c: 900 });
  sagt(0, { ende: true });
  sagt(2, { ende: true });
  assert.equal(await p, true);
  assert.ok(!w[0].tot && w[2].tot, 'the first one stays for the next click');
});

test('a helper that fails: the first worker draws its part as well', async () => {
  kerne(4);
  const L = [],
    vor = HELFER.length,
    p = GBENTWURF.vorschlaege(ORT, {}, z => L.push(z)),
    w = HELFER[1],
    h = HELFER[vor],
    teile = () => w.fragen(undefined).filter(m => m.vorschlaege.lauf === h.fragen(undefined)[0].vorschlaege.lauf);
  assert.equal(HELFER.length, vor + 1);
  w.onmessage({ data: { nr: teile()[0].nr, mehr: true, rest: 2, von: 3 } });
  h.onerror({ message: 'no memory' });
  await gleich();
  assert.ok(h.tot);
  assert.deepEqual(teile().map(m => m.vorschlaege.teil), [[0, 2], [1, 2]]); // prettier-ignore
  for (const m of teile()) w.onmessage({ data: { nr: m.nr, mehr: true, karten: [], rest: 0, noten: [] } });
  for (const m of teile()) w.onmessage({ data: { nr: m.nr, ende: true } });
  assert.equal(await p, true);
});

test('another wish: the helpers of the shelf before are gone', async () => {
  const vor = HELFER.length,
    alt = GBENTWURF.vorschlaege(ORT, { antworten: { wer: 'zwei' } }, () => {}),
    neu = GBENTWURF.vorschlaege(ORT, { antworten: { wer: 'kinder' } }, () => {}),
    w = HELFER[1];
  assert.ok(HELFER[vor].tot && !HELFER[vor + 1].tot);
  // (the first worker gives the old one up by itself)
  for (const m of w.fragen(undefined).slice(-2)) w.onmessage({ data: { nr: m.nr, [m.vorschlaege.antworten.wer === 'zwei' ? 'weg' : 'ende']: true } }); // prettier-ignore
  assert.equal(await alt, false);
  HELFER[vor + 1].onmessage({ data: { nr: HELFER[vor + 1].fragen(undefined)[0].nr, ende: true } });
  assert.equal(await neu, true);
});

// (docs/planer/tempo.md, „Die Pläne in der Bibliothek“: grund/entwuerfe/entw_lager.js)
test('the first visit of all: nobody looks for a shelf, all begin at once – and from then on there is one', async () => {
  kerne(8);
  globalThis.GRUNDSTUECK = {};
  const vor = HELFER.length,
    w = HELFER[1],
    n = w.post.length,
    p = GBENTWURF.vorschlaege(ORT, {}, () => {});
  await gleich();
  assert.deepEqual(SCHRANK.gefragt, ['gp-plaene']);
  assert.equal(HELFER.length, vor + 2);
  assert.deepEqual(w.post.slice(n).map(m => Object.keys(m)[0]), ['vorschlaege']); // prettier-ignore
  const da = [w, ...HELFER.slice(vor)];
  for (const h of da) assert.equal(h.fragen(undefined).at(-1).vorschlaege.lager, true);
  for (const h of da) h.onmessage({ data: { nr: h.fragen(undefined).at(-1).nr, ende: true } });
  assert.equal(await p, true);
  delete globalThis.GRUNDSTUECK;
});

test('a shelf that was drawn at an earlier visit is taken from the store: nobody is called for help, nothing is drawn', async () => {
  const vor = HELFER.length,
    L = [],
    w = HELFER[1],
    frage = { antworten: { wer: 'zwei' }, info: {} },
    gezeichnet = w.fragen(undefined).length,
    antwort = m => w.onmessage({ data: { nr: w.post.filter(q => q.vorrat).at(-1).nr, ...m } });
  kerne(8);
  globalThis.GRUNDSTUECK = {};
  const p = GBENTWURF.vorschlaege(ORT, frage, z => L.push(z));
  await gleich();
  assert.deepEqual(w.post.at(-1).vorrat, frage);
  antwort({ karten: [{ id: 'a' }, { id: 'c' }], reihe: ['c', 'a'], preise: { a: 900, c: 700 } });
  assert.equal(await p, true);
  assert.deepEqual(L, [{ karten: [{ id: 'a' }, { id: 'c' }], rest: 0, reihe: ['c', 'a'], preise: { a: 900, c: 700 }, vorrat: true }]); // prettier-ignore
  assert.deepEqual([HELFER.length, w.fragen(undefined).length], [vor, gezeichnet]);

  // … it is not there: it is drawn, and whoever draws it puts it away
  const q = GBENTWURF.vorschlaege(ORT, frage, () => {});
  await gleich();
  assert.equal(HELFER.length, vor, 'the first worker looks before the others are called');
  antwort({});
  await gleich();
  assert.equal(HELFER.length, vor + 2);
  const da = [w, ...HELFER.slice(vor)];
  for (const h of da) assert.equal(h.fragen(undefined).at(-1).vorschlaege.lager, true);
  for (const h of da) h.onmessage({ data: { nr: h.fragen(undefined).at(-1).nr, ende: true } });
  assert.equal(await q, true);

  // … and while it is being looked for somebody makes another wish: only that one is drawn
  const alt = GBENTWURF.vorschlaege(ORT, frage, () => {});
  await gleich();
  const zu = w.post.at(-1).nr,
    neu = GBENTWURF.vorschlaege(ORT, { antworten: { wer: 'kinder' } }, () => {});
  await gleich();
  w.onmessage({ data: { nr: zu } });
  assert.equal(await alt, false);
  antwort({ karten: [], reihe: [], preise: {} });
  assert.equal(await neu, true);
  assert.equal(HELFER.length, vor + 2);

  // one garden alone, somebody has clicked it: nobody looks, nothing is put away
  const n = w.post.length,
    eins = GBENTWURF.vorschlaege(ORT, { nur: 'wald' }, () => {});
  assert.deepEqual([w.post.length, w.post.at(-1).vorschlaege], [n + 1, { nur: 'wald' }]);
  w.sagt('wald', { ende: true });
  await eins;
});

test('Falko’s own garden and ?ohnevorrat keep no shelf', async () => {
  const w = HELFER[1],
    ort = Object.getOwnPropertyDescriptor(globalThis, 'location'),
    suche = s => Object.defineProperty(globalThis, 'location', { value: { search: s }, configurable: true });
  kerne(2);
  for (const [stueck, s] of [
    [undefined, ''],
    [{}, '?ohnevorrat'],
    [{}, '?gg&offline'],
  ]) {
    // prettier-ignore
    globalThis.GRUNDSTUECK = stueck;
    suche(s);
    const n = w.post.length,
      p = GBENTWURF.vorschlaege(ORT, {}, () => {});
    await gleich();
    assert.deepEqual([w.post.length, w.post.at(-1).vorschlaege], [n + 1, {}], s);
    w.sagt(undefined, { ende: true });
    await p;
  }
  // (?vorrat=neu: as if nothing were there, but it is put away)
  suche('?vorrat=neu');
  const p = GBENTWURF.vorschlaege(ORT, {}, () => {});
  await gleich();
  assert.deepEqual(w.post.at(-1).vorschlaege, { lager: true });
  w.sagt(undefined, { ende: true });
  await p;
  delete globalThis.GRUNDSTUECK;
  if (ort) Object.defineProperty(globalThis, 'location', ort);
  else delete globalThis.location;
});

test('a phone draws them one after the other', async () => {
  const vor = HELFER.length;
  globalThis.GERAET = { leicht: true };
  kerne(8);
  const p = GBENTWURF.vorschlaege(ORT, {}, () => {});
  assert.equal(HELFER.length, vor);
  assert.equal(HELFER[1].fragen(undefined).at(-1).vorschlaege.teil, undefined);
  HELFER[1].sagt(undefined, { ende: true });
  assert.equal(await p, true);
  delete globalThis.GERAET;
  kerne(2);
});

test('three silent ones: from then on the page draws itself', async () => {
  const p = GBENTWURF.vorschlaege(ORT, { nur: 'abend' }, () => {});
  sekunden(12);
  await gleich();
  sekunden(12);
  await gleich();
  assert.equal(await p, null);
  assert.equal(GBENTWURF.stand.start, 3);
  assert.equal(await GBENTWURF.vorschlaege(ORT, {}, () => {}), null);
});
