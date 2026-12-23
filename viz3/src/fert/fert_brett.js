// ===================== natur-fertigung 3: the end-grain board (FBRETT, pure) =====================
// A board as Falko makes them: strips 25 mm wide of oak, set on end and glued side by side, twenty of them to half a metre; each strip shows the ends of
// the lamellas it was sawn from. All lengths in millimetres, 0, 0 the middle of the board, x along its length.
//   FBRETT.VOR            what he makes today          FBRETT.ok(o)   any wish brought into what can be made
//   FBRETT.roh(B)         the blank: { l, b, h, naht, dicke, oben, unter } – sawn to length and width before it comes to the router, only thicker than the board
//   FBRETT.schraeg(B)     the angle of the bevelling cutter in place 3: the one of the lower edge, else 45°
//   FBRETT.leisten(B)     [{ x0, x1, hoch, stuecke: [{ y0, y1, farbe, … }] }]
//   FBRETT.bild(B, px)    the grain as a picture, line by line: { W, H, zeile(j, out) } – colours as bytes (sRGB)
//   FBRETT.kontur(l, b, r)  the outline: point on it, normal and distance for any place
import { FMASS } from './fert_mass.js';
export const FBRETT = (() => {
  const { min, max, round, floor, ceil, sin, cos, hypot, atan2, abs, PI, sqrt } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    SPANN = 13; // mm over the table: below that stand the stop and the side clamps
  // what the brief calls the boards of today: up to 50 × 30 × 3.5 cm, juice groove with a round-nose cutter of 6 or 8 mm radius, edges rounded by 6 mm, the
  // underside bevelled so that fingers get under it (V27c: the router cuts no outline any more – the corners come from the saw, a wider curve from sanding)
  const VOR = {
    l: 500,
    b: 300,
    h: 35,
    holz: 'eiche',
    muster: 'versatz',
    leiste: 25,
    rille: true,
    rr: 6,
    ra: 22,
    rt: 5,
    kante: 'fase', // (Falko, 23.12.2026: „Planfräsen, Saftrille, Schweizer Kante und Anfasen“)
    unten: 'schweizer',
    winkel: 45,
    tief: 14,
    ecke: 3,
    gravur: '',
    saat: 7,
  };
  const HOLZ = {
    eiche: { name: 'Eiche', a: [201, 166, 118], b: [176, 136, 88], poren: [112, 78, 46], strahl: [222, 196, 152] },
    raeucher: { name: 'Räuchereiche', a: [122, 88, 60], b: [98, 68, 46], poren: [52, 34, 24], strahl: [150, 116, 84] },
    esche: { name: 'Esche', a: [222, 202, 166], b: [200, 176, 134], poren: [140, 112, 78], strahl: [236, 220, 190] },
    nuss: { name: 'Nussbaum', a: [128, 92, 66], b: [98, 66, 46], poren: [50, 32, 24], strahl: [148, 112, 84] },
  };
  const MUSTER = {
    versatz: 'versetzt',
    schach: 'Schachbrett',
    streifen: 'Streifen',
    wild: 'wild',
  };
  const zahl = (v, a, b, s, d) => (Number.isFinite(+v) && v !== '' && v !== null ? clamp(round(+v / s) * s, a, b) : d);
  function ok(o = {}) {
    const B = {
      // (typed in at the machine: every millimetre counts)
      l: zahl(o.l, 200, FMASS.BRETT.l, 1, VOR.l),
      b: zahl(o.b, 120, FMASS.BRETT.b, 1, VOR.b),
      h: zahl(o.h, 22, 60, 1, VOR.h),
      holz: HOLZ[o.holz] ? o.holz : VOR.holz,
      muster: MUSTER[o.muster] ? o.muster : VOR.muster,
      leiste: zahl(o.leiste, 20, 50, 1, VOR.leiste),
      rille: o.rille === undefined ? VOR.rille : !!o.rille,
      rr: +o.rr === 8 ? 8 : 6,
      ra: zahl(o.ra, 14, 45, 1, VOR.ra),
      rt: zahl(o.rt, 3, 8, 1, VOR.rt),
      kante: ['rund', 'fase', 'scharf'].includes(o.kante) ? o.kante : VOR.kante,
      unten: ['schweizer', 'rund', 'fase'].includes(o.unten) ? o.unten : VOR.unten,
      winkel: +o.winkel === 30 ? 30 : 45,
      tief: zahl(o.tief, 6, 18, 1, VOR.tief),
      ecke: zahl(o.ecke, 2, 30, 1, VOR.ecke),
      gravur: String(o.gravur ?? '').slice(0, 24),
      saat: zahl(o.saat, 1, 999, 1, VOR.saat),
    };
    // the bevel stays under the groove: a finger's breadth of wood is left between them; and the cutter's tip stays above the side clamps
    B.tief = max(
      4,
      min(
        B.tief,
        floor(B.h - B.rt * (B.rille ? 1 : 0) - 9),
        floor(B.h - SPANN - 2 * Math.tan((B.winkel * PI) / 180)),
        B.winkel === 30 ? 10 : 18
      )
    );
    B.rt = min(B.rt, B.rr);
    B.ra = clamp(B.ra, B.rr + 8, round(B.b / 2 - 40));
    return B;
  }
  // the blank comes from the saw with the board's length and width; to be planed off: this much on either side, a rough pass and a fine one
  const OBEN = 1.5,
    UNTER = 1.5;
  const roh = B => ({
    l: B.l,
    b: B.b,
    h: B.h + OBEN + UNTER,
    dicke: B.h + UNTER, // when the upper side is done
    oben: OBEN,
    unter: UNTER,
    // on its side, from the table: half-way between the lowest cut from above and the highest from below
    naht:
      UNTER +
      (B.h - (B.kante === 'rund' ? 6 : 3) + (B.unten === 'schweizer' ? B.tief : B.unten === 'rund' ? 6 : 3)) / 2,
  });
  const schraeg = B => (B.unten === 'schweizer' ? B.winkel : 45);
  // steady numbers from whole ones
  function h01(a, b = 0, c = 0) {
    let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    h = Math.imul(h ^ (h >>> 15), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  const KENN = new WeakMap();
  function leisten(B) {
    if (KENN.has(B)) return KENN.get(B);
    const R = roh(B),
      n = ceil(R.l / B.leiste / 2) * 2,
      x0 = (-n * B.leiste) / 2,
      s = B.saat,
      L = [];
    for (let i = 0; i < n; i++) {
      const lam = 46, // how wide the lamellas of the panel were: 35 to 58 mm
        stuecke = [],
        ver = B.muster === 'versatz' ? (i % 2) * 23 : B.muster === 'wild' ? h01(s, i, 5) * 46 : 0;
      let y = -R.b / 2 - 60 + ver,
        k = 0;
      while (y < R.b / 2) {
        let w =
          B.muster === 'schach'
            ? B.leiste * 2
            : lam * (0.78 + 0.46 * h01(s, B.muster === 'versatz' ? i % 2 : i, 100 + k));
        // nobody glues a sliver to the edge: a joint keeps 18 mm away from it
        if (y + w > B.b / 2 - 18) w = R.b / 2 + 1 - y;
        else if (y + w > -R.b / 2 && y + w < -B.b / 2 + 18) w = -B.b / 2 + 18 + 14 * h01(s, i, 7) - y;
        const a = h01(s, i * 31 + k, 1) * 2 * PI,
          d = 14 + 150 * h01(s, i * 31 + k, 2) ** 1.6,
          dunkel = B.muster === 'schach' ? (i + k) % 2 : B.muster === 'streifen' ? (i % 4 === 0 ? 1 : 0) : 0;
        if (y + w > -R.b / 2)
          stuecke.push({
            y0: max(y, -R.b / 2 - 1),
            y1: y + w,
            // the pith of the trunk lies somewhere outside: that bends the rings
            px: x0 + (i + 0.5) * B.leiste + cos(a) * d,
            py: y + w / 2 + sin(a) * d,
            d,
            ring: 1.7 + 2.6 * h01(s, i * 31 + k, 3),
            hell: 0.86 + 0.26 * h01(s, i * 31 + k, 4),
            rot: h01(s, i * 31 + k, 6) - 0.5,
            dunkel,
            n: i * 31 + k,
          });
        y += w;
        k++;
      }
      L.push({
        x0: x0 + i * B.leiste,
        x1: x0 + (i + 1) * B.leiste,
        hoch: (h01(s, i, 9) - 0.5) * 1.3,
        tief: (h01(s, i, 10) - 0.5) * 1.1,
        stuecke,
      });
    }
    KENN.set(B, L);
    return L;
  }
  // the grain, pixel by pixel: rings round a pith that lies elsewhere, pores crowded in the spring wood, pale rays running to the pith
  function bild(B, px = 2) {
    const R = roh(B),
      L = leisten(B),
      W = round(R.l * px),
      H = round(R.b * px),
      art = HOLZ[B.holz],
      zwei = B.holz === 'raeucher' || B.holz === 'nuss' ? HOLZ.eiche : HOLZ.raeucher,
      s = B.saat;
    function zeile(j, out, o0 = 0) {
      const y = (j + 0.5) / px - R.b / 2;
      let li = 0,
        st = null,
        f = art,
        nr = 1,
        o = o0;
      for (let i = 0; i < W; i++) {
        const x = (i + 0.5) / px - R.l / 2;
        while (li < L.length - 1 && x >= L[li].x1) {
          li++;
          st = null;
        }
        const le = L[li];
        if (!st) {
          st = le.stuecke[le.stuecke.length - 1];
          for (const q of le.stuecke)
            if (y >= q.y0 && y < q.y1) {
              st = q;
              break;
            }
          f = st.dunkel ? zwei : art;
          nr = max(24, round((2 * PI * st.d) / 1.9));
        }
        const dx = x - st.px,
          dy = y - st.py,
          w = atan2(dy, dx),
          d = hypot(dx, dy) + 0.55 * sin(w * 9 + st.n) + 0.35 * sin(x * 0.31 + y * 0.23 + st.n),
          u = d / st.ring,
          r = floor(u),
          fr = u - r,
          // spring wood at the start of a ring, summer wood dense and darker behind it
          sp = fr < 0.32 ? 1 - fr / 0.32 : 0,
          dichte = 0.35 + 0.65 * fr;
        let a = f.a[0] + (f.b[0] - f.a[0]) * dichte * 0.75,
          b = f.a[1] + (f.b[1] - f.a[1]) * dichte * 0.75,
          c = f.a[2] + (f.b[2] - f.a[2]) * dichte * 0.75;
        // pores: small dark holes, big in the spring wood
        const zx = floor(x * 2.4),
          zy = floor(y * 2.4),
          po = h01(zx, zy, s + st.n);
        if (po < 0.09 + 0.42 * sp) {
          const k = (0.32 + 0.5 * sp) * (0.5 + 0.5 * h01(zy, zx, 3));
          a += (f.poren[0] - a) * k;
          b += (f.poren[1] - b) * k;
          c += (f.poren[2] - c) * k;
        }
        // rays
        const q = (w * nr) / (2 * PI),
          qi = floor(q),
          qf = abs(q - qi - 0.5) * 2;
        const st1 = h01(qi, st.n, 11);
        if (st1 > 0.35 && qf < 0.16 + 0.22 * (st1 - 0.35)) {
          const k = 0.55 * (st1 - 0.2) * (0.75 + 0.25 * sin(d * 0.35 + qi));
          a += (f.strahl[0] - a) * k;
          b += (f.strahl[1] - b) * k;
          c += (f.strahl[2] - c) * k;
        }
        // each piece its own tone; a fine dark line where the strips meet
        let t = st.hell * (0.97 + 0.06 * h01(zx * 7 + 1, zy * 5 + 2, 1));
        const fuge = min(x - le.x0, le.x1 - x, y - st.y0, st.y1 - y);
        if (fuge < 0.3) t *= 0.62 + 0.3 * (fuge / 0.3);
        out[o] = clamp(a * t + st.rot * 9, 0, 255);
        out[o + 1] = clamp(b * t, 0, 255);
        out[o + 2] = clamp(c * t - st.rot * 7, 0, 255);
        out[o + 3] = 255;
        o += 4;
      }
    }
    return { W, H, zeile };
  }
  // the outline, a rectangle with round corners: how far inside a place lies (negative outside), the nearest point on it, the way out
  function kontur(l, b, r) {
    const X = l / 2 - r,
      Y = b / 2 - r;
    return (x, y) => {
      const ax = abs(x),
        ay = abs(y),
        sx = x < 0 ? -1 : 1,
        sy = y < 0 ? -1 : 1,
        qx = ax - X,
        qy = ay - Y;
      if (qx > 0 && qy > 0) {
        const m = hypot(qx, qy) || 1e-9;
        return {
          d: r - m,
          x: sx * (X + (qx / m) * r),
          y: sy * (Y + (qy / m) * r),
          nx: (sx * qx) / m,
          ny: (sy * qy) / m,
        };
      }
      if (qx > qy) return { d: r - qx, x: sx * (l / 2), y, nx: sx, ny: 0 };
      return { d: r - qy, x, y: sy * (b / 2), nx: 0, ny: sy };
    };
  }
  // the outline as points, e further out (negative: further in), counter-clockwise from the middle of the front edge
  function umriss(l, b, r, e = 0, n = 6) {
    const R = max(0.5, r + e),
      X = l / 2 - r,
      Y = b / 2 - r,
      P = [[0, Y + R]];
    // (seen from above with y to the front: to the left first – a cutter turning clockwise then cuts with the feed)
    for (const [sx, sy, a0] of [
      [-1, 1, 90],
      [-1, -1, 180],
      [1, -1, 270],
      [1, 1, 0],
    ])
      for (let i = 0; i <= n; i++) {
        const w = ((a0 + (90 * i) / n) * PI) / 180;
        P.push([sx * X + R * cos(w), sy * Y + R * sin(w)]);
      }
    P.push([0, Y + R]);
    return P;
  }
  // weight of the finished board, kg (oak on end, dry: 0.72 g/cm³ – assumed)
  const kilo = B => (B.l * B.b * B.h * 0.72) / 1e6;
  const flaeche = B => (2 * (B.l * B.b + B.l * B.h + B.b * B.h)) / 1e6;
  return { VOR, HOLZ, MUSTER, ok, roh, schraeg, leisten, bild, kontur, umriss, kilo, flaeche, h01, sqrt };
})();
