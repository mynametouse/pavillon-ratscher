// ===================== entwurf 9: the plan as a drawing (ENTBILD, pure) =====================
//   ENTBILD.plan(D, o)   → SVG text of a design (ENTWURF.zeichne): areas with their textures, plants as crowns with shade, furniture, names, scale, north
//     o: { b: width in px, namen: true | false, umfeld: metres round the plot, zeichen: what somebody pointed at, fragment: prefix of ids,
//       form: width / height the picture has to have (a card): filled with what lies round the plot, and turned – north on the left – where the plot is larger that way
//       dreh: degrees it is turned to the left (the window: entwurf_blatt.js, ENTORTE.lage says how much) }
//   ENTBILD.heute(L, o)  → the same for the plot as it is today
import { GBFORM } from '../gbau/gb_form.js';
import { ENTECKBILD } from './entwurf_eckbild.js';
import { ENTHANG } from './entwurf_hang.js';
import { ENTNAMEN } from './entwurf_namen.js';
import { ENTRELIEF } from './entwurf_relief.js';
import { ENTWORTE } from './entwurf_worte.js';
import { ENTZEICHNER } from './entwurf_zeichner.js';
export const ENTBILD = (() => {
  const r2 = v => Math.round(v * 100) / 100,
    esc = s => String(s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]),
    zufall = (i, k) => {
      const v = Math.sin(i * 127.1 + k * 311.7 + 3.3) * 43758.5453;
      return v - Math.floor(v);
    };
  const FARBE = {
    grund: '#dfe8cf', terrasse: '#d8cdbd', rasen: '#a9cf7c', platz: '#dccfb4', kueche: '#c9b08a', spiel: '#ecd9a4', hof: '#cfc6b4', wasser: '#7db7d8', wiese: '#c5d98a', obst: '#bcd58a', hain: '#9dbf86',
    beet: '#8fb070', gehoelz: '#6f9a5c', schatten: '#7ea57a', vorgarten: '#9dbb7c', stell: '#cbc4b8', weg: '#dfd3bc', bestand: '#cfcac0', haus: '#b9b4ad', bau: '#b98a5c',
  }; // prettier-ignore
  // the ground of a part, a little different for each, so that one sees at a glance where one ends
  const BODEN = { wiese: '#c9da8c', obst: '#bdd58b', wald: '#98b97f', teich: '#c3d493', wild: '#aabf84', weide: '#c0d58c', spiel: '#b2d583', fest: '#afd37f', stauden: '#b4d68a', tiere: '#c0d28f', nutz: '#b8d38a', werk: '#b6cf8b', ruhe: '#aed080', gast: '#bfd58e', feld: '#c6d08d' }; // prettier-ignore
  const BELAG = { platten: '#d9d2c6', kies: '#e4d9c0', splitt: '#dad3c4', mulch: '#b48f68', holz: '#cda477', gras: '#aed37c', tritt: '#d9d2c6', pflaster: '#cdc5b7', klinker: '#cf9a80', bohlen: '#cda477' }, // prettier-ignore
    TON = { grau: '#cdc9c1', anthrazit: '#a4a3a1', sand: '#dfcba6', rot: '#cf9a80', braun: '#b3907e' }; // (of pavers and bricks)
  // the ground of a large plot, drawn once as a small tile and laid out (thousands of flowers would make the picture slow): [what, tile in metres]
  const GRUND = {
    wiese: ['bluete', 7], obst: ['margerite', 6], hain: ['laub', 5], rasen: ['halm', 4], uferwiese: ['schilf', 6], wild: ['wild', 6], weide: ['halm', 5],
  }; // prettier-ignore
  function kacheln(id) {
    const punkte = (n, g, k, f) => Array.from({ length: n }, (_, i) => f(r2(zufall(i, k) * g), r2(zufall(i, k + 1) * g), i)).join(''), // prettier-ignore
      punkt = (F, r, o = 0.9) => (x, y, i) => `<circle cx="${x}" cy="${y}" r="${r2(r * (0.8 + 0.5 * zufall(i, 9)))}" fill="${F[i % F.length]}" fill-opacity="${o}"/>`, // prettier-ignore
      halm = (F, l, o) => (x, y, i) => `<path d="M${x} ${y}l${r2((zufall(i, 5) - 0.5) * l)} ${r2(l * (0.6 + 0.5 * zufall(i, 6)))}" stroke="${F[i % F.length]}" stroke-width=".07" stroke-opacity="${o}"/>`, // prettier-ignore
      T = {
        bluete: g => punkte(26, g, 11, halm(['#9db95c', '#b4c96f'], 0.5, 0.8)) + punkte(38, g, 21, punkt(['#fff', '#f3d34a', '#e06b52', '#7f86cf', '#fff', '#e79ab8'], 0.1)), // prettier-ignore
        margerite: g => punkte(16, g, 31, halm(['#93ad58', '#a9c26c'], 0.45, 0.7)) + punkte(16, g, 41, punkt(['#fff', '#fff', '#f3d34a'], 0.09)), // prettier-ignore
        laub: g => punkte(30, g, 51, punkt(['#7f9f63', '#8cab70', '#6f8f58', '#a3b67c'], 0.2, 0.42)) + punkte(12, g, 61, halm(['#5f7f4a'], 0.5, 0.45)), // prettier-ignore
        halm: g => punkte(20, g, 71, halm(['#8fb863', '#b9d98d'], 0.3, 0.55)),
        schilf: g => punkte(34, g, 81, halm(['#8aa552', '#a5b765', '#c9bf7c'], 0.8, 0.8)) + punkte(8, g, 91, punkt(['#7f86cf', '#e8d25a'], 0.1)), // prettier-ignore
        wild: g => punkte(30, g, 101, halm(['#7c9950', '#97ae5f', '#b6b56a'], 0.7, 0.75)) + punkte(14, g, 111, punkt(['#fff', '#e79ab8', '#7f86cf'], 0.1)), // prettier-ignore
      },
      g = Object.fromEntries(Object.values(GRUND));
    return Object.entries(T).map(([n, f]) => `<pattern id="${id}${n}" width="${g[n]}" height="${g[n]}" patternUnits="userSpaceOnUse">${f(g[n])}</pattern>`).join(''); // prettier-ignore
  }
  // a ready-made corner whose front is known, as it looks from above: its things stand where they will stand in the garden (entwurf_eckbild.js)
  function eckeGenau(f) {
    const E = ENTECKBILD[f.ecke] && ENTECKBILD[f.ecke][f.g || 0];
    if (!E) return '';
    const a = ((f.az ?? 90) * Math.PI) / 180,
      [c, s] = [Math.sin(a), Math.cos(a)],
      welt = (x, y) => r2(f.ort[0] + x * c - y * s) + ',' + r2(f.ort[1] + x * s + y * c),
      boden = [],
      dinge = [];
    for (const t of E.teile)
      if (t.length === 6) {
        const w = (t[5] * Math.PI) / 180,
          e = (p, q) => welt(t[1] + p * Math.cos(w) + q * Math.sin(w), t[2] - p * Math.sin(w) + q * Math.cos(w)),
          [x, y] = [t[3] / 2, t[4] / 2];
        dinge.push(`<polygon points="${e(-x, -y)} ${e(x, -y)} ${e(x, y)} ${e(-x, y)}" fill="${t[0]}" stroke="#5d4a36" stroke-width=".05" stroke-linejoin="round"/>`); // prettier-ignore
      } else {
        const P = [];
        for (let i = 1; i < t.length; i += 2) P.push(welt(t[i], t[i + 1]));
        boden.push(`<polygon points="${P.join(' ')}" fill="${t[0]}" stroke="${t[0]}" stroke-width=".25" stroke-linejoin="round"/>`); // prettier-ignore
      }
    for (const p of E.pflanzen) {
      const [x, y] = welt(p[0], p[1]).split(',');
      dinge.push(`<circle cx="${x}" cy="${y}" r=".42" fill="#6f9a58" fill-opacity=".85"/>`);
    }
    return boden.join('') + dinge.join('');
  }
  // a ready-made corner from above, in a few strokes: grass, in it what it is about (the 3D garden has all of its things, gbau/gb_szenen_daten.js)
  function ecke(f) {
    const [x, y] = f.ort,
      r = f.r,
      kreis = (a, b, q, farbe, mehr = '') => `<circle cx="${r2(x + a * r)}" cy="${r2(y + b * r)}" r="${r2(q * r)}" fill="${farbe}"${mehr}/>`, // prettier-ignore
      kasten = (a, b, w, d, g, farbe) => `<rect x="${r2(-w / 2)}" y="${r2(-d / 2)}" width="${w}" height="${d}" rx=".08" fill="${farbe}" stroke="#5d4a36" stroke-width=".05" transform="translate(${r2(x + a * r)} ${r2(y + b * r)}) rotate(${g})"/>`, // prettier-ignore
      ring = (n, q, k, farbe, a0 = 0) => Array.from({ length: n }, (_, i) => kreis(q * Math.cos(a0 + (i / n) * 6.283), q * Math.sin(a0 + (i / n) * 6.283), k, farbe)).join(''), // prettier-ignore
      platz = (q = 0.62, farbe = '#dccfb4') => kreis(0, 0, q, farbe, ' stroke="#b9a985" stroke-width=".1"'),
      gras = kreis(0, 0, 1, /^insel|haengematte|sterne|picknick/.test(f.ecke) ? FARBE.wiese : '#b5d488'),
      blumen = (n, a0 = 0) => ring(n, 0.8, 0.13, '#c98fb8', a0) + ring(n, 0.84, 0.1, '#8f78b8', a0 + 0.3),
      krone = (a, b, q) => kreis(a, b, q, '#5f9a4e', ' fill-opacity=".75" stroke="#3f6b35" stroke-width=".07"'),
      was = {
        teich: () => kreis(0.05, 0.05, 0.66, '#7db7d8', ' stroke="#4f8fb5" stroke-width=".12"') + ring(9, 0.74, 0.1, '#6f9a5c') + kasten(-0.5, -0.35, 2.4, 1.6, 35, '#cda477'), // prettier-ignore
        feuerplatz: () => platz() + kreis(0, 0, 0.13, '#d9662f') + [20, 110, 200, 290].map(g => kasten(0.42 * Math.cos((g * Math.PI) / 180), 0.42 * Math.sin((g * Math.PI) / 180), 0.35, 1.5, g, '#8a6240')).join(''), // prettier-ignore
        sterne: () => kasten(-0.12, 0, 0.7, 1.9, 0, '#cda477') + kasten(0.14, 0, 0.7, 1.9, 0, '#cda477'),
        haengematte: () => krone(-0.55, 0.1, 0.36) + krone(0.55, -0.1, 0.36) + kasten(0, 0, 3, 0.8, -8, '#e9dcc0'),
        kraeuterspirale: () => kreis(0, 0.05, 0.42, '#a9a398') + ring(8, 0.3, 0.09, '#6f9a5c') + ring(4, 0.12, 0.08, '#a893cc') + kasten(0.62, -0.35, 1.4, 0.5, 60, '#8a6240'), // prettier-ignore
        trockenmauer: () => platz(0.5) + ring(11, 0.62, 0.11, '#a9a398', 0.4) + ring(8, 0.78, 0.1, '#a893cc', 0.2) + kasten(0, -0.3, 1.5, 0.5, 0, '#8a6240'), // prettier-ignore
        rosenbogen: () => kasten(0, 0, 1.6, 0.5, 0, '#f2ede0') + ring(6, 0.34, 0.12, '#d9788f') + blumen(8),
        bienenplatz: () => blumen(12) + kasten(-0.18, 0.1, 0.6, 0.6, 0, '#e9b44c') + kasten(0.18, 0.1, 0.6, 0.6, 0, '#c98f3a'), // prettier-ignore
        boule: () => kasten(0, 0, 2.6, r2(1.5 * r), 90, '#dad3c4') + krone(0.6, 0.6, 0.2),
        kinderecke: () => kasten(-0.3, 0, 1.8, 1.8, 10, '#ecd9a4') + kreis(0.4, 0.2, 0.22, '#d98a3d'),
        'insel-apfel': () => krone(-0.36, 0.22, 0.46) + krone(0.42, -0.26, 0.44) + ring(9, 0.8, 0.12, '#7fae5c'),
        'insel-nuss': () => krone(-0.5, 0.3, 0.32) + krone(0.02, 0.6, 0.32) + krone(0.52, 0.28, 0.32) + kasten(0, -0.1, 1.5, 0.5, 0, '#8a6240'), // prettier-ignore
        'insel-beeren': () => [-0.6, -0.2, 0.2, 0.6].map(a => kreis(a, 0.25, 0.17, '#6f9a5c') + kreis(a, -0.25, 0.17, '#7fae5c')).join('') + ring(7, 0.8, 0.07, '#c0392b'), // prettier-ignore
      },
      sitz = { tisch: () => platz(0.55) + kasten(0, 0, r > 3.4 ? 2.6 : 1.1, r > 3.4 ? 0.9 : 1.1, 20, '#a97c50') + ring(r > 3.4 ? 8 : 4, 0.36, 0.07, '#8a6240', 0.5) + blumen(7), insel: () => ring(9, 0.62, 0.17, '#5f8f4f') + ring(6, 0.3, 0.16, '#7fae5c') }; // prettier-ignore
    const g = /^insel/.test(f.ecke) ? 'insel' : /^(fruehstueck|kaffeetafel|grillabend|kerzentisch|sueden|musikecke|kino)$/.test(f.ecke) ? 'tisch' : ''; // prettier-ignore
    return gras + (was[f.ecke] ? was[f.ecke]() : g ? sitz[g]() : platz(0.36) + kasten(0, 0, 1.5, 0.55, 15, '#8a6240') + blumen(7)); // prettier-ignore
  }
  // the box of a plot with u metres round it, widened to a shape (width / height)
  function rahmen(X, Y, u, form) {
    const K = [Math.min(...X) - u, Math.max(...X) + u, Math.min(...Y) - u, Math.max(...Y) + u];
    if (!form) return K;
    const [w, h] = [K[1] - K[0], K[3] - K[2]],
      dx = Math.max(0, h * form - w) / 2,
      dy = Math.max(0, w / form - h) / 2;
    return [K[0] - dx, K[1] + dx, K[2] - dy, K[3] + dy];
  }
  // how wide the picture gets that way, in metres: the fewer, the larger is the plot in it
  const kleiner = (X, Y, u, form) => (K => K[1] - K[0])(rahmen(X, Y, u, form));
  function plan(D, o = {}) {
    const L = D.L,
      bd = L.site.boundary,
      // (ids of one page: two plans of the same idea must not share a clip path)
      id = o.fragment || 'e' + (D.K ? D.K.id : '') + (bd.reduce((h, p) => (h * 31 + Math.round(p[0] * 100) * 7 + Math.round(p[1] * 100)) | 0, D.flaechen.length) >>> 0).toString(36), // prettier-ignore
      umfeld = o.umfeld ?? 4,
      X = bd.map(p => p[0]),
      Y = bd.map(p => p[1]),
      quer = !!o.form && kleiner(Y, X, umfeld, o.form) < 0.95 * kleiner(X, Y, umfeld, o.form),
      dreh = quer ? 90 : o.dreh || 0,
      [cos, sin] = [Math.cos((dreh * Math.PI) / 180), Math.sin((dreh * Math.PI) / 180)],
      [x0, x1, y0, y1] = rahmen(X, Y, umfeld, o.form && (quer ? 1 / o.form : o.form)),
      // (turned any other way: the box of the plot as it lies in the picture, x to the right, y upwards)
      schief = !quer && dreh ? GBFORM.kasten(bd.map(ENTNAMEN.dreher(dreh))).map((v, i) => v + (i % 2 ? umfeld : -umfeld)) : null, // prettier-ignore
      w = x1 - x0,
      h = y1 - y0,
      b = o.b || 640,
      pt = P => P.map(p => r2(p[0]) + ',' + r2(p[1])).join(' '),
      rundweg = P => (P.some(p => !p[2]) ? GBFORM.kurve(P, true, 0.35) : P),
      // (an area as one path, with what lies in the middle of it left out)
      ringe = f => [f.P, ...(f.loecher || [])].map(Q => 'M' + rundweg(Q).map(p => r2(p[0]) + ' ' + r2(p[1])).join('L') + 'Z').join(''), // prettier-ignore
      // the joints of slabs, bricks and setts run with the walls of the house, and begin at its garden door
      [ox, oy] = L.R.welt(0, 0),
      fuge = (n, bx, by, d, dick) => `<pattern id="${id}${n}" width="${bx}" height="${by}" patternUnits="userSpaceOnUse" patternTransform="translate(${r2(ox)} ${r2(oy)}) rotate(${r2((Math.atan2(L.R.U[1], L.R.U[0]) * 180) / Math.PI)})"><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="${dick}"/></pattern>`, // prettier-ignore
      steine = [...D.flaechen, ...((D.klein || {}).belag || [])].some(f => /^(klinker|pflaster)$/.test(f.belag)),
      fugen = fuge('p', 1.2, 0.8, 'M0 0H1.2M0 0V.8', 0.09) + (steine ? fuge('k', 0.5, 0.25, 'M0 0H.5M0 .125H.5M0 0V.125M.25 0V.125M.125 .125V.25M.375 .125V.25', 0.022) + fuge('s', 0.36, 0.36, 'M0 0H.36M0 .18H.36M0 0V.18M.18 0V.18M.09 .18V.36M.27 .18V.36', 0.03) : ''); // prettier-ignore
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${(quer ? [-y1, -x1, h, w] : schief ? [schief[0], -schief[3], schief[1] - schief[0], schief[3] - schief[2]] : [x0, -y1, w, h]).map(r2).join(' ')}" width="${b}" height="${Math.round(quer ? (b * w) / h : schief ? (b * (schief[3] - schief[2])) / (schief[1] - schief[0]) : (b * h) / w)}" role="img" aria-label="${esc(ENTWORTE.T(o.titel || (D.K ? D.K.name : 'Garten')))}">`;
    s += `<defs><clipPath id="${id}g"><polygon points="${pt(bd)}"/></clipPath>${fugen}${D.ausbau ? kacheln(id) : ''}<pattern id="${id}h" width="0.3" height="6" patternUnits="userSpaceOnUse"><path d="M0 0V6" stroke="#8a5f35" stroke-opacity=".45" stroke-width=".05"/></pattern></defs>`; // prettier-ignore
    s += `<g transform="${quer ? 'matrix(0 -1 -1 0 0 0)' : schief ? `matrix(${[cos, -sin, -sin, -cos].map(v => Math.round(v * 1e5) / 1e5).join(' ')} 0 0)` : 'scale(1,-1)'}"><rect x="${r2(schief ? x0 - h : x0)}" y="${r2(schief ? y0 - w : y0)}" width="${r2(schief ? w + 2 * h : w)}" height="${r2(schief ? h + 2 * w : h)}" fill="#eef0e8"/>`;
    for (const P of L.site.neigh || []) s += `<polygon points="${pt(P)}" fill="#dcdad4" stroke="#c2bfb7" stroke-width=".12"/>`; // prettier-ignore
    if (L.site.lane && L.site.lane.length > 1) s += `<polyline points="${pt(L.site.lane)}" fill="none" stroke="#d5d3ce" stroke-width="4.5"/>`; // prettier-ignore
    s += `<polygon points="${pt(bd)}" fill="${o.grund || FARBE.beet}"/><g clip-path="url(#${id}g)">`;
    // the ground, what lies lowest first
    const rang = { bleibt: 0, beet: 0, gehoelz: 0, vorgarten: 0, hain: 1, wiese: 1, obst: 1, rasen: 2, wasser: 3, weg: 4, bestand: 5, terrasse: 6, platz: 6, kueche: 6, spiel: 6, hof: 6, stell: 6 }, // prettier-ignore
      // (an island lies in its gravel, the round of a tree in the paving)
      // (… and a round bed in its meadow)
      hoch = q => (q.insel || q.klein || q.band || q.drin ? 7 : (rang[q.art] ?? 2)),
      F = [...(D.beete || []).filter(q => !q.flaeche || q.flaeche === 'parterre'), ...D.flaechen.filter(q => !q.imBelag), ...((D.klein || {}).belag || [])].sort((a, c) => hoch(a) - hoch(c)); // prettier-ignore
    for (const f of F) {
      const bel = f.belag && (TON[f.ton] || BELAG[f.belag]),
        farbe = bel || (f.art === 'beet' && f.schatten ? FARBE.schatten : f.art === 'beet' && f.pflanzung === 'gemuese' && !f.reihe ? '#a2835b' : FARBE[f.art] || '#ccc'); // prettier-ignore
      if (f.art === 'rinne') {
        s += `<polyline points="${pt(f.dicht)}" fill="none" stroke="#8f897d" stroke-width="${r2(f.b + 0.2)}" stroke-dasharray=".34 .1"/><polyline points="${pt(f.dicht)}" fill="none" stroke="#d9cfb9" stroke-width="${r2(f.b - 0.08)}"/>`; // prettier-ignore
        continue;
      }
      // (the brook on the slope: gravel, the water in it, and white where it falls over a stone)
      if (f.art === 'bach') {
        s += `<polyline points="${pt(f.dicht)}" fill="none" stroke="#cfc6b2" stroke-width="${r2(f.b * 0.85)}" stroke-linecap="round"/><polyline points="${pt(f.dicht)}" fill="none" stroke="#8f897d" stroke-width="${r2(f.b * 0.66)}" stroke-dasharray=".3 .3" stroke-opacity=".7"/><polyline points="${pt(f.dicht)}" fill="none" stroke="#7db7d8" stroke-width="${r2(f.b * 0.42)}" stroke-linecap="round"/><polyline points="${pt(f.dicht)}" fill="none" stroke="#fff" stroke-width="${r2(f.b * 0.36)}" stroke-dasharray=".1 .5" stroke-opacity=".85"/>`; // prettier-ignore
        continue;
      }
      if (f.art === 'weg' || (f.art === 'bestand' && f.linie)) {
        const P = f.dicht || f.linie;
        if (f.belag === 'tritt') {
          for (const q of f.tritte || []) s += `<circle cx="${r2(q[0])}" cy="${r2(q[1])}" r=".22" fill="#cfc8bb" stroke="#a9a293" stroke-width=".04"/>`; // prettier-ignore
          continue;
        }
        s += `<polyline points="${pt(P)}" fill="none" stroke="${f.belag === 'gras' ? '#8db45e' : '#b9ab8e'}" stroke-width="${r2(f.b + (f.belag === 'gras' ? 0.3 : 0.12))}" stroke-linejoin="${f.eckig ? 'miter' : 'round'}"/><polyline points="${pt(P)}" fill="none" stroke="${farbe}" stroke-width="${r2(f.b)}" stroke-linejoin="${f.eckig ? 'miter' : 'round'}"/>`; // prettier-ignore
        // (planks lie across the way, bricks in courses)
        const fuge = { bohlen: ['#8a5f35', '.03 .13', 0.55], klinker: ['#fff', '.025 .1', 0.45], pflaster: ['#fff', '.03 .17', 0.5], platten: f.eigen && ['#fff', '.045 .62', 0.7] }[f.belag]; // prettier-ignore
        if (fuge) s += `<polyline points="${pt(P)}" fill="none" stroke="${fuge[0]}" stroke-width="${r2(f.b)}" stroke-dasharray="${fuge[1]}" stroke-opacity="${fuge[2]}"/>`; // prettier-ignore
        continue;
      }
      // (ground that is not to be new: pale, as paper; the ways of today are drawn over it)
      if (f.art === 'bleibt') {
        for (const Q of f.teile || []) s += `<polygon points="${pt(rundweg(Q))}" fill="#e9e8df" stroke="#c9c7ba" stroke-width=".1" stroke-dasharray=".5 .35"/>`; // prettier-ignore
        continue;
      }
      if (!f.P) continue;
      if (f.ecke && f.az !== undefined && ENTECKBILD[f.ecke]) {
        s += `<circle cx="${f.ort[0]}" cy="${f.ort[1]}" r="${r2(f.r + 0.35)}" fill="#b7d68c"/>` + eckeGenau(f);
        continue;
      }
      if (f.ecke) {
        s += ecke(f);
        continue;
      }
      const P = pt(rundweg(f.P)),
        rand = { rasen: '#8fb863', wasser: '#4f8fb5', terrasse: '#a89c8a', platz: '#b9a985', kueche: '#8f7550', hof: '#a99f8c', spiel: '#c9b278', stell: '#a39c8f', wiese: '#a9c26c', obst: '#a3bd70', hain: '#86a96f' }[f.art]; // prettier-ignore
      // (the ground of a part: with what lies in the middle of it left out, and a little wider, so that nothing shows between two of them)
      if (f.basis) {
        const d = ringe(f),
          z = D.ausbau.zonen[f.zone - 1],
          g = GRUND[{ teich: 'uferwiese', wild: 'wild', weide: 'weide' }[z.art] || f.art] || GRUND.rasen;
        s += `<path d="${d}" fill="${BODEN[z.art] || farbe}" fill-rule="evenodd" stroke="${BODEN[z.art] || farbe}" stroke-width=".5" stroke-linejoin="round"/><path d="${d}" fill="url(#${id}${g[0]})" fill-rule="evenodd"/>`; // prettier-ignore
        continue;
      }
      // (an island of an allotment that holds a fire place or a pool: one looks through to it)
      if (f.insel && f.loecher && D.gezeichnet) s += `<path d="${ringe(f)}" fill="${farbe}" fill-rule="evenodd"/>`;
      else s += `<polygon points="${P}" fill="${farbe}"${rand ? ` stroke="${rand}" stroke-width=".1"` : ''}/>`;
      if ((f.art === 'terrasse' || f.art === 'platz') && !/^(kies|splitt|mulch)$/.test(f.belag)) s += `<polygon points="${P}" fill="url(#${id}${{ holz: 'h', klinker: 'k', pflaster: 's' }[f.belag] || 'p'})"/>`; // prettier-ignore
      if (f.art === 'wiese' || f.art === 'obst' || f.art === 'hain')
        GBFORM.streu(rundweg(f.P), 0.9, f.nr || 1, 0.3)
          .slice(0, 700)
          .forEach((q, i) => {
            s += `<circle cx="${r2(q[0])}" cy="${r2(q[1])}" r=".07" fill="${['#fff', '#f3d34a', '#e06b52', '#7f86cf'][i % 4]}" fill-opacity=".9"/>`;
          });
      if (f.art === 'wasser') s += `<polygon points="${P}" fill="none" stroke="#e9e2cf" stroke-width=".35" stroke-opacity=".8"/>`; // prettier-ignore
    }
    // the lie of the land: a line for every half metre or so of height, every fifth one stronger
    const hang = (o.hoehen ?? b >= 460) ? ENTRELIEF.linien(L.site) : [];
    for (const q of hang) s += `<polyline points="${pt(q.L)}" fill="none" stroke="#6b5636" stroke-width="${r2((q.dick ? 1.7 : 1) * Math.max(0.07, w / 900))}" stroke-opacity="${q.dick ? 0.5 : 0.34}"/>`; // prettier-ignore
    // what lies level on a slope: its walls, and its banks the way a surveyor draws them – strokes that run downhill
    if (L.relief && D.art)
      for (const f of D.flaechen) {
        const K = ENTHANG.kanten(L, f, D.terrasse);
        if (!K) continue;
        for (const q of K.strich) s += `<path d="M${r2(q[0][0])} ${r2(q[0][1])}L${r2(q[1][0])} ${r2(q[1][1])}" stroke="#5f6f45" stroke-width=".1" stroke-opacity=".75"/>`; // prettier-ignore
        for (const Q of K.mauer) s += `<polyline points="${pt(Q)}" fill="none" stroke="#7d766a" stroke-width=".42" stroke-linejoin="round"/><polyline points="${pt(Q)}" fill="none" stroke="#c9c2b4" stroke-width=".22" stroke-linejoin="round"/>`; // prettier-ignore
      }
    // perennials and shrubs as clumps in the colours of their planting
    for (const q of D.tuffs || []) s += `<circle cx="${r2(q[0])}" cy="${r2(q[1])}" r="${r2(q[2])}" fill="${q[3]}"${q[4] ? ` fill-opacity="${q[4]}"` : ''}/>`; // prettier-ignore
    // (in a garden drawn to the centimetre one sees the rows: plant beside plant on dark ground, along the longer side)
    const inReihen = (q, rand) => {
      const [a, b, c, e] = q.P,
        [A, B] = Math.hypot(b[0] - a[0], b[1] - a[1]) > Math.hypot(c[0] - b[0], c[1] - b[1]) ? [[a, e], [b, c]] : [[a, b], [e, c]], // prettier-ignore
        l = Math.hypot(B[0][0] - A[0][0], B[0][1] - A[0][1]) || 1,
        breit = Math.hypot(A[1][0] - A[0][0], A[1][1] - A[0][1]),
        n = Math.max(2, Math.round(breit / 0.38)),
        o = (E, t, d) => [0, 1].map(i => r2(E[0][i] + (E[1][i] - E[0][i]) * t + ((B[0][i] - A[0][i]) / l) * d));
      let r = `<polygon points="${pt(q.P)}" fill="#8a6a47" stroke="${rand ? '#8a5f35' : '#6d4f31'}" stroke-width="${rand ? 0.1 : 0.06}"/><polygon points="${pt(q.P)}" fill="${q.farbe}" fill-opacity=".3"/>`; // prettier-ignore
      for (let i = 0; i < n; i++) r += `<polyline points="${o(A, (i + 0.5) / n, 0.2).join(',')} ${o(B, (i + 0.5) / n, -0.2).join(',')}" fill="none" stroke="${q.farbe}" stroke-width=".27" stroke-linecap="round" stroke-dasharray=".01 .31"/>`; // prettier-ignore
      return r;
    };
    for (const q of D.beete || []) if (q.reihe) s += D.gezeichnet ? inReihen(q) : `<polygon points="${pt(q.P)}" fill="#7a5a3a"/><polygon points="${pt(q.P)}" fill="${q.farbe}" fill-opacity=".72" stroke="#6d4f31" stroke-width=".09"/>`; // prettier-ignore
    for (const q of D.beetreihen || []) s += D.gezeichnet && q.P.length === 4 ? inReihen(q, true) : `<polygon points="${pt(q.P)}" fill="#7a5a3a"/><polygon points="${pt(q.P)}" fill="${q.farbe}" fill-opacity=".75"/>`; // prettier-ignore
    for (const q of D.hecken || []) if (q.art !== 'beeren') s += `<polyline points="${pt(q.dicht || q.L)}" fill="none" stroke="${q.farbe || '#4f7a45'}" stroke-width="${r2(q.b)}" stroke-linejoin="round" stroke-linecap="round"/>`; // prettier-ignore
    // hedges, shrubs and walls of today
    for (const q of L.site.busch || []) s += `<circle cx="${r2(q[0])}" cy="${r2(q[1])}" r="${r2(Math.max(0.35, q[2]))}" fill="#8a9d7c"/>`; // prettier-ignore
    for (const q of L.site.things || []) if (q[4] === 'mauer') s += `<rect x="${r2(q[0])}" y="${r2(q[2])}" width="${r2(q[1] - q[0])}" height="${r2(q[3] - q[2])}" fill="#a9a398"/>`; // prettier-ignore
    // what is built, with its shade to the north-east
    const schatten = P =>
      `<polygon points="${pt(P.map(p => [p[0] + 0.55, p[1] + 0.45]))}" fill="#20301a" fill-opacity=".22"/>`;
    const BALKEN = [];
    for (const q of D.bauten || []) {
      if (!q.P) continue;
      // (a roof of beams: one sees the table through it)
      if (q.luftig) {
        const [a, b, c, e] = q.P;
        for (let i = 0; i <= 8; i++) {
          const f = i / 8,
            g = (p, r) => r2(p[0] + (r[0] - p[0]) * f) + ',' + r2(p[1] + (r[1] - p[1]) * f);
          BALKEN.push(`<polyline points="${g(a, b)} ${g(e, c)}" fill="none" stroke="#8a5f35" stroke-width=".11" stroke-opacity=".75"/>`); // prettier-ignore
        }
        BALKEN.push(`<polygon points="${pt(q.P)}" fill="none" stroke="#5d4a36" stroke-width=".14"/>`);
        continue;
      }
      s += q.flach ? '' : schatten(q.P);
      s += `<polygon points="${pt(q.P)}" fill="${q.farbe || FARBE.bau}" stroke="#5d4a36" stroke-width=".09"/>`;
      if (q.first) s += `<line x1="${r2(q.first[0][0])}" y1="${r2(q.first[0][1])}" x2="${r2(q.first[1][0])}" y2="${r2(q.first[1][1])}" stroke="#5d4a36" stroke-width=".07"/>`; // prettier-ignore
    }
    // … and what stands in the parts of a large plot
    for (const q of (D.ausbau && D.ausbau.sachen) || []) {
      if (q.bau) s += schatten(q.P);
      if (q.flaeche && !q.flach) {
        s += `<polygon points="${pt(GBFORM.kurve(q.flaeche, true, 0.4))}" fill="${q.farbe}" stroke="#7fa857" stroke-width=".12"/>`; // prettier-ignore
        continue;
      }
      s += q.rund ? `<circle cx="${r2(q.x)}" cy="${r2(q.y)}" r="${r2(q.w / 2)}" fill="${q.farbe || FARBE.bau}" stroke="#5d4a36" stroke-width=".07"/>` : `<polygon points="${pt(q.P)}" fill="${q.farbe || FARBE.bau}" stroke="#5d4a36" stroke-width="${q.bau ? 0.09 : 0.05}"/>`; // prettier-ignore
      if (q.bau) s += `<line x1="${r2((q.P[0][0] + q.P[3][0]) / 2)}" y1="${r2((q.P[0][1] + q.P[3][1]) / 2)}" x2="${r2((q.P[1][0] + q.P[2][0]) / 2)}" y2="${r2((q.P[1][1] + q.P[2][1]) / 2)}" stroke="#5d4a36" stroke-width=".07"/>`; // prettier-ignore
    }
    // … and what stands in a garden that is drawn to the centimetre (entwurf_vorn.js): lines first, what is overhead last
    const klein = D.klein || { sachen: [], linien: [] };
    for (const q of klein.linien) if (!q.luft) s += ENTZEICHNER.linienbild(q);
    for (const q of klein.sachen) if (!q.ueber) s += (q.bau ? schatten(q.P) : '') + ENTZEICHNER.bild(q);
    for (const q of D.moebel || []) s += q.r ? `<circle cx="${r2(q.x)}" cy="${r2(q.y)}" r="${q.r}" fill="${q.farbe || '#8a6a48'}" stroke="#5d4a36" stroke-width=".05"/>` : `<polygon points="${pt(q.P)}" fill="${q.farbe || '#a07c55'}" stroke="#5d4a36" stroke-width=".05"/>`; // prettier-ignore
    s += BALKEN.join('');
    for (const q of klein.sachen) if (q.ueber) s += ENTZEICHNER.bild(q);
    for (const q of klein.linien) if (q.luft) s += ENTZEICHNER.linienbild(q);
    s += '</g>';
    for (const q of L.site.buildings || []) s += schatten(q.foot) + `<polygon points="${pt(q.foot)}" fill="${FARBE.haus}" stroke="#6f6a63" stroke-width=".14"/>`; // prettier-ignore
    for (const q of L.site.reserve || []) s += `<polygon points="${pt(q.foot)}" fill="${FARBE.wasser}" stroke="#4f8fb5" stroke-width=".12"/>`; // prettier-ignore
    const krone = (x, y, r, farbe, i, neu, zart) => {
      let t = `<circle cx="${r2(x + (zart ? 0.2 : 0.4))}" cy="${r2(y + (zart ? 0.16 : 0.32))}" r="${r2(r)}" fill="#1f3018" fill-opacity="${zart ? '.1' : '.17'}"/>`;
      const n = Math.max(7, Math.round(r * 5));
      let P = '';
      for (let a = 0; a < n; a++) {
        const z = r * (0.88 + 0.16 * zufall(a, i));
        P += (a ? ' ' : '') + r2(x + z * Math.cos((a / n) * 6.283)) + ',' + r2(y + z * Math.sin((a / n) * 6.283));
      }
      t += `<polygon points="${P}" fill="${farbe}" fill-opacity="${zart ? 0.44 : neu ? 0.62 : 0.5}" stroke="${neu ? '#3f6b35' : '#6d7f62'}" stroke-width=".07" stroke-linejoin="round"${neu ? '' : ' stroke-dasharray=".35 .2"'}/><circle cx="${r2(x)}" cy="${r2(y)}" r=".16" fill="#5b4630"/>`; // prettier-ignore
      return t;
    };
    // (stepping stones through a bed of a small garden: the plants close up between them, not over them)
    for (const f of D.flaechen) if (f.tritte && f.eigen) for (const q of f.tritte) s += `<circle cx="${r2(q[0])}" cy="${r2(q[1])}" r=".2" fill="#dcd6ca" stroke="#a09887" stroke-width=".05"/>`; // prettier-ignore
    (L.site.trees || []).forEach((t, i) => (s += krone(t[0], t[1], t[2], '#8fa882', i, false)));
    // (in a small garden one looks through the crown at what lies below it)
    (D.baeume || []).forEach(
      (t, i) =>
        (s += krone(
          t.x,
          t.y,
          t.r,
          t.farbe || '#5f9a4e',
          i + 40,
          true,
          D.nurVorn || D.gezeichnet || t.wozu === 'eingang'
        ))
    );
    s += `<polygon points="${pt(bd)}" fill="none" stroke="#55604a" stroke-width=".16"/>`;
    for (const Z of [...(D.zaun || []), ...D.flaechen.flatMap(f => (f.zaun ? [f.zaun.L] : []))]) s += `<polyline points="${pt(Z)}" fill="none" stroke="#6b4a2b" stroke-width=".2" stroke-dasharray=".12 .5" stroke-linecap="round"/>`; // prettier-ignore
    if (L.gate) s += `<circle cx="${r2(L.gate[0])}" cy="${r2(L.gate[1])}" r=".45" fill="#fff" stroke="#55604a" stroke-width=".14"/>`; // prettier-ignore
    s += '</g>';
    if (o.namen !== false) {
      // (where the picture is turned, its words are not: places in the picture, x to the right, y upwards)
      const [u0, u1, v0, v1] = quer ? [-y1, -y0, x0, x1] : schief || [x0, x1, y0, y1],
        gr = Math.max(D.nurVorn ? 0.46 : 0.62, (u1 - u0) / 52),
        U = ENTNAMEN.dreher(dreh),
        wort = (x, y, t, k = 1) => `<text x="${r2(x)}" y="${r2(-y)}" font-size="${r2(gr * k)}" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="600" fill="#23301d" stroke="#fff" stroke-width="${r2(gr * 0.22)}" stroke-opacity=".85" paint-order="stroke">${esc(t)}</text>`; // prettier-ignore
      for (const P of Object.values(o.zeichen || {}))
        for (const p of P || []) s += `<circle cx="${r2(U(p)[0])}" cy="${r2(-U(p)[1])}" r="${r2(gr * 0.55)}" fill="#c4562f" stroke="#fff" stroke-width="${r2(gr * 0.16)}"/>`; // prettier-ignore
      // (the scale in the one corner and the arrow in the other stay free of names)
      const belegt = [[u0 + 3.5, v0 + 1.2 + gr * 0.4, 2.8, 0.5 + gr * 0.45], [u1 - 1.6, v1 - 3.3, 0.9, 2.2]]; // prettier-ignore
      for (const q of ENTNAMEN.setze(D, { gr, rahmen: [u0, u1, v0, v1], dreh, belegt, zeichen: o.zeichen, beetnamen: o.beetnamen })) s += wort(q.x, q.y, q.t, q.k); // prettier-ignore
      // five metres and north
      s += `<g transform="translate(${r2(u0 + 1)} ${r2(-v0 - 1)})"><path d="M0 0H5" stroke="#23301d" stroke-width=".18"/><path d="M0 -.3V.3M5 -.3V.3" stroke="#23301d" stroke-width=".12"/><text x="2.5" y="-.5" font-size="${r2(gr * 0.85)}" text-anchor="middle" font-family="system-ui,sans-serif" fill="#23301d">5 m</text></g>`; // prettier-ignore
      s += `<g transform="translate(${r2(u1 - 1.6)} ${r2(-v1 + 2.4)})"><path${dreh ? ` transform="rotate(${-dreh})"` : ''} d="M0 1.2L0 -1.2M-.45 -.5L0 -1.2L.45 -.5" fill="none" stroke="#23301d" stroke-width=".16"/><text y="2.3" font-size="${r2(gr * 0.9)}" text-anchor="middle" font-family="system-ui,sans-serif" fill="#23301d">N</text></g>`; // prettier-ignore
    }
    return s + '</svg>';
  }
  // the plot as it is today: grass, houses, trees, what is paved
  function heute(L, o = {}) {
    const F = [
      ...(L.site.belag || []).map(b => ({ art: 'bestand', name: '', P: b.P.map(p => [p[0], p[1], 1]) })), // prettier-ignore
      ...(L.site.wege || []).map(w => ({ art: 'bestand', name: '', linie: w.L, dicht: w.L, b: w.b || 1.2 })),
    ];
    return plan({ K: null, L, flaechen: F }, { titel: 'Das Grundstück heute', grund: '#bfd198', ...o });
  }
  return { plan, heute, FARBE, BELAG };
})();
