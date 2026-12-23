// ===================== natur-tagebuch: the camera a photo was taken with, from pairs of points – pure, imports nothing (GGTBKAM) =====================
// The diary lays a real photo over the model (gg/gg_tagebuch_blick.js). For that the model's camera must stand where the photo was taken and look
// the same way: place, heading, tilt, turn of the picture, angle of view – seven numbers. Two spots of the photo and the same two in the model
// give four equations; the rest comes from what one knows anyway: one stood about where one walked to, held the camera at the height of one's
// eyes and nearly level, and the photo itself often says its focal length. So the camera is the one that puts the pairs on top of each other and
// departs least from that (least squares with those expectations, Levenberg–Marquardt, a few beginnings). With three, four, more pairs the
// expectations count less and less: the pairs say it all.
//   camera k: { x, y, z, yaw, pitch, roll, fov }   metres (x east, y north, z up), degrees; yaw as on a compass, pitch up, roll > 0: the right
//                                                  side of the camera up; fov: angle over the whole HEIGHT of the photo
//   a: width / height of the photo · a spot of the photo: u, v = 0 … 1 from its top left · a pair: { u, v, p: [x, y, z] }
//   GGTBKAM.bild(k, a, P)          → [u, v, metres in front of the camera (≤ 0: behind)]
//   GGTBKAM.strahl(k, a, u, v)     → the direction one looks through that spot
//   GGTBKAM.loese(paare, k0, { a, fovSicher }) → { k, fehler: [per pair, in photo heights], rms, weg: metres from k0, guete, zweifel }
//   GGTBKAM.abbildung(A, aA, B, aB, tiefe) → the 3 × 3 matrix that lays photo B over photo A (row by row, units: photo heights)
//   GGTBKAM.umkehr(M)              → the matrix the other way round (from A's spots to B's) or null
//   GGTBKAM.mitte([k, …])          → a level camera amid several ones
//   GGTBKAM.gemeinsam(A, aA, [{ kam, a }], tiefe) → how much of camera A's picture, from its middle, all these photos cover (0.6 … 1)
//   GGTBKAM.leinwand(fov, h, H)    → the angle of view of a picture H high in whose middle the photo is h high
//   GGTBKAM.fov35(b, a)            → fov from the focal length „as with 35 mm film“
export const GGTBKAM = (() => {
  const RAD = Math.PI / 180;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const norm = d => ((d % 360) + 360) % 360;
  const wrap = d => norm(d + 180) - 180;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // where it looks (f), its right (r) and its up (u)
  function achsen(k) {
    const cy = Math.cos(k.yaw * RAD),
      sy = Math.sin(k.yaw * RAD),
      cp = Math.cos(k.pitch * RAD),
      sp = Math.sin(k.pitch * RAD),
      cr = Math.cos((k.roll || 0) * RAD),
      sr = Math.sin((k.roll || 0) * RAD),
      r0 = [cy, -sy, 0],
      u0 = [-sy * sp, -cy * sp, cp];
    return {
      f: [sy * cp, cy * cp, sp],
      r: [r0[0] * cr + u0[0] * sr, r0[1] * cr + u0[1] * sr, u0[2] * sr],
      u: [u0[0] * cr - r0[0] * sr, u0[1] * cr - r0[1] * sr, u0[2] * cr],
    };
  }
  const T = fov => Math.tan((fov * RAD) / 2);
  const fovVon = t => (2 * Math.atan(t)) / RAD;
  function bild(k, a, P) {
    const A = achsen(k),
      d = [P[0] - k.x, P[1] - k.y, P[2] - k.z],
      z = dot(d, A.f),
      n = Math.max(1e-6, Math.abs(z)) * T(k.fov);
    return [0.5 + dot(d, A.r) / n / a / 2, 0.5 - dot(d, A.u) / n / 2, z];
  }
  // the ray through a spot of the photo in the camera's own axes (right, up, ahead = 1)
  const eigen = (t, a, u, v) => [(2 * u - 1) * a * t, (1 - 2 * v) * t, 1];
  function strahl(k, a, u, v) {
    const A = achsen(k),
      c = eigen(T(k.fov), a, u, v),
      w = [0, 1, 2].map(i => A.r[i] * c[0] + A.u[i] * c[1] + A.f[i]),
      L = Math.hypot(...w);
    return w.map(q => q / L);
  }
  const fov35 = (b, a) => (b > 0 ? fovVon(21.633 / b / Math.sqrt(1 + a * a)) : null);
  const leinwand = (fov, h, H) => fovVon((T(fov) * H) / Math.max(1, h));

  // ---------------- the pairs ----------------
  // heading and tilt of a level camera that sees the direction w at its own ray c
  function richte(c, w) {
    const A = Math.hypot(c[1], c[2]),
      p = Math.asin(clamp(w[2] / A, -1, 1)) - Math.atan2(c[1], c[2]),
      h = c[2] * Math.cos(p) - c[1] * Math.sin(p);
    return { yaw: norm((Math.atan2(w[0], w[1]) - Math.atan2(c[0], h)) / RAD), pitch: clamp(p / RAD, -89, 89) };
  }
  const einheit = v => {
    const L = Math.hypot(...v) || 1;
    return v.map(q => q / L);
  };
  const mittel = L => einheit(L.reduce((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]], [0, 0, 0]));
  // the angle of view at which the two spots farthest apart lie as far apart as the two directions do (from this place)
  function weite(paare, p, a) {
    let best = null;
    for (let i = 0; i < paare.length; i++)
      for (let j = i + 1; j < paare.length; j++) {
        const d = Math.hypot((paare[i].u - paare[j].u) * a, paare[i].v - paare[j].v);
        if (!best || d > best.d) best = { d, i, j };
      }
    if (!best || best.d < 0.05) return null;
    const A = paare[best.i],
      B = paare[best.j],
      dir = q => einheit([q.p[0] - p[0], q.p[1] - p[1], q.p[2] - p[2]]),
      soll = dot(dir(A), dir(B)),
      ist = t => dot(einheit(eigen(t, a, A.u, A.v)), einheit(eigen(t, a, B.u, B.v)));
    let lo = T(12),
      hi = T(110);
    if (soll > ist(lo) || soll < ist(hi)) return null;
    for (let n = 0; n < 40; n++) {
      const m = (lo + hi) / 2;
      if (ist(m) > soll) lo = m;
      else hi = m;
    }
    return fovVon((lo + hi) / 2);
  }
  // solves M x = b (7 × 7), null when it cannot
  function gauss(M, b) {
    const n = b.length,
      A = M.map((z, i) => [...z, b[i]]);
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j;
      if (Math.abs(A[p][i]) < 1e-14) return null;
      [A[i], A[p]] = [A[p], A[i]];
      for (let j = i + 1; j < n; j++) {
        const q = A[j][i] / A[i][i];
        if (q) for (let m = i; m <= n; m++) A[j][m] -= q * A[i][m];
      }
    }
    const x = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
      let s = A[i][n];
      for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j];
      x[i] = s / A[i][i];
    }
    return x.every(Number.isFinite) ? x : null;
  }
  const zuK = q => ({
    x: q[0],
    y: q[1],
    z: q[2],
    yaw: norm(q[3]),
    pitch: clamp(q[4], -89, 89),
    roll: wrap(q[5]),
    fov: fovVon(Math.exp(q[6])),
  });
  const vonK = k => [k.x, k.y, k.z, k.yaw, k.pitch, k.roll || 0, Math.log(T(k.fov))];
  // how far what one expects may be off (one „sigma“) with n pairs: metres on the ground, in height, degrees of turn, the angle of view as a
  // share – and a click of the mouse, in photo heights
  function spiel(n, o) {
    const s = {
      lage: n < 3 ? 1.1 : n < 4 ? 2.5 : 8,
      hoehe: n < 4 ? 0.16 : 0.7,
      roll: n < 4 ? 1.4 : 4,
      weite: o.fovSicher ? 0.035 : 0.3,
      klick: 0.0035,
    };
    return Object.assign(s, o.spiel || {});
  }
  function kosten(q, q0, paare, a, S, skala, robust) {
    const k = zuK(q),
      A = achsen(k),
      t = Math.exp(q[6]),
      R = [];
    for (const m of paare) {
      const d = einheit([m.p[0] - k.x, m.p[1] - k.y, m.p[2] - k.z]),
        c = einheit(eigen(t, a, m.u, m.v)),
        e = [dot(d, A.r) - c[0], dot(d, A.u) - c[1], dot(d, A.f) - c[2]].map(v => v / skala);
      // a pair far off counts less than its square when there are enough others (a wrong click must not bend everything)
      const L = Math.hypot(...e),
        w = robust && L > 4 ? Math.sqrt(8 * L - 16) / L : 1;
      R.push(e[0] * w, e[1] * w, e[2] * w);
    }
    R.push((q[0] - q0[0]) / S.lage, (q[1] - q0[1]) / S.lage, (q[2] - q0[2]) / S.hoehe, q[5] / S.roll);
    R.push((q[6] - q0[6]) / S.weite);
    return R;
  }
  const quadrat = R => R.reduce((s, r) => s + r * r, 0);
  const SCHRITT = [1e-4, 1e-4, 1e-4, 1e-4, 1e-4, 1e-4, 1e-5];
  function suche(q, q0, paare, a, S, skala, robust) {
    let R = kosten(q, q0, paare, a, S, skala, robust),
      K = quadrat(R),
      la = 1e-3;
    for (let n = 0; n < 60; n++) {
      const J = SCHRITT.map((h, i) => {
        const p = q.slice();
        p[i] += h;
        const m = q.slice();
        m[i] -= h;
        const P = kosten(p, q0, paare, a, S, skala, robust),
          M = kosten(m, q0, paare, a, S, skala, robust);
        return P.map((v, j) => (v - M[j]) / (2 * h));
      });
      const N = J.map(z => J.map(s => z.reduce((g, v, j) => g + v * s[j], 0))),
        g = J.map(z => -z.reduce((s, v, j) => s + v * R[j], 0));
      let ok = false;
      for (let v = 0; v < 9 && !ok; v++) {
        const D = gauss(
          N.map((z, i) => z.map((w, j) => (i === j ? w * (1 + la) + 1e-12 : w))),
          g
        );
        if (D) {
          // no step farther than the picture can bear
          const f = Math.min(
              1,
              3 / Math.max(1e-9, Math.hypot(D[0], D[1])),
              25 / Math.max(1e-9, Math.abs(D[3]), Math.abs(D[4]), Math.abs(D[5])),
              0.4 / Math.max(1e-9, Math.abs(D[6]))
            ),
            p = q.map((w, i) => w + D[i] * f);
          p[4] = clamp(p[4], -88, 88);
          p[6] = clamp(p[6], Math.log(T(8)), Math.log(T(125)));
          const R1 = kosten(p, q0, paare, a, S, skala, robust),
            K1 = quadrat(R1);
          if (K1 < K) {
            const weniger = K - K1;
            q = p;
            R = R1;
            K = K1;
            la = Math.max(1e-9, la / 4);
            ok = true;
            if (weniger < 1e-10 * (1 + K)) return { q, K };
            break;
          }
        }
        la *= 6;
      }
      if (!ok) break;
    }
    return { q, K };
  }
  function fehlerVon(k, a, paare) {
    return paare.map(m => {
      const b = bild(k, a, m.p);
      return b[2] > 0.05 ? Math.hypot((b[0] - m.u) * a, b[1] - m.v) : 9;
    });
  }
  const rmsVon = F => (F.length ? Math.sqrt(F.reduce((s, f) => s + f * f, 0) / F.length) : 0);
  const okPaar = m =>
    !!m &&
    Number.isFinite(m.u) &&
    Number.isFinite(m.v) &&
    Array.isArray(m.p) &&
    m.p.length === 3 &&
    m.p.every(Number.isFinite);
  // the camera of the pairs, from k0 (where one stands now) → see above; null without a pair
  function loese(paare0, k0, o = {}) {
    const paare = (paare0 || []).filter(okPaar),
      a = o.a > 0 ? o.a : 4 / 3,
      n = paare.length;
    if (!n) return null;
    // one pair: only the way one looks – the spot lies where it belongs, everything else stays
    if (n === 1) {
      const m = paare[0],
        c = eigen(T(k0.fov), a, m.u, m.v),
        w = einheit([m.p[0] - k0.x, m.p[1] - k0.y, m.p[2] - k0.z]),
        k = { ...k0, roll: 0, ...richte(einheit(c), w) },
        F = fehlerVon(k, a, paare);
      return { k, fehler: F, rms: rmsVon(F), weg: 0, guete: 'halb', zweifel: -1 };
    }
    const S = spiel(n, o),
      skala = S.klick * 2 * T(k0.fov),
      q0 = vonK({ ...k0, roll: 0 }),
      robust = n >= 4;
    const anfang = (x, y, z, fov) => {
      const c = mittel(paare.map(m => einheit(eigen(T(fov), a, m.u, m.v)))),
        w = mittel(paare.map(m => einheit([m.p[0] - x, m.p[1] - y, m.p[2] - z])));
      return vonK({ x, y, z, fov, roll: 0, ...richte(c, w) });
    };
    const L = [anfang(k0.x, k0.y, k0.z, k0.fov)],
      w0 = weite(paare, [k0.x, k0.y, k0.z], a);
    if (w0) L.push(anfang(k0.x, k0.y, k0.z, clamp(w0, 15, 100)));
    let best = null;
    const probier = q => {
      const r = suche(q, q0, paare, a, S, skala, robust);
      if (!best || r.K < best.K - 1e-9) best = r;
    };
    L.forEach(probier);
    // not good yet: from other places round about
    if (rmsVon(fehlerVon(zuK(best.q), a, paare)) > 0.006) {
      const R = n < 3 ? [1.5, 3] : [2, 5, 10],
        mitte = [0, 1, 2].map(i => paare.reduce((s, m) => s + m.p[i], 0) / n);
      for (const r of R)
        for (let i = 0; i < 8; i++) {
          const x = k0.x + r * Math.cos((i * Math.PI) / 4),
            y = k0.y + r * Math.sin((i * Math.PI) / 4);
          if (Math.hypot(x - mitte[0], y - mitte[1]) > 0.7) probier(anfang(x, y, k0.z, k0.fov));
        }
    }
    const k = zuK(best.q),
      F = fehlerVon(k, a, paare),
      rms = rmsVon(F),
      weg = Math.hypot(k.x - k0.x, k.y - k0.y);
    // which pair does not fit the others: without it everything lies right
    let zweifel = -1;
    if (n >= 4 && !o.innen && Math.max(...F) > 0.015) {
      let m = null;
      for (let i = 0; i < n; i++) {
        const r = loese(
          paare.filter((_, j) => j !== i),
          k0,
          { ...o, innen: true }
        );
        if (r && (!m || r.rms < m.rms)) m = { rms: r.rms, i };
      }
      if (m && m.rms < Math.max(0.004, rms * 0.35)) zweifel = m.i;
    }
    // the two spots farthest apart (photo heights): too near each other, they say little
    let spanne = 0;
    for (const p of paare) for (const q of paare) spanne = Math.max(spanne, Math.hypot((p.u - q.u) * a, p.v - q.v));
    const krumm = Math.abs(k.roll) > 7 || k.fov < 14 || k.fov > 100 || (n < 4 && weg > 4.5) || spanne < 0.12;
    const guete = rms < 0.008 && !krumm ? 'gut' : rms < 0.022 && !krumm ? 'fast' : 'schlecht';
    return { k, fehler: F, rms, weg, guete, zweifel, spanne };
  }

  // ---------------- one photo over the other ----------------
  const mal = (A, B) =>
    [0, 1, 2].map(i => [0, 1, 2].map(j => A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j]));
  // photo B (camera B, width/height aB) as camera A would have taken it: exact for what lies tiefe metres before A, and for everything when both
  // stood at the same place. → [[…3], […3], […3]] from B's spots (x = u · aB, y = v) to A's (homogeneous)
  function abbildung(A, aA, B, aB, tiefe = 12) {
    const X = achsen(A),
      Y = achsen(B),
      tA = T(A.fov),
      tB = T(B.fov),
      t = [B.x - A.x, B.y - A.y, B.z - A.z],
      s = tiefe - dot(X.f, t),
      M = [0, 1, 2].map(i => [0, 1, 2].map(j => t[i] * X.f[j] + (i === j ? s : 0))),
      BB = [0, 1, 2].map(i => [Y.r[i], Y.u[i], Y.f[i]]),
      AT = [X.r, X.u, X.f],
      KB = [
        [2 * tB, 0, -aB * tB],
        [0, -2 * tB, tB],
        [0, 0, 1],
      ],
      KA = [
        [1 / (2 * tA), 0, aA / 2],
        [0, -1 / (2 * tA), 0.5],
        [0, 0, 1],
      ],
      H = mal(KA, mal(AT, mal(M, mal(BB, KB)))),
      n = H[2][2] || 1;
    return H.map(z => z.map(v => v / n));
  }
  const durch = (H, x, y) => {
    const w = H[2][0] * x + H[2][1] * y + H[2][2];
    return [(H[0][0] * x + H[0][1] * y + H[0][2]) / w, (H[1][0] * x + H[1][1] * y + H[1][2]) / w, w];
  };
  function umkehr(M) {
    const [a, b, c] = M[0],
      [d, e, f] = M[1],
      [g, h, i] = M[2],
      D = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
    if (Math.abs(D) < 1e-12) return null;
    return [
      [(e * i - f * h) / D, (c * h - b * i) / D, (b * f - c * e) / D],
      [(f * g - d * i) / D, (a * i - c * g) / D, (c * d - a * f) / D],
      [(d * h - e * g) / D, (b * g - a * h) / D, (a * e - b * d) / D],
    ];
  }
  // Photos taken by hand from „the same“ spot look a few degrees past each other. Laid into the camera of one of them the others end inside the
  // picture; laid into a level one amid them all, each is off by half as much …
  function mitte(L) {
    const A = L[0],
      m = f => L.reduce((s, k) => s + f(k), 0) / L.length;
    return {
      x: m(k => k.x),
      y: m(k => k.y),
      z: m(k => k.z),
      yaw: norm(A.yaw + m(k => wrap(k.yaw - A.yaw))),
      pitch: m(k => k.pitch),
      roll: 0,
      fov: fovVon(Math.exp(m(k => Math.log(T(k.fov))))),
    };
  }
  // … and looked at a little closer the picture is full with every one of them. 1 (all of it) as well when they lie too far apart for that: then one
  // sees where a photo ends.
  function gemeinsam(A, aA, L, tiefe = 12, mind = 0.6) {
    const I = L.map(q => umkehr(abbildung(A, aA, q.kam, q.a, tiefe))),
      e = 1e-6,
      passt = c =>
        L.every(
          (q, i) =>
            I[i] &&
            [
              [-1, -1],
              [1, -1],
              [1, 1],
              [-1, 1],
            ].every(([x, y]) => {
              const p = durch(I[i], (0.5 + (x * c) / 2) * aA, 0.5 + (y * c) / 2);
              return p[2] > 0 && p[0] >= -e && p[0] <= q.a + e && p[1] >= -e && p[1] <= 1 + e;
            })
        );
    if (passt(1) || !passt(mind)) return 1;
    let lo = mind,
      hi = 1;
    for (let n = 0; n < 24; n++) {
      const m = (lo + hi) / 2;
      if (passt(m)) lo = m;
      else hi = m;
    }
    return lo;
  }
  // … as CSS: an element of the photo's size (h px high, origin top left) laid over the other's, also h px high
  function css(H, h) {
    const m = [
      [H[0][0], H[0][1], H[0][2] * h],
      [H[1][0], H[1][1], H[1][2] * h],
      [H[2][0] / h, H[2][1] / h, H[2][2]],
    ].map(z => z.map(v => +v.toFixed(8)));
    return `matrix3d(${m[0][0]},${m[1][0]},0,${m[2][0]},${m[0][1]},${m[1][1]},0,${m[2][1]},0,0,1,0,${m[0][2]},${m[1][2]},0,${m[2][2]})`;
  }
  // do two cameras stand at the same spot and look the same way (as one would say of two photos: „von derselben Stelle“)?
  const gleicherOrt = (A, B, m = 2.5, grad = 35) =>
    Math.hypot(A.x - B.x, A.y - B.y) <= m && Math.abs(wrap(A.yaw - B.yaw)) <= grad;
  const ok = k =>
    !!k &&
    ['x', 'y', 'z', 'yaw', 'pitch', 'fov'].every(q => Number.isFinite(k[q])) &&
    (k.roll === undefined || Number.isFinite(k.roll)) &&
    k.fov >= 5 &&
    k.fov <= 130 &&
    Math.abs(k.pitch) <= 90;
  return {
    achsen,
    bild,
    strahl,
    loese,
    richte,
    abbildung,
    durch,
    umkehr,
    mitte,
    gemeinsam,
    css,
    fov35,
    leinwand,
    gleicherOrt,
    ok,
    norm,
    wrap,
    T,
    fovVon,
  };
})();
if (typeof window !== 'undefined') window.GGTBKAM = GGTBKAM;
