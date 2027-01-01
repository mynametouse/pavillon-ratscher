// ===================== planer: a built thing laid over its photograph (BAUPASST, pure) =====================
// Whoever writes a plan (bau_plan.js) sees what a thing is made of better than how broad it is to the centimetre. The outline cut out of the picture knows that: here the thing is turned,
// put near or far, made broader or deeper, until what one sees of it covers that outline. So it is shown first exactly as the photograph has it.
//   BAUPASST.passe(E, M, { turn, tilt }, { breit, hoch }) → { turn, tilt, f, s, u, v, sx, sz, deckt, vorher }
//     E: what bau_form.js built (a coarse one will do)      M: the outline { b, h, a (0 … 255), x0, y0, x1, y1: where it lies in the picture, 0 … 1 }      breit, hoch: the picture in pixels
//     turn, tilt: from where the picture shows it, degrees       f: how far the picture is stretched (its long side is 1)     s: how tall the thing stands in it     u, v: its middle from the
//     middle of the picture      sx, sz: so much broader and deeper than the plan says (1: as it says)     deckt: how well both cover each other (0 … 1), vorher: with the plan's own measures
//   BAUPASST.gilt(q, { turn, tilt }) → whether that is to be believed: the plan's own view, and how far from it the camera had to go
//   BAUPASST.farben(E, q, M, mats, { breit, hoch, px }) → { name of a material: its colour as the photograph has it }      px: the piece M cuts out, RGBA, M.b × M.h
//   BAUPASST.kamera(q) → { ort, vor, rechts, auf }      rahmen(mass, q, relation) → how much of the picture it fills when it turns
//   BAUPASST.umfang(mass, q) → [x0, y0, x1, y1], the piece of the picture it takes, from its middle
//   BAUPASST.bild(E, q, { breit, hoch }, n) → { nr: which material stands at each point (-1: none), tief, b, h }      seen with the camera q that passe found
export const BAUPASST = (() => {
  const { abs, max, min, sqrt, sin, cos, asin, atan, atan2, exp, log, PI, cbrt, hypot } = Math,
    RAD = PI / 180;
  // all of it in one heap, its middle at 0, its height 1
  function haufen({ L, box }) {
    const n = L.reduce((s, t) => s + t.pos.length, 0),
      m = L.reduce((s, t) => s + t.idx.length, 0),
      P = new Float32Array(n),
      I = new Uint32Array(m),
      T = new Uint8Array(m / 3),
      h = box[4] - box[1],
      c = [0, 1, 2].map(e => (box[e] + box[e + 3]) / 2);
    let o = 0,
      k = 0;
    L.forEach(({ pos, idx }, nr) => {
      for (let i = 0; i < pos.length; i++) P[o + i] = (pos[i] - c[i % 3]) / h;
      for (let i = 0; i < idx.length; i++) I[k + i] = idx[i] + o / 3;
      T.fill(nr, k / 3, (k + idx.length) / 3);
      o += pos.length;
      k += idx.length;
    });
    // (what belongs together in the picture: the same material, looking to the same side)
    const R = new Uint16Array(m / 3);
    for (let t = 0; t < m; t += 3) {
      const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3],
        [ux, uy, uz] = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]],
        [vx, vy, vz] = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]],
        q = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx],
        e = abs(q[0]) > abs(q[1]) ? (abs(q[0]) > abs(q[2]) ? 0 : 2) : abs(q[1]) > abs(q[2]) ? 1 : 2;
      R[t / 3] = T[t / 3] * 6 + e * 2 + (q[e] > 0 ? 1 : 0);
    }
    return { P, I, T, R, teile: L.length, Q: new Float32Array(n), h, y0: box[1], aussen: aussen(P) };
  }
  // its outermost points, to all sides: they say how much room it takes in the picture
  const RICHTUNG = Array.from({ length: 64 }, (_, i) => {
    const y = 1 - (2 * i + 1) / 64,
      r = sqrt(1 - y * y),
      w = i * PI * (3 - sqrt(5));
    return [r * cos(w), y, r * sin(w)];
  });
  function aussen(P) {
    const X = new Set();
    for (const [a, b, c] of RICHTUNG) {
      let [w, k] = [-Infinity, 0];
      for (let i = 0; i < P.length; i += 3) {
        const d = a * P[i] + b * P[i + 1] + c * P[i + 2];
        if (d > w) ((w = d), (k = i));
      }
      X.add(k);
    }
    const A = Float32Array.from([...X].flatMap(k => [P[k], P[k + 1], P[k + 2]]));
    return { P: A, Q: new Float32Array(A.length) };
  }
  // [left, top, right, bottom] of it in the picture
  function raum(H, q) {
    const Q = wirf(H.aussen, q);
    let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9];
    for (let i = 0; i < Q.length; i += 3) ((x0 = min(x0, Q[i])), (x1 = max(x1, Q[i])), (y0 = min(y0, Q[i + 1])), (y1 = max(y1, Q[i + 1]))); // prettier-ignore
    return [x0, y0, x1, y1];
  }
  // a camera that stands upright, looks anywhere, and has the thing's middle at u, v of its picture      (from the middle of the thing, its height 1)
  function kamera({ turn, tilt, f, s, u, v }) {
    const a = u / f,
      b = v / f,
      n = sqrt(1 + a * a + b * b),
      D = f / s,
      [sT, cT, sE, cE] = [sin(turn * RAD), cos(turn * RAD), sin(tilt * RAD), cos(tilt * RAD)],
      th = atan(b) + asin(max(-1, min(1, (-n * sE) / sqrt(1 + b * b)))),
      [st, ct] = [sin(th), cos(th)],
      d = atan2(a, ct + b * st),
      // (level: towards the thing, then turned back by d, so that it lies where it lies)
      [wx, wz] = [-sT, -cT],
      [hx, hz] = [cos(d) * wx + sin(d) * wz, cos(d) * wz - sin(d) * wx];
    return { ort: [D * sT * cE, D * sE, D * cT * cE], vor: [hx * ct, st, hz * ct], rechts: [-hz, 0, hx], auf: [-hx * st, ct, -hz * st] }; // prettier-ignore
  }
  // where every point of it lies in the picture (its long side 1, its middle 0, downwards), and how far away
  function wirf({ P, Q }, q) {
    const { f, sx = 1, sz = 1, k0 = 0, k1 = 0 } = q,
      { ort: C, vor: F, rechts: R, auf: U } = kamera(q),
      biegt = k0 > 0 && k1 > 0 && k0 !== k1;
    for (let i = 0; i < P.length; i += 3) {
      const t0 = P[i + 1] + 0.5,
        x = P[i] * sx - C[0],
        y = (biegt ? (t0 < k0 ? (t0 * k1) / k0 : 1 - ((1 - t0) * (1 - k1)) / (1 - k0)) - 0.5 : P[i + 1]) - C[1],
        z = P[i + 2] * sz - C[2],
        t = max(1e-3, x * F[0] + y * F[1] + z * F[2]);
      Q[i] = (f * (x * R[0] + z * R[2])) / t;
      Q[i + 1] = (-f * (x * U[0] + y * U[1] + z * U[2])) / t;
      Q[i + 2] = t;
    }
    return Q;
  }
  // which points of a field it covers      F: { b, h, x, y: its corner, k: points per length }
  function male({ Q, I }, F, aus, tief, T) {
    aus.fill(tief ? -1 : 0);
    if (tief) tief.fill(Infinity);
    const { b, h, x, y, k } = F;
    for (let t = 0; t < I.length; t += 3) {
      const A = I[t] * 3,
        B = I[t + 1] * 3,
        C = I[t + 2] * 3,
        ax = (Q[A] - x) * k - 0.5,
        ay = (Q[A + 1] - y) * k - 0.5,
        bx = (Q[B] - x) * k - 0.5,
        by = (Q[B + 1] - y) * k - 0.5,
        cx = (Q[C] - x) * k - 0.5,
        cy = (Q[C + 1] - y) * k - 0.5,
        x0 = max(0, Math.ceil(min(ax, bx, cx))),
        x1 = min(b - 1, Math.floor(max(ax, bx, cx))),
        y0 = max(0, Math.ceil(min(ay, by, cy))),
        y1 = min(h - 1, Math.floor(max(ay, by, cy)));
      if (x0 > x1 || y0 > y1) continue;
      const g = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (abs(g) < 1e-9) continue;
      for (let j = y0; j <= y1; j++)
        for (let i = x0; i <= x1; i++) {
          const p = ((bx - i) * (cy - j) - (by - j) * (cx - i)) / g,
            q = ((cx - i) * (ay - j) - (cy - j) * (ax - i)) / g;
          if (p < 0 || q < 0 || p + q > 1) continue;
          if (!tief) {
            aus[j * b + i] = 1;
            continue;
          }
          const z = p * Q[A + 2] + q * Q[B + 2] + (1 - p - q) * Q[C + 2];
          if (z < tief[j * b + i]) ((tief[j * b + i] = z), (aus[j * b + i] = T[t / 3]));
        }
    }
    return aus;
  }
  // softened over r points: thin legs that stand a little beside each other are near, and not as good as nothing
  function weich(A, b, h, r, zwei) {
    if (!r) return A;
    for (let z = 0; z < 2; z++) {
      for (let j = 0; j < h; j++) {
        let s = 0;
        for (let i = -r; i < b; i++) {
          if (i + r < b) s += A[j * b + i + r];
          if (i - r - 1 >= 0) s -= A[j * b + i - r - 1];
          if (i >= 0) zwei[j * b + i] = s / (2 * r + 1);
        }
      }
      for (let i = 0; i < b; i++) {
        let s = 0;
        for (let j = -r; j < h; j++) {
          if (j + r < h) s += zwei[(j + r) * b + i];
          if (j - r - 1 >= 0) s -= zwei[(j - r - 1) * b + i];
          if (j >= 0) A[j * b + i] = s / (2 * r + 1);
        }
      }
    }
    return A;
  }
  // the outline as a field of n points, with some room around it; outside of the picture nobody knows
  function feld(M, breit, hoch, n, weit = 0, px = null) {
    const l = max(breit, hoch),
      [w, h] = [breit / l, hoch / l],
      [bx, by] = [(M.x1 - M.x0) * w, (M.y1 - M.y0) * h],
      r = 0.16 * max(bx, by),
      k = n / (max(bx, by) + 2 * r),
      F = { b: Math.round((bx + 2 * r) * k), h: Math.round((by + 2 * r) * k), x: M.x0 * w - w / 2 - r, y: M.y0 * h - h / 2 - r, k }, // prettier-ignore
      A = new Float32Array(F.b * F.h),
      C = px && new Float32Array(F.b * F.h * 3),
      W = new Uint8Array(F.b * F.h);
    for (let j = 0; j < F.h; j++)
      for (let i = 0; i < F.b; i++) {
        const u = F.x + (i + 0.5) / k + w / 2,
          v = F.y + (j + 0.5) / k + h / 2;
        W[j * F.b + i] = u >= 0 && u <= w && v >= 0 && v <= h ? 1 : 0;
        // (the mean of what lies under this point)
        const x0 = ((u - 0.5 / k) / w - M.x0) / (M.x1 - M.x0),
          x1 = ((u + 0.5 / k) / w - M.x0) / (M.x1 - M.x0),
          y0 = ((v - 0.5 / k) / h - M.y0) / (M.y1 - M.y0),
          y1 = ((v + 0.5 / k) / h - M.y0) / (M.y1 - M.y0),
          i0 = Math.floor(x0 * M.b),
          i1 = max(i0 + 1, Math.round(x1 * M.b)),
          j0 = Math.floor(y0 * M.h),
          j1 = max(j0 + 1, Math.round(y1 * M.h));
        let s = 0,
          z = 0;
        for (let q = j0; q < j1; q++)
          for (let p = i0; p < i1; p++) {
            z++;
            if (p < 0 || p >= M.b || q < 0 || q >= M.h) continue;
            s += M.a[q * M.b + p];
            if (C) for (let e = 0; e < 3; e++) C[(j * F.b + i) * 3 + e] += px[(q * M.b + p) * 4 + e] / 255;
          }
        if (C && z) for (let e = 0; e < 3; e++) C[(j * F.b + i) * 3 + e] /= z;
        A[j * F.b + i] = z ? s / z / 255 : 0;
      }
    const zwei = new Float32Array(F.b * F.h);
    return {
      ...F,
      weit,
      A: weich(A, F.b, F.h, weit, zwei),
      W,
      C,
      S: new Float32Array(F.b * F.h),
      nr: new Int16Array(F.b * F.h),
      tief: new Float32Array(F.b * F.h),
      zwei,
    };
  }
  function deckung(H, q, F) {
    wirf(H, q);
    const { A, W, weit } = F,
      S = weich(male(H, F, F.S), F.b, F.h, weit, F.zwei);
    let u = 0,
      v = 1e-9;
    for (let i = 0; i < S.length; i++) {
      if (!W[i]) continue;
      u += min(S[i], A[i]);
      v += max(S[i], A[i]);
    }
    return u / v;
  }
  // how much of the picture's colours the built thing explains (0 … 1): where it changes its material or turns a corner, the picture should change its colour, and nowhere else
  function erklaert(H, F) {
    const { A, C, b, h } = F,
      S = male(H, F, F.nr, F.tief, H.R),
      n = H.teile * 6,
      Z = F.Z && F.Z.length === n * 5 ? F.Z.fill(0) : (F.Z = new Float64Array(n * 5));
    let g = 0,
      q = 0;
    const s = [0, 0, 0];
    for (let i = 0; i < b * h; i++) {
      const k = S[i];
      if (k < 0 || A[i] < 0.5) continue;
      g++;
      Z[k * 5]++;
      for (let e = 0; e < 3; e++) {
        const v = C[i * 3 + e];
        Z[k * 5 + 1 + e] += v;
        s[e] += v;
        Z[k * 5 + 4] += v * v;
        q += v * v;
      }
    }
    if (g < 30) return 0;
    const alle = q - (s[0] * s[0] + s[1] * s[1] + s[2] * s[2]) / g;
    let drin = 0;
    for (let k = 0; k < n * 5; k += 5) if (Z[k]) drin += Z[k + 4] - (Z[k + 1] ** 2 + Z[k + 2] ** 2 + Z[k + 3] ** 2) / Z[k]; // prettier-ignore
    return alle > 1e-9 ? 1 - drin / alle : 0;
  }
  // downhill without a slope (Nelder and Mead)
  function bergab(f, x, schritt, zug) {
    const n = x.length,
      P = [x, ...x.map((_, i) => x.map((v, j) => v + (i === j ? schritt[i] : 0)))].map(p => ({ p, w: f(p) })),
      an = (a, b, t) => a.map((v, i) => v + t * (b[i] - v));
    for (let z = n + 1; z < zug;) {
      P.sort((a, b) => a.w - b.w);
      if (P[n].w - P[0].w < 1e-4) break;
      const m = x.map((_, i) => P.slice(0, n).reduce((s, q) => s + q.p[i], 0) / n),
        r = an(m, P[n].p, -1),
        wr = f(r);
      z++;
      if (wr < P[0].w) {
        const e = an(m, P[n].p, -2),
          we = f(e);
        z++;
        P[n] = we < wr ? { p: e, w: we } : { p: r, w: wr };
      } else if (wr < P[n - 1].w) P[n] = { p: r, w: wr };
      else {
        const k = an(m, wr < P[n].w ? r : P[n].p, 0.5),
          wk = f(k);
        z++;
        if (wk < min(wr, P[n].w)) P[n] = { p: k, w: wk };
        else for (let i = 1; i <= n; i++) ((P[i].p = an(P[0].p, P[i].p, 0.5)), (P[i].w = f(P[i].p)), z++);
      }
    }
    return P.sort((a, b) => a.w - b.w)[0];
  }
  // as large and where the outline is, whatever the rest
  function lege(H, q, M, breit, hoch) {
    const l = max(breit, hoch),
      [w, h] = [breit / l, hoch / l],
      R = [M.x0 * w - w / 2, M.y0 * h - h / 2, M.x1 * w - w / 2, M.y1 * h - h / 2];
    let p = { ...q, u: (R[0] + R[2]) / 2, v: (R[1] + R[3]) / 2, s: R[3] - R[1] };
    for (let z = 0; z < 4; z++) {
      const [x0, y0, x1, y1] = raum(H, p);
      const g = sqrt(((R[2] - R[0]) * (R[3] - R[1])) / max(1e-9, (x1 - x0) * (y1 - y0)));
      p = {
        ...p,
        s: min(p.s * g, 0.8 * p.f),
        u: p.u + (R[0] + R[2] - x0 - x1) / 2,
        v: p.v + (R[1] + R[3] - y0 - y1) / 2,
      };
    }
    return p;
  }
  const NAMEN = ['turn', 'tilt', 'f', 's', 'u', 'v', 'sx', 'sz'],
    GERADE = new Set(['turn', 'tilt', 'u', 'v']);
  function passe(
    E,
    M,
    { turn = -30, tilt = 12, f = 1.1 } = {},
    { breit, hoch, px },
    { frei = true, n = 96, farbe = 0.5 } = {}
  ) {
    const H = haufen(E),
      F = [feld(M, breit, hoch, Math.round(n * 0.56), 3), feld(M, breit, hoch, Math.round(n * 0.75), 1, px), feld(M, breit, hoch, n, 0, px)], // prettier-ignore
      guete = (q, F) => deckung(H, q, F) + (F.C ? farbe * erklaert(H, F) : 0),
      gross = max(M.x1 - M.x0, M.y1 - M.y0),
      // what is likely: the one who wrote the plan has looked, too
      // (left and right are easily mixed up)
      fort = w => min(abs(w - turn), abs(w + turn) + 14),
      lastet = q => 0.006 * ((fort(q.turn) / 14) ** 2 + ((q.tilt - tilt) / 9) ** 2 + (log(q.f / f) / 0.5) ** 2 + (log(q.sx) / 0.14) ** 2 + (log(q.sz) / 0.18) ** 2), // prettier-ignore
      lies = (p, fest) => {
        const q = { ...fest };
        p.forEach((v, i) => (q[NAMEN[i]] = GERADE.has(NAMEN[i]) ? v : exp(v)));
        q.tilt = max(-12, min(88, q.tilt));
        q.sx = max(0.6, min(1.6, q.sx));
        q.sz = max(0.55, min(1.8, q.sz));
        return q;
      },
      suche = (q, F, m, weit, zuege) => {
        const schritt = [8, 4, 0.25, 0.06, 0.04 * gross, 0.04 * gross, 0.1, 0.13].slice(0, m).map(v => v * weit),
          b = bergab(p => 1 - guete(lies(p, q), F) + lastet(lies(p, q)), NAMEN.slice(0, m).map(k => (GERADE.has(k) ? q[k] : log(q[k]))), schritt, zuege); // prettier-ignore
        return { ...lies(b.p, q), w: b.w };
      },
      anfang = (d, s) => lege(H, { turn: turn + d, tilt, f, sx: s, sz: s }, M, breit, hoch),
      // (how much broader the outline is than what the plan says, seen from there)
      breiter = q => {
        let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9];
        const Q = wirf(H, q);
        for (let i = 0; i < Q.length; i += 3) ((x0 = min(x0, Q[i])), (x1 = max(x1, Q[i])), (y0 = min(y0, Q[i + 1])), (y1 = max(y1, Q[i + 1]))); // prettier-ignore
        return max(0.7, min(1.45, (((M.x1 - M.x0) * breit) / ((M.y1 - M.y0) * hoch)) * ((y1 - y0) / (x1 - x0))));
      },
      // from rough to exact
      weg = m => {
        let L = [];
        for (const d of abs(turn) > 12 ? [0, -16, 16, -2 * turn] : [0, -16, 16])
          for (const s of m > 6 ? [1, breiter(anfang(d, 1))] : [1]) L.push(suche(anfang(d, s), F[0], m, 1, 110));
        L = L.sort((a, b) => a.w - b.w).slice(0, 2).map(q => suche(q, F[1], m, 0.6, 130)).sort((a, b) => a.w - b.w); // prettier-ignore
        const q = suche(L[0], F[2], m, 0.35, 260);
        return { ...q, deckt: deckung(H, q, F[2]), erklaert: px ? erklaert(H, F[2]) : 0 };
      };
    const fest = weg(6),
      q = frei ? weg(8) : fest,
      // (other measures than the plan's only where they really fit better)
      { w, ...aus } = q.deckt + farbe * q.erklaert > fest.deckt + farbe * fest.erklaert + 0.012 ? q : fest;
    return { ...aus, vorher: fest.deckt };
  }

  // is it to be believed? Whoever wrote the plan has seen all of the picture, the outline may be a part of the thing only, such as the bench of a swing without its frame: the whole swing
  // covers that, too, but only from somewhere else, from far above for instance. So the further the camera had to go, the better both have to cover each other
  function gilt({ turn, tilt, deckt }, view) {
    const w = Math.hypot(min(abs(turn - view.turn), abs(turn + view.turn)) / 16, (tilt - view.tilt) / 9);
    return deckt > 0.45 + 0.4 * max(0, w - 1);
  }

  // ---------------- a thing nobody has written a plan for: our own patterns, one after the other ----------------
  // where the picture changes its colour, across and downwards: the strongest fifth of it, inside the outline only (the outline itself is counted already)
  function kanten(F) {
    const { b, h, A, C } = F,
      n = b * h,
      G = [new Float32Array(n), new Float32Array(n)],
      drin = new Uint8Array(n),
      alle = [];
    for (let j = 1; j < h - 1; j++)
      for (let i = 1; i < b - 1; i++) {
        const k = j * b + i;
        if (min(A[k], A[k - 1], A[k + 1], A[k - b], A[k + b]) < 0.6) continue;
        drin[k] = 1;
        for (const [z, o] of [[0, 1], [1, b]]) {
          let g = 0;
          for (let e = 0; e < 3; e++) g += (sqrt(C[(k + o) * 3 + e]) - sqrt(C[(k - o) * 3 + e])) ** 2;
          G[z][k] = sqrt(g);
          alle.push(G[z][k]);
        }
      } // prettier-ignore
    const ab = alle.length ? max(0.03, alle.sort((p, q) => p - q)[Math.floor(alle.length * 0.8)]) : 1;
    return { drin, n: alle.length / 2, E: G.map(g => duenn(g, ab, b, h, g === G[0] ? 1 : b)) };
  }
  // the crest of every edge (one point broad), and the same a point broader to both sides
  function duenn(g, ab, b, h, o) {
    const n = b * h,
      kamm = new Uint8Array(n);
    for (let k = o; k < n - o; k++) kamm[k] = g[k] >= ab && g[k] >= g[k - o] && g[k] > g[k + o] ? 1 : 0;
    return { kamm, breit: breiter(kamm, n, o) };
  }
  function breiter(K, n, o) {
    const B = new Uint8Array(n);
    for (let k = o; k < n - o; k++) B[k] = K[k] | K[k - o] | K[k + o];
    return B;
  }
  // do the edges of the built thing lie where the picture has some, and the picture's where the thing has some? 0: no better than by chance, 1: all of them
  // (the field holds what erklaert has just drawn: F.nr, F.tief)
  function kantig(F) {
    const { b, h, nr, tief, K } = F,
      n = b * h;
    if (!K || K.n < 60) return 0;
    let s = 0;
    for (const z of [0, 1]) {
      const o = z ? b : 1,
        R = new Uint8Array(n),
        { kamm, breit } = K.E[z];
      let [r, rt, f, ft, d, db] = [0, 0, 0, 0, 0, 0];
      for (let k = 0; k < n - o; k++) if (K.drin[k] && (nr[k] !== nr[k + o] || (nr[k] >= 0 && abs(tief[k] - tief[k + o]) > 0.035 * tief[k]))) R[k] = 1; // prettier-ignore
      const RB = breiter(R, n, o);
      for (let k = 0; k < n; k++) {
        if (!K.drin[k]) continue;
        ((d += breit[k]), (db += RB[k]));
        if (R[k]) (r++, (rt += breit[k]));
        if (kamm[k]) (f++, (ft += RB[k]));
      }
      const p = r > 3 ? max(0, (rt / r - d / K.n) / (1 - d / K.n + 1e-6)) : 0,
        q = f > 3 ? max(0, (ft / f - db / K.n) / (1 - db / K.n + 1e-6)) : 0;
      s += p + q > 0 ? (2 * p * q) / (p + q) : 0;
    }
    return s / 2;
  }
  // which way the lines run in it: slats across or upright, a brace, a lattice. How many there are and where exactly each one lies hardly ever fits, the way they run does
  //   gruen: which of its materials are leaves (they run anyhow)      → −1 … 1: against each other … just the same (0: nothing runs in it, or nothing is to be said)
  const ZELLE = 9;
  // (what lies inside of it, its openings too, two points away from its edge)
  function innen(da, b, h) {
    const oben = new Uint8Array(b),
      V = new Uint8Array(b * h),
      I = new Uint8Array(b * h);
    for (let j = 0; j < h; j++) {
      let l = 0,
        r = b - 1;
      while (l < b && !da(j * b + l)) l++;
      while (r > l && !da(j * b + r)) r--;
      for (let i = l; i <= r; i++) if (da(j * b + i)) oben[i] = V[j * b + i] = 1; else if (oben[i]) V[j * b + i] = 1; // prettier-ignore
    }
    for (let j = 2; j < h - 2; j++)
      for (let i = 2; i < b - 2; i++) {
        const k = j * b + i;
        if (V[k] && V[k - 2] && V[k + 2] && V[k - 2 * b] && V[k + 2 * b]) I[k] = 1;
      }
    return I;
  }
  // (in every cell: how strongly it changes there, and across which direction – as an arrow of twice the angle, so that up and down are one)
  function lauf(g, I, { b, h }) {
    const [m, n] = [Math.ceil(b / ZELLE), Math.ceil(h / ZELLE)],
      L = new Float32Array(m * n * 3),
      Z = new Uint16Array(m * n);
    for (let j = 1; j < h - 1; j++)
      for (let i = 1; i < b - 1; i++) {
        const k = j * b + i;
        if (!I[k]) continue;
        const [x, y] = g(k),
          c = ((j / ZELLE) | 0) * m + ((i / ZELLE) | 0);
        ((L[c * 3] += x * x - y * y), (L[c * 3 + 1] += 2 * x * y), (L[c * 3 + 2] += x * x + y * y), Z[c]++);
      }
    const E = [];
    for (let c = 0; c < m * n; c++) {
      if (Z[c] < (ZELLE * ZELLE) / 4) Z[c] = 0;
      else E.push(L[c * 3 + 2] / Z[c]);
    }
    const ab = E.length ? max(1e-6, E.sort((p, q) => p - q)[Math.floor(E.length * 0.7)]) : 1;
    for (let c = 0; c < m * n; c++) {
      if (!Z[c]) continue;
      const e = L[c * 3 + 2] / Z[c],
        w = e > 1e-9 ? min(1, e / ab) / L[c * 3 + 2] : 0;
      ((L[c * 3] *= w), (L[c * 3 + 1] *= w));
    }
    return { L, Z };
  }
  function strich(H, q, F, gruen = []) {
    const { b, h, A, C } = F,
      hell = k => 0.3 * C[k * 3] + 0.59 * C[k * 3 + 1] + 0.11 * C[k * 3 + 2];
    F.lauf = F.lauf || lauf(k => [hell(k + 1) - hell(k - 1), hell(k + b) - hell(k - b)], innen(k => A[k] > 0.5, b, h), F); // prettier-ignore
    wirf(H, q);
    const S = male(H, F, F.nr, F.tief, H.R),
      T = F.tief,
      ton = k => (S[k] < 0 ? 0 : 0.4 + 0.6 * ((S[k] * 0.618) % 1)),
      weit = (k, l) => (S[k] < 0 && S[l] < 0 ? 0 : S[k] < 0 ? 1 : S[l] < 0 ? -1 : max(-1, min(1, (T[k] - T[l]) / (0.05 * T[k])))), // prettier-ignore
      B = lauf(k => [ton(k + 1) - ton(k - 1) + weit(k - 1, k + 1), ton(k + b) - ton(k - b) + weit(k - b, k + b)], innen(k => S[k] >= 0, b, h).map((v, k) => (v && !(S[k] >= 0 && gruen[(S[k] / 6) | 0]) ? 1 : 0)), F); // prettier-ignore
    // (cell by cell: so two variants differ by no more than the cells in which they do. What runs in the picture is never as clear as what is built: half as much)
    let [s, p] = [0, 0];
    for (let c = 0; c < B.Z.length; c++) {
      if (!F.lauf.Z[c]) continue;
      const [u, v] = [F.lauf.L[c * 3], F.lauf.L[c * 3 + 1]],
        [x, y] = B.Z[c] ? [B.L[c * 3] / 2, B.L[c * 3 + 1] / 2] : [0, 0];
      ((s += 2 * (u * x + v * y) - x * x - y * y), (p += u * u + v * v));
    }
    return p < 0.3 ? 0 : max(-1, s / p);
  }
  // how many there are in a row: slats, pales, rafters. The picture is read along the row, as it lies there, and what comes again and again is counted
  //   R: { von, schritt: the middle of the first and the way to the next, halb: from the middle of one to its end, n: how many the plan has, voll: how much of a step one of them takes }, its
  //   height 1, its middle 0      → { n, voll: how much of a step one takes in the picture, klar: how much of all that changes along the row is this one wave, 0 … 1 }, or null: too small, too
  //   far round the corner
  function zaehle({ von, schritt, halb, n: n0, voll }, q, { M, breit, hoch, px }) {
    const l = max(breit, hoch),
      [w, h] = [breit / l, hoch / l],
      [N, K] = [192, 13],
      P = new Float32Array(N * K * 3),
      weit = n0 - 1 + voll;
    for (let i = 0; i < N; i++)
      for (let j = 0; j < K; j++)
        for (let e = 0; e < 3; e++)
          P[(i * K + j) * 3 + e] = von[e] + schritt[e] * ((weit * (i + 0.5)) / N - voll / 2) + halb[e] * 0.8 * ((2 * j) / (K - 1) - 1); // prettier-ignore
    const Q = wirf({ P, Q: new Float32Array(P.length) }, q),
      x = k => (((Q[k * 3] + w / 2) / w - M.x0) / (M.x1 - M.x0)) * M.b,
      y = k => (((Q[k * 3 + 1] + h / 2) / h - M.y0) / (M.y1 - M.y0)) * M.h,
      mitten = (N * K - K) | 0,
      lang = hypot(x(mitten) - x(0), y(mitten) - y(0)),
      // (red, green, blue, and whether it was cut out: a mean over the length of the slat)
      Y = [[], [], [], []],
      T = [];
    if (lang < 5 * n0 * 0.6) return null;
    for (let i = 0; i < N; i++) {
      const s = [0, 0, 0, 0];
      let m = 0;
      for (let k = i * K; k < i * K + K; k++) {
        const [a, b] = [Math.floor(x(k)), Math.floor(y(k))];
        if (a < 0 || b < 0 || a >= M.b || b >= M.h) continue;
        for (let e = 0; e < 3; e++) s[e] += px[(b * M.b + a) * 4 + e] / 255;
        ((s[3] += (0.35 * M.a[b * M.b + a]) / 255), m++);
      }
      if (m < 0.4 * K) continue;
      (T.push((i + 0.5) / N - 0.5), s.forEach((v, e) => Y[e].push(v / m)));
    }
    if (T.length < 0.6 * N) return null;
    // (lighter to one side, or in its middle: that is no row)
    let alle = 0;
    for (const L of Y) {
      const g = ausgleich(T, L, t => [1, t, t * t]);
      for (let i = 0; i < L.length; i++) ((L[i] -= g[0] + g[1] * T[i] + g[2] * T[i] * T[i]), (alle += L[i] * L[i]));
    }
    if (sqrt(alle / T.length) < 0.03) return null;
    const S = 0.1,
      von0 = 1.8,
      W = [];
    for (let f = von0; f < min(36, lang / 4); f += S) {
      const c = T.map(t => cos(2 * PI * f * t)),
        d = T.map(t => sin(2 * PI * f * t));
      let [cc, dd, cd] = [1e-9, 1e-9, 0];
      for (let i = 0; i < T.length; i++) ((cc += c[i] * c[i]), (dd += d[i] * d[i]), (cd += c[i] * d[i]));
      let v = 0;
      for (const L of Y) {
        let [a, b] = [0, 0];
        for (let i = 0; i < T.length; i++) ((a += L[i] * c[i]), (b += L[i] * d[i]));
        v += (a * a * dd + b * b * cc - 2 * a * b * cd) / max(1e-9, cc * dd - cd * cd);
      }
      W.push(v / alle);
    }
    // (narrow gaps make a wave with others on top of it, twice and three times as fast)
    const da = f => W[Math.round((f - von0) / S)] || 0;
    let best = [0, 0];
    for (let i = 0; i < W.length; i++) {
      const f = von0 + i * S,
        v = W[i] + 0.5 * da(2 * f) + 0.25 * da(3 * f);
      if (v > best[1]) best = [f, v, W[i]];
    }
    const n = Math.round(best[0] + 1 - min(0.85, voll));
    return n > 2 && best[2] > 0.3 ? { n, klar: best[1], voll: anteil(T, Y, best[0]) } : null;
  }
  // one step of the row, all of them laid on top of each other: how much of it is the slat, how much the gap. The slat is where the thing was cut out; where that does not tell, the broader one
  function anteil(T, Y, f) {
    const B = 24,
      S = Y.map(() => new Float64Array(B)),
      N = new Float64Array(B);
    T.forEach((t, i) => {
      const u = f * t + 64,
        b = ((u - Math.floor(u)) * B) | 0;
      (N[b]++, S.forEach((R, e) => (R[b] += Y[e][i])));
    });
    S.forEach(R => R.forEach((_, b) => (R[b] /= N[b] || 1)));
    // (what changes most on the way from one to the next)
    const spanne = R => max(...R) - min(...R),
      G = S.map(spanne),
      e = G.indexOf(max(...G)),
      m = (max(...S[e]) + min(...S[e])) / 2,
      hell = [...S[e]].map(v => v > m),
      d = hell.reduce((s, v, b) => s + (v ? S[3][b] : 0), 0) / max(1, hell.filter(Boolean).length) - hell.reduce((s, v, b) => s + (v ? 0 : S[3][b]), 0) / max(1, hell.filter(v => !v).length), // prettier-ignore
      teil = hell.filter(Boolean).length / B,
      latte = abs(d) > 0.05 ? (d > 0 ? teil : 1 - teil) : max(teil, 1 - teil);
    return max(0.25, min(0.92, latte));
  }
  // (a line, a bend: through these points as near as it goes)
  function ausgleich(T, L, f) {
    const n = f(0).length,
      A = Array.from({ length: n }, () => new Float64Array(n + 1));
    T.forEach((t, i) => {
      const X = f(t);
      for (let a = 0; a < n; a++) {
        for (let b = 0; b < n; b++) A[a][b] += X[a] * X[b];
        A[a][n] += X[a] * L[i];
      }
    });
    for (let a = 0; a < n; a++)
      for (let z = 0; z < n; z++) {
        if (z === a || abs(A[a][a]) < 1e-9) continue;
        const g = A[z][a] / A[a][a];
        for (let b = a; b <= n; b++) A[z][b] -= g * A[a][b];
      }
    return A.map((R, a) => (abs(R[a]) < 1e-9 ? 0 : R[n] / R[a]));
  }
  // the outline made ready for that, from rough to exact
  function platz(M, { breit, hoch, px }) {
    const F = [feld(M, breit, hoch, 40, 2), feld(M, breit, hoch, 54, 2, px), feld(M, breit, hoch, 84, 1, px), feld(M, breit, hoch, 120, 0, px)]; // prettier-ignore
    for (const f of F.slice(1)) f.K = kanten(f);
    return { M, breit, hoch, px, F, gross: max(M.x1 - M.x0, M.y1 - M.y0) };
  }
  // where one looks through between its parts: something of it above, to the left and to the right
  function zwischen(S, b, h) {
    const Z = new Uint8Array(b * h),
      oben = new Uint8Array(b);
    for (let j = 0; j < h; j++) {
      let l = 0,
        r = b - 1;
      while (l < b && !S[j * b + l]) l++;
      while (r > l && !S[j * b + r]) r--;
      for (let i = 0; i < b; i++) {
        const k = j * b + i;
        if (S[k]) oben[i] = 1;
        else if (oben[i] && i > l && i < r) Z[k] = 1;
      }
    }
    return Z;
  }
  // how well it covers the outline, when it is a thing one can look through: between its posts and its slats the cut is closed now and then, and open at other times. That hardly counts
  function offen(H, q, F) {
    wirf(H, q);
    const { A, W, b, h, weit } = F,
      n = b * h,
      S = male(H, F, F.S),
      Z = (F.zu = F.zu || new Uint8Array(n)),
      oben = new Uint8Array(b);
    for (let j = 0; j < h; j++) {
      let l = 0,
        r = b - 1;
      while (l < b && !S[j * b + l]) l++;
      while (r > l && !S[j * b + r]) r--;
      for (let i = 0; i < b; i++) {
        const k = j * b + i;
        if (S[k]) oben[i] = 1;
        Z[k] = !S[k] && oben[i] && i > l && i < r ? 1 : 0;
      }
    }
    weich(S, b, h, weit, F.zwei);
    let u = 0,
      v = 1e-9;
    for (let k = 0; k < n; k++) {
      if (!W[k]) continue;
      const g = Z[k] ? 0.15 : 1;
      u += g * min(S[k], A[k]);
      v += g * max(S[k], A[k]);
    }
    return u / v;
  }
  // how good it lies there: { deckt, erklaert, kanten, gut: all three together }
  function guete(H, q, F) {
    const deckt = offen(H, q, F),
      e = F.C ? erklaert(H, F) : 0,
      k = F.K ? kantig(F) : 0;
    return { deckt, erklaert: e, kanten: k, gut: deckt + 0.4 * e + 0.45 * k };
  }
  // (what is round or square stays so, as broad as it may be: looking at it once nobody sees its depth)
  const gleich = H => (H.um <= 20 ? 0 : H.um <= 90 ? 0.07 : null);
  // so much broader, or deeper, or both, that it is as broad for its height as the outline is
  function gestreckt(H, q, M, breit, hoch) {
    const soll = log(((M.x1 - M.x0) * breit) / ((M.y1 - M.y0) * hoch)),
      wie = p => {
        const [x0, y0, x1, y1] = raum(H, p);
        return log((x1 - x0) / (y1 - y0)) - soll;
      },
      L = [];
    for (const [a, b] of gleich(H) === null ? [[1, 1], [1, 0], [0, 1]] : [[1, 1]]) {
      const mit = e => ({ ...q, sx: q.sx * exp(a * e), sz: q.sz * exp(b * e) });
      let [u, o] = [-0.6, 0.6];
      if (wie(mit(u)) > 0) o = u;
      else if (wie(mit(o)) < 0) u = o;
      else for (let z = 0; z < 7; z++) wie(mit((u + o) / 2)) > 0 ? (o = (u + o) / 2) : (u = (u + o) / 2);
      L.push(mit((u + o) / 2));
    } // prettier-ignore
    // (seen from the front its depth hardly matters: the same twice)
    return L.filter((p, i) => L.slice(0, i).every(o => abs(log(o.sx / p.sx)) + abs(log(o.sz / p.sz)) > 0.12));
  }
  // (give: how much broader and deeper such things come, a shed more than a chair)
  // (people stand before it, their eyes 1.6 m high: they look at a shed straight on, and down on a pot)
  const blick = h => [atan2(1.6 - h / 2, 1 + 2.2 * max(h, 1.2)) / RAD, 9 + 5 * max(0, min(1, (2.4 - h) / 1.6))];
  // (how far to its side, and is that its back: whoever photographs the bench with its view of the lake does so from behind, but not often)
  const ringsum = turn => abs(((((turn + 180) % 360) + 360) % 360) - 180),
    VONHINTEN = 9;
  const lastet = (q, { give: [b, t] = SPIEL, um, h }, knoten, w = ringsum(q.turn), s = w > 90 ? 180 - w : w) => 0.006 * (2 * (s / 45) ** 2 + (w > 90 ? VONHINTEN : 0) + (max(0, s - 50) / 20) ** 2 + ((q.tilt - blick(h)[0]) / blick(h)[1]) ** 2 + (log(q.f / 1.15) / 0.45) ** 2 + (log(abs(q.sx)) / b) ** 2 + (um <= 20 ? 0 : um <= 90 ? (log(q.sz / abs(q.sx)) / 0.07) ** 2 : (log(q.sz) / t) ** 2) + (knoten ? (log(q.k1 / knoten[0]) / 0.15) ** 2 : 0)); // prettier-ignore
  const SPIEL = [0.3, 0.25],
    hoechstens = g => min(1.9, exp(2.2 * g));
  // from where it could have been photographed: all round, as far as it is not the same from there (um: after how many degrees it looks alike again), and stretched as the outline asks for.
  // Most people stand before a thing, upright, and not far to its side. The best of them are looked at closer: do its colours and its edges fit as well?
  // hinten: from behind, and only from there
  function grob(H, P, { um = H.um || 360, f = 1.15, tilts = [3, 13, 26, 40], dann = 30, hinten = false } = {}) {
    const L = [],
      halb = min(90, um / 2),
      [M, breit, hoch] = [P.M, P.breit, P.hoch];
    for (let w = hinten ? 120 : -Math.floor(halb / 10) * 10; w <= (hinten ? 240 : halb); w += 10) {
      if (um < 20 && w) continue;
      for (const tilt of tilts)
        for (const p of gestreckt(H, lege(H, { turn: w, tilt, f, sx: 1, sz: 1 }, M, breit, hoch), M, breit, hoch)) {
          const q = lege(H, p, M, breit, hoch);
          L.push({ q, w: offen(H, q, P.F[0]) - lastet(q, H) });
        }
    }
    L.sort((a, b) => b.w - a.w);
    return L.slice(0, dann).map(({ q }) => ({ q, w: guete(H, q, P.F[1]).gut - lastet(q, H) })).sort((a, b) => b.w - a.w); // prettier-ignore
  }
  // downhill from there, as far as the steps go      m: how many of NAMEN may change, k: does its height in between give way (H.knoten: [where, lowest, highest], 0 … 1)
  function fein(H, P, q0, { stufe = 1, m = 6, weit = 1, zuege = 90, knoten = null } = {}) {
    const F = P.F[stufe],
      [gb, gt] = (H.give || SPIEL).map(hoechstens),
      g = gleich(H),
      N = [...NAMEN.slice(0, m), ...(knoten ? ['k1'] : [])],
      schritt = [9, 4, 0.25, 0.06, 0.04 * P.gross, 0.04 * P.gross, 0.12, 0.15],
      lies = p => {
        const q = { ...q0 };
        p.forEach((v, i) => (q[N[i]] = GERADE.has(N[i]) ? v : exp(v)));
        q.tilt = max(-10, min(80, q.tilt));
        q.sx = (q0.sx < 0 ? -1 : 1) * max(1 / gb, min(gb, abs(q.sx)));
        q.sz =
          g === null ? max(1 / gt, min(gt, q.sz)) : abs(q.sx) * exp(max(-2 * g, min(2 * g, log(q.sz / abs(q.sx)))));
        if (knoten) ((q.k0 = knoten[0]), (q.k1 = max(knoten[1], min(knoten[2], q.k1))));
        return q;
      },
      start = N.map(k => (k === 'k1' ? log(q0.k1 || knoten[0]) : GERADE.has(k) ? q0[k] : log(abs(q0[k])))),
      b = bergab(p => { const q = lies(p); return lastet(q, H, knoten) - guete(H, q, F).gut; }, start, [...schritt.slice(0, m), ...(knoten ? [0.07] : [])].map(v => v * weit), zuege), // prettier-ignore
      q = lies(b.p);
    return { q, w: -b.w, ...guete(H, q, F) };
  }
  // the colours as the photograph has them. Whoever wrote the plan saw this very picture: how light a thing is in itself they have judged, and nobody can read that off a picture; which colour it
  // is, the picture knows better. All of it together may be too blue or too dark: that is the light of that day, and it stays out.
  // A part lies only roughly where it belongs – half a cushion on the wicker, gold lines on the red they are painted on. So a point counts only where it looks more like its own material than
  // like any other of the plan, and where hardly any does, the plan knows better (measured at 30 places of nine photographs: docs/planer/ideen-eigene-ki.md)
  const kanal = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
    zurueck = v => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055),
    mitte = L => L.sort((a, b) => a - b)[L.length >> 1],
    linear = f => [0, 2, 4].map(i => kanal(parseInt(f.slice(i, i + 2), 16) / 255)),
    // as far apart as two colours look (Oklab); lighter and darker count little, there are sun and shade
    sicht = ([r, g, b]) => {
      const l = cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b),
        m = cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b),
        s = cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
      return [0.32 * (0.2105 * l + 0.7936 * m - 0.0041 * s), 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]; // prettier-ignore
    },
    fern = (p, q) => hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  function farben(E, q, M, mats, { breit, hoch, px }, n = 200) {
    const H = haufen(E),
      F = feld(M, breit, hoch, n, 0, px),
      aus = {};
    wirf(H, q);
    const S = male(H, F, new Int16Array(F.b * F.h), F.tief, H.R),
      G = new Map();
    let alle = 0;
    for (let j = 1; j < F.h - 1; j++)
      for (let i = 1; i < F.b - 1; i++) {
        const k = j * F.b + i,
          r = S[k];
        if (r < 0 || F.A[k] < 0.95) continue;
        alle++;
        const m = (r / 6) | 0;
        // (not along its edges: there the picture shows something else already)
        if ([k - 1, k + 1, k - F.b, k + F.b].some(o => S[o] < 0 || ((S[o] / 6) | 0) !== m)) continue;
        if (!G.has(m)) G.set(m, [[], [], []]);
        // (what looks up sees more of the sky)
        const e = r % 6,
          licht = e === 3 ? 1 : e === 2 ? 0.4 : 0.72;
        for (let c = 0; c < 3; c++) G.get(m)[c].push(log(max(0.002, kanal(F.C[k * 3 + c])) / licht));
      }
    // from the colour of the plan to what the picture has there: how much lighter, and which way
    const weg = (W, a) => {
        const d = W.map((w, c) => mitte([...w]) - a[c]),
          hell = d[0] * 0.3 + d[1] * 0.59 + d[2] * 0.11;
        return { hell, bunt: d.map(v => v - hell) };
      },
      L = [];
    for (const [m, W] of G) {
      const mat = mats[E.L[m].mat];
      if (!mat || /glass|water|glow/.test(mat.kind) || mat.bands || W[0].length < max(24, 0.004 * alle)) continue;
      const a = linear(mat.color).map(v => log(max(0.002, v)));
      // (bricks and stones are of many colours, with joints, moss and lichen between: there the plan knows better which one is meant)
      L.push({ m, W, a, ...weg(W, a), ...(/brick|stone|gravel/.test(mat.kind) ? { viel: 0.3, weit: 0.28 } : { viel: 0.65, weit: 0.45 }) }); // prettier-ignore
    }
    if (!L.length) return aus;
    // (the light of the day: what all of them have in common)
    const gemein = k => {
        const Z = L.map(o => [k(o), sqrt(o.W[0].length)]).sort((a, b) => a[0] - b[0]),
          s = Z.reduce((v, z) => v + z[1], 0) / 2;
        let v = 0;
        return Z.find(z => (v += z[1]) >= s)[0];
      },
      hell = gemein(o => o.hell),
      bunt = [0, 1, 2].map(c => (L.length > 2 ? 0.6 * gemein(o => o.bunt[c]) : 0)),
      P = E.L.map(({ mat }) => mats[mat] && sicht(linear(mats[mat].color)));
    for (const { m, W, a, viel, weit } of L) {
      const eigen = W[0].map((_, i) => {
          const p = sicht(W.map((w, c) => exp(w[i] - hell - bunt[c]))),
            d = fern(p, P[m]) - 0.01;
          return P.every((f, k) => !f || k === m || fern(p, f) >= d);
        }),
        Q = W.map(w => w.filter((_, i) => eigen[i]));
      if (Q[0].length < max(16, 0.12 * W[0].length)) continue;
      const d = weg(Q, a).bunt.map((v, c) => max(-weit, min(weit, viel * (v - bunt[c]))));
      aus[E.L[m].mat] = a.map((v, c) => Math.round(255 * zurueck(min(0.9, exp(v + d[c])))).toString(16).padStart(2, '0')).join(''); // prettier-ignore
    }
    return aus;
  }
  // a bush before it is in the outline too, and no colour of its wall: yellowish green, and restless from point to point, as no paint is      → how restless, −1: not the green of leaves
  const punkt = (F, k) => 0.3 * F.C[k * 3] + 0.59 * F.C[k * 3 + 1] + 0.11 * F.C[k * 3 + 2],
    gruen = (F, k) => {
      const [v, s, ton] = hsv([F.C[k * 3], F.C[k * 3 + 1], F.C[k * 3 + 2]]);
      return ton < 58 || ton > 125 || s < 0.22 || v < 0.1 ? -1 : abs(punkt(F, k) - punkt(F, k + 1)) + abs(punkt(F, k) - punkt(F, k + F.b)); // prettier-ignore
    };
  // (where nothing else is left of a part it is painted green, or grown over: then it goes with the others like it, or stays as the pattern has it)
  function ohneLaub(W) {
    const L = W.filter(w => w[2] >= 0);
    if (L.length < 0.08 * W.length || mitte(L.map(w => w[2])) < UNRUHE) return W;
    const R = W.filter(w => w[2] < 0);
    return R.length >= 0.2 * W.length
      ? R
      : L.length > 0.5 * W.length && mitte(L.map(w => w[2])) > 1.5 * UNRUHE
        ? []
        : W;
  }
  const UNRUHE = 0.06;
  // (in full sun the picture is burnt out: paint looks white there, and has its colour beside it. What is white everywhere is white)
  function ohneGlanz(W) {
    const R = W.filter(w => w[3][0] < 0.96),
      satt = L => mitte(L.map(w => w[3][1]));
    return R.length < W.length && R.length >= max(18, 0.15 * W.length) && satt(R) > max(0.22, 1.25 * satt(W.filter(w => w[3][0] >= 0.96))) ? R : W; // prettier-ignore
  }
  // the same paint in another light: the same tone, more or less of it, or both without any      (colours as light, 0 … 1)
  function einFarbton(p, q) {
    const [a, b] = [sicht(p), sicht(q)],
      [u, v] = [a, b].map(f => hypot(f[1], f[2]));
    if (u < 0.022 && v < 0.022) return abs(log(a[0] / b[0])) < 0.16;
    return min(u, v) > 0.3 * max(u, v) && min(u, v) > 0.018 && (a[1] * b[1] + a[2] * b[2]) / (u * v) > 0.92 && abs(log(a[0] / b[0])) < 0.3; // prettier-ignore
  }
  // the same where nobody has judged anything (our own patterns): then the picture alone says what colour it is. What is not to be seen in it goes with what it was the same as before
  //   → { name: { color, kind? } }      kind: timber that is white, green, blue is painted
  // (wie: { material: another } counts as that one)
  function toene(E, q, M, mats, { breit, hoch, px }, n = 200, wie = {}) {
    const H = haufen(E),
      erst = E.L.map(t => E.L.findIndex(u => u.mat === (wie[t.mat] || t.mat))).map((k, i) => (k < 0 ? i : k)),
      F = feld(M, breit, hoch, n, 0, px),
      G = new Map(),
      aus = {},
      LICHT = [0.8, 0.8, 0.55, 1.06, 0.84, 0.84]; // how much light a side gets, looking along x, y, z and against them
    wirf(H, q);
    const S = male(H, F, new Int16Array(F.b * F.h), F.tief, H.R);
    let alle = 0;
    for (let j = 1; j < F.h - 1; j++)
      for (let i = 1; i < F.b - 1; i++) {
        const k = j * F.b + i,
          r = S[k];
        if (r < 0 || F.A[k] < 0.95) continue;
        alle++;
        const m = erst[(r / 6) | 0];
        if (!G.has(m)) G.set(m, [[], []]);
        const rand = [k - 1, k + 1, k - F.b, k + F.b].some(o => S[o] < 0 || erst[(S[o] / 6) | 0] !== m),
          f = [0, 1, 2].map(c => kanal(F.C[k * 3 + c]) / LICHT[r % 6]);
        G.get(m)[rand ? 1 : 0].push([0.3 * f[0] + 0.59 * f[1] + 0.11 * f[2], f, gruen(F, k), hsv([0, 1, 2].map(c => F.C[k * 3 + c]))]); // prettier-ignore
      }
    // (a picture taken in the shade is darker than the things in it: what is lightest in it is nearly white)
    const hell = [];
    for (let i = 0; i < F.C.length; i += 3) if (F.A[i / 3] > 0.5) hell.push(kanal(max(F.C[i], F.C[i + 1], F.C[i + 2])));
    const weiss = hell.sort((a, b) => a - b)[Math.floor(hell.length * 0.97)] || 0.8,
      heben = max(0.9, min(1.5, 0.62 / max(0.05, weiss))),
      gleich = {},
      anzahl = {};
    for (const [m, [innen, rand]] of G) {
      const name = E.L[m].mat,
        mat = mats[name];
      if (!mat || /glass|water|glow/.test(mat.kind) || mat.bands) continue;
      // (from its inside, where it has one: along its edges the picture shows something else already)
      const W = ohneGlanz(ohneLaub(innen.length >= 24 ? innen : [...innen, ...rand])).sort((a, b) => a[0] - b[0]);
      if (W.length < max(18, 0.002 * alle)) continue;
      // what lies in the light of it, neither its shadows nor its gleam
      const T = W.slice(Math.floor(W.length * 0.45), max(Math.floor(W.length * 0.45) + 1, Math.ceil(W.length * 0.85))),
        hoch = [0, 1, 2].map(c => (heben * T.reduce((v, w) => v + w[1][c], 0)) / T.length),
        // (as bright as the sun makes it nothing is by itself: darker as a whole, or the turquoise of a chair turns white)
        f = hoch.map(v => max(0.012, v * min(1, 0.84 / max(...hoch))));
      const g = (gleich[mat.kind + mat.color] = gleich[mat.kind + mat.color] || [0, 0, 0, 0]);
      for (let c = 0; c < 3; c++) g[c] += f[c] * W.length;
      g[3] += W.length;
      aus[name] = f;
      anzahl[name] = W.length;
    }
    // (boards the pattern has in nearly one colour are of one colour in the picture too, unless it clearly shows two: the seat in the sun and the legs in the shade are one chair)
    const fertig = Object.keys(aus).sort((a, b) => anzahl[b] - anzahl[a]),
      eins = [];
    for (const k of fertig) {
      const g = eins.find(g => mats[g[0]].kind === mats[k].kind && fern(sicht(linear(mats[g[0]].color)), sicht(linear(mats[k].color))) < 0.03 && einFarbton(aus[g[0]], aus[k])); // prettier-ignore
      g ? g.push(k) : eins.push([k]);
    }
    for (const g of eins) {
      if (g.length < 2) continue;
      const n = g.reduce((v, k) => v + anzahl[k], 0),
        f = [0, 1, 2].map(c => g.reduce((v, k) => v + aus[k][c] * anzahl[k], 0) / n);
      for (const k of g) aus[k] = f;
    }
    for (const [name, mat] of Object.entries(mats)) {
      const g = gleich[mat.kind + mat.color];
      if (!aus[name] && g) aus[name] = g.slice(0, 3).map(v => v / g[3]);
    }
    for (const [name, f] of Object.entries(aus)) aus[name] = stoff(f, mats[name]);
    return aus;
  }
  // a colour (linear) for a material: what no wood has is paint
  function stoff(f, mat) {
    const c = f.map(v => min(1, zurueck(v))),
      color = c
        .map(v =>
          Math.round(255 * v)
            .toString(16)
            .padStart(2, '0')
        )
        .join('');
    return { color, ...(mat.kind === 'wood' && lackiert(c) ? { kind: 'paint', worn: 0.1 } : {}) };
  }
  // do some parts of it (wahl: which ones) have another colour in the picture than what lies beside them? A cushion is there only where one sees it      → how far from the nearest of the others, −1: not to be said
  function anders(H, wahl, q, F) {
    wirf(H, q);
    const S = male(H, F, F.nr, F.tief, H.R),
      G = [new Map(), new Map()];
    for (let j = 1; j < F.h - 1; j++)
      for (let i = 1; i < F.b - 1; i++) {
        const k = j * F.b + i,
          m = S[k] < 0 ? -1 : (S[k] / 6) | 0;
        if (m < 0 || F.A[k] < 0.9 || [k - 1, k + 1, k - F.b, k + F.b].some(o => S[o] < 0 || ((S[o] / 6) | 0) !== m)) continue; // prettier-ignore
        const g = G[wahl[m] ? 1 : 0],
          w = wahl[m] ? 0 : m;
        if (!g.has(w)) g.set(w, [[], [], []]);
        for (let c = 0; c < 3; c++) g.get(w)[c].push(kanal(F.C[k * 3 + c]));
      }
    const [A, B] = G.map(g => [...g.values()].filter(W => W[0].length > 14).map(W => sicht(W.map(mitte))));
    return !A.length || !B.length ? -1 : min(...A.map(a => fern(a, B[0])));
  }
  // where two ways to build it part: an arm more, a taller back. With which of them goes the outline there?      → −1: the first … 1: the second, 0: they hardly differ
  function streit([A, qa], [B, qb], F) {
    const maske = (H, q) => (wirf(H, q), Uint8Array.from(male(H, F, F.nr, F.tief, H.R), v => (v < 0 ? 0 : 1))),
      [a, b] = [maske(A, qa), maske(B, qb)],
      // (between the slats of one of them the cut is closed as often as not: that hardly speaks for boards without gaps. That it is open there speaks for the slats)
      [za, zb] = [a, b].map(S => zwischen(S, F.b, F.h));
    let [n, s] = [0, 0];
    for (let j = 0; j < F.h - 1; j++)
      for (let i = 0; i < F.b - 1; i++) {
        const k = j * F.b + i,
          d = b[k] - a[k];
        // (not the seam along which one of them lies a hair further out)
        if (!d || [k + 1, k + F.b, k + F.b + 1].some(o => b[o] - a[o] !== d)) continue;
        const da = F.A[k] > 0.5,
          g = da && (d > 0 ? za : zb)[k] ? 0.15 : 1;
        ((n += g), (s += da === d > 0 ? g : -g));
      }
    return n < 9 ? 0 : (s / n) * min(1, n / 45);
  }
  const sprung = (F, k, o) => 0.3 * abs(F.C[k * 3] - F.C[o * 3]) + 0.59 * abs(F.C[k * 3 + 1] - F.C[o * 3 + 1]) + 0.11 * abs(F.C[k * 3 + 2] - F.C[o * 3 + 2]); // prettier-ignore
  // how restless the picture is where these parts lie, for how light it is there: a cushion is one plane, between boards one looks through      → 0 … , −1: too little of it to be said
  function unruhig(H, wahl, q, F) {
    wirf(H, q);
    const S = male(H, F, F.nr, F.tief, H.R),
      da = k => S[k] >= 0 && F.A[k] >= 0.9 && wahl[(S[k] / 6) | 0];
    let [n, d, h] = [0, 0, 0];
    for (let j = 1; j < F.h - 1; j++)
      for (let i = 1; i < F.b - 1; i++) {
        const k = j * F.b + i;
        if (!da(k) || !da(k + 1) || !da(k + F.b)) continue;
        (n++, (h += punkt(F, k)), (d += max(sprung(F, k, k + 1), sprung(F, k, k + F.b))));
      }
    return n < 60 ? -1 : d / max(0.08 * n, h);
  }
  // what grows in it, as the photograph has it      gruen: which of its materials are plants      → { blatt, bluete: colours, '' when there are none, anteil: how much of it is in bloom, 0 … 1 }
  // (leaves are green, yellowish or nearly black; blossoms are what is none of that, white ones light and without colour)
  function laub(H, gruen, q, F) {
    wirf(H, q);
    const S = male(H, F, F.nr, F.tief, H.R),
      gruenes = [],
      Z = Array.from({ length: 13 }, () => []);
    const farbe = k => [F.C[k * 3], F.C[k * 3 + 1], F.C[k * 3 + 2]],
      T = new Map();
    // (the colour of the pot is no blossom, where a plant of ours covers a little of it)
    for (let k = 0; k < S.length; k++) {
      const m = S[k] < 0 ? -1 : (S[k] / 6) | 0;
      if (m >= 0 && F.A[k] > 0.9 && !gruen[m]) T.set(m, [...(T.get(m) || []), hsv(farbe(k))]);
    }
    // (where leaves hang over its rim the pot is not green)
    const fremd = [...T.values()].filter(L => L.length > 12).map(L => L.sort((a, b) => a[0] - b[0])[L.length >> 1]).filter(([, s, t]) => s < 0.2 || t < 58 || t > 185), // prettier-ignore
      topf = (v, s, ton) => fremd.some(([w, a, t]) => (s < 0.16 ? w > 0.7 && a < 0.18 : abs(s - a) < 0.3 && abs(((ton - t + 540) % 360) - 180) < 17)); // prettier-ignore
    for (let k = 0; k < S.length; k++) {
      if (S[k] < 0 || F.A[k] < 0.9 || !gruen[(S[k] / 6) | 0]) continue;
      const f = farbe(k),
        [v, s, ton] = hsv(f);
      if (topf(v, s, ton)) continue;
      if (v > 0.78 && s < 0.16) Z[12].push([v, f]);
      else if (s > 0.34 && v > 0.36 && (ton < 42 || ton > 185 || (ton < 62 && v > 0.66 && s > 0.5)))
        Z[Math.floor(ton / 30)].push([v, f]); // prettier-ignore
      else if (ton > 42 && ton < 185) gruenes.push([v, f, ton]);
    }
    const n = gruenes.length + Z.reduce((a, L) => a + L.length, 0);
    if (n < 24) return { blatt: '', bluete: '', anteil: 0 };
    // (the green most of it has: where a leaf and a blossom meet in one point it is neither, and earth is nearly black)
    const gr = gruenes.length ? mitte(gruenes.map(w => w[2])) : 0,
      B = gruenes.filter(w => abs(w[2] - gr) < 14);
    // (one kind of blossom: the most frequent, with the tones beside it. White may be a leaf that gleams: half as much)
    const mit = i => (i === 12 ? Z[12] : [...Z[i], ...Z[(i + 1) % 12]]),
      viel = i => mit(i).length * (i === 12 ? 0.5 : 1),
      i = Z.reduce((b, _, j) => (viel(j) > viel(b) ? j : b), 0),
      ton = (L, a, b) => {
        const T = L.sort((p, q) => p[0] - q[0]).slice(Math.floor(L.length * a), Math.max(Math.floor(L.length * a) + 1, Math.ceil(L.length * b))); // prettier-ignore
        return [0, 1, 2].map(c => T.reduce((v, w) => v + w[1][c], 0) / T.length);
      },
      hex = f => f.map(v => Math.round(255 * max(0, min(1, v))).toString(16).padStart(2, '0')).join(''), // prettier-ignore
      heller = (f, u, o) => { const v = max(...f, 0.01), z = max(u, min(o, v * 1.12)) / v; return f.map(w => w * z); }; // prettier-ignore
    return { blatt: B.length > 20 ? hex(heller(ton(B, 0.5, 0.92), 0.34, 0.66)) : '', bluete: mit(i).length > 8 ? hex(heller(ton(mit(i), 0.4, 0.95), 0.6, 0.97)) : '', anteil: viel(i) / n }; // prettier-ignore
  }
  function hsv([r, g, b]) {
    const v = max(r, g, b),
      d = v - min(r, g, b);
    return [v, v ? d / v : 0, d ? (v === r ? ((g - b) / d + 6) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 : 0]; // prettier-ignore
  }
  // is this the colour of paint? Timber is brown, or grey where the weather had it
  function lackiert(f) {
    const [v, s, ton] = hsv(f);
    return v > 0.76 && s < 0.2
      ? true
      : v < 0.17
        ? true
        : s > 0.16 && (ton < 12 || ton > 56)
          ? true
          : s > 0.8 && v > 0.6;
  }
  function bild(E, q, { breit, hoch }, n) {
    const H = haufen(E),
      l = max(breit, hoch),
      b = Math.round((breit / l) * n),
      h = Math.round((hoch / l) * n),
      nr = new Int16Array(b * h),
      tief = new Float32Array(b * h);
    wirf(H, q);
    male(H, { b, h, x: -breit / l / 2, y: -hoch / l / 2, k: n }, nr, tief, H.T);
    return { nr, tief, b, h };
  }
  // the piece of the picture a body of this size fills, seen with this camera from any side (relation: broad to high)      → { x, y, b, h } from its middle
  function rahmen([w, h, d], q, verh) {
    const r = Math.hypot(w, d) / 2 / h,
      P = new Float32Array(72);
    for (let i = 0; i < 12; i++) P.set([r * sin((i * PI) / 6), 0.5, r * cos((i * PI) / 6), r * sin((i * PI) / 6), -0.5, r * cos((i * PI) / 6)], i * 6); // prettier-ignore
    const Q = wirf({ P, Q: new Float32Array(72) }, { ...q, u: 0, v: 0, sx: 1, sz: 1 });
    let [b, y0, y1] = [0, 0, 0];
    for (let i = 0; i < 72; i += 3) ((b = max(b, abs(Q[i]))), (y0 = min(y0, Q[i + 1])), (y1 = max(y1, Q[i + 1])));
    const g = 1.06 * max(2 * b, (y1 - y0) * verh);
    return { x: -g / 2, y: (y0 + y1) / 2 - g / verh / 2, b: g, h: g / verh };
  }
  // the piece of the picture a body of this size takes: [x0, y0, x1, y1] from the middle of the picture
  function umfang([w, h, d], q) {
    const P = Float32Array.from(
        { length: 24 },
        (_, i) => ((i / 3) & (1 << (i % 3)) ? 0.5 : -0.5) * ([w, h, d][i % 3] / h)
      ),
      Q = wirf({ P, Q: new Float32Array(24) }, { ...q, sx: 1, sz: 1 }),
      e = k => Array.from({ length: 8 }, (_, i) => Q[i * 3 + k]);
    return [min(...e(0)), min(...e(1)), max(...e(0)), max(...e(1))];
  }
  return {
    passe,
    gilt,
    farben,
    toene,
    stoff,
    licht: linear,
    laub,
    anders,
    unruhig,
    streit,
    bild,
    kamera,
    wirf,
    haufen,
    rahmen,
    umfang,
    platz,
    lege,
    grob,
    fein,
    guete,
    strich,
    zaehle,
  };
})();
