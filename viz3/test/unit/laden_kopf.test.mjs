// natur-start (shell/head.html PAV_VORRAT): the page's first script fetches what earlier visits put away. The program waits for it, so whatever goes wrong there, it must say „go on“.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const kopf = fs.readFileSync(new URL('../../shell/head.html', import.meta.url), 'utf8'),
  skript = kopf.slice(
    kopf.indexOf('(function(){var o=window.PAV_VORRAT='),
    kopf.indexOf('</script>', kopf.indexOf('PAV_VORRAT='))
  );
const los = async (fenster, search = '', warte = 40) => {
  const window = { ...fenster };
  if (fenster.wirft) Object.defineProperty(window, 'caches', { get: () => assert.fail('SecurityError') });
  const zeit = f => setTimeout(f, warte);
  new Function('window', 'caches', 'location', 'performance', 'setTimeout', skript)(
    window,
    fenster.caches,
    { search },
    performance,
    zeit
  );
  await window.PAV_VORRAT.da; // (rejects: the test fails, as the page would)
  return window.PAV_VORRAT;
};
const lager = (o = {}) => ({
  open: async () => {
    if (o.zu) throw new Error('SecurityError');
    return {
      match: async k => (o[k] ? { arrayBuffer: () => new Promise(r => setTimeout(r, o.ms || 0, o[k])) } : undefined),
    };
  },
});

test('both sheets are there when the program begins', async () => {
  const q = await los({ caches: lager({ dauer: 'A', fassung: 'B' }) });
  assert.deepEqual([q.b, !!q.lager, q.neu], [['A', 'B'], true, false]);
  assert.deepEqual((await los({ caches: lager({ dauer: 'A' }) })).b, ['A', undefined]);
});
test('switched off, no store, a store that refuses, one that throws at a look: the page goes on without', async () => {
  for (const [f, s] of [
    [{ caches: lager({ dauer: 'A' }) }, '?gg&ohnevorrat'],
    [{}, ''],
    [{ caches: lager({ zu: true }) }, ''],
    [{ wirft: true }, ''],
  ])
    assert.equal((await los(f, s)).b, null);
  assert.equal((await los({ caches: lager({}) }, '?vorrat=neu')).neu, true);
});
test('a store that takes too long is not waited for, and what comes later is not kept', async () => {
  const q = await los({ caches: lager({ dauer: 'A', ms: 60 }) }, '', 10);
  assert.equal(q.b, null);
  await new Promise(r => setTimeout(r, 90));
  assert.equal(q.b, null);
});

test('the helper that fetches the pictures ahead: every file once, eight at a time, one that fails holds nobody up', async () => {
  const quelle = fs.readFileSync(new URL('../../src/boot/laden_bilder.js', import.meta.url), 'utf8'),
    [, code] = /HOLER =\s*'([^']+)'/.exec(quelle);
  let jetzt = 0,
    meist = 0;
  const geholt = [],
    fetch = async url => {
      meist = Math.max(meist, ++jetzt);
      await new Promise(r => setTimeout(r, 1));
      jetzt--;
      geholt.push(url);
      if (url === 7) throw new Error('404');
      return { arrayBuffer: async () => null };
    },
    nimm = new Function('fetch', 'let onmessage;' + code + ';return onmessage')(fetch);
  for (let i = 0; i < 60; i++) nimm({ data: i });
  while (geholt.length < 60) await new Promise(r => setTimeout(r, 2));
  assert.deepEqual([geholt.length, new Set(geholt).size, meist], [60, 60, 8]);
});
