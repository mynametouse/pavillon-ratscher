// planer: the guard of the browser's store. It stands inline at the very top of the planner's page (…/planer/), before any other script, and only there: a plain
// script, no module. The planner and Falko's own garden (…/pavillon-ratscher/) lie on one address and share one store; what is called pav-… or ratscher-… belongs to his
// garden and is never read, changed or deleted from here. The app keeps to that by itself (core/save.js: the room 'gp', SAVE.name). This is the net below it,
// for code that forgets the rule:
//   localStorage, sessionStorage   pav-… reads as null, writing and deleting it do nothing; clear() takes only the planner's own names (gp-…)
//   indexedDB, caches              open() opens gp-… instead, deleting does nothing, match() does not look into a cache pav-…
// Every try is noted, the first 50: window.GP_WACHE.verstoesse = [{ art, name, wo }] with art = 'getItem', 'setItem', 'removeItem', 'clear', 'indexedDB.open',
// 'indexedDB.deleteDatabase', 'caches.open', 'caches.delete' or 'caches.match', name ('*': all of them at once), wo = the calling line. The tests want the list empty.
// Not covered: names used as properties (localStorage['pav-x'], delete, Object.keys), the lists of names (key(i), caches.keys(), indexedDB.databases()), channels
// (BroadcastChannel) and workers: they reach the same databases and caches, but nothing here reaches into them – a worker has to be told its names (audio/piper.js).
(() => {
  window.PAV_RAUM = 'gp';
  const verstoesse = [];
  window.GP_WACHE = { verstoesse };
  const fremd = name => /^(pav-|ratscher-|__pav_)/.test(name); // (ratscher-vorrat: boot/laden_vorrat.js there)
  function merke(art, name) {
    if (verstoesse.length >= 50) return;
    // (the stack: this function, the wrapper below, then whoever called it – Chrome puts a line „Error“ on top)
    const L = String(new Error().stack || '')
      .split('\n')
      .filter(z => z.trim() && !/^Error\b/.test(z));
    verstoesse.push({ art, name: String(name), wo: (L[2] || '').trim().slice(0, 160) });
  }
  // a method that takes a name first: with a name of the other page `statt` answers instead (alt: the method as it was)
  function bewache(klasse, methode, art, statt) {
    const P = window[klasse] && window[klasse].prototype,
      alt = P && P[methode];
    if (!alt) return;
    P[methode] = function (name) {
      if (!fremd(name)) return alt.apply(this, arguments);
      merke(art, name);
      return statt.call(this, alt, ...arguments);
    };
  }
  const eigen = name => 'gp-' + String(name).replace(/^pav-/, ''), // (as SAVE.name)
    nichts = () => {},
    unterEigenem = function (alt, name, ...rest) {
      return alt.call(this, eigen(name), ...rest);
    };
  bewache('Storage', 'getItem', 'getItem', () => null);
  bewache('Storage', 'setItem', 'setItem', nichts);
  bewache('Storage', 'removeItem', 'removeItem', nichts);
  bewache('IDBFactory', 'open', 'indexedDB.open', unterEigenem);
  // (the caller waits for a request that answers: it gets the one of a database nobody has)
  bewache('IDBFactory', 'deleteDatabase', 'indexedDB.deleteDatabase', function (alt) {
    return alt.call(this, 'gp-gibt-es-nicht');
  });
  bewache('CacheStorage', 'open', 'caches.open', unterEigenem);
  bewache('CacheStorage', 'delete', 'caches.delete', () => Promise.resolve(false));
  // … and the two that go for everything at once
  if (window.Storage) {
    const S = window.Storage.prototype,
      weg = S.removeItem;
    S.clear = function () {
      merke('clear', '*');
      const K = Array.from({ length: this.length }, (_, i) => this.key(i));
      for (const k of K) if (k.startsWith('gp-')) weg.call(this, k);
    };
  }
  if (window.CacheStorage) {
    const C = window.CacheStorage.prototype,
      match = C.match;
    C.match = function (frage, o) {
      const name = o && o.cacheName;
      if (name != null && !fremd(name)) return match.apply(this, arguments);
      merke('caches.match', name == null ? '*' : name);
      if (name != null) return Promise.resolve(undefined);
      return this.keys().then(async K => {
        for (const cacheName of K) {
          const r = fremd(cacheName) ? undefined : await match.call(this, frage, { ...o, cacheName });
          if (r) return r;
        }
      });
    };
  }
})();
