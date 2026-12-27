// ===================== planer: asking the open services (NETZ, pure but for the decoding of pictures) =====================
// Every loader in daten/ asks through one of these, so that time-outs, a second try, giving up and the count of bytes are the same everywhere, and tests hand in
// their own answers (holen). docs/planer/daten.md
//   const netz = NETZ.mach({ holen = fetch, abbruch: AbortSignal, zeit = 20000 (ms), versuche = 2, entziffere, pause })
//   await netz.hole(url, 'json' | 'text' | 'bytes' | 'bild', { koerper, kopf, zeit, versuche })
//       → object, string, Uint8Array, { w, h, data: RGBA, first row north }     null: the service says there is nothing (404, 204, 410)
//       throws NETZ.Fehler { art: 'abbruch' | 'zeit' | 'netz' | 'status' | 'inhalt', status, dienst (its host) }
//   netz.zahl { anfragen, bytes }     the same address is asked once: a second call gets the first answer
//   await netz.pause(ms)              ends early (art 'abbruch') when all is given up; pause: another way to wait, for tests
export const NETZ = (() => {
  class Fehler extends Error {
    constructor(art, dienst, status, was) {
      super(`${dienst}: ${was || art}${status ? ' ' + status : ''}`);
      this.art = art;
      this.dienst = dienst;
      this.status = status || 0;
    }
  }
  const host = url => (/^https?:\/\/([^/]+)/.exec(url) || [0, 'daten'])[1];
  const LEER = [204, 404, 410],
    NOCHMAL = [408, 429, 500, 502, 503, 504];
  // pictures that carry numbers (heights) must come out bit by bit as they went in: no colour management, no premultiplied alpha
  async function bildImBrowser(bytes) {
    const b = await createImageBitmap(new Blob([bytes]), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }),
      c =
        typeof OffscreenCanvas === 'function'
          ? new OffscreenCanvas(b.width, b.height)
          : Object.assign(document.createElement('canvas'), { width: b.width, height: b.height }),
      g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(b, 0, 0);
    const d = g.getImageData(0, 0, b.width, b.height);
    b.close();
    return { w: d.width, h: d.height, data: d.data };
  }
  const warte = (ms, abbruch) =>
    new Promise((gut, weg) => {
      const t = setTimeout(gut, ms);
      if (abbruch) abbruch.addEventListener('abort', () => (clearTimeout(t), weg(new Fehler('abbruch', 'daten'))), { once: true }); // prettier-ignore
    });
  function mach({
    holen,
    abbruch,
    zeit = 20000,
    versuche = 2,
    entziffere = bildImBrowser,
    pause = ms => warte(ms, abbruch),
  } = {}) {
    // prettier-ignore
    const frage = holen || ((u, o) => fetch(u, o)),
      zahl = { anfragen: 0, bytes: 0 },
      da = new Map();
    async function einmal(url, art, o) {
      const dienst = host(url);
      if (abbruch && abbruch.aborted) throw new Fehler('abbruch', dienst);
      const ac = new AbortController(),
        stopp = () => ac.abort(),
        uhr = setTimeout(stopp, o.zeit || zeit);
      if (abbruch) abbruch.addEventListener('abort', stopp, { once: true });
      try {
        zahl.anfragen++;
        const r = await frage(url, {
          signal: ac.signal,
          ...(o.koerper !== undefined ? { method: 'POST', body: o.koerper } : {}),
          ...(o.kopf ? { headers: o.kopf } : {}),
        });
        if (LEER.includes(r.status)) return null;
        if (!r.ok) throw new Fehler('status', dienst, r.status);
        const b = new Uint8Array(await r.arrayBuffer());
        zahl.bytes += b.length;
        if (art === 'bytes') return b;
        try {
          if (art === 'bild') return b.length ? await entziffere(b) : null;
          const t = new TextDecoder().decode(b);
          return art === 'json' ? JSON.parse(t) : t;
        } catch (e) {
          throw new Fehler('inhalt', dienst, 0, 'unlesbare Antwort');
        }
      } catch (e) {
        if (e instanceof Fehler) throw e;
        if (abbruch && abbruch.aborted) throw new Fehler('abbruch', dienst);
        throw new Fehler(ac.signal.aborted ? 'zeit' : 'netz', dienst);
      } finally {
        clearTimeout(uhr);
        if (abbruch) abbruch.removeEventListener('abort', stopp);
      }
    }
    async function mehrmals(url, art, o) {
      const n = o.versuche || versuche;
      for (let i = 1; ; i++)
        try {
          return await einmal(url, art, o);
        } catch (e) {
          if (i >= n || e.art === 'abbruch' || e.art === 'inhalt' || (e.art === 'status' && !NOCHMAL.includes(e.status))) throw e; // prettier-ignore
          await pause(e.status === 429 ? 2500 * i : 400 * i);
        }
    }
    function hole(url, art = 'json', o = {}) {
      const k = art + ' ' + url + (o.koerper !== undefined ? ' ' + o.koerper : '');
      if (!da.has(k)) {
        const p = mehrmals(url, art, o);
        da.set(k, p);
        p.catch(() => da.delete(k)); // (a failure is not kept: the next one may ask again)
      }
      return da.get(k);
    }
    return { hole, pause, zahl };
  }
  return { mach, Fehler, host };
})();
