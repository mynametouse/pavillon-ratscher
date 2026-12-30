// ===================== natur-sinn: the shrubs of today and what is planned on their ground (GBSTRAUCHREIN, pure) =====================
// Falko, 23.12.2026: „prüfe auch, was physisch Sinn macht“. A shed at the fence, a seat by the brook: the hazel that stands there today would grow through its
// wall. In a real garden one digs it out first – in winter, the law keeps the birds' summer (Bundesnaturschutzgesetz § 39 (5) 2).
//   GBSTRAUCHREIN.art(typ, T, o)      what a planned thing asks of the ground: 'bau' its walls keep the crown off · 'flaeche' one walks, sits, swims there ·
//                                     'beet' it is dug over · 'linie' a hedge, a fence · null it may stand among shrubs (T: its type in the catalogue)
//   GBSTRAUCHREIN.weicht(art, P, s)   must the shrub s { x, y, r } go for a thing with the outline P?
//   GBSTRAUCHREIN.hinweis(L, name)    { text, grund } for the shrubs L [{ kind }] that go for it
//   GBSTRAUCHREIN.alle(L)             … and one sentence for all that go, whatever they go for (V65)
export const GBSTRAUCHREIN = (() => {
  // what the garden's kinds of shrub are (garden/baum_arten.js): one, several
  const NAME = {
    bushA: ['Hasel', 'Haselsträucher'],
    bushB: ['Holunder', 'Holunder'],
    bushC: ['Weißdorn', 'Weißdorne'],
    bushD: ['Hundsrose', 'Hundsrosen'],
  };
  const ZAHL = [
    'kein',
    'ein',
    'zwei',
    'drei',
    'vier',
    'fünf',
    'sechs',
    'sieben',
    'acht',
    'neun',
    'zehn',
    'elf',
    'zwölf',
  ];
  const segD = (p, a, b) => {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      l = ux * ux + uy * uy,
      t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / l)) : 0;
    return Math.hypot(a[0] + ux * t - p[0], a[1] + uy * t - p[1]);
  };
  // metres from a point to an outline, inside negative
  function abstand(p, P) {
    let c = false,
      d = 1e9;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const a = P[i],
        b = P[j];
      if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
      d = Math.min(d, segD(p, a, b));
    }
    return c ? -d : d;
  }
  function art(typ, T, o = {}) {
    if (!typ || /^(wiese|leitung|vs-leitung|insektenhotel|vogel|nist|steinhaufen|laubhaufen|totholz|igel)/.test(typ))
      return null;
    if (/^(weg|kies|platten|mulchweg|trittsteine)/.test(typ)) return o.belag === 'gras' ? null : 'flaeche';
    if (/^(platz|rasen|teich|huegel|bachlauf|sitzplatz|holzdeck)/.test(typ)) return 'flaeche';
    if (/^(beet|stauden|gemuese)/.test(typ)) return 'beet';
    if (/hecke|zaun|mauer|tor$/.test(typ) || (T && T.gruppe === 'Hecken und Zäune')) return 'linie';
    if (T && (T.kind === 'haus' || T.kind === 'offen')) return 'bau';
    return 'klein';
  }
  function weicht(a, P, s) {
    if (!a || !P || P.length < 3) return false;
    const d = abstand([s.x, s.y], P);
    // (a crown leans on a wall by a third of its breadth, and one cuts it back; nobody sits or walks in one)
    if (a === 'bau') return d < s.r * 0.7;
    if (a === 'klein') return d < s.r * 0.45;
    if (a === 'flaeche') return d < Math.min(0.5, s.r * 0.3);
    if (a === 'beet') return d < -0.2;
    return d < 0.3; // a line
  }
  function arten(L) {
    const Z = new Map();
    for (const s of L) Z.set(s.kind, (Z.get(s.kind) || 0) + 1);
    return [...Z].map(([k, m]) => (NAME[k] || ['Strauch', 'Sträucher'])[m > 1 ? 1 : 0]).join(', ');
  }
  const zahl = n => ZAHL[n] || String(n);
  function alle(L) {
    const n = L.length;
    return n === 1
      ? `Ein Strauch von heute weicht (${arten(L)}).`
      : `${zahl(n).charAt(0).toUpperCase() + zahl(n).slice(1)} Sträucher von heute weichen (${arten(L)}).`;
  }
  function hinweis(L, name) {
    const n = L.length;
    return {
      text: `Für „${name}“ ${n === 1 ? 'weicht ein Strauch' : `weichen ${zahl(n)} Sträucher`} von heute (${arten(L)}).`,
      grund:
        'Roden darf man nur von Oktober bis Ende Februar, danach brüten Vögel darin (Bundesnaturschutzgesetz § 39). Kleine Sträucher lassen sich in dieser Zeit mit einem großen Ballen umsetzen.',
    };
  }
  return { NAME, art, weicht, hinweis, alle, abstand };
})();
if (typeof window !== 'undefined') window.GBSTRAUCHREIN = GBSTRAUCHREIN;
