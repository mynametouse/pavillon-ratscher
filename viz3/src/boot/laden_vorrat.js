// ===================== VORRAT: what an earlier visit worked out is not worked out again (natur-start, 30.12.2026) =====================
// At every start the page grew the same trees, built the same small things out of thousands of parts and painted the same stains, number for number: seconds of
// work whose result never changes while the program stays the same. The first visit after a new version puts such results away in the browser (IndexedDB), every
// later one takes them from there – bit for bit the same rows of numbers, only without the way to them.
//   VORRAT.hole(name, mach)   what mach() gives: from the store when it is there, else worked out now and put away
//        name says everything the result depends on besides the program itself; the result is made of plain things (numbers, texts, lists, typed arrays) and belongs
//        to whoever asked: changing it later harms nobody (it is copied when it is put away)
//   VORRAT.da(name)           is it there? (for whoever works it out in small steps)
//   VORRAT.satz(name, mach)   … for a mach() that takes numbers from the page's one sequence (core/zufall.js): as many are taken again, so everything built after it
//        stands where it stood
//   VORRAT.bild(name, w, h, male)   a canvas painted by male(context), the first time stroke by stroke, later its finished pixels
// The page's first script opens the store beside everything else (shell/head.html PAV_VORRAT); the program begins when it is there, after a second and a half at the latest
// without it (viz3/build.py). It belongs to one build: a new version empties it. No store, a full disk, a page that forbids it: everything is worked out as before.
// ?ohnevorrat switches it off, ?vorrat=neu empties it.
import { rnd } from '../core/zufall.js';
export const VORRAT = (() => {
  const W = globalThis.window || {},
    P = W.PAV_VORRAT || null,
    // an: there is a store; n: taken from it; neu: worked out and put away; ms: what working it out took (this time); mb: megabytes put away; wer: per name [taken, ms]
    S = { an: !!(P && P.db), n: 0, neu: 0, ms: 0, mb: 0, fehler: '', wer: {} },
    // more than this is a sign that names change from visit to visit: then it begins anew
    GRENZE = 150e6;
  let M = (P && P.M) || new Map(),
    db = S.an ? P.db : null,
    lager = null;
  const jetzt = () => performance.now();
  // the store for writing; one transaction serves all that is put away in one go
  function schreib(f) {
    if (!db) return;
    try {
      if (!lager) {
        const t = db.transaction('s', 'readwrite');
        lager = t.objectStore('s');
        t.onabort = t.onerror = e => {
          S.fehler = String((t.error && t.error.name) || 'abgebrochen');
          if (e && e.preventDefault) e.preventDefault();
          db = null;
        };
        Promise.resolve().then(() => (lager = null));
      }
      f(lager);
    } catch (e) {
      lager = null;
      S.fehler = String((e && e.message) || e);
      db = null;
    }
  }
  const groesse = v =>
    ArrayBuffer.isView(v)
      ? v.byteLength
      : Array.isArray(v)
        ? v.reduce((s, x) => s + (typeof x === 'object' ? groesse(x) : 8), 0)
        : v && typeof v === 'object'
          ? Object.values(v).reduce((s, x) => s + groesse(x), 0)
          : 8;
  if (S.an) {
    const v = (W.PAV_BUILD && W.PAV_BUILD.h) || '';
    let mb = 0;
    for (const x of M.values()) mb += groesse(x);
    if (!v || M.get('#') !== v || mb > GRENZE || P.neu) {
      M = new Map();
      schreib(l => {
        l.clear();
        l.put(v, '#');
      });
    }
  }
  const da = name => S.an && M.has(name);
  function hole(name, mach) {
    if (!S.an) return mach();
    const w = (S.wer[name] = [0, 0]);
    if (M.has(name)) {
      const v = M.get(name);
      M.delete(name); // (whoever asks a second time gets rows of its own)
      S.n++;
      w[0] = 1;
      return v;
    }
    const t = jetzt(),
      v = mach();
    w[1] = jetzt() - t;
    S.neu++;
    S.ms += w[1];
    S.mb += groesse(v) / 1e6;
    schreib(l => l.put(v, name));
    return v;
  }
  function satz(name, mach) {
    const q = hole(name + '@' + rnd.stand(), () => {
      const v = mach();
      return { v, z: rnd.stand() };
    });
    rnd.stand(q.z);
    return q.v;
  }
  // a picture painted by the page: male(context) on a canvas of w × h, later its finished pixels. → the canvas. (sonst: what male() gives besides, plain things)
  function bild(name, w, h, male, o) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d', o);
    if (!S.an) return (male(g, c), c);
    let frisch = false;
    const q = hole(name + ' ' + w + '×' + h, () => {
      frisch = true;
      male(g, c);
      return new Uint8Array(g.getImageData(0, 0, w, h).data.buffer);
    });
    if (!frisch) g.putImageData(new ImageData(new Uint8ClampedArray(q.buffer, q.byteOffset, q.length), w, h), 0, 0);
    return c;
  }
  // the garden is there: what is still asked for in the next moments (a shrub that comes into view) is served, then the store is shut
  function ende() {
    if (P)
      setTimeout(() => {
        S.an = false;
        M.clear();
        P.M = db = null;
        try {
          if (P.db) P.db.close();
        } catch (e) {}
        P.db = null;
      }, 20000);
  }
  return { hole, da, satz, bild, ende, S, zufall: () => rnd.stand() };
})();
if (globalThis.window) window.VORRAT = VORRAT; // tests, the start's log
