// ===================== LADEVORRAT: what an earlier visit worked out is not worked out again (natur-start, 30.12.2026) =====================
// At every start the page grew the same trees and painted the same stains, stones and cloth, number for number: seconds of work whose result never changes while the
// program stays the same. The first visit after a new version puts such results away in the browser, every later one takes them from there – bit for bit the same rows of
// numbers, only without the way to them.
//   LADEVORRAT.hole(name, mach)        what mach() gives: from the store when it is there, else worked out now and put away
//        name says everything the result depends on besides the program itself; the result is made of plain things (texts, whole numbers, lists, objects, typed arrays – numbers
//        that must keep their last bit in a typed array) and belongs to whoever asked: changing it later harms nobody
//   LADEVORRAT.da(name)                is it there? (for whoever works it out in small steps)
//   LADEVORRAT.satz(name, mach)        … for a mach() that takes numbers from the page's one sequence (core/zufall.js): as many are taken again, so everything built after it
//        stands where it stood
//   LADEVORRAT.bild(name, w, h, male)  a canvas painted by male(context), the first time stroke by stroke, later its finished pixels
// It is one sheet of bytes – a list, then all rows one after another –: read in one go by the page's first script, beside everything else (shell/head.html PAV_VORRAT). The
// program begins when it is there, after a second and a half at the latest without it (viz3/build.py). It belongs to one build; a new version begins a new one. No store, a full
// disk, a page that forbids it: everything is worked out as before. ?ohnevorrat switches it off, ?vorrat=neu begins it anew.
import { rnd } from '../core/zufall.js';
const REIHEN = [Float32Array, Uint8Array, Uint16Array, Uint32Array, Float64Array, Int16Array, Int8Array, Int32Array],
  KOPF = 16; // the mark, the length of the list
// everything in E (a Map: name → value) on one sheet; throws where a value holds something that would not come back as it was
export function packe(h, E) {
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
  const liste = {};
  for (const [name, v] of E) liste[name] = lege(v);
  const kopf = new TextEncoder().encode(JSON.stringify({ h, liste })),
    ab = Math.ceil((KOPF + kopf.length) / 8) * 8,
    B = new Uint8Array(ab + o);
  new Uint32Array(B.buffer, 0, 2).set([0x56414c46, kopf.length]);
  B.set(kopf, KOPF);
  for (const [q, v] of L) B.set(new Uint8Array(v.buffer, v.byteOffset, v.byteLength), ab + q);
  return B;
}
// … and back: { h, namen, lies(name) → the value, its rows copied } or null when it is no such sheet
export function lies(b) {
  try {
    const [m, n] = new Uint32Array(b, 0, 2);
    if (m !== 0x56414c46) return null;
    const { h, liste } = JSON.parse(new TextDecoder().decode(new Uint8Array(b, KOPF, n))),
      ab = Math.ceil((KOPF + n) / 8) * 8,
      hebe = v => {
        if (Array.isArray(v)) return v.map(hebe);
        if (!v || typeof v !== 'object') return v;
        if (v.$) return new REIHEN[v.$[0]](b, ab + v.$[1], v.$[2]).slice();
        const q = {};
        for (const k in v) q[k] = hebe(v[k]);
        return q;
      };
    return { h, namen: Object.keys(liste), hat: k => liste[k] !== undefined, lies: k => hebe(liste[k]) };
  } catch (e) {
    return null;
  }
}
export const LADEVORRAT = (() => {
  const W = globalThis.window || {},
    P = W.PAV_VORRAT || null,
    h = (W.PAV_BUILD && W.PAV_BUILD.h) || '',
    // an: there is a place for it; n: taken from it; neu: worked out and to be put away; ms: what working it out took (this time); mb: how large the sheet is; wer: per name [taken, ms]
    // erst: nothing is there yet, the first visit of this version
    S = { an: !!(P && P.lager && h), erst: true, n: 0, neu: 0, ms: 0, mb: 0, fehler: '', wer: {} },
    // a sheet larger than this keeps only what was asked for in this visit
    GRENZE = 60e6,
    NEU = new Map();
  let alt = S.an && P.b && !P.neu ? lies(P.b) : null,
    zu = false;
  if (alt && alt.h !== h) alt = null;
  S.erst = !alt;
  if (P) {
    S.mb = alt ? P.b.byteLength / 1e6 : 0;
    P.b = null;
  }
  const weg = new Set(), // handed out in this visit: whoever asks a second time gets one worked out anew, rows of its own
    jetzt = () => performance.now(),
    kopie = v =>
      ArrayBuffer.isView(v)
        ? v.slice()
        : Array.isArray(v)
          ? v.map(kopie)
          : v && typeof v === 'object'
            ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, kopie(x)]))
            : v;
  const da = name => S.an && !!alt && !weg.has(name) && alt.hat(name);
  function hole(name, mach) {
    if (!S.an) return mach();
    const w = (S.wer[name] = [0, 0]);
    if (da(name)) {
      weg.add(name);
      S.n++;
      w[0] = 1;
      return alt.lies(name);
    }
    const t = jetzt(),
      v = mach();
    w[1] = jetzt() - t;
    S.ms += w[1];
    if (!NEU.has(name) && !weg.has(name)) {
      S.neu++;
      NEU.set(name, kopie(v));
    }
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
    if (!frisch) g.putImageData(new ImageData(new Uint8ClampedArray(q.buffer), w, h), 0, 0);
    return c;
  }
  // what is new goes to the rest, on one sheet
  async function sichere() {
    if (!S.an || !NEU.size) return;
    const E = new Map();
    let n = 0;
    try {
      for (const k of alt ? alt.namen : []) if (S.mb * 1e6 < GRENZE || weg.has(k)) E.set(k, alt.lies(k));
      for (const [k, v] of NEU) E.set(k, v);
      n = NEU.size;
      const B = packe(h, E);
      S.mb = B.byteLength / 1e6;
      await P.lager.put('vorrat', new Response(B));
      if (NEU.size === n) NEU.clear();
      alt = zu ? null : lies(B.buffer);
    } catch (e) {
      S.fehler = String((e && e.message) || e).slice(0, 120);
      S.an = false;
    }
  }
  // the garden is there: put away what is new; what is still asked for in the next moments (a shrub that comes into view) is served, then it is over
  function ende() {
    if (!S.an) return;
    setTimeout(sichere, 5000);
    setTimeout(async () => {
      zu = true;
      await sichere();
      S.an = false;
      alt = null;
      NEU.clear();
    }, 30000);
  }
  return { hole, da, satz, bild, sichere, ende, S, zufall: () => rnd.stand() };
})();
if (globalThis.window) window.LADEVORRAT = LADEVORRAT; // tests, the start's log
