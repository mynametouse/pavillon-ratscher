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
mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
const { GBENTWURF } = await import('../../src/gbau/gb_entwurf.js'),
  ORT = {},
  gleich = () => new Promise(r => setImmediate(r)),
  sekunden = n => mock.timers.tick(n * 1000);

test('however long a garden takes: who says that he goes on is waited for', async () => {
  const L = [],
    p = GBENTWURF.vorschlaege(ORT, { nur: 'wald' }, z => L.push(z)),
    w = HELFER[0];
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

test('three silent ones: from then on the page draws itself', async () => {
  const p = GBENTWURF.vorschlaege(ORT, { nur: 'abend' }, () => {});
  sekunden(12);
  await gleich();
  sekunden(12);
  await gleich();
  assert.equal(await p, null);
  assert.equal(HELFER.length, 3);
  assert.equal(await GBENTWURF.vorschlaege(ORT, {}, () => {}), null);
});
