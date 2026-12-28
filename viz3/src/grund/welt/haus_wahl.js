// ===================== planer: how the own house looks, chosen by a click (HAUSWAHL) =====================
// The official data know outline, heights and roof of a house; its colours, windows and doors are guessed (bau/bau_look.js). A click on a building of the property opens its properties
// (gg/gg_eigenschaften.js); this is their section „So sieht es aus“: wall, roof, windows, shutters, doors – the usual colours and any other. What is chosen stands there at once, stays
// with the garden (haus_look.js) and is one step of „Rückgängig“.
//   HAUSWAHL.setze(id, part, value) → true if something changed (parts and values: AUSSEHEN.wahl; value null: as guessed)      .zurueck(id)   all of it as guessed
//   HAUSWAHL.sieh(id, 'tuer' | 'terrasse' | 'tor')   the house from the side of that door (kinds as in HAEUSER.dinge userData.tueren) → false without one
import { BUILD } from '../../core/geo.js';
import { KERN } from '../../core/kern.js';
import { AUSSEHEN } from '../bau/bau_aussehen.js';
import { BAULOOK } from '../bau/bau_look.js';
import { T } from '../grund_text.js';
import { HAEUSER } from './haeuser.js';
import { HAUSLOOK } from './haus_look.js';
import { HAUSREIN } from './haus_rein.js';
export const HAUSWAHL = (() => {
  const P = window.GRUNDSTUECK,
    land = BAULOOK.land(P.ort),
    haus = id => P.bestand.find(d => d.id === id && d.typ === 'haus'),
    jetzt = id => HAUSLOOK.von(haus(id)).aussehen || null,
    gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b),
    esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let GGr = null,
    vorher = null, // a colour is being looked for in the browser's own window: { id, a: the look before }
    bald = 0;

  function leg(id, a) {
    HAUSLOOK.setze(id, a);
    HAEUSER.anders(id);
    if (GGr && GGr.neu) GGr.neu();
  }
  function schritt(id, alt, neu) {
    if (gleich(alt, neu)) return false;
    leg(id, neu);
    if (GGr && GGr.verlauf)
      GGr.verlauf.schritt({ name: T('Aussehen des Hauses'), zurueck: () => leg(id, alt), vor: () => leg(id, neu) });
    return true;
  }
  const setze = (id, teil, wert) => !!haus(id) && schritt(id, jetzt(id), AUSSEHEN.mit(jetzt(id), teil, wert)),
    zurueck = id => !!haus(id) && schritt(id, jetzt(id), null);

  // ---------------- to see it: from the side of a door, low enough for the wall ----------------
  function sieh(id, art) {
    const G = HAEUSER.dinge.get(id),
      t = G && (G.userData.tueren || []).find(q => q.art === art);
    if (!t || !window.GGANSICHT) return false;
    const r = HAUSREIN.umfasst(haus(id).grundriss),
      B = BUILD[id],
      ort = (x, y) => (B && B.tf ? B.tf(x, y) : [x, y]),
      [x, y] = ort(...r.c),
      w = (t.az * Math.PI) / 180,
      a = ort(t.x, t.y),
      b = ort(t.x + Math.sin(w), t.y + Math.cos(w)),
      az = ((Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI + 360) % 360,
      weit = Math.hypot(r.hx, r.hy);
    return window.GGANSICHT.geh('vogel', {
      fokus: { x, y, fest: { tgt: [x, y, KERN.ground(x, y) + 2.4], r: Math.min(40, 9 + 2 * weit), az, el: 13 } },
    });
  }

  // ---------------- the section ----------------
  const knopf = (id, r, w) =>
    `<button type="button" data-hw="${r.id}" data-v="${esc(JSON.stringify(w.wert))}" aria-pressed="${!!w.an}"${w.hex ? ` class="sw" style="--c:${w.hex}"` : ''} title="${esc(w.name)}"${w.hex ? ` aria-label="${esc(`${r.name}: ${w.name}`)}"` : ''}>${w.hex ? '' : esc(w.name)}</button>`;
  function html(s) {
    const d = HAUSLOOK.von(haus(s.id)),
      G = HAEUSER.dinge.get(s.id);
    if (!GGr || !G) return '';
    stil();
    const tueren = G.userData.tueren || [],
      L = BAULOOK.von(d, { land }),
      R = AUSSEHEN.wahl(d, L, { tor: tueren.some(t => t.art === 'tor') });
    if (!R.length) return '';
    const seite = (art, text) =>
        tueren.some(t => t.art === art)
          ? `<button type="button" class="gg-btn sm" data-hw-sieh="${art}">${GGr.ic('eye', 14)}${esc(text)}</button>`
          : '',
      seiten = seite('tuer', T('Vorderseite')) + seite('terrasse', T('Gartenseite')) + seite('tor', T('Seite mit dem Tor')); // prettier-ignore
    let h = `<h4>${esc(T('So sieht es aus'))}</h4><p class="gg-fein">${esc(T('Farben, Fenster und Türen sind geschätzt, bis du sie hier einstellst. Das gilt dann in allen Entwürfen.'))}</p>`; // prettier-ignore
    if (seiten) h += `<div class="gg-akt">${seiten}</div>`;
    for (const r of R)
      h +=
        `<div class="gb-row gp-hw"><label>${esc(r.name)}</label><div class="gb-chips">${r.wahl.map(w => knopf(s.id, r, w)).join('')}` +
        (r.farbe
          ? `<label class="gp-hw-frei" title="${esc(T('Jede andere Farbe'))}"><input type="color" data-hw-frei="${r.id}" value="${(r.wahl.find(w => w.an && w.hex) || r.wahl.find(w => w.hex)).hex}" aria-label="${esc(`${r.name}: ${T('jede andere Farbe')}`)}"></label>`
          : '') +
        '</div></div>';
    if (jetzt(s.id)) h += `<div class="gg-akt"><button type="button" class="gg-btn sm" data-hw-alt>${GGr.ic('undo', 14)}${esc(T('Alles wie geschätzt'))}</button></div>`; // prettier-ignore
    return h;
  }
  function klick(t, s) {
    const b = t.closest('[data-hw],[data-hw-alt],[data-hw-sieh]');
    if (!b || !s || !haus(s.id)) return;
    if (b.dataset.hwSieh) return void sieh(s.id, b.dataset.hwSieh);
    if (b.hasAttribute('data-hw-alt')) return void zurueck(s.id);
    setze(s.id, b.dataset.hw, JSON.parse(b.dataset.v));
  }
  // any other colour, in the browser's own window: the house shows it while one looks for it, and it is one step when it is found
  function live(t, s) {
    if (!t.dataset.hwFrei || !haus(s.id)) return;
    if (!vorher || vorher.id !== s.id) vorher = { id: s.id, a: jetzt(s.id) };
    const teil = t.dataset.hwFrei,
      wert = t.value;
    if (bald) return;
    bald = requestAnimationFrame(() => {
      bald = 0;
      HAUSLOOK.setze(s.id, AUSSEHEN.mit(jetzt(s.id), teil, t.isConnected ? t.value : wert));
      HAEUSER.anders(s.id);
    });
  }
  function eingabe(t, s) {
    if (!t.dataset.hwFrei || !haus(s.id)) return;
    if (bald) cancelAnimationFrame(bald);
    bald = 0;
    const alt = vorher && vorher.id === s.id ? vorher.a : jetzt(s.id);
    vorher = null;
    schritt(s.id, alt, AUSSEHEN.mit(jetzt(s.id), t.dataset.hwFrei, t.value));
  }
  function stil() {
    if (document.getElementById('gp-hw-stil')) return;
    const s = document.createElement('style');
    s.id = 'gp-hw-stil';
    s.textContent = `#ggeig .gb-row.gp-hw{flex-wrap:wrap;gap:5px 8px;margin-bottom:10px}
#ggeig .gb-row.gp-hw>label{flex:1 1 100%}
#ggeig .gb-row.gp-hw>.gb-chips{flex:1 1 100%}
#ggeig .gp-hw-frei{position:relative;width:32px;height:32px;border-radius:50%;border:2px solid var(--paper);box-shadow:0 0 0 1px var(--line);background:conic-gradient(#c94f3d,#e0b04a,#7fa35a,#4f8fa8,#7a5a9a,#c94f3d);cursor:pointer}
#ggeig .gp-hw-frei:focus-within{box-shadow:0 0 0 2.5px var(--larch)}
#ggeig .gp-hw-frei input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}`;
    document.head.append(s);
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    GGr = GG;
    GG.eigenschaften.teil({ id: 'haus-aussehen', order: 10.5, fuer: s => s.art === 'heute' && !!haus(s.id), html, klick, live, eingabe }); // prettier-ignore
  });
  return { setze, zurueck, sieh };
})();
window.HAUSWAHL = HAUSWAHL;
