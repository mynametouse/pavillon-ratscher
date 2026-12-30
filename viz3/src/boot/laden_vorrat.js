// ===================== LADEVORRAT: what an earlier visit worked out is not worked out again (natur-start, 30.12.2026) =====================
// At every start the page grew the same trees and painted the same stains, stones and cloth, number for number: seconds of work whose result never changes while the
// program stays the same. The first visit puts such results away in the browser, every later one takes them from there – bit for bit the same rows of numbers, only without
// the way to them.
//   LADEVORRAT.hole(name, mach)        what mach() gives: from the store when it is there, else worked out now and put away
//        name says everything the result depends on besides the program itself; the result is made of plain things (texts, whole numbers, lists, objects, typed arrays – numbers
//        that must keep their last bit in a typed array) and belongs to whoever asked: changing it later harms nobody. mach() must not take numbers from the page's one
//        sequence (core/zufall.js): not taking them would move everything built after it
//   LADEVORRAT.da(name)                is it there? (for whoever works it out in small steps)
//   LADEVORRAT.bild(name, w, h, male)  a canvas painted by male(context), the first time stroke by stroke, later its finished pixels
// How long a result holds: laden_vorrat.json names the source files that work each group of them out; viz3/build.py makes a mark of these files' text (PAV_BUILD.q). A new version of
// the program keeps what its files still work out the same way, and a changed tree is grown anew. What stands in no group belongs to the one version (PAV_BUILD.h).
// It lies on two sheets of bytes – a list, then all rows one after another –, a large one for what lasts and a small one for what belongs to this version. The page's first script
// reads them beside everything else (shell/head.html PAV_VORRAT); the program begins when they are there, after a second and a half at the latest without them (viz3/build.py).
// No store, a full disk, a page that forbids it: everything is worked out as before. ?ohnevorrat switches it off, ?vorrat=neu begins it anew.
import { rnd } from '../core/zufall.js';
const REIHEN = [Float32Array, Uint8Array, Uint16Array, Uint32Array, Float64Array, Int16Array, Int8Array, Int32Array],
  KOPF = 16, // the mark, the length of the list
  MARKE = 0x56414c47;
// everything in E (a Map: name → value) on one sheet; throws where a value holds something that would not come back as it was
export function packe(E) {
  const L = [];
  let o = 0;
  const lege = v => {
    if (ArrayBuffer.isView(v)) {
      const t = REIHEN.findIndex(T => v.constructor === T);
      if (t < 0) throw new Error('keine Reihe zum Aufheben: ' + v.constructor.name);
      L.push([o, v]);
      const q = { $: [t, o, v.length] };
      o += Math.ceil(v.byteLength / 8) * 8;
      return q;
    }
    if (Array.isArray(v)) return Array.from(v, lege);
    if (v && typeof v === 'object') {
      const q = {};
      for (const k in v) if (v[k] !== undefined) q[k] = lege(v[k]);
      return q;
    }
    if (typeof v === 'number' && (!Number.isFinite(v) || Object.is(v, -0))) throw new Error('keine Zahl zum Aufheben');
    return v;
  };
  // (each entry: what it is, and how many bytes its rows take)
  const liste = {};
  for (const [name, v] of E) {
    const a = o,
      w = lege(v);
    liste[name] = [w, o - a];
  }
  const kopf = new TextEncoder().encode(JSON.stringify(liste)),
    ab = Math.ceil((KOPF + kopf.length) / 8) * 8,
    B = new Uint8Array(ab + o);
  new Uint32Array(B.buffer, 0, 2).set([MARKE, kopf.length]);
  B.set(kopf, KOPF);
  for (const [q, v] of L) B.set(new Uint8Array(v.buffer, v.byteOffset, v.byteLength), ab + q);
  return B;
}
// … and back: { namen, hat(name), gross(name), lies(name) → the value with rows of its own, roh(name) → its rows still on the sheet }, null when it is no such sheet
export function lies(b) {
  try {
    const [m, n] = new Uint32Array(b, 0, 2);
    if (m !== MARKE) return null;
    const L = new Map(Object.entries(JSON.parse(new TextDecoder().decode(new Uint8Array(b, KOPF, n))))),
      ab = Math.ceil((KOPF + n) / 8) * 8;
    // (all of it is there? else a row would end in the middle, and with it the start of the page)
    if ([...L.values()].reduce((o, x) => o + x[1], ab) !== b.byteLength) return null;
    const hebe = (v, roh) => {
      if (Array.isArray(v)) return v.map(x => hebe(x, roh));
      if (!v || typeof v !== 'object') return v;
      if (v.$) {
        const r = new REIHEN[v.$[0]](b, ab + v.$[1], v.$[2]);
        return roh ? r : r.slice();
      }
      const q = {};
      for (const k in v) q[k] = hebe(v[k], roh);
      return q;
    };
    return {
      namen: [...L.keys()],
      hat: k => L.has(k),
      gross: k => L.get(k)[1],
      lies: k => hebe(L.get(k)[0], false),
      roh: k => hebe(L.get(k)[0], true),
    };
  } catch (e) {
    return null;
  }
}
export const LADEVORRAT = (() => {
  const W = globalThis.window || {},
    P = W.PAV_VORRAT || null,
    { h, q: MARKEN = {} } = W.PAV_BUILD || {},
    GRUPPEN = Object.keys(MARKEN),
    BLATT = ['dauer', 'fassung'], // what lasts, what belongs to this version
    // an: there is a place for it; erst: nothing is there yet, the first visit; n: taken from it; neu: worked out and to be put away; ms: what working it out took (this time);
    // mb: how large the large sheet is; haelt: how much of it still lies in the page's memory; wer: per name [taken, ms]
    S = { an: !!(P && P.lager && h), erst: true, n: 0, neu: 0, ms: 0, mb: 0, haelt: 0, fehler: '', wer: {} },
    GRENZE = 60e6, // a sheet larger than this keeps only what was asked for in this visit
    WEG = new Set(), // handed out in this visit: whoever asks a second time gets one worked out anew, rows of its own
    jetzt = () => performance.now(),
    kopie = v =>
      ArrayBuffer.isView(v)
        ? v.slice()
        : Array.isArray(v)
          ? v.map(kopie)
          : v && typeof v === 'object'
            ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, kopie(x)]))
            : v,
    // [its sheet, its name with the mark]
    platz = name => {
      const g = GRUPPEN.find(k => name.startsWith(k));
      return g ? [0, name + '#' + MARKEN[g]] : [1, name + '#' + h];
    };
  const ALT = BLATT.map((_, i) => (S.an && !P.neu && P.b && P.b[i] ? lies(P.b[i]) : null)),
    NEU = [new Map(), new Map()];
  if (P) {
    if (ALT[0]) S.mb = S.haelt = P.b[0].byteLength / 1e6;
    P.b = null;
  }
  S.erst = !ALT[0];
  const da = name => {
    if (!S.an) return false;
    const [i, k] = platz(name);
    return !!ALT[i] && !WEG.has(k) && ALT[i].hat(k);
  };
  // nearly everything is handed out: what is left gets rows of its own, and the sheet, some thirty megabytes, goes before the pictures need the room (a phone)
  function leichter(i) {
    const A = ALT[i];
    if (A.leicht) return;
    const rest = A.namen.filter(k => !WEG.has(k));
    if (rest.reduce((a, k) => a + A.gross(k), 0) > 2e6) return;
    const R = new Map(rest.map(k => [k, A.lies(k)]));
    ALT[i] = { leicht: true, hat: k => R.has(k), lies: k => R.get(k) };
    if (!i) S.haelt = 0;
  }
  function hole(name, mach) {
    if (!S.an) return mach();
    const w = (S.wer[name] = [0, 0]),
      [i, k] = platz(name);
    if (da(name)) {
      WEG.add(k);
      S.n++;
      w[0] = 1;
      const v = ALT[i].lies(k);
      leichter(i);
      return v;
    }
    const t = jetzt(),
      v = mach();
    w[1] = jetzt() - t;
    S.ms += w[1];
    if (!WEG.has(k)) {
      WEG.add(k);
      S.neu++;
      NEU[i].set(k, kopie(v));
    }
    return v;
  }
  function bild(name, w, h, male) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    // (painted by the processor: reading it back from the graphics card would wait for all the card has to do, half a minute on a machine that makes its shaders just then)
    const g = c.getContext('2d', { willReadFrequently: true });
    if (!S.an) return (male(g, c), c);
    let frisch = false;
    const q = hole(name + ' ' + w + '×' + h, () => {
      frisch = true;
      male(g, c);
      return new Uint8Array(g.getImageData(0, 0, w, h).data.buffer);
    });
    if (!frisch) g.putImageData(new ImageData(new Uint8ClampedArray(q.buffer), w, h), 0, 0);
    return c;
  }
  // what is new goes to the rest on its sheet
  let reihe = Promise.resolve();
  const sichere = () => (reihe = reihe.then(schreibe));
  async function schreibe() {
    for (const i of [0, 1]) {
      const N = NEU[i];
      if (!S.an || !N.size) continue; // (no store: nothing was ever put into N)
      NEU[i] = new Map();
      try {
        const b = await P.lager.match(BLATT[i]).then(a => a && a.arrayBuffer()),
          A = b && !P.neu ? lies(b) : null,
          E = new Map(),
          nur = k => k.slice(0, k.lastIndexOf('#')),
          frisch = new Set([...N.keys()].map(nur));
        // (the same thing with an older mark goes, and on the small sheet everything of another version)
        for (const k of A ? A.namen : [])
          if (i ? k.endsWith('#' + h) : !frisch.has(nur(k)) && (b.byteLength < GRENZE || WEG.has(k)))
            E.set(k, A.roh(k));
        for (const [k, v] of N) E.set(k, v);
        const B = packe(E);
        if (!i) S.mb = B.byteLength / 1e6;
        await P.lager.put(BLATT[i], new Response(B));
      } catch (e) {
        S.fehler = String((e && e.message) || e).slice(0, 120);
        S.an = false;
      }
    }
    if (P) P.neu = false;
  }
  // the garden is there: put away what is new; what is still asked for in the next moments (a shrub that comes into view) is served, then it is over
  function ende() {
    if (!S.an) return;
    setTimeout(sichere, 5000);
    setTimeout(async () => {
      await sichere();
      S.an = false;
      ALT[0] = ALT[1] = null;
      S.haelt = 0;
      for (const N of NEU) N.clear();
    }, 30000);
  }
  // (zufall: where the page's sequence of random numbers stands – the tests' measure for „the same garden“)
  return { hole, da, bild, sichere, ende, S, zufall: () => rnd.stand() };
})();
if (globalThis.window) window.LADEVORRAT = LADEVORRAT; // tests, the start's log
