// ===================== planer: finds of several sources put together, doubles once, sorted into the property and around it (MISCH, pure) =====================
// The official map, OpenStreetMap and the aerial photo each know the same hedge a little differently. The earlier list wins (the official map comes first); a later
// one adds what is missing and fills in what was only guessed (breiteGeschaetzt, belagGeschaetzt, hoeheGeschaetzt, geschaetzt), a name, the kind of a tree.
//   MISCH.zusammen({ grenze, radius = 120 }, { haeuser: [haus …], listen: [[thing …] of the best source, [thing …] of the next …] })
//       → { bestand: [thing with an id …], umgebung: { radius, haeuser, baeume: [[x, y, krone, hoehe, art?] …], wege, wasser, flaechen, linien } } (grund_schema.js)
//   MISCH.schnitt(A, B) → [{ umriss, loecher? } …]  what two outlines ([[x, y] …] or { umriss, loecher }) share, the largest piece first, rings counter-clockwise
//   MISCH.teile(L, f) → [{ linie, innen } …]  a line cut where f changes its sign (f(x, y): metres inside, below 0 outside); neighbours share the point of the cut
// The given lists are never changed. Pitfalls:
// – Doubles are looked for between lists, never within one: two lanes drawn apart stay two. Houses count as doubles only between two values of `quelle`.
// – A line is a double only where it runs beside a known one, not where it crosses it or goes on beyond its end. Tracks (art gleis) and roads are two families.
// – A line inside an outline of its family goes as well: a way across a square of an earlier list (a weg with umriss, or a flaeche 'platz'), a stream in any pond.
// – A bridge or steps only the later list knows part the known way: that stretch becomes a way of its own with bruecke: true or art 'treppe'.
// – What of an area lies on the property is in bestand, its whole outline in umgebung if it reaches beyond (the largest first): draw umgebung only outside the border.
// – Trees made up along a drawn row (reihe: true, or sicher 0.5) give way to real ones and to roads. Shrubs outside are in umgebung.baeume, art 'strauch' if unknown.
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUND } from '../grund_schema.js';
export const MISCH = (() => {
  const { abstand, drin, kasten, laenge, fuss, mitte } = GBFORM,
    { inhalt } = GRUND,
    NAH = 60, // so near the origin (m) things are kept finer
    ZONE = 20, // so far beyond the border a line that touches the property still goes with it
    BAEUME = 600;
  const r1 = v => Math.round(v * 10) / 10 + 0, // (+ 0: never −0)
    r2 = v => Math.round(v * 100) / 100 + 0,
    fein = p => [r2(p[0]), r2(p[1]), ...p.slice(2).map(r2)],
    // cm near the origin, dm beyond; done twice it changes nothing
    rund = p => {
      const q = fein(p);
      return Math.hypot(q[0], q[1]) > NAH ? q.map(r1) : q;
    },
    gleich = (a, b) => a[0] === b[0] && a[1] === b[1],
    einmal = (L, zu) => L.filter((p, i) => !gleich(p, L[i + 1] || (zu ? L[0] : []))),
    auf = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
    getrennt = (a, b, d = 0) => a[0] > b[1] + d || b[0] > a[1] + d || a[2] > b[3] + d || b[2] > a[3] + d;

  // ---------------- outline ∩ outline ----------------
  // Both are laid on a grid of a tenth of a millimetre and broken where they meet, until they have nothing but corners and whole sides in common. From then on every
  // question is one of whole numbers and answered exactly: a side of the one lies inside the other, outside or on its edge. The sides inside are strung together again.
  const M = 1e4,
    kreuz = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
    name = p => p[0] + ' ' + p[1];
  // the sides of a region with its inside on their left: the outline counter-clockwise, its holes clockwise
  const rand = d =>
    (Array.isArray(d) ? [d] : [d.umriss, ...(d.loecher || [])]).flatMap((r, k) => {
      const P = r.map(p => [Math.round(p[0] * M), Math.round(p[1] * M)]);
      if (inhalt(P) > 0 !== !k) P.reverse();
      return P.map((a, i) => [a, P[(i + 1) % P.length]]).filter(e => !gleich(e[0], e[1]));
    });
  const kastenVon = E => kasten(E.map(e => e[0]));
  function brich(E, F) {
    const X = E.map(() => []),
      Y = F.map(() => []),
      K = kastenVon(F),
      k = F.map(kasten),
      // p lies on the line through a and b: between them?
      mitten = (p, a, b) =>
        !gleich(p, a) && !gleich(p, b) && (p[0] - a[0]) * (p[0] - b[0]) <= 0 && (p[1] - a[1]) * (p[1] - b[1]) <= 0;
    let neu = false;
    const dazu = (L, p) => (neu = L.push(p) > 0);
    E.forEach((e, i) => {
      const [a, b] = e,
        z = kasten(e);
      if (getrennt(z, K)) return;
      F.forEach(([c, d], j) => {
        if (getrennt(z, k[j])) return;
        const wc = kreuz(a, b, c),
          wd = kreuz(a, b, d),
          wa = kreuz(c, d, a),
          wb = kreuz(c, d, b);
        if (!wc && mitten(c, a, b)) dazu(X[i], c);
        if (!wd && mitten(d, a, b)) dazu(X[i], d);
        if (!wa && mitten(a, c, d)) dazu(Y[j], a);
        if (!wb && mitten(b, c, d)) dazu(Y[j], b);
        if (wa && wb && wc && wd && wa > 0 !== wb > 0 && wc > 0 !== wd > 0) {
          const p = auf(a, b, wa / (wa - wb)).map(Math.round);
          if (!gleich(p, a) && !gleich(p, b)) dazu(X[i], p);
          if (!gleich(p, c) && !gleich(p, d)) dazu(Y[j], p);
        }
      });
    });
    const stuecke = (G, Z) =>
      G.flatMap(([a, b], i) => {
        if (!Z[i].length) return [[a, b]];
        const weit = p => (p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1]),
          L = einmal([a, ...Z[i].sort((p, q) => weit(p) - weit(q)), b]);
        return L.slice(1).map((p, n) => [L[n], p]);
      });
    return neu && [stuecke(E, X), stuecke(F, Y)];
  }
  // the sides of E inside F. A side both have counts for one of them only (mit), and only if both have their inside on the same side of it
  function innere(E, F, mit) {
    const ecken = new Set(F.map(e => name(e[0]))),
      da = new Set(F.map(e => name(e[0]) + ' ' + name(e[1])));
    let ist = false,
      vorher = '';
    return E.filter(([a, b]) => {
      const na = name(a),
        nb = name(b),
        weiter = na === vorher && !ecken.has(na); // the other outline is not touched here: it goes on as before
      vorher = '';
      if (da.has(na + ' ' + nb)) return mit;
      if (da.has(nb + ' ' + na)) return false;
      vorher = nb;
      if (weiter) return ist;
      const m = auf(a, b, 0.5);
      ist = false;
      for (const [c, d] of F) if (c[1] > m[1] !== d[1] > m[1] && kreuz(c, d, m) > 0 === d[1] > c[1]) ist = !ist;
      return ist;
    });
  }
  function ringe(S) {
    const R = [],
      von = new Map(); // corner → the sides that leave it
    for (const e of S) {
      const n = name(e[0]);
      if (!von.has(n)) von.set(n, []);
      von.get(n).push(e);
    }
    for (const L of von.values())
      while (L.length) {
        let e = L.pop();
        const P = [],
          ort = new Map();
        for (let p = e[0]; ; p = e[1]) {
          const n = name(p);
          if (ort.has(n)) {
            // been here before: a ring of its own, and on from this corner if the walk began elsewhere
            const r = P.splice(ort.get(n));
            for (const q of r) ort.delete(name(q));
            R.push(r);
            if (!P.length) break;
          }
          ort.set(n, P.length);
          P.push(p);
          if (P.length === 1) continue;
          const W = von.get(n) || [];
          if (!W.length) break; // (only an outline that crosses itself ends like this)
          // where several sides leave: the sharpest turn to the left, so that pieces which only touch come apart
          const zurueck = Math.atan2(e[0][1] - p[1], e[0][0] - p[0]),
            dreh = W.map(([a, b]) => {
              const w = zurueck - Math.atan2(b[1] - a[1], b[0] - a[0]);
              return w > 1e-12 ? w : w + 2 * Math.PI;
            });
          e = W.splice(dreh.indexOf(Math.min(...dreh)), 1)[0];
        }
      }
    return R;
  }
  // in metres again, without the points in the middle of a straight side (the first one is asked last, when its neighbours are certain)
  function glatt(P) {
    const Q = [P[0]],
      ecke = (a, q, b) => Math.abs(kreuz(a, q, b)) > 15 * Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let i = 1; i < P.length; i++) if (ecke(Q[Q.length - 1], P[i], P[(i + 1) % P.length])) Q.push(P[i]);
    if (Q.length > 2 && !ecke(Q[Q.length - 1], Q[0], Q[1])) Q.shift();
    return Q.map(q => [q[0] / M, q[1] / M]);
  }
  function schnitt(A, B) {
    let E = rand(A),
      F = rand(B);
    if (!E.length || !F.length || getrennt(kastenVon(E), kastenVon(F))) return [];
    // (a point of the grid lies a little beside the line it cuts, which may bring a new meeting: two or three rounds)
    for (let i = 0, z; i < 12 && (z = brich(E, F)); i++) [E, F] = z;
    const R = ringe([...innere(E, F, true), ...innere(F, E, false)])
        .map(glatt)
        .filter(P => P.length > 2 && Math.abs(inhalt(P)) > 1e-3),
      S = R.filter(P => inhalt(P) > 0)
        .sort((a, b) => inhalt(b) - inhalt(a))
        .map(umriss => ({ umriss }));
    for (const P of R)
      if (inhalt(P) < 0 && S.length) {
        const m = auf(P[0], P[1], 0.5),
          s = S.filter(q => drin(q.umriss, m[0], m[1])).pop() || S[0];
        (s.loecher = s.loecher || []).push(P.reverse());
      }
    return S;
  }
  const groesse = d => Math.abs(inhalt(d.umriss)) - (d.loecher || []).reduce((s, r) => s + Math.abs(inhalt(r)), 0),
    gemeinsam = (A, B) => schnitt(A, B).reduce((s, q) => s + groesse(q), 0);

  // ---------------- lines ----------------
  function teile(L, f) {
    let v = f(L[0][0], L[0][1]),
      s = { linie: [L[0]], innen: v > 0 };
    const T = [s];
    for (let i = 1; i < L.length; i++) {
      const a = L[i - 1],
        b = L[i],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        wo = m => f(a[0] + ((b[0] - a[0]) * m) / l, a[1] + ((b[1] - a[1]) * m) / l);
      // no measure changes faster than the way itself: within |v| metres nothing can happen
      for (let g = 0, h; g < l; g = h) {
        h = Math.min(l, g + Math.max(Math.abs(v), 0.05));
        v = wo(h);
        if (v > 0 === s.innen) continue;
        let u = g,
          o = h;
        while (o - u > 1e-5) {
          const m = (u + o) / 2;
          if (wo(m) > 0 === s.innen) u = m;
          else o = m;
        }
        const p = auf(a, b, o / l);
        s.linie.push(p);
        T.push((s = { linie: [p], innen: !s.innen }));
      }
      s.linie.push(b);
    }
    // what only touches is no piece of its own
    const Z = [];
    for (const t of T) {
      const z = Z[Z.length - 1];
      if (z && (z.innen === t.innen || laenge(t.linie) < 0.01)) z.linie.push(...t.linie);
      else if (T.length < 2 || laenge(t.linie) >= 0.01) Z.push(t);
    }
    return Z.map(t => ({ linie: einmal(t.linie), innen: t.innen }));
  }
  // Douglas–Peucker, finer near the origin (k: finer still)
  function duenn(L, k = 1) {
    const da = L.map((_, i) => i === 0 || i === L.length - 1),
      offen = [[0, L.length - 1]];
    while (offen.length) {
      const [a, b] = offen.pop();
      let w = 1,
        wi = 0;
      for (let i = a + 1; i < b; i++) {
        const d = fuss(L[i], L[a], L[b]).d / (Math.hypot(L[i][0], L[i][1]) > NAH ? 0.8 : 0.3) / k;
        if (d > w) [w, wi] = [d, i];
      }
      if (wi) offen.push([a, wi], [wi, b]);
      da[wi] = true;
    }
    return L.filter((_, i) => da[i]);
  }
  function duennRing(P, k = 1) {
    // parted at the point furthest from the first one
    const weit = P.map(q => Math.hypot(q[0] - P[0][0], q[1] - P[0][1])),
      i = weit.indexOf(Math.max(...weit)),
      Q = einmal([...duenn(P.slice(0, i + 1), k), ...duenn([...P.slice(i), P[0]], k)].map(rund), true);
    return k > 0.1 && GBFORM.kreuzt(Q) ? duennRing(P, k / 3) : Q;
  }
  // a line with its lengths, to be asked for the place and the heading so many metres along
  const BREITE = { weg: 2.5, wasser: 1.5, hecke: 1, mauer: 0.35, zaun: 0.1 };
  function lauf(d) {
    const L = d.linie,
      s = [0];
    for (let i = 1; i < L.length; i++) s.push(s[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
    return { d, L, s, G: s[s.length - 1], K: kasten(L), b: d.breite || BREITE[d.typ] };
  }
  function stelle(Z, m) {
    let i = 1;
    while (i < Z.L.length - 1 && Z.s[i] < m) i++;
    return auf(Z.L[i - 1], Z.L[i], Math.max(0, Math.min(1, (m - Z.s[i - 1]) / (Z.s[i] - Z.s[i - 1] || 1))));
  }
  function kurs(Z, m) {
    const a = stelle(Z, m - 1.5),
      b = stelle(Z, m + 1.5),
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  }
  const stueck = (Z, a, b) => einmal([stelle(Z, a), ...Z.L.filter((_, i) => Z.s[i] > a && Z.s[i] < b), stelle(Z, b)]);
  // how many metres along Z is the place nearest to p
  function entlang(Z, p) {
    let d = Infinity,
      m = 0;
    for (let i = 1; i < Z.L.length; i++) {
      const q = fuss(p, Z.L[i - 1], Z.L[i]);
      if (q.d < d) [d, m] = [q.d, Z.s[i - 1] + q.t * (Z.s[i] - Z.s[i - 1])];
    }
    return m;
  }
  // a line parted at the stretches [from, to, what is different there]
  function zerteilt(a, T) {
    const L = [];
    let bis = 0;
    const dazu = (m, o) => {
      if (m - bis < 0.05) return;
      L.push({ ...lauf({ ...a.d, ...o, linie: stueck(a, bis, m) }), fam: a.fam });
      bis = m;
    };
    for (const [u, v, o] of T.sort((p, q) => p[0] - q[0])) {
      dazu(u);
      dazu(v, o);
    }
    dazu(a.G);
    return L;
  }
  // how far p lies beside Z, where both run the same way (w: the heading at p); Infinity beyond tol, across it and beyond its ends
  function neben(Z, p, w, tol) {
    let best = Infinity;
    for (let i = 1; i < Z.L.length; i++) {
      const q = fuss(p, Z.L[i - 1], Z.L[i]);
      if (q.d > tol || q.d >= best) continue;
      const m = Z.s[i - 1] + q.t * (Z.s[i] - Z.s[i - 1]),
        k = kurs(Z, m),
        vor = (ende, r) => ((p[0] - ende[0]) * k[0] + (p[1] - ende[1]) * k[1]) * r > 1;
      if (Math.abs(w[0] * k[1] - w[1] * k[0]) > 0.4226) continue; // sin 25°
      if ((m < 1 && vor(Z.L[0], -1)) || (m > Z.G - 1 && vor(Z.L[Z.L.length - 1], 1))) continue;
      best = q.d;
    }
    return best;
  }

  // ---------------- one thing in two sources ----------------
  const MARKE = { breite: 'breiteGeschaetzt', belag: 'belagGeschaetzt', hoehe: 'hoeheGeschaetzt' },
    ALLGEMEIN = ['laubbaum', 'nadelbaum'];
  // a stays; what it lacks or only guesses it takes from b
  function fuelle(a, b) {
    for (const k in MARKE) {
      const m = MARKE[k];
      if (b[k] === undefined || (a[k] !== undefined && (!a[m] || b[m]))) continue;
      a[k] = b[k];
      if (b[m]) a[m] = true;
      else delete a[m];
    }
    if (a.geschaetzt && !b.geschaetzt) {
      a.krone = b.krone;
      if (b.hoehe) a.hoehe = b.hoehe;
      delete a.geschaetzt;
    }
    for (const k of ['name', 'art', 'holz', 'trocken', 'funktion', 'geschosse', 'dach'])
      if (b[k] !== undefined && (a[k] === undefined || a[k] === 'unbekannt')) a[k] = b[k];
    if (ALLGEMEIN.includes(a.art) && b.art && !ALLGEMEIN.includes(b.art)) a.art = b.art;
  }
  const gereiht = d => d.reihe || d.sicher === 0.5, // made up along a drawn row, some nine metres apart
    REIHE = 5;
  // what an outline is, whatever a map calls it: a square may be an area or a way
  const sorte = d => (d.typ === 'wasser' ? 'wasser' : d.typ === 'weg' ? 'platz' : d.art);
  const imHaus = (h, x, y) => abstand(h.grundriss, x, y) > 0.5 && !(h.loecher || []).some(l => drin(l, x, y));
  // an outline with its holes, each ring put through r; what is no ring any more goes
  function mitRingen(d, r) {
    const loecher = (d.loecher || []).map(r).filter(GRUND.ARTEN.flaeche.muss.umriss);
    return loecher.length ? { umriss: r(d.umriss), loecher } : { umriss: r(d.umriss) };
  }
  // metres inside an outline, its holes are outside
  const tief = (d, x, y) => (d.loecher || []).reduce((t, l) => Math.min(t, -abstand(l, x, y)), abstand(d.umriss, x, y));
  function einmalig(listen) {
    let da = []; // { d, fam, and for a line what lauf says, for an outline K and F (m²) }
    for (const liste of listen) {
      const neu = [],
        anders = new Map(), // known line → its stretches that are a bridge or steps
        wissen = new Map(), // known thing → [[how much of it, what this list has there] …]
        auch = (a, wert, d) => wissen.set(a.d, [...(wissen.get(a.d) || []), [wert, d]]);
      for (const d of liste) {
        const fam = d.umriss ? sorte(d) : d.art === 'gleis' ? 'gleis' : d.typ,
          alte = da.filter(a => a.fam === fam || (fam === 'weg' && a.fam === 'platz'));
        if (d.linie) {
          const Z = { ...lauf(d), fam },
            weit = a => Math.min(fam === 'weg' ? 4 : 1e9, Math.max(1.5, 0.6 * Math.max(Z.b, a.b || 0))),
            nahe = alte.filter(a => (a.L || a.fam === 'platz') && !getrennt(a.K, Z.K, weit(a))),
            n = Math.max(1, Math.ceil(Z.G / 2)),
            q = Z.G / n,
            bekannt = [],
            meter = new Map();
          if (Z.G < 0.05) continue;
          for (let i = 0; i < n; i++) {
            const p = stelle(Z, (i + 0.5) * q),
              w = kurs(Z, (i + 0.5) * q);
            let best = Infinity,
              wer = null;
            for (const a of nahe) {
              const e = a.L ? neben(a, p, w, weit(a)) : tief(a.d, p[0], p[1]) > 0 ? 0 : Infinity;
              if (e < best) [best, wer] = [e, a];
            }
            bekannt.push(!!wer);
            if (wer) meter.set(wer, (meter.get(wer) || 0) + q);
          }
          const o = d.bruecke ? { bruecke: true } : d.art === 'treppe' ? { art: 'treppe' } : null;
          for (const [a, m] of meter) {
            if (!a.L) continue; // (a square learns nothing from a way across it)
            if (m >= Math.min(6, a.G / 2)) auch(a, m, d);
            if (!o || m < 0.7 * Z.G || a.d.bruecke || a.d.art === 'treppe') continue;
            const [u, v] = [Z.L[0], Z.L[Z.L.length - 1]].map(p => entlang(a, p)).sort((p, q) => p - q);
            anders.set(a, [...(anders.get(a) || []), [u, v, o]]);
          }
          if (!meter.size) neu.push(Z);
          else
            for (let i = 0, j; i < n; i = j + 1) {
              for (j = i; j < n && !bekannt[j];) j++;
              // (a step into what is known, so that no gap is left)
              if ((j - i) * q > 4) {
                const linie = stueck(Z, Math.max(0, i - 1) * q, Math.min(n, j + 1) * q);
                neu.push({ ...lauf({ ...d, linie }), fam });
              }
            }
        } else if (d.umriss) {
          const K = kasten(d.umriss),
            F = groesse(d),
            nass = fam === 'wasser';
          let summe = 0,
            meist = [0];
          if (F < 0.1) continue;
          for (const a of alte) {
            if (a.L || getrennt(a.K, K)) continue;
            const g = gemeinsam(d, a.d);
            summe += nass && g > 0.5 * a.F ? F : g;
            if (g > meist[0]) meist = [g, a];
          }
          if (summe > (nass ? 0.5 : 0.6) * F) auch(meist[1], meist[0], d);
          else neu.push({ d, fam, K, F });
        } else {
          let best = Infinity,
            wer = null;
          for (const a of alte) {
            const e = Math.hypot(a.d.x - d.x, a.d.y - d.y),
              nah = gereiht(d) ? REIHE : Math.max(1.5, 0.35 * Math.max(a.d.krone, d.krone));
            // (one of a drawn row does not swallow a real one: it goes itself, below)
            if (e < best && e < nah && (gereiht(d) || !gereiht(a.d))) [best, wer] = [e, a];
          }
          if (wer) auch(wer, -best, d);
          else neu.push({ d, fam });
        }
      }
      // who has the most of it speaks first
      for (const [a, L] of wissen) for (const [, d] of L.sort((p, q) => q[0] - p[0])) fuelle(a, d);
      da = [...da.flatMap(a => (anders.has(a) ? zerteilt(a, anders.get(a)) : [a])), ...neu];
    }
    return da;
  }

  // ---------------- all of it ----------------
  const RANG = ['haus', 'baum', 'strauch', 'hecke', 'zaun', 'mauer', 'weg', 'wasser', 'flaeche'],
    IN = { weg: 'wege', wasser: 'wasser', flaeche: 'flaechen', hecke: 'linien', zaun: 'linien', mauer: 'linien' };
  function zusammen({ grenze, radius = 120 }, { haeuser = [], listen = [] } = {}) {
    // copies of what can be used, without the names other modules gave
    const gut = L =>
        (L || []).flatMap(d => {
          const o = GRUND.ding(d);
          if (typeof o === 'string') return [];
          delete o.id;
          if (o.linie) delete o.umriss;
          if (o.loecher) o.loecher = [].concat(o.loecher).filter(GRUND.ARTEN.flaeche.muss.umriss);
          return [o];
        }),
      alle = (listen || []).map(gut),
      H = [];
    for (const h of [
      ...gut((haeuser || []).map(d => ({ ...d, typ: 'haus' }))),
      ...alle.flat().filter(d => d.typ === 'haus'),
    ]) {
      const flach = d => ({ umriss: d.grundriss, loecher: d.loecher }), // (a court is no part of the house)
        G = flach(h),
        K = kasten(h.grundriss);
      let summe = 0,
        meist = [0];
      for (const a of H) {
        const g = a.quelle === h.quelle || getrennt(kasten(a.grundriss), K) ? 0 : gemeinsam(G, flach(a));
        summe += g;
        if (g > meist[0]) meist = [g, a];
      }
      if (summe > 0.5 * groesse(G)) fuelle(meist[1], h);
      else H.push(h);
    }
    let da = einmalig(alle.map(L => L.filter(d => d.typ !== 'haus')));
    // trees: none in a house; those of a drawn row neither on a road nor where a real one stands
    const Hk = H.map(h => kasten(h.grundriss)),
      echt = da.filter(a => a.d.typ === 'baum' && !gereiht(a.d)).map(a => a.d),
      wege = da.filter(a => a.L && a.d.typ === 'weg'),
      steht = d => {
        const k = [d.x, d.x, d.y, d.y];
        if (H.some((h, i) => !getrennt(Hk[i], k) && imHaus(h, d.x, d.y))) return false;
        if (!gereiht(d)) return true;
        if (echt.some(e => Math.hypot(e.x - d.x, e.y - d.y) < Math.max(REIHE, 0.35 * e.krone))) return false;
        return !wege.some(w => !getrennt(w.K, k, w.b) && w.L.some((p, i) => i && fuss([d.x, d.y], w.L[i - 1], p).d < w.b / 2 + 0.3)); // prettier-ignore
      };
    const punkt = a => !a.L && !a.F,
      // streams end at the pond
      teiche = da.filter(a => a.F && a.d.typ === 'wasser');
    da = da.flatMap(a => {
      if (punkt(a)) return steht(a.d) ? [a] : [];
      const nass = a.L && a.d.typ === 'wasser' ? teiche.filter(t => !getrennt(t.K, a.K)) : [];
      if (!nass.length) return [a];
      const T = teile(a.L, (x, y) => Math.max(...nass.map(t => tief(t.d, x, y))));
      if (!T.some(t => t.innen)) return [a];
      return T.filter(t => !t.innen && laenge(t.linie) > 1).map(t => lauf({ ...a.d, linie: t.linie }));
    });

    // ---------------- on the property or around it ----------------
    const P = inhalt(grenze) < 0 ? grenze.slice().reverse() : grenze,
      f = (x, y) => abstand(P, x, y),
      m = mitte(P),
      R = radius + 5,
      Q = [
        [-R, -R],
        [R, -R],
        [R, R],
        [-R, R],
      ],
      imBild = (x, y) => R - Math.max(Math.abs(x), Math.abs(y)),
      bestand = [],
      U = { radius, haeuser: [], baeume: [], wege: [], wasser: [], flaechen: [], linien: [] };
    for (const h of H) {
      const { grundriss, flaechen, loecher, ...o } = h,
        hier = gemeinsam({ umriss: grundriss }, P) > 0.3 * Math.abs(inhalt(grundriss)),
        q = hier ? fein : rund,
        // (a very narrow one thinned is nothing)
        ring = r => {
          const d = hier || flaechen ? [] : duennRing(r);
          return d.length > 2 ? d : einmal(r.map(q), true);
        };
      const { umriss, ...rest } = mitRingen({ umriss: grundriss, loecher }, ring);
      if (umriss.length < 3 || (!hier && imBild(...mitte(grundriss)) < 0)) continue;
      if (flaechen) rest.flaechen = flaechen.map(F => F.map(q));
      (hier ? bestand : U.haeuser).push({ ...o, grundriss: umriss, ...rest });
    }
    for (const { d } of da.filter(punkt))
      if (f(d.x, d.y) >= -0.5) bestand.push({ ...d, x: r2(d.x), y: r2(d.y) });
      else if (imBild(d.x, d.y) >= 0) {
        const art = d.art || (d.typ === 'strauch' ? 'strauch' : undefined);
        U.baeume.push([...[d.x, d.y, d.krone, d.hoehe || 1.35 * d.krone].map(r1), ...(art ? [art] : [])]);
      }
    const weit = b => Math.hypot(b[0] - m[0], b[1] - m[1]);
    U.baeume = U.baeume.sort((a, b) => weit(a) - weit(b)).slice(0, BAEUME);

    for (const { d } of da.filter(a => a.L)) {
      // what belongs to the property: runs along its border or inside for two metres (or as good as all of it)
      const saum = IN[d.typ] === 'linien' ? 1 : -0.1,
        hier = L => {
          const l = teile(L, (x, y) => f(x, y) + saum).reduce((s, t) => s + (t.innen ? laenge(t.linie) : 0), 0);
          return l >= Math.min(2, 0.9 * laenge(L));
        },
        T = teile(d.linie, (x, y) => f(x, y) + ZONE).map(t => ({ L: t.linie, da: t.innen && hier(t.linie) }));
      // (a rest of less than a metre is not worth a cut)
      T.forEach((t, i) => (t.da = t.da || (laenge(t.L) < 1 && [T[i - 1], T[i + 1]].some(n => n && n.da))));
      const Z = [];
      for (const t of T) {
        const z = Z[Z.length - 1];
        if (z && z.da === t.da) z.L.push(...t.L.slice(1));
        else {
          const L = t.L.slice();
          if (z) L[0] = z.L[z.L.length - 1] = rund(L[0]); // both keep this point
          Z.push({ L, da: t.da });
        }
      }
      for (const z of Z)
        if (z.da) bestand.push({ ...d, linie: einmal(z.L.map(fein)) });
        else
          for (const t of teile(z.L, imBild)) {
            const linie = einmal(duenn(t.linie).map(rund));
            if (t.innen && linie.length > 1 && laenge(linie) >= 1) U[IN[d.typ]].push({ ...d, linie });
          }
    }

    for (const { d } of da.filter(a => a.F)) {
      const { umriss, loecher, ...o } = d,
        S = schnitt(d, P),
        hier = S.reduce((s, q) => s + groesse(q), 0),
        ganz = groesse(d),
        alles = hier > 0.97 * inhalt(P); // (says nothing special about the property)
      if (!alles)
        for (const s of S) {
          // (less than two square metres, or a strip along the border: only differences in drawing – unless it is all there is of it)
          const g = groesse(s);
          if (g >= 0.9 * ganz || (g >= 2 && (2 * g) / laenge(s.umriss, true) > 0.4))
            bestand.push({ ...o, ...mitRingen(s, r => einmal(r.map(fein), true)) });
        }
      if (alles || ganz - hier >= 2)
        for (const s of schnitt(d, Q)) {
          const g = mitRingen(s, r => duennRing(r));
          if (g.umriss.length > 2 && groesse(g) >= 2) U[IN[d.typ]].push({ ...o, ...g });
        }
    }
    U.flaechen.sort((a, b) => groesse(b) - groesse(a));

    // ---------------- names, the same ones whatever the order the things came in ----------------
    const rang = d => {
      const p = d.linie ? d.linie[0] : d.umriss ? d.umriss[0] : d.grundriss ? d.grundriss[0] : [d.x, d.y],
        w = d.linie
          ? Math.min(...d.linie.slice(1).map((q, i) => fuss(m, d.linie[i], q).d))
          : d.umriss
            ? Math.max(0, -abstand(d.umriss, m[0], m[1]))
            : weit(p),
        gross = d.grundriss ? inhalt(d.grundriss) : d.umriss ? groesse(d) : 0;
      return [RANG.indexOf(d.typ), d.typ === 'haus' ? -Math.abs(gross) : w, -gross, ...p];
    };
    const zahl = {};
    return {
      bestand: bestand
        .map(d => [rang(d), d])
        .sort(([a], [b]) => a.reduce((s, v, i) => s || v - b[i], 0))
        .map(([, d]) => ({ id: d.typ + (zahl[d.typ] = (zahl[d.typ] || 0) + 1), ...d })),
      umgebung: U,
    };
  }
  return { zusammen, schnitt, teile, gemeinsam, groesse };
})();
