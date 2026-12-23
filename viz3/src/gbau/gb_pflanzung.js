// ===================== natur-flaechen 2: what stands where in a free bed or meadow (GBPFLANZUNG, pure) =====================
// How a good gardener plants, as rules: tall in the middle (or behind), low at the edge; every kind in groups of 3, 5, 7 that flow into one another;
// a few single plants give the bed its structure and come back in it; what covers the ground stands in front and creeps over the edging; light
// heads on thin stems are sprinkled through all of it; something is in bloom from May to October. Never a row, never a grid.
//   GBPFLANZUNG.beet(P, stil, { k, hinten })   → { pflanzen: [{ art, x, y, d, h, k, g }], steine: […], arten }   P: the bed's outline (own frame), k: a seed,
//                                              hinten: [x, y] a direction – the bed is seen from the other side only (a hedge, a wall behind it)
//   GBPFLANZUNG.wiese(P, art, { k, saum })     → { pflanzen, arten }                                  art: 'bunt' | 'margerite' | 'mohn' | 'hoch'
//   GBPFLANZUNG.STILE, .WIESEN                 which kinds, in which place of the bed
// d: metres inside the outline; g: the number of the group (−1: sprinkled). Pure; the kinds are gb_gruen.js ARTEN.
import { GBFORM } from './gb_form.js';
import { GBGRUEN } from './gb_gruen.js';
export const GBPFLANZUNG = (() => {
  const { rnd } = GBFORM,
    { min, max, hypot, round, floor, sqrt, PI } = Math,
    clamp = (v, a, b) => max(a, min(b, v));
  // roles: struktur – single plants or threes, seen from everywhere; hoch, mitte, vorn – the drifts by their place between middle and
  // edge; saum – along the edge, over the edging; streu – single light ones through all
  const STILE = {
    stauden: {
      struktur: ['chinaschilf', 'reitgras'],
      hoch: ['rittersporn', 'phlox', 'sonnenhut_rot', 'rose'],
      mitte: [
        'salbei',
        'margerite',
        'pfingstrose',
        'schafgarbe',
        'taglilie',
        'sonnenhut_gelb',
        'aster',
        'fetthenne',
        'tuerkenmohn',
      ],
      vorn: ['katzenminze', 'storchschnabel', 'salbei', 'lampenputzer', 'lavendel'],
      saum: ['frauenmantel', 'storchschnabel', 'lavendel', 'purpurgloeckchen', 'katzenminze', 'thymian'],
      streu: ['zierlauch', 'eisenkraut'],
      streuJe: 0.9,
    },
    praerie: {
      struktur: ['reitgras', 'chinaschilf'],
      hoch: ['sonnenhut_rot', 'aster', 'reitgras'],
      mitte: ['sonnenhut_gelb', 'schafgarbe', 'sonnenhut_rot', 'lampenputzer', 'fetthenne', 'federgras'],
      vorn: ['federgras', 'salbei', 'fetthenne', 'lampenputzer', 'katzenminze'],
      saum: ['federgras', 'salbei', 'blauschwingel', 'thymian', 'katzenminze'],
      streu: ['eisenkraut', 'zierlauch', 'federgras'],
      streuJe: 1.6,
    },
  };
  const AUS = 0.4; // so far beyond its outline a meadow's last stems stand in the lawn (m)
  // a meadow: shares of its flowers, how many stems to the square metre, grasses that stand above the sward
  const WIESEN = {
    bunt: {
      arten: {
        w_margerite: 0.26,
        w_kornblume: 0.17,
        w_mohn: 0.14,
        w_schafgarbe: 0.12,
        w_hahnenfuss: 0.13,
        w_glockenblume: 0.08,
        w_rotklee: 0.1,
      },
      je: 25,
      gras: 2.6,
    },
    margerite: {
      arten: { w_margerite: 0.62, w_glockenblume: 0.12, w_hahnenfuss: 0.1, w_rotklee: 0.1, w_schafgarbe: 0.06 },
      je: 26,
      gras: 2.2,
    },
    mohn: { arten: { w_mohn: 0.52, w_kornblume: 0.3, w_margerite: 0.1, w_schafgarbe: 0.08 }, je: 25, gras: 2 },
    hoch: {
      arten: { w_schafgarbe: 0.3, w_moehre: 0.26, w_margerite: 0.16, w_rotklee: 0.12, w_glockenblume: 0.16 },
      je: 13,
      gras: 6,
    },
  };
  const A = id => GBGRUEN.ARTEN[id];
  // how far apart plants of a kind stand (m)
  const abstand = id => A(id).b * (A(id).bau === 'polster' ? 0.7 : A(id).b > 0.8 ? 0.78 : 0.66);

  // the kinds for this bed: as many as its size bears; from May to October something in bloom, neighbours in the list differ in form
  function wahl(S, F, k) {
    const zahl = {
        struktur: F > 14 ? 2 : 1,
        hoch: F < 3 ? 1 : F < 9 ? 2 : 3,
        mitte: F < 3 ? 2 : F < 9 ? 4 : 6,
        vorn: F < 4 ? 2 : 3,
        saum: F < 3 ? 2 : F < 9 ? 3 : 4,
      },
      W = {},
      schon = new Set();
    let q = 0;
    for (const r of ['struktur', 'hoch', 'mitte', 'vorn', 'saum']) {
      const L = S[r].slice(),
        n = min(zahl[r], L.length);
      W[r] = [];
      while (W[r].length < n && L.length) {
        // the first of the list are the ones to begin with; which of the others come decides the seed; a kind already chosen for another
        // place of the bed may come back there – repetition holds a bed together –, but only once
        const i = floor(Math.pow(rnd(q++, k + 31), 1.6) * L.length),
          id = L.splice(i, 1)[0];
        if (schon.has(id) && W[r].length + L.length >= n && rnd(q++, k + 37) < 0.7) continue;
        schon.add(id);
        W[r].push(id);
      }
    }
    // something in bloom in every month from May to September: what is missing comes for the last of the middle
    const bluht = m =>
      [...schon].some(id => (A(id).zeit.bl || []).some(([a, b, s = 1]) => s > 0.4 && a <= m + 8 && b >= m - 8));
    [150, 175, 215, 255].forEach((m, i) => {
      if (bluht(m)) return;
      const id = [...S.mitte, ...S.hoch, ...S.vorn].find(
        e => !schon.has(e) && A(e).zeit.bl.some(([a, b, s = 1]) => s > 0.4 && a <= m + 8 && b >= m - 8)
      );
      if (!id) return;
      schon.add(id);
      if (W.mitte.length > 3 + i) W.mitte[W.mitte.length - 1 - i] = id;
      else W.mitte.push(id);
    });
    return W;
  }

  function beet(P, stil = 'stauden', o = {}) {
    const S = STILE[stil] || STILE.stauden,
      k = o.k || 0,
      F = GBFORM.inhalt(P),
      fein = clamp(sqrt(F / 2600), 0.1, 0.2),
      hin = o.hinten || null,
      K = GBFORM.kasten(P),
      span = hin ? (K[1] - K[0]) * Math.abs(hin[0]) + (K[3] - K[2]) * Math.abs(hin[1]) : 0;
    // the places: scattered points with their distance from the edge
    const O = GBFORM.streu(P, fein, k + 3).map(q => ({ x: q[0], y: q[1], r: q[2], d: GBFORM.abstand(P, q[0], q[1]) }));
    if (!O.length) return { pflanzen: [], steine: [], arten: [] };
    const D = max(0.35, ...O.map(q => q.d)),
      // 0 at the edge … 1 in the middle (or at the back)
      // … where it is seen from one side only: 0 in front, 1 at the back
      seite = q => ((q.x - (K[0] + K[1]) / 2) * hin[0] + (q.y - (K[2] + K[3]) / 2) * hin[1]) / (span || 1) + 0.5,
      tiefe = q => (hin ? clamp(min(1, seite(q) * 1.15), 0, 1) : clamp(q.d / max(0.55, D * 0.92), 0, 1));
    for (const q of O) q.t = tiefe(q);
    const W = wahl(S, F, k),
      out = [],
      // a plant's room: plants of different kinds lean into one another a little
      frei = (x, y, id, f = 1) => {
        const a = abstand(id);
        for (const p of out)
          if (p.g !== -1 && hypot(p.x - x, p.y - y) < (a + abstand(p.art)) * 0.5 * f * (p.art === id ? 1 : 0.86))
            return false;
        return true;
      };
    let gr = 0,
      nr = 0;
    const setz = (id, x, y, g, h = 1) => {
      nr++;
      out.push({
        art: id,
        x,
        y,
        d: GBFORM.abstand(P, x, y),
        h: h * (0.9 + 0.2 * rnd(nr, k + 5)),
        k: round(rnd(nr, k + 7) * 1e6),
        g,
      });
    };
    // how tall a plant may be here: a narrow bed bears no reed two metres high
    const hoechst = 0.6 + D * 1.15;

    // ---- the structure: single tall ones well apart, back from the edge ----
    const st = W.struktur.filter(id => A(id).h * 0.85 <= hoechst),
      nS = st.length ? clamp(round(F / 6), F > 2.2 ? 1 : 0, 7) : 0,
      SP = [];
    for (let i = 0; i < nS; i++) {
      let b = null,
        bw = 0.9;
      for (const q of O) {
        if (q.t < 0.5) continue;
        let w = 1e9;
        for (const p of SP) w = min(w, hypot(p.x - q.x, p.y - q.y));
        w = min(w, 4) * (0.75 + 0.5 * q.r) * (0.7 + 0.3 * q.t);
        if (w > bw && (!SP.length || w > 1.3)) {
          bw = w;
          b = q;
        }
      }
      if (!b) break;
      SP.push(b);
      setz(st[i % st.length], b.x, b.y, gr++);
    }
    // ---- along the edge: groups of one kind, a few plants each, now and then a gap where the next row comes forward ----
    const L = GBFORM.kurve([...P], true, 0.12),
      U = GBFORM.laenge(L, true);
    let s = rnd(1, k + 11) * 0.3,
      i0 = -1,
      rest = 0,
      id = null,
      lauf = 0,
      li = 0;
    while (s < U) {
      if (rest <= 0) {
        i0++;
        id = W.saum[(i0 + floor(rnd(i0, k + 13) * 2)) % W.saum.length];
        rest = [3, 5, 3, 7, 5][floor(rnd(i0, k + 17) * 5)];
        if (U / (abstand(id) * rest) < 2) rest = 3;
        gr++;
      }
      const a = abstand(id) * (0.9 + 0.2 * rnd(s * 10, k + 19));
      while (
        li < L.length &&
        lauf + hypot(L[(li + 1) % L.length][0] - L[li][0], L[(li + 1) % L.length][1] - L[li][1]) < s
      ) {
        lauf += hypot(L[(li + 1) % L.length][0] - L[li][0], L[(li + 1) % L.length][1] - L[li][1]);
        li++;
      }
      if (li >= L.length) break;
      const p = L[li],
        z = L[(li + 1) % L.length],
        l = hypot(z[0] - p[0], z[1] - p[1]) || 1,
        // inwards: half its spread, a little less – it creeps over the edge
        ein = A(id).b * (0.36 + 0.2 * rnd(s * 7, k + 23));
      let nx = -(z[1] - p[1]) / l,
        ny = (z[0] - p[0]) / l;
      if (!GBFORM.drin(P, p[0] + nx * 0.03, p[1] + ny * 0.03)) {
        nx = -nx;
        ny = -ny;
      }
      const x = p[0] + nx * ein,
        y = p[1] + ny * ein,
        // seen from one side only: at the back nothing low stands along the edge
        hint = hin && seite({ x, y }) > 0.72;
      if (!hint && GBFORM.drin(P, x, y) && frei(x, y, id, 0.9) && rnd(s * 13, k + 29) > 0.06) {
        setz(id, x, y, gr);
        rest--;
      }
      s += a;
    }
    gr++;
    // ---- the drifts: centres as far from one another as they can, each with the kind that suits its place ----
    const platz = clamp(sqrt(F / clamp(F / 0.95, 3, 60)), 0.6, 1.3),
      Z = [];
    for (let i = 0; i < 70; i++) {
      let b = null,
        bw = platz * 0.62;
      for (const q of O) {
        if (q.d < 0.2) continue;
        let w = 1e9;
        for (const z of Z) w = min(w, hypot(z.x - q.x, z.y - q.y));
        if (!Z.length) w = 1 + q.r;
        if (w > bw) {
          bw = w;
          b = q;
        }
      }
      if (!b) break;
      const t = b.t + (rnd(i, k + 41) - 0.5) * 0.16,
        r = t > 0.66 ? 'hoch' : t > 0.34 ? 'mitte' : 'vorn',
        nah = Z.filter(z => hypot(z.x - b.x, z.y - b.y) < platz * 1.45).map(z => z.art),
        zahl = e => Z.filter(z => z.art === e).length,
        M = [...W[r], ...(r === 'hoch' ? W.mitte.slice(0, 2) : r === 'vorn' ? W.mitte.slice(-1) : [])].filter(
          e => A(e).h * 0.8 <= hoechst
        );
      const L2 = M.length ? M : W.vorn;
      let art = L2[0],
        aw = 1e9;
      L2.forEach((e, j) => {
        const w = zahl(e) * 1.1 + (nah.includes(e) ? 5 : 0) + j * 0.12 + rnd(i * 17 + j, k + 43) * 0.9;
        if (w < aw) {
          aw = w;
          art = e;
        }
      });
      Z.push({ x: b.x, y: b.y, art, a: rnd(i, k + 47) * PI, g: gr++ });
    }
    // every place belongs to the drift nearest to it – measured longer one way than the other, its rim frayed
    const G = Z.map(() => []);
    for (const q of O) {
      let b = 0,
        bd = 1e9;
      Z.forEach((z, i) => {
        const dx = q.x - z.x,
          dy = q.y - z.y,
          u = dx * Math.cos(z.a) + dy * Math.sin(z.a),
          v = -dx * Math.sin(z.a) + dy * Math.cos(z.a),
          d = hypot(u * 0.72, v * 1.3) + 0.1 * Math.sin(q.x * 6.1 + q.y * 4.3 + z.a * 7);
        if (d < bd) {
          bd = d;
          b = i;
        }
      });
      if (Z.length) G[b].push([bd + q.r * 0.12, q]);
    }
    Z.forEach((z, i) => {
      const L3 = G[i].sort((a, b) => a[0] - b[0]),
        setze = [];
      for (const [, q] of L3) {
        if (q.d < A(z.art).b * 0.3 || !frei(q.x, q.y, z.art)) continue;
        if (setze.some(p => hypot(p.x - q.x, p.y - q.y) < abstand(z.art) * 0.94)) continue;
        setze.push(q);
        if (setze.length >= (A(z.art).b > 0.6 ? 3 : 7)) break;
      }
      // odd numbers: the last of an even group stays out (two of a big kind may stand together)
      if (setze.length > 2 && setze.length % 2 === 0) setze.pop();
      for (const q of setze) setz(z.art, q.x, q.y, z.g);
    });
    // ---- gaps: low ones that cover the ground ----
    const fuell = W.saum.concat(W.vorn).filter(e => A(e).h < 0.45);
    if (fuell.length)
      for (const q of O) {
        if (q.d < 0.16) continue;
        let w = 1e9;
        for (const p of out) w = min(w, hypot(p.x - q.x, p.y - q.y) - A(p.art).b * 0.36);
        if (w < 0.13) continue;
        const nahe = out.reduce(
            (a, p) => (hypot(p.x - q.x, p.y - q.y) < 0.9 && fuell.includes(p.art) ? p.art : a),
            null
          ),
          e = nahe || fuell[floor(q.r * fuell.length) % fuell.length];
        setz(e, q.x, q.y, gr++, 0.86);
      }
    // ---- sprinkled through all of it: light heads on thin stems, in loose handfuls ----
    const nT = round(F * S.streuJe);
    let ti = 0;
    for (let i = 0; i < nT * 3 && ti < nT; i++) {
      const q = O[floor(rnd(i, k + 53) * O.length)],
        e = S.streu[floor(rnd(floor(ti / 4), k + 59) * S.streu.length) % S.streu.length];
      if (q.t < 0.16 || q.d < 0.22) continue;
      if (out.some(p => hypot(p.x - q.x, p.y - q.y) < (p.g === -1 ? 0.22 : 0.09))) continue;
      const g = -1;
      setz(e, q.x, q.y, g);
      ti++;
    }
    return { pflanzen: out, steine: [], arten: [...new Set(out.map(p => p.art))], D };
  }

  // n places along an outline, unevenly spaced: [x, y, the direction outwards]
  function amRand(P, n, k) {
    const S = [0],
      m = P.length;
    for (let i = 1; i <= m; i++) S.push(S[i - 1] + hypot(P[i % m][0] - P[i - 1][0], P[i % m][1] - P[i - 1][1]));
    let j = 0;
    return Array.from({ length: max(0, n) }, (_, i) => {
      const s = ((i + rnd(i, k)) / n) * S[m];
      while (j < m - 1 && S[j + 1] < s) j++;
      const a = P[j],
        b = P[(j + 1) % m],
        l = S[j + 1] - S[j] || 1,
        t = (s - S[j]) / l,
        x = a[0] + (b[0] - a[0]) * t,
        y = a[1] + (b[1] - a[1]) * t;
      let nx = (b[1] - a[1]) / l,
        ny = -(b[0] - a[0]) / l;
      if (GBFORM.drin(P, x + nx * 0.03, y + ny * 0.03)) {
        nx = -nx;
        ny = -ny;
      }
      return [x, y, nx, ny];
    });
  }
  // a meadow: its flowers in clouds – here more of one kind, there more of another –, thinner and thicker places, a lower rim
  function wiese(P, art = 'bunt', o = {}) {
    const M = WIESEN[art] || WIESEN.bunt,
      k = o.k || 0,
      F = GBFORM.inhalt(P),
      ids = Object.keys(M.arten),
      g = ids.map(e => M.arten[e]),
      wo = GBFORM.gruppen(P, g, k + 5),
      je = M.je + M.gras,
      U = GBFORM.laenge(P, true),
      // a large meadow takes fewer to the square metre: at most about 1000 stems, those out in the lawn among them
      dicht = min(1, 1000 / max(1, (F + U * AUS * 0.42) * je)),
      ab = sqrt(1 / (je * dicht)) * 0.92,
      out = [];
    GBFORM.streu(P, ab, k + 3).forEach((q, i) => {
      const [x, y] = q;
      // clouds: thick and thin
      const w =
        0.5 +
        0.28 * Math.sin(x * 0.9 + rnd(1, k) * 6.3) * Math.cos(y * 1.15 + rnd(2, k) * 6.3) +
        0.22 * Math.sin((x + y) * 2.1 + rnd(3, k) * 6.3);
      if (rnd(i, k + 11) > 0.45 + 0.75 * w) return;
      const X = x + (rnd(i, k + 13) - 0.5) * ab * 0.9,
        Y = y + (rnd(i, k + 17) - 0.5) * ab * 0.9;
      const f = GBFORM.abstand(P, X, Y);
      if (f < 0.02) return;
      setz(X, Y, f, i);
    });
    // … and out into the lawn: single stems and flowers a foot beyond the outline, fewer the further out – nobody sees where the seed bag ended
    const nA = round(U * AUS * je * dicht * 0.42);
    amRand(P, nA, k + 61).forEach(([x, y, nx, ny], i) => {
      const a = AUS * Math.pow(rnd(i, k + 67), 1.7);
      setz(x + nx * a, y + ny * a, -a, i + 100000);
    });
    function setz(x, y, d, i) {
      let e;
      // (further out rather the grasses)
      if (rnd(i, k + 19) < M.gras / je + (d < 0 ? 0.12 - d * 0.5 : 0))
        e = rnd(i, k + 23) < 0.62 ? 'w_rispe' : 'w_knaul';
      else if (rnd(i, k + 29) < 0.62) e = ids[wo(x, y)];
      else {
        let a = rnd(i, k + 31),
          j = 0;
        while (j < g.length - 1 && (a -= g[j]) > 0) j++;
        e = ids[j];
      }
      out.push({
        art: e,
        x,
        y,
        d,
        h: 0.82 + 0.36 * rnd(i, k + 37) - 0.24 * (d < 0.5 ? 1 - max(0, d) / 0.5 : 0) + 0.3 * min(0, d),
        k: round(rnd(i, k + 41) * 1e6),
        g: 0,
      });
    }
    // the leafy foot of the sward (not counted among the flowers)
    const ab2 = max(0.4, sqrt(F / 700)),
      boden = GBFORM.streu(P, ab2, k + 47)
        .map((q, i) => ({ q, i, d: GBFORM.abstand(P, q[0], q[1]) }))
        .filter(e => e.d > 0.26 + 0.22 * e.q[2])
        .map(({ q, i, d }) => ({
          art: 'w_boden',
          x: q[0],
          y: q[1],
          d,
          h: (ab2 / 0.4) * (0.75 + 0.4 * q[2]),
          k: i * 7 + 1,
          g: -2,
        }));
    // its rim: small tufts, thinner and thinner, some of them out in the lawn – no line, no arcs
    amRand(P, round((U * 5.5) / max(1, ab2 / 0.45)), k + 71).forEach(([x, y, nx, ny], i) => {
      const a = 0.24 - 0.44 * Math.pow(rnd(i, k + 73), 0.8);
      if (rnd(i, k + 79) < 0.12 - a * 1.6) return;
      boden.push({
        art: 'w_boden',
        x: x - nx * a,
        y: y - ny * a,
        d: a,
        h: 0.3 + 0.26 * rnd(i, k + 83) + 0.5 * max(0, a),
        k: i * 11 + 5,
        g: -2,
      });
    });
    return { pflanzen: out, boden, arten: [...new Set(out.map(p => p.art))] };
  }
  return { beet, wiese, amRand, STILE, WIESEN, AUS, abstand };
})();
if (typeof window !== 'undefined') window.GBPFLANZUNG = GBPFLANZUNG;
