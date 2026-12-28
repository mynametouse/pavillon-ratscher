// ===================== planer: protected areas and development plans in the garden (SCHUTZWELT) =====================
// The packet knows in which protected areas the property lies (grund/karte/schutz.js) and which development plan holds there (grund/karte/bplan.js). The adviser says so as soon as something
// is planned that needs leave there or that such a plan may order (welt/schutz_rein.js), and where only a part of the property is concerned the plan shows its line. Nobody is asked for it here.
//   SCHUTZWELT.gebiete → the areas as SCHUTZ.lies gives them
import { GBFORM } from '../../gbau/gb_form.js';
import { GBIDEEN } from '../../gbau/gb_ideen.js';
import { GBREGELN } from '../../gbau/gb_regeln.js';
import { SITEPLAN } from '../../world/siteplan.js';
import { BPLAN } from '../karte/bplan.js';
import { SCHUTZ } from '../karte/schutz.js';
import { stil } from '../karte/stil.js';
import { SCHUTZREIN } from './schutz_rein.js';
export const SCHUTZWELT = (() => {
  // what it has to know of a garden, and all of it: its protected areas, its development plans, its state, the border as it is now
  const { schutz, bplan, ort, grenze: GRENZE } = window.GRUNDSTUECK,
    grenze = () => (window.GBLAGE && window.GBLAGE.garten) || GRENZE,
    G = SCHUTZ.lies(schutz),
    P = BPLAN.lies(bplan),
    TEILE = [
      ...G.map(g => ({ g, wort: SCHUTZ.ist(g), klasse: SCHUTZ.WASSER.has(g.art) ? 'w' : '' })),
      ...BPLAN.vorn(bplan).map(g => ({ g, wort: BPLAN.kurz(g), klasse: 'p' })),
    ].filter(({ g }) => g.flaechen && g.flaechen.length);

  // ---------------- the adviser ----------------
  const check0 = GBREGELN.check;
  GBREGELN.check = (dinge, platz, x) => {
    const wo = { platz: !!platz },
      L = check0(dinge, platz, x).concat(SCHUTZREIN.rat(dinge, G, wo), SCHUTZREIN.plan(dinge, P, wo));
    return SCHUTZREIN.ergaenze(L, schutz, ort.bundesland);
  };
  // … and no reason to take something out of a garden drawn as a whole: the whole of it needs leave
  for (const k of ['schutzgebiet', 'hochwasser', 'wasserschutz', 'bplan']) GBIDEEN.ERLAUBT.bau.add(k);

  // ---------------- its line in the plan ----------------
  if (TEILE.length) {
    stil('schutz', `.gp-schutz-linie path{fill:none;stroke:#2f6b34;stroke-width:2;stroke-dasharray:9 4;stroke-linejoin:round}.gp-schutz-linie .u{stroke:#f3f7ee;stroke-width:4.5;stroke-opacity:.7;stroke-dasharray:none}.gp-schutz-linie .w path:not(.u){stroke:#22608f}.gp-schutz-linie .p path:not(.u){stroke:#6d4fa0}
#topsvg .gp-schutz-linie text{font:600 11px/1 var(--f-body);text-anchor:middle;fill:#23502a;stroke:#f3f7ee;stroke-width:3px;stroke-linejoin:round;paint-order:stroke}#topsvg .gp-schutz-linie .w text{fill:#1d4f7a}#topsvg .gp-schutz-linie .p text{fill:#553a82}`); // prettier-ignore
    const { hypot, atan2, PI } = Math;
    let war = null,
      Z = [];
    SITEPLAN.hooks.push({
      draw(pr) {
        const R = grenze(),
          auf = (x, y) => pr(x, y, 0.05);
        if (war !== R) ((war = R), (Z = TEILE.map(t => [t, SCHUTZREIN.linie(t.g, R)])));
        const teil = ([{ wort, klasse }, { wege, schild: s }]) => {
          const d = wege
            .map(
              L =>
                `M${L.map(p =>
                  auf(...p)
                    .map(v => v.toFixed(1))
                    .join(' ')
                ).join('L')}`
            )
            .join('');
          let schild = '';
          if (s) {
            // its name along the line, on the side that is protected, never upside down
            const [x, y] = auf(s.x, s.y),
              [u, v] = auf(s.x + s.nx, s.y + s.ny),
              m = hypot(u - x, v - y),
              a = (atan2(v - y, u - x) * 180) / PI + 90,
              kopf = (((a + 90) % 360) + 360) % 360 > 180;
            if (GBFORM.laenge(wege[0]) * m > 60) schild = `<text transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(kopf ? a + 180 : a).toFixed(1)})" y="${kopf ? 15 : -7}">${wort}</text>`; // prettier-ignore
          }
          return `<g${klasse && ` class="${klasse}"`}><path class="u" d="${d}"/><path d="${d}"/>${schild}</g>`;
        };
        return `<g class="gp-schutz-linie">${Z.filter(q => q[1].wege.length)
          .map(teil)
          .join('')}</g>`;
      },
    });
  }
  return { gebiete: G };
})();
window.SCHUTZWELT = SCHUTZWELT;
