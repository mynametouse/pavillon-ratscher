// ===================== natur-tagebuch: the diary kept in this browser (GGTBSPEICHER) =====================
// Entries, standpoints and photos lie in the browser's own database (IndexedDB „pav-tagebuch“) on this device – nothing ever leaves it. What can go
// wrong is said, and nothing is lost: everything is in memory first; a write holds all of an entry (its words and its photos) or nothing of it; what the
// browser would not take (full, private window) stays for this visit, is counted by offen() and is written with the next chance.
//   const L = GGTBSPEICHER.mach()            (tests: mach({ idb }) – another database, null: none)
//   L.oeffne()                               → { art: 'browser' | 'fluechtig', grund }   entries and standpoints read, photos only when asked for
//   L.eintraege() / .standpunkte()           everything, also what was thrown away (weg: since when; gone for good after 30 days)
//   L.schreibe({ eintraege?, standpunkte?, bilder?: [{ id, blob, klein }], ohne?: [ids of photos] }) → { ok, grund: '' | 'voll' | 'weg' | 'fehler' }
//   L.bild(id, klein?)                       → Promise<Blob | null>
//   L.offen() · L.nachholen()                how much is only in memory · try to write it again
//   L.frisch()                               read again what another tab may have written · L.platz() → { benutzt, frei } in bytes
import { SAVE } from '../core/save.js';
import { GGTBREIN } from './gg_tagebuch_rein.js';
export const GGTBSPEICHER = (() => {
  const NAME = SAVE.name('pav-tagebuch'),
    LAGER = ['eintraege', 'standpunkte', 'bilder'],
    FRIST = 30 * 864e5;
  function mach(o = {}) {
    const S = {
      art: '',
      grund: '',
      db: null,
      E: new Map(),
      P: new Map(),
      B: new Map(), // photos that are only in memory
      offen: { eintraege: new Set(), standpunkte: new Set(), bilder: new Set() },
      ohne: new Set(), // photos still to be taken out
    };
    const fehlerArt = e => {
      const n = (e && e.name) || '';
      return n === 'QuotaExceededError' || /quota|full/i.test((e && e.message) || '') ? 'voll' : 'fehler';
    };
    function idb() {
      if ('idb' in o) return o.idb;
      try {
        return window.indexedDB || null; // (blocked cookies: asking for it throws)
      } catch (e) {
        return null;
      }
    }
    const datenbank = () =>
      new Promise((ja, nein) => {
        const I = idb();
        if (!I) return nein(new Error('keine Datenbank'));
        // (six seconds, counted in pieces: a page that is busy at a stretch, as at the start, had one long clock run out before it looked whether the answer
        // was there – and said that this browser keeps nothing)
        let t = 0,
          n = 0;
        const uhr = () => (t = setTimeout(() => (++n > 24 ? nein(new Error('antwortet nicht')) : uhr()), 250));
        uhr();
        let r = null;
        try {
          r = I.open(NAME, 1);
        } catch (e) {
          clearTimeout(t);
          return nein(e);
        }
        r.onupgradeneeded = () => {
          for (const n of LAGER)
            if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n, { keyPath: 'id' });
        };
        r.onsuccess = () => {
          clearTimeout(t);
          const db = r.result;
          db.onversionchange = () => db.close();
          ja(db);
        };
        r.onerror = e => {
          clearTimeout(t);
          if (e && e.preventDefault) e.preventDefault();
          nein(r.error || new Error('lässt sich nicht öffnen'));
        };
      });
    const frage = (lager, f) =>
      new Promise((ja, nein) => {
        try {
          const t = S.db.transaction([lager], 'readonly'),
            r = f(t.objectStore(lager));
          r.onsuccess = () => ja(r.result);
          r.onerror = () => nein(r.error || new Error('lesen'));
          t.onabort = () => nein(t.error || new Error('lesen'));
        } catch (e) {
          nein(e);
        }
      });
    // everything of W in one go: all of it is kept, or nothing
    const buche = W =>
      new Promise((ja, nein) => {
        try {
          const t = S.db.transaction(LAGER, 'readwrite');
          t.oncomplete = () => ja(true);
          t.onabort = t.onerror = e => {
            if (e && e.preventDefault) e.preventDefault();
            nein(t.error || (e && e.target && e.target.error) || new Error('schreiben'));
          };
          for (const n of LAGER) {
            const L = t.objectStore(n);
            for (const v of W[n] || []) L.put(v);
            for (const k of (W.ohne && W.ohne[n]) || []) L.delete(k);
          }
        } catch (e) {
          nein(e);
        }
      });
    function nimm(E, P) {
      // what is still only in memory is newer than what the database has
      for (const [M, L, f, off] of [
        [S.E, E, GGTBREIN.eintrag, S.offen.eintraege],
        [S.P, P, GGTBREIN.standpunkt, S.offen.standpunkte],
      ]) {
        for (const k of [...M.keys()]) if (!off.has(k)) M.delete(k);
        for (const v of L || []) {
          const q = f(v);
          if (q && !off.has(q.id)) M.set(q.id, q);
        }
      }
    }
    async function lade() {
      nimm(await frage('eintraege', s => s.getAll()), await frage('standpunkte', s => s.getAll()));
    }
    async function oeffne(jetzt = Date.now()) {
      if (S.art) return { art: S.art, grund: S.grund };
      try {
        S.db = await datenbank();
        await lade();
        S.art = 'browser';
        S.korb = leereKorb(jetzt).catch(() => {});
      } catch (e) {
        S.db = null;
        S.art = 'fluechtig';
        S.grund = (e && e.message) || 'keine Datenbank';
      }
      return { art: S.art, grund: S.grund };
    }
    // thrown away more than 30 days ago: now for good; and photos that belong to no page any more (taken out of a page, the browser closed before the
    // page was finished) once they are two days old – an id carries the moment it was made (GGTBREIN.neueId)
    async function leereKorb(jetzt) {
      const E = [...S.E.values()].filter(e => e.weg && jetzt - e.weg > FRIST),
        P = [...S.P.values()].filter(p => p.weg && jetzt - p.weg > FRIST);
      for (const e of E) S.E.delete(e.id);
      for (const p of P) S.P.delete(p.id);
      // (asked of the store itself: a page this version cannot read keeps its photos)
      const fort = new Set(E.map(e => e.id)),
        roh = (await frage('eintraege', s => s.getAll())).filter(e => e && !fort.has(e.id)),
        da = new Set(
          [...roh, ...S.E.values()].flatMap(e => (Array.isArray(e.fotos) ? e.fotos : []).map(f => f && f.id))
        ),
        alle = await frage('bilder', s => s.getAllKeys()),
        lose = alle.filter(k => !da.has(k) && !(jetzt - parseInt(String(k).slice(1, 9), 36) < 2 * 864e5));
      if (!E.length && !P.length && !lose.length) return;
      await buche({ ohne: { eintraege: E.map(e => e.id), standpunkte: P.map(p => p.id), bilder: lose } });
    }
    async function schreibe(W) {
      for (const e of W.eintraege || []) {
        S.E.set(e.id, e);
        S.offen.eintraege.add(e.id);
      }
      for (const p of W.standpunkte || []) {
        S.P.set(p.id, p);
        S.offen.standpunkte.add(p.id);
      }
      for (const b of W.bilder || []) {
        S.B.set(b.id, b);
        S.offen.bilder.add(b.id);
        S.ohne.delete(b.id);
      }
      for (const k of W.ohne || []) {
        S.ohne.add(k);
        S.B.delete(k);
        S.offen.bilder.delete(k);
      }
      return nachholen();
    }
    let reihe = Promise.resolve();
    function nachholen() {
      return (reihe = reihe.then(async () => {
        const O = S.offen,
          was = {
            eintraege: [...O.eintraege],
            standpunkte: [...O.standpunkte],
            bilder: [...O.bilder],
            ohne: [...S.ohne],
          };
        if (!was.eintraege.length && !was.standpunkte.length && !was.bilder.length && !was.ohne.length)
          return { ok: true, grund: '' };
        if (!S.db) return { ok: false, grund: 'weg' };
        const W = {
          eintraege: was.eintraege.map(k => S.E.get(k)).filter(Boolean),
          standpunkte: was.standpunkte.map(k => S.P.get(k)).filter(Boolean),
          bilder: was.bilder.map(k => S.B.get(k)).filter(Boolean),
          ohne: { bilder: was.ohne },
        };
        try {
          await buche(W);
        } catch (e) {
          return { ok: false, grund: fehlerArt(e) };
        }
        // (written meanwhile once more: that newer one waits for its own turn)
        for (const [n, M] of [
          ['eintraege', S.E],
          ['standpunkte', S.P],
        ])
          for (const v of W[n]) if (M.get(v.id) === v) O[n].delete(v.id);
        for (const b of W.bilder)
          if (S.B.get(b.id) === b) {
            O.bilder.delete(b.id);
            S.B.delete(b.id);
          }
        for (const k of was.ohne) S.ohne.delete(k);
        return { ok: true, grund: '' };
      }));
    }
    async function bild(id, klein) {
      let b = S.B.get(id);
      if (!b && S.db) b = await frage('bilder', s => s.get(id)).catch(() => null);
      return b ? (klein && b.klein) || b.blob || null : null;
    }
    async function frisch() {
      if (!S.db) return false;
      try {
        await lade();
        return true;
      } catch (e) {
        return false;
      }
    }
    async function platz() {
      try {
        const q = await navigator.storage.estimate();
        return { benutzt: q.usage || 0, frei: Math.max(0, (q.quota || 0) - (q.usage || 0)) };
      } catch (e) {
        return null;
      }
    }
    // asks the browser not to clear this away when it runs short of room (Chrome decides by itself, without a question)
    async function behalte() {
      try {
        return !!(navigator.storage && navigator.storage.persist && (await navigator.storage.persist()));
      } catch (e) {
        return false;
      }
    }
    return {
      oeffne,
      schreibe,
      nachholen,
      bild,
      frisch,
      platz,
      behalte,
      eintraege: () => [...S.E.values()],
      standpunkte: () => [...S.P.values()],
      eintrag: id => S.E.get(id) || null,
      standpunkt: id => S.P.get(id) || null,
      offen: () => S.offen.eintraege.size + S.offen.standpunkte.size,
      geleert: () => S.korb || Promise.resolve(), // what was thrown away long ago is gone
      get art() {
        return S.art;
      },
    };
  }
  return { mach, NAME };
})();
if (typeof window !== 'undefined') window.GGTBSPEICHER = GGTBSPEICHER;
