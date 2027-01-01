// ===================== planer: the garden on paper – its drawings (GGPAPIERPLAN, pure) =====================
// All in millimetres on the paper. B: { m: the scale 1:m, x0, y0, x1, y1: the ground on it in metres }
//   GGPAPIERPLAN.farbe(D, Z, B, url)    the picture from above with what lies beyond the border paled, the border and the numbers of the kinds → svg
//   GGPAPIERPLAN.werk(D, Z, B, o)       (o.weiter { links, rechts, oben, unten }: the part that goes on there) the drawing to build and plant by: surfaces, buildings, crowns as wide as they will be, contour lines, distances, grid → svg
//   GGPAPIERPLAN.teile(D, L, i, alle)   where the sheets of a large garden lie, sheet i dark (alle: with those that were left out) → svg
//   GGPAPIERPLAN.balken(m)              the scale's bar and the arrow to the north → svg          .muster() the hatchings, once in the document
//   GGPAPIERPLAN.jahr(z)                the months a plant blooms (and is harvested) in → svg     .jahrKopf() the letters above them
//   GGPAPIERPLAN.zeichen(art, name)     a small piece of a surface as the drawing shows it, for the legend → svg
import { GBFORM } from '../gbau/gb_form.js';
import { GGPAPIERREIN as R } from './gg_papier_rein.js';
export const GGPAPIERPLAN = (() => {
  const { min, max, abs, hypot, atan2, PI, round, ceil } = Math,
    TINTE = '#23241f',
    LEISE = '#5f635a',
    f = v => +v.toFixed(2),
    // (a number stays with its unit, 10 × 3 cm on one line)
    fest = t => t.replace(/(\d) (?=(?:×|[ckm]?m[²³]?|k?g|[tlh]|€|%|°|Stück|Std\.)(?![\wäöüß]))/g, '$1\u00a0').replace(/× (?=\d)/g, '×\u00a0'), // prettier-ignore
    esc = t => fest(String(t)).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // metres → millimetres on the sheet B
  const lage = B => ({ X: x => ((x - B.x0) * 1000) / B.m, Y: y => ((B.y1 - y) * 1000) / B.m, w: ((B.x1 - B.x0) * 1000) / B.m, h: ((B.y1 - B.y0) * 1000) / B.m }); // prettier-ignore
  const pfad = (P, S) => 'M' + P.map(p => f(S.X(p[0])) + ' ' + f(S.Y(p[1]))).join('L') + 'Z',
    zug = (P, S) => 'M' + P.map(p => f(S.X(p[0])) + ' ' + f(S.Y(p[1]))).join('L');
  const kopf = (S, klasse, mehr = '') =>
    `<svg xmlns="http://www.w3.org/2000/svg" class="${klasse}" viewBox="0 0 ${f(S.w)} ${f(S.h)}" style="width:${f(S.w)}mm;height:${f(S.h)}mm"${mehr}>`;
  // a number in a small disc
  // … and, where it had to go beside its thing, the line to it
  const zeiger = (n, S) => (n.zu ? `<path d="M${f(S.X(n.x))} ${f(S.Y(n.y))}L${f(S.X(n.zu[0]))} ${f(S.Y(n.zu[1]))}" stroke="${TINTE}" stroke-width=".2"/><circle cx="${f(S.X(n.zu[0]))}" cy="${f(S.Y(n.zu[1]))}" r=".42" fill="${TINTE}"/>` : ''); // prettier-ignore
  const knopf = (x, y, nr) =>
    `<circle cx="${f(x)}" cy="${f(y)}" r="2.15" fill="#fff" stroke="${TINTE}" stroke-width=".22"/><text x="${f(x)}" y="${f(y)}" dy=".355em" text-anchor="middle" font-size="${nr > 99 ? 2.1 : 2.65}" font-weight="600" fill="${TINTE}">${nr}</text>`; // prettier-ignore
  const sicht = (P, B) => {
    const x = P.map(p => p[0]),
      y = P.map(p => p[1]);
    return max(...x) > B.x0 && min(...x) < B.x1 && max(...y) > B.y0 && min(...y) < B.y1;
  };
  // ---------------- the hatchings: what a surface is made of, light enough to write on ----------------
  const HOLZ = '#c9b48f';
  const MUSTER = {
    wiese: [
      '#eef4e2',
      5,
      4.4,
      `<path d="M1 1.9l.35-.9M1.5 1.9v-1.1M2 1.9l-.35-.9M3.5 4l.35-.9M4 4v-1.1M4.5 4l-.35-.9" stroke="#a9bf84" stroke-width=".14" fill="none"/>`,
    ],
    beet: [
      '#e4edd6',
      3,
      2.6,
      `<circle cx=".8" cy=".7" r=".42" fill="none" stroke="#8fa76a" stroke-width=".13"/><circle cx="2.3" cy="2" r=".42" fill="none" stroke="#8fa76a" stroke-width=".13"/>`,
    ],
    splitt: [
      '#f1eee7',
      2.4,
      2.4,
      `<circle cx=".5" cy=".6" r=".13" fill="#a39b8b"/><circle cx="1.7" cy=".9" r=".1" fill="#a39b8b"/><circle cx="1" cy="1.9" r=".12" fill="#a39b8b"/><circle cx="2.2" cy="2.1" r=".1" fill="#a39b8b"/>`,
    ],
    mulch: [
      '#efe3d5',
      2.8,
      2.2,
      `<path d="M.3.6l.8.3M1.7.4l.7-.2M1 1.6l.8.2M2.2 1.3l.4.6" stroke="#a9825b" stroke-width=".15" fill="none"/>`,
    ],
    platten: ['#efece6', 4, 4, `<path d="M0 0h4M0 2h4M1 0v2M3 2v2" stroke="#b9b1a2" stroke-width=".12" fill="none"/>`],
    holz: ['#f3e9d8', 4, 1.1, `<path d="M0 0h4" stroke="${HOLZ}" stroke-width=".13"/>`],
    wasser: [
      '#dbe8ee',
      5,
      2.4,
      `<path d="M0 1.2q1.25-.8 2.5 0t2.5 0" stroke="#8fb0c1" stroke-width=".14" fill="none"/>`,
    ],
    hecke: ['#c9dbb4', 1.6, 1.6, `<circle cx=".8" cy=".8" r=".5" fill="none" stroke="#7d9959" stroke-width=".12"/>`],
    alt: [
      '#eceee8',
      5,
      5,
      `<path d="M0 0h5M0 2.5h5M1.2 0v2.5M3.7 2.5v2.5" stroke="#d3d6cb" stroke-width=".12" fill="none"/>`,
    ],
    haus: ['#d9dbd4', 1.5, 1.5, `<path d="M0 1.5L1.5 0" stroke="#a7aba0" stroke-width=".12"/>`],
  };
  const muster = () =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(MUSTER)
      .map(([k, [g, w, h, i]]) => `<pattern id="gp-${k}" width="${w}" height="${h}" patternUnits="userSpaceOnUse"><rect width="${w}" height="${h}" fill="${g}"/>${i}</pattern>`)
      .join('')}</defs></svg>`; // prettier-ignore
  // [fill, stroke, width of the stroke] of a kind
  function stil(art, name = '') {
    if (art === 'rasen') return ['#f5f8ef', '#a9bf84', 0.16];
    if (art === 'wiese') return ['url(#gp-wiese)', '#a9bf84', 0.16];
    if (art === 'beet') return ['url(#gp-beet)', '#6f8850', 0.22];
    if (art === 'wasser') return ['url(#gp-wasser)', '#5d8295', 0.25];
    if (art === 'hecke') return ['url(#gp-hecke)', '#5d7a3c', 0.25];
    if (art === 'mauer') return ['#8d9086', TINTE, 0.2];
    if (art === 'zaun') return [TINTE, TINTE, 0.12];
    if (art === 'boden') return ['none', '#9a7b52', 0.22, '1.6 .8'];
    if (art === 'stufen') return ['#e6e1d6', '#7d776a', 0.22];
    if (art === 'belag') return [/mulch|häcksel/i.test(name) ? 'url(#gp-mulch)' : /splitt|kies|sand|schotter/i.test(name) ? 'url(#gp-splitt)' : /holz|deck|steg|bohle/i.test(name) ? 'url(#gp-holz)' : 'url(#gp-platten)', '#7d776a', 0.22]; // prettier-ignore
    if (art === 'bau') return ['#fff', TINTE, 0.5];
    if (art === 'klein') return ['#fff', TINTE, 0.3];
    return ['#fff', '#8a8e83', 0.16];
  }
  const RANG = {
    boden: 0,
    rasen: 1,
    wiese: 2,
    wasser: 5,
    belag: 3,
    stufen: 4,
    beet: 4,
    hecke: 6,
    mauer: 7,
    zaun: 7,
    klein: 8,
    bau: 9,
    ding: 10,
  };
  const umriss = (P, art, name, S) => {
    const [a, b, c, d] = stil(art, name);
    return `<path d="${pfad(P, S)}" fill="${a}" stroke="${b}" stroke-width="${c}"${d ? ` stroke-dasharray="${d}"` : ''} stroke-linejoin="round"/>`;
  };
  function zeichen(art, name) {
    const [a, b, c, d] = stil(art, name);
    return `<svg xmlns="http://www.w3.org/2000/svg" class="gp-zeichen" viewBox="0 0 7 3.6"><rect x=".3" y=".3" width="6.4" height="3" fill="${a}" stroke="${b}" stroke-width="${c}"${d ? ` stroke-dasharray="${d}"` : ''}/></svg>`; // prettier-ignore
  }
  // ---------------- the plan in colour ----------------
  // where the numbers of the kinds go: the largest pieces of each, not side by side, rather beside a crown than on it; every number at least once
  function nummern(Z, B, o) {
    const mm = B.m / 1000,
      r = 2.4 * mm,
      weit = (o.weit || 30) * mm,
      N = [],
      meide = (o.meide || []).slice(),
      dinge = Z.dinge.filter(z => z.nr),
      // the number of a yard does not stand on the greenhouse in it
      drauf = [
        ...(o.haus || []).map(h => ({ P: h.P })),
        ...dinge.filter(z => z.art === 'bau' || z.art === 'klein').flatMap(z => z.L),
      ];
    const setze = (z, d) => {
      const [bx0, bx1, by0, by1] = GBFORM.kasten(d.P),
        H = drauf.filter(q => q !== d && q.P.some(p => p[0] > bx0 && p[0] < bx1 && p[1] > by0 && p[1] < by1)),
        p = R.punkt(d.P, meide, { r, schritt: max(0.12, min(1.2, mm * 1.6)), drin: (x, y) => x > B.x0 + r && x < B.x1 - r && y > B.y0 + r && y < B.y1 - r && !H.some(q => GBFORM.drin(q.P, x, y)) }); // prettier-ignore
      if (p.w <= -9 && d.P.length < 3) return;
      const q = daneben(p) || p;
      N.push({ x: q.x, y: q.y, nr: z.nr, ...(q === p ? null : { zu: [p.x, p.y] }) });
      meide.push({ x: q.x, y: q.y, r, nr: true });
    };
    // on a small thing between others there is no room: the number stands beside it then, at the end of a line
    const voll = (x, y) => meide.reduce((s, q) => s + max(0, (q.nr ? 1.85 * r : (q.r || r) * 0.9 + r) - hypot(q.x - x, q.y - y)) * (q.k ?? 4), 0); // prettier-ignore
    function daneben(p) {
      if (!meide.some(q => q.nr && hypot(q.x - p.x, q.y - p.y) < 1.7 * r)) return null;
      let best = null,
        w = voll(p.x, p.y) - r * 0.8;
      for (const t of [2.1, 2.8, 3.6, 4.6])
        for (let i = 0; i < 16; i++) {
          const x = p.x + Math.cos((i * PI) / 8) * t * r,
            y = p.y + Math.sin((i * PI) / 8) * t * r;
          if (x < B.x0 + r || x > B.x1 - r || y < B.y0 + r || y > B.y1 - r) continue;
          const v = voll(x, y) + t * r * 0.12;
          if (v < w) [best, w] = [{ x, y }, v];
        }
      return best;
    }
    // the small ones first: they have only one place, a lawn has many
    for (const z of dinge.slice().sort((a, b) => a.m2 / a.n - b.m2 / b.n)) {
      const L = z.L.filter(d => sicht(d.P, B)).sort((a, b) => b.m2 - a.m2),
        da = [];
      for (const d of L) {
        const c = GBFORM.mitte(d.P);
        if (
          da.length &&
          (da.length >= (o.je || 3) ||
            d.m2 < L[0].m2 * (o.ab ?? 0.25) ||
            da.some(q => hypot(q[0] - c[0], q[1] - c[1]) < weit))
        )
          continue;
        setze(z, d);
        da.push(c);
      }
    }
    return N;
  }
  function farbe(D, Z, B, url) {
    const S = lage(B),
      kronen = [
        ...D.gehoelze.map(g => ({ x: g.x, y: g.y, r: g.w * 0.42, k: 1.2 })),
        ...D.baeume.map(t => ({ x: t[0], y: t[1], r: t[2] * 0.85, k: 1.2 })),
      ],
      N = nummern(Z, B, { meide: kronen, haus: D.haus.filter(b => !b.weg) });
    let h = kopf(S, 'gp-plan');
    h += url ? `<image href="${url}" x="0" y="0" width="${f(S.w)}" height="${f(S.h)}" preserveAspectRatio="none"/>` : `<rect width="${f(S.w)}" height="${f(S.h)}" fill="#eceee8"/>`; // prettier-ignore
    if (D.grenze.length > 2) {
      const g = pfad(D.grenze, S);
      h += `<path d="M0 0H${f(S.w)}V${f(S.h)}H0Z${g}" fill="#fff" fill-opacity=".64" fill-rule="evenodd"/>`;
      h += `<path d="${g}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width=".9" stroke-linejoin="round"/><path d="${g}" fill="none" stroke="${TINTE}" stroke-width=".32" stroke-dasharray="4 .9 .5 .9" stroke-linejoin="round"/>`; // prettier-ignore
    }
    h += N.map(n => zeiger(n, S)).join('') + N.map(n => knopf(S.X(n.x), S.Y(n.y), n.nr)).join('');
    return h + '</svg>';
  }
  // ---------------- the drawing to build by ----------------
  const text = (x, y, t, o = {}) =>
    `<text x="${f(x)}" y="${f(y)}"${o.dreh ? ` transform="rotate(${f(o.dreh)} ${f(x)} ${f(y)})"` : ''} dy=".35em" text-anchor="${o.an || 'middle'}" font-size="${o.gr || 2.3}" fill="${o.farbe || TINTE}"${o.fett ? ' font-weight="600"' : ''} stroke="#fff" stroke-width="${o.hof ?? 0.7}" stroke-linejoin="round" paint-order="stroke">${esc(t)}</text>`; // prettier-ignore
  // so that it can be read from below or from the right: what stands upright, or nearly, runs upwards
  const lesbar = w => (w > 80 ? w - 180 : w <= -100 ? w + 180 : w);
  // the shortest way from an outline or a point to the border: { a: on the thing, b: on the border, d }
  function zurGrenze(P, G) {
    let best = null;
    const lot = (p, a, b) => {
      const ux = b[0] - a[0],
        uy = b[1] - a[1],
        l = ux * ux + uy * uy || 1e-9,
        t = max(0, min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / l));
      return [a[0] + ux * t, a[1] + uy * t];
    };
    const nimm = (a, b) => {
      const d = hypot(a[0] - b[0], a[1] - b[1]);
      if (!best || d < best.d) best = { a, b, d };
    };
    for (let i = 0; i < G.length; i++) {
      const g0 = G[i],
        g1 = G[(i + 1) % G.length];
      for (const p of P) nimm(p, lot(p, g0, g1));
      if (P.length > 2) for (let j = 0; j < P.length; j++) nimm(lot(g0, P[j], P[(j + 1) % P.length]), g0);
    }
    return best;
  }
  function mass(q, S) {
    const x1 = S.X(q.a[0]),
      y1 = S.Y(q.a[1]),
      x2 = S.X(q.b[0]),
      y2 = S.Y(q.b[1]),
      l = hypot(x2 - x1, y2 - y1);
    if (l < 1.2) return null;
    const w = lesbar((atan2(y2 - y1, x2 - x1) * 180) / PI),
      nx = ((y2 - y1) / l) * 0.7,
      ny = (-(x2 - x1) / l) * 0.7,
      t = R.de(q.d, 1) + ' m',
      eng = l < 8,
      x = (x1 + x2) / 2 + (eng ? nx * 2.6 : 0),
      y = (y1 + y2) / 2 + (eng ? ny * 2.6 : 0),
      q2 = abs(w) > 45 ? [1.1, 2.6] : [2.6, 1.1],
      s = `M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}M${f(x1 - nx)} ${f(y1 - ny)}L${f(x1 + nx)} ${f(y1 + ny)}M${f(x2 - nx)} ${f(y2 - ny)}L${f(x2 + nx)} ${f(y2 + ny)}`;
    return { svg: `<path d="${s}" fill="none" stroke="${TINTE}" stroke-width=".14"/>` + text(x, y, t, { gr: 1.95, dreh: w, hof: 0.6 }), k: [x - q2[0], y - q2[1], x + q2[0], y + q2[1]] }; // prettier-ignore
  }
  // what the garden takes away: its outline crossed out
  const WEG = '#8c2f16';
  const weg = (P, S) => {
    const [x0, x1, y0, y1] = GBFORM.kasten(P.map(p => [S.X(p[0]), S.Y(p[1])]));
    return `<path d="${pfad(P, S)}" fill="none" stroke="${WEG}" stroke-width=".28" stroke-dasharray="1.6 .8"/><path d="M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}M${f(x0)} ${f(y1)}L${f(x1)} ${f(y0)}" stroke="${WEG}" stroke-width=".16"/>`; // prettier-ignore
  };
  // a hedge, a wall or a fence of today
  function linie(w, S, B) {
    const b = (w.b * 1000) / B.m,
      z = (c, b, mehr = '') => `<path d="${zug(w.L, S)}" fill="none" stroke="${c}" stroke-width="${f(max(0.14, b))}" stroke-linejoin="round"${mehr}/>`; // prettier-ignore
    if (w.typ === 'zaun') return z('#8a8e83', 0.16) + z('#8a8e83', 0.9, ' stroke-dasharray=".14 1.86"');
    return z(w.typ === 'hecke' ? '#9aa88a' : '#8a8e83', b) + z(w.typ === 'hecke' ? '#dfe5d5' : '#d9dbd4', b - 0.3);
  }
  // … and the gate in it: the line laid open from post to post, the leaf, the arc it swings along. g.zug: for each leaf its hinge, its end, the arc
  function tor(g, S, B) {
    const strich = (P, c, b) => `<path d="${zug(P, S)}" fill="none" stroke="${c}" stroke-width="${b}"/>`;
    return `<g class="tor">${strich([g.p, g.q], '#fdfdfb', f((g.b * 1000) / B.m + 0.5))}${g.zug.map(([a, b, ...bogen]) => strich([b, ...bogen], '#8a8e83', 0.12) + strich([a, b], LEISE, 0.3)).join('')}${[g.p, g.q].map(p => `<circle cx="${f(S.X(p[0]))}" cy="${f(S.Y(p[1]))}" r=".38" fill="${LEISE}"/>`).join('')}</g>`; // prettier-ignore
  }
  // K: the box of the property (the grid is the same on all sheets), o: { raster }
  function werk(D, Z, B, o = {}) {
    const S = lage(B),
      G = o.raster,
      mm = B.m / 1000,
      id = 'gp-b' + (o.id || 0),
      // (on a sheet over the whole: what lies on a part that is drawn larger has its number and its distances there)
      gross = (x, y) => (o.teile || []).some(q => x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1);
    let h = kopf(S, 'gp-werk') + `<defs><clipPath id="${id}"><rect width="${f(S.w)}" height="${f(S.h)}"/></clipPath></defs><rect width="${f(S.w)}" height="${f(S.h)}" fill="#fff"/><g clip-path="url(#${id})">`; // prettier-ignore
    // what is there today
    if (D.grenze.length > 2) h += `<path d="${pfad(D.grenze, S)}" fill="#fdfdfb"/>`;
    for (const w of D.alt.wege) if (sicht(w.L, B)) for (const [c, b] of [['#c3c7bb', (w.b * 1000) / B.m], ['url(#gp-alt)', (w.b * 1000) / B.m - 0.32]]) h += `<path d="${zug(w.L, S)}" fill="none" stroke="${c}" stroke-width="${f(max(0.2, b))}" stroke-linejoin="round"/>`; // prettier-ignore
    for (const w of D.alt.linien || []) if (sicht(w.L, B)) h += linie(w, S, B); // prettier-ignore
    for (const g of D.alt.tore || []) if (sicht([g.p, g.q, ...g.zug.flat()], B)) h += tor(g, S, B);
    for (const w of D.alt.flaechen) if (sicht(w.P, B)) h += `<path d="${pfad(w.P, S)}" fill="url(#gp-alt)" stroke="#c3c7bb" stroke-width=".16" stroke-linejoin="round"/>`; // prettier-ignore
    // what is planned, the ground first, what stands on it last
    const L = D.dinge.map(d => ({ d, art: R.art(d) })).filter(q => sicht(q.d.P, B));
    L.sort((a, b) => RANG[a.art] - RANG[b.art] || b.d.m2 - a.d.m2);
    const hoch = L.filter(q => RANG[q.art] >= 6);
    for (const q of L) if (RANG[q.art] < 6) h += umriss(q.d.P, q.art, q.d.name, S);
    for (const q of D.hoehen || []) if (q.P.length > 1) h += `<path d="${zug(q.P, S)}${q.zu ? 'Z' : ''}" fill="none" stroke="#a9845a" stroke-width="${q.haupt ? 0.24 : 0.12}" stroke-linejoin="round"/>`; // prettier-ignore
    // the grid, finer than anything drawn by it
    if (G) {
      let d = '';
      for (let i = 0; i <= G.spalten; i++) d += `M${f(S.X(G.x0 + i * G.s))} 0V${f(S.h)}`;
      for (let j = 0; j <= G.zeilen; j++) d += `M0 ${f(S.Y(G.y1 - j * G.s))}H${f(S.w)}`;
      h += `<path d="${d}" stroke="${TINTE}" stroke-opacity=".28" stroke-width=".09" fill="none"/>`;
    }
    for (const b of D.haus) if (sicht(b.P, B)) h += b.weg ? weg(b.P, S) : `<path d="${pfad(b.P, S)}" fill="${b.nachbar ? '#f0f1ec' : 'url(#gp-haus)'}" stroke="${b.nachbar ? '#bfc3b8' : TINTE}" stroke-width="${b.nachbar ? 0.16 : 0.4}"/>`; // prettier-ignore
    for (const q of hoch) h += umriss(q.d.P, q.art, q.d.name, S);
    if (D.grenze.length > 2) h += `<path d="${pfad(D.grenze, S)}" fill="none" stroke="${TINTE}" stroke-width=".42" stroke-dasharray="6 1.1 .6 1.1" stroke-linejoin="round"/>`; // prettier-ignore
    // crowns: today's dashed, the new ones as wide as they will be
    const drauf = [],
      krone = (x, y, r, neu, tief) => `<circle cx="${f(S.X(x))}" cy="${f(S.Y(y))}" r="${f((r * 1000) / B.m)}" fill="${neu ? '#6f9447' : '#8a8e83'}" fill-opacity="${neu ? (tief ? 0.2 : 0.14) : 0.07}" stroke="${neu ? '#4c6b2c' : '#8a8e83'}" stroke-width="${neu ? 0.2 : 0.16}"${neu ? '' : ' stroke-dasharray="1 .7"'}/>`; // prettier-ignore
    for (const t of D.baeume) {
      if (!sicht([[t[0] - t[2], t[1] - t[2]], [t[0] + t[2], t[1] + t[2]]], B)) continue; // prettier-ignore
      h += krone(t[0], t[1], t[2], false);
      if (t[5])
        h += `<path d="M${f(S.X(t[0]) - 1.6)} ${f(S.Y(t[1]) - 1.6)}l3.2 3.2m0 -3.2l-3.2 3.2" stroke="${WEG}" stroke-width=".4"/>`;
    }
    const pfl = [];
    for (const z of Z.gehoelze) for (const g of z.L) if (g.x > B.x0 && g.x < B.x1 && g.y > B.y0 && g.y < B.y1) pfl.push({ g, z }); // prettier-ignore
    pfl.sort((a, b) => b.g.w - a.g.w);
    for (const { g, z } of pfl) h += krone(g.x, g.y, g.w / 2, true, z.baum);
    // distances: buildings and trees to the border they are nearest to
    let masse = '';
    const zettel = R.zettel(),
      nimm = k => {
        const q = k && mass(k, S);
        if (!q) return;
        masse += q.svg;
        zettel.dazu(q.k);
        drauf.push({ x: B.x0 + ((q.k[0] + q.k[2]) / 2) * mm, y: B.y1 - ((q.k[1] + q.k[3]) / 2) * mm, r: 1.6 * mm });
      };
    if (D.grenze.length > 2) {
      for (const q of L) if (q.art === 'bau' && q.d.m2 >= 2.5 && !gross(...GBFORM.mitte(q.d.P))) ((k) => k && k.d < 12 && GBFORM.drin(D.grenze, k.a[0], k.a[1]) && nimm(k))(zurGrenze(q.d.P, D.grenze)); // prettier-ignore
      if (pfl.filter(q => q.z.baum).length <= 24) for (const { g, z } of pfl) if (z.baum && !gross(g.x, g.y)) ((k) => k && k.d < 8 && nimm(k))(zurGrenze([[g.x, g.y]], D.grenze)); // prettier-ignore
      // the sides of the property, written outside
      const G0 = D.grenze,
        links = G0.reduce((s, p, i) => ((q) => s + p[0] * q[1] - q[0] * p[1])(G0[(i + 1) % G0.length]), 0) > 0 ? 1 : -1; // prettier-ignore
      G0.forEach((a, i) => {
        const b = G0[(i + 1) % G0.length],
          l = hypot(b[0] - a[0], b[1] - a[1]);
        if (l / mm < 13) return;
        const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
          n = [((b[1] - a[1]) / l) * links, (-(b[0] - a[0]) / l) * links],
          x = S.X(c[0]) + n[0] * 2.3,
          y = S.Y(c[1]) - n[1] * 2.3;
        if (x > 1.5 && x < S.w - 1.5 && y > 1.5 && y < S.h - 1.5) masse += text(x, y, R.de(l, 1) + ' m', { gr: 2.1, farbe: LEISE, dreh: lesbar((atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / PI) }); // prettier-ignore
      });
    }
    h += masse;
    // the plants' stems and numbers, at that side of the stem where nothing else is written
    for (const { g } of pfl) ((x, y) => zettel.dazu([x - 0.5, y - 0.5, x + 0.5, y + 0.5]))(S.X(g.x), S.Y(g.y));
    for (const { g, z } of pfl) {
      if (gross(g.x, g.y)) {
        h += `<circle cx="${f(S.X(g.x))}" cy="${f(S.Y(g.y))}" r=".34" fill="#2f4a17"/>`;
        continue;
      }
      const x = S.X(g.x),
        y = S.Y(g.y),
        gr = (g.w * 1000) / B.m / 2 >= 2.6 ? 2.35 : 2,
        b = String(z.nr).length * gr * 0.62,
        q = zettel.beste([[1, -1], [-1, -1], [1, 1], [-1, 1]].map(([i, j]) => ({ i, y: y + j * 1.1, k: [i > 0 ? x + 0.6 : x - 0.6 - b, y + j * 1.1 - 0.9, i > 0 ? x + 0.6 + b : x - 0.6, y + j * 1.1 + 0.9] }))); // prettier-ignore
      h += `<circle cx="${f(x)}" cy="${f(y)}" r=".34" fill="#2f4a17"/>` + text(x + q.i * 0.7, q.y, z.nr, { gr, farbe: '#2f4a17', fett: true, an: q.i > 0 ? 'start' : 'end', hof: 0.55 }); // prettier-ignore
      drauf.push({ x: B.x0 + ((q.k[0] + q.k[2]) / 2) * mm, y: B.y1 - q.y * mm, r: 1.5 * mm });
    }
    // the numbers of the areas and buildings: every piece that is large enough to hold one
    const N = nummern(Z, B, { meide: drauf, haus: D.haus.filter(b => !b.weg), je: 60, ab: 0, weit: 9 }).filter(n => !gross(n.x, n.y)); // prettier-ignore
    h += N.map(n => zeiger(n, S)).join('') + N.map(n => knopf(S.X(n.x), S.Y(n.y), n.nr)).join('');
    for (const b of D.haus) if (!b.nachbar && b.name && sicht(b.P, B)) ((c) => (h += text(S.X(c[0]), S.Y(c[1]), b.weg ? b.name + ' kommt weg' : b.name, { gr: 2.5, farbe: b.weg ? WEG : LEISE })))(GBFORM.mitte(b.P)); // prettier-ignore
    // the heights on the thicker lines, where nothing else is written
    for (const n of N) ((x, y) => zettel.dazu([x - 2.3, y - 2.3, x + 2.3, y + 2.3]))(S.X(n.x), S.Y(n.y));
    const viele = (D.hoehen || []).filter(q => q.haupt).length > 3;
    for (const q of D.hoehen || []) {
      if ((!q.haupt && viele) || q.P.length < 6) continue;
      const Q = [];
      for (let k = 1; k < 24; k++) {
        const i = max(1, min(q.P.length - 2, round((q.P.length * k) / 24))),
          x = S.X(q.P[i][0]),
          y = S.Y(q.P[i][1]);
        if (x > 5 && x < S.w - 5 && y > 4 && y < S.h - 4) Q.push({ x, y, i, k: [x - 2.6, y - 1.6, x + 2.6, y + 1.6] });
      }
      // (from the middle of the line outwards)
      const b = zettel.beste(Q.sort((a, b) => abs(a.i - q.P.length / 2) - abs(b.i - q.P.length / 2)));
      if (b) ((u, v) => (h += text(b.x, b.y, R.de(q.z, 2).replace(/,?0+$/, ''), { gr: 1.9, farbe: '#80602f', dreh: lesbar((atan2(-(v[1] - u[1]), v[0] - u[0]) * 180) / PI) })))(q.P[b.i - 1], q.P[b.i + 1]); // prettier-ignore
    }
    // where the parts lie that are drawn larger, and where the next one begins
    (o.teile || []).forEach((q, i) => {
      const x = S.X(q.x0),
        y = S.Y(q.y1);
      h += `<rect x="${f(x)}" y="${f(y)}" width="${f(S.X(q.x1) - x)}" height="${f(S.Y(q.y0) - y)}" fill="none" stroke="${TINTE}" stroke-width=".3"/><rect x="${f(x + 0.9)}" y="${f(y + 0.9)}" width="10.4" height="4" fill="#fff"/>${text(x + 6.1, y + 2.9, `Teil ${i + 1}`, { gr: 2.7, fett: true })}`; // prettier-ignore
    });
    for (const [s, n] of Object.entries(o.weiter || {})) {
      if (!n) continue;
      const q = s === 'links' || s === 'rechts',
        x = q ? (s === 'links' ? 2.4 : S.w - 2.4) : S.w / 2,
        y = q ? S.h / 2 : s === 'oben' ? 2.4 : S.h - 2.4;
      h += `<g transform="translate(${f(x)} ${f(y)})${q ? ' rotate(-90)' : ''}"><rect x="-10.5" y="-1.7" width="21" height="3.4" rx="1.7" fill="#fff" stroke="${LEISE}" stroke-width=".14"/>${text(0, 0, n, { gr: 2.1, farbe: LEISE })}</g>`; // prettier-ignore
    }
    h += `</g><rect x=".1" y=".1" width="${f(S.w - 0.2)}" height="${f(S.h - 0.2)}" fill="none" stroke="${TINTE}" stroke-width=".2"/>`;
    // the names of the fields, on the frame
    if (G) {
      const an = (x, y, t) => `<rect x="${f(x - 1.7)}" y="${f(y - 1.7)}" width="3.4" height="3.4" fill="#fff"/><text x="${f(x)}" y="${f(y)}" dy=".355em" text-anchor="middle" font-size="2.3" fill="${LEISE}">${t}</text>`; // prettier-ignore
      for (let i = 0; i < G.spalten; i++) {
        const x = S.X(G.x0 + (i + 0.5) * G.s);
        if (x > 2 && x < S.w - 2) h += an(x, 0, G.buchstabe(i));
      }
      for (let j = 0; j < G.zeilen; j++) {
        const y = S.Y(G.y1 - (j + 0.5) * G.s);
        if (y > 2 && y < S.h - 2) h += an(0, y, j + 1);
      }
    }
    return h + '</svg>';
  }
  function teile(D, L, i, alle = L) {
    const x0 = min(...alle.map(b => b.x0)),
      x1 = max(...alle.map(b => b.x1)),
      y0 = min(...alle.map(b => b.y0)),
      y1 = max(...alle.map(b => b.y1)),
      m = max((x1 - x0) / 17, (y1 - y0) / 14.5) * 1000,
      r = (0.3 * m) / 1000,
      S = lage({ m, x0: x0 - r, x1: x1 + r, y0: y0 - r, y1: y1 + r });
    return kopf(S, 'gp-teile') + `<path d="${pfad(D.grenze, S)}" fill="#e4edd6" stroke="${LEISE}" stroke-width=".2"/>` + L.map((b, k) => `<rect x="${f(S.X(b.x0) + 0.15)}" y="${f(S.Y(b.y1) + 0.15)}" width="${f(S.X(b.x1) - S.X(b.x0) - 0.3)}" height="${f(S.Y(b.y0) - S.Y(b.y1) - 0.3)}" fill="${k === i ? TINTE : 'none'}" fill-opacity=".16" stroke="${TINTE}" stroke-width="${k === i ? 0.4 : 0.12}"/>${text((S.X(b.x0) + S.X(b.x1)) / 2, (S.Y(b.y0) + S.Y(b.y1)) / 2, String(k + 1), { gr: 2.6, fett: k === i })}`).join('') + '</svg>'; // prettier-ignore
  }
  // ---------------- the scale's bar and the arrow to the north ----------------
  function balken(m) {
    const L = [1, 2, 5, 10, 20, 50, 100, 200, 500].find(q => (q * 1000) / m >= 19) || 1000,
      l = (L * 1000) / m,
      n = [1, 10, 100].includes(L) ? 5 : [5, 50, 500].includes(L) ? 5 : 4;
    let h = `<svg xmlns="http://www.w3.org/2000/svg" class="gp-balken" viewBox="-2 0 ${f(l + 19)} 8" style="width:${f(l + 19)}mm;height:8mm">`;
    for (let i = 0; i < n; i++) h += `<rect x="${f((l / n) * i)}" y="5" width="${f(l / n)}" height="1.3" fill="${i % 2 ? '#fff' : TINTE}" stroke="${TINTE}" stroke-width=".18"/>`; // prettier-ignore
    h += `<g font-size="2.5" fill="${TINTE}" text-anchor="middle"><text x="0" y="3.7">0</text><text x="${f(l)}" y="3.7">${L} m</text></g>`;
    // north
    h += `<g transform="translate(${f(l + 12)} 0)"><path d="M0 .3L2 7.3L0 5.9L-2 7.3Z" fill="none" stroke="${TINTE}" stroke-width=".22" stroke-linejoin="round"/><path d="M0 .3L0 5.9L-2 7.3Z" fill="${TINTE}"/><text x="3.6" y="3.4" font-size="2.9" font-weight="600" fill="${TINTE}" text-anchor="middle">N</text></g>`; // prettier-ignore
    return h + '</svg>';
  }
  // ---------------- the year of a plant ----------------
  const JW = 54,
    // the first day of each month
    TAG = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365];
  const linien = TAG.slice(1, 12).map(t => `M${f((t / 365) * JW)} 0V4.4`).join(''); // prettier-ignore
  const hell = c => {
    const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(c || '');
    return m ? (parseInt(m[1], 16) * 2 + parseInt(m[2], 16) * 5 + parseInt(m[3], 16)) / 8 > 205 : false;
  };
  // z: { bl: [[first day, last day, how much of it blooms: 0 … 1] …], farbe, ernte: [first month, last month] }
  function jahr(z) {
    const X = t => f((t / 365) * JW),
      teilen = ([a, b, k]) => (b >= a ? [[a, b, k]] : [[a, 365, k], [0, b, k]]), // prettier-ignore
      e = z.ernte ? 0.55 : 1.1;
    let h = `<svg xmlns="http://www.w3.org/2000/svg" class="gp-jahr" viewBox="0 0 ${JW} 4.4"><path d="${linien}" stroke="#dcdfd5" stroke-width=".18"/>`;
    // (a second, weaker bloom is a thinner bar)
    for (const q of z.bl || [])
      for (const [a, b, k] of teilen(q)) {
        const d = (z.ernte ? 1.9 : 2.2) * ((k ?? 1) < 0.5 ? 0.5 : 1);
        h += `<rect x="${X(a)}" y="${f(e + ((z.ernte ? 1.9 : 2.2) - d) / 2)}" width="${f(max(1.2, X(b) - X(a)))}" height="${f(d)}" rx="${f(d / 2)}" fill="${z.farbe || '#b9bdb2'}"${hell(z.farbe) ? ' stroke="#8a8e83" stroke-width=".18"' : ''}/>`; // prettier-ignore
      }
    if (z.ernte) for (const [a, b] of teilen([TAG[z.ernte[0] - 1], TAG[z.ernte[1]]])) h += `<path d="M${f(X(a) + 0.5)} 3.5H${f(X(b) - 0.4)}" stroke="${TINTE}" stroke-width=".5" stroke-dasharray="0 1.1" stroke-linecap="round"/>`; // prettier-ignore
    return h + '</svg>';
  }
  const jahrKopf = () =>
    `<svg xmlns="http://www.w3.org/2000/svg" class="gp-jahr" viewBox="0 0 ${JW} 4.4"><g font-size="2.6" fill="${LEISE}" text-anchor="middle">${['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'].map((b, i) => `<text x="${f(((TAG[i] + TAG[i + 1]) / 730) * JW)}" y="3.3">${b}</text>`).join('')}</g></svg>`; // prettier-ignore
  const monate = m => [[TAG[m[0] - 1], TAG[m[1]]]];
  return {
    farbe,
    werk,
    teile,
    balken,
    muster,
    jahr,
    jahrKopf,
    monate,
    zeichen,
    zurGrenze,
    nummern,
    lage,
    // (the plan for staking out draws with the same pen: gg_papier_absteck.js)
    kopf,
    pfad,
    zug,
    knopf,
    text,
    lesbar,
    esc,
    abs,
    ceil,
  };
})();
window.GGPAPIERPLAN = GGPAPIERPLAN;
