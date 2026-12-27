// ===================== planer: what the planner says (T, pure) =====================
// German first, English prepared: the German sentence itself is the key, a second language is a list of sentences (T.woerter), so nobody has to invent names for texts.
//   T('Fläche {f} m²', { f: 1234.5 }) → „Fläche 1.234,5 m²“   numbers are written as the language does     T.sprache = 'de' | 'en'     T.offen: sentences without a translation
export const T = (() => {
  const W = {},
    offen = new Set();
  const t = (satz, werte) => {
    let s = satz;
    if (t.sprache !== 'de') {
      const w = (W[t.sprache] || {})[satz];
      if (w) s = w;
      else offen.add(satz);
    }
    if (!werte) return s;
    return s.replace(/\{(\w+)\}/g, (ganz, k) => {
      const v = werte[k];
      return v === undefined
        ? ganz
        : typeof v === 'number'
          ? v.toLocaleString(t.sprache === 'de' ? 'de-DE' : 'en-GB', { maximumFractionDigits: 2 })
          : String(v);
    });
  };
  t.sprache = 'de';
  t.offen = offen;
  t.woerter = (sprache, liste) => Object.assign((W[sprache] = W[sprache] || {}), liste);
  return t;
})();
