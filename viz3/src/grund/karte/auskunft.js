// ===================== planer, map: what does this map service have? (AUSKUNFT, pure) =====================
// A state gives its photo layer a new name, or its service knows no Web Mercator or no JPEG: then it answers, but not with a picture. Its own description (GetCapabilities) says what it has.
//   AUSKUNFT.lies(text) → { formate: ['image/jpeg' …] of its pictures, ebenen: [{ name, titel, crs: ['EPSG:3857' …] }] }
//   AUSKUNFT.weg({ ebene }, auskunft) → { ebene, crs, format } the way to ask it, or null when it has no photo or nothing speaks against the way it was asked
//   AUSKUNFT.worte(text) → what an answer says that is no picture, in 160 characters
export const AUSKUNFT = (() => {
  // the coordinate systems a tile of the map can be drawn from as it is (degrees, too: over a few kilometres they are Web Mercator, only stretched)
  const CRS = ['EPSG:3857', 'EPSG:900913', 'EPSG:102100', 'EPSG:4326', 'CRS:84'],
    FORMAT = ['image/jpeg', 'image/png'],
    klar = s => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim(); // prettier-ignore
  function lies(text) {
    const S = [],
      formate = [],
      ebenen = [];
    for (const [, zu, art, , selbst, t] of text
      .replace(/<!--[\s\S]*?-->/g, '')
      .matchAll(
        /<(\/?)(?:[\w.-]+:)?([\w.-]+)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>([^<]*(?:<!\[CDATA\[[\s\S]*?\]\]>)?)/g
      )) {
      // prettier-ignore
      if (zu) {
        const e = S.pop();
        if (e && e.ebene && e.ebene.name) ebenen.push(e.ebene);
        continue;
      }
      const oben = S[S.length - 1] || {},
        E = oben.ebene;
      if (oben.art === 'GetMap' && art === 'Format') formate.push(klar(t));
      if (E && art === 'Name') E.name = klar(t);
      if (E && art === 'Title') E.titel = klar(t);
      if (E && /^[CS]RS$/.test(art)) E.crs.push(...klar(t).split(/\s+/).filter(Boolean));
      if (!selbst) S.push({ art, ebene: art === 'Layer' ? { name: '', titel: '', crs: E ? [...E.crs] : [] } : null });
    }
    return { formate, ebenen };
  }
  // how much a layer sounds like the photo of today in true colours, 20 cm a pixel
  function klang({ name, titel }) {
    const s = `${name} ${titel}`.toLowerCase();
    if (!/dop|ortho|luftbild/.test(s) || /cir|infrarot|ndvi|pan|grau|gr[ae]y|metad|info|aktual|[üu]e?bersicht|kachel|blatt|hist|archiv|alt\b/.test(s)) return 0; // prettier-ignore
    return 1 + 2 * /dop_?20|20 ?cm/.test(s) + /rgb|farb|color/.test(s) - 2 * /dop_?(40|50|100)|(40|50|100) ?cm/.test(s);
  }
  function weg({ ebene }, { formate, ebenen }) {
    const da = ebene.split(',').every(n => ebenen.some(e => e.name === n)),
      gut = da
        ? ebenen.find(e => e.name === ebene.split(',')[0])
        : ebenen.reduce((a, e) => (klang(e) > (a ? klang(a) : 0) ? e : a), null);
    if (!gut) return null;
    const crs = CRS.find(c => gut.crs.includes(c)),
      format = FORMAT.find(f => formate.includes(f)),
      W = { ebene: da ? ebene : gut.name, crs, format };
    return crs && format && !(da && crs === CRS[0] && format === FORMAT[0]) ? W : null;
  }
  // (the words of an XML answer often stand in CDATA; without any words the answer as it is)
  const worte = t => t.replace(/<!\[CDATA\[|\]\]>/g, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160) || t.trim().slice(0, 160) || 'nichts'; // prettier-ignore
  return { lies, weg, worte };
})();
