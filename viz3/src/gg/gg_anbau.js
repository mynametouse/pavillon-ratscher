// ===================== garten-anbau (V20x): a lean-to in the workplace's properties (GGANBAU) =====================
// A canopy or veranda of the catalogue (gbau/gb_katalog.js, `anbau`) chosen in the workplace says where it leans and how it was fitted:
// the house, the roof's height at the wall, the headroom under the front plate, whether it sits under the eaves or on the roof
// (gbau/gb_bau.js anbau, gbau/gb_anbau.js). The veranda's railings are switched here. V20y: the rooms built on to a house too.
// garten-oeffnung: a room at a planned house has „Durchgang zum Haus“ – none, open, with a door (gbau/gb_oeffnung.js durchgang).
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GPLAN } from '../gplan/gplan.js';
export const GGANBAU = (() => {
  const de = (v, n = 1) => (+v).toFixed(n).replace('.', ',');
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let GGr = null;
  const S = { voll: 0 }; // garten-oeffnung: the room whose last wish for a passage found no place in the wall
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
    // garten-oeffnung: the passage of a room into its house – one opening through both walls (a planned house; a building of today
    // cannot be opened in the model)
    const O = window.GBOEFF,
      D = a.art === 'raum' && a.an && O && O.durchLage ? O.durchLage(it.id) : null;
    if (D && D.kann)
      h += `<div class="gb-row"><label>Durchgang</label><div class="gb-chips">${[
        ['', 'keiner', 'Die Wand zwischen Raum und Haus bleibt geschlossen'],
        ['offen', 'offen', 'Eine Öffnung durch beide Wände, mit Futter und Sturz'],
        ['tuer', 'mit Tür', 'Dieselbe Öffnung mit einer Tür in der Hauswand, die in den Raum aufgeht'],
      ]
        .map(
          ([v, n, ti]) =>
            `<button type="button" data-anbau="durch" data-v="${v}" aria-pressed="${D.jetzt === v ? 'true' : 'false'}" title="${esc(ti)}">${n}</button>`
        )
        .join(
          ''
        )}</div></div>${S.voll === it.id ? '<p class="gb-hint">An dieser Wand ist für einen Durchgang kein Platz mehr.</p>' : ''}`;
    // echt-bauen umbau: a building of today whose walls are data (gg/gg_huelle.js)
    else if (D && D.grund === 'heute' && window.GGHUELLE && window.GGHUELLE.durchHtml(it.id))
      h += window.GGHUELLE.durchHtml(it.id);
    else if (D && D.grund === 'heute')
      h += `<p class="gb-hint">Kein Durchgang ins Haus: die Wand ${name ? 'von ' + esc(name) : 'eines Gebäudes von heute'} lässt sich im Modell noch nicht öffnen. Der Raum hat seine eigene Tür.</p>`;
    else if (D && D.grund === 'fest')
      h += '<p class="gb-hint">Kein Durchgang: dieses Haus behält seine Wände geschlossen.</p>';
    if (a.art === 'veranda')
      h += `<div class="gg-akt"><button type="button" class="gg-btn sm${B.o.gelaender ? ' on' : ''}" data-anbau="gelaender" aria-pressed="${B.o.gelaender ? 'true' : 'false'}" title="Geländer zwischen den Pfosten, der Zugang in der Mitte bleibt offen">Geländer</button></div>`;
    return h;
  }
  function klick(t, s) {
    const b = t.closest('[data-anbau]'),
      it = ding(s);
    if (!b || !it) return;
    if (b.dataset.anbau.startsWith('haus'))
      window.GGHUELLE.durchKlick(it.id, b.dataset); // echt-bauen umbau
    else if (b.dataset.anbau === 'gelaender') GBAU.setze(it.id, { gelaender: !GBAU.built(it).o.gelaender });
    // garten-oeffnung
    else if (b.dataset.anbau === 'durch' && window.GBOEFF) {
      const war = window.GBOEFF.durchLage(it.id),
        ok = window.GBOEFF.durchgang(it.id, b.dataset.v || null);
      S.voll = !ok && !!b.dataset.v && !!war && war.jetzt !== b.dataset.v ? it.id : 0;
      if (!ok && GGr) GGr.neu();
    }
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    GGr = GG;
    GG.eigenschaften.teil({ id: 'anbau', order: 12, fuer: istAnbau, html, klick });
  });
  return { wirt };
})();
window.GGANBAU = GGANBAU;
