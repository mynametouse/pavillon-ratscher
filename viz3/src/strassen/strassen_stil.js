// ===================== feat/strassen 1: how a road is marked and edged, and its raster for the ground shaders – pure (STRSTIL) =====================
// Falko, 12.11.2026: the region „aus der 3D-Perspektive noch realistischer … Gebäude, aber auch Straßen“ – package 1, the roads.
// A road gets one of four styles per stretch (segment of its polyline), from where it runs and how it bends:
//   0 open country: dashed centre line 4 m / 8 m, edge lines on the wider roads, a gravel shoulder
//   1 open country, no overtaking: the centre line solid (tight curves – by rule, nobody surveyed them)
//   2 in a town: kerbs, a gutter of setts, pavements on both sides, a short-dashed centre line 3 m / 6 m on the through roads
//   3 in a village: kerb and gutter along the through roads only; the lanes stay as they are (asphalt against grass)
// The raster (world/roads.js for the 2.4 km square, strassen/strassen_karte.js for a window around the vehicle beyond it) keeps per pixel
// R = distance to the nearest road edge (+ inside), G = style × 60 + kind × 6 + surface, B = the signed lateral offset from the centre line,
// A = the metres along the way modulo DASH. No scene, no DOM: unit tests in viz3/test/unit/strassen.test.mjs.
// Round 2 (13.11.2026, wishes of the Suhl chat): kind 9 in the map is a level surface – a pedestrian zone, a square, a car park: its
// paving or asphalt flush with what lies beside it, no kerb, no gutter, no pavement, no line (a way flagged so, or an area: rasterArea);
// a way may go without its centre line (roundabouts, one-way streets of one lane) and without the pavement on one side.
export const STRSTIL = (() => {
  const S = {
    EMIN: -4, // edge distance −4 … +8 m
    ERNG: 12,
    LRNG: 8, // lateral offset ±8 m
    DASH: 36, // the along-coordinate wraps every 36 m: 3 dashes of 12 m, 4 of 9 m, 2 of 18 m
    NCODE: 60,
    RURAL: 0,
    SOLID: 1,
    TOWN: 2,
    VILLAGE: 3,
    LEVEL: 9, // the kind of a level surface in the map (kinds 0–8 are those of the road data)
    NC: 0.55, // a way without a centre line: its lateral offset is written no nearer than this to the axis (the shader paints within 0.5 m)
  };
  S.code = (kind, surf, style = 0) => style * 60 + kind * 6 + surf;
  S.decode = c => {
    const style = (c / 60) | 0,
      r = c - style * 60;
    return { style, kind: (r / 6) | 0, surf: r % 6 };
  };
  // cumulative lengths of a polyline p (stride 2 or 3: x, y[, z]) with n points
  S.cum = (p, stride, n) => {
    const c = new Float32Array(n);
    for (let i = 1; i < n; i++)
      c[i] = c[i - 1] + Math.hypot(p[i * stride] - p[(i - 1) * stride], p[i * stride + 1] - p[(i - 1) * stride + 1]);
    return c;
  };
  // the point at s metres along (clamped): [x, y]
  S.along = (p, stride, n, cum, s, out = [0, 0]) => {
    const L = cum[n - 1];
    s = s < 0 ? 0 : s > L ? L : s;
    let lo = 0,
      hi = n - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (cum[m] <= s) lo = m;
      else hi = m;
    }
    const d = cum[hi] - cum[lo] || 1,
      f = (s - cum[lo]) / d;
    out[0] = p[lo * stride] + (p[hi * stride] - p[lo * stride]) * f;
    out[1] = p[lo * stride + 1] + (p[hi * stride + 1] - p[lo * stride + 1]) * f;
    return out;
  };
  // the radius (m) of the way at s: from the turn between the chord before and the chord after, each `arm` metres long
  const _a = [0, 0],
    _b = [0, 0],
    _c = [0, 0];
  S.radius = (p, stride, n, cum, s, arm = 14) => {
    const L = cum[n - 1];
    if (L < arm) return Infinity;
    // near an end the window is moved in: the chords stay `arm` long (the turn of a bend that ends at the way's end still counts)
    const sm = Math.max(arm, Math.min(L - arm, s));
    if (sm - arm < 0 || sm + arm > L) return Infinity;
    S.along(p, stride, n, cum, sm - arm, _a);
    S.along(p, stride, n, cum, sm, _b);
    S.along(p, stride, n, cum, sm + arm, _c);
    const ux = _b[0] - _a[0],
      uy = _b[1] - _a[1],
      vx = _c[0] - _b[0],
      vy = _c[1] - _b[1],
      lu = Math.hypot(ux, uy),
      lv = Math.hypot(vx, vy);
    if (lu < 1e-3 || lv < 1e-3) return Infinity;
    const th = Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy));
    return th < 1e-4 ? Infinity : (lu + lv) / 2 / th;
  };
  // stretches without overtaking on a road in open country: where the radius falls below RSOLID, widened by LEAD metres before and
  // after, gaps shorter than GAP closed, stretches shorter than MINLEN dropped → [[s0, s1], …] in metres along
  const RSOLID = 115,
    LEAD = 30,
    GAP = 45,
    MINLEN = 40;
  S.solids = (p, stride, n, cum) => {
    const L = cum[n - 1],
      out = [];
    if (L < 60) return out;
    let run = null;
    for (let s = 0; s <= L; s += 4) {
      const tight = S.radius(p, stride, n, cum, s) < RSOLID;
      if (tight) {
        if (!run) run = [s, s];
        run[1] = s;
      } else if (run) {
        out.push(run);
        run = null;
      }
    }
    if (run) out.push(run);
    for (const r of out) {
      r[0] = Math.max(0, r[0] - LEAD);
      r[1] = Math.min(L, r[1] + LEAD);
    }
    const m = [];
    for (const r of out) {
      const l = m[m.length - 1];
      if (l && r[0] - l[1] < GAP) l[1] = Math.max(l[1], r[1]);
      else m.push(r);
    }
    return m.filter(r => r[1] - r[0] >= MINLEN);
  };
  // the style of every segment of a way: placeAt(x, y) → 0 open country, 1 village, 2 town (strassen/strassen_daten.js); kinds as in
  // GEOMAN.roads.kinds (0 motorway, 1 main, 2 county, 3 street, 4 lane, 5 service, 6 track, 7 path, 8 foot)
  S.styles = (p, stride, n, kind, placeAt, cum = S.cum(p, stride, n)) => {
    const st = new Uint8Array(Math.max(0, n - 1)),
      sol = kind === 1 || kind === 2 ? S.solids(p, stride, n, cum) : [];
    for (let k = 0; k < n - 1; k++) {
      const mx = (p[k * stride] + p[(k + 1) * stride]) / 2,
        my = (p[k * stride + 1] + p[(k + 1) * stride + 1]) / 2,
        pl = placeAt ? placeAt(mx, my) : 0;
      if (pl === 2) st[k] = S.TOWN;
      else if (pl === 1) st[k] = S.VILLAGE;
      else {
        const sm = (cum[k] + cum[k + 1]) / 2;
        st[k] = sol.some(r => sm >= r[0] && sm <= r[1]) ? S.SOLID : S.RURAL;
      }
    }
    return st;
  };
  // what a road of this kind, half width and style carries (the shader does the same per pixel – this is for tests, the furniture and the
  // decals): centre line 'dash' | 'solid' | null, its dash and period (m), edge lines, kerb, pavement width (m)
  S.marks = (kind, hw, style, hard = true) => {
    const W = 2 * hw,
      m = { centre: null, dash: 0, period: 0, edge: false, kerb: false, walk: 0 };
    if (!hard) return m;
    const town = style === S.TOWN,
      vill = style === S.VILLAGE;
    if (kind === 0) {
      m.centre = hw >= 3.2 ? 'dash' : null;
      m.dash = 6;
      m.period = 18;
      m.edge = true;
    } else if (kind <= 2) {
      if (W >= 5.5) {
        m.centre = style === S.SOLID ? 'solid' : 'dash';
        m.dash = town || vill ? 3 : 4;
        m.period = town || vill ? 9 : 12;
      }
      m.edge = !town && !vill && (kind === 1 || W >= 5.0);
    }
    m.kerb = (town && kind <= 3) || (vill && kind <= 2);
    m.walk = town && kind <= 3 ? (kind <= 2 ? 1.7 : 1.3) : 0;
    return m;
  };
  // ---- the raster: one way into the map D (RGBA bytes, W × H pixels of RES metres from (X0, Y0)); the pixel keeps the road whose
  // edge is furthest (+ inside). way: { p, stride, n, hw, kind, surf, st (styles per segment, optional), s0 (metres along at its first
  // point: a way cut into pieces keeps the rhythm of its dashes), nc (no centre line), noL / noR (in a town: no pavement on the left /
  // right in the direction of its points – that half is rastered like a through road in a village: kerb and gutter, nothing behind
  // them; a street (kind 3) is written as kind 2 there, and to keep it free of a centre line its lateral offset stays off the axis) } ----
  const BAND = 4;
  // ---- acute junctions (an open point of Paket 1: „an spitzen Einmündungen liegen zwei Mittellinien nebeneinander“): a way that leaves
  // another one at a sharp angle runs beside it inside its carriageway for a while – its centre line there would lie next to the other's.
  // S.acute marks on each such way the stretch from the junction until the two axes are apart by both half widths and a little more:
  // w.ncs = [[from, to], …] in metres along the way (the coordinate raster() counts in: s0 + the projection) – no centre line there.
  // A way that ends on the middle of another branches off it; where three or more ways end in one point, the two that run most nearly
  // straight on are the through road and the others branch off it. Continuations (two ends in one point) are no junction.
  //   ways: any list; get(w) → { p, stride, n, hw, s0 } (s0: the metres along of the first point, a piece of a longer way). Returns the
  //   number of stretches; each w gets w.ncs (or null) ----
  S.ACUTE = 35; // degrees
  S.acute = (ways, get) => {
    const G = 16,
      cells = new Map(),
      cellOf = (x, y) => Math.floor(x / G) + ',' + Math.floor(y / G),
      add = (k, v) => {
        const L = cells.get(k);
        if (L) L.push(v);
        else cells.set(k, [v]);
      },
      W = ways.map(get),
      ends = [];
    W.forEach((w, wi) => {
      ways[wi].ncs = null;
      const { p, stride, n } = w;
      if (!(n >= 2)) return;
      const c = S.cum(p, stride, n);
      w.L = c[n - 1];
      for (let k = 0; k < n - 1; k++) {
        const ax = p[k * stride],
          ay = p[k * stride + 1],
          bx = p[(k + 1) * stride],
          by = p[(k + 1) * stride + 1];
        const seen = new Set();
        for (let x = Math.floor(Math.min(ax, bx) / G); x <= Math.floor(Math.max(ax, bx) / G); x++)
          for (let y = Math.floor(Math.min(ay, by) / G); y <= Math.floor(Math.max(ay, by) / G); y++) {
            const kk = x + ',' + y;
            if (seen.has(kk)) continue;
            seen.add(kk);
            add(kk, ['s', wi, ax, ay, bx, by]);
          }
      }
      // the two ends, each with the direction away from it along the way (over the first 3 m or more)
      for (const e of [0, 1]) {
        const i0 = e ? n - 1 : 0,
          x = p[i0 * stride],
          y = p[i0 * stride + 1];
        let j = i0,
          dx = 0,
          dy = 0;
        do {
          j += e ? -1 : 1;
          dx = p[j * stride] - x;
          dy = p[j * stride + 1] - y;
        } while (Math.hypot(dx, dy) < 3 && j > 0 && j < n - 1);
        const l = Math.hypot(dx, dy);
        if (l < 1e-3) continue;
        const E = { wi, e, x, y, dx: dx / l, dy: dy / l };
        ends.push(E);
        add(cellOf(x, y), ['e', E]);
      }
    });
    const ang = (ax, ay, bx, by) => (Math.acos(Math.min(1, Math.abs(ax * bx + ay * by))) * 180) / Math.PI;
    let marks = 0;
    const mark = (E, a, hwOther) => {
      const w = W[E.wi],
        L = Math.min(80, Math.max(6, (w.hw + hwOther + 0.6) / Math.sin((Math.max(a, 3) * Math.PI) / 180))),
        s0 = w.s0 || 0,
        iv = E.e ? [s0 + w.L - L, s0 + w.L] : [s0, s0 + L],
        o = ways[E.wi];
      (o.ncs = o.ncs || []).push(iv);
      marks++;
    };
    for (const E of ends) {
      const near = cells.get(cellOf(E.x, E.y)) || [],
        // the other ends in this point (other ways)
        here = near.filter(
          q => q[0] === 'e' && q[1] !== E && q[1].wi !== E.wi && Math.hypot(q[1].x - E.x, q[1].y - E.y) < 0.6
        ),
        at = [E, ...here.map(q => q[1])];
      if (at.length >= 3) {
        // the through road: the pair that runs most nearly straight on (most opposite directions away from the point)
        let best = null;
        for (let i = 0; i < at.length; i++)
          for (let j = i + 1; j < at.length; j++) {
            const d = at[i].dx * at[j].dx + at[i].dy * at[j].dy;
            if (!best || d < best[0]) best = [d, at[i], at[j]];
          }
        if (best[1] === E || best[2] === E) continue;
        // (both directions point away from the point: a sharp angle to either means the two run side by side)
        const a1 = (Math.acos(Math.max(-1, Math.min(1, E.dx * best[1].dx + E.dy * best[1].dy))) * 180) / Math.PI,
          a2 = (Math.acos(Math.max(-1, Math.min(1, E.dx * best[2].dx + E.dy * best[2].dy))) * 180) / Math.PI;
        const am = Math.min(a1, a2);
        if (am < S.ACUTE) mark(E, am, Math.max(W[best[1].wi].hw, W[best[2].wi].hw));
        continue;
      }
      if (at.length === 2) continue; // a continuation (or two ways meeting – no third to run beside)
      // an end on the middle of another way: the segment nearest to it, the angle between the two
      let hit = null;
      for (const q of near) {
        if (q[0] !== 's' || q[1] === E.wi) continue;
        const [, oi, ax, ay, bx, by] = q,
          ux = bx - ax,
          uy = by - ay,
          l2 = ux * ux + uy * uy;
        if (l2 < 1e-6) continue;
        const t = ((E.x - ax) * ux + (E.y - ay) * uy) / l2;
        if (t < -0.02 || t > 1.02) continue;
        const d = Math.hypot(ax + ux * t - E.x, ay + uy * t - E.y);
        if (d > 0.8 || (hit && d >= hit[0])) continue;
        const l = Math.sqrt(l2);
        hit = [d, oi, ang(E.dx, E.dy, ux / l, uy / l)];
      }
      if (hit && hit[2] < S.ACUTE) mark(E, hit[2], W[hit[1]].hw);
    }
    return marks;
  };
  S.clear = D => {
    D.fill(0);
    for (let i = 2; i < D.length; i += 4) D[i] = 128; // R 0 = far from every road, B = centre
  };
  S.raster = (D, W, H, X0, Y0, RES, way) => {
    const enc = v => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v)),
      eK = 255 / S.ERNG,
      lK = 255 / (2 * S.LRNG),
      { p, stride, n, hw, kind, surf, st, noL, noR } = way,
      ncs = way.ncs && way.ncs.length ? way.ncs : null,
      R2 = hw + BAND,
      weit = R2 + 1e-6,
      nc = way.nc || (kind === 3 && (noL || noR)),
      bare = S.code(kind === 3 ? 2 : kind, surf, S.VILLAGE);
    let s0 = way.s0 || 0;
    for (let k = 0; k < n - 1; k++) {
      const ax = p[k * stride],
        ay = p[k * stride + 1],
        bx = p[(k + 1) * stride],
        by = p[(k + 1) * stride + 1],
        L = Math.hypot(bx - ax, by - ay);
      if (L < 1e-3) continue;
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R2 - X0) / RES)),
        i1 = Math.min(W - 1, Math.ceil((Math.max(ax, bx) + R2 - X0) / RES)),
        j0 = Math.max(0, Math.floor((Math.min(ay, by) - R2 - Y0) / RES)),
        j1 = Math.min(H - 1, Math.ceil((Math.max(ay, by) + R2 - Y0) / RES));
      if (i0 > i1 || j0 > j1) {
        s0 += L;
        continue;
      }
      const ux = (bx - ax) / L,
        uy = (by - ay) / L,
        sk = st ? st[k] : 0,
        code = S.code(kind, surf, sk),
        codeL = noL && sk === S.TOWN ? bare : code,
        codeR = noR && sk === S.TOWN ? bare : code;
      for (let j = j0; j <= j1; j++) {
        const py = Y0 + (j + 0.5) * RES - ay;
        for (let i = i0; i <= i1; i++) {
          const px = X0 + (i + 0.5) * RES - ax,
            lat = ux * py - uy * px; // + to the left of the direction of the points
          // (natur-start: farther off the way's line than its band reaches: the exact distance is not needed)
          if (lat > weit || lat < -weit) continue;
          const t = px * ux + py * uy,
            tc = t < 0 ? 0 : t > L ? L : t,
            d = Math.hypot(px - tc * ux, py - tc * uy),
            e = hw - d;
          if (e < -BAND) continue;
          const r8 = enc((e - S.EMIN) * eK),
            q = (j * W + i) * 4;
          if (r8 <= D[q]) continue;
          let off = nc;
          if (!off && ncs) {
            // an acute junction's stretch (S.acute): no centre line there
            const sa = s0 + tc;
            for (let m = 0; m < ncs.length; m++) if (sa >= ncs[m][0] && sa <= ncs[m][1]) off = true;
          }
          const lw = off ? Math.max(Math.abs(lat), S.NC) : lat;
          D[q] = r8;
          D[q + 1] = lat > 0 ? codeL : codeR;
          D[q + 2] = enc(((lw < -S.LRNG ? -S.LRNG : lw > S.LRNG ? S.LRNG : lw) + S.LRNG) * lK);
          D[q + 3] = enc((((s0 + tc) / S.DASH) % 1) * 255) & 255;
        }
      }
      s0 += L;
    }
  };
  // ---- an area into the map: a square, a pedestrian precinct, a car park – { r (its ring: x, y[, z] …), stride, holes (rings),
  // surf }. Inside it the pixel becomes the level kind with the area's surface and the distance to its edge, whatever road crosses it
  // (the area is flush: no kerb, no line on it); beside it the usual rule (the nearest edge wins). Raster the areas after the ways ----
  // (the distance of a pixel to the ring is only needed near the ring: every edge writes into the pixels within reach of it, the
  // inside comes row by row from the crossings – a square of 7,000 m² with 60 corners takes under a millisecond instead of twelve)
  let scratch = new Float32Array(0),
    cross = [];
  S.rasterArea = (D, W, H, X0, Y0, RES, area) => {
    const enc = v => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v)),
      eK = 255 / S.ERNG,
      st = area.stride || 2,
      rings = [area.r].concat(area.holes || []),
      code = S.code(S.LEVEL, area.surf, 0),
      lev0 = S.LEVEL * 6,
      IN = S.ERNG + S.EMIN, // +8 m: further inside the byte is full
      REACH = IN + RES;
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1e9,
      y1 = -1e9;
    for (let i = 0; i < area.r.length; i += st) {
      x0 = Math.min(x0, area.r[i]);
      y0 = Math.min(y0, area.r[i + 1]);
      x1 = Math.max(x1, area.r[i]);
      y1 = Math.max(y1, area.r[i + 1]);
    }
    const i0 = Math.max(0, Math.floor((x0 - BAND - X0) / RES)),
      i1 = Math.min(W - 1, Math.ceil((x1 + BAND - X0) / RES)),
      j0 = Math.max(0, Math.floor((y0 - BAND - Y0) / RES)),
      j1 = Math.min(H - 1, Math.ceil((y1 + BAND - Y0) / RES));
    if (i0 > i1 || j0 > j1) return;
    const w = i1 - i0 + 1,
      h = j1 - j0 + 1;
    if (scratch.length < w * h) scratch = new Float32Array(w * h);
    const d2 = scratch;
    d2.fill(1e9, 0, w * h);
    // the squared distance to the nearest edge, where an edge is within reach
    for (const r of rings) {
      const m = r.length;
      for (let a = 0, b = m - st; a < m; b = a, a += st) {
        const ax = r[a],
          ay = r[a + 1],
          ex = r[b] - ax,
          ey = r[b + 1] - ay,
          l2 = ex * ex + ey * ey,
          a0 = Math.max(i0, Math.floor((Math.min(ax, ax + ex) - REACH - X0) / RES)),
          a1 = Math.min(i1, Math.ceil((Math.max(ax, ax + ex) + REACH - X0) / RES)),
          b0 = Math.max(j0, Math.floor((Math.min(ay, ay + ey) - REACH - Y0) / RES)),
          b1 = Math.min(j1, Math.ceil((Math.max(ay, ay + ey) + REACH - Y0) / RES));
        for (let j = b0; j <= b1; j++) {
          const py = Y0 + (j + 0.5) * RES - ay,
            row = (j - j0) * w - i0;
          for (let i = a0; i <= a1; i++) {
            const px = X0 + (i + 0.5) * RES - ax,
              t = l2 > 1e-9 ? (px * ex + py * ey) / l2 : 0,
              tc = t < 0 ? 0 : t > 1 ? 1 : t,
              dx = px - ex * tc,
              dy = py - ey * tc,
              dd = dx * dx + dy * dy;
            if (dd < d2[row + i]) d2[row + i] = dd;
          }
        }
      }
    }
    for (let j = j0; j <= j1; j++) {
      // where the row of pixel centres crosses the rings: inside between an odd and the next even crossing
      const py = Y0 + (j + 0.5) * RES;
      cross.length = 0;
      for (const r of rings) {
        const m = r.length;
        for (let a = 0, b = m - st; a < m; b = a, a += st) {
          const ay = r[a + 1],
            by = r[b + 1];
          if (ay > py !== by > py) cross.push(((r[b] - r[a]) * (py - ay)) / (by - ay) + r[a]);
        }
      }
      cross.sort((p, q) => p - q);
      let c = 0;
      const row = (j - j0) * w - i0;
      for (let i = i0; i <= i1; i++) {
        const px = X0 + (i + 0.5) * RES;
        while (c < cross.length && cross[c] <= px) c++;
        const dd = d2[row + i],
          inside = c & 1;
        if (dd > 1e8 && !inside) continue; // far outside
        const e = inside ? (dd > 1e8 ? IN : Math.sqrt(dd)) : -Math.sqrt(dd);
        if (e < -BAND) continue;
        const r8 = enc((e - S.EMIN) * eK),
          q = (j * W + i) * 4;
        if (e > 0) {
          const k = D[q + 1] % 60;
          if (k >= lev0 && r8 <= D[q]) continue; // another area, further in
        } else if (r8 <= D[q]) continue;
        D[q] = r8;
        D[q + 1] = code;
        D[q + 2] = 128;
        D[q + 3] = 0;
      }
    }
  };
  // what the map says at (x, y): { e, kind, surf, style, lat } or null beyond 3.9 m of every road
  S.read = (D, W, H, X0, Y0, RES, x, y) => {
    const i = Math.floor((x - X0) / RES),
      j = Math.floor((y - Y0) / RES);
    if (i < 0 || j < 0 || i >= W || j >= H) return null;
    const q = (j * W + i) * 4,
      e = (D[q] / 255) * S.ERNG + S.EMIN;
    if (e < -3.9) return null;
    const c = S.decode(D[q + 1]);
    return { e, kind: c.kind, surf: c.surf, style: c.style, lat: (D[q + 2] / 255) * 2 * S.LRNG - S.LRNG };
  };
  return S;
})();
if (typeof window !== 'undefined') window.STRSTIL = STRSTIL;
