// ===================== a brook of one's own on a slope (GBHANGBACH, pure) =====================
// Drawn as one line from its spring downhill (frei: 'linie', gb_form.js). It runs in level basins from stone to stone and falls from each into the next, as one builds it: a basin keeps its
// water when the pump stands still, and the steps are as high as the ground falls – nobody has to say how high. So every basin is one piece that stands on the ground at its upper end
// (fuss: gb_bachufer.js netz, GBUFERMAT.stelle): level in itself, the next one lower. What carries it reaches half a metre down, so nothing hangs in the air up to a slope of one in two.
// (The older brook, staked in straight pieces that each lie level on the highest ground under them, is for level ground: gb_bau.js klein, 'wasserlauf'.)
// Parts for the tests and the steps: u.becken: n – the water of the basin n, u.fall: n – the lip and the fall at its lower end, u.kern: n – what carries it
// B.info.bach: { lang, breit (of the water), becken: [[x, y] of every upper end …], bis: [x, y] its lower end, lh, watt, mm, liter }
//   GBHANGBACH.bergab(P, boden) → the line from above to below        .rat(typ, B, { bach }), .gelaende(it, B, boden) and .kosten(it, B, material) → what the adviser says
import { GBFORM } from './gb_form.js';
import { GBUFER } from './gb_bachufer.js';
export const GBHANGBACH = (() => {
  const ID = 'wasserlauf-frei',
    U = GBUFER,
    { rnd } = GBFORM,
    { mix } = GBUFER,
    PI = Math.PI,
    ZW = 0.04, // the water over the ground at a basin's upper end: on level ground too it has to stand over the gravel
    TIEF = 0.62; // so far down the fall and what carries a basin reach: a slope of 45 in a hundred on the longest basin
  const STEINE = [
    { id: 'kalk', name: 'Muschelkalk', text: 'hell und warm, die Kanten gebrochen' },
    { id: 'sand', name: 'Sandstein', text: 'rötlich, flach gespalten' },
    { id: 'grau', name: 'Findlinge', text: 'grau und rund, vom Feld' },
  ];
  const NAME = { kalk: 'Uferstein Muschelkalk', sand: 'Uferstein Sandstein', grau: 'Uferstein Findlinge' };
  // pump and hose by the water's width: 1000 to 1500 litres an hour for every ten centimetres (gb_regeln.js quellTipp), one size up because it has to be lifted up a slope
  const PUMPEN = [
    { bis: 0.36, lh: 6000, watt: 65, mm: 32, becken: 240 },
    { bis: 9, lh: 10000, watt: 110, mm: 38, becken: 400 },
  ];
  // the line by its length: an(s) → { x, y, w: where it runs to }
  function bahn(f) {
    const L = GBFORM.kurve(f.p, false, 0.1),
      S = [0];
    for (let i = 1; i < L.length; i++) S.push(S[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
    const lang = S[S.length - 1];
    const an = s => {
      const t = Math.max(0, Math.min(lang, s));
      let i = 1;
      while (i < S.length - 1 && S[i] < t) i++;
      const q = (t - S[i - 1]) / (S[i] - S[i - 1] || 1),
        // (the way it runs over half a hand's breadth, so that a knee in the line is none in the water)
        [a, b] = [L[Math.max(0, i - 2)], L[Math.min(L.length - 1, i + 1)]],
        w = Math.atan2(b[1] - a[1], b[0] - a[0]),
        drueber = s - t;
      return {
        x: mix(L[i - 1][0], L[i][0], q) + Math.cos(w) * drueber,
        y: mix(L[i - 1][1], L[i][1], q) + Math.sin(w) * drueber,
        w,
      };
    };
    // a place beside the line: a to the left of it
    const neben = (s, a) => {
      const q = an(s);
      return { x: q.x - Math.sin(q.w) * a, y: q.y + Math.cos(q.w) * a, w: q.w };
    };
    return { L, lang, an, neben };
  }
  function baue(K, T0, o, B) {
    const F = (o.f && o.f.p && o.f.p.length > 1 && o.f) || T0.form(),
      b = F.b || 1.2,
      Q = bahn(F),
      n = Math.max(1, Math.round(Q.lang / Math.max(0.5, Math.min(0.85, 0.5 * b)))),
      W = 0.2 * b, // half the water's width where a basin is widest
      k0 = Math.round(Q.lang * 10) + Math.round(b * 10),
      // where each basin begins: no two alike, a long pool and then a hurried step
      mal = Array.from({ length: n }, (_, i) => 0.64 + 0.8 * rnd(i, k0 + 17)),
      an0 = mal.reduce((A, v) => [...A, A[A.length - 1] + v], [0]).map((v, _, A) => (v * Q.lang) / A[A.length - 1]),
      gr = Math.max(0.75, Math.min(1.3, b / 1.2)), // the stones grow with the brook
      Z = U.kit(K, o, -o.d / 2),
      hart = o.stein === 'grau' ? 6 : 10,
      // half the water's width u of the way along a basin: a pool, and a notch between two stones at its end
      weit = (i, u) =>
        // (and the longer it is, the wider)
        W *
        (0.66 + 0.34 * Math.sin(PI * Math.pow(Math.max(0, Math.min(1, u)), 0.8))) *
        (0.8 + 0.12 * rnd(i, k0) + 0.14 * mal[i]),
      // the strands it falls in: [how far beside the middle, half its width], both in parts of the lip's half width; the strong one on one side, then on the other
      straenge = i => {
        const sg = rnd(i, k0 + 61) < 0.5 ? 1 : -1;
        return [
          [sg * (0.38 + 0.14 * rnd(i, k0 + 63)), 0.3 + 0.08 * rnd(i, k0 + 65)],
          [-sg * (0.5 + 0.16 * rnd(i, k0 + 67)), 0.16 + 0.08 * rnd(i, k0 + 69)],
        ];
      },
      // a stone with a level top at zTop over its foot, rooted in the ground
      stein = (q, r, zTop, k, u) => {
        const sz = u.sz || 1;
        Z.stein(q.x, q.y, r, {
          k,
          s: [1.05 + 0.25 * rnd(k, 1), 0.85 + 0.2 * rnd(k, 2)],
          rot: rnd(k, 3) * PI,
          n: 10,
          hart,
          platt: 0.9,
          kipp: [(rnd(k, 4) - 0.5) * 0.14, (rnd(k, 5) - 0.5) * 0.14],
          moos: 0.3 + 0.4 * rnd(k, 6),
          tief: 0.5,
          fz: -0.2, // (it grows darker only where the ground is)
          unter: 0.45,
          det: r > 0.17 ? 2 : 1,
          ton: U.ton(o.stein, k),
          ...u,
          sz,
          dz: zTop - r * sz * 0.62,
        });
      },
      becken = [];
    // the ground it lies on: washed gravel, running out into the grass
    const bett = GBFORM.band(Q.L, b * 0.8, { natur: 1, k: k0, kappe: 0.6 }).P;
    Z.boden('u_kies', bett, { q: 0.24, saum: 0.16, hoch: 0.02 });
    for (let i = 0; i < n; i++) {
      const [s0, s1] = [an0[i], an0[i + 1]],
        lb = s1 - s0, // its length
        A = Q.an(s0),
        E = Q.an(s1),
        fuss = [A.x, A.y],
        k = k0 * 3 + i * 41,
        lippe = weit(i, 1);
      becken.push([U.r2(A.x), U.r2(A.y)]);
      // what carries it: a low ledge of stone and moss round the water
      const M = Q.an(s0 + lb / 2),
        li = [],
        re = [];
      for (let j = 0; j <= 6; j++) {
        const u = j / 6,
          s = s0 - 0.03 + (lb - 0.03) * u,
          h = weit(i, u) + 0.075 - 0.05 * Math.pow(Math.abs(2 * u - 1), 6);
        li.push(Q.neben(s, h));
        re.push(Q.neben(s, -h));
      }
      const P = [...re, ...li.reverse()].map(q => [q.x - M.x, q.y - M.y]);
      Z.teil('u_stein', 'loft', [M.x, M.y, 0], W, {
        R: [
          { z: -TIEF, P },
          { z: ZW - 0.012, P },
        ],
        oben: true,
        t: [0.13, 0.115, 0.085],
        moos: 0.9,
        rau: 0.012,
        k,
        fuss,
        kern: i,
      });
      // its water
      const wl = [];
      for (let j = 0; j <= 7; j++) {
        const q = Q.an(s0 - 0.02 + lb * (j / 7));
        wl.push([q.x, q.y, ZW, weit(i, j / 7)]);
      }
      Z.teil('u_wasser', 'wasserband', [M.x, M.y, 0], W, { L: wl, fuss, becken: i });
      // over the lip: dark and smooth, and there it parts into strands, a strong one and a thin one, with the wet stone between them.
      // As far out as water runs that leaves a sill with half a metre a second
      const weg = (j, a) => {
          const u = j / 10,
            s = s1 - 0.02 + 0.03 * Math.min(1, u * 4) + 0.14 * u;
          return [Q.neben(s, a), ZW + 0.003 - TIEF * Math.pow(u, 2.1), u];
        },
        bogen = [0, 1, 2].map(j => {
          const [q, z, u] = weg(j, 0);
          return [q.x, q.y, z, lippe * (1 - 0.16 * u)];
        });
      Z.teil('u_wasser', 'wasserband', [E.x, E.y, 0], 0.2, { L: bogen, fuss, fall: i });
      for (const [a, h] of straenge(i)) {
        const fall = [];
        for (let j = 2; j <= 10; j++) {
          const [q, z, u] = weg(j, a * lippe);
          fall.push([q.x, q.y, z, h * lippe * (1 - 0.2 * u) + 0.005 * Math.sin(u * 9 + k + a)]);
        }
        Z.teil('u_strahl', 'wasserband', [E.x, E.y, 0], 0.2, { L: fall, fuss, fall: i });
      }
      // the sill: one flat stone right across, and a boulder at either end that holds it
      stein(Q.an(s1 - 0.1), 0.2, ZW - 0.008, k + 1, {
        fuss,
        s: [0.62, (lippe + 0.07) / 0.2],
        rot: Q.an(s1 - 0.1).w,
        sz: 1.7,
        platt: 1.1,
        kipp: [0, 0],
        moos: 0.25,
      });
      for (const sg of [-1, 1]) {
        const r = (0.125 + 0.05 * rnd(k, sg + 11)) * gr;
        stein(Q.neben(s1 - 0.07 - 0.05 * rnd(k, sg + 13), sg * (lippe + r * 0.78)), r, ZW + 0.045 + 0.075 * rnd(k, sg + 15), k + 5 + sg, { fuss, sz: 1.9 }); // prettier-ignore
        // along the pool: two, three smaller ones, leaning into the water
        for (const [u, e] of [
          [0.24, 0],
          [0.58, 1],
        ]) {
          if (rnd(k, 20 + sg * 3 + e) < 0.16) continue;
          const u1 = u + 0.12 * (rnd(k, 27 + sg + e) - 0.5),
            r1 = (0.08 + 0.055 * rnd(k, 31 + sg * 2 + e)) * gr;
          stein(Q.neben(s0 + lb * u1, sg * (weit(i, u1) + r1 * 0.62)), r1, ZW + 0.018 + 0.06 * rnd(k, 35 + sg + e), k + 11 + sg * 3 + e, { fuss, sz: 2.1 }); // prettier-ignore
        }
      }
    }
    // ---- white water: streaks in every fall, and froth where it falls in (not on the pools: from close by, flakes that drift there are scraps of paper)
    for (let i = 0; i < n; i++) {
      const s1 = an0[i + 1],
        E = Q.an(s1),
        k = k0 * 5 + i * 37,
        lippe = weit(i, 1),
        oben = [],
        unten = [],
        V = Q.an(an0[i]);
      straenge(i).forEach(([a, h], j) => {
        const q = Q.neben(s1 + 0.005, a * lippe);
        oben.push([q.x, q.y, ZW - 0.004, q.w, 2.62 + 0.2 * rnd(j, k), 0.22 + 0.16 * rnd(j, k + 3), lippe * h * 0.95, 'schaum', 0.8]); // prettier-ignore
      });
      Z.teil('u_gruen', 'karten', [E.x, E.y, 0], 0.3, { L: oben, fuss: [V.x, V.y] });
      const letzte = i === n - 1,
        z0 = letzte ? 0.02 : ZW + 0.006;
      for (let j = 0; j < 3; j++) {
        const q = Q.neben(s1 + 0.05 + 0.08 * rnd(j, k + 7), ((j - 1) * 0.5 + 0.4 * (rnd(j, k + 11) - 0.5)) * lippe),
          l = 0.085 + 0.045 * rnd(j, k + 13),
          w = rnd(j, k + 17) * 6.28;
        unten.push([q.x - (Math.cos(w) * l) / 2, q.y - (Math.sin(w) * l) / 2, z0 + j * 0.0015, w, PI / 2, l, l * 0.74, 'schaum', 1]); // prettier-ignore
      }
      Z.teil('u_gruen', 'karten', [E.x, E.y, 0], 0.4, { L: unten, fuss: [E.x, E.y] });
    }
    // ---- the gravel it lies in: pebbles at the water's edge, and stones at its foot that hide where the ground falls away
    const S = []; // what stands beside the water: [x, y, r]
    for (let i = 0; i < n; i++) {
      const s0 = an0[i],
        lb = an0[i + 1] - s0,
        A = Q.an(s0),
        k = k0 * 7 + i * 53,
        am = [],
        lose = [];
      for (let j = 0; j < 12; j++) {
        const u = (j + 0.8 * rnd(j, k)) / 12,
          sg = j % 2 ? 1 : -1,
          r = 0.014 + 0.018 * Math.pow(rnd(j, k + 5), 2),
          q = Q.neben(s0 + lb * u, sg * (weit(i, u) + 0.005 + 0.04 * rnd(j, k + 9)));
        am.push([q.x, q.y, r, k + j, 0.3 + (ZW - 0.012) / r]);
      }
      Z.kiesel(am, { fuss: [A.x, A.y] });
      for (let j = 0; j < 8; j++) {
        const sg = j % 2 ? 1 : -1,
          q = Q.neben(s0 + lb * ((j + rnd(j, k + 21)) / 8), sg * (W + 0.1 + (b * 0.4 - W - 0.06) * rnd(j, k + 23)));
        lose.push([q.x, q.y, 0.016 + 0.036 * Math.pow(rnd(j, k + 25), 2), k * 2 + j]);
      }
      Z.kiesel(lose);
      for (const sg of [-1, 1])
        for (let j = 0; j < 2; j++) {
          if (rnd(j, k + 31 + sg) < 0.25) continue;
          const r = (0.07 + 0.08 * Math.pow(rnd(j, k + 33 + sg), 1.5)) * gr,
            q = Q.neben(
              s0 + lb * (0.3 + 0.5 * j + 0.2 * rnd(j, k + 35 + sg)),
              sg * (W + 0.1 + r * 0.6 + 0.1 * rnd(j, k + 37 + sg))
            );
          Z.stein(q.x, q.y, r, {
            k: k + j * 3 + sg,
            hart,
            moos: 0.35 + 0.4 * rnd(j, k + 39),
            rot: rnd(j, k + 41) * 3,
            ton: U.ton(o.stein, k + j),
          });
          S.push([q.x, q.y, r]);
        }
    }
    // ---- where it comes up: between three boulders, out of the gap a hand above the first basin
    const Q0 = Q.an(0),
      q0 = [Q0.x, Q0.y],
      RUECK = Q.neben(-0.2 * gr, 0.02);
    stein(RUECK, 0.23 * gr, 0.27 * gr, k0 + 71, { sz: 1.25, platt: 0.3, moos: 0.7 });
    stein(Q.neben(-0.06, 0.25 * gr), 0.17 * gr, 0.17 * gr, k0 + 73, { sz: 1.3, platt: 0.5, moos: 0.6 });
    stein(Q.neben(-0.1, -0.26 * gr), 0.19 * gr, 0.2 * gr, k0 + 79, { sz: 1.2, platt: 0.4, moos: 0.65 });
    const guss = [];
    for (let j = 0; j <= 7; j++) {
      const u = j / 7,
        q = Q.an(-0.06 + 0.2 * u);
      guss.push([q.x, q.y, ZW + 0.115 * gr * (1 - Math.pow(u, 2)) - 0.004, W * (0.3 + 0.16 * u)]);
    }
    Z.teil('u_strahl', 'wasserband', [...q0, 0], 0.2, { L: guss, fuss: q0 });
    // ---- what grows at it: low herbs with wet feet, farther out fern, sedge and a few tall ones; the grass of the garden comes up to the gravel
    const NASS = ['bachbunge', 'vergissmeinnicht', 'dotterblume', 'segge', 'wasserminze'],
      HOCH = ['farn', 'segge', 'farn', 'lichtnelke', 'wasseriris', 'farn', 'maedesuess'],
      m = Math.max(3, Math.round(Q.lang / 0.3)),
      frei = (x, y, r) => S.every(q => Math.hypot(q[0] - x, q[1] - y) > q[2] * 0.7 + r);
    for (const sg of [-1, 1])
      for (let j = 0; j < m; j++) {
        const k = k0 * 11 + j * 29 + (sg > 0 ? 501 : 0),
          s = ((j + 0.15 + 0.7 * rnd(j, k)) / m) * Q.lang,
          nah = Q.neben(s, sg * (W + 0.12 + 0.12 * rnd(j, k + 1))),
          fern = Q.neben(s, sg * (W + 0.3 + (b * 0.5 - W - 0.24) * rnd(j, k + 2)));
        // (in drifts: a kind for a metre or so, then the next)
        if (rnd(j, k + 3) > 0.34 && frei(nah.x, nah.y, 0.03)) Z.pflanze(NASS[Math.floor(s / 1.1 + (sg > 0 ? 2 : 0) + 1.4 * rnd(j, k + 4)) % NASS.length], nah.x, nah.y, 0.72 + 0.35 * rnd(j, k + 5), k); // prettier-ignore
        if (rnd(j, k + 6) > 0.52)
          Z.pflanze(HOCH[Math.floor(7 * rnd(j, k + 7))], fern.x, fern.y, 0.62 + 0.3 * rnd(j, k + 8), k + 9);
        const aus = Q.neben(s, sg * b * (0.42 + 0.12 * rnd(j, k + 10)));
        if (j % 2) Z.pflanze('gras', aus.x, aus.y, 0.65 + 0.4 * rnd(j, k + 11), k + 13);
      }
    Z.pflanze('farn', Q.neben(-0.42 * gr, 0.2).x, Q.neben(-0.42 * gr, 0.2).y, 0.8, k0 + 7);
    // ---- the list
    const P0 = PUMPEN.find(e => 2 * W < e.bis + 1e-9),
      becke = o.ende !== 'teich';
    K.fl('Garten', 'Teichfolie EPDM 1 mm mit Schutzvlies', U.r2((Q.lang + 0.6) * (2 * W + 0.9) * 1.15));
    K.fl('Garten', NAME[o.stein] || NAME.kalk, Z.zahl.kg / 1000, 't');
    K.fl('Garten', 'Kies 16/32 für das Bachbett, 5 cm stark', U.r2(Q.lang * b * 0.8));
    K.fl('Garten', `Bachlaufpumpe ${P0.lh} l/h (${P0.watt} W)`, 1, 'Stück');
    K.fl('Garten', `Spiralschlauch ${P0.mm} mm`, Math.ceil(Q.lang + 2), 'm');
    if (becke) K.fl('Garten', `Wasserbecken ${P0.becken} l mit Abdeckgitter`, 1, 'Stück');
    Z.liste();
    B.drape = true;
    B.top = 0.45;
    B.bareForm = bett;
    B.info = {
      bach: {
        lang: U.r2(Q.lang),
        breit: U.r2(W * 2 * 0.86),
        becken,
        bis: [U.r2(Q.an(Q.lang).x), U.r2(Q.an(Q.lang).y)],
        lh: P0.lh,
        watt: P0.watt,
        mm: P0.mm,
        liter: becke ? P0.becken : 0,
      },
    };
    return B;
  }
  // ---------------------------------------------------------------- what is said of it ----------------------------------------------------------------
  const de = (v, n = 1) => v.toFixed(n).replace('.', ',');
  const tausend = v => String(v).replace(/\B(?=(\d{3})+$)/g, '.');
  // a line over the ground as water runs: from above to below, whichever way it was drawn (gg/gg_zeichnen.js)
  const bergab = (P, boden) => {
    const [a, z] = [P[0], P[P.length - 1]];
    return boden(z[0], z[1]) > boden(a[0], a[1]) + 0.02 ? P.slice().reverse() : P;
  };
  // the adviser (gb_regeln.js): [level, key, text, reason]
  function rat(typ, B, x) {
    if (typ !== ID) return [];
    const X = B.extra.bach,
      aus = [
        [
          'tipp',
          'hangbach',
          `Bachlauf am Hang ${de(X.lang)} m: Das Wasser fällt von Becken zu Becken, eine Pumpe ${B.o.ende === 'teich' ? 'im Teich' : 'im Becken am Ende'} hebt es zurück zur Quelle.`,
          'Von unten nach oben bauen: So liegt jede Folienbahn 30 cm über der unteren, wie Dachziegel. Jedes Becken waagerecht auf gestampftem Boden anlegen, dann bleibt Wasser stehen, wenn die Pumpe aus ist, und Vögel können trinken. Die Folie an den Seiten 10 cm höher ziehen als das Wasser, sonst saugt der Rasen den Bach leer. Die Steine der Stufen liegen auf Vlies in Mörtel, damit kein Wasser unter ihnen durchläuft. Den Strom schließt ein Elektrobetrieb an, mit einem FI-Schalter von 30 mA.',
        ],
      ];
    if (x.bach < 10)
      aus.push([
        'hint',
        'bach-teich',
        `Der Bachlauf liegt ${de(x.bach)} m vom Bach – im Gewässerrandstreifen.`,
        'Den Lauf nicht mit dem Bach verbinden und kein Bachwasser ableiten; im Randstreifen vorher die untere Wasserbehörde fragen.',
      ]);
    return aus;
  }
  // … and what only the ground knows (gb_modus.js): how high the pump lifts it, where it would have to run uphill, where a slope is too steep for basins. boden(x, y): its height
  function gelaende(it, B, boden) {
    const X = B.extra && B.extra.bach;
    if (!X) return [];
    const P = GBFORM.welt(it, [...X.becken, X.bis]),
      H = P.map(q => boden(q[0], q[1])),
      hub = H[0] - H[H.length - 1],
      sag = (lvl, k, text, grund) => ({ id: it.id, lvl, k, text, grund });
    let tief = H[0],
      steigt = 0,
      steil = 0;
    H.forEach((h, i) => {
      steigt = Math.max(steigt, h - tief);
      tief = Math.min(tief, h);
      if (i) steil = Math.max(steil, (H[i - 1] - h) / Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    });
    if (hub < 0.02 && steigt > 0.05)
      return [sag('hint', 'bach-bergauf', 'Bachlauf am Hang: Die Quelle liegt tiefer als das Ende, und Wasser läuft nur bergab.', 'Den ersten Punkt an die höchste Stelle ziehen oder den Lauf von oben nach unten neu zeichnen.')]; // prettier-ignore
    if (steigt > 0.12)
      return [sag('hint', 'bach-bergauf', `Bachlauf am Hang: Unterwegs steigt das Gelände um ${Math.round(steigt * 100)} cm.`, 'Dort müsste er tief eingegraben werden. Besser die Punkte so verschieben, dass es überall bergab geht, quer zum Hang in weiten Bögen.')]; // prettier-ignore
    const aus = [];
    if (hub > 0.25)
      aus.push(
        sag(
          'tipp',
          'bach-hub',
          `Bachlauf am Hang: Die Pumpe hebt das Wasser ${de(hub)} m hoch, mit der Reibung im Schlauch sind es rund ${de(hub + (X.lang + 2) * 0.1)} m.`,
          // 1.5 to 2 litres a minute for every centimetre of water (gartenjournal.net/bachlaufpumpe-berechnen), friction 0.07 m and more for every metre of hose (the same page, 40 mm)
          `Auf der Packung steht die Menge ohne Höhe. In dieser Höhe müssen noch etwa ${Math.round(X.breit * 90) * 100} Liter in der Stunde ankommen, das zeigt die Kennlinie der Pumpe. Faustregel: 1,5 bis 2 Liter in der Minute für jeden Zentimeter Wasserbreite.`
        )
      );
    if (steil > 0.7)
      aus.push(sag('hint', 'bach-steil', `Bachlauf am Hang: Das Gelände fällt hier um ${Math.round(steil * 100)} cm je Meter.`, 'So steil halten flache Becken nicht. Den Lauf schräg über den Hang führen, oder das Wasser dort über eine Mauer fallen lassen.')); // prettier-ignore
    return aus;
  }
  // … and what it costs (gb_modus.js, which knows the sum of its list): once, and every year for the current. 214 days from April to October, ten hours each
  const CENT = 37; // (households in Germany 2026 on average 37.3: bdew.de, Strompreisanalyse October 2026)
  function kosten(it, B, material) {
    const X = B.extra && B.extra.bach;
    if (!X || !(material > 0)) return [];
    const stufe = material < 1000 ? 50 : 100,
      bau = Math.max(stufe, Math.round(material / stufe) * stufe),
      strom = Math.round((((X.watt * 214 * 10) / 1000) * CENT) / 1000) * 10;
    return [
      {
        id: it.id,
        lvl: 'tipp',
        k: 'bach-kosten',
        text: `Bachlauf am Hang: Folie, Steine, Kies, Pumpe und Pflanzen kosten rund ${tausend(bau)} €, der Strom rund ${strom} € im Jahr.`,
        grund: `Beides ist geschätzt, die Arbeit kommt dazu. Beim Strom gerechnet mit ${X.watt} Watt von April bis Oktober, zehn Stunden am Tag, und 37 Cent je Kilowattstunde (BDEW, Oktober 2026). Eine Zeitschaltuhr spart die Nacht, und im Winter kommt die Pumpe heraus.`,
      },
    ];
  }
  const form = (b = 1.2) => ({
    p: [
      [-2.6, 0.5],
      [-0.9, -0.35],
      [0.9, 0.4],
      [2.6, -0.25],
    ],
    b,
  });
  const SORTEN = {
    typen: (H, KLEIN) => [
      {
        id: ID,
        name: 'Bachlauf am Hang',
        gruppe: 'Flächen und Beete',
        regal: 'Wasser',
        kind: 'klein',
        fl: true,
        frei: 'linie',
        bergab: true, // (gg/gg_zeichnen.js: laid from above to below)
        breit: [0.8, 1.2, 2.4],
        text: 'Von oben nach unten gezeichnet: Das Wasser läuft in flachen Becken zwischen Steinen hinunter. Wie hoch die Stufen werden, sagt das Gelände.',
        def: Object.assign(
          H({ w: 5.2, d: 2, h: 0.1, dach: 'pergola', neig: 0, ueb: 0, farbe: 'natur', innen: ID, regen: false }),
          { stein: 'kalk', ende: 'becken' }
        ),
        gr: [],
        lim: { w: [1, 60], d: [0.6, 60], h: [0.1, 0.1] },
        fest: KLEIN,
        form: () => form(),
        zeichen: { fuell: '#7ba3ab' },
        wahl: [
          { k: 'stein', name: 'Stein', def: 'kalk', opt: STEINE },
          {
            k: 'ende',
            name: 'Unten läuft er',
            def: 'becken',
            opt: [
              { id: 'becken', name: 'in ein Becken', text: 'unter Kies, darin steht die Pumpe' },
              { id: 'teich', name: 'in einen Teich', text: 'die Pumpe steht im Teich' },
            ],
          },
        ],
        karten: [
          {
            id: 'hang',
            name: 'Bachlauf am Hang',
            text: 'Flache Becken zwischen Steinen, von Stufe zu Stufe fällt das Wasser. Mit Pumpe im Kreis.',
            o: { stein: 'kalk' },
            f: form(),
          },
        ],
      },
    ],
    klein: { [ID]: baue },
    ganz: {},
  };
  return { ID, SORTEN, STEINE, NAME, PUMPEN, bahn, bergab, rat, gelaende, kosten };
})();
if (typeof window !== 'undefined') window.GBHANGBACH = GBHANGBACH;
