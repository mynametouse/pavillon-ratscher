// ===================== natur-aufbau 2: how far everything is carried in the workshop, and how to stand it so that it is not far (FLAUF, pure) =====================
// Falko, 24.12.2026, 16:22: „… Aufbau der Werkstatt, der optimiert werden könnte“. The machines as they stand (WPLATZ.liste()) and the steps of the chosen way (FABLAUF.rechne) give the
// way of the wood: from the store to the glue table, the block to the saw, twenty boards from machine to bench to machine. What one can hold decides how often one walks; a trolley takes
// all of them in one go. The band saw stays where it stands, the router too (Falko, 24.12., 9:29).
//   FLAUF.stationen(L, R)       { id: E } – which machine and which bench does what: lager, leim, saege, trommel, kreis, fraese, bank, schliff, oel, ende (benches: the shortest way, sanding
//                               and oil apart; what they really use is not known)
//   FLAUF.wege(L, R, o)         { teile: [{ von, nach, was, m, gaenge, punkte }], m, min, wagen: { m, min }, stationen, folge, stoesst }     o: { G: the building, waende }
//                               m metres a block, min minutes a block, wagen: the same with a trolley; stoesst: places where one bumps into something (WPREIN.eng)
//   FLAUF.besser(L, G, R, o)    a generator (a piece at a time, as WPREIN.ordne) → { neu: { key: { x, y, az } }, vor, nach: two of FLAUF.wege }     o: { draussen }
//   FLAUF.gehe(a, b, H)         the way on foot from a to b round what stands there → [[x, y] …]     H = FLAUF.hindernisse(L, waende)
// Assumed: 54 metres a minute with something in one's hands, 12 kg at a time.
import { WPREIN } from '../werk/platz_rein.js';
export const FLAUF = (() => {
  const { hypot, max, min, ceil, floor, round, abs } = Math,
    TEMPO = 54,
    HAND = 12,
    STAUB = 2.5, // so far from the sanding one oils (assumed)
    DICHTE = 690;
  const TYP = {
    lager: ['ws-kragarm', 'ws-plattenwagen', 'ws-lager'],
    saege: ['ws-blockbandsaege'],
    trommel: ['ws-breitband', 'ws-trommelschleifer'],
    kreis: ['ws-formatsaege', 'ws-tischkreissaege'],
    fraese: ['fert-fraese'],
    fraesplatz: ['fert-fraesplatz'],
    rauch: ['fert-raeucherkiste'],
  };
  // benches: these are made for one thing …
  const EIGEN = { leim: ['ws-presse', 'ws-leimtisch'], oel: ['fert-wagen', 'ws-trockenregal'], ende: ['ws-packtisch'] },
    // … these for everything
    BANK = new Set(['ws-werkbank', 'ws-hobelbank', 'ws-leimtisch', 'ws-packtisch']);
  const NAME = {
    lager: 'Holzlager',
    leim: 'Leimen',
    saege: 'Blockbandsäge',
    trommel: 'Trommelschleifer',
    kreis: 'Tischkreissäge',
    fraese: 'Fräse',
    fraesplatz: 'Fräsplatz',
    bank: 'Fräsen von Hand',
    schliff: 'Schleifen',
    rauch: 'Räuchern',
    oel: 'Ölen',
    ende: 'Packen',
  };
  // where a step is done
  function wo(id, z, cnc) {
    const k = z && z.weg;
    if (id === 'leimen' || id === 'hobel') return 'leim';
    if (id === 'saegen') return 'saege';
    if (z && z.W.cnc) return 'fraese';
    if (k === 'bruecke' || (k === 'platz' && /^(rille|kante|schweizer)$/.test(id))) return 'fraesplatz'; // (V50)
    if (/^planen/.test(id)) return k === 'lohn' ? null : 'trommel';
    if (id === 'format') return k === 'hobel' || k === 'fein' ? null : k === 'schiene' ? 'bank' : 'kreis';
    if (id === 'schweizer') return k === 'hobel' ? 'bank' : 'kreis';
    if (id === 'kante' && k === 'vnut') return null; // (V47: with the block, before the saw)
    if (id === 'kante' || id === 'rille') return 'bank';
    if (id === 'schleifen' || id === 'fein') return /^(trommel|breitband)$/.test(k) || (k === 'fein' && id === 'schleifen') ? 'trommel' : 'schliff'; // prettier-ignore
    if (id === 'waessern') return 'schliff';
    if (id === 'raeuchern') return 'rauch';
    if (id === 'oelen') return 'oel';
    return id === 'gravur' || id === 'kontrolle' || id === 'verpacken' ? 'ende' : cnc ? null : null;
  }
  const FOLGE = ['leimen', 'saegen', 'planen-o', 'planen-u', 'format', 'kante', 'rille', 'schweizer', 'schleifen', 'waessern', 'fein', 'raeuchern', 'oelen', 'gravur', 'kontrolle', 'verpacken']; // prettier-ignore
  // the way through the workshop as a list of stations, one after the other
  function folge(R) {
    const F = ['lager'],
      // (V50: what is planed under the bridge has been trimmed before)
      L = R.S['planen-o'] && R.S['planen-o'].weg === 'bruecke' ? [...FOLGE.slice(0, 2), 'format', ...FOLGE.slice(2).filter(q => q !== 'format')] : FOLGE; // prettier-ignore
    for (const id of L) {
      const z = R.S[id];
      if (!z || !z.da) continue;
      const w = wo(id, z, R.cnc);
      if (w && F[F.length - 1] !== w) F.push(w);
    }
    return F;
  }
  // what is carried, how much one holds: panels to the glue, the block to the saw, then boards
  function last(R) {
    const P = R.block,
      B = R.B,
      brett = ((B.l * B.b * (B.h + (P.mehr || 3))) / 1e9) * DICHTE,
      platte = P.kilo / P.platten;
    return (von, nach) => {
      if (von === 'lager') return { was: 'platten', n: P.platten, je: max(1, min(4, floor(HAND / platte))) };
      if (von === 'leim') return { was: 'block', n: 1, je: 1 };
      return { was: 'bretter', n: P.n, je: max(1, min(6, floor(HAND / brett))), nach };
    };
  }
  const ort = E => E.op || [E.x, E.y];
  const weit = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);
  function stationen(L, R) {
    const da = L.filter(E => !E.weg),
      S = {},
      F = folge(R),
      nimm = T => T.map(t => da.find(E => E.typ === t)).find(Boolean);
    for (const k of Object.keys(TYP)) if (F.includes(k)) S[k] = nimm(TYP[k]) || null;
    for (const k of Object.keys(EIGEN)) if (F.includes(k)) S[k] = nimm(EIGEN[k]) || null;
    const frei = ['leim', 'bank', 'schliff', 'oel', 'ende'].filter(k => F.includes(k) && !S[k]),
      B = da.filter(E => BANK.has(E.typ) && !Object.values(S).includes(E)).slice(0, 7);
    if (!B.length) return S;
    // every bench for everything, the shortest way of all: sanding dust and oil keep apart, a block needs a table of 90 × 60, two jobs on one bench are in each other's way
    const g = last(R),
      kosten = W => {
        const P = k => S[k] || W[k];
        let c = 0;
        for (let i = 1; i < F.length; i++) {
          const a = P(F[i - 1]),
            b = P(F[i]);
          if (!a || !b) continue;
          const q = g(F[i - 1], F[i]);
          c += weit(ort(a), ort(b)) * (2 * ceil(q.n / q.je) - 1);
        }
        const oel = P('oel'),
          staub = [P('schliff'), P('trommel')].filter(Boolean);
        if (oel) for (const e of staub) c += max(0, STAUB - weit(ort(oel), ort(e))) * 60 + (oel === e ? 200 : 0);
        if (W.leim && (W.leim.w < 0.9 || W.leim.d < 0.55)) c += 80;
        const zahl = new Map();
        for (const k of frei) zahl.set(W[k], (zahl.get(W[k]) || 0) + 1);
        for (const n of zahl.values()) c += (n - 1) * 12;
        return c;
      };
    let best = null;
    const W = {},
      geh = i => {
        if (i === frei.length) {
          const c = kosten(W);
          if (!best || c < best.c) best = { c, W: Object.assign({}, W) };
          return;
        }
        for (const E of B) {
          W[frei[i]] = E;
          geh(i + 1);
        }
      };
    geh(0);
    return Object.assign(S, best.W);
  }
  // ---------------------------------------------------------------- on foot ----------------------------------------------------------------
  const RAND = 0.2, // half one's own breadth, a little more
    Z = 0.12;
  const hindernisse = (L, waende = []) => [...L.filter(E => !E.weg), ...waende].map(E => ({ P: E, w: E.w / 2, d: E.d / 2, r: hypot(E.w, E.d) / 2 })); // prettier-ignore
  const steht = (H, x, y, r) =>
    H.some(h => {
      if (abs(h.P.x - x) > h.r + r || abs(h.P.y - y) > h.r + r) return false;
      const q = WPREIN.lokal(h.P, x, y);
      return abs(q[0]) < h.w + r && abs(q[1]) < h.d + r;
    });
  const klar = (H, a, b, r) => {
    const n = ceil(weit(a, b) / 0.08);
    for (let i = 1; i < n; i++) if (steht(H, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, r)) return false; // prettier-ignore
    return true;
  };
  function gehe(a, b, H, r = RAND) {
    if (weit(a, b) < 0.3 || klar(H, a, b, r)) return [a, b];
    const M = 1.6,
      x0 = min(a[0], b[0]) - M,
      y0 = min(a[1], b[1]) - M,
      nx = ceil((max(a[0], b[0]) + M - x0) / Z) + 1,
      ny = ceil((max(a[1], b[1]) + M - y0) / Z) + 1,
      N = nx * ny,
      zu = new Uint8Array(N),
      D = new Float32Array(N).fill(1e9),
      V = new Int32Array(N).fill(-1),
      idx = p => round((p[1] - y0) / Z) * nx + round((p[0] - x0) / Z),
      nah = i => {
        const x = x0 + (i % nx) * Z,
          y = y0 + floor(i / nx) * Z;
        return min(hypot(x - a[0], y - a[1]), hypot(x - b[0], y - b[1])) < 0.34;
      };
    for (let i = 0; i < N; i++) zu[i] = steht(H, x0 + (i % nx) * Z, y0 + floor(i / nx) * Z, r) && !nah(i) ? 1 : 0;
    // (buckets by distance: every step is one or √2 cells long)
    const s = idx(a),
      e = idx(b),
      Q = [[s]];
    D[s] = 0;
    for (let k = 0; k < Q.length; k++)
      for (const i of Q[k] || []) {
        if (D[i] < k / 2 - 0.51) continue;
        if (i === e) k = Q.length;
        const x = i % nx,
          y = floor(i / nx);
        for (let dx = -1; dx < 2; dx++)
          for (let dy = -1; dy < 2; dy++) {
            const u = x + dx,
              v = y + dy,
              j = v * nx + u;
            if ((!dx && !dy) || u < 0 || v < 0 || u >= nx || v >= ny || zu[j]) continue;
            const n = D[i] + (dx && dy ? 1.4142 : 1);
            if (n < D[j] - 1e-4) {
              D[j] = n;
              V[j] = i;
              (Q[round(n * 2)] = Q[round(n * 2)] || []).push(j);
            }
          }
      }
    if (V[e] < 0) return [a, b];
    const W = [b];
    for (let i = V[e]; i !== s && i >= 0; i = V[i]) W.push([x0 + (i % nx) * Z, y0 + floor(i / nx) * Z]);
    W.push(a);
    W.reverse();
    // pulled tight: only the corners stay
    const T = [W[0]];
    for (let i = 0; i < W.length - 1;) {
      let j = W.length - 1;
      while (j > i + 1 && !klar(H, W[i], W[j], r * 0.8)) j--;
      T.push(W[(i = j)]);
    }
    return T;
  }
  const lang = W => W.reduce((s, p, i) => (i ? s + weit(W[i - 1], p) : 0), 0);
  function wege(L, R, o = {}) {
    const S = stationen(L, R),
      F = folge(R),
      H = hindernisse(L, o.waende || (o.G ? WPREIN.waende(o.G) : [])),
      g = last(R),
      T = [],
      fehlt = [...new Set(F.filter(k => !S[k]))];
    let m = 0,
      wm = 0,
      von = null;
    const merk = new Map(); // the same way there and back is looked for once
    for (const k of F) {
      if (!S[k]) continue;
      if (von && S[von].key !== S[k].key) {
        const key = [S[von].key, S[k].key].sort().join(),
          a = ort(S[von]),
          b = ort(S[k]);
        let W = merk.get(key);
        if (!W) merk.set(key, (W = gehe(a, b, H)));
        const punkte = weit(W[0], a) < 0.01 ? W : W.slice().reverse(),
          d = lang(punkte),
          q = g(von, k),
          n = ceil(q.n / q.je);
        T.push({ von, nach: k, was: q.was, m: d, gaenge: n, punkte });
        m += d * (2 * n - 1);
        wm += d;
      }
      von = k;
    }
    // (and the empty trolley back to where it began)
    const erst = T[0],
      letzt = T[T.length - 1];
    if (erst) wm += weit(ort(S[letzt.nach]), ort(S[erst.von]));
    return {
      teile: T,
      m,
      min: m / TEMPO,
      wagen: { m: wm, min: wm / TEMPO },
      stationen: S,
      folge: F.filter(k => S[k]),
      fehlt,
      stoesst: WPREIN.eng(L, o.waende || (o.G ? WPREIN.waende(o.G) : [])),
    };
  }
  // ---------------------------------------------------------------- a better layout ----------------------------------------------------------------
  const FEST = new Set(['ws-blockbandsaege', 'fert-fraese']);
  function* besser(L, G, R, o = {}) {
    const vor = wege(L, R, { G }),
      L0 = L;
    // the exhaust first: the generator well away from where one stands
    const weg = generator(L, G, vor, o);
    if (weg) L = L.map(E => (E.key === weg.key ? versetzt(E, weg.P) : E));
    // several beginnings, the best of them: the roles of the benches are given anew after each
    let best = null;
    for (const [i, saat] of [11, 23, 37, 53, 71, 41, 59].entries()) {
      const von = i > 4 ? best.L : L,
        neu = yield* rueck(von, G, R, i > 4 ? best.nach : vor, saat, i > 4 ? 2.5 : 14),
        L2 = von.map(E => (neu[E.key] ? versetzt(E, neu[E.key]) : E)),
        nach = wege(L2, R, { G }),
        wert = nach.m + nach.stoesst.reduce((c, e) => c + (e.was === 'aus' || e.was === 'ein' ? 12 : 30), 0);
      if (o.sieh) o.sieh(saat, nach, wert);
      if (!best || wert < best.wert) best = { L: L2, nach, wert };
    }
    const neu = {};
    for (const [i, E] of best.L.entries()) {
      const a = L0[i];
      if (hypot(a.x - E.x, a.y - E.y) > 0.04 || abs(((E.az - a.az + 540) % 360) - 180) > 2) neu[E.key] = { x: E.x, y: E.y, az: E.az }; // prettier-ignore
    }
    return { neu, vor, nach: best.nach, generator: weg };
  }
  // Exhaust is poison, and the lean-to is open: five metres from every place of work and from the roof (a rule of thumb). Its nearest free place like that, or null when it stands well
  const ABGAS = 5;
  function generator(L, G, W, o) {
    const E = L.find(e => e.typ === 'ws-aggregat' && !e.weg);
    if (!E || !G) return null;
    const P0 = { x: G.x, y: G.y, az: G.az },
      orte = Object.values(W.stationen).filter(Boolean).map(ort),
      dach = (x, y) => {
        const q = WPREIN.lokal(P0, x, y);
        return hypot(max(0, abs(q[0]) - G.l / 2), max(0, abs(q[1]) - G.d / 2));
      },
      fern = (x, y) => min(dach(x, y), ...orte.map(p => weit(p, [x, y])));
    if (fern(E.x, E.y) > ABGAS - 0.4) return null;
    const H = hindernisse(L.filter(e => e !== E));
    let best = null;
    for (let r = 0.5; r < 14 && !best; r += 0.5)
      for (let w = 0; w < 360; w += 10) {
        const x = E.x + r * Math.sin((w * Math.PI) / 180),
          y = E.y + r * Math.cos((w * Math.PI) / 180);
        if (fern(x, y) < ABGAS || steht(H, x, y, 0.9) || (o.draussen && !o.draussen(x, y))) continue;
        const f = fern(x, y) - r * 0.2;
        if (!best || f > best.f) best = { f, x, y };
      }
    return best && { key: E.key, war: fern(E.x, E.y), P: { x: WPREIN.r2(best.x), y: WPREIN.r2(best.y), az: E.az } };
  }
  // Everything pushed about in the building's own frame, in quarter turns, first boldly, then in small steps (annealing, with dice that always fall the same way): what overlaps, where one
  // cannot stand, how far one walks – a change of one piece costs a microsecond. → { key: { x, y, az } } of all that may move
  function* rueck(L, G, R, vor, saat, heiss) {
    const F = folge(R),
      g = last(R),
      S0 = vor.stationen,
      P0 = { x: G.x, y: G.y, az: G.az },
      hu = G.l / 2,
      hv = G.d / 2,
      zu = w => !(G.offen || []).includes(w),
      legt = (r, u, v, q) => q === 0 ? [u + r[0], u + r[1], v + r[2], v + r[3]] : q === 1 ? [u - r[3], u - r[2], v + r[0], v + r[1]] : q === 2 ? [u - r[1], u - r[0], v - r[3], v - r[2]] : [u + r[2], u + r[3], v - r[1], v - r[0]], // prettier-ignore
      teil = (A, B) => max(0, min(A[1], B[1]) - max(A[0], B[0])) * max(0, min(A[3], B[3]) - max(A[2], B[2]));
    let z = saat * 7919;
    const w = () => {
      z = (z + 0x6d2b79f5) | 0;
      let t = Math.imul(z ^ (z >>> 15), 1 | z);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const T = L.filter(E => !E.weg).map(E => {
      const p = WPREIN.lokal(P0, E.x, E.y),
        h = E.huelle || 0,
        a = WPREIN.lokal(E, ...ort(E)),
        aus = abs(p[0]) > hu + 0.25 || abs(p[1]) > hv + 0.25;
      return {
        E,
        // (what takes whole blocks, makes fumes or is stored outside stays; so does a table that stands outside today)
        fest:
          FEST.has(E.typ) ||
          E.typ === 'ws-aggregat' ||
          E.rang === 'lager' ||
          E.name === 'Schubkarre' ||
          (aus && !(E.technik && E.technik.volt)),
        wand: BANK.has(E.typ) || !(E.technik && E.technik.volt),
        k: [-E.w / 2 - h, E.w / 2 + h, -E.d / 2 - h, E.d / 2 + h],
        fl: (E.freiR || []).map(f => ({ r: f.r, n: f.art === 'person' || f.art === 'tuer' ? 40 : 7, person: f.art === 'person' })), // prettier-ignore
        op: a,
        u: p[0],
        v: p[1],
        q: ((round((G.az - E.az) / 90) % 4) + 4) % 4,
        geh: [],
      };
    });
    const von = new Map(T.map(e => [e.E.key, e])),
      dazu = (a, b, n) => a && b && a.key !== b.key && (von.get(a.key).geh.push([von.get(b.key), n]), von.get(b.key).geh.push([von.get(a.key), n])); // prettier-ignore
    for (let i = 1; i < F.length; i++) {
      const q = g(F[i - 1], F[i]);
      dazu(S0[F[i - 1]], S0[F[i]], 2 * ceil(q.n / q.je) - 1);
    }
    const oel = S0.oel && von.get(S0.oel.key),
      staub = [S0.schliff, S0.trommel, S0.kreis].filter(Boolean).map(E => von.get(E.key)),
      frei = T.filter(e => !e.fest),
      stand = e => { const [a, b] = e.op; return e.q === 0 ? [e.u + a, e.v + b] : e.q === 1 ? [e.u - b, e.v + a] : e.q === 2 ? [e.u - a, e.v - b] : [e.u + b, e.v - a]; }, // prettier-ignore
      lege = (e, u, v, q) => {
        e.u = u;
        e.v = v;
        e.q = q;
        e.K = legt(e.k, u, v, q);
        e.F = e.fl.map(f => legt(f.r, u, v, q));
        e.P = stand(e);
      };
    for (const e of T) lege(e, e.u, e.v, e.q);
    const innen = [-hu, hu, -hv, hv],
      tore = G.tore || [];
    // what one piece costs where it is, with all that it does to the others
    const kosten = e => {
      const K = e.K;
      let c = ((K[1] - K[0]) * (K[3] - K[2]) - teil(K, innen)) * 90;
      for (const Q of tore) c += teil(K, Q) * 25;
      const M = [K[0] - 0.04, K[1] + 0.04, K[2] - 0.04, K[3] + 0.04];
      for (const b of T) {
        if (b === e) continue;
        c += teil(M, b.K) * 160;
        for (const [i, f] of e.fl.entries()) c += teil(e.F[i], b.K) * f.n;
        for (const [i, f] of b.fl.entries()) c += teil(b.F[i], K) * f.n;
      }
      for (const [i, f] of e.fl.entries()) {
        const A = e.F[i],
          n = f.person ? 40 : 7;
        if (zu('s')) c += max(0, -hv - A[2]) * (A[1] - A[0]) * n;
        if (zu('n')) c += max(0, A[3] - hv) * (A[1] - A[0]) * n;
        if (zu('w')) c += max(0, -hu - A[0]) * (A[3] - A[2]) * n;
        if (zu('o')) c += max(0, A[1] - hu) * (A[3] - A[2]) * n;
      }
      if (e.wand) {
        const d = [zu('s') ? K[2] + hv : 9, zu('o') ? hu - K[1] : 9, zu('n') ? hv - K[3] : 9, zu('w') ? K[0] + hu : 9][e.q]; // prettier-ignore
        c += min(2, abs(d - 0.03)) * 4 + (d > 0.2 ? 7 : 0);
      }
      // nobody stands in the rain
      if (e.P[1] > hv + 0.25 || e.P[1] < -hv || abs(e.P[0]) > hu + 0.25) c += 5;
      for (const [b, n] of e.geh) c += weit(e.P, b.P) * n * 0.06;
      if (oel === e) for (const b of staub) c += max(0, STAUB - weit(e.P, b.P)) * 6;
      else if (oel && staub.includes(e)) c += max(0, STAUB - weit(e.P, oel.P)) * 6;
      return c;
    };
    // a place at a closed wall
    const waende = ['s', 'o', 'n', 'w'].map((s, q) => (zu(s) ? q : -1)).filter(q => q >= 0),
      anWand = e => {
        const q = waende[floor(w() * waende.length)],
          laengs = q % 2 ? hv - e.E.w / 2 : hu - e.E.w / 2,
          s = (w() * 2 - 1) * max(0, laengs - 0.03),
          t = e.E.d / 2 + 0.03;
        return q === 0 ? [s, -hv + t, 0] : q === 1 ? [hu - t, s, 1] : q === 2 ? [s, hv - t, 2] : [-hu + t, s, 3];
      };
    const N = heiss > 5 ? 26000 : 9000;
    let summe = 0,
      best = null;
    for (let i = 0; i <= N && frei.length; i++) {
      if (i % 1500 === 0) {
        if (i) yield i;
        // (the sum anew now and then; the best so far is kept)
        summe = frei.reduce((c, e) => c + kosten(e), 0);
      }
      const t = heiss * (0.004 ** (i / N)), // prettier-ignore
        e = frei[floor(w() * frei.length)],
        wie = w(),
        alt = [e.u, e.v, e.q],
        k0 = kosten(e);
      if (wie < 0.12 && frei.length > 1) {
        // two change places
        const b = frei[floor(w() * frei.length)];
        if (b === e) continue;
        const kb = kosten(b),
          altB = [b.u, b.v, b.q];
        lege(e, ...altB);
        lege(b, ...alt);
        const d = kosten(e) + kosten(b) - k0 - kb;
        if (d > 0 && w() > Math.exp(-d / t)) {
          lege(e, ...alt);
          lege(b, ...altB);
        } else summe += d;
        continue;
      }
      const schritt = 0.06 + 1.6 * (1 - i / N) ** 2;
      if (e.wand && wie < 0.4 && waende.length) lege(e, ...anWand(e));
      else if (wie < 0.52) lege(e, e.u, e.v, floor(w() * 4));
      else lege(e, max(-hu, min(hu, e.u + (w() - 0.5) * schritt)), max(-hv, min(hv, e.v + (w() - 0.5) * schritt)), e.q); // prettier-ignore
      const d = kosten(e) - k0;
      if (d > 0 && w() > Math.exp(-d / t)) lege(e, ...alt);
      else {
        summe += d;
        if (t < 1 && (!best || summe < best.c - 0.05)) best = { c: summe, P: frei.map(b => [b.u, b.v, b.q]) };
      }
    }
    const neu = {};
    for (const [i, e] of frei.entries()) {
      if (best) lege(e, ...best.P[i]);
      const p = WPREIN.welt(P0, e.u, e.v);
      neu[e.E.key] = { x: WPREIN.r2(p[0]), y: WPREIN.r2(p[1]), az: WPREIN.n360(G.az - e.q * 90) };
    }
    return neu;
  }
  // the same piece at another place: its body goes there, and the floor before it
  function versetzt(E, P) {
    const um = p => p && WPREIN.welt(P, ...WPREIN.lokal(E, p[0], p[1]));
    return Object.assign({}, E, P, {
      op: um(E.op),
      ein: um(E.ein),
      aus: um(E.aus),
      frei: (E.freiR || []).map(f => WPREIN.viereck(P, f.r)),
      holz: (E.holz || []).map(um),
    });
  }
  return { stationen, folge, wege, besser, versetzt, gehe, hindernisse, last, NAME, TEMPO, HAND, STAUB, FEST };
})();
if (typeof window !== 'undefined') window.FLAUF = FLAUF;
