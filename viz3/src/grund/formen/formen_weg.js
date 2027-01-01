// ===================== planer: how a way climbs (FORMENWEG, pure) =====================
// A way on a slope, reckoned along its line: where it is gentle it follows the land, where it is steep it gets steps. Their measure is that of one's stride: twice the height of a
// step and its tread make 64 cm (2 h + a = 63 to 65, docs/planer/formen.md), or 127 where one goes a step more in between. From a level place it goes down (or up) at the slope of a
// stair until it meets the land, so its first step lies flush with the place and nothing of the place is lost. It climbs in flights: in one of them every step is like the other.
//   FORMENWEG.lege(H, fest, ds)   H: the ground every ds metres along the line, fest[j]: there the ground is level already and stays so
//     → { laeufe: [{ a, b, n, z, u, f }], stufen, treppen: [[s0, s1] …], boden(s), spruenge: [s …], linie(s), lang, eng, steil }
//       laeufe: the flights: from a (its upper end, metres along the way, height z) to b (its lower end, height u) n steps, the treads falling f a metre
//       treppen: where every tread is all stone; boden(s): the ground under way and stones, spruenge: where it jumps, always under a stone; hang(s): the ground beside the stones, without a jump; linie(s): the line through the feet of all risers; eng: too steep somewhere for an easy stair; steil: the steepest metre of the land
//   FORMENWEG.stufen(flight) → [{ s, dir, oben, unten, tief, lang }]   its steps, downwards
//       s: where its riser is, dir: 1 when the way falls onwards; oben: its top, unten: the ground before it, tief: how deep the stone is, lang: the tread that ends at it
//   FORMENWEG.davor(H, platz, wand) → { n, h, l } | null   a stair that stands free on the lower of two places, H below the other, in so much room: n stones, each h high and l deep.
//       wand: the wall of the upper place is its topmost step, so the first stone lies a step below it; otherwise it lies flush with the place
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
    GLEICH: 0.015, // so much two risers may differ where one stair goes on in the next
    BOGEN: 0.08, // so far the land may lie off the straight line of a flight
    LAUF: 1, // no shorter flight only because the land bends
    UNTER: 0.06, // so far the ground lies below the treads that are stone
    WEIT: 0.12, // a metre more of dug or filled ground counts as much as one stride lost by that
  };
  // a landing in full, or so many metres shorter before and behind
  const KNAPPER = [[0, 0], [0.15, 0], [0, 0.15], [0.3, 0], [0, 0.3], [0.15, 0.15], [0.3, 0.3]]; // prettier-ignore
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
  // how steeply a way leaves a level place z high until it meets the land (an(j) high after j steps, n of them): so that its steps are good to walk. A stair of the usual measure
  // where the land lies much lower or higher; for a small difference a little further, with one or two steps as high as all others → { k: so steep, j: until here }
  function neige(an, z, n, ds) {
    let gut = null;
    for (let k = M.STEIL; k >= M.AB; k *= 0.93) {
      let j = 1;
      while (j <= n && abs(an(j) - z) > k * j * ds) j++;
      if (j > n) continue;
      const H = abs(an(j) - z),
        m = H / (j * ds) >= M.AB && H >= M.KLEIN ? masse(j * ds, H) : null,
        not = (m ? m.not : 2 * max(0, H / (j * ds) - M.AB)) + M.WEIT * j * ds;
      if (!gut || not < gut.not - 1e-9) gut = { k, j, not };
    }
    return gut || { k: M.STEIL, j: n };
  }
  // from every level place no steeper than a stair; between two that lie too near each other straight from one to the other → the line, and where it left the land
  function linie(H, fest, ds) {
    const n = H.length,
      W = glatt(H, fest, ds),
      art = new Uint8Array(n); // 1: beside a level place, off the land
    let eng = false,
      fehlt = 0; // so many metres of way its steps lack between two level places, for treads one stands on with the whole foot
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
      if (vor !== null && nach !== null && abs(vor - nach) > M.KLEIN)
        fehlt += max(0, M.ENG * ceil(abs(vor - nach) / M.HOCH - 0.06) - l);
      if (vor !== null && nach !== null && abs(vor - nach) > M.STEIL * l) {
        for (let j = a; j <= b; j++) {
          W[j] = vor + ((nach - vor) * (j - a + 1) * ds) / l;
          art[j] = 1;
        }
        eng = eng || abs(vor - nach) > 0.62 * l;
      } else {
        const v = vor === null ? null : neige(j => W[a + j - 1], vor, b - a + 1, ds),
          w = nach === null ? null : neige(j => W[b + 1 - j], nach, b - a + 1, ds);
        for (let j = a; j <= b; j++) {
          let lo = -1e9,
            hi = 1e9;
          for (const [z, d, q] of [
            [vor, j - a + 1, v],
            [nach, b - j + 1, w],
          ])
            if (q) {
              const weit = q.k * min(d, q.j) * ds + M.STEIL * max(0, d - q.j) * ds;
              lo = max(lo, z - weit);
              hi = min(hi, z + weit);
            }
          const h = klemm(W[j], lo, hi);
          if (abs(h - W[j]) > 1e-6) {
            W[j] = h;
            art[j] = 1;
          }
        }
      }
      a = b + 1;
    }
    return { W, art, eng, fehlt };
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
  // flights that follow upon each other: one that is too short for good steps takes from its neighbour what it needs, or all of it; and where stone follows upon stone their risers are
  // of one height, or somebody stumbles over the first that is not
  function geteilt(T, W, ds) {
    const krumm = (a, b) => {
        let d = 0;
        for (let j = a + 1; j < b; j++) d = max(d, abs(W[j] - W[a] - ((W[b] - W[a]) * (j - a)) / (b - a)));
        return d;
      },
      an = (a, b) => masse((b - a) * ds, abs(W[a] - W[b])),
      not = (a, b) => {
        if (b <= a) return 0;
        const H = abs(W[a] - W[b]),
          m = an(a, b);
        return krumm(a, b) > 1.5 * M.BOGEN ? 9 : H / ((b - a) * ds) < M.AB ? 0 : m && H >= M.KLEIN ? m.not : 1;
      },
      stein = (a, b) => (m => (m && m.l < M.KURZ && abs(W[a] - W[b]) / ((b - a) * ds) >= M.AB ? m.h : null))(b > a ? an(a, b) : null), // prettier-ignore
      ungleich = (a, c, b) =>
        ((p, q) => (p === null || q === null ? 0 : 5 * max(0, abs(p - q) - M.GLEICH)))(stein(a, c), stein(c, b));
    for (let i = 0, k = 0; i < T.length - 1 && k < 40; k++) {
      const [p, q] = [T[i], T[i + 1]],
        kurz = [p, q].some(t => (m => !m || m.l < M.ENG + 0.03)(an(t.a, t.b))),
        zwei = c => not(p.a, c) + not(c, q.b) + ungleich(p.a, c, q.b);
      i++;
      if (p.v !== q.v || p.b !== q.a || !(kurz || ungleich(p.a, p.b, q.b))) continue;
      let gut = { c: p.b, not: zwei(p.b) - 0.01 };
      for (let c = p.a; c <= q.b; c++) {
        const n = zwei(c);
        if (n < gut.not) gut = { c, not: n };
      }
      if (gut.c === p.b) continue;
      T.splice(i - 1, 2, ...[{ a: p.a, b: gut.c, v: p.v }, { a: gut.c, b: q.b, v: p.v }].filter(t => t.b > t.a)); // prettier-ignore
      i = max(0, i - 2);
    }
    return T;
  }
  // L metres of way that fall H: so many steps, and how much a tread falls. Each as a stride asks for, no riser too high or too low; null where no step is high enough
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
      if (h >= M.KLEIN && (!gut || not < gut.not)) gut = { n, f, h, l, not };
    }
    return gut;
  }
  function davor(H, platz, wand) {
    let gut = null;
    for (let m = max(1, ceil(H / 0.19 - 1e-9)); m <= max(1, floor(H / 0.09)); m++) {
      const h = H / m,
        n = wand ? m - 1 : m,
        l = min(klemm(M.SCHRITT - 2 * h, 0.29, 0.42), n ? platz / n : 1),
        not = abs(h - M.GUT) + 2 * max(0, h - M.HOCH) + abs(2 * h + l - M.SCHRITT) / 2;
      if (l >= 0.28 && (!gut || not < gut.not)) gut = { n, h, l, not };
    }
    return gut;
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
  // ruhe: [[from, to] …] metres along the way where no step may lie: round a corner one walks on a level landing. It lies as high as the way runs there anyway; where that leaves
  // too little room for the steps beside it there is none
  function lege(H0, fest0, ds, ruhe = []) {
    let [H, fest] = [H0, fest0],
      L0 = linie(H, fest, ds);
    for (const [a0, b0] of ruhe)
      // (it takes nothing of the way the steps beside it need: in full, or else so much shorter at the end where they stand)
      for (const [v, h] of KNAPPER) {
        const [a, b] = [a0 + v, b0 - h],
          [i, j] = [max(0, ceil(a / ds)), min(H.length - 1, floor(b / ds))];
        if (v + h > 0.45 * (b0 - a0)) continue;
        if (j <= i || fest.slice(i, j + 1).some(Boolean) || abs(L0.W[j] - L0.W[i]) < 0.03) continue;
        // (it ends on open land: there it has to come down to it)
        if ((i * ds < 0.6 && !fest[0]) || ((H.length - 1 - j) * ds < 0.6 && !fest[H.length - 1])) continue;
        const z = L0.W[round((i + j) / 2)];
        // (right beside a level place that lies higher or lower there is no way left for the steps between them)
        if ([i - 1, j + 1].some(k => fest[k] && abs(H[k] - z) > 0.03)) continue;
        const H1 = H.map((h, k) => (k >= i && k <= j ? z : h)),
          fest1 = fest.map((f, k) => f || (k >= i && k <= j)),
          L1 = linie(H1, fest1, ds);
        if ((L1.eng && !L0.eng) || L1.fehlt > L0.fehlt + 1e-6) continue;
        [H, fest, L0] = [H1, fest1, L1];
        break;
      }
    const n = H.length,
      lang = (n - 1) * ds,
      { W, art, eng: zu } = L0,
      an = s => {
        const v = klemm(s / ds, 0, n - 1),
          i = min(n - 2, floor(v));
        return W[i] + (W[i + 1] - W[i]) * (v - i);
      },
      laeufe = [];
    let eng = false,
      steil = 0;
    for (let j = 0, k = round(1 / ds); j + k < n; j++) steil = max(steil, abs(H[j + k] - H[j]) / (k * ds));
    for (const q of geteilt(stuecke(W, art, fest, ds), W, ds)) {
      const L = (q.b - q.a) * ds,
        hoch = abs(W[q.a] - W[q.b]),
        m = hoch / L >= M.AB && hoch >= M.KLEIN ? masse(L, hoch) : null;
      if (!m) continue;
      const [o, u] = q.v > 0 ? [q.a, q.b] : [q.b, q.a];
      laeufe.push({ a: o * ds, b: u * ds, n: m.n, z: W[o], u: W[u], f: m.f });
      for (let j = q.a + 1; j < q.b; j++) W[j] = W[q.a] + ((W[q.b] - W[q.a]) * (j - q.a)) / (q.b - q.a);
    }
    // hard to climb: two risers with less than a tread between them (before a single one there is level ground enough)
    const T = laeufe.flatMap(stufen).sort((a, b) => a.s - b.s);
    T.forEach((q, i) => {
      const v = T[i - 1];
      if ((v && v.dir === q.dir && q.s - v.s < M.ENG - 1e-6) || q.oben - q.unten > 0.2 + 1e-6) eng = true;
    });
    if (zu && !T.length) eng = true;
    // the ground: under stone treads the line through the feet, a hand lower; a long tread itself, and under the stone at its end the height of the next one
    const boden = s => {
      for (const l of laeufe) {
        const p = l.b > l.a ? s - l.a : l.a - s,
          L = abs(l.b - l.a);
        if (p < 0 || p > L) continue;
        const t = L / l.n,
          h = (l.z - l.u) / l.n,
          i = min(l.n - 1, floor(p / t)),
          g = p - i * t;
        if (t < M.KURZ) return l.z - i * h - (h * g) / t - M.UNTER;
        return g < t - M.TIEF ? l.z - i * h - l.f * g : l.z - (i + 1) * h;
      }
      return an(s);
    };
    // … and beside the stones, where one sees it: no jump, it runs up along the side of each of them
    const hang = s => {
      for (const l of laeufe) {
        const p = l.b > l.a ? s - l.a : l.a - s,
          L = abs(l.b - l.a),
          t = L / l.n,
          h = (l.z - l.u) / l.n;
        if (p < 0 || p > L) continue;
        const i = min(l.n - 1, floor(p / t)),
          g = p - i * t - (t - M.TIEF);
        if (t < M.KURZ || g <= 0) break;
        const oben = l.z - i * h - l.f * (t - M.TIEF);
        return oben + ((l.z - (i + 1) * h - oben) * g) / M.TIEF;
      }
      return treppe(s) ? an(s) : boden(s);
    };
    const treppe = s => laeufe.some(l => abs(l.b - l.a) / l.n < M.KURZ && s >= min(l.a, l.b) && s <= max(l.a, l.b));
    // where it jumps: at both ends of a stair, behind the stone of every long tread
    const spruenge = laeufe
      .flatMap(l => {
        const S = stufen(l);
        return S[0].lang < M.KURZ ? [l.a, l.b] : S.map(q => q.s - q.dir * q.tief);
      })
      .sort((a, b) => a - b);
    return {
      laeufe,
      stufen: T,
      treppen: laeufe.filter(l => abs(l.b - l.a) / l.n < M.KURZ).map(l => [min(l.a, l.b), max(l.a, l.b)]),
      eng,
      steil,
      lang,
      linie: an,
      boden,
      hang,
      spruenge,
    };
  }
  return { lege, stufen, davor, ort, MASS: M };
})();
