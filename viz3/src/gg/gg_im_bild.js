// ===================== the whole garden in the picture from above (GGIMBILD, pure) =====================
// How far away the camera stands, and beside which point, so that everything given lies in what the panels leave free of the picture – as exactly as the camera draws it (the near end
// of a long garden is larger than its far end). For gardens that say what has to be seen (SITE.punkte, SITE.seite); without them the views are what they were (gg/gg_ansicht_rein.js).
//   GGIMBILD.rahme(punkte, { az, el, W, H, rand: { l, r, t, b }, z, rmin, rmax }) → { x, y, r }
//     punkte [[x, y, z] …]     az, el where the camera stands, seen from the point it looks at (heading, height in degrees)     W × H the picture, rand what covers it (px)
//     z the height of the point looked at     rmin, rmax the camera's limits
export const GGIMBILD = (() => {
  const RAD = Math.PI / 180,
    T = Math.tan(22.5 * RAD); // the picture is 45° high (game/camera.js)
  function rahme(P, { az, el, W, H, rand, z = 0, rmin = 22, rmax = 900 }) {
    const R = { l: 0, r: 0, t: 0, b: 0, ...rand },
      a = az * RAD,
      e = el * RAD,
      luft = 0.03 * Math.min(W, H),
      // what is free, a little air at its edges: left, right, bottom, top from the middle of the picture – in half heights of it, as one metre away from the eye
      mx = (R.l - R.r) / H,
      my = (R.b - R.t) / H,
      bx = (Math.max(240, W - R.l - R.r) - 2 * luft) / H,
      by = (Math.max(200, H - R.t - R.b) - 2 * luft) / H,
      [xl, xr, yb, yt] = [mx - bx, mx + bx, my - by, my + by].map(v => v * T),
      // along the camera's three directions
      L = P.map(q => {
        const vorn = -q[0] * Math.sin(a) - q[1] * Math.cos(a),
          hoch = q[2] - z;
        return [
          -q[0] * Math.cos(a) + q[1] * Math.sin(a),
          vorn * Math.sin(e) + hoch * Math.cos(e),
          vorn * Math.cos(e) - hoch * Math.sin(e),
        ];
      }),
      // Each edge of what is free is a plane through the eye, and every point has to lie on its inner side. With the point looked at s to the right of and t before the origin and
      // the eye r away from it, w = r − t · cos el, these are four straight lines in w:
      //   rechts ≤ s + xr · w     links ≥ s + xl · w     oben ≤ t · sin el + yt · w     unten ≥ t · sin el + yb · w
      // so the smallest w that leaves room for an s and a t is the nearest place of all; both take the middle of their room
      rechts = Math.max(...L.map(q => q[0] - xr * q[2])),
      links = Math.min(...L.map(q => q[0] - xl * q[2])),
      oben = Math.max(...L.map(q => q[1] - yt * q[2])),
      unten = Math.min(...L.map(q => q[1] - yb * q[2])),
      cot = Math.cos(e) / Math.sin(e),
      r = w => w + (cot * (oben + unten - (yt + yb) * w)) / 2,
      // the other way round: how large w is for a distance
      von = d => (d - (cot * (oben + unten)) / 2) / (1 - (cot * (yt + yb)) / 2);
    let w = Math.max((rechts - links) / (xr - xl), (oben - unten) / (yt - yb));
    if (r(w) < rmin) w = von(rmin);
    if (r(w) > rmax) w = von(rmax);
    const s = (rechts + links - (xr + xl) * w) / 2,
      t = (oben + unten - (yt + yb) * w) / 2 / Math.sin(e);
    return { x: -s * Math.cos(a) - t * Math.sin(a), y: s * Math.sin(a) - t * Math.cos(a), r: r(w) };
  }
  return { rahme };
})();
