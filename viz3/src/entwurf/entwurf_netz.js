// ===================== entwurf 16: the ways of a large plot, one net (ENTNETZ, pure) =====================
// In a small garden every way leads from the terrace to a room. On a large plot that would be a star of dead ends: here the ways grow from what is there to the next goal, share their
// pieces, run where two parts meet, and at last some of the ends are joined, so that one can go round and never has to turn back.
//   ENTNETZ.finde(R, q)  → [{ P: [[u, v] …], ziel: index | -1, ring: true | false }]   in the order they are laid: every piece begins on what lies there already
//   ENTNETZ.schritte(R, q)   the same as a generator with a pause after every search
//     q: { kosten: cell → what a metre costs (≥ 1e6: no way through), da: mask of what one walks on today, geht: mask of where one can walk without a way, ziele: [[u, v] …], winkel: the grid's angle, gerade: only along the grid,
//          knick: metres a turn costs, ringe: how many ends are joined at most, schritt: metres of its own grid,
//          hoehe: cell → metres above the sea, where the land is not level (a way then climbs along the slope, in bends if need be), sanft: nobody can take steps }
import { ENTFORM } from './entwurf_form.js';
export const ENTNETZ = (() => {
  const RAD = Math.PI / 180,
    ZU = 1e6;
  // a queue that gives back the cheapest first: raus() → its key, wert → what it costs
  function schlange() {
    let W = new Float32Array(4096),
      K = new Int32Array(4096),
      n = 0,
      wert = 0;
    return {
      get n() {
        return n;
      },
      get wert() {
        return wert;
      },
      rein(k, w) {
        if (n === W.length) {
          const [a, b] = [new Float32Array(2 * n), new Int32Array(2 * n)];
          a.set(W);
          b.set(K);
          [W, K] = [a, b];
        }
        let i = n++;
        while (i) {
          const p = (i - 1) >> 1;
          if (W[p] <= w) break;
          W[i] = W[p];
          K[i] = K[p];
          i = p;
        }
        W[i] = w;
        K[i] = k;
      },
      raus() {
        const aus = K[0];
        wert = W[0];
        const w = W[--n],
          k = K[n];
        let i = 0;
        for (;;) {
          let c = 2 * i + 1;
          if (c >= n) break;
          if (c + 1 < n && W[c + 1] < W[c]) c++;
          if (W[c] >= w) break;
          W[i] = W[c];
          K[i] = K[c];
          i = c;
        }
        W[i] = w;
        K[i] = k;
        return aus;
      },
      leer() {
        n = 0;
      },
    };
  }
  function* schritte(R, q) {
    const g = q.schritt || 1,
      c = Math.cos((q.winkel || 0) * RAD),
      s = Math.sin((q.winkel || 0) * RAD),
      her = (u, v) => [u * c + v * s, -u * s + v * c],
      hin = (a, b) => [a * c - b * s, a * s + b * c],
      E = [[R.u0, R.v0], [R.u0 + R.nu * R.q, R.v0], [R.u0, R.v0 + R.nv * R.q], [R.u0 + R.nu * R.q, R.v0 + R.nv * R.q]].map(p => her(...p)), // prettier-ignore
      a0 = Math.floor(Math.min(...E.map(p => p[0])) / g) * g,
      b0 = Math.floor(Math.min(...E.map(p => p[1])) / g) * g,
      M = Math.ceil((Math.max(...E.map(p => p[0])) - a0) / g),
      N = Math.ceil((Math.max(...E.map(p => p[1])) - b0) / g),
      F = new Float32Array(M * N).fill(ZU),
      netz = new Uint8Array(M * N),
      geht = new Uint8Array(M * N),
      Z0 = q.hoehe ? new Float32Array(M * N) : null,
      ort = z => hin(a0 + ((z % M) + 0.5) * g, b0 + (((z / M) | 0) + 0.5) * g),
      fach = p => {
        const [a, b] = her(p[0], p[1]);
        return Math.max(0, Math.min(N - 1, Math.floor((b - b0) / g))) * M + Math.max(0, Math.min(M - 1, Math.floor((a - a0) / g))); // prettier-ignore
      };
    const BX = [0.5, 0.2, 0.8, 0.2, 0.8],
      BY = [0.5, 0.2, 0.2, 0.8, 0.8];
    for (let z = 0; z < M * N; z++) {
      const i = z % M,
        j = (z / M) | 0;
      let w = 0,
        zu = 0;
      for (let b = 0; b < 5; b++) {
        const x = BX[b],
          u = a0 + (i + x) * g,
          v = b0 + (j + BY[b]) * g,
          k = R.zelle(u * c - v * s, u * s + v * c);
        if (k < 0 || q.kosten[k] >= ZU) zu++;
        else {
          w += q.kosten[k];
          if (Z0 && (x === 0.5 || !Z0[z])) Z0[z] = q.hoehe[k];
          if (q.da[k]) netz[z] = 1;
          if (q.geht && q.geht[k]) geht[z] = 1;
        }
      }
      if (zu < 2) F[z] = w / (5 - zu);
    }
    // (on a slope sixteen directions: with eight a way could only go along it or up at 45 degrees, and nothing between)
    const S = q.gerade ? [[1, 0], [0, 1], [-1, 0], [0, -1]] : Z0 ? [[1, 0], [2, 1], [1, 1], [1, 2], [0, 1], [-1, 2], [-1, 1], [-2, 1], [-1, 0], [-2, -1], [-1, -1], [-1, -2], [0, -1], [1, -2], [1, -1], [2, -1]] : [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], // prettier-ignore
      nS = S.length,
      weite = S.map(e => Math.hypot(e[0], e[1])),
      // the two cells a long step passes between
      quer = S.map(([x, y]) => (Math.abs(x) + Math.abs(y) === 3 ? [[Math.trunc(x / 2), Math.trunc(y / 2)], [x - Math.trunc(x / 2), y - Math.trunc(y / 2)]] : null)), // prettier-ignore
      // what climbing costs: nothing up to 5 %, up to 12 % one pushes a wheelbarrow, beyond that there are steps
      steig = h => (h < 0.05 ? 1 : h < 0.12 ? 1 + 12 * (h - 0.05) : 1.84 + (q.sanft ? 110 : 42) * (h - 0.12)),
      knick = (q.knick ?? 2) / (nS / 4),
      // from every direction the ones it may turn to (a right angle at most), and what the turn costs
      WENDE = S.map((_, r) => S.map((_, t) => [t, Math.min((t - r + nS) % nS, (r - t + nS) % nS)]).filter(([, dr]) => dr <= nS / 4)), // prettier-ignore
      nW = WENDE[0].length,
      wohin = Int32Array.from(WENDE.flatMap(W => W.map(([t]) => t))),
      dreh = Float64Array.from(WENDE.flatMap(W => W.map(([, dr]) => dr * knick))),
      Q = schlange(),
      best = new Float32Array(M * N * nS),
      vor = new Int32Array(M * N * nS),
      kost = new Float64Array(M * N * nS),
      ab = Int32Array.from(S, ([x, y], t) => (y * M + x) * nS + t); // (from the place of a cell in the lists to the one of its neighbour there)
    // What a step from every cell in every direction costs at these prices. A search comes to a cell from up to sixteen directions and looks at nine from each: so this is reckoned
    // once for all searches at the same prices, and not at every look
    function preise(preis) {
      const P = new Float64Array(M * N);
      for (let z = 0; z < M * N; z++) P[z] = preis(z);
      for (let j = 0, z = 0; j < N; j++)
        for (let i = 0; i < M; i++, z++) {
          // (nobody comes to a closed cell, nor past it: nobody goes on from there)
          if (P[z] >= ZU / 2 && !netz[z]) continue;
          for (let t = 0; t < nS; t++) {
            const x = i + S[t][0],
              y = j + S[t][1];
            let f = ZU;
            if (x >= 0 && y >= 0 && x < M && y < N) {
              f = P[y * M + x];
              if (quer[t]) for (const [a, b] of quer[t]) f = Math.max(f, P[(j + b) * M + i + a] * 0.5 + f * 0.5);
            }
            if (f >= ZU / 4) {
              kost[z * nS + t] = Infinity;
              continue;
            }
            if (Z0) f *= steig(Math.abs(Z0[y * M + x] - Z0[z]) / (g * weite[t]));
            kost[z * nS + t] = f * g * weite[t];
          }
        }
    }
    // from all these cells outwards, at the prices last set, until one of them is a goal: ist(cell, cost) → true ends the search
    function lauf(quellen, ist) {
      best.fill(1e9);
      vor.fill(-1);
      Q.leer();
      quelle(quellen);
      return weiter(ist);
    }
    // … more cells to begin from, and on with the same search: what is known about the ground so far stays true
    function quelle(Z) {
      for (const z of Z)
        for (let r = 0; r < nS; r++) {
          const k = z * nS + r;
          if (best[k] === 0) continue;
          best[k] = 0;
          vor[k] = -1;
          Q.rein(k, 0);
        }
    }
    function weiter(ist) {
      while (Q.n) {
        const k = Q.raus(),
          w = Q.wert;
        if (w > best[k] + 1e-4) continue;
        const z = (k / nS) | 0,
          r = k - z * nS;
        if (ist(z, w)) return { k, w };
        for (let i = r * nW, e = i + nW; i < e; i++) {
          const t = wohin[i],
            s = kost[z * nS + t];
          if (s === Infinity) continue;
          const v = w + s + dreh[i],
            l = z * nS + ab[t];
          if (v < best[l] - 1e-4) {
            best[l] = v;
            vor[l] = k;
            Q.rein(l, v);
          }
        }
      }
      return null;
    }
    const spur = k => {
      const Z = [];
      for (; k >= 0; k = vor[k]) {
        const z = (k / nS) | 0;
        if (Z[Z.length - 1] !== z) Z.push(z);
      }
      return Z.reverse();
    };
    // only where it turns
    const ecken = Z => {
      const P = Z.map(z => [z % M, (z / M) | 0]);
      return P.filter((p, i) => !i || i === P.length - 1 || (p[0] - P[i - 1][0]) * (P[i + 1][1] - p[1]) !== (p[1] - P[i - 1][1]) * (P[i + 1][0] - p[0])).map(p => ort(p[1] * M + p[0])); // prettier-ignore
    };
    const aus = [],
      ziele = q.ziele.map(fach),
      offen = new Set(ziele.map((_, i) => i)),
      nehme = (Z, ziel, ring) => {
        for (const z of Z) netz[z] = 1;
        // (what a long step passed over belongs to the way, too)
        if (Z0 && nS > 8)
          for (let i = 1; i < Z.length; i++) {
            const [x, y] = [(Z[i] % M) - (Z[i - 1] % M), ((Z[i] / M) | 0) - ((Z[i - 1] / M) | 0)];
            if (Math.abs(x) + Math.abs(y) === 3) netz[Z[i - 1] + Math.trunc(y / 2) * M + Math.trunc(x / 2)] = 1;
          }
        aus.push({ P: ecken(Z), ziel, ring, lang: Z.length * g });
      };
    // (a goal may lie in a place that is closed for the ways of others: its own cells are open)
    for (const z of ziele) if (F[z] >= ZU) F[z] = 2;
    const quellen = [],
      hier = new Uint8Array(M * N);
    for (let z = 0; z < M * N; z++) if (netz[z]) quellen.push(z);
    for (const z of ziele) hier[z] = 1;
    const da = z => hier[z] === 1;
    if (quellen.length) preise(z => F[z]);
    for (let e = quellen.length && lauf(quellen, da); e; e = offen.size && weiter(da)) {
      const Z = spur(e.k),
        z = (e.k / nS) | 0,
        alt = netz.slice();
      hier[z] = 0;
      // (two goals in one cell: one way leads to both)
      for (const [n, i] of [...offen].filter(i => ziele[i] === z).entries()) {
        nehme(n ? [z] : Z, i, false);
        offen.delete(i);
      }
      const neu = [];
      for (let y = 0; y < M * N; y++) if (netz[y] && !alt[y]) neu.push(y);
      quelle([...neu, z]);
      yield;
    }
    // rings: from an end on to where the way back would be the longest, compared with the new piece
    const strecke = von => {
      const d = new Float32Array(M * N).fill(1e9);
      Q.leer();
      d[von] = 0;
      Q.rein(von, 0);
      while (Q.n) {
        const z = Q.raus(),
          w = Q.wert;
        if (w > d[z] + 1e-4) continue;
        const i = z % M,
          j = (z / M) | 0;
        for (let y = Math.max(0, j - 1); y <= Math.min(N - 1, j + 1); y++)
          for (let x = Math.max(0, i - 1); x <= Math.min(M - 1, i + 1); x++) {
            const n = y * M + x,
              v = w + g * (x !== i && y !== j ? 1.414 : 1);
            if ((netz[n] || geht[n]) && v < d[n] - 1e-4) {
              d[n] = v;
              Q.rein(n, v);
            }
          }
      }
      return d;
    };
    // what a ring from this goal on would be worth: { x, Z: its cells, i }
    const n = Math.ceil(4 / g),
      nah = new Uint8Array(M * N),
      umweg = q.umweg || 45;
    let neuePreise = true;
    const ring = (i, von) => {
      const d = strecke(von);
      // (the longest way back there is: a piece is worth it up to a third more than that, and with none of some length nobody has to look)
      let weitest = 0,
        e = null;
      for (let z = 0; z < M * N; z++) if (netz[z] && d[z] < 1e8 && d[z] > weitest) weitest = d[z];
      if (!(weitest > umweg)) return null;
      if (neuePreise) preise(z => (netz[z] ? 6 * F[z] : nah[z] ? 1.8 * F[z] : F[z]));
      neuePreise = false;
      let bis = Math.min(130, weitest / 0.75 + 1e-3);
      lauf([von], (z, w) => {
        // (worth it is a piece that saves much of the way back, and a round of some length)
        if (netz[z] && w > 12 && d[z] < 1e8 && d[z] > Math.max(umweg, 0.75 * w)) {
          const x = (d[z] / (w + 14)) * Math.min(1, (d[z] + w) / 130);
          if (!e || x > e.x) {
            e = { x, z };
            // (from there on even the longest way back would be worth less)
            bis = Math.min(bis, weitest / x - 14 + 1e-3);
          }
        }
        return w > bis;
      });
      if (!e) return null;
      // (the cheapest of its directions)
      let k = e.z * nS;
      for (let r = 1; r < nS; r++) if (best[e.z * nS + r] < best[k]) k = e.z * nS + r;
      return { x: e.x, Z: spur(k), i, von };
    };
    // every end is asked once. A ring that is laid makes the others worth less, never more: so after it only those have to be asked again that stand first in the list
    let liste = null;
    for (let r = 0; r < (q.ringe || 0); r++) {
      // (never two ways side by side)
      nah.fill(0);
      for (let z = 0; z < M * N; z++)
        if (netz[z])
          for (let y = Math.max(0, ((z / M) | 0) - n); y <= Math.min(N - 1, ((z / M) | 0) + n); y++)
            for (let x = Math.max(0, (z % M) - n); x <= Math.min(M - 1, (z % M) + n); x++) nah[y * M + x] = 1;
      neuePreise = true;
      if (!liste) {
        liste = [];
        for (const [i, von] of ziele.entries()) {
          if (!netz[von]) continue;
          const e = ring(i, von);
          if (e) liste.push({ ...e, runde: r });
          yield;
        }
      }
      for (;;) {
        liste.sort((a, b) => b.x - a.x);
        const e = liste[0];
        if (!e || e.runde === r) break;
        liste.shift();
        const neu = ring(e.i, e.von);
        if (neu) liste.push({ ...neu, runde: r });
        yield;
      }
      if (!liste.length) break;
      const e = liste.shift();
      nehme(e.Z, e.i, true);
    }
    return aus;
  }
  const finde = (R, q) => ENTFORM.ende(schritte(R, q));
  return { finde, schritte };
})();
