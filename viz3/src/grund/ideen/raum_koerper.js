// ===================== planer: a thing of a picture as a body in three dimensions (RAUMKOERPER, pure) =====================
// The outline (raum_umriss.js) and the depth (raum_lage.js) make the side one sees; what a single picture does not show is added the way such things are made:
//   'offen'    one looks through it (a bench, a pergola, a swing, an old greenhouse): every part gets the thickness its own width suggests, and nothing is closed that is open
//   'gedreht'  a pot, a fountain, a shed seen from its corner: the same once more, turned round its middle
//   'figur'    an animal, a statue, a stone: closed along its outline, the back as deep as the front, in the same colours without the face
//   'kasten'   a flat front (a grill, a shed seen straight on): as deep as such things are, its sides in the colours of its edge. 'gedreht' becomes that by itself where the front is flat
//   'selbst'   nobody knows what it is: open when there is much air in its outline, else as 'gedreht'. What is hollow (a shelter one looks into) is never turned, but open
// Under a near part (a slat, a pot on a shelf) the far surface goes on, so that no gap shows when one walks round it.
//   RAUMKOERPER.koerper({ L, B, R, px, b, h }, { hoehe, hinten, tief, … }) → { pos, nor, uv, idx, bild: { b, h, px }, mass: [w, h, d], dreh, hinten }
//     L, B: RAUMLAGE.lage, .boden   R: RAUMUMRISS.finde().R   px, b, h: the picture (RGBA)   hoehe: how tall in metres   tief: depth of a 'kasten' in widths
//     In metres, standing on y = 0, the side of the picture to −z; three's axes, uv from the top left as in glTF. dreh: by how much it was turned to stand square (radians)
import { RAUMECKIG } from './raum_eckig.js';
import { RAUMSTANGE } from './raum_stange.js';
import { RAUMHAUT } from './raum_haut.js';
import { RAUMLAGE } from './raum_lage.js';
export const RAUMKOERPER = (() => {
  const { abs, max, min, round, hypot, exp, log, sqrt, sin, cos, atan2, PI } = Math,
    NAH = RAUMLAGE.NAH,
    SPRUNG = 0.05, // a step in depth from one pixel to the next that is no surface any more
    vier = W => [1, -1, W, -W],
    acht = W => [1, -1, W, -W, W + 1, W - 1, 1 - W, -W - 1],
    neben = (i, d, W, n) => {
      const j = i + d;
      return j >= 0 && j < n && abs((j % W) - (i % W)) < 2 ? j : -1;
    },
    // the value a share t of the weights lies below
    quantil = (L, t) => {
      const S = L.filter(e => e[1] > 0).sort((a, b) => a[0] - b[0]),
        g = S.reduce((s, e) => s + e[1], 0) * t;
      let s = 0;
      for (const e of S) if ((s += e[1]) >= g) return e[0];
      return S.length ? S[S.length - 1][0] : 0;
    };

  // ---------------- an even surface ----------------
  // The network's depth runs over a thing's edge into what is behind it: the outermost points take theirs from further in.
  function saum({ W, H }, R, A) {
    const n = W * H,
      lz = Float32Array.from(A, v => log(v)),
      T = new Uint8Array(n).fill(9), // how many steps from the edge
      B = Float32Array.from(A);
    for (let i = 0; i < n; i++)
      if (R[i])
        for (const d of acht(W)) {
          const j = neben(i, d, W, n);
          if (j < 0 || !R[j] || lz[j] - lz[i] > 0.035) {
            T[i] = 0;
            break;
          }
        }
    for (let t = 1; t < 3; t++)
      for (let i = 0; i < n; i++)
        if (R[i] && T[i] > t)
          for (const d of acht(W)) {
            const j = neben(i, d, W, n);
            if (j >= 0 && T[j] === t - 1) {
              T[i] = t;
              break;
            }
          }
    for (let t = 1; t >= 0; t--)
      for (let i = 0; i < n; i++) {
        if (!R[i] || T[i] !== t) continue;
        const x = i % W,
          y = (i / W) | 0;
        let q = 0,
          w = 0,
          top = 0;
        for (let v = max(-3, -y); v <= min(3, H - 1 - y); v++)
          for (let u = max(-3, -x); u <= min(3, W - 1 - x); u++) {
            const j = i + v * W + u;
            if (!R[j]) continue;
            if (T[j] > t) {
              const g = exp(-(u * u + v * v) / 4 - abs(lz[j] - lz[i]) * 12);
              q += B[j] * g;
              w += g;
            }
            if (abs(u) < 3 && abs(v) < 3 && abs(lz[j] - lz[i]) < 0.35) top = max(top, A[j]);
          }
        B[i] = w > 0.02 ? q / w : top || A[i];
      }
    return B;
  }
  // Walls are flat, posts straight, and the network trembles: every point moves onto the plane its neighbours make, those left out that lie on another one (in the picture's own three –
  // x, y, nearness – a plane of the world is a plane, too). Edges and steps stay.
  const RASTER = (() => {
    const L = [];
    for (let v = -18; v <= 18; v++)
      for (let u = -18; u <= 18; u++) {
        const r = hypot(u, v);
        if (r > 18 || (r > 4 && (u % 2 || v % 2)) || (r > 9 && (u % 4 || v % 4))) continue;
        L.push([u, v, exp(-(r * r) / 130) * (r > 9 ? 16 : r > 4 ? 4 : 1)]);
      }
    return L;
  })();
  function ebnen({ W, H }, R, A) {
    const B = Float32Array.from(A),
      gx = new Float32Array(W * H), // how it goes on to the right and downwards
      gy = new Float32Array(W * H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (!R[i]) continue;
        let a = A[i],
          b = 0,
          c = 0;
        for (const s of [0.05, 0.022, 0.014]) {
          const k = 1 / (s * a) ** 2;
          let g = 0,
            gu = 0,
            gv = 0,
            guu = 0.02,
            guv = 0,
            gvv = 0.02,
            z = 0,
            zu = 0,
            zv = 0;
          for (let o = 0; o < RASTER.length; o++) {
            const [u, v, w0] = RASTER[o],
              X = x + u,
              Y = y + v;
            if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
            const j = Y * W + X;
            if (!R[j]) continue;
            const e = A[j] - a - b * u - c * v,
              w = w0 * exp(-e * e * k);
            if (w < 1e-4) continue;
            const q = A[j] - a;
            g += w;
            gu += w * u;
            gv += w * v;
            guu += w * u * u;
            guv += w * u * v;
            gvv += w * v * v;
            z += w * q;
            zu += w * q * u;
            zv += w * q * v;
          }
          if (g < 0.5) break;
          // (the middle taken out, then two unknowns)
          const mu = gu / g,
            mv = gv / g,
            m = z / g,
            uu = guu - g * mu * mu + g * 0.05,
            uv = guv - g * mu * mv,
            vv = gvv - g * mv * mv + g * 0.05,
            ru = zu - g * mu * m,
            rv = zv - g * mv * m,
            D = uu * vv - uv * uv;
          b = D > 1e-9 ? (ru * vv - rv * uv) / D : 0;
          c = D > 1e-9 ? (rv * uu - ru * uv) / D : 0;
          a += m - b * mu - c * mv;
        }
        B[i] = a;
        gx[i] = b;
        gy[i] = c;
      }
    return { B, gx, gy };
  }

  // ---------------- the thing upright ----------------
  // What people build and set up has faces that stand upright or lie flat: the shift of the nearness (and without a ground in the picture the tilt of the camera) that makes the most of the
  // thing's faces do so is the right one; where they do not tell, the usual one. Seen from its corner a house tells more: its walls meet at a right angle.
  //   → { s, hoch, fuss, eck: how square its upright faces stand to each other where one sees two sides of it (0 … 1; a flat front and round things 0), gerade: how much they have one or
  //       two directions at all, dreh: by how much they stand askew }
  function aufrecht(L, Z, B, R) {
    const { W, H } = L,
      { f, cx, cy } = RAUMLAGE.kamera(L),
      D = 3;
    let P = [];
    for (let y = D; y < H - D; y += 2)
      for (let x = D; x < W - D; x += 2) {
        const i = y * W + x,
          N = [i - D, i + D, i - D * W, i + D * W];
        if (R[i] && N.every(j => R[j] && abs(log((Z[j] + NAH) / (Z[i] + NAH))) < 0.05)) P.push(N);
      }
    if (P.length > 1600) P = Array.from({ length: 1600 }, (_, i) => P[((i * P.length) / 1600) | 0]);
    const guete = (s, hoch) => {
        const [vorn, quer] = achsen(hoch);
        let q = 0,
          c4 = 0,
          s4 = 0,
          c1 = 0,
          s1 = 0,
          g = 0;
        for (const N of P) {
          const V = N.map(i => {
              const z = 1 / (Z[i] + s);
              return [(((i % W) - cx) / f) * z, ((((i / W) | 0) - cy) / f) * z, z];
            }),
            u = V[1].map((v, k) => v - V[0][k]),
            v = V[3].map((t, k) => t - V[2][k]),
            m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
            a = abs(m[0] * hoch[0] + m[1] * hoch[1] + m[2] * hoch[2]) / (hypot(...m) || 1);
          q += exp(-((a / 0.13) ** 2)) + exp(-(((1 - a) / 0.02) ** 2));
          if (a > 0.3) continue;
          // (four times the angle: a wall and the one round the corner point the same way)
          const w = atan2(m[0] * quer[0] + m[1] * quer[1] + m[2] * quer[2], m[0] * vorn[0] + m[1] * vorn[1] + m[2] * vorn[2]); // prettier-ignore
          c4 += cos(4 * w);
          s4 += sin(4 * w);
          c1 += cos(w);
          s1 += sin(w);
          g++;
        }
        // (one flat face has one direction, too: what counts is how much more square it is than one such spread would be)
        const l = P.length || 1,
          gerade = g > 0.2 * l ? hypot(c4, s4) / g : 0;
        return { q: q / l, gerade, eck: max(0, gerade - (hypot(c1, s1) / (g || 1)) ** 16), teil: g / l, dreh: atan2(s4, c4) / 4 }; // prettier-ignore
      },
      lot = s => {
        const N = [B.e[0] * f, B.e[1] * f, B.e[0] * cx + B.e[1] * cy + B.e[2] + s],
          l = hypot(...N);
        return { hoch: N.map(v => -v / l), fuss: 1 / l };
      },
      // (the lawn slopes, the plane found in it is not quite right: the camera may be held a little otherwise than the ground says)
      lotrecht = (s, g) => {
        const q = lot(s),
          [vorn] = achsen(q.hoch),
          [si, co] = [sin((g * PI) / 180), cos((g * PI) / 180)];
        return { s, g, hoch: q.hoch.map((v, k) => v * co + vorn[k] * si), fuss: q.fuss, sonst: (s > NAH ? 0.45 : 0.16) * log((s + 0.12) / 0.47) ** 2 + 0.16 * (g / 8) ** 2 }; // prettier-ignore
      },
      V = B
        ? [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.5, 0.6, 0.7, 0.8, 1].flatMap(s => [-12, -8, -4, 0, 4, 8, 12].map(g => lotrecht(s, g))) // prettier-ignore
        : [-6, -4, -2, 0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20].map(g => ({
            s: NAH,
            hoch: [0, -cos((g * PI) / 180), -sin((g * PI) / 180)],
            fuss: 0,
            sonst: 0.3 * ((g - 6) / 8) ** 2,
          }));
    let top = 1e-9;
    for (const v of V) top = max(top, Object.assign(v, guete(v.s, v.hoch)).q);
    const wert = v => v.q / top - v.sonst + 0.6 * v.eck * min(1, 2 * v.teil),
      best = V.reduce((a, b) => (wert(b) > wert(a) ? b : a));
    if (!B) return best;
    // (once more, finer, round the best)
    const N = [];
    for (const d of [-0.06, -0.03, 0, 0.03, 0.06]) for (const g of [-2, 0, 2]) if ((d || g) && best.s + d >= 0) N.push(lotrecht(best.s + d, best.g + g)); // prettier-ignore
    for (const v of N) Object.assign(v, guete(v.s, v.hoch));
    return [best, ...N].reduce((a, b) => (wert(b) > wert(a) ? b : a));
  }
  // away from the eye and to the right, along the ground
  function achsen(hoch) {
    const vorn = [-hoch[2] * hoch[0], -hoch[2] * hoch[1], 1 - hoch[2] * hoch[2]],
      l = hypot(...vorn);
    for (let k = 0; k < 3; k++) vorn[k] /= l;
    return [vorn, [vorn[1] * hoch[2] - vorn[2] * hoch[1], vorn[2] * hoch[0] - vorn[0] * hoch[2], vorn[0] * hoch[1] - vorn[1] * hoch[0]]]; // prettier-ignore
  }

  // ---------------- which points hang together ----------------
  function gruppen(F, n) {
    const V = Int32Array.from({ length: n }, (_, i) => i),
      G = new Int32Array(n),
      da = new Uint8Array(n),
      von = i => {
        while (V[i] !== i) i = V[i] = V[V[i]];
        return i;
      };
    for (let i = 0; i < F.length; i += 3) {
      const a = von(F[i]);
      V[von(F[i + 1])] = a;
      V[von(F[i + 2])] = a;
    }
    for (const i of F) da[i] = 1;
    for (let i = 0; i < n; i++) if (da[i]) G[von(i)]++;
    return { von, G, da };
  }
  const nurDie = (F, gut) => F.filter((_, i) => gut((i / 3) | 0));
  // the picture's grid as triangles, cut where the depth jumps
  function vorderseite({ W, H }, R, lz) {
    const eins = (i, j) => R[i] && R[j] && abs(lz[i] - lz[j]) < SPRUNG,
      F = [];
    for (let y = 0; y < H - 1; y++)
      for (let x = 0; x < W - 1; x++) {
        const a = y * W + x,
          q = a + 1,
          c = a + W,
          d = c + 1,
          ab = eins(a, q),
          ac = eins(a, c),
          bd = eins(q, d),
          cd = eins(c, d);
        if (ab && ac && bd && cd) (x + y) & 1 ? F.push(a, c, q, q, c, d) : F.push(a, c, d, a, d, q);
        else if (ab && ac) F.push(a, c, q);
        else if (ab && bd) F.push(a, d, q);
        else if (ac && cd) F.push(a, c, d);
        else if (bd && cd) F.push(q, c, d);
      }
    return F;
  }
  // the borders of a sheet of triangles, each in the direction its triangle runs
  function raender(F, n) {
    const K = new Map();
    for (let i = 0; i < F.length; i += 3)
      for (let k = 0; k < 3; k++) {
        const p = F[i + k],
          q = F[i + ((k + 1) % 3)];
        if (!K.delete(q * n + p)) K.set(p * n + q, [p, q]);
      }
    return [...K.values()];
  }

  // in depth: where the few points that trail off behind it, or before it, begin
  function ohneSchwanz(raum, da, n, teile = 40) {
    const T = [];
    for (let i = 0; i < n; i++) if (da[i]) T.push(raum[i * 3 + 2]);
    T.sort((a, b) => a - b);
    const u = T[0],
      s = (T[T.length - 1] - u) / teile || 1,
      N = new Float32Array(teile);
    for (const v of T) N[min(teile - 1, ((v - u) / s) | 0)] += 1 / T.length;
    let a = 0,
      e = teile - 1;
    for (let g = 0; a < e && N[a] < 0.003 && (g += N[a]) < 0.03;) a++;
    for (let g = 0; e > a && N[e] < 0.003 && (g += N[e]) < 0.03;) e--;
    // (one or two empty steps are nothing to cut for)
    return [a > 3 ? u + a * s : -Infinity, e < teile - 4 ? u + (e + 1) * s : Infinity];
  }
  // Where its middle is, seen from above, slice by slice from the foot to the top: halfway between its left and its right end. At the end of a round thing the surface runs along the line of
  // sight and the network does not see how far: from the way it curves on both sides of its nearest point one knows (a circle falls back by a fifth at two fifths of the way where the
  // corner of a box falls back by half). Smooth slices count most, and wide ones.
  //   → { x, z, w: how broad, bauch: how far it falls back at four fifths of the way, in half widths (a flat front 0, a round one 0.4, the corner of a box 0.8),
  //       hin(h, z): where a point at this height and depth belongs, so that the middle stands upright and what is round is as deep as it is broad, rund }
  const SCHEIBEN = 48,
    SPALTEN = 20;
  function mitte(raum, da, n) {
    const I = [];
    for (let i = 0; i < n; i++) if (da[i]) I.push(i);
    const hs = I.map(i => raum[i * 3 + 1]).sort((a, c) => a - c),
      u = hs[(hs.length * 0.003) | 0],
      o = hs[(hs.length * 0.998) | 0],
      von = h => max(0, min(SCHEIBEN - 1, ((h - u) / (o - u || 1)) * SCHEIBEN - 0.5)),
      S = Array.from({ length: SCHEIBEN }, () => []),
      Q = [];
    for (const i of I) S[round(von(raum[i * 3 + 1]))].push(i);
    S.forEach((E, nr) => {
      if (E.length < 24) return;
      const xs = E.map(i => raum[i * 3]).sort((a, c) => a - c),
        x0 = xs[(xs.length * 0.004) | 0],
        x1 = xs[min(xs.length - 1, (xs.length * 0.996) | 0)],
        w = x1 - x0,
        K = Array.from({ length: SPALTEN + 1 }, () => []);
      if (!(w > 0)) return;
      // its near side at 21 places
      for (const i of E) K[max(0, min(SPALTEN, round(((raum[i * 3] - x0) / w) * SPALTEN)))].push(raum[i * 3 + 2]);
      const T = K.map(L => (L.sort((a, c) => a - c), L.length ? L[(L.length * 0.15) | 0] : NaN)),
        leer = T.filter(v => v !== v).length;
      if (leer > SPALTEN * 0.6) return;
      for (let k = 0; k <= SPALTEN; k++) {
        if (T[k] === T[k]) continue;
        let a = k,
          b = k;
        while (a >= 0 && T[a] !== T[a]) a--;
        while (b <= SPALTEN && T[b] !== T[b]) b++;
        T[k] = a < 0 ? T[b] : b > SPALTEN ? T[a] : T[a] + ((T[b] - T[a]) * (k - a)) / (b - a);
      }
      let nah = 1,
        rauh = 0;
      for (let k = 1; k < SPALTEN; k++) {
        if (T[k] < T[nah]) nah = k;
        if (k > 1 && k < SPALTEN - 1) rauh += abs(T[k + 1] - 2 * T[k] + T[k - 1]) / w;
      }
      const seite = (m, d) => {
          // (from the nearest point outwards: what lies at two fifths and at four fifths of the way)
          const z = t => {
              const q = nah + d * t * m,
                i = min(q | 0, SPALTEN - 1);
              return T[i] + (T[i + 1] - T[i]) * (q - i);
            },
            d4 = z(0.4) - T[nah],
            d8 = z(0.8) - T[nah],
            ende = T[nah + d * m];
          if (m < 5 || !(d8 > 0.02 * w)) return { ende, t: 1, d8: m < 5 ? NaN : d8 };
          const t = d4 / d8,
            k = t < 0.25 ? 2.5 : t > 0.42 ? 1.25 : 2.5 - ((t - 0.25) / 0.17) * 1.25;
          return { ende: max(ende, min(T[nah] + k * d8, T[nah] + (1.1 * w * m) / SPALTEN)), t, d8 };
        },
        L = seite(nah, -1),
        R = seite(SPALTEN - nah, 1),
        D = [L.d8, R.d8].filter(v => v === v),
        z = (L.ende + R.ende) / 2,
        bauch = D.length ? D.reduce((s, v) => s + v, 0) / D.length / (w / 2) : 0;
      Q.push({
        nr,
        w,
        z,
        rauh,
        leer,
        innen: quantil(E.map(i => [raum[i * 3 + 2], 1]), 0.6), // prettier-ignore
        x: (x0 + x1) / 2,
        h: u + ((nr + 0.5) / SCHEIBEN) * (o - u),
        bauch,
        tiefe: z - T[nah],
        rund: rauh < 0.5 && leer < 4 && nah > 5 && nah < 15 && max(L.t, R.t) < 0.42 && bauch > 0.12,
        g: w * w * exp(-rauh / 0.6 - leer / 5),
      });
    });
    if (!Q.length) return { x: 0, z: 0, w: 1e-6, bauch: 0, rund: 0, hin: (h, z) => z };
    const g = Q.reduce((s, q) => s + q.g, 0) || 1,
      med = k => quantil(Q.map(q => [q[k], q.g]), 0.5), // prettier-ignore
      w = max(...Q.map(q => q.w)),
      R = Q.filter(q => q.rund);
    // (a plant above a pot, posts on a well: no surface that goes round; their middle is where most of them is. The figure on the rim of a bowl is not meant)
    for (const q of Q) q.blatt = q.leer > 3 || (q.rauh > 0.5 && q.w < 0.55 * w);
    const rund = R.reduce((p, q) => p + q.g, 0) / g,
      bauch = med('bauch'),
      x = med('x');
    if (rund > 0.4) {
      // slice by slice: its own middle onto the common one, as deep as broad
      const z = quantil(R.map(q => [q.z, q.g]), 0.5), // prettier-ignore
        N = Q.filter(q => q.rund || q.blatt),
        naechst = Array.from({ length: SCHEIBEN }, (_, k) =>
          N.reduce((a, q) => (abs(q.nr - k) < abs(a.nr - k) ? q : a))
        ),
        glatt = fn =>
          Float32Array.from(naechst, (q0, k) => {
            let s = 0,
              t = 0;
            for (let d = -3; d <= 3; d++) {
              const q = naechst[max(0, min(SCHEIBEN - 1, k + d))],
                v = exp((-d * d) / 4);
              if (q.rund !== q0.rund) continue;
              s += v * fn(q);
              t += v;
            }
            return s / t;
          });
      // (leaves, posts: all of them together by one step, or the posts would bend)
      for (let a = 0, b; a < SCHEIBEN; a = b) {
        for (b = a; b < SCHEIBEN && naechst[b].rund === naechst[a].rund; b++);
        if (naechst[a].rund) continue;
        const L = [...new Set(naechst.slice(a, b))],
          m = quantil(L.map(q => [q.innen, 1]), 0.5); // prettier-ignore
        for (const q of L) q.innen = m;
      }
      const M = glatt(q => (q.rund ? q.z : q.innen)),
        F = glatt(q => (q.rund ? max(0.8, min(2.4, q.w / 2 / (q.tiefe || 1e-6))) : 1)),
        at = (T, h) => {
          const q = von(h),
            i = min(SCHEIBEN - 2, q | 0);
          return T[i] + (T[i + 1] - T[i]) * (q - i);
        };
      return { x, z, w, bauch, rund, hin: (h, t) => z + max(-0.62 * w, min(0.62 * w, at(F, h) * (t - at(M, h)))) };
    }
    // else a line through the middles of all slices: does it lean?
    let sy = 0,
      sz = 0,
      yy = 0,
      yz = 0;
    for (const q of Q) {
      sy += (q.g * q.h) / g;
      sz += (q.g * q.z) / g;
      yy += (q.g * q.h * q.h) / g;
      yz += (q.g * q.h * q.z) / g;
    }
    const st = (yz - sy * sz) / (yy - sy * sy || 1),
      ab = sqrt(Q.reduce((p, q) => p + q.g * (q.z - sz - st * (q.h - sy)) ** 2, 0) / g),
      neigt = ab < 0.07 * w && abs(st) > 0.1 ? max(-0.45, min(0.45, st)) : 0;
    for (const q of Q) q.z -= neigt * (q.h - sy);
    return { x, z: med('z'), w, bauch, rund, neigt, hin: (h, t) => t - neigt * (h - sy) };
  }

  // ---------------- the body ----------------
  // ---------------- open or closed ----------------
  // much air between its left and its right end: legs, slats, posts
  function luftig(R, W, H) {
    let voll = 0,
      breit = 0;
    for (let y = 0; y < H; y++) {
      let l = -1,
        r = -1;
      for (let x = 0; x < W; x++)
        if (R[y * W + x]) {
          if (l < 0) l = x;
          r = x;
          voll++;
        }
      if (l >= 0) breit += r - l + 1;
    }
    return voll < 0.8 * breit;
  }
  // the share of what one sees that lies well behind the front of the whole, level by level (a line stretched over its nearest places): a shelter, a porch, a shelf one looks into
  function hohl(raum, da, n, w) {
    const N = 24,
      Q = 21,
      O = [];
    let x0 = Infinity,
      x1 = -Infinity,
      y0 = Infinity,
      y1 = -Infinity;
    for (let i = 0; i < n; i++)
      if (da[i]) {
        O.push(i);
        x0 = min(x0, raum[i * 3]);
        x1 = max(x1, raum[i * 3]);
        y0 = min(y0, raum[i * 3 + 1]);
        y1 = max(y1, raum[i * 3 + 1]);
      }
    const S = Array.from({ length: N }, () => Array.from({ length: Q }, () => []));
    for (const i of O) {
      const k = min(N - 1, (((raum[i * 3 + 1] - y0) / (y1 - y0 || 1)) * N) | 0),
        q = min(Q - 1, (((raum[i * 3] - x0) / (x1 - x0 || 1)) * Q) | 0);
      S[k][q].push(raum[i * 3 + 2]);
    }
    let tief = 0,
      alle = 0;
    for (const T of S) {
      const P = T.map((t, q) => (t.length < 3 ? null : [q, t.sort((c, d) => c - d)[(t.length * 0.15) | 0]])).filter(Boolean); // prettier-ignore
      if (P.length < 4) continue;
      // (the near side of the smallest convex line round them)
      const K = [];
      for (const p of P) {
        while (K.length > 1) {
          const [u, v] = [K[K.length - 2], K[K.length - 1]];
          if ((v[0] - u[0]) * (p[1] - u[1]) - (v[1] - u[1]) * (p[0] - u[0]) > 0) break;
          K.pop();
        }
        K.push(p);
      }
      let g = 0;
      for (const [q] of P) {
        while (g < K.length - 2 && K[g + 1][0] <= q) g++;
        const [u, v] = [K[g], K[min(K.length - 1, g + 1)]],
          z = u === v ? u[1] : u[1] + ((v[1] - u[1]) * (q - u[0])) / (v[0] - u[0]);
        for (const t of T[q]) {
          alle++;
          if (t - z > 0.14 * w) tief++;
        }
      }
    }
    return tief / (alle || 1);
  }

  function koerper({ L, B, R, px, b, h }, o = {}) {
    const { hoehe = 1, dick = 0.05, unter = 0.06, tief = 0.6, kante = 1024 } = o,
      { W, H, C } = L,
      n = W * H,
      reihe = i => (i / W) | 0,
      {
        B: Z0,
        gx,
        gy,
      } = ebnen(
        L,
        R,
        saum(
          L,
          R,
          Float32Array.from(L.Z, v => v + NAH)
        )
      ),
      A = aufrecht(L, Z0.map(v => v - NAH), B, R), // prettier-ignore
      Z = Z0.map(v => max(1e-3, v - NAH + A.s)),
      lz = Z.map(v => log(v)),
      { f, cx, cy } = RAUMLAGE.kamera(L),
      hoch = A.hoch;
    // the three directions: to the right, up, away from the eye
    const [vorn, quer] = achsen(hoch),
      ort = (x, y, z) => {
        const p = ((x - cx) / f) * z,
          q = ((y - cy) / f) * z;
        return [
          quer[0] * p + quer[1] * q + quer[2] * z,
          hoch[0] * p + hoch[1] * q + hoch[2] * z,
          vorn[0] * p + vorn[1] * q + vorn[2] * z,
        ];
      };
    let hinten = o.hinten || 'offen';

    // ---- the side one sees ----
    let F = vorderseite(L, R, lz),
      { von, G, da } = gruppen(F, n);
    const raum = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) if (da[i]) raum.set(ort(i % W, reihe(i), 1 / Z[i]), i * 3);
    // near a step in depth: what is drawn out along the line of sight is the network's soft edge, no surface
    const kantig = new Uint8Array(n);
    for (const [p, q] of raender(F, n)) kantig[p] = kantig[q] = 1;
    for (let t = 0; t < 3; t++) {
      const K = Uint8Array.from(kantig);
      for (let i = 0; i < n; i++)
        if (!K[i] && da[i] && vier(W).some(d => neben(i, d, W, n) >= 0 && K[i + d])) kantig[i] = 1;
    }
    const lage3 = (a, q, c) => {
      const u = [0, 1, 2].map(k => raum[q * 3 + k] - raum[a * 3 + k]),
        v = [0, 1, 2].map(k => raum[c * 3 + k] - raum[a * 3 + k]);
      return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    };
    F = nurDie(F, t => {
      const a = F[t * 3],
        q = F[t * 3 + 1],
        c = F[t * 3 + 2],
        N = lage3(a, q, c),
        l = hypot(...N) * hypot(raum[a * 3], raum[a * 3 + 1], raum[a * 3 + 2]),
        s = abs(N[0] * raum[a * 3] + N[1] * raum[a * 3 + 1] + N[2] * raum[a * 3 + 2]);
      return s > (kantig[a] || kantig[q] || kantig[c] ? 0.12 : 0.025) * l;
    });
    // what lies level on the ground before it or beside it is the ground
    ({ von, G, da } = gruppen(F, n));
    {
      const h = [];
      for (let i = 0; i < n; i += 3) if (da[i]) h.push(raum[i * 3 + 1]);
      h.sort((a, b) => a - b);
      const u = h[(h.length * 0.01) | 0],
        o1 = h[(h.length * 0.99) | 0],
        tiefste = u + 0.07 * (o1 - u);
      if (o1 - u > 1e-9)
        F = nurDie(F, t => {
          const [a, q, c] = [F[t * 3], F[t * 3 + 1], F[t * 3 + 2]];
          if (max(raum[a * 3 + 1], raum[q * 3 + 1], raum[c * 3 + 1]) > tiefste) return true;
          const N = lage3(a, q, c);
          return abs(N[1]) < 0.8 * hypot(...N);
        });
      ({ von, G, da } = gruppen(F, n));
    }
    // crumbs go, and pieces that lie far behind (the fern one sees through the back of the bench)
    {
      const [lo, hi] = ohneSchwanz(raum, da, n);
      F = nurDie(F, t => [0, 1, 2].every(k => raum[F[t * 3 + k] * 3 + 2] >= lo && raum[F[t * 3 + k] * 3 + 2] <= hi));
      ({ von, G, da } = gruppen(F, n));
    }
    {
      const alle = da.reduce((s, v) => s + v, 0),
        S = new Map();
      for (let i = 0; i < n; i++) if (da[i]) (S.get(von(i)) || S.set(von(i), []).get(von(i))).push(raum[i * 3 + 2]);
      const Q = [];
      let gross = 0;
      for (const [k, T] of S) {
        T.sort((p, q) => p - q);
        gross = max(gross, T.length);
        if (T.length > alle * 0.03)
          for (const t of [0.02, 0.25, 0.5, 0.75, 0.98]) Q.push([T[(T.length * t) | 0], T.length]);
        S.set(k, T[T.length >> 1]);
      }
      const x = [],
        y = [];
      for (let i = 0; i < n; i++) if (da[i]) (x.push(raum[i * 3]), y.push(raum[i * 3 + 1]));
      const spanne = T => (T.sort((p, q) => p - q), T[(T.length * 0.99) | 0] - T[(T.length * 0.01) | 0]),
        rand = 0.08 * max(spanne(x), spanne(y)),
        lo = min(...Q.map(q => q[0])) - rand,
        hi = max(...Q.map(q => q[0])) + rand,
        weg = i => {
          const k = von(i),
            z = S.get(k);
          return G[k] < max(16, gross * 0.0015) || (G[k] <= alle * 0.03 && (z < lo || z > hi));
        };
      F = nurDie(F, t => !weg(F[t * 3]));
      ({ von, G, da } = gruppen(F, n));
    }

    // ---- as deep as broad, when such things are round or square: the network takes a lantern before an empty background apart ----
    if (o.form === 'rund' || tief >= 0.95) {
      const T = [],
        B0 = [];
      for (let i = 0; i < n; i++) if (da[i]) (T.push(raum[i * 3 + 2]), B0.push(raum[i * 3]));
      T.sort((a, b) => a - b);
      B0.sort((a, b) => a - b);
      const at = (S, t) => S[min(S.length - 1, (S.length * t) | 0)],
        zu = (at(T, 0.97) - at(T, 0.03)) / (1.25 * (at(B0, 0.99) - at(B0, 0.01)) || 1),
        m0 = at(T, 0.5);
      if (zu > 1)
        for (let i = 0; i < n; i++)
          if (da[i]) {
            const r = (m0 + (raum[i * 3 + 2] - m0) / zu) / raum[i * 3 + 2];
            Z[i] /= r;
            lz[i] = log(Z[i]);
            for (let k = 0; k < 3; k++) raum[i * 3 + k] *= r;
          }
    }

    const versetze = rho => {
      for (let i = 0; i < n; i++)
        if (da[i]) {
          Z[i] /= rho[i];
          lz[i] = log(Z[i]);
          for (let k = 0; k < 3; k++) raum[i * 3 + k] *= rho[i];
        }
    };
    // ---- posts, legs, beams: straight ----
    if (o.hinten !== 'figur' && o.stangen !== false) {
      const rho = RAUMSTANGE.richte(L, raum, da, lz, { liegend: o.form !== 'rund' });
      if (rho) versetze(rho);
    }

    // ---- walls and boards: flat, at right angles ----
    let E = null;
    if (
      A.eck > (o.form === 'eckig' ? 0.25 : o.form === 'rund' ? 0.7 : 0.45) &&
      o.hinten !== 'figur' &&
      (E = RAUMECKIG.richte(L, raum, da, A.dreh))
    )
      versetze(E.rho);

    // ---- its middle; what is turned round it has to be round, and upright ----
    const M = mitte(raum, da, n),
      plan = E && RAUMECKIG.plan(E.V, E.U),
      rund = M.rund > (o.form === 'rund' ? 0.25 : o.form === 'eckig' ? 0.7 : 0.4) && M.bauch >= 0.12;
    // (measured on twenty photos: a shelter 0.5, chairs and an open greenhouse 0.3, a shed, a grill, a pot 0 to 0.15; a bowl one looks into from above has 0.3 too, but it is round)
    const selbst = hinten === 'selbst',
      tiefer = (selbst || hinten === 'gedreht') && !rund && !plan ? hohl(raum, da, n, M.w) : 0;
    if (selbst) hinten = luftig(R, W, H) ? 'offen' : 'gedreht';
    if (tiefer > (selbst ? 0.25 : 0.42)) hinten = 'offen';
    // (round: its other half is the one seen, as in a mirror; two walls and a corner: turned about the middle of the ground plan; a flat front: as deep as such things are)
    if (hinten === 'gedreht') {
      if (plan && (!rund || A.eck > 0.6)) hinten = 'eckig';
      else if (rund) hinten = 'rund';
      else if (M.bauch < 0.17 || M.rund > 0.4 || A.gerade > 0.5) hinten = 'kasten';
      else hinten = 'figur';
    } else if (hinten === 'ofen') hinten = rund || (M.bauch > 0.3 && A.gerade < 0.5) ? 'figur' : 'kasten';
    // (what stands round a house – a bush, the ground before it – is not the house)
    if (hinten === 'eckig') {
      const [si, co] = [sin(A.dreh), cos(A.dreh)],
        weit = max(plan.u[1] - plan.u[0], plan.v[1] - plan.v[0]),
        H0 = [];
      for (let i = 0; i < n; i += 5) if (da[i]) H0.push([raum[i * 3 + 1], 1]);
      const [hu, ho] = [quantil(H0, 0.01), quantil(H0, 0.99)],
        drin = i => {
          const u = raum[i * 3] * co - raum[i * 3 + 2] * si,
            v = raum[i * 3] * si + raum[i * 3 + 2] * co,
            r = weit * (raum[i * 3 + 1] > hu + 0.55 * (ho - hu) ? 0.16 : 0.035);
          return u > plan.u[0] - r && u < plan.u[1] + r && v > plan.v[0] - r && v < plan.v[1] + r;
        };
      F = nurDie(F, t => drin(F[t * 3]) && drin(F[t * 3 + 1]) && drin(F[t * 3 + 2]));
      ({ von, G, da } = gruppen(F, n));
      const top = G.reduce((p, q) => max(p, q), 0); // (as many as the grid has points: too many to hand over at once)
      F = nurDie(F, t => G[von(F[t * 3])] > 0.01 * top);
      ({ von, G, da } = gruppen(F, n));
    }
    // (nor is what runs away from the foot of something round to one side only: the rim of a basin the picture cuts off, a stone beside it)
    if (hinten === 'rund') {
      const H0 = [];
      for (let i = 0; i < n; i += 5) if (da[i]) H0.push([raum[i * 3 + 1], 1]);
      const [hu, ho] = [quantil(H0, 0.01), quantil(H0, 0.99)],
        ST = 14, // slices of the lowest third
        nr = i => min(ST, max(0, (((raum[i * 3 + 1] - hu) / (0.34 * (ho - hu) || 1)) * ST) | 0)),
        S = Array.from({ length: ST + 1 }, () => []);
      for (let i = 0; i < n; i++) if (da[i]) S[nr(i)].push(raum[i * 3] - M.x);
      const weit = S.map(Q => {
        if (Q.length < 12) return Infinity;
        Q.sort((p, q) => p - q);
        const [l, r] = [max(0, -Q[(Q.length * 0.01) | 0]), max(0, Q[min(Q.length - 1, (Q.length * 0.99) | 0)])];
        return max(l, r) > 1.5 * min(l, r) + 0.04 * M.w ? 1.12 * min(l, r) + 0.02 * M.w : Infinity;
      });
      if (weit.some((v, k) => k < ST && v < Infinity)) {
        const drin = i => nr(i) === ST || abs(raum[i * 3] - M.x) < weit[nr(i)];
        F = nurDie(F, t => drin(F[t * 3]) && drin(F[t * 3 + 1]) && drin(F[t * 3 + 2]));
        ({ von, G, da } = gruppen(F, n));
      }
    }
    const hoehen = [];
    for (let i = 0; i < n; i++) if (da[i]) hoehen.push(raum[i * 3 + 1]);
    hoehen.sort((a, c) => a - c);
    // (it stands: on its own lowest points, unless the ground is well below them – then its foot is missing in the picture)
    const unten = hoehen[(hoehen.length * 0.006) | 0],
      oben = hoehen[(hoehen.length * 0.998) | 0],
      grund = () => {
        // (the ground is a plane: how high it is where the thing stands)
        const [a, c, e] = B.e,
          N = [a * f, c * f, a * cx + c * cy + e + A.s],
          [nx, ny, nz] = [quer, hoch, vorn].map(v => v[0] * N[0] + v[1] * N[1] + v[2] * N[2]),
          U = [];
        for (let i = 0; i < n; i++) if (da[i] && raum[i * 3 + 1] < unten + 0.1 * (oben - unten)) U.push((1 - nx * raum[i * 3] - nz * raum[i * 3 + 2]) / ny); // prettier-ignore
        return U.sort((p, q) => p - q)[U.length >> 1];
      },
      g0 = B ? grund() : unten,
      boden = unten - g0 > 0.3 * (oben - unten) && unten - g0 < 2 * (oben - unten) ? g0 : unten,
      m = hoehe / max(1e-6, oben - boden); // metres per unit

    // ---- the rim: smooth, a quarter of a pixel further out ----
    const K = raender(F, n),
      rand = new Map(),
      an = (p, q) => (rand.get(p) || rand.set(p, []).get(p)).push(q);
    for (const [p, q] of K) {
      an(p, q);
      an(q, p);
    }
    let X = Float32Array.from({ length: n }, (_, i) => i % W),
      Y = Float32Array.from({ length: n }, (_, i) => reihe(i));
    for (let t = 0; t < 3; t++) {
      const X1 = Float32Array.from(X),
        Y1 = Float32Array.from(Y);
      for (const [i, N] of rand) {
        let sx = 0,
          sy = 0;
        for (const j of N) {
          sx += X[j];
          sy += Y[j];
        }
        X1[i] = (X[i] + sx / N.length) / 2;
        Y1[i] = (Y[i] + sy / N.length) / 2;
      }
      [X, Y] = [X1, Y1];
    }
    // (which way is in: across the border, evened along it)
    let inX = new Float32Array(n),
      inY = new Float32Array(n);
    for (const [p, q] of K) {
      const dx = X[q] - X[p],
        dy = Y[q] - Y[p],
        l = hypot(dx, dy) || 1;
      for (const i of [p, q]) {
        inX[i] += dy / l;
        inY[i] -= dx / l;
      }
    }
    for (let t = 0; t < 5; t++) {
      const A1 = Float32Array.from(inX),
        A2 = Float32Array.from(inY);
      for (const [i, N] of rand)
        for (const j of N) {
          A1[i] += inX[j] / 2;
          A2[i] += inY[j] / 2;
        }
      [inX, inY] = [A1, A2];
    }
    for (const i of rand.keys()) {
      const l = hypot(inX[i], inY[i]) || 1;
      inX[i] /= l;
      inY[i] /= l;
      X[i] -= inX[i] * 0.25;
      Y[i] -= inY[i] * 0.25;
    }

    // ---- the front as points ----
    const pos = [],
      bild = [], // where in the picture each point is: x, y, and 0 the piece itself, 1 what lies under, 2 the back
      idx = [],
      nr = new Int32Array(n).fill(-1),
      punkt = (P, x, y, art) => {
        pos.push(P[0], P[1], P[2]);
        bild.push([x, y, art]);
        return pos.length / 3 - 1;
      },
      am = (i, z, x = X[i], y = Y[i]) => {
        const P = ort(x, y, z);
        if (hinten === 'rund') P[2] = M.hin(P[1], P[2]);
        return P;
      };
    for (let i = 0; i < n; i++) if (da[i]) nr[i] = punkt(am(i, 1 / Z[i]), X[i], Y[i], 0);
    for (const i of F) idx.push(nr[i]);

    // ---- what lies under a near part ----
    const U = unterlage(L, { R, da, lz, Z, gx, gy, rand, unter }),
      un = new Int32Array(n).fill(-1),
      dort = i => {
        if (!U.zu[i]) return nr[i];
        if (un[i] < 0) un[i] = punkt(am(i, 1 / U.zu[i], i % W, reihe(i)), i % W, reihe(i), 1);
        return un[i];
      },
      wert = i => U.zu[i] || (da[i] ? Z[i] : 0);
    for (let y = 0; y < H - 1; y++)
      for (let x = 0; x < W - 1; x++) {
        const a = y * W + x,
          E = [a, a + W, a + 1, a + W + 1];
        if (!E.some(i => U.zu[i])) continue;
        for (const t of [
          [E[0], E[1], E[2]],
          [E[2], E[1], E[3]],
        ]) {
          const v = t.map(wert);
          if (v.every(q => q) && t.some(i => U.zu[i]) && log(max(...v) / min(...v)) < SPRUNG * 1.4) idx.push(...t.map(dort)); // prettier-ignore
        }
      }

    // ---- and the sides one does not see ----
    if (hinten === 'offen') {
      // blown up from its rim (∇²u = −1: √2u is a circle over a bar)
      const u = blase(L, da, rand),
        T = (dick * max(hoehe, 0.3)) / m,
        hint = new Int32Array(n).fill(-1);
      for (let i = 0; i < n; i++) {
        if (!da[i]) continue;
        const t = max(0.0008 / m, min(T, (1.7 * sqrt(2 * u[i])) / f / Z[i]));
        hint[i] = rand.has(i) ? nr[i] : punkt(am(i, 1 / Z[i] + t), X[i], Y[i], 2);
      }
      for (let i = 0; i < F.length; i += 3)
        if (!(rand.has(F[i]) && rand.has(F[i + 1]) && rand.has(F[i + 2]))) idx.push(hint[F[i]], hint[F[i + 2]], hint[F[i + 1]]); // prettier-ignore
    } else if (hinten === 'rund') {
      // where its sides end for the eye they run along the line of sight: they go on to its middle, and from there back again
      const zM = M.z,
        S = new Map(),
        fest = i => {
          const t = max(4, 0.09 * M.w * f * Z[i]);
          for (let d = 1, j = i; d <= t; d++) {
            const k = round(Y[i] + inY[i] * d) * W + round(X[i] + inX[i] * d);
            if (!da[k] || abs(lz[k] - lz[j]) > SPRUNG) return false;
            j = k;
          }
          return true;
        },
        aussen = i => acht(W).some(d => neben(i, d, W, n) < 0 || !R[i + d]),
        geht = new Map(),
        seite = i => {
          if (S.has(i)) return S.get(i);
          const t = zM - pos[nr[i] * 3 + 2];
          let E = null;
          if (t > 0.002 * M.w && t < 0.9 * M.w && geht.get(i) > 0.5) {
            const d = min(0.09 * M.w, t / 2) * f * Z[i],
              P = [0, 1, 2].map(k => pos[nr[i] * 3 + k]);
            E = [
              punkt(P, X[i], Y[i], 0),
              punkt([P[0], P[1], P[2] + t / 2], X[i] + inX[i] * d, Y[i] + inY[i] * d, 0),
              punkt([P[0], P[1], P[2] + t], X[i], Y[i], 0),
            ];
          }
          S.set(i, E);
          return E;
        };
      for (const i of rand.keys()) geht.set(i, (abs(inX[i]) > 0.4 || inY[i] < 0) && aussen(i) && fest(i) ? 1 : 0);
      for (let t = 0; t < 6; t++) {
        const neu = new Map();
        for (const [i, N] of rand) neu.set(i, N.reduce((p, j) => p + geht.get(j), 2 * geht.get(i)) / (N.length + 2));
        for (const [i, v] of neu) geht.set(i, v);
      }
      for (const [p, q] of K) {
        const a = seite(p),
          c = seite(q);
        if (a && c) for (let k = 0; k < 2; k++) idx.push(c[k], a[k], a[k + 1], c[k], a[k + 1], c[k + 1]);
      }
      const v0 = pos.length / 3,
        i0 = idx.length;
      for (let i = 0; i < v0; i++) punkt([pos[i * 3], pos[i * 3 + 1], 2 * zM - pos[i * 3 + 2]], ...bild[i]);
      for (let i = 0; i < i0; i += 3) idx.push(idx[i] + v0, idx[i + 2] + v0, idx[i + 1] + v0);
    } else if (hinten === 'eckig') {
      // turned about the middle of its ground plan, and a plain body under it all that closes what neither half shows
      const [si, co] = [sin(A.dreh), cos(A.dreh)],
        mu = (plan.u[0] + plan.u[1]) / 2,
        mv = (plan.v[0] + plan.v[1]) / 2,
        mx = mu * co + mv * si,
        mz = mv * co - mu * si,
        v0 = pos.length / 3,
        i0 = idx.length;
      for (let i = 0; i < v0; i++) punkt([2 * mx - pos[i * 3], pos[i * 3 + 1], 2 * mz - pos[i * 3 + 2]], ...bild[i]);
      for (let i = 0; i < i0; i++) idx.push(idx[i] + v0);
      const Q = new Float32Array(pos.length);
      for (let i = 0; i < pos.length; i += 3) {
        Q[i] = pos[i] * co - pos[i + 2] * si;
        Q[i + 1] = pos[i + 1];
        Q[i + 2] = pos[i] * si + pos[i + 2] * co;
      }
      const kern = RAUMECKIG.kern(Q, plan, { boden, oben });
      if (kern) {
        const o = pos.length / 3,
          dort = naechste(L, da),
          neu = [];
        let vor = 0,
          alle = 0;
        for (let i = 0; i < kern.pos.length; i += 3) {
          const [u, y, v] = kern.pos.slice(i, i + 3),
            // (a wall one does not see has the colours of the one it is the turned half of)
            hinter = (v - plan.v[0]) / (plan.v[1] - plan.v[0]) + (plan.rechts ? plan.u[1] - u : u - plan.u[0]) / (plan.u[1] - plan.u[0]) > 1, // prettier-ignore
            [a, c] = hinter ? [2 * mu - u, 2 * mv - v] : [u, v],
            P = [a * co + c * si, y, c * co - a * si],
            p = quer[0] * P[0] + hoch[0] * P[1] + vorn[0] * P[2],
            q = quer[1] * P[0] + hoch[1] * P[1] + vorn[1] * P[2],
            z = quer[2] * P[0] + hoch[2] * P[1] + vorn[2] * P[2],
            i0 = max(0, min(H - 1, round((q / z) * f + cy))) * W + max(0, min(W - 1, round((p / z) * f + cx))),
            j = dort[i0];
          neu.push([[u * co + v * si, y, v * co - u * si], j % W, reihe(j), 2]);
          if (da[i0]) {
            alle++;
            if (z * Z[i0] < 0.97) vor++;
          }
        }
        // (a bed with round ends: there the corners of a plain body would stand out)
        if (vor < 0.12 * alle) {
          for (const e of neu) punkt(...e);
          for (const i of kern.idx) idx.push(i + o);
        }
      }
    } else if (hinten === 'figur') {
      const q = rueckseite(L, { R, da, Z, inY, w: M.w, h: oben - boden }),
        hint = new Int32Array(n).fill(-1);
      for (let i = 0; i < n; i++)
        if (da[i]) hint[i] = q.rand[i] ? nr[i] : punkt(am(i, max(q.z[i], 1 / Z[i] + 0.002 / m)), X[i], Y[i], 2);
      for (let y = 0; y < H - 1; y++)
        for (let x = 0; x < W - 1; x++) {
          const a = y * W + x;
          for (const t of [
            [a, a + 1, a + W],
            [a + 1, a + W + 1, a + W],
          ])
            if (t.every(i => da[i]) && !t.every(i => q.rand[i])) idx.push(...t.map(i => hint[i]));
        }
    } else {
      // away from the front along its own mean direction, as deep as such things are; a roof that leans back meets itself in the middle
      const N = [0, 0, 0];
      for (let i = 0; i < F.length; i += 3) lage3(F[i], F[i + 1], F[i + 2]).forEach((v, k) => (N[k] += v));
      const ln = hypot(N[0], N[2]) || 1,
        s = N[2] < 0 ? -1 : 1,
        e = ln > 1e-9 ? [(s * N[0]) / ln, 0, (s * N[2]) / ln] : [0, 0, 1],
        weit = i => pos[nr[i] * 3] * e[0] + pos[nr[i] * 3 + 2] * e[2],
        alle = [],
        kopf = [];
      for (let i = 0; i < n; i++) {
        if (!da[i]) continue;
        const t = weit(i);
        alle.push([t, 1]);
        if (pos[nr[i] * 3 + 1] > oben - 0.08 * (oben - boden)) kopf.push([t, 1]);
      }
      const r0 = quantil(alle, 0.35),
        rk = quantil(kopf, 0.5) - r0,
        T = max(tief * min(M.w, 1.3 * (oben - boden)), rk > 0.08 * M.w ? 2.02 * rk : 0),
        dahin = i => {
          const r = weit(i) - r0;
          return max(0.01 * M.w, T - max(0, r) - r);
        },
        hin = (i, t) => [pos[nr[i] * 3] + e[0] * t, pos[nr[i] * 3 + 1], pos[nr[i] * 3 + 2] + e[2] * t],
        hint = new Int32Array(n).fill(-1);
      for (let i = 0; i < n; i++) if (da[i]) hint[i] = punkt(hin(i, dahin(i)), X[i], Y[i], 0);
      for (let i = 0; i < F.length; i += 3) idx.push(hint[F[i]], hint[F[i + 2]], hint[F[i + 1]]);
      // the sides: the picture mirrored at its edge, inwards and back again
      const S = new Map(),
        streifen = i => {
          if (S.has(i)) return S.get(i);
          const t = dahin(i);
          let d = 0;
          for (const ziel = min(60, (t * f * Z[i]) / 2); d < ziel; d++) {
            const x = round(X[i] + inX[i] * (d + 1)),
              y = round(Y[i] + inY[i] * (d + 1));
            if (x < 0 || y < 0 || x >= W || y >= H || !da[y * W + x]) break;
          }
          const u = X[i] + inX[i] * d,
            v = Y[i] + inY[i] * d,
            E = [punkt(hin(i, 0), X[i], Y[i], 0), punkt(hin(i, t / 2), u, v, 0), punkt(hin(i, t), X[i], Y[i], 0)];
          S.set(i, E);
          return E;
        };
      for (const [p, q] of K) {
        const a = streifen(p),
          c = streifen(q);
        for (let k = 0; k < 2; k++) idx.push(c[k], a[k], a[k + 1], c[k], a[k + 1], c[k + 1]);
      }
    }

    // ---- square, in metres, on the ground ----
    const alle = pos.length / 3,
      // (a figure and what is round stand as they were photographed)
      dreh = hinten === 'rund' || hinten === 'figur' ? 0 : winkel(pos, idx, F.length),
      [ds, dc] = [sin(dreh), cos(dreh)];
    for (let i = 0; i < pos.length; i += 3) [pos[i], pos[i + 2]] = [pos[i] * dc - pos[i + 2] * ds, pos[i] * ds + pos[i + 2] * dc]; // prettier-ignore
    const [x0, x1, z0, z1] = [0, 2].flatMap(k => {
      const S = new Float32Array(alle);
      for (let i = 0; i < alle; i++) S[i] = pos[i * 3 + k];
      S.sort();
      return [S[(alle * 0.004) | 0], S[min(alle - 1, (alle * 0.996) | 0)]];
    });
    for (let i = 0; i < pos.length; i += 3) {
      pos[i] = -(pos[i] - (x0 + x1) / 2) * m;
      pos[i + 1] = max(0, (pos[i + 1] - boden) * m);
      pos[i + 2] = (pos[i + 2] - (z0 + z1) / 2) * m;
    }
    return {
      ...RAUMHAUT.haut({ L, px, b, h, da, U, bild, pos, idx, kante }),
      mass: [(x1 - x0) * m, hoehe, (z1 - z0) * m],
      dreh,
      hinten,
      hohl: tiefer,
      eck: A.eck,
      gerade: A.gerade,
      teil: A.teil,
      dreh0: A.dreh,
      s: A.s,
      neigung: (atan2(-hoch[2], -hoch[1]) * 180) / PI,
      bauch: M.bauch,
      rund: M.rund,
      lehnt: M.neigt,
    };
  }
  // for every point of the grid the nearest one of the thing
  function naechste({ W, H }, da) {
    const n = W * H,
      N = new Int32Array(n).fill(-1);
    let Q = [];
    for (let i = 0; i < n; i++) if (da[i]) ((N[i] = i), Q.push(i));
    while (Q.length) {
      const T = [];
      for (const i of Q)
        for (const d of vier(W)) {
          const j = neben(i, d, W, n);
          if (j >= 0 && N[j] < 0) ((N[j] = N[i]), T.push(j));
        }
      Q = T;
    }
    return N;
  }
  // blown up from the rim, each part by itself
  function blase({ W, H }, da, rand) {
    const u = new Float32Array(W * H);
    for (let t = 0; t < 70; t++)
      for (let y = 1; y < H - 1; y++)
        for (let x = 1; x < W - 1; x++) {
          const i = y * W + x;
          if (da[i] && !rand.has(i)) u[i] += 1.7 * ((u[i - 1] + u[i + 1] + u[i - W] + u[i + W] + 1) / 4 - u[i]);
        }
    return u;
  }
  // The back of a figure: a sheet stretched between its left and its right outline (where the ground cuts it off it is open), and on that a belly blown up from the outline: round over an
  // arm, broad over a body, so deep in all as such things are
  function rueckseite({ W, H }, { R, da, Z, inY, w, h }) {
    const n = W * H,
      mi = new Float32Array(n),
      rand = new Uint8Array(n),
      innen = [];
    let s = 0,
      k = 0;
    for (let i = 0; i < n; i++) {
      if (!da[i]) continue;
      mi[i] = 1 / Z[i];
      if (inY[i] > -0.6 && acht(W).some(d => neben(i, d, W, n) < 0 || !(da[i + d] || R[i + d]))) {
        rand[i] = 1;
        s += mi[i];
        k++;
      } else innen.push(i);
    }
    const u = new Float32Array(n);
    for (const i of innen) mi[i] = s / (k || 1);
    for (let t = 0; t < 260; t++)
      for (const i of innen) {
        let q = 0,
          v = 0,
          g = 0;
        for (const d of vier(W))
          if (da[i + d]) {
            q += mi[i + d];
            v += u[i + d];
            g++;
          }
        if (!g) continue;
        mi[i] += 1.8 * (q / g - mi[i]);
        u[i] += 1.8 * ((v + 1) / g - u[i]);
      }
    let dick = 0,
      bauch = 0;
    const T = [];
    for (const i of innen) {
      bauch = max(bauch, sqrt(2 * u[i]));
      T.push(max(0, mi[i] - 1 / Z[i]));
    }
    T.sort((a, b) => a - b);
    dick = T[(T.length * 0.95) | 0] || 0;
    const mal = min(1, max(0.25 * min(w, h), 0.62 * min(w, h) - dick) / (bauch || 1)),
      aus = new Float32Array(n);
    for (let i = 0; i < n; i++) if (da[i]) aus[i] = mi[i] + mal * sqrt(2 * u[i]);
    return { z: aus, rand };
  }
  // the sum over a square around each point
  function zug(q, W, H, r) {
    const a = new Float32Array(q.length),
      b = new Float32Array(q.length);
    for (let y = 0; y < H; y++) {
      let t = 0;
      for (let x = -r; x < W; x++) {
        if (x + r < W) t += q[y * W + x + r];
        if (x - r - 1 >= 0) t -= q[y * W + x - r - 1];
        if (x >= 0) a[y * W + x] = t;
      }
    }
    for (let x = 0; x < W; x++) {
      let t = 0;
      for (let y = -r; y < H; y++) {
        if (y + r < H) t += a[(y + r) * W + x];
        if (y - r - 1 >= 0) t -= a[(y - r - 1) * W + x];
        if (y >= 0) b[y * W + x] = t;
      }
    }
    return b;
  }
  // Under a near edge the far surface goes on, from one side of the near part to the other; where there is only one side, a little. What stands before the thing (a branch over the roof)
  // hides it just so, and may be larger
  function unterlage({ W, H, C }, { R, da, lz, Z, gx, gy, rand, unter }) {
    const n = W * H,
      g = max(W, H),
      weit = max(3, round(unter * g)),
      fern = round(0.17 * g),
      klein = max(2, round(0.012 * g)),
      U = new Int32Array(n).fill(-1), // the point of the far surface it goes on from
      ab = new Int32Array(n).fill(1e9), // how far it is
      zu = new Float32Array(n),
      far = new Float32Array(n * 3),
      hier = (a, i) => {
        const dx = (i % W) - (a % W),
          dy = ((i / W) | 0) - ((a / W) | 0),
          t = min(1, (0.3 * Z[a]) / (abs(gx[a] * dx + gy[a] * dy) || 1e-9));
        return Z[a] + (gx[a] * dx + gy[a] * dy) * t;
      },
      davor = (j, a) => lz[j] > log(max(1e-3, hier(a, j))) + SPRUNG * 0.6 && lz[j] > lz[a] + SPRUNG * 0.4;
    let Q = [];
    for (const i of rand.keys())
      for (const d of vier(W)) {
        const j = neben(i, d, W, n);
        if (j < 0 || !(da[j] || !R[j]) || !(lz[j] > lz[i] + SPRUNG) || ab[j] === 1) continue;
        ab[j] = 1;
        U[j] = i;
        Q.push(j);
      }
    for (let k = 0; k < Q.length; k++) {
      const i = Q[k];
      if (ab[i] >= (R[i] ? weit : fern)) continue;
      for (const d of vier(W)) {
        const j = neben(i, d, W, n);
        if (j < 0 || ab[j] < 1e9 || !davor(j, U[i])) continue;
        ab[j] = ab[i] + 1;
        U[j] = U[i];
        Q.push(j);
      }
    }
    // (is there something behind it on the other side, too? then that side has its say in proportion)
    const frei = Int32Array.from(ab),
      seite = (i, d) => {
        for (let k = 1, j = i; k <= fern * 2; k++) {
          j = neben(j, d, W, n);
          if (j < 0) return null;
          if (frei[j] < 1e9) continue;
          return da[j] && lz[j] < lz[i] - SPRUNG * 0.4 ? { j, k } : null;
        }
        return null;
      },
      ziel = new Map();
    for (const i of Q) {
      const P = [
        [seite(i, 1), seite(i, -1)],
        [seite(i, W), seite(i, -W)],
      ].filter(([p, q]) => p && q && abs(lz[p.j] - lz[q.j]) < 0.35);
      if (!P.length) {
        if (frei[i] > klein) ab[i] = 1e9;
        continue;
      }
      let s = 0,
        w = 0;
      const c = [0, 0, 0];
      for (const [p, q] of P)
        for (const [e, o] of [
          [p, q],
          [q, p],
        ]) {
          const v = o.k / (p.k + q.k) / min(p.k + q.k, 60);
          s += hier(e.j, i) * v;
          w += v;
          for (let k = 0; k < 3; k++) c[k] += C[e.j * 3 + k] * v;
        }
      ziel.set(i, s / w);
      for (let k = 0; k < 3; k++) far[i * 3 + k] = c[k] / w;
    }
    Q = Q.filter(i => ab[i] < 1e9);
    for (const i of Q) {
      const a = U[i];
      zu[i] = max(1e-3, ziel.get(i) ?? hier(a, i));
      if (ziel.has(i)) continue;
      // its colours from a little further in
      const dx = (a % W) - (i % W),
        dy = ((a / W) | 0) - ((i / W) | 0),
        l = hypot(dx, dy) || 1;
      let s = 0;
      for (let t = 1; t <= 7; t++) {
        const x = round((a % W) + (dx / l) * t),
          y = round(((a / W) | 0) + (dy / l) * t),
          j = y * W + x;
        if (x < 0 || y < 0 || x >= W || y >= H || !R[j] || abs(lz[j] - lz[a]) > 0.12) break;
        for (let k = 0; k < 3; k++) far[i * 3 + k] += C[j * 3 + k];
        s++;
      }
      for (let k = 0; k < 3; k++) far[i * 3 + k] = s ? far[i * 3 + k] / s : C[a * 3 + k];
    }
    // evened out
    for (let t = 0; t < 14; t++)
      for (const i of Q) {
        let s = 0,
          w = 0,
          c0 = 0,
          c1 = 0,
          c2 = 0;
        for (const d of vier(W)) {
          const j = neben(i, d, W, n);
          if (j < 0 || (!zu[j] && !(da[j] && abs(lz[j] - log(zu[i])) < SPRUNG))) continue;
          const q = (zu[j] ? j : i) * 3;
          s += zu[j] || Z[j];
          w++;
          c0 += far[q];
          c1 += far[q + 1];
          c2 += far[q + 2];
        }
        if (!w) continue;
        zu[i] = s / w;
        far[i * 3] = c0 / w;
        far[i * 3 + 1] = c1 / w;
        far[i * 3 + 2] = c2 / w;
      }
    return { zu, far };
  }
  // By how much it stands askew: the direction most of its upright faces share (a wall and the one round the corner count alike), and the smallest rectangle round it. Round things stay
  function winkel(pos, idx, nF) {
    const T = new Float32Array(90);
    let s = 0;
    for (let i = 0; i < nF; i += 3) {
      const [a, q, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3],
        u = [0, 1, 2].map(k => pos[q + k] - pos[a + k]),
        v = [0, 1, 2].map(k => pos[c + k] - pos[a + k]),
        N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
        l = hypot(...N),
        g = hypot(N[0], N[2]);
      if (!(l > 0) || g < 0.75 * l) continue;
      T[(((atan2(N[0], N[2]) * 180) / PI + 720) % 90) | 0] += g;
      s += g;
    }
    const P = [];
    for (let i = 0; i < nF; i += max(3, 3 * ((nF / 9000) | 0))) P.push([pos[idx[i] * 3], pos[idx[i] * 3 + 2]]);
    const flaeche = g => {
        const [si, co] = [sin((g * PI) / 180), cos((g * PI) / 180)],
          spanne = L => (L.sort((p, q) => p - q), L[(L.length * 0.985) | 0] - L[(L.length * 0.015) | 0]);
        return spanne(P.map(p => p[0] * co - p[1] * si)) * spanne(P.map(p => p[0] * si + p[1] * co));
      },
      V = [];
    for (let g = -45; g < 45; g += 1.5) {
      let t = 0;
      for (let k = -9; k <= 9; k++) t += T[(((round(g) + k + 720) % 90) + 90) % 90] * exp(-(k * k) / 18);
      V.push({ g, t: t / (s || 1), a: flaeche(g) });
    }
    const klein = min(...V.map(v => v.a)),
      schnitt = V.reduce((p, v) => p + v.t, 0) / V.length || 1,
      wert = v => min(4, v.t / schnitt) / 4 + klein / v.a - (0.1 * abs(v.g)) / 45,
      best = V.reduce((p, v) => (wert(v) > wert(p) ? v : p)),
      null_ = V.find(v => v.g === 0);
    if (wert(best) < wert(null_) + 0.12) return 0;
    // (a bench photographed from its end has its long side in front all the same)
    const g = (best.g * PI) / 180,
      um = best.g > 0 ? g - PI / 2 : g + PI / 2,
      breit = q => {
        const S = P.map(p => p[0] * cos(q) - p[1] * sin(q)).sort((a, b) => a - b);
        return S[(S.length * 0.985) | 0] - S[(S.length * 0.015) | 0];
      };
    return abs(best.g) > 27 && breit(um) > 1.25 * breit(g) ? um : g;
  }
  return { koerper, FELD: RAUMLAGE.FELD };
})();
