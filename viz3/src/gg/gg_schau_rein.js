// ===================== echt-bauen „schau“: where the material lies, who fetches, carries, sets and fixes which part when (GGSCHREIN, pure) =====================
// Falko, 22.12.2026: „… auch zeigen wie die Spielfigur oder Helfer samt Material und Vorbereitung das ganze Stück für Stück gut dokumentiert
// umsetzen.“ A WERKPLAN (docs/plans/auftraege/echt-bauen.md) says what is done in which order; this module turns each of its steps into a
// screenplay in which every person and every moving part has its place at every moment:
//   plane(W, { frei })          the site: measures of all parts, stacks on free ground (used from the top down), a grid for the ways
//   drehbuch(P, i, start)       step i: ways round everything that stands, picking up, carrying (heavy or long: two), setting, the handles of
//                               the plan, the same part again and again as a series – in natural time, with the map to the shorter film time
//   stand(P, D, t, S)           where everybody and everything is at the natural time t (no new objects)
//   aufgaben(P, D)              the same step for somebody who builds along: what to fetch, where to set it, what to do there
//   blick(P, D, …)              from where one sees it best
// All in the building's own frame (x along the front, y towards the front, z up, metres); gg/gg_schau_kern.js puts it on the site.
export const GGSCHREIN = (() => {
  // the four of the building team (GRIFF.wer): height for shoulders and hands
  const LEUTE = [
    { id: 'falko', name: 'Falko', h: 1.8 },
    { id: 'christoph', name: 'Christoph', h: 1.79 },
    { id: 'sarah', name: 'Sarah', h: 1.68 },
    { id: 'ronald', name: 'Ronald', h: 1.76 },
  ];
  const RAD = Math.PI / 180,
    ZELL = 0.2, // the grid of the ways
    KOERPER = 0.24, // half a person's width
    GEH = 1.45, // m/s
    TRAG = 1.2,
    SCHWER = 1.0,
    HOLEN = 1.3, // s to pick up
    SETZEN = 1.7;
  const FILM = [6, 15]; // seconds a step takes in the film
  const TRANSPORT = new Set(['holen', 'tragen', 'setzen', 'legen']);
  const WASSER = new Set(['schuett']); // poured, not carried as a piece
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const glatt = k => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm2 = (x, y) => {
    const l = Math.hypot(x, y);
    return l > 1e-9 ? [x / l, y / l] : [0, 1];
  };
  const azVon = (dx, dy) => Math.atan2(dx, dy) / RAD; // compass: 0 = +y, 90 = +x
  const dreh = (a, b) => {
    let d = (b - a) % 360;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    return d;
  };
  // ---------------------------------------------------------------- rotations [x, y, z, w] ----------------------------------------------------------------
  // the rotation that turns the axes A (three unit vectors) into T
  function achsenQ(A, T) {
    const m = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 3; c++) m[r * 3 + c] = T[0][r] * A[0][c] + T[1][r] * A[1][c] + T[2][r] * A[2][c];
    const t = m[0] + m[4] + m[8];
    let q;
    if (t > 0) {
      const s = Math.sqrt(t + 1) * 2;
      q = [(m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, s / 4];
    } else if (m[0] > m[4] && m[0] > m[8]) {
      const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2;
      q = [s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s];
    } else if (m[4] > m[8]) {
      const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2;
      q = [(m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s, (m[2] - m[6]) / s];
    } else {
      const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2;
      q = [(m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4, (m[3] - m[1]) / s];
    }
    const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
    return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
  }
  function dreheQ(q, v, o) {
    const [x, y, z, w] = q,
      tx = 2 * (y * v[2] - z * v[1]),
      ty = 2 * (z * v[0] - x * v[2]),
      tz = 2 * (x * v[1] - y * v[0]);
    o[0] = v[0] + w * tx + y * tz - z * ty;
    o[1] = v[1] + w * ty + z * tx - x * tz;
    o[2] = v[2] + w * tz + x * ty - y * tx;
    return o;
  }
  // between two rotations (the short way), written into o
  function mischQ(a, b, k, o) {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3],
      s = 1;
    if (d < 0) {
      d = -d;
      s = -1;
    }
    let u = 1 - k,
      v = k;
    if (d < 0.9995) {
      const w = Math.acos(d),
        n = Math.sin(w);
      u = Math.sin(u * w) / n;
      v = Math.sin(v * w) / n;
    }
    v *= s;
    const x = a[0] * u + b[0] * v,
      y = a[1] * u + b[1] * v,
      z = a[2] * u + b[2] * v,
      w = a[3] * u + b[3] * v,
      l = Math.hypot(x, y, z, w) || 1;
    o[0] = x / l;
    o[1] = y / l;
    o[2] = z / l;
    o[3] = w / l;
    return o;
  }
  const naeheQ = (a, b) => Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]);
  // a part looks the same turned by half a turn about its axes: of these four the one nearest to a rotation
  const WENDE = [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];
  function achsenNah(A, T, q0) {
    let best = null,
      bd = -1;
    for (const [s, t] of WENDE) {
      const q = achsenQ(A, [
          [T[0][0] * s, T[0][1] * s, T[0][2] * s],
          [T[1][0] * t, T[1][1] * t, T[1][2] * t],
          [T[2][0] * s * t, T[2][1] * s * t, T[2][2] * s * t],
        ]),
        d = naeheQ(q, q0);
      if (d > bd + 1e-9) {
        bd = d;
        best = q;
      }
    }
    return best;
  }
  const EINS = [0, 0, 0, 1];
  // ---------------------------------------------------------------- the measure of a part ----------------------------------------------------------------
  function ecken(p) {
    const E = [];
    const quader = (x0, x1, y0, y1, z0, z1) => {
      for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) E.push([x, y, z]);
    };
    if (p.t === 'prism') for (const [b, z] of p.poly) for (const a of [p.a0, p.a1]) E.push(p.ax === 'x' ? [a, b, z] : [b, a, z]);
    else if (p.t === 'pipe') {
      const r = Math.max(p.r, p.r2 || 0),
        h = p.len / 2,
        [x, y, z] = p.c;
      if (p.ax === 'x') quader(x - h, x + h, y - r, y + r, z - r, p.half ? z : z + r);
      else if (p.ax === 'y') quader(x - r, x + r, y - h, y + h, z - r, p.half ? z : z + r);
      else quader(x - r, x + r, y - r, y + r, z - h, z + h);
    } else if (p.t === 'ball') {
      const s = p.s || [1, 1],
        v = p.sz || 1;
      quader(p.c[0] - p.r * s[0], p.c[0] + p.r * s[0], p.c[1] - p.r * s[1], p.c[1] + p.r * s[1], p.c[2] - p.r * v, p.c[2] + p.r * v);
    } else if (p.t === 'plane') quader(p.a[0], p.a[1], p.a[2], p.a[3], p.z, p.z + 0.004);
    else if (p.t === 'pflanze') quader(p.c[0] - 0.15, p.c[0] + 0.15, p.c[1] - 0.15, p.c[1] + 0.15, p.c[2], p.c[2] + 0.35 * (p.h || 1));
    else if (p.a) quader(p.a[0], p.a[1], p.a[2], p.a[3], p.a[4], p.a[5]);
    return E;
  }
  function kasten(E) {
    const b = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
    for (const e of E)
      for (let k = 0; k < 3; k++) {
        if (e[k] < b[2 * k]) b[2 * k] = e[k];
        if (e[k] > b[2 * k + 1]) b[2 * k + 1] = e[k];
      }
    return b;
  }
  const inhalt = p => {
    if (p.t === 'box') return (p.a[1] - p.a[0]) * (p.a[3] - p.a[2]) * (p.a[5] - p.a[4]);
    if (p.t === 'pipe') return Math.PI * p.r * (p.r2 || p.r) * p.len * (p.cap ? 1 : 0.12);
    if (p.t === 'ball') return 4.2 * p.r * p.r * p.r * (p.sz || 1);
    if (p.t !== 'prism') return 0.0005;
    let f = 0;
    p.poly.forEach(([b, z], i) => {
      const n = p.poly[(i + 1) % p.poly.length];
      f += b * n[1] - n[0] * z;
    });
    return Math.abs(f / 2) * (p.a1 - p.a0);
  };
  const DICHTE = { holz: 480, bretter: 480, platten: 1200, glas: 2500, stein: 2300, schuett: 1700, blech: 7000, klein: 500 };
  const HOLZ = /^(holz|kvh|moebel|stamm|boden|fassV|fassH|schal|trim|liner)/;
  function lagerVon(T) {
    if (T.lager) return T.lager;
    const m = (T.p[0] && T.p[0].m) || T.m || 'holz';
    if (/glas/.test(m)) return 'glas';
    if (/^(beton|platte|w_stein|klinker|ofenstein)/.test(m)) return 'stein';
    if (/^(kies|erde|sand|mulch|fl_)/.test(m)) return 'schuett';
    if (/^(zink|dach_blech|dach_well|stahl)/.test(m)) return 'blech';
    if (/^dach_/.test(m)) return 'platten';
    if (/^(boden|fass|schal|trim|liner)/.test(m)) return 'bretter';
    return HOLZ.test(m) ? 'holz' : 'klein';
  }
  // → { c centre, a [longest, second, thinnest axis], l their lengths, box, kg, lager }
  function masse(T) {
    const E = T.p.flatMap(ecken),
      box = kasten(E),
      K = [
        [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
        ],
      ];
    for (const p of T.p.slice(0, 8))
      if (p.t === 'prism') {
        let d = [1, 0],
          l = 0;
        p.poly.forEach(([b, z], i) => {
          const n = p.poly[(i + 1) % p.poly.length],
            h = Math.hypot(n[0] - b, n[1] - z);
          if (h > l + 1e-6) {
            l = h;
            d = [(n[0] - b) / h, (n[1] - z) / h];
          }
        });
        const e = p.ax === 'x' ? [1, 0, 0] : [0, 1, 0],
          u = p.ax === 'x' ? [0, d[0], d[1]] : [d[0], 0, d[1]];
        K.push([e, u, kreuz(e, u)]);
      }
    let best = null;
    for (const A of K) {
      const lo = [1e9, 1e9, 1e9],
        hi = [-1e9, -1e9, -1e9];
      for (const e of E)
        for (let k = 0; k < 3; k++) {
          const v = dot(e, A[k]);
          if (v < lo[k]) lo[k] = v;
          if (v > hi[k]) hi[k] = v;
        }
      const l = [0, 1, 2].map(k => hi[k] - lo[k]),
        vol = l.reduce((s, v) => s * Math.max(v, 0.003), 1);
      if (!best || vol < best.vol * 0.97) best = { A, lo, hi, l, vol };
    }
    const o = [0, 1, 2].sort((i, j) => best.l[j] - best.l[i] || i - j),
      c = [0, 0, 0];
    for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) c[i] += (best.A[k][i] * (best.lo[k] + best.hi[k])) / 2;
    const lager = lagerVon(T);
    return {
      c,
      a: o.map(i => best.A[i]),
      l: o.map(i => best.l[i]),
      box,
      kg: T.kg > 0 ? T.kg : T.p.reduce((s, p) => s + inhalt(p), 0) * (DICHTE[lager] || 500),
      lager,
    };
  }
  // ---------------------------------------------------------------- the grid ----------------------------------------------------------------
  function gitter(r, frei) {
    const nx = Math.max(1, Math.ceil((r[1] - r[0]) / ZELL)),
      ny = Math.max(1, Math.ceil((r[3] - r[2]) / ZELL)),
      welt = new Uint8Array(nx * ny);
    for (let j = 0, k = 0; j < ny; j++)
      for (let i = 0; i < nx; i++, k++) if (!frei(r[0] + (i + 0.5) * ZELL, r[2] + (j + 0.5) * ZELL)) welt[k] = 1;
    return { x0: r[0], y0: r[2], nx, ny, welt, lager: new Uint8Array(nx * ny) };
  }
  const zelle = (G, x, y) => {
    const i = Math.floor((x - G.x0) / ZELL),
      j = Math.floor((y - G.y0) / ZELL);
    return i < 0 || j < 0 || i >= G.nx || j >= G.ny ? -1 : j * G.nx + i;
  };
  // every cell whose middle lies in the rectangle widened by rand
  function fuer(G, x0, x1, y0, y1, rand, f) {
    const i0 = Math.max(0, Math.ceil((x0 - rand - G.x0) / ZELL - 0.5)),
      i1 = Math.min(G.nx - 1, Math.floor((x1 + rand - G.x0) / ZELL - 0.5)),
      j0 = Math.max(0, Math.ceil((y0 - rand - G.y0) / ZELL - 0.5)),
      j1 = Math.min(G.ny - 1, Math.floor((y1 + rand - G.y0) / ZELL - 0.5));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * G.nx + i);
  }
  // a part in the way (zu), low enough to step over (nied), or a floor to stand on (hoch)
  function trageEin(F, T, m) {
    const G = F.G;
    for (const p of T.p) {
      const b = p === T.p[0] && T.p.length === 1 ? m.box : kasten(ecken(p)),
        w = b[1] - b[0],
        d = b[3] - b[2];
      if (b[5] <= 0.035) continue;
      if ((T.geh || (b[5] <= 0.42 && m.lager !== 'klein')) && Math.min(w, d) >= 0.09) {
        fuer(G, b[0], b[1], b[2], b[3], 0.012, k => {
          if (b[5] > F.roh[k]) F.roh[k] = b[5];
        });
        F.neu = true;
        if (T.geh) continue;
      }
      if (b[4] > 1.85) continue;
      if (b[5] <= 0.5) {
        fuer(G, b[0], b[1], b[2], b[3], 0.1, k => (F.nied[k] = 1));
        continue;
      }
      if (T.tuer) continue; // a door opens
      if (p.t === 'prism' && Math.min(w, d) > 0.4) {
        // something sloping (a rafter, a brace): only where it hangs low
        const n = 8,
          lang = w > d;
        for (let i = 0; i < n; i++) {
          const q = kasten(schnitt(p, i / n, (i + 1) / n, lang));
          if (q[4] < 1.85 && q[5] > 0.5) fuer(G, q[0], q[1], q[2], q[3], KOERPER, k => (F.zu[k] = 1));
        }
        continue;
      }
      fuer(G, b[0], b[1], b[2], b[3], KOERPER, k => (F.zu[k] = 1));
    }
  }
  // a piece of a sloping prism between the shares k0 and k1 of its horizontal length
  function schnitt(p, k0, k1, lang) {
    const quer = (p.ax === 'x') === lang; // the slope runs across the long side: the whole cross-section
    if (quer) return ecken(p);
    const bs = p.poly.map(q => q[0]),
      lo = Math.min(...bs),
      hi = Math.max(...bs),
      b0 = lo + (hi - lo) * k0,
      b1 = lo + (hi - lo) * k1,
      E = [];
    for (let i = 0; i < p.poly.length; i++) {
      const u = p.poly[i],
        v = p.poly[(i + 1) % p.poly.length];
      for (const b of [b0, b1])
        if ((u[0] - b) * (v[0] - b) <= 0 && Math.abs(v[0] - u[0]) > 1e-9) {
          const z = u[1] + ((v[1] - u[1]) * (b - u[0])) / (v[0] - u[0]);
          for (const a of [p.a0, p.a1]) E.push(p.ax === 'x' ? [a, b, z] : [b, a, z]);
        }
    }
    return E.length ? E : ecken(p);
  }
  // floors: a height counts where it goes on around it (a single footing or a joist is stepped over, not onto)
  function boeden(F) {
    const { nx, ny } = F.G,
      R = F.roh,
      H = F.hoch;
    F.neu = false;
    H.fill(0);
    for (let j = 1, k; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        k = j * nx + i;
        if (!(R[k] > 0.035)) continue;
        let n = 0;
        for (let v = -1; v <= 1; v++)
          for (let u = -1; u <= 1; u++) if ((u || v) && Math.abs(R[k + v * nx + u] - R[k]) < 0.05) n++;
        if (n >= 4) {
          H[k] = R[k];
          F.nied[k] = 0;
        }
      }
    return F;
  }
  // the site before step i
  function feld(P, i) {
    const G = P.G,
      n = G.nx * G.ny,
      F = {
        G,
        zu: new Uint8Array(n),
        nied: new Uint8Array(n),
        roh: new Float32Array(n),
        hoch: new Float32Array(n),
        neu: false,
      };
    for (let k = 0; k < n; k++) F.zu[k] = G.welt[k] | G.lager[k];
    for (const T of P.W.teile) if (stehtVor(P, T.id, i)) trageEin(F, T, P.M.get(T.id));
    return boeden(F);
  }
  const hoehe = (F, x, y) => {
    const k = zelle(F.G, x, y);
    return k < 0 ? 0 : F.hoch[k];
  };
  // the floor under somebody walking: steps are taken smoothly
  const hoeheWeich = (F, x, y) => {
    let s = 0;
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) s += hoehe(F, x + u * 0.12, y + v * 0.12);
    return s / 9;
  };
  const freiBei = (F, x, y) => {
    const k = zelle(F.G, x, y);
    return k >= 0 && !F.zu[k];
  };
  // ---------------------------------------------------------------- ways ----------------------------------------------------------------
  const NB = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, Math.SQRT2],
    [1, -1, Math.SQRT2],
    [-1, 1, Math.SQRT2],
    [-1, -1, Math.SQRT2],
  ];
  // the nearest free cell round a point
  function freieZelle(F, x, y, max = 12) {
    const G = F.G,
      i0 = clamp(Math.floor((x - G.x0) / ZELL), 0, G.nx - 1),
      j0 = clamp(Math.floor((y - G.y0) / ZELL), 0, G.ny - 1);
    let best = -1,
      bd = 1e9;
    for (let r = 0; r <= max; r++) {
      for (let v = -r; v <= r; v++)
        for (let u = -r; u <= r; u++) {
          if (Math.max(Math.abs(u), Math.abs(v)) !== r) continue;
          const i = i0 + u,
            j = j0 + v;
          if (i < 0 || j < 0 || i >= G.nx || j >= G.ny || F.zu[j * G.nx + i]) continue;
          const d = u * u + v * v;
          if (d < bd) {
            bd = d;
            best = j * G.nx + i;
          }
        }
      if (best >= 0) return best;
    }
    return best;
  }
  const mitteVon = (G, k) => [G.x0 + ((k % G.nx) + 0.5) * ZELL, G.y0 + (Math.floor(k / G.nx) + 0.5) * ZELL];
  function sicht(F, a, b, kosten) {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.ceil(d / 0.07));
    for (let i = 0; i <= n; i++) {
      const k = zelle(F.G, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n);
      if (k < 0 || F.zu[k] || (kosten && kosten[k] > 1.5)) return false;
    }
    return true;
  }
  // from a to b round what stands (A* on the grid, then pulled straight and its corners rounded); meide: [{ x, y }] people standing
  function pfad(F, a, b, meide) {
    const G = F.G,
      n = G.nx * G.ny;
    let ks = zelle(G, a[0], a[1]),
      kz = zelle(G, b[0], b[1]);
    if (ks < 0 || F.zu[ks]) ks = freieZelle(F, a[0], a[1]);
    if (kz < 0 || F.zu[kz]) kz = freieZelle(F, b[0], b[1]);
    const gerade = { p: [a, b], geist: true };
    if (ks < 0 || kz < 0) return gerade;
    const kosten = new Float32Array(n);
    for (let j = 0, k = 0; j < G.ny; j++)
      for (let i = 0; i < G.nx; i++, k++) {
        if (F.nied[k]) kosten[k] += 1.2;
        if (i && j && i < G.nx - 1 && j < G.ny - 1 && !F.zu[k]) {
          if (F.zu[k - 1] || F.zu[k + 1] || F.zu[k - G.nx] || F.zu[k + G.nx]) kosten[k] += 0.7;
          if (Math.abs(F.hoch[k] - F.hoch[k - 1]) > 0.05 || Math.abs(F.hoch[k] - F.hoch[k - G.nx]) > 0.05) kosten[k] += 0.3;
        }
      }
    for (const m of meide || [])
      if (Math.hypot(m.x - a[0], m.y - a[1]) > 0.4 && Math.hypot(m.x - b[0], m.y - b[1]) > 0.4)
        fuer(G, m.x, m.x, m.y, m.y, 0.5, k => {
          kosten[k] += 5;
        });
    if (sicht(F, a, b, kosten)) return { p: [a, b] };
    const g = new Float32Array(n).fill(1e9),
      von = new Int32Array(n).fill(-1),
      zi = kz % G.nx,
      zj = Math.floor(kz / G.nx),
      hf = k => Math.hypot((k % G.nx) - zi, Math.floor(k / G.nx) - zj);
    // binary heap of [f, cell]
    const H = [[hf(ks), ks]];
    g[ks] = 0;
    let ok = false;
    while (H.length) {
      const top = H[0],
        last = H.pop();
      if (H.length) {
        let i = 0;
        for (;;) {
          let c = 2 * i + 1;
          if (c >= H.length) break;
          if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++;
          if (H[c][0] >= last[0]) break;
          H[i] = H[c];
          i = c;
        }
        H[i] = last;
      }
      const k = top[1];
      if (k === kz) {
        ok = true;
        break;
      }
      if (top[0] > g[k] + hf(k) + 1e-3) continue;
      const i = k % G.nx,
        j = Math.floor(k / G.nx);
      for (const [u, v, w] of NB) {
        const x = i + u,
          y = j + v;
        if (x < 0 || y < 0 || x >= G.nx || y >= G.ny) continue;
        const q = y * G.nx + x;
        if (F.zu[q] || (u && v && (F.zu[k + u] || F.zu[k + v * G.nx]))) continue;
        const c = g[k] + w * (1 + kosten[q]);
        if (c < g[q] - 1e-6) {
          g[q] = c;
          von[q] = k;
          const e = [c + hf(q), q];
          let h = H.length;
          H.push(e);
          while (h) {
            const o = (h - 1) >> 1;
            if (H[o][0] <= e[0]) break;
            H[h] = H[o];
            h = o;
          }
          H[h] = e;
        }
      }
    }
    if (!ok) return gerade;
    const L = [b];
    for (let k = von[kz]; k >= 0 && k !== ks; k = von[k]) L.push(mitteVon(G, k));
    L.push(a);
    L.reverse();
    // pulled straight …
    const Z = [L[0]];
    for (let i = 0; i < L.length - 1; ) {
      let j = Math.min(L.length - 1, i + 60);
      while (j > i + 1 && !sicht(F, L[i], L[j], kosten)) j--;
      Z.push(L[j]);
      i = j;
    }
    return { p: runde(Z) };
  }
  // … with round corners
  function runde(Z) {
    if (Z.length < 3) return Z;
    const O = [Z[0]];
    for (let i = 1; i < Z.length - 1; i++) {
      const a = Z[i - 1],
        c = Z[i],
        b = Z[i + 1],
        la = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1,
        lb = Math.hypot(b[0] - c[0], b[1] - c[1]) || 1,
        r = Math.min(0.45, la * 0.45, lb * 0.45),
        p = [c[0] + ((a[0] - c[0]) * r) / la, c[1] + ((a[1] - c[1]) * r) / la],
        q = [c[0] + ((b[0] - c[0]) * r) / lb, c[1] + ((b[1] - c[1]) * r) / lb];
      for (let k = 0; k <= 4; k++) {
        const t = k / 4,
          u = 1 - t;
        O.push([u * u * p[0] + 2 * u * t * c[0] + t * t * q[0], u * u * p[1] + 2 * u * t * c[1] + t * t * q[1]]);
      }
    }
    O.push(Z[Z.length - 1]);
    return O;
  }
  function wegAus(pts) {
    const p = [],
      l = [];
    let L = 0;
    for (const q of pts) {
      if (p.length) {
        const d = Math.hypot(q[0] - p[p.length - 1][0], q[1] - p[p.length - 1][1]);
        if (d < 1e-4) continue;
        L += d;
      }
      p.push([q[0], q[1]]);
      l.push(L);
    }
    return { p, l, L };
  }
  // the point at the length s, into o[0], o[1]
  function aufWeg(w, s, o) {
    const n = w.p.length;
    if (n === 1 || s <= 0) {
      o[0] = w.p[0][0];
      o[1] = w.p[0][1];
      return o;
    }
    if (s >= w.L) {
      o[0] = w.p[n - 1][0];
      o[1] = w.p[n - 1][1];
      return o;
    }
    let a = 0,
      b = n - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (w.l[m] <= s) a = m;
      else b = m;
    }
    const k = (s - w.l[a]) / (w.l[b] - w.l[a] || 1);
    o[0] = w.p[a][0] + (w.p[b][0] - w.p[a][0]) * k;
    o[1] = w.p[a][1] + (w.p[b][1] - w.p[a][1]) * k;
    return o;
  }
  // the share of a way walked after t of T seconds: starting and stopping take a moment
  function gang(t, T) {
    if (t <= 0) return 0;
    if (t >= T) return 1;
    const ta = Math.min(0.4, T / 2.2),
      v = 1 / (T - ta);
    return t < ta ? (v * t * t) / (2 * ta) : t > T - ta ? 1 - (v * (T - t) * (T - t)) / (2 * ta) : v * (t - ta / 2);
  }
  // ---------------------------------------------------------------- the material on the site ----------------------------------------------------------------
  // The parts of a class in stacks: what is needed first lies on top and in front. A stack in its own frame: u along, v from behind
  // (0) to the side one stands at (d), z up; → { art, ids, w, d, h, lage: [{ id, u, v, z, a: [axes in u, v, z] }], leisten }
  const AX = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  function stapel(P, ids, art) {
    const M = P.M,
      S = [];
    const lang = art === 'stein' ? 1.6 : 0,
      maxD = { holz: 1.0, bretter: 1.0, platten: 1.3, blech: 1.2, stein: 1.0 }[art] || 1,
      maxH = { holz: 0.55, bretter: 0.5, platten: 0.45, blech: 0.35, stein: 0.45 }[art] || 0.5;
    let q = null,
      reihe = null;
    const neu = () => S.push((q = { art, ids: [], w: 0, d: 0, h: 0.08, lage: [], leisten: true }));
    const zu = () => {
      if (!reihe || !reihe.length) return;
      // a layer: rows of pieces side by side; short ones two or more to a row
      const lmax = Math.max(...reihe.map(id => M.get(id).l[0])),
        spalten = Math.max(1, Math.floor((lang || (lmax < 0.75 ? 1.7 : 0)) / (lmax + 0.05))),
        zeilen = Math.ceil(reihe.length / spalten),
        h = Math.max(...reihe.map(id => M.get(id).l[2]));
      let v = 0;
      for (let z = 0; z < zeilen; z++) {
        const R = reihe.slice(z * spalten, (z + 1) * spalten),
          b = Math.max(...R.map(id => M.get(id).l[1]));
        R.forEach((id, i) => {
          const l = M.get(id).l;
          q.lage.push({ id, u: (i - (spalten - 1) / 2) * (lmax + 0.05), v: v + b / 2, z: q.h + l[2] / 2, a: AX });
          q.ids.push(id);
        });
        v += b + 0.006;
      }
      q.w = Math.max(q.w, spalten * (lmax + 0.05) - 0.05);
      q.d = Math.max(q.d, v);
      q.h += h + 0.002;
      reihe = [];
    };
    // from the last one needed (at the bottom) to the first
    const L = ids.slice().reverse();
    neu();
    reihe = [];
    let v = 0,
      sp = 0,
      lm = 0;
    for (const id of L) {
      const l = M.get(id).l,
        lmax = Math.max(lm, l[0]),
        spalten = Math.max(1, Math.floor((lang || (lmax < 0.75 ? 1.7 : 0)) / (lmax + 0.05)));
      const naechste = Math.ceil((reihe.length + 1) / spalten) * (l[1] + 0.006);
      if (reihe.length && (Math.max(v, naechste) > maxD || (art !== 'stein' && Math.abs(l[2] - M.get(reihe[0]).l[2]) > 0.03 && v > maxD * 0.55))) {
        zu();
        v = 0;
        lm = l[0];
        if (q.h > maxH) neu();
      }
      reihe.push(id);
      lm = Math.max(lm, l[0]);
      sp = Math.max(1, Math.floor((lang || (lm < 0.75 ? 1.7 : 0)) / (lm + 0.05)));
      v = reihe.length % sp === 1 || sp === 1 ? v + l[1] + 0.006 : v;
    }
    zu();
    return S.filter(s => s.ids.length);
  }
  // panes and window sashes upright in a rack, the first one needed in front
  function gestell(P, ids) {
    const S = [];
    for (let i = 0; i < ids.length; i += 14) {
      const T = ids.slice(i, i + 14),
        q = { art: 'glas', ids: T, w: 0, d: 0.35, h: 0, lage: [], leisten: true, bock: true };
      let v = 0.3 + T.reduce((s, id) => s + Math.max(0.012, P.M.get(id).l[2]) + 0.035, 0);
      q.d = v + 0.05;
      const n = 0.15,
        c = Math.cos(n),
        s = Math.sin(n);
      for (const id of T) {
        const l = P.M.get(id).l,
          dick = Math.max(0.012, l[2]);
        v -= dick / 2;
        // standing on its long side, leaning back a little
        q.lage.push({
          id,
          u: 0,
          v: v - (l[1] / 2) * s,
          z: 0.09 + (l[1] / 2) * c,
          a: [
            [1, 0, 0],
            [0, -s, c],
            [0, -c, -s],
          ],
        });
        v -= dick / 2 + 0.035;
        q.w = Math.max(q.w, l[0]);
        q.h = Math.max(q.h, 0.09 + l[1]);
      }
      S.push(q);
    }
    return S;
  }
  // what is neither long nor flat: small things on the table, bigger ones standing on the ground as they will stand
  function kleines(P, ids) {
    const S = [],
      M = P.M,
      auf = ids.filter(id => M.get(id).l[0] <= 0.42),
      am = ids.filter(id => M.get(id).l[0] > 0.42);
    if (auf.length) {
      const q = { art: 'tisch', ids: auf, w: 1.5, d: 0.7, h: 0.78, lage: [], tisch: true };
      let u = -0.66,
        v = 0.62,
        b = 0;
      for (const id of auf) {
        const l = M.get(id).l;
        if (u + l[0] > 0.66) {
          u = -0.66;
          v -= b + 0.04;
          b = 0;
        }
        const voll = v - l[1] < 0.02;
        q.lage.push({ id, u: u + l[0] / 2, v: v - l[1] / 2, z: 0.78 + l[2] / 2, a: AX, verdeckt: voll });
        u += l[0] + 0.04;
        b = Math.max(b, l[1]);
      }
      S.push(q);
    }
    for (let i = 0; i < am.length; i += 5) {
      const T = am.slice(i, i + 5),
        q = { art: 'stell', ids: T, w: 0, d: 0, h: 0, lage: [], stell: true };
      let u = 0;
      for (const id of T) {
        const b = M.get(id).box,
          w = b[1] - b[0],
          d = b[3] - b[2],
          h = b[5] - b[4];
        q.lage.push({ id, u: u + w / 2, v: 0, z: h / 2, wie: true, d });
        u += w + 0.15;
        q.d = Math.max(q.d, d);
        q.h = Math.max(q.h, h);
      }
      q.w = u - 0.15;
      for (const l of q.lage) {
        l.u -= q.w / 2;
        l.v = q.d - l.d / 2;
      }
      S.push(q);
    }
    return S;
  }
  function lagere(P) {
    const M = P.M,
      nach = new Map();
    for (const id of P.folge) {
      const m = M.get(id),
        a = m.lager;
      let k = a;
      if (a === 'holz' || a === 'bretter') k = a + (m.l[0] < 0.75 ? ':kurz' : m.l[0] < 1.9 ? ':mittel' : ':lang');
      if (a === 'schuett') {
        const p = (P.T.get(id).p[0] || {}).m || 'erde';
        k = 'schuett:' + p;
      }
      if (!nach.has(k)) nach.set(k, []);
      nach.get(k).push(id);
    }
    const S = [];
    for (const [k, ids] of nach) {
      const art = k.split(':')[0];
      if (art === 'glas') S.push(...gestell(P, ids));
      else if (art === 'klein') S.push(...kleines(P, ids));
      else if (art === 'schuett') S.push({ art, ids, w: 1.5, d: 1.5, h: 0.62, lage: [], haufen: k.slice(8) });
      else S.push(...stapel(P, ids, art));
    }
    if (!S.some(s => s.tisch)) S.push({ art: 'tisch', ids: [], w: 1.5, d: 0.7, h: 0.78, lage: [], tisch: true });
    // the trestles where one saws and marks out
    S.push({ art: 'bock', ids: [], w: 1.7, d: 0.7, h: 0.72, lage: [], saege: true });
    // ---- a place for each: alongside the building with a passage between, on free ground, the big ones first ----
    const B = P.bauH,
      GASSE = 1.75,
      belegt = [],
      SEITEN = [
        { n: [0, 1], t: [1, 0], k: 0, r: B[3], a: B[0], b: B[1] },
        { n: [1, 0], t: [0, 1], k: 0.7, r: B[1], a: B[2], b: B[3] },
        { n: [-1, 0], t: [0, 1], k: 0.7, r: -B[0], a: B[2], b: B[3] },
        { n: [0, -1], t: [1, 0], k: 1.6, r: -B[2], a: B[0], b: B[1] },
      ];
    const rechteck = (s, along, r, q, rand) => {
      // the footprint: from the near edge r outwards
      const u0 = along - q.w / 2 - rand,
        u1 = along + q.w / 2 + rand,
        v0 = r - rand,
        v1 = r + q.d + rand;
      return s.t[0]
        ? [u0, u1, s.n[1] > 0 ? v0 : -v1, s.n[1] > 0 ? v1 : -v0]
        : [s.n[0] > 0 ? v0 : -v1, s.n[0] > 0 ? v1 : -v0, u0, u1];
    };
    const passt = (R, streng) => {
      let ok = R[0] > P.G.x0 && R[2] > P.G.y0 && R[1] < P.G.x0 + P.G.nx * ZELL && R[3] < P.G.y0 + P.G.ny * ZELL;
      if (!ok) return false;
      if (streng)
        fuer(P.G, R[0], R[1], R[2], R[3], 0, k => {
          if (P.G.welt[k]) ok = false;
        });
      return ok && !belegt.some(b => R[0] < b[1] && R[1] > b[0] && R[2] < b[3] && R[3] > b[2]);
    };
    const mitte = [(B[0] + B[1]) / 2, (B[2] + B[3]) / 2];
    const FEST = { bock: 0.8, tisch: 0.5 };
    const nachGroesse = S.slice().sort((a, b) => b.w * b.d - a.w * a.d);
    for (const q of nachGroesse) {
      let best = null;
      for (const streng of [true, false]) {
        for (const s of SEITEN)
          for (let r = s.r + GASSE; r < s.r + 8.2; r += 0.45)
            for (let al = s.a - 3.2 - q.w / 2; al <= s.b + 3.2 + q.w / 2; al += 0.4) {
              const R = rechteck(s, al, r, q, 0.12),
                cx = (R[0] + R[1]) / 2 - mitte[0],
                cy = (R[2] + R[3]) / 2 - mitte[1],
                w = Math.hypot(cx, cy) + s.k * 1.2 + (FEST[q.art] || 0) + (r - s.r - GASSE) * 0.35;
              if (best && w >= best.w) continue;
              if (passt(R, streng)) best = { w, s, al, r, R };
            }
        if (best) break;
      }
      if (!best) best = { s: SEITEN[0], al: 0, r: B[3] + 9, R: rechteck(SEITEN[0], 0, B[3] + 9, q, 0.1) };
      const { s, al, r } = best;
      // the free strip people stand and pass in lies in front of it (towards the building) and beside it
      belegt.push(
        s.t[0]
          ? [best.R[0] - 0.45, best.R[1] + 0.45, best.R[2] - (s.n[1] > 0 ? 1.05 : 0.5), best.R[3] + (s.n[1] > 0 ? 0.5 : 1.05)]
          : [best.R[0] - (s.n[0] > 0 ? 1.05 : 0.5), best.R[1] + (s.n[0] > 0 ? 0.5 : 1.05), best.R[2] - 0.45, best.R[3] + 0.45]
      );
      // the frame of the stack on the site: u → t (turned so that u, v, z stay right-handed), v → −n (towards the building)
      const vx = [-s.n[0], -s.n[1], 0],
        ux = [vx[1], -vx[0], 0], // u × v = z
        o = s.t[0] ? [al, s.n[1] * (r + q.d), 0] : [s.n[0] * (r + q.d), al, 0];
      q.o = o;
      q.ux = ux;
      q.vx = vx;
      q.R = rechteck(s, al, r, q, 0);
      const zuB = (u, v, z) => [o[0] + ux[0] * u + vx[0] * v, o[1] + ux[1] * u + vx[1] * v, z];
      q.stell0 = (u, d) => zuB(u, q.d + d, 0);
      q.az = azVon(-vx[0], -vx[1]); // standing before it one looks this way
      for (const l of q.lage) {
        const m = M.get(l.id);
        let rot = EINS;
        if (!l.wie) {
          const T = l.a.map(e => [ux[0] * e[0] + vx[0] * e[1], ux[1] * e[0] + vx[1] * e[1], e[2]]);
          rot = achsenNah(m.a, T, EINS);
        }
        P.pose.set(l.id, { m: zuB(l.u, l.v, l.z), q: rot, stapel: q, u: l.u, verdeckt: !!l.verdeckt });
      }
      for (const id of q.ids) if (!P.pose.has(id)) P.pose.set(id, { m: zuB(0, q.d / 2, 0.2), q: EINS, stapel: q, u: 0, verdeckt: true });
      fuer(P.G, q.R[0], q.R[1], q.R[2], q.R[3], KOERPER, k => (P.G.lager[k] = 1));
    }
    return S;
  }
  // ---------------------------------------------------------------- the whole plan ----------------------------------------------------------------
  const stehtVor = (P, id, i) => {
    const a = P.gesetzt.get(id),
      b = P.genommen.get(id);
    return a !== undefined && a < i && !(b !== undefined && b < i);
  };
  // where a part is before step i: 'lager' | 'steht' | 'zurueck' (a helping part laid back) | 'nie'
  function zustand(P, id, i) {
    const a = P.gesetzt.get(id),
      b = P.genommen.get(id);
    if (a === undefined) return 'nie';
    if (a >= i) return 'lager';
    return b !== undefined && b < i ? 'zurueck' : 'steht';
  }
  function plane(W, o = {}) {
    const P = {
      W,
      T: new Map(),
      M: new Map(),
      gesetzt: new Map(),
      genommen: new Map(),
      folge: [],
      pose: new Map(),
      geister: 0, // ways that found no way (tests)
    };
    for (const T of W.teile) {
      if (!T.p || !T.p.length) continue;
      P.T.set(T.id, T);
      P.M.set(T.id, masse(T));
    }
    W.teile = W.teile.filter(T => P.T.has(T.id));
    W.schritte.forEach((s, i) => {
      for (const id of s.setzt || [])
        if (P.T.has(id) && !P.gesetzt.has(id)) {
          P.gesetzt.set(id, i);
          P.folge.push(id);
        }
      for (const id of s.nimmt || []) if (P.T.has(id)) P.genommen.set(id, i);
    });
    const um = [1e9, -1e9, 1e9, -1e9],
      alle = [1e9, -1e9, 1e9, -1e9];
    for (const [id, m] of P.M) {
      if (!P.gesetzt.has(id)) continue;
      for (const R of P.T.get(id).hilf ? [alle] : [um, alle])
        for (let k = 0; k < 4; k += 2) {
          R[k] = Math.min(R[k], m.box[k]);
          R[k + 1] = Math.max(R[k + 1], m.box[k + 1]);
        }
    }
    if (um[0] > um[1]) um.splice(0, 4, -1, 1, -1, 1);
    if (alle[0] > alle[1]) alle.splice(0, 4, ...um);
    P.bau = um;
    P.bauH = alle.map((v, k) => (k % 2 ? Math.min(v, um[k] + 1.3) : Math.max(v, um[k] - 1.3)));
    P.hoch = Math.max(0.3, ...[...P.M].filter(([id]) => P.gesetzt.has(id) && !P.T.get(id).hilf).map(([, m]) => m.box[5]));
    const r = [P.bauH[0] - 9.5, P.bauH[1] + 9.5, P.bauH[2] - 9.5, P.bauH[3] + 9.5];
    P.G = gitter(r, o.frei || (() => true));
    P.stapel = lagere(P);
    P.saege = P.stapel.find(s => s.saege);
    P.tisch = P.stapel.find(s => s.tisch);
    P.heim = heimat(P);
    return P;
  }
  // four spots where somebody without work stands and watches: round the building, apart from each other, out of the ways to the stacks
  function heimat(P) {
    const F = { G: P.G, zu: P.G.welt.map((v, k) => v | P.G.lager[k]) },
      B = P.bauH,
      cx = (B[0] + B[1]) / 2,
      cy = (B[2] + B[3]) / 2,
      K = [];
    for (let a = 0; a < 360; a += 7.5) {
      const s = Math.sin(a * RAD),
        c = Math.cos(a * RAD),
        rx = (B[1] - B[0]) / 2 + 1.25,
        ry = (B[3] - B[2]) / 2 + 1.25,
        r = 1 / Math.max(Math.abs(s) / rx, Math.abs(c) / ry);
      for (const d of [0, 0.5, 1.1]) {
        const x = cx + s * (r + d),
          y = cy + c * (r + d);
        if (!freiBei(F, x, y)) continue;
        // corners rather than the middles of the sides, the front rather than the back
        const ecke = Math.abs(Math.abs(s) / rx - Math.abs(c) / ry) * Math.max(rx, ry);
        K.push({ x, y, w: ecke * 0.8 + d * 0.5 + (c < -0.2 ? 0.8 : 0) });
      }
    }
    K.sort((a, b) => a.w - b.w);
    const O = [];
    for (const weit of [1.6, 1.0, 0.6]) {
      for (const k of K) {
        if (O.length >= 4) break;
        if (O.every(q => Math.hypot(q.x - k.x, q.y - k.y) > weit)) O.push(k);
      }
      if (O.length >= 4) break;
    }
    while (O.length < 4) O.push({ x: cx + O.length * 0.8 - 1.2, y: B[3] + 1.4 });
    return O.map(q => ({ x: q.x, y: q.y, az: azVon(cx - q.x, cy - q.y) }));
  }
  // ---------------------------------------------------------------- how a part is carried ----------------------------------------------------------------
  function tragart(m, zuZweit) {
    const [a, b, c] = m.l,
      platte = b > 0.32 && c < 0.22 && a * b > 0.22;
    if (zuZweit) return platte ? 'platte2' : a < 1.5 ? 'kurz2' : 'zwei';
    if (platte && a > 0.55) return 'platte';
    return a > 1.35 ? 'schulter' : 'arm';
  }
  const brauchtZwei = m => m.kg > 25 || m.l[0] > 3 || (m.l[1] > 0.32 && m.l[0] * m.l[1] > 1.35);
  // the person's (or the pair's) frame at a moment → the part: its middle and its axes; X: { x, y, z floor, f: forward [x, y] }
  const halb = (m, art) => (art === 'kurz2' ? Math.max(0.52, m.l[0] / 2 + 0.22) : clamp(m.l[0] / 2 - 0.32, 0.5, 2.2));
  function trageLage(T, X, o) {
    const m = T.m,
      fx = X.f[0],
      fy = X.f[1],
      rx = fy,
      ry = -fx,
      [a, b, c] = m.l,
      s = T.seite;
    let vor = 0,
      quer = 0,
      hoch = 1;
    if (T.art === 'arm') {
      vor = 0.3 + Math.min(0.22, b / 2);
      hoch = X.h * 0.56 + c / 2;
    } else if (T.art === 'schulter') {
      vor = 0.08;
      quer = 0.2;
      hoch = X.h * 0.835 + c / 2;
    } else if (T.art === 'platte') {
      vor = 0.34;
      hoch = Math.max(X.h * 0.6, 0.28 + (a > 1.25 ? a : b) / 2);
    } else if (T.art === 'platte2') {
      quer = 0.3 * s;
      hoch = 0.34 + b / 2;
    } else if (T.art === 'kurz2') hoch = X.h * 0.5;
    else {
      quer = 0.29 * s;
      hoch = X.h * 0.52;
    }
    // a bundle: pieces side by side and on top of each other
    if (T.i != null) {
      if (T.art === 'platte' || T.art === 'platte2') quer += (T.i - (T.n - 1) / 2) * (c + 0.01) * (T.art === 'platte2' ? 1 : 0);
      else {
        quer += T.sp * (b + 0.004) * (T.art === 'arm' ? 0 : 1);
        vor += T.sp * (b + 0.004) * (T.art === 'arm' ? 1 : 0);
        hoch += T.zl * (c + 0.003);
      }
    }
    o[0] = X.x + fx * vor + rx * quer;
    o[1] = X.y + fy * vor + ry * quer;
    o[2] = X.z + hoch;
    return o;
  }
  // the target axes of a carried part [long, second, thin] for the forward direction f
  function trageAchsen(T, f) {
    const F = [f[0], f[1], 0],
      R = [f[1], -f[0], 0],
      U = [0, 0, 1];
    if (T.art === 'arm') return [R, F, U];
    if (T.art === 'schulter') return [F, R, U];
    if (T.art === 'platte') return T.m.l[0] > 1.25 ? [U, R, F] : [R, U, F];
    if (T.art === 'kurz2') return [F, R, U];
    return [F, U, R];
  }
  // where the hands hold it: offsets along the part's axes [long, second, thin] from its middle, for a carrier at the share w of the length
  function griffe(T, rolle) {
    const [a, b, c] = T.m.l;
    if (T.art === 'arm') {
      const u = Math.min(a * 0.42, 0.26);
      return [
        [-u, 0, -c / 2],
        [u, 0, -c / 2],
      ];
    }
    if (T.art === 'schulter')
      return [
        [0.42, 0, 0],
        [0.3, 0, 0],
      ];
    if (T.art === 'platte')
      return a > 1.25
        ? [
            [-0.12, -b / 2, 0],
            [-0.12, b / 2, 0],
          ]
        : [
            [-a / 2, -0.05, 0],
            [a / 2, -0.05, 0],
          ];
    const h = rolle ? -1 : 1;
    if (T.art === 'kurz2') {
      const u = h * Math.max(0.05, a / 2 - 0.06),
        v = Math.min(b / 2, 0.24);
      return [
        [u, -v, -c / 4],
        [u, v, -c / 4],
      ];
    }
    const u = h * halb(T.m, T.art);
    if (T.art === 'platte2')
      return [
        [u - 0.1 * h, -b / 2, 0],
        [u + 0.12 * h, Math.min(b / 2, -b / 2 + 0.62), 0],
      ];
    return [
      [u - 0.17, 0, 0],
      [u + 0.17, 0, 0],
    ];
  }
  // ---------------------------------------------------------------- the screenplay of a step ----------------------------------------------------------------
  const DAUER = {
    halten: 3,
    schrauben: 2.8,
    haemmern: 2.8,
    saegen: 3.6,
    bohren: 2.4,
    messen: 2.4,
    wasserwaage: 2.4,
    graben: 4.2,
    schaufeln: 3.6,
    stampfen: 3.4,
    mischen: 4,
    giessen: 3.4,
    streichen: 3.6,
    abziehen: 3.2,
    klopfen: 2,
    schneiden: 2.4,
    schauen: 1.8,
  };
  const VERB = {
    holen: ['holt', 'holen'],
    tragen: ['trägt', 'tragen'],
    setzen: ['setzt', 'setzen'],
    legen: ['legt', 'legen'],
    halten: ['hält', 'halten'],
    schrauben: ['schraubt', 'schrauben'],
    haemmern: ['nagelt', 'nageln'],
    saegen: ['sägt zu', 'sägen zu'],
    bohren: ['bohrt vor', 'bohren vor'],
    messen: ['misst nach', 'messen nach'],
    wasserwaage: ['prüft mit der Wasserwaage', 'prüfen mit der Wasserwaage'],
    graben: ['gräbt', 'graben'],
    schaufeln: ['schaufelt', 'schaufeln'],
    stampfen: ['verdichtet', 'verdichten'],
    mischen: ['mischt an', 'mischen an'],
    giessen: ['gießt', 'gießen'],
    streichen: ['streicht', 'streichen'],
    abziehen: ['zieht glatt ab', 'ziehen glatt ab'],
    klopfen: ['klopft fest', 'klopfen fest'],
    schneiden: ['schneidet zu', 'schneiden zu'],
    schauen: ['prüft', 'prüfen'],
    nehmen: ['nimmt weg', 'nehmen weg'],
  };
  // how far from the spot one stands for it
  const ABSTAND = { graben: 0.62, schaufeln: 0.75, stampfen: 0.5, giessen: 0.7, saegen: 0.55, mischen: 0.7, halten: 0.5, messen: 0.5, schauen: 0.9, abziehen: 0.6, streichen: 0.62 };
  const namen = L => L.map(w => LEUTE[w].name).join(L.length > 2 ? ', ' : ' und ');
  const zahl = v => String(Math.round(v * 10) / 10).replace('.', ',');
  function mass(T, m) {
    if (T.mass && T.mass.length) return T.mass.map(v => zahl(v)).join(' × ') + ' cm';
    if (WASSER.has(m.lager)) return '';
    return [m.l[2], m.l[1], m.l[0]].map(v => zahl(Math.max(0.1, v * 100))).join(' × ') + ' cm';
  }
  const satz = (P, wer, art, id) => {
    const v = VERB[art] || VERB.schauen,
      T = id && P.T.get(id);
    return namen(wer) + ' ' + v[wer.length > 1 ? 1 : 0] + (T ? ': ' + T.name : '');
  };
  const gleichartig = (P, a, b) => {
    const x = P.M.get(a),
      y = P.M.get(b),
      s = P.T.get(a),
      t = P.T.get(b);
    return (
      x.lager === y.lager &&
      (s.name === t.name || Math.abs(x.l[0] - y.l[0]) < 0.06) &&
      Math.abs(x.l[1] - y.l[1]) < 0.12 &&
      Math.abs(x.l[2] - y.l[2]) < 0.06
    );
  };
  // The step as units in the plan's order: { ids: [the part, then the ones like it], hol, setz, arbeit: [[handles of the first], …], frei: [handles
  // without a part], zeit, nimmt }
  function posten(P, s) {
    const U = [],
      zu = new Map(),
      setzt = (s.setzt || []).filter(id => P.T.has(id)),
      nimmt = (s.nimmt || []).filter(id => P.T.has(id)),
      G = (s.griffe || []).map((g, i) => ({ g, z: g.zeit ?? i, i })).sort((a, b) => a.z - b.z || a.i - b.i);
    const teil = (id, z) => {
      if (zu.has(id)) return zu.get(id);
      const u = { id, zeit: z, hol: null, setz: null, arbeit: [], nimmt: nimmt.includes(id) && !setzt.includes(id) };
      zu.set(id, u);
      U.push(u);
      return u;
    };
    for (const { g, z } of G) {
      const id = g.teil && (setzt.includes(g.teil) || nimmt.includes(g.teil)) ? g.teil : null;
      if (id) {
        const u = teil(id, z);
        if (g.art === 'setzen' || g.art === 'legen') u.setz = u.setz || g;
        else if (TRANSPORT.has(g.art)) u.hol = u.hol || g;
        else u.arbeit.push(g);
      } else if (g.art === 'holen' || g.art === 'tragen') {
        // (material without a part of its own: somebody walks to the stacks and back)
        U.push({ gang: g, zeit: z });
      } else {
        const v = U[U.length - 1];
        if (v && v.frei && v.zeit === z) v.frei.push(g);
        else U.push({ frei: [g], zeit: z });
      }
    }
    // parts the plan's handles do not mention: after the one before them
    const lege = (ids, weg) => {
      let vor = -1;
      ids.forEach(id => {
        if (zu.has(id)) {
          vor = U.indexOf(zu.get(id));
          return;
        }
        const u = { id, zeit: vor >= 0 ? U[vor].zeit : -1, hol: null, setz: null, arbeit: [], nimmt: weg, still: true };
        zu.set(id, u);
        U.splice(++vor, 0, u);
      });
    };
    lege(setzt, false);
    lege(
      nimmt.filter(id => !setzt.includes(id)),
      true
    );
    // the same part again and again: one series
    const O = [];
    for (const u of U) {
      const v = O[O.length - 1];
      if (u.id && v && v.id && !v.nimmt === !u.nimmt && gleichartig(P, v.id, u.id)) (v.mehr = v.mehr || []).push(u);
      else O.push(u);
    }
    return O;
  }
  function drehbuch(P, i, start) {
    // after the last step: everybody stands before the finished building and looks at it
    const s = P.W.schritte[i] || SCHLUSS,
      heim = s === SCHLUSS ? feierabend(P) : P.heim,
      F = feld(P, i),
      N = LEUTE.length,
      D = { i, s, F, leute: [], teile: new Map(), griffe: [], texte: [], fokus: [], T: 0, film: null, marken: [], geister: 0 };
    const cur = [];
    for (let w = 0; w < N; w++) {
      const h = (start && start[w]) || heim[w];
      cur.push({ x: h.x, y: h.y, az: h.az, t: 0 });
      D.leute.push([]);
    }
    const wer = w => clamp(w | 0, 0, N - 1);
    // ---- standing places ----
    // near `an`, on the side n, free, not where somebody else is at work
    function platz(an, n, d, w, o = {}) {
      const nn = n ? norm2(n[0], n[1]) : ausRichtung(an),
        a0 = Math.atan2(nn[0], nn[1]);
      for (const eng of [0.62, 0.4, 0])
        for (const da of [0, 18, -18, 36, -36, 58, -58, 82, -82, 110, -110, 145, -145, 180])
          for (const k of [1, 1.2, 0.85, 1.45, 1.8]) {
            const a = a0 + da * RAD,
              x = an[0] + Math.sin(a) * d * k,
              y = an[1] + Math.cos(a) * d * k;
            if (!freiBei(F, x, y)) continue;
            if (eng && cur.some((c, v) => v !== w && !(o.ohne || []).includes(v) && Math.hypot(c.x - x, c.y - y) < eng)) continue;
            return { x, y, az: azVon(an[0] - x, an[1] - y) };
          }
      const k = freieZelle(F, an[0] + nn[0] * d, an[1] + nn[1] * d, 20),
        q = k >= 0 ? mitteVon(F.G, k) : [an[0] + nn[0] * d, an[1] + nn[1] * d];
      return { x: q[0], y: q[1], az: azVon(an[0] - q[0], an[1] - q[1]) };
    }
    // away from the building's middle; from its middle: towards the stacks
    function ausRichtung(an) {
      const B = P.bau,
        cx = (B[0] + B[1]) / 2,
        cy = (B[2] + B[3]) / 2,
        dx = (an[0] - cx) / Math.max(0.5, B[1] - B[0]),
        dy = (an[1] - cy) / Math.max(0.5, B[3] - B[2]);
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 0.12) return norm2(P.heim[0].x - an[0], P.heim[0].y - an[1]);
      return Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
    }
    // ---- segments ----
    const seg = (w, q) => {
      D.leute[w].push(q);
      cur[w] = { x: q.x1, y: q.y1, az: q.az1, t: q.b };
      return q;
    };
    const andere = L => cur.filter((c, v) => !L.includes(v));
    // w walks to the place q (from ab on), → when it is there
    function geh(w, q, ab, v = GEH, trag = null) {
      const c = cur[w],
        d = Math.hypot(q.x - c.x, q.y - c.y),
        a = Math.max(c.t, ab);
      if (d < 0.12 && !trag) {
        if (Math.abs(dreh(c.az, q.az)) > 8)
          seg(w, { art: 'steh', a, b: a + 0.3, x: c.x, y: c.y, x1: c.x, y1: c.y, az: c.az, az1: q.az });
        return cur[w].t;
      }
      const p = pfad(F, [c.x, c.y], [q.x, q.y], andere([w]));
      if (p.geist) D.geister++;
      const W = wegAus(p.p),
        T = Math.max(0.5, W.L / v + 0.4);
      seg(w, { art: 'geh', a, b: a + T, w: W, s0: 0, s1: W.L, x1: q.x, y1: q.y, az: c.az, az1: q.az, trag });
      return a + T;
    }
    function tu(w, g, a, d, q, x = {}) {
      const c = cur[w];
      const an = g.an || [c.x + Math.sin(c.az * RAD) * 0.6, c.y + Math.cos(c.az * RAD) * 0.6, 0.9],
        G = {
          art: g.art,
          an,
          n: g.n ? norm2(g.n[0], g.n[1]) : norm2(c.x - an[0], c.y - an[1]),
          teil: g.teil || null,
          a,
          b: a + d,
          wer: w,
        };
      seg(w, Object.assign({ art: 'griff', a, b: a + d, x: c.x, y: c.y, x1: c.x, y1: c.y, az: c.az, az1: q ? q.az : c.az, g: G }, x));
      D.griffe.push(G);
      D.fokus.push({ a, b: a + d, p: an });
      return a + d;
    }
    const teilSeg = (id, q) => {
      if (!D.teile.has(id)) D.teile.set(id, []);
      D.teile.get(id).push(q);
    };
    const text = (a, b, t, sub) => D.texte.push({ a, b, t, sub: sub || '' });
    const dauer = g => clamp((g.dauer || DAUER[g.art] || 2.5) * 0.75, 1.4, 4.2);
    // a free pair of hands, not among `ohne`
    const helfer = ohne => {
      let best = -1;
      for (let w = 0; w < N; w++) if (!ohne.includes(w) && (best < 0 || cur[w].t < cur[best].t - 0.01)) best = w;
      return best;
    };
    function mannschaft(u, m) {
      const g = u.hol || u.setz,
        a = g ? wer(g.wer) : u.arbeit.length && (u.arbeit[0].mit == null || brauchtZwei(m)) ? helfer(u.arbeit.map(q => wer(q.wer))) : helfer([]);
      let b = g && g.mit != null ? wer(g.mit) : null;
      if (u.setz && u.setz.mit != null && b == null) b = wer(u.setz.mit);
      if (b === a) b = null;
      if (b == null && brauchtZwei(m)) b = helfer([a]);
      return b == null ? [a] : [a, b];
    }
    // ---- where a part comes from: { x, y, az } for one or two at the stack ----
    function amStapel(id, T) {
      const p = P.pose.get(id),
        q = p.stapel;
      const bei = u => {
        const s = q.stell0(u, 0.4);
        return { x: s[0], y: s[1], az: q.az };
      };
      if (T.leute.length === 1) return [bei(clamp(p.u, -q.w / 2, q.w / 2))];
      const h = halb(T.m, T.art);
      return [bei(p.u + h), bei(p.u - h)];
    }
    // ---- where one stands to set it ----
    function amZiel(id, T, u) {
      const m = T.m,
        g = u.setz || (u.arbeit[0] && u.arbeit[0].an ? u.arbeit[0] : null),
        c = m.c,
        w0 = T.leute[0];
      if (T.leute.length === 1) {
        const an = g && g.an && Math.hypot(g.an[0] - c[0], g.an[1] - c[1]) < m.l[0] / 2 + 0.4 ? g.an : c,
          n = u.setz && u.setz.n ? u.setz.n : g && g.n ? g.n : null;
        return [platz([an[0], an[1], c[2]], n, 0.58, w0, { ohne: T.leute })];
      }
      const l = m.a[0],
        lh = Math.hypot(l[0], l[1]),
        n0 = u.setz && u.setz.n ? u.setz.n : g && g.n ? g.n : null;
      let e = lh > 0.35 ? [l[0] / lh, l[1] / lh] : null,
        n = n0 ? norm2(n0[0], n0[1]) : ausRichtung(c);
      if (!e) e = [n[1], -n[0]];
      // the side n across the part
      const q = [-e[1], e[0]];
      if (Math.abs(q[0] * n[0] + q[1] * n[1]) > 0.2) n = q[0] * n[0] + q[1] * n[1] > 0 ? q : [-q[0], -q[1]];
      const h = lh > 0.35 ? halb(m, T.art) * lh : 0.45,
        d = lh > 0.35 ? 0.4 : 0.5;
      const an = k => [c[0] + e[0] * h * k, c[1] + e[1] * h * k, c[2]];
      return [platz(an(1), n, d, w0, { ohne: T.leute }), platz(an(-1), n, d, T.leute[1], { ohne: T.leute })];
    }
    // from which side it comes to its place: where nothing is in the way
    function anflug(id, m, von) {
      const flach = Math.abs(m.a[2][2]) > 0.75, // lying flat
        d = [von.x - m.c[0], von.y - m.c[1]],
        K = [],
        t = m.a[2],
        th = Math.hypot(t[0], t[1]);
      if (!flach && th > 0.6 && m.l[2] < 0.25 && m.l[1] > m.l[2] * 1.6) {
        const s = t[0] * d[0] + t[1] * d[1] >= 0 ? 0.32 : -0.32;
        K.push([t[0] * s, t[1] * s, 0.04], [-t[0] * s, -t[1] * s, 0.04]);
      }
      K.push([0, 0, 0.24]);
      const e = norm2(d[0], d[1]);
      K.push([e[0] * 0.32, e[1] * 0.32, 0.03]);
      let best = K[0],
        bw = 1e9;
      K.forEach((v, k) => {
        const b = m.box;
        let w = k * 0.02;
        for (const T of P.W.teile) {
          if (T.id === id || !(stehtVor(P, T.id, i) || (D.fertig && D.fertig.has(T.id)))) continue;
          const q = P.M.get(T.id).box,
            ox = Math.min(b[1] + v[0], q[1]) - Math.max(b[0] + v[0], q[0]) - 0.012,
            oy = Math.min(b[3] + v[1], q[3]) - Math.max(b[2] + v[1], q[2]) - 0.012,
            oz = Math.min(b[5] + v[2], q[5]) - Math.max(b[4] + v[2], q[4]) - 0.012;
          if (ox > 0 && oy > 0 && oz > 0) w += ox * oy * oz * 1000 + 0.05;
        }
        if (w < bw - 1e-6) {
          bw = w;
          best = v;
        }
      });
      return best;
    }
    D.fertig = new Set();
    // the plan of one carried part (or one of a bundle)
    const last = (id, leute) => {
      const m = P.M.get(id);
      return { id, m, leute, art: tragart(m, leute.length > 1), seite: 1, i: null, n: 1, sp: 0, zl: 0, qe: EINS, q0: EINS };
    };
    const richtung = (a, b) => norm2(b.x - a.x, b.y - a.y);
    // the crew at the stack takes the parts L (one, or a bundle) and carries them to the places Z; → when it stands there
    function trage(L, Z, ab, aufheben = HOLEN) {
      const T = L[0],
        paar = T.leute.length > 1,
        [a, b] = T.leute,
        A = amStapel(T.id, T);
      let kg = 0;
      for (const q of L) kg += q.m.kg;
      const v = paar || kg > 18 ? SCHWER : TRAG;
      let t0, t1;
      if (!paar) {
        t0 = geh(a, A[0], ab);
        tu(a, { art: 'holen', an: P.pose.get(T.id).m, teil: T.id }, t0, aufheben, null, { trag: L });
        t1 = geh(a, Z[0], 0, v, L);
      } else {
        // one behind the other along one way: who comes first at the place walked in front
        const m0 = [(A[0].x + A[1].x) / 2, (A[0].y + A[1].y) / 2],
          vorn = Math.hypot(A[0].x - Z[0].x, A[0].y - Z[0].y) + Math.hypot(A[1].x - Z[1].x, A[1].y - Z[1].y),
          kreuzt = Math.hypot(A[0].x - Z[1].x, A[0].y - Z[1].y) + Math.hypot(A[1].x - Z[0].x, A[1].y - Z[0].y);
        if (kreuzt < vorn) A.reverse();
        const f = Math.hypot(Z[0].x - m0[0], Z[0].y - m0[1]) >= Math.hypot(Z[1].x - m0[0], Z[1].y - m0[1]) ? 0 : 1, // the one in front
          h = 1 - f,
          Lt = [a, b];
        const ta = geh(a, A[0], ab),
          tb = geh(b, A[1], ab);
        t0 = Math.max(ta, tb);
        for (const [k, w] of Lt.entries())
          tu(w, { art: 'holen', an: P.pose.get(T.id).m, teil: T.id }, t0, aufheben, null, { trag: L, rolle: k });
        // the way of the one in front goes on from the other's place through his own; both walk it at the same time, a length apart
        const p = pfad(F, [A[f].x, A[f].y], [Z[f].x, Z[f].y], andere(Lt)),
          q = pfad(F, [A[h].x, A[h].y], [Z[h].x, Z[h].y], andere(Lt));
        if (p.geist || q.geist) D.geister++;
        const Wf = wegAus(p.p),
          Wh = wegAus(q.p),
          dt = Math.max(0.6, Math.max(Wf.L, Wh.L) / v + 0.4),
          s = t0 + aufheben;
        for (const [k, W] of [
          [f, Wf],
          [h, Wh],
        ])
          seg(Lt[k], { art: 'geh', a: s, b: s + dt, w: W, s0: 0, s1: W.L, x1: Z[k].x, y1: Z[k].y, az: cur[Lt[k]].az, az1: Z[k].az, trag: L, rolle: k, paar: Lt[1 - k], vorn: k === f });
        t1 = s + dt;
        // the part on the side where it will be set
        const e = richtung(Z[1], Z[0]),
          mm = [(Z[0].x + Z[1].x) / 2, (Z[0].y + Z[1].y) / 2];
        for (const X of L) X.seite = (X.m.c[0] - mm[0]) * e[1] - (X.m.c[1] - mm[1]) * e[0] >= 0 ? 1 : -1;
      }
      // turned so that it arrives as it will be set, picked up as it lies
      const fz = paar ? richtung(Z[1], Z[0]) : [Math.sin(Z[0].az * RAD), Math.cos(Z[0].az * RAD)],
        fa = paar ? richtung(A[1], A[0]) : [Math.sin(A[0].az * RAD), Math.cos(A[0].az * RAD)];
      for (const X of L) {
        const Te = trageAchsen(X, fz),
          qz = achsenNah(X.m.a, Te, EINS);
        // the signs of the axes that belong to qz stay for the whole way
        X.vz = [0, 1, 2].map(k => (dot(dreheQ(qz, X.m.a[k], [0, 0, 0]), Te[k]) >= 0 ? 1 : -1));
        const ql = P.pose.get(X.id).q,
          qa = trageQ(X, fa);
        X.q0 = wendeNah(X.m.a, ql, qa);
        teilSeg(X.id, { art: 'heben', a: t0 + aufheben * 0.42, b: t0 + aufheben, X });
        teilSeg(X.id, { art: 'mit', a: t0 + aufheben, b: t1, X });
        X.t0 = t0;
      }
      return t1;
    }
    // ---- one part: fetched, carried, set ----
    function bringe(u, id, frueh, ab, kurz) {
      const m = P.M.get(id),
        leute = u.crew || mannschaft(u, m);
      if (WASSER.has(m.lager)) return schuette(u, id, frueh, ab, kurz);
      const X = last(id, leute),
        Z = amZiel(id, X, u),
        t0 = cur[leute[0]].t;
      const t1 = trage([X], Z, ab),
        a = Math.max(t1, frueh),
        T = P.T.get(id);
      text(Math.max(ab, t0), X.t0 + HOLEN, satz(P, leute, 'holen', id), wieSchwer(T, m));
      text(X.t0 + HOLEN, a, satz(P, leute, 'tragen', id), wieSchwer(T, m));
      return setze(u, [X], 0, a, kurz ? 1 : SETZEN);
    }
    const wieSchwer = (T, m) => [mass(T, m), m.kg >= 1 ? Math.round(m.kg) + ' kg' : ''].filter(Boolean).join(' · ');
    // the crew stands at the place and sets piece k of what it carries
    function setze(u, L, k, a, d) {
      const X = L[k],
        [w, w2] = X.leute,
        c = X.m.c,
        von = cur[w],
        T = P.T.get(X.id),
        rest = L.slice(k + 1),
        g = (n, r) => ({ art: u.setz && u.setz.art === 'legen' ? 'legen' : 'setzen', an: u.setz && u.setz.teil === X.id && u.setz.an ? u.setz.an : c, n: r ? null : u.setz && u.setz.n, teil: X.id });
      for (const [r, q] of X.leute.entries()) {
        if (cur[q].t < a - 1e-6)
          seg(q, { art: 'steh', a: cur[q].t, b: a, x: cur[q].x, y: cur[q].y, x1: cur[q].x, y1: cur[q].y, az: cur[q].az, az1: cur[q].az, trag: L.slice(k), rolle: r });
        tu(q, g(k, r), a, d, null, { trag: L.slice(k), rolle: r, setzt: X });
        if (rest.length) D.leute[q][D.leute[q].length - 1].rest = rest;
      }
      const seg0 = D.teile.get(X.id);
      seg0[seg0.length - 1].b = a;
      X.vor = anflug(X.id, X.m, w2 == null ? von : { x: (cur[w].x + cur[w2].x) / 2, y: (cur[w].y + cur[w2].y) / 2 });
      teilSeg(X.id, { art: 'setzen', a, b: a + d * 0.92, X });
      if (d > 1.2) text(a, a + d, satz(P, X.leute, u.setz && u.setz.art === 'legen' ? 'legen' : 'setzen', X.id), wieSchwer(T, X.m));
      D.fertig.add(X.id);
      D.setzt = D.setzt || [];
      D.setzt.push({ id: X.id, t: a + d * 0.92 });
      return a + d;
    }
    // ---- poured: from the heap with the barrow, then it rises ----
    function schuette(u, id, frueh, ab, kurz) {
      const m = P.M.get(id),
        g = u.arbeit.find(q => ['giessen', 'schaufeln', 'graben', 'mischen'].includes(q.art)) || u.setz || {},
        w = g.wer != null ? wer(g.wer) : helfer([]),
        an = g.an || [m.c[0], m.c[1], m.box[5]];
      let t = cur[w].t;
      if (!kurz && g.art !== 'graben') {
        const q = P.pose.get(id).stapel,
          s = q.stell0(0, 0.45);
        t = geh(w, { x: s[0], y: s[1], az: q.az }, ab);
        text(t - 0.4, t + 1.6, satz(P, [w], 'schaufeln', id), '');
        t = tu(w, { art: 'schaufeln', an: [q.stell0(0, -0.5)[0], q.stell0(0, -0.5)[1], 0.3] }, t, 1.7);
      }
      t = geh(w, platz(an, g.n, ABSTAND[g.art] || 0.7, w), Math.max(ab, 0), TRAG);
      const a = Math.max(t, frueh),
        d = kurz ? 1.1 : dauer({ art: g.art || 'giessen', dauer: g.dauer });
      tu(w, { art: g.art || 'giessen', an, n: g.n, teil: id }, a, d);
      if (!kurz) text(a, a + d, satz(P, [w], g.art || 'giessen', id), '');
      teilSeg(id, { art: 'wachsen', a: a + d * 0.15, b: a + d * 0.95 });
      u.gegossen = g;
      D.fertig.add(id);
      D.setzt = D.setzt || [];
      D.setzt.push({ id, t: a + d * 0.95 });
      return a + d;
    }
    // ---- the handles of the plan at a part (or free): each person goes there and does it ----
    function arbeite(G, frueh, versatz, kurz, ohne) {
      let ende = frueh;
      const nach = new Map();
      for (const g of G) {
        let w = wer(g.wer);
        if (ohne && ohne.includes(w)) w = helfer(ohne);
        const z = g.zeit ?? 0;
        // the same number: at the same time; a higher one: after the lower ones
        let ab = frueh;
        for (const [k, v] of nach) if (k < z) ab = Math.max(ab, v);
        const v = versatz || [0, 0, 0],
          saegt = !g.an && ['saegen', 'schneiden', 'messen', 'bohren', 'streichen'].includes(g.art) ? P.saege : null,
          an = g.an ? [g.an[0] + v[0], g.an[1] + v[1], g.an[2] + v[2]] : saegt ? [...saegt.stell0(0, -saegt.d / 2).slice(0, 2), 0.78] : null;
        const h = { art: g.art, an, n: g.n, teil: g.teil };
        let t;
        const crew = [w];
        if (g.mit != null && wer(g.mit) !== w && !kurz) crew.push(wer(g.mit));
        const d = kurz ? Math.min(0.85, dauer(g) * 0.4) : dauer(g);
        const plaetze = crew.map((q, k) => {
          if (saegt) {
            const s = saegt.stell0(k ? 0.6 : -0.15, 0.3);
            return { x: s[0], y: s[1], az: saegt.az };
          }
          if (!an) return { x: cur[q].x, y: cur[q].y, az: cur[q].az };
          return platz(an, k ? [-(g.n ? g.n[0] : 0), -(g.n ? g.n[1] : 1)] : g.n, (ABSTAND[g.art] || 0.58) + (k ? 0.15 : 0), q);
        });
        t = 0;
        crew.forEach((q, k) => {
          t = Math.max(t, geh(q, plaetze[k], kurz ? cur[q].t : Math.max(0, ab - 2.2)));
        });
        t = Math.max(t, ab);
        crew.forEach((q, k) => tu(q, k ? { art: 'halten', an, teil: g.teil } : h, t, d));
        if (!kurz) text(t, t + d, satz(P, crew, g.art, g.teil && P.T.has(g.teil) && !VERB[g.art][0].includes(' ') ? null : null), g.teil && P.T.has(g.teil) ? P.T.get(g.teil).name : '');
        nach.set(z, Math.max(nach.get(z) || 0, t + d));
        ende = Math.max(ende, t + d);
      }
      return ende;
    }
    // ---- a series: the same part again and again, carried as bundles, one after the other set and fixed ----
    function reihe(u, frueh) {
      const L = u.mehr,
        m1 = P.M.get(u.id),
        a0 = frueh;
      let t = frueh,
        fest = frueh;
      const schuett = WASSER.has(m1.lager),
        vorlage = u.arbeit.filter(g => g.an && !['messen', 'wasserwaage', 'schauen', 'halten', 'saegen'].includes(g.art)).slice(0, 1);
      if (schuett) {
        for (const v of L) {
          const g = v.arbeit.length ? v : { ...v, arbeit: u.gegossen && u.gegossen.an ? [{ ...u.gegossen, an: verschoben(u.gegossen.an, m1, P.M.get(v.id)) }] : [] };
          t = schuette(g, v.id, t, 0, true);
        }
        D.marken.push({ a: a0, b: t, k: 2.2 });
        return t;
      }
      let crew = u.crew || mannschaft(u, m1);
      const macher = [...new Set([...vorlage, ...L.flatMap(v => v.arbeit)].map(g => wer(g.wer)))];
      // who fixes has no hands free to carry the bundle: somebody else hands it on
      if (macher.length && macher.some(w => crew.includes(w))) {
        const n = crew.length;
        crew = [];
        for (let k = 0; k < n; k++) {
          const h = helfer([...macher.slice(0, 1), ...crew]);
          if (h >= 0) crew.push(h);
        }
      }
      const paar = crew.length > 1,
        je = Math.max(1, Math.ceil(L.length / 3), Math.min(L.length, Math.floor((paar ? 60 : 26) / Math.max(0.5, m1.kg))));
      for (let k = 0; k < L.length; k += je) {
        const B = L.slice(k, k + je).map(v => last(v.id, crew)),
          sp = clamp(Math.floor(0.42 / Math.max(0.03, m1.l[1])), 1, 3);
        B.forEach((X, j) => {
          X.i = j;
          X.n = B.length;
          X.sp = (j % sp) - (Math.min(sp, B.length) - 1) / 2;
          X.zl = Math.floor(j / sp);
        });
        const Z = L.slice(k, k + je).map((v, j) => amZiel(v.id, B[j], v.setz || !u.setz ? v : { ...v, setz: { ...u.setz, teil: v.id, an: u.setz.an && verschoben(u.setz.an, m1, P.M.get(v.id)) } }));
        t = trage(B, Z[0], 0, 1.1);
        text(t - 2.5, t, satz(P, crew, 'tragen', B[0].id), B.length > 1 ? B.length + ' Stück' : '');
        B.forEach((X, j) => {
          const v = L[k + j];
          if (j) {
            // a step on to the next place
            t = 0;
            crew.forEach((w, r) => (t = Math.max(t, geh(w, Z[j][r] || Z[j][0], 0, TRAG, B.slice(j)))));
            const s = D.leute[crew[0]];
            if (paar && s.length) for (const [r, w] of crew.entries()) Object.assign(D.leute[w][D.leute[w].length - 1], { rolle: r, paar: crew[1 - r] });
            for (const Y of B.slice(j)) {
              const e = D.teile.get(Y.id);
              e[e.length - 1].b = Math.max(e[e.length - 1].b, t);
            }
          }
          const bisher = D.setzt && D.setzt.length ? D.setzt[D.setzt.length - 1].t : 0;
          t = setze(v.setz ? v : { ...v, setz: u.setz ? { ...u.setz, teil: null } : null }, B, j, Math.max(t, k + j ? bisher : frueh), 0.95);
          const G = v.arbeit.filter(g => g.an).slice(0, 1);
          if (G.length) fest = Math.max(fest, arbeite(G, t, null, true, crew));
          else if (vorlage.length)
            fest = Math.max(fest, arbeite(vorlage.map(g => ({ ...g, teil: X.id })), t, diff(X.m.c, m1.c), true, crew));
        });
      }
      const e = Math.max(t, fest);
      D.marken.push({ a: a0, b: e, k: 2.4 });
      return e;
    }
    const diff = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const verschoben = (an, m1, m2) => an.map((v, k) => v + m2.c[k] - m1.c[k]);
    // ---- a helping part taken away again: loosened, carried off and laid back ----
    function nimm(u, frueh) {
      const alle = [u, ...(u.mehr || [])];
      let t = frueh;
      const m = P.M.get(u.id),
        g = u.arbeit[0] || u.hol || u.setz || {},
        w = g.wer != null ? wer(g.wer) : helfer([]);
      for (const [k, v] of alle.entries()) {
        const mm = P.M.get(v.id),
          an = (v.arbeit[0] || {}).an || [mm.c[0], mm.c[1], clamp(mm.c[2], 0.1, 1.7)];
        t = Math.max(frueh, geh(w, platz(an, (v.arbeit[0] || {}).n, 0.5, w), 0));
        const d = k ? 0.7 : 1.5;
        tu(w, { art: 'holen', an, teil: v.id }, t, d);
        if (!k) text(t, t + 2.5, satz(P, [w], 'nehmen', u.id), alle.length > 1 ? alle.length + ' Stück' : '');
        teilSeg(v.id, { art: 'fort', a: t + d * 0.35, b: t + d, w });
        t += d;
      }
      if (alle.length > 2) D.marken.push({ a: frueh + 2, b: t, k: 2.2 });
      if (m.lager !== 'klein' && m.kg > 1) {
        const q = P.pose.get(u.id).stapel,
          s = q.stell0(0, 0.42);
        geh(w, { x: s[0], y: s[1], az: q.az }, 0, TRAG);
      }
      return t;
    }
    // ---------------- the units one after the other ----------------
    let frueh = 0.35;
    for (const u of posten(P, s)) {
      if (u.id && !u.nimmt) {
        const m = P.M.get(u.id);
        // what is sawn or marked before it is set happens at the trestles
        const vor = u.arbeit.filter(g => g.zeit != null && u.setz && u.setz.zeit != null && g.zeit < u.setz.zeit && ['saegen', 'schneiden', 'messen', 'bohren'].includes(g.art)),
          nach = u.arbeit.filter(g => !vor.includes(g));
        if (vor.length) frueh = arbeite(vor.map(g => ({ ...g, an: null })), frueh, null, false);
        u.crew = WASSER.has(m.lager) ? null : mannschaft(u, m);
        const t = bringe(u, u.id, frueh, 0, false);
        const halter = nach.some(g => g.art === 'halten');
        frueh = Math.max(t, u.gegossen ? t : nach.length ? arbeite(nach.filter(g => g !== u.gegossen), t, null, false, halter ? null : null) : t);
        if (u.gegossen) {
          const R = nach.filter(g => g !== u.gegossen);
          if (R.length) frueh = arbeite(R, t, null, false);
        }
        if (u.mehr) frueh = Math.max(frueh, reihe(u, t));
      } else if (u.id) frueh = nimm(u, frueh);
      else if (u.gang) {
        const w = wer(u.gang.wer),
          q = P.stapel.find(e => e.haufen) || P.tisch,
          x = q.stell0(0, 0.4),
          t = geh(w, { x: x[0], y: x[1], az: q.az }, 0);
        text(t - 0.5, t + 1.3, satz(P, [w], 'holen'), '');
        tu(w, { art: 'holen', an: [q.stell0(0, -0.3)[0], q.stell0(0, -0.3)[1], 0.5] }, t, HOLEN);
        if (u.gang.an) geh(w, platz(u.gang.an, u.gang.n, 0.7, w), 0, TRAG);
      } else frueh = Math.max(frueh, arbeite(u.frei, frueh, null, false));
    }
    let T = Math.max(frueh, ...D.leute.map(L => (L.length ? L[L.length - 1].b : 0))) + 0.35;
    // concrete hardens, paint dries: a quiet moment
    if (s.warten > 0) {
      const tage = s.warten >= 48 ? Math.round(s.warten / 24) + ' Tage' : s.warten >= 24 ? 'Einen Tag' : s.warten + ' Stunden';
      text(T, T + 2.6, tage + ' warten', 'danach geht es weiter');
      D.warten = { a: T, b: T + 2.6 };
      T += 2.6;
    }
    D.T = Math.max(T, s === SCHLUSS ? 9 : 2.5);
    // ---------------- who has nothing to do: steps out of the way and watches ----------------
    const ruf = (a, b) => {
      let best = null,
        bl = 0;
      for (const f of D.fokus) {
        const l = Math.min(b, f.b) - Math.max(a, f.a);
        if (l > bl) {
          bl = l;
          best = f;
        }
      }
      return best ? best.p : D.fokus.length ? D.fokus[D.fokus.length - 1].p : [(P.bau[0] + P.bau[1]) / 2, (P.bau[2] + P.bau[3]) / 2, 1];
    };
    for (let w = 0; w < N; w++) {
      const L = D.leute[w],
        h0 = (start && start[w]) || heim[w],
        voll = [];
      let x = h0.x,
        y = h0.y,
        az = h0.az,
        t = 0;
      const steh = (a, b) => {
        if (b - a < 0.02) return;
        const p = ruf(a, b),
          d = Math.hypot(p[0] - x, p[1] - y),
          zu = d > 0.3 ? azVon(p[0] - x, p[1] - y) : az;
        voll.push({ art: 'steh', a, b, x, y, x1: x, y1: y, az, az1: zu, blick: p });
        az = zu;
      };
      // somebody idle for the whole step who stands where work is done: goes to his spot first
      if (!L.length) {
        const im = imWeg(P, D, F, x, y, w);
        if (im || Math.hypot(heim[w].x - x, heim[w].y - y) > 0.4) {
          const z = im && s !== SCHLUSS ? ausweichen(P, D, F, w) : heim[w],
            p = pfad(F, [x, y], [z.x, z.y], null),
            W = wegAus(p.p),
            dt = Math.max(0.5, W.L / GEH + 0.4),
            a = 0.2 + w * 0.15;
          steh(0, a);
          voll.push({ art: 'geh', a, b: a + dt, w: W, s0: 0, s1: W.L, x1: z.x, y1: z.y, az, az1: z.az });
          x = z.x;
          y = z.y;
          az = z.az;
          t = a + dt;
          D.T = Math.max(D.T, t + 0.3);
        }
      }
      for (const q of L) {
        steh(t, q.a);
        q.az = az;
        voll.push(q);
        x = q.x1;
        y = q.y1;
        az = q.az1;
        t = q.b;
      }
      steh(t, D.T + 60);
      D.leute[w] = voll;
    }
    D.ende = D.leute.map(L => {
      const q = L[L.length - 1];
      return { x: q.x1, y: q.y1, az: q.az1 };
    });
    D.film = filmzeit(D);
    D.dauer = D.film.t[D.film.t.length - 1];
    P.geister += D.geister;
    return D;
  }
  const SCHLUSS = { schluss: true, titel: 'Fertig', setzt: [], nimmt: [], griffe: [] };
  // side by side in front of the building
  function feierabend(P) {
    const F = feld(P, P.W.schritte.length),
      B = P.bau,
      mx = (B[0] + B[1]) / 2,
      my = (B[2] + B[3]) / 2,
      O = [];
    for (let w = 0; w < LEUTE.length; w++) {
      const x0 = mx + (w - 1.5) * 0.85,
        y0 = B[3] + 2.3 + (w % 2) * 0.35,
        k = freieZelle(F, x0, y0, 10),
        q = k >= 0 && !freiBei(F, x0, y0) ? mitteVon(P.G, k) : [x0, y0];
      O.push({ x: q[0], y: q[1], az: azVon(mx - q[0], my - q[1]) });
    }
    return O;
  }
  const imWeg = (P, D, F, x, y, w) => {
    if (!freiBei(F, x, y)) return true;
    if (D.griffe.some(g => Math.hypot(g.an[0] - x, g.an[1] - y) < 0.9)) return true;
    return D.leute.some((L, v) => v !== w && L.some(q => Math.hypot(q.x1 - x, q.y1 - y) < 0.75));
  };
  function ausweichen(P, D, F, w) {
    const H = [P.heim[w], ...P.heim];
    for (const h of H) if (!imWeg(P, D, F, h.x, h.y, w)) return h;
    return P.heim[w];
  }
  // ---- the film's time: walking a little faster, a series much faster, a step 6 to 15 seconds ----
  function filmzeit(D) {
    const dt = 0.1,
      n = Math.max(1, Math.ceil(D.T / dt)),
      k0 = new Float32Array(n),
      hoch = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) * dt;
      let k = 1.3,
        m = 1.9;
      if (D.griffe.some(g => t >= g.a && t < g.b)) {
        k = 1;
        m = 1.7;
      }
      for (const q of D.marken)
        if (t >= q.a && t < q.b) {
          k = q.k;
          m = 9;
        }
      if (D.warten && t >= D.warten.a) k = m = 1;
      k0[i] = k;
      hoch[i] = m;
    }
    const summe = f => {
      let s = 0;
      for (let i = 0; i < n; i++) s += dt / Math.min(hoch[i], Math.max(1, k0[i] * f));
      return s;
    };
    const ziel = FILM[1] + (D.warten ? 1.5 : 0);
    let f = 1;
    if (summe(1) > ziel) {
      let a = 1,
        b = 12;
      for (let i = 0; i < 24; i++) {
        f = (a + b) / 2;
        if (summe(f) > ziel) a = f;
        else b = f;
      }
    }
    // the speed changes softly
    const v = new Float32Array(n);
    for (let i = 0; i < n; i++) v[i] = Math.min(hoch[i], Math.max(1, k0[i] * f));
    const g = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let s = 0,
        c = 0;
      for (let j = Math.max(0, i - 4); j <= Math.min(n - 1, i + 4); j++) {
        s += v[j];
        c++;
      }
      g[i] = s / c;
    }
    const t = new Float32Array(n + 1);
    for (let i = 0; i < n; i++) t[i + 1] = t[i] + dt / g[i];
    // a very short step is not rushed
    const z = t[n] < FILM[0] ? Math.min(1.35, FILM[0] / t[n]) : 1;
    if (z > 1) for (let i = 1; i <= n; i++) t[i] *= z;
    return { t, dt, v: g, z };
  }
  // film seconds → natural seconds, and how fast it runs there
  function natur(D, tf) {
    const t = D.film.t,
      n = t.length - 1;
    if (tf <= 0) return 0;
    if (tf >= t[n]) return D.T;
    let a = 0,
      b = n;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (t[m] <= tf) a = m;
      else b = m;
    }
    return Math.min(D.T, (a + (tf - t[a]) / (t[b] - t[a] || 1)) * D.film.dt);
  }
  const raffer = (D, tn) => D.film.v[clamp(Math.floor(tn / D.film.dt), 0, D.film.v.length - 1)] / D.film.z;
  // ---------------------------------------------------------------- where everything is at a moment ----------------------------------------------------------------
  // the rotation of a carried part for the forward direction f (its signs were chosen for the whole way)
  function trageQ(X, f) {
    const T = trageAchsen(X, f),
      v = X.vz || [1, 1, 1];
    return achsenQ(
      X.m.a,
      T.map((e, k) => [e[0] * v[k], e[1] * v[k], e[2] * v[k]])
    );
  }
  function wendeNah(A, q, ziel) {
    let best = q,
      bd = -1;
    const T = A.map(e => dreheQ(q, e, [0, 0, 0]));
    for (const [s, t] of WENDE) {
      const r = achsenQ(A, [
          [T[0][0] * s, T[0][1] * s, T[0][2] * s],
          [T[1][0] * t, T[1][1] * t, T[1][2] * t],
          [T[2][0] * s * t, T[2][1] * s * t, T[2][2] * s * t],
        ]),
        d = naeheQ(r, ziel);
      if (d > bd) {
        bd = d;
        best = r;
      }
    }
    return best;
  }
  function neuerStand() {
    const S = { leute: [], teile: new Map(), fokus: [0, 0, 0], griffe: [], text: null };
    for (let w = 0; w < LEUTE.length; w++)
      S.leute.push({ x: 0, y: 0, z: 0, az: 0, tut: 'steh', weg: 0, v: 0, g: null, t: 0, trag: null, l: [0, 0, 0], r: [0, 0, 0], einhand: false, blick: null, h: LEUTE[w].h, _i: 0, _d: null });
    return S;
  }
  const _p = [0, 0],
    _q = [0, 0],
    _v3 = [0, 0, 0],
    _w3 = [0, 0, 0],
    _q4 = [0, 0, 0, 1];
  function person(D, w, t, o) {
    const L = D.leute[w];
    if (o._d !== D) {
      o._d = D;
      o._i = 0;
    }
    let i = o._i;
    while (i > 0 && t < L[i].a) i--;
    while (i < L.length - 1 && t >= L[i].b) i++;
    o._i = i;
    const q = L[i];
    o.tut = q.art;
    o.g = q.g || null;
    o.t = Math.max(0, t - q.a);
    o.trag = q.trag || null;
    o.rolle = q.rolle || 0;
    o.blick = q.blick || null;
    o.setzt = q.setzt || null;
    o.seg = q;
    if (q.art === 'geh') {
      const T = q.b - q.a,
        k = gang(t - q.a, T),
        s = q.s0 + (q.s1 - q.s0) * k;
      aufWeg(q.w, s, _p);
      o.x = _p[0];
      o.y = _p[1];
      o.weg = s;
      o.v = (q.s1 - q.s0) / Math.max(0.3, T - 0.4);
      // the look: along the way, at its ends from and to the way one stands
      aufWeg(q.w, Math.min(q.w.L, s + 0.3), _p);
      aufWeg(q.w, Math.max(0, s - 0.3), _q);
      const d = Math.hypot(_p[0] - _q[0], _p[1] - _q[1]);
      let az = d > 0.02 ? azVon(_p[0] - _q[0], _p[1] - _q[1]) : q.az1;
      if (q.paar != null && q.trag && q.trag[0].art === 'kurz2' && q.vorn) az += 180;
      const e = Math.min(0.45, T * 0.3),
        ka = glatt((t - q.a) / e),
        kb = glatt((q.b - t) / e);
      az = q.az + dreh(q.az, az) * ka;
      o.az = q.az1 + dreh(q.az1, az) * kb;
    } else {
      o.x = q.x;
      o.y = q.y;
      o.v = 0;
      o.weg = 0;
      const k = glatt((t - q.a) / Math.min(0.5, Math.max(0.15, q.b - q.a)));
      o.az = q.az + dreh(q.az, q.az1) * k;
    }
    o.z = hoeheWeich(D.F, o.x, o.y);
    return o;
  }
  const _X = { x: 0, y: 0, z: 0, f: [0, 1], h: 1.8 };
  // the frame of the crew of X now
  function mannschaftJetzt(S, X) {
    const a = S.leute[X.leute[0]];
    if (X.leute.length === 1) {
      _X.x = a.x;
      _X.y = a.y;
      _X.z = a.z;
      _X.h = a.h;
      _X.f[0] = Math.sin(a.az * RAD);
      _X.f[1] = Math.cos(a.az * RAD);
    } else {
      const b = S.leute[X.leute[1]],
        d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      _X.x = (a.x + b.x) / 2;
      _X.y = (a.y + b.y) / 2;
      _X.z = (a.z + b.z) / 2;
      _X.h = (a.h + b.h) / 2;
      _X.f[0] = (a.x - b.x) / d;
      _X.f[1] = (a.y - b.y) / d;
    }
    return _X;
  }
  // the pose of a part: m its middle, q its rotation against how it will stand, s how far it has risen (poured), da: is it to be seen
  function teilPose(P, D, S, id, L, t, o) {
    const m = P.M.get(id),
      p0 = P.pose.get(id);
    let q = null;
    for (const e of L) if (t >= e.a) q = e;
    o.s = 1;
    o.da = true;
    if (!q) {
      if (L[0].art === 'fort') {
        setzeAuf(o, m.c, EINS);
        return o;
      }
      if (L[0].art === 'wachsen') {
        o.da = false;
        setzeAuf(o, m.c, EINS);
        return o;
      }
      setzeAuf(o, p0.m, p0.q);
      o.da = !p0.verdeckt;
      return o;
    }
    const k = q.b > q.a ? clamp((t - q.a) / (q.b - q.a), 0, 1) : 1;
    if (q.art === 'wachsen') {
      o.s = glatt(k);
      o.da = k > 0.001;
      setzeAuf(o, m.c, EINS);
      return o;
    }
    if (q.art === 'fort') {
      // into the hand of whoever takes it away
      const w = S.leute[q.w],
        g = glatt(k);
      o.m[0] = m.c[0] + (w.x - m.c[0]) * g * 0.8;
      o.m[1] = m.c[1] + (w.y - m.c[1]) * g * 0.8;
      o.m[2] = m.c[2] + (1 - m.c[2]) * g;
      o.q[0] = o.q[1] = o.q[2] = 0;
      o.q[3] = 1;
      o.da = k < 0.98;
      return o;
    }
    const X = q.X,
      C = mannschaftJetzt(S, X);
    trageLage(X, C, _v3);
    const qt = trageQ(X, C.f);
    if (q.art === 'mit' || (q.art === 'heben' && k >= 1)) {
      setzeAuf(o, _v3, qt);
      return o;
    }
    if (q.art === 'heben') {
      const g = glatt(k);
      for (let i = 0; i < 3; i++) o.m[i] = p0.m[i] + (_v3[i] - p0.m[i]) * g;
      o.m[2] += Math.sin(Math.PI * g) * 0.12;
      mischQ(X.q0, qt, g, o.q);
      return o;
    }
    // setting: to the spot before its place, then in
    const kn = 0.66;
    if (k < kn) {
      const g = glatt(k / kn);
      for (let i = 0; i < 3; i++) o.m[i] = _v3[i] + (m.c[i] + X.vor[i] - _v3[i]) * g;
      mischQ(qt, EINS, glatt(k / kn / 0.9), o.q);
    } else {
      const g = glatt((k - kn) / (1 - kn));
      for (let i = 0; i < 3; i++) o.m[i] = m.c[i] + X.vor[i] * (1 - g);
      o.q[0] = o.q[1] = o.q[2] = 0;
      o.q[3] = 1;
    }
    return o;
  }
  function setzeAuf(o, m, q) {
    o.m[0] = m[0];
    o.m[1] = m[1];
    o.m[2] = m[2];
    o.q[0] = q[0];
    o.q[1] = q[1];
    o.q[2] = q[2];
    o.q[3] = q[3];
  }
  function stand(P, D, t, S) {
    for (let w = 0; w < S.leute.length; w++) person(D, w, t, S.leute[w]);
    // nobody stands inside somebody else: two who come too close give way
    for (let a = 0; a < S.leute.length; a++)
      for (let b = a + 1; b < S.leute.length; b++) {
        const A = S.leute[a],
          B = S.leute[b];
        if (A.trag && B.trag && A.trag[0] === B.trag[0]) continue;
        const dx = B.x - A.x,
          dy = B.y - A.y,
          d = Math.hypot(dx, dy);
        if (d >= 0.55 || (A.tut === 'griff' && B.tut === 'griff')) continue;
        const nx = d > 1e-3 ? dx / d : Math.cos(A.az * RAD),
          ny = d > 1e-3 ? dy / d : -Math.sin(A.az * RAD),
          k = 0.55 - d,
          ka = A.tut === 'griff' ? 0 : B.tut === 'griff' ? 1 : 0.5;
        A.x -= nx * k * ka;
        A.y -= ny * k * ka;
        B.x += nx * k * (1 - ka);
        B.y += ny * k * (1 - ka);
      }
    for (const [id, L] of D.teile) {
      let o = S.teile.get(id);
      if (!o) S.teile.set(id, (o = { id, m: [0, 0, 0], q: [0, 0, 0, 1], s: 1, da: true }));
      teilPose(P, D, S, id, L, t, o);
    }
    // the hands of who carries
    for (const o of S.leute) {
      o.hand = false;
      if (!o.trag || !o.trag.length) continue;
      const X = o.setzt || o.trag[0],
        p = S.teile.get(X.id);
      if (!p) continue;
      if (o.tut === 'griff' && o.g.art === 'holen' && o.t < (o.g.b - o.g.a) * 0.3) continue;
      const G = griffe(X, o.rolle);
      for (const [k, z] of [
        [0, o.l],
        [1, o.r],
      ]) {
        const e = G[k],
          vz = X.vz || [1, 1, 1];
        for (let i = 0; i < 3; i++) _w3[i] = X.m.a[0][i] * e[0] * vz[0] + X.m.a[1][i] * e[1] * vz[1] + X.m.a[2][i] * e[2] * vz[2];
        dreheQ(p.q, _w3, _v3);
        z[0] = p.m[0] + _v3[0];
        z[1] = p.m[1] + _v3[1];
        z[2] = p.m[2] + _v3[2];
      }
      // left is left
      const rx = Math.cos(o.az * RAD),
        ry = -Math.sin(o.az * RAD);
      if ((o.l[0] - o.r[0]) * rx + (o.l[1] - o.r[1]) * ry > 0.02) {
        for (let i = 0; i < 3; i++) {
          const h = o.l[i];
          o.l[i] = o.r[i];
          o.r[i] = h;
        }
      }
      o.hand = true;
      o.einhand = X.art === 'schulter';
    }
    // what one looks at, what is said
    S.text = null;
    for (const x of D.texte) if (t >= x.a && t < x.b) S.text = x;
    let f = null;
    for (const x of D.fokus) if (t >= x.a && t < x.b) f = x;
    if (f) for (let i = 0; i < 3; i++) S.fokus[i] = f.p[i];
    return S;
  }
  // ---------------------------------------------------------------- where one looks from ----------------------------------------------------------------
  // the free part of the sight line a → b in front of the boxes K ([x0, x1, y0, y1, z0, z1]): true when nothing is in the way
  function freieSicht(a, b, K) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    for (const c of K) {
      let t0 = 0,
        t1 = 0.97;
      for (let k = 0; k < 3 && t0 <= t1; k++) {
        const lo = c[2 * k],
          hi = c[2 * k + 1];
        if (Math.abs(d[k]) < 1e-9) {
          if (a[k] < lo || a[k] > hi) t1 = -1;
          continue;
        }
        let ta = (lo - a[k]) / d[k],
          tb = (hi - a[k]) / d[k];
        if (ta > tb) [ta, tb] = [tb, ta];
        t0 = Math.max(t0, ta);
        t1 = Math.min(t1, tb);
      }
      if (t0 <= t1) return false;
    }
    return true;
  }
  // One or two views of a step: the way with the material (stacks and building), then the work itself. o: { az: where the camera is now
  // (compass from what it looks at), fov: the narrower opening angle of the free picture (degrees), hind: boxes of the world around }
  // → [{ t: from this natural second on, tgt, r, az, el }]
  function blick(P, D, o = {}) {
    const hind = o.hind || [],
      sin = Math.sin(((o.fov || 34) / 2) * RAD),
      steht = [];
    for (const T of P.W.teile) {
      const m = P.M.get(T.id);
      if (!stehtVor(P, T.id, D.i) || T.hilf) continue;
      // only what hides something: walls, roofs, boards – no single sticks
      const w = [m.box[1] - m.box[0], m.box[3] - m.box[2], m.box[5] - m.box[4]].sort((a, b) => b - a);
      if (w[0] > 0.5 && w[1] > 0.1) steht.push(m.box);
    }
    const bau = [],
      lager = [];
    for (const g of D.griffe) {
      const amLager = g.art === 'holen' && g.teil && !D.teile.get(g.teil)?.some(q => q.art === 'fort');
      const s = D.leute[g.wer].find(q => q.g === g),
        Q = amLager ? lager : bau,
        z = s ? hoehe(D.F, s.x, s.y) : 0;
      Q.push([g.an[0], g.an[1], g.an[2]]);
      if (s) Q.push([s.x, s.y, z + LEUTE[g.wer].h], [s.x, s.y, z + 0.1]);
    }
    for (const id of D.teile.keys()) {
      const m = P.M.get(id),
        h = [0, 1, 2].map(k => (m.a[0][k] * m.l[0]) / 2);
      bau.push([m.c[0] + h[0], m.c[1] + h[1], m.c[2] + h[2]], [m.c[0] - h[0], m.c[1] - h[1], m.c[2] - h[2]]);
    }
    if (!bau.length) {
      for (const x of [P.bau[0], P.bau[1]]) for (const y of [P.bau[2], P.bau[3]]) for (const z of [0.1, P.hoch]) bau.push([x, y, z]);
      for (const q of D.ende) bau.push([q.x, q.y, 1.7]);
    }
    const fasse = (Q, az0, nah) => {
      const b = kasten(Q),
        c = [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, clamp((b[4] + b[5]) / 2, 0.5, 6)];
      let ro = 0.7;
      for (const q of Q) ro = Math.max(ro, Math.hypot(q[0] - c[0], q[1] - c[1], (q[2] - c[2]) * 0.9));
      const r = clamp((ro / sin) * 1.06, nah, 24),
        tief = b[5] < 0.7;
      let best = null;
      for (const el of tief ? [30, 38, 22] : [17, 25, 34, 44])
        for (let da = 0; da < 360; da += 15) {
          const az = az0 + (da > 180 ? da - 360 : da),
            e = el * RAD,
            K = [c[0] + Math.sin(az * RAD) * Math.cos(e) * r, c[1] + Math.cos(az * RAD) * Math.cos(e) * r, c[2] + Math.sin(e) * r];
          let n = 0,
            f = 0;
          for (const q of Q) {
            n++;
            if (freieSicht(K, q, hind) && freieSicht(K, [q[0] + (K[0] - q[0]) * 0.04, q[1] + (K[1] - q[1]) * 0.04, q[2] + (K[2] - q[2]) * 0.04], steht)) f++;
          }
          // what stands round the camera itself: not inside a house or a crown
          const drin = hind.some(q => K[0] > q[0] && K[0] < q[1] && K[1] > q[2] && K[1] < q[3] && K[2] > q[4] && K[2] < q[5]),
            w = f / n - Math.abs(dreh(az0, az)) * 0.0011 - (el > 34 ? 0.12 : el > 25 ? 0.05 : 0) - (drin ? 2 : 0);
          if (!best || w > best.w + 1e-9) best = { w, az, el, frei: f / n };
        }
      return { tgt: c, r, az: best.az, el: best.el, frei: best.frei };
    };
    const az0 = o.az ?? 28,
      tErst = D.setzt && D.setzt.length ? Math.min(...D.setzt.map(q => q.t)) : 0,
      zwei = lager.length > 0 && tErst > 4;
    if (!zwei) return [Object.assign({ t: 0 }, fasse(bau, az0, 5))];
    const A = fasse([...bau, ...lager], az0, 6.5),
      B = fasse(bau, A.az, 4.6);
    // near enough to each other: one quiet view
    if (A.r < B.r * 1.35 && A.frei > 0.8) return [Object.assign({ t: 0 }, A)];
    return [Object.assign({ t: 0 }, A), Object.assign({ t: Math.max(1.5, tErst - 2.6) }, B)];
  }
  // ---------------------------------------------------------------- a plan where there is none ----------------------------------------------------------------
  // A building without a WERKPLAN of its own (GBWERK not there, a type it does not know): its parts by building phase, the like ones in one
  // step – so that everything planned can be watched. B: what GBBAU.build returns
  const PHASEN = ['', 'Fundament', 'Boden', 'Gerüst', 'Dachstuhl', 'Dach', 'Fassade', 'Anbau', 'Einrichtung'];
  const DING = {
    beton: ['Fundament', 'setzen', 'wasserwaage', 'Alle Fundamente liegen auf einer Höhe.'],
    platte: ['Platte', 'legen', 'klopfen', 'Die Platte wackelt nicht.'],
    holz: ['Balken', 'legen', 'schrauben', 'Das Holz sitzt bündig und im Winkel.'],
    boden: ['Diele', 'legen', 'schrauben', 'Die Fugen laufen gleichmäßig.'],
    trim: ['Leiste', 'setzen', 'schrauben', 'Die Kanten schließen bündig.'],
    fassV: ['Brett', 'setzen', 'schrauben', 'Die Bretter stehen senkrecht.'],
    fassH: ['Brett', 'setzen', 'schrauben', 'Die Bretter liegen waagerecht.'],
    schal: ['Schalung', 'setzen', 'haemmern', 'Kein Brett federt.'],
    glas: ['Scheibe', 'setzen', 'schrauben', 'Die Scheibe liegt ohne Spannung im Falz.'],
    zink: ['Blech', 'setzen', 'schrauben', 'Das Blech liegt überall an.'],
    kies: ['Kies', 'setzen', 'schaufeln', 'Der Kies liegt eben.'],
    erde: ['Erde', 'setzen', 'schaufeln', 'Die Erde ist locker und eben.'],
  };
  function notplan(B) {
    const teile = [],
      schritte = [],
      cx = 0,
      phs = [...new Set(B.parts.map(p => p.ph || 1))].sort((a, b) => a - b);
    let n = 0;
    for (const ph of phs) {
      const G = new Map();
      for (const p of B.parts) {
        if ((p.ph || 1) !== ph) continue;
        const T = { id: 't' + ++n, name: '', p: [p], m: p.m },
          m = masse(T),
          k = [p.m, ...m.l.map((v, i) => Math.round(v * (i ? 25 : 5))), m.a[0].map(v => Math.round(Math.abs(v))).join('')].join('|');
        T.masse = m;
        if (!G.has(k)) G.set(k, []);
        G.get(k).push(T);
      }
      const L = [...G.values()].map(v => ({ v, z: Math.min(...v.map(T => T.masse.box[4])) })).sort((a, b) => a.z - b.z);
      for (const { v } of L)
        for (let i = 0; i < v.length; i += 24) {
          const T = v.slice(i, i + 24).sort((a, b) => a.masse.c[0] - b.masse.c[0] || a.masse.c[1] - b.masse.c[1]),
            D = DING[T[0].m] || DING[T[0].m.replace(/^dach_.*/, 'schal')] || ['Teil', 'setzen', 'schauen', 'Es steht fest.'],
            m = T[0].masse,
            aussen = norm2(m.c[0] - cx || 0.01, m.c[1] || 0.01),
            zwei = brauchtZwei(m);
          for (const t of T) {
            t.name = D[0];
            t.kg = t.masse.kg;
            t.lager = t.masse.lager;
            delete t.masse;
            teile.push(t);
          }
          schritte.push({
            id: 's' + (schritte.length + 1),
            nr: schritte.length + 1,
            phase: PHASEN[ph] || 'Bau',
            titel: D[0] + (T.length > 1 ? ' (' + T.length + ' Stück) ' : ' ') + (D[1] === 'legen' ? 'legen' : 'setzen'),
            was: T.length > 1 ? 'Eines nach dem anderen an seinen Platz bringen und festmachen.' : 'An seinen Platz bringen und festmachen.',
            achten: D[3],
            fehler: '',
            sicher: '',
            werkzeug: [],
            material: [],
            leute: zwei ? 3 : 2,
            minuten: 10 + T.length * 3,
            warten: 0,
            setzt: T.map(t => t.id),
            nimmt: [],
            griffe: [
              { wer: 1, art: D[1], an: m.c, n: aussen, teil: T[0].id, mit: zwei ? 3 : null, dauer: 3, zeit: 0 },
              { wer: 0, art: D[2], an: [m.c[0] + (m.a[0][0] * m.l[0]) / 3, m.c[1] + (m.a[0][1] * m.l[0]) / 3, m.box[5]], n: aussen, teil: T[0].id, mit: null, dauer: 3, zeit: 1 },
            ],
          });
        }
    }
    return { v: 1, typ: (B.facts && B.facts.kind) || '', name: (B.facts && B.facts.name) || 'Bau', annahmen: [], teile, schritte, not: true };
  }
  return {
    LEUTE,
    FILM,
    ZELL,
    masse,
    ecken,
    kasten,
    plane,
    zustand,
    stehtVor,
    feld,
    hoehe,
    hoeheWeich,
    freiBei,
    freieZelle,
    pfad,
    wegAus,
    aufWeg,
    gang,
    posten,
    drehbuch,
    natur,
    raffer,
    neuerStand,
    stand,
    brauchtZwei,
    tragart,
    halb,
    trageLage,
    trageQ,
    griffe,
    mass,
    satz,
    azVon,
    dreh,
    glatt,
    achsenQ,
    achsenNah,
    dreheQ,
    mischQ,
    VERB,
    freieSicht,
    blick,
    notplan,
  };
})();
if (typeof window !== 'undefined') window.GGSCHREIN = GGSCHREIN;
