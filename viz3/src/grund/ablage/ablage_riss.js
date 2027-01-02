// ===================== planer: the small plan of a garden for its card (RISS, pure) =====================
// A site plan as the land registry draws it: north up, true to scale, small circles at the corners of the border, a bar of metres. It is text (SVG) made of numbers only –
// no word of the packet gets into it, so a garden from a stranger can be shown like one's own. A page shows it as a picture: RISS.bild(svg) → address for <img src>.
//   RISS.svg(paket, { b = 320, h = 214, links = 0, rechts = 0, stueck }) → '<svg …>'   every part is one path with data-t: haus, baum, hecke …, neu-beet, neu-baum … (what is planned), nachbar
//                                                          (surroundings), grenze, massstab; stueck: [x0, x1, y0, y1] this piece of the ground instead of the whole
//                                                          garden with its frame, without border and bar; links, rechts: so many px at the left and at the right lie behind something, the garden stands in the rest
//   RISS.geplant(paket)                   what is planned, by kind: { beet: [[[x, y] …] …], baum: [[x, y, width] …] … }
//   RISS.ARTEN                            the kinds of planned shapes (riss_plan.js), in the order in which they lie on top of each other
import { GBFORM } from '../../gbau/gb_form.js';
import { RISSPLAN } from './riss_plan.js';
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
  // what is planned: ground, then what stands on it, then crowns
  const NEU = {
      huegel: '#c3d596',
      wiese: '#dadf9f',
      rasen: '#b5d68c',
      beet: '#a3b56f',
      wasser: '#7fb7d6',
      terrasse: '#d9bf94',
      weg: '#f3ead6',
      ding: '#a5865f',
      mauer: '#8f8b82',
      zaun: '#8d7a5e',
      hecke: '#4c8143',
      laube: '#c39a68',
      haus: '#b9664b',
      staude: '#8fbf62',
      strauch: '#69a153',
      baum: '#5b9148',
    },
    BLUETEN = ['#cc6d86', '#f3d873', '#8f7fc6'],
    KRONE = ['staude', 'strauch', 'baum'],
    HOCH = { laube: 2.6, haus: 3.2, hecke: 1.6 };
  // (it may come out of a link from a stranger: only known kinds and sensible numbers get through)
  function geplant(p) {
    const lager = (p.entwurf || {}).lager || {},
      t = lager['riss-v1'],
      Q = {};
    let L = [];
    // (no 3D garden has drawn it yet: it came in a link)
    if (typeof t !== 'string') L = RISSPLAN.ausPlan(lager);
    else if (t.length > 40000) return Q;
    else
      try {
        const o = JSON.parse(t);
        if (o && o.v === 1 && Array.isArray(o.L)) L = o.L;
      } catch (e) {}
    for (const q of L) {
      if (!Array.isArray(q) || !Object.hasOwn(NEU, String(q[0]))) continue;
      const Z = q.slice(1),
        krone = KRONE.includes(q[0]);
      if (!Z.every(v => Number.isFinite(v) && Math.abs(v) < 5000)) continue;
      if (krone ? Z.length !== 3 || Z[2] <= 0 || Z[2] > 60 : Z.length < 6 || Z.length % 2) continue;
      (Q[q[0]] ||= []).push(krone ? Z : Array.from({ length: Z.length / 2 }, (_, i) => [Z[2 * i], Z[2 * i + 1]]));
    }
    return Q;
  }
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
  function svg(p, { b = 320, h = 214, links = 0, rechts = 0, stueck } = {}) {
    const K = stueck || GBFORM.kasten(p.grenze),
      frei = b - links - rechts,
      rand = stueck ? 0 : Math.min(frei, h) * 0.13,
      s = Math.min((frei - 2 * rand) / Math.max(1, K[1] - K[0]), (h - 2 * rand) / Math.max(1, K[3] - K[2])),
      mx = (K[0] + K[1]) / 2,
      my = (K[2] + K[3]) / 2,
      X = x => links + frei / 2 + (x - mx) * s,
      Y = y => h / 2 - (y - my) * s,
      W = [mx - (links + frei / 2) / s, mx + (frei / 2 + rechts) / s, my - h / 2 / s, my + h / 2 / s];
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
    // (nothing is known beyond the square the services were asked for, grund/daten/: there the picture fades out, no lake ends in a straight line)
    const Q = (U.radius || 1e6) + 10,
      q0 = Q - Math.min(30, Q * 0.2),
      saum = (nr, [x1, y1], [x2, y2], [x, y, w, hh]) =>
        S.push(
          `<linearGradient id="s${nr}" gradientUnits="userSpaceOnUse" x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}"><stop stop-color="${F.land}" stop-opacity="0"/><stop offset="1" stop-color="${F.land}"/></linearGradient><rect data-t="saum" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(hh)}" fill="url(#s${nr})"/>`
        );
    if (W[0] < -Q) saum(1, [X(-q0), 0], [X(-Q), 0], [0, 0, X(-q0), h]);
    if (W[1] > Q) saum(2, [X(q0), 0], [X(Q), 0], [X(q0), 0, b - X(q0), h]);
    if (W[3] > Q) saum(3, [0, Y(q0)], [0, Y(Q)], [0, 0, b, Y(q0)]);
    if (W[2] < -Q) saum(4, [0, Y(-q0)], [0, Y(-Q)], [0, Y(-q0), b, h - Y(-q0)]);
    // ---------------- the garden ----------------
    flaeche('garten', [p.grenze], F.garten);
    const B = p.bestand || [],
      von = typ => B.filter(d => d.typ === typ);
    bunt('flaeche', von('flaeche'));
    band('weg', von('weg'), F.weg, 1.2);
    band('wasser', von('wasser'), F.wasser, 1.5);
    const N = geplant(p),
      neu = (...L) => L.forEach(t => N[t] && flaeche('neu-' + t, N[t], NEU[t]));
    neu('huegel', 'wiese', 'rasen', 'beet');
    // (flowers in the beds, where they are large enough to be seen)
    if (N.beet && s > 2.5) {
      const J = BLUETEN.map(() => '');
      for (const P of N.beet)
        for (const [i, q] of GBFORM.streu(P, 0.85, P.length, 0.25).slice(0, 60).entries()) J[i % 3] += kreis(q[0], q[1], 0.42); // prettier-ignore
      J.forEach((d, i) => pfad('neu-blueten', d, `fill="${BLUETEN[i]}"`));
    }
    neu('wasser', 'terrasse', 'weg', 'ding');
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
      ).join('') +
        R.map(d => kreis(d.x + fall(d), d.y - fall(d), d.krone)).join('') +
        Object.entries(HOCH)
          .flatMap(([t, z]) =>
            (N[t] || []).map(P =>
              zug(
                P.map(q => [q[0] + 0.28 * z, q[1] - 0.28 * z]),
                true
              )
            )
          )
          .join('') +
        ['strauch', 'baum'].flatMap(t => (N[t] || []).map(([x, y, d]) => kreis(x + 0.2 * d, y - 0.2 * d, d))).join(''),
      `fill="${F.schatten}" opacity=".16"`
    );
    neu('mauer', 'zaun', 'hecke');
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
    neu('laube', 'haus');
    for (const t of KRONE)
      pfad('neu-' + t, (N[t] || []).map(q => kreis(...q)).join(''), `fill="${NEU[t]}" fill-opacity=".82"${t === 'staude' ? '' : ' stroke="#3f6a35" stroke-width=".7"'}`); // prettier-ignore
    for (const [t, L] of [['strauch', von('strauch')], ['baum', von('baum')]]) // prettier-ignore
      pfad(t, L.map(d => kreis(d.x, d.y, d.krone)).join(''), `fill="${F[t]}" fill-opacity=".86" stroke="#4d7340" stroke-width=".8"`); // prettier-ignore
    const blatt = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${b} ${h}" width="${b}" height="${h}"><rect width="${b}" height="${h}" fill="${F.land}"/>`;
    if (stueck) return blatt + S.join('') + '</svg>';
    // ---------------- the border and its corners, the bar ----------------
    pfad('grenze', zug(p.grenze, true), `fill="none" stroke="${F.tinte}" stroke-width="1.3" stroke-linejoin="round"`);
    if (p.grenze.length <= 40)
      pfad('punkt', p.grenze.map(q => kreis(q[0], q[1], 4.4 / s)).join(''), `fill="#fff" stroke="${F.tinte}" stroke-width="1"`); // prettier-ignore
    let m = 1;
    for (const v of [2, 5, 10, 20, 50, 100, 200, 500]) if (v * s <= frei * 0.24) m = v;
    const x1 = b - 10,
      x0 = x1 - m * s,
      y = h - 9;
    pfad(
      'massstab',
      `M${r1(x0)} ${y - 4}L${r1(x0)} ${y}L${r1(x1)} ${y}L${r1(x1)} ${y - 4}`,
      `fill="none" stroke="${F.tinte}" stroke-width="1.2"`
    );
    return (
      blatt +
      S.join('') +
      `<text x="${r1((x0 + x1) / 2)}" y="${y - 6}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10" fill="${F.tinte}">${m} m</text></svg>`
    );
  }
  const bild = s => 'data:image/svg+xml,' + encodeURIComponent(s);
  return { svg, bild, geplant, ARTEN: Object.keys(NEU) };
})();
