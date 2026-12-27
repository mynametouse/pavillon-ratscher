// ===================== planer: contour lines, a cut through the ground, and what is said about an earthwork (FORMENLINIEN, pure) =====================
//   FORMENLINIEN.stufe(relief) → metres between two contour lines        .hoehenlinien(h, [x0, x1, y0, y1], { schritt, stufe }) → [{ z, haupt, zu, P: [[x, y] …] }]
//   FORMENLINIEN.schnitt(K, i) → { a, b, lang, q: [{ s, vor, nach }] }    down the hill through the middle of work i of a chain (formen_rein.js), a: its lower end
//   FORMENLINIEN.bild(S, { b }) → svg          the land before and after, true to scale, taken away and put on in two colours
//   FORMENLINIEN.hinweise(K, i, { grenze, baeume: [{ x, y, r }], haeuser: [outline …], land: 'HE' }) → [{ id, text, von?, link? }]
//   FORMENLINIEN.dach(wasser) → m² of roof whose downpour (REGEN l/m²) a hollow of so many m³ takes      .QUELLE.regen → { von, link }
import { GBFORM } from '../../gbau/gb_form.js';
import { RECHT } from '../klima/recht.js';
import { T } from '../grund_text.js';
export const FORMENLINIEN = (() => {
  const { abs, min, max, round, ceil, floor, hypot } = Math,
    HAUPT = { 0.1: 0.5, 0.25: 1, 0.5: 1, 1: 5, 2: 10, 5: 20, 10: 50 };
  const stufe = hoch => [0.1, 0.25, 0.5, 1, 2, 5].find(s => hoch / s <= 13) || 10;

  // points that do not bend the line by more than e are left out
  function schlank(P, e = 0.02) {
    if (P.length < 3) return P;
    const [a, b] = [P[0], P[P.length - 1]],
      l = hypot(b[0] - a[0], b[1] - a[1]);
    let weit = 0,
      k = 0;
    for (let i = 1; i < P.length - 1; i++) {
      const d =
        l < 1e-9
          ? hypot(P[i][0] - a[0], P[i][1] - a[1])
          : abs((b[0] - a[0]) * (P[i][1] - a[1]) - (b[1] - a[1]) * (P[i][0] - a[0])) / l;
      if (d > weit) [weit, k] = [d, i];
    }
    return weit <= e ? [a, b] : [...schlank(P.slice(0, k + 1), e).slice(0, -1), ...schlank(P.slice(k), e)];
  }
  // marching squares: where the line crosses the sides of the cells, joined into runs
  function hoehenlinien(h, [x0, x1, y0, y1], o = {}) {
    const nx = max(1, round((x1 - x0) / (o.schritt || 1))),
      ny = max(1, round((y1 - y0) / (o.schritt || 1))),
      X = i => x0 + ((x1 - x0) * i) / nx,
      Y = j => y0 + ((y1 - y0) * j) / ny,
      H = new Float64Array((nx + 1) * (ny + 1));
    let lo = 1e9,
      hi = -1e9;
    for (let j = 0, k = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++, k++) {
        H[k] = h(X(i), Y(j));
        lo = min(lo, H[k]);
        hi = max(hi, H[k]);
      }
    const st = o.stufe || stufe(hi - lo),
      gross = HAUPT[st] || st * 5,
      aus = [],
      m = nx + 1;
    for (let n = floor(lo / st) + 1; n * st < hi - 1e-9; n++) {
      const z = round(n * st * 1000) / 1000 || 0,
        N = new Map(), // the side of a cell → the sides its line goes on to
        an = (a, b) => {
          for (const [p, q] of [[a, b], [b, a]]) N.has(p) ? N.get(p).push(q) : N.set(p, [q]); // prettier-ignore
        };
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const k = j * m + i,
            [c, d, a, b] = [H[k] >= z, H[k + 1] >= z, H[k + m] >= z, H[k + m + 1] >= z],
            // its sides: below, right, above, left – named by the point they begin at and their direction
            S = [];
          if (c !== d) S.push(k * 2);
          if (d !== b) S.push((k + 1) * 2 + 1);
          if (a !== b) S.push((k + m) * 2);
          if (c !== a) S.push(k * 2 + 1);
          if (S.length === 2) an(S[0], S[1]);
          else if (S.length === 4) {
            const mitte = (H[k] + H[k + 1] + H[k + m] + H[k + m + 1]) / 4 >= z;
            if (mitte === c) (an(S[0], S[1]), an(S[2], S[3]));
            else (an(S[0], S[3]), an(S[1], S[2]));
          }
        }
      const ort = s => {
        const k = s >> 1,
          l = k + (s & 1 ? m : 1),
          t = (z - H[k]) / (H[l] - H[k]),
          p = q => [X(q % m), Y((q - (q % m)) / m)],
          [u, v] = [p(k), p(l)];
        return [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t];
      };
      const lauf = von => {
        const L = [von];
        for (let s = von; ;) {
          const w = N.get(s).pop();
          if (w === undefined) break;
          const z2 = N.get(w);
          z2.splice(z2.indexOf(s), 1);
          L.push((s = w));
        }
        return L;
      };
      for (const enden of [true, false])
        for (const [s, w] of N) {
          if (!w.length || (enden && w.length !== 1)) continue;
          const L = lauf(s),
            zu = L.length > 2 && L[0] === L[L.length - 1];
          aus.push({ z, haupt: abs(z / gross - round(z / gross)) < 1e-6, zu, P: schlank(L.map(ort)) });
        }
    }
    return aus;
  }

  // ---------------- a cut through the ground ----------------
  function schnitt(K, i) {
    const W = K.werke[i],
      B = W.kasten,
      M = W.P ? GBFORM.mitte(W.P) : [(B[0] + B[1]) / 2, (B[2] + B[3]) / 2],
      [w, h] = [(B[1] - B[0]) / 2, (B[3] - B[2]) / 2];
    // the way the land falls there; on level land along the longer side
    let gx = 0,
      gy = 0;
    for (const t of [-0.6, -0.2, 0.2, 0.6]) {
      gx += K.grund(M[0] + w, M[1] + h * t) - K.grund(M[0] - w, M[1] + h * t);
      gy += K.grund(M[0] + w * t, M[1] + h) - K.grund(M[0] + w * t, M[1] - h);
    }
    gx /= 8 * w;
    gy /= 8 * h;
    const l = hypot(gx, gy),
      d = l > 0.01 ? [gx / l, gy / l] : w > h ? [1, 0] : [0, 1],
      weit = min(w / max(1e-6, abs(d[0])), h / max(1e-6, abs(d[1]))) + 0.8,
      lang = 2 * weit,
      ort = s => [M[0] + d[0] * (s - weit), M[1] + d[1] * (s - weit)],
      an = s => ((p => ({ s, vor: K.grund(p[0], p[1]), nach: K.hoehe(p[0], p[1]) }))(ort(s))), // prettier-ignore
      n = min(400, max(40, ceil(lang / 0.1))),
      q = [an(0)];
    for (let j = 1; j <= n; j++) {
      let a = q[q.length - 1];
      const b = an((lang * j) / n);
      // a wall: both sides of the step a centimetre apart
      if (abs(b.nach - a.nach) > max(0.1, (b.s - a.s) * 0.9)) {
        let c = b;
        while (c.s - a.s > 0.01) {
          const e = an((a.s + c.s) / 2);
          if (abs(e.nach - a.nach) < abs(c.nach - e.nach)) a = e;
          else c = e;
        }
        q.push(a, c);
      }
      q.push(b);
    }
    return { a: ort(0), b: ort(lang), lang, q };
  }
  const zahl = (v, n = 2) => (v < 0 ? '−' : '+') + abs(v).toFixed(n).replace('.', ',');
  function bild(S, o = {}) {
    const b = o.b || 260,
      R = 6,
      A = S.q.flatMap(q => [q.vor, q.nach]),
      [lo, hi] = [min(...A), max(...A)],
      f = min((b - 2 * R) / S.lang, 96 / max(0.6, hi - lo)),
      h = round((hi - lo) * f + 34),
      x0 = (b - S.lang * f) / 2,
      X = s => (x0 + s * f).toFixed(1),
      Y = z => (18 + (hi - z) * f).toFixed(1),
      weg = (L, k) => L.map(q => X(q.s) + ' ' + Y(k(q))).join('L'),
      zurueck = [...S.q].reverse(),
      zwischen = k => 'M' + weg(S.q, q => q.vor) + 'L' + weg(zurueck, k) + 'Z',
      tief = S.q.reduce((p, q) => (q.vor - q.nach > p.vor - p.nach ? q : p)),
      hoch = S.q.reduce((p, q) => (q.nach - q.vor > p.nach - p.vor ? q : p)),
      // a step in no length at all is a wall
      wand = S.q
        .map((q, j) => [S.q[j - 1], q])
        .filter(([a, c]) => a && c.s - a.s < 0.011 && abs(c.nach - a.nach) > 0.1)
        .map(([a, c]) => `<path class="wand" d="M${X(a.s)} ${Y(a.nach)}V${Y(c.nach)}"/>`)
        .join(''),
      ende = (t, x) => `<text class="ende" x="${x}" y="${h - 5}" text-anchor="middle">${t}</text>`,
      text = (q, k) => (abs(q.nach - q.vor) < 0.05 ? '' : `<text class="${k}t" x="${X(min(S.lang - 22 / f, max(22 / f, q.s)))}" y="${(Y(max(q.vor, q.nach)) - 4).toFixed(1)}" text-anchor="middle">${zahl(q.nach - q.vor)} m</text>`); // prettier-ignore
    return (
      `<svg class="gp-schnitt" viewBox="0 0 ${b} ${h}" width="${b}" height="${h}" role="img" aria-label="Schnitt durch den Hang, vorher und nachher">` +
      `<path class="erde" d="M${weg(S.q, q => min(q.nach, q.vor))}L${X(S.lang)} ${h}L${X(0)} ${h}Z"/>` +
      `<path class="ab" d="${zwischen(q => min(q.vor, q.nach))}"/><path class="auf" d="${zwischen(q => max(q.vor, q.nach))}"/>` +
      `<path class="vor" d="M${weg(S.q, q => q.vor)}"/><path class="nach" d="M${weg(S.q, q => q.nach)}"/>${wand}${ende('A', R + 8)}${ende('B', b - R - 8)}${text(tief, 'ab')}${text(hoch, 'auf')}</svg>`
    );
  }

  // ---------------- what is said about it ----------------
  // where a rule stands that one can read
  const QUELLE = {
    mauer: {
      von: 'Musterbauordnung § 38, in deinem Bundesland kann es anders sein',
      link: 'https://bauministerkonferenz.de/Dokumente/42323530.pdf',
    },
    haus: {
      von: 'BG BAU, Ausschachtungen neben Gebäuden (DIN 4123)',
      link: 'https://www.bgbau.de/fileadmin/Medien-Objekte/Medien/Bausteine/c_467/c_467.pdf',
    },
    wurzeln: {
      von: 'Merkblatt Baumschutz auf Baustellen, Bremen 2025',
      link: 'https://umwelt.bremen.de/sixcms/media.php/13/SUKW_Merkblatt%2BBaumschutz%2Bauf%2BBaustellen_16-12-2025.pdf',
    },
    regen: {
      von: 'Deutscher Wetterdienst, Warnstufen für Starkregen',
      link: 'https://www.dwd.de/DE/service/lexikon/begriffe/S/Starkregen.html',
    },
  };
  // the roof whose rain a hollow of so many m³ takes: 30 l/m² in an hour, a downpour the weather service gives its severe warning for (from 25 l/m²)
  const REGEN = 30;
  const dach = wasser => round((wasser * 1000) / REGEN / 5) * 5;
  // what the state's building law says about it, only where it wants a permit or where nobody knows and it is a lot; one sentence is enough
  function recht(land, hoch, hub, m2) {
    if (!land || !RECHT.LAENDER.includes(land)) return [];
    const L = [
      ...(hoch > 0 ? RECHT.hinweise(land, { ding: 'mauer', hoehe: round(hoch * 10) / 10 }) : []),
      ...RECHT.hinweise(land, { ding: 'aufschuettung', hoehe: round(hub * 10) / 10, flaeche: round(m2) }),
    ];
    const h = L.find(h => h.art === 'genehmigung' || (h.art === 'offen' && (hub > 1 || m2 > 100)));
    return h ? [{ id: 'recht', text: h.text, von: h.paragraf, link: h.link }] : [];
  }
  function hinweise(K, i, { grenze, baeume = [], haeuser = [], land = '' }) {
    const W = K.werke[i],
      B = W.kasten,
      vor = K.nach(i),
      nach = K.nach(i + 1),
      nah = Object.fromEntries(['grenze', 'wurzeln', 'haus'].map(k => [k, false])),
      q = min(0.5, max(0.15, (B[1] - B[0] + B[3] - B[2]) / 120)),
      KRONEN = baeume.filter(
        t => t.x + t.r + 1.5 > B[0] && t.x - t.r - 1.5 < B[1] && t.y + t.r + 1.5 > B[2] && t.y - t.r - 1.5 < B[3]
      ),
      F = haeuser.filter(f =>
        ((k = GBFORM.kasten(f)) => k[0] < B[1] + 2 && k[1] > B[0] - 2 && k[2] < B[3] + 2 && k[3] > B[2] - 2)()
      );
    let hub = 0,
      m2 = 0;
    for (let y = B[2] + q / 2; y < B[3]; y += q)
      for (let x = B[0] + q / 2; x < B[1]; x += q) {
        const d = nach(x, y) - vor(x, y);
        if (abs(d) < 0.05) continue;
        hub = max(hub, abs(d));
        m2 += q * q;
        if (!nah.grenze && grenze && GBFORM.abstand(grenze, x, y) < -0.05) nah.grenze = true;
        if (!nah.wurzeln && abs(d) > 0.1 && KRONEN.some(t => hypot(x - t.x, y - t.y) < t.r + 1.5)) nah.wurzeln = true;
        if (!nah.haus && d < -0.3 && F.some(f => GBFORM.abstand(f, x, y) > -2)) nah.haus = true;
      }
    const hoch = max(0, ...K.mauern(i).map(M => M.hoch)),
      S = [];
    if (W.endlos)
      S.push({
        id: 'endlos',
        text: T(
          'Der Hang ist so steil, dass die Böschung nicht ausläuft. Nimm eine Mauer oder eine steilere Böschung.'
        ),
      });
    if (nah.grenze)
      S.push({
        id: 'grenze',
        text: T('Die Böschung reicht über deine Grenze. Rück die Fläche weg oder nimm dort eine Mauer.'),
      });
    if (nah.haus)
      S.push({
        id: 'haus',
        text: T('So nah am Haus nur mit Fachleuten graben: Sein Fundament braucht den Boden daneben.'),
        ...QUELLE.haus,
      });
    if (hoch > 1)
      S.push({
        id: 'mauer',
        text: T('Über 1 m Höhe gehört oben ein Geländer hin, und ein Statiker sollte die Mauer berechnen.'),
        ...QUELLE.mauer,
      });
    S.push(...recht(land, hoch, hub, m2));
    if (nah.wurzeln)
      S.push({
        id: 'wurzeln',
        text: T('Hier liegen Wurzeln: Unter der Krone und 1,5 m darum herum nichts abgraben und nichts aufschütten.'),
        ...QUELLE.wurzeln,
      });
    return S;
  }
  return { stufe, hoehenlinien, schnitt, bild, hinweise, dach, REGEN, QUELLE };
})();
