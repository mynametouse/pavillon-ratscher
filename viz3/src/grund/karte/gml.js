// ===================== planer: reading GML without a parser of its own (GML, pure) =====================
// Some states hand out their areas (parcels, development plans) in no other form. Names are compared without prefix and case, for they write them differently.
//   GML.dinge(text, 'hh_hh_festgestellt') → [{ felder: { name: value … }, flaechen }]     every thing of that name; an answer that is no collection throws with what the service says
//   GML.flaechen(piece) → [[outer ring, hole …] …], a ring as [[a, b] …] in the order they stand there, not closed twice       GML.feld(piece, 'name') → its text | ''       GML.klar('a &amp; b') → 'a & b'
export const GML = (() => {
  const ZEICHEN = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  const klar = s => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (g, k) => (k[0] === '#' ? String.fromCodePoint(/^#x/i.test(k) ? parseInt(k.slice(2), 16) : +k.slice(1)) : (ZEICHEN[k] ?? g))).trim(); // prettier-ignore
  const feld = (s, n) => klar((s.match(new RegExp(`<(?:[\\w.-]+:)?${n}(?:\\s[^>]*)?>([^<]*)<`, 'i')) || [, ''])[1]);
  // every posList of a ring one after the other (a ring may be made of several pieces, arcs come as their three points)
  function punkte(s) {
    const R = [];
    for (const m of s.matchAll(/<(?:\w+:)?(?:posList|pos)\b([^>]*)>([^<]*)</gi)) {
      const n = /srsDimension="3"/.test(m[1]) ? 3 : 2,
        Z = m[2].trim().split(/\s+/).map(Number);
      for (let i = 0; i + 1 < Z.length; i += n) {
        const a = R[R.length - 1];
        if (!(a && Math.abs(a[0] - Z[i]) < 1e-4 && Math.abs(a[1] - Z[i + 1]) < 1e-4)) R.push([Z[i], Z[i + 1]]);
      }
    }
    return R.every(p => Number.isFinite(p[0]) && Number.isFinite(p[1])) ? R : [];
  }
  function flaechen(s) {
    const L = [];
    for (const g of s.matchAll(/<((?:\w+:)?(?:PolygonPatch|Polygon))\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
      const ringe = art => [...g[2].matchAll(new RegExp(`<((?:\\w+:)?${art})\\b[^>]*>([\\s\\S]*?)</\\1>`, 'gi'))].map(r => punkte(r[2])), // prettier-ignore
        aussen = ringe('exterior')[0];
      if (aussen && aussen.length >= 3) L.push([aussen, ...ringe('interior').filter(r => r.length >= 3)]);
    }
    return L;
  }
  function sammlung(text, was) {
    if (/<(?:\w+:)?(?:ExceptionReport|ServiceExceptionReport)\b/i.test(text.slice(0, 3000)))
      throw new Error(klar((text.match(/<(?:\w+:)?(?:ExceptionText|ServiceException)\b[^>]*>([^<]*)/i) || [, 'Fehler'])[1]).slice(0, 200)); // prettier-ignore
    if (!/<(?:\w+:)?FeatureCollection\b/i.test(text.slice(0, 3000))) throw new Error(was);
  }
  function dinge(text, name) {
    sammlung(text, 'no collection in the answer');
    return [...text.matchAll(new RegExp(`<((?:[\\w.-]+:)?${name})(?:\\s[^>]*)?>([\\s\\S]*?)</\\1>`, 'gi'))].map(m => ({
      felder: Object.fromEntries([...m[2].matchAll(/<(?!gml:)(?:[\w.-]+:)?([\w.-]+)(?:\s[^>]*)?>([^<]*)<\//g)].map(f => [f[1], klar(f[2])])), // prettier-ignore
      flaechen: flaechen(m[2]),
    }));
  }
  return { dinge, flaechen, feld, klar, sammlung };
})();
