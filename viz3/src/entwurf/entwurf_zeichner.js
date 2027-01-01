// ===================== entwurf 4z: a ruler and a pencil for small gardens (ENTZEICHNER, pure) =====================
// On a large plot the rooms look for the places that suit them. A garden of fifty square metres is drawn like a room in a flat: in a frame, to the centimetre, every thing where it has to stand.
//   ENTZEICHNER.an(Z, F)  → the tools, all of them in the frame's own metres: x to the right, y away from the edge one comes from
//     Z: the tools of ENTPLAN.schritte { L, K, W, R, art, flaechen, wege, raum, nimm, inWelt, klein }   klein: ENTZEICHNER.leer(), what stands there to the centimetre (D.klein)
//     F: { o: [u, v] of its corner, q: [u, v] one metre in x, a: [u, v] one metre in y, w, d }
//   What it lays are areas and ways like all the others (nimm), so that planting, judge and drawing go on as they always do; things, trees, hedges and lines are kept in klein.
import { GBFORM } from '../gbau/gb_form.js';
export const ENTZEICHNER = (() => {
  const r2 = v => Math.round(v * 100) / 100,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    RAD = Math.PI / 180;
  // the loose things a small garden is furnished with: id → [width, depth, height, colour, how it looks from above (entwurf_bild.js)]
  const DINGE = {
    'sz-gartenbank': [1.64, 0.64, 0.95, '#8a6240', 'bank'],
    steinbank: [1.59, 0.52, 0.5, '#a9a398', 'bank'],
    stammbank: [1.8, 0.44, 0.5, '#8a6240', 'bank'],
    baumbank: [1.98, 1.72, 0.82, '#8a6240', 'ring'],
    'tisch-rund': [0.8, 0.8, 0.75, '#a97c50', 'rund'],
    'tisch-holz': [1.05, 0.66, 0.75, '#a97c50', ''],
    bauernstuhl: [0.5, 0.55, 1, '#7d5c3c', 'stuhl'],
    tafel: [2.39, 1.72, 1.1, '#a97c50', 'tafel'],
    lehnsessel: [0.8, 0.98, 1, '#8a6240', 'stuhl'],
    fellsessel: [0.72, 0.82, 0.9, '#e4ded0', 'stuhl'],
    liegestuhl: [0.58, 1.25, 0.95, '#e8e0d0', 'liege'],
    'al-lounge': [2.21, 1.7, 0.75, '#cfc8b8', 'ecke'],
    'al-hollywood': [1.82, 1.3, 1.9, '#8a6240', 'bank'],
    'al-gasgrill': [1.36, 0.61, 1.1, '#4b4f52', ''],
    grill: [0.7, 0.64, 1, '#4b4f52', 'rund'],
    feuerschale: [0.76, 0.76, 0.45, '#d9662f', 'feuer'],
    haengematte: [3.32, 1, 1.23, '#c96a5a', 'matte'],
    haengesessel: [1.04, 1.04, 1.95, '#e9dcc0', 'rund'],
    'laternen-gruppe': [0.71, 0.38, 0.5, '#e8c14f', 'licht'],
    'laterne-haken': [0.33, 0.17, 1.4, '#e8c14f', 'licht'],
    wasserschale: [0.78, 0.78, 0.4, '#7db7d8', 'schale'],
    vogeltraenke: [0.52, 0.52, 0.8, '#7db7d8', 'schale'],
    zinkwannenteich: [1.19, 0.68, 0.5, '#7db7d8', 'schale'],
    olive: [0.79, 0.79, 1.9, '#8fa07a', 'topf'],
    zitrone: [0.85, 0.85, 1.6, '#7f9f4a', 'topf'],
    lorbeer: [0.57, 0.57, 1.5, '#5f8a4a', 'topf'],
    feige: [0.83, 0.83, 1.7, '#7f9f5a', 'topf'],
    fasshortensie: [1, 1, 1.1, '#a893cc', 'topf'],
    'terrakotta-gruppe': [1.27, 0.99, 0.9, '#b5714c', 'topf'],
    kraeuterkisten: [1.05, 0.78, 0.5, '#7f9f6c', 'beet'],
    erdbeerturm: [0.8, 0.8, 1.1, '#c9705a', 'topf'],
    spalierbirne: [2.35, 0.54, 2, '#6f9a4e', 'spalier'],
    tomatendach: [2, 1, 1.9, '#c9705a', 'beet'],
    bohnentipi: [1.89, 1.76, 2.2, '#7fb04a', 'rund'],
    'rosenbogen-alt': [2.08, 1.08, 2.3, '#d9788f', 'bogen'],
    insektenhaus: [0.87, 0.33, 1.7, '#a97c50', ''],
    regentonne: [0.49, 0.49, 0.9, '#6b7f8a', 'rund'],
    'sz-totholz': [1.89, 0.84, 0.5, '#8a7458', ''],
    'sz-kraeuterspirale': [1.65, 1.79, 0.8, '#a9a398', 'spirale'],
    sitzkloetze: [1.36, 0.79, 0.45, '#9a744a', 'kloetze'],
    kinderzelt: [1.22, 1.22, 1.5, '#d98a3d', 'rund'],
    'al-spielhaus': [1.7, 1.47, 1.9, '#c98a5a', 'dach'],
    'al-matschkueche': [1.24, 0.45, 1, '#a97c50', ''],
    'al-tonnenbox': [1.51, 0.93, 1.25, '#8d8f86', 'box'],
    'al-tonnenbox-drei': [2.2, 0.93, 1.25, '#8d8f86', 'box'],
    'al-fahrraeder': [1.24, 1.8, 1.1, '#5f7a8a', 'rad'],
    'al-briefkasten': [0.4, 0.26, 1.2, '#4b4f52', ''],
    'al-rankgitter': [1.32, 0.27, 1.8, '#6f9a4e', 'spalier'],
    'al-graeserkuebel': [1.27, 0.45, 1.4, '#b9b77a', 'beet'],
  };
  const leer = () => ({
    sachen: [],
    linien: [],
    baeume: [],
    straeucher: [],
    hecken: [],
    belag: [],
    tisch: null,
    licht: null,
  });
  // rectangles [x0, y0, x1, y1] that touch or overlap, as one outline (or several, where they do not)
  function vereint(E) {
    const nah = L => [...new Set(L.map(v => Math.round(v * 200) / 200))].sort((a, b) => a - b),
      X = nah(E.flatMap(e => [e[0], e[2]])),
      Y = nah(E.flatMap(e => [e[1], e[3]])),
      voll = (i, j) =>
        i >= 0 && j >= 0 && i < X.length - 1 && j < Y.length - 1 &&
        E.some(e => e[0] < (X[i] + X[i + 1]) / 2 && e[2] > (X[i] + X[i + 1]) / 2 && e[1] < (Y[j] + Y[j + 1]) / 2 && e[3] > (Y[j] + Y[j + 1]) / 2), // prettier-ignore
      K = new Map(); // corner → the next one, the paving on the left
    const kante = (a, b) => (K.get(a.join()) || K.set(a.join(), []).get(a.join())).push(b);
    for (let i = 0; i < X.length - 1; i++)
      for (let j = 0; j < Y.length - 1; j++) {
        if (!voll(i, j)) continue;
        if (!voll(i, j - 1)) kante([i, j], [i + 1, j]);
        if (!voll(i + 1, j)) kante([i + 1, j], [i + 1, j + 1]);
        if (!voll(i, j + 1)) kante([i + 1, j + 1], [i, j + 1]);
        if (!voll(i - 1, j)) kante([i, j + 1], [i, j]);
      }
    const aus = [];
    while (K.size) {
      const [los] = K.keys(),
        P = [];
      let a = los.split(',').map(Number);
      do {
        const L = K.get(a.join()),
          b = L.pop();
        if (!L.length) K.delete(a.join());
        P.push(a);
        a = b;
      } while (a.join() !== los && K.has(a.join()));
      const Q = P.filter((p, i) => {
        const [v, n] = [P[(i + P.length - 1) % P.length], P[(i + 1) % P.length]];
        return !((v[0] === p[0] && n[0] === p[0]) || (v[1] === p[1] && n[1] === p[1]));
      });
      if (Q.length > 3) aus.push(Q.map(p => [X[p[0]], Y[p[1]]]));
    }
    return aus;
  }
  function an(Z, F) {
    const { L, R, nimm, inWelt, flaechen, wege, raum, klein } = Z,
      az0 = L.typ.az,
      p = (x, y) => [F.o[0] + F.q[0] * x + F.a[0] * y, F.o[1] + F.q[1] * x + F.a[1] * y],
      // … and back: a place of the house grid in the frame
      rein = m => {
        const [u, v] = [m[0] - F.o[0], m[1] - F.o[1]];
        return [u * F.q[0] + v * F.q[1], u * F.a[0] + v * F.a[1]];
      },
      welt = (x, y) => R.welt(...p(x, y)).map(r2),
      // which way something looks, given in the frame, as a direction of the house grid (0 away from the house, 90 to the right)
      kopf = (dx, dy) => (Math.atan2(F.q[0] * dx + F.a[0] * dy, F.q[1] * dx + F.a[1] * dy) / RAD + 720) % 360,
      feld = (M, x, y) => {
        const k = R.zelle(...p(x, y));
        return k < 0 ? 0 : M[k];
      },
      sonne = (x, y) => feld(L.sonne, x, y),
      abend = (x, y) => feld(L.abend, x, y),
      schau = (x, y) => feld(L.schau, x, y);
    // ---- figures: [x, y, 1] is a corner, [x, y] a point of a soft line
    const eckig = P => P.map(q => [q[0], q[1], 1]),
      rechteck = (x0, y0, x1, y1) => eckig([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]), // prettier-ignore
      oval = (x, y, a, b = a, n = 16) => Array.from({ length: n }, (_, i) => [x + a * Math.cos((i / n) * 2 * Math.PI), y + b * Math.sin((i / n) * 2 * Math.PI)]), // prettier-ignore
      // a rectangle with rounded corners, r metres
      weich = (x0, y0, x1, y1, r = 0.8) => {
        const e = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2),
          s = e * (1 - Math.SQRT1_2);
        return [[x0 + e, y0], [x1 - e, y0], [x1 - s, y0 + s], [x1, y0 + e], [x1, y1 - e], [x1 - s, y1 - s], [x1 - e, y1], [x0 + e, y1], [x0 + s, y1 - s], [x0, y1 - e], [x0, y0 + e], [x0 + s, y0 + s]]; // prettier-ignore
      },
      // the outline in the world, as the areas keep it
      umriss = P => inWelt(P.map(q => (q[2] ? [...p(q[0], q[1]), 1] : p(q[0], q[1])))),
      dichtP = Pw => (Pw.some(q => !q[2]) ? GBFORM.kurve(Pw, true, 0.25) : Pw);
    // an area: { id, art, name, P (in the frame), … } and what it is for the others: q.raum
    function flaeche(q) {
      const { P, raum: was, ...f } = q,
        Pw = umriss(P),
        K = GBFORM.kasten(P.map(e => [e[0], e[1]])),
        x = (K[0] + K[1]) / 2,
        y = (K[2] + K[3]) / 2;
      const g = nimm({ m: p(x, y), w: r2(Math.abs(F.q[0]) > 0.5 ? K[1] - K[0] : K[3] - K[2]), d: r2(Math.abs(F.q[0]) > 0.5 ? K[3] - K[2] : K[1] - K[0]), eigen: true, ...f }, R.maske(dichtP(Pw)), Pw); // prettier-ignore
      g.xy = [K[0], K[2], K[1], K[3]];
      if (was) raum[was] = g;
      return g;
    }
    // a way along [[x, y] …]: q { wart: 'haupt' | 'neben' | 'tritt', belag, weich, vorn, grund }
    function weg(P, b, name, q = {}) {
      const Lu = P.map(e => p(e[0], e[1])),
        LW = inWelt(Lu.map(e => (q.weich ? e : [...e, 1]))),
        dicht = q.weich ? GBFORM.kurve(LW, false, 0.3) : LW,
        M = R.linie(dicht, b, true);
      for (let k = 0; k < R.n; k++) {
        const g = M[k] && Z.art[k] && flaechen[Z.art[k] - 1];
        if (g && !['rasen', 'wiese', 'obst', 'hain', 'beet', 'vorgarten'].includes(g.art)) M[k] = 0;
      }
      const f = nimm({ id: 'weg', art: 'weg', wart: q.wart || 'haupt', name, linie: LW, lu: Lu, dicht, b, drueber: true, eckig: !q.weich, eigen: true, grund: q.grund || '', ...(q.belag && { belag: q.belag }), ...(q.ton && { ton: q.ton, verband: q.verband }), ...(q.vorn && { vorn: true }) }, M); // prettier-ignore
      // (stepping stones lie a step apart: sixty-three centimetres from middle to middle)
      if (q.belag === 'tritt') {
        const D = GBFORM.kurve(LW.map(e => e.slice()), false, 0.05); // prettier-ignore
        f.tritte = [];
        for (let i = 1, s = 0, soll = 0.32; i < D.length; i++) {
          s += Math.hypot(D[i][0] - D[i - 1][0], D[i][1] - D[i - 1][1]);
          if (s >= soll) {
            f.tritte.push([r2(D[i][0]), r2(D[i][1])]);
            soll += 0.63;
          }
        }
      }
      wege.push({ art: q.wart || 'haupt', L: LW, b, name, nr: f.nr });
      return f;
    }
    // a thing: its middle, its size, and where its front looks (dx, dy)
    function sache(typ, name, x, y, w, d, dx = 0, dy = -1, q = {}) {
      const g = kopf(dx, dy),
        f = [Math.sin(g * RAD), Math.cos(g * RAD)],
        e = [f[1], -f[0]],
        m = p(x, y),
        ecke = (a, b) => R.welt(m[0] + a * w * 0.5 * e[0] + b * d * 0.5 * f[0], m[1] + a * w * 0.5 * e[1] + b * d * 0.5 * f[1]).map(r2), // prettier-ignore
        [wx, wy] = welt(x, y),
        s = { typ, name, m, w, d, g, x: wx, y: wy, az: (az0 + g + 90 + 720) % 360, P: [ecke(-1, -1), ecke(1, -1), ecke(1, 1), ecke(-1, 1)], ...q }; // prettier-ignore
      if (!q.vielleicht) klein.sachen.push(s); // (vielleicht: only where what was meant for this place finds none – klein.baeume sonst)
      return s;
    }
    // areas that lie side by side, paved in one piece: one outline, one edging, one pattern (F: what flaeche() and weg() gave back; a way counts from its first to its last point, straight ones only)
    function belag(F0, art, q = {}) {
      // (a way in a bow: its band, cut off square at both ends)
      for (const f of F0) if (f && f.linie && !f.eckig) klein.belag.push({ art: 'platz', belag: art, P: GBFORM.band(GBFORM.kurve(f.linie, false, 0.3), f.b, { kappe: 0 }).P.map(e => [r2(e[0]), r2(e[1]), 1]), ...q }); // prettier-ignore
      const E = F0.filter(Boolean).flatMap(f => {
          if (!f.linie) return [f.xy];
          if (!f.eckig) return [];
          const P = f.lu.map(rein);
          return P.slice(1).map((c, i) => {
            const a = P[i],
              h = f.b / 2,
              // (round a corner both legs reach to its outside)
              v = [i ? h : 0, i < P.length - 2 ? h : 0],
              l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1,
              e = [(c[0] - a[0]) / l, (c[1] - a[1]) / l],
              K = [[a[0] - e[0] * v[0], a[1] - e[1] * v[0]], [c[0] + e[0] * v[1], c[1] + e[1] * v[1]]]; // prettier-ignore
            return [Math.min(K[0][0], K[1][0]) - Math.abs(e[1]) * h, Math.min(K[0][1], K[1][1]) - Math.abs(e[0]) * h, Math.max(K[0][0], K[1][0]) + Math.abs(e[1]) * h, Math.max(K[0][1], K[1][1]) + Math.abs(e[0]) * h]; // prettier-ignore
          });
        }),
        P = vereint(E);
      for (const Q of P) klein.belag.push({ art: 'platz', belag: art, P: umriss(eckig(Q)), ...q });
      for (const f of F0) if (f) f.imBelag = true;
    }
    // true south (or any other heading) as a direction of the frame
    const himmel = g => {
      const [a, b] = [R.lok(0, 0), R.lok(Math.sin(g * RAD), Math.cos(g * RAD))],
        v = [b[0] - a[0], b[1] - a[1]];
      return [v[0] * F.q[0] + v[1] * F.q[1], v[0] * F.a[0] + v[1] * F.a[1]];
    };
    // metres from a point to the border (inside it)
    const vomRand = (x, y) => GBFORM.abstand(L.site.boundary, ...R.welt(...p(x, y)));
    // does a rectangle lie clear of everything one walks on, inside the border and outside the walls? (exactly, not on the raster; luft: metres in between)
    function frei(x, y, w, d, luft = 0.05) {
      const n = Math.max(2, Math.ceil(w / 0.25)),
        m = Math.max(2, Math.ceil(d / 0.25)),
        bd = L.site.boundary,
        haus = (L.site.buildings || []).map(b => b.foot),
        W = flaechen.filter(f => f.art === 'weg' && f.dicht && f.dicht.length > 1),
        F0 = flaechen.filter(f => f.P && /^(terrasse|platz|hof|stell|kueche|spiel|wasser|bestand)$/.test(f.art)).map(f => dichtP(f.P)); // prettier-ignore
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= m; j++) {
          const q = R.welt(...p(x - w / 2 + (w * i) / n, y - d / 2 + (d * j) / m));
          if (GBFORM.abstand(bd, q[0], q[1]) < 0.04 || haus.some(P => GBFORM.abstand(P, q[0], q[1]) > -0.02))
            return false;
          if (F0.some(P => GBFORM.abstand(P, q[0], q[1]) > -luft)) return false;
          if (W.some(f => zuLinie(q, f.dicht) < f.b / 2 + luft)) return false;
          if (klein.sachen.some(t => !t.ueber && GBFORM.abstand(t.P, q[0], q[1]) > -luft)) return false;
        }
      return true;
    }
    const zuLinie = (q, L0) => {
      let b = 1e9;
      for (let i = 1; i < L0.length; i++) {
        const [x0, y0] = L0[i - 1],
          [x1, y1] = L0[i],
          t = clamp(((q[0] - x0) * (x1 - x0) + (q[1] - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2 || 1), 0, 1);
        b = Math.min(b, Math.hypot(x0 + t * (x1 - x0) - q[0], y0 + t * (y1 - y0) - q[1]));
      }
      return b;
    };
    // the outline of something w × d at (x, y) that looks to (dx, dy), in the world, and points all round it
    const umrissVon = (x, y, w, d, dx = 0, dy = -1) => {
        const l = Math.hypot(dx, dy) || 1,
          f = [dx / l, dy / l],
          e = [f[1], -f[0]];
        return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => welt(x + (a * w * e[0] + b * d * f[0]) / 2, y + (a * w * e[1] + b * d * f[1]) / 2)); // prettier-ignore
      },
      rundum = P => {
        const Q = [GBFORM.mitte(P)];
        P.forEach((a, i) => {
          const c = P[(i + 1) % P.length],
            n = Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 0.3));
          for (let j = 0; j < n; j++) Q.push([a[0] + ((c[0] - a[0]) * j) / n, a[1] + ((c[1] - a[1]) * j) / n]);
        });
        return Q;
      };
    // is there room for it? auf: the place it is to stand on (an outline in the world), luft: metres to all that stands there already
    function platzFuer(x, y, w, d, dx, dy, { auf, luft = 0.03 } = {}) {
      const P = umrissVon(x, y, w, d, dx, dy),
        Q = rundum(P);
      if (auf && Q.some(q => GBFORM.abstand(auf, q[0], q[1]) < 0.01)) return false;
      return !klein.sachen.some(t => !t.ueber && (Q.some(q => GBFORM.abstand(t.P, q[0], q[1]) > -luft) || rundum(t.P).some(q => GBFORM.abstand(P, q[0], q[1]) > -luft))); // prettier-ignore
    }
    // moved in from the border until all of it lies m metres inside (a roof reaches over its walls) → [x, y]
    function innen(x, y, w, d, m) {
      for (let r = 0; r < 8; r++) {
        const E = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + (a * w) / 2, y + (b * d) / 2]), // prettier-ignore
          A = E.map(e => vomRand(e[0], e[1])),
          i = A.indexOf(Math.min(...A));
        if (A[i] >= m) break;
        const n = [vomRand(E[i][0] + 0.05, E[i][1]) - A[i], vomRand(E[i][0], E[i][1] + 0.05) - A[i]],
          l = Math.hypot(...n) || 1;
        x += (n[0] / l) * (m - A[i] + 0.01);
        y += (n[1] / l) * (m - A[i] + 0.01);
      }
      return [x, y];
    }
    const ding = (id, name, x, y, dx, dy, q = {}) => {
        const [w, d, h, farbe, bild] = DINGE[id];
        return sache('ding', name, x, y, w, d, dx, dy, { ding: id, h, farbe, bild, ...q });
      },
      // something along a line: a string of lights, a band of lavender, a low wall, a fence
      linie = (typ, name, P, b, o, q = {}) => {
        const Lw = P.map(e => [...welt(e[0], e[1]), ...(q.weich ? [] : [1])]);
        klein.linien.push({ typ, name, L: Lw, b, o, ...q });
      },
      hecke = (P, q) => klein.hecken.push({ art: 'schnitt', b: 0.55, h: 1.6, ...q, L: P.map(e => [...welt(e[0], e[1]), 1]) }), // prettier-ignore
      baum = (x, y, q) => klein.baeume.push({ m: p(x, y), ...q }),
      strauch = (x, y, was, q) => klein.straeucher.push({ m: p(x, y), was, ...q });
    return { F, w: F.w, d: F.d, p, rein, welt, kopf, feld, sonne, abend, schau, eckig, rechteck, oval, weich, umriss, flaeche, weg, sache, ding, frei, platzFuer, innen, umrissVon, dichtP, vomRand, belag, himmel, linie, hecke, baum, strauch, clamp }; // prettier-ignore
  }
  // ---------------- from above: a few strokes for each, so that one knows a bench from a table (SVG, in the metres of the world; entwurf_bild.js) ----------------
  const RAND = ' stroke="#5d4a36" stroke-width=".04" stroke-linejoin="round"';
  function bild(s) {
    const [A, B, C, E] = s.P,
      // (a, b): from -1 to 1 over its width and from its back to its front
      o = (a, b) => [0, 1].map(i => r2(((A[i] * (1 - a) + B[i] * (1 + a)) * (1 - b) + (E[i] * (1 - a) + C[i] * (1 + a)) * (1 + b)) / 4)), // prettier-ignore
      fl = (P, f, q = RAND) => `<polygon points="${P.map(p => o(p[0], p[1]).join(',')).join(' ')}" fill="${f}"${q}/>`,
      ks = (a0, b0, a1, b1, f, q) => fl([[a0, b0], [a1, b0], [a1, b1], [a0, b1]], f, q), // prettier-ignore
      st = (P, f, w) => `<polyline points="${P.map(p => o(p[0], p[1]).join(',')).join(' ')}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round"/>`, // prettier-ignore
      kr = (a, b, r, f, q = '') => `<circle cx="${o(a, b)[0]}" cy="${o(a, b)[1]}" r="${r2(r)}" fill="${f}"${q}/>`,
      f = s.farbe || '#a97c50',
      r = Math.min(s.w, s.d) / 2,
      laub = (n, q, k, F) => Array.from({ length: n }, (_, i) => kr(q * Math.cos(i * 2.4) * Math.sqrt((i + 0.6) / n), q * Math.sin(i * 2.4) * Math.sqrt((i + 0.6) / n), k * (0.8 + 0.4 * ((i * 7) % 3) / 2), F[i % F.length])).join(''); // prettier-ignore
    const Z = {
      bank: () => ks(-1, -1, 1, 1, f) + st([[-0.96, -0.86], [0.96, -0.86]], '#5d4a36', 0.09) + [-0.35, 0.05, 0.45].map(b => st([[-0.92, b], [0.92, b]], '#5d4a36', 0.025)).join(''), // prettier-ignore
      stuhl: () =>
        ks(-0.9, -0.85, 0.9, 0.95, f) +
        st(
          [
            [-0.9, -0.85],
            [0.9, -0.85],
          ],
          '#5d4a36',
          0.09
        ),
      rund: () => kr(0, 0, r, f, RAND),
      ring: () => kr(0, 0, r, f, RAND) + kr(0, 0, r * 0.55, '#dad3c4', RAND),
      tafel: () => ks(-0.95, -0.95, 0.95, -0.55, '#7d5c3c') + ks(-0.95, 0.55, 0.95, 0.95, '#7d5c3c') + ks(-1, -0.4, 1, 0.4, f), // prettier-ignore
      liege: () => ks(-1, -1, 1, 1, f) + ks(-0.9, -0.95, 0.9, -0.5, '#fffaf0') + st([[-0.9, -0.1], [0.9, -0.1]], '#b9a985', 0.03), // prettier-ignore
      ecke: () => fl([[-1, -1], [1, -1], [1, 1], [0.35, 1], [0.35, 0], [-1, 0]], f) + st([[-0.96, -0.92], [0.94, -0.92], [0.94, 0.96]], '#8a7f6c', 0.08) + kr(-0.35, 0.6, 0.24, '#a97c50', RAND), // prettier-ignore
      feuer: () => kr(0, 0, r, '#6b625a', RAND) + kr(0, 0, r * 0.68, f) + kr(0, 0, r * 0.34, '#f3b04a'),
      matte: () => st([[-1, 0], [1, 0]], '#5d4a36', 0.05) + fl([[-0.8, 0], [-0.4, -0.75], [0, -0.9], [0.4, -0.75], [0.8, 0], [0.4, 0.75], [0, 0.9], [-0.4, 0.75]], f) + st([[-0.6, 0.3], [0.6, 0.3]], '#f0d8c8', 0.05) + st([[-0.6, -0.3], [0.6, -0.3]], '#f0d8c8', 0.05) + kr(-1, 0, 0.07, '#5d4a36') + kr(1, 0, 0.07, '#5d4a36'), // prettier-ignore
      licht: () => [[-0.6, 0.1, 0.12], [0.05, -0.2, 0.15], [0.65, 0.2, 0.1]].slice(0, s.w > 0.5 ? 3 : 1).map(q => kr(q[0], q[1], q[2], f, ' stroke="#8a6a2a" stroke-width=".03"')).join(''), // prettier-ignore
      schale: () => (Math.abs(s.w - s.d) < 0.1 ? kr(0, 0, r, '#a9a398', RAND) + kr(0, 0, r * 0.76, f) : ks(-1, -1, 1, 1, '#a9a398') + ks(-0.86, -0.78, 0.86, 0.78, f, '')), // prettier-ignore
      topf: () => kr(0, 0, r * 0.62, '#b5714c', RAND) + kr(0, 0, r * 0.95, f, ' fill-opacity=".85"') + kr(-0.2, 0.25, r * 0.3, '#fff', ' fill-opacity=".25"'), // prettier-ignore
      beet: () => ks(-1, -1, 1, 1, '#7a5a3a') + ks(-0.92, -0.84, 0.92, 0.84, '#8fae6a', '') + laub(Math.round(s.w * 5), 0.75, 0.11, ['#5f9a4e', '#c9705a', '#a6bf5c', '#7fb04a']), // prettier-ignore
      spalier: () => ks(-1, -0.3, 1, 0.1, '#8a6a48') + [-0.8, -0.45, -0.1, 0.25, 0.6, 0.9].map((a, i) => kr(a, 0.05, 0.19 + 0.05 * (i % 2), i % 3 ? '#6f9a4e' : f, ' fill-opacity=".9"')).join(''), // prettier-ignore
      bogen: () => st([[-1, -0.7], [1, -0.7]], '#6b4a2b', 0.06) + st([[-1, 0.7], [1, 0.7]], '#6b4a2b', 0.06) + [-0.5, 0, 0.5].map(a => st([[a, -0.7], [a, 0.7]], '#6b4a2b', 0.04)).join('') + [[-1, -0.6], [-0.95, 0.5], [1, 0.6], [0.95, -0.5], [-0.8, 0], [0.8, 0]].map((q, i) => kr(q[0], q[1], 0.17, i % 2 ? '#5f8f4f' : f)).join(''), // prettier-ignore
      spirale: () => kr(0, 0, r, f, RAND) + laub(9, 0.75, 0.13, ['#8fae7c', '#a893cc', '#6f9a5c']) + kr(0, 0, 0.12, '#8f78b8'), // prettier-ignore
      dach: () =>
        ks(-1, -1, 1, 1, f) +
        st(
          [
            [-1, 0],
            [1, 0],
          ],
          '#5d4a36',
          0.05
        ),
      box: () => ks(-1, -1, 1, 1, f) + ks(-0.94, -0.88, 0.94, 0.62, '#8fae6a', '') + (s.w > 2 ? [-0.33, 0.33] : [0]).map(a => st([[a, -0.95], [a, 0.95]], '#5d4a36', 0.04)).join(''), // prettier-ignore
      rad: () => [-0.45, 0.45].map(a => st([[a, -0.9], [a, 0.9]], f, 0.09) + st([[a - 0.32, 0.45], [a + 0.32, 0.45]], '#3f4a52', 0.06) + st([[a - 0.05, -0.92], [a - 0.05, -0.35]], '#3f4a52', 0.05)).join(''), // prettier-ignore
      quelle: () => fl([[-0.9, -0.3], [-0.5, -0.9], [0.3, -0.95], [0.95, -0.35], [0.85, 0.5], [0.2, 0.95], [-0.6, 0.8]], '#b3ada1') + kr(0, 0, r * 0.5, f) + kr(0, 0, r * 0.2, '#d6ecf7'), // prettier-ignore
      steine: () => [[-0.55, -0.1, 0.62], [0.35, -0.3, 0.7], [0.05, 0.45, 0.5], [0.75, 0.4, 0.42], [-0.7, 0.6, 0.36]].map((q, i) => kr(q[0], q[1], q[2] * r, ['#b9b2a4', '#a9a294', '#c4beb1'][i % 3], RAND)).join(''), // prettier-ignore
      kloetze: () => [[-0.62, -0.1, 0.24], [0.05, 0.3, 0.2], [0.66, -0.2, 0.26]].map(q => kr(q[0], q[1], q[2], f, RAND) + kr(q[0], q[1], q[2] * 0.55, '#c39a68')).join(''), // prettier-ignore
      sand: () => ks(-1, -1, 1, 1, '#a97c50') + ks(-0.86, -0.86, 0.86, 0.86, f, '') + kr(-0.3, 0.2, 0.09, '#c0573c') + kr(0.3, -0.25, 0.07, '#4f8fb5'), // prettier-ignore
      kompost: () => ks(-1, -1, 1, 1, f) + [-0.5, 0, 0.5].map(b => st([[-0.95, b], [0.95, b]], '#4f3a26', 0.05)).join(''), // prettier-ignore
    };
    return Z[s.bild] ? Z[s.bild]() : ks(-1, -1, 1, 1, f);
  }
  function linienbild(q) {
    const D = GBFORM.kurve(q.L, false, 0.1),
      P = L => L.map(p => r2(p[0]) + ',' + r2(p[1])).join(' '),
      zug = (f, w, mehr = '') => `<polyline points="${P(D)}" fill="none" stroke="${f}" stroke-width="${w}"${mehr}/>`,
      punkte = (abst, r, f, versatz = 0) => {
        let s = '';
        for (let i = 1, l = 0, soll = abst / 2; i < D.length; i++) {
          l += Math.hypot(D[i][0] - D[i - 1][0], D[i][1] - D[i - 1][1]);
          if (l >= soll) {
            s += `<circle cx="${r2(D[i][0] + versatz)}" cy="${r2(D[i][1])}" r="${r}" fill="${f}"/>`;
            soll += abst;
          }
        }
        return s;
      };
    if (q.typ === 'lichterkette-frei') return zug('#8a6a2a', 0.04) + punkte(0.42, 0.085, '#f3c94a');
    if (q.typ === 'zaun-frei') return zug(q.farbe, 0.1) + punkte(0.5, 0.075, '#5d4a36');
    if (q.typ === 'mauer-frei') return zug('#8a7f6c', q.b + 0.06) + zug(q.farbe, q.b - 0.04) + (q.bank ? zug('#7d5c3c', 0.03) : ''); // prettier-ignore
    return zug(q.farbe, q.b, ' stroke-linecap="round" stroke-linejoin="round"') + punkte(0.3, q.b * 0.33, '#fff" fill-opacity=".22'); // prettier-ignore
  }
  return { an, leer, vereint, DINGE, bild, linienbild };
})();
