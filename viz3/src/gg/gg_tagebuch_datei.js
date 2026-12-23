// ===================== natur-tagebuch: the diary as one file and back – pure, no browser needed beyond Blob (GGTBDATEI) =====================
// One file holds everything: a ZIP that any computer opens – the photos as pictures in the folder „bilder“, the texts readable in
// „Bautagebuch.txt“, and „tagebuch.json“, from which the garden loads it all again. So nothing depends on this program or this browser.
// The pictures are put in as they are (they are packed already), the file is a Blob of Blobs: hundreds of photos never lie in memory at once.
//   GGTBDATEI.packe({ eintraege, standpunkte, plan, ts }, id => Promise<Blob>) → Promise<{ blob, name, bilder, fehlen: [ids] }>
//   GGTBDATEI.lies(blob)  → Promise<{ ok, grund, eintraege, standpunkte, bild: id => Promise<Blob | null> }>
//   GGTBDATEI.zip([{ name, blob }], date) / .auspacken(blob) → the two halves of the format
import { GGTBREIN } from './gg_tagebuch_rein.js';
export const GGTBDATEI = (() => {
  const ART = 'pavillon-ratscher-tagebuch';
  const TAB = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(B, c = 0) {
    c = ~c >>> 0;
    for (let i = 0; i < B.length; i++) c = TAB[(c ^ B[i]) & 255] ^ (c >>> 8);
    return ~c >>> 0;
  }
  const bytes = async b => new Uint8Array(await b.arrayBuffer());
  const utf8 = t => new TextEncoder().encode(t);
  const dosZeit = d => [
    (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
    ((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
  ];
  // the files stored one after the other, their list at the end
  async function zip(L, datum = new Date()) {
    const teile = [],
      liste = [],
      [hm, tag] = dosZeit(datum);
    let ort = 0;
    for (const f of L) {
      const name = utf8(f.name),
        n = f.blob.size,
        crc = crc32(await bytes(f.blob)),
        kopf = new DataView(new ArrayBuffer(30));
      kopf.setUint32(0, 0x04034b50, true);
      kopf.setUint16(4, 20, true);
      kopf.setUint16(6, 0x0800, true); // names in UTF-8
      kopf.setUint16(8, 0, true); // stored
      kopf.setUint16(10, hm, true);
      kopf.setUint16(12, tag, true);
      kopf.setUint32(14, crc, true);
      kopf.setUint32(18, n, true);
      kopf.setUint32(22, n, true);
      kopf.setUint16(26, name.length, true);
      teile.push(kopf.buffer, name, f.blob);
      const z = new DataView(new ArrayBuffer(46));
      z.setUint32(0, 0x02014b50, true);
      z.setUint16(4, 20, true);
      z.setUint16(6, 20, true);
      z.setUint16(8, 0x0800, true);
      z.setUint16(12, hm, true);
      z.setUint16(14, tag, true);
      z.setUint32(16, crc, true);
      z.setUint32(20, n, true);
      z.setUint32(24, n, true);
      z.setUint16(28, name.length, true);
      z.setUint32(42, ort, true);
      liste.push(z.buffer, name);
      ort += 30 + name.length + n;
    }
    if (ort > 4e9 || L.length > 65000) throw new Error('zu groß für eine Datei');
    const lang = liste.reduce((s, b) => s + (b.byteLength || 0), 0),
      e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true);
    e.setUint16(8, L.length, true);
    e.setUint16(10, L.length, true);
    e.setUint32(12, lang, true);
    e.setUint32(16, ort, true);
    return new Blob([...teile, ...liste, e.buffer], { type: 'application/zip' });
  }
  // name → () => Promise<Blob>; null when it is no such file. (Packed anew by another program – „deflate“ – it is read as well.)
  async function auspacken(blob) {
    const n = blob.size;
    if (n < 22) return null;
    const schwanz = await bytes(blob.slice(Math.max(0, n - 66000))),
      S = new DataView(schwanz.buffer);
    let i = schwanz.length - 22;
    while (i >= 0 && S.getUint32(i, true) !== 0x06054b50) i--;
    if (i < 0) return null;
    const anz = S.getUint16(i + 10, true),
      lang = S.getUint32(i + 12, true),
      ort = S.getUint32(i + 16, true);
    if (ort + lang > n) return null;
    const Z = await bytes(blob.slice(ort, ort + lang)),
      D = new DataView(Z.buffer),
      M = new Map();
    let o = 0;
    for (let k = 0; k < anz && o + 46 <= Z.length; k++) {
      if (D.getUint32(o, true) !== 0x02014b50) return null;
      const art = D.getUint16(o + 10, true),
        crc = D.getUint32(o + 16, true),
        gross = D.getUint32(o + 20, true),
        nl = D.getUint16(o + 28, true),
        weg = nl + D.getUint16(o + 30, true) + D.getUint16(o + 32, true),
        wo = D.getUint32(o + 42, true),
        name = new TextDecoder().decode(Z.subarray(o + 46, o + 46 + nl));
      o += 46 + weg;
      if (name.endsWith('/')) continue;
      M.set(name, async () => {
        const K = new DataView(await blob.slice(wo, wo + 30).arrayBuffer());
        if (K.byteLength < 30 || K.getUint32(0, true) !== 0x04034b50) throw new Error('beschädigt');
        const a = wo + 30 + K.getUint16(26, true) + K.getUint16(28, true);
        let b = blob.slice(a, a + gross);
        if (art === 8) b = await new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
        else if (art !== 0) throw new Error('unbekannt gepackt');
        if (crc32(await bytes(b)) !== crc) throw new Error('beschädigt');
        return b;
      });
    }
    return M;
  }

  // ---------------- the diary ----------------
  const sauber = (t, n = 48) =>
    String(t || '')
      .replace(/[äöüÄÖÜß]/g, c => ({ ä: 'ae', ö: 'oe', ü: 'ue', Ä: 'Ae', Ö: 'Oe', Ü: 'Ue', ß: 'ss' })[c])
      .normalize('NFKD')
      .replace(/[^A-Za-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, n)
      .replace(/-+$/, '');
  const bildName = (e, f, i) =>
    `bilder/${[e.tag, sauber(e.titel) || 'Foto', i ? i + 1 : ''].filter(Boolean).join('_')}_${f.id}.jpg`;
  async function packe(T, hole) {
    const ts = T.ts || Date.now(),
      E = GGTBREIN.ordne(T.eintraege),
      benutzt = new Set(E.flatMap(e => e.fotos.map(f => f.sp)).filter(Boolean)),
      S = T.standpunkte.filter(s => !s.weg && benutzt.has(s.id)),
      L = [],
      fehlen = [],
      raus = [];
    for (const e of E) {
      const o = JSON.parse(JSON.stringify(e));
      for (let i = 0; i < o.fotos.length; i++) {
        const b = await hole(o.fotos[i].id);
        if (!b) {
          fehlen.push(o.fotos[i].id);
          continue;
        }
        o.fotos[i].datei = bildName(o, o.fotos[i], i);
        L.push({ name: o.fotos[i].datei, blob: b });
      }
      raus.push(o);
    }
    const J = { art: ART, v: 1, ts, eintraege: raus, standpunkte: S };
    const liesmich =
      'Dein Bautagebuch aus dem Garten-Modell.\n\nbilder/           die Fotos\nBautagebuch.txt   alle Einträge zum Lesen\ntagebuch.json     damit lädst du es wieder: im Garten „Tagebuch“ öffnen, dann „Laden“\n';
    const blob = await zip(
      [
        { name: 'tagebuch.json', blob: new Blob([JSON.stringify(J, null, 1)]) },
        { name: 'Bautagebuch.txt', blob: new Blob(['\ufeff' + GGTBREIN.alsText(E, T.plan)]) },
        { name: 'Lies mich.txt', blob: new Blob(['\ufeff' + liesmich]) },
        ...L,
      ],
      new Date(ts)
    );
    return {
      blob,
      name: `Bautagebuch-${GGTBREIN.tagVon(new Date(ts))}.zip`,
      bilder: L.length,
      eintraege: raus.length,
      fehlen,
    };
  }
  async function lies(blob) {
    const nein = grund => ({ ok: false, grund, eintraege: [], standpunkte: [], bild: async () => null });
    let M = null,
      J = null;
    try {
      M = await auspacken(blob);
      // (packed again by hand the files may lie in a folder)
      const k = M && [...M.keys()].find(n => /(^|\/)tagebuch\.json$/.test(n));
      if (!k) return nein('Das ist keine Tagebuch-Datei.');
      J = JSON.parse(await (await M.get(k)()).text());
    } catch (e) {
      return nein('Die Datei ist beschädigt und lässt sich nicht lesen.');
    }
    if (!J || J.art !== ART || !Array.isArray(J.eintraege)) return nein('Das ist keine Tagebuch-Datei.');
    if (!(J.v >= 1 && J.v < 2))
      return nein('Diese Datei stammt aus einer neueren Fassung – bitte die Seite neu laden.');
    const wo = new Map(),
      eintraege = J.eintraege
        .slice(0, 20000)
        .map(e => {
          for (const f of (e && Array.isArray(e.fotos) && e.fotos) || [])
            if (f && typeof f.datei === 'string') wo.set(f.id, f.datei.split('/').pop());
          return GGTBREIN.eintrag(e);
        })
        .filter(Boolean),
      standpunkte = (Array.isArray(J.standpunkte) ? J.standpunkte : []).map(GGTBREIN.standpunkt).filter(Boolean),
      namen = new Map([...M.keys()].map(n => [n.split('/').pop(), n]));
    return {
      ok: true,
      grund: '',
      ts: J.ts,
      eintraege,
      standpunkte,
      async bild(id) {
        const n = namen.get(wo.get(id));
        if (!n) return null;
        try {
          return new Blob([await M.get(n)()], { type: 'image/jpeg' });
        } catch (e) {
          return null;
        }
      },
    };
  }
  return { ART, crc32, zip, auspacken, packe, lies, sauber, bildName };
})();
if (typeof window !== 'undefined') window.GGTBDATEI = GGTBDATEI;
