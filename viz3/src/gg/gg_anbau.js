// ===================== garten-anbau (V20x): a lean-to in the workplace's properties (GGANBAU) =====================
// A canopy or veranda of the catalogue (gbau/gb_katalog.js, `anbau`) chosen in the workplace says where it leans and how it was fitted:
// the house, the roof's height at the wall, the headroom under the front plate, whether it sits under the eaves or on the roof
// (gbau/gb_bau.js anbau, gbau/gb_anbau.js). The veranda's railings are switched here. V20y: the rooms built on to a house too.
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GPLAN } from '../gplan/gplan.js';
export const GGANBAU = (() => {
  const de = (v, n = 1) => (+v).toFixed(n).replace('.', ',');
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let GGr = null;
  const ding = s => (s && s.art === 'bau' ? GBAU.state.items.find(q => q.id === s.id) || null : null);
  const istAnbau = s => {
    const it = ding(s),
      T = it && GBKAT.typ(it.typ);
    return !!(T && T.anbau);
  };
  // what the house it leans on is called
  function wirt(an) {
    if (!an) return '';
    if (an.startsWith('p:')) {
      const it = GBAU.state.items.find(q => 'p:' + q.id === an);
      return it ? GBAU.built(it).facts.name : '';
    }
    const S = GPLAN.site ? GPLAN.site() : null,
      b = ((S && S.buildings) || []).find(q => q.key === an);
    return b ? b.name : '';
  }
  function html(s) {
    const it = ding(s),
      B = it && GBAU.built(it),
      a = B && B.facts.anbau;
    if (!a || !GGr) return '';
    const { ic } = GGr,
      name = wirt(a.an);
    let t;
    // (V20y) a room built on to a house
    if (a.art === 'raum')
      t = !a.an
        ? 'Steht frei. An eine Hauswand gezogen, stellt er sich mit der Rückwand an das Haus (Alt beim Ziehen: frei lassen).'
        : a.ueber
          ? `Steht ${name ? 'an ' + name : 'an der Wand'} und ist höher als ${a.kehle ? 'die Traufe' : 'der Dachrand'} dort: der Dachüberstand wird zurückgeschnitten${a.kehle ? ', eine Kehlrinne führt das Wasser zur Seite' : ''}. Wandhöhe vorn ${de(a.licht, 2)} m, Dach an der Wand ${de(a.wand, 2)} m, Neigung ${de(a.neig, 0)}°.`
          : `Steht ${name ? 'an ' + name : 'an der Wand'}, das Dach endet unter der Traufe: an der Wand ${de(a.wand, 2)} m hoch, Wandhöhe vorn ${de(a.licht, 2)} m, Neigung ${de(a.neig, 0)}°.${a.flacher || a.tiefer ? ' An die Traufe angepasst.' : ''}`;
    else if (!a.an)
      t =
        'Steht frei. An eine Hauswand gezogen, lehnt es sich an: ein Balken an der Wand trägt dann die hohe Seite (Alt beim Ziehen: frei lassen).';
    else if (a.auf)
      t = `Sitzt auf dem Dach ${name ? 'von ' + name : 'des Hauses'} – unter der niedrigen Traufe könnte niemand stehen. Durchgangshöhe ${de(a.licht, 2)} m, Neigung ${de(a.neig, 0)}°.`;
    else
      t = `Lehnt ${name ? 'an ' + name : 'an der Wand'}: Dach an der Wand ${de(a.wand, 2)} m hoch, Durchgangshöhe ${de(a.licht, 2)} m, Neigung ${de(a.neig, 0)}°.${a.flacher || a.tiefer ? ' An die Traufe angepasst.' : ''}`;
    let h = `<h4>Anbau</h4><p class="gg-note">${ic('haus', 14)}<span>${esc(t)}</span></p>`;
    if (a.art === 'veranda')
      h += `<div class="gg-akt"><button type="button" class="gg-btn sm${B.o.gelaender ? ' on' : ''}" data-anbau="gelaender" aria-pressed="${B.o.gelaender ? 'true' : 'false'}" title="Geländer zwischen den Pfosten, der Zugang in der Mitte bleibt offen">Geländer</button></div>`;
    return h;
  }
  function klick(t, s) {
    const b = t.closest('[data-anbau]'),
      it = ding(s);
    if (!b || !it) return;
    if (b.dataset.anbau === 'gelaender') GBAU.setze(it.id, { gelaender: !GBAU.built(it).o.gelaender });
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    GGr = GG;
    GG.eigenschaften.teil({ id: 'anbau', order: 12, fuer: istAnbau, html, klick });
  });
  return { wirt };
})();
window.GGANBAU = GGANBAU;
