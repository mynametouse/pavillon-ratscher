// ===================== planer: a garden small enough for a link (PACKEN, pure) =====================
// A value as JSON knows it becomes a few bytes and comes back to the last digit. What a garden is made of is known beforehand – points in metres, right angles, heights in a
// grid, the same words again and again –, so every yes or no on the way is first guessed from six sides (what stood in this field before, in this kind of thing, after this word
// …), the guesses are weighed by how good they have been, and only the surprise is written (arithmetic coding with mixed contexts, as in lpaq). One routine does both: writing, it
// is told the value; reading, it finds it. It starts as if it had just packed a typical garden (teilen_vorrat.js), so the usual words cost next to nothing.
//   PACKEN.klein(value) → Uint8Array          PACKEN.gross(bytes) → value | throws: damaged, cut off, or made to do harm
//   PACKEN.gitter(g, genau) → the grid g (x0, y0, schritt, nx, ny, z) with heights that are within ± genau cm and cost far less; `genau` stands in it from then on
//   PACKEN.buchstaben(bytes) ↔ PACKEN.bytes(text): the letters an address may have            PACKEN.siegel(bytes) with the checksum in front
// Links last: whoever changes anything here that changes the bytes makes a new version and keeps this one for the old links (TEILEN.ausLink; the test holds one letter for letter).
// Only + − × ÷ and square roots decide what is written: those are alike to the last bit in every browser, Math.exp and its like are not.
import { VORRAT } from './teilen_vorrat.js';
export const PACKEN = (() => {
  const PLATZ = 1 << 20, // places for what has been learned
    N = 6, // sides one looks from
    MAX = 6e5, // values, letters and cells of the ground altogether: somebody may send a link made to keep the page busy
    WORTE = 4096;
  const KAPUTT = 'unvollständig',
    FREMD = 'kein Garten';
  // ---------------- tables ----------------
  const KURVE = new Float64Array(4096), // x = (i − 2048) / 170 → 1 / (1 + e^−x)
    LOGIT = new Float64Array(4096), // … and back
    RATE = new Float64Array(256), // how far one goes along with what has just happened, the n-th time
    STUFE = new Uint8Array(256);
  for (let i = 0; i < 4096; i++) {
    let y = 1 - (i - 2047.5) / 170 / 1024,
      r = (i + 0.5) / (4095.5 - i);
    for (let k = 0; k < 10; k++) {
      y *= y;
      r = Math.sqrt(r);
    }
    KURVE[i] = 1 / (1 + y);
    LOGIT[i] = (r - 1) * 1024;
  }
  for (let n = 0; n < 256; n++) {
    RATE[n] = 1 / (n + 1.5);
    STUFE[n] = n < 1 ? 0 : n < 2 ? 1 : n < 4 ? 2 : n < 10 ? 3 : 4;
  }
  const VOLL = 120,
    LERN = 0.015,
    ZEHN = [1, 10, 100, 1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9],
    ZWEI = [1];
  for (let i = 1; i < 55; i++) ZWEI[i] = ZWEI[i - 1] * 2;
  const H = (a, b) => {
    const h = Math.imul(a ^ Math.imul(b + 0x3c6ef35f, 0x2c1b3c6d), 0x297a2d39);
    return h ^ (h >>> 15);
  };
  const HT = t => {
    let h = 17;
    for (let i = 0; i < t.length; i++) h = H(h, t.charCodeAt(i));
    return h;
  };
  // which of the scales (weights) a decision uses
  const A = { typ: 0, form: 1, wort: 2, text: 3, lang: 4, vor: 5, ziff: 6, tief: 7, eh: 8, ehvor: 9, ehz: 10, art: 11 },
    ARTEN = 12;
  const T = { null: 0, falsch: 1, wahr: 2, zahl: 3, wort: 4, liste: 5, ding: 6, json: 7, punkte: 8, gitter: 9 };

  // ---------------- the ground: from the whole to the details ----------------
  // every line between two known ones, level by level: [new, one side, other side]
  function linien(n) {
    const L = [];
    let S = n > 1 ? [[0, n - 1]] : [];
    while (S.length) {
      const neu = [],
        R = [];
      for (const [a, b] of S)
        if (b - a > 1) {
          const m = (a + b) >> 1;
          neu.push([m, a, b]);
          R.push([a, m], [m, b]);
        }
      if (neu.length) L.push(neu);
      S = R;
    }
    return L;
  }
  // all cells of the grid z in the order they are written; fn(i, guess, group, fineness, how far apart its neighbours are) puts the height into z[i]
  function reihe(nx, ny, z, fn) {
    const LX = linien(nx),
      LY = linien(ny),
      n = Math.max(LX.length, LY.length);
    let X = nx > 1 ? [0, nx - 1] : [0],
      Y = ny > 1 ? [0, ny - 1] : [0];
    let vor = 0;
    for (const y of Y)
      for (const x of X) {
        fn(y * nx + x, vor, 0, 15, 0);
        vor = z[y * nx + x];
      }
    // between two known ones, a and b, and what lies beyond them on the same line
    const mitte = (i, a, b, c, d, ma, mb) => {
      const va = z[a],
        vb = z[b];
      if (c < 0 || d < 0) return Math.round((va * mb + vb * ma) / (ma + mb));
      return Math.round((9 * (va + vb) - z[c] - z[d]) / 16);
    };
    for (let k = 0; k < n; k++) {
      const fein = n - 1 - k,
        NX = LX[k] || [],
        NY = LY[k] || [];
      for (const y of Y)
        NX.forEach(([m, a, b], j) => {
          const r = y * nx,
            c = j > 0 ? NX[j - 1][1] : -1,
            d = j < NX.length - 1 ? NX[j + 1][2] : -1;
          fn(r + m, mitte(r + m, r + a, r + b, c < 0 ? -1 : r + c, d < 0 ? -1 : r + d, m - a, b - m), 1, fein, Math.abs(z[r + a] - z[r + b])); // prettier-ignore
        });
      NY.forEach(([m, a, b], j) => {
        const c = j > 0 ? NY[j - 1][1] : -1,
          d = j < NY.length - 1 ? NY[j + 1][2] : -1;
        for (const x of X)
          fn(m * nx + x, mitte(0, a * nx + x, b * nx + x, c < 0 ? -1 : c * nx + x, d < 0 ? -1 : d * nx + x, m - a, b - m), 2, fein, Math.abs(z[a * nx + x] - z[b * nx + x])); // prettier-ignore
      });
      for (const [m, a, b] of NY)
        for (const [q, l, r] of NX) {
          const w = z[m * nx + l],
            o = z[m * nx + r],
            s = z[a * nx + q],
            u = z[b * nx + q];
          fn(m * nx + q, Math.round((w + o + s + u) / 4), 3, fein, Math.abs(w + o - s - u));
        }
      X = X.concat(NX.map(q => q[0])).sort((a, b) => a - b);
      Y = Y.concat(NY.map(q => q[0])).sort((a, b) => a - b);
    }
  }
  function gitter(g, genau) {
    const w = 2 * genau + 1,
      z = new Array(g.z.length);
    // (+ 0: no −0)
    reihe(g.nx, g.ny, z, (i, v) => (z[i] = v + w * Math.round((g.z[i] - v) / w) + 0));
    const { z: _, genau: __, ...rest } = g;
    return { ...rest, genau, z };
  }

  // ---------------- what has been learned; one can start from a copy of it ----------------
  const leer = () => ({
    P: new Float32Array(PLATZ).fill(0.5),
    Z: new Uint8Array(PLATZ),
    W: new Float64Array(ARTEN * N * 5).fill(0.3),
    worte: new Map(), // text → its number
    formen: new Map(), // the names of the fields of a thing → its number
  });
  const abzug = s => ({
    P: s.P.slice(),
    Z: s.Z.slice(),
    W: s.W.slice(),
    worte: new Map(s.worte),
    formen: new Map(s.formen),
  });

  // liest: bytes to read | null: writing. fest: { pfad → scale } found out beforehand when writing
  function werk(st, liest) {
    const { P, Z, W, worte, formen } = st,
      wortL = [...worte.keys()],
      formL = [...formen.keys()],
      raus = [];
    let misst = false,
      x1 = 0,
      x2 = 0xffffffff,
      x = 0,
      wo = 0,
      teile = 0;
    const zaehle = n => {
      if ((teile += n) > MAX) throw new Error(FREMD);
    };
    const byte = () => {
      if (wo > liest.length + 8) throw new Error(KAPUTT);
      return wo < liest.length ? liest[wo++] : (wo++, 0);
    };
    if (liest) for (let i = 0; i < 4; i++) x = (x * 256 + byte()) >>> 0;
    const C = new Int32Array(N),
      J = new Int32Array(N),
      G = new Int32Array(N),
      S = new Float64Array(N);
    // one yes or no: m says where in the thing at hand, C from which sides
    function bit(b, art, m) {
      if (misst) return b;
      let s = 0;
      for (let i = 0; i < N; i++) {
        let h = Math.imul(C[i] ^ Math.imul(m, 0x2545f491), 0x297a2d39);
        h = (h ^ (h >>> 14)) & (PLATZ - 1);
        const n = Z[h],
          g = (art * N + i) * 5 + STUFE[n];
        J[i] = h;
        G[i] = g;
        S[i] = n ? LOGIT[Math.min(4095, (P[h] * 4096) | 0)] : 0;
        s += W[g] * S[i];
      }
      const p = KURVE[s > 12 ? 4087 : s < -12 ? 8 : (s * 170 + 2048) | 0],
        q = Math.max(1, Math.min(65535, (p * 65536) | 0)),
        r = x2 - x1,
        mitte = x1 + Math.floor(r / 65536) * q + Math.floor(((r % 65536) * q) / 65536);
      if (liest) b = x <= mitte ? 1 : 0;
      if (b) x2 = mitte;
      else x1 = mitte + 1;
      while ((x1 ^ x2) >>> 24 === 0) {
        if (liest) x = ((x << 8) | byte()) >>> 0;
        else raus.push(x2 >>> 24);
        x1 = (x1 << 8) >>> 0;
        x2 = ((x2 << 8) | 255) >>> 0;
      }
      const f = (b - p) * LERN;
      for (let i = 0; i < N; i++) {
        const h = J[i],
          n = Z[h];
        W[G[i]] += f * S[i];
        P[h] += (b - P[h]) * RATE[n];
        if (n < VOLL) Z[h] = n + 1;
      }
      return b;
    }
    function baum(v, bits, art, m0 = 0) {
      let m = 1;
      for (let k = bits - 1; k >= 0; k--) m = m * 2 + bit((v >> k) & 1, art, m0 + m);
      return m - (1 << bits);
    }
    // a whole number: how long it is, its sign, its digits – the first ten each with those before it in view
    function ganz(v, lang = A.lang, vor = A.vor, ziff = A.ziff) {
      const a = Math.abs(v);
      let n = 0;
      if (!liest) while (n < 54 && ZWEI[n] <= a) n++;
      n = baum(n, 6, lang);
      if (!n || n > 53) return 0;
      const minus = bit(v < 0 ? 1 : 0, vor, 64 + n);
      let w = 1;
      for (let k = n - 2, t = 0; k >= 0; k--, t++)
        w =
          w * 2 + bit(Math.floor(a / ZWEI[k]) % 2, t < 3 ? ziff : A.tief, t < 10 ? 4096 * n + w : 4096 * n + 2048 + k);
      return minus ? -w : w;
    }
    const sicht = (z, a, b, c, d, e, f) => {
      C[0] = H(H(z, 1), a);
      C[1] = H(H(z, 2), b);
      C[2] = H(H(z, 3), c);
      C[3] = H(H(z, 4), d);
      C[4] = H(H(z, 5), e);
      C[5] = H(H(z, 6), f);
    };

    // ---------------- words ----------------
    const HER = new TextEncoder(),
      HIN = new TextDecoder();
    function buchstabiere(t, name) {
      const B = liest ? [] : [...HER.encode(t), 255];
      let c1 = 0,
        c2 = 0,
        c3 = 0,
        c4 = 0,
        h = name;
      for (let i = 0; ; i++) {
        zaehle(1);
        sicht(20, 0, c1, c1 + 256 * c2, H(c1 + 256 * c2, c3), H(H(c1 + 256 * c2, c3), c4), h);
        const c = baum(B[i], 8, A.text);
        if (c === 255) break;
        if (liest) B.push(c);
        h = H(h, c);
        [c4, c3, c2, c1] = [c3, c2, c1, c];
      }
      return liest ? HIN.decode(Uint8Array.from(B)) : t;
    }
    const zuletztN = new Map(); // stem of a numbered name → its last number
    // a word: known by its number, or spelled out. „baum12“ is „baum“ and one more than the last time
    function wort(t, name, pfad, typ, davor) {
      let stamm = t,
        nr = 0;
      if (!liest) {
        const q = /^(.*\D)([1-9]\d{0,8})$/s.exec(t);
        if (q) {
          stamm = q[1] + '\u0001';
          nr = +q[2];
        }
        // (a text with that sign in it, or one that is all there is: spelled out as it is)
        if (!q && /[\u0001\u0002]/.test(t)) stamm = t + '\u0002';
      }
      const alt = letzte.get(pfad) || 0;
      sicht(30, name, pfad, H(name, typ), H(name, davor), H(pfad, alt), H(H(name, typ), davor));
      let i = liest ? 0 : worte.has(stamm) ? worte.get(stamm) + 1 : 0;
      i = baum(i, 12, A.wort);
      if (i) stamm = wortL[i - 1];
      else {
        stamm = buchstabiere(stamm, name);
        if (!misst && wortL.length < WORTE - 1 && !worte.has(stamm)) {
          worte.set(stamm, wortL.length);
          wortL.push(stamm);
        }
      }
      if (stamm === undefined) throw new Error(FREMD);
      zaehle(stamm.length >> 4);
      const hs = HT(stamm);
      letzte.set(pfad, hs);
      merk = hs;
      if (stamm.endsWith('\u0001')) {
        const vorher = zuletztN.get(stamm) || 0;
        sicht(31, name, hs, H(name, hs), pfad, 0, 1);
        nr = ganz(nr - vorher - 1) + vorher + 1;
        zuletztN.set(stamm, nr);
        return stamm.slice(0, -1) + nr;
      }
      return stamm.endsWith('\u0002') ? stamm.slice(0, -1) : stamm;
    }

    // ---------------- numbers ----------------
    // all numbers of one field have one step: 1, 0.5, 0.2, 0.1, 0.05 … (found out by measuring first); 31: they are written as text
    const mass = new Map(), // field → { s: decimals, g: 1 | 2 | 5 }
      gelesen = new Map(),
      letzte = new Map();
    let merk = 0;
    const stellen = v => {
      for (let s = 0; s <= 9; s++) {
        const m = Math.round(v * ZEHN[s]);
        if (m / ZEHN[s] === v && Math.abs(m) < ZWEI[53]) return s;
      }
      return -1;
    };
    function misses(v, pfad) {
      const m = mass.get(pfad) || { s: 0, L: [] };
      const s = stellen(v);
      m.s = s < 0 || m.s < 0 ? -1 : Math.max(m.s, s);
      m.L.push(v);
      mass.set(pfad, m);
    }
    function schritt(pfad, name) {
      let q = gelesen.get(pfad);
      if (q) return q;
      let i = 31;
      if (!liest) {
        const m = mass.get(pfad);
        if (m.s >= 0) {
          const L = m.L.map(v => Math.round(v * ZEHN[m.s])),
            durch = g => L.every(v => v % g === 0);
          i = 3 * m.s + (m.s && durch(5) ? 2 : m.s && durch(2) ? 1 : 0);
          if (L.some(v => Math.abs(v) >= ZWEI[53])) i = 31;
        }
      }
      sicht(40, name, pfad, 0, 1, 2, 3);
      i = baum(i, 5, A.art);
      if (i === 30) throw new Error(FREMD);
      q = i === 31 ? { s: -1 } : { s: ZEHN[Math.floor(i / 3)], g: [1, 2, 5][i % 3] };
      gelesen.set(pfad, q);
      return q;
    }
    const hin = (v, q) => Math.round(v * q.s) / q.g,
      her = (m, q) => (m * q.g) / q.s;
    function zahl(v, name, pfad, typ, davor) {
      if (misst) return (misses(v, pfad), v);
      const q = schritt(pfad, name);
      if (q.s < 0) return +buchstabiere(String(v), name);
      const alt = letzte.get(pfad) || 0;
      sicht(41, name, pfad, H(pfad, alt), H(name, typ), H(name, davor), H(H(name, typ), alt));
      const m = ganz(liest ? 0 : hin(v, q));
      letzte.set(pfad, m);
      merk = H(m, 77);
      return her(m, q);
    }

    // ---------------- lines and outlines: from point to point, along and across the direction one comes from ----------------
    const spur = new Map(); // field → { x, y: where the last one began, u, v: the direction of its first edge }
    function punkte(L, name, pfad, typ) {
      if (misst) {
        for (const [a, b] of L) (misses(a, pfad), misses(b, pfad));
        return L;
      }
      const q = schritt(pfad, name),
        ln = H(pfad, 5);
      if (q.s < 0) throw new Error(FREMD);
      sicht(50, name, pfad, H(pfad, letzte.get(ln) || 0), H(name, typ), 0, 1);
      const n = ganz(liest ? 0 : L.length);
      if (n < 1) throw new Error(FREMD);
      zaehle(n);
      letzte.set(ln, n);
      const Q = liest ? [] : L.map(([a, b]) => [hin(a, q), hin(b, q)]),
        s0 = spur.get(pfad) || { x: 0, y: 0, u: 1, v: 0 };
      const kurz = Math.min(n, 9);
      let u = s0.u,
        v = s0.v,
        rv = 0,
        lv = 0;
      for (let i = 0; i < n; i++) {
        if (!i) {
          sicht(51, name, pfad, H(name, typ), 0, 1, 2);
          const dx = ganz(liest ? 0 : Q[0][0] - s0.x);
          sicht(52, name, pfad, H(name, typ), H(name, Math.min(12, Math.abs(dx) >> 4)), 1, 2);
          const dy = ganz(liest ? 0 : Q[0][1] - s0.y);
          if (liest) Q.push([s0.x + dx, s0.y + dy]);
          continue;
        }
        const [px, py] = Q[i - 1],
          d = liest ? [0, 0] : [Q[i][0] - px, Q[i][1] - py];
        const a = d[0] * u + d[1] * v,
          b = d[1] * u - d[0] * v,
          erst = i === 1 ? 1 : i === 2 ? 2 : 3,
          rest = Math.min(4, n - i);
        // which way: on, left, back, right
        let w = Math.abs(a) >= Math.abs(b) ? (a >= 0 ? 0 : 2) : b >= 0 ? 1 : 3;
        sicht(53, H(name, erst), H(pfad, H(erst, rest)), H(name, H(kurz, i)), H(name, H(lv, erst)), H(H(name, kurz), H(i, lv)), H(erst, typ)); // prettier-ignore
        w = baum(w, 2, A.eh);
        lv = (lv * 4 + w + 1) & 1023;
        const [eu, ev] = w === 0 ? [u, v] : w === 1 ? [-v, u] : w === 2 ? [-u, -v] : [v, -u];
        let l = Math.round(d[0] * eu + d[1] * ev),
          r = Math.round(d[1] * eu - d[0] * ev),
          zu = 0;
        // the last corner of a house lies where it closes at a right angle
        const lz = Math.round((Q[0][0] - px) * eu + (Q[0][1] - py) * ev);
        if (i === n - 1 && n > 3) {
          sicht(54, name, H(name, kurz), H(name, rv), H(pfad, kurz), H(typ, kurz), 1);
          zu = bit(!liest && Math.abs(l - lz) <= 3 ? 1 : 0, A.eh, 9);
        }
        if (zu) {
          sicht(55, name, pfad, rv, H(name, rv), 0, 1);
          l = ganz(l - lz) + lz;
        } else {
          sicht(56, H(name, erst), H(pfad, w), H(name, typ), H(name, H(erst, w)), H(H(pfad, kurz), i), H(name, letzte.get(H(pfad, 7)) || 0)); // prettier-ignore
          l = ganz(l);
          letzte.set(H(pfad, 7), Math.min(12, 32 - Math.clz32(Math.abs(l))));
        }
        const lk = 32 - Math.clz32(Math.abs(l));
        sicht(57, H(name, erst), H(pfad, H(erst, w & 1)), H(name, H(rv, erst)), H(H(name, lk), erst), H(H(name, rv), H(lk, w & 1)), H(H(typ, erst), zu)); // prettier-ignore
        r = ganz(r, A.lang, A.ehvor);
        rv = Math.min(5, 32 - Math.clz32(Math.abs(r))) + (r < 0 ? 8 : 0);
        const mx = Math.round(l * eu - r * ev),
          my = Math.round(l * ev + r * eu);
        const schraeg = Math.min(15, Math.round(32 * Math.min(Math.abs(eu), Math.abs(ev))));
        sicht(58, schraeg, H(name, schraeg), name, H(schraeg, rv), pfad, 1);
        const cx = ganz(d[0] - mx, A.ehz, A.ehz);
        sicht(59, H(schraeg, cx), H(name, cx), name, H(schraeg, rv), pfad, 1);
        const cy = ganz(d[1] - my, A.ehz, A.ehz);
        if (liest) Q.push([px + mx + cx, py + my + cy]);
        const ex = Q[i][0] - px,
          ey = Q[i][1] - py,
          e = Math.sqrt(ex * ex + ey * ey);
        if (e > 0 && e < 1e9) {
          u = ex / e;
          v = ey / e;
          if (i === 1) {
            s0.u = u;
            s0.v = v;
          }
        }
      }
      if (Q.some(p => !Number.isSafeInteger(p[0]) || !Number.isSafeInteger(p[1]))) throw new Error(FREMD);
      spur.set(pfad, { x: Q[0][0], y: Q[0][1], u: s0.u, v: s0.v });
      return liest ? Q.map(p => [her(p[0], q), her(p[1], q)]) : L;
    }

    // ---------------- the ground ----------------
    // can the heights be told in steps of ± genau from cell to cell; else to the centimetre
    function passt(o) {
      const w = 2 * o.genau + 1,
        z = new Array(o.z.length);
      let ja = true;
      reihe(o.nx, o.ny, z, (i, v) => {
        z[i] = o.z[i];
        if ((o.z[i] - v) % w) ja = false;
      });
      return ja;
    }
    const feld = o => Number.isInteger(o.nx) && Number.isInteger(o.ny) && o.nx > 0 && o.ny > 0 && o.nx * o.ny <= MAX;
    function hoehen(o, z0, name) {
      if (misst) return z0;
      if (!feld(o)) throw new Error(FREMD);
      zaehle(o.nx * o.ny);
      const grob = Number.isInteger(o.genau) && o.genau > 0 && o.genau < 1e4;
      sicht(60, name, grob ? 1 : 0, 0, 1, 2, 3);
      const stufe = bit(!liest && grob && passt({ ...o, z: z0 }) ? 1 : 0, A.art, 1),
        w = stufe && grob ? 2 * o.genau + 1 : 1,
        { nx, ny } = o,
        z = new Array(nx * ny),
        R = new Int8Array(nx * ny),
        weit = Math.min(3, Math.round(o.schritt || 1) >> 2),
        eng = v => Math.max(-3, Math.min(3, v));
      const lagen = Math.max(linien(nx).length, linien(ny).length);
      let r1 = 0,
        r2 = 0;
      reihe(nx, ny, z, (i, v, gruppe, fein, spanne) => {
        const d = 1 << Math.min(fein, lagen),
          o1 = i >= d * nx ? R[i - d * nx] : 0,
          u1 = i + d * nx < z.length ? R[i + d * nx] : 0,
          l1 = i % nx >= d ? R[i - d] : 0,
          n1 = (i % nx) + d < nx ? R[i + d] : 0,
          l2 = i % nx >= 2 * d ? R[i - 2 * d] : 0,
          o2 = i >= 2 * d * nx ? R[i - 2 * d * nx] : 0;
        const nah = gruppe === 3 ? Math.abs(o1) + Math.abs(u1) + Math.abs(l1) + Math.abs(n1) : gruppe === 1 ? 2 * Math.abs(l2) + Math.abs(o2) + Math.abs(o1) : 2 * Math.abs(l2) + Math.abs(o2) + Math.abs(l1), // prettier-ignore
          g = H(gruppe, weit),
          sp = Math.min(20, 32 - Math.clz32(Math.round(spanne / w)) + (gruppe === 0 ? 20 : 0));
        sicht(61, H(g, fein), H(H(g, fein), Math.min(12, nah)), H(g, sp), H(H(gruppe, eng(l2)), H(eng(o2), eng(o1 + u1 + l1 + n1))), H(Math.min(8, nah), sp), H(H(r1, r2), g)); // prettier-ignore
        const q = ganz(liest ? 0 : (z0[i] - v) / w, A.typ, A.ehvor, A.form);
        z[i] = v + q * w;
        R[i] = Math.max(-100, Math.min(100, q));
        r2 = r1;
        r1 = eng(q);
      });
      if (!z.every(Number.isSafeInteger)) throw new Error(FREMD);
      return z;
    }

    // ---------------- any value ----------------
    const istPunkte = v =>
      v.length > 0 &&
      v.every(p => Array.isArray(p) && p.length === 2 && p.every(q => typeof q === 'number' && Math.abs(q) < 1e6 && stellen(q) >= 0 && stellen(q) < 4)); // prettier-ignore
    function jsonText(t) {
      if (!/^[[{\d"-]/.test(t)) return undefined;
      try {
        const v = JSON.parse(t);
        return JSON.stringify(v) === t ? v : undefined;
      } catch (e) {
        return undefined;
      }
    }
    // drin: the thing it stands in (only for the heights of the ground), tief: how deep
    let inText = false; // (a text that is JSON is taken apart once, not what is written in that again)
    function wert(v, name, pfad, typ, davor, drin, tief) {
      zaehle(1);
      if (tief > 60) throw new Error(FREMD);
      let t = 0,
        innen;
      if (!liest) {
        if (v === null || v === undefined) t = T.null;
        else if (typeof v === 'boolean') t = v ? T.wahr : T.falsch;
        else if (typeof v === 'number') t = Number.isFinite(v) ? T.zahl : T.null;
        else if (typeof v === 'string') {
          innen = inText ? undefined : jsonText(v);
          t = innen === undefined ? T.wort : T.json;
        } else if (Array.isArray(v))
          t =
            drin && name === HZ && feld(drin) && v.length === drin.nx * drin.ny && v.every(Number.isSafeInteger)
              ? T.gitter
              : istPunkte(v)
                ? T.punkte
                : T.liste;
        else t = T.ding;
      }
      const lt = H(pfad, 3);
      sicht(10, name, pfad, H(pfad, letzte.get(lt) || 0), H(name, typ), H(name, davor), 0);
      t = baum(t, 4, A.typ);
      letzte.set(lt, t);
      merk = t;
      switch (t) {
        case T.null:
          return null;
        case T.falsch:
          return false;
        case T.wahr:
          return true;
        case T.zahl:
          return zahl(v, name, pfad, typ, davor);
        case T.wort:
          return wort(v, name, pfad, typ, davor);
        case T.json: {
          if (inText) throw new Error(FREMD);
          inText = true;
          const e = wert(innen, name, H(pfad, 9), typ, davor, null, tief + 1);
          inText = false;
          return JSON.stringify(e);
        }
        case T.punkte:
          return punkte(v, name, pfad, typ);
        case T.gitter:
          return hoehen(drin || {}, v, name);
        case T.liste: {
          const ln = H(pfad, 5);
          sicht(11, name, pfad, H(pfad, letzte.get(ln) || 0), H(name, typ), H(name, davor), 1);
          const n = misst || !liest ? v.length : 0,
            m = misst ? n : ganz(n);
          if (m < 0 || m > MAX) throw new Error(FREMD);
          letzte.set(ln, m);
          const L = [];
          let vor = 0;
          for (let i = 0; i < m; i++) {
            const e = m <= 4 ? H(name, i + 11) : H(name, 10);
            L.push(wert(liest ? undefined : v[i], e, H(pfad, m <= 4 ? i + 11 : 10), typ, vor, null, tief + 1));
            vor = merk;
          }
          return L;
        }
        case T.ding: {
          const lf = H(pfad, 6),
            K = liest ? [] : Object.keys(v).filter(k => v[k] !== undefined),
            form = K.join('\u0001');
          sicht(12, name, pfad, H(name, typ), H(pfad, letzte.get(lf) || 0), H(name, davor), 1);
          let f = liest || !formen.has(form) ? 0 : formen.get(form) + 1;
          f = baum(f, 10, A.form);
          let F = K;
          if (f) {
            if (!formL[f - 1]) throw new Error(FREMD);
            F = formL[f - 1].split('\u0001');
            if (formL[f - 1] === '\u0002') F = [];
          } else {
            sicht(13, name, 0, 1, 2, 3, 4);
            const n = misst ? K.length : ganz(K.length);
            if (n < 0) throw new Error(FREMD);
            F = [];
            for (let i = 0, vor = 0; i < n; i++) {
              zaehle(1);
              const k = wort(K[i], HK, H(pfad, 8), 0, vor);
              vor = merk;
              F.push(k);
            }
            const neu = F.length ? F.join('\u0001') : '\u0002';
            if (
              !misst &&
              formL.length < 1022 &&
              F.length < 60 &&
              !formen.has(neu) &&
              !F.some(k => k.includes('\u0001') || k === '\u0002')
            ) {
              // prettier-ignore
              formen.set(neu, formL.length);
              formL.push(neu);
            }
          }
          letzte.set(lf, HT(F.join()));
          const o = {};
          let ty = typ,
            vor = 0;
          for (const k of F) {
            const hk = HT(k);
            const e = wert(liest ? undefined : v[k], hk, H(pfad, hk), ty, vor, o, tief + 1);
            vor = merk;
            if (k === 'typ' || k === 'id' || k === 'art' || k === 'd') ty = merk;
            if (k === '__proto__')
              Object.defineProperty(o, k, { value: e, enumerable: true, configurable: true, writable: true }); // prettier-ignore
            else o[k] = e;
          }
          merk = ty;
          return o;
        }
      }
      throw new Error(FREMD);
    }
    const lauf = v => wert(v, HT('garten'), 1, 0, 0, null, 0);
    return {
      lies: () => lauf(undefined),
      schreib(v) {
        misst = true;
        lauf(v);
        misst = false;
        teile = 0;
        letzte.clear();
        zuletztN.clear();
        lauf(v);
        // as few bytes as still lie between x1 and x2 (what is missing is read as zeros)
        for (let n = 0; n <= 4; n++) {
          const g = 2 ** (32 - 8 * n),
            q = Math.ceil(x1 / g) * g;
          if (q > x2) continue;
          for (let i = 0; i < n; i++) raus.push(Math.floor(q / 2 ** (24 - 8 * i)) % 256);
          break;
        }
        while (raus.length && !raus[raus.length - 1]) raus.pop();
        return Uint8Array.from(raus);
      },
    };
  }
  const HZ = HT('z'),
    HK = HT('…namen');

  // ---------------- as if it had just packed a typical garden ----------------
  let gelernt = null;
  function anfang() {
    if (!gelernt) {
      gelernt = leer();
      for (const v of VORRAT) werk(gelernt, null).schreib(v);
    }
    return abzug(gelernt);
  }

  // ---------------- out and in ----------------
  function siegel(b) {
    let h = 0x811c9dc5;
    for (const c of b) h = Math.imul(h ^ c, 0x01000193);
    h ^= h >>> 15;
    const r = new Uint8Array(b.length + 3);
    r.set([h & 255, (h >>> 8) & 255, (h >>> 16) & 255]);
    r.set(b, 3);
    return r;
  }
  const klein = v => siegel(werk(anfang(), null).schreib(v));
  function gross(b) {
    const inhalt = b.slice(3),
      s = siegel(inhalt);
    if (b.length < 3 || s[0] !== b[0] || s[1] !== b[1] || s[2] !== b[2]) throw new Error(KAPUTT);
    try {
      return werk(anfang(), inhalt).lies();
    } catch (e) {
      throw new Error(e.message === KAPUTT ? KAPUTT : FREMD);
    }
  }
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function buchstaben(b) {
    let t = '';
    for (let i = 0; i < b.length; i += 3) {
      const n = (b[i] << 16) | ((b[i + 1] || 0) << 8) | (b[i + 2] || 0);
      t += ABC[n >> 18] + ABC[(n >> 12) & 63] + ABC[(n >> 6) & 63] + ABC[n & 63];
    }
    t = t.slice(0, Math.ceil((b.length * 4) / 3));
    // (programs that make a link of an address may leave out a line at its end: then one letter more, which no number of bytes would need)
    return /[-_]$/.test(t) ? t + 'e' : t;
  }
  function bytes(t) {
    if (t.length % 4 === 1) t = t.slice(0, -1);
    const r = new Uint8Array(Math.floor((t.length * 3) / 4));
    let n = 0,
      k = 0,
      j = 0;
    for (const c of t) {
      const i = ABC.indexOf(c);
      if (i < 0) return null;
      n = ((n << 6) | i) & 0xffffff;
      k += 6;
      if (k >= 8) {
        k -= 8;
        r[j++] = (n >> k) & 255;
      }
    }
    return r;
  }
  return { klein, gross, gitter, siegel, buchstaben, bytes };
})();
