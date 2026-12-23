// ===================== v25-drinnen: the light in a room, worked out (RAUMREIN) – pure, no browser, no three =====================
// Falko, 23.12.2026: „wesentlich detaillierter … realistisch … dass man sich einfach grundsätzlich wohlfühlen kann“, „Details und Realismus“. Until now every
// thing in a room was lit by the whole open sky, only dimmed: a wall beside the window as bright as the corner behind the wardrobe, the seat of a chair as
// its underside. What makes a room by day is that its light comes from the windows: bright before them, less with every step, the ceiling lit by the lawn
// outside, the wall with the window in it darker than the one across, the floor's brown thrown back onto the skirting. That is worked out here, once
// a room, on a small grid of points (a step of about 30 cm): how much light arrives at each of them and from where.
//
// A room (all in the building's own frame, metres, x, y, z up):
//   { teile: [part …]           what the room is made of: convex bodies, their union (an L is two boxes); see quader(), rund(), tonne()
//     oeff: [{ g, c, n, u, v, t, dach }]   openings: g the group they belong to ('fest', a door's or a curtain's key), c the middle, n into the room, u and v
//                                half its width and height as vectors, t how much light it lets through, dach: [how far a roof stands out, how high over c]
//     moebel: [[x0, x1, y0, y1, z0, z1] …]  what throws a shade
//     farbe: { boden, wand, decke }         how much floor, walls and ceiling throw back [r, g, b]
//     lampen: [{ g, c }] }        lamps of one candela; orte: [[x, y, z, how strong] …] instead of c for what is lit together (a string of bulbs)
// loese(room) is a generator (it yields now and then, so that the work can be spread over many pictures) and returns the solution: for every source –
// the sky and the ground outside through each group of openings, each lamp, the sun – what reaches every grid point: light from all sides (phi, red green
// blue) and the way it comes from (D). mische(solution, strengths) sums them up into the two little pictures the shaders read (core/assets.js):
// the mean light A and the way B it comes from (length 0: from everywhere, 1: all from one side), from which licht(b, n) makes the light on a face – full where it
// looks at the window, next to nothing where it stands edgeways to it. Everything is linear in the sources: a door that opens, a curtain, a lamp, dusk are
// only other strengths.
export const RAUMREIN = (() => {
  const { abs, ceil, exp, floor, hypot, log2, max, min, PI, pow, round, sqrt } = Math;
  // ---------------- bodies ----------------
  // a plane [nx, ny, nz, d]: n points into the body, n · p + d = how deep p lies in it
  const ebene = (n, p) => {
    const l = hypot(...n);
    return [n[0] / l, n[1] / l, n[2] / l, -(n[0] * p[0] + n[1] * p[1] + n[2] * p[2]) / l];
  };
  // a box; dach: further planes over it, e.g. the two slopes of a roof
  const quader = (x0, x1, y0, y1, z0, z1, dach = []) => ({
    ebenen: [[1, 0, 0, -x0], [-1, 0, 0, x1], [0, 1, 0, -y0], [0, -1, 0, y1], [0, 0, 1, -z0], [0, 0, -1, z1], ...dach],
    box: [x0, x1, y0, y1, z0, z1],
  });
  // round: middle x, y, radius r, floor z0, its eaves at z1, its roof a cone up to z2
  const rund = (x, y, r, z0, z1, z2 = z1, n = 20) => {
    const E = [
      [0, 0, 1, -z0],
      [0, 0, -1, z2 + 0.001],
    ];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI,
        c = Math.cos(a),
        s = Math.sin(a);
      E.push(ebene([-c, -s, 0], [x + c * r, y + s * r, 0]));
      if (z2 > z1 + 0.05) E.push(ebene([-c * (z2 - z1), -s * (z2 - z1), -r], [x + c * r, y + s * r, z1]));
    }
    return { ebenen: E, box: [x - r, x + r, y - r, y + r, z0, z2] };
  };
  // a lying barrel along y (or a vault over straight walls): middle x, z, radius r, from y0 to y1, its floor at zb
  const tonne = (x, z, r, y0, y1, zb, n = 16, hw = r) => {
    const E = [
      [0, 1, 0, -y0],
      [0, -1, 0, y1],
      [0, 0, 1, -zb],
    ];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI,
        c = Math.cos(a),
        s = Math.sin(a);
      if (hw < r && s < -0.2) continue; // (a vault: only its upper side is round)
      E.push(ebene([-c, 0, -s], [x + c * r, 0, z + s * r]));
    }
    if (hw < r) E.push([1, 0, 0, hw - x], [-1, 0, 0, hw + x]);
    return { ebenen: E, box: [x - hw, x + hw, y0, y1, zb, z + r] };
  };
  const tiefeIn = (T, x, y, z) => {
    let d = 1e9;
    for (const e of T.ebenen) d = min(d, e[0] * x + e[1] * y + e[2] * z + e[3]);
    return d;
  };
  // how deep a point lies in the room (negative: outside)
  const tiefe = (R, x, y, z) => {
    let d = -1e9;
    for (const T of R.teile) d = max(d, tiefeIn(T, x, y, z));
    return d;
  };
  // the nearest place at least e inside
  function hinein(R, p, e = 0.05) {
    let [x, y, z] = p;
    for (let k = 0; k < 8; k++) {
      let best = null,
        bd = -1e9;
      for (const T of R.teile) {
        const d = tiefeIn(T, x, y, z);
        if (d > bd) [best, bd] = [T, d];
      }
      if (bd >= e - 1e-4) break;
      for (const E of best.ebenen) {
        const d = E[0] * x + E[1] * y + E[2] * z + E[3];
        if (d < e) {
          x += E[0] * (e - d);
          y += E[1] * (e - d);
          z += E[2] * (e - d);
        }
      }
    }
    return [x, y, z];
  }
  const boxVon = R =>
    R.teile.reduce(
      (b, T) => b.map((v, i) => (i % 2 ? max(v, T.box[i]) : min(v, T.box[i]))),
      [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]
    );
  // ---------------- the walls, floor and ceiling in pieces ----------------
  const schneide = (P, e) => {
    // a polygon cut by a plane: what lies inside
    const out = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length],
        da = e[0] * a[0] + e[1] * a[1] + e[2] * a[2] + e[3],
        db = e[0] * b[0] + e[1] * b[1] + e[2] * b[2] + e[3];
      if (da >= 0) out.push(a);
      if (da >= 0 !== db >= 0) {
        const t = da / (da - db);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
      }
    }
    return out;
  };
  const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // a level direction in the plane with the normal n
  const achse = n => {
    const q = hypot(n[0], n[1]) > 1e-4 ? [-n[1], n[0], 0] : [1, 0, 0],
      l = hypot(...q);
    return q.map(v => v / l);
  };
  // pieces { c, n, a, art } of about h × h metres
  function flaechen(R, h = 0.55) {
    const out = [];
    for (const T of R.teile)
      for (const E of T.ebenen) {
        const n = E.slice(0, 3),
          u = achse(n),
          v = kreuz(n, u),
          o = n.map(q => -q * E[3]);
        let P = [
          [-40, -40],
          [40, -40],
          [40, 40],
          [-40, 40],
        ].map(([a, b]) => [0, 1, 2].map(k => o[k] + u[k] * a + v[k] * b));
        for (const F of T.ebenen) if (F !== E && P.length) P = schneide(P, F);
        if (P.length < 3) continue;
        const A = P.map(p => p[0] * u[0] + p[1] * u[1] + p[2] * u[2]),
          B = P.map(p => p[0] * v[0] + p[1] * v[1] + p[2] * v[2]),
          [a0, a1, b0, b1] = [min(...A), max(...A), min(...B), max(...B)],
          na = max(1, round((a1 - a0) / h)),
          nb = max(1, round((b1 - b0) / h));
        for (let i = 0; i < na; i++)
          for (let j = 0; j < nb; j++) {
            let Q = P;
            const [x0, x1] = [a0 + ((a1 - a0) * i) / na, a0 + ((a1 - a0) * (i + 1)) / na],
              [y0, y1] = [b0 + ((b1 - b0) * j) / nb, b0 + ((b1 - b0) * (j + 1)) / nb];
            for (const F of [
              [...u, -x0],
              [...u.map(q => -q), x1],
              [...v, -y0],
              [...v.map(q => -q), y1],
            ])
              if (Q.length) Q = schneide(Q, F);
            if (Q.length < 3) continue;
            let a = 0;
            const c = [0, 0, 0];
            for (let k = 1; k + 1 < Q.length; k++) {
              const w = hypot(
                ...kreuz(
                  Q[k].map((q, m) => q - Q[0][m]),
                  Q[k + 1].map((q, m) => q - Q[0][m])
                )
              );
              a += w / 2;
              for (let m = 0; m < 3; m++) c[m] += ((Q[0][m] + Q[k][m] + Q[k + 1][m]) / 3) * (w / 2);
            }
            if (a < 0.012) continue;
            for (let m = 0; m < 3; m++) c[m] /= a;
            // where two parts of the room meet there is no wall
            if (
              R.teile.some(
                S => S !== T && tiefeIn(S, c[0] + n[0] * 0.02, c[1] + n[1] * 0.02, c[2] + n[2] * 0.02) > 0.015
              )
            )
              continue;
            out.push({ c, n, a, art: n[2] > 0.7 ? 'boden' : n[2] < -0.25 ? 'decke' : 'wand' });
          }
      }
    return out;
  }
  // ---------------- what is in the way ----------------
  // is the way from a to b free: of furniture, and (in a room of several parts) of its walls
  function freiVon(R) {
    const M = R.moebel || [],
      mehr = R.teile.length > 1;
    return (ax, ay, az, bx, by, bz, moebel = true) => {
      const dx = bx - ax,
        dy = by - ay,
        dz = bz - az;
      if (mehr) {
        // the stretches of the way inside each part have to cover it from end to end
        let bis = 0;
        for (let runde = 0; bis < 1 && runde < R.teile.length; runde++) {
          let weiter = bis;
          for (const T of R.teile) {
            let t0 = 0,
              t1 = 1;
            const E = T.ebenen;
            for (let i = 0; i < E.length && t0 < t1; i++) {
              const e = E[i],
                da = e[0] * ax + e[1] * ay + e[2] * az + e[3] + 0.03,
                d = e[0] * dx + e[1] * dy + e[2] * dz;
              if (da < 0) {
                if (d <= 0) t0 = 2;
                else t0 = max(t0, -da / d);
              } else if (d < 0) t1 = min(t1, -da / d);
            }
            if (t0 <= bis + 0.01 && t1 > weiter) weiter = t1;
          }
          if (weiter <= bis) return false;
          bis = weiter;
        }
        if (bis < 1) return false;
      }
      if (moebel)
        for (let i = 0; i < M.length; i++) {
          const b = M[i];
          let t0 = 0.02,
            t1 = 0.98;
          let lo = (b[0] - ax) / dx,
            hi = (b[1] - ax) / dx;
          if (dx === 0) {
            if (ax < b[0] || ax > b[1]) continue;
          } else {
            t0 = max(t0, min(lo, hi));
            t1 = min(t1, max(lo, hi));
          }
          if (t0 >= t1) continue;
          lo = (b[2] - ay) / dy;
          hi = (b[3] - ay) / dy;
          if (dy === 0) {
            if (ay < b[2] || ay > b[3]) continue;
          } else {
            t0 = max(t0, min(lo, hi));
            t1 = min(t1, max(lo, hi));
          }
          if (t0 >= t1) continue;
          lo = (b[4] - az) / dz;
          hi = (b[5] - az) / dz;
          if (dz === 0) {
            if (az < b[4] || az > b[5]) continue;
          } else {
            t0 = max(t0, min(lo, hi));
            t1 = min(t1, max(lo, hi));
          }
          if (t0 < t1) return false;
        }
      return true;
    };
  }
  // ---------------- the openings ----------------
  // points on an opening, each standing for a small piece of it
  function proben(o, h = 0.26) {
    const lu = 2 * hypot(...o.u),
      lv = 2 * hypot(...o.v),
      nu = max(2, min(6, round(lu / h))),
      nv = max(2, min(6, round(lv / h))),
      P = [];
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const a = (2 * (i + 0.5)) / nu - 1,
          b = (2 * (j + 0.5)) / nv - 1;
        P.push([0, 1, 2].map(k => o.c[k] + o.u[k] * a + o.v[k] * b));
      }
    return { P, a: (lu * lv) / P.length };
  }
  // what one sees through an opening from inside in the direction w (outwards): [the sky's share, the ground's share], per radiance of a white field
  function draussen(o, s, w) {
    if (w[2] > 0.02) {
      if (o.dach) {
        // under a roof that stands out: its boards, lit by the ground
        const [t, h] = o.dach,
          k = (o.c[2] + h - s[2]) / w[2],
          raus = -(w[0] * o.n[0] + w[1] * o.n[1] + w[2] * o.n[2]) * k;
        if (k <= 0 || raus < t) return [0.03, 0.3];
      }
      // (hedges and trees over the horizon, then sky, brightest low down)
      const b = min(1, max(0, (w[2] - 0.08) / 0.2));
      return [b * (1.2 - 0.3 * w[2]), (1 - b) * 0.45];
    }
    return [0, 1];
  }
  // ---------------- the solution ----------------
  // the grid: nx × ny × nz points over the room and a step round it
  function gitter(R, h = 0.3) {
    const b = boxVon(R),
      n = [0, 2, 4].map(i => max(5, min(26, ceil((b[i + 1] - b[i]) / h) + 2))),
      // the outermost points lie half a step outside
      st = [0, 1, 2].map(i => (b[2 * i + 1] - b[2 * i]) / (n[i] - 2)),
      o = [0, 1, 2].map(i => b[2 * i] - st[i] / 2);
    return {
      b,
      n,
      st,
      o,
      N: n[0] * n[1] * n[2],
      lo: [0, 1, 2].map(i => o[i] - st[i] / 2),
      gr: [0, 1, 2].map(i => n[i] * st[i]),
    };
  }
  // a point of the grid that lies in a cupboard or a table takes the light before its nearest face (the top, else a side): what one sees of furniture is its
  // faces, and they would otherwise be half as dark as its inside. Deep in it and near the floor – under a table, behind the sofa – it stays dark
  function ausMoebel(R, p, st) {
    let q = p;
    for (const b of R.moebel || []) {
      if (q[0] <= b[0] || q[0] >= b[1] || q[1] <= b[2] || q[1] >= b[3] || q[2] <= b[4] || q[2] >= b[5]) continue;
      let best = null,
        bd = 1;
      for (const [i, w, k, f] of [
        [2, b[5], 1, 1.05],
        // (an open shelf is as deep as this: its boards are lit from its front)
        [0, b[0], -1, 0.98],
        [0, b[1], 1, 0.98],
        [1, b[2], -1, 0.98],
        [1, b[3], 1, 0.98],
      ]) {
        const d = abs(q[i] - w) / (st[i] * f);
        if (d >= bd || (i < 2 && q[2] < b[4] + 0.4)) continue;
        const r = q.slice();
        r[i] = w + 0.04 * k;
        if (tiefe(R, ...r) < 0.03) continue;
        if (
          R.moebel.some(
            c => c !== b && r[0] > c[0] && r[0] < c[1] && r[1] > c[2] && r[1] < c[3] && r[2] > c[4] && r[2] < c[5]
          )
        )
          continue;
        [best, bd] = [r, d];
      }
      if (best) return best;
    }
    return q;
  }
  const NQ = 6; // numbers a point and source: phi r g b, D x y z
  function* loese(R, opt = {}) {
    const G = gitter(R, opt.h),
      { n, st, o, N } = G,
      // where every point's light is taken: those outside just inside the wall
      P = new Float32Array(N * 3),
      T = new Float32Array(N);
    for (let k = 0, i = 0; k < n[2]; k++)
      for (let j = 0; j < n[1]; j++)
        for (let l = 0; l < n[0]; l++, i++) {
          const p = [o[0] + l * st[0], o[1] + j * st[1], o[2] + k * st[2]];
          T[i] = tiefe(R, ...p);
          P.set(ausMoebel(R, T[i] < 0.05 ? hinein(R, p, 0.05) : p, st), i * 3);
        }
    yield 'gitter';
    const F = flaechen(R, opt.f || 0.62),
      nf = F.length,
      C = { boden: R.farbe.boden, wand: R.farbe.wand, decke: R.farbe.decke },
      rho = new Float32Array(nf * 3);
    F.forEach((f, i) => rho.set(f.farbe || C[f.art], i * 3));
    const frei = freiVon(R),
      mehr = R.teile.length > 1;
    // how much of its light each piece throws onto each other one
    const K = new Float32Array(nf * nf);
    for (let i = 0; i < nf; i++) {
      const a = F[i];
      for (let j = i + 1; j < nf; j++) {
        const b = F[j],
          dx = b.c[0] - a.c[0],
          dy = b.c[1] - a.c[1],
          dz = b.c[2] - a.c[2],
          r2 = dx * dx + dy * dy + dz * dz,
          ca = dx * a.n[0] + dy * a.n[1] + dz * a.n[2],
          cb = -(dx * b.n[0] + dy * b.n[1] + dz * b.n[2]);
        if (ca <= 1e-4 || cb <= 1e-4) continue;
        if (
          mehr &&
          !frei(
            a.c[0] + a.n[0] * 0.04,
            a.c[1] + a.n[1] * 0.04,
            a.c[2] + a.n[2] * 0.04,
            b.c[0] + b.n[0] * 0.04,
            b.c[1] + b.n[1] * 0.04,
            b.c[2] + b.n[2] * 0.04,
            false
          )
        )
          continue;
        const f = (ca * cb) / (r2 * PI * r2);
        K[i * nf + j] = (f * b.a) / (1 + f * b.a);
        K[j * nf + i] = (f * a.a) / (1 + f * a.a);
      }
      if (i % 24 === 23) yield 'flaechen';
    }
    // (cupboards, curtains, coats and people swallow a sixth of what is on its way)
    for (let i = 0; i < nf; i++) {
      let s = 0;
      for (let j = 0; j < nf; j++) s += K[i * nf + j];
      const k = min(1, 0.84 / max(s, 1e-6));
      for (let j = 0; j < nf; j++) K[i * nf + j] *= k;
    }
    // light on the pieces of the room → what they send out after it went to and fro three times (red, green, blue)
    const strahl = E => {
      const M = new Float32Array(nf * 3),
        X = new Float32Array(nf * 3);
      for (let i = 0; i < nf; i++) for (let c = 0; c < 3; c++) M[i * 3 + c] = rho[i * 3 + c] * E[i];
      for (let k = 0; k < 4; k++) {
        X.fill(0);
        for (let i = 0; i < nf; i++) {
          let r = 0,
            g = 0,
            b = 0;
          for (let j = 0, w = i * nf; j < nf; j++, w++) {
            const f = K[w];
            if (f === 0) continue;
            r += f * M[j * 3];
            g += f * M[j * 3 + 1];
            b += f * M[j * 3 + 2];
          }
          X[i * 3] = rho[i * 3] * (E[i] + r);
          X[i * 3 + 1] = rho[i * 3 + 1] * (E[i] + g);
          X[i * 3 + 2] = rho[i * 3 + 2] * (E[i] + b);
        }
        M.set(X);
      }
      return M;
    };
    // the light thrown back varies slowly: every second point is enough
    const n2 = n.map(v => max(3, ceil(v / 2) + 1)),
      N2 = n2[0] * n2[1] * n2[2],
      s2 = [0, 1, 2].map(i => ((n[i] - 1) * st[i]) / (n2[i] - 1)),
      W = new Float32Array(N2 * nf * 4);
    for (let k = 0, i = 0; k < n2[2]; k++)
      for (let j = 0; j < n2[1]; j++) {
        for (let l = 0; l < n2[0]; l++, i++) {
          const q = hinein(R, [o[0] + l * s2[0], o[1] + j * s2[1], o[2] + k * s2[2]], 0.08);
          let sum = 0;
          for (let f = 0; f < nf; f++) {
            const a = F[f],
              dx = a.c[0] - q[0],
              dy = a.c[1] - q[1],
              dz = a.c[2] - q[2],
              r2 = dx * dx + dy * dy + dz * dz,
              r = sqrt(r2),
              c = -(dx * a.n[0] + dy * a.n[1] + dz * a.n[2]) / (r || 1),
              w = (i * nf + f) * 4;
            if (c <= 0.01) continue;
            if (
              mehr &&
              !frei(q[0], q[1], q[2], a.c[0] + a.n[0] * 0.04, a.c[1] + a.n[1] * 0.04, a.c[2] + a.n[2] * 0.04, false)
            )
              continue;
            const om = (a.a * c) / (r2 + a.a * 0.32);
            sum += om;
            W[w] = om / PI;
            W[w + 1] = (om * dx) / (r * PI);
            W[w + 2] = (om * dy) / (r * PI);
            W[w + 3] = (om * dz) / (r * PI);
          }
          // (all round there are 4 π)
          const s = min(1.6, (4 * PI) / max(sum, 1e-3));
          for (let f = 0, w = i * nf * 4; f < nf * 4; f++, w++) W[w] *= s;
        }
        yield 'rueckwurf';
      }
    const Q = [];
    // a source from its light on the pieces (E) and its direct light at the points (phi, D as given)
    function* quelle(g, art, E, phi, D) {
      const M = strahl(E);
      yield 'strahl';
      const X = new Float32Array(N2 * NQ);
      for (let i = 0; i < N2; i++) {
        let r = 0,
          gr = 0,
          b = 0,
          dx = 0,
          dy = 0,
          dz = 0;
        for (let f = 0, w = i * nf * 4; f < nf; f++, w += 4) {
          const om = W[w];
          if (om === 0) continue;
          const mr = M[f * 3],
            mg = M[f * 3 + 1],
            mb = M[f * 3 + 2],
            y = 0.2126 * mr + 0.7152 * mg + 0.0722 * mb;
          r += om * mr;
          gr += om * mg;
          b += om * mb;
          dx += W[w + 1] * y;
          dy += W[w + 2] * y;
          dz += W[w + 3] * y;
        }
        X.set([r, gr, b, dx, dy, dz], i * NQ);
        if (i % 160 === 159) yield 'sammeln';
      }
      const A = new Float32Array(N * NQ);
      for (let k = 0, i = 0; k < n[2]; k++) {
        const z = min(n2[2] - 1.0001, (k * st[2]) / s2[2]),
          z0 = floor(z),
          fz = z - z0;
        for (let j = 0; j < n[1]; j++) {
          const y = min(n2[1] - 1.0001, (j * st[1]) / s2[1]),
            y0 = floor(y),
            fy = y - y0;
          for (let l = 0; l < n[0]; l++, i++) {
            const x = min(n2[0] - 1.0001, (l * st[0]) / s2[0]),
              x0 = floor(x),
              fx = x - x0,
              a = i * NQ;
            for (let c = 0; c < 8; c++) {
              const w = (c & 1 ? fx : 1 - fx) * (c & 2 ? fy : 1 - fy) * (c & 4 ? fz : 1 - fz);
              if (w < 1e-5) continue;
              const q = ((z0 + (c >> 2)) * n2[1] + y0 + ((c >> 1) & 1)) * n2[0] + x0 + (c & 1);
              for (let m = 0; m < NQ; m++) A[a + m] += w * X[q * NQ + m];
            }
            if (phi) {
              A[a] += phi[i];
              A[a + 1] += phi[i];
              A[a + 2] += phi[i];
              A[a + 3] += D[i * 3];
              A[a + 4] += D[i * 3 + 1];
              A[a + 5] += D[i * 3 + 2];
            }
          }
        }
      }
      Q.push({ g, art, A });
      yield 'quelle';
    }
    // ---- sky and ground through the openings, group by group ----
    const gruppen = [...new Set((R.oeff || []).map(q => q.g || 'fest'))];
    for (const g of gruppen) {
      const O = R.oeff
          .filter(q => (q.g || 'fest') === g)
          .map(q => {
            const a = proben(q);
            // (seen from the room each of them stands just inside the wall)
            return Object.assign(a, { q, I: a.P.map(s => hinein(R, s, 0.02)) });
          }),
        E = [new Float32Array(nf), new Float32Array(nf)],
        phi = [new Float32Array(N), new Float32Array(N)],
        D = [new Float32Array(N * 3), new Float32Array(N * 3)];
      const eines = (x, y, z, fn) => {
        for (const { P: S, I, a, q } of O)
          for (let k = 0; k < S.length; k++) {
            const s = S[k],
              i = I[k],
              dx = s[0] - x,
              dy = s[1] - y,
              dz = s[2] - z,
              r2 = dx * dx + dy * dy + dz * dz,
              r = sqrt(r2),
              cw = -(dx * q.n[0] + dy * q.n[1] + dz * q.n[2]) / (r || 1);
            if (cw <= 0.01 || r < 1e-3) continue;
            if (!frei(x, y, z, i[0], i[1], i[2])) continue;
            const w = [dx / r, dy / r, dz / r],
              d = draussen(q, s, w),
              om = (q.t * a * cw) / (r2 + a * 0.45) / PI;
            fn(w, om * d[0], om * d[1]);
          }
      };
      for (let i = 0; i < nf; i++) {
        const f = F[i];
        eines(f.c[0] + f.n[0] * 0.03, f.c[1] + f.n[1] * 0.03, f.c[2] + f.n[2] * 0.03, (w, a, b) => {
          const c = max(0, w[0] * f.n[0] + w[1] * f.n[1] + w[2] * f.n[2]);
          E[0][i] += a * c;
          E[1][i] += b * c;
        });
        if (i % 40 === 39) yield 'fenster';
      }
      for (let i = 0; i < N; i++) {
        if (T[i] > -1.6 * max(...st))
          eines(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], (w, a, b) => {
            phi[0][i] += a;
            phi[1][i] += b;
            for (let m = 0; m < 3; m++) {
              D[0][i * 3 + m] += a * w[m];
              D[1][i * 3 + m] += b * w[m];
            }
          });
        if (i % 100 === 99) yield 'fenster';
      }
      yield* quelle(g, 'himmel', E[0], phi[0], D[0]);
      yield* quelle(g, 'grund', E[1], phi[1], D[1]);
    }
    // ---- lamps: one candela each ----
    for (const L of R.lampen || []) {
      const E = new Float32Array(nf),
        phi = new Float32Array(N),
        D = new Float32Array(N * 3);
      for (const [lx, ly, lz, k] of L.orte || [[...L.c, 1]]) {
        for (let i = 0; i < nf; i++) {
          const f = F[i],
            dx = lx - f.c[0],
            dy = ly - f.c[1],
            dz = lz - f.c[2],
            r2 = dx * dx + dy * dy + dz * dz + 0.03,
            r = sqrt(r2),
            c = (dx * f.n[0] + dy * f.n[1] + dz * f.n[2]) / r;
          if (c > 0 && frei(f.c[0] + f.n[0] * 0.03, f.c[1] + f.n[1] * 0.03, f.c[2] + f.n[2] * 0.03, lx, ly, lz))
            E[i] += (k * c) / r2;
        }
        for (let i = 0; i < N; i++) {
          if (T[i] < -1.6 * max(...st)) continue;
          const dx = lx - P[i * 3],
            dy = ly - P[i * 3 + 1],
            dz = lz - P[i * 3 + 2],
            r2 = dx * dx + dy * dy + dz * dz + 0.03,
            r = sqrt(r2);
          if (frei(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], lx, ly, lz)) {
            phi[i] += k / r2;
            D[i * 3] += (k * dx) / r / r2;
            D[i * 3 + 1] += (k * dy) / r / r2;
            D[i * 3 + 2] += (k * dz) / r / r2;
          }
          if (i % 400 === 399) yield 'lampe';
        }
      }
      yield* quelle(L.g, 'lampe', E, null, null);
      // its light straight from it: only where no real light stands for the lamp
      const A = new Float32Array(N * NQ);
      for (let i = 0; i < N; i++) {
        A[i * NQ] = A[i * NQ + 1] = A[i * NQ + 2] = phi[i];
        A.set(D.subarray(i * 3, i * 3 + 3), i * NQ + 3);
      }
      Q.push({ g: L.g, art: 'direkt', A });
    }
    const sol = { R, G, T, F, Q, nf, frei, quelle, gewinn: 1 };
    sol.gewinn = gewinnVon(sol);
    return sol;
  }
  // the sun: what its beam through the openings lights inside, thrown back (the beam itself is the sun's own light with its shadow, drawn by the renderer).
  // w: the way to it, in the building's frame. Replaces the solution's source 'sonne'
  function* sonne(sol, w) {
    const { R, F, nf, frei } = sol,
      E = new Float32Array(nf);
    if (w[2] > 0.02)
      for (let i = 0; i < nf; i++) {
        const f = F[i],
          c = f.n[0] * w[0] + f.n[1] * w[1] + f.n[2] * w[2];
        if (c <= 0.02) continue;
        // four points of the piece looked back along the beam
        const u = achse(f.n),
          v = kreuz(f.n, u),
          h = sqrt(f.a) / 4;
        for (const [a, b] of [
          [-h, -h],
          [h, -h],
          [h, h],
          [-h, h],
        ]) {
          const p = [0, 1, 2].map(k => f.c[k] + f.n[k] * 0.02 + u[k] * a + v[k] * b);
          for (const q of R.oeff || []) {
            const vn = w[0] * q.n[0] + w[1] * q.n[1] + w[2] * q.n[2];
            if (vn >= -0.02) continue; // (it does not shine through this one)
            const t = ((q.c[0] - p[0]) * q.n[0] + (q.c[1] - p[1]) * q.n[1] + (q.c[2] - p[2]) * q.n[2]) / vn;
            if (t <= 0) continue;
            const s = [0, 1, 2].map(k => p[k] + w[k] * t),
              d = [0, 1, 2].map(k => s[k] - q.c[k]),
              lu = q.u[0] ** 2 + q.u[1] ** 2 + q.u[2] ** 2,
              lv = q.v[0] ** 2 + q.v[1] ** 2 + q.v[2] ** 2;
            if (
              abs(d[0] * q.u[0] + d[1] * q.u[1] + d[2] * q.u[2]) > lu ||
              abs(d[0] * q.v[0] + d[1] * q.v[1] + d[2] * q.v[2]) > lv
            )
              continue;
            if (q.dach) {
              const k = (q.c[2] + q.dach[1] - s[2]) / w[2];
              if (-vn * k < q.dach[0]) continue;
            }
            if (!frei(p[0], p[1], p[2], s[0], s[1], s[2])) continue;
            E[i] += (c * q.t) / 4;
            break;
          }
        }
        if (i % 60 === 59) yield 'sonne';
      }
    const alt = sol.Q.findIndex(q => q.art === 'sonne');
    let s = 0;
    for (let i = 0; i < nf; i++) s += E[i] * F[i].a;
    if (s < 1e-3) {
      if (alt >= 0) sol.Q.splice(alt, 1);
      return 0;
    }
    const n0 = sol.Q.length;
    yield* sol.quelle('sonne', 'sonne', E, null, null);
    const neu = sol.Q.splice(n0, 1)[0];
    if (alt >= 0) sol.Q[alt] = neu;
    else sol.Q.push(neu);
    return s;
  }
  // where the sun shines in: the openings its beam comes through (w: the way to it), an: how open a group is → [{ c, u, hu, v, hv, l, k }] the strongest first:
  // the middle of the part of the opening it reaches (a roof that stands out shades its upper part), its two directions with half their lengths, how far
  // the beam gets through the room, how much light it carries
  function strahlen(R, w, an = () => 1) {
    const out = [];
    if (w[2] < 0.03) return out;
    for (const q of R.oeff || []) {
      const offen = an(q.g || 'fest'),
        vn = w[0] * q.n[0] + w[1] * q.n[1] + w[2] * q.n[2];
      if (offen < 0.25 || q.t < 0.3 || vn > -0.1) continue;
      const hu = hypot(...q.u),
        hv = hypot(...q.v),
        u = q.u.map(e => e / hu),
        v = q.v.map(e => e / hv);
      let oben = hv;
      if (q.dach && v[2] > 0.5) oben = min(hv, (q.dach[1] - (q.dach[0] * w[2]) / -vn) / v[2]);
      if (oben < 0.12 - hv) continue;
      const m = (oben - hv) / 2,
        h = (oben + hv) / 2,
        c = q.c.map((e, k) => e + v[k] * m + q.n[k] * 0.03);
      let l = 0;
      while (l < 7 && tiefe(R, c[0] - w[0] * (l + 0.1), c[1] - w[1] * (l + 0.1), c[2] - w[2] * (l + 0.1)) > -0.02)
        l += 0.1;
      if (l < 0.4) continue;
      out.push({ c, u, hu, v, hv: h, l, k: offen * q.t * -vn * 4 * hu * h });
    }
    return out.sort((a, b) => b.k - a.k);
  }
  // The eye gets used to a room: what a thirtieth of the light outside is there looks like a third of it. How much brighter the daylight is shown than
  // it is: so much that at the height of a table the room has on average what a pleasant room of its windows has
  const HIM = 1,
    GRU = 0.3;
  function gewinnVon(sol) {
    const { G, T, Q, R } = sol,
      b = G.b,
      // (the inside of a cupboard is no part of the room)
      inMoebel = (x, y, z) =>
        (R.moebel || []).some(m => x > m[0] && x < m[1] && y > m[2] && y < m[3] && z > m[4] && z < m[5]);
    let s = 0,
      m = 0;
    for (const q of Q) q.m = 0;
    for (let k = 0, i = 0; k < G.n[2]; k++)
      for (let j = 0; j < G.n[1]; j++)
        for (let l = 0; l < G.n[0]; l++, i++) {
          const z = G.o[2] + k * G.st[2];
          if (
            T[i] < 0.12 ||
            z < b[4] + 0.4 ||
            z > b[4] + 1.6 ||
            inMoebel(G.o[0] + l * G.st[0], G.o[1] + j * G.st[1], z)
          )
            continue;
          let e = 0;
          for (const q of Q)
            if (q.art === 'himmel' || q.art === 'grund') {
              const a = i * NQ,
                v = ((q.art === 'himmel' ? HIM : GRU) * (q.A[a] + q.A[a + 1] + q.A[a + 2])) / 12;
              e += v;
              q.m += v; // (what this source brings on the whole: anpassung)
            }
          s += log2(max(e, 1e-5));
          m++;
        }
    if (!m) return 1;
    const mittel = pow(2, s / m); // (as the eye takes it: by steps)
    const fl = (R.oeff || []).reduce((q, o) => q + 4 * hypot(...o.u) * hypot(...o.v) * o.t, 0),
      bo = sol.F.filter(f => f.art === 'boden').reduce((q, f) => q + f.a, 0) || 1,
      ziel = (R.hell || 1) * (0.44 + 0.24 * min(1, fl / bo / 0.16)); // (hell: a room meant to be dim – a sauna)
    return max(1, min(26, ziel / mittel));
  }
  // … and when the gate, the door or the curtains are shut the eye makes up for half of what is missing (by steps), five times at the most: a garage with
  // its gate shut is dusky, not black
  function anpassung(sol, an) {
    let voll = 0,
      jetzt = 0;
    for (const q of sol.Q)
      if (q.m) {
        voll += q.m;
        jetzt += q.m * an(q.g);
      }
    return voll > 0 ? max(1, min(5, sqrt(voll / max(jetzt, 1e-9)))) : 1;
  }
  // ---------------- the two pictures ----------------
  // S: { himmel: [r, g, b], grund: [r, g, b], sonne: [r, g, b], g: { group: 0 … 1 }, lampe: { key: [r, g, b] }, direkt: { key: false }, dreh } – light outside on
  // level ground (as three counts it), what the ground sends back, the sun's, how open each group is, the lamps' candela, for which of them a real light
  // stands (only what the room throws back of it counts), and how a direction of the room is turned into the world. A: red, green, blue as powers of two between lo and hi,
  // alpha how deep the point lies in the room (½ the wall, 0,8 m the whole range); B: the way the light comes from
  const TIEF = 0.8,
    // … what lies outside counts as 6 cm outside at the most: read between the points, a corner of the room would else be taken for the garden
    AUSSEN = -0.06;
  function mische(sol, S, ziel) {
    const { G, T, Q, R } = sol,
      N = G.N,
      A = ziel ? ziel.a : new Uint8Array(N * 4),
      B = ziel ? ziel.b : new Uint8Array(N * 4),
      X = sol.X || (sol.X = new Float32Array(N * NQ));
    X.fill(0);
    const an = k => (S.g && S.g[k] !== undefined ? S.g[k] : 1),
      gewinn = min(48, sol.gewinn * anpassung(sol, an));
    let lampen = null;
    for (const q of Q) {
      let c, Y;
      if (q.art === 'lampe' || q.art === 'direkt') {
        c = S.lampe && S.lampe[q.g];
        if (!c || c[0] + c[1] + c[2] < 1e-4 || (q.art === 'direkt' && S.direkt && S.direkt[q.g] === false)) continue;
        Y = lampen || (lampen = sol.Y || (sol.Y = new Float32Array(N * NQ)));
        if (lampen && !sol.yRein) Y.fill(0);
        sol.yRein = true;
      } else {
        const k = q.art === 'sonne' ? 1 : an(q.g);
        if (k < 0.004) continue;
        c = (S[q.art] || [0, 0, 0]).map(v => v * k * gewinn);
        if (c[0] + c[1] + c[2] < 1e-5) continue;
        Y = X;
      }
      const y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2],
        q6 = q.A;
      for (let i = 0; i < N * NQ; i += NQ) {
        Y[i] += c[0] * q6[i];
        Y[i + 1] += c[1] * q6[i + 1];
        Y[i + 2] += c[2] * q6[i + 2];
        Y[i + 3] += y * q6[i + 3];
        Y[i + 4] += y * q6[i + 4];
        Y[i + 5] += y * q6[i + 5];
      }
    }
    sol.yRein = false;
    // daylight close to a window: the eye takes it in as less than it is – a soft shoulder, so that a face that looks straight at the window comes near what
    // lies in the shade outside, but not over it
    const H = S.himmel || [1, 1, 1],
      oben = max(1e-6, (0.2126 * H[0] + 0.7152 * H[1] + 0.0722 * H[2]) * 1.25);
    // a room of brown wood throws back brown light; the eye takes half of that for white
    const F3 = [0, 0, 0];
    for (let i = 0; i < N; i += 3) if (T[i] > 0.1) for (let m = 0; m < 3; m++) F3[m] += X[i * NQ + m];
    const fy = 0.2126 * F3[0] + 0.7152 * F3[1] + 0.0722 * F3[2],
      hy = 0.2126 * H[0] + 0.7152 * H[1] + 0.0722 * H[2],
      w3 = F3.map((v, m) => (fy > 1e-9 && hy > 1e-9 ? pow(max(0.2, v / fy / (H[m] / hy)), -0.7) : 1)),
      wy = 0.2126 * w3[0] + 0.7152 * w3[1] + 0.0722 * w3[2];
    // the lead's rule (23.12.2026): a room without a lamp is never darker in the evening than its windows' dusk and an even light all round – the eye gets used
    // to the dark. What the windows bring comes on top of it; where a lamp burns hardly any of it is left, or the room would be lit up, not cosy. By day a last trace of it: no
    // corner is black
    const L3 = [0, 0, 0];
    let zl = 0;
    if (lampen)
      for (let i = 0; i < N; i += 3)
        if (T[i] > 0.1) {
          for (let m = 0; m < 3; m++) L3[m] += lampen[i * NQ + m] / 4;
          zl++;
        }
    const ly = zl ? (0.2126 * L3[0] + 0.7152 * L3[1] + 0.0722 * L3[2]) / zl : 0,
      boden0 = (0.09 + 1.36 * (S.nacht || 0)) * (1 - 0.84 * min(1, ly / max(1e-6, 0.3 * hy))) * (R.hell || 1),
      G3 = H.map(v => (hy + (v - hy) * 0.22) * boden0),
      // (a fire makes everything orange; the eye takes a third of that back)
      v3 = L3.map(v => (ly > 1e-9 ? pow(max(0.15, v / zl / ly), -0.33) : 1)),
      vy = 0.2126 * v3[0] + 0.7152 * v3[1] + 0.0722 * v3[2];
    let hoch = 1e-6;
    for (let i = 0; i < N * NQ; i += NQ) {
      const y = (0.2126 * X[i] + 0.7152 * X[i + 1] + 0.0722 * X[i + 2]) / 4,
        // (the light on that face: licht() at its fullest)
        l = y > 1e-9 ? min(0.98, hypot(X[i + 3], X[i + 4], X[i + 5]) / (4 * y)) : 0,
        a = (1 - l) / (1 + l),
        k = 1 / (1 + (y * (a + (1 - a) * (2 + 2 * l))) / oben) / 4;
      for (let m = 0; m < 3; m++) X[i + m] = hypot((X[i + m] * k * w3[m]) / wy, G3[m]);
      for (let m = 3; m < NQ; m++) X[i + m] *= k;
      if (lampen) for (let m = 0; m < NQ; m++) X[i + m] += (lampen[i + m] / 4) * (m < 3 ? v3[m] / vy : 1);
      hoch = max(hoch, X[i], X[i + 1], X[i + 2]);
    }
    const hi = log2(hoch) + 0.01,
      lo = hi - 9.5,
      f = 255 / (hi - lo);
    for (let i = 0, a = 0, x = 0; i < N; i++, a += 4, x += NQ) {
      for (let m = 0; m < 3; m++) A[a + m] = max(0, min(255, round((log2(max(X[x + m], 1e-9)) - lo) * f)));
      A[a + 3] = max(0, min(255, round((0.5 + max(AUSSEN, T[i]) / TIEF) * 255)));
      const y = 0.2126 * X[x] + 0.7152 * X[x + 1] + 0.0722 * X[x + 2];
      let bx = X[x + 3] / max(y, 1e-9),
        by = X[x + 4] / max(y, 1e-9),
        bz = X[x + 5] / max(y, 1e-9);
      const l = hypot(bx, by, bz);
      if (l > 0.98) {
        bx *= 0.98 / l;
        by *= 0.98 / l;
        bz *= 0.98 / l;
      }
      const w = S.dreh ? S.dreh(bx, by, bz) : [bx, by, bz];
      for (let m = 0; m < 3; m++) B[a + m] = round((w[m] + 1) * 127.5);
      B[a + 3] = 255;
    }
    return { a: A, b: B, lo, hi, hoch };
  }
  // how much of the mean light A a face gets that looks along n, for the way b the light comes from (a fit that keeps the whole of it and is exact for light
  // from one side and from all sides; core/assets.js raumE is the same)
  function licht(b, n) {
    const l = min(0.999, hypot(...b)),
      q = l > 1e-4 ? 0.5 + (0.5 * (b[0] * n[0] + b[1] * n[1] + b[2] * n[2])) / l : 0.5,
      e = 1 + 2 * l,
      a = (1 - l) / (1 + l);
    return a + (1 - a) * (e + 1) * pow(max(0, q), e);
  }
  // the light at a point on a face that looks along n, read as the shader does (tests, previews): [r, g, b] or null outside. Read 7 cm before the face: the
  // inner side of a wall, a door or a window's frame gets the room's light, its outer side the garden's, however thin it is
  const VOR = 0.07;
  // (nb: n as the pictures' directions are turned, where they lie in the world)
  function lies(sol, M, p0, n, nb = n) {
    const { G } = sol,
      p = p0.map((v, i) => v + n[i] * VOR),
      q = [0, 1, 2].map(i => ((p[i] - G.lo[i]) / G.gr[i]) * G.n[i] - 0.5);
    if (q.some((v, i) => v < -0.5 || v > G.n[i] - 0.5)) return null;
    const i0 = q.map((v, i) => max(0, min(G.n[i] - 2, floor(v)))),
      f = q.map((v, i) => max(0, min(1, v - i0[i]))),
      a = [0, 0, 0, 0],
      b = [0, 0, 0];
    for (let c = 0; c < 8; c++) {
      const w = (c & 1 ? f[0] : 1 - f[0]) * (c & 2 ? f[1] : 1 - f[1]) * (c & 4 ? f[2] : 1 - f[2]),
        i = (((i0[2] + (c >> 2)) * G.n[1] + i0[1] + ((c >> 1) & 1)) * G.n[0] + i0[0] + (c & 1)) * 4;
      for (let m = 0; m < 4; m++) a[m] += (w * M.a[i + m]) / 255;
      for (let m = 0; m < 3; m++) b[m] += (w * M.b[i + m]) / 255;
    }
    if (a[3] < 0.503) return null;
    const k = licht(
      b.map(v => v * 2 - 1),
      nb
    );
    return [0, 1, 2].map(m => pow(2, M.lo + a[m] * (M.hi - M.lo)) * k);
  }
  // everything at once (tests, previews)
  const ganz = (it, zeit = 1e9) => {
    let r = it.next();
    for (let i = 0; !r.done && i < zeit; i++) r = it.next();
    return r.value;
  };
  return {
    ebene,
    quader,
    rund,
    tonne,
    tiefe,
    hinein,
    boxVon,
    flaechen,
    freiVon,
    ausMoebel,
    proben,
    draussen,
    gitter,
    loese,
    sonne,
    strahlen,
    gewinnVon,
    anpassung,
    mische,
    licht,
    lies,
    ganz,
    TIEF,
    VOR,
    NQ,
    exp,
  };
})();
