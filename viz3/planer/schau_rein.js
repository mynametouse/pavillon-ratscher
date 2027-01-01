// planer: what one sees while a garden loads, in numbers (SCHAUREIN, pure): one's own plot lights up in the aerial photo, then the planner shows in real pictures what it can do.
// Falko, 31.12.2026, 20:30: „Wieso … warum zeigst du nicht die Adresseingabe und Suche des Gartengrundstücks mit Pflanzen und Gebäuden, Grenz-Erhellung … und dann automatische Gestaltung aus
// Vorlagen ganzer Gärten und also die anderen tollen Features?“ (docs/planer/tempo.md, „Der Ladebildschirm“)
//   SCHAUREIN.platz(paket, { b, h, frei: { l, r, o, u } }) → M   the plot in a picture b × h px, as RISS.svg draws it in the free part of it: { s: px a metre, cx, cy, mx, my (this metre of
//                                 the ground stands at cx, cy), rand: [[x, y] …] px from the upper left, lang: its length in px, meter: [m of each side], haeuser, baeume: [[x, y, r]], m2 }
//   SCHAUREIN.zaehlt(paket) → { haus, wohnhaus, baum, strauch }          SCHAUREIN.spur(M, k) → the first k (0 … 1) of the border, as a line
//   SCHAUREIN.ecke(M, [w, h], F) → [x, y]   where a block of that size covers the least of the plot: one of the corners of the free part
//   SCHAUREIN.SAETZE              [{ id, satz, wo, tipp?, finger? }]: what each chapter of the film says, and where that is in the planner; tipp and finger: the two for a phone. Its times:
//                                 schau_kapitel.js
//   SCHAUREIN.runde(K, ab) → [{ id, nr, von, bis }] ms from the moment chapter ab begins: once through the film (K: { dauer, L: [[id, second] …] })
//   SCHAUREIN.stelle(K, ab, ms) → the second the film has to stand at, for chapter ab to begin in ms        SCHAUREIN.kapitel(K, s) → which chapter is on at second s
//   SCHAUREIN.netz({ saveData, effectiveType, downlink }, last) → may the film be fetched? last: { bytes, ms } of what came just now
import { GBFORM } from '../src/gbau/gb_form.js';
export const SCHAUREIN = (() => {
  const { min, max, hypot } = Math;
  const weich = k => ((k = min(1, max(0, k))), k * k * (3 - 2 * k));
  const SAETZE = [
    { id: 'gaerten', satz: 'Ein Klick, und ein ganzer Garten liegt da.', tipp: 'Ein Fingertipp, und ein ganzer Garten liegt da.', wo: 'Links in der Bibliothek unter „Gärten“, passend zu deinem Grundstück.', finger: 'In der Bibliothek unter „Gärten“, passend zu deinem Grundstück.' }, // prettier-ignore
    { id: 'baum', satz: 'Ein Baum steht im Weg? Versetz ihn.', wo: 'Anfassen, ziehen, loslassen.' },
    { id: 'weg', satz: 'Ein Weg? Mal ihn mit einem Strich.', wo: 'Maus gedrückt halten und ziehen. Rund wird er von selbst.', finger: 'Mit dem Finger ziehen. Rund wird er von selbst.' }, // prettier-ignore
    { id: 'feuer', satz: 'Mach ein Feuer an.', wo: 'Feuerplätze liegen in der Bibliothek bei „Ecken“.' },
    {
      id: 'bauen',
      satz: 'Laube, Sauna, Gewächshaus: Bau, was dir fehlt.',
      wo: 'Mit „Zuschauen“ siehst du jeden Schritt.',
    },
    {
      id: 'idee',
      satz: 'Ein Bild, das dir gefällt? Zieh es hinein.',
      wo: 'Aus Pinterest, Instagram oder von dir selbst.',
    },
    { id: 'jahre', satz: 'Wie groß wird der Baum? Spul die Jahre vor.', wo: 'So siehst du heute, was in zehn Jahren zu eng steht.' }, // prettier-ignore
    { id: 'ernte', satz: 'Obst und Gemüse? Sieh, was du erntest.', wo: 'Beet für Beet, Monat für Monat.' },
    { id: 'plan', satz: 'Alles fertig? Druck deinen Plan.', wo: 'Mit Maßen, Pflanzen und Einkaufsliste.' },
    { id: 'licht', satz: 'Und wenn es dunkel wird: Licht an.', wo: 'Laternen, Lichterketten, Feuer: So sieht dein Abend aus.' }, // prettier-ignore
  ];
  // ---------------- one's own plot ----------------
  function platz(p, { b, h, frei: F }) {
    const K = GBFORM.kasten(p.grenze),
      w = b - F.l - F.r,
      t = h - F.o - F.u,
      rand = min(w, t) * 0.13, // (as in ablage_riss.js: the plan that lies below it)
      s = min((w - 2 * rand) / max(1, K[1] - K[0]), (t - 2 * rand) / max(1, K[3] - K[2])),
      mx = (K[0] + K[1]) / 2,
      my = (K[2] + K[3]) / 2,
      cx = F.l + w / 2,
      cy = F.o + t / 2,
      zu = q => [cx + (q[0] - mx) * s, cy - (q[1] - my) * s];
    const G = p.grenze,
      seite = G.map((a, i) => hypot(a[0] - G[(i + 1) % G.length][0], a[1] - G[(i + 1) % G.length][1])),
      B = p.bestand || [];
    return {
      s,
      mx,
      my,
      cx,
      cy,
      rand: G.map(zu),
      meter: seite,
      lang: seite.reduce((q, v) => q + v, 0) * s,
      haeuser: B.filter(d => d.typ === 'haus' && d.grundriss).map(d => d.grundriss.map(zu)),
      // (from the left to the right, as one reads; a wood is not told tree by tree)
      baeume: B.filter(d => (d.typ === 'baum' || d.typ === 'strauch') && Number.isFinite(d.x)).map(d => [...zu([d.x, d.y]), (max(0.8, d.krone || 3) / 2) * s]).sort((x, y) => x[0] - y[0]).slice(0, 60), // prettier-ignore
      m2: Math.abs(GBFORM.inhalt(G)),
    };
  }
  function zaehlt(p) {
    const B = p.bestand || [],
      n = typ => B.filter(d => d.typ === typ).length;
    return { haus: n('haus'), wohnhaus: B.filter(d => d.typ === 'haus' && !/schuppen|garage|laube|gewaechs|carport|neben|stall|scheune/.test(d.funktion || '')).length, baum: n('baum'), strauch: n('strauch') }; // prettier-ignore
  }
  function spur(M, k) {
    const P = M.rand,
      Q = [P[0]];
    let rest = M.lang * min(1, max(0, k));
    for (let i = 0; i < P.length && rest > 0; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length],
        l = hypot(b[0] - a[0], b[1] - a[1]),
        t = l ? min(1, rest / l) : 1;
      Q.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      rest -= l;
    }
    return Q;
  }
  const drin = (P, x, y) => {
    let j = false;
    for (let i = 0, k = P.length - 1; i < P.length; k = i++)
      if (P[i][1] > y !== P[k][1] > y && x < ((P[k][0] - P[i][0]) * (y - P[i][1])) / (P[k][1] - P[i][1]) + P[i][0]) j = !j; // prettier-ignore
    return j;
  };
  function ecke(M, [w, t], { x0, y0, x1, y1 }) {
    let gut = null;
    // (the upper right one first: there it stands in the film)
    for (const [x, y] of [
      [x1 - w, y0],
      [x0, y0],
      [x1 - w, y1 - t],
      [x0, y1 - t],
    ]) {
      // prettier-ignore
      let n = 0;
      for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) n += drin(M.rand, x + ((i + 0.5) * w) / 12, y + ((j + 0.5) * t) / 6); // prettier-ignore
      if (!gut || n < gut.n - 3) gut = { n, x, y };
    }
    return [gut.x, gut.y];
  }
  // ---------------- the film ----------------
  const mod = (a, n) => ((a % n) + n) % n;
  function runde(K, ab) {
    const n = K.L.length,
      los = K.L[mod(ab, n)][1];
    return K.L.map((_, j) => {
      const nr = mod(ab + j, n),
        von = mod(K.L[nr][1] - los, K.dauer),
        ende = nr + 1 < n ? K.L[nr + 1][1] : K.dauer + K.L[0][1];
      return { id: K.L[nr][0], nr, von: von * 1000, bis: (von + ende - K.L[nr][1]) * 1000 };
    });
  }
  const stelle = (K, ab, ms) => mod(K.L[mod(ab, K.L.length)][1] - ms / 1000, K.dauer);
  function kapitel(K, s) {
    s = mod(s, K.dauer);
    let nr = K.L.length - 1;
    K.L.forEach((q, i) => q[1] <= s + 1e-3 && (nr = i));
    return nr;
  }
  // five MB more are nothing for a cable and a lot for a phone in the garden: then the pictures of the chapters do, they are a tenth of it
  function netz({ saveData = false, effectiveType = '4g', downlink = 0 } = {}, last = null) {
    if (saveData || effectiveType !== '4g' || (downlink && downlink < 4)) return false;
    return !last || !last.ms || last.bytes < 2e5 || (last.bytes * 8) / last.ms > 9000; // (bits a millisecond: 9 Mbit/s)
  }
  return { SAETZE, platz, zaehlt, spur, ecke, drin, runde, stelle, kapitel, netz, weich };
})();
