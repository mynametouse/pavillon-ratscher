// ===================== natur-last 4: the show „Härtetest“ in numbers (GGLASTREIN, pure) =====================
// What gg/gg_last_3d.js draws and gg/gg_last.js tells, worked out from the check (gbau/gb_last.js): how far every point of a building moves under
// the full snow, by how much that is drawn too large, the snow's shape on a roof, the colours from calm to critical, the storm's gusts, the film.
// A building's own frame: x along its front, y to the front, z up, metres.
export const GGLASTREIN = (() => {
  const { max, min, abs, sqrt, sin, PI, exp } = Math,
    klemm = (v, a, b) => max(a, min(b, v)),
    weich = t => {
      const u = klemm(t, 0, 1);
      return u * u * (3 - 2 * u);
    };
  // ---------------------------------------------------------------- which part is what ----------------------------------------------------------------
  // the timbers that carry, by the answer that colours them (first the snow's, then the storm's)
  const TRAGT = {
    Sparren: ['sparren'],
    Querholz: ['sparren'],
    Auflageholz: ['auflage'],
    Firstpfette: ['first'],
    Pfette: ['pfette', 'schub'],
    Fußpfette: ['pfette', 'schub'],
    Zange: ['pfette', 'steif-quer'],
    Verandarähm: ['pfette'],
    Mittelpfette: ['pfette'],
    Dachpfette: [],
    Streichbalken: [],
    Rähm: ['raehm', 'sturz', 'schub'],
    Sturz: ['sturz'],
    Pfosten: ['pfosten', 'steif-quer', 'steif-laengs'],
    Verandapfosten: ['pfosten'],
    Giebelpfosten: ['pfosten'],
    Kopfband: ['steif-laengs'],
    'Kopfband quer': ['steif-quer'],
    Querbalken: ['steif-quer'],
    Diagonalbrett: ['steif-quer', 'steif-laengs'],
    Schwelle: [],
    Riegel: [],
    Brüstungsriegel: [],
    Lagerholz: ['lager'],
    Bodenbalken: ['boden'],
    Deckbalken: [],
  };
  const DACH = new Set([
    'Sparren',
    'Querholz',
    'Auflageholz',
    'Dachschalung',
    'Deckung',
    'Ortgangbrett',
    'Traufbrett',
    'Firstabdeckung',
    'Dachrinne',
    'Wandanschluss',
  ]);
  // what stays on the ground whatever the building does
  const ERDE = new Set([
    'Fundament',
    'Kiesbett',
    'Kiesboden',
    'Unterlage',
    'Trittstufe',
    'Regentonne',
    'Fallrohr',
    'Windanker',
    'Ankerband',
  ]);
  const amBoden = p => !(p.ph > 0) || p.ph === 8 || ERDE.has(p.bt);
  // cladding and roofing: translucent when one looks into the timber
  const haut = m => m === 'fassV' || m === 'fassH' || m === 'schal' || (m.startsWith('dach_') && m !== 'dach_glas');
  // ---------------------------------------------------------------- how it moves ----------------------------------------------------------------
  // R: the check, B: the building. → f(p, x, y, z, out): out = how far this point of part p moves under the full snow (metres, x y z)
  function feld(R, B) {
    const F = R.form,
      ax = F.ax,
      L = new Map(F.linien.map(l => [l.p, l])),
      S = F.schub,
      zf = B.facts && B.facts.geschlossen ? 0.247 : 0.06,
      zE = max(1, (B.facts && B.facts.wand) || B.o.h);
    const seite = a => (S ? S.aus(klemm(a, S.halter[0], S.halter[S.halter.length - 1])) : 0);
    const sinkt = (q, a) => {
      if (!q.p) return S ? min(0.6, seite(a) / S.tan) : 0;
      const l = L.get(q.p);
      return l ? l.w(klemm(a, l.a0, l.a1)) : 0;
    };
    function flaeche(p, a, b) {
      let best = null,
        d0 = 1e9;
      for (const f of F.flaechen) {
        const da = f.a0 == null ? 0 : max(0, f.a0 - a, a - f.a1),
          db = max(0, f.lo - b, b - f.hi),
          d =
            da +
            4 * db +
            (p.bg != null && f.bg !== p.bg && F.flaechen.length > 1 && DACH.has(p.bt) && p.bg !== '' ? 0.01 : 0);
        if (d < d0) {
          d0 = d;
          best = f;
        }
      }
      return best;
    }
    return (p, x, y, z, out) => {
      out[0] = out[1] = out[2] = 0;
      if (amBoden(p)) return out;
      const a = ax === 'x' ? x : y,
        b = ax === 'x' ? y : x;
      let quer = 0;
      if (DACH.has(p.bt)) {
        const f = flaeche(p, a, b);
        if (!f) return out;
        // the rafter between its supports, and the supports themselves
        const Q = f.S;
        let i = 0;
        while (i < Q.length - 2 && b > Q[i + 1].b) i++;
        const u = sinkt(Q[i], a),
          v = sinkt(Q[i + 1], a),
          t = (b - Q[i].b) / (Q[i + 1].b - Q[i].b);
        out[2] = -(f.w(klemm(b, f.lo, f.hi)) + u + (v - u) * klemm(t, -0.5, 1.5));
        if (S) quer = (Math.sign(b) || 1) * seite(a) * min(1.25, abs(b) / S.halb);
      } else {
        const l = L.get(p);
        if (l) {
          const am = l.ax === 'x' ? x : y;
          out[2] = -l.w(klemm(am, l.a0, l.a1));
        }
        // the walls below the eaves are pushed out at their head
        if (S && abs(b) > S.halb - 0.3) quer = (Math.sign(b) || 1) * seite(a) * klemm((z - zf) / (zE - zf), 0, 1);
      }
      if (quer) out[ax === 'x' ? 1 : 0] += quer;
      return out;
    };
  }
  // how much larger than life the bending is drawn: so that the most one sees is about a hand's breadth – never smaller than life unless it would
  // move more than the picture bears
  const FAKTOREN = [1, 2, 3, 5, 10, 15, 20, 30, 50];
  function ueberhoehung(R) {
    const S = R.form.schub,
      w = max(
        0.0001,
        S ? S.aus((S.halter[0] + S.halter[S.halter.length - 1]) / 2) / S.tan : 0,
        ...R.teile.filter(e => !e.menschen).map(e => e.w || 0)
      );
    if (w > 0.3) return { f: 0.3 / w, w, zuviel: true };
    let f = 1;
    for (const k of FAKTOREN) if (k * w <= 0.17) f = k;
    return { f, w, zuviel: false };
  }
  // ---------------------------------------------------------------- triangles fine enough to bend ----------------------------------------------------------------
  // P (positions), N (normals), U (uv): non-indexed; every edge longer than q is halved until none is – the same on both sides of an edge
  function feiner(P, N, U, q) {
    const q2 = q * q,
      oP = [],
      oN = [],
      oU = [];
    const teile = (T, tief) => {
      const d = (i, j) => (T[i][0] - T[j][0]) ** 2 + (T[i][1] - T[j][1]) ** 2 + (T[i][2] - T[j][2]) ** 2,
        a = d(0, 1),
        b = d(1, 2),
        c = d(2, 0),
        m = max(a, b, c);
      if (m <= q2 || tief > 11) {
        for (const v of T) {
          oP.push(v[0], v[1], v[2]);
          oN.push(v[3], v[4], v[5]);
          oU.push(v[6], v[7]);
        }
        return;
      }
      const k = m === a ? 0 : m === b ? 1 : 2,
        A = T[k],
        B = T[(k + 1) % 3],
        C = T[(k + 2) % 3],
        M = A.map((v, i) => (v + B[i]) / 2);
      teile([A, M, C], tief + 1);
      teile([M, B, C], tief + 1);
    };
    for (let i = 0; i < P.length / 3; i += 3)
      teile(
        [0, 1, 2].map(k => {
          const v = i + k;
          return [P[3 * v], P[3 * v + 1], P[3 * v + 2], N[3 * v], N[3 * v + 1], N[3 * v + 2], U[2 * v], U[2 * v + 1]];
        }),
        0
      );
    return { P: oP, N: oN, U: oU };
  }
  // ---------------------------------------------------------------- the snow ----------------------------------------------------------------
  const rausch = (x, y) => {
    const s = sin(x * 12.9898 + y * 78.233) * 43758.5453;
    return s - Math.floor(s);
  };
  const welle = (x, y) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = weich(x - i),
      v = weich(y - j),
      m = (a, b, t) => a + (b - a) * t;
    return m(m(rausch(i, j), rausch(i + 1, j), u), m(rausch(i, j + 1), rausch(i + 1, j + 1), u), v);
  };
  // how high the snow lies at d metres from the nearest edge (share of the full height): a rounded shoulder, not a cut block
  const schulter = (d, r = 0.22) => (d >= r ? 1 : d <= 0 ? 0.12 : 0.12 + 0.88 * sqrt(1 - (1 - d / r) ** 2));
  // the snow on a sloping rectangle: a0 … a1 along the ridge, b0 … b1 across, zo(b) the roof's skin; offen: [edges at b0, b1, a0, a1 that are free
  // (a ridge is not)]. → { P: [a, b, z, …] on the skin, H: [share of the height …], I: triangles, rand: the skirt's share }
  function decke({ a0, a1, b0, b1, zo, offen = [1, 1, 1, 1], q = 0.17, k = 1 }) {
    const na = max(2, Math.ceil((a1 - a0) / q)),
      nb = max(2, Math.ceil(abs(b1 - b0) / q)),
      P = [],
      H = [],
      I = [];
    // finer steps at the edges
    const stufen = (n, u, v) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n,
          s = t < 0.5 ? 2 * t * t * 0.45 + t * 0.55 : 1 - (2 * (1 - t) * (1 - t) * 0.45 + (1 - t) * 0.55);
        return u + (v - u) * s;
      });
    const A = stufen(na, a0, a1),
      BB = stufen(nb, b0, b1);
    for (const b of BB)
      for (const a of A) {
        const d = min(
          offen[0] ? abs(b - b0) : 9,
          offen[1] ? abs(b1 - b) : 9,
          offen[2] ? a - a0 : 9,
          offen[3] ? a1 - a : 9
        );
        P.push(a, b, zo(b));
        H.push(schulter(d) * (0.9 + 0.2 * welle(a * 1.7 + k * 7, b * 1.7 + k * 3)));
      }
    const w = na + 1;
    for (let i = 0; i < nb; i++)
      for (let j = 0; j < na; j++) {
        const p = i * w + j;
        I.push(p, p + 1, p + w, p + 1, p + w + 1, p + w);
      }
    // the skirt round it, down to the skin
    const ring = [];
    for (let j = 0; j <= na; j++) ring.push(j);
    for (let i = 1; i <= nb; i++) ring.push(i * w + na);
    for (let j = na - 1; j >= 0; j--) ring.push(nb * w + j);
    for (let i = nb - 1; i > 0; i--) ring.push(i * w);
    const n0 = P.length / 3;
    for (const r of ring) {
      P.push(P[3 * r], P[3 * r + 1], P[3 * r + 2]);
      H.push(0);
    }
    ring.forEach((r, i) => {
      const s = (i + 1) % ring.length;
      I.push(r, n0 + i, ring[s], ring[s], n0 + i, n0 + s);
    });
    return { P, H, I };
  }
  // ---------------------------------------------------------------- colours ----------------------------------------------------------------
  // from calm to critical: [share of what it can take, r, g, b] (sRGB 0 … 255)
  const FARBEN = [
    [0, 92, 146, 118],
    [0.45, 122, 168, 96],
    [0.75, 214, 186, 72],
    [0.95, 226, 140, 44],
    [1.1, 206, 62, 38],
    [2, 168, 26, 30],
  ];
  function farbe(eta) {
    const F = FARBEN;
    if (eta <= 0) return F[0].slice(1);
    for (let i = 1; i < F.length; i++)
      if (eta <= F[i][0]) {
        const t = (eta - F[i - 1][0]) / (F[i][0] - F[i - 1][0]);
        return [1, 2, 3].map(k => Math.round(F[i - 1][k] + (F[i][k] - F[i - 1][k]) * t));
      }
    return F[F.length - 1].slice(1);
  }
  const hex = c => (c[0] << 16) | (c[1] << 8) | c[2];
  // how far a timber is used now: under this share of the snow and this gust (share of the place's), by the answers that belong to it
  function genutzt(R, bt, schnee, boe) {
    let n = 0;
    for (const id of TRAGT[bt] || []) {
      const e = R.alle.find(q => q.id === id);
      if (!e || e.menschen) continue;
      if (e.wind) n = max(n, e.eta * boe * boe);
      else {
        const g = Number.isFinite(e.etaG) ? e.etaG : e.eta * 0.25;
        n = max(n, g + (e.eta - g) * schnee);
      }
    }
    return n;
  }
  // ---------------------------------------------------------------- the storm ----------------------------------------------------------------
  // the wind's speed over t seconds as a share of the place's strongest gust: a steady blow, three gusts, each harder, the last one full
  const STOSS = [
    [2.6, 0.9, 0.62],
    [6.2, 1.0, 0.82],
    [10.4, 1.5, 1],
  ];
  function boe(t) {
    const g = 0.42 * weich(t / 1.6) * (1 - 0.8 * weich((t - 12.6) / 1.6));
    let v = g;
    for (const [m, b, h] of STOSS) v = max(v, g + (h - g) * exp(-(((t - m) / b) ** 2)));
    return min(1, v + 0.02 * sin(t * 7.3) * sin(t * 3.1));
  }
  // what a building does in a gust v: { zittern: 0 … 1 how much it shakes, los: 0 … 1 how far it has let go of the ground }. It lets go where the
  // gust's pressure uses up what holds it (eta counts for the full gust and grows with the square of the speed)
  function halt(eta, v) {
    const n = eta * v * v;
    return { zittern: klemm(0.25 * v * v + 0.75 * min(1, n) * v, 0, 1), los: klemm((n - 1) / 0.6, 0, 1) };
  }
  // ---------------------------------------------------------------- the film ----------------------------------------------------------------
  // [phase, seconds]; kurz: after a strengthening the same again, quicker
  const FILM = {
    ganz: [
      ['schnee', 9],
      ['holz', 7],
      ['sturm', 14.5],
      ['ergebnis', 1e9],
    ],
    kurz: [
      ['schnee', 3.5],
      ['holz', 3],
      ['sturm', 14.5],
      ['ergebnis', 1e9],
    ],
  };
  // where the film stands after t seconds: { ph, i, t (in the phase), n (0 … 1 of it) }
  function stelle(t, art = 'ganz') {
    let s = 0;
    const F = FILM[art] || FILM.ganz;
    for (let i = 0; i < F.length; i++) {
      if (t < s + F[i][1] || i === F.length - 1) return { ph: F[i][0], i, t: t - s, n: min(1, (t - s) / F[i][1]) };
      s += F[i][1];
    }
    return null;
  }
  const beginn = (ph, art = 'ganz') => {
    let s = 0;
    for (const [n, d] of FILM[art] || FILM.ganz) {
      if (n === ph) return s;
      s += d;
    }
    return 0;
  };
  // how much of the snow lies at t seconds of the phase „schnee“, how much is left t seconds into the storm
  const schneit = (t, T) => weich(klemm((t - 0.12 * T) / (0.8 * T), 0, 1));
  const verweht = t => 1 - weich((t - 0.4) / 2.6);
  return {
    TRAGT,
    DACH,
    ERDE,
    amBoden,
    haut,
    feld,
    ueberhoehung,
    feiner,
    decke,
    schulter,
    welle,
    farbe,
    hex,
    genutzt,
    STOSS,
    boe,
    halt,
    FILM,
    stelle,
    beginn,
    schneit,
    verweht,
    weich,
    klemm,
    PI,
  };
})();
if (typeof window !== 'undefined') window.GGLASTREIN = GGLASTREIN;
