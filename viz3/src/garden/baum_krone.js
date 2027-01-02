// ===================== natur-baeume (22.12.2026): what makes a crown a crown (BAUMKRONE) =====================
// Falko, 22.12.2026: „die Bäume sollen auch schön aussehen. Jetzt sehen alle etwas trist und langweilig aus.“ Why they did: every leaf card of a
// crown wore one and the same green, lit by one smooth ball of a normal (and half of the cards – those one sees from behind – by its opposite:
// a sunny side full of dark leaves, a shady side full of bright ones), with the sky's grey sheen on top and no light coming through.
// Here a crown gets its light once, when it is built – nothing of it costs anything in the picture:
//   how open a place in the crown is   the leaf cards are counted into a coarse grid; from every cell of it rays go out in 26 directions and
//       grow weaker in the leaves they meet. What is left of them says how much light comes in there – the hollows between the boughs dark, the
//       tips light –, and the direction the light comes from is the normal of the leaves there: outwards, clump by clump, not one ball
//   its greens   from that light: a deep, bluish green inside and below, sunlit yellow-green at the tips; the clumps differ a little from each
//       other, a few cards are this year's fresh shoots, and within a card the tip is lighter than its foot
//   the bark     darker within the crown, moss at the foot and up the weather side, the trunk's foot spread into roots
// Geometry in, the same geometry with other normals and colours out (attribute color, three's vertexColors). Pure: no page, no clock, no other
// module – garden/trees.js calls it for every kind of the kit (the garden, the village, the towns, the planner's plants draw with them), the
// levels of detail are taken from its result, so nothing jumps between them. The material's part: garden/baum_licht.js.
//   BAUMKRONE.licht(geo, o)        → the light field of a crown of leaf cards: { probe(x, y, z, out) → out[0] openness 0…1, out[1…3] direction }
//   BAUMKRONE.laub(geo, F, o)      normals and colours of its leaf cards; o: a kind's look (see STANDARD)
//   BAUMKRONE.knoten(geo, meta, H, n)  n knot holes in the trunk (after rinde)
//   BAUMKRONE.wurzel(geo, meta, H, f, saat)  the trunk's foot swings out into roots (before rinde; meta: the kit's rings, eztree/tree.js branchMeta)
//   BAUMKRONE.fuss(geo, ng, f)     … and the same, plainly, for the coarser levels (garden/trees.js barkLOD)
//   BAUMKRONE.flach(geos, H, [ab, k])  a stone pine's umbrella: what stands higher than ab · H is pressed to k of its height above that (look.flach, before everything else)
//   BAUMKRONE.knorrig(geo, meta, k)  an old olive's trunk: deep furrows that turn round it (look.knorrig, before rinde; the coarser levels are taken from it)
//   BAUMKRONE.rinde(geo, F, H, o)  colours of its bark: shade in the crown, moss, damp, lichen
import * as THREE from 'three';
export const BAUMKRONE = (() => {
  const STANDARD = {
    dicht: 1.5, // how strongly the leaves hold back the light
    dunkel: 0.55, // the colour's factor in the deepest hollow …
    hell: 1.16, // … and at the tips
    innen: [0.86, 0.97, 1.1], // the green inside (factors on the leaf picture × the kind's tint)
    aussen: [1.15, 1.05, 0.76], // the green of the sunlit tips
    gruppe: 0.1, // how much the clumps differ: yellower and bluer greens
    streu: 0.16, // … and one card from the next
    karte: 0.34, // how far a card's own direction turns its normal …
    wirr: 0.5, // … and how far chance does
    triebe: 0.05, // the share of the outer cards that are fresh shoots
    trieb: [1.3, 1.2, 0.62],
    moos: 0.6, // moss at the trunk's foot (0…1)
    fuss: 0.55, // the root flare: how much wider the trunk is on the ground
    flechte: 0.5, // lichen on the boughs and up the trunk (0…1)
    knoten: 0, // knot holes in the trunk
  };
  // 26 directions: along the axes, the edges and the corners of a cube
  const RI = [];
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) {
        const l = Math.hypot(x, y, z);
        if (l) RI.push([x / l, y / l, z / l, l, x, y, z]);
      }
  const hash = n => {
      const s = Math.sin(n * 12.9898 + 4.1414) * 43758.5453;
      return s - Math.floor(s);
    },
    klemm = (v, a, b) => Math.max(a, Math.min(b, v)),
    weich = (a, b, v) => {
      const t = klemm((v - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    };
  // (a point of the lattice is asked for by everything round it: the last ones are remembered, number for number the same)
  const GP = new Float64Array(2048).fill(NaN),
    GK = new Float64Array(2048),
    GW = new Float64Array(2048),
    gitter = (p, k) => {
      const s = (p + k * 409) & 2047;
      if (GP[s] !== p || GK[s] !== k) {
        GP[s] = p;
        GK[s] = k;
        GW[s] = hash(p + k * 17.7);
      }
      return GW[s];
    };
  // smooth noise in space, −1…1 (one value per lattice point, trilinear)
  function rausch(x, y, z, k) {
    const xi = Math.floor(x),
      yi = Math.floor(y),
      zi = Math.floor(z),
      u = x - xi,
      v = y - yi,
      w = z - zi,
      g = (a, b, c) => gitter((xi + a) * 157 + (yi + b) * 311 + (zi + c) * 74, k),
      s = t => t * t * (3 - 2 * t),
      m = (a, b, t) => a + (b - a) * t,
      U = s(u),
      W = s(w);
    return (
      m(
        m(m(g(0, 0, 0), g(1, 0, 0), U), m(g(0, 0, 1), g(1, 0, 1), U), W),
        m(m(g(0, 1, 0), g(1, 1, 0), U), m(g(0, 1, 1), g(1, 1, 1), U), W),
        s(v)
      ) *
        2 -
      1
    );
  }
  function licht(geo, o = {}) {
    const P = geo.attributes.position.array,
      anz = geo.attributes.position.count,
      n = anz >> 2,
      N = 15;
    let x0 = 1e9,
      y0 = 1e9,
      z0 = 1e9,
      x1 = -1e9,
      y1 = -1e9,
      z1 = -1e9;
    for (let i = 0; i < anz * 3; i += 3) {
      const x = P[i],
        y = P[i + 1],
        z = P[i + 2];
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (z < z0) z0 = z;
      if (z > z1) z1 = z;
    }
    const s = Math.max(x1 - x0, y1 - y0, z1 - z0, 1e-3) / N,
      nx = Math.ceil((x1 - x0) / s) + 3,
      ny = Math.ceil((y1 - y0) / s) + 3,
      nz = Math.ceil((z1 - z0) / s) + 3,
      ox = x0 - s,
      oy = y0 - s,
      oz = z0 - s,
      A = new Float32Array(nx * ny * nz),
      at = (i, j, k) => (k * ny + j) * nx + i;
    // the leaves' area in each cell (a card's picture covers about a third of it), shared between the eight cells round its middle
    for (let c = 0; c < n; c++) {
      const q = c * 12;
      let x = 0,
        y = 0,
        z = 0;
      for (let k = q; k < q + 12; k += 3) {
        x += P[k];
        y += P[k + 1];
        z += P[k + 2];
      }
      const br = Math.hypot(P[q + 6] - P[q + 3], P[q + 7] - P[q + 4], P[q + 8] - P[q + 5]),
        ho = Math.hypot(P[q] - P[q + 3], P[q + 1] - P[q + 4], P[q + 2] - P[q + 5]),
        a = br * ho * 0.3,
        gx = (x / 4 - ox) / s - 0.5,
        gy = (y / 4 - oy) / s - 0.5,
        gz = (z / 4 - oz) / s - 0.5,
        i = klemm(Math.floor(gx), 0, nx - 2),
        j = klemm(Math.floor(gy), 0, ny - 2),
        k = klemm(Math.floor(gz), 0, nz - 2),
        u = klemm(gx - i, 0, 1),
        v = klemm(gy - j, 0, 1),
        w = klemm(gz - k, 0, 1);
      for (let e = 0; e < 8; e++)
        A[at(i + (e & 1), j + ((e >> 1) & 1), k + (e >> 2))] +=
          a * (e & 1 ? u : 1 - u) * (e & 2 ? v : 1 - v) * (e & 4 ? w : 1 - w);
    }
    // what a ray loses per cell: half of the leaves' area stands across it
    const f = ((o.dicht ?? STANDARD.dicht) * 0.5) / (s * s);
    for (let i = 0; i < A.length; i++) A[i] *= f;
    // out from a cell in every direction: how much of the light there comes in, and from where. Worked out when somebody first asks for the cell (−1: not yet) –
    // the grid is a box, a crown is round, and nobody asks for its corners
    const O = new Float32Array(A.length).fill(-1),
      B = new Float32Array(A.length * 3);
    function zelle(q0, i, j, k) {
      let sum = 0,
        ges = 0,
        bx = 0,
        by = 0,
        bz = 0;
      // (v61: read by number – taken apart as a list, each of the 26 left an object behind, 340 MB of them at the start)
      for (let r = 0; r < RI.length; r++) {
        const R = RI[r],
          dx = R[0],
          dy = R[1],
          dz = R[2],
          l = R[3],
          ex = R[4],
          ey = R[5],
          ez = R[6];
        // from cell to cell along the direction, to the edge of the grid
        const schritt = (ez * ny + ey) * nx + ex,
          weit = Math.min(
            ex > 0 ? nx - 1 - i : ex < 0 ? i : 99,
            ey > 0 ? ny - 1 - j : ey < 0 ? j : 99,
            ez > 0 ? nz - 1 - k : ez < 0 ? k : 99
          );
        let t = 0.35 * A[q0] * l;
        for (let e = 1, c = q0 + schritt; e <= weit && t < 6; e++, c += schritt) t += A[c] * l;
        const T = Math.exp(-t),
          // most of it comes from the sky, some from the sides, a little back from the ground
          g = 0.3 + 0.7 * Math.max(0, dy) + 0.25 * (1 - Math.abs(dy));
        sum += T * g;
        ges += g;
        bx += T * dx;
        by += T * dy;
        bz += T * dz;
      }
      O[q0] = sum / ges;
      B[q0 * 3] = bx;
      B[q0 * 3 + 1] = by;
      B[q0 * 3 + 2] = bz;
    }
    function probe(x, y, z, out) {
      const gx = klemm((x - ox) / s - 0.5, 0, nx - 1.001),
        gy = klemm((y - oy) / s - 0.5, 0, ny - 1.001),
        gz = klemm((z - oz) / s - 0.5, 0, nz - 1.001),
        i = Math.floor(gx),
        j = Math.floor(gy),
        k = Math.floor(gz),
        u = gx - i,
        v = gy - j,
        w = gz - k;
      let a = 0,
        bx = 0,
        by = 0,
        bz = 0;
      for (let e = 0; e < 8; e++) {
        const g = (e & 1 ? u : 1 - u) * (e & 2 ? v : 1 - v) * (e & 4 ? w : 1 - w),
          ci = i + (e & 1),
          cj = j + ((e >> 1) & 1),
          ck = k + (e >> 2),
          q = at(ci, cj, ck);
        if (O[q] < 0) zelle(q, ci, cj, ck);
        a += g * O[q];
        bx += g * B[q * 3];
        by += g * B[q * 3 + 1];
        bz += g * B[q * 3 + 2];
      }
      out[0] = a;
      out[1] = bx;
      out[2] = by;
      out[3] = bz;
      return out;
    }
    return { probe, box: [x0, y0, z0, x1, y1, z1], s };
  }
  // the leaf cards of a crown (four vertices a card: two at its tip, two at its foot – uv.y 1 and 0)
  function laub(geo, F, o = {}) {
    const E = Object.assign({}, STANDARD, o),
      P = geo.attributes.position.array,
      UV = geo.attributes.uv.array,
      n = geo.attributes.position.count,
      { karte, wirr } = E,
      [x0, y0, z0, x1, y1, z1] = F.box,
      cx = (x0 + x1) / 2,
      cy = y0 + (y1 - y0) * 0.42,
      cz = (z0 + z1) / 2,
      R = Math.max(x1 - x0, z1 - z0) / 2 || 1,
      Hh = (y1 - y0) / 2 || 1,
      nor = new Float32Array(n * 3),
      col = new Float32Array(n * 3),
      off = new Float32Array(n),
      q = [0, 0, 0, 0];
    let kx = 0,
      ky = 0,
      kz = 0; // the card's own direction: how it stands, and a chance of its own – no two twigs take the light alike
    for (let i = 0; i < n; i++) {
      const p = i * 3,
        x = P[p],
        y = P[p + 1],
        z = P[p + 2];
      F.probe(x, y, z, q);
      off[i] = q[0];
      if (i % 4 === 0) {
        const ux = P[p + 6] - P[p + 3],
          uy = P[p + 7] - P[p + 4],
          uz = P[p + 8] - P[p + 5],
          vx = x - P[p + 3],
          vy = y - P[p + 4],
          vz = z - P[p + 5];
        kx = uy * vz - uz * vy;
        ky = uz * vx - ux * vz;
        kz = ux * vy - uy * vx;
        const l = Math.hypot(kx, ky, kz) || 1,
          s = (kx * q[1] + ky * q[2] + kz * q[3] < 0 ? -karte : karte) / l;
        kx = kx * s + (hash(i + 0.1) - 0.5) * wirr;
        ky = ky * s + (hash(i + 0.2) - 0.5) * wirr;
        kz = kz * s + (hash(i + 0.3) - 0.5) * wirr;
      }
      // the direction the light comes from, a third the whole crown's own round shape, a little upwards
      let bl = Math.hypot(q[1], q[2], q[3]) || 1,
        ax = (x - cx) / R,
        ay = (y - cy) / Hh,
        az = (z - cz) / R;
      const al = Math.hypot(ax, ay, az) || 1;
      let nx = (q[1] / bl) * 0.68 + (ax / al) * 0.42 + kx,
        ny = (q[2] / bl) * 0.68 + (ay / al) * 0.42 + 0.16 + ky,
        nz = (q[3] / bl) * 0.68 + (az / al) * 0.42 + kz;
      bl = Math.hypot(nx, ny, nz) || 1;
      nor[i * 3] = nx / bl;
      nor[i * 3 + 1] = ny / bl;
      nor[i * 3 + 2] = nz / bl;
    }
    // the darkest and the lightest twentieth are this crown's 0 and 1
    const S = Float32Array.from(off).sort(),
      lo = S[Math.floor(n * 0.05)],
      hi = Math.max(lo + 1e-3, S[Math.floor(n * 0.95)]),
      ng = 3.2 / R; // the clumps: about three to a crown's half width
    for (let c = 0; c * 4 < n; c++) {
      const h1 = hash(c >> 1), // (the two cards of a cross are one twig)
        h2 = hash((c >> 1) + 0.37),
        i0 = c * 4,
        gr = rausch(P[i0 * 3] * ng, P[i0 * 3 + 1] * ng, P[i0 * 3 + 2] * ng, 3) * E.gruppe,
        v = 1 + (h1 * 2 - 1) * E.streu;
      let mitte = 0;
      for (let k = 0; k < 4; k++) mitte += off[i0 + k];
      const frisch = h2 < E.triebe && (mitte / 4 - lo) / (hi - lo) > 0.55;
      for (let k = 0; k < 4; k++) {
        const i = i0 + k,
          a = klemm((off[i] - lo) / (hi - lo), 0, 1),
          spitze = UV[i * 2 + 1],
          sonne = a * weich(-0.35, 0.75, nor[i * 3 + 1]),
          L = (E.dunkel + (E.hell - E.dunkel) * Math.pow(a, 0.85)) * v * (0.8 + 0.32 * spitze);
        for (let j = 0; j < 3; j++) {
          let w = E.innen[j] + (E.aussen[j] - E.innen[j]) * sonne;
          w *= 1 + gr * (j === 0 ? 1 : j === 1 ? 0.35 : -1.1);
          if (frisch) w *= 1 + (E.trieb[j] - 1) * (0.35 + 0.65 * spitze);
          col[i * 3 + j] = L * w;
        }
      }
    }
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return geo;
  }
  // the bark: H the tree's height in its own measure
  function rinde(geo, F, H, o = {}) {
    const E = Object.assign({}, STANDARD, o),
      P = geo.attributes.position,
      n = P.count,
      col = new Float32Array(n * 3).fill(1),
      q = [0, 0, 0, 0];
    for (let i = 0; i < n; i++) {
      const x = P.getX(i),
        y = P.getY(i),
        z = P.getZ(i),
        h = y / H;
      F.probe(x, y, z, q);
      // shade within the crown
      const im = y > F.box[1] ? 0.7 + 0.3 * klemm(q[0] * 1.7, 0, 1) : 1,
        // moss: all round at the foot, further up on one side (each tree is turned its own way), patchy
        fl = 0.5 + 0.5 * rausch((x * 26) / H, (y * 26) / H, (z * 26) / H, 9),
        seite = 0.5 + 0.5 * (x / (Math.hypot(x, z) || 1)),
        m =
          E.moos * klemm(weich(0.1, 0.005, h) * 1.1 + weich(0.32, 0.02, h) * seite * 0.8, 0, 1) * weich(0.18, 0.62, fl),
        // damp and dark where it leaves the ground
        nass = 0.62 + 0.38 * weich(-0.004, 0.03, h),
        k = im * nass,
        // lichen: grey-green crusts in patches, most on the boughs where light comes in, a yellow one here and there
        lf = rausch((x * 44) / H, (y * 44) / H, (z * 44) / H, 4),
        li = E.flechte * weich(0.12, 0.62, lf) * weich(0.05, 0.3, h) * (1 - m),
        ge = E.flechte * weich(0.5, 0.8, rausch((x * 90) / H, (y * 90) / H, (z * 90) / H, 6)) * weich(0.1, 0.4, h);
      col[i * 3] = k * (1 - 0.5 * m) * (1 + 0.5 * li + 0.9 * ge);
      col[i * 3 + 1] = k * (1 + 0.02 * m) * (1 + 0.66 * li + 0.5 * ge);
      col[i * 3 + 2] = k * (1 - 0.72 * m) * (1 + 0.42 * li - 0.3 * ge);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    P.needsUpdate = true;
    return geo;
  }
  // rows of corner numbers end to end, as narrow as they may be (three's own rule: from 65535 on they take four bytes)
  function nummern(...L) {
    let n = 0,
      weit = false;
    for (const l of L) {
      n += l.length;
      for (let i = 0; i < l.length && !weit; i++) weit = l[i] >= 65535;
    }
    const A = new (weit ? Uint32Array : Uint16Array)(n);
    n = 0;
    for (const l of L) (A.set(l, n), (n += l.length));
    return new THREE.BufferAttribute(A, 1);
  }
  // vertices of a new part put onto the bark's geometry (A: { position, normal, uv, color? }, idx: with the numbers as they will be)
  function dazu(geo, A, idx) {
    for (const [name, L] of Object.entries(A)) {
      const alt = geo.attributes[name];
      if (!alt) continue;
      const F = new Float32Array(alt.array.length + L.length);
      F.set(alt.array);
      F.set(L, alt.array.length);
      geo.setAttribute(name, new THREE.BufferAttribute(F, alt.itemSize));
    }
    geo.setIndex(nummern(geo.index.array, idx));
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    return geo;
  }
  // the trunk's ring i: its middle and its radius
  const stammring = (P, [off, , seg], i) => {
    const c = [0, 0, 0];
    for (let k = 0; k < seg; k++) {
      const v = off + i * (seg + 1) + k;
      c[0] += P.getX(v) / seg;
      c[1] += P.getY(v) / seg;
      c[2] += P.getZ(v) / seg;
    }
    const v = off + i * (seg + 1);
    return [...c, Math.hypot(P.getX(v) - c[0], P.getZ(v) - c[2])];
  };
  // the trunk's foot: a skirt round it that swings out into four to six roots, each its own breadth and length, and goes into the ground
  // (before rinde, which gives it its moss). f: how much wider the trunk gets; the coarser levels: fuss
  function wurzel(geo, meta, H, f, saat = 1) {
    const st = (meta || []).find(m => m[3] === 0);
    if (!st || !(f > 0)) return geo;
    const P = geo.attributes.position,
      p = stammring(P, st, 0),
      q = stammring(P, st, 1),
      hoch = Math.min(0.085 * H, 0.9 * (q[1] - p[1])),
      N = 24,
      T = [-0.16, 0, 0.09, 0.22, 0.42, 0.68, 1],
      n = 4 + Math.floor(3 * hash(saat)),
      W = Array.from({ length: n }, (_, i) => [
        ((i + 0.55 * (hash(saat + i * 3.1) - 0.5)) / n) * 6.2832 + hash(saat + 9) * 6.28,
        0.45 + 0.75 * hash(saat + i * 5.7), // how far out
        1.9 + 1.5 * hash(saat + i * 7.9), // how narrow
      ]),
      weit = a => {
        let v = 0.2;
        for (const [m, l, e] of W) v += l * Math.pow(Math.max(0, Math.cos((a - m) / 2)), 2 * e * e);
        return Math.min(1.5, v);
      },
      R = (a, t) => {
        const u = klemm((t * hoch) / (q[1] - p[1] || 1), 0, 1),
          r = p[3] + (q[3] - p[3]) * u;
        return r * (1.012 + f * 1.25 * weit(a) * Math.pow(1 - klemm(t, 0, 1), 2.4));
      },
      A = { position: [], normal: [], uv: [] },
      idx = [],
      basis = P.count;
    T.forEach(t => {
      const u = klemm((t * hoch) / (q[1] - p[1] || 1), 0, 1);
      for (let k = 0; k <= N; k++) {
        const a = (k / N) * 6.2832,
          r = R(a, t),
          e = 0.02,
          ra = (R(a + e, t) - R(a - e, t)) / (2 * e), // how it changes round the trunk …
          rt =
            (R(a, Math.min(1, t + e)) - R(a, Math.max(0, t - e))) / ((Math.min(1, t + e) - Math.max(0, t - e)) * hoch); // … and upwards
        A.position.push(
          p[0] + (q[0] - p[0]) * u + Math.cos(a) * r,
          p[1] + t * hoch,
          p[2] + (q[2] - p[2]) * u + Math.sin(a) * r
        );
        const nx = Math.cos(a) + (Math.sin(a) * ra) / r,
          nz = Math.sin(a) - (Math.cos(a) * ra) / r,
          l = Math.hypot(nx, rt, nz) || 1;
        A.normal.push(nx / l, -rt / l, nz / l);
        A.uv.push(k / N, (t * hoch) / (q[1] - p[1] || 1));
      }
    });
    for (let j = 0; j < T.length - 1; j++)
      for (let k = 0; k < N; k++) {
        const a = basis + j * (N + 1) + k,
          b = a + N + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    return dazu(geo, A, idx);
  }
  function flach(geos, H, [ab, k]) {
    const y0 = ab * H;
    for (const g of geos) {
      const P = g.attributes.position;
      for (let i = 0; i < P.count; i++) {
        const y = P.getY(i) - y0;
        if (y > 0) P.setY(i, y0 + y * (k + (1 - k) * Math.exp((-6 * y) / H)));
      }
      g.computeBoundingBox();
    }
  }
  // an old olive is no pole: lobes run up its trunk and wind round it, half parted from each other, and its foot is twice as wide and goes into the ground. The thick boughs are a little so.
  // Every ring keeps its middle, only its corners move in and out. k: how deep the furrows are, a share of the radius
  function knorrig(geo, meta, k) {
    const P = geo.attributes.position,
      N = geo.attributes.normal;
    for (const [off, sec, seg, lv] of meta || []) {
      if (lv > 1 || seg < 6) continue;
      const tief = lv ? k * 0.5 : k,
        at = (i, j) => off + i * (seg + 1) + j;
      for (let i = 0; i <= sec; i++) {
        const u = i / sec,
          c = [0, 0, 0],
          w = 2.1 * u + off * 0.37,
          fuss = lv ? 0 : 0.55 * Math.pow(1 - u, 6);
        for (let j = 0; j < seg; j++) {
          c[0] += P.getX(at(i, j)) / seg;
          c[1] += P.getY(at(i, j)) / seg;
          c[2] += P.getZ(at(i, j)) / seg;
        }
        for (let j = 0; j <= seg; j++) {
          const a = ((j % seg) / seg) * 6.2832,
            welle =
              0.5 * Math.cos(3 * (a + w)) +
              0.34 * Math.cos(2 * a - 1.4 * w + 1) +
              0.24 * Math.cos(5 * (a + 0.7 * w) + 2),
            f = 1 + tief * welle * (1 - 0.35 * u) + fuss * (1 + 0.8 * welle),
            v = at(i, j);
          P.setXYZ(
            v,
            c[0] + (P.getX(v) - c[0]) * f,
            c[1] + (P.getY(v) - c[1]) * f - (i || lv ? 0 : 0.6),
            c[2] + (P.getZ(v) - c[2]) * f
          );
        }
      }
      // which way the bark looks now: across the way round and the way up
      for (let i = 0; i <= sec; i++)
        for (let j = 0; j <= seg; j++) {
          const A = at(i, (j + 1) % seg),
            B = at(i, (j + seg - 1) % seg),
            C = at(Math.min(sec, i + 1), j),
            D = at(Math.max(0, i - 1), j),
            ax = P.getX(A) - P.getX(B),
            ay = P.getY(A) - P.getY(B),
            az = P.getZ(A) - P.getZ(B),
            bx = P.getX(C) - P.getX(D),
            by = P.getY(C) - P.getY(D),
            bz = P.getZ(C) - P.getZ(D),
            x = by * az - bz * ay,
            y = bz * ax - bx * az,
            z = bx * ay - by * ax,
            l = Math.hypot(x, y, z) || 1;
          N.setXYZ(at(i, j), x / l, y / l, z / l);
        }
    }
    return geo;
  }
  // the coarser levels (their first ring is the trunk's foot: ng sides): simply wider on the ground
  function fuss(geo, ng, f) {
    const P = geo.attributes.position;
    let x = 0,
      z = 0;
    for (let k = 0; k < ng; k++) ((x += P.getX(k) / ng), (z += P.getZ(k) / ng));
    for (let k = 0; k <= ng; k++) {
      const v = 1 + f * 0.5 * (1 + 0.5 * Math.cos((3 * 6.2832 * (k % ng)) / ng));
      P.setX(k, x + (P.getX(k) - x) * v);
      P.setZ(k, z + (P.getZ(k) - z) * v);
    }
    return geo;
  }
  // knot holes: where a bough once broke off, the bark has grown a lip round a dark hollow – n of them on the trunk, taller than wide. Added to
  // the bark's near level only (the levels are built from the kit's rings, meta – which these are not part of)
  function knoten(geo, meta, H, n) {
    const st = (meta || []).find(m => m[3] === 0);
    if (!st || !(n > 0)) return geo;
    const [, sec, seg] = st,
      P = geo.attributes.position,
      A = { position: [], normal: [], uv: [], color: [] },
      idx = [],
      basis = P.count,
      ring = i => stammring(P, st, i),
      // radius (share of its size), how far out of the bark, how the surface leans outwards, how bright (the hollow is a dark place in front of the trunk)
      PROFIL = [
        [0, 0.03, 0, 0.05],
        [0.46, 0.035, -0.5, 0.07],
        [0.64, 0.17, -0.8, 0.5],
        [0.84, 0.22, 0.35, 1.12],
        [1.25, -0.06, 0.9, 1],
      ],
      N = 10;
    for (let e = 0; e < n; e++) {
      const s0 = H * 0.7 + e * 17.3 + sec,
        y = H * (0.07 + 0.2 * hash(s0)),
        a = (e / n + 0.3 * hash(s0 + 1)) * 6.2832;
      let i = 0;
      while (i < sec - 1 && ring(i + 1)[1] < y) i++;
      const p = ring(i),
        q = ring(i + 1),
        t = klemm((y - p[1]) / (q[1] - p[1] || 1), 0, 1),
        c = [0, 1, 2].map(k => p[k] + (q[k] - p[k]) * t),
        // (the trunk is a prism of `seg` sides: its flat sides lie a little inside its corners)
        R = (p[3] + (q[3] - p[3]) * t) * (0.5 + 0.5 * Math.cos(Math.PI / seg)),
        g = R * (0.3 + 0.16 * hash(s0 + 2)),
        d = [Math.cos(a), 0, Math.sin(a)],
        u = [-d[2], 0, d[0]],
        b0 = basis + A.position.length / 3;
      PROFIL.forEach(([rr, aus, lehnt, hell], j) => {
        for (let k = 0; k < (j ? N : 1); k++) {
          const w = (k / N) * 6.2832,
            wu = Math.cos(w) * (0.9 + 0.2 * hash(s0 + k)),
            wv = Math.sin(w) * 1.35,
            du = wu * rr * g,
            dv = wv * rr * g,
            tief = Math.sqrt(Math.max(0, R * R - du * du)) + aus * g;
          A.position.push(c[0] + d[0] * tief + u[0] * du, c[1] + dv, c[2] + d[2] * tief + u[2] * du);
          const nx = d[0] + u[0] * wu * lehnt,
            ny = wv * lehnt,
            nz = d[2] + u[2] * wu * lehnt,
            l = Math.hypot(nx, ny, nz) || 1;
          A.normal.push(nx / l, ny / l, nz / l);
          A.uv.push(a / 6.2832 + du / (6.2832 * R), (dv / g) * 0.12 + 0.5);
          A.color.push(hell, hell * 0.97, hell * 0.9);
        }
      });
      const at = (j, k) => b0 + (j ? 1 + (j - 1) * N + (k % N) : 0);
      for (let k = 0; k < N; k++) {
        idx.push(at(0, 0), at(1, k + 1), at(1, k));
        for (let j = 1; j < PROFIL.length - 1; j++)
          idx.push(at(j, k), at(j, k + 1), at(j + 1, k), at(j, k + 1), at(j + 1, k + 1), at(j + 1, k));
      }
    }
    return dazu(geo, A, idx);
  }
  return { STANDARD, licht, laub, rinde, wurzel, flach, knorrig, fuss, knoten, rausch, hash };
})();
