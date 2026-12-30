// ===================== echt-bauen „schau“: the building site – measures of the parts, stacks on free ground, a grid for the ways (GGSCHREIN, pure) =====================
// Falko, 22.12.2026: „… auch zeigen wie die Spielfigur oder Helfer samt Material und Vorbereitung das ganze Stück für Stück gut dokumentiert
// umsetzen.“ A WERKPLAN (docs/plans/auftraege/echt-bauen.md) says what is done in which order. Here: what its parts measure and weigh, where
// they lie before they are used (what is needed first on top), where one can walk, stand and watch.
//   plane(W, { frei })  → P: the site of a plan; frei(x, y): is this ground free of houses, trees, water
//   feld(P, i)          → the grid before step i: what blocks the way, what one steps over, floors
//   pfad(F, a, b, meide)→ a way round everything
// All in the building's own frame (x along the front, y towards the front, z up, metres); the screenplay: gg/gg_schau_buch.js, the
// stage that shows it: gg/gg_schau_kern.js.
export const GGSCHREIN = (() => {
  // the building team (GRIFF.wer: the four a plan names; natur-trupp: and two helpers): height for shoulders and hands. Who is there: P.da
  const LEUTE = [
    { id: 'falko', name: 'Falko', h: 1.8 },
    { id: 'christoph', name: 'Christoph', h: 1.79 },
    { id: 'sarah', name: 'Sarah', h: 1.68 },
    { id: 'ronald', name: 'Ronald', h: 1.76 },
    { id: 'helfer', name: 'Helfer', wer: 'der Helfer', mit: 'dem Helfer', h: 1.8 },
    { id: 'helferin', name: 'Helferin', wer: 'die Helferin', mit: 'der Helferin', h: 1.67 },
  ];
  // natur-trupp: who is on the site (1 … 6): with n people, the one one plays oneself first; [] is never returned
  const trupp = (n, ich = 0) =>
    [ich, ...LEUTE.map((l, w) => w).filter(w => w !== ich)].slice(0, clamp(Math.round(n) || 4, 1, LEUTE.length));
  const FORT = 4000; // where those are who are not there (metres): in nobody's way
  const RAD = Math.PI / 180,
    ZELL = 0.2, // the grid of the ways
    KOERPER = 0.24; // half a person's width
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const glatt = k => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const einheit = a => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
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
  // a bar in any direction { t: 'stab', von, bis, q: [width, height], n? }: along it, across, up (as gbau/gb_3d.js draws it)
  function stabAchsen(p) {
    const e = einheit([p.bis[0] - p.von[0], p.bis[1] - p.von[1], p.bis[2] - p.von[2]]),
      hoch = p.n || (Math.abs(e[2]) > 0.98 ? [1, 0, 0] : [0, 0, 1]),
      quer = einheit(kreuz(e, hoch));
    return [e, quer, kreuz(quer, e)];
  }
  function ecken(p) {
    const E = [];
    const quader = (x0, x1, y0, y1, z0, z1) => {
      for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) E.push([x, y, z]);
    };
    if (p.t === 'prism')
      for (const [b, z] of p.poly) for (const a of [p.a0, p.a1]) E.push(p.ax === 'x' ? [a, b, z] : [b, a, z]);
    else if (p.t === 'stab') {
      const A = stabAchsen(p),
        l = Math.hypot(p.bis[0] - p.von[0], p.bis[1] - p.von[1], p.bis[2] - p.von[2]);
      for (const u of [0, l])
        for (const v of [-p.q[0] / 2, p.q[0] / 2])
          for (const w of [-p.q[1] / 2, p.q[1] / 2])
            E.push([0, 1, 2].map(k => p.von[k] + A[0][k] * u + A[1][k] * v + A[2][k] * w));
    } else if (p.t === 'pipe') {
      const r = Math.max(p.r, p.r2 || 0),
        h = p.len / 2,
        [x, y, z] = p.c;
      if (p.ax === 'x') quader(x - h, x + h, y - r, y + r, z - r, p.half ? z : z + r);
      else if (p.ax === 'y') quader(x - r, x + r, y - h, y + h, z - r, p.half ? z : z + r);
      else quader(x - r, x + r, y - r, y + r, z - h, z + h);
    } else if (p.t === 'ball') {
      const s = p.s || [1, 1],
        v = p.sz || 1;
      quader(
        p.c[0] - p.r * s[0],
        p.c[0] + p.r * s[0],
        p.c[1] - p.r * s[1],
        p.c[1] + p.r * s[1],
        p.c[2] - p.r * v,
        p.c[2] + p.r * v
      );
    } else if (p.t === 'plane') quader(p.a[0], p.a[1], p.a[2], p.a[3], p.z, p.z + 0.004);
    else if (p.t === 'pflanze')
      quader(p.c[0] - 0.15, p.c[0] + 0.15, p.c[1] - 0.15, p.c[1] + 0.15, p.c[2], p.c[2] + 0.35 * (p.h || 1));
    else if (p.a) quader(p.a[0], p.a[1], p.a[2], p.a[3], p.a[4], p.a[5]);
    else if (p.e) return p.e; // v45-aufbau: a piece of the model says its eight corners itself (gg/gg_umzug.js)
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
    if (p.t === 'stab')
      return Math.hypot(p.bis[0] - p.von[0], p.bis[1] - p.von[1], p.bis[2] - p.von[2]) * p.q[0] * p.q[1];
    if (p.t === 'ball') return 4.2 * p.r * p.r * p.r * (p.sz || 1);
    if (p.t !== 'prism') return 0.0005;
    let f = 0;
    p.poly.forEach(([b, z], i) => {
      const n = p.poly[(i + 1) % p.poly.length];
      f += b * n[1] - n[0] * z;
    });
    return Math.abs(f / 2) * (p.a1 - p.a0);
  };
  const DICHTE = {
    holz: 480,
    bretter: 480,
    platten: 1200,
    glas: 2500,
    stein: 2300,
    schuett: 1700,
    blech: 7000,
    klein: 500,
  };
  const HOLZ = /^(holz|kvh|moebel|stamm|boden|fassV|fassH|schal|trim|liner)/;
  function lagerVon(T) {
    if (T.p[0] && /^(w_)?wasser$/.test(T.p[0].m)) return 'schuett'; // (natur-trupp: water is let in, not carried)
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
      if (p.t === 'stab') K.push(stabAchsen(p));
      else if (p.A)
        K.push(p.A); // v45-aufbau: … and which way it lies
      else if (p.t === 'prism') {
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
    const a = [best.A[o[0]], best.A[o[1]], null];
    a[2] = kreuz(a[0], a[1]); // right-handed, whatever the order
    const voll = T.p.reduce((s, p) => s + inhalt(p), 0) / Math.max(1e-6, best.l[0] * best.l[1] * best.l[2]);
    return {
      c,
      a,
      l: o.map(i => best.l[i]),
      hohl: !T.wo && T.p.length > 2 && voll < 0.22, // a frame, a trestle: more air than wood
      roll: !!T.roll, // v45-aufbau: heavy, it rides on a dolly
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
  // natur waerme: a device inside a house – nothing was stored in there, but one walks in: innen(x, y) → the height of its floor (0 the strip
  // round it), -1 a piece of furniture (one gets past in need), null outside
  function drinnen(P, innen) {
    const G = P.G;
    G.innen = new Float32Array(G.nx * G.ny);
    for (let k = 0; k < G.innen.length; k++) {
      const c = mitteVon(G, k),
        h = innen(c[0], c[1]);
      if (h == null) continue;
      G.welt[k] = 0;
      if (h < 0) G.lager[k] = 1;
      else G.innen[k] = h;
    }
    return P;
  }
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
    const G = F.G,
      weich =
        T.hilf || m.lager === 'klein' || m.lager === 'schuett' || T.p.some(p => p.t === 'pflanze' || p.t === 'huelle'),
      sperre = k => {
        if (F.zu[k] !== 1) F.zu[k] = weich ? 2 : 1;
      };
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
      if (p.t === 'stab') {
        // a slanting bar: where it is low enough to run into
        const n = Math.max(2, Math.ceil(Math.max(w, d) / 0.2));
        for (let i = 0; i <= n; i++) {
          const q = [0, 1, 2].map(k => p.von[k] + ((p.bis[k] - p.von[k]) * i) / n);
          // (a batten that braces for a while: one ducks under it, it costs time)
          if (q[2] < 1.85 && q[2] > 0.4)
            fuer(G, q[0], q[0], q[1], q[1], KOERPER * 0.8, k => (T.hilf ? (F.nied[k] = 1) : sperre(k)));
        }
        continue;
      }
      if (p.t === 'prism' && Math.min(w, d) > 0.4) {
        // something sloping (a rafter, a brace): only where it hangs low
        const n = 8,
          lang = w > d;
        for (let i = 0; i < n; i++) {
          const q = kasten(schnitt(p, i / n, (i + 1) / n, lang));
          if (q[4] < 1.85 && q[5] > 0.5) fuer(G, q[0], q[1], q[2], q[3], KOERPER, sperre);
        }
        continue;
      }
      fuer(G, b[0], b[1], b[2], b[3], KOERPER, sperre);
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
    // 1: closed (walls, the world), 2: in the way, but nothing that one could not get past in need (stacks, pots, heaps)
    for (let k = 0; k < n; k++) F.zu[k] = G.welt[k] ? 1 : G.lager[k] ? 2 : 0;
    if (G.innen) F.roh.set(G.innen); // (natur waerme: the floor of the house the device stands in)
    for (const T of P.W.teile)
      if (stehtVor(P, T.id, i)) trageBei(P, F, T.id, i);
      // v45-aufbau: … and what still stands where it will be fetched from (a frame one walks through is no wall there either)
      else if (T.wo && !T.tuer && P.gesetzt.has(T.id)) {
        const b = woKasten(P, T.id);
        if (b[4] < 1.85 && b[5] > 0.06)
          fuer(G, b[0], b[1], b[2], b[3], b[5] > 0.5 ? KOERPER : 0.1, k =>
            b[5] > 0.5 ? (F.zu[k] = Math.max(F.zu[k], T.wo.haus ? 1 : 2)) : (F.nied[k] = 1)
          );
      }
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
  // a part as it stands or lies in step i: over a lying frame one steps
  function trageBei(P, F, id, i) {
    const m = masseJetzt(P, id, i);
    if (!m.q) return trageEin(F, P.T.get(id), m);
    fuer(F.G, m.box[0], m.box[1], m.box[2], m.box[3], 0.1, k => (F.nied[k] = 1));
  }
  // a part that stands now, in the grid of the ways
  function dazu(P, F, id, i) {
    trageBei(P, F, id, i);
    if (F.neu) boeden(F);
    F.kosten = null;
  }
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
  // → { p: points, geist: straight through what stands (no way at all), nah: it ends where one gets nearest to b }
  function pfad(F, a, b, meide, not = 0) {
    const G = F.G,
      n = G.nx * G.ny;
    let ks = zelle(G, a[0], a[1]),
      kz = zelle(G, b[0], b[1]);
    if (ks < 0 || F.zu[ks]) ks = freieZelle(F, a[0], a[1]);
    if (kz < 0 || F.zu[kz]) kz = freieZelle(F, b[0], b[1]);
    const gerade = { p: [a, b], geist: true };
    if (ks < 0 || kz < 0) return gerade;
    if (!F.kosten) {
      const c = (F.kosten = new Float32Array(n));
      for (let j = 0, k = 0; j < G.ny; j++)
        for (let i = 0; i < G.nx; i++, k++) {
          if (F.nied[k]) c[k] += 1.2;
          if (i && j && i < G.nx - 1 && j < G.ny - 1 && !F.zu[k]) {
            if (F.zu[k - 1] || F.zu[k + 1] || F.zu[k - G.nx] || F.zu[k + G.nx]) c[k] += 0.7;
            if (Math.abs(F.hoch[k] - F.hoch[k - 1]) > 0.05 || Math.abs(F.hoch[k] - F.hoch[k - G.nx]) > 0.05)
              c[k] += 0.3;
          }
        }
    }
    if (!G.tmp)
      G.tmp = {
        kosten: new Float32Array(n),
        g: new Float64Array(n),
        von: new Int32Array(n),
        fertig: new Uint8Array(n),
      };
    const kosten = G.tmp.kosten;
    kosten.set(F.kosten);
    for (const m of meide || [])
      if (Math.hypot(m.x - a[0], m.y - a[1]) > 0.4 && Math.hypot(m.x - b[0], m.y - b[1]) > 0.4)
        fuer(G, m.x, m.x, m.y, m.y, 0.5, k => {
          kosten[k] += 5;
        });
    if (sicht(F, a, b, kosten)) return { p: [a, b] };
    const g = G.tmp.g.fill(1e9),
      von = G.tmp.von.fill(-1),
      durch = G.tmp.fertig.fill(0), // every cell is gone through once (equal ways to it doubled the work at every cell else)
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
      if (durch[k]) continue;
      durch[k] = 1;
      const i = k % G.nx,
        j = Math.floor(k / G.nx);
      for (const [u, v, w] of NB) {
        const x = i + u,
          y = j + v;
        if (x < 0 || y < 0 || x >= G.nx || y >= G.ny) continue;
        const q = y * G.nx + x;
        if (durch[q] || (F.zu[q] && !(not && F.zu[q] === 2)) || (u && v && (F.zu[k + u] || F.zu[k + v * G.nx])))
          continue;
        const c = g[k] + w * (1 + kosten[q] + (F.zu[q] ? 7 : 0));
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
    if (!ok) {
      // second try: past what one can get past; then as near as one gets
      if (!not) return pfad(F, a, b, meide, 1);
      if (not > 1) return gerade;
      return notweg(F, a, b, meide, kz, durch, hf, von, ks, gerade);
    }
    const L = [b];
    for (let k = von[kz]; k >= 0 && k !== ks; k = von[k]) L.push(mitteVon(G, k));
    L.push(a);
    L.reverse();
    // pulled straight …
    const Z = [L[0]];
    for (let i = 0; i < L.length - 1;) {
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
  // No way to b. From outside: to the reachable cell nearest to it. Shut in (in a raised bed, between pots): over the edge at the nearest
  // place where one gets out, then on
  function notweg(F, a, b, meide, kz, durch, hf, von, ks, gerade) {
    const G = F.G,
      n = durch.length,
      innen = durch.slice(),
      zi = von.slice();
    let nA = 0,
      best = -1,
      bd = 1e9;
    for (let k = 0; k < n; k++)
      if (innen[k]) {
        nA++;
        const d = hf(k);
        if (d < bd) {
          bd = d;
          best = k;
        }
      }
    // the region round b
    const L = [kz],
      um = new Uint8Array(n);
    um[kz] = 1;
    let aus = -1,
      ad = 1e9;
    for (let i = 0; i < L.length; i++) {
      const k = L[i],
        m = mitteVon(G, k),
        d = Math.hypot(m[0] - a[0], m[1] - a[1]);
      if (d < ad) {
        ad = d;
        aus = k;
      }
      for (const [u, v] of NB) {
        const x = (k % G.nx) + u,
          y = Math.floor(k / G.nx) + v;
        if (x < 0 || y < 0 || x >= G.nx || y >= G.ny) continue;
        const q = y * G.nx + x;
        if (um[q] || F.zu[q] === 1) continue;
        um[q] = 1;
        L.push(q);
      }
    }
    if (nA >= L.length) {
      if (best < 0) return gerade;
      const Z = [];
      for (let k = best; k >= 0 && k !== ks; k = zi[k]) Z.push(mitteVon(G, k));
      Z.push(a);
      return { p: runde(Z.reverse()), nah: true };
    }
    const w = pfad(F, mitteVon(G, aus), b, meide, 2);
    return w.geist ? gerade : { p: [a, ...w.p], geist: ad > 1.7, nah: w.nah };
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
      maxD = { holz: 1.15, bretter: 1.1, platten: 1.3, blech: 1.1, stein: 1.0 }[art] || 1,
      maxH = { holz: 0.75, bretter: 0.8, platten: 0.6, blech: 0.5, stein: 0.55 }[art] || 0.5;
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
      if (
        reihe.length &&
        (Math.max(v, naechste) > maxD ||
          (art !== 'stein' && Math.abs(l[2] - M.get(reihe[0]).l[2]) > 0.03 && v > maxD * 0.55))
      ) {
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
    for (let i = 0, n; i < am.length; i += n) {
      n = 1;
      for (let w = M.get(am[i]).box[1] - M.get(am[i]).box[0]; i + n < am.length; n++) {
        w += M.get(am[i + n]).box[1] - M.get(am[i + n]).box[0] + 0.15;
        if (w > 2.6) break;
      }
      const T = am.slice(i, i + n),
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
  // parts nobody fetches: they appear where they belong while the step is worked on (strings, holes, heaps of soil, strips, screws)
  const verstreut = (T, m) => T.p.length > 2 && m.l[0] > 1.5 && m.hohl && m.lager === 'klein' && m.kg < 5; // little pieces all over the building
  const ohneLager = (T, m) =>
    !T.wo &&
    (verstreut(T, m) ||
      (m.lager === 'schuett' && (T.hilf || /^(erde|sack|fl_|wasser|w_wasser)/.test(T.p[0].m))) ||
      (m.lager === 'klein' && m.kg < 4 && (m.l[1] < 0.03 || (T.p.length > 2 && m.l[0] > 1.2))));
  // v45-aufbau: a part that does not come from a stack but stands or lies somewhere (part.wo: { m, q } – the middle and the turn it has there against the place it will get): one takes hold of it
  // there. A thing is taken apart like that: the plan's places are where its pieces are laid down, wo is where they are in the building that stands
  const woKasten = (P, id) => {
    const T = P.T.get(id),
      c = P.M.get(id).c;
    return T.wo.box || (T.wo.box = kasten(T.p.flatMap(ecken).map(v => dreheQ(T.wo.q, [v[0] - c[0], v[1] - c[1], v[2] - c[2]], [0, 0, 0]).map((x, k) => x + T.wo.m[k])))); // prettier-ignore
  };
  // the ground plan of what stands together there: who takes something down from a roof or off a wall stands outside
  function woHaus(P) {
    if (P.woHaus !== undefined) return P.woHaus;
    const R = [1e9, -1e9, 1e9, -1e9];
    for (const id of P.gesetzt.keys()) {
      const T = P.T.get(id);
      if (!T.wo || !T.wo.haus) continue;
      const b = woKasten(P, id);
      for (let k = 0; k < 4; k += 2) {
        R[k] = Math.min(R[k], b[k]);
        R[k + 1] = Math.max(R[k + 1], b[k + 1]);
      }
    }
    return (P.woHaus = R[0] < R[1] ? R : null);
  }
  // … as a stack of its own: where one stands to take it (u along it, d away from it)
  function vorOrt(P, id) {
    const T = P.T.get(id),
      b = woKasten(P, id),
      H = T.wo.haus ? woHaus(P) : null,
      m = [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2];
    let n = T.wo.n;
    if (!n) {
      const R = H || P.bauH,
        dx = (m[0] - (R[0] + R[1]) / 2) / Math.max(0.5, R[1] - R[0]),
        dy = (m[1] - (R[2] + R[3]) / 2) / Math.max(0.5, R[3] - R[2]);
      n = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dy) || 1];
      if (!H) n = [-n[0], -n[1]]; // (what lies about: from the side of the building it goes to)
    }
    // its near edge; off a wall or a roof: outside the wall
    const e = Math.abs(n[0]) > 0.5 ? (n[0] > 0 ? [b[1], H && H[1]] : [-b[0], H && -H[0]]) : n[1] > 0 ? [b[3], H && H[3]] : [-b[2], H && -H[2]], // prettier-ignore
      rand = H && b[4] > 1.2 ? Math.max(e[0] - 0.25, e[1] - 0.12) : e[0],
      w = Math.abs(n[0]) > 0.5 ? b[3] - b[2] : b[1] - b[0],
      vx = [n[0], n[1], 0],
      ux = [vx[1], -vx[0], 0],
      o = Math.abs(n[0]) > 0.5 ? [n[0] * rand, m[1], 0] : [m[0], n[1] * rand, 0];
    return { art: 'wo', wo: true, ids: [id], w, d: 0, h: Math.min(1.5, b[5]), lage: [], o, ux, vx, R: b.slice(0, 4), az: azVon(-vx[0], -vx[1]), stell0: (u, d) => [o[0] + ux[0] * u + vx[0] * d, o[1] + ux[1] * u + vx[1] * d, 0] }; // prettier-ignore
  }
  function lagere(P) {
    const M = P.M,
      nach = new Map();
    for (const id of P.folge) {
      const m = M.get(id),
        a = m.lager,
        T = P.T.get(id);
      if (T.wo) {
        P.pose.set(id, { m: T.wo.m, q: T.wo.q, stapel: vorOrt(P, id), u: 0, verdeckt: false });
        continue;
      }
      if (P.ohne.has(id)) {
        P.pose.set(id, { m: m.c, q: EINS, stapel: null, u: 0, verdeckt: true });
        continue;
      }
      let k = a;
      if (m.hohl && m.l[2] > 0.12 && (a === 'holz' || a === 'bretter' || a === 'klein'))
        k = m.l[0] < 0.6 ? 'stein:rahmen' : 'klein';
      else if (a === 'holz' || a === 'bretter') k = m.l[0] < 1 ? 'bretter:kurz' : a;
      else if (a === 'klein' && m.l[0] > 1 && m.l[1] < 0.16) k = 'blech';
      else if (a === 'schuett') k = 'schuett:kies';
      if (!nach.has(k)) nach.set(k, []);
      nach.get(k).push(id);
    }
    const S = [];
    for (const [k, ids] of nach) {
      const art = k.split(':')[0];
      if (art === 'glas') S.push(...gestell(P, ids));
      else if (art === 'klein') S.push(...kleines(P, ids));
      else if (art === 'schuett') S.push({ art, ids, w: 1.6, d: 1.6, h: 0.62, lage: [], haufen: k.slice(8) });
      else S.push(...stapel(P, ids, art));
    }
    // (v45-aufbau: a building that is moved needs neither the table nor the trestles)
    if (!P.W.ohneHof && !S.some(s => s.tisch))
      S.push({ art: 'tisch', ids: [], w: 1.5, d: 0.7, h: 0.78, lage: [], tisch: true });
    // the trestles where one saws and marks out (a plan may bring its own)
    if (!P.W.ohneHof && ![...P.T.values()].some(T => /\bB(o|ö)ck/.test(T.name)))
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
    // helping parts beyond the building (trestles, heaps of soil, corner boards) keep their place
    for (const [id, m] of M) {
      const b = m.box;
      if (P.gesetzt.has(id) && b[5] > 0.05 && (b[0] < B[0] || b[1] > B[1] || b[2] < B[2] || b[3] > B[3]))
        belegt.push([b[0] - 0.75, b[1] + 0.75, b[2] - 0.75, b[3] + 0.75]);
    }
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
          ? [
              best.R[0] - 0.45,
              best.R[1] + 0.45,
              best.R[2] - (s.n[1] > 0 ? 1.05 : 0.5),
              best.R[3] + (s.n[1] > 0 ? 0.5 : 1.05),
            ]
          : [
              best.R[0] - (s.n[0] > 0 ? 1.05 : 0.5),
              best.R[1] + (s.n[0] > 0 ? 0.5 : 1.05),
              best.R[2] - 0.45,
              best.R[3] + 0.45,
            ]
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
      for (const id of q.ids)
        if (!P.pose.has(id)) P.pose.set(id, { m: zuB(0, q.d / 2, 0.2), q: EINS, stapel: q, u: 0, verdeckt: true });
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
  // ---------------------------------------------------------------- frames put together lying, raised later ----------------------------------------------------------------
  // step.liegt / step.richtet: { teile, um, achse, grad }: the turn of these parts round the axis through um while they lie
  const achseVon = a => (a === 'x' ? [1, 0, 0] : a === 'y' ? [0, 1, 0] : einheit(a));
  function liegende(P) {
    P.lieg = new Map();
    P.W.schritte.forEach((s, i) => {
      if (!s.liegt || !s.liegt.teile) return;
      const L = s.liegt,
        r = P.W.schritte.findIndex((q, j) => j > i && q.richtet && q.richtet.teile.some(id => L.teile.includes(id)));
      for (const id of L.teile)
        if (P.M.has(id))
          P.lieg.set(id, {
            um: L.um,
            achse: achseVon(L.achse),
            w: L.grad * RAD,
            ab: i,
            bis: r < 0 ? i + 1 : r,
            m: null,
          });
    });
  }
  // where a part of such a frame is in step i, k of the way up in the step that raises it → { m, q } or null (it is where it will stay)
  function lage(P, id, i, k = 0) {
    const e = P.lieg.get(id);
    if (!e || i < e.ab || i > e.bis) return null;
    const w = e.w * (i === e.bis ? 1 - k : 1),
      s = Math.sin(w / 2),
      q = [e.achse[0] * s, e.achse[1] * s, e.achse[2] * s, Math.cos(w / 2)],
      c = P.M.get(id).c,
      m = dreheQ(q, [c[0] - e.um[0], c[1] - e.um[1], c[2] - e.um[2]], [0, 0, 0]);
    for (let j = 0; j < 3; j++) m[j] += e.um[j];
    return { m, q };
  }
  // the measure of a part as it lies or stands in step i (c, a, box; q: its turn when it lies)
  function masseJetzt(P, id, i) {
    const e = P.lieg.get(id),
      m = P.M.get(id);
    if (!e || i < e.ab || i >= e.bis) return m;
    if (e.m) return e.m;
    const L = lage(P, id, e.ab),
      E = P.T.get(id)
        .p.flatMap(ecken)
        .map(v => dreheQ(L.q, [v[0] - m.c[0], v[1] - m.c[1], v[2] - m.c[2]], [0, 0, 0]).map((x, j) => x + L.m[j]));
    return (e.m = { ...m, c: L.m, a: m.a.map(v => dreheQ(L.q, v, [0, 0, 0])), box: kasten(E), q: L.q });
  }
  // ---------------------------------------------------------------- what the plan puts beside the building ----------------------------------------------------------------
  // The plan does not know what stands round the building: its trestles, the heap, the tub, the turf go to the nearest free spot when something
  // is in their place (a garden table, a tree). frei(x, y) in the building's frame → the same plan, or one with these things moved
  const BEWEGLICH = [
    /^(bock-|boecke|werkholz|musterholz|streichholz)/,
    /^aushub$/,
    /^aushub2/,
    /^soden/,
    /^mischkuebel/,
    /^haufen/,
  ];
  function schiebe(p, dx, dy) {
    const q = { ...p };
    if (p.a && p.a.length >= 4) q.a = p.a.map((v, k) => v + (k < 2 ? dx : k < 4 ? dy : 0));
    if (p.c) q.c = [p.c[0] + dx, p.c[1] + dy, ...p.c.slice(2)];
    for (const k of ['von', 'bis']) if (p[k]) q[k] = [p[k][0] + dx, p[k][1] + dy, p[k][2]];
    if (p.poly && p.ax) {
      const l = p.ax === 'x' ? dx : dy,
        b = p.ax === 'x' ? dy : dx;
      if (p.ax === 'z') q.poly = p.poly.map(e => [e[0] + dx, e[1] + dy]);
      else {
        q.a0 = p.a0 + l;
        q.a1 = p.a1 + l;
        q.poly = p.poly.map(e => [e[0] + b, e[1]]);
      }
    }
    return q;
  }
  function stelleUm(W, frei) {
    if (!frei || !W.teile) return W;
    const bau = [1e9, -1e9, 1e9, -1e9],
      weite = L => kasten(L.flatMap(T => T.p.flatMap(ecken)));
    for (const T of W.teile) {
      if (T.hilf || !T.p || !T.p.length) continue;
      const b = kasten(T.p.flatMap(ecken));
      for (let k = 0; k < 4; k++) bau[k] = k % 2 ? Math.max(bau[k], b[k]) : Math.min(bau[k], b[k]);
    }
    const belegt = [],
      um = new Map();
    for (const re of BEWEGLICH) {
      const L = W.teile.filter(T => T.hilf && T.p && T.p.length && re.test(T.id));
      if (!L.length) continue;
      const b = weite(L),
        gut = (dx, dy) => {
          const q = [b[0] + dx - 0.35, b[1] + dx + 0.35, b[2] + dy - 0.35, b[3] + dy + 0.35];
          if (dx || dy)
            for (const e of [bau, ...belegt])
              if (q[0] < e[1] + 0.25 && q[1] > e[0] - 0.25 && q[2] < e[3] + 0.25 && q[3] > e[2] - 0.25) return false;
          for (let x = q[0]; x <= q[1] + 1e-6; x += (q[1] - q[0]) / Math.ceil((q[1] - q[0]) / 0.25))
            for (let y = q[2]; y <= q[3] + 1e-6; y += (q[3] - q[2]) / Math.ceil((q[3] - q[2]) / 0.25))
              if (!frei(x, y)) return false;
          return true;
        };
      let d = [0, 0];
      if (!gut(0, 0))
        suche: for (let r = 0.4; r < 7; r += 0.4)
          for (let w = 0; w < 24; w++) {
            const e = [Math.sin((w * Math.PI) / 12) * r, Math.cos((w * Math.PI) / 12) * r];
            if (gut(e[0], e[1])) {
              d = e;
              break suche;
            }
          }
      belegt.push([b[0] + d[0], b[1] + d[0], b[2] + d[1], b[3] + d[1]]);
      if (d[0] || d[1]) um.set(re, { d, b, ids: new Set(L.map(T => T.id)) });
    }
    if (!um.size) return W;
    const von = id => [...um.values()].find(e => e.ids.has(id)),
      bei = p =>
        p &&
        [...um.values()].find(
          e => p[0] > e.b[0] - 0.7 && p[0] < e.b[1] + 0.7 && p[1] > e.b[2] - 0.7 && p[1] < e.b[3] + 0.7
        );
    return {
      ...W,
      teile: W.teile.map(T => {
        const e = von(T.id);
        return e ? { ...T, p: T.p.map(p => schiebe(p, e.d[0], e.d[1])) } : T;
      }),
      schritte: W.schritte.map(s => {
        let neu = false;
        const griffe = (s.griffe || []).map(g => {
          const e = (g.teil && von(g.teil)) || (!g.teil && !g.liegend && bei(g.an));
          if (!e) return g;
          neu = true;
          const h = { ...g };
          for (const k of ['an', 'an2', 'stand', 'stand2'])
            if (g[k]) h[k] = [g[k][0] + e.d[0], g[k][1] + e.d[1], ...g[k].slice(2)];
          return h;
        });
        return neu ? { ...s, griffe } : s;
      }),
    };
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
      da: (o.da && o.da.length ? o.da : trupp(o.leute || 4)).slice(), // natur-trupp: who is there
    };
    for (const T of W.teile) {
      if (!T.p || !T.p.length) continue;
      P.T.set(T.id, T);
      P.M.set(T.id, masse(T));
    }
    W.teile = W.teile.filter(T => P.T.has(T.id));
    liegende(P);
    W.schritte.forEach((s, i) => {
      for (const id of s.setzt || [])
        if (P.T.has(id) && !P.gesetzt.has(id)) {
          P.gesetzt.set(id, i);
          P.folge.push(id);
        }
      for (const id of s.nimmt || []) if (P.T.has(id)) P.genommen.set(id, i);
    });
    // echt-bauen umbau: what stands already (da) is there before the first step; what of it goes finds a place on the stacks
    for (const T of W.teile)
      if (T.da && !P.gesetzt.has(T.id)) {
        P.gesetzt.set(T.id, -1);
        if (P.genommen.has(T.id)) P.folge.push(T.id);
      }
    // what the plan never has carried and nobody would carry
    const geholt = new Set(
      W.schritte.flatMap(s =>
        (s.griffe || []).filter(g => g.teil && /^(holen|tragen|setzen|legen)$/.test(g.art)).map(g => g.teil)
      )
    );
    P.ohne = new Set(
      [...P.M]
        .filter(([id, m]) => (!geholt.has(id) || verstreut(P.T.get(id), m)) && ohneLager(P.T.get(id), m))
        .map(([id]) => id)
    );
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
    // the footprint of what stands upright (walls, posts): who works at the roof from outside stands beyond it
    const W0 = [1e9, -1e9, 1e9, -1e9];
    for (const [id, m] of P.M)
      if (P.gesetzt.has(id) && !P.T.get(id).hilf && m.box[4] < 1 && m.box[5] > 0.9 && m.lager !== 'klein')
        for (let k = 0; k < 4; k += 2) {
          W0[k] = Math.min(W0[k], m.box[k]);
          W0[k + 1] = Math.max(W0[k + 1], m.box[k + 1]);
        }
    P.wand = W0[0] < W0[1] ? W0 : um;
    P.bauH = alle.map((v, k) => (k % 2 ? Math.min(v, um[k] + 1.3) : Math.max(v, um[k] - 1.3)));
    P.hoch = Math.max(
      0.3,
      ...[...P.M].filter(([id]) => P.gesetzt.has(id) && !P.T.get(id).hilf).map(([, m]) => m.box[5])
    );
    const r = [P.bauH[0] - 9.5, P.bauH[1] + 9.5, P.bauH[2] - 9.5, P.bauH[3] + 9.5];
    // v45-aufbau: … with where things come from
    for (const id of P.gesetzt.keys())
      if (P.T.get(id).wo) {
        const b = woKasten(P, id);
        for (let k = 0; k < 4; k += 2) {
          r[k] = Math.min(r[k], b[k] - 7);
          r[k + 1] = Math.max(r[k + 1], b[k + 1] + 7);
        }
      }
    // … and where they are when they go straight on from the film before (ankunft: a list)
    if (W.ankunft && Array.isArray(W.ankunft[0]))
      for (const q of W.ankunft)
        for (const k of [0, 1]) {
          r[2 * k] = Math.min(r[2 * k], q[k] - 2);
          r[2 * k + 1] = Math.max(r[2 * k + 1], q[k] + 2);
        }
    P.rast = W.ohneHof ? new Set() : pausen(W); // natur-trupp
    P.G = gitter(r, o.frei || (() => true));
    P.stapel = lagere(P);
    P.saege = P.stapel.find(s => s.saege);
    P.tisch = P.stapel.find(s => s.tisch);
    P.heim = heimat(P);
    // two wheelbarrows wait beside what is heavy or loose
    P.karren = [];
    if (
      [...P.M].some(
        ([id, m]) =>
          P.gesetzt.has(id) && !P.T.get(id).hilf && ((m.lager === 'stein' && m.kg > 7) || m.lager === 'schuett')
      )
    ) {
      const F = { G: P.G, zu: P.G.welt.map((v, k) => v | P.G.lager[k]) },
        q =
          P.stapel.find(e => e.haufen) ||
          P.stapel.find(e => e.art === 'stein') ||
          P.tisch ||
          ([...P.pose.values()].find(e => e.stapel) || {}).stapel;
      for (const u of [q.w / 2 + 0.75, -q.w / 2 - 0.75, q.w / 2 + 1.6, 0])
        if (P.karren.length < 2) {
          const s = q.stell0(u, 0.1),
            z = freieZelle(F, s[0], s[1], 8);
          if (z < 0) continue;
          const c = mitteVon(P.G, z);
          if (P.karren.every(e => Math.hypot(e.x - c[0], e.y - c[1]) > 0.8))
            P.karren.push({ x: c[0], y: c[1], az: q.az });
        }
    }
    return P;
  }
  // natur-trupp: the steps before which all of them take a break: between two parts of the work, not oftener than every seventh step, never in
  // the first steps nor before the last ones
  function pausen(W) {
    const R2 = new Set();
    let v = 0;
    W.schritte.forEach((s, i) => {
      if (i < 4 || i - v < 7 || i > W.schritte.length - 3 || s.phase === W.schritte[i - 1].phase) return;
      R2.add(i);
      v = i;
    });
    return R2;
  }
  // v45-aufbau: where people come into the picture at the first step – at the edge of the site towards the place they come from (von, in the plan's frame), one behind the other; or (von: a list
  // [x, y, az]) where the film before this one left them. → as a screenplay's `ende`
  function ankunft(P, von) {
    const G = P.G,
      F = { G, zu: G.welt.map((v, k) => v | G.lager[k]) },
      B = P.bauH,
      c = [(B[0] + B[1]) / 2, (B[2] + B[3]) / 2],
      rand = [G.x0 + 0.7, G.x0 + G.nx * ZELL - 0.7, G.y0 + 0.7, G.y0 + G.ny * ZELL - 0.7],
      liste = Array.isArray(von[0]),
      e = liste ? null : norm2(von[0] - c[0], von[1] - c[1]),
      belegt = [];
    // how far one gets from the middle towards that place before the grid ends
    let s = 1e9;
    if (e)
      for (const k of [0, 1])
        if (Math.abs(e[k]) > 1e-6) s = Math.min(s, ((e[k] > 0 ? rand[2 * k + 1] : rand[2 * k]) - c[k]) / e[k]);
    return {
      leute: LEUTE.map((_, w) => {
        const n = P.da.indexOf(w);
        if (n < 0 || (liste && !von[n % von.length])) return { x: FORT, y: FORT, az: 0 };
        const q = liste
          ? von[n % von.length]
          : [
              c[0] + e[0] * (s - n * 0.95) + e[1] * (n % 2 ? 0.35 : -0.35),
              c[1] + e[1] * (s - n * 0.95) - e[0] * (n % 2 ? 0.35 : -0.35),
            ];
        let p = [clamp(q[0], rand[0], rand[1]), clamp(q[1], rand[2], rand[3])];
        if (!freiBei(F, p[0], p[1]) || belegt.some(b => Math.hypot(b[0] - p[0], b[1] - p[1]) < 0.55)) {
          // (v51: however large what lies there is – the wood of the old lean-to is five metres deep, and two of them began their day in the middle of it)
          const z = freieZelle(F, p[0], p[1], Math.max(G.nx, G.ny));
          if (z >= 0) p = mitteVon(G, z);
        }
        belegt.push(p);
        return { x: p[0], y: p[1], az: liste ? q[2] : azVon(-e[0], -e[1]) };
      }),
    };
  }
  // natur-trupp: other people on the same site: their places are found anew, the stacks stay
  function besetze(P, da) {
    P.da = da.slice();
    P.heim = heimat(P);
    return P;
  }
  // a spot for everybody without work to stand and watch: round the building, apart from each other, out of the ways to the stacks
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
    const O = [],
      N = Math.max(4, P.da.length); // (four places at least: the first four stand where they always stood)
    for (const weit of [1.6, 1.0, 0.6]) {
      for (const k of K) {
        if (O.length >= N) break;
        if (O.every(q => Math.hypot(q.x - k.x, q.y - k.y) > weit)) O.push(k);
      }
      if (O.length >= N) break;
    }
    while (O.length < N) O.push({ x: cx + O.length * 0.8 - 1.2, y: B[3] + 1.4 });
    // natur-trupp: by person – who is not there is far away
    return LEUTE.map((l, w) => {
      const q = O[P.da.indexOf(w)];
      return q ? { x: q.x, y: q.y, az: azVon(cx - q.x, cy - q.y) } : { x: FORT + w * 9, y: FORT, az: 0 };
    });
  }
  return {
    LEUTE,
    trupp,
    besetze,
    FORT,
    ZELL,
    RAD,
    KOERPER,
    clamp,
    glatt,
    dot,
    norm2,
    azVon,
    dreh,
    achsenQ,
    achsenNah,
    dreheQ,
    mischQ,
    naeheQ,
    WENDE,
    EINS,
    masse,
    ecken,
    kasten,
    zelle,
    fuer,
    mitteVon,
    trageEin,
    dazu,
    feld,
    hoehe,
    hoeheWeich,
    freiBei,
    freieZelle,
    pfad,
    wegAus,
    aufWeg,
    gang,
    plane,
    woKasten,
    ankunft,
    drinnen,
    stelleUm,
    achseVon,
    lage,
    masseJetzt,
    zustand,
    stehtVor,
  };
})();
if (typeof window !== 'undefined') window.GGSCHREIN = GGSCHREIN;
