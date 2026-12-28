// ===================== planer: how a way climbs (FORMENWEG, pure) =====================
// A way on a slope, reckoned along its line: where it is gentle it follows the land, where it is steep it gets steps. Their measure is that of one's stride: twice the height of a
// step and its tread make 64 cm (2 h + a = 63 to 65, docs/planer/formen.md), or 127 where one goes a step more in between. From a level place it goes down (or up) at the slope of a
// stair until it meets the land, so its first step lies flush with the place and nothing of the place is lost. It climbs in flights: in one of them every step is like the other.
//   FORMENWEG.lege(H, fest, ds)   H: the ground every ds metres along the line, fest[j]: there the ground is level already and stays so
//     → { laeufe: [{ a, b, n, z, u, f }], stufen, treppen: [[s0, s1] …], boden(s), linie(s), lang, eng, steil }
//       laeufe: the flights: from a (its upper end, metres along the way, height z) to b (its lower end, height u) n steps, the treads falling f a metre
//       treppen: where every tread is all stone; boden(s): the ground under way and stones; linie(s): the line through the feet of all risers; eng: too steep somewhere for an easy stair; steil: the steepest metre of the land
//   FORMENWEG.stufen(flight) → [{ s, dir, oben, unten, tief, lang }]   its steps, downwards
//       s: where its riser is, dir: 1 when the way falls onwards; oben: its top, unten: the ground before it, tief: how deep the stone is, lang: the tread that ends at it
//   FORMENWEG.ort(L) → s → { x, y, u }   the place on a line [[x, y] …] after s metres, and which way it runs there
export const FORMENWEG = (() => {
  const { min, max, abs, round, ceil, floor, sign } = Math,
    klemm = (v, a, b) => max(a, min(b, v));
  const M = {
    SCHRITT: 0.64, // 2 h + a
    GANG: 0.63, // one step more on the tread
    AB: 0.12, // steeper than this: steps (gravel is washed away there, and on ice one slides)
    STEIL: 0.5, // the slope of a stair beside a level place: 16 cm high, 32 cm deep
    HOCH: 0.17, // no riser is higher where there is room, hardly one higher than 19
    GUT: 0.155, // so high is easy
    FALL: 0.12, // a long tread falls no more than this: less than a way without steps may
    KLEIN: 0.1, // a smaller difference is no step
    TIEF: 0.35, // the depth of a stone at the head of a long tread
    KURZ: 0.55, // a shorter tread is all stone
    TEUER: 0.12, // … which takes twice as many stones: only where long treads would need high risers
    ENG: 0.25, // a tread shorter than this is hard to climb
    BOGEN: 0.08, // so far the land may lie off the straight line of a flight
    LAUF: 1, // no shorter flight only because the land bends
    UNTER: 0.06, // so far the ground lies below the treads that are stone
    DS: 0.02,
  };
  // the land without its bumps, but untouched where it is level already and at both ends of the way
  function glatt(H, fest, ds) {
    const n = H.length,
      K = round(0.5 / ds),
      W = Float64Array.from(H);
    for (let a = 0; a < n;) {
      if (fest[a]) {
        a++;
        continue;
      }
      let b = a;
      while (b + 1 < n && !fest[b + 1]) b++;
      for (let j = a; j <= b; j++) {
        const k = min(K, j - a, b - j);
        let s = 0;
        for (let i = j - k; i <= j + k; i++) s += H[i];
        W[j] = s / (2 * k + 1);
      }
      a = b + 1;
    }
    return W;
  }
  // from every level place no steeper than a stair; between two that lie too near each other straight from one to the other → the line, and where it left the land
  function linie(H, fest, ds) {
    const n = H.length,
      W = glatt(H, fest, ds),
      art = new Uint8Array(n); // 1: beside a level place, off the land
    let eng = false;
    for (let a = 0; a < n;) {
      if (fest[a]) {
        a++;
        continue;
      }
      let b = a;
      while (b + 1 < n && !fest[b + 1]) b++;
      const vor = a > 0 ? H[a - 1] : null,
        nach = b < n - 1 ? H[b + 1] : null,
        l = (b - a + 2) * ds;
      if (vor !== null && nach !== null && abs(vor - nach) > M.STEIL * l) {
        for (let j = a; j <= b; j++) {
          W[j] = vor + ((nach - vor) * (j - a + 1) * ds) / l;
          art[j] = 1;
        }
        eng = eng || abs(vor - nach) > 0.62 * l;
      } else
        for (let j = a; j <= b; j++) {
          let lo = -1e9,
            hi = 1e9;
          for (const [z, d] of [
            [vor, j - a + 1],
            [nach, b - j + 1],
          ])
            // prettier-ignore
            if (z !== null) {
              lo = max(lo, z - M.STEIL * d * ds);
              hi = min(hi, z + M.STEIL * d * ds);
            }
          const w = klemm(W[j], lo, hi);
          if (abs(w - W[j]) > 1e-6) {
            W[j] = w;
            art[j] = 1;
          }
        }
      a = b + 1;
    }
    return { W, art, eng };
  }
  // the way in pieces as straight as a flight: [{ a, b, v }] samples, falling (1) or climbing (−1) all along
  function stuecke(W, art, fest, ds) {
    const T = [],
      v = j => (t => (abs(t) < 0.75 * M.AB || (fest[j] && fest[j + 1]) ? 0 : sign(t)))((W[j] - W[j + 1]) / ds), // prettier-ignore
      neben = j => (art[j] || art[j + 1] ? 1 : 0),
      eng = max(1, round(M.LAUF / ds));
    // cut where the land lies farthest off the straight line, until it is near enough
    const teile = (a, b, r) => {
      let k = 0,
        w = M.BOGEN;
      for (let j = a + eng; j <= b - eng; j++) {
        const d = abs(W[j] - W[a] - ((W[b] - W[a]) * (j - a)) / (b - a));
        if (d > w) [k, w] = [j, d];
      }
      if (!k) return void T.push({ a, b, v: r });
      teile(a, k, r);
      teile(k, b, r);
    };
    for (let j = 0; j < W.length - 1;) {
      const [r, q] = [v(j), neben(j)];
      let b = j + 1;
      while (b < W.length - 1 && v(b) === r && neben(b) === q) b++;
      if (r) teile(j, b, r);
      j = b;
    }
    return T;
  }
  // L metres of way that fall H: so many steps, and how much a tread falls. Each as a stride asks for, no riser too high or too low; null where it is none
  function masse(L, H) {
    let gut = null;
    for (let n = max(1, floor(L / 1.3)); n <= ceil(L / 0.2); n++) {
      const l = L / n,
        stein = l < M.KURZ,
        f = stein ? 0 : klemm((H / n - M.GUT) / (l - M.TIEF), 0, M.FALL),
        h = H / n - f * (l - M.TIEF),
        not =
          abs(2 * h + l - M.SCHRITT - (stein ? 0 : M.GANG)) +
          (stein ? M.TEUER : 0) +
          6 * max(0, h - M.HOCH) +
          20 * max(0, h - 0.19) +
          4 * max(0, 0.12 - h) +
          2 * max(0, M.ENG - l);
      if (!gut || not < gut.not) gut = { n, f, h, l, not };
    }
    return gut && gut.h >= M.KLEIN ? gut : null;
  }
  // a line [[x, y] …] by its length: s → { x, y, u: the way it runs there }
  function ort(L) {
    const S = [0];
    for (let i = 1; i < L.length; i++) S.push(S[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
    return s => {
      let i = 1;
      while (i < L.length - 1 && (S[i] < s || S[i] === S[i - 1])) i++;
      const [p, q] = [L[i - 1], L[i]],
        l = S[i] - S[i - 1] || 1,
        t = (s - S[i - 1]) / l;
      return { x: p[0] + (q[0] - p[0]) * t, y: p[1] + (q[1] - p[1]) * t, u: [(q[0] - p[0]) / l, (q[1] - p[1]) / l] };
    };
  }
  function stufen({ a, b, n, z, u, f }) {
    const dir = b > a ? 1 : -1,
      lang = abs(b - a) / n,
      tief = lang < M.KURZ ? lang : M.TIEF,
      h = (z - u) / n;
    return Array.from({ length: n }, (_, i) => ({
      s: a + dir * (i + 1) * lang,
      dir,
      oben: z - i * h - f * (lang - tief),
      unten: z - (i + 1) * h,
      tief,
      lang,
    }));
  }
  function lege(H, fest, ds) {
    const n = H.length,
      lang = (n - 1) * ds,
      { W, art, eng: zu } = linie(H, fest, ds),
      an = s => {
        const v = klemm(s / ds, 0, n - 1),
          i = min(n - 2, floor(v));
        return W[i] + (W[i + 1] - W[i]) * (v - i);
      },
      laeufe = [];
    let eng = zu,
      steil = 0;
    for (let j = 0, k = round(1 / ds); j + k < n; j++) steil = max(steil, abs(H[j + k] - H[j]) / (k * ds));
    for (const q of stuecke(W, art, fest, ds)) {
      const L = (q.b - q.a) * ds,
        hoch = abs(W[q.a] - W[q.b]),
        m = hoch / L >= M.AB && hoch >= M.KLEIN ? masse(L, hoch) : null;
      if (!m) continue;
      if (m.l < M.ENG) eng = true;
      const [o, u] = q.v > 0 ? [q.a, q.b] : [q.b, q.a];
      laeufe.push({ a: o * ds, b: u * ds, n: m.n, z: W[o], u: W[u], f: m.f });
      for (let j = q.a + 1; j < q.b; j++) W[j] = W[q.a] + ((W[q.b] - W[q.a]) * (j - q.a)) / (q.b - q.a);
    }
    const Z = Float64Array.from({ length: ceil(lang / M.DS) + 2 }, (_, i) => an(i * M.DS));
    // the ground: under stone treads the line through the feet, a hand lower; a long tread itself, and under its stone down to the next one
    for (const l of laeufe) {
      const S = stufen(l),
        t = S[0].lang,
        h = (l.z - l.u) / l.n;
      for (let k = floor(min(l.a, l.b) / M.DS); k <= ceil(max(l.a, l.b) / M.DS); k++) {
        const p = (k * M.DS - l.a) * S[0].dir;
        if (p < -1e-9 || p > l.n * t + 1e-9 || k >= Z.length) continue;
        const i = klemm(floor(p / t + 1e-9), 0, l.n - 1),
          g = p - i * t,
          b0 = l.z - i * h,
          { oben, unten, tief } = S[i];
        Z[k] =
          t < M.KURZ
            ? b0 - (h * g) / t - M.UNTER * min(1, p / 0.02, (l.n * t - p) / 0.02)
            : g < t - tief
              ? b0 - l.f * g
              : oben + ((unten - oben) * (g - (t - tief))) / tief;
      }
    }
    return {
      laeufe,
      stufen: laeufe.flatMap(stufen).sort((a, b) => a.s - b.s),
      treppen: laeufe.filter(l => abs(l.b - l.a) / l.n < M.KURZ).map(l => [min(l.a, l.b), max(l.a, l.b)]),
      eng,
      steil,
      lang,
      linie: an,
      boden(s) {
        const v = klemm(s / M.DS, 0, Z.length - 1.001),
          i = floor(v);
        return Z[i] + (Z[i + 1] - Z[i]) * (v - i);
      },
    };
  }
  return { lege, stufen, ort, MASS: M };
})();
