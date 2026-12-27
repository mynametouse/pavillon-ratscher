// planer: the planner's own room in the browser's store (docs/planer/KONZEPT.md, Etappe 0, „Der Speicher“). …/planer/ and Falko's own garden lie on one
// address and share localStorage, IndexedDB and the rest. What is called pav-… is never read, written or deleted from the planner's page (window.PAV_RAUM =
// 'gp'), and a page without a room keeps everything under the names it always had. core/save.js (SAVE.raum, SAVE.name), the places that keep something
// without SAVE, the page's guard (viz3/planer/wache.js). Run: node --test viz3/test/unit/planer_speicher.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const VIZ = new URL('../../', import.meta.url),
  lies = p => fs.readFileSync(new URL(p, VIZ), 'utf8'),
  FREMD = /^(pav-|__pav_)/;
let nr = 0; // (every load its own copy of a module)
// what Falko's own garden has already kept in this browser
const RATSCHER = {
  'pav-tier': 'hoch',
  'pav-gh-token': 'geheim',
  'pav-v14': '1',
  'pav-gplan-v1': '{"v":2,"items":[]}',
  'pav-gplan-v1~alt': '{"v":9}',
  __pav_probe: '1',
};

// a window with the browser's stores; .m is what lies in one, .namen every name it was asked for
function fenster(raum, vorher = {}) {
  class Storage {
    constructor(o) {
      this.m = new Map(Object.entries(o));
      this.namen = [];
    }
    get length() {
      return this.m.size;
    }
    key(i) {
      return [...this.m.keys()][i] ?? null;
    }
    getItem(k) {
      this.namen.push(k);
      return this.m.get(String(k)) ?? null;
    }
    setItem(k, v) {
      this.namen.push(k);
      this.m.set(String(k), String(v));
    }
    removeItem(k) {
      this.namen.push(k);
      this.m.delete(String(k));
    }
    clear() {
      this.m.clear();
    }
  }
  class IDBFactory {
    namen = [];
    open(n, v) {
      this.namen.push(n);
      return { name: n, version: v };
    }
    deleteDatabase(n) {
      this.namen.push('weg ' + n);
      return { name: n };
    }
  }
  class CacheStorage {
    m = new Map([['pav-piper-v1', new Map([['stimme.onnx', 'Ratschers Stimme']])]]);
    namen = [];
    async open(n) {
      this.namen.push(n);
      if (!this.m.has(n)) this.m.set(n, new Map());
      return { name: n, keys: async () => [] };
    }
    async delete(n) {
      this.namen.push('weg ' + n);
      return this.m.delete(n);
    }
    async keys() {
      return [...this.m.keys()];
    }
    async match(q, o) {
      for (const [n, c] of this.m) if (!o || o.cacheName == null || o.cacheName === n) if (c.has(q)) return c.get(q);
      return undefined;
    }
  }
  const w = {
    Storage,
    IDBFactory,
    CacheStorage,
    localStorage: new Storage(vorher),
    sessionStorage: new Storage(vorher),
    indexedDB: new IDBFactory(),
    caches: new CacheStorage(),
    H: {}, // what listens
    addEventListener: (t, f) => (w.H[t] = f),
  };
  w.window = w;
  if (raum !== undefined) w.PAV_RAUM = raum;
  return w;
}
async function save(w) {
  globalThis.window = w;
  return (await import(new URL(`src/core/save.js?raum=${nr++}`, VIZ))).SAVE;
}
// everything SAVE can do, with every name it knows
function alles(SAVE) {
  const K = SAVE.keys().map(k => k.key);
  for (const k of K) {
    SAVE.get(k);
    SAVE.raw(k);
    SAVE.set(k, null);
    SAVE.setRaw(k, '1');
    SAVE.del(k);
  }
  SAVE.once('pav-v14');
  SAVE.once('pav-ganz-neu');
  SAVE.load(Object.fromEntries(K.map(k => [k, '{"kaputt":']))); // … and what cannot be read is kept beside it (~alt)
  for (const k of K) SAVE.get(k);
  SAVE.load({ 'pav-layout': '{"a":1}', 'pav-tier': 'mittel', 'pav-view': null });
  SAVE.dump();
  return K;
}
const unberuehrt = (s, was) => {
  for (const [k, v] of Object.entries(RATSCHER)) assert.equal(s.m.get(k), v, `${was}: ${k}`);
};

test('no room: every name is the real one, as it always was', async () => {
  for (const raum of [undefined, '']) {
    const w = fenster(raum),
      SAVE = await save(w),
      K = SAVE.keys().map(k => k.key);
    assert.equal(SAVE.raum, '');
    assert.ok(K.length > 50, `${K.length} keys`);
    for (const k of [...K, 'pav-tier~alt', '__pav_probe', 'anderes']) assert.equal(SAVE.name(k), k);
    assert.deepEqual(w.localStorage.namen, ['__pav_probe', '__pav_probe']);
    for (const k of K) SAVE.setRaw(k, '1');
    assert.deepEqual([...w.localStorage.m.keys()].sort(), [...K].sort());
  }
});

test('room gp: whatever is kept lies under gp-…, and what lies under pav-… is neither read nor changed', async t => {
  t.mock.method(console, 'warn', () => {});
  const w = fenster('gp', RATSCHER),
    SAVE = await save(w),
    ls = w.localStorage;
  assert.equal(SAVE.raum, 'gp');
  assert.deepEqual(
    ['pav-tier', 'pav-tier~alt', '__pav_probe', 'anderes'].map(k => SAVE.name(k)),
    ['gp-tier', 'gp-tier~alt', 'gp-__pav_probe', 'gp-anderes']
  );
  // nothing of it shines through
  assert.deepEqual([SAVE.get('pav-tier'), SAVE.raw('pav-gh-token'), SAVE.get('pav-gplan-v1')], [null, null, null]);
  assert.deepEqual(
    Object.values(SAVE.dump()).filter(v => v != null),
    []
  );
  assert.equal(SAVE.once('pav-v14'), true, 'a hint seen over there is a new one here');
  const K = alles(SAVE);
  assert.deepEqual(
    ls.namen.filter(k => FREMD.test(k)),
    []
  );
  unberuehrt(ls, 'after everything');
  const neu = [...ls.m.keys()].filter(k => !(k in RATSCHER));
  assert.ok(neu.includes('gp-layout') && neu.includes('gp-gplan-v1~alt') && neu.includes('gp-ganz-neu'), neu.join(' '));
  assert.deepEqual(
    neu.filter(k => !k.startsWith('gp-')),
    []
  );
  // to the app the names are what they always were
  assert.ok(K.every(k => k.startsWith('pav-')) && SAVE.problems.every(p => p.key.startsWith('pav-')));
  assert.equal(SAVE.dump()['pav-tier'], 'mittel');
  assert.equal('pav-gh-token' in SAVE.dump(), false);
  // the next visit
  const S2 = await save(w);
  assert.deepEqual([S2.get('pav-layout'), S2.get('pav-tier'), S2.once('pav-ganz-neu')], [{ a: 1 }, 'mittel', false]);
});

test('another window has written: the room hears its own names only', async () => {
  for (const [raum, vor, fremde] of [
    ['gp', 'gp-', ['pav-a', 'pav-gplan-v1', 'a', '__pav_probe', null]],
    [undefined, 'pav-', ['gp-a', 'gp-gplan-v1', 'a', null]],
  ]) {
    const w = fenster(raum),
      hoert = (key, newValue) => w.H.storage({ key, newValue });
    globalThis.document = { hidden: true, addEventListener: w.addEventListener };
    try {
      const SAVE = await save(w),
        K = SAVE.key('pav-a', { owner: 't' }),
        eher = [];
      let gerufen = 0;
      SAVE.folge(K, () => gerufen++);
      SAVE.ehe(k => eher.push(k));
      SAVE.set(K, { hier: 1 });
      for (const k of fremde) hoert(k, '{"nebenan":1}');
      w.H.visibilitychange();
      assert.deepEqual([eher, gerufen, SAVE.get(K), SAVE.set(K, { hier: 2 })], [[], 0, { hier: 1 }, true], vor);
      // the same page in another window
      w.localStorage.m.set(vor + 'a', '{"dort":1}');
      hoert(vor + 'a', '{"dort":1}');
      assert.deepEqual([eher, SAVE.set(K, { hier: 3 })], [['pav-a'], false], vor);
      document.hidden = false;
      w.H.visibilitychange();
      assert.deepEqual([gerufen, SAVE.get(K)], [1, { dort: 1 }], vor);
    } finally {
      delete globalThis.document;
    }
  }
  // (a name without pav- is found again, too)
  const w = fenster('gp');
  globalThis.document = { hidden: true, addEventListener: w.addEventListener };
  try {
    const SAVE = await save(w),
      K = SAVE.key('b', { kind: 'num', def: 0 });
    SAVE.set(K, 1);
    w.localStorage.m.set('gp-b', '2');
    w.H.storage({ key: 'gp-b', newValue: '2' });
    assert.equal(SAVE.get(K), 2);
  } finally {
    delete globalThis.document;
  }
});

// ---------------- the places that keep something without SAVE ----------------
// one module by itself in such a window: its SAVE is a fresh one, whatever else it imports is a stand-in that takes everything
const NIMMT =
    'const f = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : f), apply: () => f, construct: () => f });',
  alsUrl = s => 'data:text/javascript,' + encodeURIComponent(s).replace(/'/g, '%27');
async function modul(w, datei) {
  for (const k of ['window', 'localStorage', 'caches', 'document', 'Worker', 'BroadcastChannel'])
    Object.defineProperty(globalThis, k, { value: w[k], configurable: true, writable: true });
  const text = lies('src/' + datei).replace(/^import \{([^}]*)\} from '([^']+)';/gm, (_, namen, von) => {
    const url = new URL(von, new URL('src/' + datei, VIZ));
    return url.pathname.endsWith('/core/save.js')
      ? `import {${namen}} from '${url}?raum=${nr}';`
      : `import {${namen}} from '${alsUrl(NIMMT + namen.replace(/(\w+)( as \w+)?,?/g, 'export const $1 = f;'))}';`;
  });
  return import(alsUrl(`${text}\n// ${nr++}`));
}
const RAEUME = [
  [undefined, 'pav-'],
  ['gp', 'gp-'],
];

test('the diary has a database of its own', async () => {
  for (const [raum, vor] of RAEUME) {
    const { GGTBSPEICHER } = await modul(fenster(raum), 'gg/gg_tagebuch_speicher.js'),
      auf = [];
    const idb = {
      open(...a) {
        auf.push(a);
        throw new Error('genügt');
      },
    };
    assert.equal(GGTBSPEICHER.NAME, vor + 'tagebuch');
    assert.equal((await GGTBSPEICHER.mach({ idb }).oeffne()).art, 'fluechtig');
    assert.deepEqual(auf, [[vor + 'tagebuch', 1]]);
  }
});

test('the site plan, the two budgets: what is read at the start comes from the room', async () => {
  const P = x => JSON.stringify({ heute: { grenze: { echt: [[x, 0], [9, 0], [9, 9]] } } }); // prettier-ignore
  for (const [raum, vor] of RAEUME) {
    const w = fenster(raum, {
      'pav-site': P(1),
      'gp-site': P(2),
      'pav-vs-wasser-eur': '1200',
      'gp-vs-wasser-eur': '350',
      'pav-vs-strom-eur': '1300',
      'gp-vs-strom-eur': '450',
    });
    w.SITE = JSON.parse(lies('site.json'));
    await save(w); // (site_lage.js finds it at the window)
    const { SITELAGE } = await modul(w, 'garden/site_lage.js'),
      { GGWBUDGET } = await modul(w, 'gg/gg_wasser_budget.js'),
      { GGSBUDGET } = await modul(w, 'gg/gg_strom_budget.js');
    assert.deepEqual(
      [SITELAGE.fix.echt[0][0], GGWBUDGET.S.eur, GGSBUDGET.S.eur],
      raum ? [2, 350, 450] : [1, 1200, 1300],
      vor
    );
    assert.deepEqual(
      w.localStorage.namen.filter(k => !k.startsWith(vor) && !/__pav_probe$/.test(k)),
      []
    );
  }
});

test('the voices: page and worker keep the models under the same name', async () => {
  const [, ausdruck] = lies('src/lazy/piper.js').match(/^const CACHE = (.+?);/m),
    imWorker = new Function('self', 'return ' + ausdruck);
  assert.equal(imWorker({ name: '' }), 'pav-piper-v1', 'not told: as before');
  for (const [raum, vor] of RAEUME) {
    const w = fenster(raum),
      W = [];
    w.document = { baseURI: 'http://localhost/planer/', getElementById: () => null, addEventListener() {} };
    w.Worker = class {
      constructor(url, o) {
        W.push(o);
      }
      postMessage() {}
    };
    const { PIPER } = await modul(w, 'audio/piper.js');
    await PIPER.clear();
    PIPER.load(['kerstin']);
    await new Promise(r => setTimeout(r, 5));
    assert.deepEqual(w.caches.namen, [vor + 'piper-v1', `weg ${vor}piper-v1`]);
    assert.deepEqual([W.length, W[0].type, imWorker(W[0])], [1, 'module', vor + 'piper-v1']);
  }
});

test('two windows playing together: a channel of the room', async () => {
  for (const [raum, vor] of [
    [undefined, ''],
    ['gp', 'gp-'],
  ]) {
    const w = fenster(raum),
      B = [];
    w.BroadcastChannel = class {
      constructor(n) {
        B.push(n);
      }
    };
    await (await modul(w, 'netz/netz_raum.js')).NETZRAUM.open({ app: 'netz-1', code: 'ABC', lokal: true });
    assert.deepEqual(B, [vor + 'netz-1-ABC']);
  }
});

test('before the app: the inline scripts of the page', () => {
  for (const [raum, vor] of RAEUME) {
    const w = fenster(raum, {
        'pav-loadlog': '{"z":{"g":50000}}',
        'gp-loadlog': '{"z":{"g":60000}}',
        'pav-variant': 'A',
        'gp-variant': 'B',
      }),
      nimmt = vm.runInNewContext(NIMMT + 'f'),
      tab = {
        id: 'tab-3d',
        setAttribute() {},
        getAttribute: () => 'p-3d',
        addEventListener: (t, f) => (tab.klick = f),
      };
    Object.assign(w, {
      location: { hash: '' },
      requestAnimationFrame() {},
      document: {
        body: { dataset: {} },
        getElementById: () => nimmt,
        querySelectorAll: s => (s === '[role=tab]' ? [tab] : []),
      },
    });
    vm.createContext(w);
    for (const f of ['panel_3d.html', 'tail.html'])
      for (const [, js] of lies('shell/' + f).matchAll(/<script>([\s\S]*?)<\/script>/g)) vm.runInContext(js, w);
    tab.klick();
    assert.deepEqual([w.LB0.g, w.document.body.dataset.variant], raum ? [60000, 'B'] : [50000, 'A']);
    assert.equal(w.localStorage.m.get(vor + 'tab'), 'tab-3d');
    assert.deepEqual([...new Set(w.localStorage.namen)], [vor + 'loadlog', vor + 'variant', vor + 'tab']);
  }
});

test('the sources: whoever takes a store of the browser directly asks SAVE for the name', () => {
  const schlecht = [];
  for (const f of fs.readdirSync(new URL('src', VIZ), { recursive: true })) {
    if (!f.endsWith('.js') || f === '_main.js' || f === 'core/save.js') continue;
    const t = lies('src/' + f).replace(/(^|[^:])\/\/.*$/gm, '$1'); // (without the comments; „https://“ is none)
    // (without pav- in front two names could become one in the room)
    for (const m of t.matchAll(/SAVE\.(key|once)\(\s*['"`](?!pav-).*/g)) schlecht.push(`${f}: ${m[0]}`);
    if (!/\b(localStorage|sessionStorage|indexedDB|caches|BroadcastChannel)\b/.test(t)) continue;
    for (const m of t.matchAll(/['"`](pav-|__pav_).*/g))
      if (!/(SAVE\.\w+\(\s*|self\.name \|\| )$/.test(t.slice(0, m.index))) schlecht.push(`${f}: ${m[0]}`);
  }
  for (const f of fs.readdirSync(new URL('shell', VIZ)))
    if (f.endsWith('.html'))
      for (const m of lies('shell/' + f).matchAll(/['"`]pav-.{0,40}/g)) schlecht.push(`${f}: ${m[0]}`);
  assert.deepEqual(schlecht, []);
});

// ---------------- the guard ----------------
const bewacht = vorher => {
    const w = fenster(undefined, vorher);
    vm.runInNewContext(lies('planer/wache.js'), w, { filename: 'wache.js' });
    return w;
  },
  notiert = w => [...w.GP_WACHE.verstoesse].map(v => v.art + ' ' + v.name);

test('the guard: pav-… is out of reach from the planner’s page, and every try is noted', async () => {
  const w = bewacht(RATSCHER);
  assert.equal(w.PAV_RAUM, 'gp');
  for (const s of [w.localStorage, w.sessionStorage]) {
    assert.equal(s.getItem('pav-gh-token'), null);
    s.setItem('pav-tier', 'schnell');
    s.setItem('__pav_probe', '2');
    s.removeItem('pav-gplan-v1');
    assert.deepEqual(s.namen, []);
    unberuehrt(s, 'guarded');
  }
  assert.deepEqual(notiert(w).slice(0, 4), [
    'getItem pav-gh-token',
    'setItem pav-tier',
    'setItem __pav_probe',
    'removeItem pav-gplan-v1',
  ]);
  assert.equal(w.GP_WACHE.verstoesse.length, 8);
  for (const v of w.GP_WACHE.verstoesse) assert.match(v.wo, /planer_speicher\.test\.mjs:\d+/);
  // a database, a cache: the planner's own is opened instead, nothing is deleted
  w.GP_WACHE.verstoesse.length = 0;
  const { name, version } = w.indexedDB.open('pav-tagebuch', 3);
  assert.deepEqual([name, version], ['gp-tagebuch', 3]);
  assert.ok(w.indexedDB.deleteDatabase('pav-tagebuch'), 'a request, as the caller expects');
  assert.deepEqual(w.indexedDB.namen, ['gp-tagebuch', 'weg gp-gibt-es-nicht']);
  assert.equal((await w.caches.open('pav-piper-v1')).name, 'gp-piper-v1');
  assert.equal(await w.caches.delete('pav-piper-v1'), false);
  assert.equal(await w.caches.match('stimme.onnx', { cacheName: 'pav-piper-v1' }), undefined);
  assert.equal(await w.caches.match('stimme.onnx'), undefined, 'asked of all of them: not of that one');
  assert.deepEqual([...w.caches.m.keys()], ['pav-piper-v1', 'gp-piper-v1']);
  assert.deepEqual(notiert(w), [
    'indexedDB.open pav-tagebuch',
    'indexedDB.deleteDatabase pav-tagebuch',
    'caches.open pav-piper-v1',
    'caches.delete pav-piper-v1',
    'caches.match pav-piper-v1',
    'caches.match *',
  ]);
  for (const v of w.GP_WACHE.verstoesse) assert.match(v.wo, /planer_speicher\.test\.mjs:\d+/);
});

test('the guard: clear() takes the planner’s own names only; the list ends at 50', () => {
  const w = bewacht({ ...RATSCHER, 'gp-a': '1', 'gp-b': '2', anderes: 'x' }),
    s = w.localStorage;
  s.clear();
  assert.deepEqual(Object.fromEntries(s.m), { ...RATSCHER, anderes: 'x' });
  assert.deepEqual(notiert(w), ['clear *']);
  for (let i = 0; i < 80; i++) s.getItem('pav-' + i);
  assert.equal(w.GP_WACHE.verstoesse.length, 50);
});

test('the guard lets everything else through, and an app that keeps to the rule never meets it', async t => {
  t.mock.method(console, 'warn', () => {});
  const w = bewacht(RATSCHER),
    ls = w.localStorage;
  ls.setItem('gp-x', 1);
  ls.setItem('anderes', 2);
  assert.deepEqual([ls.getItem('gp-x'), ls.getItem('anderes'), ls.getItem('fehlt')], ['1', '2', null]);
  ls.removeItem('gp-x');
  assert.equal(ls.m.has('gp-x'), false);
  assert.equal(w.indexedDB.open('gp-tagebuch', 1).name, 'gp-tagebuch');
  w.indexedDB.deleteDatabase('gp-alt');
  assert.deepEqual(w.indexedDB.namen, ['gp-tagebuch', 'weg gp-alt']);
  (await w.caches.open('gp-c')) && w.caches.m.get('gp-c').set('stimme.onnx', 'eigene');
  assert.equal(await w.caches.match('stimme.onnx', { cacheName: 'gp-c' }), 'eigene');
  assert.equal(await w.caches.delete('gp-c'), true);
  // the app
  const SAVE = await save(w);
  assert.equal(SAVE.raum, 'gp');
  alles(SAVE);
  assert.deepEqual(notiert(w), []);
  unberuehrt(ls, 'the app under guard');
  // a browser without the one or other store
  const karg = { Storage: w.Storage };
  karg.window = karg;
  vm.runInNewContext(lies('planer/wache.js'), karg);
  assert.equal(karg.PAV_RAUM, 'gp');
});
