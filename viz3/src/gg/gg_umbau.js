// ===================== garten-umbau (V20z): a building of today rebuilt, in the workplace's properties (GGUMBAU) =====================
// Falko, 10.12.2026, angeklickt: „Umbauen“. A building of today chosen in the workplace gets a section „Umbauen“: the façade in a new
// finish, the roof under a new covering – in this draft (GBAU.bestand('umbau', …): one step of „Rückgängig“; gbau/gb_umbau.js shows it
// on the model). Below the chips: the areas measured on the model, what the material costs roughly, and whether the roofing suits the
// roof's pitch and weight (gbau/gb_umbau_rein.js).
// garten-umbau2 (night of 15./16.12.2026): what the paint and the roofing take in short (litres, m²), the hours, and where the rest
// stands – the material list in „Plan & Listen“, year and state of the two jobs in „Projekte“.
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBBEST } from '../gbau/gb_bestand.js';
import { GBUMBAU } from '../gbau/gb_umbau.js';
import { GBUMBAUREIN } from '../gbau/gb_umbau_rein.js';
export const GGUMBAU = (() => {
  const de = (v, n = 0) => (+v).toFixed(n).replace('.', ',');
  const euro = v => Math.round(v).toLocaleString('de-DE') + '\u00a0€';
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let GGr = null;
  const fuer = s => !!s && s.art === 'bestand' && GBUMBAUREIN.KEYS.includes(s.id) && !GBBEST.weg(s.id);
  const jetzt = k => Object.assign({}, ((GBAU.state.best || {}).umbau || {})[k] || {});
  const DACH = () => GBUMBAUREIN.DACH.map(id => GBKAT.DECKUNG.find(e => e.id === id)).filter(Boolean);
  function html(s) {
    const k = s.id,
      F = GBUMBAU.fakten(k);
    if (!GGr || !F || (!F.kannFarbe && !F.kannDach)) return '';
    const { ic } = GGr,
      c = jetzt(k),
      chip = (was, id, name, an, hex) =>
        `<button type="button" data-umbau="${was}" data-v="${esc(id)}" aria-pressed="${an ? 'true' : 'false'}"${hex != null ? ` class="sw" style="--c:#${hex.toString(16).padStart(6, '0')}"` : ''} title="${esc(name)}">${hex != null ? '' : esc(name)}</button>`;
    const flaechen = [
      F.kannFarbe ? `Fassade ${de(F.fassade)} m²` : '',
      F.kannDach ? `Dach ${de(F.dachfl)} m², im Mittel ${de(F.neig)}°` : '',
    ]
      .filter(Boolean)
      .join(' · ');
    let h = `<h4>Umbauen</h4><p class="gg-note">${ic('haus', 14)}<span>${esc(flaechen)}. Neu streichen oder neu decken – in diesem Entwurf.</span></p>`;
    if (F.kannFarbe)
      h +=
        `<div class="gb-row"><label>Fassade</label><div class="gb-chips">${chip('farbe', '', 'wie heute', !c.farbe)}` +
        GBKAT.FARBEN.map(e => chip('farbe', e.id, e.name, c.farbe === e.id, e.hex)).join('') +
        '</div></div>';
    if (F.kannDach)
      h +=
        `<div class="gb-row"><label>Dach</label><div class="gb-chips">${chip('dach', '', 'wie heute', !c.dach)}` +
        DACH()
          .map(e => chip('dach', e.id, e.name, c.dach === e.id))
          .join('') +
        '</div></div>';
    // what it takes
    const K = GBUMBAUREIN.kosten(F, c),
      Z = [];
    if (c.farbe) {
      const f = GBKAT.FARBEN.find(e => e.id === c.farbe);
      Z.push(`Fassade in ${f ? f.name : c.farbe}: etwa ${euro(K.farbe)} für Farbe und Zubehör.`);
    }
    if (c.dach) {
      const d = GBKAT.DECKUNG.find(e => e.id === c.dach),
        // garten-umbau2: every face of the roof must suit the roofing (the bungalow's annex roofs are nearly flat)
        R = GBUMBAUREIN.dachRat(c.dach, F.neig, F.flaechen),
        acht = GBUMBAUREIN.achtung(c.dach, F);
      Z.push(`Dach mit ${d ? d.name : c.dach}: etwa ${euro(K.dach)} Material.`);
      if (acht) Z.push(acht);
      if (R && R.schwer)
        Z.push(`${d.name}: ${R.kg} kg je m² – vorher die Sparren von einem Zimmermann ansehen lassen.`);
    }
    if (Z.length) {
      // garten-umbau2: the main quantities and the hours; the whole list is in „Plan & Listen“, year and state in „Projekte“
      const farbe = GBUMBAUREIN.material(F, c, k).zeilen.find(z => z.teil === 'Fassade'),
        deck = c.dach ? GBKAT.DECKUNG.find(e => e.id === c.dach) : null,
        A = GBUMBAUREIN.arbeit(F, c),
        haupt = [
          farbe ? `${GBUMBAUREIN.menge(farbe)} Farbe für zwei Anstriche` : '',
          deck ? `${deck.name} für ${de(F.dachfl)} m² Dach` : '',
        ]
          .filter(Boolean)
          .join(' · ');
      h += `<p class="gg-fein">${esc(Z.join(' '))}${c.farbe && c.dach ? ` Zusammen etwa ${euro(K.summe)}.` : ''}</p>`;
      h += `<p class="gg-fein" data-umbau-mat>${esc(`Dafür etwa ${haupt}; Arbeit etwa ${A.farbe + A.dach} Std. Alles Material steht in „Plan & Listen“, Jahr und Stand in „Projekte“.`)}</p>`;
      h += `<div class="gg-akt"><button type="button" class="gg-btn sm" data-umbau="alt" title="Fassade und Dach wie heute">${ic('undo', 14)}Wie heute</button>${window.GGPROJEKTE ? `<button type="button" class="gg-btn sm" data-umbau="proj" title="Streichen und Decken mit Jahr und Stand – im Fenster „Projekte“">Projekte</button>` : ''}</div>`;
    }
    return h;
  }
  function klick(t, s) {
    const b = t.closest('[data-umbau]');
    if (!b || !s || !fuer(s)) return;
    const k = s.id,
      U = Object.assign({}, (GBAU.state.best || {}).umbau || {}),
      c = jetzt(k),
      a = b.dataset.umbau,
      v = b.dataset.v || '';
    // garten-umbau2: the window „Projekte“ (gg/gg_projekte.js loads later: through window)
    if (a === 'proj') return void (window.GGPROJEKTE && window.GGPROJEKTE.oeffne && window.GGPROJEKTE.oeffne());
    if (a === 'alt') delete U[k];
    else if (a === 'farbe' || a === 'dach') {
      if (v) c[a] = v;
      else delete c[a];
      if (c.farbe || c.dach) U[k] = c;
      else delete U[k];
    } else return;
    GBAU.bestand('umbau', Object.keys(U).length ? U : null);
    if (GGr && GGr.neu) GGr.neu();
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    GGr = GG;
    GG.eigenschaften.teil({ id: 'umbau', order: 11.5, fuer, html, klick });
  });
  return { fuer };
})();
window.GGUMBAU = GGUMBAU;
