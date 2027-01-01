// ===================== planer: what was found on the property, and what becomes of it (FUNDEREIN, pure) =====================
// The step „Das habe ich gefunden“ (docs/planer/baeume.md): the photo (baeume_finde.js) and the services (grund/daten) suggest what stands there, the person says yes or no or
// sets it by hand. Here is the list behind the page, without page and map; funde.js shows it. A thing is one of grund_schema.js; it is never changed in place – every
// step makes new ones, so that undoing is only putting the old list back. sicher < 0.5: „nicht sicher“; confirmed or touched by hand: sicher 1.
//   FUNDEREIN.neu(paket, names) → Z        names: what is new gets none of these (a plan still means things by them that were taken away: ablage/aendern_rein.js)
//     Z.dinge                    what stands on the property      .aussen   what the photo shows and the maps know beyond the border (to look at only)     .entfernt [{ typ, x, y }]
//     Z.finde(list)              the finder's things put in: nothing twice, nothing that was taken away, what is confirmed stays as it is
//     Z.dazu(paket2)             what a slow service brings later: new things only, nothing twice, nothing that was taken away; undoing does not take it out again
//     Z.boden(list) → how many  what a second look at the photo finds on the ground, a moment later: yards, ways, terraces, sheds (boden_fund.js). Nothing else moves or is renamed, only a way
//                                of the map that is part of such a yard goes; undoing does not take them out     .vomBoden() those of them nobody has touched     .ohneBoden() one step takes these away
//     Z.haeuser()                the buildings one knows: what the next look at the photo is told (those the last one only suggested are looked for anew)
//     Z.ding(id) .offen() .naechstes([x, y]) → id of the nearest uncertain one | null     .zaehle() → { haus, baum …, offen }
//     Z.ja(id) .weg(id) .alle('ja' | 'weg') .setze(thing) → id .aendere(id, { art, hoehe, krone … }) .ersetze(id, thing)
//     Z.andersrum(id)            a tree becomes a shrub, a shrub a tree      .hier({ x, y, krone }) → id of the plant that stands there already | null
//     Z.tueren(id, [{ x, y, art }])   the doors of a house that were set by hand: all of them
//     Z.ringsum(art, sides, alle) along these sides of the border (ringsum_rein.js) stands a hedge, a fence, a wall or 'nichts': one step; what was set there by the same answer before goes,
//                                and so does the photo's hedge where he says otherwise (ringsum_foto.js). From then on Z.gefragt, and paket.ringsum: nobody is asked twice.
//                                alle false: he spoke of this side alone, the others are still to be asked about; Z.gesagt are the sides he has spoken of
//     Z.wird(id, typ)            a hedge that is a fence, a fence that is a wall …: the same line
//     Z.gefragtNach(id)          somebody was asked about the roof of this shed and does not know it: nobody is asked twice
//     Z.fasse() … Z.lasse()      what happens between is one step (a drag); lasse(true) gives it up      .zurueck() .vor() .kann → { zurueck, vor }
//     Z.treffer(x, y, tol) → [id …] under the pointer, the one meant first      .fang([x, y], tol) → { p, art } | null: a corner, an end or a side near by
//     Z.seite([x, y], tol) → [a, b] the side of the border there | null         .winkel(x, y, far) → degrees: along the nearest wall or side (far: however far it is)
//     Z.rand(thing) → metres from a building to the border, below 0: so far it stands across it
//     Z.paket() → the packet with all of it: the list in bestand, the uncertain ones with their sicher (so they are open again the next time), what was taken away in entfernt,
//                  the neighbours' trees and hedges in umgebung. Most of the uncertain ones are right: left out, they were missing without a word. An older packet has them apart, in offen
//   One thing → another one:  .verschoben(d, dx, dy) .mitKrone(d, k) .mitPunkt(d, i, p) .punktDazu(d, k, p) .punktWeg(d, i) .mitEcke(d, i, p) .gedreht(d, degrees)
//   .gebaeude(kind, x, y, length, depth, degrees) a building set by hand (.BAU: the kinds with their usual size and roof)   .masse(d) → [length, depth]   .mitMassen(d, length, depth): round its middle
//   .griff(d, x, y, tol, dreh) → { teil: 'krone' | 'mitte' | 'punkt' | 'neu' | 'ecke' | 'dreh', i? } | null  .mitte(d) .quer(d) .kasten(d) .drehGriff(d, m)
//   .streifen(line, width) → the outline of a hedge or way with square corners (GBFORM.band is made for soft curves)
//   geschaetzt: true on a plant or hedge: its height is only an estimate (from crown, kind or shadow); a height set by hand takes it away
//   gemessen: its height was measured from the air (the year, true or 'bild': karte/hochfund.js); quelle: 'hoehen': all of it is from there
//   .belegt(d) → is it something laid on the ground: a yard, a terrace, a parking place, a way that is an outline?
//   .ARTEN (the kinds to choose from)  .REGLER (from, to, step of every measure)  .baumart(art) → that kind's name in GBBESTREIN.ARTEN | null  .groesse(typ, art) → { h, k } usual height and crown  .hoehe(typ, krone, art): estimated
import { GRUND } from '../grund_schema.js';
import { GBFORM } from '../../gbau/gb_form.js';
import { GGECKEN } from '../../gg/gg_ecken.js';
import { GBBESTREIN } from '../../gbau/gb_bestand_rein.js';
import { RINGSUM } from './ringsum_rein.js';
import { RINGFOTO } from './ringsum_foto.js';
export const FUNDEREIN = (() => {
  const SICHER = 0.5, // from here on a thing counts as found
    WOHL = 0.25, // a neighbour's tree that is at least that likely goes along: nobody is asked about it
    RAND = 1, // m: a trunk that far beyond the border still counts as the property's (the photo is not that exact)
    NAHE = 45, // m: neighbours farther away are not drawn
    zahl = Number.isFinite,
    r2 = GRUND.r2,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    abst = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
    p2 = p => [r2(p[0]), r2(p[1])],
    pflanze = d => d.typ === 'baum' || d.typ === 'strauch',
    unsicher = d => d.sicher !== undefined && d.sicher < SICHER,
    gesucht = d => d.quelle === 'luftbild' || d.quelle === 'hoehen', // (found by looking, not known from a map)
    fest = d => !gesucht(d) || d.sicher === 1, // (what the next look at the photo leaves as it is)
    // (what is laid: beside that a meadow or a wood is an area as well)
    belegt = d => (d.typ === 'weg' && !!d.umriss) || (d.typ === 'flaeche' && /^(hof|terrasse|parkplatz)$/.test(d.art)),
    vomBoden = d =>
      d.quelle === 'luftbild' &&
      d.sicher !== 1 &&
      (d.typ === 'weg' || belegt(d) || (d.typ === 'haus' && d.funktion !== 'laube'));

  // both edges of a line b wide, meeting in a point at every corner (at a very sharp one cut off)
  function streifen(L, b) {
    const N = L.slice(1).map((q, i) => {
        const l = abst(L[i], q) || 1;
        return [-(q[1] - L[i][1]) / l, (q[0] - L[i][0]) / l];
      }),
      h = b / 2,
      V = L.map((_, i) => {
        const a = N[Math.max(0, i - 1)],
          c = N[Math.min(N.length - 1, i)],
          k = h / Math.max(0.3, 1 + a[0] * c[0] + a[1] * c[1]);
        return [(a[0] + c[0]) * k, (a[1] + c[1]) * k];
      });
    return [...L.map((p, i) => [p[0] - V[i][0], p[1] - V[i][1]]), ...L.map((p, i) => [p[0] + V[i][0], p[1] + V[i][1]]).reverse()]; // prettier-ignore
  }

  // ---------------- kinds ----------------
  // the packet names them in German; today's planner has some of them under older names (gb_bestand_rein.js: how large each usually grows)
  const ALT = { laubbaum: 'tree', birke: 'birch', erle: 'alder', weide: 'willow', fichte: 'spruce', apfel: 'apple', kirsche: 'cherry', strauch: 'busch' }, // prettier-ignore
    NEU = Object.fromEntries(Object.entries(ALT).map(([a, b]) => [b, a]));
  // art as the packet has it → the name of that kind in today's planner (GBBESTREIN.ARTEN) | null
  const baumart = art => {
    const k = ALT[art] || art;
    return Object.hasOwn(GBBESTREIN.ARTEN, k) ? k : art === 'nadelbaum' ? 'spruce' : null;
  };
  const gruppe = (g, ohne = []) =>
    Object.entries(GBBESTREIN.ARTEN)
      .filter(([k, A]) => A.gruppe === g && !ohne.includes(k))
      .map(([k, A]) => [NEU[k] || k, A.name])
      .sort((a, b) => a[1].localeCompare(b[1], 'de'));
  const ARTEN = {
    baum: [
      { name: 'Obst', arten: gruppe('obst') },
      { name: 'Laubbäume', arten: [['laubbaum', 'Laubbaum, egal welcher'], ...gruppe('laub', ['tree'])] },
      { name: 'Nadelbäume', arten: [['nadelbaum', 'Nadelbaum, egal welcher'], ...gruppe('nadel')] },
    ],
    strauch: [{ name: 'Sträucher', arten: gruppe('strauch', ['busch']) }],
    hecke: [
      ['hainbuche', 'Hainbuche'],
      ['buche', 'Rotbuche'],
      ['liguster', 'Liguster'],
      ['thuja', 'Lebensbaum (Thuja)'],
      ['eibe', 'Eibe'],
      ['kirschlorbeer', 'Kirschlorbeer'],
      ['wildhecke', 'Blüten- oder Wildhecke'],
    ],
    zaun: [
      ['latten', 'Holzlatten'],
      ['draht', 'Maschendraht'],
      ['stabmatten', 'Stabmatten'],
      ['jaeger', 'Jägerzaun'],
      ['sichtschutz', 'Sichtschutz'],
    ],
    weg: [
      ['platten', 'Platten'],
      ['pflaster', 'Pflaster'],
      ['kies', 'Kies'],
      ['gras', 'Gras, getreten'],
      ['erde', 'Erde'],
      ['asphalt', 'Asphalt'],
      ['holz', 'Holz'],
    ],
    belegt: [
      ['hof', 'Hof oder Einfahrt'],
      ['terrasse', 'Terrasse'],
      ['parkplatz', 'Stellplatz'],
    ],
    funktion: [
      ['wohnhaus', 'Wohnhaus'],
      ['garage', 'Garage'],
      ['carport', 'Carport'],
      ['schuppen', 'Schuppen'],
      ['laube', 'Laube'],
      ['gewaechshaus', 'Gewächshaus'],
    ],
    dach: [
      ['sattel', 'Satteldach'],
      ['pult', 'Pultdach'],
      ['flach', 'Flachdach'],
      ['walm', 'Walmdach'],
      ['krueppelwalm', 'Krüppelwalmdach'],
      ['zelt', 'Zeltdach'],
      ['mansard', 'Mansarddach'],
    ],
  };
  // what can be set with a slider: [from, to, step] in metres
  const REGLER = {
    baum: { krone: [1, 20, 0.1], hoehe: [1, 35, 0.5] },
    strauch: { krone: [0.3, 8, 0.1], hoehe: [0.3, 7, 0.1] },
    hecke: { hoehe: [0.3, 6, 0.1], breite: [0.2, 4, 0.1] },
    zaun: { hoehe: [0.4, 2.5, 0.1] },
    mauer: { hoehe: [0.2, 3, 0.1], breite: [0.1, 1.5, 0.05] },
    weg: { breite: [0.3, 6, 0.1] },
    wasser: { breite: [0.2, 12, 0.1] },
    haus: { traufe: [1.6, 12, 0.1], first: [1.8, 18, 0.1] },
    flaeche: {},
  };
  const VORGABE = { hecke: { breite: 0.8, hoehe: 1.8 }, zaun: { hoehe: 1.2 }, weg: { breite: 1.2 }, mauer: { breite: 0.3, hoehe: 1 } }; // prettier-ignore
  function groesse(typ, art) {
    const A = GBBESTREIN.ARTEN[baumart(art)];
    if (A) return { h: A.h, k: 2 * A.r };
    return typ === 'strauch' ? { h: 1.6, k: 1.8 } : { h: 7, k: 5 };
  }
  // a height nobody measured: from the crown, slender or broad as the kind grows; small crowns belong to young trees, which are slender
  function hoehe(typ, krone, art) {
    const g = groesse(typ, art);
    if (typ === 'strauch') return r1(clamp((g.h / g.k) * krone, 0.4, 7));
    return r1(clamp(g.h * Math.pow(krone / g.k, 0.8), 1.5, 35));
  }
  const r1 = v => Math.round(v * 10) / 10;

  // ---------------- where a thing is ----------------
  const zug = d => d.linie || d.grundriss || d.umriss,
    zu = d => !d.linie;
  function auf(L, s) {
    for (let i = 0; i < L.length - 1; i++) {
      const g = abst(L[i], L[i + 1]);
      if (s <= g || i === L.length - 2)
        return [0, 1].map(c => L[i][c] + (L[i + 1][c] - L[i][c]) * clamp(s / (g || 1), 0, 1));
      s -= g;
    }
    return L[0];
  }
  function mitte(d) {
    if (d.x !== undefined) return [d.x, d.y];
    if (!zu(d)) return auf(d.linie, GBFORM.laenge(d.linie) / 2);
    const P = zug(d),
      m = GBFORM.mitte(P);
    return d.typ === 'haus' || GBFORM.drin(P, ...m) ? m : mittendrin(P);
  }
  // (the middle of a yard that goes round a corner lies beside it: there the place furthest from its edge)
  function mittendrin(P) {
    const [x0, x1, y0, y1] = GBFORM.kasten(P),
      q = Math.max(x1 - x0, y1 - y0) / 24;
    let best = P[0],
      m = 0;
    for (let x = x0 + q / 2; x < x1; x += q)
      for (let y = y0 + q / 2; y < y1; y += q) {
        const a = GBFORM.abstand(P, x, y);
        if (a > m) ((m = a), (best = [r2(x), r2(y)]));
      }
    return best;
  }
  // across a line at its middle: a direction of length 1 that points up (north), along the page to the right where the line runs up and down
  function quer(d) {
    const L = d.linie,
      s = GBFORM.laenge(L) / 2,
      a = auf(L, s * 0.98),
      b = auf(L, s * 1.02),
      l = abst(a, b) || 1,
      n = [(a[1] - b[1]) / l, (b[0] - a[0]) / l];
    return n[1] < -1e-6 || (Math.abs(n[1]) <= 1e-6 && n[0] < 0) ? [-n[0], -n[1]] : n;
  }
  // [x0, x1, y0, y1] with its width
  function kasten(d) {
    if (d.x !== undefined) return [d.x - d.krone / 2, d.x + d.krone / 2, d.y - d.krone / 2, d.y + d.krone / 2];
    const k = GBFORM.kasten(zug(d)),
      b = zu(d) ? 0 : (d.breite || 0.1) / 2;
    return [k[0] - b, k[1] + b, k[2] - b, k[3] + b];
  }
  const zurLinie = (L, p) => {
    let m = 1e9;
    for (let i = 0; i < L.length - 1; i++) m = Math.min(m, GGECKEN.fuss(p, L[i], L[i + 1]).d);
    return m;
  };
  // how far a point is from the body of a thing (inside: 0 or less)
  function weit(d, p) {
    if (d.x !== undefined) return abst(p, [d.x, d.y]) - d.krone / 2;
    if (d.linie) return zurLinie(d.linie, p) - (d.breite || 0.1) / 2;
    return -GBFORM.abstand(zug(d), p[0], p[1]);
  }
  const proben = (L, n = 12) => {
    const g = GBFORM.laenge(L);
    return Array.from({ length: n }, (_, i) => auf(L, (g * (i + 0.5)) / n));
  };
  function drinnen(G, d) {
    if (d.x !== undefined) return GBFORM.abstand(G, d.x, d.y) > -RAND;
    const L = zu(d) ? [...zug(d), zug(d)[0]] : d.linie,
      Q = proben(L);
    return Q.filter(q => GBFORM.abstand(G, q[0], q[1]) > -1.5 * RAND).length * 2 >= Q.length;
  }

  // ---------------- the same thing twice? ----------------
  // (half of it lies on the other one)
  function gleicherBelag(a, b, teil = 0.5) {
    const [x0, x1, y0, y1] = GBFORM.kasten(a.umriss),
      q = Math.max(0.5, Math.max(x1 - x0, y1 - y0) / 40);
    let [alle, da] = [0, 0];
    for (let x = x0 + q / 2; x < x1; x += q)
      for (let y = y0 + q / 2; y < y1; y += q) if (GBFORM.drin(a.umriss, x, y)) (alle++, (da += weit(b, [x, y]) <= 0));
    return da >= teil * alle;
  }
  // (a way the map draws as a line, its parking places: much of it lies on a yard the photo shows, it is part of that)
  const laeuftAuf = (L, D, um) => proben(L, 20).filter(p => D.some(b => weit(b, p) < um)).length >= 12,
    teilDavon = (d, L) =>
      d.quelle !== 'hand' &&
      d.sicher !== 1 &&
      (d.typ === 'weg' && d.linie ? laeuftAuf(d.linie, L, 0.3) : belegt(d) && L.some(b => gleicherBelag(d, b, 0.4)));
  const gleicherBaum = (a, b) => abst([a.x, a.y], [b.x, b.y]) < 0.35 * ((a.krone + b.krone) / 2) + 0.5;
  // (most of a runs along b, beside it. What goes on from its end, leaves it at a corner or only crosses it is another one)
  function gleicheHecke(a, b) {
    const m = ((a.breite || 1) + (b.breite || 1)) / 2 + 0.6,
      Q = proben(a.linie),
      L = b.linie,
      neben = (q, k) => {
        const [p, r] = [Q[Math.max(0, k - 1)], Q[Math.min(Q.length - 1, k + 1)]];
        return L.slice(1).some((e, i) => {
          const c = L[i],
            { d, t } = GGECKEN.fuss(q, c, e),
            ende = (!i && !t) || (i === L.length - 2 && t === 1),
            gleichauf =
              Math.abs((r[0] - p[0]) * (e[0] - c[0]) + (r[1] - p[1]) * (e[1] - c[1])) > 0.82 * abst(p, r) * abst(c, e); // (within 35 degrees)
          return d < (ende ? 0.6 : m) && gleichauf;
        });
      };
    return Q.filter(neben).length >= 0.6 * Q.length;
  }

  // ---------------- one thing → another ----------------
  const verschoben = (d, dx, dy) => {
    if (d.x !== undefined) return { ...d, x: r2(d.x + dx), y: r2(d.y + dy) };
    const k = d.linie ? 'linie' : d.grundriss ? 'grundriss' : 'umriss',
      o = { ...d, [k]: d[k].map(p => [r2(p[0] + dx), r2(p[1] + dy), ...p.slice(2)]) };
    if (d.flaechen) o.flaechen = d.flaechen.map(f => f.map(p => [r2(p[0] + dx), r2(p[1] + dy), p[2]]));
    if (d.tueren) o.tueren = d.tueren.map(t => ({ ...t, x: r2(t.x + dx), y: r2(t.y + dy) }));
    return o;
  };
  // (geschaetzt: nobody has measured or set the height – it goes along with the crown)
  function mitKrone(d, k) {
    const o = { ...d, krone: r1(clamp(k, REGLER[d.typ].krone[0], 45)) };
    if (d.geschaetzt && d.hoehe) o.hoehe = r1(clamp(d.hoehe * Math.pow(o.krone / d.krone, 0.8), 0.3, 45));
    return o;
  }
  const mitPunkt = (d, i, p) => ({ ...d, linie: d.linie.map((q, j) => (j === i ? p2(p) : q)) });
  const punktDazu = (d, k, p) => ({ ...d, linie: GGECKEN.mit(d.linie, k, p2(p)) });
  const punktWeg = (d, i) => {
    const L = GGECKEN.ohne(d.linie, i, false);
    return L && { ...d, linie: L };
  };
  // a rectangle w along `winkel` (degrees, counter-clockwise from east) and d across, about its middle
  function rechteck(x, y, w, d, winkel) {
    const a = (winkel * Math.PI) / 180,
      c = Math.cos(a),
      s = Math.sin(a);
    return [
      [-w / 2, -d / 2],
      [w / 2, -d / 2],
      [w / 2, d / 2],
      [-w / 2, d / 2],
    ].map(q => p2([x + q[0] * c - q[1] * s, y + q[0] * s + q[1] * c]));
  }
  // the heading of its first side, in degrees
  const richtung = P => (Math.atan2(P[1][0] - P[0][0], P[1][1] - P[0][1]) * 180) / Math.PI;
  // the heading of the ridge: along the longer side, 0 north, 90 east
  function firstRichtung(P) {
    const a = [P[1][0] - P[0][0], P[1][1] - P[0][1]],
      b = [P[2][0] - P[1][0], P[2][1] - P[1][1]],
      l = Math.hypot(...a) >= Math.hypot(...b) ? a : b;
    return Math.round((((Math.atan2(l[0], l[1]) * 180) / Math.PI + 360) % 180) * 10) / 10;
  }
  // (its ridge runs along the longer side, until somebody has turned the roof: then that one goes along with the walls)
  const mitGrundriss = (d, P) => {
    const A = d.grundriss,
      gedrehtUm = d.az === undefined || Math.abs(d.az - firstRichtung(A)) < 0.3 ? null : richtung(P) - richtung(A),
      o = { ...d, grundriss: P, az: gedrehtUm === null ? firstRichtung(P) : r1((((d.az + gedrehtUm) % 360) + 360) % 360) % 360 }; // prettier-ignore
    delete o.flaechen;
    if (d.tueren) o.tueren = d.tueren.map(t => ({ ...t, ...mitgenommen(d.grundriss, P, t) }));
    return o;
  };
  // a place on a wall, the wall gone elsewhere: as far along it as before
  function mitgenommen(A, B, { x, y }) {
    let m = 1e9,
      o = { x, y };
    A.forEach((a, i) => {
      const j = (i + 1) % A.length,
        f = GGECKEN.fuss([x, y], a, A[j]),
        k = abst(a, f.p) / (abst(a, A[j]) || 1);
      if (f.d < m) ((m = f.d), (o = { x: r2(B[i][0] + (B[j][0] - B[i][0]) * k), y: r2(B[i][1] + (B[j][1] - B[i][1]) * k) })); // prettier-ignore
    });
    return o;
  }
  // what no official map knows: a house just built or only planned, a garage, a hut. kind → [length, depth, roof, eaves, how much higher the ridge is for every metre of depth]
  const BAU = {
    wohnhaus: [11, 9, 'sattel', 4.2, 0.42], // (one floor and a lived-in roof of 40°)
    garage: [6, 3, 'flach', 2.7, 0],
    carport: [5.5, 3, 'flach', 2.4, 0],
    schuppen: [3, 2.5, 'pult', 2.1, 0.2],
    laube: [6, 4, 'sattel', 2.2, 0.2], // (24 m²: the largest an allotment may have)
    gewaechshaus: [3, 2.5, 'sattel', 1.7, 0.28],
  };
  const alsArt = (art, kurz) => {
    const [, , dach, traufe, steil] = BAU[art];
    return { funktion: art, dach, traufe, first: r1(traufe + steil * kurz) };
  };
  const gebaeude = (art, x, y, w = BAU[art][0], d = BAU[art][1], winkel = 0) =>
    mitGrundriss({ typ: 'haus', ...alsArt(art, Math.min(w, d)) }, rechteck(x, y, w, d, winkel));
  // it has the size its kind is set with: nobody has said yet how large it is
  const wieGesetzt = d => BAU[d.funktion] && istRechteck(d) && masse(d).every((m, i) => m === BAU[d.funktion][i]);
  const istRechteck = d => d.grundriss && d.grundriss.length === 4;
  const masse = d => [0, 1].map(i => r1(abst(d.grundriss[i], d.grundriss[i + 1])));
  function mitMassen(d, l, t) {
    const [a, b] = d.grundriss,
      m = mitte(d);
    return mitGrundriss(
      d,
      rechteck(m[0], m[1], Math.max(0.8, l), Math.max(0.8, t), (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI)
    );
  }
  // a corner of a rectangle taken along: the one opposite stays, the sides keep their directions
  function mitEcke(d, i, p) {
    const P = d.grundriss,
      o = P[(i + 2) % 4],
      a = P[(i + 3) % 4],
      l = abst(o, a) || 1,
      u = [(a[0] - o[0]) / l, (a[1] - o[1]) / l], // from the corner opposite to the one before this one
      v = [-u[1], u[0]],
      q = [p[0] - o[0], p[1] - o[1]],
      s = Math.sign((P[i][0] - o[0]) * v[0] + (P[i][1] - o[1]) * v[1]) || 1,
      w = Math.max(0.8, q[0] * u[0] + q[1] * u[1]),
      h = s * Math.max(0.8, s * (q[0] * v[0] + q[1] * v[1])),
      N = P.slice();
    N[(i + 3) % 4] = p2([o[0] + u[0] * w, o[1] + u[1] * w]);
    N[i] = p2([o[0] + u[0] * w + v[0] * h, o[1] + u[1] * w + v[1] * h]);
    N[(i + 1) % 4] = p2([o[0] + v[0] * h, o[1] + v[1] * h]);
    return mitGrundriss(d, N);
  }
  function gedreht(d, grad) {
    const P = d.grundriss,
      m = [0, 1].map(c => P.reduce((s, q) => s + q[c], 0) / P.length),
      a = (grad * Math.PI) / 180,
      c = Math.cos(a),
      s = Math.sin(a);
    return mitGrundriss(d, P.map(q => p2([m[0] + (q[0] - m[0]) * c - (q[1] - m[1]) * s, m[1] + (q[0] - m[0]) * s + (q[1] - m[1]) * c]))); // prettier-ignore
  }
  // only what a hand has set has corners to pull, and a hut that was itself read from the photo: an official outline is measured better than anybody can see it there
  const formbar = d => d.typ === 'haus' && (d.quelle === 'hand' || d.quelle === 'luftbild') && istRechteck(d);
  // a house drawn by hand is newer than the photo: what grew where it stands now is gone (a hut may well stand below a crown)
  const neubau = d => d.quelle === 'hand' && formbar(d) && GBFORM.inhalt(d.grundriss) >= 20,
    verbaut = (p, H) => pflanze(p) && p.quelle !== 'hand' && H.some(d => GBFORM.drin(d.grundriss, p.x, p.y));
  // the handle that turns it stands m metres outside its third side
  function drehGriff(d, m) {
    const P = d.grundriss,
      a = [(P[2][0] + P[3][0]) / 2, (P[2][1] + P[3][1]) / 2],
      c = [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2],
      l = abst(a, c) || 1;
    return [a[0] + ((a[0] - c[0]) * m) / l, a[1] + ((a[1] - c[1]) * m) / l];
  }
  function griff(d, x, y, tol, dreh = 0) {
    const p = [x, y];
    if (pflanze(d)) {
      const r = abst(p, [d.x, d.y]),
        k = d.krone / 2;
      if (Math.abs(r - k) <= Math.min(tol, Math.max(k * 0.6, tol * 0.5)) || (r > k && r - k <= tol))
        return { teil: 'krone' };
      return r < k ? { teil: 'mitte' } : null;
    }
    if (d.linie) {
      const L = d.linie;
      let e = -1,
        m = tol * 1.15;
      L.forEach((q, i) => {
        if (abst(p, q) <= m) ((m = abst(p, q)), (e = i));
      });
      if (e >= 0) return { teil: 'punkt', i: e };
      for (let i = 0; i < L.length - 1; i++)
        if (
          abst(L[i], L[i + 1]) > 5 * tol &&
          abst(p, [(L[i][0] + L[i + 1][0]) / 2, (L[i][1] + L[i + 1][1]) / 2]) <= tol
        )
          return { teil: 'neu', i };
      return weit(d, p) <= tol * 0.6 ? { teil: 'mitte' } : null;
    }
    if (!formbar(d)) return null;
    const i = d.grundriss.findIndex(q => abst(p, q) <= tol);
    if (i >= 0) return { teil: 'ecke', i };
    if (dreh && abst(p, drehGriff(d, dreh)) <= tol) return { teil: 'dreh' };
    return GBFORM.drin(d.grundriss, x, y) ? { teil: 'mitte' } : null;
  }

  // ---------------- the list ----------------
  function neu(paket0, namen = []) {
    let paket = paket0;
    const G = paket.grenze,
      ids = new Set();
    let nr = 0;
    function name(typ) {
      let i = typ + (nr += 1);
      while (ids.has(i)) i = typ + (nr += 1);
      ids.add(i);
      return i;
    }
    const benannt = d => {
      const o = { ...d };
      if (typeof o.id !== 'string' || !o.id || ids.has(o.id)) o.id = name(o.typ);
      ids.add(o.id);
      return o;
    };
    // a thing that comes from outside: checked as the packet checks it
    const heil = d => {
      const q = GRUND.ding(d);
      return typeof q === 'string' ? null : q;
    };
    // (a door that was only guessed, karte/tueren.js: it is guessed anew, and asked for again)
    const ohneGeschaetzte = d => {
      if (!d || !Array.isArray(d.tueren) || !d.tueren.some(t => t.geschaetzt)) return d;
      const { tueren, ...q } = d,
        L = tueren.filter(t => !t.geschaetzt);
      return L.length ? { ...q, tueren: L } : q;
    };
    for (const d of paket.bestand || []) if (d && typeof d.id === 'string') ids.add(d.id);
    for (const id of namen) ids.add(id);
    let schon = new Set();
    const alt = (paket.bestand || []).map(ohneGeschaetzte).map(d => {
      if (d.id && !schon.has(d.id)) return (schon.add(d.id), d);
      return { ...d, id: name(d.typ) };
    });
    const offenAlt = (Array.isArray(paket.offen) ? paket.offen : [])
      .map(heil)
      .filter(Boolean)
      .map(d => benannt({ ...d, sicher: Math.min(d.sicher ?? 0.3, SICHER - 0.01) }));
    let stand = {
        dinge: [...alt, ...offenAlt],
        entfernt: (Array.isArray(paket.entfernt) ? paket.entfernt : [])
          .filter(e => e && zahl(e.x) && zahl(e.y))
          .map(e => ({ typ: String(e.typ), x: e.x, y: e.y })),
        ringsum: !!paket.ringsum,
        gesagt: [], // the sides of the border somebody has answered for one by one
      },
      aussen = [],
      hin = [],
      her = [],
      anfang = null; // the state a drag began with

    function tu(s) {
      if (!anfang) {
        hin.push(stand);
        if (hin.length > 300) hin.shift();
        her = [];
      }
      stand = { ...stand, ...s };
    }
    // what is there: all but the plants where a new house stands. They stay in the list, for the house may yet move on, but nobody sees, counts or gets them
    let freiVon = null,
      freie = null;
    function frei() {
      if (freiVon !== stand) {
        const H = stand.dinge.filter(neubau);
        freie = H.length ? stand.dinge.filter(d => !verbaut(d, H)) : stand.dinge;
        freiVon = stand;
      }
      return freie;
    }
    const ding = id => stand.dinge.find(d => d.id === id) || null,
      mitDing = (id, d) => ({ dinge: stand.dinge.map(q => (q.id === id ? { ...d, id } : q)) }),
      offen = () => frei().filter(unsicher);

    // what the maps know around the property, as far as one sees it beside the border
    const umher = U =>
        [
          ...(U.haeuser || []).map(h => ({ typ: 'haus', grundriss: h.grundriss })),
          ...(U.baeume || []).map(b => ({ typ: 'baum', x: b[0], y: b[1], krone: b[2] })),
        ].filter(d => weit({ typ: 'flaeche', umriss: G }, mitte(d)) < NAHE),
      // taken away once: it does not come back by itself
      warWeg = (d, S = stand) =>
        S.entfernt.some(
          e =>
            (pflanze(d) ? pflanze(e) : e.typ === d.typ) &&
            weit(d, [e.x, e.y]) < 0.3 &&
            abst(mitte(d), [e.x, e.y]) < Math.max(1.2, pflanze(d) ? 0.3 * d.krone : 3)
        );
    let bekannt = umher(paket.umgebung || {});
    function dazu(spaeter) {
      const D = stand.dinge,
        neue = [];
      for (const roh of spaeter.bestand || []) {
        const f = roh && roh.quelle === 'osm' && heil(roh);
        if (
          !f ||
          warWeg(f) ||
          teilDavon(
            f,
            D.filter(d => belegt(d) && gesucht(d))
          )
        )
          continue;
        const da = [...D, ...neue].some(d =>
          pflanze(f)
            ? (pflanze(d) && gleicherBaum(d, f)) || (d.typ === 'hecke' && f.krone < 3 * (d.breite || 1) && weit(d, [f.x, f.y]) < 0.3)
            : d.typ === f.typ && (f.typ === 'hecke' ? gleicheHecke(f, d) : abst(mitte(d), mitte(f)) < 1 || (f.typ === 'haus' && weit(d, mitte(f)) <= 0))
        ); // prettier-ignore
        if (da) continue;
        delete f.id;
        neue.push(benannt(f));
      }
      const mit = z => ({ ...z, dinge: [...z.dinge, ...neue] });
      stand = mit(stand);
      hin = hin.map(mit);
      her = her.map(mit);
      if (anfang) anfang = mit(anfang);
      paket = { ...paket, umgebung: spaeter.umgebung || paket.umgebung, quellen: spaeter.quellen || paket.quellen, gelaende: paket.gelaende || spaeter.gelaende }; // prettier-ignore
      bekannt = umher(paket.umgebung || {});
      return neue.length;
    }

    // ---------------- the finder's list ----------------
    // (a hedge nobody has measured: in an allotment it is no taller than allowed)
    const niedrig = d => !!paket.kleingarten && d.typ === 'hecke' && !d.gemessen && !(d.hoehe <= 1.2);
    // nobody wants to say yes or no thirty times: of the doubtful finds the likeliest and largest stay, some more on a larger property
    function wenige(D) {
      const viele = clamp(Math.round(GRUND.inhalt(G) / 100), 8, 20),
        gross = d => (pflanze(d) ? d.krone : GBFORM.laenge(d.linie) / 2),
        wert = d => d.sicher * (0.5 + Math.min(1, gross(d) / 6)),
        Q = D.filter(d => gesucht(d) && unsicher(d) && (pflanze(d) || d.linie)).sort((a, b) => wert(b) - wert(a)); // prettier-ignore
      for (const d of Q.slice(viele)) D.splice(D.indexOf(d), 1);
    }
    // a hedge runs on along a whole row of gardens: what of it stands at this one is its own, the rest are the neighbours’. → [[thing, is it here?, what it was before it was cut]]
    const geteilt = f =>
      f.typ === 'hecke' ? RINGSUM.teile(G, f).map(([linie, da]) => [{ ...f, linie }, da, f]) : [[f, drinnen(G, f), f]];
    // a state with them: one of the history gets them, too, so what somebody has done while the photo was looked at can still be undone
    function mitFunden(S, F) {
      // what an earlier look at the photo suggested and nobody touched makes room for this one
      const D = S.dinge.filter(fest),
        bleibt = F.filter(([f]) => !warWeg(f, S)),
        nachbarn = bleibt.flatMap(([f, da]) => (da ? [] : [f])),
        // (a hedge that was taken away in one piece, before it was cut: that holds for the piece here)
        hier = bleibt.flatMap(([f, da, ganz]) => (da && !(drinnen(G, ganz) && warWeg(ganz, S)) ? [f] : [])),
        // (nor is there a hedge from the photo where somebody has said already what stands along that side)
        L = S.gesagt.length ? RINGFOTO.antwort(G, hier, 'nichts', S.gesagt).dinge : hier;
      for (const f of L) {
        if (pflanze(f)) {
          if (D.some(d => d.typ === 'hecke' && f.krone < 3 * (d.breite || 1) && weit(d, [f.x, f.y]) < 0.3)) continue;
          const i = D.findIndex(d => pflanze(d) && gleicherBaum(d, f));
          if (i >= 0) {
            const d = D[i];
            // known from a map and seen from the air: there it is; its place and crown are the photo's, its height is what was measured, else what the map says
            if (!gesucht(d) && d.quelle !== 'hand' && d.sicher !== 1) {
              D[i] = { ...d, x: r2(f.x), y: r2(f.y), krone: r1(f.krone), sicher: Math.max(d.sicher || 0, f.sicher || 0, 0.8) }; // prettier-ignore
              if (f.gemessen) (Object.assign(D[i], { hoehe: r1(f.hoehe), gemessen: f.gemessen }), delete D[i].geschaetzt);
              else if (!d.hoehe) Object.assign(D[i], { hoehe: f.hoehe, geschaetzt: true });
            }
            continue;
          }
        } else if (f.typ === 'hecke' && D.some(d => d.typ === 'hecke' && gleicheHecke(f, d))) continue;
        else if (f.typ === 'haus' && D.some(d => d.typ === 'haus' && (weit(d, mitte(f)) <= 0 || weit(f, mitte(d)) <= 0))) continue; // prettier-ignore
        const o = { ...f };
        if (pflanze(o)) Object.assign(o, { x: r2(o.x), y: r2(o.y), krone: r1(o.krone), hoehe: r1(o.hoehe ?? hoehe(o.typ, o.krone)) }); // prettier-ignore
        if (o.linie) o.linie = o.linie.map(p2);
        if (o.quelle === 'luftbild' && o.hoehe && !o.gemessen) o.geschaetzt = true;
        if (niedrig(o)) o.hoehe = 1.2;
        D.push(o);
      }
      wenige(D);
      return [{ ...S, dinge: D }, nachbarn];
    }
    function finde(liste) {
      // (the surest first: of two that are the same, that one stays; hedges before bushes, which may be part of them)
      const F = (liste || []).map(heil).filter(Boolean)
          .sort((a, b) => (b.typ === 'hecke') - (a.typ === 'hecke') || (b.sicher ?? 1) - (a.sicher ?? 1))
          .flatMap(geteilt)
          .map(([f, ...wo]) => [benannt({ ...f, id: '' }), ...wo]), // prettier-ignore
        mit = S => mitFunden(S, F)[0];
      hin = hin.map(mit);
      her = her.map(mit);
      if (anfang) anfang = mit(anfang); // (somebody is dragging something right now)
      [stand, aussen] = mitFunden(stand, F);
      return Z;
    }

    // ---------------- what lies on the ground ----------------
    function boden(liste) {
      const F = (liste || []).map(heil).filter(Boolean).map(f => benannt({ ...f, id: '' })), // prettier-ignore
        mit = S => {
          const D = S.dinge.filter(d => !vomBoden(d)),
            neue = [];
          for (const f of F) {
            if (warWeg(f, S)) continue;
            const da =
              f.typ === 'haus'
                ? D.some(d => d.typ === 'haus' && (weit(d, mitte(f)) <= 0 || weit(f, mitte(d)) <= 0))
                : f.linie
                  ? laeuftAuf(f.linie, D.filter(d => d.typ === 'weg' || belegt(d)), 0.8) // prettier-ignore
                  : D.some(d => belegt(d) && gleicherBelag(f, d));
            if (da) continue;
            neue.push(f);
          }
          return { ...S, dinge: [...D.filter(d => !teilDavon(d, neue.filter(belegt))), ...neue] };
        };
      hin = hin.map(mit);
      her = her.map(mit);
      if (anfang) anfang = mit(anfang);
      stand = mit(stand);
      return stand.dinge.filter(vomBoden).length;
    }
    function ohneBoden() {
      const B = stand.dinge.filter(vomBoden);
      if (B.length) tu({ dinge: stand.dinge.filter(d => !vomBoden(d)), entfernt: [...stand.entfernt, ...B.flatMap(notiz)] }); // prettier-ignore
    }

    // ---------------- yes, no, by hand ----------------
    const notiz = d => {
      const m = mitte(d);
      return d.quelle === 'hand' ? [] : [{ typ: d.typ, x: r2(m[0]), y: r2(m[1]) }];
    };
    function ja(id) {
      const d = ding(id);
      if (d && d.sicher !== 1) tu(mitDing(id, { ...d, sicher: 1 }));
    }
    function weg(id) {
      const d = ding(id);
      if (d) tu({ dinge: stand.dinge.filter(q => q !== d), entfernt: [...stand.entfernt, ...notiz(d)] });
    }
    function alle(was) {
      const O = offen();
      if (!O.length) return;
      if (was === 'ja') tu({ dinge: stand.dinge.map(d => (O.includes(d) ? { ...d, sicher: 1 } : d)) });
      else tu({ dinge: stand.dinge.filter(d => !O.includes(d)), entfernt: [...stand.entfernt, ...O.flatMap(notiz)] });
    }
    function setze(roh) {
      const d = { ...VORGABE[roh.typ], ...roh, quelle: 'hand', sicher: 1 };
      delete d.id;
      if (pflanze(d)) {
        if (!d.krone) d.krone = groesse(d.typ, d.art).k;
        Object.assign(d, { x: r2(d.x), y: r2(d.y), krone: r1(d.krone) });
        d.hoehe = d.hoehe ? r1(d.hoehe) : hoehe(d.typ, d.krone, d.art);
        if (!d.gemessen && (!roh.hoehe || roh.quelle !== 'hand')) d.geschaetzt = true;
      }
      if (d.linie) d.linie = d.linie.map(p2);
      const o = heil(d);
      if (!o) return null;
      o.id = name(o.typ);
      tu({ dinge: [...stand.dinge, o] });
      return o.id;
    }
    function ersetze(id, d) {
      const a = ding(id);
      if (!a || !d || d === a) return;
      const o = { ...d, sicher: 1 };
      if (d.typ !== 'haus' || d.quelle !== 'luftbild') return tu(mitDing(id, o));
      // (a hut read from the photo that somebody has put elsewhere is theirs from now on: another look at the photo does not set it at its old place again)
      o.quelle = 'hand';
      tu({ ...mitDing(id, o), entfernt: [...stand.entfernt, ...notiz(a)] });
    }
    function aendere(id, werte) {
      const a = ding(id);
      if (!a) return;
      const d = { ...a, ...werte },
        R = REGLER[d.typ] || {};
      for (const k in werte) {
        if (werte[k] === '' || werte[k] === undefined) delete d[k];
        else if (R[k]) d[k] = r2(clamp(+werte[k] || 0, R[k][0], R[k][1]));
      }
      // (what somebody has said is no guess any more: daten/passend.js would set the height of a wall anew)
      if ('hoehe' in werte || 'traufe' in werte || 'first' in werte) delete d.hoeheGeschaetzt;
      if ('dach' in werte) delete d.dachGeschaetzt;
      if ('hoehe' in werte) (delete d.geschaetzt, delete d.gemessen);
      else if (pflanze(d) && d.geschaetzt) {
        if ('art' in werte) d.hoehe = hoehe(d.typ, d.krone, d.art);
        else if ('krone' in werte) d.hoehe = mitKrone(a, d.krone).hoehe;
      }
      if (d.typ === 'haus') {
        // eaves and ridge stay in order; a roof somebody has corrected is no longer the measured one
        const G = BAU[werte.funktion];
        if (G && wieGesetzt(a)) d.grundriss = mitMassen(a, G[0], G[1]).grundriss; // (a carport is no shed of 3 × 2,5 m)
        if (G) Object.assign(d, alsArt(werte.funktion, Math.min(...masse(d))));
        // (a garage has other doors than the house it was a moment ago: they are guessed anew)
        if (werte.funktion && werte.funktion !== a.funktion) delete d.tueren;
        if ('traufe' in werte && d.first < d.traufe) d.first = d.traufe;
        if ('first' in werte && d.traufe > d.first) d.traufe = d.first;
        if (d.dach === 'flach' && 'dach' in werte && d.traufe) d.first = d.traufe;
        delete d.flaechen;
        // (and daten/frisch.js, which fetches the measured roofs whenever the garden is opened, leaves it alone)
        d.geaendert = true;
      }
      tu(mitDing(id, { ...d, sicher: 1 }));
    }
    function gefragtNach(id) {
      const a = ding(id);
      if (a) tu(mitDing(id, { ...a, dachGefragt: true }));
    }
    // the doors somebody has put where they are; none: the 3D house guesses them (karte/tueren.js)
    function tueren(id, L) {
      const { tueren: _, ...d } = ding(id) || {};
      if (d.typ === 'haus') tu(mitDing(id, L.length ? { ...d, tueren: L.map(t => ({ ...t, x: r2(t.x), y: r2(t.y) })) } : d)); // prettier-ignore
    }
    // what somebody says about the border: every side a line of its own, so that each can be changed by itself
    function ringsum(art, W, alle = true) {
      const S = RINGSUM.seiten(G),
        foto = RINGFOTO.antwort(G, stand.dinge, art, W, alle),
        alt = foto.dinge.filter(d => !(d.linie && VORGABE[d.typ] && d.typ !== 'weg' && d.quelle === 'hand' && W.some(i => RINGSUM.auf(S[i].linie, d.linie)))), // prettier-ignore
        neue = art === 'nichts' ? [] : foto.neu.map(i => ({ ...VORGABE[art], ...(paket.kleingarten ? { hoehe: 1.2 } : {}), ...RINGSUM.ding(art, G, i, W), quelle: 'hand', sicher: 1 })).map(d => ({ ...d, linie: d.linie.map(p2) })).map(heil).filter(Boolean); // prettier-ignore
      for (const d of neue) d.id = name(d.typ);
      tu({
        dinge: [...alt, ...neue],
        entfernt: [...stand.entfernt, ...foto.weg.flatMap(notiz)],
        ringsum: stand.ringsum || alle,
        gesagt: [...stand.gesagt, ...W],
      });
      return neue.map(d => d.id);
    }
    function wird(id, typ) {
      const a = ding(id);
      if (!a || !a.linie || a.typ === typ || !VORGABE[typ]) return;
      const { art: _, geschaetzt: __, gemessen: ___, breite: ____, hoehe: _____, ...d } = a;
      tu(mitDing(id, { ...d, ...VORGABE[typ], typ, quelle: 'hand', sicher: 1 }));
    }
    // a tree that is a shrub, a shrub that is a tree
    function andersrum(id) {
      const a = ding(id);
      if (!a || !pflanze(a)) return;
      const typ = a.typ === 'baum' ? 'strauch' : 'baum',
        d = { ...a, typ, sicher: 1 };
      delete d.art;
      if (a.geschaetzt || !a.hoehe) Object.assign(d, { hoehe: hoehe(typ, a.krone), geschaetzt: true });
      tu(mitDing(id, d));
    }
    // the plant that stands already where this one would be set
    function hier(p) {
      let best = null,
        m = Infinity;
      for (const d of frei()) {
        const w = pflanze(d) ? abst([d.x, d.y], [p.x, p.y]) : Infinity;
        if (w < m && gleicherBaum(d, p)) ((m = w), (best = d.id));
      }
      return best;
    }
    function wandern(von, nach) {
      if (!von.length) return false;
      nach.push(stand);
      stand = von.pop();
      return true;
    }

    // ---------------- where something is ----------------
    const RANG = { baum: 0, strauch: 0, hecke: 0, zaun: 1, mauer: 1, haus: 1, weg: 2, wasser: 2, flaeche: 3 };
    function treffer(x, y, tol = 0.4) {
      const T = [];
      for (const d of frei()) {
        // (a meadow is only taken at its edge: it lies under everything)
        const w = d.typ === 'flaeche' && !belegt(d) ? Math.abs(weit(d, [x, y])) : weit(d, [x, y]);
        if (w > tol) continue;
        const gross = d.x !== undefined ? (Math.PI * d.krone * d.krone) / 4 : d.linie ? GBFORM.laenge(d.linie) * Math.max(0.3, d.breite || 0) : GBFORM.inhalt(zug(d)); // prettier-ignore
        T.push({ id: d.id, vorbei: w > 0 && !(d.typ === 'zaun') ? 1 : 0, rang: RANG[d.typ], gross });
      }
      T.sort((a, b) => a.vorbei - b.vorbei || a.rang - b.rang || a.gross - b.gross);
      return T.map(t => t.id);
    }
    function naechstes(p) {
      let best = null,
        m = Infinity;
      for (const d of offen()) if (abst(mitte(d), p) < m) ((m = abst(mitte(d), p)), (best = d.id));
      return best;
    }
    function fang(p, tol) {
      let best = null,
        m = tol;
      const nimm = (q, art) => {
        if (abst(p, q) < m) ((m = abst(p, q)), (best = { p: p2(q), art }));
      };
      for (const q of G) nimm(q, 'ecke');
      for (const d of frei()) {
        if (d.typ === 'haus') for (const q of d.grundriss) nimm(q, 'ecke');
        else if (d.linie && d.typ !== 'wasser') for (const q of [d.linie[0], d.linie.at(-1)]) nimm(q, 'ende');
      }
      if (best) return best;
      const s = GGECKEN.nah(G, true, p, tol);
      return s && s.p ? { p: s.p, art: 'seite' } : null;
    }
    function seite(p, tol) {
      let best = null,
        m = tol;
      for (let i = 0; i < G.length; i++) {
        const f = GGECKEN.fuss(p, G[i], G[(i + 1) % G.length]);
        if (f.d <= m) ((m = f.d), (best = [G[i], G[(i + 1) % G.length]]));
      }
      return best && best.map(p2);
    }
    // along what one would build a shed: the nearest wall, else the nearest side of the border (degrees from east)
    function winkel(x, y, weit) {
      let best = 0,
        m = weit ? Infinity : 14;
      const an = (P, zuschlag) => {
        for (let i = 0; i < P.length; i++) {
          const a = P[i],
            b = P[(i + 1) % P.length],
            f = GGECKEN.fuss([x, y], a, b);
          if (abst(a, b) > 1.5 && f.d + zuschlag < m)
            ((m = f.d + zuschlag), (best = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI));
        }
      };
      for (const d of stand.dinge) if (d.typ === 'haus') an(d.grundriss, 0);
      an(G, 2);
      return best;
    }

    const rand = d =>
      Math.min(...d.grundriss.map(p => GBFORM.abstand(G, ...p)), ...G.map(q => -GBFORM.abstand(d.grundriss, ...q)));

    // ---------------- counted, and as a packet ----------------
    function zaehle() {
      const n = {};
      for (const d of frei()) {
        const k = d.typ === 'haus' && klein(d) ? 'klein' : d.typ;
        n[k] = (n[k] || 0) + 1;
      }
      n.offen = offen().length;
      return n;
    }
    const vergeben = f => stand.dinge.some(d => pflanze(d) && gleicherBaum(d, f)),
      draussen = () => aussen.filter(f => !pflanze(f) || !vergeben(f));
    function alsPaket() {
      const P = { ...paket, bestand: frei() };
      delete P.offen;
      if (stand.ringsum) P.ringsum = true;
      else delete P.ringsum;
      if (stand.entfernt.length) P.entfernt = stand.entfernt;
      else delete P.entfernt;
      // the neighbours' trees cast their shadows, too: those that are likely go along unasked
      // (one that stands on the list, right on the border or set by hand, is not a neighbour's as well)
      const vorher = (paket.umgebung && paket.umgebung.baeume) || [],
        da = vorher.filter(b => !vergeben({ x: b[0], y: b[1], krone: b[2] }));
      let neues = da.length < vorher.length;
      for (const f of draussen()) {
        if (!pflanze(f) || (f.sicher ?? 1) < WOHL) continue;
        const i = da.findIndex(b => gleicherBaum({ x: b[0], y: b[1], krone: b[2] }, f));
        if (i >= 0 && !f.gemessen) continue;
        const z = [r2(f.x), r2(f.y), r1(f.krone), r1(f.hoehe ?? hoehe(f.typ, f.krone, f.art))],
          art = (da[i] || [])[4] || f.art || (f.typ === 'strauch' && 'strauch');
        if (art) z.push(art);
        // (what was measured is better than what a map says about a tree)
        if (i >= 0) da[i] = z;
        else da.push(z);
        neues = true;
      }
      if (neues) P.umgebung = { radius: 15, ...paket.umgebung, baeume: da };
      // … and so do their hedges, in the place of those an earlier photo showed
      const hecken = aussen.filter(f => f.typ === 'hecke' && f.linie && (f.sicher ?? 1) >= SICHER);
      if (hecken.length) {
        const gleich = (f, L) => L.some(d => d.typ === 'hecke' && gleicheHecke(f, d)),
          linien = ((P.umgebung || {}).linien || []).filter(d => d.typ !== 'hecke' || (!gesucht(d) && !gleich(d, stand.dinge))); // prettier-ignore
        for (const f of hecken)
          if (!gleich(f, linien) && !gleich(f, stand.dinge))
            linien.push({ typ: 'hecke', linie: f.linie.map(p2), breite: f.breite, hoehe: niedrig(f) ? 1.2 : f.hoehe, quelle: f.quelle, ...(f.gemessen && { gemessen: f.gemessen }) }); // prettier-ignore
        P.umgebung = { radius: 15, ...P.umgebung, linien };
      }
      return P;
    }

    const Z = {
      finde,
      dazu,
      boden,
      ohneBoden,
      vomBoden: () => stand.dinge.filter(vomBoden),
      haeuser: () => stand.dinge.filter(d => d.grundriss && fest(d)),
      ding,
      offen,
      naechstes,
      zaehle,
      ja,
      weg,
      alle,
      setze,
      ersetze,
      aendere,
      gefragtNach,
      tueren,
      ringsum,
      wird,
      andersrum,
      hier,
      treffer,
      fang,
      seite,
      winkel,
      rand,
      paket: alsPaket,
      fasse: () => void (anfang = stand),
      lasse(vergiss) {
        const a = anfang;
        anfang = null;
        if (!a || a === stand) return false;
        if (vergiss) stand = a;
        else {
          hin.push(a);
          her = [];
        }
        return !vergiss;
      },
      zurueck: () => wandern(hin, her),
      vor: () => wandern(her, hin),
      get kann() {
        return { zurueck: hin.length > 0, vor: her.length > 0 };
      },
      get dinge() {
        return frei();
      },
      get entfernt() {
        return stand.entfernt;
      },
      get gesagt() {
        return stand.gesagt;
      },
      get gefragt() {
        return stand.ringsum;
      },
      get aussen() {
        const D = draussen();
        return [
          ...D,
          ...bekannt.filter(d => !pflanze(d) || (!vergeben(d) && !D.some(f => pflanze(f) && gleicherBaum(f, d)))),
        ];
      },
    };
    return Z;
  }
  // a shed, a garage: what one would not call „ein Haus“
  const klein = d =>
    /schuppen|garage|carport|gartenhaus|laube|gewaechshaus|gewächshaus|nebengeb/i.test(d.funktion || '') ||
    GBFORM.inhalt(d.grundriss) < 20;
  return {
    SICHER,
    ARTEN,
    REGLER,
    neu,
    unsicher,
    belegt,
    mitte,
    quer,
    kasten,
    streifen,
    baumart,
    groesse,
    hoehe,
    klein,
    verschoben,
    mitKrone,
    mitPunkt,
    punktDazu,
    punktWeg,
    mitEcke,
    gedreht, // prettier-ignore
    BAU,
    gebaeude,
    masse,
    mitMassen,
    rechteck,
    formbar,
    drehGriff,
    griff,
    weit,
  };
})();
