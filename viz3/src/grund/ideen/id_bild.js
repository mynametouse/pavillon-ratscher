// ===================== planer: the picture of an idea (IDBILD) =====================
// A picture out of a file, the clipboard or another address, made small enough to be looked at. What lies at another address can always be shown; reading its colours needs that
// address to agree (CORS) – where it does not, the idea lives from its words, and the window says how the picture itself comes along (copy it, Ctrl + V).
//   await IDBILD.heic(blob)      → true: a photo as the iPhone stores it, which this browser cannot open
//   await IDBILD.datei(blob)     → { c (canvas, long side ≤ 768), b, h, lesbar: true } or null: no picture
//   await IDBILD.netz(url, { eng })   → { c, b, h, lesbar, url } or null; eng: the smaller one is enough
//   await IDBILD.stuecke(blob)   → a screenshot of many pictures: each of them (as datei gives one), or [] when it is a single one (id_schnitt.js)
//   IDBILD.px(c)                 → its bytes (RGBA)          IDBILD.klein(c, n) → a smaller canvas, long side n
//   await IDBILD.blob(c, art, g) → a file of it
//   IDBILD.einfarbig(bytes)      → true: a photograph of before there was colour, an engraving, a brown old postcard (pure; a dozen points by a dozen are enough)
// Nothing goes out here but the call for the picture itself, without saying from which page it comes.
import { HAEPPCHEN } from '../../core/haeppchen.js';
import { IDSCHNITT } from './id_schnitt.js';
export const IDBILD = (() => {
  const LANG = 768;
  const flaeche = (b, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(b));
    c.height = Math.max(1, Math.round(h));
    return c;
  };
  function zeichne(q, b, h, lang = LANG) {
    const f = Math.min(1, lang / Math.max(b, h)),
      c = flaeche(b * f, h * f),
      g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    g.fillStyle = '#fff'; // (cut-out pictures of goods: white behind them, as in the shop)
    g.fillRect(0, 0, c.width, c.height);
    // (halved step by step: one large step leaves grain that looks like gravel)
    let s = q,
      sb = b,
      sh = h;
    while (sb > c.width * 2.2) {
      const t = flaeche(sb / 2, sh / 2),
        tg = t.getContext('2d');
      tg.imageSmoothingQuality = 'high';
      tg.drawImage(s, 0, 0, t.width, t.height);
      [s, sb, sh] = [t, t.width, t.height];
    }
    g.drawImage(s, 0, 0, c.width, c.height);
    return c;
  }
  const fertig = (c, lesbar) => ({ c, b: c.width, h: c.height, lesbar });
  async function datei(f) {
    if (!f || !f.size || (f.type && !/^image\//.test(f.type))) return null;
    try {
      const b = await createImageBitmap(f, { imageOrientation: 'from-image' }),
        c = zeichne(b, b.width, b.height);
      b.close();
      return fertig(c, true);
    } catch {
      // (HEIC and the like: only some browsers can, by way of an <img>)
      const u = URL.createObjectURL(f);
      try {
        const m = await lade(u, false);
        return m ? fertig(zeichne(m, m.naturalWidth, m.naturalHeight), true) : null;
      } finally {
        URL.revokeObjectURL(u);
      }
    }
  }
  // the format of the iPhone's photos: Safari opens it, Chrome and Firefox do not
  async function heic(f) {
    const b = f && f.size > 12 ? new Uint8Array(await f.slice(4, 12).arrayBuffer()) : [];
    return /^ftyp(hei[cfxms]|hev[cxms]|mif1|msf1)$/.test(String.fromCharCode(...b));
  }
  // (at its full size: the gaps between the pictures are a few points wide)
  async function stuecke(f) {
    try {
      const b = await createImageBitmap(f);
      // (no screen has so many points, a camera does)
      if (b.width * b.height > 16e6) return (b.close(), []);
      const c = flaeche(b.width, b.height),
        g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(b, 0, 0);
      b.close();
      return IDSCHNITT.teile(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height)
        .slice(0, 60)
        .map(q => {
          const t = flaeche(q.b, q.h);
          t.getContext('2d').drawImage(c, q.x, q.y, q.b, q.h, 0, 0, q.b, q.h);
          return fertig(zeichne(t, q.b, q.h), true);
        });
    } catch {
      return [];
    }
  }
  function lade(url, cors, ms = 15000) {
    return new Promise(gut => {
      const m = new Image(),
        aus = v => {
          clearTimeout(t);
          m.onload = m.onerror = null;
          gut(v);
        },
        t = setTimeout(() => aus(null), ms);
      if (cors) m.crossOrigin = 'anonymous';
      m.referrerPolicy = 'no-referrer';
      m.decoding = 'async';
      m.onload = () => aus(m.naturalWidth > 1 ? m : null);
      m.onerror = () => aus(null);
      m.src = url;
    });
  }
  // addresses that did not agree once are not asked again on this visit
  const ZU = new Set(),
    // F20: what another website shows to everybody and lets nobody read our own service fetches (planer/erprobung/dienst/bildholer.js). id_direkt.js knows where it is: von() → address or ''
    TUER = { von: null },
    tuer = () => (TUER.von && TUER.von()) || '';
  async function netz(url, { eng = false } = {}) {
    let u;
    try {
      u = new URL(url, location.href);
    } catch {
      return null;
    }
    if (!/^(https:|blob:|data:)$/.test(u.protocol) && u.origin !== location.origin) return null;
    if (!ZU.has(u.host)) {
      const m = await lade(u.href, true);
      if (m)
        try {
          const c = zeichne(m, m.naturalWidth, m.naturalHeight, eng ? 384 : LANG);
          c.getContext('2d').getImageData(0, 0, 1, 1);
          return fertig(c, true);
        } catch {
          /* shown, not read */
        }
    }
    // (one picture somebody chose, not the fifty small ones of a board)
    const t = !eng && u.protocol === 'https:' && tuer();
    if (t) {
      const b = await fetch(t + '&u=' + encodeURIComponent(u.href)).then(r => (r.ok ? r.blob() : null)).catch(() => null), // prettier-ignore
        d = b && (await datei(b));
      if (d) return d;
    }
    const m = await lade(u.href, false);
    if (!m) return null;
    ZU.add(u.host);
    return { ...fertig(zeichne(m, m.naturalWidth, m.naturalHeight, eng ? 384 : LANG), false), url: u.href };
  }
  // (a canvas that lives on the graphics card cannot be read everywhere, Safari on a virtual Mac throws: a copy of it in plain memory can)
  function px(c) {
    const lies = k => k.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, k.width, k.height).data;
    try {
      return lies(c);
    } catch {
      const k = flaeche(c.width, c.height);
      k.getContext('2d', { willReadFrequently: true }).drawImage(c, 0, 0);
      return lies(k);
    }
  }
  // every point has the same tint, or nearly all of them (a strip of colours may lie beside an old glass plate), and it is a picture, not a plain area
  function einfarbig(px) {
    const R = [],
      B = [],
      H = [];
    for (let i = 0; i + 3 < px.length; i += 4) {
      R.push(px[i] - px[i + 1]);
      B.push(px[i + 2] - px[i + 1]);
      H.push(px[i + 1]);
    }
    const mitte = L => [...L].sort((a, b) => a - b)[L.length >> 1],
      r = mitte(R),
      b = mitte(B),
      n = R.filter((x, i) => Math.abs(x - r) < 7 && Math.abs(B[i] - b) < 9).length;
    return n > 0.88 * R.length && Math.abs(r) < 45 && Math.abs(b) < 60 && Math.max(...H) - Math.min(...H) > 30;
  }
  const klein = (c, n) => zeichne(c, c.width, c.height, n);
  const blob = (c, art = 'image/jpeg', g = 0.82) => new Promise(gut => c.toBlob(gut, art, g));
  // (somebody waits for the window they come into: where the processor draws the garden behind it, every step of this waited for a picture of it)
  const vorn =
    fn =>
    (...a) =>
      HAEPPCHEN.arbeit(fn(...a), true);
  return {
    datei: vorn(datei),
    stuecke: vorn(stuecke),
    netz: vorn(netz),
    heic,
    TUER,
    tuer,
    px,
    klein,
    blob,
    flaeche,
    zeichne,
    einfarbig,
  };
})();
