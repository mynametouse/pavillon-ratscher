// ===================== natur-stauden 14: where nothing wild may grow (BWFREI, pure) =====================
// Coordinator, 23.12.2026: „Nichts Wildes, wo etwas steht oder liegt … Wird etwas gesetzt, muss der Bewuchs im selben Bild weg sein“. Nettles stood in a
// table for ten to twenty-five seconds: with every new thing the whole map of the garden was worked out again, a few rows a frame, from the first row on.
// Here the things are a layer of their own over the map: each outline is turned into its cells once and kept; laying them all over the map takes about a
// millisecond, so a thing that comes, moves or goes counts in the very next picture.
//   level 3  the thing itself – a slab, a bed, a way, a house: nothing grows
//        2  trodden or shaded: under a table, before a door, round a step – lawn, but short, and nothing wild
//        1  a hand's breadth round it: no flowers and tall heads (their pictures are half a metre wide), the blades go up to its edge
//   BWFREI.schicht({ x0, y0, res, w, h })  → { lege(forms), T, zellen(form), n }     T: the level of every cell
//   a form: { k: a key that changes with it, box: [cx, cy, c, s, hx, hy] | P: outline | PP: outlines, auf: metres more on every side, st: level }
//   BWFREI.ausRect(r, auf, st, was)   a rect of the garden (garden/grass.js GRASS.bare, window.SITE_KLASSE) as a form
//   BWFREI.formen({ R, FOOT, COL, WALK, DOORS, ph, varOk, boden, SITE })   the forms of all that stands, lies, carries or opens
export const BWFREI = (() => {
  const { abs, max, min, floor, ceil, hypot, cos, sin } = Math;
  // (x, y) → inside? Asked row by row: where a row crosses the outline is reckoned once
  const innen = P => {
    let y0 = NaN,
      X = [];
    return (x, y) => {
      if (y !== y0) {
        y0 = y;
        X = [];
        for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
          const a = P[i],
            b = P[j];
          if (a[1] > y !== b[1] > y) X.push(((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]);
        }
      }
      let c = false;
      for (const q of X) if (x < q) c = !c;
      return c;
    };
  };
  const inPoly = (x, y, P) => innen(P)(x, y);
  // how far a point lies from an outline's edge
  const rand = (x, y, P) => {
    let m = Infinity;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const a = P[j],
        b = P[i],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      m = min(m, hypot(x - a[0] - dx * t, y - a[1] - dy * t));
    }
    return m;
  };
  function schicht({ x0, y0, res, w, h }) {
    const T = new Uint8Array(w * h),
      LAGER = new Map(),
      LEER = new Int32Array(0);
    // the cells whose middle lies in a form (a thin one – a board, a kerb – has at least the cells it runs through)
    function zellen(f) {
      const out = [],
        auf = f.auf || 0;
      const nimm = (ax, ay, bx, by, drin) => {
        const u0 = max(0, floor((ax - x0) / res)),
          u1 = min(w - 1, ceil((bx - x0) / res)),
          v0 = max(0, floor((ay - y0) / res)),
          v1 = min(h - 1, ceil((by - y0) / res));
        for (let v = v0; v <= v1; v++)
          for (let u = u0; u <= u1; u++) if (drin(x0 + (u + 0.5) * res, y0 + (v + 0.5) * res)) out.push(v * w + u);
      };
      if (f.box) {
        const [cx, cy, c, s, hx0, hy0] = f.box,
          hx = max(hx0 + auf, res * 0.5),
          hy = max(hy0 + auf, res * 0.5),
          ex = abs(c) * hx + abs(s) * hy,
          ey = abs(s) * hx + abs(c) * hy;
        nimm(cx - ex, cy - ey, cx + ex, cy + ey, (x, y) => {
          const dx = x - cx,
            dy = y - cy;
          return abs(dx * c + dy * s) <= hx + 1e-6 && abs(-dx * s + dy * c) <= hy + 1e-6;
        });
      }
      for (const P of f.PP || (f.P ? [f.P] : [])) {
        if (P.length < 3) continue;
        const X = P.map(p => p[0]),
          Y = P.map(p => p[1]),
          drin = innen(P);
        nimm(min(...X) - auf, min(...Y) - auf, max(...X) + auf, max(...Y) + auf, (x, y) =>
          auf < 0 ? drin(x, y) && rand(x, y, P) >= -auf : drin(x, y) || (auf > 0 && rand(x, y, P) <= auf)
        );
      }
      return out.length ? Int32Array.from(out) : LEER;
    }
    // (kept: a form is turned into its cells once)
    const holen = f => {
      let Z = LAGER.get(f.k);
      if (!Z) {
        LAGER.set(f.k, (Z = zellen(f)));
        S.neu++;
      }
      return Z;
    };
    const S = {
      T,
      zellen: holen,
      // v26-fluss: the cells of forms not seen yet, for so many ms → true: all of them are there (a handful of new ones: at once, with lege)
      vorab(formen, ms) {
        const t0 = performance.now();
        if (formen.filter(f => !LAGER.has(f.k)).length < 12) return true;
        for (const f of formen) {
          if (LAGER.has(f.k)) continue;
          if (performance.now() - t0 > ms) return false;
          holen(f);
        }
        return true;
      },
      neu: 0, // forms turned into cells since the last layer
      n: 0,
      lege(formen) {
        T.fill(0);
        const da = new Set();
        for (const f of formen) {
          const Z = holen(f);
          da.add(f.k);
          const st = f.st;
          for (let i = 0; i < Z.length; i++) if (T[Z[i]] < st) T[Z[i]] = st;
        }
        if (LAGER.size > da.size + 400) for (const k of LAGER.keys()) if (!da.has(k)) LAGER.delete(k);
        // a hand's breadth round every thing: no flowers
        for (let v = 0, i = 0; v < h; v++)
          for (let u = 0; u < w; u++, i++) {
            if (T[i] < 3) continue;
            for (let b = max(0, v - 1); b <= min(h - 1, v + 1); b++)
              for (let a = max(0, u - 1); a <= min(w - 1, u + 1); a++) if (!T[b * w + a]) T[b * w + a] = 1;
          }
        S.n++;
        return T;
      },
    };
    return S;
  }

  // ---------------- what stands, lies, carries or opens ----------------
  const zahl = v => Math.round(v * 200),
    G2R = Math.PI / 180,
    // a rect of the garden ({ c, az, hx, hy } – az: degrees clockwise from north, garden/grass.js inRect – or with outlines P, PP) as a form
    ausRect = (r, auf, st, was) => {
      if (r.P || r.PP) {
        const PP = r.PP || [r.P];
        return {
          k: was + 'P' + st + PP.map(P => P.map(p => zahl(p[0]) + ' ' + zahl(p[1])).join()).join('|'),
          PP,
          auf: 0,
          st,
        };
      }
      const c = Math.sin(r.az * G2R),
        s = Math.cos(r.az * G2R);
      return {
        k: [was, st, zahl(auf), zahl(r.c[0]), zahl(r.c[1]), zahl(c), zahl(s), zahl(r.hx), zahl(r.hy)].join(),
        box: [r.c[0], r.c[1], c, s, r.hx, r.hy],
        auf,
        st,
      };
    },
    NIE = new Set(['tree', 'gplan', 'fence', 'rail', 'culvert', 'wall', 'grenze']); // grass grows up to a trunk and along a fence
  // R: what the garden reports itself (garden/grass.js footRects: buildings, planned things, worn patches), FOOT: window.SITE_FOOT, COL and WALK: what stops
  // and what carries the walker (core/geo.js), DOORS; boden(x, y): the ground's height; ph, varOk: the phase and the variant shown
  function formen({
    R = [],
    FOOT = [],
    COL = [],
    WALK = [],
    DOORS = {},
    ph = 0,
    varOk = () => true,
    boden = () => 0,
    SITE,
  }) {
    const L = [],
      nah = (x, y, r) => x > SITE.x0 - r && x < SITE.x1 + r && y > SITE.y0 - r && y < SITE.y1 + r;
    const kasten = (st, auf, cx, cy, c, s, hx, hy, was) => {
      if (!(hx > 0 && hy > 0) || !nah(cx, cy, hypot(hx, hy) + auf)) return;
      L.push({
        k: [was, st, zahl(auf), zahl(cx), zahl(cy), zahl(c), zahl(s), zahl(hx), zahl(hy)].join(),
        box: [cx, cy, c, s, hx, hy],
        auf,
        st,
      });
    };
    for (const q of R) if (!q.r.PP || q.r.PP.length) L.push(ausRect(q.r, q.pad ?? 0.12, 3, 'R'));
    for (const f of FOOT) if (f.box) kasten(3, 0, ...f.box, 'F');
    const gilt = (von, bis, v) => (von == null || von <= ph) && (bis == null || ph < bis) && (v == null || varOk(v)),
      mitte = b => {
        const lx = (b[0] + b[1]) / 2,
          ly = (b[2] + b[3]) / 2,
          r = b[9];
        return r ? [r.cx + lx * r.c - ly * r.s, r.cy + lx * r.s + ly * r.c, r.c, r.s] : [lx, ly, 1, 0];
      };
    for (const b of COL) {
      const hx = (b[1] - b[0]) / 2,
        hy = (b[3] - b[2]) / 2;
      // (a post, a board, a wall's leaf: grass grows round it; a hall: the garden knows it by its outline)
      if (NIE.has(b[6]) || !(min(hx, hy) > 0.09) || hx * hy > 60 || !gilt(b[7], b[8], b[10])) continue;
      const [x, y, c, s] = mitte(b),
        z = boden(x, y);
      if (b[4] - z > 0.6 || b[5] - z < 0.05) continue; // hung up, or sunk in the ground
      kasten(2, 0.08, x, y, c, s, hx, hy, 'C');
    }
    for (const b of WALK) {
      const hx = (b[1] - b[0]) / 2,
        hy = (b[3] - b[2]) / 2;
      if (!(min(hx, hy) > 0.03) || hx * hy > 120 || !gilt(b[6], b[7], b[10])) continue;
      const [x, y, c, s] = mitte(b);
      if (!nah(x, y, 9)) continue;
      const z = b[4] - boden(x, y);
      if (z > 0.95 || z < -0.4) continue; // a floor upstairs, a step deep in the brook
      kasten(3, 0.03, x, y, c, s, hx, hy, 'W');
      kasten(2, 0.5, x, y, c, s, hx, hy, 'S'); // half a metre round a slab, a deck, a step
    }
    for (const d of Object.values(DOORS)) {
      if (!d || d.kind === 'machine' || d.kind === 'flap' || !gilt(d.ph, null, d.var)) continue;
      let x, y, c, s, w;
      if (d.kind === 'slide' && d.box) {
        const [a, b, q, e] = mitte(d.box);
        [x, y, c, s] = [a, b, q, e];
        w = max(d.box[1] - d.box[0], d.box[3] - d.box[2]);
        if (d.box[3] - d.box[2] > d.box[1] - d.box[0]) [c, s] = [-s, c];
      } else if (Number.isFinite(d.hx) && Number.isFinite(d.theta) && d.w > 0) {
        c = cos(d.theta);
        s = sin(d.theta);
        w = d.w;
        x = d.hx + (c * w) / 2;
        y = d.hy + (s * w) / 2;
      } else continue;
      if (w > 6 || !nah(x, y, 3)) continue;
      const z = (Number.isFinite(d.z) ? d.z : (d.box && d.box[4]) || 0) - boden(x, y);
      if (z > 1.1) continue; // a cupboard, an upper floor
      kasten(2, 0, x, y, c, s, w / 2 + 0.2, 0.75, 'T');
    }
    return L;
  }
  return { schicht, formen, ausRect, inPoly, rand };
})();
if (typeof window !== 'undefined') window.BWFREI = BWFREI;
