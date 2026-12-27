// ===================== planer: what every ready-made garden has on any property (ENTWSTUECKE, pure) =====================
// The recipes of the generator (gbau/gb_ideen_natur*.js) were made for one plot: long, its gate in the north, a workshop at the far end, no terrace wanted. On a plot of the
// planner (site.belag is there: grund_ideen.js) these stand in for the few that hang on it; the rest of every recipe stays what it is.
//   zugang      a terrace at the garden door – the one of today where there is one –, with something to sit on; what is paved today is known to all that comes later
//   rueckgrat   the main path: from the terrace through the garden, past its main piece, to a seat at the far end; and from the gate to the net where nothing leads in yet
//   tueren      a way to every door that has none
//   quellen, ab where a side path may leave: the new ways, those of today that hang on the gate, the terrace, the gate itself
// X: what gb_ideen_natur.js hands to its own parts, with its ways (weg, zweig) and the loose things of gb_ideen_natur3.js (X.Z3).
import { GBFORM } from '../../gbau/gb_form.js';
export const ENTWSTUECKE = X => {
  const {
      N,
      F,
      clamp,
      r1,
      n360,
      de,
      weit,
      richt,
      kompass,
      inP,
      satz,
      platz,
      ziel,
      legForm,
      passtForm,
      umwelt,
      weg,
      haltFrei,
      BIT,
    } = X,
    { ding, rundplatz, nimm } = X.Z3,
    r2 = p => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100];
  // what one finds on the terrace and at the end of the main path of each garden: the garden's own hand, also where its large pieces have no room
  const TERRASSE = {
      waldgarten: ['holz', 'stamm'], abendgarten: ['platten', 'sessel'], haengematte: ['holz', 'sessel'], duftgarten: ['platten', 'rund', 'kraeuterkisten'],
      bachgarten: ['holz', 'klapp'], waldrandgarten: ['holz', 'stamm'], rosenbogen: ['platten', 'rund', 'fasshortensie'], bienenwiese: ['platten', 'klapp', 'kraeuterkisten'],
      familiengarten: ['platten', 'picknick'], sternengarten: ['holz', 'liege'], tafelgarten: ['platten', 'klapp', 'terrakotta-gruppe'], bauerngarten: ['platten', 'klapp', 'geranien'],
      naturgarten: ['holz', 'klapp'], japanisch: ['holz', 'bank'], modern: ['platten', 'sofa', 'topfpflanze'], landhaus: ['platten', 'rund', 'fasshortensie'],
      selbstversorger: ['platten', 'klapp', 'kraeuterkisten'], mediterran: ['platten', 'rund', 'olive'], wald: ['holz', 'stamm'],
    }, // prettier-ignore
    ENDE = {
      waldgarten: ['stammbank'], abendgarten: ['sz-gartenbank', 'laternen-gruppe'], haengematte: ['haengesessel', 'laterne'], duftgarten: ['sz-gartenbank', 'terrakotta-gruppe'],
      bachgarten: ['sz-gartenbank', 'zinkwannenteich'], waldrandgarten: ['stammbank', 'laterne'], rosenbogen: ['sz-gartenbank', 'fasshortensie'], bienenwiese: ['stammbank', 'insektenhaus'],
      familiengarten: ['stammbank', 'sz-tipi'], sternengarten: ['sonnenliege', 'laterne'], tafelgarten: ['sz-gartenbank', 'laterne'], bauerngarten: ['sz-gartenbank', 'blumenkarre'],
      naturgarten: ['stammbank', 'vogeltraenke'], japanisch: ['steinbank', 'wasserschale'], modern: ['steinbank', 'laterne'], landhaus: ['sz-gartenbank', 'fasshortensie'],
      selbstversorger: ['sz-gartenbank', 'bohnentipi'], mediterran: ['steinbank', 'olive'], wald: ['stammbank', 'vogeltraenke'],
    }; // prettier-ignore
  // (a raster of half a metre may miss a gap of a metre beside the house: then once more with a finer one)
  const suche = (E, von, nach, o) => N.suche(E, von, nach, o) || N.suche(E, von, nach, { ...o, schritt: 0.25 });
  const einheit = (a, b) => {
    const d = weit(a, b) || 1;
    return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
  };
  // ---------------- what is there today ----------------
  function heute(W) {
    if (W.heute) return W.heute;
    const S = W.L.site,
      H = (W.heute = { wege: [], hof: [] });
    for (const w of S.wege || [])
      H.wege.push({ L: w.L, p: w.L, b: w.b, art: 'heute', st: 'heute', belag: w.belag, rand: 'weich', alt: true, muend: false }); // prettier-ignore
    for (const b of S.belag || []) {
      const m = F.mitte(b.P),
        e = {
          it: { typ: 'platz', x: m[0], y: m[1], az: 90, o: {}, st: 'heute', ohne: true },
          its: [],
          art: 'heute',
          typ: 'platten',
          form: b.P,
          o: {},
          poly: b.P,
          cx: m[0],
          cy: m[1],
          rad: Math.max(...b.P.map(p => weit(p, m))),
          klein: true,
          st: 'heute',
          fest: false,
          hof: true,
          alt: b.art,
        };
      H.hof.push(e);
      W.flaechen.push(e);
    }
    // what of it hangs on the gate
    const tor = W.L.tor,
      an = new Set(),
      nah = (a, b) => {
        const wa = a.L ? a : null,
          wb = b.L ? b : null;
        if (wa && wb) return Math.min(...N.gleich(wa.L, 0.5).map(p => N.randD(wb.L, p[0], p[1], true))) < (wa.b + wb.b) / 2 + 0.6; // prettier-ignore
        if (!wa && !wb) return N.nahe(a.poly, b.poly, 0.6);
        const w = wa || wb,
          h = wa ? b : a;
        return N.gleich(w.L, 0.5).some(p => N.aussen(h.poly, p[0], p[1]) < w.b / 2 + 0.6);
      },
      alle = [...H.wege, ...H.hof];
    for (const q of alle)
      if ((q.L ? N.randD(q.L, tor[0], tor[1], true) - q.b / 2 : N.aussen(q.poly, tor[0], tor[1])) < 1.7) an.add(q);
    for (let n = -1; n !== an.size;) {
      n = an.size;
      for (const q of alle) if (!an.has(q) && [...an].some(z => nah(z, q))) an.add(q);
    }
    H.an = an;
    return H;
  }
  // metres to walk over free ground from the garden door (without a house: from the gate) – what is not reached belongs to no garden one looks at from there
  function fern(W) {
    if (W.fern) return W.fern;
    const L = W.L,
      D = new Float32Array(L.n).fill(Infinity),
      zu = BIT.BAUT | BIT.RES | BIT.BACH,
      s = L.haus ? [L.haus.ax, L.haus.ay] : L.tor,
      E = [];
    let k0 = -1,
      b0 = 9;
    for (let y = s[1] - 1.5; y <= s[1] + 1.5; y += 0.5)
      for (let x = s[0] - 1.5; x <= s[0] + 1.5; x += 0.5) {
        const k = L.idx(x, y),
          d = Math.hypot(x - s[0], y - s[1]);
        if (k >= 0 && L.inn[k] && !(L.blk[k] & zu) && d < b0) ((b0 = d), (k0 = k));
      }
    if (k0 < 0) return (W.fern = D);
    D[k0] = 0;
    E[0] = [k0];
    for (let b = 0; b < E.length; b++)
      for (const k of E[b] || []) {
        if (D[k] < b * 0.5 - 1e-6) continue;
        for (const [q, w] of [
          [1, 0.5],
          [-1, 0.5],
          [L.nx, 0.5],
          [-L.nx, 0.5],
          [L.nx + 1, 0.707],
          [L.nx - 1, 0.707],
          [1 - L.nx, 0.707],
          [-1 - L.nx, 0.707],
        ]) {
          // prettier-ignore
          const z = k + q,
            d = D[k] + w;
          if (z < 0 || z >= L.n || !L.inn[z] || L.blk[z] & zu || d >= D[z] - 1e-6) continue;
          D[z] = d;
          (E[Math.floor(d / 0.5)] ||= []).push(z);
        }
      }
    let n = 0,
      eng = 0;
    for (let k = 0; k < L.n; k++)
      if (D[k] < 1e9) {
        n++;
        eng = Math.max(eng, Math.min(L.dG[k], L.dBau[k]));
      }
    W.gross = n / 4; // m² of the garden
    W.breit = 2 * eng; // the widest round place in it
    return (W.fern = D);
  }
  // ---------------- the terrace at the door ----------------
  // a point s metres along the wall from the door (to the right as one looks out) and v metres out into the garden
  function tuerRahmen(d) {
    const u = einheit([d.x, d.y], [d.ax, d.ay]),
      t = [u[1], -u[0]];
    return {
      u,
      t,
      az: n360((Math.atan2(u[0], u[1]) * 180) / Math.PI),
      p: (s, v) => [d.x + t[0] * s + u[0] * v, d.y + t[1] * s + u[1] * v],
      von: p => [(p[0] - d.x) * t[0] + (p[1] - d.y) * t[1], (p[0] - d.x) * u[0] + (p[1] - d.y) * u[1]],
    };
  }
  function terrasse(W) {
    const L = W.L,
      S = L.site,
      d = L.haus,
      O = W.organ;
    if (!d || d.art === 'tor') return null;
    if (W.terrasse && (W.terrasse.e.alt || W.flaechen.includes(W.terrasse.e))) return W.terrasse;
    const R = tuerRahmen(d),
      H = heute(W),
      alt = H.hof.find(e => N.aussen(e.poly, ...R.p(0, 0.7)) < 0.8);
    if (alt) {
      W.terrasse = { e: alt, R, P: alt.poly, alt: true };
      moebliere(W);
      return W.terrasse;
    }
    const E = umwelt(W),
      B = S.buildings.map(b => b.foot),
      A = W.gross || 200,
      soll = A < 70 ? [3.6, 2.4] : A < 160 ? [4.6, 2.9] : A < 500 ? [5.4, 3.3] : A < 1300 ? [6.4, 3.7] : [7.4, 4.1],
      klar = !!O.klar,
      form = (a, b, v) =>
        klar
          ? [[a, 0.05, 1], [b, 0.05, 1], [b, v, 1], [a, v, 1]] // prettier-ignore
          : [[a, 0.05, 1], [b, 0.05, 1], [b, v * 0.62], [b - (b - a) * 0.13, v * 0.94], [(a + b) / 2, v * 1.03], [a + (b - a) * 0.13, v * 0.94], [a, v * 0.62]]; // prettier-ignore
    const frei = (R, P) => {
      const U = N.umriss('platz', P);
      if (U.some(q => E.innen(q[0], q[1]) < 0.12)) return null;
      for (const b of [...S.buildings, ...(S.reserve || [])]) {
        const eigen = inP(R.p(0, -0.2), b.foot);
        if (N.nahe(U, b.foot, eigen ? 0.01 : 0.35)) return null;
      }
      for (const t of S.trees || []) if (N.aussen(U, t[0], t[1]) < 0.55) return null;
      for (const q of S.things || [])
        if (N.nahe(U, [[q[0], q[2]], [q[1], q[2]], [q[1], q[3]], [q[0], q[3]]], 0.05)) return null; // prettier-ignore
      return U;
    };
    // the best one that lies in the frame R (at the door itself, or at another point of a wall: then without a way out of a door)
    const beste = (R, tuer) => {
      // how far the wall runs to both sides; before a shed the place is wider than its wall
      const wand = s => B.some(P => inP(R.p(s, -0.2), P)) && !B.some(P => inP(R.p(s, 0.25), P));
      let s0 = 0,
        s1 = 0,
        best = null;
      while (s0 > -9 && wand(s0 - 0.2)) s0 -= 0.2;
      while (s1 < 9 && wand(s1 + 0.2)) s1 += 0.2;
      if (s1 - s0 < 3.6) ((s0 = Math.min(s0, -1.9)), (s1 = Math.max(s1, 1.9)));
      for (const f of [1, 0.87, 0.75, 0.64, 0.54])
        for (const g of [1, 0.85, 0.72, 0.6, 0.5]) {
          const w = Math.min(soll[0] * f, s1 - s0 - 0.2),
            v = soll[1] * g;
          if (w < 2.1 || v < 1.65 || w * v < 4.4) continue;
          // the door towards one end leaves room for a table beside it
          for (let a = Math.max(s0 + 0.1, 0.75 - w); a <= Math.min(-0.75, s1 - 0.1 - w) + 1e-6; a += 0.25) {
            const P = form(a, a + w, v).map(q => [...r2(R.p(q[0], q[1])), ...(q[2] ? [1] : [])]),
              m = R.p(a + w / 2, v / 2),
              wert = w * v + 0.35 * L.at(L.ab, m[0], m[1]) + (tuer ? 0.5 * Math.abs(a + w / 2) : 0);
            if (best && wert <= best.wert) continue;
            const U = frei(R, P);
            if (U) best = { wert, P, U, R };
          }
        }
      return best;
    };
    let best = beste(R, true);
    if (!best) {
      // no room before the door: at another wall of its house, the nearer the better
      const D = fern(W),
        h = S.buildings.find(b => inP(R.p(0, -0.2), b.foot)),
        Q = h ? h.foot : [];
      for (let i = 0; i < Q.length; i++) {
        const p = Q[i],
          q = Q[(i + 1) % Q.length],
          l = weit(p, q);
        for (let s = 1.2; s <= l - 1.2; s += 1.2) {
          const m = [p[0] + ((q[0] - p[0]) * s) / l, p[1] + ((q[1] - p[1]) * s) / l],
            u = [(q[1] - p[1]) / l, (p[0] - q[0]) / l],
            o = inP([m[0] + u[0] * 0.2, m[1] + u[1] * 0.2], h.foot) ? -1 : 1,
            k = L.idx(m[0] + u[0] * o * 1.3, m[1] + u[1] * o * 1.3);
          if (k < 0 || !(D[k] < 14)) continue;
          const c = beste(tuerRahmen({ x: m[0], y: m[1], ax: m[0] + u[0] * o, ay: m[1] + u[1] * o }), false);
          if (c && (!best || c.wert - 0.8 * D[k] > best.w2)) best = { ...c, w2: c.wert - 0.8 * D[k] };
        }
      }
    }
    if (!best) return null;
    const [belag] = TERRASSE[W.gestalt] || ['platten'],
      e = legForm(W, 'platz', best.P, { belag, rand: belag === 'holz' ? 'weich' : O.platzRand || O.weg.rand || 'weich' }, 'terrasse', { typ: 'platten', hof: true }); // prettier-ignore
    W.terrasse = { e, R: best.R, P: best.U, weg: best.R !== R };
    W.stuecke.push('terrasse');
    moebliere(W);
    return W.terrasse;
  }
  // something to sit on, beside the way from the door into the garden
  function moebliere(W) {
    const T = W.terrasse,
      { R, P } = T,
      [, art, dazu] = TERRASSE[W.gestalt] || ['platten', 'klapp'],
      st = 'terrasse',
      I = P.map(p => R.von(p)),
      K = [Math.min(...I.map(p => p[0])), Math.max(...I.map(p => p[0])), 0, Math.max(...I.map(p => p[1]))];
    // the best middle for something w along the wall and d deep: on the terrace, clear of the way out of the door
    const stelle = (w, d, wert) => {
      let b = null;
      for (let s = K[0] + w / 2 + 0.1; s <= K[1] - w / 2 - 0.1; s += 0.2)
        for (let v = K[2] + d / 2 + 0.12; v <= K[3] - d / 2 - 0.1; v += 0.2) {
          if (!T.weg && Math.abs(s) < w / 2 + 0.55) continue;
          const E = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => R.p(s + (a * w) / 2, v + (c * d) / 2)); // prettier-ignore
          if (!E.every(p => inP(p, P)) || E.some(p => (T.belegt || []).some(q => inP(p, q)))) continue;
          const g = wert(s, v);
          if (!b || g > b.g) b = { s, v, g, E };
        }
      if (b) (T.belegt ||= []).push(b.E);
      return b && R.p(b.s, b.v);
    };
    const mitte = (s, v) => -Math.abs(v - (K[2] + K[3]) / 2) - 0.2 * Math.abs(s),
      wand = (s, v) => -v - 0.1 * Math.abs(s),
      setze = (ids, p, blick, q) => p && ding(W, ids, p[0], p[1], blick, { st, spiel: 0.25, amHaus: true, schief: 3, aufWeg: true, luft: 0.02, ...q }); // prettier-ignore
    const STRAUSS = [['strauss-wiese', 'vase'], 0, 0.08, 0, 0.731],
      GLAS = [['glaeser-licht', 'kerze'], 0.02, -0.16, 0, 0.731];
    let da = null;
    const klapp = () => (da = da || setze(['gartengarnitur'], stelle(1.9, 1.1, mitte), R.az, { auf: [STRAUSS, GLAS] }));
    if (art === 'picknick') da = setze(['picknicktisch'], stelle(3.1, 2.3, mitte), R.az, { auf: [[['strauss-wiese', 'vase'], 0.1, 0, 0, 0.74], [['glaeser-licht', 'kerze'], 0.75, 0.04, 0, 0.74]] }); // prettier-ignore
    if (art === 'rund') {
      const p = stelle(2.5, 2.4, mitte);
      if (p) {
        da = setze(['tisch-rund'], p, R.az, { auf: [[['strauss-wiese', 'vase'], 0.08, 0.04], [['glaeser-licht', 'kerze'], -0.2, -0.12]] }); // prettier-ignore
        const stuhl = [W.organ.stuhl || 'holzstuhl', 'holzstuhl', 'gartenstuhl'];
        if (da)
          for (const a of [45, 135, 225, 315]) {
            const u = richt(R.az + a);
            setze(stuhl, [p[0] + u[0] * 0.95, p[1] + u[1] * 0.95], p, { schief: 8 });
          }
      }
    }
    if (art === 'sessel' || art === 'liege') {
      const ids = art === 'liege' ? ['sonnenliege', 'liegestuhl'] : ['lehnsessel', 'gartenstuhl'],
        tief = art === 'liege' ? 2 : 1.1,
        p = stelle(2.3, tief, (s, v) => mitte(s, v) - 0.3 * v);
      if (p) {
        const q = s => [p[0] + R.t[0] * s, p[1] + R.t[1] * s];
        da = setze(ids, q(-0.75), R.az);
        setze(ids, q(0.75), R.az);
        setze(['beistelltisch', 'hocker'], q(0), R.az, { auf: [[['glaeser-licht', 'kerze'], 0.1, 0], [['becher'], -0.12, 0.06]] }); // prettier-ignore
      }
    }
    if (art === 'sofa') {
      const p = stelle(1.7, 1.7, wand);
      if (p) {
        const q = v => [p[0] + R.u[0] * v, p[1] + R.u[1] * v];
        da = setze(['sofa-klein', 'bank'], q(-0.4), R.az);
        setze(['tisch-niedrig'], q(0.55), R.az, { auf: [[['glaeser-licht', 'kerze'], 0.1, 0]] });
      }
    }
    if (art === 'stamm' || art === 'bank') {
      const p = stelle(2, 1.4, wand);
      if (p) {
        const q = v => [p[0] + R.u[0] * v, p[1] + R.u[1] * v];
        da = setze(art === 'stamm' ? ['stammbank', 'bank'] : ['sz-gartenbank', 'bank'], q(-0.35), R.az, { auf: [[['kissen-decke'], -0.45, 0, 0, 'sitz']] }); // prettier-ignore
        setze(['baumscheibe', 'beistelltisch'], q(0.35), R.az, { auf: [[['glaeser-licht', 'kerze'], 0, 0]] });
      }
    }
    if (!da) klapp();
    if (!da) da = setze(['bank', 'holzstuhl'], stelle(1.3, 0.6, wand), R.az);
    if (!da) da = setze(['gartenstuhl', 'holzstuhl'], stelle(0.7, 0.7, wand), R.az);
    if (dazu) {
      const m = nimm([dazu]) && X.DINGE.byId.get(dazu).mass;
      if (m)
        setze(
          [dazu],
          stelle(m[0] + 0.1, m[2] + 0.1, (s, v) => Math.abs(s) - 0.6 * v),
          R.az
        );
    }
    T.sitz = da;
    if (da) {
      W.sitzE = W.sitzE || { e: T.e, hof: T.e };
      satz(W, 6.5, `${T.weg ? 'Am Haus' : 'Vor der Tür'} ${T.alt ? 'wird die Terrasse von heute zum Platz' : 'liegt eine Terrasse'} mit ${{ picknick: 'einem langen Picknicktisch', rund: 'einem runden Tisch', sessel: 'zwei Sesseln', liege: 'zwei Liegen', sofa: 'einem Sofa', stamm: 'einer Bank am Haus', bank: 'einer Bank am Haus' }[art] || 'einem Tisch für zwei'}.`); // prettier-ignore
    }
  }
  // ---------------- the end of the main path ----------------
  function endplatz(W) {
    if (W.ende && W.flaechen.includes(W.ende.e)) return W.ende;
    const L = W.L,
      D = fern(W),
      O = W.organ,
      S = L.site,
      [bank, dazu] = ENDE[W.gestalt] || ['sz-gartenbank'],
      A = W.ankerE,
      Ew = umwelt(W);
    let dMax = 0,
      abMax = 0.1;
    for (let k = 0; k < L.n; k++)
      if (D[k] < 1e9 && !L.blk[k] && L.dG[k] > 1.2) {
        dMax = Math.max(dMax, D[k]);
        abMax = Math.max(abMax, L.ab[k]);
      }
    if (dMax < 5) return null;
    for (const r of W.gross < 110 ? [1.2, 1.05] : W.gross < 400 ? [1.6, 1.3, 1.1] : [2, 1.7, 1.4, 1.2]) {
      const cand = [];
      for (let k = 0; k < L.n; k++) {
        if (!(D[k] < 1e9) || L.blk[k] || L.dG[k] < r + 0.75 || L.dBau[k] < r + 0.5) continue;
        if (D[k] < Math.max(4.5, dMax * 0.45)) continue;
        const x = L.cx(k),
          y = L.cy(k);
        if (Ew.klar(x, y) < r + 0.3 || Ew.bach(x, y) < r + 10.2) continue;
        if (A && weit([x, y], [A.cx, A.cy]) < A.rad + r + 2.5) continue;
        cand.push({
          x,
          y,
          w:
            D[k] / dMax +
            0.55 * (L.ab[k] / abMax) +
            0.2 * L.ruhe[k] -
            (L.hang ? 2.5 * L.hang[k] : 0) -
            0.05 * Math.abs(L.dG[k] - r - 1.6) -
            (L.krD[k] < -0.3 ? 0.1 : 0) +
            0.06 * W.R(),
        });
      }
      cand.sort((a, b) => b.w - a.w);
      for (const c of cand.slice(0, 40)) {
        const zur = L.haus ? [L.haus.ax, L.haus.ay] : L.tor,
          belag = O.platz || 'kies',
          e = rundplatz(W, [c.x, c.y], 2 * r, 2 * r - 0.25, 0, { belag, rand: O.platzRand || O.weg.rand || 'weich' }, 'endplatz', { luft: 0.25, rand: 0.6, pfadOk: true }); // prettier-ignore
        if (!e) continue;
        const m = [e.cx, e.cy],
          her = kompass(m, zur);
        // the bench with its back to the border, it looks along the path one came – a little towards the evening sun
        const back = richt(her + 180),
          p = [m[0] + back[0] * (r - 0.55), m[1] + back[1] * (r - 0.55)],
          b = ding(W, [bank, 'stammbank', 'bank'], p[0], p[1], her, { st: 'endplatz', spiel: 0.4, aufWeg: true });
        if (!b) {
          W.flaechen.splice(W.flaechen.indexOf(e), 1);
          for (const it of e.its) W.items.splice(W.items.indexOf(it), 1);
          W.E = null;
          continue;
        }
        if (bank === 'sonnenliege') {
          const s = richt(her + 90);
          ding(W, ['sonnenliege'], p[0] + s[0] * 1, p[1] + s[1] * 1, her, { st: 'endplatz', spiel: 0.3, aufWeg: true });
        }
        if (dazu)
          for (const a of [110, 250, 130, 230, 90, 270]) {
            const u = richt(her + a);
            if (ding(W, [dazu], m[0] + u[0] * (r + 0.1), m[1] + u[1] * (r + 0.1), m, { st: 'endplatz', spiel: 0.6 }))
              break;
          }
        W.stuecke.push('endplatz');
        W.ende = { e, m, r, bank: b, ab: L.at(L.ab, m[0], m[1]), d: D[L.idx(c.x, c.y)] };
        ziel(W, m, 2, r + 0.4);
        satz(W, 5.5, () => `Der Hauptweg endet nach etwa ${de(W.ende.d, 0)} m an einer Bank, die ${W.ende.ab >= 1.5 ? `im Juni noch ${de(W.ende.ab, 0)} Stunden Abendsonne hat und ` : ''}zurück ${L.haus ? 'zum Haus' : 'in den Garten'} schaut.`); // prettier-ignore
        return W.ende;
      }
    }
    void S;
    return null;
  }
  // ---------------- the ways ----------------
  const breite = W => {
    const b = W.organ.weg.b;
    return W.breit < 7 ? Math.min(b, 0.9) : W.breit < 11 ? Math.min(b, 1.1) : b;
  };
  function zugang(W) {
    W.E = W.wegD = null;
    W.gang = new Uint8Array(W.L.n);
    // (a row of lamps on one rail is for level ground)
    const eben = q => q && { ...q, weg: (q.weg || []).filter(id => id !== 'wegleuchten') };
    if (W.L.site.boden && W.organ.licht !== W.eben) {
      W.organ = { ...W.organ, licht: (W.eben = eben(W.organ.licht)), abend: eben(W.organ.abend) };
    }
    heute(W);
    fern(W);
    terrasse(W);
    // the way in keeps its room before the large pieces come
    const r = herein(W, umwelt(W), 0.9);
    if (r) haltFrei(W, { L: r, b: 0.9 });
  }
  // where a new way may begin: [{ L, b }] ways, [{ P }] edges of hard ground, the gate
  function quellen(W) {
    const H = heute(W),
      T = W.terrasse,
      Q = [];
    for (const k of W.wege || []) if (!k.alt || H.an.has(k)) Q.push(k.L);
    for (const q of H.an) if (!q.L) Q.push([...q.poly, q.poly[0]]);
    if (T && !H.an.has(T.e)) Q.push(vorn(T));
    for (const e of W.flaechen)
      if (e.hof && !e.alt && e !== (T && T.e) && (W.wege || []).some(k => !k.alt && inP(k.L[k.L.length - 1], e.poly))) Q.push(N.gleich([...e.poly, e.poly[0]], 0.4)); // prettier-ignore
    if (W.torAn !== false) Q.push([torIn(W)]);
    return Q;
  }
  // the edge of the terrace towards the garden, a little inside
  const vorn = T => {
    const U = N.gleich([...T.P, T.P[0]], 0.4).filter(p => T.R.von(p)[1] > 0.9);
    return U.length > 1 ? U : [T.R.p(0, 1)];
  };
  const torIn = W => {
    const t = W.L.tor,
      E = umwelt(W);
    let b = null;
    for (let a = 0; a < 360; a += 15)
      for (const r of [0.5, 0.8, 1.1]) {
        const u = richt(a),
          p = [t[0] + u[0] * r, t[1] + u[1] * r],
          k = E.klar(p[0], p[1]);
        if (!b || k > b.k + 0.05) b = { k, p };
      }
    return b.p;
  };
  // what a side path leaves from: a way (then it forks off like a branch), or an edge (then it simply begins)
  function ab(W, p) {
    let v = null,
      d = 0.75;
    // (from the edge of a place it goes on by itself)
    if (W.flaechen.some(e => e.hof && Math.abs(N.aussen(e.poly, p[0], p[1])) < 0.3)) return null;
    for (const k of W.wege || []) {
      const l = N.lot(k.L, p),
        q = l.d - (k.alt ? k.b / 2 - 0.2 : 0);
      if (q < d) ((d = q), (v = k));
    }
    return v;
  }
  // the line of the way in: from the gate or what hangs on it to the terrace, or to a point of the main path; null where the terrace hangs on it already
  function herein(W, E, b, an) {
    const H = heute(W),
      T = W.terrasse;
    if (!T) return null;
    if ([...H.an].some(q => q === T.e || (q.L ? N.gleich(q.L, 0.5).some(p => N.aussen(T.P, p[0], p[1]) < q.b / 2 + 0.7) : N.nahe(q.poly, T.P, 0.7)))) return null; // prettier-ignore
    const S = T.P.map(p => T.R.von(p)[0]),
      von = [...[...H.an].map(q => (q.L ? N.gleich(q.L, 0.4) : N.gleich([...q.poly, q.poly[0]], 0.4))), [torIn(W)]],
      ziele = [T.R.p((Math.min(...S) + Math.max(...S)) / 2, 1.4)];
    if (an) for (const s of [0.2, 0.4, 0.6, 0.8]) ziele.push(N.bei(an.L, F.laenge(an.L) * s).p);
    let r = null;
    for (const p of ziele) {
      const q = (r ? N.suche : suche)(E, von, p, { b: Math.min(b, 1.2), pfad: 0.3 });
      if (q && (!r || F.laenge(q) < F.laenge(r) - 0.5)) r = q;
    }
    if (!r) return null;
    // (it ends at the edge of the terrace, not under its table)
    const i = r.findIndex(p => N.aussen(T.P, p[0], p[1]) < -0.35);
    if (i > 0) r = r.slice(0, i + 1);
    return F.laenge(r) > 1.2 ? r : null;
  }
  function rueckgrat(W) {
    const L = W.L,
      O = W.organ,
      b = breite(W);
    W.wege = [];
    W.E = W.wegD = null;
    if (!W.gang) W.gang = new Uint8Array(L.n);
    W.G = { tor: 0 };
    const H = heute(W),
      T = terrasse(W);
    fern(W);
    const Z = endplatz(W),
      E = umwelt(W),
      alt = H.wege.slice().sort((p, q) => H.an.has(q) - H.an.has(p) || F.laenge(q.L) - F.laenge(p.L));
    // the ways of today are ways like the others: beds lie along them, side paths leave them
    const mitAlt = () => {
      for (const k of alt)
        if (!W.wege.includes(k)) {
          k.L = N.gleich(k.L, 0.4);
          W.wege.push(k);
          haltFrei(W, k);
        }
    };
    if (Z) {
      // where a way of today goes on into the garden the new one leaves it, instead of running beside it
      const g = (v, ziel) => {
          const r = N.suche(E, v, ziel, { b, pfad: 0.2 });
          return r ? F.laenge(r) : 1e9;
        },
        A = alt.filter(k => H.an.has(k)),
        lt = g([T ? vorn(T) : [torIn(W)]], Z.m);
      if (
        A.length &&
        g(
          A.map(k => k.L),
          Z.m
        ) <
          0.55 * lt
      ) {
        mitAlt();
        X.zweig(W, Z.m, { hof: Z.e.poly, art: 'haupt', b, max: 70, st: 'haupt' });
      } else hauptweg(W, E, b, T, Z);
    }
    // … and one comes in: from the gate, or a way of today that hangs on it, to the terrace or the main path that begins there – whichever is nearer
    W.torAn = true;
    const r = herein(
      W,
      umwelt(W),
      b,
      W.wege.find(k => k.st === 'haupt' && !k.von)
    );
    if (r) {
      const bz = Math.min(b, 1.2),
        k = N.kurs(umwelt(W), r, { b: bz, weit: 0.35, welle: 8, ruhe: 30, k: Math.floor(W.R() * 999) });
      if (k) weg(W, k, 'haupt', 'zuweg');
    }
    mitAlt();
    // (the first way is the garden's main one: beds and arches ask for it)
    const neu = W.wege.find(k => k.st === 'haupt');
    if (!neu || F.laenge(neu.L) < 6) W.wege.sort((p, q) => F.laenge(q.L) * (H.an.has(q) || !q.alt) - F.laenge(p.L) * (H.an.has(p) || !p.alt)); // prettier-ignore
    if (W.wege[0] && W.wege[0].alt) W.wege[0].art = 'haupt';
    return W.wege.length > 0;
  }
  // from the terrace to the seat at the far end; it passes the garden's main piece and swings to one side and the other where there is room
  function hauptweg(W, E, b, T, Z) {
    const O = W.organ,
      A = W.ankerE,
      von = T ? vorn(T) : [torIn(W)],
      ziel = [Z.m[0], Z.m[1]],
      s = (v, n) => N.suche(E, v, n, { b, pfad: 0.5 }),
      g0 = s([von], ziel);
    if (!g0) return false;
    const l0 = F.laenge(g0),
      via = [];
    let vz = 0,
      sa = null;
    if (A && A !== Z.e) {
      const f = N.lot(g0, [A.cx, A.cy]),
        u = f.d > 0.5 ? einheit([A.cx, A.cy], f.p) : richt(kompass(g0[0], ziel) + 90),
        r = A.rad * 0.82 + b / 2 + 1.1;
      if (f.d < r + 5 && f.s > 2 && f.s < l0 - 2) {
        const p = [A.cx + u[0] * r, A.cy + u[1] * r];
        if (E.klar(p[0], p[1]) > b / 2 + 0.3) {
          via.push(p);
          const t = N.bei(g0, f.s).v;
          vz = Math.sign(t[0] * u[1] - t[1] * u[0]) || 1;
          sa = f.s;
        }
      }
    }
    const h0 = Math.min(O.bogen ?? 3.2, W.breit * 0.24),
      n = l0 > 26 ? 2 : l0 > 9 ? 1 : 0;
    for (let i = 0; i < n; i++) {
      const at = (l0 * (i + 0.35 + 0.35 * W.R())) / n;
      if (sa !== null && Math.abs(at - sa) < 8) continue;
      const q = N.bei(g0, at),
        seite = vz ? -vz : W.R() < 0.5 ? -1 : 1,
        h = h0 * (0.7 + 0.6 * W.R());
      for (const f of [1, 0.7, 0.4, -0.5]) {
        const p = [q.p[0] - q.v[1] * seite * h * f, q.p[1] + q.v[0] * seite * h * f];
        if (E.klar(p[0], p[1]) > b / 2 + 0.8 && E.innen(p[0], p[1]) > Math.min(2.4, W.breit * 0.22)) {
          via.push(p);
          vz = seite * Math.sign(f);
          break;
        }
      }
    }
    via.sort((a, c) => N.lot(g0, a).s - N.lot(g0, c).s);
    const nr = Math.floor(W.R() * 1000),
      breit = b / 2 + 0.008;
    let k = null,
      luft = -1;
    for (let m = via.length; m >= -1 && luft < breit; m--) {
      const P = [null, ...via.slice(0, Math.max(0, m)), ziel];
      let R = m < 0 ? g0 : null;
      for (let i = 0; m >= 0 && i + 1 < P.length; i++) {
        const t = s(i ? [P[i]] : [von], P[i + 1]);
        if (!t) {
          R = null;
          break;
        }
        R = R ? [...R, ...t.slice(1)] : t;
      }
      if (!R || (m >= 0 && F.laenge(R) > l0 * 1.3 + 2)) continue;
      // it ends inside the edge of the place, and it leaves the terrace straight (drawn from its end, so the last metre is the first)
      const bis = R.findIndex(p => weit(p, Z.m) < Z.r - 0.35);
      if (bis > 0) R = R.slice(0, bis + 1);
      for (const f of [1, 0.5, 0]) {
        const t = N.kurs(E, R.slice().reverse(), { b, weit: (O.schwung ?? 0.7) * f * clamp(W.breit / 12, 0.35, 1), welle: O.welle ?? 9, ruhe: 46, k: nr, ende: T ? T.R.u.map(v => -v) : undefined }), // prettier-ignore
          q = t ? N.platz(E, t.L) : -1;
        if (q > luft + 0.004) ((luft = q), (k = t));
        if (luft >= breit) break;
      }
    }
    if (!k) return false;
    k.p = k.p.slice().reverse();
    k.L = k.L.slice().reverse();
    weg(W, k, 'haupt', 'haupt');
    return true;
  }
  // a bench where the sun is longest in the evening, if no seat of the garden has it
  function abendbank(W) {
    const L = W.L,
      D = fern(W),
      sitz = it =>
        it.typ === 'ding' &&
        it.o.moebel &&
        /bank|sessel|liege|stuhl|tisch|garnitur|tafel|matte|sofa/.test(it.o.moebel[0].d),
      hat = Math.max(0, ...W.items.filter(sitz).map(it => L.at(L.ab, it.x, it.y))),
      K = [];
    let best = 0;
    for (let k = 0; k < L.n; k++)
      if (D[k] < 1e9 && !L.blk[k] && L.dG[k] > 1 && L.dBau[k] > 0.8) (K.push(k), (best = Math.max(best, L.ab[k])));
    if (hat >= Math.min(2.4, best * 0.66)) return;
    K.sort((a, b) => L.ab[b] - L.ab[a] || L.ruhe[b] - L.ruhe[a]);
    for (let i = 0; i < K.length && L.ab[K[i]] > best * 0.75; i += 3) {
      const p = [L.cx(K[i]), L.cy(K[i])];
      if (
        ding(W, [(ENDE[W.gestalt] || [])[0] || 'sz-gartenbank', 'stammbank', 'bank'], p[0], p[1], 285, {
          st: 'abendbank',
          spiel: 0.5,
        })
      ) {
        satz(W, 5.4, `Eine Bank steht dort, wo die Sonne im Juni am Abend noch ${de(L.ab[K[i]], 0)} Stunden scheint.`);
        return;
      }
    }
  }
  // a way to every door that has none; the gate of a garage has its drive or none
  function tueren(W) {
    abendbank(W);
    for (const d of W.L.site.doors || []) {
      if (d.art === 'tor') continue;
      const v = [d.x - d.ax, d.y - d.ay],
        l = Math.hypot(v[0], v[1]) || 1,
        p = [d.ax + v[0] * 0.55, d.ay + v[1] * 0.55];
      if (W.terrasse && N.aussen(W.terrasse.P, p[0], p[1]) < 0.4) continue;
      if ([...heute(W).an].some(q => (q.L ? N.randD(q.L, p[0], p[1], true) - q.b / 2 : N.aussen(q.poly, p[0], p[1])) < 0.6)) continue; // prettier-ignore
      X.zweig(W, p, { ende: [v[0] / l, v[1] / l], max: 70, pfad: 0.6, st: 'tuer' });
    }
  }
  // ---------------- the pond of today ----------------
  // a seat at its shore that looks over the water, damp beds along the rest of it: a garden that would dig a pond has one already
  function ufer(W) {
    const L = W.L,
      D = fern(W),
      T = (L.site.reserve || []).filter(r => r.foot.length > 2 && r.foot.some(p => [0, 90, 180, 270].some(a => { const u = richt(a), k = L.idx(p[0] + u[0] * 1.2, p[1] + u[1] * 1.2); return k >= 0 && D[k] < 1e9; }))); // prettier-ignore
    if (!T.length) return false;
    const P = T.sort((a, b) => Math.abs(F.inhalt(b.foot)) - Math.abs(F.inhalt(a.foot)))[0].foot,
      m = F.mitte(P),
      R = Math.max(...P.map(p => weit(p, m))),
      // where the shore lies in the compass direction a from the middle, and `aus` metres outside it
      rand = (a, aus = 0) => {
        const u = richt(a);
        let t = 0.2;
        while (t < R + 1 && inP([m[0] + u[0] * t, m[1] + u[1] * t], P)) t += 0.1;
        return [m[0] + u[0] * (t + aus), m[1] + u[1] * (t + aus)];
      },
      st = 'teichplatz',
      O = W.organ,
      zum = L.haus ? [L.haus.ax, L.haus.ay] : L.tor;
    let S = null;
    for (const r of W.gross < 400 ? [1.3, 1.1] : [1.7, 1.4, 1.15]) {
      const C = [];
      for (let a = 0; a < 360; a += 12) {
        const c = rand(a, r + 0.3),
          k = L.idx(c[0], c[1]);
        if (k < 0 || !(D[k] < 1e9)) continue;
        C.push({ a, c, w: 0.5 * L.ab[k] + 0.6 * L.ruhe[k] - 0.03 * weit(c, zum) + 0.1 * W.R() });
      }
      C.sort((p, q) => q.w - p.w);
      for (const c of C) {
        const e = rundplatz(W, c.c, 2 * r, 2 * r - 0.2, 0, { belag: O.platz || 'splitt', rand: O.platzRand || 'weich' }, st, { luft: 0.25, rand: 0.7 }); // prettier-ignore
        if (!e) continue;
        const u = richt(c.a),
          b = ding(W, [(ENDE[W.gestalt] || [])[0] === 'steinbank' ? 'steinbank' : 'sz-gartenbank', 'bank'], e.cx + u[0] * (r - 0.6), e.cy + u[1] * (r - 0.6), m, { st, spiel: 0.4, aufWeg: true }); // prettier-ignore
        S = { e, a: c.a, r, b };
        break;
      }
      if (S) break;
    }
    // damp beds along the shore, a gap between them for the view
    let m2 = 0;
    const halb = S ? ((Math.atan2(S.r + 0.7, weit(rand(S.a), m)) * 180) / Math.PI) * 1.05 : 0;
    for (const [von, bis] of S
      ? [
          [S.a + halb, S.a + halb + 95],
          [S.a - halb - 95, S.a - halb],
          [S.a + 150, S.a + 215],
        ]
      : [
          [20, 110],
          [200, 290],
        ])
      // prettier-ignore
      for (const [f, tief] of [[1, 1.5], [0.8, 1.3], [0.6, 1.1]]) { // prettier-ignore
        const mi = (von + bis) / 2,
          h = ((bis - von) / 2) * f,
          n = Math.max(4, Math.round((h * 2 * R * 0.0175) / 0.9)),
          innen = [],
          aussen = [];
        for (let i = 0; i <= n; i++) {
          const a = mi - h + (2 * h * i) / n,
            t = tief * (0.35 + 0.65 * Math.sin((Math.PI * i) / n)) * (0.85 + 0.25 * F.rnd(i, W.seed));
          innen.push(r2(rand(a, 0.22)));
          aussen.push(r2(rand(a, 0.22 + t)));
        }
        const B = [...innen, ...aussen.reverse()],
          U = N.umriss('beet', B);
        if (F.inhalt(U) === 0 || F.kreuzt(U) || !passtForm(W, 'stauden', U, { fuge: 0.05, luft: 0.25, rand: 0.6, gangOk: false })) continue; // prettier-ignore
        const e = legForm(W, 'beet', B, { pflanzung: 'feucht', rand: 'weich' }, st);
        m2 += Math.abs(F.inhalt(e.poly));
        break;
      }
    if (!S && !m2) return false;
    W.stuecke.push(st);
    const E = { cx: m[0], cy: m[1], rad: R + 0.4 };
    platz(W, st, S ? S.e : E, null);
    W.ankerE = W.ankerE || E;
    if (S) ziel(W, [S.e.cx, S.e.cy], 2, 2);
    satz(W, 8, `Dein Teich bleibt und wird zum Mittelpunkt: ${S ? 'eine Bank am Ufer schaut übers Wasser' : 'er bekommt ein bepflanztes Ufer'}${S && m2 ? `, ringsum wachsen auf ${de(m2, 0)} m² Iris, Blutweiderich und Taglilien` : ''}.`); // prettier-ignore
    return true;
  }
  // ---------------- a garden too small for the large pieces ----------------
  // fewer than 140 m² or nowhere seven metres wide: the terrace, one path, a seat at its end – and what makes it this garden and no other in a small form; beds along both
  // sides, the middle stays open
  const KLEINES = {
    waldgarten: [['erdbeerturm'], ['kraeuterkisten']], abendgarten: [['laternen-gruppe'], ['glaeser-licht']], haengematte: [['haengematte']], duftgarten: [['sz-kraeuterspirale'], ['kraeuterkisten']],
    bachgarten: [['vogeltraenke'], ['sz-pilzstaemme']], waldrandgarten: [['sz-totholz'], ['vogeltraenke']], rosenbogen: [['rosenbogen-alt'], ['fasshortensie']], bienenwiese: [['vogeltraenke'], ['sz-totholz']],
    familiengarten: [['@sandkasten'], ['sonnenblumen-eimer']], sternengarten: [['sz-fernrohr']], tafelgarten: [['tomatendach', 'erdbeerturm'], ['kraeuterkisten']], bauerngarten: [['sonnenblumen-eimer'], ['stiefelblumen']],
    naturgarten: [['sz-totholz'], ['insektenhaus']], japanisch: [['steinbank'], ['laterne']], modern: [['pflanzkasten-hoch'], ['pflanzkasten-hoch']], landhaus: [['fasshortensie'], ['vogeltraenke']],
    selbstversorger: [['@hochbeet'], ['@hochbeet'], ['tomatendach']], mediterran: [['zitrone'], ['terrakotta-gruppe'], ['feige']], wald: [['sz-hackklotz'], ['sz-totholz']],
  }; // prettier-ignore
  const klein = W => (fern(W), W.gross < 140 || W.breit < 7);
  // (which pieces of the list are asked for at all)
  const kleinListe = (W, liste) =>
    klein(W)
      ? {
          vor: ['kleinform', 'gehoelz'],
          nach: ['randbeete', 'sitzbeet', 'wegbeete', ...liste.nach.filter(id => ['wiesen', 'lichterweg', 'ecken', 'abendlicht'].includes(id))], // prettier-ignore
        }
      : liste;
  function kleinform(W) {
    const st = 'kleinform',
      D = fern(W),
      L = W.L,
      H = W.wege && W.wege[0],
      da = [];
    for (const [id] of KLEINES[W.gestalt] || []) {
      const typ = id[0] === '@' ? id.slice(1) : null,
        d = typ ? null : nimm([id]) && X.DINGE.byId.get(id);
      if (!typ && !d) continue;
      const wert = (x, y) => {
        const k = L.idx(x, y);
        if (k < 0 || !(D[k] < 1e9)) return -Infinity;
        const w = H ? N.wegRand(H, x, y) : 1.5;
        return -0.5 * Math.abs(w - (typ ? 1.1 : 0.4 + Math.min(d.mass[0], d.mass[2]) / 2)) + 0.12 * L.s6[k] - Math.max(0, ...da.map(q => 2.4 - weit(q, [x, y]))); // prettier-ignore
      };
      if (typ) {
        // (beside the way, its long side along it)
        const v = H ? N.bei(H.L, F.laenge(H.L) / 2).v : [0, 1],
          az = n360(kompass([0, 0], v)),
          e = X.setz(
            W,
            typ,
            typ === 'sandkasten' ? { w: 1.4, d: 1.4 } : {},
            { az: [az, n360(az + 90)], schritt: 0.5, nimm: 1, nahOk: 0.3, wert },
            st
          );
        if (e) da.push([e.cx, e.cy]);
        continue;
      }
      const C = [];
      for (let k = 0; k < L.n; k++) if (D[k] < 1e9 && !L.blk[k] && L.dG[k] > 0.6) C.push({ p: [L.cx(k), L.cy(k)], w: wert(L.cx(k), L.cy(k)) }); // prettier-ignore
      C.sort((a, b) => b.w - a.w);
      for (const c of C.slice(0, 60)) {
        const blick = H ? N.lot(H.L, c.p).p : L.haus ? [L.haus.ax, L.haus.ay] : L.tor,
          e = ding(W, [id], c.p[0], c.p[1], blick, { st, spiel: 0.25 });
        if (!e) continue;
        da.push([e.cx, e.cy]);
        break;
      }
    }
    if (!da.length) return false;
    W.stuecke.push(st);
    return true;
  }
  // beds along the border, waist-deep, in soft waves; gaps where one looks or walks
  function randbeete(W) {
    const L = W.L,
      D = fern(W),
      O = W.organ,
      gr = X.beetGrund(W, null, 0.75),
      phase = W.seed * 0.37,
      tief = (x, y) => (W.breit < 5 ? 1 : 1.3) * (O.beetTief ?? 1) * (0.92 + 0.18 * Math.sin(x * 0.9 + phase) + 0.14 * Math.sin(y * 0.75 - phase)), // prettier-ignore
      E = umwelt(W),
      f = (x, y) => Math.min(gr(x, y) - 0.02, tief(x, y) - E.innen(x, y) + 0.3),
      gelegt = [],
      C = [];
    for (let k = 0; k < L.n; k++) {
      if (!(D[k] < 1e9) || L.blk[k] & (BIT.WEG | BIT.STAMM) || L.dG[k] > 1.2 || L.dG[k] < 0.6) continue;
      const x = L.cx(k),
        y = L.cy(k);
      if (f(x, y) > 0.05) C.push({ x, y, w: 0.1 * L.s6[k] + 0.3 * Math.min(1, f(x, y)) + 0.5 * F.rnd(k, W.seed) });
    }
    C.sort((a, b) => b.w - a.w);
    let m2 = 0;
    for (const c of C) {
      if (gelegt.length >= 6 || m2 > 0.3 * W.gross) break;
      if (gelegt.some(g => weit([c.x, c.y], g.c) < 4.6 || N.aussen(g.e.poly, c.x, c.y) < 0.9)) continue;
      const R = 2.3 + 0.8 * F.rnd(gelegt.length, W.seed + 9),
        P = N.form((x, y) => N.smin(f(x, y), R - Math.hypot(x - c.x, y - c.y), 0.4), [c.x - R - 0.6, c.x + R + 0.6, c.y - R - 0.6, c.y + R + 0.6], { q: 0.25, min: 1.5, tol: 0.08, weich: 5, darf: gr }); // prettier-ignore
      if (!P || P.length < 4) continue;
      const U = N.umriss('beet', P);
      if (Math.abs(F.inhalt(U)) < 1.5 || F.kreuzt(U) || !passtForm(W, 'stauden', U, { gangOk: true, fuge: 0.03, luft: 0.15, rand: 0.22 })) continue; // prettier-ignore
      const m = F.mitte(U),
        e = legForm(W, 'beet', P, { pflanzung: X.pflanzungFuer(W, m), rand: O.beetRand || 'weich' }, 'randbeete');
      gelegt.push({ e, c: [c.x, c.y] });
      m2 += Math.abs(F.inhalt(e.poly));
    }
    if (!gelegt.length) return false;
    W.stuecke.push('randbeete');
    satz(W, 6, `${gelegt.length === 1 ? 'Ein Beet zieht' : `${gelegt.length} Beete ziehen`} sich in weichen Wellen an der Grenze entlang (${de(m2, 0)} m²), die Mitte bleibt frei: So wirkt der Garten breiter, als er ist.`); // prettier-ignore
    return true;
  }
  const NAME = {
    kies: 'Kiesweg',
    splitt: 'Splittweg',
    mulch: 'Weg aus Rindenmulch',
    platten: 'Weg aus Naturstein',
    bohlen: 'Bohlenweg',
  };
  const wegSatz = W =>
    W.wege && W.wege.length && W.wege[0].st === 'haupt'
      ? `Ein ${NAME[W.organ.weg.belag] || 'Weg'} schwingt ${W.terrasse ? 'von der Terrasse' : 'vom Tor'} durch den Garten bis zur Bank am Ende, schmalere Wege zweigen zu Türen und Plätzen ab (neu: ${W.wegLang} m).`
      : `${W.wegLang} m neue Wege verbinden Tor, Türen und Plätze.`;
  const STUECK = {
    // (the recipe that would dig one: only where there is none)
    teichplatz: alt => W => ((W.L.site.reserve || []).length ? ufer(W) : alt(W)),
    kleinform: () => kleinform,
    randbeete: () => randbeete,
  };
  void GBFORM;
  void r1;
  return {
    heute,
    fern,
    terrasse,
    endplatz,
    zugang,
    rueckgrat,
    quellen,
    suche,
    ab,
    tueren,
    wegSatz,
    torIn,
    kleinListe,
    STUECK,
  };
};
