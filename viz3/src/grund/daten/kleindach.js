// ===================== planer: the roof of a shed, a garage, a hut (KLEINDACH, pure) =====================
// The maps know a small building by its outline, and from above a flat roof and a pent roof look the same. So somebody is asked which one it has and where it falls to (baeume/nachfrage.js): here is
// what becomes of the answer, and the small drawings it is asked with. What the photo and the measured heights tell by themselves: kleinblick.js, when the garden opens. How often sheds have
// which roof: docs/planer/daecher.md, „Kleine Gebäude“
//   KLEINDACH.klein(house) → is it one? From 3 m² on and below 40, and no tower
//   KLEINDACH.mit(house, form, where?) → { dach, az, traufe, first }      what changes when it gets that roof, form 'flach' | 'pult' | 'sattel': its walls stay as high as they are
//   KLEINDACH.wege(house, form) → [heading …] (0 north, 90 east) there are to choose from: where a pent roof falls to, the one up the picture first, then round to the right; how the ridge of a
//       gable runs, along the house first; [] for a flat one      KLEINDACH.weg(house) → the one it has | null      KLEINDACH.ueblich(house, form, houses) → the likeliest: a pent roof falls
//       over its short way, and away from the house it leans against: KLEINDACH.lehnt(house, houses) → that house | null
//   KLEINDACH.bild(house, form, where, { b, h }) → [{ d: path, art: 'wand' | 'dach' | 'first' | 'pfeil', hell: 0 … 1 } …]      a small drawing of it, b by h: seen from above and the south, its
//       outline as it lies on the photo      KLEINDACH.schau(house, form) → the heading that shows best what form it is
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUND } from '../grund_schema.js';
import { PASSEND } from './passend.js';
export const KLEINDACH = (() => {
  const { abs, min, max, round, sin, cos, sqrt, hypot, PI } = Math,
    { r2 } = GRUND,
    GROSS = 40, // m²: what is larger is looked at as a house (dachprobe.js, nachbardach.js)
    WINZIG = 3, // … and what is smaller is a box
    WAND = 2.3, // metres: the walls of what nobody has measured (passend.js)
    EBEN = 0.3, // … and so much higher is its flat roof
    PULT = 0.18, // rise per metre
    SATTEL = 0.45,
    TURM = /turm|kapelle|kirche|silo|schornstein|denkmal|mast/;
  const inhalt = h => abs(GRUND.inhalt(h.grundriss)),
    klein = h => h.typ === 'haus' && !!h.grundriss && !(h.loecher || []).length && !TURM.test(h.funktion || '') && (a => a >= WINZIG && a < GROSS)(inhalt(h)), // prettier-ignore
    rund = (w, um = 360) => round((((w % um) + um) % um) * 10) / 10 % um, // prettier-ignore
    richtung = w => [sin((w * PI) / 180), cos((w * PI) / 180)],
    // how far the outline reaches along a heading
    spanne = (P, w) => {
      const [x, y] = richtung(w),
        S = P.map(p => p[0] * x + p[1] * y);
      return [min(...S), max(...S)];
    },
    tief = (P, w) => (([a, b]) => b - a)(spanne(P, w));

  // ---------------- a roof somebody has named ----------------
  function wege(h, form) {
    const { az } = PASSEND.kasten(h.grundriss);
    if (form === 'sattel') return [az, rund(az + 90, 180)];
    if (form !== 'pult') return [];
    const L = [0, 90, 180, 270].map(d => rund(az + d)),
      oben = w => min(w, 360 - w),
      i = L.reduce((p, w, k) => (oben(w) < oben(L[p]) ? k : p), 0);
    return L.map((_, k) => L[(i + k) % 4]);
  }
  // (a pent roof has its low side to the right of az: haeuser.js, dachflaechen)
  const weg = h => (h.az === undefined ? null : h.dach === 'pult' ? rund(h.az + 90) : h.dach === 'sattel' ? rund(h.az, 180) : null); // prettier-ignore
  // the larger house it stands wall to wall with
  function lehnt(h, haeuser) {
    const P = h.grundriss,
      a = 1.3 * inhalt(h),
      [u, o, v, w] = GBFORM.kasten(P),
      neben = ({ grundriss: Q }) => Q.some(p => p[0] > u - 0.6) && Q.some(p => p[0] < o + 0.6) && Q.some(p => p[1] > v - 0.6) && Q.some(p => p[1] < w + 0.6); // prettier-ignore
    return haeuser.filter(q => q.grundriss && q.grundriss !== P && neben(q) && inhalt(q) > a && PASSEND.wandAnWand(q.grundriss, P)).sort((p, q) => inhalt(q) - inhalt(p))[0] || null; // prettier-ignore
  }
  function ueblich(h, form, haeuser = []) {
    const L = wege(h, form);
    if (form !== 'pult') return L[0];
    const P = h.grundriss,
      [x, y] = GBFORM.mitte(P),
      an = lehnt(h, haeuser),
      kurz = w => tief(P, w);
    if (!an) return L.reduce((p, w) => (kurz(w) < kurz(p) - 0.05 ? w : p));
    // the wall it leans against: the nearest place of the house to its middle
    const Q = an.grundriss.map((p, i) => GBFORM.fuss([x, y], p, an.grundriss[(i + 1) % an.grundriss.length])),
      { p } = Q.reduce((u, v) => (v.d < u.d ? v : u));
    return L.reduce((u, w) => (auswaerts(w) > auswaerts(u) + 0.01 ? w : u));
    function auswaerts(w) {
      const r = richtung(w);
      return r[0] * (x - p[0]) + r[1] * (y - p[1]);
    }
  }
  function mit(h, form, w = weg({ ...h, dach: h.dach === form ? form : '' }) ?? ueblich(h, form)) {
    const P = h.grundriss,
      kennt = h.traufe > 0 && h.first > 0,
      wand = min(4.5, max(1.8, !kennt ? WAND : h.dach === 'flach' ? h.first - EBEN : h.traufe));
    if (form === 'flach') return { dach: form, az: undefined, traufe: r2(wand + EBEN), first: r2(wand + EBEN) };
    const auf = form === 'pult' ? min(1.5, max(0.25, PULT * tief(P, w))) : min(2.5, max(0.4, (SATTEL * tief(P, w + 90)) / 2)); // prettier-ignore
    return { dach: form, az: form === 'pult' ? rund(w - 90) : rund(w, 180), traufe: r2(wand), first: r2(wand + auf) };
  }

  // ---------------- a small drawing of it ----------------
  // The outline lies there as on the photo, and what is higher stands up the page and a little to the right: so one knows at once which shed it is, and sees it from two sides. Slopes are drawn
  // steeper than they are
  const SCHIEF = [0.42, 0.74];
  // … from where its form shows best: a pent roof falls to the right, of a gable one sees the end
  const schau = (h, form) => (L => (L.length ? L.reduce((p, w) => (seite(w, form) > seite(p, form) ? w : p)) : null))(wege(h, form)), // prettier-ignore
    seite = (w, form) => (form === 'pult' ? richtung(w)[0] : abs(richtung(w)[1]));
  function bild(h, form, w, { b = 48, h: hoch = 40 } = {}) {
    const a = sqrt(inhalt(h)),
      c = GBFORM.mitte(h.grundriss),
      P = (GRUND.inhalt(h.grundriss) < 0 ? [...h.grundriss].reverse() : h.grundriss).map(p => [
        p[0] - c[0],
        p[1] - c[1],
      ]),
      wand = 0.5 * a,
      r = richtung(form === 'sattel' ? w + 90 : w), // … down the slope
      l = [-r[1], r[0]], // … along it
      quer = p => p[0] * r[0] + p[1] * r[1],
      S = P.map(quer),
      [m, halb] = [(max(...S) + min(...S)) / 2, (max(...S) - min(...S)) / 2],
      E = P.map(p => p[0] * l[0] + p[1] * l[1]),
      n = (max(...E) + min(...E)) / 2,
      z = p => {
        if (form === 'pult') return wand + 0.42 * (m + halb - quer(p));
        return form === 'sattel' ? wand + 0.7 * max(0, halb - abs(quer(p) - m)) : wand + 0.12 * a;
      },
      // (where the ridge crosses a wall it has a corner more)
      ecken = P.flatMap((p, i) => {
        const q = P[(i + 1) % P.length],
          [s, t] = [quer(p) - m, quer(q) - m];
        if (form !== 'sattel' || s > 0 === t > 0 || abs(s) < 1e-6 || abs(t) < 1e-6) return [p];
        const k = s / (s - t);
        return [p, [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]];
      }),
      // on the page: x to the right, y down
      auf = (p, u = z(p)) => [p[0] + SCHIEF[0] * u, -p[1] - SCHIEF[1] * u],
      // the light comes from the upper left, as in every small picture
      hell = (x, y, steil) => min(1, max(0.3, 0.72 - steil * (0.5 * x - 0.5 * y))),
      W = [],
      D = [],
      O = [];
    ecken.forEach((p, i) => {
      const q = ecken[(i + 1) % ecken.length],
        g = hypot(q[0] - p[0], q[1] - p[1]) || 1,
        [x, y] = [(q[1] - p[1]) / g, (p[0] - q[0]) / g]; // outwards
      if (x * SCHIEF[0] + y * SCHIEF[1] < -0.02) W.push({ art: 'wand', hell: hell(x, y, 0.5) - 0.18, L: [auf(p, 0), auf(q, 0), auf(q), auf(p)], y: p[1] + q[1] }); // prettier-ignore
    });
    if (form === 'sattel')
      for (const s of [1, -1]) {
        const L = ecken.filter(p => s * (quer(p) - m) > -1e-6);
        if (L.length > 2) D.push({ art: 'dach', hell: hell(s * r[0], s * r[1], 0.55), L: L.map(p => auf(p)), y: s * r[1] }); // prettier-ignore
      }
    else D.push({ art: 'dach', hell: form === 'pult' ? hell(r[0], r[1], 0.4) : 0.86, L: P.map(p => auf(p)), y: 0 });
    const ort = (s, t) => auf([r[0] * (m + s * halb) + l[0] * (n + t), r[1] * (m + s * halb) + l[1] * (n + t)]);
    if (form === 'sattel') {
      const F = ecken.filter(p => abs(quer(p) - m) < 1e-3).sort((p, q) => p[0] * l[0] + p[1] * l[1] - q[0] * l[0] - q[1] * l[1]); // prettier-ignore
      if (F.length > 1) O.push({ art: 'first', L: [auf(F[0]), auf(F.at(-1))] });
    }
    if (form === 'pult') {
      // an arrow down the slope, through the middle
      const [u, v] = [ort(-0.62, 0), ort(0.66, 0)],
        s = min(0.27 * a, 0.62 * halb);
      O.push({ art: 'pfeil', L: [u, v] }, { art: 'pfeil', L: [ort(0.66 - s / halb, s), v, ort(0.66 - s / halb, -s)] });
    }
    // the far ones first, and all of it into the frame
    const alle = [...W.sort((p, q) => q.y - p.y), ...D.sort((p, q) => q.y - p.y)],
      K = [0, 1].map(k => alle.flatMap(f => f.L.map(p => p[k]))).map(L => [min(...L), max(...L)]),
      k = min((b - 3) / (K[0][1] - K[0][0]), (hoch - 3) / (K[1][1] - K[1][0])),
      platz = ([x, y]) => `${r1(b / 2 + (x - (K[0][0] + K[0][1]) / 2) * k)} ${r1(hoch / 2 + (y - (K[1][0] + K[1][1]) / 2) * k)}`; // prettier-ignore
    return [
      ...alle.map(f => ({ art: f.art, hell: r2(f.hell), d: 'M' + f.L.map(platz).join('L') + 'z' })),
      ...O.map(f => ({ art: f.art, hell: 1, d: 'M' + f.L.map(platz).join('L') })),
    ];
  }
  const r1 = v => round(v * 10) / 10;

  return { klein, mit, wege, weg, lehnt, ueblich, schau, bild };
})();
