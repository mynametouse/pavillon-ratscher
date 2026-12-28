// ===================== planer: the evening of a property in numbers (ABENDLICHTREIN, pure) =====================
//   farbe({ tief, blau, nacht })   the light of the sky at a low sun, in the blue hour, at night (0 … 1 each, render/stimmung_rein.js lage)
//                                  → { bild: factors of the image light, schatten: the tint of the dark tones, k: how far towards it,
//                                      laub: how much of the light around is thrown on from leaf to leaf (garden/baum_licht.js RUNDUM) }
//   flecken(q, fern)               what falls out of an opening onto the ground: q = { x, y, az, breite, unten, oben, licht, tuer, lampe } (grund/bau/bau_haus.js lichter)
//                                  → [{ stark: 0 … 1, feld, N: rows of [x, y, u, v] away from the wall }]      feld: the picture (garden/details_haus1_licht.js hell)
//                                  (fern: in few pieces, for a neighbour's – a town has six hundred lit windows within sight)
//                                  on the steps before a door the rows have a height as well: [x, y, u, v, z]; elsewhere they lie on the ground
//   schimmer(q)                    the wall round the lamp beside a door → { stark, feld, F: [[x, y, z, u, v] …] }: a fan, its middle first, round it against the clock as seen from
//                                  outside: as far as the wall goes, and dark above the canopy
export const ABENDLICHTREIN = (() => {
  const { min, max, sin, cos, atan2, PI } = Math;
  const mal = (a, b, k) => a.map((v, i) => v * (1 + (b[i] - 1) * k));
  function farbe({ tief = 0, blau = 0, nacht = 0 } = {}) {
    let bild = [1, 1, 1];
    bild = mal(bild, [1.12, 1.04, 0.92], tief);
    bild = mal(bild, [1.45, 1.18, 0.95], blau);
    bild = mal(bild, [1.25, 1.1, 0.9], nacht);
    const k = min(1, tief + blau + nacht),
      s = max(1e-6, tief + blau + nacht),
      schatten = [0, 1, 2].map(
        i => ([0.95, 0.985, 1.05][i] * tief + [0.93, 0.99, 1.05][i] * blau + [0.9, 0.985, 1.1][i] * nacht) / s
      );
    return { bild, schatten, k, laub: 1 - min(0.6, 0.5 * blau + 0.55 * nacht) };
  }
  const achsen = az => {
    const n = [sin((az * PI) / 180), cos((az * PI) / 180)];
    return { n, t: [-n[1], n[0]] };
  };
  // the lamp of a room hangs about 2.2 m over its floor: over a high sill its light comes down some way off, and less of it
  function flecken(q, fern) {
    const [NU, NV] = fern ? [2, 3] : [6, 8],
      { n, t } = achsen(q.az),
      R = [],
      b = q.breite / 2;
    if (!q.tuer) {
      const ab = 0.12 + 0.75 * max(0, q.unten - 0.2),
        weit = 2.4 + 0.9 * min(2.2, max(0.4, q.oben - max(0, q.unten))),
        nah = b * (q.unten < 0.5 ? 2.4 : 1.9),
        fern = nah + weit * 0.42,
        N = [];
      for (let j = 0; j <= NV; j++) {
        const v = j / NV,
          h = nah + (fern - nah) * v,
          l = ab + weit * v,
          z = [];
        for (let i = 0; i <= NU; i++) {
          const u = i / NU,
            s = (2 * u - 1) * h;
          z.push([q.x + n[0] * l + t[0] * s, q.y + n[1] * l + t[1] * s, u, v]);
        }
        N.push(z);
      }
      R.push({ stark: 1 / (1 + 0.35 * max(0, q.unten) ** 2), feld: 0, N });
    } else {
      // before a front door a pool of light, on its steps and on the ground: under the lamp beside it, or only what its panes let through
      const r = q.lampe ? 2.3 : 1.7,
        m = q.lampe ? (q.lampe.ort[0] - q.x) * t[0] + (q.lampe.ort[1] - q.y) * t[1] : 0,
        stark = (q.lampe ? 0.9 : 0.45) / (1 + 0.2 * max(0, q.unten) ** 2),
        feld = (s0, s1, l0, l1, nu, nv, z) =>
          R.push({
            stark,
            feld: 2,
            N: Array.from({ length: nv + 1 }, (_, j) =>
              Array.from({ length: nu + 1 }, (_, i) => {
                const s = s0 + ((s1 - s0) * i) / nu,
                  l = l0 + ((l1 - l0) * j) / nv;
                return [
                  q.x + n[0] * l + t[0] * s,
                  q.y + n[1] * l + t[1] * s,
                  0.5 + (s - m) / r / 2,
                  0.5 + (l - 0.5) / r / 2,
                  ...z,
                ];
              })
            ),
          });
      feld(m - r, m + r, 0.03, 0.5 + r, NU, NU, []);
      for (const [a, b, l0, l1, z] of q.stufen || [])
        if (l1 < 0.5 + r) feld(max(a, m - r), min(b, m + r), max(0.03, l0), l1, 1, 1, [z + 0.012]);
    }
    return R;
  }
  function schimmer(q) {
    const { n, t } = achsen(q.az),
      { ort, wand, schirm } = q.lampe,
      R = 1.6,
      punkt = (s, h) => [
        ort[0] + n[0] * 0.04 + t[0] * s,
        ort[1] + n[1] * 0.04 + t[1] * s,
        ort[2] + h,
        0.5 + s / R / 2,
        0.5 + h / R / 2,
      ],
      // how far the light gets in the direction w: to the end of the wall, or to the canopy
      weit = (w, zu) => {
        const [c, s] = [cos(w), sin(w)];
        let r = R;
        if (c > 1e-6) r = min(r, wand[1] / c);
        if (c < -1e-6) r = min(r, wand[0] / c);
        if (s > 1e-6) r = min(r, (zu ? min(schirm[2], wand[2]) : wand[2]) / s);
        r = max(0, r);
        return punkt(r * c, r * s);
      },
      [a, b] = schirm ? [atan2(schirm[2], schirm[1]), atan2(schirm[2], schirm[0])] : [9, 9],
      F = [punkt(0, 0)];
    for (let i = 0; i <= 36; i++) {
      const w = (i * PI) / 18,
        v = ((i - 1) * PI) / 18;
      if (v < a && a <= w) F.push(weit(a, false), weit(a, true));
      if (v < b && b <= w) F.push(weit(b, true), weit(b, false));
      F.push(weit(w, w >= a && w < b));
    }
    return { stark: 1.25, feld: 2, F };
  }
  return { farbe, flecken, schimmer };
})();
