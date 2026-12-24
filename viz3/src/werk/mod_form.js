// ===================== V25 maschinen: shapes for the machines of a workshop (MODFORM, pure, imports nothing) =====================
// A machine is made of sheet metal with soft edges, turned and bent parts, bolts, cables, belts – and of what work leaves behind: worn edges, dust, chips.
// All of it is one mesh with one material (werk/mod_stoff.js): every corner carries its colour and, in the colour's fourth number, how its surface behaves
// (ART) and how much dust lies on it. So a whole workshop is one draw call, however many machines stand in it (gbau/gb_buendel.js).
//   const S = MODFORM.sammler()         collects shapes; frame x, y, z (up) in metres, as in gbau/gb_bau.js
//   S.teil(name)                        what follows belongs to this piece of the machine (a step of its plan)
//   S.los(id, fn)                       … what fn makes moves: a mesh of its own (a blade, a wheel, a head)
//   S.in({ t: [x, y, z], r: ['x' | 'y' | 'z', degrees] …, s: scale }, fn)   … stands in a frame of its own
//   S.spiegel(fn)                       … left and right changed over, words stay readable: who stands at +y has the machine's −x on his right
//   S.kasten(st, x0, x1, y0, y1, z0, z1, { k })              a box with softened edges (k: their width; 0: sharp)
//   S.profil(st, 'x' | 'y' | 'z', a0, a1, outline, { k })    an outline pushed along an axis ('x': [y, z] …, 'y': [x, z] …, 'z': [x, y] …)
//   S.zyl(st, c, r, h, { ax, k, r2, seg })                   a cylinder standing on c          S.dreh(st, c, profile, { ax, seg })   a turned part
//   S.rohr(st, points, r, { biege, seg, zu })                a tube, its bends rounded         S.ring(st, c, R, r, { ax, seg })     a torus
//   S.bild(name, c, w, h, { n, kipp })                       a picture: a scale, a sign, a switch plate (BILD)
//   … and what every machine has: schraube, griff, handrad, knauf, motor, schalter, notaus, stecker, fuss, rolle, saegeblatt, spaene, haufen
//   S.fertig()                          → [{ name, los, stoff: 'mw' | 'mw_klar', pos, nor, uv, col (Float32Array), a: its box }]
export const MODFORM = (() => {
  // how a surface behaves; the shader reads the number. uv: metres along the surface (u: along the grain, the scratches, the hose)
  const ART = {
    lack: 0, // painted sheet metal
    kante: 1, // a painted edge, rubbed through
    blank: 2, // ground and polished by work: tables, columns
    guss: 3, // raw cast iron, black steel
    stahl: 4, // dull steel, zinc
    alu: 5, // drawn aluminium
    gummi: 6,
    kunst: 7, // smooth plastic
    holz: 8,
    tuch: 9, // the cloth of a filter bag
    span: 10, // sawdust
    bild: 11, // a piece of the picture (BILD)
    schleif: 12, // abrasive
    pappe: 13, // cardboard, paper
    licht: 14, // a small lamp that is lit
    schlauch: 15, // a ribbed hose
  };
  // the stuffs: [colour, how it behaves, how much dust it catches 0 … 1]
  const STOFF = {
    grau: [0xc6cbc7, 'lack', 0.35],
    blaugrau: [0x54636c, 'lack', 0.4], // the machines' own lacquer: S.lack(name) puts another in its place
    gruen: [0x5b7360, 'lack', 0.4],
    anthrazit: [0x3d4347, 'lack', 0.4],
    dunkel: [0x2b2f33, 'lack', 0.45],
    orange: [0xc4561f, 'lack', 0.3],
    rot: [0xa82a1e, 'lack', 0.25],
    gelb: [0xdfae1f, 'lack', 0.25],
    creme: [0xe3dcc8, 'lack', 0.3],
    blank: [0xb9bdc0, 'blank', 0.3],
    chrom: [0xd6dadd, 'blank', 0.05],
    klinge: [0xc4c9cd, 'blank', 0.05],
    guss: [0x55585a, 'guss', 0.4],
    schwarz: [0x26282a, 'guss', 0.4],
    stahl: [0x8a9094, 'stahl', 0.35],
    zink: [0xa7adb0, 'stahl', 0.3],
    rost: [0x6b4530, 'guss', 0.3],
    rinde: [0x5d4a38, 'holz', 0.05],
    messing: [0xb08d4a, 'blank', 0.1],
    alu: [0xb4b9bc, 'alu', 0.3],
    gummi: [0x1d1e20, 'gummi', 0.45],
    kabel: [0x161718, 'gummi', 0.25],
    kabelo: [0xd0601c, 'gummi', 0.25],
    kunst: [0x2a2c2f, 'kunst', 0.3],
    kunstrot: [0xc02318, 'kunst', 0.1],
    kunstgelb: [0xe6bb22, 'kunst', 0.2],
    kunstweiss: [0xe9e9e4, 'kunst', 0.2],
    kunstgrau: [0x8d9296, 'kunst', 0.3],
    kunstblau: [0x2f5f9a, 'kunst', 0.2],
    kanister: [0xd9dccf, 'kunst', 0.15],
    fichte: [0xcdb48e, 'holz', 0.15],
    buche: [0xc79e72, 'holz', 0.15],
    eiche: [0xa38563, 'holz', 0.1],
    altholz: [0x8d7f6c, 'holz', 0.3],
    multiplex: [0xc7ab84, 'holz', 0.2],
    siebdruck: [0x4b3527, 'kunst', 0.2], // plywood with a film on it: glue does not stick
    tuch: [0xd8d2c0, 'tuch', 0.25],
    tuchgrau: [0x9ea39f, 'tuch', 0.3],
    span: [0xcdb084, 'span', 0],
    spandunkel: [0xa4804f, 'span', 0],
    schleif: [0x7c3f2c, 'schleif', 0.1],
    schleifhell: [0x9a7f63, 'schleif', 0.1],
    pappe: [0xb08c5e, 'pappe', 0.05],
    papier: [0xc9a673, 'pappe', 0.05],
    weiss: [0xefeee8, 'pappe', 0.05],
    beton: [0x9c988e, 'pappe', 0.4], // a cast stone
    lampegruen: [0x3fd06a, 'licht', 0],
    lamperot: [0xe0402c, 'licht', 0],
    lampewarm: [0xffd9a0, 'licht', 0],
    schlauch: [0x33363a, 'schlauch', 0.3],
    schlauchhell: [0xb9bcb8, 'schlauch', 0.3],
    bild: [0xffffff, 'bild', 0.12],
    klar: [0xc9d6da, 'kunst', 0], // drawn with 'mw_klar'
  };
  // pictures in the sheet of 512 px (werk/mod_stoff.js paints them): [x, y, w, h] from the top left
  const N = 512,
    BILD = {
      massband: [0, 0, 512, 24], // half a metre, a line every millimetre
      gehrung: [0, 24, 256, 64], // the scale of a mitre saw, 60° to either side
      hoehe: [256, 24, 32, 232], // a scale standing upright, half a metre
      schalter: [288, 24, 64, 96], // 0 and I
      notaus: [352, 24, 64, 64],
      schild: [416, 24, 96, 64], // a type plate without a name
      auge: [416, 88, 48, 48], // wear glasses
      ohr: [464, 88, 48, 48],
      hand: [352, 88, 64, 56], // mind your fingers
      staub: [416, 136, 48, 48], // wear a mask
      strom: [464, 136, 48, 48],
      uhr: [0, 88, 96, 96], // a gauge
      drehzahl: [96, 88, 96, 96], // the dial of the feed
      anzeige: [192, 88, 64, 32], // a small display
      pfeil: [192, 120, 64, 24], // the way the wood goes
      kamm: [192, 144, 64, 40], // cooling slots
      naht: [0, 184, 128, 24], // yellow and black
      zettel: [128, 184, 96, 64], // a note by hand
      karton: [0, 208, 128, 64], // a parcel's side
      etikett: [128, 248, 96, 40],
      korn: [224, 256, 64, 32],
      gitter: [288, 120, 64, 64],
      liste: [288, 184, 64, 88],
      stirn: [0, 288, 160, 160], // a log's end: rings, cracks
      brettstirn: [160, 288, 128, 48], // … a board's
      stirnbrett: [160, 336, 192, 116], // an end-grain board from above
      leim: [352, 288, 96, 64],
      oel: [352, 352, 96, 48],
    };
  const { sin, cos, PI, hypot, max, min, abs, floor, round, sqrt, atan2, ceil } = Math,
    TAU = 2 * PI;
  const lin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4),
    rgb = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255].map(v => lin(v / 255));
  const plus = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
    minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mal = (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    eins = a => {
      const l = hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    },
    achse = a => (Array.isArray(a) ? eins(a) : a === 'x' ? [1, 0, 0] : a === 'y' ? [0, 1, 0] : [0, 0, 1]);
  // two directions across an axis, right-handed: u × v = axis
  const quer = w => {
    const h = abs(w[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1],
      u = eins(kreuz(h, w));
    return [u, kreuz(w, u)];
  };
  // always the same chance for the same seed
  function zufall(seed) {
    let s = (seed * 2654435761) >>> 0 || 1;
    const z = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    z();
    return z;
  }
  // triangles of a flat outline [[a, b] …] without holes (ear by ear)
  function ohren(P) {
    const n = P.length,
      F = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]),
      I = P.map((_, i) => i),
      out = [];
    let wache = 0;
    while (I.length > 3 && wache++ < 4 * n * n) {
      let weg = false;
      for (let k = 0; k < I.length; k++) {
        const i = I[(k + I.length - 1) % I.length],
          j = I[k],
          l = I[(k + 1) % I.length];
        if (F(P[i], P[j], P[l]) <= 1e-12) continue;
        if (
          I.some(
            q =>
              q !== i &&
              q !== j &&
              q !== l &&
              F(P[i], P[j], P[q]) > -1e-12 &&
              F(P[j], P[l], P[q]) > -1e-12 &&
              F(P[l], P[i], P[q]) > -1e-12 &&
              hypot(P[q][0] - P[j][0], P[q][1] - P[j][1]) > 1e-9
          )
        )
          continue;
        out.push([i, j, l]);
        I.splice(k, 1);
        weg = true;
        break;
      }
      if (!weg) I.splice(0, 1); // (a crease: leave it out rather than hang)
    }
    if (I.length === 3) out.push(I.slice());
    return out;
  }
  const flaeche2 = P =>
    P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0) / 2;
  // an outline with rounded corners: R one radius or one per corner
  function rund(P, R, n = 4) {
    const L = [],
      m = P.length;
    P.forEach((p, i) => {
      const a = P[(i + m - 1) % m],
        b = P[(i + 1) % m],
        r = Array.isArray(R) ? R[i] || 0 : R;
      if (!(r > 0)) return L.push(p);
      const va = [a[0] - p[0], a[1] - p[1]],
        vb = [b[0] - p[0], b[1] - p[1]],
        la = hypot(...va),
        lb = hypot(...vb),
        w = Math.acos(max(-1, min(1, (va[0] * vb[0] + va[1] * vb[1]) / (la * lb || 1)))),
        t = min(r / Math.tan(w / 2), la * 0.49, lb * 0.49),
        s = [p[0] + (va[0] / la) * t, p[1] + (va[1] / la) * t],
        e = [p[0] + (vb[0] / lb) * t, p[1] + (vb[1] / lb) * t];
      for (let k = 0; k <= n; k++) {
        const q = k / n;
        L.push([0, 1].map(c => (1 - q) ** 2 * s[c] + 2 * q * (1 - q) * p[c] + q * q * e[c]));
      }
    });
    return L;
  }
  // the points of a way, its corners rounded by R
  function weg(P, R) {
    const L = [P[0]];
    for (let i = 1; i + 1 < P.length; i++) {
      const a = minus(P[i - 1], P[i]),
        b = minus(P[i + 1], P[i]),
        la = hypot(...a),
        lb = hypot(...b);
      if (la < 1e-6 || lb < 1e-6) continue;
      const ea = eins(a),
        eb = eins(b),
        w = Math.acos(max(-1, min(1, punkt(ea, eb))));
      if (w > 3.08 || !(R > 0)) {
        L.push(P[i]);
        continue;
      }
      const t = min(R / Math.tan(w / 2), la * 0.48, lb * 0.48),
        s = plus(P[i], ea, t),
        e = plus(P[i], eb, t),
        m = max(2, ceil((PI - w) / 0.4));
      for (let k = 0; k <= m; k++) {
        const q = k / m;
        L.push([0, 1, 2].map(c => (1 - q) ** 2 * s[c] + 2 * q * (1 - q) * P[i][c] + q * q * e[c]));
      }
    }
    L.push(P[P.length - 1]);
    return L.filter((p, i) => !i || hypot(...minus(p, L[i - 1])) > 1e-5);
  }

  function sammler() {
    const T = [];
    let name = 'Maschine',
      los = '',
      t = null,
      M = null, // 3 × 4, row by row; null: as it stands
      um = false, // changed over
      ton = 1,
      saat = 1,
      lack = 'blaugrau',
      liegt = true; // chips lie on the floor
    const FARBE = new Map();
    // a stuff by its name, or { f: name, hex, staub, ton }
    function stoff(st) {
      const o = typeof st === 'string' ? { f: st } : st,
        name = o.f === 'blaugrau' ? lack : o.f,
        k = name + '|' + (o.hex ?? '') + '|' + (o.staub ?? '') + '|' + (o.ton ?? '') + '|' + ton;
      let e = FARBE.get(k);
      if (!e) {
        const s = STOFF[name] || STOFF.grau,
          c = rgb(o.hex ?? s[0]).map(v => min(1, v * (o.ton ?? 1) * ton)),
          a = ART[s[1]],
          d = min(0.95, max(0, o.staub ?? s[2]));
        e = {
          c,
          a: (a + d) / 16,
          art: s[1],
          kante: s[1] === 'lack' ? (ART.kante + d) / 16 : (a + d) / 16,
          klar: o.f === 'klar',
        };
        FARBE.set(k, e);
      }
      return e;
    }
    function neu(klar) {
      const s = klar ? 'mw_klar' : 'mw';
      if (t && t.name === name && t.los === los && t.stoff === s) return t;
      t = T.find(e => e.name === name && e.los === los && e.stoff === s);
      if (!t) T.push((t = { name, los, stoff: s, pos: [], nor: [], uv: [], col: [] }));
      return t;
    }
    const ort = p =>
        M
          ? [
              M[0] * p[0] + M[1] * p[1] + M[2] * p[2] + M[3],
              M[4] * p[0] + M[5] * p[1] + M[6] * p[2] + M[7],
              M[8] * p[0] + M[9] * p[1] + M[10] * p[2] + M[11],
            ]
          : p,
      dir = n =>
        M
          ? eins([
              M[0] * n[0] + M[1] * n[1] + M[2] * n[2],
              M[4] * n[0] + M[5] * n[1] + M[6] * n[2],
              M[8] * n[0] + M[9] * n[1] + M[10] * n[2],
            ])
          : n;
    // a triangle: three corners { p, n, u }, the stuff; a: its fourth number when it is not the stuff's own
    function tri(A, B, C, e, a) {
      const q = neu(e.klar);
      for (const v of um ? [A, C, B] : [A, B, C]) {
        const p = ort(v.p),
          n = dir(v.n);
        q.pos.push(p[0], p[1], p[2]);
        q.nor.push(n[0], n[1], n[2]);
        q.uv.push(v.u[0], v.u[1]);
        const g = v.g ?? 1;
        q.col.push(e.c[0] * g, e.c[1] * g, e.c[2] * g, a ?? v.a ?? e.a);
      }
    }
    const vier = (A, B, C, D, e, a) => {
      tri(A, B, C, e, a);
      tri(A, C, D, e, a);
    };

    const S = {
      T,
      teil(n) {
        name = n;
        t = null;
        return S;
      },
      lack(n) {
        lack = STOFF[n] ? n : 'blaugrau';
        return S;
      },
      // false: no chips and no heaps on the floor (z = 0) – the thing stands on a lawn
      boden(an) {
        liegt = an;
        return S;
      },
      los(id, fn) {
        const a = los;
        los = id;
        t = null;
        fn(S);
        los = a;
        t = null;
        return S;
      },
      // everything fn makes a little lighter or darker
      ton(k, fn) {
        const a = ton;
        ton = a * k;
        fn(S);
        ton = a;
        return S;
      },
      in(q, fn) {
        const alt = M;
        let R = [1, 0, 0, 0, 1, 0, 0, 0, 1];
        const r = q.r ? (Array.isArray(q.r[0]) ? q.r : [q.r]) : [];
        for (const [ax, g] of r) {
          const w = achse(ax),
            c = cos((g * PI) / 180),
            s = sin((g * PI) / 180),
            [x, y, z] = w,
            D = [
              c + x * x * (1 - c),
              x * y * (1 - c) - z * s,
              x * z * (1 - c) + y * s,
              y * x * (1 - c) + z * s,
              c + y * y * (1 - c),
              y * z * (1 - c) - x * s,
              z * x * (1 - c) - y * s,
              z * y * (1 - c) + x * s,
              c + z * z * (1 - c),
            ];
          R = [0, 1, 2].flatMap(i =>
            [0, 1, 2].map(j => D[3 * i] * R[j] + D[3 * i + 1] * R[3 + j] + D[3 * i + 2] * R[6 + j])
          );
        }
        const s = q.s || 1,
          o = q.t || [0, 0, 0],
          E = [
            R[0] * s,
            R[1] * s,
            R[2] * s,
            o[0],
            R[3] * s,
            R[4] * s,
            R[5] * s,
            o[1],
            R[6] * s,
            R[7] * s,
            R[8] * s,
            o[2],
          ];
        M = alt
          ? [0, 1, 2].flatMap(i =>
              [0, 1, 2, 3].map(
                j =>
                  alt[4 * i] * E[j] +
                  alt[4 * i + 1] * E[4 + j] +
                  alt[4 * i + 2] * E[8 + j] +
                  (j === 3 ? alt[4 * i + 3] : 0)
              )
            )
          : E;
        fn(S);
        M = alt;
        return S;
      },
      spiegel(fn) {
        const alt = M,
          u = um,
          E = [-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
        M = alt ? alt.map((v, i) => (i % 4 === 0 ? -v : v)) : E;
        um = !um;
        fn(S);
        M = alt;
        um = u;
        return S;
      },
      kasten(st, x0, x1, y0, y1, z0, z1, x = {}) {
        const e = stoff(st),
          lo = [min(x0, x1), min(y0, y1), min(z0, z1)],
          hi = [max(x0, x1), max(y0, y1), max(z0, z1)],
          g = [0, 1, 2].map(i => hi[i] - lo[i]),
          // (soft edges only where one sees them: a small part, a hair's breadth – sharp)
          k0 = x.k ?? (min(...g) > 0.03 ? 0.003 : 0),
          k = k0 < 0.0026 && min(...g) < 0.05 ? 0 : min(k0, min(...g) * 0.45),
          // the texture runs along the box's long side
          l = x.lang ? { x: 0, y: 1, z: 2 }[x.lang] : g.indexOf(max(...g)),
          uv = (p, i) => {
            const [a, b] = [0, 1, 2].filter(q => q !== i);
            return a === l || (b !== l && g[a] >= g[b])
              ? [p[a] + p[i] * 0.37, p[b] + i * 0.31]
              : [p[b] + p[i] * 0.37, p[a] + i * 0.31];
          };
        const V = (sx, sy, sz, i) => {
          // the corner of the face across axis i, drawn in by the soft edge
          const s = [sx, sy, sz],
            p = s.map((q, c) => (q < 0 ? lo[c] + (c === i ? 0 : k) : hi[c] - (c === i ? 0 : k))),
            n = [0, 0, 0];
          n[i] = s[i];
          return { p, n, u: uv(p, i) };
        };
        const dreh = (L, s) => (s > 0 ? L : [L[0], L[3], L[2], L[1]]);
        for (let i = 0; i < 3; i++) {
          if (x.ohne && x.ohne.includes('xyz'[i])) continue;
          for (const s of [-1, 1]) {
            if (x.ohne && x.ohne.includes((s < 0 ? '-' : '+') + 'xyz'[i])) continue;
            const j = (i + 1) % 3,
              m = (i + 2) % 3,
              E = [
                [-1, -1],
                [1, -1],
                [1, 1],
                [-1, 1],
              ].map(([a, b]) => {
                // prettier-ignore
                const q = [0, 0, 0];
                q[i] = s;
                q[j] = a;
                q[m] = b;
                return V(q[0], q[1], q[2], i);
              });
            vier(...dreh(E, s), e);
          }
        }
        if (k > 0) {
          // edges between the faces across i and across j, running along m
          for (let m = 0; m < 3; m++) {
            const i = (m + 1) % 3,
              j = (m + 2) % 3;
            for (const a of [-1, 1])
              for (const b of [-1, 1]) {
                const E = [
                  [-1, i],
                  [1, i],
                  [1, j],
                  [-1, j],
                ].map(([c, f]) => {
                  // prettier-ignore
                  const q = [0, 0, 0];
                  q[m] = c;
                  q[i] = a;
                  q[j] = b;
                  const v = V(q[0], q[1], q[2], f);
                  v.u = [v.p[m], f * 0.004];
                  return v;
                });
                vier(...dreh(E, -a * b), e, e.kante);
              }
          }
          for (const a of [-1, 1])
            for (const b of [-1, 1])
              for (const c of [-1, 1]) {
                const E = [0, 1, 2].map(i => V(a, b, c, i));
                if (a * b * c > 0) tri(E[0], E[1], E[2], e, e.kante);
                else tri(E[0], E[2], E[1], e, e.kante);
              }
        }
        return S;
      },
      profil(st, ax, a0, a1, poly, x = {}) {
        const e = stoff(st),
          // the outline's two directions and the way it is pushed, right-handed
          [e1, e2, e3] = ax === 'x' ? [[0, 1, 0], [0, 0, 1], [1, 0, 0]] : ax === 'y' ? [[0, 0, 1], [1, 0, 0], [0, 1, 0]] : [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; // prettier-ignore
        let P = poly.map(p => (ax === 'y' ? [p[1], p[0]] : [p[0], p[1]]));
        if (flaeche2(P) < 0) P = P.slice().reverse();
        const n = P.length,
          lo = min(a0, a1),
          hi = max(a0, a1),
          k = min(x.k ?? 0.003, (hi - lo) * 0.45),
          at = (p, a) => [0, 1, 2].map(c => e1[c] * p[0] + e2[c] * p[1] + e3[c] * a),
          N2 = P.map((p, i) => {
            const q = P[(i + 1) % n],
              l = hypot(q[0] - p[0], q[1] - p[1]) || 1;
            return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
          }),
          // the outline drawn in by k
          Q = P.map((p, i) => {
            const a = N2[(i + n - 1) % n],
              b = N2[i],
              s = [a[0] + b[0], a[1] + b[1]],
              l = max(0.35, (s[0] * s[0] + s[1] * s[1]) / 2);
            return [p[0] - (s[0] / l) * k, p[1] - (s[1] / l) * k];
          });
        let u = 0;
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n,
            l = hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]);
          if (l < 1e-7) continue;
          // soft where the outline is round, sharp at its corners
          const nn = (c, d) => {
              const a = N2[c],
                b = N2[d];
              return a[0] * b[0] + a[1] * b[1] > 0.72 ? eins(at([a[0] + b[0], a[1] + b[1]], 0)) : at(N2[i], 0);
            },
            na = nn((i + n - 1) % n, i),
            nb = nn(i, j),
            quer_ = x.quer, // the texture across the push, not along it
            U = (w, a) => (quer_ ? [w, a] : [a, w]),
            v = (p, a, m, w) => ({ p: at(p, a), n: m, u: U(w, a) });
          vier(
            v(P[i], lo + k, na, u),
            v(P[j], lo + k, nb, u + l),
            v(P[j], hi - k, nb, u + l),
            v(P[i], hi - k, na, u),
            e
          );
          if (k > 0)
            for (const [a, b, m] of [
              [hi - k, hi, e3],
              [lo + k, lo, mal(e3, -1)],
            ]) {
              // prettier-ignore
              const A = v(P[i], a, na, u),
                B = v(P[j], a, nb, u + l),
                C = { p: at(Q[j], b), n: m, u: U(u + l, a + 0.004) },
                D = { p: at(Q[i], b), n: m, u: U(u, a + 0.004) };
              if (b > a) vier(A, B, C, D, e, e.kante);
              else vier(B, A, D, C, e, e.kante);
            }
          u += l;
        }
        if (x.offen) return S;
        const E = ohren(k > 0 ? Q : P),
          R = k > 0 ? Q : P,
          B = [min(...P.map(p => p[0])), max(...P.map(p => p[0])), min(...P.map(p => p[1])), max(...P.map(p => p[1]))],
          breit = B[1] - B[0] >= B[3] - B[2],
          uv = p => (breit ? [p[0], p[1]] : [p[1], p[0]]);
        for (const [a, m] of [
          [hi, e3],
          [lo, mal(e3, -1)],
        ])
          // prettier-ignore
          for (const [i, j, l] of E) {
            const w = [i, j, l].map(q => ({ p: at(R[q], a), n: m, u: uv(R[q]) }));
            if (a === hi) tri(w[0], w[1], w[2], e);
            else tri(w[0], w[2], w[1], e);
          }
        return S;
      },
      // profile [[r, z, sharp?] …] from below; von, bis: a part of the round in degrees
      dreh(st, c, P, x = {}) {
        const e = stoff(st),
          w = achse(x.ax || 'z'),
          [e1, e2] = x.von2 ? x.von2 : quer(w),
          rm = max(...P.map(p => p[0])),
          a0 = ((x.von ?? 0) * PI) / 180,
          a1 = ((x.bis ?? 360) * PI) / 180,
          n = max(
            3,
            round(
              (x.seg || (rm > 0.25 ? 32 : rm > 0.12 ? 26 : rm > 0.05 ? 18 : rm > 0.018 ? 12 : 8)) * ((a1 - a0) / TAU)
            )
          ),
          ST = [];
        for (let i = 0; i + 1 < P.length; i++) {
          const dr = P[i + 1][0] - P[i][0],
            dz = P[i + 1][1] - P[i][1],
            l = hypot(dr, dz) || 1;
          ST.push([dz / l, -dr / l]);
        }
        const nn = (i, q) => {
          const a = ST[i],
            b = ST[q ? i + 1 : i - 1];
          if (!b || P[i + q][2] || a[0] * b[0] + a[1] * b[1] < 0.5) return a;
          const s = [a[0] + b[0], a[1] + b[1]],
            l = hypot(...s) || 1;
          return [s[0] / l, s[1] / l];
        };
        const D = Array.from({ length: n + 1 }, (_, k) => {
          const f = a0 + ((a1 - a0) * k) / n;
          return plus(mal(e1, cos(f)), e2, sin(f));
        });
        let v = 0;
        for (let i = 0; i + 1 < P.length; i++) {
          const [r0, z0] = P[i],
            [r1, z1] = P[i + 1],
            l = hypot(r1 - r0, z1 - z0);
          if (l < 1e-7) continue;
          const n0 = nn(i, 0),
            n1 = nn(i, 1),
            rr = max(r0, r1);
          for (let k = 0; k < n; k++) {
            const pt = (r, z, d, m, s, q) => ({
                p: plus(plus(c, w, z), d, r),
                n: eins(plus(mal(d, m[0]), w, m[1])),
                u: [(a0 + ((a1 - a0) * q) / n) * rr, s],
              }),
              A = pt(r0, z0, D[k], n0, v, k),
              B = pt(r0, z0, D[k + 1], n0, v, k + 1),
              C = pt(r1, z1, D[k + 1], n1, v + l, k + 1),
              F = pt(r1, z1, D[k], n1, v + l, k);
            if (r0 > 1e-6) tri(A, B, C, e);
            if (r1 > 1e-6) tri(A, C, F, e);
          }
          v += l;
        }
        return S;
      },
      zyl(st, c, r, h, x = {}) {
        const r2 = x.r2 ?? r,
          k = max(r, r2) < 0.018 && !(x.k > 0.003) ? 0 : min(x.k ?? 0.002, r * 0.4, r2 * 0.4, h * 0.4),
          P = x.offen ? [[r, 0], [r2, h]] : k > 0 ? [[0, 0], [r - k, 0], [r, k], [r2, h - k], [r2 - k, h], [0, h]] : [[0, 0], [r, 0, 1], [r2, h, 1], [0, h]]; // prettier-ignore
        return S.dreh(st, c, P, x);
      },
      rohr(st, P, r, x = {}) {
        const e = stoff(st),
          L = weg(P, x.biege ?? 3 * r),
          n = x.seg || (r > 0.03 ? 14 : r > 0.012 ? 10 : r > 0.006 ? 7 : 5),
          W = L.map((p, i) => eins(minus(L[min(L.length - 1, i + 1)], L[max(0, i - 1)]))),
          R = [];
        let [e1] = quer(W[0]),
          u = 0;
        L.forEach((p, i) => {
          if (i) u += hypot(...minus(p, L[i - 1]));
          e1 = eins(plus(e1, W[i], -punkt(e1, W[i])));
          const e2 = kreuz(W[i], e1);
          R.push(
            Array.from({ length: n + 1 }, (_, k) => {
              const f = (k / n) * TAU,
                d = plus(mal(e1, cos(f)), e2, sin(f));
              return { p: plus(p, d, r), n: d, u: [u, (k / n) * TAU * r] };
            })
          );
        });
        for (let i = 0; i + 1 < L.length; i++)
          for (let k = 0; k < n; k++) vier(R[i][k], R[i][k + 1], R[i + 1][k + 1], R[i + 1][k], e);
        if (x.zu !== false)
          for (const [i, s] of [
            [0, -1],
            [L.length - 1, 1],
          ]) {
            // prettier-ignore
            const m = mal(W[i], s),
              Z = { p: L[i], n: m, u: [0, 0] };
            for (let k = 0; k < n; k++) {
              const a = { p: R[i][k].p, n: m, u: [r * cos(k), r * sin(k)] },
                b = { p: R[i][k + 1].p, n: m, u: [r * cos(k + 1), r * sin(k + 1)] };
              if (s > 0) tri(Z, a, b, e);
              else tri(Z, b, a, e);
            }
          }
        return S;
      },
      ring(st, c, R, r, x = {}) {
        const e = stoff(st),
          w = achse(x.ax || 'z'),
          [e1, e2] = quer(w),
          a0 = ((x.von ?? 0) * PI) / 180,
          a1 = ((x.bis ?? 360) * PI) / 180,
          n = x.seg || max(8, round((R > 0.12 ? 24 : 16) * ((a1 - a0) / TAU))),
          m = x.seg2 || (r > 0.012 ? 8 : 6),
          p = (i, j) => {
            const a = a0 + ((a1 - a0) * i) / n,
              b = (j / m) * TAU,
              d = plus(mal(e1, cos(a)), e2, sin(a)),
              k = plus(mal(d, cos(b)), w, sin(b));
            return { p: plus(plus(c, d, R), k, r), n: k, u: [a * R, b * r] };
          };
        for (let i = 0; i < n; i++)
          for (let j = 0; j < m; j++) vier(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), e);
        return S;
      },
      // a picture: n is where it looks to: 'v' +y, 'h' −y, 'r' +x, 'l' −x, 'o' up (its top to −y), 'u' up (its top to +x); kipp: leaning back, degrees;
      // teil: [from, to] a stretch of its width (a tape)
      bild(b, c, w, h, x = {}) {
        const e = stoff({ f: 'bild', staub: x.staub, ton: x.ton }),
          SEITE = { v: [[0, 1, 0], [-1, 0, 0], [0, 0, 1]], h: [[0, -1, 0], [1, 0, 0], [0, 0, 1]], r: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], l: [[-1, 0, 0], [0, -1, 0], [0, 0, 1]], o: [[0, 0, 1], [1, 0, 0], [0, 1, 0]], u: [[0, 0, 1], [0, -1, 0], [1, 0, 0]] }; // prettier-ignore
        let [m, q, a] = SEITE[x.n || 'v'];
        if (x.n === 'o')
          [q, a] = [
            [-1, 0, 0],
            [0, -1, 0],
          ]; // read from the front
        if (x.kipp) {
          const cc = cos((x.kipp * PI) / 180),
            s = sin((x.kipp * PI) / 180),
            m0 = m;
          m = plus(mal(m, cc), a, s);
          a = plus(mal(a, cc), m0, -s);
        }
        const B = BILD[b] || BILD.korn,
          f = 0.6,
          t0 = x.teil ? x.teil[0] : 0,
          t1 = x.teil ? x.teil[1] : 1,
          U0 = [(B[0] + B[2] * t0 + f) / N, (B[0] + B[2] * t1 - f) / N],
          U = um ? [U0[1], U0[0]] : U0,
          V = [1 - (B[1] + B[3] - f) / N, 1 - (B[1] + f) / N],
          P = (s, t_) => plus(plus(c, q, (s * w) / 2), a, (t_ * h) / 2);
        if (x.rund) {
          const n = 20,
            Z = { p: c, n: m, u: [(U[0] + U[1]) / 2, (V[0] + V[1]) / 2] },
            R = Array.from({ length: n + 1 }, (_, k) => {
              const g = (k / n) * TAU;
              return {
                p: P(cos(g), sin(g)),
                n: m,
                u: [Z.u[0] + (cos(g) * (U[1] - U[0])) / 2.04, Z.u[1] + (sin(g) * (V[1] - V[0])) / 2.04],
              };
            });
          const vorn = punkt(kreuz(minus(R[0].p, c), minus(R[1].p, c)), m) > 0;
          for (let k = 0; k < n; k++) vorn ? tri(Z, R[k], R[k + 1], e) : tri(Z, R[k + 1], R[k], e);
          return S;
        }
        const E = [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]].map(([s, t_, i, j]) => ({ p: P(s, t_), n: m, u: [U[i], V[j]] })), // prettier-ignore
          vorn = punkt(kreuz(minus(E[1].p, E[0].p), minus(E[2].p, E[0].p)), m) > 0;
        if (vorn) vier(...E, e);
        else vier(E[0], E[3], E[2], E[1], e);
        return S;
      },

      // a picture on a flat outline: [[a, b] …] in the plane across ax at a0, the picture laid over the box q = [a0, a1, b0, b1]; dir: +1 | −1 where it looks
      flaeche(b, ax, at_, poly, q, dir_ = 1, x = {}) {
        const e = stoff({ f: 'bild', staub: x.staub ?? 0, ton: x.ton }),
          B = BILD[b],
          P3 = p => (ax === 'x' ? [at_, p[0], p[1]] : ax === 'y' ? [p[0], at_, p[1]] : [p[0], p[1], at_]),
          m = ax === 'x' ? [dir_, 0, 0] : ax === 'y' ? [0, dir_, 0] : [0, 0, dir_],
          V = poly.map(p => ({
            p: P3(p),
            n: m,
            u: [
              // (never beyond the picture: its neighbours on the sheet are labels and scales)
              (B[0] + 0.6 + min(1, max(0, (p[0] - q[0]) / (q[1] - q[0]))) * (B[2] - 1.2)) / N,
              1 - (B[1] + 0.6 + (1 - min(1, max(0, (p[1] - q[2]) / (q[3] - q[2])))) * (B[3] - 1.2)) / N,
            ],
          }));
        const Q = flaeche2(poly) < 0 ? poly.slice().reverse() : poly,
          W = flaeche2(poly) < 0 ? V.slice().reverse() : V;
        for (const [i, j, l] of ohren(Q)) {
          const vorn = punkt(kreuz(minus(W[j].p, W[i].p), minus(W[l].p, W[i].p)), m) > 0;
          if (vorn) tri(W[i], W[j], W[l], e);
          else tri(W[i], W[l], W[j], e);
        }
        return S;
      },

      // ---------------------------------------------------------------- what every machine has ----------------------------------------------------------------
      schraube(c, ax, r = 0.008, h = 0.006, st = 'zink') {
        const w = achse(ax),
          e = stoff(st),
          [e1, e2] = quer(w),
          D = Array.from({ length: 7 }, (_, k) => plus(mal(e1, cos((k * PI) / 3)), e2, sin((k * PI) / 3))),
          Z = { p: plus(c, w, h), n: w, u: [0, 0] };
        for (let k = 0; k < 6; k++) {
          const n = eins(plus(D[k], D[k + 1])),
            P = (d, z, m) => ({ p: plus(plus(c, d, r), w, z), n: m, u: [z, k * r] });
          vier(P(D[k], 0, n), P(D[k + 1], 0, n), P(D[k + 1], h, n), P(D[k], h, n), e);
          tri(Z, P(D[k], h, w), P(D[k + 1], h, w), e);
        }
        return S;
      },
      // a round grip on the end of a rod; ax points away from what it belongs to
      knauf(c, ax, r = 0.018, st = 'kunst') {
        return S.dreh(st, c, [[0, 0], [r * 0.45, 0], [r * 0.5, r * 0.5], [r, r * 1.2], [r * 0.92, r * 1.9], [r * 0.5, r * 2.35], [0, r * 2.45]], { ax, seg: 12 }); // prettier-ignore
      },
      // a handle of a tool: turned beech or plastic, polished where the hand goes
      griff(st, a, b, r = 0.014) {
        const w = eins(minus(b, a)),
          l = hypot(...minus(b, a));
        return S.dreh(st, a, [[0, 0], [r * 0.7, 0], [r * 0.85, l * 0.08], [r, l * 0.35], [r * 0.95, l * 0.7], [r * 1.12, l * 0.9], [r * 0.8, l], [0, l]], { ax: w, seg: 10 }); // prettier-ignore
      },
      handrad(c, ax, R = 0.09, x = {}) {
        const w = achse(ax),
          [e1, e2] = quer(w);
        S.ring(x.st || 'chrom', c, R, 0.009, { ax, seg: 22, seg2: 6 });
        S.zyl('schwarz', plus(c, w, -0.018), 0.02, 0.034, { ax, seg: 10 });
        for (let i = 0; i < 3; i++) {
          const f = (i * TAU) / 3 + 0.4,
            d = plus(mal(e1, cos(f)), e2, sin(f));
          S.rohr('schwarz', [plus(c, d, 0.015), plus(c, d, R - 0.004)], 0.006, { seg: 6, zu: false });
        }
        if (x.griff !== false) {
          const d = plus(mal(e1, cos(1.1)), e2, sin(1.1)),
            p = plus(c, d, R);
          S.griff(x.gst || 'kunst', plus(p, w, 0.006), plus(p, w, 0.07), 0.011);
        }
        return S;
      },
      // an electric motor: cooling ribs, the fan's cover at its back, a box for the wires; ax points to the shaft
      motor(c, ax, r = 0.09, l = 0.26, x = {}) {
        const st = x.st || 'blaugrau',
          w = achse(ax),
          [e1, e2] = quer(w),
          at = (u, v, z) => plus(plus(plus(c, e1, u), e2, v), w, z);
        S.dreh(st, c, [[0, 0], [r * 0.82, 0], [r * 0.9, 0.012], [r * 0.9, l * 0.2, 1], [r * 0.86, l * 0.2, 1], [r * 0.86, l * 0.86, 1], [r * 0.93, l * 0.86, 1], [r * 0.93, l * 0.96], [r * 0.7, l], [0, l]], { ax, seg: 20 }); // prettier-ignore
        const n = x.rippen ?? 16;
        for (let i = 0; i < n; i++) {
          const f = (i / n) * TAU,
            d = plus(mal(e1, cos(f)), e2, sin(f)),
            q = plus(mal(e1, -sin(f)), e2, cos(f)),
            e = stoff(st),
            a = 0.0022,
            P = (s, rr, z, m) => ({ p: plus(plus(plus(c, d, rr), q, s * a), w, z), n: m, u: [z, rr] });
          for (const s of [-1, 1]) {
            const m = mal(q, s),
              E = [
                P(s, r * 0.84, l * 0.21, m),
                P(s, r, l * 0.21, m),
                P(s, r, l * 0.85, m),
                P(s, r * 0.84, l * 0.85, m),
              ];
            if (s > 0) vier(E[0], E[3], E[2], E[1], e);
            else vier(...E, e);
          }
          vier(P(-1, r, l * 0.21, d), P(1, r, l * 0.21, d), P(1, r, l * 0.85, d), P(-1, r, l * 0.85, d), e, e.kante);
        }
        // shaft end, box for the wires
        S.zyl('blank', plus(c, w, l), r * 0.16, x.welle ?? 0.03, { ax, seg: 10 });
        if (x.kasten !== false) {
          const up = x.oben || (abs(w[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1]),
            sd = kreuz(up, w),
            m = plus(plus(c, up, r * 0.95 + 0.022), w, l * 0.52),
            E = [-1, 1].flatMap(i => [-1, 1].map(j => [i, j])),
            e = stoff('dunkel');
          void E;
          S.quader(e, m, sd, up, w, r * 0.5, 0.026, l * 0.2);
          S.rohr('kabel', [plus(plus(m, sd, r * 0.45), up, -0.004), plus(plus(m, sd, r * 0.62), up, -0.006)], 0.009, {
            seg: 6,
          });
        }
        void at;
        return S;
      },
      // a box in any direction: its middle, three directions, three half sizes
      quader(st, m, a, b, c, ha, hb, hc) {
        const e = st.c ? st : stoff(st),
          D = [a, b, c].map(eins),
          H = [ha, hb, hc];
        for (let i = 0; i < 3; i++) {
          const j = (i + 1) % 3,
            k = (i + 2) % 3;
          for (const s of [-1, 1]) {
            const n = mal(D[i], s),
              E = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => ({ p: plus(plus(plus(m, D[i], s * H[i]), D[j], u * H[j]), D[k], v * H[k]), n, u: [u * H[j], v * H[k]] })), // prettier-ignore
              vorn = punkt(kreuz(minus(E[1].p, E[0].p), minus(E[2].p, E[0].p)), n) > 0;
            if (vorn) vier(...E, e);
            else vier(E[0], E[3], E[2], E[1], e);
          }
        }
        return S;
      },
      // the switch on its box: green to start, red to stop; looks to +y (turn it with S.in)
      schalter(c, x = {}) {
        const [a, b, z] = c;
        S.kasten('kunst', a - 0.045, a + 0.045, b - 0.05, b, z - 0.065, z + 0.065, { k: 0.006 });
        S.bild('schalter', [a, b + 0.0012, z], 0.076, 0.114);
        S.zyl('kunst', [a, b, z + 0.024], 0.013, 0.007, { ax: 'y', seg: 12 });
        S.zyl(x.an ? 'lampegruen' : { f: 'kunst', hex: 0x2f9e52 }, [a, b + 0.005, z + 0.024], 0.0105, 0.006, {
          ax: 'y',
          seg: 12,
        });
        S.zyl('kunstrot', [a, b, z - 0.024], 0.0135, 0.014, { ax: 'y', seg: 12 });
        return S;
      },
      // the emergency stop: a red mushroom on yellow; looks to +y
      notaus(c, x = {}) {
        const [a, b, z] = c;
        S.kasten('kunstgelb', a - 0.036, a + 0.036, b - 0.045, b, z - 0.036, z + 0.036, { k: 0.005 });
        S.bild('notaus', [a, b + 0.0012, z], 0.066, 0.066);
        S.dreh('kunstrot', [a, b, z], [[0.009, 0], [0.009, 0.012], [0.02, 0.014], [0.0215, 0.02], [0.018, 0.0275], [0, 0.0295]], { ax: 'y', seg: 14 }); // prettier-ignore
        void x;
        return S;
      },
      // a cable from a to b that hangs, and a coil or a plug where it ends
      kabel(P, x = {}) {
        return S.rohr(x.st || 'kabel', P, x.r || 0.0055, { seg: 5, biege: x.biege ?? 0.08, zu: false });
      },
      ringe(c, R, n = 4, st = 'kabel') {
        const z = zufall(n * 7 + round(R * 100));
        for (let i = 0; i < n; i++)
          S.ring(
            st,
            [c[0] + (z() - 0.5) * 0.03, c[1] + (z() - 0.5) * 0.03, c[2] + 0.006 + floor(i / 2) * 0.01],
            R * (0.86 + z() * 0.22),
            0.0055,
            { seg: 18, seg2: 5 }
          );
        return S;
      },
      stecker(c, w = 0, st = 'kunst') {
        return S.in({ t: c, r: ['z', w] }, () => {
          S.dreh(st, [0, 0, 0.021], [[0, 0], [0.008, 0], [0.011, 0.03], [0.0195, 0.036], [0.0205, 0.056], [0.0195, 0.06], [0, 0.06]], { ax: 'x', seg: 12 }); // prettier-ignore
          for (const s of [-1, 1]) S.zyl('chrom', [0.06, s * 0.0095, 0.021], 0.0024, 0.019, { ax: 'x', seg: 6 });
        });
      },
      // a foot one can turn: plate, thread, nut
      fuss(x, y, z = 0.07, r = 0.032) {
        S.zyl('gummi', [x, y, 0], r, 0.012, { seg: 12, k: 0 });
        S.zyl('zink', [x, y, 0.012], r * 0.55, 0.008, { seg: 8, k: 0 });
        S.zyl('zink', [x, y, 0.02], 0.007, max(0.01, z - 0.02), { seg: 6, offen: true });
        S.schraube([x, y, z - 0.012], 'z', 0.013, 0.009);
        return S;
      },
      // a castor; w: the way it looks, stopp: with a brake
      rolle(x, y, z = 0.12, w = 0, stopp = false) {
        const r = z * 0.42;
        return S.in({ t: [x, y, 0], r: ['z', w] }, () => {
          S.zyl('gummi', [-0.0, -0.016, r], r, 0.032, { ax: 'y', seg: 16, k: 0.006 });
          S.zyl('kunstgrau', [0, -0.0175, r], r * 0.62, 0.035, { ax: 'y', seg: 12 });
          for (const s of [-1, 1])
            S.profil('zink', 'y', s * 0.022 - 0.0015, s * 0.022 + 0.0015, [[-0.014, r - 0.012], [0.014, r - 0.012], [0.04, z - 0.02], [0.04, z - 0.008], [-0.022, z - 0.008], [-0.022, z - 0.02]], { k: 0 }); // prettier-ignore
          S.kasten('zink', -0.03, 0.045, -0.032, 0.032, z - 0.008, z, { k: 0.001 });
          if (stopp) S.kasten('kunstrot', 0.03, 0.075, -0.012, 0.012, z * 0.62, z * 0.62 + 0.012, { k: 0.002 });
        });
      },
      // a circular saw blade: teeth, gullets, a flange; its middle, the axis it turns on
      saegeblatt(c, ax, r, n = 40, x = {}) {
        const w = achse(ax),
          [e1, e2] = quer(w),
          e = stoff(x.st || 'klinge'),
          d = (x.d || 0.0026) / 2,
          P = [];
        for (let i = 0; i < n; i++) {
          const f = (i / n) * TAU,
            g = TAU / n;
          P.push([r, f], [r * 0.985, f + g * 0.3], [r - r * 0.055, f + g * 0.55], [r - r * 0.05, f + g * 0.9]);
        }
        const D = P.map(([q, f]) => plus(plus(c, e1, q * cos(f)), e2, q * sin(f)));
        for (const s of [-1, 1]) {
          const m = mal(w, s),
            Z = { p: plus(c, m, d), n: m, u: [0, 0] };
          for (let i = 0; i < D.length; i++) {
            const j = (i + 1) % D.length,
              A = { p: plus(D[i], m, d), n: m, u: [P[i][1] * r * 0.6, P[i][0]] },
              B = { p: plus(D[j], m, d), n: m, u: [(j ? P[j][1] : TAU) * r * 0.6, P[j][0]] };
            Z.u = [(A.u[0] + B.u[0]) / 2, 0];
            if (s > 0) tri(Z, A, B, e);
            else tri(Z, B, A, e);
          }
          S.zyl('stahl', plus(c, m, d), r * 0.24, 0.006, { ax: m, seg: 16 });
          S.schraube(plus(c, m, d + 0.006), m, r * 0.1, 0.009);
        }
        return S;
      },
      // an endless belt round points: outline [[a, b] …] in the plane across ax, its width from a0 to a1
      band(st, ax, a0, a1, poly, x = {}) {
        return S.profil(st, ax, a0, a1, poly, Object.assign({ k: 0, offen: true, quer: true }, x));
      },
      // chips lying about: n of them round c within R (or a rectangle [rx, ry]); level surface at c[2]
      spaene(c, R, n = 60, x = {}) {
        if (!liegt && c[2] < 0.02) return S;
        const z = zufall(x.saat ?? saat++ * 31 + n),
          rx = Array.isArray(R) ? R[0] : R,
          ry = Array.isArray(R) ? R[1] : R,
          A = stoff('span'),
          B = stoff('spandunkel');
        for (let i = 0; i < n; i++) {
          let u, v;
          if (Array.isArray(R)) [u, v] = [(z() * 2 - 1) * rx, (z() * 2 - 1) * ry];
          else {
            const q = rx * sqrt(z()) * (0.35 + 0.65 * z()),
              f = z() * TAU;
            [u, v] = [q * cos(f), q * sin(f)];
          }
          const l = 0.003 + z() * z() * (x.gross ?? 0.016),
            b = 0.0015 + z() * 0.003,
            w = z() * TAU,
            k = (z() - 0.5) * 0.5,
            m = [c[0] + u, c[1] + v, c[2] + 0.0012 + z() * 0.002],
            a = [cos(w) * l, sin(w) * l, k * l * 0.6],
            q = [-sin(w) * b, cos(w) * b, 0],
            nn = eins([-k * 0.5 * cos(w), -k * 0.5 * sin(w), 1]),
            P = (s, t_) => ({ p: plus(plus(m, a, s), q, t_), n: nn, u: [s * l + i, t_ * b], g: 0.85 + 0.3 * z() });
          vier(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), z() < 0.3 ? B : A);
        }
        return S;
      },
      // a heap of sawdust running out flat
      haufen(c, R, h, x = {}) {
        if (!liegt && c[2] < 0.02) return S;
        const z = zufall(x.saat ?? saat++ * 17 + 5),
          e = stoff('span'),
          n = x.seg || 20,
          m = 4,
          F = [z() * 6, z() * 6, z() * 6],
          sx = x.sx || 1,
          sy = x.sy || 1,
          H = (q, f) =>
            h * (1 - q * q) ** 1.5 * (1 + q * (0.22 * sin(f * 3 + F[0]) + 0.12 * sin(f * 5 + F[1] + q * 4))), // (at its top one height, whatever the direction)
          RR = f => R * (1 + 0.16 * sin(f * 2 + F[2]) + 0.1 * sin(f * 5 + F[0]) + 0.05 * sin(f * 9 + F[1])),
          p = (i, j) => {
            const f = (i / n) * TAU,
              q = j / m,
              r = RR(f) * q;
            return [
              c[0] + cos(f) * r * sx,
              c[1] + sin(f) * r * sy,
              c[2] + max(0.0008, H(q, f)) - (j === m ? 0.002 : 0),
            ];
          },
          nor = (i, j) => {
            const a = p(i, max(0, j - 1)),
              b = p(i, min(m, j + 1)),
              d = p(i + 0.5, max(0.2, j)),
              g = p(i - 0.5, max(0.2, j));
            const v = kreuz(minus(b, a), minus(d, g));
            return eins(v[2] < 0 ? mal(v, -1) : v);
          },
          V = (i, j) => {
            const q = p(i, j);
            return {
              p: q,
              n: j ? nor(i, j) : [0, 0, 1],
              u: [q[0], q[1]],
              g: 0.92 + 0.12 * ((i * 7 + j * 3) % 5) * 0.25,
              a: (ART.span + [0, 0, 0, 0.36, 0.94][j]) / 16, // towards its edge grain by grain
            };
          };
        for (let i = 0; i < n; i++)
          for (let j = 0; j < m; j++) {
            if (j) vier(V(i, j), V(i, j + 1), V(i + 1, j + 1), V(i + 1, j), e);
            else tri(V(i, 0), V(i, 1), V(i + 1, 1), e);
          }
        // its edge runs out into single chips
        const k = min(40, round(R * 130 * max(sx, sy)));
        for (let i = 0; i < k; i++) {
          const f = z() * TAU,
            r = RR(f) * (0.9 + 0.55 * z() * z()),
            c1 = c[0] + cos(f) * r * sx,
            c2 = c[1] + sin(f) * r * sy,
            l = 0.004 + 0.012 * z() * z(),
            b = 0.002 + 0.004 * z(),
            w = z() * TAU,
            P = (s, t_) => ({
              p: [
                c1 + cos(w) * l * s - sin(w) * b * t_,
                c2 + sin(w) * l * s + cos(w) * b * t_,
                c[2] + 0.0014 + 0.0004 * (i % 4),
              ],
              n: [0, 0, 1],
              u: [s * l + i, t_ * b],
              g: 0.8 + 0.35 * z(),
            });
          vier(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), e);
        }
        return S;
      },
      fertig() {
        return T.filter(q => q.pos.length).map(q => {
          const a = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
          for (let i = 0; i < q.pos.length; i += 3)
            for (let c = 0; c < 3; c++) {
              a[2 * c] = min(a[2 * c], q.pos[i + c]);
              a[2 * c + 1] = max(a[2 * c + 1], q.pos[i + c]);
            }
          return {
            name: q.name,
            los: q.los,
            stoff: q.stoff,
            pos: new Float32Array(q.pos),
            nor: new Float32Array(q.nor),
            uv: new Float32Array(q.uv),
            col: new Float32Array(q.col),
            a: a.map(v => round(v * 1e4) / 1e4),
          };
        });
      },
      dreiecke: () => T.reduce((s, q) => s + q.pos.length / 9, 0),
    };
    return S;
  }

  // roughly what a piece weighs before the whole is brought to its true weight: solid where it is small, a skin of 8 mm where it is a housing
  const DICHTE = {
    alu: 2700,
    gummi: 1200,
    kunst: 1100,
    holz: 650,
    tuch: 200,
    span: 200,
    bild: 800,
    schleif: 1500,
    pappe: 500,
    schlauch: 400,
  };
  function schwer(q) {
    let v = 0,
      f = 0;
    const p = q.pos;
    for (let i = 0; i < p.length; i += 9) {
      const ax = p[i + 3] - p[i],
        ay = p[i + 4] - p[i + 1],
        az = p[i + 5] - p[i + 2],
        bx = p[i + 6] - p[i],
        by = p[i + 7] - p[i + 1],
        bz = p[i + 8] - p[i + 2],
        nx = ay * bz - az * by,
        ny = az * bx - ax * bz,
        nz = ax * by - ay * bx;
      v += (p[i] * nx + p[i + 1] * ny + p[i + 2] * nz) / 6;
      f += Math.hypot(nx, ny, nz) / 2;
    }
    const art = Math.floor(q.col[3] * 16 + 1e-6),
      name = Object.keys(ART).find(k => ART[k] === art);
    return Math.max(1e-4, Math.min(Math.abs(v), f * 0.008)) * (DICHTE[name] || 7800);
  }
  // the collected shapes as parts of gbau/gb_bau.js: one per named piece – whoever does not know `mw` sees its box.
  // phase(name) → 1, 2 …: when it is set; kg: what the whole weighs, shared out among the pieces
  function inTeile(K, S, phase, kg) {
    const L = S.fertig(),
      G = kg ? L.map(schwer) : [],
      sum = G.reduce((s, v) => s + v, 0);
    L.forEach((q, i) => {
      if (phase) K.phase(phase(q.name));
      K.teil(q.name, q.los || undefined);
      const n0 = K.P.length,
        [x0, x1, y0, y1, z0, z1] = q.a;
      K.box(
        q.los ? `vsb:${q.los}:${q.stoff}` : q.stoff,
        x0,
        max(x1, x0 + 0.002),
        y0,
        max(y1, y0 + 0.002),
        z0,
        max(z1, z0 + 0.002),
        null
      );
      const p = K.P[n0];
      if (p) Object.assign(p, { t: 'stein', ax: 'z', mw: q, P: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], a0: z0, a1: z1 }); // prettier-ignore
      if (p && kg) p.kg = (kg * G[i]) / sum;
    });
  }
  return { ART, STOFF, BILD, N, sammler, inTeile, rund, zufall, rgb };
})();
