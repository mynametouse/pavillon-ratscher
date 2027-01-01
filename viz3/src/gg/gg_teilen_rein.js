// ===================== v25-praxis: a draft as a link – packed into the address, checked hard when it comes back (GGTEILREIN, pure) =====================
// Lead, 23.12.2026: „Heute kann er einen Entwurf niemandem zeigen.“ The whole draft stands behind the # of the address: the browser keeps that part for itself, no server ever
// sees it. It is the very text of a draft's file (gg/gg_datei.js), made small by the browser's own CompressionStream and written in the 64 letters an address may have:
//   …/?modus=garten#entwurf=1.<letters>
// A link can come from anybody. What is in it is therefore data and never trusted: letters, size and depth are bounded before anything is read, only known kinds of things come
// through, each with the choices the catalogue itself allows (GBKAT.opts keeps nothing else, numbers inside their limits), texts lose what could be markup.
//   await GGTEILREIN.klein(text) → letters        await GGTEILREIN.gross(letters) → text, throws when it is broken or too large
//   GGTEILREIN.adresse(basis, letters) → the link       GGTEILREIN.ausAdresse(hash) → letters | null
//   GGTEILREIN.lies(text) → { j: the file's object with one draft (and the plans of what was built after pictures), weg } | null      GGTEILREIN.fein(draft, KAT) → { name, items, pflanzen, best, weg }
export const GGTEILREIN = (() => {
  const ART = 'pavillon-ratscher-entwurf',
    WORT = 'entwurf=1.',
    MAXLINK = 8000, // letters of an address messengers and mail programs still pass on whole (assumed)
    MAXKLEIN = 400000, // letters one reads at all
    MAXTEXT = 1500000, // letters of the unpacked text: some 40 times a whole garden
    MAXDINGE = 600,
    MAXPFLANZEN = 2000,
    WEIT = 400; // metres from the middle of the plot
  const obj = v => !!v && typeof v === 'object' && !Array.isArray(v),
    zahl = Number.isFinite;
  // ---------------- letters and bytes ----------------
  function buchstaben(b) {
    let s = '';
    for (let i = 0; i < b.length; i += 0x4000) s += String.fromCharCode(...b.subarray(i, i + 0x4000));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function bytes(t) {
    if (typeof t !== 'string' || t.length > MAXKLEIN || t.length % 4 === 1 || !/^[A-Za-z0-9_-]+$/.test(t))
      throw new Error('kein Entwurf');
    const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')),
      b = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    return b;
  }
  const geht = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
  // bytes through a stream, piece by piece: too much of it is stopped before it fills the memory
  async function durch(b, strom, max) {
    const w = strom.writable.getWriter(),
      r = strom.readable.getReader(),
      L = [];
    w.write(b).catch(() => {});
    w.close().catch(() => {});
    let n = 0;
    for (;;) {
      const { done, value } = await r.read();
      if (done) break;
      n += value.length;
      if (n > max) {
        r.cancel().catch(() => {});
        throw new Error('zu groß');
      }
      L.push(value);
    }
    const out = new Uint8Array(n);
    let k = 0;
    for (const e of L) {
      out.set(e, k);
      k += e.length;
    }
    return out;
  }
  const klein = async text =>
    buchstaben(await durch(new TextEncoder().encode(text), new CompressionStream('deflate-raw'), MAXTEXT));
  const gross = async t =>
    new TextDecoder('utf-8', { fatal: true }).decode(
      await durch(bytes(t), new DecompressionStream('deflate-raw'), MAXTEXT)
    );
  // ---------------- the address ----------------
  const adresse = (basis, t) => String(basis).replace(/#.*$/, '') + '#' + WORT + t;
  function ausAdresse(hash) {
    const h = String(hash || '').replace(/^#/, ''),
      i = h.indexOf(WORT);
    if (i < 0) return null;
    // (a full stop or a bracket a mail program put behind it does not belong to it)
    const m = /^[A-Za-z0-9_-]+/.exec(h.slice(i + WORT.length));
    return m && m[0].length >= 16 ? m[0] : null;
  }
  // ---------------- what comes in ----------------
  // a text as a text: one line, no signs of markup, no control characters
  const wort = (t, n) =>
    typeof t === 'string'
      ? t
          .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ')
          .replace(/</g, '‹')
          .replace(/>/g, '›')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, n)
      : '';
  // how deep and how much: nothing a draft has comes near these bounds
  function masse(v, tief = 0, Z = { n: 0 }) {
    if (++Z.n > 200000 || tief > 12) return false;
    if (Array.isArray(v)) return v.every(e => masse(e, tief + 1, Z));
    if (obj(v)) return Object.values(v).every(e => masse(e, tief + 1, Z));
    return true;
  }
  const okTyp = t => typeof t === 'string' && /^[a-z0-9-]{1,48}$/.test(t),
    okOrt = q => obj(q) && zahl(q.x) && zahl(q.y) && Math.abs(q.x) < WEIT && Math.abs(q.y) < WEIT;
  // the text of a link → the object of a draft's file with exactly one draft in it, nothing else in it | null
  function lies(text) {
    let j;
    try {
      // (no key that could reach behind an object)
      j = JSON.parse(text, (k, v) => (k === '__proto__' || k === 'constructor' || k === 'prototype' ? undefined : v));
    } catch (e) {
      return null;
    }
    if (!obj(j) || j.art !== ART || j.v !== 1 || !Array.isArray(j.entwuerfe) || !obj(j.entwuerfe[0]) || !masse(j))
      return null;
    const e = j.entwuerfe[0],
      D = Array.isArray(e.items) ? e.items : [],
      P = Array.isArray(e.pflanzen) ? e.pflanzen : [],
      items = D.slice(0, MAXDINGE)
        .filter(q => okOrt(q) && okTyp(q.typ))
        .map(q => ({
          ...(Number.isInteger(q.id) && q.id > 0 && q.id < 1e6 ? { id: q.id } : {}),
          typ: q.typ,
          x: q.x,
          y: q.y,
          ...(zahl(q.az) && Math.abs(q.az) < 1e5 ? { az: q.az } : {}),
          o: obj(q.o) ? q.o : {},
        })),
      pflanzen = P.slice(0, MAXPFLANZEN)
        .filter(q => okOrt(q) && okTyp(q.id))
        .map(q => ({
          id: q.id,
          x: q.x,
          y: q.y,
          jahr: Number.isInteger(q.jahr) && q.jahr >= 2000 && q.jahr <= 2100 ? q.jahr : 0,
          ...(typeof q.ges === 'string' && /^-?\d{1,5},-?\d{1,5}$/.test(q.ges) ? { ges: q.ges } : {}), // (it was moved and keeps its shape: GPMODEL.seedOf)
        })),
      best = obj(e.best) ? e.best : {};
    if (!items.length && !pflanzen.length && !Object.keys(best).length) return null;
    const out = { art: ART, v: 1, entwuerfe: [{ name: wort(e.name, 40), items, pflanzen, best }] },
      l = j.lage,
      paar = p => Array.isArray(p) && p.length === 2 && p.every(v => zahl(v) && Math.abs(v) < 1e4);
    // (in which frame its numbers are: gbau/gb_rahmen.js)
    if (j.rahmen === 2) {
      out.rahmen = 2;
      if (obj(l) && zahl(l.phi) && Math.abs(l.phi) <= 360 && paar(l.d) && paar(l.c))
        out.lage = Object.assign({ phi: l.phi, d: [...l.d], c: [...l.c] }, paar(l.w) && { w: [...l.w] }); // (w: where today's workshop stood, v51)
    }
    // (the plans of what was built after pictures: read part by part, like any plan of a stranger, where they are taken in – grund/ideen/bau_mit.js)
    if (obj(j.bau)) out.bau = j.bau;
    return { j: out, weg: D.length - items.length + P.length - pflanzen.length };
  }
  // the draft as the catalogue knows it: an unknown kind of thing is left out, of its choices only those that exist and that were made, each inside its limits;
  // KAT: GBKAT, pflanzen: ids that are known (none: all)
  function fein(e, KAT, pflanzen) {
    let weg = 0;
    const items = [];
    for (const q of e.items) {
      let n = null;
      try {
        n = KAT.typ(q.typ) ? KAT.opts(q.typ, q.o) : null;
      } catch (err) {
        n = null;
      }
      if (!n) {
        weg++;
        continue;
      }
      const o = {};
      for (const k of Object.keys(q.o)) if (Object.hasOwn(n, k)) o[k] = n[k];
      if (typeof o.name === 'string') o.name = wort(o.name, 40);
      items.push({ ...q, o });
    }
    const P = pflanzen ? e.pflanzen.filter(q => pflanzen.has(q.id)) : e.pflanzen;
    return { name: e.name, items, pflanzen: P, best: e.best, weg: weg + e.pflanzen.length - P.length };
  }
  return { ART, MAXLINK, MAXDINGE, MAXPFLANZEN, geht, klein, gross, adresse, ausAdresse, wort, lies, fein };
})();
if (typeof window !== 'undefined') window.GGTEILREIN = GGTEILREIN;
