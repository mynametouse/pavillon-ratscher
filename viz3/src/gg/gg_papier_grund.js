// ===================== planer/schoenheit 8: the property itself on paper (GGPAPIERGRUND, pure) =====================
// One sheet with the land as it is today: a map with the length of every side, what is known of its size, its things, its climate, soil and water, the year there month by month, and
// where the sun rises and sets round it. After it what holds there, how far from the border one plants, and what no map knows, as a list to tick off.
// D.grund comes from the page around it (GGPAPIER.mit.grund; without it there are no such sheets):
//   { teile: [{ id, titel, zeilen: [{ was, text, art, quelle?, links? }] }], art: { amtlich: 'amtlich' … }, klima: { regen, sonne, frostfrei, spaet } | null,
//     sonne: { juni: { auf, unter }, dezember: { … }, breite } (minutes of the day, degrees), karte: grund/karte/lageplan.js }
//   GGPAPIERGRUND.karte(D, B)     the map → svg, millimetres on the paper; B: { m, x0, y0, x1, y1 } as in gg_papier_plan.js
//   GGPAPIERGRUND.jahr(klima)     sun, rain and frost month by month → svg            .kompass(D)   where the sun rises and sets → svg
//   GGPAPIERGRUND.blatt(D)        → { m, html }: the inside of the sheet and the scale of its map            .regeln(D) → html of the strip after it ('': nothing known)
import { GGPAPIERREIN as R } from './gg_papier_rein.js';
import { GGPAPIERPLAN as P } from './gg_papier_plan.js';
export const GGPAPIERGRUND = (() => {
  const { min, max, abs, hypot, atan2, ceil, round, sqrt, sin, cos, acos, PI } = Math,
    TINTE = '#23241f',
    LEISE = '#5f635a',
    W = 186,
    H = 246,
    esc = P.esc,
    f = v => +v.toFixed(2);
  const text = (x, y, t, o = {}) =>
    `<text x="${f(x)}" y="${f(y)}"${o.dreh ? ` transform="rotate(${f(o.dreh)} ${f(x)} ${f(y)})"` : ''} dy=".35em" text-anchor="${o.an || 'middle'}" font-size="${o.gr || 2.3}" fill="${o.farbe || TINTE}"${o.fett ? ' font-weight="600"' : ''}${o.hof ? ` stroke="${o.hofFarbe || '#fff'}" stroke-width="${o.hof}" stroke-linejoin="round" paint-order="stroke"` : ''}>${esc(t)}</text>`; // prettier-ignore
  const lesbar = w => (w > 90.01 ? w - 180 : w <= -89.99 ? w + 180 : w);
  // two colours, a of the first
  const misch = (c, d, a) => '#' + [1, 3, 5].map(i => round(parseInt(c.slice(i, i + 2), 16) * a + parseInt(d.slice(i, i + 2), 16) * (1 - a)).toString(16).padStart(2, '0')).join(''); // prettier-ignore

  // ---------------- the map ----------------
  const FLAECHE = { rasen: '#e7eed9', garten: '#e7eed9', wiese: '#e4edd3', park: '#e2ecd2', wald: '#d5e1c5', gehoelz: '#d5e1c5', acker: '#f0eadb', beet: '#dde6cd', sand: '#f3ead6' }, // prettier-ignore
    HART = '#e3e2da',
    LAND = '#f1f3eb';
  // how much of the land around the property is on it
  const saum = (b, h) => max(7, 0.16 * max(b, h));
  function rahmen(D, w, h) {
    const K = R.kasten(D),
      [x0, y0, x1, y1] = K,
      s = saum(x1 - x0, y1 - y0),
      m = R.massstab(x1 - x0 + 2 * s, y1 - y0 + 2 * s, w, h, R.BILD),
      [cx, cy, b, t] = [(x0 + x1) / 2, (y0 + y1) / 2, (w * m) / 2000, (h * m) / 2000];
    return { m, x0: cx - b, x1: cx + b, y0: cy - t, y1: cy + t };
  }
  function karte(D, B, id = 'gp-lage') {
    const K = D.grund.karte,
      k = 1000 / B.m,
      X = x => (x - B.x0) * k,
      Y = y => (B.y1 - y) * k,
      w = (B.x1 - B.x0) * k,
      h = (B.y1 - B.y0) * k,
      zug = L => 'M' + L.map(p => f(X(p[0])) + ' ' + f(Y(p[1]))).join('L'),
      pfad = L => zug(L) + 'Z',
      da = L => L.some(p => p[0] > B.x0 && p[0] < B.x1 && p[1] > B.y0 && p[1] < B.y1) || (max(...L.map(p => p[0])) > B.x0 && min(...L.map(p => p[0])) < B.x1 && max(...L.map(p => p[1])) > B.y0 && min(...L.map(p => p[1])) < B.y1), // prettier-ignore
      strich = (L, c, b, mehr = '') => `<path d="${zug(L)}" fill="none" stroke="${c}" stroke-width="${f(max(0.12, b))}" stroke-linejoin="round" stroke-linecap="round"${mehr}/>`; // prettier-ignore
    let s = '';
    const wasser = e => {
      for (const q of K.wasser.filter(q => q.eigen === e))
        if (q.L && da(q.L)) s += strich(q.L, '#a9c6d6', q.b * k) + strich(q.L, '#d3e4ec', q.b * k - 0.36);
        else if (q.P && da(q.P)) s += `<path d="${pfad(q.P)}" fill="#d3e4ec" stroke="#a9c6d6" stroke-width=".18"/>`;
    };
    // what lies round it, pale
    const boden = e => {
      for (const q of K.flaechen) if (q.eigen === e && da(q.P)) s += `<path d="${pfad(q.P)}" fill="${FLAECHE[q.art] || HART}"${FLAECHE[q.art] ? '' : ' stroke="#cbccc0" stroke-width=".14"'}/>`; // prettier-ignore
      const L = K.wege.filter(q => q.eigen === e && da(q.L || q.P)),
        c = e ? ['#cbc8ba', '#eeece4'] : ['#d3d6ca', '#fff'];
      for (const i of [0, 1])
        for (const q of L)
          if (q.L) s += strich(q.L, c[i], q.b * k - i * 0.36);
          else s += i ? `<path d="${pfad(q.P)}" fill="${c[1]}"/>` : `<path d="${pfad(q.P)}" fill="none" stroke="${c[0]}" stroke-width=".36"/>`; // prettier-ignore
    };
    const linien = e => {
      for (const q of K.linien)
        if (q.eigen === e && da(q.L))
          if (q.typ === 'hecke') s += strich(q.L, e ? '#7f9a5b' : '#c0ccae', q.b * k) + strich(q.L, e ? '#a4bd80' : '#d3dcc5', q.b * k - 0.4); // prettier-ignore
          else if (q.typ === 'mauer') s += strich(q.L, e ? '#7d7f76' : '#c3c5ba', max(0.35, q.b * k));
          else s += strich(q.L, e ? '#8a8e83' : '#c9ccc0', 0.16) + strich(q.L, e ? '#8a8e83' : '#c9ccc0', 0.8, ' stroke-dasharray=".12 1.5" stroke-linecap="butt"'); // prettier-ignore
    };
    // a roof in the light from the north-west, a shadow at its foot
    const haeuser = e => {
      const L = K.haeuser.filter(q => q.eigen === e && da(q.P));
      for (const q of L) s += `<path d="${pfad(q.P)}" transform="translate(${e ? '.7 .8' : '.4 .45'})" fill="${TINTE}" fill-opacity="${e ? 0.2 : 0.09}"/>`; // prettier-ignore
      for (const q of L) {
        const farbe = e ? misch(q.farbe, '#ffffff', 0.8) : misch(misch(q.farbe, '#8f9088', 0.45), '#ffffff', 0.42),
          hell = v => (v < 0.55 ? misch(farbe, '#23241f', 1 - (0.55 - v) * (e ? 0.4 : 0.22)) : misch(farbe, '#ffffff', 1 - (v - 0.55) * (e ? 0.55 : 0.4))); // prettier-ignore
        s += `<path d="${pfad(q.P)}" fill="${hell(0.55)}" stroke="${e ? TINTE : '#b7b9ae'}" stroke-width="${e ? 0.42 : 0.16}" stroke-linejoin="round"/>`; // prettier-ignore
        for (const [F, v] of q.D) s += `<path d="${pfad(F)}" fill="${hell(v)}" stroke="${e ? TINTE : '#b7b9ae'}" stroke-opacity="${e ? 0.5 : 0.7}" stroke-width=".1" stroke-linejoin="round"/>`; // prettier-ignore
        if (e && q.D.length) s += `<path d="${pfad(q.P)}" fill="none" stroke="${TINTE}" stroke-width=".42" stroke-linejoin="round"/>`; // prettier-ignore
      }
    };
    const baeume = e => {
      const L = K.baeume.filter(q => q.eigen === e && da([[q.x - q.r, q.y - q.r], [q.x + q.r, q.y + q.r]])).sort((a, b) => a.h - b.h); // prettier-ignore
      for (const q of L) {
        const [x, y, r] = [X(q.x), Y(q.y), max(0.7, q.r * k)];
        if (e) s += `<circle cx="${f(x + r * 0.16)}" cy="${f(y + r * 0.2)}" r="${f(r)}" fill="${TINTE}" fill-opacity=".1"/>`; // prettier-ignore
        s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${e ? 'url(#gp-krone)' : '#b9c7a4'}" fill-opacity="${e ? 0.86 : 0.42}" stroke="${e ? '#55733a' : '#9dac87'}" stroke-width="${e ? 0.2 : 0.12}"/>`; // prettier-ignore
        if (e) s += `<circle cx="${f(x)}" cy="${f(y)}" r=".34" fill="#33471f"/>`;
      }
    };
    boden(false);
    wasser(false);
    linien(false);
    haeuser(false);
    baeume(false);
    // the property itself
    const G = D.grenze;
    if (G.length > 2) s += `<path d="${pfad(G)}" fill="#dce8c8"/>`;
    s += `<g clip-path="url(#${id}-g)">`;
    boden(false);
    wasser(false);
    s += '</g>';
    boden(true);
    wasser(true);
    for (const q of K.hoehen) if (q.P.length > 1) s += `<path d="${zug(q.P)}${q.zu ? 'Z' : ''}" fill="none" stroke="#a9845a" stroke-width="${q.haupt ? 0.26 : 0.13}" stroke-linejoin="round"/>`; // prettier-ignore
    linien(true);
    haeuser(true);
    baeume(true);
    if (G.length > 2) s += `<path d="${pfad(G)}" fill="none" stroke="#fff" stroke-width="1.3" stroke-opacity=".75" stroke-linejoin="round"/><path d="${pfad(G)}" fill="none" stroke="${TINTE}" stroke-width=".55" stroke-linejoin="round"/>`; // prettier-ignore
    // the length of every side, outside, and the corners where one bends into the next
    const Z = R.zettel(),
      um = G.reduce((a, p, i) => ((q) => a + p[0] * q[1] - q[0] * p[1])(G[(i + 1) % G.length]), 0) > 0 ? 1 : -1; // prettier-ignore
    let worte = '';
    G.forEach((a, i) => {
      const b = G[(i + 1) % G.length],
        l = hypot(b[0] - a[0], b[1] - a[1]);
      if (l * k > 2) s += `<circle cx="${f(X(a[0]))}" cy="${f(Y(a[1]))}" r=".72" fill="#fff" stroke="${TINTE}" stroke-width=".3"/>`; // prettier-ignore
      if (l * k < 11) return;
      const n = [((b[1] - a[1]) / l) * um, (-(b[0] - a[0]) / l) * um],
        x = X((a[0] + b[0]) / 2) + n[0] * 2.7,
        y = Y((a[1] + b[1]) / 2) - n[1] * 2.7,
        dreh = lesbar((atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / PI),
        q = abs(dreh) > 45 ? [1.5, 5] : [5, 1.5];
      if (x < 2 || x > w - 2 || y < 2 || y > h - 2) return;
      worte += text(x, y, R.de(l, 1) + ' m', { gr: 2.7, fett: true, dreh, hof: 0.9, hofFarbe: '#f7f8f3' });
      Z.dazu([x - q[0], y - q[1], x + q[0], y + q[1]]);
    });
    // names, then how high the trees are, then the heights of the land: each only where there is room for it
    for (const q of K.haeuser.filter(q => q.eigen && q.name)) {
      const [x0, x1, y0, y1] = [min(...q.P.map(p => X(p[0]))), max(...q.P.map(p => X(p[0]))), min(...q.P.map(p => Y(p[1]))), max(...q.P.map(p => Y(p[1])))], // prettier-ignore
        [x, y, b] = [(x0 + x1) / 2, (y0 + y1) / 2, q.name.length * 1.35];
      if (x1 - x0 < b * 0.8 && y1 - y0 < b * 0.8) continue;
      worte += text(x, y, q.name, { gr: 2.6, fett: true, hof: 0.9, dreh: x1 - x0 < b && y1 - y0 > x1 - x0 ? -90 : 0 });
      Z.dazu([x - b / 2, y - 1.6, x + b / 2, y + 1.6]);
    }
    for (const q of K.baeume
      .filter(q => q.eigen && !q.busch && q.h >= 3)
      .sort((a, b) => b.h - a.h)
      .slice(0, 24)) {
      const [x, y] = [X(q.x), Y(q.y)],
        p = Z.frei ? Z.frei([[x, y + 2.4], [x, y - 2.4], [x + 4, y], [x - 4, y]].map(([x, y]) => ({ x, y, k: [x - 2.6, y - 1.2, x + 2.6, y + 1.2] }))) : null; // prettier-ignore
      if (p) worte += text(p.x, p.y, round(q.h) + ' m', { gr: 2.1, farbe: '#33471f', hof: 0.6, hofFarbe: '#e6efd8' });
    }
    const viele = K.hoehen.filter(q => q.haupt).length > 3;
    for (const q of K.hoehen) {
      if ((!q.haupt && viele) || q.P.length < 6) continue;
      const Q = [];
      for (let j = 1; j < 24; j++) {
        const i = max(1, min(q.P.length - 2, round((q.P.length * j) / 24))),
          [x, y] = [X(q.P[i][0]), Y(q.P[i][1])];
        if (x > 5 && x < w - 5 && y > 4 && y < h - 4) Q.push({ x, y, i, k: [x - 2.8, y - 1.5, x + 2.8, y + 1.5] });
      }
      const b = Z.beste(Q.sort((a, b) => abs(a.i - q.P.length / 2) - abs(b.i - q.P.length / 2)));
      if (b) ((u, v) => (worte += text(b.x, b.y, R.de(q.z, 2).replace(/,?0+$/, ''), { gr: 2, farbe: '#80602f', hof: 0.8, hofFarbe: '#eef2e4', dreh: lesbar((atan2(-(v[1] - u[1]), v[0] - u[0]) * 180) / PI) })))(q.P[b.i - 1], q.P[b.i + 1]); // prettier-ignore
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" class="gp-lage" viewBox="0 0 ${f(w)} ${f(h)}" style="width:${f(w)}mm;height:${f(h)}mm"><defs><clipPath id="${id}"><rect width="${f(w)}" height="${f(h)}" rx="1.2"/></clipPath><clipPath id="${id}-g">${G.length > 2 ? `<path d="${pfad(G)}"/>` : ''}</clipPath><radialGradient id="gp-krone" cx=".36" cy=".32" r=".8"><stop offset="0" stop-color="#b4cd8c"/><stop offset=".6" stop-color="#8fb064"/><stop offset="1" stop-color="#76984e"/></radialGradient></defs><g clip-path="url(#${id})"><rect width="${f(w)}" height="${f(h)}" fill="${LAND}"/>${s}${worte}</g></svg>`; // prettier-ignore
  }

  // ---------------- the year there ----------------
  const TAGE = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365],
    MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'], // prettier-ignore
    tagNr = s => ((m, d) => TAGE[m - 1] + d)(...String(s).split('-').map(Number)),
    datum = s => ((m, d) => `${d}. ${MONATE[m - 1]}`)(...String(s).split('-').map(Number));
  function jahr(K, b = 90) {
    if (!K || !Array.isArray(K.regen) || !Array.isArray(K.sonne)) return '';
    const links = 13,
      w = (b - links) / 12,
      mitte = i => links + (i + 0.5) * w,
      viel = max(80, ...K.regen),
      zeile = (y, t, k) => text(0, y, t, { an: 'start', gr: 2.75, fett: true }) + text(0, y + 3.1, k, { an: 'start', gr: 2.1, farbe: LEISE }); // prettier-ignore
    let s = '';
    for (let i = 0; i < 12; i += 2) s += `<rect x="${f(links + i * w)}" y="0" width="${f(w)}" height="38" fill="#f4f5ef"/>`; // prettier-ignore
    MONATE.forEach((m, i) => (s += text(mitte(i), 2.4, m[0], { gr: 2.4, farbe: LEISE })));
    // the sun: as large as there are hours
    s += zeile(8, 'Sonne', 'Std. am Tag');
    K.sonne.forEach((v, i) => {
      s += `<circle cx="${f(mitte(i))}" cy="8.2" r="${f(0.55 + sqrt(v / 8) * 2)}" fill="${misch('#f2b632', '#f7dc9a', max(0.15, min(1, v / 7)))}"/>`;
      s += text(mitte(i), 12.7, R.de(v, 1).replace(/,0$/, ''), { gr: 2.1 });
    });
    // the rain
    s += zeile(21, 'Regen', 'mm im Monat');
    K.regen.forEach((v, i) => {
      const h = (v / viel) * 9;
      s += `<rect x="${f(mitte(i) - w * 0.31)}" y="${f(27.4 - h)}" width="${f(w * 0.62)}" height="${f(h)}" rx=".5" fill="#8fb3c7"/>`;
      s += text(mitte(i), 27.4 - h - 1.7, round(v), { gr: 2.1 });
    });
    // frost: the days between which there is none
    if (Array.isArray(K.frostfrei) && K.frostfrei.length === 2) {
      const x = t => links + ((tagNr(t) - 0.5) / 365) * (b - links),
        [a, z] = K.frostfrei.map(x),
        c = K.spaet ? x(K.spaet) : a;
      s += zeile(31.8, 'Frost', '');
      s += `<rect x="${links}" y="30" width="${f(b - links)}" height="3.6" rx=".6" fill="#cfdee8"/><rect x="${f(a)}" y="30" width="${f(z - a)}" height="3.6" fill="#dbe8c4"/><rect x="${f(c)}" y="30" width="${f(z - c)}" height="3.6" fill="#b9d08f"/>`; // prettier-ignore
      s += text((c + z) / 2, 31.8, 'meist ohne Frost', { gr: 2.1, farbe: '#33471f' });
      s += `<path d="M${f(a)} 30v4.6M${f(z)} 30v4.6" stroke="${TINTE}" stroke-width=".2"/>` + text(a, 36.2, datum(K.frostfrei[0]), { gr: 2.1 }) + text(z, 36.2, datum(K.frostfrei[1]), { gr: 2.1 }); // prettier-ignore
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" class="gp-klima" viewBox="0 0 ${f(b)} 38" style="width:${f(b)}mm;height:38mm">${s}</svg>`;
  }

  // ---------------- where the sun rises and sets ----------------
  const uhr = m => `${Math.floor(round(m) / 60)}:${String(round(m) % 60).padStart(2, '0')}`,
    // from the north to the east, in radians: where the sun rises when it stands d degrees over the equator
    aufgang = (breite, d) => {
      const q = sin((d * PI) / 180) / cos((breite * PI) / 180);
      return abs(q) >= 1 ? null : acos(q);
    };
  function kompass(D, b = 42) {
    const S = D.grund.sonne;
    if (!S || !(abs(S.breite) < 66)) return '';
    const c = b / 2,
      sued = S.breite >= 0 ? 1 : -1,
      auf = (a, r) => [c + sin(a) * r, c - cos(a) * r],
      // from where it rises over noon to where it sets, as a ring from r to s
      ring = (a, r, s, farbe) => {
        const z = 2 * PI - a,
          gross = sued * (z - a) > sued * PI ? 1 : 0,
          [p, q, u, v] = [auf(a, s), auf(z, s), auf(z, r), auf(a, r)],
          k = sued > 0 ? [1, 0] : [0, 1];
        return `<path d="M${p.map(f)}A${s} ${s} 0 ${sued > 0 ? gross : 1 - gross} ${k[0]} ${q.map(f)}L${u.map(f)}A${r} ${r} 0 ${sued > 0 ? gross : 1 - gross} ${k[1]} ${v.map(f)}Z" fill="${farbe}"/>`; // prettier-ignore
      };
    const [js, ds] = sued > 0 ? [23.44, -23.44] : [-23.44, 23.44], // (summer is June in the north, December in the south)
      [j, d] = [aufgang(S.breite, js), aufgang(S.breite, ds)];
    if (j === null || d === null) return '';
    let s = `<circle cx="${c}" cy="${c}" r="${f(c - 2.6)}" fill="#f4f5ef"/>` + ring(j, c - 6.4, c - 2.6, '#f4c64f') + ring(d, c - 10.6, c - 6.8, '#e98b4a'); // prettier-ignore
    // the property in the middle, its houses in it: which wall gets the sun and when
    const G = D.grenze,
      K = R.kasten(D),
      k = (2 * (c - 12.2)) / max(1, hypot(K[2] - K[0], K[3] - K[1])),
      pfad = L => 'M' + L.map(p => [f(c + (p[0] - (K[0] + K[2]) / 2) * k), f(c - (p[1] - (K[1] + K[3]) / 2) * k)].join(' ')).join('L') + 'Z'; // prettier-ignore
    s += `<path d="${pfad(G)}" fill="#dce8c8" stroke="${TINTE}" stroke-width=".3" stroke-linejoin="round"/>`;
    for (const h of D.haus) if (!h.nachbar) s += `<path d="${pfad(h.P)}" fill="#5f635a"/>`;
    for (const [t, a] of [['N', 0], ['O', PI / 2], ['S', PI], ['W', 1.5 * PI]]) ((p) => (s += text(p[0], p[1], t, { gr: 2.6, fett: true })))(auf(a, c - 1.2)); // prettier-ignore
    return `<svg xmlns="http://www.w3.org/2000/svg" class="gp-kompass" viewBox="0 0 ${b} ${b}" style="width:${b}mm;height:${b}mm">${s}</svg>`;
  }

  // ---------------- the lines ----------------
  const teil = (D, id) => D.grund.teile.find(t => t.id === id && t.zeilen.length),
    // whose word it is: „amtlich, © GDI-Th“
    herkunft = (D, z) => [D.grund.art[z.art] || '', z.quelle || ''].filter(Boolean).join(', '),
    li = (D, z) => `<li><b>${esc(z.was)}</b> ${esc(z.text)} <small>${esc(herkunft(D, z))}</small></li>`,
    liste = (D, t) => `<h3>${esc(t.titel)}</h3><ul class="gp-fakten">${t.zeilen.map(z => li(D, z)).join('')}</ul>`,
    // how high a part gets in a column b millimetres wide
    hoch = (D, t, b) => (t ? 8 + t.zeilen.reduce((s, z) => s + ceil((z.was.length * 1.12 + z.text.length + herkunft(D, z).length * 0.92 + 3) / (b * 0.735)) * 3.72 + 1.25, 0) : 0); // prettier-ignore
  function blatt(D) {
    const T = id => teil(D, id),
      S = D.grund.sonne,
      sonne = T('wetter') && T('wetter').zeilen.find(z => z.was === 'Sonne'),
      wetter = T('wetter') && { ...T('wetter'), zeilen: T('wetter').zeilen.filter(z => z !== sonne) },
      rund = kompass(D),
      bild = jahr(D.grund.klima),
      legende = S
        ? `<p><i style="background:#f4c64f"></i>21. Juni: ${uhr(S.juni.auf)} bis ${uhr(S.juni.unter)} Uhr</p><p><i style="background:#e98b4a"></i>21. Dezember: ${uhr(S.dezember.auf)} bis ${uhr(S.dezember.unter)} Uhr</p>`
        : '',
      B = (W - 6) / 2,
      // left what the land is, right what the sky does to it
      links = ['grund', 'bestand', 'boden'].map(T).filter(Boolean),
      hl = links.reduce((s, t) => s + hoch(D, t, B), 0),
      hr = (wetter ? hoch(D, wetter, B) : 0) + (bild ? 42 : 0) + (rund ? 46 : 0),
      // (the map takes what is left; what does not fit any more goes on after the sheet: gg_papier_blatt.js umbruch)
      raum = max(84, min(150, H - max(hl, hr) - 6)),
      F = rahmen(D, W, raum);
    return {
      m: F.m,
      html: `${karte(D, F)}<div class="gp-zwei"><div>${links.map(t => liste(D, t)).join('')}</div><div>${wetter || bild ? `<h3>${esc((wetter || { titel: 'Klima' }).titel)}</h3>` : ''}${bild}${wetter ? `<ul class="gp-fakten">${wetter.zeilen.map(z => li(D, z)).join('')}</ul>` : ''}${rund ? `<div class="gp-sonne">${rund}<div><h3>Wo die Sonne steht</h3>${legende}${sonne ? `<p>${esc(sonne.text)}</p>` : ''}</div></div>` : ''}</div></div>`, // prettier-ignore
    };
  }
  function regeln(D) {
    const [gilt, abstand, offen] = ['gilt', 'abstand', 'offen'].map(id => teil(D, id)),
      wo = z => (z.links || []).map(l => l.wo).filter(Boolean),
      tafel = t => `<h3>${esc(t.titel)}</h3><table class="mat gp-regel"><colgroup><col style="width:36mm"><col><col style="width:44mm"></colgroup><tbody>${t.zeilen.map(z => `<tr><td><b>${esc(z.was)}</b></td><td>${esc(z.text)}</td><td class="leise">${esc(z.quelle || (z.art === 'gesetz' ? '' : D.grund.art[z.art] || ''))}${wo(z).length ? `<br>${esc(wo(z).join(', '))}` : ''}</td></tr>`).join('')}</tbody></table>`; // prettier-ignore
    if (!gilt && !abstand && !offen) return '';
    return `${gilt || abstand ? `<h2>${esc(gilt ? gilt.titel : abstand.titel)}</h2><p>Aus amtlichen Karten und Gesetzen, als Hinweis und nicht als Zusage: Es gilt das Gesetz, und die Gemeinde kann mehr verlangen.</p>` : ''}${gilt ? tafel(gilt).replace(/^<h3>.*?<\/h3>/, '') : ''}${abstand ? tafel(abstand) : ''}${offen ? `<h2>${esc(offen.titel)}</h2><p>Zum Abhaken: wer es weiß und was man fragt.</p><ul class="gp-frag">${offen.zeilen.map(z => `<li><i></i><b>${esc(z.was)}</b><span>${esc(z.text)}${wo(z).length ? ` <small>${esc(wo(z).join(', '))}</small>` : ''}</span></li>`).join('')}</ul>` : ''}`; // prettier-ignore
  }
  const CSS = `.gp-lage{margin-bottom:5mm}.gp-zwei{display:flex;gap:6mm}.gp-zwei>div{flex:1 1 0;min-width:0}
.gp-zwei h3{margin:0 0 1.1mm;padding-bottom:.8mm;border-bottom:.25mm solid #23241f}
.gp-fakten{list-style:none;margin:0 0 4.4mm;padding:0;font-size:8.3pt;line-height:1.27}.gp-fakten li{margin:0 0 .45mm;break-inside:avoid}.gp-fakten small{font-size:7.3pt;color:#5f635a}
.gp-klima{margin:1.6mm 0 2mm}.gp-sonne{display:flex;gap:4mm;align-items:flex-start}.gp-sonne>div{flex:1;min-width:0;font-size:8.3pt;line-height:1.3}.gp-sonne p{margin:0 0 .9mm}.gp-sonne i{display:inline-block;width:2.6mm;height:2.6mm;margin-right:1.5mm;border-radius:50%;vertical-align:-.3mm}
.gp-regel td{padding-top:.95mm;padding-bottom:.95mm;font-size:8.4pt;line-height:1.32}.gp-regel td.leise{font-size:7.6pt}
.gp-frag{list-style:none;margin:0 0 8mm;padding:0}.gp-frag li{display:flex;gap:2.6mm;align-items:baseline;padding:1mm 0;border-bottom:.18mm solid #dcdfd5;font-size:8.4pt;line-height:1.32;break-inside:avoid}.gp-frag i{flex:none;width:3mm;height:3mm;border:.25mm solid #23241f;border-radius:.5mm;transform:translateY(.45mm)}.gp-frag b{flex:0 0 34mm}.gp-frag span{flex:1}.gp-frag small{font-size:7.6pt;color:#5f635a}`; // prettier-ignore
  return { karte, rahmen, jahr, kompass, blatt, regeln, CSS };
})();
window.GGPAPIERGRUND = GGPAPIERGRUND;
