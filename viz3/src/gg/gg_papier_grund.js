// ===================== planer: the property itself on paper (GGPAPIERGRUND, pure) =====================
// One sheet for whoever plans a garden or has it built: a map of today, coloured by the hours of sun, with the length of every side, the lie of the land, the trees and the narrowest
// place on the way in. Below it what follows from that, what to draw in by hand, and whom to ask before. All words come with the numbers (grund/karte/lage_worte.js).
// D.grund comes from the page around it (GGPAPIER.mit.grund, made by grund/karte/lage_blatt.js; without it there is no such sheet):
//   { plan: LAGEPLAN.aus, sonne: LAGESONNE.karte, himmel: [{ az, was }], weg: LAGEZUGANG.weg, strasse: { L, b, name } | null, nass: [{ umriss, loecher? }], worte: LAGEWORTE.blatt,
//     u?: puts a text into another language. Here and not on the page, as everywhere else: how wide the words are decides how the sheet is set }
//   GGPAPIERGRUND.blatt(D)            → { m, wo: 'unter' | 'neben' | 'seite', html }: the inside of the sheet and the scale of its map
//   GGPAPIERGRUND.karte(D, B)         the map → svg, millimetres on the paper; B: { m, x0, y0, x1, y1 } as in gg_papier_plan.js
//   GGPAPIERGRUND.zeilen(L, b, pt)    how many lines the pieces L [[words, bold] …] take in b millimetres        .FARBE: the five tints, the longest sun first
//   GGPAPIERGRUND.passe(doc)          in the window, before it is cut into sheets: makes the words fit where the browser has to set them in another typeface
import { GBFORM } from '../gbau/gb_form.js';
import { GGPAPIERREIN as R } from './gg_papier_rein.js';
import { GGPAPIERPLAN as P } from './gg_papier_plan.js';
export const GGPAPIERGRUND = (() => {
  const { min, max, abs, hypot, atan2, ceil, round, sin, cos, tan, PI } = Math,
    TINTE = '#23241f',
    LEISE = '#5f635a',
    BAND = '#a86a12', // (what one measures: as on the staking sheet)
    ERDE = '#80602f',
    W = 186,
    H = 246,
    FARBE = ['#fdf3c6', '#f1eab4', '#dadfa6', '#b3c59c', '#8ba38d'],
    esc = P.esc,
    f = v => +v.toFixed(2);
  // ---------------- how wide words are ----------------
  // IBM Plex Sans, in hundredths of the size of the type
  const BREIT = { 24: " \u00a0'’", 26: 'ijl.,', 29: ':;!|', 33: 'f()/', 36: 'tr²³', 40: 'I-', 48: 'z?„“”°sv', 52: 'cykxJLaägeoöF', 58: 'hnuübdpqESZTY–§PV×−', 64: 'CKßAÄRBXD', 71: 'UÜGHNOQÖ&w', 88: 'mMW%€' }, // prettier-ignore
    WEIT = new Map(Object.entries(BREIT).flatMap(([w, Z]) => [...Z].map(z => [z, w / 100])));
  const breit = (t, fett) => [...String(t)].reduce((s, z) => s + (WEIT.get(z) || 0.6), 0) * (fett ? 1.045 : 1);
  function zeilen(L, b, pt) {
    const voll = b / (pt * 0.3528);
    let [n, x] = [1, 0];
    for (const [t, fett] of L)
      for (const w of String(t || '')
        .split(/ +/)
        .filter(Boolean)) {
        const v = breit(w, fett);
        if (x && x + 0.24 + v > voll) [n, x] = [n + 1, 0];
        x += v + (x ? 0.24 : 0);
      }
    return n;
  }
  // two colours, a of the first
  const misch = (c, d, a) => '#' + [1, 3, 5].map(i => round(parseInt(c.slice(i, i + 2), 16) * a + parseInt(d.slice(i, i + 2), 16) * (1 - a)).toString(16).padStart(2, '0')).join(''), // prettier-ignore
    lesbar = P.lesbar,
    text = (x, y, t, o = {}) =>
      `<text x="${f(x)}" y="${f(y)}"${o.dreh ? ` transform="rotate(${f(o.dreh)} ${f(x)} ${f(y)})"` : ''} dy=".35em" text-anchor="${o.an || 'middle'}" font-size="${o.gr || 2.3}" fill="${o.farbe || TINTE}"${o.fett ? ' font-weight="600"' : ''} stroke="${o.hof || '#fff'}" stroke-width="${o.weit || 0.8}" stroke-opacity=".82" stroke-linejoin="round" paint-order="stroke">${esc(t)}</text>`; // prettier-ignore

  // the point at a share of the length of a line
  function entlang(L) {
    const S = [0];
    for (let i = 1; i < L.length; i++) S.push(S[i - 1] + hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
    return u => {
      const s = max(0, min(1, u)) * S[S.length - 1],
        i = max(
          1,
          S.findIndex((v, i) => i && v >= s - 1e-9)
        ),
        t = (s - S[i - 1]) / (S[i] - S[i - 1] || 1);
      return [0, 1].map(a => L[i - 1][a] + (L[i][a] - L[i - 1][a]) * t);
    };
  }

  // ---------------- the map ----------------
  const FLAECHE = { rasen: '#e9eedd', garten: '#e9eedd', wiese: '#e6edd8', park: '#e4ecd6', wald: '#d8e2ca', gehoelz: '#d8e2ca', acker: '#f1ecdf', beet: '#e2e9d5', sand: '#f4ecdb' }, // prettier-ignore
    HART = '#e6e5de',
    LAND = '#f2f4ec';
  const RAND = 6.5; // millimetres round the property: the lengths of its sides stand there
  // the largest scale at which it fits on w × h millimetres
  function rahmen(D, w, h) {
    const [x0, y0, x1, y1] = R.kasten(D),
      m = R.massstab(x1 - x0, y1 - y0, w - 2 * RAND, h - 2 * RAND, R.BILD),
      [cx, cy, b, t] = [(x0 + x1) / 2, (y0 + y1) / 2, (w * m) / 2000, (h * m) / 2000];
    return { m, x0: cx - b, x1: cx + b, y0: cy - t, y1: cy + t };
  }
  function karte(D, B, id = 'gp-lage') {
    const { plan: K, sonne: S, himmel, weg, strasse, nass, worte, u: sprich = t => t } = D.grund,
      k = 1000 / B.m,
      X = x => (x - B.x0) * k,
      Y = y => (B.y1 - y) * k,
      w = (B.x1 - B.x0) * k,
      h = (B.y1 - B.y0) * k,
      G = D.grenze,
      zug = L => 'M' + L.map(p => f(X(p[0])) + ' ' + f(Y(p[1]))).join('L'),
      pfad = L => zug(L) + 'Z',
      // … with the corners rounded off: what has no corners in the garden has none on paper
      rund = L => ((Q) => 'M' + Q[0].map(f).join(' ') + Q.map((q, i) => ((p, n) => `Q${f(X(p[0]))} ${f(Y(p[1]))} ${n.map(f).join(' ')}`)(L[(i + 1) % L.length], Q[(i + 1) % L.length])).join('') + 'Z')(L.map((a, i) => ((b) => [X((a[0] + b[0]) / 2), Y((a[1] + b[1]) / 2)])(L[(i + 1) % L.length]))), // prettier-ignore
      da = (L, r = 0) => max(...L.map(p => p[0])) + r > B.x0 && min(...L.map(p => p[0])) - r < B.x1 && max(...L.map(p => p[1])) + r > B.y0 && min(...L.map(p => p[1])) - r < B.y1, // prettier-ignore
      strich = (L, c, b, mehr = '', ende = 'round') => `<path d="${zug(L)}" fill="none" stroke="${c}" stroke-width="${f(max(0.12, b))}" stroke-linejoin="round" stroke-linecap="${ende}"${mehr}/>`; // prettier-ignore
    let s = '';
    const wasser = e => {
      const [a, b] = e ? ['#7fa5ba', '#c6dde8'] : ['#b4cbd7', '#dbe8ee'];
      for (const q of K.wasser.filter(q => q.eigen === e))
        if (q.L && da(q.L, q.b)) s += strich(q.L, a, q.b * k) + strich(q.L, b, q.b * k - 0.36);
        else if (q.P && da(q.P)) s += `<path d="${pfad(q.P)}" fill="${b}" stroke="${a}" stroke-width=".18"/>`;
    };
    // what lies round it, pale; on the property what is paved, light enough for the sun to show
    const boden = e => {
      for (const q of K.flaechen)
        if (q.eigen === e && da(q.P)) {
          const weich = FLAECHE[q.art];
          s += e
            ? `<path d="${pfad(q.P)}" fill="${weich ? 'none' : '#fff'}" fill-opacity=".58" stroke="#8a8e83" stroke-width="${weich ? 0.14 : 0.2}"${weich ? ' stroke-dasharray=".9 .7"' : ''}/>` // prettier-ignore
            : `<path d="${pfad(q.P)}" fill="${weich || HART}"/>`;
        }
      for (const q of K.wege.filter(q => q.eigen === e && da(q.L || q.P, q.b)))
        if (e) s += q.L ? strich(q.L, '#8a8e83', q.b * k, ' stroke-opacity=".8"', 'butt') + strich(q.L, '#fbfaf3', q.b * k - 0.4, '', 'butt') : `<path d="${pfad(q.P)}" fill="#fff" fill-opacity=".58" stroke="#8a8e83" stroke-width=".2"/>`; // prettier-ignore
      if (e) return;
      const L = K.wege.filter(q => !q.eigen && da(q.L || q.P, q.b));
      for (const i of [0, 1])
        for (const q of L)
          if (q.L) s += strich(q.L, ['#d3d6ca', '#fff'][i], q.b * k - i * 0.36);
          else s += i ? `<path d="${pfad(q.P)}" fill="#fff"/>` : `<path d="${pfad(q.P)}" fill="none" stroke="#d3d6ca" stroke-width=".36"/>`; // prettier-ignore
    };
    const linien = e => {
      for (const q of K.linien)
        if (q.eigen === e && da(q.L))
          if (q.typ === 'hecke') s += strich(q.L, e ? '#6d8a4a' : '#c0ccae', q.b * k) + strich(q.L, e ? '#9ab873' : '#d3dcc5', q.b * k - 0.4); // prettier-ignore
          else if (q.typ === 'mauer') s += strich(q.L, e ? '#6c6e65' : '#c3c5ba', max(0.45, q.b * k), '', 'butt'); // prettier-ignore
          else s += strich(q.L, e ? TINTE : '#c9ccc0', 0.16) + strich(q.L, e ? TINTE : '#c9ccc0', 0.9, ' stroke-dasharray=".2 2"', 'butt'); // prettier-ignore
    };
    // a roof in the light from the north-west, a shadow at its foot
    const haeuser = e => {
      const L = K.haeuser.filter(q => q.eigen === e && da(q.P)),
        rand = e ? TINTE : '#b2b5a9';
      for (const q of L) s += `<path d="${pfad(q.P)}" transform="translate(${e ? '.6 .7' : '.35 .4'})" fill="${TINTE}" fill-opacity="${e ? 0.2 : 0.08}"/>`; // prettier-ignore
      for (const q of L) {
        const farbe = e ? misch(q.farbe, '#ffffff', 0.62) : misch(misch(q.farbe, '#8f9088', 0.35), '#ffffff', 0.38),
          hell = v => (v < 0.55 ? misch(farbe, '#23241f', 1 - (0.55 - v) * (e ? 0.36 : 0.2)) : misch(farbe, '#ffffff', 1 - (v - 0.55) * (e ? 0.6 : 0.4))); // prettier-ignore
        s += `<path d="${pfad(q.P)}" fill="${hell(0.55)}" stroke="${rand}" stroke-width="${e ? 0.42 : 0.16}" stroke-linejoin="round"/>`; // prettier-ignore
        for (const [F, v] of q.D) s += `<path d="${pfad(F)}" fill="${hell(v)}" stroke="${rand}" stroke-opacity="${e ? 0.5 : 0.7}" stroke-width=".1" stroke-linejoin="round"/>`; // prettier-ignore
        if (e && q.D.length) s += `<path d="${pfad(q.P)}" fill="none" stroke="${TINTE}" stroke-width=".42" stroke-linejoin="round"/>`; // prettier-ignore
      }
    };
    // crowns one can look through: what lies below them is there, too
    const baeume = e => {
      const L = K.baeume.filter(q => q.eigen === e && da([[q.x - q.r, q.y - q.r], [q.x + q.r, q.y + q.r]])).sort((a, b) => a.h - b.h); // prettier-ignore
      for (const q of L) {
        const [x, y, r] = [X(q.x), Y(q.y), max(0.7, q.r * k)];
        s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${e ? '#7fa353' : '#b9c7a4'}" fill-opacity="${e ? 0.36 : 0.4}" stroke="${e ? '#4c6b2c' : '#a3b18f'}" stroke-width="${e ? 0.24 : 0.12}"/>`; // prettier-ignore
        if (e && !q.busch) s += `<circle cx="${f(x)}" cy="${f(y)}" r=".5" fill="#2f4a17"/>`;
      }
    };
    boden(false);
    wasser(false);
    linien(false);
    haeuser(false);
    baeume(false);
    // the property: the sun on it
    if (G.length > 2) {
      s += `<g clip-path="url(#${id}-g)"><path d="${pfad(G)}" fill="${S ? FARBE[0] : '#e6edd6'}"/>`;
      if (S) S.stufen.forEach(({ L }, i) => L.length && (s += `<path d="${L.map(rund).join('')}" fill="${FARBE[i + 1]}" fill-rule="evenodd"/>`)); // prettier-ignore
      for (const q of nass || []) s += `<path d="${[q.umriss, ...(q.loecher || [])].map(pfad).join('')}" fill="url(#${id}-n)" fill-rule="evenodd" stroke="#4f86a6" stroke-width=".2"/>`; // prettier-ignore
      wasser(false);
      s += '</g>';
    }
    boden(true);
    wasser(true);
    if (K.hoehen.length) s += `<g clip-path="url(#${id}-g)">${K.hoehen.filter(q => q.P.length > 1).map(q => `<path d="${zug(q.P)}${q.zu ? 'Z' : ''}" fill="none" stroke="#a9845a" stroke-width="${q.haupt ? 0.32 : 0.16}" stroke-linejoin="round"/>`).join('')}</g>`; // prettier-ignore
    linien(true);
    haeuser(true);
    baeume(true);
    if (G.length > 2) s += `<path d="${pfad(G)}" fill="none" stroke="#fff" stroke-width="1.5" stroke-opacity=".8" stroke-linejoin="round"/><path d="${pfad(G)}" fill="none" stroke="${TINTE}" stroke-width=".6" stroke-linejoin="round"/>`; // prettier-ignore
    // ---------------- the words on it ----------------
    // each only where there is room: first what one measures, then names, trees, heights
    const Z = R.zettel(),
      hausP = K.haeuser.filter(q => q.eigen).map(q => q.P.map(p => [X(p[0]), Y(p[1])])),
      liegt = q => Z.L.reduce((s, b) => s + max(0, min(b[2], q[2]) - max(b[0], q[0])) * max(0, min(b[3], q[3]) - max(b[1], q[1])), 0), // prettier-ignore
      drin = ([a, b, c, d]) => a > 0.8 && b > 0.8 && c < w - 0.8 && d < h - 0.8,
      // the box of words t of the size gr at (x, y), along or across
      kasten = (x, y, t, gr, dreh = 0, fett = false) => {
        const [b, c, a] = [breit(t, fett) * gr * 0.5 + 0.4, gr * 0.55, (dreh * PI) / 180],
          [u, v] = [abs(cos(a)) * b + abs(sin(a)) * c, abs(sin(a)) * b + abs(cos(a)) * c];
        return [x - u, y - v, x + u, y + v];
      },
      auf = (x, y) => GBFORM.drin(G, B.x0 + x / k, B.y1 - y / k),
      // how far the middle of a box is from a line in the garden
      fern = (L, q) => L.reduce((m, b, i) => {
          if (!i) return m;
          const [ax, ay, dx, dy] = [X(L[i - 1][0]), Y(L[i - 1][1]), X(b[0]) - X(L[i - 1][0]), Y(b[1]) - Y(L[i - 1][1])],
            [x, y] = [(q[0] + q[2]) / 2 - ax, (q[1] + q[3]) / 2 - ay],
            t = max(0, min(1, (x * dx + y * dy) / (dx * dx + dy * dy || 1)));
          return min(m, hypot(x - dx * t, y - dy * t));
        }, 1e9), // prettier-ignore
      // words do not stand across the border
      quer = q => ((n) => (n && n < 6 ? 1.5 : 0))([[0, 1], [2, 1], [0, 3], [2, 3]].filter(([i, j]) => auf(q[i], q[j])).length + ((q) => (auf(q[0], q[1]) ? 2 : 0))([(q[0] + q[2]) / 2, (q[1] + q[3]) / 2])), // prettier-ignore
      frei = (Q, meide = () => 0) => {
        let best = null;
        for (const q of Q) {
          if (!drin(q.k) || liegt(q.k) > 0.05) continue;
          const v = (q.v || 0) + meide(q.k);
          if (!best || v < best.v - 1e-6) best = { ...q, v };
        }
        if (best) Z.dazu(best.k);
        return best;
      };
    const imHaus = q => hausP.reduce((s, P) => s + [[0, 1], [2, 1], [0, 3], [2, 3]].filter(([i, j]) => GBFORM.drin(P, q[i], q[j])).length, 0) * 3, // prettier-ignore
      // (a name on a way would be the name of that way)
      imWeg = q => K.wege.reduce((s, w) => s + (w.eigen && w.L && fern(w.L, q) < (w.b * k) / 2 + (q[2] - q[0]) / 2 ? 1 : 0), 0), // prettier-ignore
      aufLinie = q => (K.linien.some(w => w.eigen && fern(w.L, q) < (w.b * k) / 2 + 1.6) ? 1.5 : 0),
      krone = q => K.baeume.reduce((s, b) => s + (b.eigen && hypot((q[0] + q[2]) / 2 - X(b.x), (q[1] + q[3]) / 2 - Y(b.y)) < b.r * k + 1 ? 0.6 : 0), 0); // prettier-ignore
    let woerter = '';
    // where the sun comes up and goes down in June and in December, at the edge
    if (himmel && G.length > 2) {
      const [x0, y0, x1, y1] = R.kasten(D),
        [cx, cy] = [X((x0 + x1) / 2), Y((y0 + y1) / 2)];
      for (const q of himmel) {
        const [dx, dy] = [sin((q.az * PI) / 180), -cos((q.az * PI) / 180)],
          t = min(dx > 0 ? (w - cx) / dx : -cx / dx, dy > 0 ? (h - cy) / dy : -cy / dy),
          [x, y] = [cx + dx * t, cy + dy * t],
          b = breit(q.was) * 2.2,
          // its name beside the mark, else over or under it
          innen = [x < 1 ? 1 : x > w - 1 ? -1 : 0, y < 1 ? 1 : y > h - 1 ? -1 : 0],
          K = innen[0]
            ? [[x + innen[0] * (4.6 + b / 2), y], [x + innen[0] * (1.6 + b / 2), y + 5.2], [x + innen[0] * (1.6 + b / 2), y - 5.2]] // prettier-ignore
            : [
                [x + 4.6 + b / 2, y + innen[1] * 2],
                [x - 4.6 - b / 2, y + innen[1] * 2],
                [x, y + innen[1] * 5.2],
              ];
        Z.dazu([x - 3.4, y - 3.4, x + 3.4, y + 3.4]);
        const p = frei(
          K.map(([x, y], i) => ({ x, y, v: i, k: kasten(x, y, q.was, 2.2) })),
          quer
        );
        woerter += `<circle cx="${f(x)}" cy="${f(y)}" r="3.2" fill="#f4c64f" stroke="#fff" stroke-width=".7"/>${p ? text(p.x, p.y, q.was, { gr: 2.2, farbe: LEISE }) : ''}`; // prettier-ignore
      }
    }
    // doors: a mark before the wall (first of all: it stands where it stands, a word can give way)
    for (const q of K.tueren || []) {
      const [x, y] = [X(q.x) + q.n[0] * 0.5, Y(q.y) - q.n[1] * 0.5],
        [u, v] = [q.n[0], -q.n[1]];
      woerter += `<path d="M${f(x)} ${f(y)}L${f(x + u * 1.9 - v * 1.1)} ${f(y + v * 1.9 + u * 1.1)}L${f(x + u * 1.9 + v * 1.1)} ${f(y + v * 1.9 - u * 1.1)}Z" fill="${TINTE}" stroke="#fff" stroke-width=".25"/>`; // prettier-ignore
      Z.dazu([x + u - 1.4, y + v - 1.4, x + u + 1.4, y + v + 1.4]);
    }
    // the length of every side, outside
    const um = G.reduce((a, p, i) => ((q) => a + p[0] * q[1] - q[0] * p[1])(G[(i + 1) % G.length]), 0) > 0 ? 1 : -1; // prettier-ignore
    G.forEach((a, i) => {
      const b = G[(i + 1) % G.length],
        l = hypot(b[0] - a[0], b[1] - a[1]);
      if (l * k > 2) s += `<circle cx="${f(X(a[0]))}" cy="${f(Y(a[1]))}" r=".75" fill="#fff" stroke="${TINTE}" stroke-width=".32"/>`; // prettier-ignore
      if (l * k < 10) return;
      const n = [((b[1] - a[1]) / l) * um, (-(b[0] - a[0]) / l) * um],
        dreh = lesbar((atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / PI),
        t = sprich(R.de(l, l < 100 ? 1 : 0) + ' m'),
        q = frei([0.5, 0.42, 0.58, 0.34, 0.66, 0.25, 0.75].map((u, j) => {
          const [x, y] = [X(a[0] + (b[0] - a[0]) * u) + n[0] * 2.8, Y(a[1] + (b[1] - a[1]) * u) - n[1] * 2.8];
          return { x, y, v: j, k: kasten(x, y, t, 2.9, dreh, true) };
        })); // prettier-ignore
      if (q) woerter += text(q.x, q.y, t, { gr: 2.9, fett: true, dreh, hof: '#f7f8f3', weit: 1 });
    });
    // the narrowest place on the way in
    if (weg && weg.a && worte.karte.eng) {
      const [a, b] = [weg.a, weg.b].map(p => [X(p[0]), Y(p[1])]),
        l = hypot(b[0] - a[0], b[1] - a[1]) || 1,
        [u, v] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
        ende = p => `M${f(p[0] - v * 1.1)} ${f(p[1] + u * 1.1)}L${f(p[0] + v * 1.1)} ${f(p[1] - u * 1.1)}`,
        d = `M${a.map(f).join(' ')}L${b.map(f).join(' ')}${ende(a)}${ende(b)}`,
        [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
        t = worte.karte.eng;
      woerter += `<path d="${d}" fill="none" stroke="#fff" stroke-width="1.3" stroke-opacity=".85"/><path d="${d}" fill="none" stroke="${BAND}" stroke-width=".55"/>`; // prettier-ignore
      Z.dazu([min(a[0], b[0]) - 0.6, min(a[1], b[1]) - 0.6, max(a[0], b[0]) + 0.6, max(a[1], b[1]) + 0.6]);
      const Q = [],
        lb = breit(t, true) * 1.25;
      // along the way in, on either side of the line; else somewhere near it
      for (const s of [1, -1])
        for (const r of [1.6, 3, 5]) {
          const [x, y] = [mx - v * s * (r + lb), my + u * s * (r + lb)],
            dreh = lesbar((atan2(u, -v) * 180) / PI);
          Q.push({ x, y, dreh, v: r * 0.1, k: kasten(x, y, t, 2.5, dreh, true) });
        }
      for (let r = 3; r < 16; r += 1.5)
        for (let g = 0; g < 360; g += 30) {
          const [x, y] = [mx + sin((g * PI) / 180) * (r + lb), my - cos((g * PI) / 180) * r];
          Q.push({ x, y, dreh: 0, v: 0.6 + r * 0.1, k: kasten(x, y, t, 2.5, 0, true) });
        }
      const q = frei(Q, k => quer(k) + imHaus(k));
      if (q) woerter += text(q.x, q.y, t, { gr: 2.5, fett: true, farbe: BAND, weit: 1, dreh: q.dreh });
    }
    for (const q of K.haeuser.filter(q => q.eigen && q.name)) {
      const Q = q.P.map(p => [X(p[0]), Y(p[1])]),
        [x0, x1, y0, y1] = GBFORM.kasten(Q),
        [x, y] = [(x0 + x1) / 2, (y0 + y1) / 2],
        b = breit(q.name, true) * 2.7,
        dreh = x1 - x0 < b + 1 && y1 - y0 > b + 1 ? -90 : 0;
      if (x1 - x0 < b * 0.8 && !dreh) {
        // (a hut is smaller than its name)
        const [c, d] = [(x1 - x0) / 2 + breit(q.name) * 1.15 + 1, (y1 - y0) / 2 + 2],
          p = frei([[x, y - d], [x, y + d], [x - c, y], [x + c, y], [x - c * 0.6, y - d], [x + c * 0.6, y - d]].map(([x, y], i) => ({ x, y, v: i * 0.1, k: kasten(x, y, q.name, 2.3) })), k => quer(k) + imHaus(k) + krone(k)); // prettier-ignore
        if (p) woerter += text(p.x, p.y, q.name, { gr: 2.3, hof: '#f4f3e2' });
        continue;
      }
      woerter += text(x, y, q.name, { gr: 2.7, fett: true, dreh, weit: 0.9 });
      Z.dazu(kasten(x, y, q.name, 2.7, dreh, true));
    }
    // … of many trees the tallest
    for (const q of K.baeume
      .filter(q => q.eigen && !q.busch && q.wort)
      .sort((a, b) => b.h - a.h || b.r - a.r)
      .slice(0, 16)) {
      // prettier-ignore
      const [x, y, r] = [X(q.x), Y(q.y), max(0.7, q.r * k)],
        b = breit(q.wort) * 1.15 + 0.4,
        Q = [];
      for (const [d, v] of [
        [0, 0],
        [0.3, 0.2],
        [-0.3, 0.2],
        [0.6, 0.5],
        [-0.6, 0.5],
      ]) {
        if (r > b * 0.7) Q.push([x + d * b, y - 2.3, v], [x + d * b, y + 2.4, v + 0.1]);
        Q.push([x + d * b, y - r - 1.7, v + 0.9], [x + d * b, y + r + 1.8, v + 1]);
      }
      Q.push([x + r + b + 0.6, y, 1.4], [x - r - b - 0.6, y, 1.5]);
      const p = frei(
        Q.map(([x, y, v]) => ({ x, y, v, k: kasten(x, y, q.wort, 2.3) })),
        k => quer(k) + imHaus(k)
      );
      if (p) woerter += text(p.x, p.y, q.wort, { gr: 2.3, farbe: '#2f4a17', hof: '#f1f4e2' });
    }
    // hedges, walls and fences along themselves
    for (const q of K.linien.filter(q => q.eigen && q.wort)) {
      const Q = [];
      q.L.forEach((a, i) => {
        const b = q.L[i + 1];
        if (!b) return;
        const [ax, ay, bx, by] = [X(a[0]), Y(a[1]), X(b[0]), Y(b[1])],
          l = hypot(bx - ax, by - ay) || 1e-9,
          dreh = lesbar((atan2(by - ay, bx - ax) * 180) / PI),
          r = (q.b * k) / 2 + 1.7;
        for (let u = 0.1; u < 0.95; u += 0.1)
          for (const s of [1, -1]) {
            const [x, y] = [ax + (bx - ax) * u - ((by - ay) / l) * r * s, ay + (by - ay) * u + ((bx - ax) / l) * r * s];
            if (l > breit(q.wort) * 1.3) Q.push({ x, y, dreh, v: abs(u - 0.5) + (auf(x, y) ? 0 : 1), k: kasten(x, y, q.wort, 2.1, dreh) }); // prettier-ignore
          }
      });
      const p = frei(Q, k => quer(k) + imHaus(k) + krone(k));
      if (p) woerter += text(p.x, p.y, q.wort, { gr: 2.1, farbe: q.typ === 'hecke' ? '#2f4a17' : LEISE, hof: '#f4f3e2', dreh: p.dreh }); // prettier-ignore
    }
    // the heights of the land on its main lines, where there are many of them
    const viele = K.hoehen.filter(q => q.haupt).length > 3;
    for (const q of K.hoehen) {
      if (!q.haupt && viele) continue;
      const Q = [],
        t = sprich(R.de(q.z, 2).replace(/,?0+$/, '') + ' m'),
        an = entlang(q.P);
      for (let j = 1; j < 60; j++) {
        const [p, u, v] = [an(j / 60), an(j / 60 - 0.02), an(j / 60 + 0.02)],
          [x, y] = [X(p[0]), Y(p[1])],
          dreh = lesbar((atan2(-(v[1] - u[1]), v[0] - u[0]) * 180) / PI);
        if (GBFORM.abstand(G, p[0], p[1]) * k > 3) Q.push({ x, y, dreh, v: abs(j - 30) * 0.05, k: kasten(x, y, t, 2.1, dreh) }); // prettier-ignore
      }
      const b = frei(Q, k => imHaus(k) + imWeg(k) + krone(k) + aufLinie(k));
      if (b) woerter += text(b.x, b.y, t, { gr: 2.1, farbe: ERDE, hof: '#f4f3e2', dreh: b.dreh });
    }
    // the street: which way is out
    if (strasse) {
      const L = strasse.L.map(p => [X(p[0]), Y(p[1])]),
        // is it on what one drives on? (the nearest strip of it may be the pavement)
        drauf = (x, y) => K.wege.some(q => !q.eigen && q.L && q.b > 2.2 && fern(q.L, [x, y, x, y]) < (q.b * k) / 2 + 0.3), // prettier-ignore
        Q = [];
      L.forEach((a, i) => {
        const b = L[i + 1];
        if (!b) return;
        const l = hypot(b[0] - a[0], b[1] - a[1]),
          dreh = lesbar((atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI);
        // (of a street that only looks in at the edge the part that does)
        for (let u = 0; u <= l; u += 3) {
          const [px, py] = [a[0] + ((b[0] - a[0]) * u) / l, a[1] + ((b[1] - a[1]) * u) / l],
            [x, y] = [max(2.3, min(w - 2.3, px)), max(2.3, min(h - 2.3, py))],
            aus = hypot(x - px, y - py),
            t = drauf(x, y) ? strasse.name || worte.karte.strasse : worte.karte.zur;
          if (aus * B.m < 25000) Q.push({ x, y, dreh, t, v: aus + hypot(x - w / 2, y - h / 2) * 0.01, k: kasten(x, y, t, 2.4, dreh) }); // prettier-ignore
        }
      });
      const q = frei(Q, k => imHaus(k) + imWeg(k));
      if (q) woerter += text(q.x, q.y, q.t, { gr: 2.4, farbe: LEISE, dreh: q.dreh, weit: 1 });
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" class="gp-lage" viewBox="0 0 ${f(w)} ${f(h)}" style="width:${f(w)}mm;height:${f(h)}mm"><defs><clipPath id="${id}"><rect width="${f(w)}" height="${f(h)}" rx="1.2"/></clipPath><clipPath id="${id}-g">${G.length > 2 ? `<path d="${pfad(G)}"/>` : ''}</clipPath><pattern id="${id}-n" width="1.3" height="1.3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V1.3" stroke="#4f86a6" stroke-width=".32"/></pattern></defs><g clip-path="url(#${id})"><rect width="${f(w)}" height="${f(h)}" fill="${LAND}"/>${s}${woerter}</g><rect x=".1" y=".1" width="${f(w - 0.2)}" height="${f(h - 0.2)}" rx="1.1" fill="none" stroke="#cfd3c8" stroke-width=".2"/></svg>`; // prettier-ignore
  }

  // ---------------- the words under it ----------------
  const PT = 8.3,
    ZEILE = 3.76, // millimetres of a line
    KOPF = 7,
    LUFT = 0.9, // … between two pieces
    SEITE = 57, // the column beside the map
    STEG = 5, // … and what is between them
    OBEN = [2.4, 1.2], // … and over the lines of signs under it
    satz = z => z.text + (z.stern ? ' *' : ''),
    hochP = (z, b) => zeilen([[z.was, true], [satz(z)]], b, PT) * ZEILE + LUFT,
    absatz = z => `<p><b>${esc(z.was)}</b> ${esc(satz(z))}</p>`,
    summe = (L, g) => L.reduce((s, q) => s + g(q), 0);
  // each a heading, its pieces and how high they get in b millimetres
  function bloecke(D) {
    const { sonne, wetter, gelaende, abstand } = D.grund.worte,
      ton = { sonne: FARBE.slice(0, 3), halb: [FARBE[3]], schatten: [FARBE[4]] },
      klasse = z => `<p class="kl"><i>${ton[z.id].map(c => `<u style="background:${c}"></u>`).join('')}</i><span><em>${esc(z.m2)}</em><b>${esc(z.was)}</b> ${esc(z.ab)}<br>${esc(z.text)}</span></p>`, // prettier-ignore
      teile = L => L.map(z => ({ html: absatz(z), hoch: b => hochP(z, b) })),
      klein = t => ({ html: `<p class="leise">${esc(t)}</p>`, hoch: b => zeilen([[t]], b, PT) * ZEILE + LUFT }),
      fuss = abstand && (abstand.gesetz ? abstand.fuss.replace(/\.$/, ': ') + abstand.gesetz : abstand.fuss),
      B = (titel, teile) => ({ titel, teile, hoch: b => KOPF + summe(teile, t => t.hoch(b)) });
    return {
      himmel: (sonne || wetter.zeilen.length) && B(sonne ? sonne.titel : wetter.titel, [
        ...(sonne ? [klein(sonne.wie), ...sonne.klassen.map(z => ({ html: klasse(z), hoch: b => (1 + zeilen([[z.text]], b - 9, PT)) * ZEILE + 1.2 }))] : []),
        ...teile(wetter.zeilen),
      ]),
      erde: gelaende.zeilen.length && B(gelaende.titel, teile(gelaende.zeilen)),
      // (across the sheet its last piece, the law, goes beside the heading if both have room on that line)
      grenze: abstand && { ...B(abstand.titel, [...teile(abstand.zeilen), ...(abstand.stern ? [klein('* ' + abstand.stern)] : []), klein(fuss)]), fuss, daneben: breit(abstand.titel, true) * 3.7 + breit(fuss) * 2.82 + 8 < W },
    }; // prettier-ignore
  }
  const block = q => `<section><h3>${esc(q.titel)}</h3>${q.teile.map(t => t.html).join('')}</section>`;
  // the pieces of a block one after the other in n columns, none torn apart: [the pieces of each …] as low as that goes
  function spalten(q, n, b) {
    const L = q.teile.slice(0, q.daneben ? -1 : undefined).map(t => t.hoch(b));
    for (let h = max(...L, summe(L, v => v) / n); ; h += 0.5) {
      const S = [[]];
      let da = 0;
      L.forEach((v, i) => {
        if (da + v > h + 1e-6) (S.push([]), (da = 0));
        S[S.length - 1].push(q.teile[i]);
        da += v;
      });
      if (S.length <= n) return { S, hoch: KOPF + h };
    }
  }
  // the signs of the map as they are drawn there, and signs for what no map knows, to be drawn into it with a pencil: [millimetres wide, drawing 4 high]
  const ZEICHEN = {
    sonne: [3.6, '<circle cx="1.8" cy="2" r="1.7" fill="#f4c64f"/>'],
    tuer: [2.4, `<path d="M1.2 1L2.3 2.9H.1Z" fill="${TINTE}"/>`],
    baum: [3.8, '<circle cx="1.9" cy="2" r="1.75" fill="#7fa353" fill-opacity=".36" stroke="#4c6b2c" stroke-width=".24"/><circle cx="1.9" cy="2" r=".5" fill="#2f4a17"/>'], // prettier-ignore
    hoehe: [6, `<path d="M.2 2.7C2 .7 3.8 3.5 5.8 1.3" fill="none" stroke="#a9845a" stroke-width=".32"/>`],
    nass: [4.6, '<path d="M.1 2.3L1.9 .5M.1 3.5L3.1 .5M1.3 3.5L4.3 .5M2.5 3.5L4.5 1.5M3.7 3.5L4.5 2.7" stroke="#4f86a6" stroke-width=".32"/><path d="M.1 .5H4.5V3.5H.1Z" fill="none" stroke="#4f86a6" stroke-width=".2"/>'], // prettier-ignore
    linie: [7, `<path d="M.2 2H6.8" stroke="${TINTE}" stroke-width=".45" stroke-dasharray="1.6 .9"/>`],
    tor: [7, `<path d="M.4 .7V3.3M6.6 .7V3.3M.4 2H6.6" stroke="${TINTE}" stroke-width=".4" fill="none"/>`],
  };
  const zeichen = ([b, s]) => `<svg viewBox="0 0 ${b} 4" style="width:${b}mm">${s}</svg>`;
  // a line of them under the map, and how high it gets in b millimetres, with the room above it
  const reihe = z => `<div class="gp-zw"><b>${esc(z.titel)}</b>${z.zeichen.map(q => `<span>${ZEICHEN[q.art] ? zeichen(ZEICHEN[q.art]) : `<i>${esc(q.art)}</i>`}${esc(q.was)}</span>`).join('')}</div>`; // prettier-ignore
  function streifen(z, b, oben) {
    const L = [breit(z.titel, true) * PT * 0.3528, ...z.zeichen.map(q => breit(q.was) * 8 * 0.3528 + 1.3 + (ZEICHEN[q.art] || [4.2])[0])]; // prettier-ignore
    let [n, x] = [1, 0];
    for (const v of L) {
      if (x && x + 3 + v > b) [n, x] = [n + 1, 0];
      x += v + (x ? 3 : 0);
    }
    return oben + n * 5.4 - 1;
  }
  // in n columns of b millimetres
  function fragen(z, n, b) {
    const je = z.zeilen.map(q => zeilen([[q.wer, true], [q.was]], b - 5.6, PT));
    let hoch = KOPF + (z.fertig ? zeilen([[z.fertig]], b * n, PT) * ZEILE + 1.6 : 0);
    for (let i = 0; i < je.length; i += n) hoch += max(...je.slice(i, i + n)) * ZEILE + (i ? 1.4 : 0);
    return {
      hoch,
      html: `<section class="gp-fragen"><h3>${esc(z.titel)}</h3><ul>${z.zeilen.map(q => `<li><i></i><span><b>${esc(q.wer)}</b> ${esc(q.was)}</span></li>`).join('')}</ul>${z.fertig ? `<p class="leise">${esc(z.fertig)}</p>` : ''}</section>`, // prettier-ignore
    };
  }
  // all words in the other language; the signs for the pencil are the first letters there (in German two of them would be an S)
  function uebersetzt({ u, plan, himmel, worte, ...g }) {
    const alle = v => (typeof v === 'string' ? u(v) : Array.isArray(v) ? v.map(alle) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, /^(id|art|gesetz)$/.test(k) ? w : k === 'text' && v.teile ? v.teile.map(u).join(' ') : alle(w)])) : v), // prettier-ignore
      mit = (L, k) => L.map(q => (q[k] ? { ...q, [k]: u(q[k]) } : q)),
      w = alle(worte);
    w.zeichnen.zeichen = w.zeichnen.zeichen.map(q => (q.art.length > 1 ? q : { ...q, art: q.was[0] }));
    return { ...g, u, worte: w, himmel: mit(himmel, 'was'), plan: { ...plan, haeuser: mit(plan.haeuser, 'name'), baeume: mit(plan.baeume, 'wort'), linien: mit(plan.linien, 'wort') } }; // prettier-ignore
  }
  function blatt(D) {
    if (D.grund.u) D = { ...D, grund: uebersetzt(D.grund) };
    const w = D.grund.worte,
      { himmel, erde, grenze } = bloecke(D),
      LUECKE = 5, // between the parts of the sheet
      DREI = (W - 12) / 3,
      F = fragen(w.fragen, 3, DREI),
      G = fragen(w.fragen, 1, SEITE),
      // (on a map without a sign nothing is explained)
      STREIFEN = [w.legende, w.zeichnen].filter(z => z.zeichen.length),
      stift = STREIFEN.map(reihe).join(''),
      streif = summe(STREIFEN, z => streifen(z, W, z === STREIFEN[0] ? OBEN[0] : OBEN[1])),
      wege = [];
    // three ways to set it: the one with the largest map is taken, of two as large the one that comes first here
    const dazu = (wo, b, h, html) => h > 60 && wege.push({ wo, B: rahmen(D, b, h), html });
    // all words but those on the border beside the map; whom to ask under it; everything under it
    const N = [himmel, erde].filter(Boolean),
      g = grenze && spalten(grenze, 3, DREI),
      neben = summe(N, q => q.hoch(SEITE) + 3),
      b = W - SEITE - STEG,
      raum = H - (g ? g.hoch + LUECKE : 0),
      hoch = raum - streif,
      unten = g ? `<section class="gp-breit"><h3>${esc(grenze.titel)}${grenze.daneben ? `<small>${esc(grenze.fuss)}</small>` : ''}</h3><div>${g.S.map(S => `<div>${S.map(t => t.html).join('')}</div>`).join('')}</div></section>` : '', // prettier-ignore
      seite = (K, mehr) => `<div class="gp-seit">${K}<div>${N.map(block).join('')}${mehr}</div></div>${stift}${unten}`;
    if (neben + G.hoch <= hoch) dazu('seite', b, hoch, K => seite(K, G.html));
    if (neben - 3 <= hoch - F.hoch - LUECKE) dazu('neben', b, hoch - F.hoch - LUECKE, K => seite(K, '') + F.html);
    const L = [himmel, erde, grenze].filter(Boolean);
    if (L.length) {
      const b = (W - 6 * (L.length - 1)) / L.length,
        h = H - max(...L.map(q => q.hoch(b))) - F.hoch - 2 * LUECKE - streif;
      dazu('unter', W, h, K => `${K}${stift}<div class="gp-drei">${L.map(block).join('')}</div>${F.html}`);
    }
    const [q] = wege.sort((a, c) => a.B.m - c.B.m);
    return { m: q.B.m, wo: q.wo, html: q.html(karte(D, q.B)) };
  }
  // The words were reckoned in the typefaces of the sheet. Where those cannot be loaded the browser takes another, often a wider one: the words get smaller until all of them are on the
  // sheet, the map stays true. (A function for itself, without anything from here: a test puts it into a page of its own)
  function passe(doc) {
    for (const e of doc.querySelectorAll('.lage .inhalt'))
      for (let g = 97; g > 60 && e.scrollHeight > e.clientHeight + 1; g -= 3) {
        e.classList.add('eng');
        e.style.setProperty('--eng', g / 100);
      }
  }
  const CSS = `.lage .inhalt{display:flex;flex-direction:column;height:${H}mm}.lage .eng>:not(.gp-lage,.gp-seit),.lage .eng>.gp-seit>:not(.gp-lage){zoom:var(--eng)}.gp-lage{flex:none}
.gp-zw{display:flex;flex-wrap:wrap;gap:1mm 3mm;margin:${OBEN[0]}mm 0 0;font-size:8pt;line-height:4.4mm}.gp-zw b{font-size:${PT}pt}.gp-zw span{display:inline-flex;align-items:center;gap:1.3mm;white-space:nowrap}.gp-zw svg{flex:none;height:4mm}.gp-zw+.gp-zw{margin-top:${OBEN[1]}mm}
.gp-zw i,.gp-fragen li>i{flex:none;display:inline-flex;align-items:center;justify-content:center;width:4.2mm;height:4.2mm;border:.25mm solid #23241f;border-radius:50%;font:600 6.8pt/1 'IBM Plex Sans',system-ui,sans-serif;background:#fff}
.gp-drei,.gp-breit>div{display:flex;gap:6mm}.gp-seit{display:flex;gap:${STEG}mm}.gp-drei,.gp-breit{margin-top:5mm}.gp-drei>section,.gp-breit>div>div{flex:1 1 0;min-width:0}.gp-seit>div{flex:1 1 0;min-width:0}.gp-breit h3{display:flex;justify-content:space-between;align-items:baseline;gap:6mm}.gp-breit h3 small{flex:none;font:400 8pt/1.2 'IBM Plex Sans',system-ui,sans-serif;color:#5f635a}.gp-seit section+section{margin-top:3mm}
.lage h3{margin:0 0 1.5mm;padding-bottom:.8mm;border-bottom:.25mm solid #23241f}.lage section p{margin:0 0 ${LUFT}mm;font-size:${PT}pt;line-height:${ZEILE}mm}.lage section p.leise{color:#5f635a}
.lage .kl{display:flex;gap:2mm;margin-bottom:1.2mm!important}.kl i{flex:none;display:flex;width:7mm;height:6.4mm;margin-top:.5mm;border:.18mm solid #8a8e83;border-radius:.6mm;overflow:hidden}.kl u{flex:1}.kl span{flex:1;min-width:0}.kl em{float:right;font-style:normal;font-weight:600}
.gp-fragen{margin-top:auto}.gp-seit .gp-fragen ul{grid-template-columns:1fr}.gp-fragen ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:1.4mm 6mm}.gp-fragen li{display:flex;gap:2.4mm;font-size:${PT}pt;line-height:${ZEILE}mm}.gp-fragen li>i{width:3.2mm;height:3.2mm;margin-top:.25mm;border-radius:.5mm}.lage .gp-fragen p{margin:1.6mm 0 0}`;
  return { blatt, karte, rahmen, zeilen, breit, passe, FARBE, CSS };
})();
window.GGPAPIERGRUND = GGPAPIERGRUND;
