// ===================== planer: the land from the near ground to the horizon – its heights, its net, what covers it, its colours (FERNEREIN, pure) =====================
// The near ground of a garden is a square of 240 m (welt/gelaende.js). From its very edge this net goes on to 15 km, finer near the garden, coarser far out. Pictures of
// the land lie on it, three squares one inside the other, painted on this computer out of maps (ferne_daten.js) or out of an invented landscape (ferne_muster.js), and anew
// for another day of the year. Site metres: x east, y north, z up. docs/planer/ferne.md
//   FERNEREIN.lese(F)                          (x, y) → m, round between its points, NaN outside        F = { x0, y0, schritt, nx, ny, z: whole dm, first row south }
//   FERNEREIN.versatz(nah, fern, ringe)        m to add to the far heights so that they meet the near ones: the middle one of the differences around the garden
//   FERNEREIN.hoehen({ nah, felder, weit })    (x, y) → m: the near heights, from 150 m on more and more those of the fields, finest first; none: level land
//   FERNEREIN.netz({ hoehe, hub, halb, aussen, spalten, faktor, teile }) → [{ pos, nor, hub, ix } …]      hub(x, y, width there): m above the ground (woods)
//   *FERNEREIN.netzen(the same)                 … bit by bit      wasser(x, y): is there water at the near ground's edge?
//   FERNEREIN.kruemmung(r)                     m the land has sunk below the level at r metres: the earth is round (light bends a little, too)
//   FERNEREIN.K, .bild(n, halb)                the classes of the land, an empty picture { n, halb, m (metres a point), k: class, v: kind, t: tone, s: share of a way }
//   FERNEREIN.flaeche(B, rings, class, kind)   .linie(B, points, width, class)
//   FERNEREIN.flur(x, y)                       which field a place belongs to (a number): straight strips side by side, turned from one stretch of land to the next
//   FERNEREIN.stelle({ neigung, gross })       for the fields from here on: the slope they follow, (x, y) → [dz/dx, dz/dy], and how large they are (1: some 3 ha)
//   *FERNEREIN.streue(B, { wiesen, kiste })  fields, crowns and gardens within the classes      *FERNEREIN.male(B, doy) → RGBA (sRGB; a: 0 water … 118 open land … 255 wood)
//   FERNEREIN.raine(B, part)                   narrow open land between roads is a green verge          FERNEREIN.wildnis(h, slope, 0 … 1, dry summers) → class, where no map says it
//   FERNEREIN.fuer(packet)                     whose land it is from here on: its summers may be dry, then the grass has another year (klima/sueden.js)
//   FERNEREIN.farbe(class, kind, doy)          [r, g, b] 0 … 255          FERNEREIN.FRUECHTE  the crops (kinds of class acker) out of bewuchs/bw_arten.js, with their shares
// (functions with a star are generators: they pause every few milliseconds of work, so that the garden stays alive meanwhile)
import { BWARTEN } from '../../bewuchs/bw_arten.js';
import { BWPHAENO } from '../../bewuchs/bw_phaeno.js';
import { LAUBREIN } from '../../garden/laub_jahr_rein.js';
import { SUEDEN } from '../klima/sueden.js';
export const FERNEREIN = (() => {
  const { floor, min, max, hypot, PI, round, abs } = Math,
    glatt = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)),
    zu = (a, b, v) => glatt((v - a) / (b - a)),
    // a number 0 … 1 out of whole ones, always the same
    wuerfel = (a, b = 0, c = 0) => {
      let h = (Math.imul(a, 0x27d4eb2d) ^ Math.imul(b, 0x165667b1) ^ Math.imul(c, 0x9e3779b1)) | 0;
      h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
      h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
  // soft noise out of a table that repeats after 256 steps
  const RN = Float32Array.from({ length: 65536 }, (_, i) => wuerfel(i & 255, i >> 8, 7));
  function rausch(x, y) {
    const i = floor(x),
      j = floor(y),
      u = x - i,
      v = y - j,
      a = u * u * (3 - 2 * u),
      b = v * v * (3 - 2 * v),
      r = (j & 255) << 8,
      s = ((j + 1) & 255) << 8,
      k = i & 255,
      l = (i + 1) & 255,
      o = RN[r + k] + (RN[r + l] - RN[r + k]) * a,
      p = RN[s + k] + (RN[s + l] - RN[s + k]) * a;
    return o + (p - o) * b;
  }

  // ---------------- heights ----------------
  const cr = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  function lese({ x0, y0, schritt, nx, ny, z }) {
    return (x, y) => {
      const u = (x - x0) / schritt,
        v = (y - y0) / schritt;
      if (!(u >= 0 && v >= 0 && u <= nx - 1 && v <= ny - 1)) return NaN;
      const i = min(nx - 2, floor(u)),
        j = min(ny - 2, floor(v)),
        a = max(0, i - 1),
        d = min(nx - 1, i + 2),
        t = u - i,
        R = q => {
          const r = q * nx;
          return cr(z[r + a], z[r + i], z[r + i + 1], z[r + d], t);
        };
      return cr(R(max(0, j - 1)), R(j), R(j + 1), R(min(ny - 1, j + 2)), v - j) / 10;
    };
  }
  function versatz(nah, fern, ringe = [130, 160, 200, 250, 300]) {
    const L = [];
    for (const r of ringe)
      for (let k = 0; k < 48; k++) {
        const a = (k * PI) / 24,
          x = r * Math.cos(a),
          y = r * Math.sin(a),
          d = nah(x, y) - fern(x, y);
        if (Number.isFinite(d)) L.push(d);
      }
    L.sort((a, b) => a - b);
    return L.length ? L[L.length >> 1] : 0;
  }
  function hoehen({ nah, felder = [], weit = 290 }) {
    // the packet's heights, beyond what it knows those of its edge
    const P = (x, y) => {
      const q = weit / max(abs(x), abs(y));
      return q < 1 ? nah(x * q, y * q) : nah(x, y);
    };
    let n = 0,
      mitte = 0;
    for (let k = 0; k < 64; k++) {
      const h = P(200 * Math.cos((k * PI) / 32), 200 * Math.sin((k * PI) / 32));
      if (Number.isFinite(h)) (n++, (mitte += h));
    }
    mitte /= n || 1;
    const L = [];
    felder.forEach((f, i) => {
      const h = lese(f),
        halb = min(-f.x0, -f.y0, f.x0 + (f.nx - 1) * f.schritt, f.y0 + (f.ny - 1) * f.schritt),
        davor = L[i - 1],
        d = i
          ? versatz(
              (x, y) => davor.h(x, y) + davor.d,
              h,
              [0.8, 0.86, 0.92].map(q => q * davor.halb)
            )
          : versatz(P, h);
      L.push({ h, d, halb });
    });
    // out of the fields alone
    const fern = (x, y, r) => {
      for (let i = 0; i < L.length; i++) {
        const { h, d, halb } = L[i],
          w = i + 1 < L.length ? zu(0.75 * halb, 0.96 * halb, r) : 0;
        if (r > halb) {
          if (i + 1 < L.length) continue;
          const q = (0.9999 * halb) / r; // (the last field ends: its edge goes on)
          return h(x * q, y * q) + d;
        }
        const a = w < 1 ? h(x, y) + d : 0;
        return w > 0 ? a * (1 - w) + (L[i + 1].h(x, y) + L[i + 1].d) * w : a;
      }
      return NaN;
    };
    return (x, y) => {
      const r = max(abs(x), abs(y));
      if (r <= 120.001) return nah(x, y);
      if (!L.length) {
        const w = zu(200, 1200, r),
          h = P(x, y);
        return (Number.isFinite(h) ? h : mitte) * (1 - w) + mitte * w;
      }
      const w = zu(150, 320, r);
      if (w >= 1) return fern(x, y, r);
      const p = P(x, y),
        f = fern(x, y, r);
      return !Number.isFinite(p) ? f : !Number.isFinite(f) ? p : p * (1 - w) + f * w;
    };
  }
  const kruemmung = r => (max(0, r - 170) ** 2 / (2 * 6371000)) * 0.87;

  // ---------------- the net ----------------
  // Columns start at the points of the near ground's edge, once round it from the south west corner, and end evenly round a circle; rows lie a few hundredths further out each.
  function* netzen({
    hoehe,
    hub,
    wasser = null,
    halb = 120,
    aussen = 15000,
    spalten = 640,
    faktor = 1.045,
    teile = 8,
  }) {
    const M = spalten,
      RC = halb * 1.1284, // (the circle as large as the square)
      ende = aussen / RC,
      reihen = max(3, Math.ceil(Math.log(ende) / Math.log(faktor))),
      R = reihen + 2, // a skirt under the near ground, its edge, the rows
      n = R * M,
      X = new Float64Array(n),
      Y = new Float64Array(n),
      Z = new Float64Array(n),
      U = new Float32Array(n);
    for (let k = 0; k < M; k++) {
      if (k % 8 === 7) yield;
      const t = (4 * k) / M,
        s = floor(t),
        f = (t - s) * 2 - 1,
        [ex, ey] = [[f, -1], [1, f], [-f, 1], [-1, -f]][s], // prettier-ignore
        e = hypot(ex, ey) * halb,
        gleich = -0.75 * PI + (2 * PI * k) / M; // the even angle
      let a = Math.atan2(ey, ex);
      while (a < gleich - PI) a += 2 * PI;
      while (a > gleich + PI) a -= 2 * PI;
      for (let r = 0; r < R; r++) {
        const i = r * M + k;
        if (r < 2) {
          // (where a lake goes on beyond the edge, the bed of the near one rises to it over the last metres: the net lies over that, as water)
          const see = wasser && wasser(ex * (halb - 3), ey * (halb - 3)),
            q = r ? halb : halb - (see ? 5.5 : 1.5),
            h = hoehe(ex * (r ? halb : q), ey * (r ? halb : q));
          X[i] = ex * q;
          Y[i] = ey * q;
          Z[i] = see ? (r ? h : hoehe(ex * halb, ey * halb)) + 0.03 : h - (r ? 0 : 0.5);
          continue;
        }
        const q = ende ** ((r - 1) / reihen),
          s = zu(1, 6, q),
          w = a * (1 - s) + gleich * s,
          d = q * (e * (1 - s) + RC * s);
        X[i] = d * Math.cos(w);
        Y[i] = d * Math.sin(w);
        Z[i] = hoehe(X[i], Y[i]);
        U[i] = hub(X[i], Y[i], (d * 2 * PI) / M);
      }
    }
    // the slope from the neighbours around, at the edge from the near ground itself
    const NX = new Float32Array(n),
      NY = new Float32Array(n),
      NZ = new Float32Array(n);
    for (let r = 0; r < R; r++) {
      yield;
      for (let k = 0; k < M; k++) {
        const i = r * M + k;
        let gx, gy;
        if (r < 2 && wasser && wasser(X[i] * 0.97, Y[i] * 0.97)) gx = gy = 0;
        else if (r < 2) {
          const [x, y] = [X[i], Y[i]],
            o = 1.5;
          gx = (hoehe(x + o, y) - hoehe(x - o, y)) / (2 * o);
          gy = (hoehe(x, y + o) - hoehe(x, y - o)) / (2 * o);
        } else {
          const a = r * M + ((k + M - 1) % M),
            b = r * M + ((k + 1) % M),
            c = i - M,
            d = r + 1 < R ? i + M : i,
            ax = X[b] - X[a],
            ay = Y[b] - Y[a],
            az = Z[b] - Z[a],
            bx = X[d] - X[c],
            by = Y[d] - Y[c],
            bz = Z[d] - Z[c],
            D = ax * by - ay * bx;
          gx = (az * by - bz * ay) / D;
          gy = (bz * ax - az * bx) / D;
        }
        const l = hypot(gx, gy, 1);
        NX[i] = -gx / l;
        NY[i] = -gy / l;
        NZ[i] = 1 / l;
      }
    }
    const aus = [];
    for (let s = 0; s < teile; s++) {
      const k0 = round((s * M) / teile),
        b = round(((s + 1) * M) / teile) - k0 + 1,
        pos = new Float32Array(R * b * 3),
        nor = new Float32Array(R * b * 3),
        hb = new Float32Array(R * b),
        ix = new (R * b > 65535 ? Uint32Array : Uint16Array)((R - 1) * (b - 1) * 6);
      for (let r = 0, o = 0; r < R; r++)
        for (let k = 0; k < b; k++, o++) {
          const i = r * M + ((k0 + k) % M);
          pos[o * 3] = X[i];
          pos[o * 3 + 1] = Y[i];
          pos[o * 3 + 2] = Z[i] + U[i] - kruemmung(hypot(X[i], Y[i]));
          nor[o * 3] = NX[i];
          nor[o * 3 + 1] = NY[i];
          nor[o * 3 + 2] = NZ[i];
          hb[o] = U[i];
        }
      for (let r = 0, o = 0; r < R - 1; r++)
        for (let k = 0; k < b - 1; k++, o += 6) {
          const a = r * b + k,
            c = a + b;
          ix.set([a, c, c + 1, a, c + 1, a + 1], o);
        }
      aus.push({ pos, nor, hub: hb, ix });
      yield;
    }
    return aus;
  }
  const netz = o => {
    const g = netzen(o);
    for (let r = g.next(); ; r = g.next()) if (r.done) return r.value;
  };

  // ---------------- what covers the land ----------------
  const NAMEN =
      'acker wiese laubwald nadelwald mischwald gehoelz garten siedlung industrie wasser strasse weg obst wein moor fels sand dach gruen platz eis'.split(
        ' '
      ),
    K = Object.fromEntries(NAMEN.map((n, i) => [n, i])),
    WALD = new Set([K.laubwald, K.nadelwald, K.mischwald, K.gehoelz]),
    WEGE = new Set([K.strasse, K.weg, K.platz]);
  function bild(n, halb) {
    const N = n * n;
    return {
      n,
      halb,
      m: (2 * halb) / n,
      k: new Uint8Array(N),
      v: new Uint8Array(N),
      t: new Uint8Array(N).fill(128),
      s: new Uint8Array(N),
    };
  }
  // the points whose middle lies inside an odd number of the rings
  function flaeche(B, ringe, id, v = 0) {
    const { n, halb, m, k } = B,
      Q = new Map(); // row → where the rings cross it
    for (const R of ringe)
      for (let i = 0, j = R.length - 1; i < R.length; j = i++) {
        let [ax, ay] = R[j],
          [bx, by] = R[i];
        if (ay === by) continue;
        if (ay > by) [ax, ay, bx, by] = [bx, by, ax, ay];
        const g = (bx - ax) / (by - ay),
          r1 = min(n - 1, Math.ceil((by + halb) / m - 0.5) - 1);
        for (let r = max(0, Math.ceil((ay + halb) / m - 0.5)); r <= r1; r++) {
          const x = ax + g * ((r + 0.5) * m - halb - ay),
            q = Q.get(r);
          q ? q.push(x) : Q.set(r, [x]);
        }
      }
    for (const [r, L] of Q) {
      L.sort((a, b) => a - b);
      for (let i = 0; i + 1 < L.length; i += 2) {
        const a = max(0, Math.ceil((L[i] + halb) / m - 0.5)),
          b = min(n, Math.ceil((L[i + 1] + halb) / m - 0.5));
        if (b <= a) continue;
        k.fill(id, r * n + a, r * n + b);
        B.v.fill(v, r * n + a, r * n + b);
      }
    }
  }
  function linie(B, P, breite, id) {
    const { n, halb, m, s } = B;
    for (let i = 1; i < P.length; i++) {
      const [ax, ay] = P[i - 1],
        [bx, by] = P[i],
        l = hypot(bx - ax, by - ay);
      if (!l || max(ax, bx) < -halb - breite || min(ax, bx) > halb + breite || max(ay, by) < -halb - breite || min(ay, by) > halb + breite) continue; // prettier-ignore
      const ux = (bx - ax) / l,
        uy = (by - ay) / l;
      if (breite >= 1.5 * m) {
        // a rectangle, and a round end where the next piece begins
        const w = breite / 2,
          nx = -uy * w,
          ny = ux * w;
        flaeche(B, [[[ax + nx, ay + ny], [ax - nx, ay - ny], [bx - nx, by - ny], [bx + nx, by + ny]]], id); // prettier-ignore
        if (i + 1 < P.length && w > m) flaeche(B, [Array.from({ length: 10 }, (_, q) => [bx + w * Math.cos((q * PI) / 5), by + w * Math.sin((q * PI) / 5)])], id); // prettier-ignore
        continue;
      }
      // one point wide, as strong as its share of that point
      const g = min(255, round((255 * breite) / m)),
        z = Math.ceil(max(abs(bx - ax), abs(by - ay)) / m);
      for (let q = 0; q <= z; q++) {
        const x = floor((ax + ((bx - ax) * q) / z + halb) / m),
          y = floor((ay + ((by - ay) * q) / z + halb) / m);
        if (x < 0 || y < 0 || x >= n || y >= n) continue;
        if (!WEGE.has(id))
          breite > 0.55 * m && (B.k[y * n + x] = id); // (a brook, a strip of bushes: there or not)
        else if (s[y * n + x] < g) s[y * n + x] = g;
      }
    }
  }

  // ---------------- fields ----------------
  // Stretches of land some 600 m across (the cells of scattered points); in each the fields lie side by side as strips, along the slope where there is one.
  const FD0 = 580,
    FL = new Map();
  let FN = null, // the slope the strips follow: (x, y) → [dz/dx, dz/dy]
    FG = 1; // how large the fields are: 1 in the west, 2 where they were once thrown together
  function stelle({ neigung = null, gross = 1 } = {}) {
    FN = neigung;
    FG = gross;
    FL.clear();
  }
  function stueck(i, j) {
    const key = (i + 5000) * 10000 + j + 5000;
    let f = FL.get(key);
    if (f) return f;
    const FD = FD0 * FG,
      x = (i + 0.5 + 0.8 * (wuerfel(i, j, 1) - 0.5)) * FD,
      y = (j + 0.5 + 0.8 * (wuerfel(i, j, 2) - 0.5)) * FD,
      g = FN && FN(x, y);
    let a = wuerfel(i, j, 3) * PI;
    if (g && hypot(g[0], g[1]) > 0.025) a = Math.atan2(g[1], g[0]) + PI / 2 + 0.3 * (wuerfel(i, j, 4) - 0.5);
    f = {
      x,
      y,
      c: Math.cos(a),
      s: Math.sin(a),
      b: FG * (62 + 120 * wuerfel(i, j, 5) ** 1.6),
      l: FG * (210 + 330 * wuerfel(i, j, 6)),
      p: 6 * wuerfel(i, j, 7),
      i,
      j,
    };
    FL.set(key, f);
    return f;
  }
  // along: metres along the strip, for the marks of the tractors
  const FERG = { id: 0, quer: 0 };
  function flurAn(x, y) {
    const FD = FD0 * FG,
      gi = floor(x / FD),
      gj = floor(y / FD);
    let f = null,
      d = Infinity;
    for (let j = gj - 1; j <= gj + 1; j++)
      for (let i = gi - 1; i <= gi + 1; i++) {
        const s = stueck(i, j),
          q = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
        if (q < d) ((d = q), (f = s));
      }
    const u = (x - f.x) * f.c + (y - f.y) * f.s,
      v = (y - f.y) * f.c - (x - f.x) * f.s,
      q = v / f.b,
      j = floor(q + 0.36 * Math.sin(q * 2.3 + f.p)),
      i = floor(u / f.l + wuerfel(j, f.i, f.j));
    FERG.quer = v;
    FERG.id =
      (Math.imul(f.i, 73856093) ^ Math.imul(f.j, 19349663) ^ Math.imul(j, 83492791) ^ Math.imul(i, 29423)) >>> 0;
    return FERG;
  }
  const flur = (x, y) => flurAn(x, y).id;

  // ---------------- the crops, and how the land looks on a day ----------------
  const FRUECHTE = Object.entries(BWARTEN.feldfruechte).map(([id, F]) => ({
      id,
      F,
      anteil: F.anteil.thueringen || 0.005,
    })),
    SUMME = FRUECHTE.reduce((s, f) => s + f.anteil, 0),
    // 256 lots, each a crop
    LOS = (() => {
      const L = new Uint8Array(256);
      let i = 0,
        a = FRUECHTE[0].anteil / SUMME;
      for (let k = 0; k < 256; k++) {
        while ((k + 0.5) / 256 > a && i < FRUECHTE.length - 1) a += FRUECHTE[++i].anteil / SUMME;
        L[k] = i;
      }
      return L;
    })(),
    HALME = new Set(FRUECHTE.flatMap((f, i) => (/getreide|raps/.test(f.F.gruppe) ? [i] : [])));
  const lin = v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
    srgb = v => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055),
    hex = h => [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16))),
    mische = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t),
    hell = c => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  // the kinds of a class in summer; what the year does to them: gras | laub | nichts
  const ARTEN = {
      wiese: ['gras', '#6f8557 #788b5b #688051 #828f60 #73875a #7b8b5e #6b8353 #8b9668'],
      laubwald: ['laub', '#4c6334 #54693a #465d31 #5a7040 #4f6636 #61753f #435a30 #586b39'],
      nadelwald: ['nichts', '#35492e #3a4f32 #30442b #3f5435 #374b30 #2d4029 #425638 #34472d'],
      mischwald: ['halb', '#4b6234 #374b2f #546939 #32462c #465c33 #3c5134 #5a6f3f #2f432a'],
      gehoelz: ['laub', '#566d3c #627745 #4d6437 #6b7d4b #5a713f #667a47 #50673a #71824f'],
      garten: ['gras', '#6e8358 #64794f #778a5f #5d724b #7f8764 #6a8055 #828f69 #667a52'],
      siedlung: ['dorf', '#7a8f4f #8f5b45 #6d8045 #8b8782 #5a7340 #7a5143 #a09b92 #6b6966'],
      industrie: ['nichts', '#a19f99 #8d8b87 #b5b3ad #7f7e7a #c3c1bb #97958f #868a6d #a9a6a0'],
      wasser: ['nichts', '#3c5058 #3c5058 #3c5058 #3c5058 #3c5058 #3c5058 #3c5058 #3c5058'],
      strasse: ['nichts', '#7f7e7a #7f7e7a #7f7e7a #7f7e7a #7f7e7a #7f7e7a #7f7e7a #7f7e7a'],
      weg: ['nichts', '#a5987c #a5987c #a5987c #a5987c #a5987c #a5987c #a5987c #a5987c'],
      obst: ['gras', '#6e8456 #60764c #778a5c #586e47 #6c8255 #637a4f #7b8c60 #5c7249'],
      wein: ['gras', '#7b8a50 #6a7c45 #8a9159 #75854c #6f8048 #85905a #7a8850 #8e9560'],
      moor: ['gras', '#83874f #787f4b #8d8b56 #6e7846 #85854f #908c5a #7a7e4a #6a7343'],
      fels: ['nichts', '#a5a198 #97938a #b0aca3 #8c897f #9c9a8c #aba89f #918f84 #b5b2aa'],
      sand: ['nichts', '#b5a88a #ab9f83 #bdb193 #a4987d #b0a487 #b9ad90 #a89c80 #c0b598'],
      dach: ['nichts', '#985a44 #7d5243 #6b6865 #8a5f4c #a3654c #5b5957 #8f8b85 #74503f'],
      gruen: ['gras', '#6c8158 #677d54 #72865c #637a51 #6e8359 #60774f #768960 #697f56'],
      platz: ['nichts', '#98958e #8d8a84 #a3a099 #87847e #9a978f #928f88 #a8a59e #8a8781'],
      eis: ['nichts', '#e6ecf0 #dfe6eb #ecf1f4 #d8e0e6 #e3e9ee #eaeff2 #dde4ea #f0f4f6'],
    },
    // a broadleaf tree in autumn, and bare: its twigs from afar
    HERBST = '#a8843c #8f6a35 #b5963f #7d5a33 #9c7a3a #c0a045 #86643a #a06a35'.split(' ').map(hex),
    KAHL = '#6d6353 #75695a #665d4f #7a6e5c #6a6052 #716656 #625a4d #776c5b'.split(' ').map(hex),
    WINTERLAUB = ['oakA', 'ash', 'oakB', 'aspen'];
  let TAG = -1,
    PAKET = null; // whose land it is: where the summers are dry its year is another (klima/sueden.js)
  function fuer(P) {
    PAKET = P || null;
    TAG = -1;
  }
  const TAFEL = new Float32Array(NAMEN.length * 16 * 3); // sRGB of each class and kind today
  function tafel(doy) {
    const d = ((round(doy) - 1 + 366) % 366) + 1;
    if (d === TAG) return TAFEL;
    TAG = d;
    const sued = SUEDEN.boden(d, PAKET),
      g = SUEDEN.tag(d, PAKET), // (the same day, but there)
      { k: welk, ton } = sued || LAUBREIN.boden(d),
      trocken = zu(195, 225, g) * (1 - zu(245, 270, g)), // the dry weeks of late summer
      frisch = zu(95, 118, g) * (1 - zu(140, 165, g)),
      gras = c => {
        let q = mische(c, [hell(c) * ton[0], hell(c) * ton[1], hell(c) * ton[2]], 0.8 * welk);
        q = mische(q, [q[0] * 0.86, q[1] * 1.1, q[2] * 0.72], frisch);
        return mische(q, [hell(q) * 1.28, hell(q) * 1.02, hell(q) * 0.5], 0.4 * trocken);
      },
      laub = (c, v) => {
        // (each kind a few days ahead of the next one)
        // (and where the summers are dry most of them never drop their leaves)
        const Z = LAUBREIN.eigen(sued ? 200 : d, LAUBREIN.DORF[WINTERLAUB[v % 4]], (v - 4) * 1.5);
        let q = c;
        if (Z.phase === 'austrieb') q = mische([c[0] * 1.15, c[1] * 1.3, c[2] * 0.8], c, Z.f);
        if (Z.gelb) q = mische(c, mische(HERBST[v], hex('#7c5c3c'), 1 - Z.anteil), Z.gelb);
        return mische(KAHL[v], q, Z.sichtbar ? min(1, 0.15 + 0.85 * Z.anteil) : 0);
      };
    const setze = (id, v, c) => TAFEL.set(c.map(srgb), (id * 16 + v) * 3);
    for (const [n, [art, L]] of Object.entries(ARTEN))
      L.split(' ').forEach((h, v) => {
        const c = hex(h);
        const gruen = art === 'dorf' && c[1] > c[0] * 1.02;
        setze(
          K[n],
          v,
          art === 'gras' || gruen ? gras(c) : art === 'laub' || (art === 'halb' && v % 2 === 0) ? laub(c, v) : c
        );
      });
    const AB = BWARTEN.ackerboden;
    FRUECHTE.forEach(({ F }, v) => {
      const N = BWPHAENO.cropNow(F, sued ? Math.round(g) : d),
        p = N && N.p,
        erde = hex((p && AB[p.boden_art]) || AB.saatbett);
      let c = p ? mische(hex(p.farbe), erde, p.boden) : hex(AB.pflug);
      if (F.gruppe === 'futter') c = gras(c);
      setze(K.acker, v, c);
    });
    return TAFEL;
  }
  const farbe = (id, v, doy) => {
    const T = tafel(doy),
      o = (id * 16 + v) * 3;
    return [T[o], T[o + 1], T[o + 2]];
  };

  // ---------------- fields, crowns, gardens within the classes ----------------
  // crowns seen from above, a sheet of 256 × 256 m that repeats: how bright, which tree
  const KRONEN = (() => {
    const N = 256,
      Z = 38, // trees along an edge
      g = N / Z,
      P = Array.from({ length: Z * Z }, (_, i) => [
        ((i % Z) + 0.15 + 0.7 * wuerfel(i, 41)) * g,
        (floor(i / Z) + 0.15 + 0.7 * wuerfel(i, 42)) * g,
      ]),
      hell = new Uint8Array(N * N),
      art = new Uint8Array(N * N);
    for (let y = 0, k = 0; y < N; y++)
      for (let x = 0; x < N; x++, k++) {
        const i = floor(x / g),
          j = floor(y / g);
        let a = 1e9,
          b = 1e9,
          wer = 0;
        for (let v = j - 1; v <= j + 1; v++)
          for (let u = i - 1; u <= i + 1; u++) {
            const q = ((v + Z) % Z) * Z + ((u + Z) % Z),
              dx = x + 0.5 - P[q][0] - g * Z * floor(u / Z),
              dy = y + 0.5 - P[q][1] - g * Z * floor(v / Z),
              d = dx * dx + dy * dy;
            if (d < a) ((b = a), (a = d), (wer = q));
            else if (d < b) b = d;
          }
        // dark between the crowns, the side to the south a little brighter
        const spalt = min(1, (Math.sqrt(b) - Math.sqrt(a)) / 2.4);
        hell[k] =
          128 *
          (0.62 +
            0.42 * spalt +
            0.05 * ((P[wer][1] + g * Z * (abs(P[wer][1] - y) > N / 2 ? (y > N / 2 ? 1 : -1) : 0) - y) / g)) *
          (0.86 + 0.28 * wuerfel(wer, 43));
        art[k] = floor(wuerfel(wer, 44) * 256);
      }
    return { hell, art };
  })();
  // kiste: [x0, x1, y0, y1] where the map itself tells meadow from field; elsewhere the share `wiesen` of the fields is meadow
  function* streue(B, { wiesen = 0.12, kiste = null } = {}) {
    const { n, m, halb, k, v, t } = B,
      nahe = m < 3; // single crowns and houses are larger than a point
    for (let j = 0, i = 0; j < n; j++) {
      if (j % 24 === 23) yield j / n;
      const y = (j + 0.5) * m - halb;
      for (let q = 0; q < n; q++, i++) {
        const x = (q + 0.5) * m - halb,
          c = k[i];
        if (c === K.acker || c === K.wiese) {
          const f = flurAn(x, y),
            h = f.id,
            los = wuerfel(h, 11);
          let ton =
            118 + 20 * wuerfel(h, 12) + 22 * (rausch(x / 57, y / 57) - 0.5) + 14 * (rausch(x / 19 + 40, y / 19) - 0.5);
          const w = kiste && x > kiste[0] && x < kiste[1] && y > kiste[2] && y < kiste[3] ? 0 : wiesen;
          if (c === K.acker && los >= w) {
            v[i] = LOS[floor(((los - w) / (1 - w)) * 255.99)];
            // the tractors' tracks, every 21 m along the field
            if (nahe && HALME.has(v[i]) && abs(f.quer - 21 * round(f.quer / 21)) < 0.55) ton -= 13;
          } else {
            k[i] = K.wiese;
            v[i] = floor(wuerfel(h, 13) * 7.99);
            ton += 14 * (rausch(x / 8, y / 8) - 0.5);
          }
          t[i] = ton;
        } else if (WALD.has(c)) {
          const o = ((floor(y) & 255) << 8) | (floor(x) & 255),
            g = rausch(x / 74 + 9, y / 74);
          v[i] = floor((0.5 * g + 0.5 * (KRONEN.art[o] / 256)) * 7.99);
          t[i] = nahe ? KRONEN.hell[o] : 128 + 0.55 * (KRONEN.hell[o] - 124) + 12 * (rausch(x / 31, y / 31) - 0.5);
        } else if (c === K.dach) {
          t[i] = 128;
        } else if (c === K.wasser) t[i] = 128;
        else {
          // beds, lawns, trees and yards beside each other; from further off a point is one of them
          const e = c === K.siedlung || c === K.garten ? 8.5 : 17,
            z = nahe
              ? 0.62 * rausch(x / e, y / e) + 0.38 * rausch(x / 3.1 + 7, y / 3.1)
              : wuerfel(floor(x / max(m, 9)), floor(y / max(m, 9)), 31);
          v[i] = floor(z * 97) & 7;
          t[i] = 128 + 24 * (rausch(x / 6, y / 6) - 0.5) + 10 * (rausch(x / 41, y / 41) - 0.5);
        }
      }
    }
  }
  // what is left over between roads and houses is no field: open land narrower than 24 m
  function raine(B, [a, b, c, d] = [0, B.n, 0, B.n]) {
    const { n, m, k } = B,
      eng = 24 / m;
    if (eng < 1) return;
    for (let quer = 0; quer < 2; quer++) {
      const s = quer ? n : 1,
        [i0, i1, j0, j1] = quer ? [c, d, a, b] : [a, b, c, d];
      for (let j = j0; j < j1; j++) {
        const o = quer ? j : j * n;
        for (let i = i0, von = i0; i <= i1; i++) {
          if (i < i1 && k[o + i * s] === K.acker) continue;
          if (i > von && i - von < eng && von > i0 && i < i1) for (let q = von; q < i; q++) k[o + q * s] = K.gruen;
          von = i + 1;
        }
      }
    }
  }
  // what probably grows where no map says it: h metres above the sea, the slope there, z: 0 … 1 from place to place
  // trocken: round the Mediterranean woods stand on the map, what it does not know is pasture, scrub and rock
  function wildnis(h, steil, z, trocken) {
    if (trocken) return h > 2300 || steil + 0.5 * z > 1.25 ? K.fels : steil * 0.9 + z * 0.8 > 0.62 ? K.moor : steil > 0.3 || h > 900 ? K.wiese : K.acker; // prettier-ignore
    if (h > 2050 + 300 * (z - 0.5) || steil > 1.3) return K.fels;
    if (h < 1750 + 200 * (z - 0.5) && steil * 1.8 + z * 0.75 > 0.72) return h > 850 ? K.nadelwald : K.mischwald;
    return h > 620 ? K.wiese : K.acker;
  }
  function* male(B, doy) {
    const { n, k, v, t, s } = B,
      T = tafel(doy).slice(),
      P = new Uint8Array(n * n * 4),
      so = K.strasse * 16 * 3;
    for (let j = 0, i = 0, o = 0; j < n; j++) {
      if (j % 64 === 63) yield j / n;
      for (let q = 0; q < n; q++, i++, o += 4) {
        const c = k[i],
          e = (c * 16 + v[i]) * 3,
          h = t[i] / 128,
          w = s[i] / 255;
        P[o] = min(255, T[e] * h * (1 - w) + T[so] * w);
        P[o + 1] = min(255, T[e + 1] * h * (1 - w) + T[so + 1] * w);
        P[o + 2] = min(255, T[e + 2] * h * (1 - w) + T[so + 2] * w);
        P[o + 3] = c === K.wasser ? 0 : WALD.has(c) ? 255 : 118;
      }
    }
    return P;
  }

  return {
    K,
    NAMEN,
    WALD,
    FRUECHTE,
    lese,
    versatz,
    hoehen,
    kruemmung,
    netz,
    netzen,
    bild,
    flaeche,
    linie,
    flur,
    streue,
    raine,
    wildnis,
    fuer,
    stelle,
    male,
    farbe,
    wuerfel,
    rausch,
    zu,
  };
})();
