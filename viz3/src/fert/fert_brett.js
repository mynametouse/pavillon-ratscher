// ===================== natur-fertigung 3: the end-grain board (FBRETT, pure) =====================
// A board as Falko makes them (V28, 23.12.2026, 22:08): a slice off a block of glued panels (fert/fert_block.js). Every panel is one row of 18 mm, in it stand the ends
// of its staves, about four centimetres wide; the rows run along the board, on the small one across it. All lengths in millimetres, 0, 0 the middle of the
// board, x along its length.
//   FBRETT.VOR            what he makes today          FBRETT.ok(o)   any wish brought into what can be made
//   FBRETT.roh(B)         the blank: { l, b, h, naht, dicke, oben, unter, rl, rb } – as it comes from the sawmill; rl, rb: so much is trimmed off at either side
//   FBRETT.schraeg(B)     the angle of the bevelling cutter in place 3: the one of the lower edge, else 45°
//   FBRETT.lagen(B)       { quer, L: [{ v0, v1, stuecke: [{ u0, u1, … }] }] }   the rows, v across them, u along them (quer: u is the board's y)
//   FBRETT.bild(B, px)    the grain as a picture, line by line: { W, H, zeile(j, out) } – colours as bytes (sRGB)
//   FBRETT.faser(B, px)   the same wood seen from the side, 80 cm along the grain: first the broad face of a panel, then the edges of all of them
//   FBRETT.kontur(l, b, r)  the outline: point on it, normal and distance for any place
import { FMASS } from './fert_mass.js';
import { FBLOCK } from './fert_block.js';
export const FBRETT = (() => {
  const { min, max, round, floor, ceil, sin, cos, hypot, atan2, abs, PI, sqrt } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    SPANN = 13; // mm over the table: below that stand the stop and the side clamps
  // the board he makes today: up to 50 × 30 × 3.5 cm, juice groove with a round-nose cutter of 6 or 8 mm radius, the underside bevelled so that fingers get
  // under it. (V27c: „Planfräsen, Saftrille, Schweizer Kante und Anfasen“ – the upper edge is chamfered; the router cuts no outline any more: the corners come
  // from the saw, a wider curve from sanding)
  const VOR = {
    l: 498, // (from panels 50 cm wide, a millimetre trimmed off all round)
    b: 300,
    h: 35,
    holz: 'eiche',
    muster: 'block',
    rille: true,
    rr: 6,
    ra: 22,
    rt: 5,
    kante: 'fase',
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
    buche: { name: 'Buche', a: [214, 172, 134], b: [194, 146, 108], poren: [156, 112, 80], strahl: [184, 134, 98] },
    esche: { name: 'Esche', a: [222, 202, 166], b: [200, 176, 134], poren: [140, 112, 78], strahl: [236, 220, 190] },
    nuss: { name: 'Nussbaum', a: [128, 92, 66], b: [98, 66, 46], poren: [50, 32, 24], strahl: [148, 112, 84] },
  };
  // (out of a block come rows; every fourth panel of another wood makes stripes. Beech has next to no tannin: smoked with the oak it stays light)
  const MUSTER = {
    block: 'aus einem Holz',
    streifen: 'mit Streifen',
  };
  const ZWEI = { eiche: 'buche', raeucher: 'buche', buche: 'eiche', esche: 'nuss', nuss: 'esche' };
  const zahl = (v, a, b, s, d) => (Number.isFinite(+v) && v !== '' && v !== null ? clamp(round(+v / s) * s, a, b) : d);
  function ok(o = {}) {
    const B = {
      // (typed in at the machine: every millimetre counts)
      l: zahl(o.l, 200, FMASS.BRETT.l, 1, VOR.l),
      b: zahl(o.b, 120, FMASS.BRETT.b, 1, VOR.b),
      h: zahl(o.h, 25, 60, 1, VOR.h), // (thinner ones the router cannot trim from both sides: the stop is in the way)
      holz: HOLZ[o.holz] ? o.holz : VOR.holz,
      muster: MUSTER[o.muster] ? o.muster : VOR.muster,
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
    // as wide as a panel it cannot stay: a millimetre is trimmed off all round (from 40 cm become 39.8)
    const q = FBLOCK.passend(B.l, B.b);
    if (q) {
      B.l = q.l;
      B.b = q.b;
    }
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
  // the blank is a slice of the block, 3 mm thicker than the board (or B.mehr, when the band runs straight): half of it is planed off on either side, a rough pass
  // and a fine one; and so much is trimmed off all round (fert/fert_block.js: at most 3 mm, what would be more the table saw takes before)
  const roh = B => {
    const r = FBLOCK.rand(B.l, B.b, B.ganz),
      z = (B.mehr || FBLOCK.SAEGE.mehr) / 2;
    return {
      l: B.l + 2 * r.l,
      b: B.b + 2 * r.b,
      rl: r.l,
      rb: r.b,
      h: B.h + 2 * z,
      dicke: B.h + z, // when the upper side is done
      oben: z,
      unter: z,
      // on its side, from the table: half-way between the lowest cut from above and the highest from below
      naht:
        z + (B.h - (B.kante === 'rund' ? 6 : 3) + (B.unten === 'schweizer' ? B.tief : B.unten === 'rund' ? 6 : 3)) / 2,
    };
  };
  const schraeg = B => (B.unten === 'schweizer' ? B.winkel : 45);
  // steady numbers from whole ones
  function h01(a, b = 0, c = 0) {
    let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    h = Math.imul(h ^ (h >>> 15), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  const KENN = new WeakMap();
  function lagen(B) {
    if (KENN.has(B)) return KENN.get(B);
    const P = FBLOCK.passend(B.l, B.b) || { quer: false, n: ceil(B.b / 18), t: ceil(B.b / 18) * 18, w: B.l + 2 },
      s = B.saat,
      d = FBLOCK.PLATTE.d,
      L = [];
    for (let i = 0; i < P.n; i++) {
      const breit = 39 + 7 * h01(s, i, 5), // the staves of one panel are all about as wide
        stuecke = [],
        dunkel = B.muster === 'streifen' && i % 4 === 1 && i < P.n - 1 ? 1 : 0;
      let u = -P.w / 2 - breit * h01(s, i, 6),
        k = 0;
      while (u < P.w / 2) {
        let w = breit * (0.96 + 0.08 * h01(s, i, 100 + k));
        // (nobody glues a sliver to the edge of a panel)
        if (P.w / 2 - (u + w) < 14) w = P.w / 2 + 1 - u;
        const n = i * 31 + k,
          a = h01(s, n, 1) * 2 * PI,
          r = 14 + 150 * h01(s, n, 2) ** 1.6;
        if (u + w > -P.w / 2)
          stuecke.push({
            u0: max(u, -P.w / 2 - 1),
            u1: u + w,
            // the pith of the trunk lies somewhere outside: that bends the rings
            pu: u + w / 2 + cos(a) * r,
            pv: (i + 0.5) * d - P.t / 2 + sin(a) * r,
            d: r,
            ring: 1.7 + 2.6 * h01(s, n, 3),
            hell: 0.86 + 0.26 * h01(s, n, 4),
            rot: h01(s, n, 6) - 0.5,
            dunkel,
            n,
          });
        u += w;
        k++;
      }
      L.push({ v0: i * d - P.t / 2, v1: (i + 1) * d - P.t / 2, dunkel, stuecke });
    }
    const R = { quer: P.quer, L, w: P.w, t: P.t };
    KENN.set(B, R);
    return R;
  }
  const zweites = B => HOLZ[ZWEI[B.holz] || 'buche'];
  // the grain, pixel by pixel: rings round a pith that lies elsewhere, pores crowded in the spring wood, pale rays running to the pith
  function bild(B, px = 2) {
    const R = roh(B),
      { quer, L } = lagen(B),
      W = round(R.l * px),
      H = round(R.b * px),
      art = HOLZ[B.holz],
      zwei = zweites(B),
      s = B.saat;
    const suche = (le, u) => le.stuecke.find(q => u < q.u1) || le.stuecke[le.stuecke.length - 1];
    function zeile(j, out, o0 = 0) {
      const y = (j + 0.5) / px - R.b / 2;
      let le = L[0],
        li = 0,
        st = null,
        f = art,
        nr = 1,
        o = o0;
      for (let i = 0; i < W; i++) {
        const x = (i + 0.5) / px - R.l / 2,
          u = quer ? y : x,
          v = quer ? x : y;
        while (li < L.length - 1 && v >= L[li].v1) {
          li++;
          st = null;
        }
        le = L[li];
        if (!st || u >= st.u1) {
          st = suche(le, u);
          f = st.dunkel ? zwei : art;
          nr = max(24, round((2 * PI * st.d) / 1.9));
        }
        const dx = u - st.pu,
          dy = v - st.pv,
          w = atan2(dy, dx),
          d = hypot(dx, dy) + 0.55 * sin(w * 9 + st.n) + 0.35 * sin(u * 0.31 + v * 0.23 + st.n),
          q0 = d / st.ring,
          fr = q0 - floor(q0),
          // spring wood at the start of a ring, summer wood dense and darker behind it
          sp = fr < 0.32 ? 1 - fr / 0.32 : 0,
          dichte = 0.35 + 0.65 * fr;
        let a = f.a[0] + (f.b[0] - f.a[0]) * dichte * 0.75,
          b = f.a[1] + (f.b[1] - f.a[1]) * dichte * 0.75,
          c = f.a[2] + (f.b[2] - f.a[2]) * dichte * 0.75;
        // pores: small dark holes, big in the spring wood (those of beech are finer and lie everywhere)
        const zx = floor(u * 2.4),
          zy = floor(v * 2.4),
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
        // each stave its own tone; a fine dark line where the panels meet, a finer one between the staves
        let t = st.hell * (0.97 + 0.06 * h01(zx * 7 + 1, zy * 5 + 2, 1));
        const fv = min(v - le.v0, le.v1 - v),
          fu = min(u - st.u0, st.u1 - u);
        if (fv < 0.3) t *= 0.6 + 0.3 * (fv / 0.3);
        else if (fu < 0.22) t *= 0.76 + 0.2 * (fu / 0.22);
        out[o] = clamp(a * t + st.rot * 9, 0, 255);
        out[o + 1] = clamp(b * t, 0, 255);
        out[o + 2] = clamp(c * t - st.rot * 7, 0, 255);
        out[o + 3] = 255;
        o += 4;
      }
    }
    return { W, H, zeile };
  }
  // the block from its sides: across lies first the broad face of the outermost panel (w mm: its staves), then the edges of all panels (t mm); down the grain
  function faser(B, px = 1) {
    const { L, w, t } = lagen(B),
      l = FBLOCK.PLATTE.l,
      W = round((w + t) * px),
      H = round(l * px),
      s = B.saat;
    const strich = [];
    for (let i = 0; i < W; i++) {
      const x = (i + 0.5) / px,
        flach = x < w,
        le = flach ? L[L.length - 1] : L[min(L.length - 1, floor((x - w) / 18))],
        u = x - w / 2,
        st = flach ? le.stuecke.find(q => u < q.u1) || le.stuecke[0] : le.stuecke[0],
        q = flach ? u - st.u0 : x - w - (le.v0 + t / 2),
        rand = flach ? min(q, st.u1 - u) : min(q, 18 - q);
      strich.push({ q, st, fuge: rand < 0.45 ? (flach ? 0.82 : 0.66) : 1, f: st.dunkel ? zweites(B) : HOLZ[B.holz] });
    }
    function zeile(j, out, o0 = 0) {
      const z = (j + 0.5) / px;
      let o = o0;
      for (let i = 0; i < W; i++) {
        const { q, st, fuge, f } = strich[i],
          n = st.n,
          // some staves are cut from the middle of the trunk, on others the rings run out in long arches
          bogen = h01(n, 3, s) > 0.55,
          zc = 800 * h01(n, 5, s),
          a0 = q + 2.6 * sin(z / 170 + n) + 1.1 * sin(z / 57 + n * 2.1),
          g = bogen ? hypot(a0 - 21, (z - zc) / 8.5) : a0 + 14 * h01(n, 8, s),
          k = g / (st.ring * (bogen ? 1.5 : 0.9)),
          fr = k - floor(k),
          dichte = 0.3 + 0.7 * fr,
          // pores lie as fine dark dashes along the grain
          po = h01(floor(q * 2.2), floor(z / 7 + 9 * h01(floor(q * 2.2), n, 2)), n + s),
          p = po < 0.1 + (fr < 0.3 ? 0.4 : 0) ? 0.42 : 0,
          t = st.hell * fuge * (0.96 + 0.08 * h01(floor(q * 1.3), floor(z / 23), n));
        for (let c = 0; c < 3; c++) {
          const v = f.a[c] + (f.b[c] - f.a[c]) * dichte * 0.8;
          out[o + c] = clamp((v + (f.poren[c] - v) * p) * t + (c ? (c > 1 ? -7 : 0) : 9) * st.rot, 0, 255);
        }
        out[o + 3] = 255;
        o += 4;
      }
    }
    return { W, H, zeile, w, t, l };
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
  return { VOR, HOLZ, MUSTER, ZWEI, ok, roh, schraeg, lagen, bild, faser, kontur, umriss, kilo, flaeche, h01, sqrt };
})();
