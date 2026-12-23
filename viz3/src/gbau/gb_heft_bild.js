// ===================== echt-bauen heft: the drawings of the building booklet (GBHEFTBILD, pure) =====================
// Falko builds in a garden without power and net: the booklet's pictures must say at a glance what is new, on paper, in black and white.
// So they are drawn like a good assembly manual: flat fills, thin dark edges, what is new in a strong colour with a bold outline, numbers
// that point at the very piece. Drawn in plain JavaScript, not with the app's renderer – on purpose:
//   - no second WebGL context, no shader program, nothing of the app's state touched (a weak graphics card has nothing to do);
//   - edges come out as vector lines: sharp at every printer's resolution, and small;
//   - a z-buffer in plain arrays knows which piece is seen at every pixel, so a number never points at something hidden, the view is chosen
//     by what one really sees of the new pieces, and whatever hides them is drawn as an outline only;
//   - the same picture in the browser, in Node (unit tests) and in the sample PDF.
//   GBHEFTBILD.zeichne(S, o)    S: [{ p: [parts of GBBAU], art, id, gruppe }], o: { w, h, az, el, mitte, mass } → picture (fills, lines, who is seen)
//   GBHEFTBILD.blick(S, o)      the best view for what is new → { az, el, geist: Set of groups drawn as outlines }
//   GBHEFTBILD.rahmen(S, …)     the part of the picture plane that holds these things
//   GBHEFTBILD.marken(B, M)     numbers with leader lines, placed so that nothing overlaps
//   GBHEFTBILD.svg(B, o)        the picture as an SVG (o.png(w, h, rgba) → data URL)
// Frame of the parts as in gbau/gb_bau.js: x along the front, +y to the front, z up, metres. Parallel projection: what is parallel stays so.
import { VSWFORM } from '../vs/vs_wasser_form.js'; // natur-wasser
export const GBHEFTBILD = (() => {
  const PXMM = 8, // picture pixels for a millimetre on paper
    FLACH = Math.cos((32 * Math.PI) / 180); // edges between faces flatter than this show only as an outline
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    norm = a => {
      const l = Math.hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    };
  // ---------------------------------------------------------------- a part as a body: corners, faces, edges ----------------------------------------------------------------
  const KOERPER = new WeakMap();
  // V: corners; F: [{ v: corner numbers in order, n: outward normal, tri }]; o.blatt: a sheet, seen from both sides
  function fertig(V, F, o = {}) {
    const M = new Map(),
      E = [];
    F.forEach((f, i) =>
      f.v.forEach((a, j) => {
        const b = f.v[(j + 1) % f.v.length],
          k = a < b ? a * 65536 + b : b * 65536 + a,
          e = M.get(k);
        if (e) e[3] = i;
        else {
          const q = [a, b, i, -1, 1];
          M.set(k, q);
          E.push(q);
        }
      })
    );
    for (const e of E) if (e[3] >= 0 && dot(F[e[2]].n, F[e[3]].n) > FLACH) e[4] = 0;
    for (const f of F) if (!f.tri) f.tri = f.v.slice(2).map((_, i) => [f.v[0], f.v[i + 1], f.v[i + 2]]);
    // corners and normals once more in a row, for the projection
    const X = new Float64Array(V.length * 3),
      M3 = new Float64Array(F.length * 3);
    V.forEach((v, i) => X.set(v, 3 * i));
    F.forEach((f, i) => M3.set(f.n, 3 * i));
    return { V, F, E, X, N: M3, blatt: !!o.blatt };
  }
  const QUADER = [
    [0, 2, 6, 4],
    [1, 3, 7, 5],
    [0, 1, 5, 4],
    [2, 3, 7, 6],
    [0, 1, 3, 2],
    [4, 5, 7, 6],
  ];
  // a box from its middle and three half axes
  function quader(c, a, b, h) {
    const V = [];
    for (let i = 0; i < 8; i++) {
      const s = i & 1 ? 1 : -1,
        t = i & 2 ? 1 : -1,
        u = i & 4 ? 1 : -1;
      V.push([0, 1, 2].map(k => c[k] + s * a[k] + t * b[k] + u * h[k]));
    }
    const N = [a, b, h].map(norm).flatMap(n => [n.map(v => -v), n]);
    return fertig(
      V,
      QUADER.map((v, i) => ({ v, n: N[i] }))
    );
  }
  // a polygon cut into triangles (ears), also where it is not convex: [[i, j, k] …]
  function ohren(P) {
    const n = P.length;
    if (n < 4) return n === 3 ? [[0, 1, 2]] : [];
    let A = 0;
    for (let i = 0; i < n; i++) {
      const [a, b] = P[i],
        [c, d] = P[(i + 1) % n];
      A += a * d - c * b;
    }
    const s = A < 0 ? -1 : 1,
      flaeche = (a, b, c) => s * ((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])),
      I = P.map((_, i) => i),
      T = [];
    let wach = 0;
    while (I.length > 3 && wach++ < 400) {
      let ok = false;
      for (let i = 0; i < I.length; i++) {
        const a = I[(i + I.length - 1) % I.length],
          b = I[i],
          c = I[(i + 1) % I.length];
        if (flaeche(P[a], P[b], P[c]) <= 1e-12) continue;
        if (
          I.some(
            q =>
              q !== a &&
              q !== b &&
              q !== c &&
              flaeche(P[a], P[b], P[q]) > 1e-12 &&
              flaeche(P[b], P[c], P[q]) > 1e-12 &&
              flaeche(P[c], P[a], P[q]) > 1e-12
          )
        )
          continue;
        T.push([a, b, c]);
        I.splice(i, 1);
        ok = true;
        break;
      }
      if (!ok) I.splice(0, 1); // corners on one line: drop one and go on
    }
    if (I.length === 3) T.push(I.slice());
    return T;
  }
  function prisma(p) {
    const P = p.poly.filter((q, i) => {
        const r = p.poly[(i + 1) % p.poly.length];
        return Math.hypot(q[0] - r[0], q[1] - r[1]) > 1e-5;
      }),
      n = P.length;
    if (n < 3) return null;
    let A = 0;
    P.forEach(([a, b], i) => {
      const [c, d] = P[(i + 1) % n];
      A += a * d - c * b;
    });
    const s = A < 0 ? -1 : 1,
      x = p.ax === 'x',
      ort = (q, t) => (x ? [t, q[0], q[1]] : [q[0], t, q[1]]),
      V = [...P.map(q => ort(q, p.a0)), ...P.map(q => ort(q, p.a1))],
      tri = ohren(P),
      F = [
        { v: P.map((_, i) => i), n: x ? [-1, 0, 0] : [0, -1, 0], tri },
        { v: P.map((_, i) => i + n), n: x ? [1, 0, 0] : [0, 1, 0], tri: tri.map(t => t.map(i => i + n)) },
      ];
    P.forEach((q, i) => {
      const j = (i + 1) % n,
        r = P[j],
        l = Math.hypot(r[0] - q[0], r[1] - q[1]),
        nb = (s * (r[1] - q[1])) / l,
        nz = (-s * (r[0] - q[0])) / l;
      F.push({ v: [i, j, j + n, i + n], n: x ? [0, nb, nz] : [nb, 0, nz] });
    });
    return fertig(V, F);
  }
  // a pipe, a pole, a barrel: as three's CylinderGeometry with the turns of gbau/gb_3d.js geoOf
  function rohr(p) {
    const r1 = p.r,
      r0 = p.r2 == null ? p.r : p.r2,
      seg = p.half ? 8 : r1 > 0.15 ? 28 : r1 > 0.04 ? 16 : 8,
      weit = p.half ? Math.PI : Math.PI * 2,
      hohl = !p.half && !p.cap && r1 >= 0.15,
      um = p.ax === 'x' ? (a, b, h) => [h, -b, -a] : p.ax === 'y' ? (a, b, h) => [b, h, -a] : (a, b, h) => [a, -b, h],
      V = [],
      F = [],
      zahl = p.half ? seg + 1 : seg;
    for (const [r, h] of [
      [r0, -p.len / 2],
      [r1, p.len / 2],
    ])
      for (let i = 0; i < zahl; i++) {
        const t = (p.rot || 0) + (weit * i) / seg,
          q = um(r * Math.sin(t), r * Math.cos(t), h);
        V.push([p.c[0] + q[0], p.c[1] + q[1], p.c[2] + q[2]]);
      }
    const achse = norm(um(0, 0, 1));
    for (let i = 0; i < seg; i++) {
      const j = p.half ? i + 1 : (i + 1) % seg,
        t = (p.rot || 0) + (weit * (i + 0.5)) / seg,
        q = norm(um(Math.sin(t), Math.cos(t), (r0 - r1) / Math.max(p.len, 1e-4)));
      F.push({ v: [i, j, j + zahl, i + zahl], n: q, rund: 1 });
    }
    if (!p.half && !hohl) {
      F.push({ v: Array.from({ length: seg }, (_, i) => i), n: achse.map(v => -v) });
      F.push({ v: Array.from({ length: seg }, (_, i) => i + seg), n: achse });
    }
    const K = fertig(V, F, { blatt: p.half || hohl });
    // the facets of a round thing are no edges, however few there are
    for (const e of K.E) if (e[3] >= 0 && F[e[2]].rund && F[e[3]].rund) e[4] = 0;
    return K;
  }
  let IKO = null;
  function kugel(p) {
    if (!IKO) {
      // an icosahedron, every face cut into four, twice
      const t = (1 + Math.sqrt(5)) / 2,
        V = [
          [-1, t, 0],
          [1, t, 0],
          [-1, -t, 0],
          [1, -t, 0],
          [0, -1, t],
          [0, 1, t],
          [0, -1, -t],
          [0, 1, -t],
          [t, 0, -1],
          [t, 0, 1],
          [-t, 0, -1],
          [-t, 0, 1],
        ].map(norm);
      let T = [
        [0, 11, 5],
        [0, 5, 1],
        [0, 1, 7],
        [0, 7, 10],
        [0, 10, 11],
        [1, 5, 9],
        [5, 11, 4],
        [11, 10, 2],
        [10, 7, 6],
        [7, 1, 8],
        [3, 9, 4],
        [3, 4, 2],
        [3, 2, 6],
        [3, 6, 8],
        [3, 8, 9],
        [4, 9, 5],
        [2, 4, 11],
        [6, 2, 10],
        [8, 6, 7],
        [9, 8, 1],
      ];
      IKO = [{ V: V.slice(), T }];
      for (let k = 0; k < 2; k++) {
        const M = new Map(),
          mitte = (a, b) => {
            const q = a < b ? a * 65536 + b : b * 65536 + a;
            if (!M.has(q)) {
              V.push(norm([0, 1, 2].map(i => V[a][i] + V[b][i])));
              M.set(q, V.length - 1);
            }
            return M.get(q);
          };
        T = T.flatMap(([a, b, c]) => {
          const x = mitte(a, b),
            y = mitte(b, c),
            z = mitte(c, a);
          return [
            [a, x, z],
            [b, y, x],
            [c, z, y],
            [x, y, z],
          ];
        });
        IKO.push({ V: V.slice(), T });
      }
    }
    const I = IKO[p.r > 0.12 ? 2 : p.r > 0.04 ? 1 : 0],
      m = [p.r * ((p.s && p.s[0]) || 1), p.r * ((p.s && p.s[1]) || 1), p.r * (p.sz || 1)],
      c = Math.cos(p.rot || 0),
      s = Math.sin(p.rot || 0),
      V = I.V.map(q => {
        const x = q[0] * m[0],
          y = q[1] * m[1];
        return [p.c[0] + x * c - y * s, p.c[1] + x * s + y * c, p.c[2] + q[2] * m[2]];
      }),
      F = I.T.map(v => {
        const n = [0, 1, 2].map(i => (I.V[v[0]][i] + I.V[v[1]][i] + I.V[v[2]][i]) / m[i]);
        return { v, n: norm([n[0] * c - n[1] * s, n[0] * s + n[1] * c, n[2]]) };
      }),
      K = fertig(V, F);
    for (const e of K.E) e[4] = 0;
    return K;
  }
  // natur-haeuser: a shape that brings its triangles along (gbau/gb_haus_kit.js) – its corners welded, its edges found as of any other body
  function ausNetz(p) {
    const { pos, n } = p.netz || { pos: p.mw.pos, n: p.mw.pos.length / 9 }, // v25-maschinen: a machine's piece too (werk/mod_form.js), z up already
      M = new Map(),
      V = [],
      F = [],
      ecke = i => {
        const q = p.netz ? [pos[i], -pos[i + 2], pos[i + 1]] : [pos[i], pos[i + 1], pos[i + 2]],
          k = q.map(v => Math.round(v * 2000)).join();
        if (!M.has(k)) {
          M.set(k, V.length);
          V.push(q);
        }
        return M.get(k);
      };
    for (let t = 0; t < n; t++) {
      const v = [0, 3, 6].map(j => ecke(t * 9 + j));
      if (v[0] === v[1] || v[1] === v[2] || v[0] === v[2]) continue;
      F.push({ v, n: norm(kreuz(sub(V[v[1]], V[v[0]]), sub(V[v[2]], V[v[0]]))) });
    }
    return F.length ? fertig(V, F, { blatt: !!p.duenn }) : null;
  }
  // natur-hirnholz: a piece of a trunk (gb_bau.js K.netz) – its triangles, corners at the same place joined
  function netz(p) {
    const V = [],
      M = new Map(),
      I = [];
    for (let i = 0; i < p.pos.length; i += 3) {
      const q = [p.pos[i], p.pos[i + 1], p.pos[i + 2]],
        k = q.map(v => Math.round(v * 2000)).join();
      if (!M.has(k)) {
        M.set(k, V.length);
        V.push(q);
      }
      I.push(M.get(k));
    }
    const F = [];
    for (let i = 0; i < p.tri.length; i += 3) {
      const v = [I[p.tri[i]], I[p.tri[i + 1]], I[p.tri[i + 2]]];
      if (v[0] === v[1] || v[1] === v[2] || v[2] === v[0]) continue;
      F.push({ v, n: norm(kreuz(sub(V[v[1]], V[v[0]]), sub(V[v[2]], V[v[0]]))) });
    }
    return F.length ? fertig(V, F) : null;
  }
  function koerper(p) {
    let K = KOERPER.get(p);
    if (K !== undefined) return K;
    K = null;
    if (p.netz || p.mw) {
      KOERPER.set(p, (K = ausNetz(p)));
      return K;
    }
    if (p.vsw) {
      // natur-wasser: a turned or bent shape by its own triangles, coarse
      const n = VSWFORM.grob(p.vsw);
      if (n.F.length) K = fertig(n.V, n.F, { blatt: p.vsw.art === 'bild' || p.vsw.art === 'schilf' });
    } else if (p.t === 'box') {
      const a = p.a;
      if (a[1] > a[0] && a[3] > a[2] && a[5] > a[4])
        K = quader(
          [(a[0] + a[1]) / 2, (a[2] + a[3]) / 2, (a[4] + a[5]) / 2],
          [(a[1] - a[0]) / 2, 0, 0],
          [0, (a[3] - a[2]) / 2, 0],
          [0, 0, (a[5] - a[4]) / 2]
        );
    } else if (p.t === 'prism') K = prisma(p);
    else if (p.t === 'stab') {
      const d = sub(p.bis, p.von),
        l = Math.hypot(...d) || 1e-3,
        r = norm(d),
        hoch0 = p.n || (Math.abs(r[2]) > 0.98 ? [1, 0, 0] : [0, 0, 1]),
        seite = norm(kreuz(r, hoch0)),
        hoch = kreuz(seite, r);
      K = quader(
        [0, 1, 2].map(i => (p.von[i] + p.bis[i]) / 2),
        r.map(v => (v * l) / 2),
        seite.map(v => (v * p.q[0]) / 2),
        hoch.map(v => (v * p.q[1]) / 2)
      );
    } else if (p.t === 'pipe') {
      if (p.scheibe) {
        const V = Array.from({ length: 28 }, (_, i) => [
          p.c[0] + p.r * Math.cos((i * Math.PI) / 14),
          p.c[1] + p.r * Math.sin((i * Math.PI) / 14),
          p.c[2],
        ]);
        K = fertig(V, [{ v: V.map((_, i) => i), n: [0, 0, 1] }], { blatt: true });
      } else K = rohr(p);
    } else if (p.t === 'ball') K = kugel(p);
    else if (p.t === 'netz')
      K = netz(p); // natur-hirnholz
    else if (p.t === 'pflanze')
      // a plant of a bed is a picture in the app: here a slender bush of its height
      K = kugel({
        c: [p.c[0], p.c[1], p.c[2] + p.h * 0.42],
        r: Math.min(0.15, p.h * 0.22),
        sz: (p.h * 0.42) / Math.min(0.15, p.h * 0.22),
      });
    else if (p.t === 'huelle') K = koerper({ t: 'box', a: p.a });
    else if (p.t === 'plane') {
      const [x0, x1, y0, y1] = p.a;
      K = fertig(
        [
          [x0, y0, p.z],
          [x1, y0, p.z],
          [x1, y1, p.z],
          [x0, y1, p.z],
        ],
        [{ v: [0, 1, 2, 3], n: [0, 0, 1] }],
        { blatt: true }
      );
    }
    // natur-tierchen: loose leaves, seeds, twigs – seen from both sides, without lines of their own (where another thing begins there is a fine one)
    if (K && p.blatt) {
      K.blatt = true;
      K.E = [];
    }
    KOERPER.set(p, K);
    return K;
  }
  // ---------------------------------------------------------------- colours ----------------------------------------------------------------
  // what stands already: pale, close to its material; everything readable as light grey too
  const HELL = {
    holz: [240, 226, 198],
    schal: [238, 222, 192],
    fassV: [232, 214, 184],
    fassH: [232, 214, 184],
    moebel: [231, 209, 176],
    boden: [233, 213, 181],
    trimw: [250, 249, 245],
    trim: [246, 244, 238],
    beton: [220, 220, 216],
    platte: [224, 222, 216],
    kies: [226, 222, 212],
    erde: [219, 206, 187],
    sack: [120, 104, 88],
    stahl: [204, 208, 211],
    zink: [215, 220, 223],
    dach_pappe: [200, 200, 200],
    dach_schindel: [206, 200, 196],
    dach_blech: [212, 214, 216],
    dach_well: [214, 217, 218],
    dach_ziegel: [228, 200, 186],
    dach_gruen: [212, 220, 190],
    blatt: [203, 219, 190],
    blattdunkel: [190, 208, 182],
    blattgrau: [210, 217, 203],
    blatthell: [214, 226, 194],
    zitrone: [243, 228, 150],
    orange: [246, 214, 172],
    stamm: [214, 196, 172],
    eichenrinde: [214, 196, 172], // v25-blick
    eichenlaub: [203, 219, 190],
    ton: [234, 206, 188],
    tonne: [186, 198, 190],
    stoff: [208, 216, 221],
    klinker: [230, 204, 194],
    wasser: [205, 222, 230],
    w_wasser: [205, 222, 230],
    w_bach: [205, 222, 230],
    bl_gelb: [240, 200, 60],
    pflanze: [203, 219, 190],
    heckelaub: [203, 219, 190],
    heckekern: [203, 219, 190],
    rasen1: [222, 230, 208],
    fl_erde: [219, 206, 187],
    fl_kies: [226, 222, 212],
    mulch: [206, 192, 176],
    sand: [238, 228, 204],
    glut: [236, 170, 130],
    asche: [196, 194, 190],
    ofen: [186, 188, 190],
    reifen: [170, 170, 172],
  };
  // natur-budget: what more money buys
  Object.assign(HELL, {
    kupfer: [236, 204, 182],
    eiche: [226, 204, 174],
    laden: [196, 210, 198],
    daemmung: [240, 230, 196],
    lampe: [250, 230, 180],
    gel_stein1: [222, 218, 206],
    gel_stein2: [208, 206, 200],
    gel_stein3: [224, 214, 198],
    gel_fuge: [186, 182, 174],
  });
  // … and the finished building on the title page, a little stronger
  const KRAFT = {
    holz: [226, 191, 138],
    schal: [219, 180, 124],
    fassV: [201, 158, 104],
    fassH: [201, 158, 104],
    moebel: [196, 150, 98],
    boden: [208, 166, 112],
    trimw: [248, 246, 240],
    trim: [244, 241, 233],
    beton: [198, 197, 192],
    platte: [205, 202, 194],
    kies: [203, 197, 184],
    erde: [150, 124, 98],
    stahl: [150, 156, 161],
    zink: [172, 180, 185],
    dach_pappe: [110, 110, 112],
    dach_schindel: [128, 112, 104],
    dach_blech: [140, 146, 150],
    dach_well: [168, 174, 177],
    dach_ziegel: [186, 104, 76],
    dach_gruen: [146, 164, 96],
    blatt: [118, 158, 92],
    blattdunkel: [84, 128, 78],
    blattgrau: [142, 162, 128],
    blatthell: [150, 186, 104],
    zitrone: [238, 204, 72],
    orange: [234, 146, 58],
    stamm: [140, 112, 84],
    eichenrinde: [140, 112, 84], // v25-blick
    eichenlaub: [100, 140, 78],
    ton: [196, 120, 84],
    tonne: [92, 118, 102],
    stoff: [150, 164, 174],
    klinker: [176, 108, 90],
    wasser: [120, 164, 184],
    w_wasser: [120, 164, 184],
    w_bach: [120, 164, 184],
    pflanze: [106, 150, 82],
    heckelaub: [100, 140, 78],
    heckekern: [100, 140, 78],
    rasen1: [150, 178, 116],
    fl_erde: [150, 124, 98],
    fl_kies: [203, 197, 184],
    mulch: [128, 100, 78],
    sand: [222, 204, 160],
    glut: [222, 110, 54],
    asche: [140, 138, 134],
    ofen: [84, 86, 90],
    reifen: [70, 70, 72],
  };
  // natur-budget
  Object.assign(KRAFT, {
    kupfer: [190, 116, 74],
    eiche: [172, 130, 84],
    laden: [74, 104, 84],
    lampe: [246, 208, 130],
    gel_stein1: [178, 171, 156],
    gel_stein2: [150, 147, 138],
    gel_stein3: [180, 164, 140],
    gel_fuge: [112, 106, 98],
  });
  const DURCH = { glas: 0.3, dach_glas: 0.3, wgsteg: 0.42 }; // panes: how much of them covers what stands behind
  const GLASFARBE = { glas: [186, 214, 226], dach_glas: [186, 214, 226], wgsteg: [206, 220, 224] };
  const NEU = [240, 138, 36], // what this step adds: orange, a clear middle grey without colour
    NEUGLAS = [243, 150, 52],
    HILF = [196, 210, 220], // things needed only for a time: cool grey, broken outline
    HILFNEU = [247, 190, 122],
    HAUS = [248, 247, 243],
    GRUND = [241, 243, 233];
  const ART = {
    // outline width, inner edge width (picture pixels), line colour, broken
    neu: { au: 3.5, in: 1.7, c: '#141414' },
    neuviel: { au: 2, in: 1.1, c: '#141414' }, // … where many small ones are new at once
    hilfneu: { au: 2.2, in: 1.2, c: '#141414' },
    alt: { au: 1.5, in: 1.05, c: '#5d5a54' },
    hilf: { au: 1.3, in: 0.9, c: '#76808a' },
    kraft: { au: 2, in: 1.2, c: '#2e2a25' },
    haus: { au: 1.3, in: 1.1, c: '#a9a59b' },
    geist: { au: 1, in: 0, c: '#b3aea4' },
    weg: { au: 1.4, in: 0, c: '#6b675f', d: '5 6' },
    boden: null,
  };
  function farbe(m, art) {
    if (art === 'neu') return DURCH[m] ? NEUGLAS : NEU;
    if (art === 'hilfneu') return m === 'sack' ? [92, 78, 64] : HILFNEU;
    if (art === 'hilf') return m === 'sack' ? HELL.sack : m === 'erde' ? HELL.erde : HILF;
    if (art === 'haus') return HAUS;
    if (art === 'boden') return GRUND;
    if (DURCH[m]) return GLASFARBE[m];
    if (m && m.startsWith('hirn_')) m = m.startsWith('hirn_rinde') ? 'stamm' : 'moebel'; // natur-hirnholz
    return (
      (art === 'kraft' && KRAFT[m]) || HELL[m] || (m && m.startsWith('w_stein') ? [205, 203, 196] : [228, 224, 214])
    );
  }
  // ---------------------------------------------------------------- the camera ----------------------------------------------------------------
  // az 0: from the front (+y), positive towards +x; el: degrees over the ground. Picture plane in metres: rechts, hoch; tiefe away from the eye
  function kamera(az, el) {
    const a = (az * Math.PI) / 180,
      e = (el * Math.PI) / 180,
      zu = [Math.cos(e) * Math.sin(a), Math.cos(e) * Math.cos(a), Math.sin(e)],
      rechts = [-Math.cos(a), Math.sin(a), 0],
      hoch = kreuz(zu, rechts);
    return { az, el, zu, rechts, hoch };
  }
  // the box these parts fill on the picture plane: [x0, x1, y0, y1] in metres
  function rahmen(teile, K) {
    const r = [9e9, -9e9, 9e9, -9e9];
    for (const p of teile) {
      const k = koerper(p);
      if (!k) continue;
      for (const v of k.V) {
        const x = dot(v, K.rechts),
          y = dot(v, K.hoch);
        if (x < r[0]) r[0] = x;
        if (x > r[1]) r[1] = x;
        if (y < r[2]) r[2] = y;
        if (y > r[3]) r[3] = y;
      }
    }
    return r[0] > r[1] ? null : r;
  }
  // ---------------------------------------------------------------- drawing ----------------------------------------------------------------
  // the big buffers once, used again by every picture that says `fest` (one is finished before the next begins): on a phone 15 MB of
  // arrays for each of 40 pictures would pile up faster than they are given back
  const LAGER = new Map();
  function puffer(name, Art, n, fest, wert = 0) {
    if (!fest) return wert ? new Art(n).fill(wert) : new Art(n);
    let a = LAGER.get(name);
    if (!a || a.length < n) LAGER.set(name, (a = new Art(n)));
    return a.subarray(0, n).fill(wert);
  }
  // … and given back when the booklet is done
  const leeren = () => LAGER.clear();
  // S: [{ p: [parts], art, id, geist }]; o: { w, h, K: kamera, mitte: [x, y] (metres on the picture plane), mass: pixels per metre, linien, fest }
  function zeichne(S, o) {
    const W = Math.round(o.w),
      H = Math.round(o.h),
      K = o.K,
      m = o.mass,
      ox = W / 2 - o.mitte[0] * m,
      oy = H / 2 + o.mitte[1] * m,
      N = W * H,
      Z = puffer('z', Float32Array, N, o.fest, 1e9),
      ID = puffer('id', Uint16Array, N, o.fest),
      FA = puffer('fa', Uint32Array, N, o.fest, 0xffffffff),
      GZ = puffer('gz', Float32Array, N, o.fest, 1e9),
      GID = puffer('gid', Uint16Array, N, o.fest),
      // light from the upper left of the picture, over the viewer's shoulder
      L = norm([0, 1, 2].map(i => 0.92 * (i === 2 ? 1 : 0) + 0.42 * K.zu[i] - 0.36 * K.rechts[i]));
    const D = [],
      [rx, ry, rz] = K.rechts,
      [hx, hy, hz] = K.hoch,
      [zx, zy, zz] = K.zu;
    S.forEach((e, i) => {
      for (const p of e.p) {
        const k = koerper(p);
        if (!k) continue;
        const X = k.X,
          n = X.length,
          P = new Float32Array(n),
          neu = e.art === 'neu' || e.art === 'hilfneu',
          // faces in one plane: what is new shows, and the smaller thing (a footing's head level with the gravel round it)
          nah = (neu ? 0.002 : 0) + 0.0015 / (1 + Math.hypot(X[0] - X[n - 3], X[1] - X[n - 2], X[2] - X[n - 1]));
        let links = 1e9,
          rechts = -1e9,
          oben = 1e9,
          unten = -1e9;
        for (let j = 0; j < n; j += 3) {
          const x = X[j],
            y = X[j + 1],
            z = X[j + 2],
            u = ox + (x * rx + y * ry + z * rz) * m,
            v = oy - (x * hx + y * hy + z * hz) * m;
          P[j] = u;
          P[j + 1] = v;
          P[j + 2] = -(x * zx + y * zy + z * zz) - nah;
          if (u < links) links = u;
          if (u > rechts) rechts = u;
          if (v < oben) oben = v;
          if (v > unten) unten = v;
        }
        if (rechts < 0 || links > W || unten < 0 || oben > H) continue;
        const N3 = k.N,
          vorn = new Float32Array(N3.length / 3);
        for (let j = 0, f = 0; j < N3.length; j += 3, f++) vorn[f] = N3[j] * zx + N3[j + 1] * zy + N3[j + 2] * zz;
        D.push({ e, i: i + 1, k, P, m: p.m, c: e.farbe || farbe(p.hm || p.m, e.art), glas: !!DURCH[p.m], vorn });
      }
    });
    // how strongly light and shade differ: clearly on what is new, softly on what stands already
    const TIEFE = { neu: 0.27, neuviel: 0.27, hilfneu: 0.24, kraft: 0.27, haus: 0.07, alt: 0.19, hilf: 0.17 };
    const ton = (c, n, blatt, art) => {
      let q = dot(n, L);
      if (blatt && dot(n, K.zu) < 0) q = -q;
      const t = TIEFE[art] || 0.2,
        s = 1.02 - t + t * Math.max(0, q);
      return [0, 1, 2].map(i => Math.min(255, Math.round(c[i] * s)));
    };
    // one triangle into the buffers; durch: a pane – mixed over what stands behind
    const dreieck = (P, a, b, c, id, col, durch) => {
      const ax = P[3 * a],
        ay = P[3 * a + 1],
        az = P[3 * a + 2],
        bx = P[3 * b],
        by = P[3 * b + 1],
        bz = P[3 * b + 2],
        cx = P[3 * c],
        cy = P[3 * c + 1],
        cz = P[3 * c + 2],
        det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (det < 1e-7 && det > -1e-7) return;
      const dzx = ((bz - az) * (cy - ay) - (cz - az) * (by - ay)) / det,
        dzy = ((cz - az) * (bx - ax) - (bz - az) * (cx - ax)) / det,
        y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)),
        y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, cy) - 0.5)),
        pack = durch ? 0 : ((255 << 24) | (col[2] << 16) | (col[1] << 8) | col[0]) >>> 0;
      for (let y = y0; y <= y1; y++) {
        const py = y + 0.5;
        let x0 = 1e9,
          x1 = -1e9;
        if (ay <= py !== by <= py) {
          const x = ax + ((py - ay) / (by - ay)) * (bx - ax);
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
        }
        if (by <= py !== cy <= py) {
          const x = bx + ((py - by) / (cy - by)) * (cx - bx);
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
        }
        if (cy <= py !== ay <= py) {
          const x = cx + ((py - cy) / (ay - cy)) * (ax - cx);
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
        }
        const i0 = Math.max(0, Math.ceil(x0 - 0.5)),
          i1 = Math.min(W - 1, Math.ceil(x1 - 0.5) - 1);
        if (i1 < i0) continue;
        let z = az + (i0 + 0.5 - ax) * dzx + (py - ay) * dzy,
          k = y * W + i0;
        if (!durch)
          for (let i = i0; i <= i1; i++, k++, z += dzx) {
            if (z < Z[k]) {
              Z[k] = z;
              ID[k] = id;
              FA[k] = pack;
            }
          }
        else
          for (let i = i0; i <= i1; i++, k++, z += dzx) {
            if (z >= Z[k]) continue;
            const f = FA[k],
              r = (f & 255) * (1 - durch) + col[0] * durch,
              g = ((f >> 8) & 255) * (1 - durch) + col[1] * durch,
              u = ((f >> 16) & 255) * (1 - durch) + col[2] * durch;
            FA[k] = ((255 << 24) | (Math.round(u) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0;
            if (z < GZ[k]) {
              GZ[k] = z;
              GID[k] = id;
            }
          }
      }
    };
    const flaechen = d => {
      const durch = d.glas ? (d.e.art === 'neu' ? Math.max(0.5, DURCH[d.m]) : DURCH[d.m]) : 0;
      d.k.F.forEach((f, j) => {
        if (!d.k.blatt && d.vorn[j] <= 1e-6) return;
        const c = ton(d.c, f.n, d.k.blatt, d.e.art);
        for (const t of f.tri) dreieck(d.P, t[0], t[1], t[2], d.i, c, durch);
      });
    };
    const voll = D.filter(d => !d.e.geist && d.e.art !== 'weg');
    for (const d of voll) if (!d.glas) flaechen(d);
    const tief = d => {
      let q = 0;
      for (let j = 2; j < d.P.length; j += 3) q += d.P[j];
      return q / (d.P.length / 3);
    };
    for (const d of voll.filter(e => e.glas).sort((a, b) => tief(b) - tief(a))) flaechen(d);
    // how much one sees of every thing
    const sicht = new Uint32Array(S.length + 1);
    for (let k = 0; k < N; k++) {
      if (GID[k]) sicht[GID[k]]++;
      if (ID[k] && ID[k] !== GID[k]) sicht[ID[k]]++;
    }
    const B = { w: W, h: H, K, mass: m, ox, oy, S, Z, ID, GID, FA, sicht, linien: null };
    if (o.linien === false) return B;
    // where two things run through each other there is no edge: a fine line where one ends and the next begins
    const naht = new Uint8Array(S.length + 1);
    S.forEach(
      (e, i) =>
        (naht[i + 1] = e.art === 'boden' ? 0 : e.art === 'haus' ? 1 : e.art === 'neu' || e.art === 'kraft' ? 3 : 2)
    );
    const NAHT = [0, 0xff9ba5a9, 0xff545a5d, 0xff1a1a1a].map(v => v >>> 0),
      RAND = [];
    for (let y = 0, k = 0; y < H; y++)
      for (let x = 0; x < W; x++, k++) {
        const a = ID[k];
        for (let r = 0; r < 2; r++) {
          if (r ? y + 1 >= H : x + 1 >= W) continue;
          const q = k + (r ? W : 1),
            b = ID[q];
          if (a === b) continue;
          const n = Math.max(naht[a], naht[b]);
          if (n && a && b && naht[a] && naht[b]) RAND.push(k, NAHT[n]);
        }
      }
    for (let i = 0; i < RAND.length; i += 2) FA[RAND[i]] = RAND[i + 1];
    // ---- edges: cut where something stands before them
    const EPS = 0.007,
      LI = {};
    const istNeu = new Uint8Array(S.length + 1);
    S.forEach((e, i) => (istNeu[i + 1] = e.art === 'neu' || e.art === 'hilfneu' ? 1 : 0));
    const sieht = (x, y, z, id, glas, geist) => {
      const i = x | 0,
        j = y | 0;
      if (i < 0 || j < 0 || i >= W || j >= H) return false;
      const k = j * W + i;
      // an outline never crosses what is new
      if (geist && (istNeu[ID[k]] || istNeu[GID[k]])) return false;
      if (z <= Z[k] + EPS) return true;
      const Q = glas ? GID : ID;
      for (let v = j > 0 ? -1 : 0; v <= (j < H - 1 ? 1 : 0); v++)
        for (let u = i > 0 ? -1 : 0; u <= (i < W - 1 ? 1 : 0); u++) {
          const q = k + v * W + u;
          if (Q[q] === id && z <= Z[q] + 0.03) return true;
          if (!glas && ID[q] === id) return true;
        }
      return false;
    };
    const f1 = v => {
      const s = (Math.round(v * 10) / 10).toFixed(1);
      return s.endsWith('.0') ? s.slice(0, -2) : s;
    };
    const vieleNeu = S.reduce((q, e) => q + (e.art === 'neu' ? 1 : 0), 0) > 9;
    for (const d of D) {
      const art = d.e.geist ? 'geist' : d.e.art === 'neu' && vieleNeu ? 'neuviel' : d.e.art,
        A = ART[art];
      if (!A) continue;
      const geist = !!d.e.geist && d.e.art !== 'haus',
        { E } = d.k,
        P = d.P;
      for (const e of E) {
        const v1 = d.vorn[e[2]] > 1e-6,
          v2 = e[3] < 0 ? !v1 : d.vorn[e[3]] > 1e-6;
        let aussen;
        if (d.k.blatt) aussen = e[3] < 0 || v1 !== v2;
        else if (!v1 && !v2) continue;
        else aussen = v1 !== v2;
        if (!aussen && (!e[4] || !A.in)) continue;
        const a = 3 * e[0],
          b = 3 * e[1],
          x0 = P[a],
          y0 = P[a + 1],
          z0 = P[a + 2],
          dx = P[b] - x0,
          dy = P[b + 1] - y0,
          dz = P[b + 2] - z0,
          len = Math.hypot(dx, dy);
        if (len < 0.6) continue;
        const n = Math.max(2, Math.ceil(len / 1.25)),
          key = art + (aussen ? '|au' : '|in'),
          aus = LI[key] || (LI[key] = []);
        let an = -1;
        const setz = (s, t) => {
          if ((t - s) * len < 1.2) return;
          aus.push(`M${f1(x0 + dx * s)} ${f1(y0 + dy * s)}L${f1(x0 + dx * t)} ${f1(y0 + dy * t)}`);
        };
        for (let i = 0; i <= n; i++) {
          // the very ends lie on other edges: look a little inside
          const t = Math.min(1 - 0.35 / len, Math.max(0.35 / len, i / n)),
            ja = sieht(x0 + dx * t, y0 + dy * t, z0 + dz * t, d.i, d.glas, geist);
          if (ja && an < 0) an = i === 0 ? 0 : (i - 0.5) / n;
          if (!ja && an >= 0) {
            setz(an, (i - 0.5) / n);
            an = -1;
          }
        }
        if (an >= 0) setz(an, 1);
      }
    }
    B.linien = LI;
    return B;
  }
  // ---------------------------------------------------------------- the view ----------------------------------------------------------------
  // S as for zeichne, with gruppe: things of one kind and side (they turn into outlines together). Tries the views in o.az × o.el on a
  // small picture: how much of what is new does one see, how large does it show. What still hides it becomes an outline.
  function blick(S, o = {}) {
    const neu = S.filter(e => e.art === 'neu' || e.art === 'hilfneu'),
      AZ = o.az || [-36, 36],
      EL = o.el || [24, 40],
      klein = 190;
    if (!neu.length) return { az: o.vor ? o.vor.az : AZ[0], el: EL[0], geist: new Set(), sicht: 1 };
    const teile = neu.flatMap(e => e.p),
      ganz = S.filter(e => e.art !== 'haus' && e.art !== 'boden').flatMap(e => e.p);
    let best = null;
    for (const el of EL)
      for (const az of AZ) {
        const K = kamera(az, el),
          r = rahmen(ganz, K),
          mass = klein / Math.max(r[1] - r[0], r[3] - r[2], 0.3),
          bild = { w: klein, h: klein, K, mitte: [(r[0] + r[1]) / 2, (r[2] + r[3]) / 2], mass, linien: false },
          allein = zeichne(neu, bild).sicht.reduce((q, v) => q + v, 0) || 1,
          B = zeichne(S, bild),
          da = S.reduce((q, e, i) => q + (e.art === 'neu' || e.art === 'hilfneu' ? B.sicht[i + 1] : 0), 0),
          // every new thing should show at least a little
          stueck = neu.length
            ? S.reduce((q, e, i) => q + ((e.art === 'neu' || e.art === 'hilfneu') && B.sicht[i + 1] > 3 ? 1 : 0), 0) /
              neu.length
            : 1,
          anteil = Math.min(1, da / allein),
          gross = Math.min(1, allein / (klein * klein * 0.12));
        let wert = anteil * 0.55 + stueck * 0.35 + gross * 0.18;
        if (el === EL[0]) wert += 0.1;
        if (o.vor && o.vor.az === az) wert += 0.07;
        if (o.vor && o.vor.el === el) wert += 0.03;
        if (o.lieb && o.lieb.az === az) wert += 0.04;
        if (!best || wert > best.wert) best = { az, el, K, bild, wert, anteil, stueck };
      }
    // what hides the new things, group by group
    const geist = new Set();
    for (let runde = 0; runde < 7; runde++) {
      const T = S.map(e =>
          geist.has(e.gruppe) && e.art !== 'neu' && e.art !== 'hilfneu' ? Object.assign({}, e, { geist: true }) : e
        ),
        B = zeichne(T, best.bild),
        A = zeichne(neu, best.bild),
        deckt = new Map();
      let da = 0,
        alle = 0;
      for (let k = 0; k < A.ID.length; k++) {
        const wer = A.ID[k] || A.GID[k];
        if (!wer) continue;
        alle++;
        const q = B.ID[k] ? T[B.ID[k] - 1] : null,
          g = B.GID[k] ? T[B.GID[k] - 1] : null;
        if ((q && (q.art === 'neu' || q.art === 'hilfneu')) || (g && (g.art === 'neu' || g.art === 'hilfneu'))) da++;
        else if (q && q.art !== 'boden') deckt.set(q.gruppe, (deckt.get(q.gruppe) || 0) + 1);
      }
      best.anteil = alle ? da / alle : 1;
      if (best.anteil > (o.genug || 0.72) || !deckt.size) break;
      const [g, n] = [...deckt].sort((p, q) => q[1] - p[1])[0];
      if (n < alle * 0.05) break;
      geist.add(g);
    }
    void teile;
    return { az: best.az, el: best.el, geist, sicht: best.anteil };
  }
  // ---------------------------------------------------------------- numbers at the pieces ----------------------------------------------------------------
  // M: [{ text, dinge: [index in S …], eckig }] → [{ text, x, y (bubble), ax, ay (where it points), eckig }]. Each number points at the middle of
  // what one sees of the piece; the bubble stands beside it on free ground, or on the piece itself where that is large enough
  function marken(B, M, o = {}) {
    const R = o.r || 27,
      { w: W, h: H, ID, GID, S } = B,
      W1 = W + 1,
      rolle = new Uint8Array(S.length + 1); // 0 ground, 1 stands, 2 new
    S.forEach((e, i) => (rolle[i + 1] = e.art === 'neu' || e.art === 'hilfneu' ? 2 : e.art === 'boden' ? 0 : 1));
    // sums over rectangles: how much of a bubble would cover what; on the way the box and the count of every new thing's pixels
    const alt = puffer('alt', Uint32Array, W1 * (H + 1), true),
      neu = puffer('neu', Uint32Array, W1 * (H + 1), true),
      boxen = new Map(),
      dazu = (id, x, y) => {
        const b = boxen.get(id);
        if (!b) return void boxen.set(id, [x, x, y, y, 1]);
        if (x < b[0]) b[0] = x;
        if (x > b[1]) b[1] = x;
        b[3] = y;
        b[4]++;
      };
    for (let y = 0, k = 0; y < H; y++) {
      let a = 0,
        n = 0,
        q = (y + 1) * W1 + 1;
      for (let x = 0; x < W; x++, k++, q++) {
        const id = ID[k],
          g = GID[k];
        if (id || g) {
          const r1 = rolle[id],
            r2 = rolle[g];
          if (r1 === 2 || r2 === 2) {
            n++;
            if (r1 === 2) dazu(id, x, y);
            if (r2 === 2 && g !== id) dazu(g, x, y);
          } else if (r1 || r2) a++;
        }
        alt[q] = alt[q - W1] + a;
        neu[q] = neu[q - W1] + n;
      }
    }
    const summe = (T, x0, y0, x1, y1) => {
      x0 = Math.max(0, x0 | 0);
      y0 = Math.max(0, y0 | 0);
      x1 = Math.min(W, x1 | 0);
      y1 = Math.min(H, y1 | 0);
      return x1 <= x0 || y1 <= y0
        ? 0
        : T[y1 * (W + 1) + x1] - T[y0 * (W + 1) + x1] - T[y1 * (W + 1) + x0] + T[y0 * (W + 1) + x0];
    };
    // the point of a thing's visible pixels farthest from their border: distances in a grid of 2 pixels
    const ANKER = new Map();
    const anker = i => {
      const id = i + 1;
      if (ANKER.has(id)) return ANKER.get(id);
      const b = boxen.get(id);
      let best = null;
      if (b && b[4] >= 6) {
        const st = b[1] - b[0] > 260 || b[3] - b[2] > 260 ? 2 : 1,
          bw = Math.floor((b[1] - b[0]) / st) + 3,
          bh = Math.floor((b[3] - b[2]) / st) + 3,
          T = new Float32Array(bw * bh);
        for (let y = 1; y < bh - 1; y++)
          for (let x = 1; x < bw - 1; x++) {
            const k = (b[2] + (y - 1) * st) * W + b[0] + (x - 1) * st;
            if (ID[k] === id || GID[k] === id)
              T[y * bw + x] = 1 + Math.min(T[y * bw + x - 1], T[(y - 1) * bw + x], T[(y - 1) * bw + x - 1] + 0.4);
          }
        for (let y = bh - 2; y > 0; y--)
          for (let x = bw - 2; x > 0; x--) {
            const q = y * bw + x;
            if (T[q]) T[q] = Math.min(T[q], 1 + T[q + 1], 1 + T[q + bw], 1.4 + T[q + bw + 1]);
          }
        const mx = bw / 2,
          my = bh / 2;
        for (let y = 1; y < bh - 1; y++)
          for (let x = 1; x < bw - 1; x++) {
            const t = T[y * bw + x];
            if (!t) continue;
            // as deep inside as possible, among equals near the middle
            const v = t * st - Math.hypot(x - mx, y - my) * st * 0.03;
            if (!best || v > best.v)
              best = { v, x: b[0] + (x - 1) * st + 0.5, y: b[2] + (y - 1) * st + 0.5, r: t * st, n: b[4] };
          }
      }
      ANKER.set(id, best);
      return best;
    };
    // which pieces of a number get a bubble: up to four all of them, of more the best seen and one far from it
    const Q = [];
    for (const mk of M) {
      // a place given: a word at a spot, a thing that is taken away
      if (mk.fest) {
        const [x, y] = mk.fest;
        if (x > 4 && y > 4 && x < W - 4 && y < H - 4)
          Q.push({ text: mk.text, eckig: !!mk.eckig, wort: !!mk.wort, ax: x, ay: y, r: 1 });
        continue;
      }
      const A = mk.dinge.map(i => anker(i)).filter(Boolean);
      if (!A.length) continue;
      A.sort((a, b) => b.r - a.r || b.n - a.n);
      let wahl = A;
      if (A.length > (mk.alle || 3)) {
        const e = A[0];
        const weit = A.filter(q => q.r > e.r * 0.45)
          .map(q => [Math.hypot(q.x - e.x, q.y - e.y), q])
          .sort((p, q) => q[0] - p[0])[0];
        wahl = weit && weit[0] > W * 0.34 ? [e, weit[1]] : [e];
      }
      // two pieces side by side need one number only
      const nimm = [];
      for (const q of wahl) if (!nimm.some(e => Math.hypot(e.x - q.x, e.y - q.y) < R * 2.1)) nimm.push(q);
      for (const q of nimm) Q.push({ text: mk.text, eckig: !!mk.eckig, ax: q.x, ay: q.y, r: q.r });
    }
    const breit = q => (q.wort ? wortBreit(q.text) : String(q.text).length > 2 ? R * 1.28 : R);
    const schneidet = (a, b, c, d) => {
      const o1 = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
      return o1(a, b, c) !== o1(a, b, d) && o1(c, d, a) !== o1(c, d, b);
    };
    const abstand = (px, py, x0, y0, x1, y1) => {
      const l = (x1 - x0) ** 2 + (y1 - y0) ** 2,
        t = l ? Math.max(0, Math.min(1, ((px - x0) * (x1 - x0) + (py - y0) * (y1 - y0)) / l)) : 0;
      return Math.hypot(px - x0 - t * (x1 - x0), py - y0 - t * (y1 - y0));
    };
    const sperr = o.sperr || []; // rectangles to keep free: [x0, y0, x1, y1]
    const platz = (q, andere) => {
      let best = null;
      const pruef = (x, y, weg) => {
        const b = breit(q);
        if (x < b + 3 || y < R + 3 || x > W - b - 3 || y > H - R - 3) return;
        if (sperr.some(s => x + b > s[0] - 4 && x - b < s[2] + 4 && y + R > s[1] - 4 && y - R < s[3] + 4)) return;
        let k = weg;
        const F = 4 * b * R;
        k += (summe(neu, x - b, y - R, x + b, y + R) / F) * (weg ? 2.6 : 0.5);
        k += (summe(alt, x - b, y - R, x + b, y + R) / F) * 1.1;
        for (const e of andere) {
          if (e.x == null) {
            // a place not found yet: do not cover where it will point
            if (Math.hypot(e.ax - x, e.ay - y) < R + 5) k += 1.5;
            continue;
          }
          if (Math.abs(e.x - x) < b + breit(e) + 7 && Math.abs(e.y - y) < 2 * R + 7) return;
          if (weg && schneidet([x, y], [q.ax, q.ay], [e.x, e.y], [e.ax, e.ay])) k += 4;
          if (weg && abstand(e.x, e.y, x, y, q.ax, q.ay) < R + 6) k += 4;
          if (abstand(x, y, e.x, e.y, e.ax, e.ay) < R + 6) k += 4;
        }
        if (!best || k < best.k) best = { k, x, y };
      };
      if (q.r > R * 1.25) pruef(q.ax, q.ay, 0);
      for (let d = R * 1.9; d < Math.max(W, H) * 0.62; d += d < 160 ? 17 : 34)
        for (let i = 0; i < 28; i++) {
          const t = (i * Math.PI) / 14 + 0.05;
          pruef(q.ax + Math.cos(t) * d, q.ay + Math.sin(t) * d, 0.35 + d * 0.0042);
        }
      return best;
    };
    // the hardest first (small pieces), then twice more with all the others in place
    Q.sort((a, b) => a.r - b.r);
    for (let runde = 0; runde < 3; runde++)
      for (const q of Q) {
        const p = platz(
          q,
          Q.filter(e => e !== q)
        );
        if (p) {
          q.x = p.x;
          q.y = p.y;
        }
      }
    return Q.filter(q => q.x != null);
  }
  // ---------------------------------------------------------------- as an SVG ----------------------------------------------------------------
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const z1 = v => String(Math.round(v * 10) / 10);
  const wortBreit = t => String(t).length * 7.4 + 14;
  // one bubble with its leader line
  function blase(q, R = 27) {
    const fest = q.ax == null || Math.hypot(q.x - q.ax, q.y - q.ay) < 2,
      b = q.wort ? wortBreit(q.text) : String(q.text).length > 2 ? R * 1.28 : R;
    let s = '';
    if (!fest) {
      const d = Math.hypot(q.ax - q.x, q.ay - q.y),
        // from the bubble's edge (a wide one: where the line leaves the box)
        rand = q.wort
          ? Math.min((b * d) / Math.max(1, Math.abs(q.ax - q.x)), (R * 0.8 * d) / Math.max(1, Math.abs(q.ay - q.y)))
          : R * 0.98,
        x = q.x + ((q.ax - q.x) / d) * rand,
        y = q.y + ((q.ay - q.y) / d) * rand,
        l = `M${z1(x)} ${z1(y)}L${z1(q.ax)} ${z1(q.ay)}`;
      s += `<path d="${l}" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="${l}" stroke="#141414" stroke-width="2.3"/><circle cx="${z1(q.ax)}" cy="${z1(q.ay)}" r="5" fill="#141414" stroke="#fff" stroke-width="1.6"/>`;
    }
    s += q.wort
      ? `<rect x="${z1(q.x - b)}" y="${z1(q.y - R * 0.8)}" width="${z1(2 * b)}" height="${z1(R * 1.6)}" rx="6" fill="#141414"/>`
      : q.eckig
        ? `<rect x="${z1(q.x - b)}" y="${z1(q.y - R * 0.92)}" width="${z1(2 * b)}" height="${z1(R * 1.84)}" rx="7" fill="#fff" stroke="#141414" stroke-width="2.6" stroke-dasharray="9 4"/>`
        : `<rect x="${z1(q.x - b)}" y="${z1(q.y - R)}" width="${z1(2 * b)}" height="${z1(2 * R)}" rx="${R}" fill="#fff" stroke="#141414" stroke-width="2.8"/>`;
    return s + `<text${q.wort ? ' class="wo"' : ''} x="${z1(q.x)}" y="${z1(q.y + 10.4)}">${esc(q.text)}</text>`;
  }
  // B: a picture of zeichne; o: { png(w, h, rgba) → url, marken, titel, zusatz: svg on top, mm: [w, h] }
  function svg(B, o) {
    const rgba = new Uint8ClampedArray(B.FA.buffer, B.FA.byteOffset, B.FA.length * 4),
      R = o.r || 27,
      fein = o.fein || 1; // a small overview: finer lines, the outlines only
    let s = `<svg class="bild" viewBox="0 0 ${B.w} ${B.h}" role="img" aria-label="${esc(o.titel || 'Bild')}">`;
    s += `<image href="${o.png(B.w, B.h, rgba)}" width="${B.w}" height="${B.h}" preserveAspectRatio="none"/>`;
    const REIHE = ['geist', 'haus', 'hilf', 'alt', 'kraft', 'weg', 'hilfneu', 'neuviel', 'neu'];
    for (const art of REIHE)
      for (const w of fein < 1 ? ['au'] : ['in', 'au']) {
        const L = B.linien && B.linien[art + '|' + w];
        if (!L || !L.length) continue;
        const A = ART[art];
        s += `<path d="${L.join('')}" stroke="${A.c}" stroke-width="${Math.round((A[w] || A.au) * fein * 100) / 100}"${A.d ? ` stroke-dasharray="${A.d}"` : ''}/>`;
      }
    if (o.zusatz) s += o.zusatz;
    if (o.marken && o.marken.length) s += `<g class="nr">${o.marken.map(q => blase(q, R)).join('')}</g>`;
    return s + '</svg>';
  }
  // a point of the frame on the picture
  const punkt = (B, v) => [B.ox + dot(v, B.K.rechts) * B.mass, B.oy - dot(v, B.K.hoch) * B.mass];
  return { PXMM, leeren, koerper, kamera, rahmen, zeichne, blick, marken, svg, blase, punkt, ART, HELL, NEU, DURCH };
})();
if (typeof window !== 'undefined') window.GBHEFTBILD = GBHEFTBILD;
