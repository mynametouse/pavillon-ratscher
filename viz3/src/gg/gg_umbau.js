// ===================== garten-umbau (V20z): a building of today rebuilt, in the workplace's properties (GGUMBAU) =====================
// Falko, 10.12.2026, angeklickt: „Umbauen“. A building of today chosen in the workplace gets a section „Umbauen“: the façade in a new
// finish, the roof under a new covering – in this draft (GBAU.bestand('umbau', …): one step of „Rückgängig“; gbau/gb_umbau.js shows it
// on the model). Below the chips: the areas measured on the model, what the material costs roughly, and whether the roofing suits the
// roof's pitch and weight (gbau/gb_umbau_rein.js).
// garten-umbau2 (night of 15./16.12.2026): what the paint and the roofing take in short (litres, m²), the hours, and where the rest
// stands – the material list in „Plan & Listen“, year and state of the two jobs in „Projekte“.
// „Als Heute übernehmen“ (as garten-richtig V20w does for what a draft moved): the building looks like this in reality already –
// paint and covering become its look of today in every draft, in „Vorher“ and in the game (GBUMBAU.grund), the draft lets its change
// go; one step of „Rückgängig“ takes both back. A building with such a look says so and has „Zurück zum Grundstand“.
//   GGUMBAU.uebernehme(key) → true      GGUMBAU.grundZurueck(key) → true
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBBEST } from '../gbau/gb_bestand.js';
import { GBUMBAU } from '../gbau/gb_umbau.js';
import { GBUMBAUREIN } from '../gbau/gb_umbau_rein.js';
import { toast } from '../audio/audio.js';
export const GGUMBAU = (() => {
  const de = (v, n = 0) => (+v).toFixed(n).replace('.', ',');
  const euro = v => Math.round(v).toLocaleString('de-DE') + '\u00a0€';
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let GGr = null;
  // (garten-umbau2: the garage and the carport too; the greenhouse has the section to say why there is nothing to rebuild)
  const fuer = s =>
    !!s &&
    s.art === 'bestand' &&
    (GBUMBAUREIN.KEYS.includes(s.id) || !!GBUMBAUREIN.OHNE[s.id]) &&
    !GBBEST.weg(s.id) &&
    // (garten-bestand2: a building that does not stand in reality has nothing to rebuild)
    !(GBBEST.fehlt && GBBEST.fehlt(s.id));
  const jetzt = k => Object.assign({}, ((GBAU.state.best || {}).umbau || {})[k] || {});
  const DACH = () => GBUMBAUREIN.DACH.map(id => GBKAT.DECKUNG.find(e => e.id === id)).filter(Boolean);
  function html(s) {
    const k = s.id;
    // garten-umbau2: glass in aluminium – nothing to paint, nothing to cover; said instead of silence
    if (GGr && GBUMBAUREIN.OHNE[k])
      return `<h4>Umbauen</h4><p class="gg-note" data-umbau-ohne>${GGr.ic('haus', 14)}<span>${esc(GBUMBAUREIN.OHNE[k])}</span></p>`;
    const F = GBUMBAU.fakten(k);
    if (!GGr || !F || (!F.kannFarbe && !F.kannDach)) return '';
    // garten-umbau2: the building's skin by its name – „Fassade“ (boards), „Wände“ (the garage's sheet), „Gebälk“ (the carport)
    const HT = GBUMBAUREIN.HAUT[F.haut] || GBUMBAUREIN.HAUT.bretter,
      FARBEN = GBUMBAUREIN.farben(k);
    const { ic } = GGr,
      c = jetzt(k),
      chip = (was, id, name, an, hex, titel) =>
        `<button type="button" data-umbau="${was}" data-v="${esc(id)}" aria-pressed="${an ? 'true' : 'false'}"${hex != null ? ` class="sw" style="--c:#${hex.toString(16).padStart(6, '0')}"` : ''} title="${esc(titel || name)}">${hex != null ? '' : esc(name)}</button>`,
      // garten-umbau2: what the roof wears today, for the tip of „wie heute“
      alt = GBKAT.DECKUNG.find(e => e.id === F.altDach);
    const flaechen = [
      F.kannFarbe ? `${HT.name} ${de(F.fassade)} m²` : '',
      F.kannDach ? `Dach ${de(F.dachfl)} m², im Mittel ${de(F.neig)}°` : '',
    ]
      .filter(Boolean)
      .join(' · ');
    let h = `<h4>Umbauen</h4><p class="gg-note">${ic('haus', 14)}<span>${esc(flaechen)}. ${F.kannDach ? 'Neu streichen oder neu decken' : 'Neu streichen'} – in diesem Entwurf.${k === 'garage' ? (F.satteldach ? ' Das Satteldach aus Blech bleibt, wie es ist.' : ' Das flache Blechdach trägt die Solarmodule und bleibt.') : ''}</span></p>`;
    if (F.kannFarbe)
      h +=
        `<div class="gb-row"><label>${HT.name}</label><div class="gb-chips">${chip('farbe', '', 'wie heute', !c.farbe)}` +
        FARBEN.map(e => chip('farbe', e.id, e.name, c.farbe === e.id, e.hex)).join('') +
        '</div></div>';
    if (F.kannDach)
      h +=
        `<div class="gb-row"><label>Dach</label><div class="gb-chips">${chip('dach', '', 'wie heute', !c.dach, null, alt ? 'wie heute: ' + alt.name : '')}` +
        DACH()
          .map(e => chip('dach', e.id, e.name, c.dach === e.id))
          .join('') +
        '</div></div>';
    // what it takes
    const K = GBUMBAUREIN.kosten(F, c),
      Z = [];
    if (c.farbe) {
      const f = FARBEN.find(e => e.id === c.farbe);
      Z.push(`${HT.name} in ${f ? f.name : c.farbe}: etwa ${euro(K.farbe)} für Farbe und Zubehör.`);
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
    // garten-umbau2: the look taken over as today, in words
    const lookText = q => GBUMBAUREIN.was(k, q);
    if (Z.length) {
      // garten-umbau2: the main quantities and the hours; the whole list is in „Plan & Listen“, year and state in „Projekte“
      const farbe = GBUMBAUREIN.material(F, c, k).zeilen.find(z => z.art === 'farbe'),
        deck = c.dach ? GBKAT.DECKUNG.find(e => e.id === c.dach) : null,
        A = GBUMBAUREIN.arbeit(F, c),
        haupt = [
          farbe ? `${GBUMBAUREIN.menge(farbe)} Farbe für zwei Anstriche` : '',
          deck ? `${deck.name} für ${de(F.dachfl)} m² Dach` : '',
        ]
          .filter(Boolean)
          .join(' · ');
      h += `<p class="gg-fein">${esc(Z.join(' '))}${c.farbe && c.dach ? ` Zusammen etwa ${euro(K.summe)}.` : ''}</p>`;
      h += `<p class="gg-fein" data-umbau-mat>${esc(`Dafür etwa ${haupt}; Arbeit etwa ${A.farbe + A.dach} Std. Die ganze Liste steht in „Plan & Listen“.`)}</p>`;
      h += `<div class="gg-akt"><button type="button" class="gg-btn sm" data-umbau="alt" title="Fassade und Dach wie heute">${ic('undo', 14)}Wie heute</button>${window.GGPROJEKTE ? `<button type="button" class="gg-btn sm" data-umbau="proj" title="Streichen und Decken mit Jahr und Stand – im Fenster „Projekte“">Projekte</button>` : ''}</div>`;
      // garten-umbau2: what the draft rebuilt can be taken over as today
      h += `<p class="gg-fein">Sieht das Gebäude in echt schon so aus? <button type="button" class="gg-btn sm" data-umbau="heute" title="Gilt dann überall – in jedem Entwurf und beim Herumgehen – und bleibt auf diesem Gerät gespeichert">${ic('check', 13)}Als Heute übernehmen</button></p>`;
    }
    if (F.heute && (F.heute.farbe || F.heute.dach))
      h += `<p class="gg-fein" data-umbau-heute>${esc(`Als Heute übernommen: ${lookText(F.heute)}.`)} <button type="button" class="gg-btn sm" data-umbau="grund0" title="Fassade und Dach, wie das Modell sie von sich aus hat">Zurück zum Grundstand</button></p>`;
    return h;
  }
  // ---------------- garten-umbau2: „Als Heute übernehmen“ ----------------
  // the plan of the site is kept anew when it carries the looks (world/siteplan.js, once the lead's diff is in; harmless before)
  const sichern = () => {
    try {
      if (window.SITEPLAN && window.SITEPLAN.sichere) window.SITEPLAN.sichere();
    } catch (e) {}
  };
  // the looks taken over change (alt → neu) as one step of „Rückgängig“; dazu: what else belongs to the step (the draft's change)
  function grundSchritt(name, neu, dazu) {
    const alt = GBUMBAU.grundState();
    if (JSON.stringify(alt || {}) === JSON.stringify(neu || {})) return false;
    const tu = () => {
      if (GGr && GGr.verlauf)
        GGr.verlauf.schritt({
          name,
          zurueck: () => {
            GBUMBAU.grund(alt);
            sichern();
          },
          vor: () => {
            GBUMBAU.grund(neu);
            sichern();
          },
        });
      GBUMBAU.grund(neu);
      if (dazu) dazu();
    };
    if (GGr && GGr.verlauf && GGr.verlauf.gruppe) GGr.verlauf.gruppe(name, tu);
    else tu();
    sichern();
    if (GGr && GGr.neu) GGr.neu();
    return true;
  }
  function uebernehme(k) {
    const c = jetzt(k);
    if (!GBUMBAUREIN.KEYS.includes(k) || (!c.farbe && !c.dach) || GBBEST.weg(k)) return false;
    const neu = Object.assign({}, GBUMBAU.grundState()),
      U = Object.assign({}, (GBAU.state.best || {}).umbau || {});
    neu[k] = Object.assign({}, neu[k]);
    if (c.farbe) neu[k].farbe = c.farbe;
    if (c.dach) neu[k].dach = c.dach;
    delete U[k];
    return grundSchritt(GBBEST.name(k) + ': Umbau als Heute übernommen', neu, () =>
      GBAU.bestand('umbau', Object.keys(U).length ? U : null)
    );
  }
  function grundZurueck(k) {
    const neu = Object.assign({}, GBUMBAU.grundState());
    if (!neu[k]) return false;
    delete neu[k];
    return grundSchritt(GBBEST.name(k) + ' zurück zum Grundstand', neu);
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
    if (a === 'heute') {
      if (uebernehme(k)) {
        const teilt = !!(
          window.SITEPLAN && (((window.SITEPLAN.siteState && window.SITEPLAN.siteState()) || {}).heute || {}).umbau
        );
        toast(
          GBBEST.name(k) +
            ': als Heute übernommen – gilt jetzt in jedem Entwurf und beim Herumgehen.' +
            (teilt ? ' Für andere Geräte: Menü → Teilen.' : ''),
          4200
        );
      }
      return;
    }
    if (a === 'grund0') return void grundZurueck(k);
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
  return { fuer, uebernehme, grundZurueck };
})();
window.GGUMBAU = GGUMBAU;
