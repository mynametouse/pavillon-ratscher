// ===================== planer: the far land of the last gardens, kept in the browser (FERNELAGER) =====================
// What ferne_daten.js took out of the maps, so that a garden asks for its 1.5 MB only once. A database of its own, gp-ferne; nothing in it is lost when it goes.
//   await FERNELAGER.lies(id, v) → LAND | null (none, or of another shape than v: ferne_daten.js V)      await FERNELAGER.schreib(id, LAND) → true | false      never throws (no store, a full one, an old browser: then it is fetched again)
//   await FERNELAGER.weg([ids])   these go
export const FERNELAGER = (() => {
  const NAME = 'gp-ferne',
    VIELE = 8; // gardens; the one looked at longest ago goes first
  const wart = r =>
    new Promise((gut, weg) => {
      r.onsuccess = () => gut(r.result);
      r.onerror = r.onblocked = () => weg(r.error || Error('gp-ferne'));
    });
  let db = null;
  const auf = () => {
    if (!db) {
      const r = indexedDB.open(NAME, 1);
      r.onupgradeneeded = () => r.result.createObjectStore('land', { keyPath: 'id' }).createIndex('zeit', 'zeit');
      db = wart(r);
      db.catch(() => (db = null));
    }
    return db;
  };
  async function lies(id, v) {
    try {
      const T = (await auf()).transaction('land', 'readwrite').objectStore('land'),
        e = await wart(T.get(id));
      if (!e || !e.land || e.land.v !== v) return null;
      T.put({ ...e, zeit: Date.now() });
      return e.land;
    } catch (e) {
      return null;
    }
  }
  async function schreib(id, land) {
    try {
      const T = (await auf()).transaction('land', 'readwrite').objectStore('land');
      await wart(T.put({ id, land, zeit: Date.now() }));
      const alle = await wart(T.index('zeit').getAllKeys());
      for (const k of alle.slice(0, Math.max(0, alle.length - VIELE))) T.delete(k);
      return true;
    } catch (e) {
      return false;
    }
  }
  async function weg(ids) {
    try {
      const T = (await auf()).transaction('land', 'readwrite').objectStore('land');
      for (const id of ids) await wart(T.delete(id));
      return true;
    } catch (e) {
      return false;
    }
  }
  return { NAME, lies, schreib, weg };
})();
