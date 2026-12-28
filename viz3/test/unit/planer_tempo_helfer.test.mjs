// the worker that draws gardens beside the page, seen from the page (gbau/gb_entwurf.js, docs/planer/tempo.md): it may take its time as long as it says that it goes on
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
const ersatz = n => 'data:text/javascript,' + encodeURIComponent(ERSATZ[n]);
registerHooks({
  resolve(s, c, next) {
    const n = s.split('/').pop();
    return /gb_entwurf\.js$/.test(c.parentURL || '') && ERSATZ[n] ? { url: ersatz(n), shortCircuit: true } : next(s, c);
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
  // (the first thing it is asked for: the pictures of the leaves)
  lebt() {
    this.onmessage({ data: { nr: this.post[0].nr, ms: 1 } });
  }
};
mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
await import('../../src/gbau/gb_entwurf.js');
const { GBIDEEN } = await import(ersatz('gb_ideen.js')),
  gleich = () => new Promise(r => setImmediate(r)),
  sekunden = n => mock.timers.tick(n * 1000),
  platz = (b, t) => ({ boundary: [[0, 0], [b, 0], [b, t], [0, t]] }); // prettier-ignore

test('every single step takes longer on a bigger plot: so long the page waits for a sign of life', async () => {
  // ten seconds on 900 m², …
  const klein = GBIDEEN.neben({ _q: { site: platz(30, 30) }, stil: 'a' });
  HELFER[0].lebt();
  sekunden(9);
  assert.ok(!HELFER[0].tot);
  sekunden(3);
  assert.ok(HELFER[0].tot, 'ten seconds without a word on a small plot');
  assert.equal(await klein, undefined);
  // … a minute on 50 000 m²
  const gross = GBIDEEN.neben({ _q: { site: platz(200, 250) }, stil: 'a' });
  HELFER[1].lebt();
  sekunden(55);
  assert.ok(!HELFER[1].tot, 'it is still at it');
  sekunden(10);
  await gleich();
  assert.ok(HELFER[1].tot, 'but nobody waits for ever');
  assert.equal(await gross, undefined);
});
