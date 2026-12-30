// ===================== planer: the garden on paper – what is counted, numbered and added up (GGPAPIERREIN, pure) =====================
// D is what GGPAPIER.lies() reads out of the garden (gg/gg_papier.js): dinge, gehoelze, arten, holz, stoff … Lengths in metres on the ground, in millimetres on the paper.
//   GGPAPIERREIN.massstab(b, h, W, H, L)     the largest scale of L at which b × h metres fit on W × H millimetres. BILD: to look at, MASS: to measure from with any ruler
//   GGPAPIERREIN.kasten(D)                   [x0, y0, x1, y1] of the property
//   GGPAPIERREIN.flaeche(P)                  m² of an outline
//   GGPAPIERREIN.sorten(D)                   every kind of thing once, numbered as the plan shows it: { dinge: [{ nr, name, gruppe, art, L: [things], n, m2, lang, eur, std }], gehoelze: [{ nr, … }] }
//   GGPAPIERREIN.menge(z)                    how much of it, as one says it: „90 m²“, „19 m“, „3,6 × 2,6 m“, „2 Stück“
//   GGPAPIERREIN.raster(K, m)                the grid a place is named by: { s: metres of a field, x0, y0, feld(x, y) → 'C4', spalten, zeilen }
//   GGPAPIERREIN.blaetter(K, m, W, H, P, N)  the sheets a drawing at the scale 1:m needs, those without any of the property left out: [{ x0, y0, x1, y1, i, j }]; N = naht(D): cut where little is cut apart
//   GGPAPIERREIN.naht(D)                     { x(v), y(v) } what it costs to cut the drawing there: things cut in two count, an area hardly
//   GGPAPIERREIN.schnitte(a, b, n, S, k)     the places where a … b is cut into n pieces of at most S, k(v): what a cut costs there → [a, …, b]
//   GGPAPIERREIN.eigen(k, D, z)              what a camera { p, b, fov, seite } sees: { garten: the share of the picture that is the garden's own ground, wand: that is a wall near by }
//   GGPAPIERREIN.punkt(P, meide, o)          where a number stands well in an outline: far from its edge, away from other numbers → { x, y, r }
//   GGPAPIERREIN.zettel()                    words on a drawing that keep clear of each other: { dazu([x0, y0, x1, y1]), beste([{ k: box, … }]) → the one that covers the least, L }
//   GGPAPIERREIN.stauden(D, sorten)          { arten: what blooms in the beds: [{ key, name, n, h, bl, farbe, in: [numbers of the beds] }], beete: the recipe of each kind of bed, L: its beds one by one }
//   GGPAPIERREIN.masse(z)                    the measures of a kind as one needs them who builds it: „19 m lang in 5 Stücken, 1 m breit“, „2 Stück, je 3,7 × 1,3 m, 45 cm hoch“
//   GGPAPIERREIN.felder(L, raster)           the fields of the grid the points L [x, y, how many] lie in: [{ feld, n }], as one reads them
//   GGPAPIERREIN.bestellung(D)               what to buy, by the shop that has it: { gruppen: [{ id, name, wo, eur, zeilen: [{ name, n, einheit, eur, fuer, laengen, … }] }], fracht, eur }
//   GGPAPIERREIN.gruppen(D, sorten)          what comes into being, group by group, for the first sheet
//   GGPAPIERREIN.quelle({ was, von, lizenz, stand, link }) → one line: whose data it is, the address written out where the licence only says „siehe Link“
//   GGPAPIERREIN.flug(Q, o)                  a camera in the air that has all points Q [x, y, z] in its picture, as near as that goes: { p, b }   o: { az, el, fov, seite: width / height, rand }
import { GBFORM } from '../gbau/gb_form.js';
//   GGPAPIERREIN.OHNE, .LATEIN              names of bed plants the lists have none for (v60: here, so that the tools of the skill „gartenentwurf“ have them too)
export const GGPAPIERREIN = (() => {
  const { min, max, abs, floor, ceil, round, hypot } = Math,
    MASS = [50, 100, 200, 500, 1000, 2000, 5000],
    BILD = [50, 75, 100, 150, 200, 250, 300, 400, 500, 750, 1000, 1500, 2000, 5000],
    FOLGE = ['Bauten', 'Zum Sitzen, Kochen, Spielen', 'Wege und Plätze', 'Beete, Rasen und Wiesen', 'Teich und Bach', 'Zaun, Hecke, Mauer', 'Gelände und Stufen', 'Licht und Kleines', 'Für Tiere', 'Technik']; // prettier-ignore
  // ---------------- numbers as one writes them ----------------
  const de = (v, n = 1) => {
    const s = abs(v).toFixed(n).replace('.', ',');
    return (v < 0 && +abs(v).toFixed(n) ? '−' : '') + s.replace(/\B(?=(\d{3})+(?!\d))/g, (m, a, i) => (s.indexOf(',') < 0 || i < s.indexOf(',') ? '.' : '')); // prettier-ignore
  };
  // as exact as it can be meant: 0,45 · 8,8 · 24 · 1.605
  const knapp = v => (v >= 20 ? de(round(v), 0) : v >= 1 ? de(v, 1).replace(/,0$/, '') : de(v, 2).replace(/0$/, ''));
  const eur = v => de(round(v), 0) + ' €';
  // a sum of rough prices is not known to the euro
  const grob = v => {
    const s = v >= 5000 ? 100 : v >= 500 ? 10 : v >= 50 ? 5 : 1;
    return eur(round(v / s) * s);
  };
  // ---------------- the scale and the sheets ----------------
  const massstab = (b, h, W, H, L = MASS) =>
    L.find(m => (b * 1000) / m <= W + 1e-6 && (h * 1000) / m <= H + 1e-6) || 10000;
  function kasten(D, rand = 0) {
    const Q =
      D.grenze.length > 2
        ? D.grenze
        : [].concat(...D.dinge.map(d => d.P), ...D.haus.filter(h => !h.nachbar).map(h => h.P));
    if (!Q.length) return [-10, -10, 10, 10];
    const x = Q.map(p => p[0]),
      y = Q.map(p => p[1]);
    return [min(...x) - rand, min(...y) - rand, max(...x) + rand, max(...y) + rand];
  }
  const flaeche = P => abs(P.reduce((s, p, i) => (((q) => s + p[0] * q[1] - q[0] * p[1])(P[(i + 1) % P.length])), 0)) / 2; // prettier-ignore
  // a field is about two centimetres on paper and a round number of metres on the ground
  function raster(K, m) {
    const s = [1, 2, 5, 10, 20, 50, 100].find(q => (q * 1000) / m >= 17) || 200,
      x0 = K[0],
      y1 = K[3],
      buchstabe = i => (i >= 26 ? String.fromCharCode(64 + floor(i / 26)) : '') + String.fromCharCode(65 + (i % 26)),
      spalten = max(1, ceil((K[2] - x0) / s - 1e-6)),
      zeilen = max(1, ceil((y1 - K[1]) / s - 1e-6)),
      eng = (v, n) => max(0, min(n - 1, v));
    return { s, x0, y1, spalten, zeilen, buchstabe, feld: (x, y) => buchstabe(eng(floor((x - x0) / s), spalten)) + (eng(floor((y1 - y) / s), zeilen) + 1) }; // prettier-ignore
  }
  function blaetter(K, m, W, H, P, N) {
    const n = max(1, ceil(((K[2] - K[0]) * 1000) / m / W - 1e-6)),
      z = max(1, ceil(((K[3] - K[1]) * 1000) / m / H - 1e-6)),
      // about one size, no larger than it takes: what is left of the paper is for words
      X = schnitte(K[0], K[2], n, (W * m) / 1000, N && N.x),
      Y = schnitte(K[1], K[3], z, (H * m) / 1000, N && N.y),
      L = [];
    for (let j = 0; j < z; j++)
      for (let i = 0; i < n; i++) {
        const B = { x0: X[i], y0: Y[z - 1 - j], x1: X[i + 1], y1: Y[z - j], i, j };
        if (n * z === 1 || !P || beruehrt(P, B)) L.push(B);
      }
    return L;
  }
  function schnitte(a, b, n, S, k) {
    if (n < 2) return [a, b];
    if (!k) return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
    const N = max(n, round((b - a) / 0.25)),
      s = (b - a) / N,
      je = N / n,
      weit = max(ceil(je), floor(S / s + 1e-6)),
      preis = Array.from({ length: N + 1 }, (_, i) => k(a + i * s)),
      von = [];
    // the cheapest way to cut the first i steps into so many pieces, piece by piece; one of another length than the rest costs a little, too
    let W = Array.from({ length: N + 1 }, (_, i) => (i ? Infinity : 0));
    for (let t = 1; t <= n; t++) {
      const V = new Array(N + 1).fill(Infinity),
        Z = new Array(N + 1).fill(0);
      for (let i = 1; i <= N; i++)
        for (let j = max(0, i - weit); j < i; j++) {
          const w = W[j] + (i < N ? preis[i] : 0) + 2 * ((i - j) / je - 1) ** 2;
          if (w < V[i]) [V[i], Z[i]] = [w, j];
        }
      W = V;
      von.push(Z);
    }
    const L = [b];
    for (let t = n - 1, i = N; t > 0; t--) L.unshift(a + (i = von[t][i]) * s);
    return [a, ...L];
  }
  function naht(D) {
    const L = D.dinge.map(d => ({ k: GBFORM.kasten(d.P), w: d.flaeche || d.linie ? 0.12 : 1 })),
      B = D.gehoelze.map(g => ({ k: [g.x - 0.6, g.x + 0.6, g.y - 0.6, g.y + 0.6], w: 0.6 })),
      H = D.haus.filter(h => !h.nachbar).map(h => ({ k: GBFORM.kasten(h.P), w: 0.1 })),
      Q = [...L, ...B, ...H],
      an = (i, v) => Q.reduce((s, q) => s + (q.k[i] + 0.1 < v && v < q.k[i + 1] - 0.1 ? q.w : 0), 0);
    return { x: v => an(0, v), y: v => an(2, v) };
  }
  // how much there is to build and to lay out on a part of the garden: lawn, meadow, hedges and lone trees do not count, a path or a small bed around a tree counts little
  const LEICHT = { boden: 0, rasen: 0, wiese: 0, hecke: 0, zaun: 0 };
  function dicht(D, B) {
    return summe(D.dinge, d => {
      const a = art(d),
        [x, y] = GBFORM.mitte(d.P);
      if (x < B.x0 || x >= B.x1 || y < B.y0 || y >= B.y1) return 0;
      return LEICHT[a] !== undefined
        ? LEICHT[a]
        : d.flaeche && (d.linie || /weg|pfad/i.test(d.name) || d.m2 < 4)
          ? 0.2
          : 1;
    });
  }
  // rays through the picture: each ends at the first wall it meets or on the ground (a plane at the height z)
  function eigen(k, D, z = 0) {
    const v = [0, 1, 2].map(i => k.b[i] - k.p[i]),
      l = hypot(...v) || 1,
      [vx, vy, vz] = v.map(q => q / l),
      e = hypot(vx, vy) || 1e-6,
      r = [vy / e, -vx / e, 0],
      o = [(-vx * vz) / e, (-vy * vz) / e, e],
      ty = Math.tan(((k.fov || 45) * Math.PI) / 360),
      tx = ty * (k.seite || 1.78),
      N = [18, 10];
    let garten = 0,
      wand = 0;
    for (let j = 0; j < N[1]; j++)
      for (let i = 0; i < N[0]; i++) {
        const a = ((i + 0.5) / N[0]) * 2 - 1,
          c = 1 - ((j + 0.5) / N[1]) * 2,
          [dx, dy, dz] = [vx + r[0] * a * tx + o[0] * c * ty, vy + r[1] * a * tx + o[1] * c * ty, vz + o[2] * c * ty],
          boden = dz < -1e-4 ? (k.p[2] - z) / -dz : 1e9;
        let t = boden;
        for (const h of D.haus) {
          if (h.weg) continue;
          h.P.forEach((p, n) => {
            const q = h.P[(n + 1) % h.P.length],
              ex = q[0] - p[0],
              ey = q[1] - p[1],
              det = dx * ey - dy * ex;
            if (abs(det) < 1e-9) return;
            const s = ((p[0] - k.p[0]) * ey - (p[1] - k.p[1]) * ex) / det,
              u = ((p[0] - k.p[0]) * dy - (p[1] - k.p[1]) * dx) / det;
            if (s > 0 && s < t && u >= 0 && u <= 1 && k.p[2] + dz * s < z + (h.h || 3)) t = s;
          });
        }
        if (t < boden) wand += t < 12 ? 1 : 0;
        else if (t < 60 && GBFORM.drin(D.grenze, k.p[0] + dx * t, k.p[1] + dy * t)) garten++;
      }
    return { garten: garten / (N[0] * N[1]), wand: wand / (N[0] * N[1]) };
  }
  // does an outline lie on a sheet: at least a strip of it, not just a corner
  function beruehrt(P, B) {
    const dx = (B.x1 - B.x0) / 12,
      dy = (B.y1 - B.y0) / 12;
    let n = 0;
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 12; j++) if (GBFORM.drin(P, B.x0 + dx * (i + 0.5), B.y0 + dy * (j + 0.5))) n++;
    return n > 1;
  }
  // ---------------- a place for a number ----------------
  // meide: [{ x, y, r, k }] what is there already (k: how much it matters, 4); o: { schritt: metres between two tries, r: how much room it needs, gern: [x, y] rather near there }
  function punkt(P, meide = [], o = {}) {
    const [x0, x1, y0, y1] = GBFORM.kasten(P),
      s = o.schritt || max(0.15, min(1, max(x1 - x0, y1 - y0) / 24)),
      r = o.r || 0.8;
    let best = null;
    for (let y = y0 + s / 2; y < y1; y += s)
      for (let x = x0 + s / 2; x < x1; x += s) {
        const a = GBFORM.abstand(P, x, y);
        if (a <= 0) continue;
        if (o.drin && !o.drin(x, y)) continue;
        // room at the edge counts until the number fits, then only a little
        let w = min(a, r) * 3 + min(a, 4 * r) * 0.25;
        for (const q of meide) {
          const d = hypot(q.x - x, q.y - y) - (q.r || r) - r,
            k = q.k ?? 4;
          if (d < 0) w += d * k;
          else if (d < r) w -= (r - d) * 0.1 * k;
        }
        if (o.gern) w -= hypot(o.gern[0] - x, o.gern[1] - y) * 0.02;
        if (!best || w > best.w) best = { x, y, r: a, w };
      }
    if (best) return best;
    const c = P.reduce((t, p) => [t[0] + p[0] / P.length, t[1] + p[1] / P.length], [0, 0]);
    return { x: c[0], y: c[1], r: 0, w: -9 };
  }
  function zettel() {
    const L = [],
      last = q => L.reduce((s, b) => s + max(0, min(b[2], q[2]) - max(b[0], q[0])) * max(0, min(b[3], q[3]) - max(b[1], q[1])), 0); // prettier-ignore
    return {
      L,
      dazu: q => L.push(q),
      // (the first of two that are as good)
      beste(Q) {
        let b = null,
          l = 1e9;
        for (const q of Q) {
          const v = last(q.k);
          if (v < l - 1e-6) [b, l] = [q, v];
        }
        if (b) L.push(b.k);
        return b;
      },
    };
  }
  // ---------------- kinds and their numbers ----------------
  // how a thing is drawn
  function art(d) {
    const t = d.typ,
      n = d.name;
    if (/^boden-(eben|mulde)|^huegel|^hangterrasse/.test(t)) return 'boden';
    if (/^boden-|^schwellenstufen/.test(t)) return 'stufen';
    if (/rasen/i.test(t) || (/^platz-/.test(t) && /rasen/i.test(n))) return 'rasen';
    if (/^wiese/.test(t) || /^Gemähter/.test(n)) return 'wiese';
    if (/^(teich|bach|wasserlauf|quellstein)/.test(t)) return 'wasser';
    if (/^(hecke|wildhecke)/.test(t)) return 'hecke';
    if (/^(mauer|trockenmauer)/.test(t)) return 'mauer';
    if (
      /^(zaun|sichtschutz|maschendraht|stabmatte|jaegerzaun|lattenzaun|koppelzaun|weidenzaun|gartentor|einfahrtstor)/.test(
        t
      )
    )
      return 'zaun';
    if (/^(beet|stauden|gemuese|ufer-(steingarten|kraeuter|wild)|vs-schilfbeet)/.test(t)) return 'beet';
    if (/^(weg|platz|kies|platten|trittsteine|mulchweg|hirnplatz|holzdeck|holzsteg|ufer-tritte)/.test(t))
      return 'belag';
    if (d.kind === 'haus' || d.kind === 'offen') return 'bau';
    return d.m2 >= 1.5 && t !== 'ding' ? 'klein' : 'ding';
  }
  function sorten(D) {
    const M = new Map();
    for (const d of D.dinge) {
      const k = d.gruppe + '|' + d.name,
        z = M.get(k) || M.set(k, { name: d.name, gruppe: d.gruppe, art: art(d), L: [], n: 0, m2: 0, lang: 0, eur: 0, eigen: 0, std: 0 }).get(k); // prettier-ignore
      z.L.push(d);
      z.n++;
      z.m2 += d.m2;
      z.lang += d.lang || 0;
      z.eur += d.eur;
      z.eigen += d.eigen;
      z.std += d.std;
    }
    const rang = g => (FOLGE.includes(g) ? FOLGE.indexOf(g) : FOLGE.length - 2.5),
      // what is furniture and small things has no number: one sees what it is, and nobody lays it out by the plan
      dinge = [...M.values()].sort(
        (a, b) => rang(a.gruppe) - rang(b.gruppe) || b.m2 - a.m2 || a.name.localeCompare(b.name, 'de')
      ),
      G = new Map();
    for (const p of D.gehoelze) {
      const z = G.get(p.key) || G.set(p.key, { ...p, L: [], n: 0, eur: 0, fest: 0 }).get(p.key);
      z.L.push(p);
      z.n++;
      z.eur += p.eur;
      if (p.fest) z.fest++;
    }
    let nr = 0;
    for (const z of dinge) if (z.art !== 'ding') z.nr = ++nr;
    // trees first, then shrubs, at last the herbs that stand alone, each by their size
    const wuchs = z => (z.wuchs === 'kraut' ? 2 : z.wuchs === 'baum' || z.h >= 7 ? 0 : 1),
      gehoelze = [...G.values()].sort((a, b) => wuchs(a) - wuchs(b) || b.h - a.h || a.name.localeCompare(b.name, 'de')); // prettier-ignore
    for (const z of gehoelze) ((z.nr = ++nr), (z.baum = wuchs(z) === 0), (z.kraut = wuchs(z) === 2));
    return { dinge, gehoelze };
  }
  function menge(z) {
    if (z.art === 'stufen' && z.lang) return knapp(z.lang) + ' m';
    if (z.art === 'hecke' || z.art === 'mauer' || z.art === 'zaun') return z.lang ? knapp(z.lang) + ' m' : z.n > 1 ? z.n + ' Stück' : knapp(max(z.L[0].w, z.L[0].d)) + ' m'; // prettier-ignore
    if (z.L[0].flaeche) return knapp(z.m2) + ' m²';
    if (z.n > 1) return z.n + ' Stück';
    return `${knapp(z.L[0].w)} × ${knapp(z.L[0].d)} m`;
  }
  // ---------------- what grows in the beds ----------------
  const summe = (L, f) => L.reduce((s, q) => s + f(q), 0),
    hoch = v => (v >= 0.995 ? de(v, 1).replace(/,0$/, '') + ' m' : round(v * 20) * 5 + ' cm');
  function masse(z) {
    const L = z.L,
      d = L[0],
      nah = v => L.every(q => abs((q[v] || 0) - (d[v] || 0)) < 0.06),
      steht = /^(bau|klein|hecke|mauer|zaun)$/.test(z.art) && nah('h') && d.h >= 0.35 ? `, ${hoch(d.h)} hoch` : '';
    if (L.every(q => q.lang)) {
      const B = L.map(q => q.breit || 0),
        b = [min(...B), max(...B)].map(v => de(v, 1).replace(/,0$/, ''));
      return `${knapp(z.lang)} m lang${z.n > 1 ? ` in ${z.n} Stücken` : ''}${b[1] !== '0' ? `, ${b[0] === b[1] ? b[0] : b.join(' bis ')} m breit` : ''}${steht}`; // prettier-ignore
    }
    const E = L.map(q => q.erde).filter(Boolean),
      wand = max(0, ...E.map(e => e.hoch)),
      erde = E.length ? [wand > 0.05 && `Mauern bis ${hoch(wand)} hoch, zusammen ${knapp(summe(E, e => e.lang))} m lang`, summe(E, e => e.ab + e.auf) > 0.5 && `${knapp(summe(E, e => e.ab))} m³ abtragen, ${knapp(summe(E, e => e.auf))} m³ auffüllen`].filter(Boolean).map(s => '; ' + s).join('') : ''; // prettier-ignore
    const gross = q => (q.flaeche || q.P.length > 6 ? knapp(q.m2) + ' m²' : `${knapp(q.w)} × ${knapp(q.d)} m`),
      G = L.slice().sort((a, b) => b.m2 - a.m2).map(gross); // prettier-ignore
    if (z.n === 1) return G[0] + steht + erde;
    if (new Set(G).size === 1) return `${z.n} Stück, je ${G[0]}${steht}${erde}`;
    return `${z.n} Stück: ${G.slice(0, 6).join(', ')}${G.length > 6 ? ` und ${G.length - 6} kleinere` : ''}${steht}${erde}`;
  }
  function felder(L, raster) {
    const M = new Map();
    for (const [x, y, n = 1] of L) ((k) => M.set(k, (M.get(k) || 0) + n))(raster.feld(x, y)); // prettier-ignore
    const wert = f => ((m) => m[1].length * 1e6 + [...m[1]].reduce((s, c) => s * 26 + c.charCodeAt(0), 0) * 1000 + +m[2])(/^([A-Z]+)(\d+)$/.exec(f)); // prettier-ignore
    return [...M].map(([feld, n]) => ({ feld, n })).sort((a, b) => wert(a.feld) - wert(b.feld));
  }
  function stauden(D, sort) {
    const A = new Map(),
      beete = [];
    for (const z of sort.dinge) {
      const R = new Map();
      // (a meadow is sown, nobody buys its daisies one by one)
      if (z.art === 'wiese' || z.art === 'rasen') continue;
      for (const d of z.L)
        for (const [k, n] of Object.entries(d.arten || {})) {
          if (!(n > 0) || !D.arten[k] || !D.arten[k].name) continue;
          R.set(k, (R.get(k) || 0) + n);
        }
      if (!R.size) continue;
      const n = [...R.values()].reduce((s, v) => s + v, 0);
      beete.push({ nr: z.nr, name: z.name, n: z.n, m2: z.m2, pflanzen: n, je: n / max(0.1, z.m2), L: z.L.map(d => ({ p: GBFORM.mitte(d.P), m2: d.m2, n: summe(Object.entries(d.arten || {}), ([k, v]) => (R.has(k) ? v : 0)) })), arten: [...R].sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ key: k, name: D.arten[k].name, n })) }); // prettier-ignore
      for (const [k, v] of R) {
        const q = A.get(k) || A.set(k, { key: k, ...D.arten[k], n: 0, in: [] }).get(k);
        q.n += v;
        q.in.push(z.nr);
      }
    }
    const von = q => (q.bl.length ? q.bl[0][0] : 400);
    return { beete, arten: [...A.values()].sort((a, b) => von(a) - von(b) || a.name.localeCompare(b.name, 'de')) };
  }
  // ---------------- what has to be bought ----------------
  // the list of the garden as one orders it (gbau/gb_einkauf.js: D.einkauf), for a document that has every plant in a table of its own: the perennials are one line here, trees and shrubs
  // another; the timber has its lengths
  const EINZELN = 'Stauden und Kräuter, einzeln gesetzt';
  function bestellung(D) {
    const G = D.gehoelze.filter(g => !g.fest),
      baum = [['Bäume und Sträucher', false], [EINZELN, true]].map(([name, kraut]) => [name, G.filter(g => (g.wuchs === 'kraut') === kraut)]).filter(([, Q]) => Q.length).map(([name, Q]) => ({ name, n: Q.length, einheit: 'Stück', arten: new Set(Q.map(g => g.key)).size, eur: summe(Q, g => g.eur), fuer: [], liste: name })), // prettier-ignore
      L = D.einkauf.gruppen.map(g => {
        const T = g.zeilen.filter(z => z.topf),
          rest = g.zeilen.filter(z => !z.topf).map(z => ({ name: z.was, n: z.menge, einheit: z.einheit, dazu: z.laengen && z.laengen.length ? '' : z.dazu, kg: z.kg, eur: z.eur, fuer: z.fuer, laengen: z.laengen || [] })), // prettier-ignore
          topf = T.length ? [{ name: 'Stauden, Gräser und Kräuter im 9-cm-Topf', n: summe(T, z => ceil(z.menge - 1e-6)), einheit: 'Stück', arten: T.length, eur: summe(T, z => z.eur), fuer: [], liste: 'Stauden, Gräser und Kräuter' }] : []; // prettier-ignore
        return { id: g.id, name: g.name, wo: g.wo, eur: g.eur, zeilen: [...(g.id === 'pflanzen' ? baum : []), ...topf, ...rest] }; // prettier-ignore
      });
    if (baum.length && !L.some(g => g.id === 'pflanzen')) {
      const [id, name, wo] = ['pflanzen', 'Pflanzen und Saatgut', 'Baumschule, Gärtnerei'],
        i = L.findIndex(g => !['erd', 'lose', 'holz'].includes(g.id));
      L.splice(i < 0 ? L.length : i, 0, { id, name, wo, eur: 0, zeilen: baum });
    }
    for (const g of L) if (g.id === 'pflanzen') g.eur += summe(baum, z => z.eur);
    return { gruppen: L, fracht: D.einkauf.fracht || '', eur: summe(L, g => g.eur) };
  }
  // ---------------- whose data it is ----------------
  // (on paper nobody can click: where a licence says „siehe Link“ stands the address itself)
  function quelle(q) {
    const wo = String(q.link || '').replace(/^https?:\/\/(www\.)?/, '').replace(/[?#].*$/, '').replace(/\/$/, ''), // prettier-ignore
      frei = String(q.lizenz || '').replace(/ ?\((siehe Link|see link)\)/, wo ? ` (${wo})` : ''),
      von = [q.von, frei, q.stand].filter(Boolean).join(', ');
    return [[].concat(q.was || []).join(', '), von].filter(Boolean).join(': ');
  }
  // ---------------- what comes into being ----------------
  function gruppen(D, sort) {
    const G = new Map();
    for (const z of sort.dinge) {
      const g = G.get(z.gruppe) || G.set(z.gruppe, { titel: z.gruppe, Z: [], eur: 0, std: 0 }).get(z.gruppe);
      g.Z.push(z);
      g.eur += z.eur;
      g.std += z.std;
    }
    const L = [...G.values()];
    if (sort.gehoelze.length) {
      const g = {
          titel: sort.gehoelze.every(z => z.kraut) ? EINZELN : 'Bäume und Sträucher',
          Z: sort.gehoelze,
          eur: sort.gehoelze.reduce((s, z) => s + z.eur, 0),
          std: 0,
          gruen: true,
        },
        i = L.findIndex(q => q.titel === 'Beete, Rasen und Wiesen');
      L.splice(i < 0 ? L.length : i + 1, 0, g);
    }
    const U = D.umbau || [];
    if (U.length) L.push({ titel: 'Umbau', Z: U.map(u => ({ name: u.name, art: 'umbau', L: [{}], n: 1, m2: 0, eur: u.eur })), eur: summe(U, u => u.eur), std: summe(U, u => u.std) }); // prettier-ignore
    return L;
  }
  // ---------------- the garden from the air ----------------
  // az: the compass direction the camera stands in, el: how high (degrees)
  function flug(Q, { az, el, fov, seite, rand = 0.04 }) {
    const { sin, cos, tan } = Math,
      RAD = Math.PI / 180,
      a = az * RAD,
      e = el * RAD,
      // from the camera to what it looks at, to the right, up
      v = [-sin(a) * cos(e), -cos(a) * cos(e), -sin(e)],
      r = [-cos(a), sin(a), 0],
      o = [-sin(a) * sin(e), -cos(a) * sin(e), cos(e)],
      ty = tan((fov * RAD) / 2) * (1 - 2 * rand),
      tx = ty * seite,
      mal = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    let b = [0, 1, 2].map(i => (min(...Q.map(q => q[i])) + max(...Q.map(q => q[i]))) / 2),
      d = 10;
    for (let k = 0; k < 24; k++) {
      // how far away it has to be for each point, then the middle of what it sees into the middle of the picture
      const M = Q.map(q => ((w) => [mal(w, r), mal(w, o), mal(w, v)])([q[0] - b[0], q[1] - b[1], q[2] - b[2]])); // prettier-ignore
      d = max(...M.map(m => max(abs(m[0]) / tx, abs(m[1]) / ty) - m[2]), 4);
      const X = M.map(m => m[0] / (m[2] + d)),
        Y = M.map(m => m[1] / (m[2] + d)),
        dx = ((min(...X) + max(...X)) / 2) * d,
        dy = ((min(...Y) + max(...Y)) / 2) * d;
      if (abs(dx) + abs(dy) < 0.01) break;
      b = b.map((q, i) => q + r[i] * dx + o[i] * dy);
    }
    return { p: b.map((q, i) => q - v[i] * d), b, d };
  }
  // the everyday name of a plant in a bed; what is added in brackets for the shelf goes
  const OHNE = {
    lampenputzer: 'Lampenputzergras',
    federgras: 'Federgras',
    farn: 'Wurmfarn',
    t_tannenwedel: 'Tannenwedel',
  };
  // … and the name a nursery sorts it under, where the lists of plants have none (or that of a cousin: salbei there is the one for the kitchen);
  // the genus alone where any of its garden kinds will do
  const LATEIN = {
    rittersporn: 'Delphinium elatum', rose: 'Rosa', margerite: 'Leucanthemum × superbum', tuerkenmohn: 'Papaver orientale', storchschnabel: 'Geranium', lampenputzer: 'Pennisetum alopecuroides',
    purpurgloeckchen: 'Heuchera', zierlauch: 'Allium', eisenkraut: 'Verbena bonariensis', federgras: 'Stipa tenuissima', farn: 'Dryopteris filix-mas', astilbe: 'Astilbe', elfenblume: 'Epimedium',
    oregano: 'Origanum vulgare', kamille: 'Matricaria chamomilla', wolfsmilch: 'Euphorbia', steinkraut: 'Aurinia saxatilis', salbei: 'Salvia nemorosa', kuechensalbei: 'Salvia officinalis',
    beinwell: 'Symphytum officinale', t_minze: 'Mentha aquatica', t_weiderich: 'Lythrum salicaria', t_iris: 'Iris pseudacorus', t_segge: 'Carex', t_sumpfdotter: 'Caltha palustris',
    t_vergiss: 'Myosotis scorpioides', t_kolben: 'Typha', t_schilf: 'Phragmites australis', t_hechtkraut: 'Pontederia cordata', t_tannenwedel: 'Hippuris vulgaris', t_pfennig: 'Lysimachia nummularia',
    salomonssiegel: 'Polygonatum', klatschmohn: 'Papaver rhoeas', kornblume: 'Centaurea cyanus', krokus: 'Crocus', christrose: 'Helleborus niger', bergenie: 'Bergenia', dahlie: 'Dahlia', erdbeere: 'Fragaria × ananassa', walderdbeere: 'Fragaria vesca',
  }; // prettier-ignore
  return {
    OHNE,
    LATEIN,
    MASS,
    BILD,
    massstab,
    kasten,
    flaeche,
    raster,
    blaetter,
    schnitte,
    naht,
    dicht,
    eigen,
    punkt,
    zettel,
    art,
    sorten,
    menge,
    masse,
    hoch,
    felder,
    stauden,
    EINZELN,
    bestellung,
    gruppen,
    quelle,
    flug,
    de,
    knapp,
    eur,
    grob,
  };
})();
window.GGPAPIERREIN = GGPAPIERREIN;
