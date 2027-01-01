// ===================== planer: what the sources leave open or count differently (PASSEND, pure) =====================
//   PASSEND.haus({ grundriss, hoehe?, dachhoehe?, geschosse?, dach?, quer?, funktion? … }) → a house of the packet out of a house known by little more than its outline:
//     traufe, first, dach, az and funktion as they are usual for its size (quer: the ridge runs the short way). What was guessed says so (hoeheGeschaetzt, dachGeschaetzt,
//     funktionGeschaetzt)
//   PASSEND.huetten([haus …]) → the same houses; those that are towers only because a tree stands over them get the height of a hut or of one storey
//   PASSEND.nebenbei(funktion, area) → does it stand beside a house?     PASSEND.kasten(outline) → { breite: the short side of the smallest box around it, az: where its long side points }
//   PASSEND.strecke(outline, x, y, [a, b]) → how far the outline reaches from a point along a direction (length 1): [back (below 0), on], the piece it lies in or the nearest one; null: none
//   PASSEND.offen({ umriss, loecher }) → outlines without courts that together are the same     PASSEND.wandAnWand(outline, outline) → do the two stand wall to wall?
//   PASSEND.aufBoden(haus, hoehe) → the same house, its heights counted from the ground in its middle instead of the lowest ground along its walls
//   PASSEND.amHang(mauer, hoehe) → a wall that holds a slope, no higher than the ground it holds; any other wall as it was
//   PASSEND.amWasser(mauer, waters) → a wall around a basin, as high as its rim is; any other as it was
//   PASSEND.gefasst(water, walls, grenze) → a pond with a wall all around, as the basin it is; any other as it was
// hoehe(x, y): the ground of the packet, GRUND.hoehe(paket)
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUND } from '../grund_schema.js';
import { HAEUSER } from './haeuser.js';
import { MISCH } from './misch.js';
export const PASSEND = (() => {
  const { inhalt, r2 } = GRUND,
    // what stands beside a house (some states know no garages, only small buildings for trade)
    nebenbei = (funktion, a) => /garage|carport|schuppen|huette|laube|stall|gartenhaus|ueberdachung|technik/.test(funktion || '') || (funktion === 'gewerbe' && a < 40), // prettier-ignore
    // how steep a roof is that nobody measured (degrees); a pent roof rises over its whole width
    NEIGUNG = { sattel: 40, walm: 34, krueppelwalm: 45, zelt: 28, mansard: 48, rund: 32, unbekannt: 38 },
    steil = g => Math.tan((g * Math.PI) / 180),
    grenzen = (z, a, b) => Math.min(b, Math.max(a, z));

  // the smallest box around an outline: { breite: its short side, az: where its long side points (degrees from north, below 180) }
  function kasten(P) {
    let best = [1e18, 0, 0];
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 0.05) return;
      const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
        S = P.map(p => p[0] * u[0] + p[1] * u[1]),
        Q = P.map(p => p[1] * u[0] - p[0] * u[1]),
        s = Math.max(...S) - Math.min(...S),
        q = Math.max(...Q) - Math.min(...Q);
      if (s * q < best[0] - 0.01) best = [s * q, Math.min(s, q), Math.atan2(u[0], u[1]) + (s < q ? Math.PI / 2 : 0)];
    });
    return { breite: best[1], az: (Math.round((best[2] * 1800) / Math.PI + 3600) % 1800) / 10 };
  }

  const wandAnWand = (P, Q) =>
    [[P, Q], [Q, P]].some(([A, B]) => A.some(p => Math.abs(GBFORM.abstand(B, p[0], p[1])) < 0.5)); // prettier-ignore

  function strecke(P, x, y, [a, b]) {
    const T = [];
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length],
        s = (p[0] - x) * b - (p[1] - y) * a, // (how far beside the line)
        t = (q[0] - x) * b - (q[1] - y) * a;
      if (s > 0 !== t > 0) {
        const g = s / (s - t);
        T.push((p[0] + g * (q[0] - p[0]) - x) * a + (p[1] + g * (q[1] - p[1]) - y) * b);
      }
    });
    T.sort((p, q) => p - q);
    let da = null,
      weit = 1e9;
    for (let k = 0; k + 1 < T.length; k += 2) {
      const w = Math.max(T[k], -T[k + 1], 0);
      if (w < weit) ((weit = w), (da = [T[k], T[k + 1]]));
    }
    return da;
  }

  // an outline with courts → outlines without: cut through the middle of each court, now along, now across
  function offen({ umriss, loecher = [] }, hoch = true) {
    if (!loecher.length) return [umriss];
    const [x, y] = schwerpunkt(loecher[0]),
      W = 1e4,
      halb = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]], // prettier-ignore
      H = hoch ? [halb(-W, -W, x, W), halb(x, -W, W, W)] : [halb(-W, -W, W, y), halb(-W, y, W, W)];
    return H.flatMap(h => MISCH.schnitt({ umriss, loecher }, h)).flatMap(q => offen(q, !hoch));
  }

  function haus({ hoehe, dachhoehe, quer, ...h }) {
    const a = Math.abs(inhalt(h.grundriss)),
      K = kasten(h.grundriss),
      n = h.geschosse > 0 ? h.geschosse : 0,
      top = hoehe > 1.5 ? hoehe : 0,
      funktion = h.funktion || HAEUSER.nachGroesse(a, top || n * 3 || (a < 60 ? 2.8 : 7)),
      neben = nebenbei(funktion, a),
      dach = h.dach || (neben ? (a < 14 ? 'pult' : 'flach') : a > 600 || h.loecher ? 'flach' : 'unbekannt'),
      o = { ...h, dach, funktion };
    if (!h.funktion) o.funktionGeschaetzt = true;
    if (!h.dach) o.dachGeschaetzt = true;
    if (!top) o.hoeheGeschaetzt = true;
    const wand = n ? 0.4 + 2.8 * n : neben ? (/ueberdachung|carport/.test(funktion) && dach !== 'flach' ? 2.6 : 2.3) : a < 150 ? 4.4 : 6; // prettier-ignore
    if (dach === 'flach') {
      const z = r2(top || wand + 0.3);
      if (h.loecher)
        o.flaechen = offen({ umriss: h.grundriss, loecher: h.loecher }).map(F => F.map(p => [r2(p[0]), r2(p[1]), z]));
      return { ...o, traufe: z, first: z };
    }
    if (o.az === undefined && dach !== 'pult' && dach !== 'unbekannt') o.az = quer ? (K.az + 90) % 180 : K.az;
    const b = K.breite,
      hoch =
        dachhoehe > 0
          ? dachhoehe
          : dach === 'pult'
            ? grenzen(0.14 * b, 0.2, 2)
            : grenzen((steil(neben ? 24 : NEIGUNG[dach] || 38) * b) / 2, 0.4, 7);
    if (!top) return { ...o, traufe: r2(wand), first: r2(wand + hoch) };
    // (the top is known: the roof takes no more than leaves room for a door, and for its floors)
    return {
      ...o,
      traufe: r2(Math.max(Math.min(2, 0.8 * top), dachhoehe > 0 ? 0 : 0.45 * top, top - hoch)),
      first: r2(top),
    };
  }

  // The sources count a house's heights from the lowest ground along its walls, the packet from the ground in its middle (where whoever draws it puts it down): so much lower the former is
  function hang(G, hoehe) {
    const [x, y] = schwerpunkt(G);
    let tief = hoehe(x, y);
    G.forEach((a, i) => {
      const b = G[(i + 1) % G.length],
        n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2) || 1;
      for (let k = 0; k < n; k++)
        tief = Math.min(tief, hoehe(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n));
    });
    return hoehe(x, y) - tief;
  }
  function aufBoden(h, hoehe) {
    const d = hang(h.grundriss, hoehe);
    if (d < 0.02) return h;
    const o = { ...h };
    for (const k of ['traufe', 'first']) if (o[k] !== undefined) o[k] = r2(Math.max(0.6, o[k] - d));
    if (o.flaechen) o.flaechen = o.flaechen.map(F => F.map(p => [p[0], p[1], r2(p[2] - d)]));
    return o;
  }
  function schwerpunkt(P) {
    let f = 0,
      x = 0,
      y = 0;
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length],
        k = a[0] * b[1] - b[0] * a[1];
      f += k;
      x += (a[0] + b[0]) * k;
      y += (a[1] + b[1]) * k;
    });
    return f ? [x / (3 * f), y / (3 * f)] : P[0];
  }

  // How high a retaining wall is told: its face, as seen from below. In the packet a wall's height counts from the lower ground at its foot, and the ground (known every metre)
  // climbs beside it: so the top goes a little above the upper ground. A wall of no known height with a step in the ground under it is one of these, whatever the map calls it
  const NEBENAN = 1.4,
    WEITER = 4,
    UEBERSTAND = 0.12;
  function amHang(d, hoehe) {
    if (d.typ !== 'mauer' || !d.linie || (d.art !== 'stuetzmauer' && !d.hoeheGeschaetzt)) return d;
    const b = (d.breite || 0.3) / 2,
      hoch = [],
      stufe = [];
    for (let i = 0; i + 1 < d.linie.length; i++) {
      const [p, q] = [d.linie[i], d.linie[i + 1]],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (l < 0.3) continue;
      const [nx, ny] = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l],
        n = Math.max(1, Math.round(l / 2));
      for (let k = 0; k < n; k++) {
        const s = (k + 0.5) / n,
          z = w => hoehe(p[0] + (q[0] - p[0]) * s + nx * w, p[1] + (q[1] - p[1]) * s + ny * w),
          [zl, zr] = [z(NEBENAN), z(-NEBENAN)],
          // what the slope to both sides would climb anyway is no step
          hang = ((z(WEITER) - zl + zr - z(-WEITER)) / (2 * (WEITER - NEBENAN))) * 2 * NEBENAN;
        hoch.push(Math.max(zl, zr) - Math.min(z(b), z(-b)));
        stufe.push(Math.abs(zl - zr - hang));
      }
    }
    if (!hoch.length) return d;
    const mitte = L => L.sort((x, y) => x - y)[L.length >> 1];
    if (d.art !== 'stuetzmauer' && mitte(stufe) < 0.6) return d;
    return { ...d, art: 'stuetzmauer', hoehe: r2(grenzen(mitte(hoch) + UEBERSTAND, 0.25, 12)), hoeheGeschaetzt: true };
  }

  // the wall that runs around a basin: its rim, as high as one sits on it. wasser: the waters of the place
  function amWasser(d, wasser) {
    if (d.typ !== 'mauer' || !d.linie || !d.hoeheGeschaetzt) return d;
    const am = p => wasser.some(w => w.umriss && Math.abs(GBFORM.abstand(w.umriss, p[0], p[1])) < 1.2),
      P = d.linie.flatMap((a, i) => (i ? [a, [0, 1].map(k => (a[k] + d.linie[i - 1][k]) / 2)] : [a]));
    return P.filter(am).length > 0.8 * P.length ? { ...d, hoehe: 0.45 } : d;
  }

  // water with a wall along its whole rim is a basin, whatever the map calls it (where the border cuts it there is no rim)
  function gefasst(d, mauern, grenze) {
    if (d.typ !== 'wasser' || !d.umriss || (d.art && d.art !== 'teich' && d.art !== 'see')) return d;
    let rand = 0,
      wand = 0;
    d.umriss.forEach((a, i) => {
      const b = d.umriss[(i + 1) % d.umriss.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.round(l / 2));
      for (let k = 0; k < n; k++) {
        const p = [0, 1].map(c => a[c] + ((b[c] - a[c]) * (k + 0.5)) / n);
        if (grenze.length > 2 && Math.abs(GBFORM.abstand(grenze, p[0], p[1])) < 0.1) continue;
        rand += l / n;
        if (mauern.some(w => w.linie.some((q, j) => j && GBFORM.fuss(p, w.linie[j - 1], q).d < 1.2))) wand += l / n;
      }
    });
    return wand > 0.8 * rand ? { ...d, art: 'becken' } : d;
  }

  // The roofs are measured from the air. Over a hut under a tree that is the top of the tree, and the model has a tower of 15 m there, or a spike on a garage. Two signs, both only on less
  // than 60 m² and never on what may be a tower: walls much higher than wide, and a roof steeper than any roof on something so small (or one that begins at the knee). Such a thing gets the
  // height of a hut (from 30 m² on: of one storey). Wall to wall is one building: a stair or a bay beside its house is as high as that allows, and a tower may look over its house, though not
  // by 5 m.
  // Flat, because most of them are (11,629 official buildings below 60 m² in 28 towns, 31.12.2026): garages 75 to 88 of 100, canopies 71 to 94, sheds and summer houses 43 to 77
  const TURM = /turm|kirche|kapelle|burg|schloss|technik|silo|schornstein|mast|denkmal|tor$/;
  function huetten(L) {
    const K = L.map(h => GBFORM.kasten(h.grundriss)),
      A = L.map(h => Math.abs(inhalt(h.grundriss))),
      N = L.map((h, i) => nebenbei(h.funktion, A[i])),
      nah = (a, b) => a[0] < b[1] + 0.6 && b[0] < a[1] + 0.6 && a[2] < b[3] + 0.6 && b[2] < a[3] + 0.6,
      schlank = (i, a = A[i]) => L[i].traufe > Math.max(5.5, 1.8 * Math.sqrt(a)),
      hoch = i => A[i] < 60 && (schlank(i) || (N[i] && L[i].funktion !== 'gewerbe' && L[i].traufe > 5.5)),
      // (a holiday house whose roof reaches the ground is one; dwellings from 40 m² on have steep roofs: dachprobe.js)
      steil = i => {
        const h = L[i];
        return (
          A[i] < (N[i] ? 60 : 40) &&
          h.neigung !== undefined &&
          h.dach !== 'flach' &&
          (h.neigung >= (h.dach === 'pult' ? 35 : 57) || h.traufe < 1.3) &&
          !(h.dach === 'sattel' && h.traufe < 1 && A[i] > 20 && !N[i])
        );
      },
      gut = i => !hoch(i) && !steil(i);
    return L.map((h, i) => {
      const a = A[i],
        auf = hoch(i);
      if ((!auf && !steil(i)) || TURM.test(h.funktion || '')) return h;
      const bei = [i];
      for (const k of bei) K.forEach((q, j) => !bei.includes(j) && nah(q, K[k]) && bei.push(j));
      // a part of the house beside it: its storeys go on over the garage, or its roof is drawn down over it
      const am = z => bei.some(j => A[j] >= 60 && gut(j) && L[j].first > z),
        schlepp = h.dach === 'pult' && h.neigung < 52 && h.traufe > 1.9;
      if (auf ? N[i] && !steil(i) && am(h.traufe - 0.5) : (!N[i] || schlepp) && am(h.first - 1)) return h;
      if (
        auf &&
        !(N[i] && steil(i)) &&
        !schlank(
          i,
          bei.reduce((s, j) => s + A[j], 0)
        )
      ) {
        const haeuser = bei.filter(j => j !== i && !schlank(j)).map(j => (gut(j) ? L[j].first : L[j].traufe));
        if (a >= 30 || !haeuser.length || h.traufe < Math.max(...haeuser) + 5) return h;
      }
      const { flaechen, neigung, traufe, first, az, geschosse, ...o } = h, // eslint-disable-line no-unused-vars
        reihe = bei.filter(j => j !== i && A[j] < 60 && L[j].dach === 'flach' && gut(j)).map(j => L[j].first).sort((x, y) => x - y), // prettier-ignore
        // its walls as they were measured, if a hut has such walls; else as high as what it stands in a row with
        wand = traufe > 1.9 && traufe < 3.7 ? traufe : reihe[reihe.length >> 1],
        laube = a < 30 && !N[i];
      if (wand) o.hoehe = wand;
      else if (a >= 30 && !N[i]) o.geschosse = 1;
      if (laube) o.funktion = 'schuppen';
      return {
        ...haus({ ...o, dach: 'flach' }),
        ...(laube ? { funktionGeschaetzt: true } : {}),
        dachGeschaetzt: true,
        hoeheGeschaetzt: true,
      };
    });
  }

  return { haus, huetten, nebenbei, kasten, strecke, offen, wandAnWand, hang, aufBoden, amHang, amWasser, gefasst };
})();
