// ===================== bau3d: where a house has its windows and doors (WANDPLAN, pure) =====================
// Doors that are known (tueren: [{ x, y, art: 'haustuer' | 'terrasse' | 'neben' | 'tor', b, h }], docs/planer/paket.md) stand where they are, everything else is a guess.
// Invented, but as houses are: storeys from the height of the eaves, windows on one raster over all storeys, symmetrical on every wall, attic windows where the gable is wide
// enough, the front door towards the street or the garden path, a French window to the terrace, a gate for a car, a cart or a lorry. Used by bau_wand.js.
//   WANDPLAN.plan({ P, boden, z0, oben, traufe, look, paket, attika: how far the wall stands above a flat roof, hof: true round a courtyard, tueren }) → { W, O, haustuer: wall, garten: wall, look }
//     W: walls [{ i, a, b, l, d: along, n: outwards, oben(t, side), boden(t, d), gmin, hoch, spanne(z), L: its openings }]
//     O: openings [{ wand, t0, t1, z0, z1, art: 'fenster' | 'keller' | 'tuer' | 'terrasse' | 'bretter' | 'tor' | 'luke', licht: lit in the evening, … }]
//   WANDPLAN.absaetze({ kanten, flaechen, attika } (BAUDACH.neu), look, z0) → [W with windows, kante, unten]   the walls above a lower roof of the same house, where there is room for one
import { BAULOOK } from './bau_look.js';
export const WANDPLAN = (() => {
  const { hypot, min, max, round, floor, abs } = Math,
    EPS = 1e-6;
  function waende({ P, boden, z0, oben }) {
    return P.map((a, i) => {
      const b = P[(i + 1) % P.length],
        l = hypot(b[0] - a[0], b[1] - a[1]),
        d = l ? [(b[0] - a[0]) / l, (b[1] - a[1]) / l] : [1, 0],
        n = [d[1], -d[0]],
        O = oben(i).map(q => [max(0, min(l, q[0])), q[1]]);
      O[0][0] = 0;
      O[O.length - 1][0] = l;
      // the upper edge at t; seite 1: just right of it, −1: just left, 0: the lower one
      const ob = (t, seite = 0) => {
        let r = Infinity,
          rand = O[0][1];
        for (let k = 0; k + 1 < O.length; k++) {
          const [ta, za] = O[k],
            [tb, zb] = O[k + 1];
          if (tb - ta < EPS || t < ta - EPS || t > tb + EPS) continue;
          rand = za + ((zb - za) * (t - ta)) / (tb - ta);
          if (seite > 0 && t > tb - EPS && k + 2 < O.length) continue;
          if (seite < 0 && t < ta + EPS && k > 0) continue;
          r = min(r, rand);
        }
        return r === Infinity ? rand : r;
      };
      const bo = (t, tiefe = 0) => boden(a[0] + d[0] * t - n[0] * tiefe, a[1] + d[1] * t - n[1] * tiefe) - z0;
      let gmin = Infinity;
      for (let k = 0; k <= 4; k++) gmin = min(gmin, bo((l * k) / 4));
      return {
        i,
        a,
        b,
        l,
        d,
        n,
        O,
        oben: ob,
        boden: bo,
        gmin,
        hoch: max(...O.map(q => q[1])),
        tiefst: min(...O.map(q => q[1])),
        // from – to where the wall reaches up to z
        spanne(z) {
          let r = null;
          const T = [];
          for (let k = 0; k + 1 < O.length; k++) {
            const [ta, za] = O[k],
              [tb, zb] = O[k + 1];
            if (tb - ta < EPS) continue;
            if (za >= z) T.push(ta);
            if (zb >= z) T.push(tb);
            if ((za - z) * (zb - z) < 0) T.push(ta + ((tb - ta) * (z - za)) / (zb - za));
          }
          if (T.length) r = [min(...T), max(...T)];
          return r && r[1] - r[0] > EPS ? r : null;
        },
        L: [],
      };
    });
  }

  // ---------------- what lies around the house ----------------
  function naechst(L, m) {
    let r = [Infinity, null];
    for (let k = 0; k + 1 < L.length; k++) {
      const a = L[k],
        b = L[k + 1],
        q = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2,
        t = q ? max(0, min(1, ((m[0] - a[0]) * (b[0] - a[0]) + (m[1] - a[1]) * (b[1] - a[1])) / q)) : 0,
        p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
        w = hypot(p[0] - m[0], p[1] - m[1]);
      if (w < r[0]) r = [w, p];
    }
    return r;
  }
  const mittel = P => [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length];
  function lage(P, paket) {
    const m = mittel(P),
      A = { m, strasse: null, garten: null, pfade: [], terrassen: [] };
    // (nothing known of the plot: the garden lies in the sun)
    if (!paket) return ((A.garten = [0, -1]), A);
    const U = paket.umgebung || {},
      B = paket.bestand || [];
    let best = [90, null];
    for (const w of [...(U.wege || []), ...B.filter(d => d.typ === 'weg')]) {
      if (!w.linie) continue;
      const breit = (w.breite || 0) >= 2.6 || w.belag === 'asphalt';
      if (!breit) {
        A.pfade.push(w.linie);
        continue;
      }
      const r = naechst(w.linie, m);
      if (r[0] < best[0]) best = r;
    }
    const zu = p => {
      const x = p[0] - m[0],
        y = p[1] - m[1],
        l = hypot(x, y);
      return l > 1.5 ? [x / l, y / l] : null;
    };
    if (best[1]) A.strasse = zu(best[1]);
    for (const d of B) if (d.typ === 'flaeche' && d.art === 'terrasse' && d.umriss) A.terrassen.push(mittel(d.umriss));
    if (paket.grenze && drin(paket.grenze, m)) A.garten = zu(mittel(paket.grenze));
    if (!A.garten) A.garten = A.strasse ? [-A.strasse[0], -A.strasse[1]] : [0, -1];
    return A;
  }
  // how far one walks straight out of a wall at t before something stands there, 5 m at most: the border, a hedge, a fence, another house
  function platz(w, t, paket) {
    const a = [w.a[0] + w.d[0] * t, w.a[1] + w.d[1] * t],
      U = (paket && paket.umgebung) || {},
      B = (paket && paket.bestand) || [];
    let weit = 5;
    const zug = (L, zu) => {
      for (let i = zu ? 0 : 1; i < L.length; i++) {
        const p = L[(i + L.length - 1) % L.length],
          u = [L[i][0] - p[0], L[i][1] - p[1]],
          D = w.n[0] * u[1] - w.n[1] * u[0];
        if (abs(D) < EPS) continue;
        const [x, y] = [p[0] - a[0], p[1] - a[1]],
          s = (x * u[1] - y * u[0]) / D,
          v = (x * w.n[1] - y * w.n[0]) / D;
        if (s > 0.05 && s < weit && v >= 0 && v <= 1) weit = s;
      }
    };
    if (paket && paket.grenze) zug(paket.grenze, true);
    for (const d of [...B, ...(U.linien || [])]) if (d.linie && /^(hecke|zaun|mauer)$/.test(d.typ)) zug(d.linie);
    for (const d of [...B, ...(U.haeuser || [])]) if (d.grundriss) zug(d.grundriss, true);
    return weit;
  }
  function drin(P, p) {
    let i = false;
    for (let a = 0, b = P.length - 1; a < P.length; b = a++)
      if (
        P[a][1] > p[1] !== P[b][1] > p[1] &&
        p[0] < ((P[b][0] - P[a][0]) * (p[1] - P[a][1])) / (P[b][1] - P[a][1]) + P[a][0]
      )
        i = !i;
    return i;
  }

  // the middles of windows b wide on a wall, about achse apart
  function raster(w, b, achse, rand) {
    const frei = w.l - 2 * rand;
    if (frei < b) return w.l > b + 0.55 ? [w.l / 2] : [];
    let n = round((frei - b) / achse) + 1;
    while (n > 1 && (frei - b) / (n - 1) < b + 0.62) n--;
    const s = n > 1 ? min((frei - b) / (n - 1), achse * 1.18) : 0;
    return Array.from({ length: n }, (_, k) => w.l / 2 + (k - (n - 1) / 2) * s);
  }
  // … of a hut's wall with its door (from a to e): in the middle of what is left on either side of it, a narrower one where there is little. → Map(middle → width)
  function nebenTuer(w, [a, e], b, achse) {
    const X = new Map();
    for (const [p, q] of [
      [0.75, a - 0.35],
      [e + 0.35, w.l - 0.75],
    ])
      // prettier-ignore
      if (q - p >= 0.75) for (const m of raster({ l: q - p }, min(b, q - p), achse, 0)) X.set(p + m, min(b, q - p));
    return X;
  }
  // A dwelling on a slope. Its ground floor lies clear of the ground on the upper side; where that falls by most of a storey along the house, nobody climbs out of the living room on
  // a ladder: a storey lower there are rooms with a door into the garden (or to the street, if that runs below). No data says how high the floors of a house lie; this is how one
  // builds there. → its look with eg (the ground floor), unten (the floors below it, the next one first) and a plinth that goes with them
  const STOCK = [2.5, 2.9], // from floor to floor
    TIEF = 1.9; // so far down steps lead from a door, not farther
  function amHang(L, W, traufe) {
    if (L.art !== 'wohnhaus') return L;
    const G = W.filter(w => w.l > 2.4).map(w => max(w.boden(w.l / 2, 0), w.boden(w.l / 2, -0.6))),
      hi = max(...G),
      fall = hi - min(...G),
      n = fall >= 1.6 ? max(1, floor((fall + 0.06) / STOCK[0])) : 0,
      stock = n && max(STOCK[0], min(STOCK[1], (fall + 0.06) / n)),
      eg = n ? max(hi + 0.12, hi - fall + 0.06 + stock * n) : max(L.eg, hi + 0.06),
      sockel = h => ({ ...L.sockel, hoehe: h });
    if (!(eg > L.eg) || traufe - eg < 2.2) return L; // (a bungalow has no room for two storeys)
    if (!n) return { ...L, eg, sockel: sockel(eg) };
    const unten = Array.from({ length: n }, (_, k) => eg - stock * (k + 1));
    return { ...L, eg, unten, stock, sockel: sockel(L.sockel.stoff === 'stein' ? eg : unten[n - 1] + L.sockel.hoehe) };
  }
  // The steps from the ground up to a door: straight out of it, or – from a French window more than a few of them, they would lie across the terrace – along the wall, from a landing.
  // → o.treppe { x0, x1 the landing along the wall, tief: how deep, seite: 1 | -1 along the wall, 0 straight out, n: steps, tritt, g: the ground where it ends }
  //   o.fuss   { t: along the wall, weit: metres before it, z }   where one arrives
  const HOCH = 0.18, // a step
    TRITT = 0.29,
    zahl = h => max(1, Math.ceil(h / HOCH - 0.05));
  function treppe(w, o) {
    const mitte = (o.t0 + o.t1) / 2,
      h = o.z0 - w.boden(mitte, -0.8);
    if (h < 0.07) return;
    const haupt = o.art === 'tuer',
      x0 = o.t0 - (haupt ? 0.25 : 0.1),
      x1 = o.t1 + (haupt ? 0.45 : 0.1),
      lang = haupt || h < 0.75 ? null : neben(w, o, x0, x1),
      { seite, n, g } = lang || { seite: 0, n: zahl(h), g: o.z0 - h },
      tief = seite ? 1.1 : haupt ? 1.05 : 0.45,
      lauf = (n - 1) * TRITT;
    o.treppe = { x0, x1, tief, seite, n, g, tritt: TRITT };
    o.fuss = seite
      ? { t: max(0.5, min(w.l - 0.5, (seite > 0 ? x1 : x0) + seite * (lauf + 0.5))), weit: 1.3, z: g }
      : { t: mitte, weit: max(1.3, tief + lauf + 0.45), z: n > 1 ? g : o.z0 };
  }
  // The flight along the wall from a landing x0 – x1 before the door o: { seite: 1 | -1 along the wall, n: steps, g: the ground where it ends }. It goes to the side where it is
  // shorter, ends before the corner of the house and passes the fewest windows; null: it has room on neither
  function neben(w, o, x0, x1) {
    let best = null;
    for (const seite of [1, -1]) {
      const an = seite > 0 ? x1 : x0;
      for (let n = 2; n <= 16; n++) {
        const lauf = (n - 1) * TRITT,
          e = an + seite * lauf, // here the last step ends
          platz = seite > 0 ? w.l - e : e;
        if (platz < -0.3) break;
        const g = w.boden(max(0.3, min(w.l - 0.3, e + seite * 0.4)), -0.7);
        if (o.z0 - g > n * HOCH + 0.01) continue;
        const wert = min(platz, 1.4) - 0.4 * n - 1.2 * w.L.filter(q => q !== o && q.t0 < max(an, e) && q.t1 > min(an, e) && q.z0 < o.z0 - 0.2).length; // prettier-ignore
        if (!best || wert > best.wert) best = { wert, seite, n, g };
        break;
      }
    }
    return best;
  }
  const WOHNEN = ['wohnhaus', 'mehrfamilienhaus', 'oeffentlich'],
    breite = sp => (sp ? sp[1] - sp[0] : 0);

  function plan(o) {
    const { P, traufe = 3, paket } = o,
      W = waende(o),
      L = amHang(o.look, W, traufe),
      A = lage(P, paket),
      z = BAULOOK.zufall(L.saat ^ 0x2545f491),
      R = Array.from({ length: 16 }, z),
      eg = L.eg,
      FF = L.fenster,
      ALLE = [],
      dot = (a, b) => (a && b ? a[0] * b[0] + a[1] * b[1] : 0),
      ab = o.attika ? o.attika + 0.3 : 0, // (parapet and roof: no window there)
      hoch = max(...W.map(w => w.hoch)) - ab;

    // room for an opening: inside the wall, under its edge, clear of the others
    const passt = (w, q, rand = 0.22, luft = 0.16) =>
      q.t0 >= rand &&
      q.t1 <= w.l - rand &&
      q.z1 > q.z0 + 0.25 &&
      q.z1 + 0.09 <= min(w.oben(q.t0), w.oben(q.t1), w.oben((q.t0 + q.t1) / 2)) - ab &&
      // (a gable or a step in between)
      w.O.every(k => k[0] <= q.t0 || k[0] >= q.t1 || k[1] - ab >= q.z1 + 0.09) &&
      !w.L.some(p => p.t0 < q.t1 + luft && p.t1 > q.t0 - luft && p.z0 < q.z1 + 0.14 && p.z1 > q.z0 - 0.14);
    const setze = (w, q, rand, luft) => {
      if (!passt(w, q, rand, luft)) return null;
      q.wand = w.i;
      w.L.push(q);
      ALLE.push(q);
      return q;
    };
    // t of the point on a wall next to p, and how far away it is
    const fuss = (w, p) => {
      const t = max(0, min(w.l, (p[0] - w.a[0]) * w.d[0] + (p[1] - w.a[1]) * w.d[1]));
      return [
        t,
        hypot(p[0] - w.a[0] - w.d[0] * t, p[1] - w.a[1] - w.d[1] * t),
        (p[0] - w.a[0]) * w.n[0] + (p[1] - w.a[1]) * w.n[1],
      ];
    };
    // what it costs to step out of a wall from the floor at y: into the ground, or down more than a few steps (into the garden rather than round the corner)
    const schritt = (w, y, garten = false) => {
      const g = w.boden(w.l / 2, -0.6) - y;
      return g > 0.12 ? 4 + g * 3 : g >= -1.1 ? 0 : garten && g > -TIEF ? -0.5 - g : 2 - g;
    };
    // the floor from which one steps out of a wall best (on a slope there are several)
    const stock = w => [L.eg, ...(L.unten || [])].reduce((a, y) => (schritt(w, y) < schritt(w, a) ? y : a));
    // the wall that suits best for something b wide and h high, whose floor lies at y (null: at the one that fits this wall)
    function waehle(b, h, y, wert, garten) {
      let best = null;
      for (const w of W) {
        const f = y ?? stock(w);
        if (w.l < b + 0.5 || w.oben(w.l / 2) < f + h + 0.1) continue;
        const s = wert(w) - schritt(w, f, garten);
        if (!best || s > best[0]) best = [s, w];
      }
      return best && best[1];
    }
    const wohnen = WOHNEN.includes(L.art);
    let haustuer = null,
      garten = null;

    // ---------------- doors somebody has set, each on the wall it is next to; what is guessed below fills in the kinds nobody named ----------------
    const DA = new Set(),
      holz = ['garage', 'schuppen', 'technik', 'scheune'].includes(L.art), // (a side door there is one of boards)
      // a pane beside the front door, and how wide a French window is
      scheibe = w => (L.alter === 'neu' && L.art === 'wohnhaus' && R[4] < 0.5 && w.l > 5 ? 0.42 : 0),
      fenstertuer = w => (L.alter !== 'neu' ? 1.35 : w.l > 6.5 ? 2.3 : 1.75);
    // [wide, high] of one nobody has measured: as large as the guessed one, so that saying yes to a guess changes nothing about the house
    const mass = (art, w, neben) => {
      if (art === 'terrasse') return [fenstertuer(w), 2.14];
      if (art === 'bretter') return L.art === 'scheune' ? [1, 2] : [0.84, L.art === 'garage' ? 1.98 : 1.92];
      if (art === 'tor' && L.art === 'scheune') return [min(3.6, max(2.6, w.l * 0.3)), 3.5];
      if (art === 'tor') return L.art === 'gewerbe' ? [min(3.4, w.l * 0.4), 3.6] : [min(2.5, w.l - 0.5), 2.12];
      const gross = { kirche: [1.9, 2.8], mehrfamilienhaus: [1.5, 2.14], oeffentlich: [1.5, 2.14], gewerbe: [1, 2.1] };
      return (!neben && gross[L.art]) || [1.04 + (neben ? 0 : scheibe(w)), 2.14];
    };
    for (const q of o.hof ? [] : o.tueren || []) {
      const art = { terrasse: 'terrasse', tor: 'tor', bretter: 'bretter', neben: holz ? 'bretter' : 'tuer' }[q.art] || 'tuer', // prettier-ignore
        sorte = q.art === 'neben' && !holz ? 'neben' : art;
      // (one that was guessed, and somebody says it is not there: none of its kind is guessed any more)
      if (q.weg) {
        DA.add(sorte);
        continue;
      }
      const neben = q.art === 'neben',
        rand = art === 'tor' ? 0.12 : 0.22, // (a garage is hardly wider than its gate)
        geht = k => (q.b || art !== 'tor' || k.l > 2.6) && k.l > (q.b || mass(art, k, neben)[0]) + 2 * rand - EPS,
        w = W.filter(geht).sort((p, k) => fuss(p, [q.x, q.y])[1] - fuss(k, [q.x, q.y])[1])[0];
      if (!w || !Number.isFinite(q.x + q.y)) continue;
      const [b0, h0] = mass(art, w, neben),
        b = q.b || b0,
        m = max(b / 2 + rand, min(w.l - b / 2 - rand, fuss(w, [q.x, q.y])[0])),
        [t0, t1] = [m - b / 2, m + b / 2],
        y = stock(w),
        // (up to the lowest edge above it: the side wall of a lean-to slopes)
        frei = min(w.oben(t0), w.oben(m), w.oben(t1), ...w.O.filter(k => k[0] > t0 && k[0] < t1).map(k => k[1])) - ab - y, // prettier-ignore
        h = min(q.h || h0, frei - 0.12, q.h || !wohnen ? Infinity : traufe - eg - 0.12);
      if (h < min(1.5, q.h || 1.5)) continue; // (nobody could walk through)
      const mehr = {
        terrasse: { licht: true, sprossen: L.sprossen, fluegel: 2 },
        tuer: { dach: !neben && (L.art === 'gewerbe' || (R[5] < 0.72 && w.oben(m) > y + h + 0.75)), seitenlicht: neben ? 0 : scheibe(w) }, // prettier-ignore
        bretter: L.art === 'garage' ? { farbe: L.tor } : {},
      }[art];
      if (!setze(w, { art, t0, t1, z0: y, z1: y + h, ...mehr }, rand - 0.01)) continue;
      DA.add(sorte);
      if (art === 'terrasse') garten = garten || w;
      else if (sorte !== 'neben') haustuer = haustuer || w;
    }
    // ---------------- the other doors and gates (none into a courtyard) ----------------
    if (o.hof) {
      // (windows only)
    } else if (L.art === 'garage') {
      // (a row of garages has its gates on a long side, a single one at an end)
      const lang = max(...W.map(w => w.l)),
        reihe = lang > 9 && min(...W.filter(w => w.l > 2).map(w => w.l)) < 7.8,
        da = W.find(w => w.L.some(q => q.art === 'tor')),
        w = da || waehle(2.3, 2.0, eg, w => (reihe ? 1.2 : 3) * dot(w.n, A.strasse || [0, 1]) + (reihe ? 6 * (w.l > lang * 0.7) : -w.l * 0.12)); // prettier-ignore
      if (w) {
        const n = da ? w.L.length : w.l > 8.6 ? floor((w.l - 0.4) / 2.85) : w.l > 5.5 ? 2 : 1,
          b = n > 1 ? 2.4 : min(2.5, w.l - 0.5),
          h = min(2.12, w.oben(w.l / 2) - eg - 0.12);
        if (!DA.has('tor'))
          for (const m of Array.from({ length: n }, (_, k) => w.l / 2 + (k - (n - 1) / 2) * 2.84))
            setze(w, { art: 'tor', t0: m - b / 2, t1: m + b / 2, z0: eg, z1: eg + h }, 0.12);
        haustuer = haustuer || w;
        const s = W.filter(q => q !== w && q.l > 1.6).sort((p, q) => abs(dot(p.n, w.n)) - abs(dot(q.n, w.n)) || q.l - p.l)[R[1] < 0.5 ? 0 : 1]; // prettier-ignore
        if (s && s.l > 3 && n < 3 && !DA.has('bretter')) setze(s, { art: 'bretter', t0: s.l * 0.72 - 0.42, t1: s.l * 0.72 + 0.42, z0: eg, z1: eg + min(1.98, s.tiefst - eg - 0.12), farbe: L.tor }); // prettier-ignore
      }
    } else if (L.laube) {
      // the hut of an allotment: a door where there is room to step out, rather towards its garden and into the sun, never against the hedge. In the evening one sits in it: many of the
      // wider ones open with two leaves of glass
      let best = null;
      if (!DA.size)
        for (const w of W)
          for (const m of w.l > 2.5 ? [w.l * 0.32, w.l * 0.68] : [w.l / 2]) {
            const h = min(1.95, w.oben(m) - eg - 0.14);
            if (w.l < 1.35 || h < 1.6) continue;
            const weit = platz(w, m, paket),
              s =
                1.5 * dot(w.n, A.garten) -
                0.5 * w.n[1] +
                0.15 * w.l +
                0.4 * weit -
                (weit < 1.3 ? 6 : 0) -
                schritt(w, eg);
            if (!best || s > best.s + EPS) best = { s, w, m, h };
          }
      if (best) {
        const { w, m, h } = best,
          glas = w.l > 4.4 && h > 1.7 && R[9] < 0.45,
          b = glas ? 0.75 : 0.42;
        setze(w, { art: glas ? 'terrasse' : 'bretter', t0: m - b, t1: m + b, z0: eg, z1: eg + h, ...(glas && { licht: false, sprossen: L.sprossen, fluegel: 2 }) }); // prettier-ignore
        haustuer = w;
      }
    } else if (L.art === 'schuppen' || L.art === 'technik') {
      const w = !DA.has('bretter') && waehle(0.85, 1.7, eg, w => 2 * dot(w.n, A.garten) + 0.3 * w.l + (w.tiefst > eg + 1.9 ? 0.4 : 0)); // prettier-ignore
      if (w) {
        const m = w.l > 2.5 ? w.l * 0.32 : w.l / 2,
          h = min(1.92, w.oben(m) - eg - 0.14);
        setze(w, { art: 'bretter', t0: m - 0.42, t1: m + 0.42, z0: eg, z1: eg + h });
        haustuer = w;
      }
    } else if (L.art === 'scheune') {
      const w = waehle(2.6, 2.6, eg, w => 1.2 * dot(w.n, A.strasse) + 0.22 * w.l + (w.hoch - w.tiefst < 1 ? 1 : 0));
      if (w) {
        const b = min(3.6, max(2.6, w.l * 0.3)),
          m = w.l * (w.l > 9 ? 0.4 : 0.5);
        if (!DA.has('tor')) setze(w, { art: 'tor', t0: m - b / 2, t1: m + b / 2, z0: eg, z1: eg + min(3.5, w.oben(m) - eg - 0.35) }); // prettier-ignore
        if (!DA.has('bretter')) setze(w, { art: 'bretter', t0: w.l * 0.78 - 0.5, t1: w.l * 0.78 + 0.5, z0: eg, z1: eg + 2.0 }); // prettier-ignore
        haustuer = haustuer || w;
      }
      for (const w of W)
        if (w.hoch > traufe + 2.4) setze(w, { art: 'luke', t0: w.l / 2 - 0.55, t1: w.l / 2 + 0.55, z0: traufe + 0.45, z1: traufe + 1.75 }); // prettier-ignore
    } else if (L.art === 'gewerbe') {
      const w = waehle(3, 2.4, eg, w => 1.6 * dot(w.n, A.strasse) + 0.05 * w.l);
      if (w) {
        const n = max(1, min(4, floor(w.l / 7.5))),
          h = min(3.6, w.tiefst - eg - 0.5),
          b = min(3.4, w.l * 0.4);
        for (let k = 0; k < n && !DA.has('tor'); k++) {
          const m = (w.l * (k + 0.62)) / (n + 0.25);
          setze(w, { art: 'tor', t0: m - b / 2, t1: m + b / 2, z0: eg, z1: eg + h });
        }
        if (!DA.has('tuer')) setze(w, { art: 'tuer', t0: 0.7, t1: 1.7, z0: eg, z1: eg + 2.1, dach: true });
        haustuer = haustuer || w;
      }
    } else if (L.art === 'kirche') {
      const w = !DA.has('tuer') && waehle(1.8, 2.6, eg, w => 2 * (w.hoch - w.tiefst > 1.5) - dot(w.n, [1, 0]) - 0.03 * w.l); // prettier-ignore
      if (w) haustuer = setze(w, { art: 'tuer', t0: w.l / 2 - 0.95, t1: w.l / 2 + 0.95, z0: eg, z1: eg + 2.8 }) && w;
    } else if (wohnen) {
      // how a garden path meets a wall: metres it runs in front of it, and where; an end near the wall counts like three metres
      const pfad = w => {
        let laenge = 0,
          summe = 0,
          ende = 0;
        for (const Z of A.pfade)
          for (let k = 0; k + 1 < Z.length; k++) {
            const n = max(1, Math.ceil(hypot(Z[k + 1][0] - Z[k][0], Z[k + 1][1] - Z[k][1]) / 0.5));
            for (let i = 0; i <= n; i++) {
              const p = [0, 1].map(q => Z[k][q] + ((Z[k + 1][q] - Z[k][q]) * i) / n),
                [t, a, v] = fuss(w, p);
              if (a > 2.8 || v < -0.3 || t < 0.4 || t > w.l - 0.4) continue;
              const g = ((k === 0 && i === 0) || (k === Z.length - 2 && i === n)) && a < 2.2 ? 3 : i ? 0.5 : 0;
              laenge += g;
              summe += g * t;
              if (g === 3) ende = t;
            }
          }
        return laenge ? [min(6, laenge), ende || summe / laenge] : [0, w.l / 2];
      };
      const b = L.art === 'wohnhaus' ? 1.04 : 1.5,
        h = min(2.14, traufe - eg - 0.12);
      const w =
        !DA.has('tuer') &&
        waehle(b, 1.95, null, w => {
          const q = pfad(w);
          return 1.6 * dot(w.n, A.strasse) - 1.1 * dot(w.n, A.garten) + 0.6 * q[0] + min(0.5, w.l * 0.04);
        });
      if (w) {
        const X = raster(w, FF.b, FF.achse, 0.75),
          q = pfad(w);
        let m = X.length ? X[floor(X.length / 2)] : w.l / 2;
        if (X.length > 2 && R[2] < 0.5) m = X[R[3] < 0.5 ? 1 : X.length - 2];
        if (q[0] > 1 && X.length) m = X.reduce((s, x) => (abs(x - q[1]) < abs(s - q[1]) ? x : s), X[0]);
        const s = scheibe(w),
          y = stock(w);
        const T = { art: 'tuer', t0: m - b / 2 - s / 2, t1: m + b / 2 + s / 2, z0: y, z1: y + h, seitenlicht: s, dach: w.oben(m) > y + h + 0.75 && R[5] < 0.72 }; // prettier-ignore
        if (setze(w, T)) haustuer = w;
        // a long house has more than one
        if (L.art === 'mehrfamilienhaus' && w.l > 24)
          for (let k = m + 13; k < w.l - 3; k += 13) setze(w, { ...T, t0: k - b / 2, t1: k + b / 2 });
      }
      // to the terrace or the garden
      if (L.art === 'wohnhaus' && !DA.has('terrasse')) {
        const gw = waehle(
          1.7,
          1.95,
          null,
          w => {
            let s = 1.5 * dot(w.n, A.garten) + 0.5 * w.n[1] * -1 + min(0.6, w.l * 0.05) - (w === haustuer ? 2.5 : 0);
            for (const p of A.terrassen) s += max(0, 5 - fuss(w, p)[1]) * (fuss(w, p)[2] > 0 ? 1 : 0);
            return s;
          },
          true
        );
        const y = gw && stock(gw);
        if (gw && gw.boden(gw.l / 2, -1) > y - TIEF) {
          const X = raster(gw, FF.b, FF.achse, 0.75);
          let m = X.length ? X[floor((X.length - 1) / 2)] : gw.l / 2;
          for (const p of A.terrassen) if (fuss(gw, p)[1] < 5) m = fuss(gw, p)[0];
          m = X.reduce((s, x) => (abs(x - m) < abs(s - m) ? x : s), X.length ? X[0] : m);
          const breit = fenstertuer(gw);
          if (
            setze(gw, {
              art: 'terrasse',
              t0: m - breit / 2,
              t1: m + breit / 2,
              z0: y,
              z1: y + h,
              licht: R[6] < 0.55,
              sprossen: L.sprossen,
              fluegel: breit > 2 ? 2 : 2,
            })
          )
            // prettier-ignore
            garten = gw;
        }
      }
    }

    // flats: French windows with balconies on the garden side, upstairs
    if (L.art === 'mehrfamilienhaus') {
      const gw = waehle(4, 2, eg, w => 1.5 * dot(w.n, A.garten) - 0.6 * w.n[1] + 0.08 * w.l - (w === haustuer ? 3 : 0));
      if (gw) {
        const X = raster(gw, FF.b, FF.achse, 0.75),
          jede = X.length > 5 ? 3 : 2;
        for (let y = eg + L.geschoss; y + 2.35 < gw.tiefst; y += L.geschoss)
          for (let k = 1; k < X.length; k += jede)
            setze(gw, { art: 'terrasse', t0: X[k] - 0.9, t1: X[k] + 0.9, z0: y, z1: y + 2.15, licht: z() < 0.4, sprossen: 0, fluegel: 2, balkon: 0.55 }); // prettier-ignore
        garten = gw;
      }
    }

    // ---------------- windows: one raster per wall, storey over storey ----------------
    if (L.art !== 'gewaechshaus' && L.art !== 'technik') {
      const Z = [];
      for (let y = eg; y + 1.6 < hoch; y += L.geschoss) Z.push(y);
      for (const w of W) {
        if (w.l < 1.5) continue;
        const tiefst = w.tiefst - ab,
          klein = L.art === 'garage' || L.art === 'schuppen' || L.art === 'scheune';
        let b = w.l < 3 ? min(FF.b, 0.75) : FF.b,
          X = raster(w, b, FF.achse, klein && !L.laube ? 0.55 : 0.75);
        const blind = z(),
          bad = w === haustuer && !L.laube && X.length > 2 ? floor(z() * X.length) : -1;
        let breit = null; // (beside the door of a hut: middle → width)
        if (L.laube) {
          // (none into the hedge behind it)
          if (w !== haustuer && (blind > 0.55 || platz(w, w.l / 2, paket) < 0.7)) continue;
          const t = w === haustuer && w.L.find(q => q.art !== 'fenster');
          if (t) {
            breit = nebenTuer(w, [t.t0, t.t1], b, FF.achse);
            X = [...breit.keys()];
          }
        } else if (klein) {
          if (blind < 0.45 || w === haustuer) X = X.slice(-1);
          else if (L.art !== 'scheune') continue;
        } else if (wohnen && w !== haustuer && w !== garten && blind < 0.3 && X.length > 1)
          X = X.length > 2 ? X.filter((_, k) => k !== floor(X.length / 2)) : [w.l / 2];
        // a shop: large panes down to the knee, on the side of its door and towards the street
        const laden = L.schaufenster && Z.length > 1 && (w === haustuer || dot(w.n, A.strasse) > 0.7);
        if (laden)
          for (const m of raster(w, 1.9, 2.5, 0.45))
            setze(w, { art: 'fenster', t0: m - 0.95, t1: m + 0.95, z0: max(eg + 0.4, w.boden(m, -0.3) + 0.35), z1: eg + 2.3, licht: z() < 0.5, schaufenster: true, fluegel: 1, sprossen: 0, roll: 0 }); // prettier-ignore
        for (let k = laden ? 1 : 0; k < (klein ? 1 : Z.length); k++) {
          let u = Z[k] + FF.bruestung;
          const k2 = !L.laube && Z[k] + 0.4 > traufe - 1.7 && w.hoch > traufe + 0.8; // under the roof
          let hw = FF.h;
          if (!k2 && tiefst - 0.2 < u + hw) {
            // low eaves: the sill goes down to knee height, a window of one metre at least – or none
            if (wohnen && tiefst - 1.25 > Z[k] + 0.42) u = min(u, tiefst - 1.25);
            hw = tiefst - 0.2 - u;
          }
          if (hw < (klein || !wohnen ? 0.42 : 0.8)) continue; // (no letter boxes under the eaves)
          // (the gable gets narrower: a lower window where the usual one has no room)
          if (k2) hw = [hw, 1.1, 0.9].find(h => h <= hw && breite(w.spanne(u + h + 0.34)) > min(b, 0.95) + 0.12) || hw;
          const oben = u + hw,
            sp = k2 ? w.spanne(oben + 0.34) : [0, w.l];
          if (!sp) {
            // the last storey under the ridge: a small one
            const s2 = w.spanne(u + 1.0);
            if (s2 && s2[1] - s2[0] > 0.7 && wohnen)
              setze(w, { art: 'fenster', t0: (s2[0] + s2[1]) / 2 - 0.29, t1: (s2[0] + s2[1]) / 2 + 0.29, z0: u, z1: u + 0.66, licht: false }); // prettier-ignore
            continue;
          }
          let Y = X.filter(m => m - b / 2 > sp[0] && m + b / 2 < sp[1]);
          if (k2 && !Y.length && breite(sp) > min(b, 0.95) + 0.1) {
            Y = [(sp[0] + sp[1]) / 2];
            if (breite(sp) <= b + 0.1) b = min(b, 0.95);
          }
          if (k2 && !Y.length && sp[1] - sp[0] > 0.6) {
            const m = (sp[0] + sp[1]) / 2;
            setze(w, { art: 'fenster', t0: m - 0.29, t1: m + 0.29, z0: u + 0.2, z1: u + 0.9, licht: false });
            continue;
          }
          for (const m of Y) {
            const eng = X.indexOf(m) === bad && k < 2,
              bb = eng ? 0.62 : (breit && breit.get(m)) || b;
            let y0 = eng ? oben - min(0.85, hw) : u;
            const g = max(w.boden(m - bb / 2), w.boden(m + bb / 2)) + 0.22;
            if (y0 < g) y0 = g;
            if (oben - y0 < 0.42) continue;
            const r = z(),
              q = { art: 'fenster', t0: m - bb / 2, t1: m + bb / 2, z0: y0, z1: oben, licht: !klein && z() < 0.36, sprossen: L.sprossen, roll: L.rollladen ? (r < 0.13 ? 0.15 + z() * 0.35 : 0) : 0 }; // prettier-ignore
            setze(w, q);
          }
        }
        // a storey lower on a slope: windows as everywhere where they stand clear of the ground, elsewhere such as a cellar has
        for (const y of L.unten || [])
          for (const m of X) {
            const g = max(w.boden(m - b / 2), w.boden(m + b / 2)),
              u = y + FF.bruestung,
              o1 = y + L.stock - 0.36;
            if (g < u - 0.25) setze(w, { art: 'fenster', t0: m - b / 2, t1: m + b / 2, z0: u, z1: min(o1, u + FF.h), licht: z() < 0.36, sprossen: L.sprossen, roll: 0 }); // prettier-ignore
            else if (o1 - g > 0.6) setze(w, { art: 'keller', t0: m - 0.4, t1: m + 0.4, z0: max(g + 0.2, o1 - 0.45), z1: o1, licht: false }); // prettier-ignore
          }
        // cellar windows where the slope lays the plinth bare
        if (wohnen && !L.unten)
          for (const m of X) {
            const g = max(w.boden(m - 0.45), w.boden(m + 0.45)),
              v = eg - g;
            if (v < 0.92) continue;
            const gross = v > 2.25,
              bb = gross ? 0.95 : 0.8,
              o1 = eg - (gross ? 0.42 : 0.26);
            setze(w, { art: 'keller', t0: m - bb / 2, t1: m + bb / 2, z0: gross ? o1 - 1.05 : max(g + 0.2, o1 - 0.45), z1: o1, licht: false }); // prettier-ignore
          }
      }
    }
    // shutters where there is room for both leaves
    if (L.laeden)
      for (const w of W)
        for (const q of w.L) {
          if (q.art !== 'fenster' || q.z1 - q.z0 < 0.95) continue;
          const lb = (q.t1 - q.t0) / 2,
            a = q.t0 - lb - 0.03,
            e = q.t1 + lb + 0.03;
          if (a < 0.1 || e > w.l - 0.1 || min(w.oben(a), w.oben(e)) < q.z1 + 0.08) continue;
          if (w.L.some(p => p !== q && p.t0 - (p.laden || 0) < e && p.t1 + (p.laden || 0) > a && p.z0 < q.z1 && p.z1 > q.z0)) continue; // prettier-ignore
          q.laden = lb;
        }
    for (const w of W) w.L.sort((p, q) => p.t0 - q.t0 || p.z0 - q.z0);
    for (const q of ALLE) if (/^(tuer|terrasse|bretter)$/.test(q.art) && !q.balkon) treppe(W[q.wand], q);
    return { W, O: ALLE, haustuer: haustuer ? haustuer.i : -1, garten: garten ? garten.i : -1, look: L };
  }
  // ---------------- the walls above a lower roof of the same house: over an extension, a dormer, a storey set back ----------------
  function absaetze(D, L, z0 = 0) {
    if (!WOHNEN.includes(L.art)) return [];
    const FF = L.fenster,
      z = BAULOOK.zufall(L.saat ^ 0x1b873593),
      aus = [];
    for (const k of D.kanten) {
      if (k.art !== 'stufe' || k.l < 1.15) continue;
      const f = D.flaechen[k.f],
        auf = f.m < 0.06 && D.attika ? D.attika : -0.5 * D.dicke,
        neigt = abs(k.unten[1] - k.unten[0]) / k.l;
      // (the cheek of a dormer; the head of a lift shaft on a block of flats)
      if (neigt > 0.3 && k.l < 4) continue;
      if (f.m < 0.06 && L.art !== 'wohnhaus' && inhalt(f.P) < 20) continue;
      const w = waende({
          P: [k.a, k.b],
          z0,
          boden: (x, y) => {
            const t = ((x - k.a[0]) * (k.b[0] - k.a[0]) + (y - k.a[1]) * (k.b[1] - k.a[1])) / k.l ** 2;
            return z0 + k.unten[0] + (k.unten[1] - k.unten[0]) * t;
          },
          oben: i => (i ? [k.b, k.a] : [k.a, k.b]).map((p, j) => [j * k.l, p[2] + auf]),
        })[0],
        b = w.l < 3 ? min(FF.b, max(0.7, w.l - 0.7)) : FF.b,
        X = raster(w, b, FF.achse, w.l < 3 ? 0.3 : 0.6),
        // the room between the lower roof and the edge above
        raum = m => [max(w.boden(m - b / 2), w.boden(m + b / 2)) + 0.3, min(w.oben(m - b / 2), w.oben(m + b / 2)) - auf - 0.26], // prettier-ignore
        setze = (m, u, o) => w.L.push({ art: 'fenster', t0: m - b / 2, t1: m + b / 2, z0: u, z1: o, licht: z() < 0.36, sprossen: L.sprossen, roll: 0 }); // prettier-ignore
      // storey over storey, as on the other walls
      for (let y = L.eg; y < w.hoch; y += L.geschoss)
        for (const m of X) {
          const [u, o] = raum(m),
            unten = max(u, y + FF.bruestung),
            oben = min(o, y + FF.bruestung + FF.h);
          if (unten < y + FF.bruestung + 0.3 && oben - unten >= 0.8) setze(m, unten, oben);
        }
      // no storey fits: one row in what there is
      if (!w.L.length && X.length) {
        const R = X.map(raum),
          u = max(...R.map(q => q[0])),
          o = min(u + FF.h, ...R.map(q => q[1]));
        if (o - u >= 0.62) X.forEach(m => setze(m, u, o));
      }
      if (w.L.length) aus.push(Object.assign(w, { kante: k, unten: min(...k.unten) }));
    }
    return aus;
  }
  const inhalt = P => abs(P.reduce((s, a, i) => s + a[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * a[1], 0)) / 2; // prettier-ignore
  return { plan, absaetze, waende, lage };
})();
