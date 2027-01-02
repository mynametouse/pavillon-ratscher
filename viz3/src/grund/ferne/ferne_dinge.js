// ===================== planer: what stands on the land beyond the near ground (FERNEDINGE, pure) =====================
// Out of the pictures of the land (ferne_rein.js: which class lies where) and the map of the nearest kilometre (ferne_daten.js: LAND.nah): the trees of woods, gardens, parks
// and rows, the roof of the woods behind their first trees, the houses of the village. Where a tree stands in a wood, how high it is, what a roof looks like: nobody
// measured it, it is made up as such places are, and always the same for the same place. docs/planer/ferne.md
//   *FERNEDINGE.baeume({ bilder: [picture of 1 m, of 5 m], reihen, hoehe(x, y), frei(x, y), land, weit, max }) → { n, lage: [x, y, z, height …], mass: [radius of the crown,
//        0 … 1 its own chance …], art: [number in BAEUME …] }  from near to far      reihen: [{ art: 'laub' | 'nadel' | 'hecke', P: [[x, y] …] }], one point: a single tree
//        Within the near ground (120 m) only woods and thickets: every other tree there is the packet's matter. frei: may one stand there?
//   FERNEDINGE.schatten(bilder, the trees)     the ground under each of them a little darker
//   FERNEDINGE.krone({ bilder, weit }) → (x, y, how wide the net is there) → m above the ground: the closed roof of a wood, none near by (DACH), lower than its trees as far as they
//        stand (weit), beyond as high as they are; the houses and trees of a village out there, together
//   *FERNEDINGE.haeuser({ nah, hoehe, land, ohne(x, y), weit }) → { netze: [{ pos, nor, col, fen, ix } …] by direction, zahl }     x east, y north, z up
//        fen: [window columns along the wall, storeys up the wall, how many storeys have windows (0: roof, shed), 0 … 1 the house's own chance]
// (functions with a star are generators, as in ferne_rein.js)
import { BAUDACH } from '../bau/bau_dach.js';
import { BAULOOK } from '../bau/bau_look.js';
import { PASSEND } from '../daten/passend.js';
import { FERNEREIN } from './ferne_rein.js';
export const FERNEDINGE = (() => {
  const { K, WALD, wuerfel, rausch, zu } = FERNEREIN,
    { floor, min, max, hypot, abs, PI, round } = Math,
    HOLZ = new Set([K.laubwald, K.nadelwald, K.mischwald]),
    NAH = 120, // half the near ground
    DACH = [230, 400], // so far away (m) the roof of a wood begins and is whole; nearer its trees stand close
    RAND = 1.7; // so much further than anything else the trees at the edges of woods stand
  const klasse = (bilder, x, y) => {
    const r = max(abs(x), abs(y));
    for (const B of bilder) {
      if (r >= B.halb - 2) continue;
      return B.k[floor((y + B.halb) / B.m) * B.n + floor((x + B.halb) / B.m)];
    }
    return -1;
  };
  const RUND = Array.from({ length: 8 }, (_, i) => [Math.cos((i * PI) / 4), Math.sin((i * PI) / 4)]);

  // ---------------- trees ----------------
  const BAEUME = ['eiche', 'esche', 'eiche2', 'erle', 'fichte', 'kiefer'],
    // the share of pines among the conifers (geschätzt after the forest inventories: sand in the north east, spruce in the hills)
    KIEFER = {
      BB: 0.92,
      BE: 0.92,
      MV: 0.75,
      ST: 0.75,
      NI: 0.6,
      SH: 0.3,
      HB: 0.6,
      HH: 0.5,
      SN: 0.45,
      BY: 0.3,
      RP: 0.35,
      HE: 0.35,
      SL: 0.3,
      IT: 1.4, // (no spruce at all)
    },
    HART = new Set([K.dach, K.strasse, K.weg, K.wasser, K.platz, K.industrie]);
  function* baeume({ bilder, reihen = [], hoehe, frei = () => true, land = '', weit = 640, max: grenze = 14000 }) {
    const L = [], // [x, y, height, radius, kind, chance, distance]
      kiefer = KIEFER[land] ?? 0.25,
      laub = (x, y, z) => floor((0.55 * rausch(x / 38, y / 38) + 0.45 * z) * 3.999),
      nadel = (x, y, z) => (0.6 * rausch(x / 90 + 3, y / 90) + 0.4 * z < 0.2 + 0.6 * kiefer ? 5 : 4),
      dazu = (x, y, h, r, art, z) => L.push([x, y, h, r, art, z, hypot(x, y)]);
    let schritte = 0;
    // one place in each square of g metres
    function* plaetze(g, nr, ende, tu) {
      const N = Math.ceil(ende / g);
      for (let j = -N; j < N; j++) {
        if (++schritte % 4 === 0) yield;
        for (let i = -N; i < N; i++) {
          const x = (i + 0.12 + 0.76 * wuerfel(i, j, nr)) * g,
            y = (j + 0.12 + 0.76 * wuerfel(j, i, nr + 1)) * g;
          if (x * x + y * y < ende * ende) tu(x, y, wuerfel(i, j, nr + 2), wuerfel(i, j, nr + 3));
        }
      }
    }
    const nah = (x, y) => max(abs(x), abs(y)) < NAH,
      // is there anything within d metres that `was` names?
      um = (x, y, d, was) => RUND.some(([a, b]) => was(klasse(bilder, x + a * d, y + b * d))),
      keinWald = c => !WALD.has(c),
      hart = c => HART.has(c);
    // a tree of the wood; mal: how high it is beside the others
    const waldbaum = (c, x, y, z, los, mal) => {
      const con = c === K.nadelwald || (c === K.mischwald && 0.6 * rausch(x / 45 + 20, y / 45) + 0.4 * z > 0.5),
        h = (con ? 23 : 20.5) * (0.78 + 0.26 * rausch(x / 60 + 8, y / 60) + 0.2 * (z - 0.4)) * mal;
      dazu(
        x,
        y,
        h,
        con ? h * (0.13 + 0.03 * los) : h * (0.2 + 0.07 * z),
        con ? nadel(x, y, z) : laub(x, y, z),
        wuerfel(floor(x * 9), floor(y * 9), 61)
      );
    };
    yield* plaetze(7, 51, RAND * weit, (x, y, z, los) => {
      const c = klasse(bilder, x, y),
        r = hypot(x, y),
        duenn = 1 - 0.7 * zu(0.7 * weit, weit, r);
      if (HOLZ.has(c)) {
        const rand = um(x, y, 9, keinWald);
        if (!rand && (los > 0.66 * duenn || r > weit)) return;
        if (rand && los > 0.94 * (0.4 + 0.6 * duenn)) return;
        if (um(x, y, 2.4, hart) || um(x, y, 1.2, hart) || !frei(x, y)) return;
        waldbaum(c, x, y, z, los, rand ? 0.9 : 1);
        return;
      }
      if (nah(x, y) || r > weit) return;
      let dichte = 0,
        h = 0,
        q = 0.3;
      if (c === K.garten || c === K.siedlung) {
        dichte = 0.2;
        h = z < 0.82 ? 3.2 + 5 * z : 9 + 26 * (z - 0.82);
      } else if (c === K.gruen) {
        dichte = 0.3 * zu(0.42, 0.7, rausch(x / 42 + 5, y / 42)) + 0.02;
        h = 8 + 11 * z;
        q = 0.26;
      } else if (c === K.obst) {
        dichte = 0.5;
        h = 3.8 + 2.6 * z;
        q = 0.42;
      }
      if (los > dichte * duenn) return;
      const k = h * q;
      if (um(x, y, min(2.4, k + 0.4), hart) || um(x, y, 1.2, hart) || !frei(x, y)) return;
      const eigen = wuerfel(floor(x * 9), floor(y * 9), 62),
        con = c !== K.obst && eigen < 0.16;
      dazu(x, y, h, con ? k * 0.6 : k, con ? 4 : laub(x, y, eigen), wuerfel(floor(x * 9), floor(y * 9), 61));
    });
    // near by a wood is closed: younger trees where there is still room between the crowns (no roof lies under them there: krone)
    const G = 12,
      fach = new Map(),
      ins = b => {
        const k = floor(b[0] / G) * 4096 + floor(b[1] / G);
        fach.has(k) ? fach.get(k).push(b) : fach.set(k, [b]);
      },
      eng = (x, y, r) => {
        const [u, v] = [floor(x / G), floor(y / G)];
        for (let a = u - 1; a <= u + 1; a++)
          for (let b = v - 1; b <= v + 1; b++)
            for (const q of fach.get(a * 4096 + b) || []) if (hypot(q[0] - x, q[1] - y) < 0.78 * q[3] + r) return true;
        return false;
      };
    for (const b of L) if (b[6] < DACH[1] + G && b[2] > 9) ins(b);
    for (const nr of [55, 57])
      yield* plaetze(4.2, nr, DACH[1], (x, y, z, los) => {
        const c = klasse(bilder, x, y);
        if (!HOLZ.has(c) || los < zu(...DACH, hypot(x, y)) || eng(x, y, 1.1)) return;
        if (um(x, y, 2.4, hart) || um(x, y, 1.2, hart) || !frei(x, y)) return;
        waldbaum(c, x, y, z, los, 0.72 + 0.2 * los);
        ins(L.at(-1));
      });
    // bushes: the edge of a wood down to the ground, thickets
    yield* plaetze(3.8, 71, weit, (x, y, z, los) => {
      const c = klasse(bilder, x, y),
        dick = c === K.gehoelz;
      if (!dick && !(HOLZ.has(c) && um(x, y, 5, keinWald))) return;
      if (los > (dick ? 0.66 : 1) * (1 - 0.6 * zu(0.7 * weit, weit, hypot(x, y)))) return;
      if (um(x, y, 2, hart) || um(x, y, 1, hart) || !frei(x, y)) return;
      const h = dick ? 2.6 + 6.5 * z * rausch(x / 14, y / 14 + 30) + 1.5 * z : 2.4 + 3 * z;
      dazu(x, y, h, max(1.5, h * 0.42), laub(x, y, z), wuerfel(floor(x * 9), floor(y * 9), 61));
    });
    // what the map draws as rows and single trees
    for (const { art, P } of reihen) {
      const hecke = art === 'hecke',
        g = hecke ? 2 : 8.4,
        setz = (x, y, i) => {
          if (nah(x, y) || hypot(x, y) > weit || !frei(x, y)) return;
          const a = wuerfel(floor(x * 5), floor(y * 5), 81),
            b = wuerfel(floor(x * 5), floor(y * 5), 82),
            h = hecke ? 2 + 1.6 * a : 8.5 + 7 * (0.5 * rausch(x / 60, y / 60) + 0.5 * a);
          dazu(
            x + (i ? 0.9 * (a - 0.5) : 0),
            y + (i ? 0.9 * (b - 0.5) : 0),
            h,
            hecke ? 1.4 + 0.4 * b : art === 'nadel' ? 0.17 * h : 0.28 * h,
            art === 'nadel' ? nadel(x, y, a) : laub(x, y, 0.3),
            b
          );
        };
      if (P.length === 1) setz(P[0][0], P[0][1], 0);
      let s = g / 2; // metres to the next tree
      for (let i = 1; i < P.length; i++) {
        const [a, b] = [P[i - 1], P[i]],
          l = hypot(b[0] - a[0], b[1] - a[1]);
        for (; s <= l; s += g) setz(a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l, 1);
        s -= l;
      }
    }
    yield;
    L.sort((a, b) => a[6] - b[6]);
    let M = L;
    if (L.length > grenze) {
      // too many: the nearest stay, of the others an even share
      const n = min(grenze, L.findIndex(b => b[6] > 300) >>> 0),
        q = (grenze - n) / max(1, L.length - n);
      M = L.filter((b, i) => i < n || wuerfel(i, 5, 91) < q * 0.98).slice(0, grenze);
    }
    yield;
    const n = M.length,
      lage = new Float32Array(4 * n),
      mass = new Float32Array(2 * n),
      art = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      if (i % 600 === 599) yield;
      const [x, y, h, r, k, z] = M[i];
      lage.set([x, y, hoehe(x, y), h], 4 * i);
      mass.set([r, z], 2 * i);
      art[i] = k;
    }
    return { n, lage, mass, art };
  }

  // the ground in the shade of each tree, in the pictures of the land
  function schatten(bilder, { n, lage, mass }) {
    for (const { n: N, halb, m, t } of bilder)
      for (let i = 0; i < n; i++) {
        const u = (lage[4 * i] + halb) / m - 0.5,
          v = (lage[4 * i + 1] + halb) / m - 0.5,
          r = mass[2 * i] / m + 0.6;
        if (u < r || v < r || u > N - 1 - r || v > N - 1 - r) continue;
        for (let b = Math.ceil(v - r); b <= v + r; b++)
          for (let a = Math.ceil(u - r); a <= u + r; a++) {
            const d = hypot(a - u, b - v) / r;
            if (d < 1) t[b * N + a] *= 1 - 0.36 * (1 - d * d) * min(1, (mass[2 * i] / m) ** 2);
          }
      }
  }

  // ---------------- the roof of the woods, the skyline of the villages ----------------
  const HOCH = { [K.laubwald]: 21, [K.nadelwald]: 24, [K.mischwald]: 22, [K.gehoelz]: 8 },
    DORF = { [K.garten]: 6, [K.siedlung]: 7, [K.industrie]: 9, [K.gruen]: 3 };
  function krone({ bilder, weit = 640 }) {
    return (x, y, breit) => {
      const r = hypot(x, y),
        da = zu(...DACH, r);
      if (!da) return 0;
      const f = zu(0.8 * weit, 1.1 * weit, r), // 0: single trees stand in front of it and over it
        voll = zu((RAND - 0.3) * weit, (RAND + 0.05) * weit, r), // 1: none at its edge either
        d = f < 1 ? 7 * (1 - f) + f * min(0.3 * breit, 6) : min(0.3 * breit, 60);
      let s = 0,
        n = 0,
        dorf = 0;
      for (let i = -1; i < 8; i += f < 0.5 ? 1 : 2) {
        const [a, b] = i < 0 ? [0, 0] : RUND[i],
          c = klasse(bilder, x + a * d, y + b * d),
          h = HOCH[c] && (HOLZ.has(c) || f > 0.5) ? HOCH[c] : 0;
        if (h) ((s += h), n++);
        else if (f < 0.5) return 0;
        else dorf += DORF[c] || 0;
      }
      // (waves no shorter than the net can show)
      const w = max(26, 14 * breit);
      if (n >= 3) return da * (s / n) * (0.62 + 0.24 * voll + 0.28 * rausch(x / w, y / w));
      // houses and their trees, where they no longer stand there one by one
      return dorf ? (dorf / 5) * zu(820, 1000, r) * (0.45 + 1.0 * rausch(x / 13 + 50, y / 13)) : 0;
    };
  }

  // ---------------- houses ----------------
  const FUNKTION = [
      [/garage|carport/i, 'garage'],
      [/kirche|\bdom\b|münster|basilika/i, 'kirche'],
      [/kapelle/i, 'kapelle'],
      [/gewächshaus|treibhaus/i, 'gewaechshaus'],
      [/scheune|stall|land- und forst|landwirtschaft/i, 'scheune'],
      [/gewerbe|industrie|wirtschaft|fabrik|lager|werkstatt|halle\b|handel|tankstelle|versorgung/i, 'gewerbe'],
      [
        /schule|museum|verwaltung|rathaus|kranken|bildung|kinder|sozial|kultur|hochschul|theater|bahnhof/i,
        'oeffentlich',
      ],
    ],
    STOCK = 2.75;
  const inhalt = P =>
    P.reduce((s, a, i) => s + a[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * a[1], 0) / 2;
  // counter-clockwise, without points twice or in a straight line
  function rein(P) {
    let Q = P.filter((a, i) => hypot(a[0] - P[(i + 1) % P.length][0], a[1] - P[(i + 1) % P.length][1]) > 0.15);
    Q = Q.filter((b, i) => {
      const a = Q[(i + Q.length - 1) % Q.length],
        c = Q[(i + 1) % Q.length];
      return (
        abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / (hypot(c[0] - a[0], c[1] - a[1]) || 1) >
        0.12
      );
    });
    return inhalt(Q) < 0 ? Q.reverse() : Q;
  }
  function korb() {
    const N = { pos: [], nor: [], col: [], fen: [], ix: [] };
    // a flat piece, counter-clockwise seen from outside; F: [column, storey] of each corner
    N.flaeche = (P, n, farbe, F, stock, los) => {
      const o = N.pos.length / 3;
      P.forEach((p, i) => {
        N.pos.push(p[0], p[1], p[2]);
        N.nor.push(n[0], n[1], n[2]);
        N.col.push(farbe[0], farbe[1], farbe[2]);
        N.fen.push(F ? F[i][0] : 0, F ? F[i][1] : 0, stock, los);
        if (i > 1) N.ix.push(o, o + i - 1, o + i);
      });
    };
    return N;
  }
  // a tower on four walls with a spire
  function turm(N, x, y, z, w, hoch, spitz, wand, dach, az) {
    const [c, s] = [Math.cos(az), Math.sin(az)],
      E = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + ((a * c - b * s) * w) / 2, y + ((a * s + b * c) * w) / 2]); // prettier-ignore
    E.forEach((a, i) => {
      const b = E[(i + 1) % 4],
        n = [(b[1] - a[1]) / w, (a[0] - b[0]) / w],
        l = hypot(spitz, w / 2);
      N.flaeche([[...a, z - 1.5], [...b, z - 1.5], [...b, z + hoch], [...a, z + hoch]], [...n, 0], wand, null, 0, 0); // prettier-ignore
      N.flaeche(
        [
          [...a, z + hoch],
          [...b, z + hoch],
          [x, y, z + hoch + spitz],
        ],
        [(n[0] * spitz) / l, (n[1] * spitz) / l, w / 2 / l],
        dach,
        null,
        0,
        0
      );
    });
  }
  function haus(N, P, { hoch, was, hoehe, land }) {
    const a = inhalt(P);
    if (P.length < 3 || a < 9) return false;
    const funktion = (FUNKTION.find(([r]) => r.test(was || '')) || [])[1],
      kirche = funktion === 'kirche' || funktion === 'kapelle',
      h = PASSEND.haus({
        grundriss: P,
        hoehe: kirche ? 0 : hoch || 0,
        ...(funktion && !kirche && { funktion }),
        ...(kirche && { dach: 'sattel' }),
      });
    if (kirche) {
      h.traufe = funktion === 'kirche' ? min(11, 5 + a / 60) : 3.6;
      h.first = h.traufe + min(10, 3 + a / 45);
      h.funktion = 'kirche';
    }
    const L = BAULOOK.von(h, { land, fern: true }),
      D = BAUDACH.neu(h, { ueberstand: a > 30 ? [0.45, 0.3] : [0.15, 0.1] }),
      [mx, my] = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]),
      z0 = hoehe(mx, my),
      los = (L.saat % 1009) / 1009,
      stock =
        kirche || /garage|schuppen|scheune|gewaechs|technik|dach/.test(L.art)
          ? 0
          : max(1, floor((h.traufe + 0.5) / STOCK));
    for (const f of D.mit) {
      const [p, q] = f.e,
        l = hypot(p, q, 1);
      N.flaeche(
        f.P.map(v => [v[0], v[1], z0 + v[2]]),
        [-p / l, -q / l, 1 / l],
        L.dach.farbe,
        null,
        0,
        los
      );
    }
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length],
        l = hypot(q[0] - p[0], q[1] - p[1]),
        u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l],
        unten = min(hoehe(...p), hoehe(...q), z0) - 0.6,
        s = l > 2.4 ? stock : 0,
        n = max(1, round((l - 0.6) / 2.9)),
        O = D.oben(i);
      for (let k = 0; k + 1 < O.length; k++) {
        const [t0, a0] = O[k],
          [t1, a1] = O[k + 1];
        if (t1 - t0 < 0.01) continue;
        const E = [[t0, unten], [t1, unten], [t1, z0 + a1], [t0, z0 + a0]]; // prettier-ignore
        N.flaeche(
          E.map(([t, z]) => [p[0] + u[0] * t, p[1] + u[1] * t, z]),
          [u[1], -u[0], 0],
          L.wand.farbe,
          E.map(([t, z]) => [(t / l) * n, (z - z0 - 0.3) / STOCK]),
          s,
          los
        );
      }
    });
    if (kirche && a > 40) {
      // the tower at the western end of the ridge
      const az = PI / 2 - (h.az * PI) / 180,
        r = [Math.cos(az), Math.sin(az)],
        S = P.map(p => (p[0] - mx) * r[0] + (p[1] - my) * r[1]),
        w = funktion === 'kirche' ? min(8, max(4.6, 0.42 * Math.sqrt(a))) : 2.2,
        t = r[0] > 0 ? Math.min(...S) + w * 0.3 : Math.max(...S) - w * 0.3,
        gross = funktion === 'kirche' ? min(1.3, 0.75 + a / 900) : 0.42;
      turm(N, mx + r[0] * t, my + r[1] * t, z0, w, 21 * gross, (9 + 9 * los) * gross, L.wand.farbe, L.dach.farbe, az);
    }
    return true;
  }
  function* haeuser({ nah, hoehe, land = '', ohne = () => false, weit = 900, teile = 8 }) {
    const { mass, art, ringe, laenge, xy, hoch, was, namen } = nah,
      T = Array.from({ length: teile }, korb);
    let zahl = 0;
    for (let i = 0, r = 0, o = 0; i < art.length; i++) {
      const n = laenge[r],
        a = o;
      for (let k = 0; k < ringe[i]; k++, r++) o += 2 * laenge[r];
      if (art[i] !== K.dach) continue;
      const P = rein(Array.from({ length: n }, (_, q) => [xy[a + 2 * q] * mass, xy[a + 2 * q + 1] * mass]));
      if (P.length < 3) continue;
      const x = P.reduce((s, p) => s + p[0], 0) / P.length,
        y = P.reduce((s, p) => s + p[1], 0) / P.length;
      if (hypot(x, y) > weit || ohne(x, y)) continue;
      if (
        haus(T[floor(((Math.atan2(y, x) + PI) / (2 * PI)) * teile) % teile], P, {
          hoch: hoch ? hoch[i] : 0,
          was: namen ? namen[was[i]] : '',
          hoehe,
          land,
        })
      )
        zahl++;
      if (zahl % 12 === 11) yield;
    }
    return {
      zahl,
      netze: T.filter(N => N.ix.length).map(N => ({
        pos: Float32Array.from(N.pos),
        nor: Float32Array.from(N.nor),
        col: Float32Array.from(N.col),
        fen: Float32Array.from(N.fen),
        ix: N.pos.length > 196605 ? Uint32Array.from(N.ix) : Uint16Array.from(N.ix),
      })),
    };
  }
  return { BAEUME, baeume, schatten, krone, haeuser };
})();
