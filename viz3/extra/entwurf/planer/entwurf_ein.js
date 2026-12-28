// ===================== planer: whole gardens for this plot, opened from the 3D garden (ENTEIN) =====================
// Between the design engine (viz3/src/entwurf/) and the program: it gives the engine the plot, the law and the climate of the place and lays the chosen garden into a draft.
//   ENTEIN.oeffne()          the window „Vorschläge für dein Grundstück“ over the 3D garden → { zu(), S }
//   ENTEIN.idee(D, site)     a design as an idea of the garden planner: { name, worte, items, pflanzen, … }, for GGIDEEN.zeige or a card on the shelf
//   ENTEIN.haken(site)       { abstand, darf }, for ENTWURF.zeichne as well
import { ENTDINGE } from '../entwurf/entwurf_dinge.js';
import { ENTFENSTER } from '../entwurf/entwurf_fenster.js';
import { ENTPFLANZ } from '../entwurf/entwurf_pflanzung.js';
import { GBIDEEN } from '../gbau/gb_ideen.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBSZENEN } from '../gbau/gb_szenen.js';
import { GGIDEEN } from '../gg/gg_ideen.js';
import { GPLAN } from '../gplan/gplan.js';
import { ENTWHANG } from './entwuerfe/entw_hang.js';
import { RECHT } from './klima/recht.js';
import { STANDORT } from './klima/standort.js';
export const ENTEIN = (() => {
  const art = id => (GPLAN.data && GPLAN.data.db && GPLAN.data.db.byId.get(id)) || null;
  function haken(site) {
    return {
      // how far from the border: the state's law for the plant's own kind (a hedge: from its side, where the law measures there), a careful rule where it says nothing
      abstand(hoehe, was, id, breit) {
        const p = art(id),
          q =
            was === 'hecke'
              ? RECHT.hecke(site.land, hoehe)
              : p
                ? RECHT.abstand(site.land, p.nachbarrecht, { hoehe })
                : null;
        return q ? q.m + (q.seite ? (breit || 0) / 2 : 0) : ENTPFLANZ.abstandAllgemein(hoehe);
      },
      // does it suit climate and soil?
      darf(id) {
        const p = art(id),
          u = p && STANDORT.urteil(p);
        return !u || u.passt !== 'nein';
      },
    };
  }
  // the ready-made corners with all that belongs to them, level ground where the plot falls (it comes before what stands on it)
  function idee(D, site) {
    const I = ENTDINGE.idee(D, { kat: GBKAT.typ, szenen: GBSZENEN });
    I.items.unshift(...ENTWHANG.ebenen(I.items, site, GBIDEEN.bau));
    return I;
  }
  function oeffne() {
    const site = GGIDEEN.site0(),
      bild = document.getElementById('p-3d'),
      F = ENTFENSTER.oeffne({
        site,
        ...haken(site),
        // (the window covers everything: the 3D picture rests behind it, the gardens are there five to ten times sooner)
        offen: an => bild && (bild.hidden = an),
        legen: D => {
          F.zu();
          GGIDEEN.zeige(idee(D, site));
        },
      });
    return F;
  }
  return { oeffne, idee, haken };
})();
window.ENTEIN = ENTEIN;
