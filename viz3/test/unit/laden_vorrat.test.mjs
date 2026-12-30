// natur-start (boot/laden_vorrat.js): what an earlier visit worked out is taken from the browser's store – the same to the last bit, for as long as the files that work it out stay as they are.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const SRC = new URL('../../src/', import.meta.url).pathname;

// a browser's store as the page's first script hands it over (shell/head.html PAV_VORRAT): kept from visit to visit
let nr = 0;
const BLATT = ['dauer', 'fassung'];
async function besuch(LAGER, h = 'a1', o = {}) {
  globalThis.window = {
    PAV_BUILD: { h, q: o.q || { 'baum ': 'b1', stein: 's1' } },
    PAV_VORRAT: LAGER && {
      b: BLATT.map(k => LAGER[k] || null),
      lager: {
        match: async k => LAGER[k] && new Response(LAGER[k]),
        put: async (k, a) => {
          if (o.voll) throw new Error('QuotaExceededError');
          LAGER[k] = await a.arrayBuffer();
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
    x = a.hole('baum 1', mach);
  a.hole('stein', () => Uint8Array.of(7));
  assert.deepEqual([n, a.S.n, a.S.neu, a.S.erst], [1, 0, 2, true]);
  x.i[0] = 99; // (whoever asked may change it)
  await a.sichere();
  await a.sichere();
  assert.equal(LAGER.n, 1, 'written once');
  const { LADEVORRAT: b } = await besuch(LAGER);
  assert.ok(b.da('baum 1') && !b.S.erst);
  const y = b.hole('baum 1', falsch);
  assert.deepEqual(y, baum(), 'the same numbers, not the changed ones');
  assert.ok(Object.is(y.a[0][1][1], -0) && y.a[0][1] instanceof Float32Array && y.i instanceof Uint16Array);
  assert.equal(y.i.buffer.byteLength, 6, 'rows of its own: handing them to a helper takes nothing else away');
  assert.equal(b.da('baum 1'), false, 'handed out once');
  const z = b.hole('baum 1', mach);
  assert.equal(n, 2, 'a second one in the same visit is another one');
  assert.notEqual(z.i, y.i);
  await b.sichere();
  assert.equal(LAGER.n, 1, 'nothing new, nothing written');
  // something new comes: what was there stays
  const { LADEVORRAT: c } = await besuch(LAGER);
  c.hole('baum 2', () => Float32Array.of(3));
  await c.sichere();
  const { LADEVORRAT: d } = await besuch(LAGER);
  assert.deepEqual(d.hole('baum 1', falsch), baum());
  assert.deepEqual([d.hole('stein', falsch)[0], d.hole('baum 2', falsch)[0]], [7, 3]);
});

test('a new version keeps what its files still work out the same way', async () => {
  const LAGER = {},
    eins = async (h, q, v, o = {}) => {
      const { LADEVORRAT: L } = await besuch(LAGER, h, { q, ...o }),
        r = ['baum 1', 'stein', 'karte'].map((k, i) => L.hole(k, () => Uint8Array.of(v * 10 + i))[0]);
      await L.sichere();
      return r;
    },
    Q = { 'baum ': 'b1', stein: 's1' };
  assert.deepEqual(await eins('v1', Q, 1), [10, 11, 12]);
  assert.deepEqual(await eins('v1', Q, 2), [10, 11, 12]);
  assert.deepEqual(await eins('v2', Q, 3), [10, 11, 32], 'what stands in no group belongs to the one version');
  assert.deepEqual(await eins('v3', { ...Q, 'baum ': 'b2' }, 4), [40, 11, 42], 'the trees were changed');
  const { lies } = await besuch({});
  assert.deepEqual(lies(LAGER.dauer).namen.sort(), ['baum 1#b2', 'stein#s1'], 'the old ones are gone');
  assert.deepEqual(lies(LAGER.fassung).namen, ['karte#v3']);
  assert.deepEqual(await eins('v3', { ...Q, 'baum ': 'b2' }, 5, { neu: true }), [50, 51, 52], '?vorrat=neu');
  assert.deepEqual(await eins('v3', { ...Q, 'baum ': 'b2' }, 6), [50, 51, 52]);
  // a sheet that broke off in its list or in its rows, or one of another make
  LAGER.dauer = LAGER.dauer.slice(0, 20);
  assert.deepEqual(await eins('v3', { ...Q, 'baum ': 'b2' }, 6.5), [65, 66, 52]);
  LAGER.dauer = LAGER.dauer.slice(0, -8);
  assert.deepEqual(await eins('v3', { ...Q, 'baum ': 'b2' }, 7), [70, 71, 52]);
  LAGER.dauer = new TextEncoder().encode('<!doctype html><title>404</title>').buffer;
  assert.deepEqual(await eins('v3', { ...Q, 'baum ': 'b2' }, 8), [80, 81, 52]);
});

test('the sheet goes when nearly everything is handed out; what is left is still there, and nothing gets lost', async () => {
  const LAGER = {},
    { LADEVORRAT: a } = await besuch(LAGER),
    gross = v => () => new Uint8Array(3e6).fill(v);
  a.hole('baum 1', gross(1));
  a.hole('baum 2', gross(2));
  a.hole('stein', () => Uint8Array.of(3));
  await a.sichere();
  const { LADEVORRAT: b } = await besuch(LAGER);
  assert.equal(b.hole('baum 1', falsch)[5], 1);
  assert.ok(b.S.haelt > 5);
  assert.equal(b.hole('baum 2', falsch)[2999999], 2);
  assert.equal(b.S.haelt, 0);
  assert.ok(b.da('stein') && !b.da('baum 1'));
  assert.equal(b.hole('stein', falsch)[0], 3);
  b.hole('baum 3', gross(4));
  await b.sichere();
  const { LADEVORRAT: c } = await besuch(LAGER);
  assert.deepEqual(
    ['baum 1', 'baum 2', 'baum 3', 'stein'].map(k => c.hole(k, falsch)[0]),
    [1, 2, 4, 3]
  );
});

test('without a store, with a full one, and with a value that would not come back as it was', async () => {
  const { LADEVORRAT: ohne } = await besuch(null);
  assert.deepEqual([ohne.hole('x', () => 5), ohne.hole('x', () => 6), ohne.da('x')], [5, 6, false]);
  await ohne.sichere();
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
  assert.throws(() => packe(new Map([['x', { h: NaN }]])));
  assert.throws(() => packe(new Map([['x', [-0]]])));
  assert.equal(lies(packe(new Map([['x', 1]])).buffer).lies('x'), 1);
});

// laden_vorrat.json: a file that has a say in a result and is not named there would leave the old result in people's browsers when it changes
test('every file that has a say in what is kept is named', () => {
  const T = JSON.parse(fs.readFileSync(SRC + 'boot/laden_vorrat.json', 'utf8')),
    egal = new Set(Object.keys(T['ohne Einfluss'])),
    alle = p =>
      !p.endsWith('/')
        ? [p]
        : fs
            .readdirSync(SRC + p, { recursive: true })
            .map(f => p + f)
            .filter(f => fs.statSync(SRC + f).isFile()),
    fund = [];
  for (const [g, L] of Object.entries(T.gruppen)) {
    const dabei = new Set([...T.alle, ...L].flatMap(alle));
    for (const f of dabei) {
      assert.ok(fs.existsSync(SRC + f), f);
      if (!/\.js$/.test(f)) continue;
      for (const [, von] of fs
        .readFileSync(SRC + f, 'utf8')
        .matchAll(/^(?:import\s|\}\s*from\s|export\s.*\sfrom\s)[^'"]*['"]([^'"]+)['"]/gm)) {
        if (!von.startsWith('.')) continue; // (three.js: its own mark, viz3/build.py)
        const q = path.join(path.dirname(f), von),
          ziel = ['', '.js', '/index.js']
            .map(e => q + e)
            .find(x => fs.existsSync(SRC + x) && fs.statSync(SRC + x).isFile());
        if (!dabei.has(ziel) && !egal.has(ziel)) fund.push(`${g.trim()}: ${f} imports ${ziel || von}`);
      }
    }
  }
  assert.deepEqual(
    [...new Set(fund)].sort(),
    [],
    'has it a say in the numbers? then into the group, else into „ohne Einfluss“ (viz3/src/boot/laden_vorrat.json)'
  );
  // and every group is asked for somewhere
  const quelle = [
    'garden/trees.js',
    'garden/details_haus1.js',
    'garden/details_haus1_stoff.js',
    'garden/details_haus2.js',
    'garden/boden_alt.js',
    'werk/mod_stoff.js',
  ]
    .map(f => fs.readFileSync(SRC + f, 'utf8'))
    .join('\n');
  for (const g of Object.keys(T.gruppen)) assert.match(quelle, new RegExp(`LADEVORRAT\\.(hole|bild)\\(\\s*'${g}`), g);
});
