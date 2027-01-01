// ===================== planer: gathered pictures, what of it can be reckoned without the garden (IDREIHEN) =====================
//   IDREIHEN.guete(sicher, haelt)    how well a body turned out: 2 good, 1 in doubt (shown, and said so), 0 nothing one would want to see. sicher: how sure its name is from its final
//                                    outline, haelt: how well one still sees from both its sides what it is (id_finden.js wie, haelt), each 0 … 1
//   IDREIHEN.reihen(L)               [{ w, h, d }] → [{ x, y }]: side by side, the tall ones behind, seen from y → ∞; x to the right, metres
//   IDREIHEN.blick(D, az, V, U)      from where one sees all of D, which stand in the garden: [{ x, y, b: half its width, h }] → { x, y, h, r, el, az }: the place looked at, h above the
//                                    ground, from r metres away, el° up, az° round. az: the heading their front has; V: the picture: { t: tan(fov / 2), breit: its width by its height,
//                                    frei: how much of the width no window covers, neben: how far the middle of that lies beside the picture's middle, in heights };
//                                    U: what can stand in between: { bauten: [{ P, h }], baeume: [{ x, y, R, h }], straeucher: [{ x, y, r, h }], boden(x, y) }
export const IDREIHEN = (() => {
  // Measured on 56 photographs, 32 of single things and 24 of whole gardens: the good bodies have 0.7 and more in both together, the crooked ones less than 0.6. (Two good ones lie below:
  // an oven whose arch alone it knows, a bird bath.) What nobody recognises from its sides at all is a mere front, however sure its name
  const guete = (sicher, haelt) => (sicher + haelt < 0.45 ? 0 : sicher + haelt < 0.65 || haelt < 0.13 ? 1 : 2);

  // side by side like a small show: the tall ones stand behind, in front what one would not see there; between two of them one can walk
  function reihen(L) {
    const LUFT = 0.75,
      I = L.map((e, i) => i).sort((p, q) => L[q].h * L[q].w - L[p].h * L[p].w || p - q),
      flaeche = L.reduce((s, e) => s + (e.w + LUFT) * (Math.max(e.d, 0.5) + LUFT), 0),
      breit = Math.max(Math.sqrt(flaeche * 2.1), ...L.map(e => e.w + LUFT)),
      R = [];
    for (const i of I) {
      let r = R[R.length - 1];
      if (!r || r.w + L[i].w + LUFT > breit * 1.12) R.push((r = { w: 0, d: 0, L: [] }));
      r.L.push(i);
      r.w += L[i].w + LUFT;
      r.d = Math.max(r.d, L[i].d);
    }
    const P = [];
    let y = 0;
    for (const r of R) {
      // (the largest of a row in its middle, the others to both sides)
      const M = [];
      r.L.forEach((i, n) => (n % 2 ? M.push(i) : M.unshift(i)));
      let x = -(r.w - LUFT) / 2;
      for (const i of M) {
        P[i] = { x: x + L[i].w / 2, y: y + r.d / 2 };
        x += L[i].w + LUFT;
      }
      y += r.d + LUFT + 0.25;
    }
    const mitte = (y - LUFT - 0.25) / 2;
    return P.map(p => ({ x: Math.round(p.x * 100) / 100, y: Math.round((p.y - mitte) * 100) / 100 }));
  }

  // as far back as it takes, from their front or as near to it as nothing stands in between, from higher up where a house is close
  function blick(D, az, V, U) {
    let best = null;
    for (const el of [21, 32, 45])
      for (const w of [0, 18, -18, 36, -36, 54, -54, 75, -75]) {
        const B = stelle(D, az + w, el, V, U),
          p = D.reduce((s, e) => s + verdeckt(e, B, U, D), 0) / D.length + Math.abs(w) / 300 + (el - 21) / 120;
        if (!best || p < best.p - 1e-9) best = { ...B, p };
      }
    return best;
  }
  function stelle(D, az, el, V, U) {
    const a = (az * Math.PI) / 180,
      e = (el * Math.PI) / 180,
      c = Math.cos(a),
      s = Math.sin(a),
      // (u: to the right in the picture, v: towards the one who looks)
      u = D.map(q => q.y * s - q.x * c),
      v = D.map(q => q.x * s + q.y * c),
      von = Math.min(...u.map((q, i) => q - D[i].b)),
      bis = Math.max(...u.map((q, i) => q + D[i].b)),
      hinten = Math.min(...v.map((q, i) => q - D[i].b)),
      vorn = Math.max(...v.map((q, i) => q + D[i].b)),
      hoch = Math.max(...D.map(q => q.h)),
      r = Math.max(5, (bis - von) / 2 / (V.t * V.breit * V.frei * 0.88), (hoch * Math.cos(e) + (vorn - hinten) * Math.sin(e)) / (V.t * 1.2)) + ((vorn - hinten) / 2) * Math.cos(e), // prettier-ignore
      U0 = (von + bis) / 2 - V.neben * V.t * r,
      V0 = (vorn + hinten) / 2,
      x = V0 * s - U0 * c,
      y = U0 * s + V0 * c,
      h = hoch * 0.4;
    return { x, y, h, r, el, az: ((az % 360) + 360) % 360, auge: [x + s * r * Math.cos(e), y + c * r * Math.cos(e), U.boden(x, y) + h + r * Math.sin(e)] }; // prettier-ignore
  }
  // 0: nothing between this thing and the eye … 1: a house
  function verdeckt(q, { auge: [ax, ay, az] }, U, D) {
    const dx = ax - q.x,
      dy = ay - q.y,
      l2 = dx * dx + dy * dy || 1,
      z0 = U.boden(q.x, q.y) + q.h / 2,
      // how high above the ground one looks past there, at the part k of the way
      hoehe = k => z0 + k * (az - z0) - U.boden(q.x + dx * k, q.y + dy * k);
    for (const { P, h } of U.bauten) {
      let drin = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const [x1, y1] = P[j],
          ex = P[i][0] - x1,
          ey = P[i][1] - y1,
          d = dx * ey - dy * ex,
          k = ((x1 - q.x) * ey - (y1 - q.y) * ex) / d,
          m = ((x1 - q.x) * dy - (y1 - q.y) * dx) / d;
        if (Math.abs(d) > 1e-9 && k > 0 && k < 1 && m >= 0 && m <= 1 && hoehe(k) < h * 0.85) return 1;
        if (P[i][1] > ay !== y1 > ay && ax < (ex * (ay - P[i][1])) / ey + P[i][0]) drin = !drin;
      }
      if (drin && hoehe(1) < h) return 1;
    }
    let zu = 0;
    const steht = (x, y, r) => {
      const k = ((x - q.x) * dx + (y - q.y) * dy) / l2;
      return k > 0.03 && k < 1 && Math.hypot(q.x + dx * k - x, q.y + dy * k - y) < r * 0.8 ? k : 0;
    };
    for (const t of U.baeume) {
      const k = steht(t.x, t.y, t.R || 1.5);
      if (k && hoehe(k) > (t.h || 6) * 0.3 && hoehe(k) < (t.h || 6)) zu += 0.7;
    }
    for (const t of U.straeucher) {
      const k = steht(t.x, t.y, t.r);
      if (k && hoehe(k) < t.h) zu += 0.6;
    }
    // (and one of them another)
    for (const t of D) {
      const k = t !== q && t.h > q.h * 0.6 ? steht(t.x, t.y, t.b) : 0;
      if (k && hoehe(k) < t.h) zu += 0.8;
    }
    return Math.min(1, zu);
  }
  return { guete, reihen, blick };
})();
