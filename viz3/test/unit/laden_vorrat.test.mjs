// natur-start (boot/laden_vorrat.js): what an earlier visit worked out is taken from the browser's store – the same to the last bit, worked out anew for another version, and never without
// the page's sequence of random numbers standing where it would have stood.
import { test } from 'node:test';
import assert from 'node:assert/strict';
const { rnd } = await import('../../src/core/zufall.js');

// a browser's store as the page's first script hands it over (shell/head.html PAV_VORRAT): kept from visit to visit
let nr = 0;
async function besuch(LAGER, h = 'a1', o = {}) {
  globalThis.window = {
    PAV_BUILD: { h },
    PAV_VORRAT: LAGER && {
      b: LAGER.b || null,
      lager: {
        put: async (k, a) => {
          if (o.voll) throw new Error('QuotaExceededError');
          LAGER.b = await a.arrayBuffer();
          LAGER.n = (LAGER.n || 0) + 1;
        },
      },
      neu: !!o.neu,
    },
  };
  return import('../../src/boot/laden_vorrat.js?' + ++nr);
}
const baum = () => ({
    a: [['position', Float32Array.of(1.5, -0, NaN, 1e-40), 3, false]],
    i: Uint16Array.of(0, 1, 2),
    m2: Float64Array.of(0.1 + 0.2, Infinity),
    m: null,
    name: 'Grüße – „Baum“',
  }),
  falsch = () => assert.fail('worked out again');

test('worked out once, later taken as it was', async () => {
  const LAGER = {};
  let n = 0;
  const mach = () => (n++, baum()),
    { LADEVORRAT: a } = await besuch(LAGER),
    x = a.hole('baum', mach);
  a.hole('stein', () => Uint8Array.of(7));
  assert.deepEqual([n, a.S.n, a.S.neu], [1, 0, 2]);
  x.i[0] = 99; // (whoever asked may change it)
  await a.sichere();
  await a.sichere();
  assert.equal(LAGER.n, 1, 'written once');
  const { LADEVORRAT: b } = await besuch(LAGER);
  assert.ok(b.da('baum'));
  const y = b.hole('baum', falsch);
  assert.deepEqual(y, baum(), 'the same numbers, not the changed ones');
  assert.ok(Object.is(y.a[0][1][1], -0) && y.a[0][1] instanceof Float32Array && y.i instanceof Uint16Array);
  assert.equal(y.i.buffer.byteLength, 6, 'rows of its own: handing them to a helper takes nothing else away');
  assert.equal(b.da('baum'), false, 'handed out once');
  const z = b.hole('baum', mach);
  assert.equal(n, 2, 'a second one in the same visit is another one');
  assert.notEqual(z.i, y.i);
  await b.sichere();
  assert.equal(LAGER.n, 1, 'nothing new, nothing written');
  // something new comes: what was there stays
  const { LADEVORRAT: c } = await besuch(LAGER);
  c.hole('kies', () => Float32Array.of(3));
  await c.sichere();
  const { LADEVORRAT: d } = await besuch(LAGER);
  assert.deepEqual(d.hole('baum', falsch), baum());
  assert.deepEqual([d.hole('stein', falsch)[0], d.hole('kies', falsch)[0]], [7, 3]);
});

test('another version begins anew, so does ?vorrat=neu', async () => {
  const LAGER = {},
    eins = async (h, o, v) => {
      const { LADEVORRAT: q } = await besuch(LAGER, h, o),
        w = q.hole('x', () => Uint8Array.of(v))[0];
      await q.sichere();
      return w;
    };
  assert.equal(await eins('v1', {}, 1), 1);
  assert.equal(await eins('v1', {}, 2), 1);
  assert.equal(await eins('v2', {}, 3), 3);
  assert.equal(await eins('v2', { neu: true }, 4), 4);
  assert.equal(await eins('v2', {}, 5), 4);
  // a sheet that broke off, or one of another make
  LAGER.b = LAGER.b.slice(0, 20);
  assert.equal(await eins('v2', {}, 6), 6);
  LAGER.b = new TextEncoder().encode('<!doctype html><title>404</title>').buffer;
  assert.equal(await eins('v2', {}, 7), 7);
});

test('random numbers: as many are taken as if it had been worked out', async () => {
  const LAGER = {},
    mach = () => Float64Array.of(rnd(), rnd(), rnd());
  rnd.stand(777);
  const { LADEVORRAT: v } = await besuch(LAGER),
    a = v.satz('steine', mach),
    danach = rnd();
  await v.sichere();
  rnd.stand(777);
  const { LADEVORRAT: w } = await besuch(LAGER);
  assert.deepEqual(w.satz('steine', falsch), a);
  assert.equal(rnd(), danach);
  // (from another place of the sequence it is another garden)
  rnd.stand(778);
  assert.notDeepEqual(w.satz('steine', mach), a);
});

test('without a store, with a full one, and with a value that would not come back as it was', async () => {
  const { LADEVORRAT: ohne } = await besuch(null);
  assert.deepEqual([ohne.hole('x', () => 5), ohne.hole('x', () => 6), ohne.da('x')], [5, 6, false]);
  ohne.ende();
  const { LADEVORRAT: voll } = await besuch({}, 'a1', { voll: true });
  assert.equal(
    voll.hole('x', () => 5),
    5
  );
  await voll.sichere();
  assert.match(voll.S.fehler, /Quota/);
  assert.equal(
    voll.hole('x', () => 6),
    6
  );
  const { packe, lies } = await besuch({});
  assert.throws(() => packe('a', new Map([['x', { h: NaN }]])));
  assert.throws(() => packe('a', new Map([['x', [-0]]])));
  assert.equal(lies(packe('a', new Map([['x', 1]])).buffer).lies('x'), 1);
});
