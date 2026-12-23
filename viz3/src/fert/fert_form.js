// ===================== natur-fertigung 16: the finished board as a form – at once, without a single cut (FFORM, pure) =====================
// While one designs, the board has to follow the finger: its shape is not milled then (that takes a second, fert/fert_feld.js) but drawn from its profile –
// from the middle of the upper face over the groove, the edge, the side, the bevel to the middle of the lower one, led round the outline.
//   FFORM.profil(B)     [[inset from the outline, height, normal outward, normal up, skin] …] in mm, from the top to the bottom (skin: oben | rille | rand | unten)
//   FFORM.netz(B)       { pos, nor, uv, col, idx } in metres, three's frame, lying on its lower side; the grain lies on it as on the router's workpiece
//   FFORM.querschnitt(B, { w, h })   the end of the board as a drawing (SVG) with its measures        .draufsicht(B, { w })  from above, with the groove
import { FBRETT } from './fert_brett.js';
export const FFORM = (() => {
  const { sin, cos, tan, asin, sqrt, PI, max, min, hypot } = Math;
  const innenEcke = B => max(10, B.ecke + 6 - B.ra); // the corner of the groove's middle line, as the router drives it
  function profil(B) {
    const L = [],
      h = B.h,
      p = (d, z, no, nz, s) => L.push([d, z, no, nz, s]);
    if (B.rille) {
      const m = h - B.rt + B.rr,
        t = asin(min(1, sqrt(B.rr * B.rr - (B.rr - B.rt) ** 2) / B.rr)),
        n = 9;
      p(B.ra + B.rr * sin(t), h, 0, 1, 'oben');
      for (let i = 0; i <= n; i++) {
        const a = t - (2 * t * i) / n;
        p(B.ra + B.rr * sin(a), m - B.rr * cos(a), sin(a), cos(a), 'rille');
      }
      p(B.ra - B.rr * sin(t), h, 0, 1, 'oben');
    }
    // the upper edge
    const R = B.kante === 'rund' ? 6 : B.kante === 'fase' ? 3 : 1;
    let ab = R;
    p(R, h, 0, 1, 'oben');
    if (B.kante === 'rund')
      for (let i = 0; i <= 6; i++) {
        const a = (i / 6) * (PI / 2);
        p(R - R * sin(a), h - R + R * cos(a), sin(a), cos(a), 'rand');
      }
    else {
      // (the cutter in place 3 breaks the upper edge too: with a flatter one this chamfer is flatter as well)
      const w = (FBRETT.schraeg(B) * PI) / 180;
      ab = R * tan(w);
      p(R, h, sin(w), cos(w), 'rand');
      p(0, h - ab, sin(w), cos(w), 'rand');
    }
    // the side, then below
    if (B.unten === 'schweizer') {
      const e = B.tief / tan((B.winkel * PI) / 180),
        l = hypot(e, B.tief);
      p(0, h - ab, 1, 0, 'rand');
      p(0, B.tief, 1, 0, 'rand');
      p(0, B.tief, B.tief / l, -e / l, 'rand');
      p(e, 0, B.tief / l, -e / l, 'rand');
      p(e, 0, 0, -1, 'unten');
    } else {
      const u = B.unten === 'rund' ? 6 : 3;
      p(0, h - ab, 1, 0, 'rand');
      p(0, u, 1, 0, 'rand');
      if (B.unten === 'rund')
        for (let i = 0; i <= 6; i++) {
          const a = (i / 6) * (PI / 2);
          p(u - u * cos(a), u - u * sin(a), cos(a), -sin(a), 'rand');
        }
      else {
        const k = Math.SQRT1_2;
        p(0, u, k, -k, 'rand');
        p(u, 0, k, -k, 'rand');
      }
      p(u, 0, 0, -1, 'unten');
    }
    return L;
  }
  const M = 8; // steps round a corner
  // the outline drawn in by d, counter-clockwise from above: [[x, y, nx, ny] …]
  function ring(B, d) {
    const l = B.l / 2 - d,
      b = B.b / 2 - d,
      e = B.rille && d > B.ra - B.rr - 1 ? innenEcke(B) - (d - B.ra) : B.ecke - d,
      r = max(0.4, min(e, l, b)),
      P = [];
    for (const [cx, cy, a0] of [
      [l - r, b - r, 0],
      [-l + r, b - r, 90],
      [-l + r, -b + r, 180],
      [l - r, -b + r, 270],
    ])
      for (let i = 0; i <= M; i++) {
        const a = ((a0 + (i / M) * 90) * PI) / 180;
        P.push([cx + r * cos(a), cy + r * sin(a), cos(a), sin(a)]);
      }
    return P;
  }
  // oiled: the colour the grain is laid over
  const FARBE = {
    oben: [0.86, 0.75, 0.61],
    rille: [0.77, 0.66, 0.53],
    rand: [0.8, 0.69, 0.56],
    unten: [0.84, 0.73, 0.6],
  };
  function netz(B) {
    const L = profil(B),
      R = FBRETT.roh(B),
      n = 4 * (M + 1),
      pos = [],
      nor = [],
      uv = [],
      col = [],
      idx = [];
    const punkt = (x, y, z, nx, ny, nz, s) => {
      pos.push(x / 1000, z / 1000, -y / 1000);
      nor.push(nx, nz, -ny);
      uv.push(x / R.l + 0.5, y / R.b + 0.5);
      col.push(...FARBE[s]);
      return pos.length / 3 - 1;
    };
    let vor = null;
    for (const [i, [d, z, no, nz, s]] of L.entries()) {
      const o = pos.length / 3;
      for (const q of ring(B, d)) punkt(q[0], q[1], z, q[2] * no, q[3] * no, nz, s);
      if (vor !== null && (L[i - 1][0] !== d || L[i - 1][1] !== z))
        for (let k = 0; k < n; k++) {
          const a = vor + k,
            b = vor + ((k + 1) % n),
            c = o + k,
            e = o + ((k + 1) % n);
          // from the inner ring to the outer one, seen from outside
          idx.push(a, c, e, a, e, b);
        }
      vor = o;
    }
    // the two flat middles
    const a = punkt(0, 0, B.h, 0, 0, 1, 'oben'),
      b = punkt(0, 0, 0, 0, 0, -1, 'unten');
    for (let k = 0; k < n; k++) {
      idx.push(a, k, (k + 1) % n);
      idx.push(b, vor + ((k + 1) % n), vor + k);
    }
    return {
      pos: Float32Array.from(pos),
      nor: Float32Array.from(nor),
      uv: Float32Array.from(uv),
      col: Float32Array.from(col),
      idx: Uint32Array.from(idx),
    };
  }
  // ---------------------------------------------------------------- drawings ----------------------------------------------------------------
  const f1 = v => (Math.round(v * 100) / 100).toString(),
    cm = v => (v / 10).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' cm';
  function umriss(B) {
    const L = profil(B),
      l = B.b;
    // across the board: the right half as the profile says, the left one mirrored
    const re = L.map(q => [l - q[0], q[1]]),
      li = L.map(q => [q[0], q[1]]).reverse();
    return [...re, ...li];
  }
  function querschnitt(B, { w = 340, h = 96, zahlen = true } = {}) {
    const l = B.b,
      rand = zahlen ? 30 : 6,
      k = min((w - rand - 8) / l, (h - (zahlen ? 24 : 8)) / B.h),
      x0 = (w - rand - l * k) / 2,
      y0 = 6 + B.h * k,
      U = umriss(B)
        .map(q => f1(x0 + q[0] * k) + ' ' + f1(y0 - q[1] * k))
        .join('L'),
      // the joints stand upright through the thickness: between the panels, on the small board between the staves of the one that is cut
      G = FBRETT.lagen(B),
      fugen = (G.quer ? G.L[G.L.length >> 1].stuecke.map(q => q.u0) : G.L.map(q => q.v0))
        .filter(v => Math.abs(v) < l / 2 - 1)
        .map(v => `M${f1(x0 + (l / 2 - v) * k)} ${f1(y0 - B.h * k)}V${f1(y0)}`)
        .join(''),
      xr = x0 + l * k + 9,
      id = 'ffq' + B.h + B.b;
    return `<svg class="ff-schnitt" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Querschnitt: ${cm(B.b)} breit, ${cm(B.h)} dick"><defs><clipPath id="${id}"><path d="M${U}Z"/></clipPath></defs><path d="M${U}Z" class="holz"/><path d="${fugen}" class="fuge" clip-path="url(#${id})"/><path d="M${U}Z" class="rand"/>${
      zahlen
        ? `<path class="mass" d="M${f1(xr)} ${f1(y0)}V${f1(y0 - B.h * k)}M${f1(xr - 3)} ${f1(y0)}h6M${f1(xr - 3)} ${f1(y0 - B.h * k)}h6"/><text x="${f1(xr + 5)}" y="${f1(y0 - (B.h * k) / 2 + 3.5)}">${cm(B.h).replace(' cm', '')}</text><path class="mass" d="M${f1(x0)} ${f1(y0 + 9)}H${f1(x0 + l * k)}M${f1(x0)} ${f1(y0 + 6)}v6M${f1(x0 + l * k)} ${f1(y0 + 6)}v6"/><text x="${f1(x0 + (l * k) / 2)}" y="${f1(y0 + 21)}" text-anchor="middle">${cm(B.b)}</text>`
        : ''
    }</svg>`;
  }
  function draufsicht(B, { w = 340 } = {}) {
    const k = (w - 46) / B.l,
      h = B.b * k + 34,
      zug = d => {
        const P = ring(B, d).map(q => f1(6 + (q[0] + B.l / 2) * k) + ' ' + f1(6 + (B.b / 2 - q[1]) * k));
        return `M${P.join('L')}Z`;
      },
      e = B.unten === 'schweizer' ? B.tief / tan((B.winkel * PI) / 180) : 0;
    return `<svg viewBox="0 0 ${w} ${f1(h)}" width="${w}" height="${f1(h)}" role="img" aria-label="Draufsicht: ${cm(B.l)} mal ${cm(B.b)}"><path d="${zug(0)}" class="holz rand"/>${
      B.rille ? `<path d="${zug(B.ra - B.rr)}" class="rille"/><path d="${zug(B.ra + B.rr)}" class="rille"/>` : ''
    }${e ? `<path d="${zug(e)}" class="verdeckt"/>` : ''}<text x="${f1(6 + (B.l * k) / 2)}" y="${f1(B.b * k + 24)}" text-anchor="middle">${cm(B.l)}</text><text x="${f1(12 + B.l * k)}" y="${f1(10 + (B.b * k) / 2)}">${cm(B.b)}</text></svg>`;
  }
  return { profil, ring, netz, querschnitt, draufsicht, umriss };
})();
if (typeof window !== 'undefined') window.FFORM = FFORM;
