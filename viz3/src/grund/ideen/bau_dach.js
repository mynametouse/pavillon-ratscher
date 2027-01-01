// ===================== planer: what a plan says about a roof, put right (BAUDACH, pure) =====================
// Whoever writes a building plan (bau_plan.js) sees the roof of a hut in the photograph, but two things come out otherwise than they were meant (two of 19 plans after real photographs, 1.1.2027):
// „tube“ bends, so the board along a gable, said as eave, ridge, eave, became an arch over a straight roof; and a pole that stands beside a hut stood under its eaves and came out through the shingles.
//   BAUDACH.recht(plan, stuecke) → the plan, such parts of it changed in their place      stuecke: BAUPLAN.stuecke
// What is read again after that stays as it is.
export const BAUDACH = (() => {
  const { abs, acos, max, min, hypot, PI } = Math;
  const NAH = 0.09, // (a line lies on a corner of the roof)
    KNICK = (22 * PI) / 180, // (less than that is a bow drawn in short pieces: the canopy of a swing)
    RAND = 0.4, // (so near the edge of the roof a pole may have been meant beside it)
    UEBER = 0.35; // (so much too long is a slip, more is a pole that is higher than the roof)
  const ort = (M, [x, y, z]) => [0, 1, 2].map(i => M[i] * x + M[3 + i] * y + M[6 + i] * z + M[9 + i]),
    weg = (a, b) => b.map((v, i) => v - a[i]),
    fern = (a, b) => hypot(...weg(a, b));
  // the sides of its roofs where they lie, each as its corners: flat or leaning, above one's head or nearly, no lid and no shelf
  const grund = C =>
    abs(
      C.reduce((s, p, i) => {
        const q = C[(i + 1) % C.length];
        return s + p[0] * q[2] - q[0] * p[2];
      }, 0)
    ) / 2;
  const seiten = S =>
    S.filter(s => s.is === 'panel' && !s.q.sag)
      .map(s => s.q.corners.map(p => ort(s.M, p)))
      .filter(C => grund(C) > 0.25 && min(...C.map(p => p[1])) > 0.8);
  // how high it is over this place, and how steep: null beside it
  function hoehe(C, x, z) {
    for (const [a, b, c] of C.length > 3
      ? [
          [C[0], C[1], C[2]],
          [C[0], C[2], C[3]],
        ]
      : [C]) {
      // prettier-ignore
      const u = weg(a, b),
        v = weg(a, c),
        d = u[0] * v[2] - v[0] * u[2];
      if (abs(d) < 1e-9) continue;
      const s = ((x - a[0]) * v[2] - v[0] * (z - a[2])) / d,
        t = (u[0] * (z - a[2]) - (x - a[0]) * u[2]) / d;
      if (min(s, t, 1 - s - t) < -1e-6) continue;
      return { y: a[1] + s * u[1] + t * v[1], steil: hypot((u[1] * v[2] - v[1] * u[2]) / d, (u[0] * v[1] - v[0] * u[1]) / d) }; // prettier-ignore
    }
    return null;
  }

  // a line from corner to corner of a roof: straight between them
  function gerade(q, D) {
    if (q.is !== 'tube' || q.closed || q.rot || q.path.length < 3 || q.path.length > 5) return;
    const P = q.path,
      E = D.flat();
    if (!P.every(p => E.some(e => fern(p, e) < NAH))) return;
    const knick = i => {
      const [a, b] = [weg(P[i - 1], P[i]), weg(P[i], P[i + 1])];
      return acos(min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (hypot(...a) * hypot(...b) || 1)));
    };
    if (P.some((_, i) => i && i < P.length - 1 && knick(i) < KNICK)) return;
    // (close before and behind each corner another point: nothing is left for the bow to round)
    q.path = P.flatMap((p, i) => {
      if (!i || i === P.length - 1) return [p];
      const um = r => p.map((v, e) => v + ((r[e] - v) * 0.012) / max(0.05, fern(p, r)));
      return [um(P[i - 1]), p, um(P[i + 1])];
    });
  }

  // the edges of all roofs that are no ridge and no valley, seen from above
  function raender(D) {
    const K = D.flatMap((C, n) => C.map((a, i) => ({ n, a, b: C[(i + 1) % C.length] })));
    return K.filter(k => !K.some(o => o.n !== k.n && ((fern(o.a, k.a) < NAH && fern(o.b, k.b) < NAH) || (fern(o.a, k.b) < NAH && fern(o.b, k.a) < NAH)))); // prettier-ignore
  }
  // an upright post with open sky above it and a roof round it: a little too long it ends under the roof, much too long it stands beside it, and takes along what touches it
  function pfosten(q, D, teile) {
    if (q.is !== 'bar' || q.rot || q.repeat) return;
    const [fuss, kopf] = q.from[1] < q.to[1] ? [q.from, q.to] : [q.to, q.from],
      dick = max(...q.thick),
      [x, oben, z] = kopf;
    if (oben - fuss[1] < 1 || hypot(x - fuss[0], z - fuss[2]) > 0.02 || fuss[1] > 0.3 * oben || dick > 0.25) return;
    const H = D.map(C => hoehe(C, x, z)).filter(Boolean);
    if (!H.length || H.some(h => h.y > oben - 0.03)) return;
    const h = H.reduce((a, b) => (b.y < a.y ? b : a));
    if (oben - h.y <= UEBER) {
      kopf[1] = h.y - (h.steil * dick) / 2 - 0.01;
      return;
    }
    // (the nearest way out)
    let raus = null;
    for (const { a, b } of raender(D)) {
      const [dx, dz] = [b[0] - a[0], b[2] - a[2]],
        t = ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1),
        s = [a[0] + dx * t - x, a[2] + dz * t - z],
        l = hypot(...s);
      if (t >= 0 && t <= 1 && l > 1e-6 && l < RAND && (!raus || l < raus.l)) raus = { s, l };
    }
    if (!raus) return;
    const um = raus.s.map(v => (v / raus.l) * (raus.l + dick / 2 + 0.03)),
      neu = [x + um[0], z + um[1]];
    if (D.some(C => hoehe(C, ...neu))) return;
    const schieb = p => ((p[0] += um[0]), (p[2] += um[1])),
      daran = (p, r) => hypot(p[0] - x, p[2] - z) < dick / 2 + r && p[1] > fuss[1] - 0.05 && p[1] < oben + 0.1,
      klein = L => L.every(p => hypot(p[0] - x, p[2] - z) < 0.35);
    for (const o of teile) {
      if (o === q || o.rot || o.repeat || (o.mirror || '') !== (q.mirror || '')) continue;
      if (o.is === 'bar') {
        // (a hook goes along, what holds the pole to the wall reaches as far)
        const E = [o.from, o.to].filter(p => daran(p, 0.02));
        for (const p of E.length && klein([o.from, o.to]) && fern(o.from, o.to) < 0.08 ? [o.from, o.to] : E) schieb(p);
      } else if (o.path) {
        if (!o.closed && o.path.some(p => daran(p, 0.03)) && klein(o.path)) o.path.forEach(schieb);
      } else if (o.at && o.size && max(...o.size) < 0.35 && daran(o.at, max(o.size[0], o.size[2]) / 2 + 0.02)) schieb(o.at); // prettier-ignore
    }
    schieb(q.from);
    schieb(q.to);
  }
  function recht(plan, stuecke) {
    const T = plan.parts.filter(q => (q.is === 'tube' && !q.closed && q.path.length < 6) || (q.is === 'bar' && abs(q.to[1] - q.from[1]) >= 1)); // prettier-ignore
    if (!T.length || ![plan.parts, ...Object.values(plan.groups)].some(L => L.some(q => q.is === 'panel'))) return plan;
    const D = seiten(stuecke(plan));
    if (D.length) for (const q of T) (gerade(q, D), pfosten(q, D, plan.parts));
    return plan;
  }
  return { recht };
})();
