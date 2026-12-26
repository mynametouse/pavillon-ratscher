// ===================== garten-echt 1: the shade under and round a thing on the ground – pure (GBECHTREIN) =====================
// Falko, 15.12.2026, after trying the garden mode on his laptop (graphics tier „mittel“ or „schnell“): „Sieht nicht echt genug aus“.
// What says „model“ first in the pictures of those tiers (docs/features/garten-echt.md): nothing sits on the ground. Under a grey sky
// nothing casts a shadow, the tier's ambient occlusion is coarse („mittel“) or off („schnell“), and beyond the sun's shadow box
// (±16 m) not even the sun throws one on „schnell“ – a house stands on the lawn like a sticker. In reality the ground under and close
// to anything is darker in every light: it sees less of the sky.
// This module works that shade out of what stands there (the parts of gbau/gb_bau.js): how much of the ground is covered close
// above it (near: a tight, dark contact) and how much of the sky a house, a roof or a tall thing takes (wide and soft) – two fields
// of numbers on one grid, softened, and the triangles for them: the tight one lies on the ground, the wide one a hand above it, so
// that the blades of the lawn under it are in the shade too (seen from above and from eye height; a flat picture on the ground would
// leave them bright). gbau/gb_echt.js draws both with the program of the figures' soft shadows (npc/npc.js – no new shader
// program), one small mesh per thing; the same for the buildings and trees of today.
export const GBECHTREIN = (() => {
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  // NAH: how soft the tight shade of what stands on the ground is (m; it runs out over twice that), TIEF: the darkness of one layer
  // at its darkest under a grey sky (gbau/gb_echt.js draws it so; in sunshine less), Z_NAH / Z_WEIT: the two layers' heights over the
  // ground (m), MIN: below this share nothing is drawn, KAUM: a thing whose darkest spot stays below this darkness gets no shade at
  // all (an open fence's laths)
  const NAH = 0.13,
    TIEF = 0.8,
    Z_NAH = 0.045,
    Z_WEIT = 0.14,
    MIN = 0.02,
    KAUM = 0.1;
  // how the blob's fragment shader fades (npc/npc.js BLOBM with v = 0.5): its darkness at the distance r from its middle, as a
  // share of the darkest – 1 in the middle, nothing from r = 1 on
  const fall = r => (r >= 1 ? 0 : r <= 0 ? 1 : (1 - r * r) * (1 - 0.3 * r));
  // … and the r that gives the share k (a table; fall is monotone)
  const RN = 64,
    RT = new Float32Array(RN + 1);
  for (let i = 0; i <= RN; i++) {
    let a = 0,
      b = 1;
    for (let n = 0; n < 24; n++) {
      const m = (a + b) / 2;
      if (fall(m) > i / RN) a = m;
      else b = m;
    }
    RT[i] = (a + b) / 2;
  }
  const rVon = k => {
    const x = clamp(k, 0, 1) * RN,
      i = Math.min(RN - 1, Math.floor(x));
    return RT[i] + (RT[i + 1] - RT[i]) * (x - i);
  };
  // materials that cover nothing: glass, wire, leaves and plants, water and what lies flat as the ground itself
  const AUS = new Set([
    'glas',
    'dach_glas',
    'maschen',
    'stabmatte',
    'rob_netz', // v25-roboter
    'rob_draht',
    'pflanze',
    'heckelaub',
    'eichenlaub', // v25-blick
    'rasen1',
    'rasen2',
    'fl_erde',
    'fl_kies',
    'kiesel1',
    'kiesel2',
    'mulch',
    'stroh',
    'halm',
    'halmgras',
    'glut',
    'lampe',
  ]);
  // a rectangle at least t wide and long (a thin board's shade is as wide as a thick one's)
  function dicker(q, t) {
    if (q[0] !== 0) return q;
    for (const i of [1, 3]) {
      const d = q[i + 1] - q[i];
      if (d < t) {
        q[i] -= (t - d) / 2;
        q[i + 1] += (t - d) / 2;
      }
    }
    return q;
  }
  // ---------------- what covers the ground: rectangles [0, x0, x1, y0, y1, w] and discs [1, cx, cy, r, w] in the thing's frame ----------------
  // nah: what stands on the ground or hangs low over it (w: 1 a solid thing on the ground, less the lower it is or the higher it
  // hangs; nothing from 60 cm up). dach: what takes the sky from the ground round it – a house (its roof's outline), a roof on posts,
  // a tall solid thing. B: a built thing (GBBAU.build) → { nah, dach, weit: the reach of the wide shade (m) } or null (areas are the ground)
  function decke(B) {
    const F = B && B.facts,
      f = B && B.foot;
    if (!F || !f || (F.flaeche && !F.linie)) return null;
    const nah = [],
      dach = [],
      hohe = [],
      // V48: floors of its own (a deck, a slab, the gravel of a boules court): [0, x0, x1, y0, y1, their top]. See flur() below
      boden = [];
    let hoch = 0;
    for (const p of B.parts) {
      if (p && p.t === 'box' && F.kind !== 'haus' && p.a[5] >= 0.03 && p.a[5] <= 0.25) {
        const dx = p.a[1] - p.a[0],
          dy = p.a[3] - p.a[2];
        if (Math.min(dx, dy) >= 0.06 && Math.max(dx, dy) >= 0.5)
          boden.push([0, p.a[0], p.a[1], p.a[2], p.a[3], p.a[5]]);
      }
      if (!p || AUS.has(p.m) || (typeof p.m === 'string' && p.m.startsWith('w_'))) continue;
      let q = null,
        z0 = 0,
        h = 0;
      // natur-linien: a hedge, a fence, a wall along a curve says itself where it stands: discs [x, y, radius, how dark]
      if (p.boden) {
        for (const e of p.boden) {
          nah.push([1, ...e]);
          if (p.hoch) dach.push([1, e[0], e[1], e[2] * 1.25, 0.5]);
        }
        hoch = Math.max(hoch, p.hoch || 0);
        continue;
      }
      if (p.t === 'box') {
        q = [0, p.a[0], p.a[1], p.a[2], p.a[3], 0];
        z0 = p.a[4];
        h = p.a[5] - p.a[4];
      } else if (p.t === 'pipe') {
        if (p.scheibe) continue;
        const r = Math.max(p.r, p.r2 == null ? p.r : p.r2);
        if (p.ax === 'z') {
          q = [1, p.c[0], p.c[1], r, 0];
          z0 = p.c[2] - p.len / 2;
          h = p.len;
        } else {
          const lx = p.ax === 'x' ? p.len / 2 : r,
            ly = p.ax === 'x' ? r : p.len / 2;
          q = [0, p.c[0] - lx, p.c[0] + lx, p.c[1] - ly, p.c[1] + ly, 0];
          z0 = p.c[2] - r;
          h = 2 * r;
        }
      } else if (p.t === 'ball') {
        const sz = p.sz || 1,
          s = p.s ? Math.max(p.s[0] || 1, p.s[1] || 1) : 1;
        q = [1, p.c[0], p.c[1], p.r * s * 0.9, 0];
        z0 = p.c[2] - p.r * sz;
        h = 2 * p.r * sz;
      } else if (p.t === 'stein') {
        // echt-bauen gelaende: a stone by its box
        q = [0, p.a[0], p.a[1], p.a[2], p.a[3], 0];
        z0 = p.a[4];
        h = p.a[5] - p.a[4];
      } else if (p.t === 'stab') {
        const r = Math.max(p.q[0], p.q[1]) / 2;
        q = [
          0,
          Math.min(p.von[0], p.bis[0]) - r,
          Math.max(p.von[0], p.bis[0]) + r,
          Math.min(p.von[1], p.bis[1]) - r,
          Math.max(p.von[1], p.bis[1]) + r,
          0,
        ];
        z0 = Math.min(p.von[2], p.bis[2]) - r;
        h = Math.abs(p.von[2] - p.bis[2]) + 2 * r;
      } else if (p.t === 'prism') {
        let b0 = 1e9,
          b1 = -1e9,
          zl = 1e9,
          zh = -1e9;
        for (const [b, z] of p.poly) {
          b0 = Math.min(b0, b);
          b1 = Math.max(b1, b);
          zl = Math.min(zl, z);
          zh = Math.max(zh, z);
        }
        q = p.ax === 'x' ? [0, p.a0, p.a1, b0, b1, 0] : [0, b0, b1, p.a0, p.a1, 0];
        z0 = zl;
        h = zh - zl;
      } else continue;
      if (z0 + h <= 0.02) continue; // natur-wasser: what lies in the ground (a tank, a well's pipe) shades nothing
      // its thinner side: a lath or a wire counts for less than a post or a wall, but a thin board shades like a thick one –
      // it is drawn at least as wide as the shade is soft (dicker below)
      const dick = q[0] === 0 ? Math.min(q[2] - q[1], q[4] - q[3]) : 2 * q[3],
        lang = q[0] === 0 ? Math.max(q[2] - q[1], q[4] - q[3]) : 2 * q[3],
        duenn = clamp(dick / 0.08, 0.35, 1);
      if (lang < 0.03) continue;
      let w;
      if (z0 <= 0.08) {
        // on the ground: what lies flat (a gravel bed, a paving slab) is the ground
        if (h < 0.05) continue;
        w = Math.min(1, 0.4 + h / 0.4) * duenn;
        if (z0 + h > hoch) hoch = z0 + h;
      } else {
        // hanging low over the ground (a deck's boards, a bench's seat): the higher, the less; nothing from 70 cm up
        if (z0 > 0.7) continue;
        w = 0.9 * (1 - z0 / 0.7);
      }
      q[q.length - 1] = w;
      nah.push(dicker(q, NAH));
      // a tall thing on the ground (a raised bed, a tub, a hedge's body, a screen) takes some sky too
      if (z0 <= 0.08 && h >= 0.45 && lang >= 0.2) {
        const d = q.slice();
        d[d.length - 1] = clamp(0.3 + 0.3 * h, 0.4, 0.75) * duenn;
        hohe.push(d);
      }
    }
    // (a thin tall board shades the ground beside it like a solid of the shade's own width)
    let weit = clamp(0.5 * hoch, 0.22, 0.55);
    for (const d of hohe) dach.push(dicker(d, 2 * weit));
    if (F.kind === 'haus') {
      // a closed house: dark under it (seen through the gap over its foundations), the sky taken as far as its roof reaches
      nah.push([0, -f.hx, f.hx, -f.hy, f.hy + (f.ver || 0), 1]);
      const r = f.roof || [-f.hx, f.hx, -f.hy, f.hy + (f.ver || 0)];
      dach.push([0, r[0], r[1], r[2], r[3], 0.8]);
      weit = clamp(0.3 * (F.wand || 2.2), 0.5, 0.8);
    } else if (F.kind === 'offen') {
      // a roof on posts (a pergola's open battens: little)
      const r = f.roof || [-f.hx, f.hx, -f.hy, f.hy],
        offen = B.o && B.o.dach === 'pergola';
      dach.push([0, r[0], r[1], r[2], r[3], offen ? 0.2 : 0.55]);
      weit = clamp(0.25 * (F.wand || 2.2), 0.45, 0.7);
    }
    // a wild hedge: its shrubs are drawn by the vegetation template (no parts) – a disc under each
    if (f.straeucher)
      for (const s of f.straeucher) {
        const r = Math.max(0.3, (s.w || 1.2) * 0.42);
        nah.push([1, s.x, s.y, r * 0.5, 0.8]);
        dach.push([1, s.x, s.y, r, 0.5]);
      }
    if (!nah.length && !dach.length) return null;
    return { nah, dach, weit, boden };
  }
  // ---------------- the field: cover on a grid, softened ----------------
  // the box of a shape: [x0, x1, y0, y1]
  function kasten(q) {
    if (q[0] === 0) return [q[1], q[2], q[3], q[4]];
    if (q[0] === 1) return [q[1] - q[3], q[1] + q[3], q[2] - q[3], q[2] + q[3]];
    let x0 = 1e9,
      x1 = -1e9,
      y0 = 1e9,
      y1 = -1e9;
    for (const p of q[1]) {
      x0 = Math.min(x0, p[0]);
      x1 = Math.max(x1, p[0]);
      y0 = Math.min(y0, p[1]);
      y1 = Math.max(y1, p[1]);
    }
    return [x0, x1, y0, y1];
  }
  const inPoly = (x, y, P) => {
    let inside = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const a = P[i],
        b = P[j];
      if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
    }
    return inside;
  };
  // the share of the grid cell round (x, y) (side c) that a shape covers: a rectangle [0, x0, x1, y0, y1, w] exactly, a disc
  // [1, cx, cy, r, w] and an outline [2, [[x, y] …], w] at nine points of the cell
  function anteil(q, x, y, c) {
    if (q[0] === 0) {
      const ox = Math.min(q[2], x + c / 2) - Math.max(q[1], x - c / 2),
        oy = Math.min(q[4], y + c / 2) - Math.max(q[3], y - c / 2);
      return ox > 0 && oy > 0 ? (ox * oy) / (c * c) : 0;
    }
    const r2 = q[0] === 1 ? q[3] * q[3] : 0;
    let n = 0;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const px = x + (i * c) / 3,
          py = y + (j * c) / 3;
        if (q[0] === 1 ? (px - q[1]) * (px - q[1]) + (py - q[2]) * (py - q[2]) <= r2 : inPoly(px, py, q[1])) n++;
      }
    return n / 9;
  }
  function male(A, L, G) {
    const { x0, y0, c, nx, ny } = G;
    for (const q of L) {
      const w = q[q.length - 1],
        [bx0, bx1, by0, by1] = kasten(q),
        i0 = Math.max(0, Math.floor((bx0 - x0) / c - 0.5)),
        i1 = Math.min(nx, Math.ceil((bx1 - x0) / c + 0.5)),
        j0 = Math.max(0, Math.floor((by0 - y0) / c - 0.5)),
        j1 = Math.min(ny, Math.ceil((by1 - y0) / c + 0.5));
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const v = w * anteil(q, x0 + i * c, y0 + j * c, c),
            k = j * (nx + 1) + i;
          if (v > A[k]) A[k] = v;
        }
    }
  }
  // V48: how much of each cell a floor of the thing itself covers whose top is not below the layer at the height z, or null. There the ground is not to be seen –
  // and the nets are drawn with an offset towards the eye (npc/npc.js, two pixels' worth), so one a centimetre under a floor came out in front of it from
  // three and a half metres on: a hard line across the gravel that walked along with whoever looked (seen in the film „Genießen“, 26.12.2026)
  function flur(L, G, z) {
    const A = new Float32Array((G.nx + 1) * (G.ny + 1));
    let m2 = 0;
    for (const q of L) {
      if (q[5] < z - 0.005) continue;
      m2 += (q[2] - q[1]) * (q[4] - q[3]);
      const i0 = Math.max(0, Math.floor((q[1] - G.x0) / G.c - 0.5)),
        i1 = Math.min(G.nx, Math.ceil((q[2] - G.x0) / G.c + 0.5)),
        j0 = Math.max(0, Math.floor((q[3] - G.y0) / G.c - 0.5)),
        j1 = Math.min(G.ny, Math.ceil((q[4] - G.y0) / G.c + 0.5));
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) A[j * (G.nx + 1) + i] += anteil(q, G.x0 + i * G.c, G.y0 + j * G.c, G.c);
    }
    return m2 < 1 ? null : A;
  }
  // softened: twice the mean over ±R points along each axis (a tent – the shade runs out over about 2 R c)
  function weich(A, G, R) {
    const { nx, ny } = G,
      W = nx + 1,
      H = ny + 1,
      T = new Float32Array(A.length);
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 0; j < H; j++)
        for (let i = 0; i < W; i++) {
          let s = 0;
          for (let d = -R; d <= R; d++) {
            const ii = i + d;
            if (ii >= 0 && ii < W) s += A[j * W + ii];
          }
          T[j * W + i] = s / (2 * R + 1);
        }
      for (let j = 0; j < H; j++)
        for (let i = 0; i < W; i++) {
          let s = 0;
          for (let d = -R; d <= R; d++) {
            const jj = j + d;
            if (jj >= 0 && jj < H) s += T[jj * W + i];
          }
          A[j * W + i] = s / (2 * R + 1);
        }
    }
    return A;
  }
  // the shade of a cover D ({ nah, dach, weit }): { G: the grid { x0, y0, c, nx, ny }, N: the tight layer and W: the wide layer (each
  // the share of its darkest at every grid point), K: the darkness of both together under a grey sky (0 … 1) }.
  // zellen: about how many cells the grid may have (the cell is 8 to 40 cm)
  function feld(D, zellen = 600) {
    if (!D) return null;
    let x0 = 1e9,
      x1 = -1e9,
      y0 = 1e9,
      y1 = -1e9;
    for (const q of D.nah.concat(D.dach)) {
      const k = kasten(q);
      x0 = Math.min(x0, k[0]);
      x1 = Math.max(x1, k[1]);
      y0 = Math.min(y0, k[2]);
      y1 = Math.max(y1, k[3]);
    }
    const reach = Math.max(2 * NAH, D.dach.length ? 2 * D.weit : 0),
      c0 = clamp(Math.sqrt(((x1 - x0 + 2 * reach) * (y1 - y0 + 2 * reach)) / zellen), 0.08, 0.4),
      rn = Math.max(1, Math.round(NAH / c0)),
      rd = Math.max(1, Math.round(D.weit / c0)),
      m = (2 * Math.max(rn, D.dach.length ? rd : 0) + 1) * c0,
      nx = Math.ceil((x1 - x0 + 2 * m) / c0),
      ny = Math.ceil((y1 - y0 + 2 * m) / c0),
      G = { x0: x0 - m, y0: y0 - m, c: c0, nx, ny },
      N = new Float32Array((nx + 1) * (ny + 1)),
      W = new Float32Array(N.length),
      K = new Float32Array(N.length);
    male(N, D.nah, G);
    weich(N, G, rn);
    if (D.dach.length) {
      male(W, D.dach, G);
      weich(W, G, rd);
    }
    for (let i = 0; i < K.length; i++) K[i] = 1 - (1 - TIEF * clamp(N[i], 0, 1)) * (1 - TIEF * clamp(W[i], 0, 1));
    const B = D.boden && D.boden.length ? D.boden : null;
    return { G, N, W, K, FN: B && flur(B, G, Z_NAH), FW: B && flur(B, G, Z_WEIT) };
  }
  // the triangles of one layer K on the grid G: grid cells with anything to show. z: their height over the thing's foot (m).
  // → { pos: x, up, −y per point (three's frame of a thing's group), uv: (0.5 + r / 2, 0.5) – the blob's own fall-off does the rest,
  //     idx, n: triangles, max: the darkest share } or null
  // unter: cells where this other layer is at its darkest are left out (under a house the layer on the ground hides the ground already)
  // boden: the ground's height at a point of the grid (the garden of today, in site coordinates; a planned thing's own ground is level)
  // zu: V48 how much of each cell a floor of the thing covers – none of the net under it, and its edge there a hand lower
  function lage(G, K, z, unter, boden, zu) {
    if (!G || !K) return null;
    const W = G.nx + 1,
      at = new Int32Array(K.length).fill(-1),
      pos = [],
      uv = [],
      idx = [];
    let max = 0;
    const pt = k => {
      if (at[k] >= 0) return at[k];
      const i = k % W,
        j = (k - i) / W;
      const x = G.x0 + i * G.c,
        y = G.y0 + j * G.c;
      pos.push(x, z - (zu && zu[k] > 0.6 ? 0.1 : 0) + (boden ? boden(x, y) : 0), -y);
      uv.push(0.5 + rVon(K[k]) / 2, 0.5);
      if (K[k] > max) max = K[k];
      return (at[k] = pos.length / 3 - 1);
    };
    for (let j = 0; j < G.ny; j++)
      for (let i = 0; i < G.nx; i++) {
        const a = j * W + i,
          b = a + 1,
          c = a + W,
          d = c + 1;
        if (Math.max(K[a], K[b], K[c], K[d]) < MIN) continue;
        if (unter && Math.min(unter[a], unter[b], unter[c], unter[d]) > 0.985) continue;
        if (zu && Math.min(zu[a], zu[b], zu[c], zu[d]) > 0.8) continue; // (a deck has gaps between its boards)
        const A = pt(a),
          B = pt(b),
          C = pt(c),
          D = pt(d);
        // seen from above (three: y up, the site's north is −z): counter-clockwise
        idx.push(A, B, D, A, D, C);
      }
    if (!idx.length) return null;
    return {
      pos: new Float32Array(pos),
      uv: new Float32Array(uv),
      idx: pos.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx),
      n: idx.length / 3,
      max,
    };
  }
  // both layers of a field as one mesh's triangles (max: the darkness of both together at the darkest spot), or null
  function netzVon(Fd, dz = 0, boden = null) {
    if (!Fd) return null;
    let max = 0;
    for (let i = 0; i < Fd.K.length; i++) if (Fd.K[i] > max) max = Fd.K[i];
    if (max < KAUM) return null;
    const N = eins([
      lage(Fd.G, Fd.N, Z_NAH + dz, null, boden, Fd.FN),
      lage(Fd.G, Fd.W, Z_WEIT + dz, Fd.N, boden, Fd.FW),
    ]);
    if (N) N.max = max;
    return N;
  }
  // a planned thing's shade as triangles (B: GBBAU.build), or null
  const netz = B => netzVon(feld(decke(B)));
  // the darkness under a grey sky at a place of the thing's frame (tests)
  function bei(Fd, x, y) {
    if (!Fd) return 0;
    const { G, K } = Fd,
      i = Math.round((x - G.x0) / G.c),
      j = Math.round((y - G.y0) / G.c);
    return i < 0 || j < 0 || i > G.nx || j > G.ny ? 0 : K[j * (G.nx + 1) + i];
  }
  // ---------------- the garden of today: its buildings and trees ----------------
  // several meshes' triangles as one (their points are in one frame already)
  function eins(L) {
    L = L.filter(Boolean);
    if (!L.length) return null;
    let np = 0,
      ni = 0,
      max = 0;
    for (const N of L) {
      np += N.pos.length / 3;
      ni += N.idx.length;
      max = Math.max(max, N.max);
    }
    const pos = new Float32Array(np * 3),
      uv = new Float32Array(np * 2),
      idx = np > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let p = 0,
      i = 0;
    for (const N of L) {
      pos.set(N.pos, p * 3);
      uv.set(N.uv, p * 2);
      for (let k = 0; k < N.idx.length; k++) idx[i++] = N.idx[k] + p;
      p += N.pos.length / 3;
    }
    return { pos, uv, idx, n: ni / 3, max };
  }
  // a round patch: darkest (the share k) in the middle, running out to its rim – the blob's own fall-off from there. A large one
  // has a ring of points half way out, so that it follows the ground (boden) more closely
  function fleck(cx, cy, R, k, z, seg = 14, boden = null) {
    const h = (x, y) => z + (boden ? boden(x, y) : 0),
      r0 = rVon(k),
      ringe = R >= 3 ? 2 : 1,
      pos = [cx, h(cx, cy), -cy],
      uv = [0.5 + r0 / 2, 0.5],
      idx = [];
    for (let q = 1; q <= ringe; q++) {
      const f = q / ringe,
        rr = r0 + (1 - r0) * f;
      for (let i = 0; i < seg; i++) {
        const a = (i / seg) * Math.PI * 2,
          x = cx + Math.cos(a) * R * f,
          y = cy + Math.sin(a) * R * f;
        pos.push(x, h(x, y), -y);
        uv.push(0.5 + rr / 2, 0.5);
        const i0 = 1 + (q - 1) * seg + i,
          i1 = 1 + (q - 1) * seg + ((i + 1) % seg);
        if (q === 1) idx.push(0, i0, i1);
        else idx.push(i0 - seg, i0, i1, i0 - seg, i1, i1 - seg);
      }
    }
    return {
      pos: new Float32Array(pos),
      uv: new Float32Array(uv),
      idx: new Uint16Array(idx),
      n: idx.length / 3,
      max: k,
    };
  }
  // The garden of today. buildings: [{ foot: [[x, y] …] (an outline in site coordinates, turned as it stands), h, art: 'zu' (closed,
  // the default) | 'offen' (a roof on posts) | 'glas' }], trees: [[x, y, crown radius, height]], laub: how much of their leaves the
  // trees carry (0 … 1; bare branches shade a little), boden(x, y): the ground's height. Under and close to every building the shade
  // of a house (as above), under every crown a soft round patch – the larger and the lower the crown, the darker –, at every trunk's
  // foot a small dark one. All in site coordinates, as one mesh's triangles.
  // The planner's plants (gplan/gplan.js): [{ x, y, r: crown radius, h: height, strauch: a shrub (its crown down to the ground) }] –
  // a soft patch under every crown as under a tree of today, a shrub's foot darker. → one mesh's triangles or null
  function pflanzen(L, boden = null) {
    const out = [];
    for (const q of L || []) {
      const r = q.r > 0 ? q.r : 0;
      if (r < 0.25) continue;
      out.push(
        fleck(q.x, q.y, r * 1.1, clamp(0.28 + 0.07 * r + (q.h < 5 ? 0.06 : 0), 0.28, 0.62), Z_WEIT + 0.012, 12, boden)
      );
      if (q.strauch || r < 1.2) out.push(fleck(q.x, q.y, Math.max(0.25, r * 0.6), 0.55, Z_NAH - 0.004, 10, boden));
      else out.push(fleck(q.x, q.y, clamp(0.2 * r, 0.3, 0.7), 0.7, Z_NAH - 0.004, 10, boden));
    }
    return eins(out);
  }
  function bestand(buildings, trees, laub = 1, boden = null) {
    const L = [],
      lf = 0.35 + 0.65 * clamp(laub, 0, 1);
    for (const b of buildings || []) {
      const f = b.foot;
      if (!f || f.length < 3) continue;
      const h = Number.isFinite(b.h) && b.h > 0 ? b.h : 2.6,
        weit = clamp(0.3 * h, 0.5, 0.9),
        D =
          b.art === 'offen'
            ? { nah: [], dach: [[2, f, 0.55]], weit }
            : b.art === 'glas'
              ? { nah: [[2, f, 0.6]], dach: [[2, f, 0.4]], weit }
              : { nah: [[2, f, 1]], dach: [[2, f, 0.8]], weit };
      L.push(netzVon(feld(D, 420), -0.005, boden));
    }
    for (const t of trees || []) {
      const r = t[2] > 0 ? t[2] : 2,
        h = t[3] > 0 ? t[3] : 6;
      L.push(
        fleck(t[0], t[1], r * 1.1, clamp(0.3 + 0.07 * r + (h < 5 ? 0.06 : 0), 0.3, 0.65) * lf, Z_WEIT + 0.01, 14, boden)
      );
      L.push(fleck(t[0], t[1], clamp(0.2 * r, 0.35, 0.9), 0.75, Z_NAH - 0.005, 10, boden));
    }
    return eins(L);
  }
  return {
    fall,
    rVon,
    decke,
    feld,
    lage,
    netzVon,
    netz,
    bei,
    bestand,
    pflanzen,
    fleck,
    eins,
    anteil,
    AUS,
    NAH,
    TIEF,
    Z_NAH,
    Z_WEIT,
    MIN,
    KAUM,
  };
})();
