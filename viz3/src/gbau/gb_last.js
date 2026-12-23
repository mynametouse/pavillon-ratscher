// ===================== natur-last 1: snow and storm – does a planned building hold? (GBLAST, pure) =====================
// Falko, 22.12.2026: „Schnee und Sturm – Deine Bauten im Härtetest: wo es sich biegt und was es verstärkt“. The loads of the place and, for
// every timber gbau/gb_bau.js draws, a carpenter's rough sums: read from the parts themselves (their cross-sections and what they lie on), so
// whatever changes a building changes the answer.
//   pruefe(B) → { stufe 0 holds | 1 just about | 2 does not, last, teile: [entry …], ganz: [entry …], schlimm, reserve, form }
//   entry { id, name, q, n, l, eta (1 = all it can take), w (m), wzul, stufe, text, hilft, rechnung: [lines], wo: [x, y, z] }
//   form: how it bends, for the show (gg/gg_last_3d.js) – sampled lines in metres under the full snow
// Loads (looked up 23.12.2026, sources in docs/features/natur-last.md): snow zone 2 – all of the Landkreis Hildburghausen (DIBt, table „Schnee-
// lastzonen nach Verwaltungsgrenzen“, 7.2.2023), sk = 0,25 + 1,91 · ((A + 140) / 760)² (DIN EN 1991-1-3/NA); the garden lies at 375 m, worked out
// for 400 m. Wind zone 1 (DIBt, „Windzonen nach Verwaltungsgrenzen“, 2.6.2022), gusts 0,50 kN/m² up to 10 m (DIN EN 1991-1-4/NA, NA.B.3).
// Timber C24 after DIN EN 1995-1-1. Units: kN, m, kN/m²; cross-sections in cm. A pre-dimensioning, not a proof of stability.
import { GBKAT } from './gb_katalog.js';
export const GBLAST = (() => {
  const ORT = { name: 'Ratscher', hoehe: 375, A: 400, zone: 2, wind: 1, qp: 0.5 };
  const { max, min, abs, sqrt, PI } = Math,
    klemm = (v, a, b) => max(a, min(b, v)),
    de = (v, n = 1) => (+v).toFixed(n).replace('.', ','),
    TAN = d => Math.tan((d * PI) / 180),
    COS = d => Math.cos((d * PI) / 180);
  // ---------------------------------------------------------------- the loads of the place ----------------------------------------------------------------
  const SK = {
    1: A => max(0.65, 0.19 + 0.91 * ((A + 140) / 760) ** 2),
    2: A => max(0.85, 0.25 + 1.91 * ((A + 140) / 760) ** 2),
    3: A => max(1.1, 0.31 + 2.91 * ((A + 140) / 760) ** 2),
  };
  const sk = (A = ORT.A, zone = ORT.zone) => SK[zone](A);
  // the share of the ground's snow that lies on a roof of this pitch
  const mu1 = a => (a <= 30 ? 0.8 : a >= 60 ? 0 : (0.8 * (60 - a)) / 30);
  // a lean-to at the foot of a higher roof: snow drifts and slides down on it. h: how far the house rises above it, b1: the house's depth, b2: the
  // lean-to's. DIN EN 1991-1-3 5.3.6 with the German limits 0,8 … 2,4 (slid-down snow is within them)
  function muSprung(h, b1, b2, s = sk()) {
    if (!(h > 0.5)) return 0.8;
    return klemm(min((b1 + b2) / (2 * h), (2 * h) / s), 0.8, 2.4);
  }
  // what lies there: settled snow 2 kN/m³ (fresh powder 1, old wet snow 4 – EN 1991-1-3 annex E)
  const WICHTE = { frisch: 1, gesetzt: 2, nass: 4 };
  const boe = q => sqrt((2000 * q) / 1.25) * 3.6; // the gust that makes the pressure q, km/h
  // suction on a roof as a share of the gust pressure, the mean over the whole roof: closed houses (outside only: the pressure inside pushes at the
  // roof and at the floor alike) …
  const tab = (L, x) => {
    if (x <= L[0][0]) return L[0][1];
    for (let i = 1; i < L.length; i++)
      if (x <= L[i][0]) {
        const [a, u] = L[i - 1],
          [b, v] = L[i];
        return u + ((v - u) * (x - a)) / (b - a);
      }
    return L[L.length - 1][1];
  };
  const SOG = {
    sattel: [
      [5, 0.8],
      [15, 0.7],
      [30, 0.5],
      [45, 0.4],
    ],
    pult: [
      [5, 0.8],
      [15, 0.9],
      [30, 0.8],
    ],
    // … and roofs on posts (EN 1991-1-4 tables 7.6 and 7.7, overall force upwards, looked up in the standard's text): open below (φ = 0), and with
    // the lee side blocked (φ = 1)
    pultOffen: [
      [0, 0.5],
      [5, 0.7],
      [10, 0.9],
      [15, 1.1],
      [20, 1.3],
      [25, 1.6],
      [30, 1.8],
    ],
    pultZu: [
      [0, 1.3],
      [5, 1.4],
      [30, 1.4],
    ],
    sattelOffen: [
      [5, 0.6],
      [10, 0.7],
      [15, 0.8],
      [20, 0.9],
      [25, 1.0],
      [30, 1.0],
    ],
    sattelZu: [
      [5, 1.3],
      [30, 1.3],
    ],
  };
  // ---------------------------------------------------------------- timber ----------------------------------------------------------------
  const H = { fm: 24e3, fv: 4e3, kcr: 0.5, fc: 21e3, fc90: 2.5e3, E: 11e6, E05: 7.4e6, gM: 1.3 };
  const GG = 1.35, // own weight
    GQ = 1.5; // snow, wind, people
  const KMOD = { S: 0.9, W: 1.0, Q: 0.8, Snass: 0.7, Wnass: 0.8 }; // under a roof; outdoors in the wet
  const quer = (b, h) => ({ A: b * h, W: (b * h * h) / 6, I: (b * h ** 3) / 12 }); // metres
  const kh = h => (h < 0.15 ? min(1.3, (0.15 / h) ** 0.2) : 1); // thin timbers carry a little more per area (EN 1995-1-1 3.2)
  const fmd = (h, km) => (km * H.fm * kh(h)) / H.gM;
  const nBieg = (M, b, h, km, n = 1) => abs(M) / (n * quer(b, h).W) / fmd(h, km);
  const nSchub = (V, b, h, km, n = 1) => (1.5 * abs(V)) / (n * b * h * H.kcr) / ((km * H.fv) / H.gM);
  // a beam's end pressed across the grain: 3 cm more on both sides may be reckoned with
  const nDruck = (F, b, l, km) => F / (b * (l + 0.06)) / ((km * H.fc90 * 1.5) / H.gM);
  function knick(L, i) {
    const l = (L / i / PI) * sqrt(H.fc / H.E05);
    if (l <= 0.3) return 1;
    const k = 0.5 * (1 + 0.2 * (l - 0.3) + l * l);
    return 1 / (k + sqrt(k * k - l * l));
  }
  // a post: normal force with buckling, and a moment (kNm) about its thick way
  const nStuetze = (N, L, b, h, km, M = 0) =>
    N / (b * h) / ((knick(L, min(b, h) / sqrt(12)) * km * H.fc) / H.gM) + (M ? nBieg(M, b, h, km) : 0);
  // ---------------------------------------------------------------- one beam on any supports ----------------------------------------------------------------
  // from a to b (m), on the supports S (places), q kN/m all along, P [[place, kN] …], EI kNm². Beam elements: exact at their ends, the greatest
  // moment between them from the parabola. → { M, Mfeld, Mst, V, R: [per support], w(x), wmax, krag (the sag at a free end) }
  function traeger({ a, b, S, q, P = [], EI }) {
    const X = new Set([a, b, ...S, ...P.map(p => p[0])].map(x => +klemm(x, a, b).toFixed(6)));
    const grob = [...X].sort((x, y) => x - y);
    for (let i = 1; i < grob.length; i++) {
      const l = grob[i] - grob[i - 1],
        n = max(1, Math.ceil(l / max(0.02, (b - a) / 16)));
      for (let k = 1; k < n; k++) X.add(+(grob[i - 1] + (l * k) / n).toFixed(6));
    }
    const x = [...X].sort((u, v) => u - v),
      n = x.length,
      N = 2 * n,
      K = Array.from({ length: N }, () => new Float64Array(4)), // banded: K[i][j − i], j ≥ i
      F = new Float64Array(N),
      an = v => {
        let best = 0;
        for (let i = 1; i < n; i++) if (abs(x[i] - v) < abs(x[best] - v)) best = i;
        return best;
      };
    const ke = h => {
      const c = EI / h ** 3;
      return [
        [12 * c, 6 * h * c, -12 * c, 6 * h * c],
        [6 * h * c, 4 * h * h * c, -6 * h * c, 2 * h * h * c],
        [-12 * c, -6 * h * c, 12 * c, -6 * h * c],
        [6 * h * c, 2 * h * h * c, -6 * h * c, 4 * h * h * c],
      ];
    };
    for (let e = 0; e + 1 < n; e++) {
      const h = x[e + 1] - x[e],
        k = ke(h),
        f = [(q * h) / 2, (q * h * h) / 12, (q * h) / 2, (-q * h * h) / 12];
      for (let i = 0; i < 4; i++) {
        F[2 * e + i] += f[i];
        for (let j = i; j < 4; j++) K[2 * e + i][j - i] += k[i][j];
      }
    }
    const pk = new Float64Array(n);
    for (const [v, p] of P) {
      const i = an(v);
      F[2 * i] += p;
      pk[i] += p;
    }
    const st = S.map(an),
      steif = (EI / max(1e-3, b - a) ** 3) * 1e9;
    for (const i of new Set(st)) K[2 * i][0] += steif;
    // Gauss on the band
    const A = K.map(r => r.slice()),
      y = F.slice();
    for (let i = 0; i < N; i++)
      for (let d = 1; d < 4 && i + d < N; d++) {
        const f = A[i][d] / A[i][0];
        if (!f) continue;
        for (let j = d; j < 4; j++) A[i + d][j - d] -= f * A[i][j];
        y[i + d] -= f * y[i];
      }
    const u = new Float64Array(N);
    for (let i = N - 1; i >= 0; i--) {
      let s = y[i];
      for (let d = 1; d < 4 && i + d < N; d++) s -= A[i][d] * u[i + d];
      u[i] = s / A[i][0];
    }
    let Mfeld = 0,
      Mst = 0,
      V = 0;
    const kraft = new Float64Array(n); // Σ of the ends' forces on each node
    for (let e = 0; e + 1 < n; e++) {
      const h = x[e + 1] - x[e],
        k = ke(h),
        ue = [u[2 * e], u[2 * e + 1], u[2 * e + 2], u[2 * e + 3]],
        f = [(q * h) / 2, (q * h * h) / 12, (q * h) / 2, (-q * h * h) / 12],
        r = k.map((z, i) => z.reduce((s, v, j) => s + v * ue[j], 0) - f[i]),
        Q0 = -r[0],
        M0 = r[1],
        M1 = -r[3],
        xm = q ? Q0 / q : -1;
      kraft[e] += r[0];
      kraft[e + 1] += r[2];
      V = max(V, abs(r[0]), abs(r[2]));
      Mfeld = max(Mfeld, M0, M1, xm > 0 && xm < h ? M0 + (Q0 * xm) / 2 : 0);
      Mst = min(Mst, M0, M1);
    }
    const R = st.map(i => pk[i] - kraft[i]),
      w = v => {
        if (v <= x[0]) return u[0];
        for (let i = 1; i < n; i++)
          if (v <= x[i]) {
            const t = (v - x[i - 1]) / (x[i] - x[i - 1]);
            return u[2 * i - 2] * (1 - t) + u[2 * i] * t;
          }
        return u[N - 2];
      };
    let wmax = 0;
    const s0 = min(...S),
      s1 = max(...S);
    for (let i = 0; i < n; i++) if (x[i] >= s0 - 1e-9 && x[i] <= s1 + 1e-9) wmax = max(wmax, u[2 * i]);
    return { M: max(Mfeld, -Mst), Mfeld, Mst: -Mst, V, R, w, wmax, krag: max(u[0], u[N - 2], 0), x };
  }
  // ---------------------------------------------------------------- weights ----------------------------------------------------------------
  const RHO = {
    holz: 470,
    trim: 480,
    boden: 590,
    schal: 450,
    fassV: 480,
    fassH: 480,
    liner: 430,
    beton: 2300,
    werk_estrich: 2300, // v25-werkstatt: its steel is tied to the footings (gb_werk_werkbau.js): the slab holds the posts down
    platte: 2500,
    klinker: 1900,
    glas: 1250, // drawn 8 mm for 4 mm of glass
    dach_glas: 2500,
    stahl: 7850,
    zink: 7100,
  };
  const flaeche = P => {
    let s = 0;
    for (let i = 0; i < P.length; i++) {
      const [a, b] = P[i],
        [c, d] = P[(i + 1) % P.length];
      s += a * d - c * b;
    }
    return abs(s) / 2;
  };
  const kante = P => {
    let l = 0;
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length];
      l = max(l, Math.hypot(a[0] - b[0], a[1] - b[1]));
    });
    return l;
  };
  const strecke = p => Math.hypot(...p.bis.map((v, i) => v - p.von[i]));
  // a part's weight (kN) and the middle of it
  function gewicht(p) {
    const deck =
      /^dach_/.test(p.m) && p.m !== 'dach_glas' ? (GBKAT.DECKUNG.find(e => 'dach_' + e.id === p.m) || {}).kg : 0;
    let v = 0,
      c = [0, 0, 0];
    if (p.t === 'box') {
      const a = p.a;
      v = (a[1] - a[0]) * (a[3] - a[2]) * (a[5] - a[4]);
      c = [(a[0] + a[1]) / 2, (a[2] + a[3]) / 2, (a[4] + a[5]) / 2];
    } else if (p.t === 'prism') {
      const l = p.a1 - p.a0,
        b = p.poly.reduce((s, q) => s + q[0], 0) / p.poly.length,
        z = p.poly.reduce((s, q) => s + q[1], 0) / p.poly.length;
      c = p.ax === 'x' ? [(p.a0 + p.a1) / 2, b, z] : [b, (p.a0 + p.a1) / 2, z];
      if (deck) return { g: (kante(p.poly) * l * deck * 9.81) / 1000, c };
      v = flaeche(p.poly) * l;
    } else if (p.t === 'stab') {
      v = p.q[0] * p.q[1] * strecke(p);
      c = p.von.map((q, i) => (q + p.bis[i]) / 2);
    } else if (p.t === 'pipe') {
      v = p.half ? 0.0004 * p.len : PI * p.r * p.r * p.len;
      c = p.c;
    } else return { g: 0, c };
    return { g: (v * (RHO[p.m] || (deck ? 250 : 400)) * 9.81) / 1000, c };
  }
  // ---------------------------------------------------------------- what the parts say ----------------------------------------------------------------
  const DACH = new Set([
    'Sparren',
    'Dachschalung',
    'Deckung',
    'Querholz',
    'Ortgangbrett',
    'Traufbrett',
    'Firstabdeckung',
    'Firstpfette',
    'Auflageholz',
    'Wandanschluss',
    'Dachrinne',
    'Lichtplatte', // v25-werkstatt: clear sheets and the battens under them
    'Dachlatte',
  ]);
  const TRAEGT = new Set([
    'Rähm',
    'Pfette',
    'Fußpfette',
    'Verandarähm',
    'Firstpfette',
    'Streichbalken',
    'Dachpfette',
    'Zange',
    'Mittelpfette',
  ]);
  const PFOSTEN = new Set(['Pfosten', 'Verandapfosten', 'Giebelpfosten']);
  const boxen = (B, f) => B.parts.filter(p => p.t === 'box' && f(p));
  const mitte = (a, i) => (a[2 * i] + a[2 * i + 1]) / 2;
  const lang = a => (a[1] - a[0] >= a[3] - a[2] ? 0 : 1);
  // the lying timbers that run along ax: { p, b (their place across), b0, b1, a0, a1, zo (top), q: [b, h] in m }
  function lieger(B, ax) {
    const i = ax === 'x' ? 0 : 1,
      j = 1 - i;
    return boxen(B, p => TRAEGT.has(p.bt) && lang(p.a) === i).map(p => ({
      p,
      name: p.bt,
      b: mitte(p.a, j),
      b0: p.a[2 * j],
      b1: p.a[2 * j + 1],
      a0: p.a[2 * i],
      a1: p.a[2 * i + 1],
      zo: p.a[5],
      zu: p.a[4],
      q: [p.a[2 * j + 1] - p.a[2 * j], p.a[5] - p.a[4]],
    }));
  }
  // where a lying timber rests on something upright: [place along it …] (the middles of the posts, the studs, the king posts)
  function stuetzen(B, L, ax) {
    const i = ax === 'x' ? 0 : 1,
      j = 1 - i,
      out = [];
    for (const p of boxen(B, q => PFOSTEN.has(q.bt))) {
      const a = p.a;
      if (a[2 * j + 1] < L.b0 - 0.03 || a[2 * j] > L.b1 + 0.03) continue;
      if (a[5] < L.zu - 0.06 || a[5] > L.zo + 0.05) continue;
      const m = mitte(a, i);
      if (m < L.a0 - 0.02 || m > L.a1 + 0.02) continue;
      if (!out.some(e => abs(e.x - m) < 0.05)) out.push({ x: m, p, b: a[2 * i + 1] - a[2 * i] });
    }
    // (a porch's side plate hangs between the house's wall and the porch's plate)
    if (L.name === 'Fußpfette' && out.length < 2) {
      out.length = 0;
      out.push({ x: L.a0, p: null, b: 0.07 }, { x: L.a1, p: null, b: 0.09 });
    }
    return out.sort((a, b) => a.x - b.x);
  }
  // the knee braces under a lying timber: how far they reach along it from a post (0: none)
  function kopfband(B, ax, b) {
    let r = 0;
    for (const p of B.parts) {
      if (p.bt !== 'Kopfband' && p.bt !== 'Kopfband quer') continue;
      if (p.t === 'prism' && p.ax !== ax && abs((p.a0 + p.a1) / 2 - b) < 0.12) {
        const s = p.poly.map(q => q[0]);
        r = max(r, max(...s) - min(...s));
      } else if (p.t === 'stab') {
        const i = ax === 'x' ? 0 : 1;
        if (abs((p.von[1 - i] + p.bis[1 - i]) / 2 - b) < 0.12) r = max(r, abs(p.von[i] - p.bis[i]));
      }
    }
    return r;
  }
  const NAME = {
    Rähm: 'Balken auf der Wand',
    Pfette: 'Balken auf den Pfosten',
    Fußpfette: 'Balken an der Traufe',
    Verandarähm: 'Balken über der Veranda',
    Firstpfette: 'Firstbalken',
    Mittelpfette: 'Balken unter den Sparren',
    Streichbalken: 'Balken an der Hauswand',
    Dachpfette: 'Balken auf dem Hausdach',
    Zange: 'Querbalken',
    Auflageholz: 'Auflagehölzer',
  };
  const cm = q => q.map(v => de(v * 100, abs(v * 100 - Math.round(v * 100)) > 0.05 ? 1 : 0)).join(' × ') + ' cm';
  const pro = v => Math.round(v * 100) + ' %';
  const stufeVon = (eta, w, wz) => (eta > 1 ? 2 : eta > 0.9 || (wz && w > wz * 1.02) ? 1 : 0);
  const ort = (ax, a, b, z) => (ax === 'x' ? [a, b, z] : [b, a, z]);
  // two entries of the same kind: the worse one stays
  function doppelt(L, id) {
    const E = L.filter(e => e.id === id);
    if (E.length < 2) return;
    E.sort((a, b) => b.stufe - a.stufe || b.eta - a.eta);
    const n = E.reduce((s, e) => s + (e.n || 1), 0);
    for (const e of E.slice(1)) L.splice(L.indexOf(e), 1);
    E[0].n = n;
  }
  // the bending line of a beam that runs over the places S, pushed evenly
  function biegelinie(S, x, q, EI) {
    let i = 1;
    while (i < S.length - 1 && x > S[i]) i++;
    const l = S[i] - S[i - 1],
      t = klemm((x - S[i - 1]) / l, 0, 1);
    return ((q * l ** 4) / (24 * EI)) * (t - 2 * t ** 3 + t ** 4);
  }
  // a closed house: its two gable walls along the ridge
  function giebel(B, ax) {
    const i = ax === 'x' ? 0 : 1;
    return boxen(B, p => p.bt === 'Rähm' && lang(p.a) !== i).map(p => ({ b: mitte(p.a, i) }));
  }
  // the roof seen from above [x0, x1, y0, y1]
  function dachrand(sp, auf) {
    const r = [1e9, -1e9, 1e9, -1e9],
      dazu = (x0, x1, y0, y1) => {
        r[0] = min(r[0], x0);
        r[1] = max(r[1], x1);
        r[2] = min(r[2], y0);
        r[3] = max(r[3], y1);
      };
    for (const p of sp) {
      const b = p.poly.map(q => q[0]);
      if (p.ax === 'x') dazu(p.a0, p.a1, min(...b), max(...b));
      else dazu(min(...b), max(...b), p.a0, p.a1);
    }
    for (const p of auf) dazu(p.a[0], p.a[1], p.a[2], p.a[3]);
    return r;
  }
  // how far the house a lean-to stands at rises above it (its ridge, where the plan knows it)
  function hausUeber(B, A) {
    const w = B.o.wirt;
    if (w && w.first && w.first.z) return max(0, w.first.z - (A.wand || 0));
    return A.form === 'giebel' ? 0.4 : 1.2; // unknown: a low house (assumed)
  }
  // a room, a porch, a winter garden at a gable (gbau/gb_wg.js) names its parts only in its own building plan: the same words for them here
  const WORT = [
    [/^Punktfundament/, 'Fundament'],
    [
      /^(Randstein|abgetragener|Trennstreifen|Streifen Dachpappe|Trittplatte|Splitt|Schotter|Kies|Bodenplatte)/,
      'Kiesbett',
    ],
    [/^Schwelle/, 'Schwelle'],
    [/^(Eckpfosten|Pfosten|Türpfosten)/, 'Pfosten'],
    [/^(Rähm|Riegel oben)/, 'Rähm'],
    [/^Pfette/, 'Pfette'],
    [/^Sturzriegel/, 'Sturz'],
    [/^Firststiel/, 'Giebelpfosten'],
    [/^Firstpfette/, 'Firstpfette'],
    [/^Sparren/, 'Sparren'],
    [/^Kopfband/, 'Kopfband'],
    [/^Brüstungsriegel/, 'Brüstungsriegel'],
    [
      /^(Stegplatte|Randstreifen|Überkopf|Dachscheibe|Glasscheibe Dach|Deckprofil|Firsthaube|Dachplatte|Schindel|Dachbahn|Deckung)/,
      'Deckung',
    ],
    [/^(Dachschalung|Dachbrett)/, 'Dachschalung'],
    [/^(Windbrett|Ortgang)/, 'Ortgangbrett'],
    [/^(Traufbrett|Anschlussblech)/, 'Traufbrett'],
    [/^Dachrinne|^Rinne/, 'Dachrinne'],
    [/^(Fallrohr|Regentonne)/, 'Regentonne'],
  ];
  function benannt(B) {
    if (typeof B.werk !== 'function' || B.parts.some(p => p.bt === 'Sparren')) return B;
    let W = null;
    try {
      W = B.werk();
    } catch (e) {}
    if (!W || !W.teile) return B;
    const N = new Map();
    for (const t of W.teile)
      if (!t.hilf) {
        const w = WORT.find(e => e[0].test(t.name || ''));
        for (const p of t.p)
          N.set(p, [w ? w[1] : t.name || '', /links/.test(t.name) ? '0' : /rechts/.test(t.name) ? '1' : '']);
      }
    if (![...N.values()].some(e => e[0] === 'Sparren')) return B;
    return Object.assign({}, B, {
      parts: B.parts.map(p => {
        const n = N.get(p);
        return n ? Object.assign({}, p, { bt: n[0], bg: n[1] }) : p;
      }),
    });
  }
  // ---------------------------------------------------------------- the check ----------------------------------------------------------------
  function pruefe(B0, opt = {}) {
    if (!B0 || !B0.facts || B0.facts.flaeche || B0.facts.linie || !B0.parts) return null;
    const B = benannt(B0),
      o = B.o,
      sp = B.parts.filter(p => p.bt === 'Sparren' && p.t === 'prism'),
      auf = boxen(B, p => p.bt === 'Auflageholz');
    if (!sp.length && !auf.length) return null;
    const teile = [],
      ganz = [],
      form = { flaechen: [], linien: [], schub: null, wind: null, ax: 'x', teil: new Map() }, // teil: a part → [its answers]
      melde = (L, e, P) => {
        e.stufe = e.stufe != null ? e.stufe : stufeVon(e.eta, e.w, e.wzul);
        L.push(e);
        for (const p of P || []) form.teil.set(p, [...(form.teil.get(p) || []), e]);
        return e;
      };
    // ---- the roof: pitch, area, weight ----
    const pergola = !sp.length,
      ax = pergola ? 'x' : sp[0].ax,
      F = new Map();
    for (const p of sp) {
      const k = p.bg || '0';
      if (!F.has(k)) F.set(k, []);
      F.get(k).push(p);
    }
    let neig = 0;
    if (!pergola) {
      const P = sp[0].poly;
      neig = (Math.atan(abs((P[1][1] - P[0][1]) / (P[1][0] - P[0][0]))) * 180) / PI;
    }
    const cos = COS(neig);
    let gDach = 0,
      gAlles = 0;
    const G = [];
    for (const p of B.parts) {
      if (p.ph === 8 || p.ph === 0) continue; // furniture stays out: it may stand elsewhere tomorrow
      if (['kies', 'scheit', 'scheitend', 'tonne'].includes(p.m)) continue;
      if (['Kiesboden', 'Unterlage', 'Trittstufe', 'Fundament', 'Kiesbett'].includes(p.bt)) continue;
      const { g, c } = gewicht(p);
      if (DACH.has(p.bt)) gDach += g;
      gAlles += g;
      G.push([g, c]);
    }
    const rand = dachrand(sp, auf),
      grund = (rand[1] - rand[0]) * (rand[3] - rand[2]); // the roof seen from above
    const gd = gDach / max(0.1, grund), // own weight per m² of plan
      s0 = sk(),
      // a lean-to at a house: the house rises above it
      A = B.facts.anbau,
      sprung = A && A.an && !A.auf ? hausUeber(B, A) : 0,
      mu = sprung > 0.5 ? max(mu1(neig), muSprung(sprung, 5, o.d)) : mu1(neig),
      s = pergola ? 0.5 * mu1(0) * s0 : mu * s0, // (bare beams hold about half of it)
      km = pergola ? KMOD.Snass : KMOD.S;
    const last = {
      sk: s0,
      mu,
      s,
      g: gd,
      neig,
      hoch: s / WICHTE.gesetzt, // metres of settled snow
      offen: pergola, // it lies on bare beams
      gesamt: s * grund, // kN on the whole roof
      flaeche: grund,
      rand,
      qp: ORT.qp,
      boe: boe(ORT.qp),
      sprung: sprung > 0.5,
      dach: gDach,
      bau: gAlles,
    };
    // ---- rafters, face by face – and stretch by stretch: over a porch they lie on other timbers than over the house ----
    const LG = lieger(B, ax),
      lasten = new Map(LG.map(l => [l.p, { g: 0, s: 0 }])); // kN per metre handed on, characteristic
    let gekoppelt = false,
      halb = 0,
      ueb = 0,
      hoehe = 0;
    for (const [k, L] of F) {
      L.sort((a, b) => a.a0 - b.a0);
      const P = L[0].poly,
        b0 = P[0][0],
        b1 = P[1][0],
        lo = min(b0, b1),
        hi = max(b0, b1),
        zu = b => P[0][1] + ((P[1][1] - P[0][1]) * (b - b0)) / (b1 - b0),
        e = L.length > 1 ? max(...L.slice(1).map((q, i) => (q.a0 + q.a1) / 2 - (L[i].a0 + L[i].a1) / 2)) : 0.68,
        sattel = F.size > 1,
        first = P[0][1] > P[1][1] ? b0 : b1, // the upper end
        GR = new Map(),
        dieser = new Map(); // what this face puts on each timber
      for (const p of L) {
        const am = (p.a0 + p.a1) / 2,
          fern = l => max(0, l.a0 - am, am - l.a1),
          S = [];
        for (const l of LG) {
          if (l.b < lo - 0.01 || l.b > hi + 0.01 || fern(l) > 0.4) continue;
          // (a glass roof's ridge purlin lies between the rafters' heads, not below them)
          if (abs(l.zo - zu(l.b)) > 0.09 && !(l.name === 'Firstpfette' && abs(l.b - first) < 0.12)) continue;
          const da = S.findIndex(q => abs(q.b - l.b) < 0.15);
          if (da < 0) S.push({ b: l.b, l });
          else if (fern(l) < fern(S[da].l)) S[da] = { b: l.b, l };
        }
        S.sort((x, y) => x.b - y.b);
        const key = S.map(q => LG.indexOf(q.l)).join(',');
        if (!GR.has(key)) GR.set(key, { S, L: [] });
        GR.get(key).L.push(p);
      }
      for (const { S, L: LL } of GR.values()) {
        const p = LL[Math.floor(LL.length / 2)],
          br = p.a1 - p.a0,
          ho = abs(p.poly[3][1] - p.poly[0][1]) * cos;
        if (sattel && !S.some(q => abs(q.b - first) < 0.12)) {
          const w = S.slice().sort((x, y) => abs(y.b - first) - abs(x.b - first))[0];
          S.push({ b: first, l: null });
          S.sort((x, y) => x.b - y.b);
          if (w && (!gekoppelt || abs(w.b - first) > halb)) {
            halb = abs(w.b - first);
            hoehe = halb * TAN(neig);
            ueb = max(0, hi - lo - halb);
          }
          gekoppelt = true;
        }
        if (S.length < 2) continue;
        const EI = H.E * quer(br, ho).I,
          ed = e * (GG * gd + GQ * s),
          ek = e * (gd + s),
          T = traeger({ a: lo, b: hi, S: S.map(q => q.b), q: ed, EI }),
          Tk = traeger({ a: lo, b: hi, S: S.map(q => q.b), q: ek, EI }),
          // sideways to a sloping rafter: the load's part across it, over its real length
          sch = 1 / (cos * cos),
          felder = S.slice(1).map((q, i) => q.b - S[i].b),
          lf = max(...felder),
          i0 = felder.indexOf(lf),
          bm = (S[i0].b + S[i0 + 1].b) / 2,
          kr = max(S[0].b - lo, hi - S[S.length - 1].b),
          n1 = nBieg(T.M, br, ho, km),
          n2 = nSchub(T.V * cos, br, ho, km),
          n3 = nDruck(max(...T.R), br, 0.07, km),
          eta = max(n1, n2, n3),
          etaG = (eta * GG * gd) / (GG * gd + GQ * s),
          w = Tk.wmax * sch;
        for (const [i, q] of S.entries())
          if (q.l) {
            const r = Tk.R[i] / e,
              z = dieser.get(q.l.p);
            if (!z || z < r) dieser.set(q.l.p, r);
          }
        form.flaechen.push({
          bg: k,
          lo,
          hi,
          a0: LL[0].a0,
          a1: LL[LL.length - 1].a1,
          w: b => Tk.w(b) * sch,
          S: S.map(q => ({ b: q.b, p: q.l && q.l.p })),
          first,
          oben: [p.poly[3], p.poly[2]], // the rafters' upper edge, for the snow
        });
        melde(
          teile,
          {
            id: 'sparren',
            name: 'Sparren',
            q: [br * 100, ho * 100],
            n: LL.length,
            l: lf / cos,
            eta,
            etaG,
            w,
            wzul: lf / cos / 300,
            art: n1 >= max(n2, n3) ? 'bieg' : n2 >= n3 ? 'schub' : 'druck',
            wo: ort(ax, (p.a0 + p.a1) / 2, bm, zu(bm)),
            rechnung: [
              `${cm([br, ho])}, alle ${de(e * 100, 0)} cm, frei über ${de(lf / cos, 2)} m${kr > 0.15 ? `, Überstand ${de(kr, 2)} m` : ''}`,
              `Last je Sparren ${de(ed, 2)} kN je Meter (Dach ${de(gd, 2)} + Schnee ${de(s, 2)} kN/m², mit Sicherheiten)`,
              `Moment ${de(T.M, 2)} kNm: ${de(T.M / quer(br, ho).W / 1000, 1)} von ${de(fmd(ho, km) / 1000, 1)} N/mm²`,
              `Durchbiegung ${de(w * 1000, 0)} mm, üblich sind höchstens ${de((lf / cos / 300) * 1000, 0)} mm`,
            ],
          },
          LL
        );
      }
      for (const [q, r] of dieser) {
        const z = lasten.get(q);
        z.g += (r * gd) / (gd + s);
        z.s += (r * s) / (gd + s);
      }
    }
    // two faces of a saddle roof give the same answer: the worse one stands
    doppelt(teile, 'sparren');
    // ---- a pergola's cross beams ----
    if (pergola) {
      const L = auf.slice().sort((a, b) => a.a[0] - b.a[0]),
        p = L[Math.floor(L.length / 2)],
        br = p.a[1] - p.a[0],
        ho = p.a[5] - p.a[4],
        e = L.length > 1 ? (mitte(L[L.length - 1].a, 0) - mitte(L[0].a, 0)) / (L.length - 1) : 0.5,
        LX = lieger(B, 'x')
          .filter(l => l.name === 'Pfette')
          .sort((x, y) => x.b - y.b),
        S = LX.map(l => l.b);
      if (S.length > 1) {
        const EI = H.E * quer(br, ho).I,
          ed = e * (GG * gd + GQ * s),
          T = traeger({ a: p.a[2], b: p.a[3], S, q: ed, EI }),
          Tk = traeger({ a: p.a[2], b: p.a[3], S, q: e * (gd + s), EI }),
          lf = S[S.length - 1] - S[0],
          eta = max(nBieg(T.M, br, ho, km), nSchub(T.V, br, ho, km));
        LX.forEach((l, i) => {
          lasten.set(l.p, { g: (Tk.R[i] / e) * (gd / (gd + s)), s: (Tk.R[i] / e) * (s / (gd + s)) });
        });
        form.flaechen.push({
          bg: 'a',
          lo: p.a[2],
          hi: p.a[3],
          w: Tk.w,
          S: LX.map(l => ({ b: l.b, p: l.p })),
          first: null,
        });
        melde(
          teile,
          {
            id: 'auflage',
            name: 'Auflagehölzer',
            q: [br * 100, ho * 100],
            n: L.length,
            l: lf,
            eta,
            etaG: (eta * GG * gd) / (GG * gd + GQ * s),
            w: Tk.wmax,
            wzul: lf / 300,
            art: 'bieg',
            wo: [mitte(p.a, 0), 0, p.a[5]],
            rechnung: [
              `${cm([br, ho])}, alle ${de(e * 100, 0)} cm, frei über ${de(lf, 2)} m`,
              `Schnee bleibt auf offenen Balken etwa zur Hälfte liegen: ${de(s, 2)} kN/m², dazu ${de(gd, 2)} kN/m² Holz`,
              `Moment ${de(T.M, 2)} kNm: ${de(T.M / quer(br, ho).W / 1000, 1)} von ${de(fmd(ho, km) / 1000, 1)} N/mm² (im Freien gerechnet)`,
            ],
          },
          L
        );
      }
    }
    form.ax = ax;
    // ---- what the rafters lie on ----
    const aufPfosten = new Map(), // post → kN, design
      punkt = new Map(), // a king post's load on the beam under it: beam → [[place, kN design, kN char] …]
      LL = pergola ? LG.filter(l => l.name === 'Pfette') : LG,
      erste = LL.filter(l => l.name === 'Firstpfette' || l.name === 'Mittelpfette'),
      rest = LL.filter(l => !erste.includes(l)),
      QL = lieger(B, ax === 'x' ? 'y' : 'x');
    const balken = (l, axl) => {
      const z = lasten.get(l.p) || { g: 0, s: 0 },
        PL = punkt.get(l.p) || [];
      if (z.g + z.s < 0.02 && !PL.length) return;
      if (l.name === 'Streichbalken' || l.name === 'Dachpfette') return; // carried along its whole length by the house
      const S = stuetzen(B, l, axl);
      if (S.length < 2) return;
      const g0 = l.q[0] * l.q[1] * 4.6,
        kb = kopfband(B, axl, l.b),
        felder = S.slice(1).map((q, i) => q.x - S[i].x),
        lf = max(...felder),
        // knee braces take about their reach off the span (half of it at either end)
        kurz = kb > 0.2 && lf > 3 * kb ? (lf - kb) / lf : 1,
        i0 = felder.indexOf(lf),
        // over a door or a window the lintel under the plate helps
        ia = axl === 'x' ? 0 : 1,
        stz =
          l.name === 'Rähm'
            ? boxen(
                B,
                p =>
                  p.bt === 'Sturz' &&
                  p.bg === l.p.bg &&
                  l.zu - p.a[5] < 0.5 &&
                  l.zu - p.a[5] > -0.07 &&
                  p.a[2 * ia] < S[i0].x + 0.12 &&
                  p.a[2 * ia + 1] > S[i0 + 1].x - 0.12
              )[0]
            : null,
        // (the two share it by their stiffness: the higher one is stressed more)
        hs = stz ? stz.a[5] - stz.a[4] : 0,
        Is = quer(...l.q).I + (stz ? quer(l.q[0], hs).I : 0),
        hm = max(l.q[1], hs),
        Wm = Is / (hm / 2),
        EI = H.E * Is,
        ed = GG * (z.g + g0) + GQ * z.s,
        ek = z.g + g0 + z.s,
        sc = kurz * kurz,
        T = traeger({ a: l.a0, b: l.a1, S: S.map(q => q.x), q: ed, P: PL.map(p => [p[0], p[1]]), EI }),
        Tk = traeger({ a: l.a0, b: l.a1, S: S.map(q => q.x), q: ek, P: PL.map(p => [p[0], p[2]]), EI }),
        M = T.M * sc,
        n1 = M / Wm / fmd(hm, km),
        n2 = nSchub(T.V * kurz, l.q[0], l.q[1] + hs, km),
        n3 = max(...T.R.map((r, i) => nDruck(r, l.q[0], S[i].b || 0.07, km))),
        eta = max(n1, n2, n3),
        w = Tk.wmax * sc * sc;
      S.forEach((q, i) => {
        if (q.p) aufPfosten.set(q.p, (aufPfosten.get(q.p) || 0) + T.R[i]);
        if (q.p && q.p.bt === 'Giebelpfosten') {
          // the king post hands it to the beam below, if there is one
          const u = QL.find(m => abs(m.b - q.x) < 0.12 && m.a0 < l.b && m.a1 > l.b && abs(m.zo - q.p.a[4]) < 0.08);
          if (u) punkt.set(u.p, [...(punkt.get(u.p) || []), [l.b, T.R[i], Tk.R[i]]]);
        }
      });
      form.linien.push({ p: l.p, name: l.name, ax: axl, b: l.b, a0: l.a0, a1: l.a1, w: x => Tk.w(x) * sc * sc });
      const id =
        l.name === 'Rähm' && stz
          ? 'sturz'
          : l.name === 'Firstpfette'
            ? 'first'
            : l.name === 'Rähm'
              ? 'raehm'
              : 'pfette';
      melde(
        teile,
        {
          id,
          name: id === 'sturz' ? 'Sturz über der Öffnung' : NAME[l.name] || l.name,
          q: [l.q[0] * 100, l.q[1] * 100],
          n: 1,
          l: lf,
          eta,
          etaG: (eta * GG * (z.g + g0)) / max(1e-6, ed),
          w,
          wzul: lf / 300,
          art: n1 >= max(n2, n3) ? 'bieg' : n2 >= n3 ? 'schub' : 'druck',
          teil: l.name,
          wo: ort(axl, (S[i0].x + S[i0 + 1].x) / 2, l.b, l.zo),
          rechnung: [
            `${cm(l.q)}${stz ? ', Balken und Sturz tragen zusammen' : ''}, frei über ${de(lf, 2)} m${kurz < 1 ? ', die Kopfbänder nehmen ' + de(kb, 2) + ' m davon ab' : ''}`,
            `Last ${de(ed, 2)} kN je Meter${PL.length ? ` und ${de(PL[0][1], 1)} kN in der Mitte vom Firstpfosten` : ''}`,
            `Moment ${de(M, 2)} kNm: ${de(M / Wm / 1000, 1)} von ${de(fmd(hm, km) / 1000, 1)} N/mm²`,
            `Durchbiegung ${de(w * 1000, 0)} mm, üblich sind höchstens ${de((lf / 300) * 1000, 0)} mm`,
          ],
        },
        [l.p, ...(stz ? [stz] : [])]
      );
    };
    for (const l of erste) balken(l, ax);
    for (const l of rest) balken(l, ax);
    // beams across that carry a king post
    for (const l of QL) if (punkt.has(l.p)) balken(l, ax === 'x' ? 'y' : 'x');
    for (const id of ['raehm', 'pfette', 'sturz']) doppelt(teile, id);
    // ---- the roof's thrust: rafters leaning on each other push the walls apart ----
    if (gekoppelt && halb > 0.3) {
      const halter = [
          // what holds the two sides together: tie beams across, gable walls
          ...QL.filter(l => l.a0 < 0 && l.a1 > 0 && l.a1 - l.a0 > halb),
          ...(B.facts.geschlossen ? giebel(B, ax) : []),
        ]
          .map(l => l.b)
          .sort((x, y) => x - y)
          .filter((v, i, L) => !i || v - L[i - 1] > 0.15),
        tr = LG.filter(l => abs(abs(l.b) - halb) < 0.15 && l.a1 - l.a0 > 0.5).sort(
          (x, y) => y.a1 - y.a0 - (x.a1 - x.a0)
        )[0];
      if (tr && halter.length > 1) {
        const Hd = ((GG * gd + GQ * s) * (halb * halb - ueb * ueb)) / (2 * hoehe),
          Hk = ((gd + s) * (halb * halb - ueb * ueb)) / (2 * hoehe),
          lh = max(...halter.slice(1).map((v, i) => v - halter[i])),
          EI = H.E * quer(tr.q[1], tr.q[0]).I,
          M = (Hd * lh * lh) / 8,
          eta = nBieg(M, tr.q[1], tr.q[0], km),
          aus = (5 * Hk * lh ** 4) / (384 * EI),
          i0 = halter.findIndex((v, i) => i && v - halter[i - 1] > lh - 1e-6);
        form.schub = { halter, halb, tan: TAN(neig), hoehe, aus: x => biegelinie(halter, x, Hk, EI) };
        melde(
          ganz,
          {
            id: 'schub',
            name: 'Dachschub',
            offen: !B.facts.geschlossen, // (no walls: the beams on the posts give way)
            eta,
            etaG: (eta * GG * gd) / (GG * gd + GQ * s),
            w: aus,
            wzul: lh / 300,
            wo: ort(ax, (halter[i0] + halter[i0 - 1]) / 2, halb, tr.zo),
            l: lh,
            rechnung: [
              `Zwei Sparren lehnen sich am First aneinander und schieben unten nach außen: ${de(Hd, 2)} kN auf jeden Meter Wand`,
              `Der ${NAME[tr.name] || tr.name} (${cm(tr.q)}) hält das auf ${de(lh, 2)} m allein: ${de(M / quer(tr.q[1], tr.q[0]).W / 1000, 1)} von ${de(fmd(tr.q[0], km) / 1000, 1)} N/mm²`,
              `Die Wand weicht dabei ${de(aus * 1000, 0)} mm aus, der First sinkt ${de((aus / TAN(neig)) * 1000, 0)} mm. Die Dachbretter helfen etwas mit, das ist nicht gerechnet`,
            ],
          },
          LG.filter(l => abs(abs(l.b) - halb) < 0.15).map(l => l.p)
        );
      }
    }
    wind(B, { last, melde, teile, ganz, form, G, rand, neig, gAlles, aufPfosten, pergola });
    // ---- the floor: people ----
    if (opt.boden !== false) boden(B, melde, teile);
    // ---- the answer ----
    const alle = [...teile, ...ganz].sort((a, b) => b.stufe - a.stufe || b.eta - a.eta),
      schlimm = alle[0] || null;
    // how much more snow until the first timber is used up, how strong a gust until it lifts or tips
    let f = 1e9;
    for (const e of alle) {
      if (!Number.isFinite(e.etaG)) continue;
      const es = e.eta - e.etaG;
      if (es > 1e-6) f = min(f, (1 - e.etaG) / es);
    }
    const ew = max(0, ...ganz.filter(e => e.wind).map(e => e.eta)),
      reserve = {
        schnee: f < 1e8 ? max(0, f) : null, // times the snow of the place
        schneeHoch: f < 1e8 ? max(0, f) * last.hoch : null,
        boe: ew > 0 ? boe(ORT.qp / ew) : null,
      };
    return {
      stufe: schlimm ? schlimm.stufe : 0,
      eta: max(0, ...alle.map(e => e.eta)),
      last,
      teile,
      ganz,
      alle,
      schlimm,
      reserve,
      form,
      B, // the building with every part named
    };
  }
  // ---------------------------------------------------------------- the storm ----------------------------------------------------------------
  const ANKER = 2.5; // kN one ground anchor surely holds (assumed; good ground holds more)
  const FUND = {
    punkt: { name: 'Fundamentsteine', g: 0.35, zug: 0, reib: 0.6 },
    platten: { name: 'Gehwegplatten', g: 0, zug: 0, reib: 0.45 },
    schraub: { name: 'Schraubfundamente', g: 0, zug: 2, reib: 0.001, quer: 1.5 },
    beton: { name: 'Bodenplatte', g: 0, zug: 0, reib: 0.6 },
    loch: { name: 'Betonfundamente', g: 1.5, zug: 0, reib: 0, quer: 3 }, // 28 × 28 cm, 80 cm deep
  };
  function wind(B, C) {
    const { last, melde, teile, ganz, form, G, rand, neig, gAlles, aufPfosten, pergola } = C,
      o = B.o,
      zu = B.facts.geschlossen,
      A = B.facts.anbau,
      an = !!(A && A.an && A.form !== 'frei'), // it leans on a house
      f = B.foot,
      x0 = -f.hx,
      x1 = f.hx,
      y0 = -f.hy,
      y1 = f.hy + (f.ver || 0),
      qp = last.qp,
      hT = max(1.5, B.facts.wand || o.h), // the walls' height above the ground
      first = B.facts.first,
      pult = o.dach === 'pult' || o.dach === 'flach',
      latten = B.parts.some(p => p.bt === 'Latte'),
      // (a room at a gable stands on poured footings, gbau/gb_wg.js)
      // (v25-werkstatt: … and so do the posts of a workshop, walls or not)
      fund = zu && !(A && A.form === 'giebel') && B.typ !== 'werkschuppen' ? FUND[o.fund] || FUND.punkt : FUND.loch,
      FP = B.parts
        .filter(p => p.bt === 'Fundament')
        .map(p => (p.t === 'pipe' ? [p.c[0], p.c[1]] : [mitte(p.a, 0), mitte(p.a, 1)])),
      AN = B.parts.filter(p => p.bt === 'Windanker').map(p => [p.c[0], p.c[1]]);
    // suction on the whole roof
    let sog;
    if (pergola) sog = 0.15;
    else if (zu) sog = tab(pult ? SOG.pult : SOG.sattel, neig);
    else {
      const t = latten ? 0.64 : an ? 1 : 0;
      sog =
        tab(pult ? SOG.pultOffen : SOG.sattelOffen, neig) * (1 - t) + tab(pult ? SOG.pultZu : SOG.sattelZu, neig) * t;
    }
    const auf = sog * qp * last.flaeche, // kN upwards
      platte = zu && o.fund === 'beton' ? f.hx * 2 * (y1 - y0) * 0.15 * 23 : 0,
      ecken = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
    // weights with their places: the building, its footings
    const gf = zu && o.fund === 'beton' ? [] : FP.map(p => [fund.g, p]),
      Gf = gf.reduce((s, e) => s + e[0], 0),
      Gsum = gAlles + Gf + platte,
      zugF = zu && o.fund === 'beton' ? 0 : FP.length * fund.zug;
    // ---- lifted as a whole (a lean-to hangs at the house's wall with one side: the wall takes half) ----
    const teilA = an ? 0.5 : 1,
      halt = 0.9 * (an ? gAlles * 0.5 + Gf : Gsum) + zugF + AN.length * ANKER,
      etaAuf = (GQ * auf * teilA) / max(0.1, halt);
    // ---- the wind pushes at the walls and the roof ----
    const R = ecken.map(([dx, dy]) => {
      const b = dx ? y1 - y0 : x1 - x0, // the width it meets
        dach = max(0, first - hT),
        voll = zu ? 1 : latten ? 0.64 : 0,
        // a gable meets it as a triangle, a slope as a rectangle
        giebelW = !pult && form.ax === (dx ? 'x' : 'y'),
        Fw = (zu ? 1.1 : 1.3) * qp * b * hT * voll, // (0,8 + 0,5, for a closed house × 0,85: push and pull are never both at their highest)
        Fd = pergola
          ? 1.3 * qp * b * 0.14 * 2
          : 1.3 * qp * (dx ? rand[3] - rand[2] : rand[1] - rand[0]) * dach * (giebelW ? 0.5 : 0.8),
        Fp = zu || latten ? 0 : 1.3 * qp * 0.12 * hT * max(2, FP.length / 2),
        kante = dx > 0 ? x1 : dx < 0 ? -x0 : dy > 0 ? y1 : -y0,
        hebel = (x, y) => kante - (dx * x + dy * y), // metres from the edge it would tip about
        tief = dx ? rand[1] - rand[0] : rand[3] - rand[2],
        // the suction pulls nearer to the windward edge
        xAuf = hebel((rand[0] + rand[1]) / 2, (rand[2] + rand[3]) / 2) + tief * (pult || pergola ? 0.12 : 0.06),
        Mk = Fw * (hT / 2) + Fd * (hT + dach / 2) + Fp * (hT / 2) + auf * xAuf,
        Mh =
          0.9 *
            (G.reduce((s, [g, c]) => s + g * hebel(c[0], c[1]), 0) +
              gf.reduce((s, [g, p]) => s + g * hebel(...p), 0) +
              (platte * tief) / 2) +
          (zugF ? FP.reduce((s, p) => s + fund.zug * max(0, hebel(...p)), 0) : 0) +
          AN.reduce((s, p) => s + ANKER * max(0, hebel(...p)), 0);
      return { d: [dx, dy], Fh: Fw + Fd + Fp, Mk, Mh, eta: (GQ * Mk) / max(0.05, Mh), Fd, Fw, Fp, kante };
    });
    const K = R.slice().sort((a, b) => b.eta - a.eta)[0],
      S = R.slice().sort((a, b) => b.Fh - a.Fh)[0],
      kurz = v => de(v, 1);
    form.wind = { d: K.d, kante: K.kante, eta: max(an ? 0 : K.eta, etaAuf), auf: etaAuf, kipp: an ? 0 : K.eta };
    // one answer for its hold on the ground: what gives way first – it tips, it is lifted, it slides (only what stands on stones or slabs)
    const N = max(0, 0.9 * Gsum - GQ * auf),
      halteQ = fund.reib * N + AN.length * 1.5 + (fund.quer ? FP.length * fund.quer : 0),
      wege = [
        { wie: 'abheben', eta: etaAuf },
        ...(an ? [] : [{ wie: 'kippen', eta: K.eta }]),
        ...(zu && !an ? [{ wie: 'rutschen', eta: (GQ * S.Fh) / max(0.05, halteQ) }] : []),
      ].sort((x, y) => y.eta - x.eta),
      kg = de((Gsum * 1000) / 9.81, 0);
    melde(ganz, {
      id: 'halt',
      name: 'Halt am Boden',
      wind: true,
      eta: wege[0].eta,
      wie: wege[0].wie,
      wege,
      d: K.d,
      anker: AN.length,
      kraft: S.Fh, // kN the hardest gust pushes with …
      sog: auf * teilA, // … and pulls at the roof
      wo: an ? [0, f.hy, 0.3] : [-K.d[0] * f.hx, -K.d[1] * f.hy, 0.4],
      rechnung: [
        `Böe ${de(last.boe, 0)} km/h: ${de(qp, 2)} kN auf jeden m². Sie schiebt mit ${kurz(S.Fh)} kN und saugt am Dach mit ${kurz(auf * teilA)} kN nach oben`,
        ...(an
          ? []
          : [
              `Kippen: ${kurz(GQ * K.Mk)} kNm (mit Sicherheit) gegen ${kurz(K.Mh)} kNm aus ${kg} kg Gewicht${AN.length ? ` und ${AN.length} Ankern` : ''} – ${pro(K.eta)}`,
            ]),
        `Abheben: ${kurz(GQ * auf * teilA)} kN gegen ${kurz(halt)} kN – ${pro(etaAuf)}`,
        ...(zu && !an ? [`Wegrutschen: ${kurz(GQ * S.Fh)} kN gegen ${kurz(halteQ)} kN Reibung und Halt im Boden`] : []),
      ],
    });
    // ---- a roof on posts: what keeps it upright, along and across ----
    if (!zu) {
      const PF = boxen(B, p => p.bt === 'Pfosten');
      for (const i of [0, 1]) {
        if (!PF.length || (an && i === 1)) continue; // (at a house: held by its wall)
        const L = R[i * 2],
          h = max(...PF.map(p => p.a[5])),
          q = PF[0].a[1] - PF[0].a[0],
          // braces that lie in this direction
          kb = B.parts.filter(
            p =>
              (p.bt === 'Kopfband' && p.t === 'prism' && p.ax === (i ? 'x' : 'y')) ||
              ((p.bt === 'Kopfband' || p.bt === 'Kopfband quer') && p.t === 'stab' && abs(p.von[i] - p.bis[i]) > 0.2)
          ),
          diag = B.parts.filter(p => p.bt === 'Diagonalbrett' && abs(p.von[i] - p.bis[i]) > 0.2),
          latW = boxen(B, p => p.bt === 'Latte' && lang(p.a) === i),
          Hd = GQ * (L.Fd + L.Fw / 2 + L.Fp / 2) * (an ? 0.5 : 1); // at the height of the plates (at a house its wall holds the other half)
        let eta, wie, womit;
        if (diag.length) {
          const N = Hd / diag.reduce((s, p) => s + abs(p.von[i] - p.bis[i]) / strecke(p), 0);
          eta = N / 5; // a board 10 × 2,4 cm with four screws at either end (assumed)
          wie = `${diag.length === 1 ? 'das Diagonalbrett zieht' : `${diag.length} Diagonalbretter ziehen`} mit je ${de(N, 1)} kN, vier Schrauben an jedem Ende halten fünf`;
          womit = 'diagonal';
        } else if (kb.length) {
          const M = (Hd / PF.length) * (h - 0.55);
          eta = nBieg(M, q, q, KMOD.Wnass);
          wie = `je Pfosten ${de(Hd / PF.length, 2)} kN oben, unter dem Kopfband ${de(M, 2)} kNm: ${de(M / quer(q, q).W / 1000, 1)} von ${de(fmd(q, KMOD.Wnass) / 1000, 1)} N/mm²`;
          womit = 'kopfband';
        } else if (latW.length) {
          const MR = latW.length * 2 * 0.045; // each slat is held by two screws 5 cm apart at every post
          eta = (Hd * h) / MR;
          wie = `${latW.length} Latten, je zwei Schrauben am Pfosten, halten ${de(MR, 1)} kNm, nötig sind ${de(Hd * h, 1)}`;
          womit = 'latten';
        } else {
          const MR = PF.length * 0.45; // a post in its shoe: hardly clamped
          eta = (Hd * h) / max(0.1, MR);
          wie = `kein Kopfband in dieser Richtung: die ${PF.length} Pfostenschuhe allein halten ${de(MR, 1)} kNm, nötig sind ${de(Hd * h, 1)}`;
          womit = '';
        }
        melde(
          ganz,
          {
            id: i ? 'steif-quer' : 'steif-laengs',
            name: i ? 'Von vorn nach hinten' : 'Zur Seite',
            wind: true,
            eta,
            womit,
            wo: [i ? f.hx : 0, i ? 0 : f.hy, h],
            rechnung: [`Der Wind schiebt oben mit ${de(Hd, 2)} kN (mit Sicherheit)`, wie],
          },
          [...PF, ...kb, ...diag, ...(womit === 'latten' ? latW : [])]
        );
        form.wind[i ? 'quer' : 'laengs'] = eta;
      }
    }
    // ---- posts: what the snow puts on them, and buckling ----
    let arg = null;
    for (const [p, N] of aufPfosten) {
      const a = p.a,
        b = min(a[1] - a[0], a[3] - a[2]),
        h = max(a[1] - a[0], a[3] - a[2]),
        L = a[5] - a[4],
        eta = nStuetze(N, L, b, h, zu ? KMOD.S : KMOD.Snass);
      if (!arg || eta > arg.eta) arg = { p, N, L, b, h, eta };
    }
    if (arg)
      melde(
        teile,
        {
          id: 'pfosten',
          name:
            arg.p.bt === 'Giebelpfosten' ? 'Firstpfosten' : zu && arg.p.bt === 'Pfosten' ? 'Wandpfosten' : 'Pfosten',
          q: [arg.b * 100, arg.h * 100],
          n: aufPfosten.size,
          l: arg.L,
          eta: arg.eta,
          art: 'knick',
          wo: [mitte(arg.p.a, 0), mitte(arg.p.a, 1), (arg.p.a[4] + arg.p.a[5]) / 2],
          rechnung: [
            `${cm([arg.b, arg.h])}, ${de(arg.L, 2)} m hoch, trägt ${de(arg.N, 1)} kN (${de((arg.N * 1000) / 9.81, 0)} kg)`,
            `ohne auszuknicken hielte er ${de(arg.N / max(1e-6, arg.eta), 0)} kN`,
          ],
        },
        [...aufPfosten.keys()]
      );
  }
  // ---------------------------------------------------------------- the floor ----------------------------------------------------------------
  // joists and bearers under people: 2 kN/m² (a room full of guests); the walls go straight down through their own boards (assumed)
  function boden(B, melde, teile) {
    const J = boxen(B, p => p.bt === 'Bodenbalken'),
      U = boxen(B, p => p.bt === 'Lagerholz');
    if (J.length < 2 || !B.facts.geschlossen || U.length < 2) return;
    const q = 2,
      g = 0.25,
      feld = L => max(...L.slice(1).map((v, i) => v - L[i])),
      orte = (L, i) => [...new Set(L.map(p => +mitte(p.a, i).toFixed(3)))].sort((x, y) => x - y);
    const a = J[0].a,
      i = lang(a),
      j = 1 - i,
      su = orte(U, i),
      e = feld(orte(J, j)),
      b = a[2 * j + 1] - a[2 * j],
      h = a[5] - a[4],
      lauf = { a: a[2 * i], b: a[2 * i + 1], S: su, EI: H.E * quer(b, h).I },
      T = traeger({ ...lauf, q: e * (GG * g + GQ * q) }),
      Tk = traeger({ ...lauf, q: e * (g + q) }),
      l = feld(su);
    melde(teile, {
      id: 'boden',
      name: 'Bodenbalken',
      q: [b * 100, h * 100],
      n: J.length,
      l,
      eta: max(nBieg(T.M, b, h, KMOD.Q), nSchub(T.V, b, h, KMOD.Q)),
      w: Tk.wmax,
      wzul: l / 300,
      stufe: nBieg(T.M, b, h, KMOD.Q) > 0.9 ? 1 : 0,
      menschen: true,
      wo: [0, 0, a[5]],
      rechnung: [
        `${cm([b, h])}, alle ${de(e * 100, 0)} cm, frei über ${de(l, 2)} m, voller Raum mit 200 kg je m²`,
        `Moment ${de(T.M, 2)} kNm: ${de(T.M / quer(b, h).W / 1000, 1)} von ${de(fmd(h, KMOD.Q) / 1000, 1)} N/mm², Durchbiegung ${de(Tk.wmax * 1000, 0)} mm`,
      ],
    });
    // the bearers from footing to footing
    if (B.o.fund === 'beton') return;
    const u = U[Math.floor(U.length / 2)].a,
      sf = [
        ...new Set(
          B.parts.filter(p => p.bt === 'Fundament').map(p => +(p.t === 'pipe' ? p.c[j] : mitte(p.a, j)).toFixed(3))
        ),
      ].sort((x, y) => x - y);
    if (sf.length < 2) return;
    const bu = u[2 * i + 1] - u[2 * i],
      hu = u[5] - u[4],
      Rm = max(...T.R) / (e * (GG * g + GQ * q)), // metres of floor on the middle bearer
      unter = { a: u[2 * j], b: u[2 * j + 1], S: sf, EI: H.E * quer(bu, hu).I },
      Tu = traeger({ ...unter, q: Rm * (GG * g + GQ * q) }),
      Tuk = traeger({ ...unter, q: Rm * (g + q) }),
      lu = feld(sf);
    melde(teile, {
      id: 'lager',
      name: 'Lagerhölzer unter dem Boden',
      q: [bu * 100, hu * 100],
      n: U.length,
      l: lu,
      eta: max(nBieg(Tu.M, bu, hu, KMOD.Q), nSchub(Tu.V, bu, hu, KMOD.Q)),
      w: Tuk.wmax,
      wzul: lu / 300,
      stufe: nBieg(Tu.M, bu, hu, KMOD.Q) > 0.9 ? 1 : 0, // a house full of people is rare: „just about“ at most
      menschen: true,
      wo: [0, 0, u[5]],
      rechnung: [
        `${cm([bu, hu])}, frei über ${de(lu, 2)} m von Fundament zu Fundament`,
        `Moment ${de(Tu.M, 2)} kNm: ${de(Tu.M / quer(bu, hu).W / 1000, 1)} von ${de(fmd(hu, KMOD.Q) / 1000, 1)} N/mm², Durchbiegung ${de(Tuk.wmax * 1000, 0)} mm`,
      ],
    });
  }
  // the same building (the object GBBAU.build handed out) is worked out once
  const MERK = new WeakMap();
  function von(B) {
    if (!B) return null;
    if (!MERK.has(B)) MERK.set(B, pruefe(B));
    return MERK.get(B);
  }
  return {
    ORT,
    SK,
    sk,
    mu1,
    muSprung,
    WICHTE,
    boe,
    SOG,
    tab,
    H,
    GG,
    GQ,
    KMOD,
    ANKER,
    FUND,
    quer,
    kh,
    fmd,
    nBieg,
    nSchub,
    nDruck,
    nStuetze,
    knick,
    traeger,
    gewicht,
    pruefe,
    von,
    de,
    pro,
    cm,
  };
})();
if (typeof window !== 'undefined') window.GBLAST = GBLAST;
