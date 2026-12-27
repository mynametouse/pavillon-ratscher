// ===================== planer: the small plan of a garden for its card (RISS, pure) =====================
// A site plan as the land registry draws it: north up, true to scale, small circles at the corners of the border, a bar of metres. It is text (SVG) made of numbers only –
// no word of the packet gets into it, so a garden from a stranger can be shown like one's own. A page shows it as a picture: RISS.bild(svg) → address for <img src>.
//   RISS.svg(paket, { b = 320, h = 214 }) → '<svg …>'      every part is one path with data-t: haus, baum, hecke …, nachbar (surroundings), grenze, massstab
import { GBFORM } from '../../gbau/gb_form.js';
export const RISS = (() => {
  const F = {
    land: '#e3e6d8',
    garten: '#cddab2',
    weg: '#eee7d6',
    wasser: '#9cc3d8',
    hecke: '#5c8a4e',
    strauch: '#7ba262',
    baum: '#739b5a',
    mauer: '#8f8b82',
    zaun: '#8d7a5e',
    nachbar: '#c9c4b6',
    nachbarbaum: '#b9c9a2',
    tinte: '#23241f',
    schatten: '#2c3420',
  };
  const FLAECHE = {
    terrasse: '#dccdb0',
    beet: '#b99f7c',
    rasen: '#bfd29c',
    wiese: '#d3dca9',
    acker: '#dbcd9d',
    wald: '#a3bd86',
    hof: '#dcd6c9',
    parkplatz: '#d4d1ca',
    sand: '#eadfba',
  };
  const DACH = ['#c9785a', '#a9583f', '#b9664b']; // towards the light, away from it, flat
  const r1 = v => String(Math.round(v * 10) / 10);
  // the part of an outline left of the line through c in direction u
  function seite(P, c, u) {
    const d = P.map(q => u[0] * (q[1] - c[1]) - u[1] * (q[0] - c[0])),
      out = [];
    P.forEach((q, i) => {
      const j = (i + 1) % P.length;
      if (d[i] >= 0) out.push(q);
      if (d[i] >= 0 !== d[j] >= 0) {
        const t = d[i] / (d[i] - d[j]);
        out.push([q[0] + (P[j][0] - q[0]) * t, q[1] + (P[j][1] - q[1]) * t]);
      }
    });
    return out;
  }
  // how much light a slope gets from the north west: 0 … 1 (as a map is shaded)
  function licht(f) {
    let nx = 0,
      ny = 0,
      nz = 0;
    f.forEach((a, i) => {
      const b = f[(i + 1) % f.length];
      nx += (a[1] - b[1]) * (a[2] + b[2]);
      ny += (a[2] - b[2]) * (a[0] + b[0]);
      nz += (a[0] - b[0]) * (a[1] + b[1]);
    });
    if (nz < 0) [nx, ny] = [-nx, -ny];
    const n = Math.hypot(nx, ny, nz) || 1;
    return 0.5 + (0.7 * (ny - nx)) / n;
  }
  function svg(p, { b = 320, h = 214 } = {}) {
    const K = GBFORM.kasten(p.grenze),
      rand = Math.min(b, h) * 0.13,
      s = Math.min((b - 2 * rand) / Math.max(1, K[1] - K[0]), (h - 2 * rand) / Math.max(1, K[3] - K[2])),
      mx = (K[0] + K[1]) / 2,
      my = (K[2] + K[3]) / 2,
      X = x => b / 2 + (x - mx) * s,
      Y = y => h / 2 - (y - my) * s,
      W = [mx - b / 2 / s, mx + b / 2 / s, my - h / 2 / s, my + h / 2 / s];
    const zug = (P, zu) => 'M' + P.map(q => `${r1(X(q[0]))} ${r1(Y(q[1]))}`).join('L') + (zu ? 'Z' : ''),
      kreis = (x, y, d) => {
        const r = r1(Math.max(0.6, (d / 2) * s)),
          D = r1(2 * r);
        return `M${r1(X(x) - r)} ${r1(Y(y))}a${r} ${r} 0 1 0 ${D} 0a${r} ${r} 0 1 0 -${D} 0`;
      },
      // (what lies beside the picture is left out)
      da = (P, d = 0) => {
        const k = GBFORM.kasten(P);
        return k[1] + d > W[0] && k[0] - d < W[1] && k[3] + d > W[2] && k[2] - d < W[3];
      };
    const S = [];
    const pfad = (t, d, stil) => d && S.push(`<path data-t="${t}" ${stil} d="${d}"/>`),
      flaeche = (t, L, farbe, mehr = '') => pfad(t, L.map(P => zug(P, true)).join(''), `fill="${farbe}"${mehr}`),
      // lines of one colour, one path per width
      linien = (t, L, farbe, breite, mehr = '') => {
        const je = new Map();
        for (const d of L) {
          const w = r1(Math.max(0.9, (d.breite || breite) * s));
          je.set(w, (je.get(w) || '') + zug(d.linie));
        }
        for (const [w, d] of je)
          pfad(t, d, `fill="none" stroke="${farbe}" stroke-width="${w}" stroke-linejoin="round"${mehr}`);
      },
      // ways and waters: an outline or a line
      band = (t, L, farbe, breite, mehr) => {
        const M = L.filter(d => da(d.umriss || d.linie, breite));
        flaeche(t, M.filter(d => d.umriss).map(d => d.umriss), farbe, mehr); // prettier-ignore
        linien(t, M.filter(d => !d.umriss), farbe, breite, (mehr || '') + ' stroke-linecap="round"'); // prettier-ignore
      },
      bunt = (t, L, mehr) => {
        for (const art of new Set(L.map(d => d.art)))
          flaeche(t, L.filter(d => d.art === art && da(d.umriss)).map(d => d.umriss), FLAECHE[art] || FLAECHE.wiese, mehr); // prettier-ignore
      };
    // ---------------- around it, pale ----------------
    const U = p.umgebung || {},
      blass = ' opacity=".6"';
    bunt('nachbarflaeche', U.flaechen || [], blass);
    band('nachbarweg', U.wege || [], F.weg, 3);
    band('nachbarwasser', U.wasser || [], F.wasser, 2, ' opacity=".75"');
    flaeche('nachbar', (U.haeuser || []).filter(d => da(d.grundriss)).map(d => d.grundriss), F.nachbar); // prettier-ignore
    pfad('nachbarbaum', (U.baeume || []).filter(q => da([q], q[2])).map(q => kreis(q[0], q[1], q[2])).join(''), `fill="${F.nachbarbaum}" opacity=".7"`); // prettier-ignore
    // ---------------- the garden ----------------
    flaeche('garten', [p.grenze], F.garten);
    const B = p.bestand || [],
      von = typ => B.filter(d => d.typ === typ);
    bunt('flaeche', von('flaeche'));
    band('weg', von('weg'), F.weg, 1.2);
    band('wasser', von('wasser'), F.wasser, 1.5);
    linien('mauer', von('mauer'), F.mauer, 0.3);
    linien('zaun', von('zaun'), F.zaun, 0.1);
    // (a shadow each, towards the south east, as long as the thing is high)
    const H = von('haus'),
      R = [...von('strauch'), ...von('baum')],
      fall = d => Math.min(5, 0.28 * (d.first || d.hoehe || d.traufe || 4));
    pfad(
      'schatten',
      H.map(d =>
        zug(
          d.grundriss.map(q => [q[0] + fall(d), q[1] - fall(d)]),
          true
        )
      ).join('') + R.map(d => kreis(d.x + fall(d), d.y - fall(d), d.krone)).join(''),
      `fill="${F.schatten}" opacity=".16"`
    );
    linien('hecke', von('hecke'), F.hecke, 1);
    flaeche('haus', H.map(d => d.grundriss), DACH[2]); // prettier-ignore
    const hell = [],
      dunkel = [];
    for (const d of H) {
      if (d.flaechen) for (const f of d.flaechen) (licht(f) >= 0.5 ? hell : dunkel).push(f);
      else if (['sattel', 'krueppelwalm', 'mansard', 'walm', 'zelt'].includes(d.dach) && Number.isFinite(d.az)) {
        const c = GBFORM.mitte(d.grundriss),
          w = (d.az * Math.PI) / 180,
          u = [Math.sin(w), Math.cos(w)],
          links = -u[1] - u[0] <= 0; // the side left of the ridge looks north west
        const A = seite(d.grundriss, c, u),
          C = seite(d.grundriss, c, [-u[0], -u[1]]);
        if (A.length > 2 && C.length > 2) ((links ? hell : dunkel).push(A), (links ? dunkel : hell).push(C));
      }
    }
    flaeche('dachhell', hell, DACH[0]);
    flaeche('dachdunkel', dunkel, DACH[1]);
    for (const [t, L] of [['strauch', von('strauch')], ['baum', von('baum')]]) // prettier-ignore
      pfad(t, L.map(d => kreis(d.x, d.y, d.krone)).join(''), `fill="${F[t]}" fill-opacity=".86" stroke="#4d7340" stroke-width=".8"`); // prettier-ignore
    // ---------------- the border and its corners, the bar ----------------
    pfad('grenze', zug(p.grenze, true), `fill="none" stroke="${F.tinte}" stroke-width="1.3" stroke-linejoin="round"`);
    if (p.grenze.length <= 40)
      pfad('punkt', p.grenze.map(q => kreis(q[0], q[1], 4.4 / s)).join(''), `fill="#fff" stroke="${F.tinte}" stroke-width="1"`); // prettier-ignore
    let m = 1;
    for (const v of [2, 5, 10, 20, 50, 100, 200, 500]) if (v * s <= b * 0.24) m = v;
    const x1 = b - 10,
      x0 = x1 - m * s,
      y = h - 9;
    pfad(
      'massstab',
      `M${r1(x0)} ${y - 4}L${r1(x0)} ${y}L${r1(x1)} ${y}L${r1(x1)} ${y - 4}`,
      `fill="none" stroke="${F.tinte}" stroke-width="1.2"`
    );
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${b} ${h}" width="${b}" height="${h}"><rect width="${b}" height="${h}" fill="${F.land}"/>` +
      S.join('') +
      `<text x="${r1((x0 + x1) / 2)}" y="${y - 6}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10" fill="${F.tinte}">${m} m</text></svg>`
    );
  }
  const bild = s => 'data:image/svg+xml,' + encodeURIComponent(s);
  return { svg, bild };
})();
