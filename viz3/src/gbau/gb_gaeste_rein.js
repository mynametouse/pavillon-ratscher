// ===================== natur-gaeste 1: guests in the garden – who comes, where they walk, what they do (GBGAESTE, pure) =====================
// Falko, 22.12.2026: „Gäste und Gartenfest – bis zwölf Leute kommen, nehmen deine Wege, sitzen, grillen. Du siehst, ob Platz und Wege reichen.“
// A party is worked out here without a page and without three.js (viz3/test/unit/natur_gaeste.test.mjs): the garden as a grid of 25 cm (what is
// built, planted or water is closed), the guests as people of 40 cm who look for a way, give way, queue, sit, stand together, eat, play and leave.
// gg/gg_gaeste.js reads the garden, calls takt(dt) and shows them; gb_gaeste_regeln.js says afterwards what the garden lacks.
//   GBGAESTE.netz(W)               the grid of a garden: W = { rand, zugang: [[x, y] …], zu: [polygon …], wege: [{ id, name, L, b, art }], plaetze: [{ id, name, P }],
//                                  zuF(x, y) closed by a rule, teuer: [polygon …] walked round if possible,
//                                  sitze: [{ id, gr, name, x, y, yaw, h, art }], orte: [{ id, gr, name, x, y, art }], grill, tisch: { x, y, yaw } }
//   GBGAESTE.gaeste(fest, n, k)    who comes: [{ i, fig, g, h, kind, gruppe }]
//   GBGAESTE.fest(N, { fest, n, k })  → F: F.takt(dt) one step · F.G the guests { x, y, az, v, tun … } · F.min the time of day in minutes ·
//                                  F.ende all have left · F.mess what was measured on the way
//   GBGAESTE.durch(F)              the whole party at once (0.1 s steps) → F
// Metres, x east, y north; az compass degrees (0 north, 90 east) of where somebody looks. The same k: the same party.
export const GBGAESTE = (() => {
  const Z = 0.25, // cell of the grid
    LEIB = 0.21, // half a person: that much nothing closed comes near to his middle
    NAH = 0.46, // two people never closer than this …
    ENG = 0.33, // … but when one squeezes past sideways
    TAKT = 0.75; // minutes of the party in a second one watches
  const RAD = Math.PI / 180;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const azVon = (dx, dy) => ((Math.atan2(dx, dy) / RAD) % 360) + (dx < 0 ? 360 : 0);
  const dreh = (a, b) => ((((b - a) % 360) + 540) % 360) - 180;
  const wuerfel = k => {
    let a = (Math.imul((k | 0) + 1, 2654435761) ^ 0x5bd1e995) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const FESTE = {
    kaffee: { name: 'Kaffee am Nachmittag', von: 15 * 60, bis: 18 * 60, tisch: 'Kuchen', grill: false, laut: 66 },
    grill: { name: 'Grillabend', von: 17.5 * 60, bis: 22.6 * 60, tisch: 'Salate', grill: true, laut: 70 },
    kinder: { name: 'Kindergeburtstag', von: 15 * 60, bis: 18.5 * 60, tisch: 'Kuchen', grill: false, laut: 68 },
    wein: { name: 'Weinabend', von: 19 * 60, bis: 23 * 60, tisch: 'Käse und Wein', grill: false, laut: 67 },
  };
  const ZAHLEN = [2, 4, 8, 12];
  // the figures of the streets and the village (chars/*.json): no likeness of anybody, their age as it looks, their height
  const FIGUREN = [
    { fig: 'vk_f02', g: 'f', h: 1.68, alter: 44 },
    { fig: 'vk_m07', g: 'm', h: 1.78, alter: 48 },
    { fig: 'vk_f14', g: 'f', h: 1.63, alter: 58 },
    { fig: 'vk_m02', g: 'm', h: 1.81, alter: 39 },
    { fig: 'dorf_heike', g: 'f', h: 1.7, alter: 36 },
    { fig: 'dorf_jens', g: 'm', h: 1.84, alter: 33 },
    { fig: 'dorf_ingrid', g: 'f', h: 1.62, alter: 66 },
    { fig: 'dorf_gerhard', g: 'm', h: 1.74, alter: 68 },
    { fig: 'vk_f15', g: 'f', h: 1.69, alter: 35 },
    { fig: 'dorf_uwe', g: 'm', h: 1.77, alter: 55 },
    { fig: 'dorf_katrin', g: 'f', h: 1.66, alter: 41 },
    { fig: 'dorf_manfred', g: 'm', h: 1.72, alter: 62 },
  ];
  // children: the youngest figures, small, with a bigger head and clothes of their own colours (gg/gg_gaeste_fig.js)
  const KINDER = [
    { fig: 'vk_m16', g: 'm', h: 1.24, alter: 8, farbe: 0 },
    { fig: 'vk_m20', g: 'm', h: 1.36, alter: 10, farbe: 1 },
    { fig: 'vk_m16', g: 'm', h: 1.31, alter: 9, farbe: 2 },
    { fig: 'vk_m20', g: 'm', h: 1.18, alter: 7, farbe: 3 },
    { fig: 'vk_m16', g: 'm', h: 1.4, alter: 11, farbe: 4 },
    { fig: 'vk_m20', g: 'm', h: 1.27, alter: 8, farbe: 5 },
  ];
  const kinderZahl = (fest, n) =>
    fest === 'kinder'
      ? Math.min(KINDER.length, Math.max(1, Math.round(n * 0.5)))
      : fest === 'wein' || n < 8
        ? 0
        : n < 12
          ? 1
          : 2;
  function gaeste(fest, n, k = 1) {
    const R = wuerfel(k * 7 + n),
      nk = kinderZahl(fest, n),
      ab = Math.floor(R() * FIGUREN.length),
      L = [];
    for (let i = 0; i < n - nk; i++) L.push(Object.assign({ kind: false }, FIGUREN[(ab + i) % FIGUREN.length]));
    for (let i = 0; i < nk; i++) L.push(Object.assign({ kind: true }, KINDER[i]));
    // small groups: two or three who come together, a child always with a grown-up
    const E = L.filter(q => !q.kind),
      K = L.filter(q => q.kind),
      out = [];
    let gr = 0;
    while (E.length) {
      const m = Math.min(E.length, R() < 0.25 ? 1 : R() < 0.8 ? 2 : 3);
      for (const q of E.splice(0, m)) out.push(Object.assign(q, { gruppe: gr }));
      gr++;
    }
    K.forEach((q, i) => out.push(Object.assign(q, { gruppe: i % gr })));
    out.sort((a, b) => a.gruppe - b.gruppe);
    return out.map((q, i) => Object.assign(q, { i }));
  }

  // ---------------------------------------------------------------- the grid ----------------------------------------------------------------
  const inP = (P, x, y) => {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const a = P[i],
        b = P[j];
      if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  };
  const strecke = (x, y, a, b) => {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      l = ux * ux + uy * uy,
      t = l ? clamp(((x - a[0]) * ux + (y - a[1]) * uy) / l, 0, 1) : 0;
    return Math.hypot(a[0] + ux * t - x, a[1] + uy * t - y);
  };
  const zumRand = (P, x, y) => {
    let d = 1e9;
    for (let i = 0; i < P.length; i++) d = Math.min(d, strecke(x, y, P[i], P[(i + 1) % P.length]));
    return d;
  };
  const zurLinie = (L, x, y) => {
    let d = 1e9;
    for (let i = 0; i + 1 < L.length; i++) d = Math.min(d, strecke(x, y, L[i], L[i + 1]));
    return d;
  };
  const kasten = P => {
    const q = [1e9, -1e9, 1e9, -1e9];
    for (const [x, y] of P) {
      if (x < q[0]) q[0] = x;
      if (x > q[1]) q[1] = x;
      if (y < q[2]) q[2] = y;
      if (y > q[3]) q[3] = y;
    }
    return q;
  };
  function netz(W) {
    const b = kasten(W.rand.concat(W.zugang)),
      x0 = b[0] - 1,
      y0 = b[2] - 1,
      nx = Math.ceil((b[1] + 1 - x0) / Z),
      ny = Math.ceil((b[3] + 1 - y0) / Z),
      n = nx * ny,
      zu = new Uint8Array(n).fill(1),
      weg = new Int16Array(n).fill(-1),
      platz = new Int16Array(n).fill(-1),
      frei = new Float32Array(n),
      kost = new Float32Array(n);
    const mx = i => x0 + (i + 0.5) * Z,
      my = j => y0 + (j + 0.5) * Z;
    const ueber = (P, m, f) => {
      const q = kasten(P),
        i0 = Math.max(0, Math.floor((q[0] - m - x0) / Z)),
        i1 = Math.min(nx - 1, Math.floor((q[1] + m - x0) / Z)),
        j0 = Math.max(0, Math.floor((q[2] - m - y0) / Z)),
        j1 = Math.min(ny - 1, Math.floor((q[3] + m - y0) / Z));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * nx + i, mx(i), my(j));
    };
    ueber(W.rand, 0, (c, x, y) => {
      if (inP(W.rand, x, y) && zumRand(W.rand, x, y) > 0.3) zu[c] = 0;
    });
    // (a cell is 25 cm: its middle a little farther off than half a person, so that no point of an open cell is too near)
    const M = LEIB + Z * 0.5;
    for (const P of W.zu)
      ueber(P, M, (c, x, y) => {
        if (!zu[c] && (inP(P, x, y) || zumRand(P, x, y) < M)) zu[c] = 1;
      });
    // what is closed by a rule of its own (the brook's ditch)
    if (W.zuF) for (let c = 0; c < n; c++) if (!zu[c] && W.zuF(mx(c % nx), my((c / nx) | 0))) zu[c] = 1;
    // the way in stays open: over the bridge, through the gate
    ueber(W.zugang, 1, (c, x, y) => {
      if (zurLinie(W.zugang, x, y) < 0.8) zu[c] = 0;
    });
    W.wege.forEach((w, k) =>
      ueber(w.L, w.b / 2, (c, x, y) => {
        if (zurLinie(w.L, x, y) <= Math.max(0.2, w.b / 2)) weg[c] = k;
      })
    );
    W.plaetze.forEach((p, k) =>
      ueber(p.P, 0, (c, x, y) => {
        if (inP(p.P, x, y)) platz[c] = k;
      })
    );
    // how far to the nearest closed cell (two sweeps)
    for (let c = 0; c < n; c++) frei[c] = zu[c] ? 0 : 1e3;
    const D = Z * Math.SQRT2;
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const c = j * nx + i;
        frei[c] = Math.min(frei[c], frei[c - 1] + Z, frei[c - nx] + Z, frei[c - nx - 1] + D, frei[c - nx + 1] + D);
      }
    for (let j = ny - 2; j > 0; j--)
      for (let i = nx - 2; i > 0; i--) {
        const c = j * nx + i;
        frei[c] = Math.min(frei[c], frei[c + 1] + Z, frei[c + nx] + Z, frei[c + nx + 1] + D, frei[c + nx - 1] + D);
      }
    for (let c = 0; c < n; c++)
      kost[c] = (weg[c] >= 0 ? 1 : platz[c] >= 0 ? 1.08 : 1.55) + (frei[c] < 0.6 ? (0.6 - frei[c]) * 1.6 : 0);
    // where one does not like to walk: a flower meadow, the edge of the bank
    for (const P of W.teuer || [])
      ueber(P, 0, (c, x, y) => {
        if (weg[c] < 0 && inP(P, x, y)) kost[c] += 2.6;
      });
    const N = { W, x0, y0, nx, ny, zu, weg, platz, frei, kost, gut: new Uint8Array(n) };
    N.zelle = (x, y) => {
      const i = Math.floor((x - x0) / Z),
        j = Math.floor((y - y0) / Z);
      return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i;
    };
    N.offen = (x, y) => {
      const c = N.zelle(x, y);
      return c >= 0 && !zu[c];
    };
    N.mitte = c => [mx(c % nx), my((c / nx) | 0)];
    // what one can get to from the gate
    const s = N.zelle(W.zugang[0][0], W.zugang[0][1]),
      Q = [s];
    N.gut[s] = 1;
    while (Q.length) {
      const c = Q.pop();
      for (const d of [1, -1, nx, -nx])
        if (c + d >= 0 && c + d < n && !zu[c + d] && !N.gut[c + d]) {
          N.gut[c + d] = 1;
          Q.push(c + d);
        }
    }
    N.arb = { g: new Float32Array(n), von: new Int32Array(n), st: new Uint32Array(n), nr: 0, hf: [], hc: [] };
    N.sitze = (W.sitze || [])
      .map(q => Object.assign({ wer: null, zuP: null, mal: 0 }, q))
      .filter(q => {
        // the place one sits down from: in front of the seat, else the nearest open place around it
        const v = q.art === 'boden' ? 0 : 0.62,
          p = nahe(N, q.x + Math.sin(q.yaw * RAD) * v, q.y + Math.cos(q.yaw * RAD) * v, 0.4) || nahe(N, q.x, q.y, 1.6);
        q.zuP = p;
        return !!p;
      });
    N.orte = (W.orte || [])
      .map(q => {
        const p = nahe(N, q.x, q.y, q.r || 3.2);
        return p ? Object.assign({ mal: 0 }, q, { zuP: p }) : null;
      })
      .filter(Boolean);
    return N;
  }
  // the nearest open place (reached from the gate) to a point, within r; ok(x, y) may refuse one
  function nahe(N, x, y, r = 3, ok = null, luft = 0) {
    let best = null,
      bd = 1e9;
    const m = Math.ceil(r / Z),
      i0 = Math.floor((x - N.x0) / Z),
      j0 = Math.floor((y - N.y0) / Z);
    for (let dj = -m; dj <= m; dj++)
      for (let di = -m; di <= m; di++) {
        const i = i0 + di,
          j = j0 + dj;
        if (i < 0 || j < 0 || i >= N.nx || j >= N.ny) continue;
        const c = j * N.nx + i;
        if (!N.gut[c] || N.frei[c] < luft) continue;
        const [cx, cy] = N.mitte(c),
          d = Math.hypot(cx - x, cy - y);
        if (d < bd && d <= r && (!ok || ok(cx, cy))) {
          bd = d;
          best = [cx, cy];
        }
      }
    return best;
  }
  // the cheapest way (A*): paths first, clear of walls; extra(c): more cost of a cell. → [[x, y] …] or null
  function pfad(N, a, b, extra = null) {
    const s = N.zelle(a[0], a[1]),
      e = N.zelle(b[0], b[1]),
      { nx, kost, zu } = N,
      A = N.arb;
    if (s < 0 || e < 0 || zu[e]) return null;
    if (s === e) return [a.slice(0, 2), b.slice(0, 2)];
    const nr = ++A.nr,
      { g, von, st, hf, hc } = A,
      ex = e % nx,
      ey = (e / nx) | 0;
    let hn = 0;
    const h = c => {
      const dx = Math.abs((c % nx) - ex),
        dy = Math.abs(((c / nx) | 0) - ey);
      return Math.max(dx, dy) + 0.4142 * Math.min(dx, dy);
    };
    const rein = (f, c) => {
      let i = hn++;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (hf[p] <= f) break;
        hf[i] = hf[p];
        hc[i] = hc[p];
        i = p;
      }
      hf[i] = f;
      hc[i] = c;
    };
    const raus = () => {
      const c = hc[0],
        f = hf[--hn],
        q = hc[hn];
      let i = 0;
      for (;;) {
        let k = 2 * i + 1;
        if (k >= hn) break;
        if (k + 1 < hn && hf[k + 1] < hf[k]) k++;
        if (hf[k] >= f) break;
        hf[i] = hf[k];
        hc[i] = hc[k];
        i = k;
      }
      hf[i] = f;
      hc[i] = q;
      return c;
    };
    const DD = [1, -1, nx, -nx, nx + 1, nx - 1, -nx + 1, -nx - 1];
    g[s] = 0;
    st[s] = nr;
    von[s] = -1;
    rein(h(s), s);
    let da = false;
    while (hn) {
      const c = raus();
      if (c === e) {
        da = true;
        break;
      }
      for (let k = 0; k < 8; k++) {
        const q = c + DD[k];
        if (q < 0 || q >= zu.length || zu[q]) continue;
        if (k > 3 && (zu[c + (k === 4 || k === 6 ? 1 : -1)] || zu[c + (k < 6 ? nx : -nx)])) continue;
        const v = g[c] + (k > 3 ? 1.4142 : 1) * (kost[q] + (extra ? extra(q) : 0));
        if (st[q] !== nr || v < g[q] - 1e-4) {
          g[q] = v;
          st[q] = nr;
          von[q] = c;
          rein(v + h(q), q);
        }
      }
    }
    if (!da) return null;
    const C = [];
    for (let c = e; c >= 0; c = von[c]) C.push(c);
    C.reverse();
    // straight where that costs no more than the cells did: no staircase
    const P = [a.slice(0, 2)];
    let i = 0;
    while (i < C.length - 1) {
      let j = Math.min(C.length - 1, i + 24);
      for (; j > i + 1; j--) if (gerade(N, P[P.length - 1], N.mitte(C[j]), (g[C[j]] - g[C[i]]) * Z * 1.03)) break;
      P.push(N.mitte(C[j]));
      i = j;
    }
    P[P.length - 1] = b.slice(0, 2);
    return P;
  }
  // may one walk straight from a to b, and does it cost no more than max?
  function gerade(N, a, b, max = 1e9) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.ceil(l / 0.1));
    let k = 0;
    for (let i = 1; i <= n; i++) {
      const c = N.zelle(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n);
      if (c < 0 || N.zu[c]) return false;
      k += (N.kost[c] * l) / n;
      if (k > max) return false;
    }
    return true;
  }

  // ---------------------------------------------------------------- the party ----------------------------------------------------------------
  const RUNDE = 5, // places in a circle of people who stand and talk
    RR = 0.86; // its radius
  function fest(N, o = {}) {
    const art = FESTE[o.fest] ? o.fest : 'kaffee',
      D = FESTE[art],
      n = clamp(Math.round(o.n || 4), 1, 12),
      R = wuerfel((o.k || 1) * 31 + n),
      zuf = (a, b) => a + (b - a) * R(),
      wahl = L => L[Math.floor(R() * L.length)],
      W = N.W,
      tor = W.zugang[0],
      dauer = D.bis - D.von;
    for (const s of N.sitze) {
      s.wer = null;
      s.mal = 0;
    }
    for (const q of N.orte) q.mal = 0;
    const mess = {
      weg: W.wege.map(() => ({ mal: 0, eng: 0, orte: [] })),
      platz: W.plaetze.map(() => 0),
      stau: new Map(), // cell of 1 m → seconds somebody could not go on
      schlange: { max: 0, s: 0, mal: 0 },
      sitz: { max: 0, ohne: 0, ohneWer: new Set(), s: 0 },
      runden: [],
      reden: 0, // seconds of talking, all together (for the noise)
      weite: 0,
      kommt: 0,
      geht: 0,
    };
    const F = {
      art,
      D,
      n,
      N,
      k: o.k || 1,
      min: D.von - 4,
      s: 0,
      nr: 0,
      G: [],
      E: [], // what happened (for the ear): { art, x, y, g, kind }
      runden: [],
      mess,
      ende: false,
      tisch: null,
      grillt: null,
      dunkel: o.dunkel || 21.6 * 60, // when it gets dark, minutes
      zeitlupe: 1,
    };
    // ---- the table with the food and the grill, where they stand: { x, y, yaw } the place in front of it, looking at it
    const station = q => {
      if (!q) return null;
      const v = q.vor || 0.75,
        p = nahe(N, q.x - Math.sin(q.yaw * RAD) * v, q.y - Math.cos(q.yaw * RAD) * v, 1.6);
      if (!p) return null;
      // the queue: the direction in which the most people find a place one behind the other
      let best = [];
      for (let w = 0; w < 24; w++) {
        const a = q.yaw + 180 + (w % 2 ? -1 : 1) * Math.ceil(w / 2) * 15,
          L = [];
        for (let i = 1; i <= 7; i++) {
          const x = p[0] + Math.sin(a * RAD) * 0.72 * i,
            y = p[1] + Math.cos(a * RAD) * 0.72 * i,
            c = N.zelle(x, y);
          if (c < 0 || !N.gut[c] || N.weg[c] >= 0) break;
          L.push([x, y]);
        }
        if (L.length > best.length) best = L;
      }
      return { x: p[0], y: p[1], q, az: azVon(q.x - p[0], q.y - p[1]), platz: [p, ...best], L: [], t: 0 };
    };
    F.tisch = station(W.tisch);
    F.grill = D.grill ? station(W.grill) : null;
    // ---- the guests
    const G = gaeste(art, n, F.k);
    const gruppen = 1 + Math.max(...G.map(q => q.gruppe));
    // the last group stays to the end, the others leave one after the other
    const geh = Array.from({ length: gruppen }, (_, i) => D.bis - 10 - ((gruppen - 1 - i) / gruppen) * dauer * 0.2),
      reihe = Array.from({ length: gruppen }, (_, i) => i);
    for (let i = gruppen - 1; i > 0; i--) {
      const j = Math.floor(R() * (i + 1));
      [reihe[i], reihe[j]] = [reihe[j], reihe[i]];
    }
    for (const q of G) {
      F.G.push(
        Object.assign(q, {
          x: tor[0],
          y: tor[1],
          az: 180,
          v: 0,
          vx: 0,
          vy: 0,
          tempo: q.kind ? zuf(1.25, 1.45) : q.alter > 60 ? zuf(0.85, 0.98) : zuf(1.05, 1.25),
          zust: 'draussen',
          ab:
            D.von -
            3 +
            q.gruppe * Math.min(9, (dauer * 0.14) / gruppen) +
            F.G.filter(p => p.gruppe === q.gruppe).length * 0.9,
          heim: geh[reihe[q.gruppe]],
          tun: null, // what he is about: { art, … }
          pfad: null,
          pi: 0,
          t: 0,
          stau: 0,
          warten: 0,
          satt: false,
          teller: false,
          redet: false,
          rennt: false,
          gesehen: new Set(),
          letztes: '',
          aufWeg: -1,
        })
      );
    }
    const da = a => a.zust !== 'draussen' && a.zust !== 'weg';
    const steht = a => a.v < 0.05;
    // ---------------- where to stand together ----------------
    function neueRunde(a) {
      // near where the others are: the table, the seats, the grill – not on a path
      const um = [];
      if (F.tisch) um.push(F.tisch);
      for (const s of N.sitze) if (s.wer !== null) um.push(s);
      if (F.grillt !== null) um.push(F.G[F.grillt]);
      for (const q of N.orte) if (q.schoen) um.push(q);
      if (!um.length) um.push(a);
      for (let v = 0; v < 14; v++) {
        const u = wahl(um),
          w = R() * 360,
          r = zuf(2, 4.5),
          x = u.x + Math.sin(w * RAD) * r,
          y = u.y + Math.cos(w * RAD) * r,
          c = N.zelle(x, y);
        if (c < 0 || !N.gut[c] || N.weg[c] >= 0 || N.frei[c] < 0.9) continue;
        if (F.runden.some(q => Math.hypot(q.x - x, q.y - y) < 2.6)) continue;
        if (F.tisch && F.tisch.platz.some(p => Math.hypot(p[0] - x, p[1] - y) < 1.5)) continue;
        const Q = { x, y, w: R() * 360, L: Array(RUNDE).fill(null) };
        Q.p = Q.L.map((_, i) => {
          const b = Q.w + i * 72,
            p = [x + Math.sin(b * RAD) * RR, y + Math.cos(b * RAD) * RR],
            z = N.zelle(p[0], p[1]);
          return z >= 0 && N.gut[z] ? p : null;
        });
        if (Q.p.filter(Boolean).length < 3) continue;
        F.runden.push(Q);
        mess.runden.push([x, y]);
        return Q;
      }
      return null;
    }
    function rundePlatz(Q) {
      // beside somebody who stands there already
      const frei = Q.L.map((v, i) => (v === null && Q.p[i] ? i : -1)).filter(i => i >= 0);
      return frei.sort((a, b) => nb(Q, b) - nb(Q, a))[0] ?? -1;
    }
    const nb = (Q, i) => (Q.L[(i + 1) % RUNDE] !== null) + (Q.L[(i + RUNDE - 1) % RUNDE] !== null);
    // ---------------- what next ----------------
    function sitzFuer(a, spiel = false) {
      let best = null,
        bw = -1e9;
      const dunkel = F.min > F.dunkel - 25;
      for (const s of N.sitze) {
        if (s.wer !== null || (s.art === 'schaukeln') !== spiel || s.art === 'baden') continue;
        let w = -Math.hypot(s.x - a.x, s.y - a.y) * 0.12 + R() * 2;
        for (const q of N.sitze) if (q.wer !== null && q.gr === s.gr) w += F.G[q.wer].gruppe === a.gruppe ? 2.2 : 1.3;
        if (s.art === 'liegen') w -= a.teller ? 9 : 1.5;
        if (s.feuer && dunkel) w += 2.5;
        if (s.innen) w -= 2;
        if (w > bw) {
          bw = w;
          best = s;
        }
      }
      return best;
    }
    const einTun = {
      sitzen(a, spiel) {
        const s = sitzFuer(a, spiel);
        if (!s) {
          if (!spiel) {
            mess.sitz.ohne++;
            mess.sitz.ohneWer.add(a.i);
          }
          return null;
        }
        s.wer = a.i;
        s.mal++;
        return {
          art: s.art === 'schaukeln' ? 'schaukeln' : 'sitzen',
          s,
          ziel: s.zuP,
          dauer: spiel ? zuf(14, 26) : zuf(26, 60),
        };
      },
      runde(a) {
        const L = F.runden.filter(q => q.L.some(v => v !== null) && rundePlatz(q) >= 0);
        let Q = L.length && R() < 0.85 ? wahl(L) : null;
        if (!Q) Q = F.runden.length < 3 ? neueRunde(a) : null;
        if (!Q) return null;
        const i = rundePlatz(Q);
        Q.L[i] = a.i;
        return { art: 'runde', Q, i, ziel: Q.p[i], dauer: zuf(18, 40) };
      },
      schauen(a) {
        const L = N.orte.filter(q => !a.gesehen.has(q) && !(q.wer >= 3));
        if (!L.length) return null;
        // things close by first; a group goes together
        L.sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y));
        const q = L[Math.floor(R() * Math.min(4, L.length))];
        a.gesehen.add(q);
        const p = nahe(N, q.zuP[0] + zuf(-0.7, 0.7), q.zuP[1] + zuf(-0.7, 0.7), 1.6, (x, y) => platzFrei(x, y, a, 0.7));
        if (!p) return null;
        q.wer = (q.wer || 0) + 1;
        return { art: 'schauen', ort: q, ziel: p, dauer: zuf(6, 13) };
      },
      holen(a) {
        const T = F.tisch;
        if (!T || T.L.length >= T.platz.length) return null;
        // (he joins the queue when he gets there: whoever comes first is first)
        return { art: 'holen', T, ziel: T.platz[T.L.length], dauer: 0 };
      },
      grillen(a) {
        if (!F.grill || F.grillt !== null || a.kind) return null;
        F.grillt = a.i;
        return { art: 'grillen', ziel: [F.grill.x, F.grill.y], dauer: ((D.von + dauer * 0.6 - F.min) / TAKT) | 0 };
      },
      fangen(a) {
        // children run: to a free place on the lawn, away from the table and the paths
        for (let i = 0; i < 12; i++) {
          const w = R() * 360,
            r = zuf(3, 8),
            x = a.x + Math.sin(w * RAD) * r,
            y = a.y + Math.cos(w * RAD) * r,
            c = N.zelle(x, y);
          if (c < 0 || !N.gut[c] || N.weg[c] >= 0 || N.frei[c] < 0.8) continue;
          if (F.tisch && Math.hypot(x - F.tisch.x, y - F.tisch.y) < 2.5) continue;
          // not down at the gate or at the brook
          if (Math.hypot(x - tor[0], y - tor[1]) < 9) continue;
          return { art: 'fangen', ziel: [x, y], dauer: zuf(0.2, 1.6), rennt: true };
        }
        return null;
      },
      spielzeug(a) {
        const L = N.orte.filter(q => q.spiel);
        if (!L.length) return null;
        const q = wahl(L),
          p = nahe(N, q.zuP[0] + zuf(-0.8, 0.8), q.zuP[1] + zuf(-0.8, 0.8), 1.8, (x, y) => platzFrei(x, y, a, 0.6));
        return p ? { art: 'spielen', ort: q, ziel: p, dauer: zuf(10, 22), rennt: true } : null;
      },
      boden(a) {
        // no seat left: on the grass, near the others
        const u = F.tisch || a,
          p = nahe(
            N,
            u.x + zuf(-5, 5),
            u.y + zuf(-5, 5),
            3,
            (x, y) => N.weg[N.zelle(x, y)] < 0 && platzFrei(x, y, a, 1),
            0.6
          );
        return p ? { art: 'boden', ziel: p, dauer: zuf(20, 40) } : null;
      },
      stehen(a) {
        const p = nahe(
          N,
          a.x + zuf(-1.5, 1.5),
          a.y + zuf(-1.5, 1.5),
          2.5,
          (x, y) => N.weg[N.zelle(x, y)] < 0 && platzFrei(x, y, a, 0.8)
        );
        return { art: 'stehen', ziel: p || [a.x, a.y], dauer: zuf(3, 7) };
      },
      gehen: () => ({ art: 'gehen', ziel: tor, dauer: 0 }),
    };
    const platzFrei = (x, y, a, r) =>
      F.G.every(
        b =>
          b === a ||
          !da(b) ||
          Math.hypot(
            (b.tun && b.tun.ziel ? b.tun.ziel[0] : b.x) - x,
            (b.tun && b.tun.ziel ? b.tun.ziel[1] : b.y) - y
          ) >= r
      );
    function naechstes(a) {
      const u = (F.min - D.von) / dauer,
        essen = F.tisch && u > (F.grill ? 0.2 : 0.1) && u < 0.72,
        L = [];
      if (F.min >= a.heim) return start(a, einTun.gehen(a));
      if (a.teller) L.push(['sitzen', 9], ['runde', 1], ['boden', a.kind ? 2 : 0.6]);
      else if (a.kind) {
        L.push(['fangen', a.letztes === 'fangen' ? 3 : 2], ['schaukeln', 4], ['spielzeug', 3], ['schauen', 0.6]);
        if (essen && !a.satt) L.push(['holen', 2.5]);
      } else {
        if (F.grill && F.grillt === null && u < 0.5) L.push(['grillen', 30]);
        if (essen && !a.satt) L.push(['holen', 3.5]);
        L.push(['sitzen', a.letztes === 'sitzen' ? 0.8 : 3 + u * 3], ['runde', a.letztes === 'runde' ? 0.4 : 2.2]);
        L.push(['schauen', a.letztes === 'schauen' ? 1.4 : 2.4 * (1.15 - u)]);
        if (u > 0.4 && R() < 0.12) L.push(['schaukeln', 1]);
      }
      while (L.length) {
        let s = 0;
        for (const q of L) s += q[1];
        let r = R() * s,
          i = 0;
        while (i < L.length - 1 && (r -= L[i][1]) > 0) i++;
        const k = L.splice(i, 1)[0][0],
          T = k === 'schaukeln' ? einTun.sitzen(a, true) : einTun[k](a);
        if (T && start(a, T)) return true;
        if (T) lass(a, T);
        // wanted a seat with the plate in his hand and found none
        if (k === 'sitzen' && a.teller) L.push(['runde', 3], ['boden', 2]);
      }
      return start(a, einTun.stehen(a));
    }
    // give back what somebody had for himself
    function lass(a, T) {
      if (!T) return;
      if (T.s && T.s.wer === a.i) T.s.wer = null;
      if (T.Q) {
        const i = T.Q.L.indexOf(a.i);
        if (i >= 0) T.Q.L[i] = null;
        if (T.Q.L.every(v => v === null)) F.runden = F.runden.filter(q => q !== T.Q);
      }
      if (T.T) {
        const i = T.T.L.indexOf(a.i);
        if (i >= 0) T.T.L.splice(i, 1);
      }
      if (T.art === 'grillen' && F.grillt === a.i) F.grillt = null;
      if (T.art === 'schauen') T.ort.wer = Math.max(0, (T.ort.wer || 1) - 1);
      if (a.tun === T) a.tun = null;
      a.redet = false;
    }
    // people who stand or sit are in the way of a new route
    const steher = a => {
      const S = F.G.filter(b => b !== a && da(b) && steht(b));
      if (!S.length) return null;
      const M = new Set();
      for (const b of S) {
        for (let dx = -2; dx <= 2; dx++)
          for (let dy = -2; dy <= 2; dy++) {
            const c = N.zelle(b.x + dx * Z, b.y + dy * Z);
            if (c >= 0) M.add(c);
          }
      }
      return c => (M.has(c) ? 4 : 0);
    };
    function start(a, T) {
      const P = pfad(N, [a.x, a.y], T.ziel, steher(a));
      if (!P) return false;
      a.tun = T;
      a.pfad = P;
      a.pi = 1;
      a.zust = 'geht';
      a.stau = 0;
      a.neuT = true;
      a.rennt = !!T.rennt;
      a.az0 = null;
      return true;
    }
    // ---------------- arrived ----------------
    function an(a) {
      const T = a.tun;
      a.v = 0;
      a.pfad = null;
      a.t = 0;
      a.rennt = false;
      if (T.art === 'gehen') {
        a.zust = 'weg';
        a.tun = null;
        mess.geht++;
        return;
      }
      if (T.art === 'gruss') {
        a.zust = 'gruesst';
        F.E.push({ art: 'gruss', x: a.x, y: a.y, g: a.g, kind: a.kind });
        return;
      }
      if (T.s) {
        a.zust = 'setzt';
        a.von = [a.x, a.y, a.az];
        return;
      }
      if (T.art === 'holen') {
        const S = T.T,
          p = S.platz[S.L.length];
        if (T.drin) {
          a.zust = 'wartet';
          return;
        }
        T.mal = (T.mal || 0) + 1;
        if (!p || T.mal > 5) {
          a.zust = 'steht';
          a.tun = { art: 'stehen', dauer: 4, ziel: [a.x, a.y] };
        } else if (Math.hypot(p[0] - a.x, p[1] - a.y) > 0.85) {
          T.ziel = p;
          if (!start(a, T)) a.tun = { art: 'stehen', dauer: 4, ziel: [a.x, a.y] };
        } else {
          S.L.push(a.i);
          mess.schlange.mal++;
          a.zust = 'wartet';
        }
        return;
      }
      a.zust = T.art === 'grillen' ? 'grillt' : T.art === 'boden' ? 'boden' : 'steht';
      if (T.ort) T.ort.mal++;
    }
    // where he looks while he stands
    function blick(a) {
      const T = a.tun;
      if (!T) return a.az;
      if (T.art === 'runde') {
        let x = 0,
          y = 0,
          m = 0;
        for (const i of T.Q.L)
          if (i !== null && i !== a.i && F.G[i].zust === 'steht') {
            // to whoever speaks most of all
            const g = F.G[i].redet ? 4 : 1;
            x += F.G[i].x * g;
            y += F.G[i].y * g;
            m += g;
          }
        return m ? azVon(x / m - a.x, y / m - a.y) : azVon(T.Q.x - a.x, T.Q.y - a.y);
      }
      if (T.ort) return azVon(T.ort.x - a.x, T.ort.y - a.y);
      if (T.art === 'grillen') return F.grill.az;
      if (T.art === 'holen') return T.T.L[0] === a.i ? T.T.az : azVon(T.T.x - a.x, T.T.y - a.y);
      if (T.art === 'gruss') return azVon(tor[0] - a.x, tor[1] - a.y) + 150;
      if (T.art === 'boden' && F.tisch) return azVon(F.tisch.x - a.x, F.tisch.y - a.y);
      return a.az;
    }
    // ---------------- walking ----------------
    // may a stand at x, y: nothing closed, nobody nearer than NAH (or nearer than now)
    function geht(a, x, y) {
      const c = N.zelle(x, y);
      if (c < 0 || N.zu[c]) return false;
      // (somebody who has been stuck for a while squeezes past sideways)
      const m = a.stau > 5 ? ENG : NAH;
      for (const b of F.G) {
        if (b === a || !da(b)) continue;
        const d = Math.hypot(b.x - x, b.y - y);
        if (d < m && d < Math.hypot(b.x - a.x, b.y - a.y) - 1e-6) return false;
      }
      return true;
    }
    const WINKEL = [0, 22, -22, 45, -45, 70, -70, 100, -100];
    function denke(a) {
      // where to: the next point of the way, a bit to the right of somebody who comes towards one
      const P = a.pfad;
      // on to the next point: close to this one, and the next in sight (no cutting of a corner)
      while (a.pi < P.length - 1) {
        const d = Math.hypot(P[a.pi][0] - a.x, P[a.pi][1] - a.y);
        if (d > 0.4 || (d > 0.06 && !gerade(N, [a.x, a.y], P[a.pi + 1]))) break;
        a.pi++;
      }
      const q = P[a.pi];
      let dx = q[0] - a.x,
        dy = q[1] - a.y;
      const l = Math.hypot(dx, dy) || 1e-6,
        letzte = a.pi === P.length - 1;
      dx /= l;
      dy /= l;
      let v = a.rennt ? a.tempo * 2.05 : a.tempo;
      if (letzte) v = Math.min(v, 0.3 + l * 1.3);
      const c = N.zelle(a.x, a.y),
        k = c >= 0 ? N.weg[c] : -1;
      let sx = 0,
        sy = 0,
        weicht = false;
      for (const b of F.G) {
        if (b === a || !da(b)) continue;
        const rx = b.x - a.x,
          ry = b.y - a.y,
          d = Math.hypot(rx, ry);
        if (d > 2.6 || d < 1e-6) continue;
        const vor = rx * dx + ry * dy,
          links = dx * ry - dy * rx;
        if (vor < -0.1 || Math.abs(links) > 0.75) continue;
        const entgegen = b.v > 0.2 && b.vx * dx + b.vy * dy < -0.2 * b.v,
          s = (2.6 - d) / 2.6;
        if (entgegen) {
          // to the right
          sx += dy * s * 0.9;
          sy -= dx * s * 0.9;
          if (d < 1.7 && k >= 0 && W.wege[k].b < 1.2 && a.i > b.i && !(a.engMit === b.i && F.s - a.engT < 8)) {
            a.engMit = b.i;
            a.engT = F.s;
            mess.weg[k].eng++;
            mess.weg[k].orte.push([a.x, a.y]);
          }
          if (d < 1.5 && a.i > b.i && N.frei[c] < 0.7) weicht = true;
        } else if (b.v > 0.2) {
          // behind somebody slower: not into his heels
          if (d < 1) v = Math.min(v, Math.max(0.1, b.v * (d < 0.65 ? 0.6 : 0.95)));
        } else {
          const r = links > 0 ? 1 : -1;
          sx += dy * r * s * 0.7;
          sy -= dx * r * s * 0.7;
        }
      }
      if (weicht) v *= 0.25;
      a.weicht = weicht;
      const wx = dx + sx,
        wy = dy + sy,
        wl = Math.hypot(wx, wy) || 1;
      a.wx = wx / wl;
      a.wy = wy / wl;
      a.wv = v;
    }
    function lauf(a, dt) {
      const P = a.pfad,
        e = P[P.length - 1],
        rest = Math.hypot(e[0] - a.x, e[1] - a.y);
      if (a.pi >= P.length - 1 && rest < 0.09) return an(a);
      if (((F.nr + a.i) & 1) === 0 || a.wx === undefined || a.neu) {
        denke(a);
        a.neu = false;
      }
      a.v += clamp(a.wv - a.v, -4 * dt, 2.2 * dt);
      const st = Math.min(a.v * dt, rest);
      let gut = false;
      for (const w of WINKEL) {
        const c = Math.cos(w * RAD),
          s = Math.sin(w * RAD),
          dx = a.wx * c - a.wy * s,
          dy = a.wx * s + a.wy * c,
          f = Math.abs(w) > 60 ? 0.6 : 1,
          x = a.x + dx * st * f,
          y = a.y + dy * st * f;
        if (!geht(a, x, y)) continue;
        a.vx = dx * a.v * f;
        a.vy = dy * a.v * f;
        a.x = x;
        a.y = y;
        mess.weite += st * f;
        if (a.v > 0.12) {
          const d = dreh(a.az, azVon(dx, dy));
          a.az += clamp(d, -300 * dt, 300 * dt) * Math.min(1, Math.abs(d) / 12 + 0.2);
        }
        gut = true;
        break;
      }
      // the last step: somebody stands there – near enough
      if (rest < 0.55 && a.stau > 1.2 && !a.tun.s && a.tun.art !== 'holen') return an(a);
      // does he get on? what is left of the way must have become shorter within a second and a half
      const nun = (P.length - a.pi) * 1e3 + Math.hypot(P[a.pi][0] - a.x, P[a.pi][1] - a.y);
      if (a.neuT || a.zr === undefined || nun < a.zr - 0.15) {
        a.zr = nun;
        a.zt = F.s;
        a.neuT = false;
      }
      // next to the place and no closer: that is it
      if (rest < 0.34 && F.s - a.zt > 0.8) return an(a);
      const lahm = F.s - a.zt > (a.weicht ? 0.6 : 1.5) || (!gut && F.s - a.zt > 0.4);
      if (!gut) {
        a.v = 0;
        a.vx = a.vy = 0;
      }
      if (lahm && rest > 0.3) {
        a.stau += dt;
        a.warten += dt;
        const m = Math.floor(a.x) + ',' + Math.floor(a.y);
        mess.stau.set(m, (mess.stau.get(m) || 0) + dt);
      } else a.stau = Math.max(0, a.stau - dt * 0.5);
      if (a.stau > 1.2 && (!a.umT || F.s - a.umT > 3)) {
        a.umT = F.s;
        const Q = pfad(N, [a.x, a.y], a.tun.ziel, steher(a));
        if (Q) {
          a.pfad = Q;
          a.pi = 1;
          a.neu = a.neuT = true;
        }
      }
      if (a.stau > 12 && a.tun.art !== 'gehen') {
        // it does not work: something else
        const T = a.tun;
        lass(a, T);
        a.zust = 'steht';
        a.tun = { art: 'stehen', dauer: 1.5, ziel: [a.x, a.y] };
        a.t = 0;
        a.stau = 0;
      }
      // which path he is on (each walk counts once)
      const c = N.zelle(a.x, a.y),
        k = c >= 0 ? N.weg[c] : -1;
      if (k !== a.aufWeg) {
        if (k >= 0) mess.weg[k].mal++;
        a.aufWeg = k;
      }
    }
    // ---------------- one step ----------------
    function schritt(dt) {
      F.s += dt;
      F.nr++;
      F.min += dt * TAKT;
      for (const a of F.G) {
        a.t += dt;
        const T = a.tun;
        if (a.zust === 'draussen') {
          if (F.min >= a.ab && platzFrei0(tor[0], tor[1], a, 0.8)) {
            a.x = tor[0];
            a.y = tor[1];
            a.zust = 'steht';
            mess.kommt++;
            // to the first place inside the gate and say hello
            const w = W.zugang[W.zugang.length - 1],
              p = nahe(N, w[0] + zuf(-1.6, 1.6), w[1] + zuf(-1.6, 1.6), 3, (x, y) => platzFrei(x, y, a, 0.8)) || w;
            if (!start(a, { art: 'gruss', ziel: p, dauer: 3 + R() * 2 })) naechstes(a);
          }
          continue;
        }
        if (a.zust === 'weg') continue;
        if (a.zust === 'geht') {
          lauf(a, dt);
          continue;
        }
        a.v = 0;
        a.vx = a.vy = 0;
        if (a.zust === 'setzt' || a.zust === 'auf') {
          const u = clamp(a.t / 0.95, 0, 1),
            w = a.zust === 'setzt' ? u : 1 - u,
            s = T.s,
            e = w * w * (3 - 2 * w);
          if (a.zust === 'auf' && a.t < 0.05 && !platzFrei0(s.zuP[0], s.zuP[1], a, NAH)) {
            a.t = 0; // somebody stands in front of the seat: wait
            continue;
          }
          a.x = s.zuP[0] + (s.x - s.zuP[0]) * e;
          a.y = s.zuP[1] + (s.y - s.zuP[1]) * e;
          a.sitz = e;
          if (a.zust === 'setzt') a.az = a.von[2] + dreh(a.von[2], s.yaw) * Math.min(1, u * 1.6);
          if (u >= 1) {
            if (a.zust === 'setzt') {
              a.zust = T.art === 'schaukeln' ? 'schaukelt' : 'sitzt';
              a.t = 0;
              if (R() < 0.3) F.E.push({ art: 'klirren', x: a.x, y: a.y, g: a.g });
            } else {
              a.sitz = 0;
              lass(a, T);
              a.zust = 'steht';
              naechstes(a);
            }
          }
          continue;
        }
        // turn to what one looks at
        if (a.zust !== 'sitzt' && a.zust !== 'schaukelt') {
          const d = dreh(a.az, blick(a));
          a.az += d * Math.min(1, dt * 3.2);
        }
        if (a.zust === 'wartet') {
          const S = T.T,
            i = S.L.indexOf(a.i),
            p = S.platz[i];
          // the queue moves up
          if (Math.hypot(p[0] - a.x, p[1] - a.y) > 0.2 && platzFrei0(p[0], p[1], a, 0.62)) {
            T.ziel = p;
            T.drin = true;
            a.pfad = [[a.x, a.y], p];
            a.pi = 1;
            a.zust = 'geht';
            a.neu = a.neuT = true;
            continue;
          }
          if (i > 0) mess.schlange.s += dt;
          if (i === 0 && Math.hypot(p[0] - a.x, p[1] - a.y) < 1) {
            a.dran = (a.dran || 0) + dt;
            if (a.dran > (a.kind ? 4 : 5.5)) {
              a.dran = 0;
              S.L.shift();
              a.satt = true;
              a.teller = true;
              F.E.push({ art: 'klirren', x: a.x, y: a.y, g: a.g });
              T.T = null;
              naechstes(a);
            }
          }
          continue;
        }
        if (a.t > (T ? T.dauer : 0) || (F.min >= a.heim && a.t > 2)) {
          a.letztes = T ? T.art : '';
          if (T && T.s) {
            a.teller = false;
            a.zust = 'auf';
            a.t = 0;
            a.redet = false;
            continue;
          }
          if (T && (T.art === 'runde' || T.art === 'boden')) a.teller = false;
          lass(a, T);
          naechstes(a);
        }
      }
      gespraech(dt);
      const S = N.sitze.reduce((m, s) => m + (s.wer !== null && s.art !== 'schaukeln' ? 1 : 0), 0);
      mess.sitz.max = Math.max(mess.sitz.max, S);
      if (F.tisch)
        mess.schlange.max = Math.max(mess.schlange.max, F.tisch.L.filter(i => F.G[i].zust === 'wartet').length);
      for (const a of F.G)
        if (da(a) && a.v < 0.05) {
          const c = N.zelle(a.x, a.y);
          if (c >= 0 && N.platz[c] >= 0) mess.platz[N.platz[c]] += dt;
        }
      if (F.G.every(a => a.zust === 'weg')) F.ende = true;
    }
    const platzFrei0 = (x, y, a, r) => F.G.every(b => b === a || !da(b) || Math.hypot(b.x - x, b.y - y) >= r);
    // who speaks: in every circle and at every table one after the other, two at a big one
    let gT = 0;
    const redner = new Map();
    function gespraech(dt) {
      gT -= dt;
      for (const a of F.G) if (a.redet) mess.reden += dt;
      if (gT > 0) return;
      gT = 0.5;
      const T = new Map();
      for (const a of F.G) {
        const k =
          a.zust === 'steht' && a.tun && a.tun.Q ? a.tun.Q : a.zust === 'sitzt' && a.tun.s ? 's:' + a.tun.s.gr : null;
        if (!k) {
          if (a.zust !== 'gruesst') a.redet = false;
          continue;
        }
        if (!T.has(k)) T.set(k, []);
        T.get(k).push(a);
      }
      for (const [k, L] of T) {
        let q = redner.get(k);
        if (L.length < 2) {
          L[0].redet = false;
          continue;
        }
        if (!q || F.s > q.bis || !L.includes(q.a)) {
          for (const a of L) a.redet = false;
          const w = L.filter(a => !q || a !== q.a),
            a = wahl(w.length ? w : L);
          a.redet = true;
          if (L.length > 4) wahl(L).redet = true;
          if (q && R() < 0.3) F.E.push({ art: 'lachen', x: a.x, y: a.y, g: a.g, kind: a.kind });
          else F.E.push({ art: 'reden', x: a.x, y: a.y, g: a.g, kind: a.kind, wer: a.i });
          q = { a, bis: F.s + 2.2 + R() * 5 };
          redner.set(k, q);
          if (R() < 0.12) F.E.push({ art: 'klirren', x: a.x, y: a.y, g: a.g });
        }
      }
      if (F.E.length > 60) F.E.splice(0, F.E.length - 60);
    }
    F.takt = dt => {
      if (F.ende) return;
      let r = Math.min(dt, 1);
      while (r > 1e-6) {
        const d = Math.min(0.1, r);
        schritt(d);
        r -= d;
      }
    };
    // everybody goes home now
    F.schluss = () => {
      for (const a of F.G) {
        a.heim = Math.min(a.heim, F.min);
        if (a.zust === 'draussen') a.zust = 'weg';
      }
    };
    return F;
  }
  // the whole party at once; nobody is left behind by a mistake: after twice the time it ends
  function durch(F) {
    const max = ((F.D.bis - F.D.von) / TAKT) * 2;
    while (!F.ende && F.s < max) F.takt(0.1);
    return F;
  }
  return {
    FESTE,
    ZAHLEN,
    FIGUREN,
    KINDER,
    Z,
    LEIB,
    NAH,
    TAKT,
    netz,
    nahe,
    pfad,
    gerade,
    gaeste,
    kinderZahl,
    fest,
    durch,
    inP,
    zumRand,
    zurLinie,
    kasten,
    azVon,
    dreh,
    wuerfel,
  };
})();
if (typeof window !== 'undefined') window.GBGAESTE = GBGAESTE;
