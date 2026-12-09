// ===================== feat/garten-stile: the styles of a planned thing in the properties (GGSTILE) =====================
// Falko, 3.12.2026 („alle Vorschläge“): „Stile statt neun Reihen Schalter … ‚Mehr einstellen‘ öffnet den Rest.“ A section of the
// frame's properties (GG.eigenschaften.teil, order 12, through the queue GGQ – never an import of the frame): a grid of named styles,
// each with a small house in its colours; a click sets the style's options in one GBAU.setze, so one step of the one „Rückgängig“; the
// style the thing has is on; changed by hand, none is („eigener Stil“). The styles themselves are data (gbau/gb_stile.js, pure).
// Without the frame the same works through GGSTILE.anwenden(id, stil) / GGSTILE.erkenne(id).
// Nothing runs before the mode starts: the module only registers its section.
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBSTILE } from '../gbau/gb_stile.js';
import { GBAU } from '../gbau/gb_modus.js';

export const GGSTILE = (() => {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const item = id => (GBAU.state ? GBAU.state.items.find(q => q.id === id) : null) || null;
  const stile = it => (it ? GBSTILE.fuer(it.typ) : []);
  // a style on a planned thing: one GBAU.setze – one undo step; nothing (and no empty step) when it has the style already
  function anwenden(id, stil) {
    const it = item(id),
      S = GBSTILE.stil(stil);
    if (!it || !S || !stile(it).includes(S)) return false;
    const v = GBSTILE.anwenden(it, S),
      cur = GBKAT.opts(it.typ, it.o),
      ks = Object.keys(v);
    if (!ks.length || ks.every(k => v[k] === cur[k])) return false;
    return GBAU.setze(id, v);
  }
  const erkenne = id => {
    const it = item(id),
      S = it ? GBSTILE.erkenne(it) : null;
    return S ? S.id : null;
  };
  // what the section says the thing has: a style's name, the catalogue's own look, or a look of one's own
  function stand(it) {
    const S = GBSTILE.erkenne(it);
    return S
      ? { id: S.id, name: S.name, frei: false }
      : GBSTILE.katalog(it)
        ? { id: null, name: 'wie im Katalog', frei: true }
        : { id: null, name: 'eigener Stil', frei: true };
  }
  function html(id) {
    const it = item(id),
      L = stile(it);
    if (!L.length) return '';
    const st = stand(it);
    return (
      `<div class="gg-stile-kopf"><span class="gg-mono">Stil</span><span class="gg-stile-was${st.frei ? ' frei' : ''}">${esc(st.name)}</span></div>` +
      `<div class="gg-stile-grid" role="group" aria-label="Stil">` +
      L.map(
        S =>
          `<button type="button" class="gg-stile-chip${st.id === S.id ? ' on' : ''}" data-stil="${S.id}" aria-pressed="${st.id === S.id}" title="${esc(S.text)}">${GBSTILE.bild(GBSTILE.muster(it, S), 30, 23)}<span>${esc(S.name)}</span></button>`
      ).join('') +
      '</div>'
    );
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    GG.eigenschaften.teil({
      id: 'stile',
      order: 12,
      fuer: s => !!s && s.art === 'bau' && stile(item(s.id)).length > 0,
      html: s => html(s.id),
      klick(t, s) {
        const b = t && t.closest ? t.closest('[data-stil]') : null;
        if (!b || !s) return;
        anwenden(s.id, b.dataset.stil);
        GG.neu();
      },
    });
  });
  return { anwenden, erkenne, html, stand: id => (item(id) ? stand(item(id)) : null) };
})();
window.GGSTILE = GGSTILE;
