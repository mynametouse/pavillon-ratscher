// ===================== echt-bauen umbau: how an opening is made in a wall that stands, step by step (GBHPLAN, pure) =====================
// Falko, 22.12.2026: „Es muss … auch zeigen wie die Spielfigur oder Helfer samt Material und Vorbereitung das ganze Stück für Stück gut
// dokumentiert umsetzen … Auch Umbauten und Anbauten müssen möglich sein in jeglicher Form.“ The WERKPLAN (contract:
// docs/plans/auftraege/echt-bauen.md) for a change of gbau/gb_huelle_rein.js at a wall of a building of today: a window or a door set in, a
// passage into a room built on, an opening made wider, moved or closed. In the order a carpenter works in a wall that carries: prop the
// roof, new studs, cut the old ones and put the header in, only then cut the outside open, let the props go, set the window, close up.
//   GBHPLAN.auftraege(L, c)      the jobs of a building's change: [{ id, art: 'neu' | 'anders' | 'zu', w, neu: e | null, alt: id | null }]
//   GBHPLAN.plan(L, c, job, H)   the plan of one job, H: { innen: lined inside, schalung: 'a' boards along the wall | 'z' upright, haus:
//                                its name } – with ort: { w, a, sg } where its frame lies: x along the wall, +y outwards, z over the
//                                ground, origin on the outer face in the middle of the opening; a = ort.a + sg · x
// What stands already is part of the plan (da: true): the boards, studs and plates round the opening. What of it goes is hilf (taken in
// its step), the rest stays. fest: true – there to lean on only (floor, rafters): the model shows it. Where the studs stand nobody has
// measured: every 62,5 cm is an assumption, and the first step says to look. Nothing here is a structural calculation.
import { GBHREIN } from './gb_huelle_rein.js';
import { GBHWERK } from './gb_huelle_werk.js';
export const GBHPLAN = (() => {
  const R = GBHREIN;
  const r3 = v => Math.round(v * 1000) / 1000 || 0,
    de = (v, d = 2) => {
      const s = (+v).toFixed(d);
      return (d ? s.replace(/0+$/, '').replace(/\.$/, '') : s).replace('.', ',');
    },
    cm = v => de(v * 100, 0) + ' cm',
    m = v => de(v) + ' m',
    mass = v => (v < 0.995 ? cm(v) : m(v)),
    // „der Sessel“ → „den Sessel“
    wen = n => n.replace(/^der /, 'den '),
    zahl = n => ['kein', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs'][n] || String(n),
    und = L => (L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' und ' + L[L.length - 1]);
  const RASTER = 0.625, // the studs of a light timber wall (assumed)
    KW = 0.06, // a stud is six centimetres wide
    BR = 0.14, // a board
    FELD = 0.36, // so far beside the opening the inside is opened
    STUETZ = 0.75, // the props stand so far from the wall
    HOLZ = 460; // kg/m³
  const rects = q => ({ a0: q.a0, a1: q.a1, s: q.s, h: q.h });
  // a rectangle [a0, a1] × [z0, z1] without some others: [[a0, a1, z0, z1] …], column by column
  function ohne(a0, a1, z0, z1, L) {
    const P = [a0, a1];
    for (const q of L) for (const v of [q.a0, q.a1]) if (v > a0 && v < a1) P.push(v);
    P.sort((x, y) => x - y);
    const out = [];
    for (let i = 1; i < P.length; i++) {
      const [p, q] = [P[i - 1], P[i]];
      if (q - p < 2e-3) continue;
      const c = (p + q) / 2;
      let z = z0;
      for (const o of L.filter(e => e.a0 < c && e.a1 > c).sort((x, y) => x.s - y.s)) {
        if (o.s > z + 2e-3) out.push([p, q, z, Math.min(z1, o.s)]);
        z = Math.max(z, o.h);
      }
      if (z < z1 - 2e-3) out.push([p, q, z, z1]);
    }
    return out;
  }
  const trifft = (p, q) => p.a0 < q.a1 - 1e-3 && p.a1 > q.a0 + 1e-3 && p.s < q.h - 1e-3 && p.h > q.s + 1e-3;
  // ---------------------------------------------------------------- the jobs of a change ----------------------------------------------------------------
  function auftraege(L, c) {
    const out = [],
      von = new Set();
    if (!c) return out;
    const wo = id => L.find(W => W.ops.some(o => o.id === id));
    for (const e of c.neu || []) {
      const W = L.find(q => q.id === e.w),
        A = e.von && wo(e.von);
      if (!W) continue;
      // taken out of the same wall: one job (the old opening is made the new one, or closed when the new one stands beside it)
      const eins = A && A.id === W.id;
      if (eins) von.add(e.von);
      out.push({ id: 'n' + e.id, art: eins ? 'anders' : 'neu', w: W.id, neu: e.id, alt: eins ? e.von : null });
    }
    for (const id of c.zu || []) {
      const W = wo(id);
      if (W && !von.has(id)) out.push({ id: 'z' + id, art: 'zu', w: W.id, neu: null, alt: id });
    }
    return out;
  }
  // „Fenster im Süden einsetzen“
  function titel(L, c, job) {
    const W = L.find(q => q.id === job.w),
      wo = `im ${GBHWERK.seite(W)}en`,
      e = job.neu && c.neu.find(q => q.id === job.neu),
      o = job.alt && W.ops.find(q => q.id === job.alt);
    if (!e) return `${o.art === 'tuer' ? 'Tür' : 'Fenster'} ${wo} schließen`;
    if (o) {
      const gleich = Math.abs(e.b - (o.a1 - o.a0)) < 0.004 && Math.abs(e.h - o.h) < 0.004;
      return `${R.name(e)} ${wo} ${gleich ? 'versetzen' : 'ändern'}`;
    }
    return R.istDurch(e.art) ? `${R.name(e)} ${wo} öffnen` : `${R.name(e)} ${wo} einsetzen`;
  }
  // ---------------------------------------------------------------- the plan ----------------------------------------------------------------
  function plan(L, c, job, H = {}) {
    const W = L.find(q => q.id === job.w),
      e = job.neu ? c.neu.find(q => q.id === job.neu) : null,
      oA = job.alt ? W.ops.find(q => q.id === job.alt) : null;
    if (!W || (!e && !oA)) return null;
    const T = Math.abs(W.inn - W.aus),
      innen = !!H.innen,
      ti = innen ? 0.014 : 0,
      ta = innen ? 0.022 : T,
      yS = innen ? [-T + ti, -ta] : [-T - KW, -T], // the timber of the frame: in the wall, or bare inside
      N = e ? { a0: e.a - e.b / 2, a1: e.a + e.b / 2, s: R.istTuer(e.art) ? W.zb : e.s, h: e.h } : null,
      A = oA ? { a0: oA.a0, a1: oA.a1, s: oA.art === 'tuer' ? W.zb : oA.s, h: oA.h } : null,
      nT = !!e && R.istTuer(e.art),
      aT = !!oA && oA.art === 'tuer',
      U = !!(A && N && trifft({ ...A, a0: A.a0 - KW, a1: A.a1 + KW }, { ...N, a0: N.a0 - KW, a1: N.a1 + KW })),
      sg = W.run === 'x' ? W.k : -W.k,
      mit = N || A,
      o = r3((mit.a0 + mit.a1) / 2),
      X = a => r3(sg * (a - o)),
      top = a => R.oben(W, a, a),
      st = e ? R.sturz(W, e.b) : null,
      traegt = !!W.traegt,
      was = nT ? (e.art === 'durch' ? 'Durchgang' : 'Tür') : 'Fenster',
      waren = aT ? 'Tür' : 'Fenster',
      breit = N ? N.a1 - N.a0 : 0,
      // the inside is opened that far, up to the next opening and the corner posts
      F = [
        Math.min(...[N, A].filter(Boolean).map(q => q.a0)) - FELD,
        Math.max(...[N, A].filter(Boolean).map(q => q.a1)) + FELD,
      ];
    F[0] = Math.max(F[0], W.a0 + 0.1);
    F[1] = Math.min(F[1], W.a1 - 0.1);
    for (const q of R.stand(c, [W])) {
      if (e && q.id === e.id && q.neu) continue;
      if (q.a + q.b / 2 <= mit.a0) F[0] = Math.max(F[0], q.a + q.b / 2 + 0.02);
      if (q.a - q.b / 2 >= mit.a1) F[1] = Math.min(F[1], q.a - q.b / 2 - 0.02);
    }
    const oben = Math.min(top(F[0]), top(F[1]), R.oben(W, F[0], F[1])),
      unten = innen ? W.zb : W.zf,
      zPl = unten + (innen ? KW : 0); // the top of the bottom plate (bare inside: the boards stand on the floor)
    // ---------------------------------------------------------------- the pieces ----------------------------------------------------------------
    const teile = [],
      BY = new Map(),
      box = (mm, a0, a1, y0, y1, z0, z1, g) => ({
        t: 'box',
        m: mm,
        a: [Math.min(X(a0), X(a1)), Math.max(X(a0), X(a1)), r3(y0), r3(y1), r3(z0), r3(z1)],
        ...(g ? { g } : null),
      }),
      // upright, its head cut to the slope of the plate over it
      schraeg = (mm, a0, a1, y0, y1, z0, f, g) =>
        Math.abs(f(a0) - f(a1)) < 2e-3
          ? box(mm, a0, a1, y0, y1, z0, Math.min(f(a0), f(a1)), g)
          : {
              t: 'prism',
              m: mm,
              ax: 'y',
              a0: r3(y0),
              a1: r3(y1),
              poly: [
                [X(a0), r3(z0)],
                [X(a1), r3(z0)],
                [X(a1), r3(f(a1))],
                [X(a0), r3(f(a0))],
              ],
              ...(g ? { g } : null),
            };
    const vol = p =>
      p.t === 'prism'
        ? Math.abs(
            p.poly.reduce(
              (s, q, i) => s + q[0] * p.poly[(i + 1) % p.poly.length][1] - p.poly[(i + 1) % p.poly.length][0] * q[1],
              0
            ) / 2
          ) * Math.abs(p.a1 - p.a0)
        : p.t === 'pipe'
          ? Math.PI * p.r * p.r * p.len
          : (p.a[1] - p.a[0]) * (p.a[3] - p.a[2]) * (p.a[5] - p.a[4]);
    const nimm = q => {
      if (q.fest) for (const k of q.p) k.still = true; // (the model shows it)
      teile.push(q);
      BY.set(q.id, q);
      return q.id;
    };
    // a timber: cross-section in cm, length along its longest side
    const holz = (id, name, p, mass, x = {}) => {
      const l = [].concat(p);
      if (x.da) for (const k of l) if (k.m === 'holz') k.m = 'bestand:holz'; // (old timber)
      return nimm(
        Object.assign(
          {
            id,
            name,
            p: l,
            m: l[0].m,
            mass: mass || null,
            kg: Math.max(0.3, Math.round(l.reduce((s, k) => s + vol(k), 0) * HOLZ * 10) / 10),
            lager: 'holz',
          },
          x
        )
      );
    };
    const DA = { da: true },
      WEG = { da: true, hilf: true },
      HILF = { hilf: true };
    // --- what stands: plates, studs, boards, lining, wadding
    const zO = a => top(a) - KW,
      vonBis = N && nT ? [N] : [],
      amBoden = A && aT ? [A] : [];
    const ST = []; // the old studs
    for (let i = 0; i < 60; i++) {
      const a = W.a0 + KW / 2 + i * RASTER;
      if (a > W.a1) break;
      if (a - KW / 2 < F[0] || a + KW / 2 > F[1]) continue;
      // (one of the old opening's own, or just where a new one goes: that one it is)
      if ([N, A].filter(Boolean).some(q => [q.a0 - KW / 2, q.a1 + KW / 2].some(v => Math.abs(v - a) < KW + 0.005)))
        continue;
      if (A && a > A.a0 && a < A.a1) continue;
      ST.push(a);
    }
    if (innen)
      ohne(F[0], F[1], unten, zPl, amBoden.concat(vonBis)).forEach(([p, q, z0, z1], i) =>
        holz('da-schwelle-' + (i + 1), 'Schwelle', box('holz', p, q, yS[0], yS[1], z0, z1, 'x'), null, DA)
      );
    if (innen && N && nT)
      ohne(N.a0, N.a1, unten, zPl, amBoden).forEach(([p, q, z0, z1], i) =>
        holz('alt-schwelle-' + (i + 1), 'Stück der Schwelle', box('holz', p, q, yS[0], yS[1], z0, z1, 'x'), null, WEG)
      );
    holz(
      'da-raehm',
      'Rähm',
      Math.abs(top(F[0]) - top(F[1])) < 2e-3
        ? box('holz', F[0], F[1], yS[0], yS[1], top(F[0]) - KW, top(F[0]), 'x')
        : {
            t: 'prism',
            m: 'holz',
            ax: 'y',
            a0: r3(yS[0]),
            a1: r3(yS[1]),
            poly: [
              [X(F[0]), r3(top(F[0]) - KW)],
              [X(F[1]), r3(top(F[1]) - KW)],
              [X(F[1]), r3(top(F[1]))],
              [X(F[0]), r3(top(F[0]))],
            ],
            g: 'x',
          },
      null,
      DA
    );
    const zN = N ? R.oben(W, N.a0, N.a1) - KW : 0, // the underside of the plate over the opening
      eigen = !!N && zN - N.h >= 0.05, // room for a header of its own – else the plate is the header
      zS = N ? (eigen ? Math.min(N.h + st.h / 100, zN) : zN) : 0, // the top of the header
      knapp = !!N && zS - N.h < st.h / 100 - 0.004, // the plate is so near that the header sits right under it
      zR = N && !nT ? N.s - KW : 0,
      schnitt = []; // the studs that stand in the new opening
    ST.forEach((a, i) => {
      const k = i + 1,
        s = (id, name, z0, f, x) =>
          holz(id, name, schraeg('holz', a - KW / 2, a + KW / 2, yS[0], yS[1], z0, f, 'z'), null, x);
      if (N && a > N.a0 && a < N.a1) {
        schnitt.push(k);
        const z1 = zO(a);
        if (!nT && zR > zPl + 0.02) s('da-staender-' + k + 'u', 'Rest des Ständers unten', zPl, () => zR, DA);
        s('alt-staender-' + k, 'altes Ständerstück', nT ? zPl : zR, () => zS, WEG);
        if (z1 > zS + 0.02) s('da-staender-' + k + 'o', 'Rest des Ständers oben', zS, zO, DA);
      } else s('da-staender-' + k, 'Ständer', zPl, zO, DA);
    });
    // where the timber of the new frame stands
    const NH = N
      ? [
          { a0: N.a0 - KW, a1: N.a0, s: 0, h: 9 },
          { a0: N.a1, a1: N.a1 + KW, s: 0, h: 9 },
          { a0: N.a0, a1: N.a1, s: N.h, h: zS },
          ...(nT ? [] : [{ a0: N.a0, a1: N.a1, s: zR, h: N.s }]),
        ]
      : [];
    // the old opening's own timber: where the new one needs the place it goes
    const altWeg = [];
    if (A) {
      const zA1 = Math.min(A.h + 0.12, oben - KW),
        r = (id, name, q, stueck) => {
          const T1 = N ? [N, ...NH].filter(k => trifft(q, k)) : [];
          if (!T1.length) return void holz('da-' + id, name, stueck(q.a0, q.a1), null, DA);
          let [u0, u1] = [q.a0, q.a1];
          // (a rail or header is only cut back: its rest goes on carrying beside the new stud)
          if (q.h - q.s < 0.2) {
            u0 = Math.max(u0, Math.min(...T1.map(k => k.a0)));
            u1 = Math.min(u1, Math.max(...T1.map(k => k.a1)));
            if (u0 - q.a0 < 0.08) u0 = q.a0;
            else holz('da-' + id + '-1', 'Rest: ' + name, stueck(q.a0, u0), null, DA);
            if (q.a1 - u1 < 0.08) u1 = q.a1;
            else holz('da-' + id + '-2', 'Rest: ' + name, stueck(u1, q.a1), null, DA);
          }
          altWeg.push(holz('alt-' + id, name, stueck(u0, u1), null, WEG));
        };
      for (const [id, a0] of [
        ['stiel-1', A.a0 - KW],
        ['stiel-2', A.a1],
      ])
        r(id, 'alter Stiel', { a0, a1: a0 + KW, s: zPl, h: zO(a0) }, (p, q) =>
          schraeg('holz', p, q, yS[0], yS[1], zPl, zO, 'z')
        );
      if (zA1 > A.h + 0.02)
        r('sturz', 'alter Sturz', { a0: A.a0, a1: A.a1, s: A.h, h: zA1 }, (p, q) =>
          box('holz', p, q, yS[0], yS[1], A.h, zA1, 'x')
        );
      if (!aT && A.s - KW > zPl)
        r('riegel', 'alter Riegel', { a0: A.a0, a1: A.a1, s: A.s - KW, h: A.s }, (p, q) =>
          box('holz', p, q, yS[0], yS[1], A.s - KW, A.s, 'x')
        );
    }
    const bestand = altWeg.some(id => /stiel/.test(id)); // the old studs go: the plate above needs the props
    // boards outside: those round the opening stay, those in it go one by one
    const frei = [N, A].filter(Boolean);
    nimm({
      id: 'da-aussen',
      name: 'Schalung',
      p: ohne(F[0], F[1], W.zb, oben, frei).map(([p, q, z0, z1]) =>
        box('bestand:aussen', p, q, -ta, 0, z0, z1, H.schalung === 'z' ? 'z' : 'x')
      ),
      m: 'bestand:aussen',
      mass: null,
      kg: 20,
      lager: 'bretter',
      da: true,
    });
    // a surface in single boards: [[a0, a1, z0, z1] …], each a stretch of one board
    const reihen = (L0, dir) =>
      L0.flatMap(([p, q, z0, z1]) => {
        const out = [],
          [u0, u1] = dir === 'z' ? [p, q] : [z0, z1],
          n0 = dir === 'z' ? W.a0 : W.zb;
        for (let i = Math.floor((u0 - n0) / BR + 1e-6); n0 + i * BR < u1 - 1e-3; i++) {
          const v0 = Math.max(u0, n0 + i * BR),
            v1 = Math.min(u1, n0 + (i + 1) * BR);
          if (v1 - v0 < 0.012) continue;
          out.push(dir === 'z' ? [v0, v1, z0, z1] : [p, q, v0, v1]);
        }
        return out;
      });
    const brett = (id, name, q, y0, y1, mm, x, dir) =>
      holz(
        id,
        name,
        box(mm, q[0], q[1], y0, y1, q[2], q[3], dir === 'z' ? 'z' : 'x'),
        [
          r3(100 * (dir === 'z' ? q[1] - q[0] : q[3] - q[2])),
          r3(100 * (y1 - y0)),
          r3(100 * (dir === 'z' ? q[3] - q[2] : q[1] - q[0])),
        ].map(v => Math.round(v * 10) / 10),
        Object.assign({ lager: 'bretter' }, x)
      );
    const altBrett = N
      ? reihen(ohne(N.a0, N.a1, N.s, N.h, A ? [A] : []), H.schalung).map((q, i) =>
          brett('alt-brett-' + (i + 1), 'altes Brett', q, -ta, 0, 'bestand:aussen', WEG, H.schalung)
        )
      : [];
    // inside: lining and wadding of the field
    const innenAlt = [],
      daemmAlt = [],
      feld = q => ohne(F[0], F[1], W.zf, oben, q);
    if (innen && !N)
      nimm({
        id: 'da-innen',
        name: 'Verkleidung innen',
        p: feld([A]).map(q => box('bestand:innen', q[0], q[1], -T, -T + ti, q[2], q[3])),
        m: 'bestand:innen',
        mass: null,
        kg: 20,
        lager: 'platten',
        ...DA,
      });
    else if (innen) {
      const spalten = [];
      for (const [p, q, z0, z1] of feld(A ? [A] : [])) {
        const n = Math.max(1, Math.round((q - p) / 0.6));
        for (let i = 0; i < n; i++) spalten.push([p + ((q - p) * i) / n, p + ((q - p) * (i + 1)) / n, z0, z1]);
      }
      spalten.forEach((q, i) =>
        innenAlt.push(
          nimm({
            id: 'alt-innen-' + (i + 1),
            name: 'Verkleidung innen',
            p: [box('bestand:innen', q[0], q[1], -T, -T + ti, q[2], q[3])],
            m: 'bestand:innen',
            mass: [Math.round(100 * (q[1] - q[0])), 1.4, Math.round(100 * (q[3] - q[2]))],
            kg: Math.max(0.5, Math.round((q[1] - q[0]) * (q[3] - q[2]) * 7 * 10) / 10),
            lager: 'platten',
            ...WEG,
          })
        )
      );
    }
    // wadding between the timbers: the bays of the field
    const gefache = (offen, hoelzer) => {
      const G = ohne(F[0], F[1], zPl, oben - KW, offen.concat(hoelzer));
      return G.filter(([p, q, z0, z1]) => q - p > 0.07 && z1 - z0 > 0.07);
    };
    const hoelzerVon = re =>
      teile
        .filter(q => re(q) && q.lager === 'holz' && q.p[0].t === 'box')
        .map(q => {
          const k = q.p[0].a,
            a = [o + sg * k[0], o + sg * k[1]].sort((x, y) => x - y);
          return { a0: a[0], a1: a[1], s: k[4], h: k[5] };
        });
    if (innen && N)
      gefache(
        A ? [A] : [],
        hoelzerVon(q => q.da)
      ).forEach((q, i) =>
        daemmAlt.push(
          nimm({
            id: 'alt-daemmung-' + (i + 1),
            name: 'alte Dämmung',
            p: [box('daemmung', q[0], q[1], yS[0] + 0.004, yS[1] - 0.004, q[2], q[3])],
            m: 'daemmung',
            mass: null,
            kg: 0.6,
            lager: 'klein',
            ...WEG,
          })
        )
      );
    // floor and rafters to lean on
    nimm({
      id: 'da-boden',
      name: 'Fußboden',
      p: [box('holz', F[0] - 0.3, F[1] + 0.3, -T - 1.5, -T, W.zf - 0.04, W.zf)],
      m: 'holz',
      mass: null,
      kg: 40,
      lager: 'platten',
      da: true,
      fest: true,
    });
    const zD = oben; // the ceiling's timbers rest on the plate
    nimm({
      id: 'da-decke',
      name: 'Sparren',
      p: ST.concat(ST.length ? [] : [o]).map(a => box('holz', a - KW / 2, a + KW / 2, -T - 1.5, 0, zD, zD + 0.12, 'y')),
      m: 'holz',
      mass: null,
      kg: 40,
      lager: 'holz',
      da: true,
      fest: true,
    });
    // --- the old window or door
    const altTeil = [];
    if (A) {
      const mm = -T / 2,
        d = T / 2 + 0.01,
        f = 0.05,
        z0 = aT ? W.zf : A.s,
        wm = 'bestand:rahmen',
        b = A.a1 - A.a0,
        kg = Math.round((aT ? 18 : 26) * b * (A.h - z0) * 10) / 10;
      altTeil.push(
        nimm({
          id: 'alt-fluegel',
          name: aT ? 'altes Türblatt' : 'alter Fensterflügel',
          p: aT
            ? [box(wm, A.a0 + f, A.a1 - f, mm - 0.02, mm + 0.02, z0 + 0.01, A.h - f, 'z')]
            : [
                box(wm, A.a0 + f, A.a1 - f, mm - 0.02, mm + 0.02, z0 + f, z0 + 2 * f, 'x'),
                box(wm, A.a0 + f, A.a1 - f, mm - 0.02, mm + 0.02, A.h - 2 * f, A.h - f, 'x'),
                box(wm, A.a0 + f, A.a0 + 2 * f, mm - 0.02, mm + 0.02, z0 + 2 * f, A.h - 2 * f, 'z'),
                box(wm, A.a1 - 2 * f, A.a1 - f, mm - 0.02, mm + 0.02, z0 + 2 * f, A.h - 2 * f, 'z'),
                box('glas', A.a0 + 2 * f, A.a1 - 2 * f, mm - 0.004, mm + 0.004, z0 + 2 * f, A.h - 2 * f),
              ],
          m: wm,
          mass: [Math.round(100 * (b - 2 * f)), 4, Math.round(100 * (A.h - z0 - 2 * f))],
          kg: Math.round(kg * 6) / 10,
          lager: aT ? 'platten' : 'glas',
          ...WEG,
        }),
        nimm({
          id: 'alt-rahmen',
          name: aT ? 'alte Zarge' : 'alter Fensterrahmen',
          p: [
            box(wm, A.a0, A.a0 + f, mm - d, mm + d, z0, A.h, 'z'),
            box(wm, A.a1 - f, A.a1, mm - d, mm + d, z0, A.h, 'z'),
            box(wm, A.a0 + f, A.a1 - f, mm - d, mm + d, A.h - f, A.h, 'x'),
            ...(aT ? [] : [box(wm, A.a0 + f, A.a1 - f, mm - d, mm + d, z0, z0 + f, 'x')]),
          ],
          m: wm,
          mass: null,
          kg: Math.round(kg * 4) / 10,
          lager: 'holz',
          ...WEG,
        })
      );
    }
    // ---------------------------------------------------------------- hands ----------------------------------------------------------------
    let G = [],
      zeit = 0;
    const AUS = [0, 1],
      INN = [0, -1];
    const g = (wer, art, an, n, x = {}) =>
        G.push(Object.assign({ wer, art, an: an.map(r3), n, teil: null, mit: null, dauer: 5, zeit }, x)),
      dann = () => zeit++;
    const kiste = p => {
      const k = [9e9, -9e9, 9e9, -9e9, 9e9, -9e9];
      for (const q of p) {
        const K =
          q.t === 'prism'
            ? [
                Math.min(...q.poly.map(v => v[0])),
                Math.max(...q.poly.map(v => v[0])),
                q.a0,
                q.a1,
                Math.min(...q.poly.map(v => v[1])),
                Math.max(...q.poly.map(v => v[1])),
              ]
            : q.t === 'pipe'
              ? [
                  q.c[0] - (q.ax === 'x' ? q.len / 2 : q.r),
                  q.c[0] + (q.ax === 'x' ? q.len / 2 : q.r),
                  q.c[1] - q.r,
                  q.c[1] + q.r,
                  q.c[2] - (q.ax === 'z' ? q.len / 2 : q.r),
                  q.c[2] + (q.ax === 'z' ? q.len / 2 : q.r),
                ]
              : q.a;
        for (let i = 0; i < 6; i += 2) {
          k[i] = Math.min(k[i], K[i]);
          k[i + 1] = Math.max(k[i + 1], K[i + 1]);
        }
      }
      return k;
    };
    const mitte = id => {
      const k = kiste(BY.get(id).p);
      return [(k[0] + k[1]) / 2, (k[2] + k[3]) / 2, (k[4] + k[5]) / 2];
    };
    // heavy or long: two carry
    const zwei = id => {
      const q = BY.get(id);
      return q.kg > 25 || (q.mass && q.mass[2] > 300);
    };
    const bring = (id, wer, n, wer2 = null) => {
      const x = wer2 !== null || zwei(id) ? { mit: wer2 === null ? (wer + 1) % 4 : wer2 } : {},
        an = mitte(id);
      g(wer, 'tragen', an, n, Object.assign({ teil: id, dauer: 4 }, x));
      dann();
      g(wer, 'setzen', an, n, Object.assign({ teil: id, dauer: 3 }, x));
      dann();
    };
    const S = [],
      schritt = (id, phase, titelS, x, fn) => {
        G = [];
        zeit = 0;
        if (fn) fn();
        S.push(
          Object.assign(
            {
              id,
              nr: S.length + 1,
              phase,
              titel: titelS,
              was: '',
              achten: '',
              fehler: '',
              sicher: '',
              werkzeug: [],
              material: [],
              leute: 2,
              minuten: 30,
              warten: 0,
              setzt: [],
              nimmt: [],
            },
            x,
            { griffe: G }
          )
        );
      };
    // ---------------------------------------------------------------- the steps ----------------------------------------------------------------
    const ueber = z => cm(z - W.zf), // over the floor
      zF = N && !nT ? N.s : W.zf,
      hF = N ? N.h - zF : 0,
      lSt = r3(oben - KW - zPl),
      xM = 0,
      yI = yS[0],
      ecke = Math.min(N ? N.a0 - W.a0 : A.a0 - W.a0, W.a1 - (N ? N.a1 : A.a1)),
      vorWand = [
        ...new Set(
          (W.innen || [])
            .filter(q => q.a1 > F[0] - 0.4 && q.a0 < F[1] + 0.4 && q.z1 > W.zf + 0.3 && q.z0 < oben - 0.3)
            .map(q => q.name)
        ),
      ],
      FESTES = /Ofen|Küche|WC|Waschbecken|schalter|Wandbrett|regal/,
      moebel = vorWand.filter(q => !FESTES.test(q)),
      fest = vorWand.filter(q => FESTES.test(q)),
      raeumen =
        (moebel.length ? `Zuerst ${und(moebel.map(wen))} wegräumen. ` : '') +
        (fest.length
          ? `${und(fest.map((q, i) => (i ? wen(q) : wen(q).replace(/^./, c => c.toUpperCase()))))} mit einer Decke gegen Staub schützen. `
          : ''),
      stuetzen = !!N && (traegt || bestand),
      alteDran = e && e.von && !oA; // its window comes out of another wall
    const warnung = traegt ? 'Diese Wand trägt: vorher einen Zimmermann oder Statiker draufsehen lassen. ' : '';
    // ---- before
    schritt(
      'klaeren',
      'Vorbereiten',
      N ? 'Erst klären, dann öffnen' : 'Erst nachsehen',
      {
        was: N
          ? `${
              W.traegt === 'sparren'
                ? 'Auf dieser Wand liegen die Sparren. Sie trägt Dach und Schnee, auch während ihr arbeitet: Deshalb wird erst abgestützt und dann geöffnet.'
                : W.traegt === 'first'
                  ? 'Im Giebel trägt die Mitte den First, dort steht oft ein Pfosten. Deshalb wird erst abgestützt und dann geöffnet.'
                  : 'Diese Wand trägt kein Dach, sie hält das Haus gerade. Geöffnet wird trotzdem erst, wenn der neue Rahmen steht.'
            } Klopft die Wand ab und sucht mit einem dünnen Nagel, wo die Ständer stehen. Schaut nach, ob im Feld ein Kabel oder Rohr läuft.`
          : `Schaut nach, wie die Wand neben ${aT ? 'der Tür' : 'dem Fenster'} aufgebaut ist: wie dick die Bretter sind, in welche Richtung sie laufen, was dahinter liegt. So wird das geschlossene Feld genau wie der Rest.`,
        achten: N
          ? 'Ihr wisst, wo jeder Ständer steht, und im Feld liegt keine Leitung. Sonst zuerst die Sicherung heraus.'
          : 'Neue Bretter so breit und so dick wie die alten. Nur dann fällt später niemandem etwas auf.',
        fehler: N
          ? 'Einfach lossägen. Kabel liegen oft genau dort, wo niemand sie vermutet.'
          : 'Bretter nach Gefühl kaufen. Zwei Millimeter Unterschied sieht man bei jeder tiefen Sonne.',
        sicher: `${N ? warnung : ''}Graue, harte Platten aus der Zeit vor 1993 können Asbest enthalten: nicht sägen, nicht brechen, erst prüfen lassen.`,
        werkzeug: N
          ? ['Maßband', 'Leitungssucher', 'dünner Nagel und Hammer', 'Taschenlampe']
          : ['Maßband', 'Taschenlampe'],
        material: ['Bleistift und Skizze'],
        minuten: N ? 40 : 20,
      },
      () => {
        g(0, N ? 'klopfen' : 'messen', [xM - 0.2, -T, W.zf + 1.3], INN, { dauer: 6 });
        g(2, 'schauen', [xM + 0.5, 0, 1.4], AUS, { dauer: 6 });
        dann();
        g(1, 'messen', [xM, 0, (mit.s + mit.h) / 2], AUS, { dauer: 5 });
      }
    );
    const risse = [];
    if (N) {
      const y = [0.001, 0.005],
        w = 0.008,
        L1 = [
          ['riss-1', N.a0 - w, N.a0, N.s, N.h],
          ['riss-2', N.a1, N.a1 + w, N.s, N.h],
          ['riss-3', N.a0 - w, N.a1 + w, N.h, N.h + w],
        ];
      if (!nT) L1.push(['riss-4', N.a0 - w, N.a1 + w, N.s - w, N.s]);
      for (const [id, a0, a1, z0, z1] of L1)
        risse.push(
          nimm({
            id,
            name: 'Riss mit Kreide',
            p: [box('trimw', a0, a1, y[0], y[1], z0, z1)],
            m: 'trimw',
            mass: null,
            kg: 0.1,
            lager: 'klein',
            ...HILF,
          })
        );
      schritt(
        'anzeichnen',
        'Vorbereiten',
        'Öffnung anzeichnen, innen wie außen gleich',
        {
          was: `Innen anzeichnen: ${mass(ecke)} neben der Hausecke beginnt die Öffnung, ${cm(breit)} breit, ${nT ? `vom Boden bis ${m(N.h - W.zf)} hoch` : `von ${ueber(N.s)} bis ${ueber(N.h)} über dem Boden`}. An den Ecken mit einem langen Bohrer waagrecht nach außen durchbohren. Außen die Löcher mit einer geraden Latte verbinden: So liegt der Riss auf beiden Seiten gleich.`,
          achten: `Beide Diagonalen sind gleich lang, ${m(Math.hypot(breit, N.h - (nT ? W.zf : N.s)))}. Dann ist die Öffnung rechtwinklig.`,
          fehler:
            'Innen und außen getrennt messen. Zwei Zentimeter Versatz reichen, und der Rahmen passt nicht hinein.',
          werkzeug: ['Maßband', 'Wasserwaage', 'Akkubohrer', 'langer Holzbohrer 8 mm', 'gerade Latte'],
          material: ['Kreide oder Bleistift'],
          minuten: 40,
          setzt: risse,
        },
        () => {
          g(1, 'messen', [xM, -T, W.zf + 1.4], INN, { dauer: 5 });
          g(3, 'wasserwaage', [X(N.a0), -T, W.zf + 1.2], INN, { dauer: 5 });
          dann();
          g(1, 'bohren', [X(N.a0), -T, N.h - 0.02], INN, { dauer: 5 });
          g(0, 'schauen', [X(N.a1), 0, N.h - 0.1], AUS, { dauer: 5 });
          dann();
          g(0, 'messen', [xM, 0, N.h], AUS, { dauer: 5 });
          g(2, 'wasserwaage', [X(N.a1), 0, 1.3], AUS, { dauer: 5 });
        }
      );
    }
    // ---- the timber cut on trestles before the house
    const vy = 2.2,
      stand = [];
    const bock = (id, x) =>
      stand.push(
        nimm({
          id,
          name: 'Bock',
          p: [
            { t: 'box', m: 'holz', a: [x - 0.05, x + 0.05, vy - 0.42, vy + 0.42, 0.7, 0.78], g: 'y' },
            ...[-0.34, 0.34].flatMap(dy =>
              [-0.14, 0.14].map(dx => ({
                t: 'box',
                m: 'holz',
                a: [r3(x + dx - 0.025), r3(x + dx + 0.025), r3(vy + dy - 0.025), r3(vy + dy + 0.025), 0, 0.7],
                g: 'z',
              }))
            ),
          ],
          m: 'holz',
          mass: null,
          kg: 6,
          lager: 'klein',
          ...HILF,
        })
      );
    bock('bock-1', -0.8);
    bock('bock-2', 0.8);
    stand.push(
      nimm({
        id: 'werkholz',
        name: 'Holz auf den Böcken',
        p: [{ t: 'box', m: 'holz', a: [-1.1, 1.1, vy - 0.03, vy + 0.03, 0.78, 0.84], g: 'x' }],
        m: 'holz',
        mass: [6, 6, 220],
        kg: 4,
        lager: 'holz',
        ...HILF,
      })
    );
    const rest = A
        ? (N && U ? ohne(A.a0, A.a1, A.s, A.h, [N]) : [[A.a0, A.a1, A.s, A.h]]).filter(
            q => q[1] - q[0] > 0.03 && q[3] - q[2] > 0.03
          )
        : [],
      // behind upright boards lie rails, behind level boards stand studs
      stehend = H.schalung !== 'z',
      riegelL = [];
    rest
      .flatMap(q => ohne(q[0], q[1], q[2], q[3], NH))
      .forEach(([p, q, z0, z1], j) => {
        if (q - p < 0.1 || z1 - z0 < 0.1) return;
        const zz = Math.max(z0, innen ? unten : zPl);
        if (stehend) {
          const n = Math.max(0, Math.ceil((q - p) / 0.45) - 1);
          for (let i = 1; i <= Math.max(1, n); i++) {
            const a = p + ((q - p) * i) / (Math.max(1, n) + 1);
            if (q - p < 0.2) break;
            riegelL.push([
              `gefach-${j + 1}-${i}`,
              'neuer Stiel im Feld',
              a - KW / 2,
              a + KW / 2,
              zz + (aT && z0 <= W.zb + 1e-3 && innen ? KW : 0),
              z1,
              'z',
            ]);
          }
        } else {
          const n = Math.max(1, Math.ceil((z1 - zz) / 0.6) - 1);
          for (let i = 1; i <= n; i++) {
            const z = zz + ((z1 - zz) * i) / (n + 1);
            riegelL.push([`gefach-${j + 1}-${i}`, 'neuer Riegel im Feld', p, q, z - KW / 2, z + KW / 2, 'x']);
          }
        }
        // a door closed: the bottom plate runs through again
        if (aT && innen && z0 <= W.zb + 1e-3)
          riegelL.push([`gefach-${j + 1}-schwelle`, 'Stück Schwelle', p, q, unten, unten + KW, 'x']);
      });
    const altesFenster =
        oA && N && !nT && !aT && Math.abs(breit - (A.a1 - A.a0)) < 0.02 && Math.abs(N.h - N.s - (A.h - A.s)) < 0.02,
      einsatz =
        e && e.art === 'durch'
          ? ''
          : (oA && N && nT === aT && (altesFenster || (nT && Math.abs(breit - (A.a1 - A.a0)) < 0.02))) || alteDran
            ? 'alt'
            : 'neu',
      stueckliste = [];
    if (N) {
      stueckliste.push(`zwei Stiele 6 × 6 cm, je ${m(lSt)}`);
      if (eigen) stueckliste.push(`ein Sturz ${st.b} × ${st.h} cm, ${mass(breit)}`);
      if (!nT) stueckliste.push(`ein Riegel 6 × 6 cm, ${mass(breit)}`);
    }
    if (riegelL.length)
      stueckliste.push(
        `${riegelL.length === 1 ? 'ein Holz' : zahl(riegelL.length) + ' Hölzer'} 6 × 6 cm für das alte Feld`
      );
    schritt(
      'zuschneiden',
      'Vorbereiten',
      N ? 'Hölzer zuschneiden' : 'Hölzer und Bretter zuschneiden',
      {
        was: `Auf zwei Böcken vor dem Haus zuschneiden: ${und(stueckliste.length ? stueckliste : ['die Bretter für das alte Feld'])}. Trockenes, gerades Holz ohne große Äste nehmen, das von eurer Säge sollte mindestens ein Jahr trocken gelegen haben.${
          N && einsatz === 'neu'
            ? ` ${nT ? 'Die Tür' : 'Das Fenster'} steht schon bereit und ist nachgemessen: Der Rahmen ist ringsum einen Zentimeter kleiner als die Öffnung.`
            : ''
        }${N && einsatz === 'alt' ? ` ${nT ? 'Die alte Tür' : 'Das alte Fenster'} kommt wieder hinein, also jetzt nachmessen: Der Rahmen ist ringsum einen Zentimeter kleiner als die Öffnung.` : ''}`,
        achten: N
          ? `Die Stiele am Haus messen, nicht nach dem Plan: Abstand zwischen ${innen ? 'Schwelle' : 'Boden'} und Rähm, dazu zwei Millimeter. Dann klemmen sie.`
          : 'Jedes Holz am Loch anhalten und anzeichnen. Alte Öffnungen sind selten ganz gerade.',
        fehler: 'Alles nach dem Plan zuschneiden, bevor die Wand offen ist. Erst messen, dann sägen.',
        sicher: 'Schutzbrille und Gehörschutz. Das Holz liegt fest auf den Böcken, niemand hält es frei in der Hand.',
        werkzeug: ['Handsäge oder Akku-Kreissäge', 'Winkel', 'Maßband', 'zwei Böcke'],
        material: stueckliste.length ? stueckliste : ['Bretter wie die alten'],
        minuten: 60,
        setzt: stand,
      },
      () => {
        bring('werkholz', 1, AUS);
        g(2, 'messen', [-0.3, vy, 0.86], INN, { dauer: 4 });
        dann();
        g(0, 'saegen', [0.92, vy, 0.82], AUS, { dauer: 7 });
        g(1, 'halten', [-0.85, vy, 0.84], INN, { dauer: 7 });
      }
    );
    // ---- the props inside
    const stz = [];
    if (stuetzen) {
      const y = -T - STUETZ - (innen ? 0 : KW),
        l0 = Math.max(F[0] - 0.1, W.a0 + T + 0.05),
        l1 = Math.min(F[1] + 0.1, W.a1 - T - 0.05),
        n = l1 - l0 > 1.9 ? 3 : 2,
        zK = zD - 0.1;
      stz.push(
        holz(
          'stuetz-bohle',
          'Bohle',
          box('holz', l0, l1, y - 0.1, y + 0.1, W.zf, W.zf + 0.04, 'x'),
          [20, 4, Math.round(100 * (l1 - l0))],
          HILF
        ),
        holz(
          'stuetz-holz',
          'Kantholz unter den Sparren',
          box('holz', l0, l1, y - 0.05, y + 0.05, zK, zD, 'x'),
          [10, 10, Math.round(100 * (l1 - l0))],
          HILF
        )
      );
      for (let i = 0; i < n; i++) {
        const a = l0 + 0.2 + ((l1 - l0 - 0.4) * i) / (n - 1);
        stz.push(
          nimm({
            id: 'stuetze-' + (i + 1),
            name: 'Stahlstütze',
            p: [
              {
                t: 'pipe',
                m: 'stahl',
                ax: 'z',
                c: [X(a), r3(y), r3((W.zf + 0.04 + zK) / 2)],
                len: r3(zK - W.zf - 0.04),
                r: 0.03,
              },
            ],
            m: 'stahl',
            mass: null,
            kg: 14,
            lager: 'holz',
            ...HILF,
          })
        );
      }
      schritt(
        'stuetzen',
        'Abstützen',
        'Das Dach abstützen',
        {
          was: `${raeumen}Innen, ${cm(STUETZ)} vor der Wand, eine Bohle auf den Boden legen. Darüber ein Kantholz 10 × 10 cm quer unter die Sparren halten und mit ${zahl(n)} Stahlstützen festklemmen. Nur so weit drehen, bis alles satt anliegt.`,
          achten: 'Die Stützen stehen lotrecht und lassen sich mit der Hand nicht mehr verschieben.',
          fehler: 'Zu fest drehen. Wer das Dach anhebt, reißt oben die Dachhaut auf.',
          sicher:
            `Keiner steht unter dem Kantholz, solange es nicht geklemmt ist. ${traegt ? 'Wie viele Stützen und welcher Sturz nötig sind, klärt vorher ein Zimmermann.' : ''}`.trim(),
          werkzeug: ['Wasserwaage', 'Hammer', 'Leiter'],
          material: [`${zahl(n)} Stahlstützen (gibt es zu mieten)`, 'Bohle 4 × 20 cm', 'Kantholz 10 × 10 cm'],
          leute: 3,
          minuten: 45,
          setzt: stz,
        },
        () => {
          bring('stuetz-bohle', 1, INN);
          bring('stuetz-holz', 1, INN, 3);
          for (let i = 0; i < n; i++) bring('stuetze-' + (i + 1), 0, INN);
          g(0, 'wasserwaage', [mitte('stuetze-1')[0], y, W.zf + 1.2], INN, { dauer: 5 });
        }
      );
    }
    // ---- the old window comes out before, where the new opening takes its place
    const ausbau = () =>
      schritt(
        'ausbauen',
        N ? 'Öffnen' : 'Ausbauen',
        `${aT ? 'Alte Tür' : 'Altes Fenster'} herausnehmen`,
        {
          was: `${aT ? 'Das Türblatt aushängen' : 'Den Flügel aushängen oder die Scheibe mit Klebeband sichern'}. Dann die Deckbretter ringsum lösen, die Schrauben im Rahmen suchen und den Rahmen im Ganzen nach außen ziehen.${einsatz === 'alt' && N ? ' Beides kommt gleich wieder hinein, also Schrauben und Bänder in eine Dose.' : ` ${waren === 'Tür' ? 'Eine alte Tür' : 'Ein altes Fenster'} hebt man auf: ${aT ? 'für den Schuppen' : 'daraus wird ein Frühbeet oder eine Wand im Wintergarten'}.`}`,
          achten:
            'Der Rahmen ist ringsum frei, bevor jemand zieht. Hängt er noch, steckt irgendwo ein übermalter Nagel.',
          fehler: 'Mit dem Brecheisen gegen das Glas hebeln. Immer am Holz ansetzen, mit einem Klotz darunter.',
          sicher: aT
            ? 'Ein Türblatt ist schwerer, als es aussieht: zu zweit aushängen.'
            : 'Handschuhe und Schutzbrille: Alte Scheiben brechen leicht.',
          werkzeug: ['Kuhfuß', 'Schraubendreher', 'Akkuschrauber', 'Holzklotz'],
          material: ['Klebeband'],
          minuten: 40,
          nimmt: altTeil,
        },
        () => {
          const q = mitte('alt-fluegel');
          g(0, 'schrauben', [X(A.a0), 0, q[2] + 0.2], AUS, { dauer: 5 });
          dann();
          g(1, 'halten', [q[0] - 0.15, 0, q[2]], AUS, { teil: 'alt-fluegel', mit: 0, dauer: 5 });
          dann();
          g(3, 'klopfen', [X(A.a1), 0, q[2]], AUS, { dauer: 5 });
          g(1, 'halten', [q[0], 0, q[2]], AUS, { dauer: 5 });
        }
      );
    if (A && (U || !N)) ausbau();
    // ---- inside bare
    const freilegen = () =>
      schritt(
        'innen',
        'Öffnen',
        'Innen freilegen',
        {
          was: `${stuetzen ? '' : raeumen}Auf ${mass(F[1] - F[0])} Breite die Verkleidung vom Boden bis zur Decke lösen: Nägel mit dem Kuhfuß ziehen, jedes Stück auf der Rückseite nummerieren. Dahinter das Papier und die Dämmung herausnehmen und trocken lagern.`,
          achten:
            'Schwelle, Ständer und Rähm liegen frei, das Holz ist hell und fest. Dunkel oder weich heißt feucht: erst dort reparieren.',
          fehler: 'Die Verkleidung herunterreißen. Heile Stücke passen am Ende wieder genau.',
          sicher: 'Handschuhe, Brille und Staubmaske: Alte Dämmung staubt und juckt.',
          werkzeug: ['Kuhfuß', 'Hammer', 'Akkuschrauber', 'Leiter'],
          material: ['Säcke für die Dämmung'],
          minuten: 60,
          nimmt: innenAlt.concat(daemmAlt),
        },
        () => {
          g(1, 'klopfen', [X(F[0] + 0.3), -T, W.zf + 1.5], INN, { dauer: 6 });
          g(3, 'halten', [X(F[1] - 0.3), -T, W.zf + 1.2], INN, { dauer: 6 });
          dann();
          if (innenAlt.length) g(1, 'halten', mitte(innenAlt[0]), INN, { teil: innenAlt[0], mit: 3, dauer: 5 });
          g(2, 'schauen', [xM, yI, W.zf + 1.1], INN, { dauer: 5 });
        }
      );
    // the wadding and the lining put back: the bays as they are now
    const innenNeu = [];
    if (N) {
      if (innen) freilegen();
      // ---- the new studs
      for (const [id, a0] of [
        ['stiel-1', N.a0 - KW],
        ['stiel-2', N.a1],
      ])
        holz(id, 'neuer Stiel', schraeg('holz', a0, a0 + KW, yS[0], yS[1], zPl, zO, 'z'), [
          6,
          6,
          Math.round(100 * (zO(a0 + KW / 2) - zPl)),
        ]);
      const altStiele = altWeg.filter(id => /stiel/.test(id));
      schritt(
        'stiele',
        'Tragen',
        altStiele.length ? 'Alte Stiele heraus, zwei neue hinein' : 'Zwei Stiele einsetzen',
        {
          was: `${altWeg.length ? 'Jetzt, wo die Stützen tragen, die alten Hölzer um das Fenster herausnehmen. '.replace('das Fenster', aT ? 'die Tür' : 'das Fenster') : ''}Links und rechts der Öffnung je einen Stiel 6 × 6 cm, ${m(lSt)} lang, stramm zwischen ${innen ? 'Schwelle' : 'Boden'} und Rähm klopfen. Lotrecht ausrichten, dann oben und unten von beiden Seiten schräg verschrauben, je vier Schrauben 5 × 80.`,
          achten: `Zwischen den beiden Stielen sind es unten, in der Mitte und oben genau ${cm(breit)}.`,
          fehler:
            'Einen zu kurzen Stiel unterlegen. Er muss klemmen: Das Holz trägt, die Schrauben halten es nur an seinem Platz.',
          sicher: '',
          werkzeug: ['Hammer', 'Wasserwaage', 'Akkuschrauber', 'Maßband'],
          material: ['zwei Stiele 6 × 6 cm', 'sechzehn Schrauben 5 × 80'],
          minuten: 40,
          setzt: ['stiel-1', 'stiel-2'],
          nimmt: altWeg,
        },
        () => {
          bring('stiel-1', 1, INN);
          g(1, 'haemmern', [mitte('stiel-1')[0], yI, W.zf + 0.3], INN, { dauer: 4 });
          g(3, 'wasserwaage', [mitte('stiel-1')[0], yI, W.zf + 1.3], INN, { dauer: 4 });
          dann();
          bring('stiel-2', 0, INN);
          g(0, 'schrauben', [mitte('stiel-2')[0], yI, W.zf + 0.15], INN, { dauer: 5 });
          g(1, 'schrauben', [mitte('stiel-1')[0], yI, W.zf + 1.9], INN, { dauer: 5 });
        }
      );
      // ---- the header, then nothing stands in the way
      if (eigen)
        holz('sturz', 'Sturz', box('holz', N.a0, N.a1, yS[0], yS[1], N.h, zS, 'x'), [
          st.b,
          Math.round(100 * (zS - N.h)),
          Math.round(100 * breit),
        ]);
      const nS = schnitt.length;
      // (the plate is the header: only the old studs under it go)
      if (!eigen && nS)
        schritt(
          'sturz',
          'Tragen',
          'Alten Ständer herausnehmen',
          {
            was: `In der Öffnung ${nS === 1 ? 'steht ein alter Ständer' : `stehen ${zahl(nS)} alte Ständer`}. Direkt unter dem Rähm und unten waagrecht durchsägen und herausnehmen. Einen eigenen Sturz braucht es hier nicht: Über der Öffnung liegt schon das Rähm.`,
            achten: 'Das Rähm liegt gerade und ist fest mit beiden neuen Stielen verschraubt.',
            fehler: 'Das Rähm einsägen. Es hält die Wand oben zusammen und bleibt immer ganz.',
            sicher: traegt
              ? 'Erst sägen, wenn die Stützen stehen. Ob das Rähm allein reicht, sagt ein Zimmermann oder Statiker.'
              : 'Beim letzten Sägeschnitt hält einer das Ständerstück fest.',
            werkzeug: ['Handsäge', 'Winkel', 'Akkuschrauber', 'Leiter'],
            material: ['acht Schrauben 6 × 120'],
            leute: 2,
            minuten: 30,
            nimmt: schnitt.map(k => 'alt-staender-' + k),
          },
          () => {
            const q = mitte('alt-staender-' + schnitt[0]);
            g(1, 'saegen', [q[0], yI, W.zf + 1.85], INN, { dauer: 6 });
            g(3, 'halten', [q[0], yI, W.zf + 1.2], INN, { dauer: 6 });
          }
        );
      if (eigen)
        schritt(
          'sturz',
          'Tragen',
          nS ? 'Alten Ständer trennen, Sturz einsetzen' : 'Sturz einsetzen',
          {
            was: `${
              nS
                ? `In der Öffnung ${nS === 1 ? 'steht ein alter Ständer' : `stehen ${zahl(nS)} alte Ständer`}. ${nS === 1 ? 'Ihn' : 'Sie'} ${ueber(zS)} ${nT ? 'über dem Boden und unten an der Schwelle' : `und ${ueber(zR)} über dem Boden`} waagrecht durchsägen und das Stück dazwischen herausnehmen. `
                : 'Kein alter Ständer steht im Weg. '
            }Den Sturz ${st.b} × ${st.h} cm hochkant zwischen die Stiele schieben${nS && !knapp ? `, bis ${nS === 1 ? 'der Rest des alten Ständers' : 'die Reste der alten Ständer'} darauf ${nS === 1 ? 'steht' : 'stehen'}` : ''}, und an beiden Enden mit Balkenwinkeln und Schrauben 6 × 120 befestigen.${
              knapp
                ? ' Hier ist oben kaum Platz: Der Sturz sitzt direkt unter dem Rähm und wird mit ihm verschraubt, beide tragen zusammen.'
                : ''
            }`,
            achten: `Der Sturz liegt in Waage, seine Unterkante ${nT ? m(N.h - W.zf) : ueber(N.h)} über dem Boden. Auf ihm ist nirgends ein Spalt.`,
            fehler: 'Erst die ganze Wand aufschneiden und dann den Sturz suchen. Bis dahin hängt das Dach in der Luft.',
            sicher: traegt
              ? `Erst sägen, wenn die Stützen stehen.${st.frage || breit > 1.25 || knapp ? ' Ob dieser Sturz reicht, sagt ein Zimmermann oder Statiker.' : ' Den Sturz vorher von einem Zimmermann bestätigen lassen.'}`
              : 'Beim letzten Sägeschnitt hält einer das Ständerstück fest.',
            werkzeug: ['Handsäge', 'Winkel', 'Wasserwaage', 'Akkuschrauber', 'Leiter'],
            material: [`Sturz ${st.b} × ${st.h} cm`, 'zwei Balkenwinkel', 'acht Schrauben 6 × 120'],
            leute: 3,
            minuten: 60,
            setzt: ['sturz'],
            nimmt: schnitt.map(k => 'alt-staender-' + k),
          },
          () => {
            if (nS) {
              const q = mitte('alt-staender-' + schnitt[0]);
              g(1, 'saegen', [q[0], yI, Math.min(zS, W.zf + 1.9)], INN, { dauer: 6 });
              g(3, 'halten', [q[0], yI, W.zf + 1.2], INN, { dauer: 6 });
              dann();
            }
            bring('sturz', 1, INN, 3);
            g(0, 'schrauben', [X(N.a0), yI, Math.min(zS - 0.04, W.zf + 2)], INN, { dauer: 5 });
            g(1, 'halten', [X(N.a1), yI, N.h + 0.03], INN, { dauer: 5 });
            dann();
            g(3, 'wasserwaage', [xM, yI, N.h], INN, { dauer: 4 });
          }
        );
      if (!nT) {
        holz('riegel', 'Riegel unter dem Fenster', box('holz', N.a0, N.a1, yS[0], yS[1], zR, N.s, 'x'), [
          6,
          6,
          Math.round(100 * breit),
        ]);
        schritt(
          'riegel',
          'Tragen',
          'Riegel unter das Fenster',
          {
            was: `Den Riegel 6 × 6 cm zwischen die Stiele setzen, Oberkante ${ueber(N.s)} über dem Boden${nS ? `, auf ${nS === 1 ? 'dem unteren Rest des alten Ständers' : 'den unteren Resten der alten Ständer'}` : ''}. An beiden Enden schräg verschrauben. Darauf steht nachher das Fenster.`,
            achten: 'Er liegt genau in Waage. Was hier schief ist, ist später am Fenster schief.',
            fehler: 'Das Fenster auf die Schalung stellen. Sie trägt nichts, und in zwei Jahren klemmt der Flügel.',
            werkzeug: ['Wasserwaage', 'Akkuschrauber'],
            material: ['Riegel 6 × 6 cm', 'acht Schrauben 5 × 80'],
            minuten: 20,
            setzt: ['riegel'],
          },
          () => {
            bring('riegel', 0, INN);
            g(0, 'schrauben', [X(N.a0), yI, zR + 0.03], INN, { dauer: 4 });
            g(2, 'wasserwaage', [xM, yI, N.s], INN, { dauer: 4 });
          }
        );
      }
      // ---- only now the outside
      const nimmtAus = altBrett.concat(
        risse,
        teile.filter(q => /^alt-schwelle/.test(q.id)).map(q => q.id)
      );
      schritt(
        'aufschneiden',
        'Öffnen',
        'Jetzt erst außen aufschneiden',
        {
          was: `Der neue Rahmen trägt, jetzt kommt die Außenwand dran. Eine gerade Latte als Führung an den Riss schrauben, die Kreissäge ${cm(innen ? ta + 0.003 : 0.025)} tief einstellen und die Bretter ringsum durchsägen. Innen hält einer das Feld, damit es nicht auf den Boden schlägt.${nT && innen ? ' Zum Schluss die Schwelle zwischen den Stielen heraussägen.' : ''}`,
          achten: `Die Schnitte laufen genau an Stielen${nT ? ' und Sturz' : ', Sturz und Riegel'} entlang.`,
          fehler: 'Über die Ecken hinaussägen. Die letzten Zentimeter macht die Handsäge.',
          sicher:
            'Schutzbrille, Gehörschutz, feste Schuhe. Vorher in den Wetterbericht schauen und eine Plane bereitlegen.',
          werkzeug: ['Akku-Kreissäge', 'Handsäge', 'gerade Latte', 'Kuhfuß'],
          material: ['Plane für die Nacht'],
          minuten: 45,
          nimmt: nimmtAus,
        },
        () => {
          g(0, 'saegen', [X(N.a0), 0, Math.min(1.5, (Math.max(N.s, 0.5) + N.h) / 2)], AUS, { dauer: 7 });
          g(1, 'halten', [xM, -T, W.zf + 1.2], INN, { dauer: 7 });
          dann();
          g(0, 'saegen', [X(N.a1), 0, Math.min(1.5, (Math.max(N.s, 0.5) + N.h) / 2)], AUS, { dauer: 6 });
          g(3, 'halten', [xM + 0.2, 0, 1.2], AUS, { dauer: 6 });
        }
      );
      if (stuetzen)
        schritt(
          'loesen',
          'Öffnen',
          'Stützen langsam lösen',
          {
            was: 'Eine Schnur waagrecht unter den Sturz spannen. Dann jede Stütze eine halbe Umdrehung lösen, reihum, bis sie frei stehen. Der Sturz übernimmt das Dach und setzt sich ein wenig. Danach die Stützen wegräumen.',
            achten: `Der Sturz darf höchstens ${de(Math.max(1, Math.round((breit * 1000) / 300)), 0)} Millimeter nachgeben. Wird es mehr: Stützen wieder anziehen und einen Zimmermann holen.`,
            fehler: `${nT ? 'Die Tür' : 'Das Fenster'} einsetzen, solange die Stützen noch tragen. Setzt sich der Sturz erst danach, klemmt ${nT ? 'sie' : 'es'}.`,
            sicher: 'Nur einer dreht, einer beobachtet den Sturz. Bei einem Knacken anhalten.',
            werkzeug: ['Schnur', 'Hammer'],
            material: [],
            leute: 2,
            minuten: 20,
            nimmt: stz,
          },
          () => {
            g(0, 'schrauben', [mitte('stuetze-1')[0], mitte('stuetze-1')[1], W.zf + 1.1], INN, { dauer: 6 });
            g(2, 'schauen', [xM, 0, N.h], AUS, { dauer: 6 });
          }
        );
      if (A && !U) ausbau();
      // ---- window, door, lining of the passage
      const FA = 0.07,
        rahmen = 'bestand:rahmen',
        z0 = nT ? W.zf : N.s,
        flaeche = breit * (N.h - z0),
        yM = -T / 2,
        dR = T / 2 + 0.01,
        bank = [];
      if (nT) {
        nimm({
          id: 'schwelle',
          name: 'Türschwelle aus Eiche',
          p: [box('eiche', N.a0, N.a1, -T, 0.005, W.zf - 0.02, W.zf + 0.004, 'x')],
          m: 'eiche',
          mass: [Math.round(100 * T), 2.4, Math.round(100 * breit)],
          kg: Math.max(1, Math.round(breit * T * 0.024 * 700 * 10) / 10),
          lager: 'holz',
        });
        nimm({
          id: 'zarge',
          name: 'Zarge',
          p: [
            box(rahmen, N.a0, N.a0 + 0.04, -T, 0.005, W.zf, N.h, 'z'),
            box(rahmen, N.a1 - 0.04, N.a1, -T, 0.005, W.zf, N.h, 'z'),
            box(rahmen, N.a0 + 0.04, N.a1 - 0.04, -T, 0.005, N.h - 0.04, N.h, 'x'),
          ],
          m: rahmen,
          mass: [Math.round(100 * T), 4, Math.round(100 * (N.h - W.zf))],
          kg: Math.round((2 * (N.h - W.zf) + breit) * T * 0.04 * HOLZ * 10) / 10,
          lager: 'holz',
        });
        schritt(
          'rahmen',
          'Einsetzen',
          e.art === 'durch' ? 'Den Durchgang auskleiden' : 'Schwelle und Zarge einsetzen',
          {
            was: `Die Eichenschwelle in ein Bett aus Dichtmasse legen, bündig mit dem Fußboden. Darauf die Zarge stellen, mit Keilpaaren ringsum ausrichten und seitlich in die Stiele schrauben, je Seite an drei Stellen.`,
            achten: `Die Zarge steht in beide Richtungen im Lot, oben wie unten ${cm(breit - 0.08)} im Lichten.`,
            fehler:
              'Die Schrauben gleich fest anziehen. Erst alle locker, dann ausrichten, dann der Reihe nach fest: Sonst biegt sich die Zarge.',
            werkzeug: ['Wasserwaage', 'Akkuschrauber', 'Hammer', 'Keile'],
            material: ['Schwelle aus Eiche', 'Zarge', 'Dichtmasse', 'zwölf Schrauben 6 × 120'],
            minuten: 75,
            setzt: ['schwelle', 'zarge'],
          },
          () => {
            bring('schwelle', 1, AUS);
            bring('zarge', 1, AUS, 0);
            g(2, 'wasserwaage', [X(N.a0), 0, 1.3], AUS, { dauer: 5 });
            g(0, 'schrauben', [X(N.a1), 0, 1.1], AUS, { dauer: 5 });
          }
        );
        if (e.art !== 'durch') {
          nimm({
            id: 'blatt',
            name: einsatz === 'alt' ? 'das alte Türblatt' : 'Türblatt',
            p: [box('bestand:blatt', N.a0 + 0.043, N.a1 - 0.043, -0.05, -0.01, W.zf + 0.005, N.h - 0.043, 'z')],
            m: 'bestand:blatt',
            mass: [Math.round(100 * (breit - 0.09)), 4, Math.round(100 * (N.h - W.zf - 0.05))],
            kg: Math.round(17 * flaeche * 10) / 10,
            lager: 'platten',
            tuer: true,
          });
          schritt(
            'blatt',
            'Einsetzen',
            'Türblatt einhängen',
            {
              was: `Die Bänder an der Zarge anschrauben, das Blatt auf zwei Keile stellen und einhängen${e.art === 'tuer' ? '; es öffnet nach außen' : ', es geht in den Anbau auf'}. Dann das Schloss einsetzen und das Schließblech nach dem Riegel anzeichnen.`,
              achten: 'Ringsum bleiben drei Millimeter Luft, und die Tür bleibt in jeder Stellung stehen.',
              fehler:
                'Das Blatt gleich abhobeln, wenn es streift. Meist hilft es, ein Band um einen Millimeter zu versetzen.',
              werkzeug: ['Akkuschrauber', 'Stechbeitel', 'Hammer', 'Keile'],
              material: ['zwei oder drei Bänder', 'Schloss und Griff'],
              minuten: 60,
              setzt: ['blatt'],
            },
            () => {
              bring('blatt', 1, AUS, 0);
              g(3, 'schrauben', [X(e.band === 1 ? N.a1 : N.a0), 0, 0.5], AUS, { dauer: 5 });
              g(1, 'halten', [X(e.band === 1 ? N.a0 : N.a1), 0, 1.2], AUS, { dauer: 5 });
            }
          );
        }
      } else {
        const f = 0.05,
          p = [
            box(rahmen, N.a0, N.a1, yM - dR, yM + dR, N.s, N.s + f, 'x'),
            box(rahmen, N.a0, N.a1, yM - dR, yM + dR, N.h - f, N.h, 'x'),
            box(rahmen, N.a0, N.a0 + f, yM - dR, yM + dR, N.s + f, N.h - f, 'z'),
            box(rahmen, N.a1 - f, N.a1, yM - dR, yM + dR, N.s + f, N.h - f, 'z'),
          ];
        if (breit > 0.75) p.push(box(rahmen, e.a - f / 2, e.a + f / 2, yM - dR, yM + dR, N.s + f, N.h - f, 'z'));
        p.push(box('glas', N.a0 + f, N.a1 - f, yM - 0.004, yM + 0.004, N.s + f, N.h - f));
        nimm({
          id: 'fenster',
          name: einsatz === 'alt' ? 'das alte Fenster' : 'Fenster',
          p,
          m: rahmen,
          mass: [Math.round(100 * breit), Math.round(200 * dR), Math.round(100 * (N.h - N.s))],
          kg: Math.round(28 * flaeche * 10) / 10,
          lager: 'glas',
        });
        schritt(
          'rahmen',
          'Einsetzen',
          `${einsatz === 'alt' ? 'Das alte Fenster' : 'Fenster'} einsetzen`,
          {
            was: `Das Fenster auf zwei Klötzchen in die Öffnung stellen, ringsum bleibt etwa ein Zentimeter Luft. Mit Keilen ausrichten, bis es in Waage und im Lot steht. Dann den Flügel aushängen und durch den Rahmen in die Stiele schrauben, je Seite an zwei Stellen.`,
            achten:
              'Der Flügel geht leicht und bleibt in jeder Stellung stehen. Fällt er von allein zu, steht der Rahmen schief.',
            fehler: 'Den Rahmen nur mit Schaum festkleben. Schaum dichtet, aber er trägt nichts.',
            sicher: 'Handschuhe. Glas trägt man hochkant, zu zweit, und lehnt es nie ohne Klotz an.',
            werkzeug: ['Wasserwaage', 'Akkuschrauber', 'Keile'],
            material: [
              einsatz === 'alt' ? 'das alte Fenster' : `Fenster ${de(breit)} × ${m(N.h - N.s)}`,
              'vier Schrauben 6 × 120',
              'Klötzchen und Keile',
            ],
            minuten: 45,
            setzt: ['fenster'],
          },
          () => {
            bring('fenster', 1, AUS, 0);
            g(3, 'wasserwaage', [X(N.a0), 0, (N.s + N.h) / 2], AUS, { dauer: 5 });
            g(0, 'schrauben', [X(N.a1), 0, (N.s + N.h) / 2], AUS, { dauer: 5 });
          }
        );
        // ---- casing, sill, drip strip
        const deck = (id, name, q, y0, y1, mm = rahmen, x = {}) => {
          bank.push(id);
          const l = 100 * Math.max(q[1] - q[0], q[3] - q[2]);
          nimm(
            Object.assign(
              {
                id,
                name,
                p: [box(mm, q[0], q[1], y0, y1, q[2], q[3], q[1] - q[0] > q[3] - q[2] ? 'x' : 'z')],
                m: mm,
                mass: [7, 1.8, Math.round(l)],
                kg: Math.max(0.3, Math.round(l * 0.07 * 0.018 * 4.6 * 10) / 10),
                lager: 'bretter',
              },
              x
            )
          );
        };
        deck(
          'blech',
          'Tropfblech',
          [N.a0 - FA - 0.01, N.a1 + FA + 0.01, N.h + FA, N.h + FA + 0.012],
          0,
          0.035,
          'zink',
          { lager: 'blech', mass: null, kg: 0.6 }
        );
        deck('bank', 'Fensterbank außen', [N.a0 - FA - 0.02, N.a1 + FA + 0.02, N.s - 0.055, N.s - 0.03], 0, 0.07);
        deck('leiste-1', 'Deckbrett', [N.a0 - FA, N.a0, N.s - 0.03, N.h + FA], 0, 0.018);
        deck('leiste-2', 'Deckbrett', [N.a1, N.a1 + FA, N.s - 0.03, N.h + FA], 0, 0.018);
        deck('leiste-3', 'Deckbrett oben', [N.a0, N.a1, N.h, N.h + FA], 0, 0.018);
        schritt(
          'anschliessen',
          'Anschließen',
          'Fugen dichten, Blech und Deckbretter',
          {
            was: 'Die Fuge ringsum mit Hanf oder Stopfwolle füllen und außen mit Kompriband schließen. Oben das Tropfblech hinter die Schalung schieben, unten die Fensterbank mit Gefälle nach außen anschrauben. Dann die Deckbretter: erst links und rechts, zuletzt oben.',
            achten:
              'Eine Gießkanne über dem Fenster ausleeren: Das Wasser läuft überall nach außen ab, innen bleibt es trocken.',
            fehler:
              'Das Tropfblech auf die Schalung schrauben statt dahinter. Dann läuft jeder Regen hinter das Fenster.',
            werkzeug: ['Akkuschrauber', 'Blechschere', 'Cutter', 'Hammer'],
            material: [
              `${m(2 * (breit + N.h - N.s))} Kompriband und Stopfwolle`,
              'Tropfblech',
              'Bretter für Bank und Deckleisten',
            ],
            minuten: 75,
            setzt: bank,
          },
          () => {
            for (const id of ['blech', 'bank', 'leiste-1', 'leiste-3']) bring(id, id === 'bank' ? 0 : 1, AUS);
            g(1, 'schrauben', [X(N.a0), 0.018, (N.s + N.h) / 2], AUS, { dauer: 4 });
            g(0, 'schrauben', [xM, 0.018, N.h + 0.04], AUS, { dauer: 4 });
          }
        );
      }
    }
    // (bare inside it lies between the studs)
    const brettI = () => {
      const u = innen ? 0.03 : 0;
      return box('bestand:rahmen', N.a0 - u, N.a1 + u, -T - 0.1, -T - 0.01, N.s, N.s + 0.02, 'x');
    };
    // ---- the old opening closed (or what is left of it)
    if (rest.length) {
      const RI = riegelL.map(([id, name, p, q, z0, z1, gr]) =>
        holz(id, name, box('holz', p, q, yS[0], yS[1], z0, z1, gr), [
          6,
          6,
          Math.round(100 * (gr === 'z' ? z1 - z0 : q - p)),
        ])
      );
      if (RI.length)
        schritt(
          'gefach',
          'Schließen',
          N ? 'Das alte Feld ausfachen' : 'Neue Hölzer in das Feld',
          {
            was: `${stehend ? 'Die Bretter laufen waagrecht, also brauchen sie senkrechte Hölzer dahinter' : 'Die Bretter stehen senkrecht, also brauchen sie waagrechte Hölzer dahinter'}: ${RI.length === 1 ? 'ein Holz' : zahl(RI.length) + ' Hölzer'} 6 × 6 cm ${stehend ? 'zwischen unten und oben' : 'zwischen die alten Stiele'} klemmen und schräg verschrauben.${aT && innen ? ' Unten läuft die Schwelle wieder durch.' : ''}`,
            achten: `Außen liegen die neuen Hölzer genau in der Flucht der alten. Eine Latte quer darüber wackelt nicht.`,
            fehler: 'Die Bretter nur an den Rändern anschrauben. In der Mitte verziehen sie sich im ersten Sommer.',
            werkzeug: ['Handsäge', 'Akkuschrauber', 'gerade Latte'],
            material: [
              `${m(riegelL.reduce((s, q) => s + (q[6] === 'z' ? q[5] - q[4] : q[3] - q[2]), 0))} Kantholz 6 × 6 cm`,
              `${8 * RI.length} Schrauben 5 × 80`,
            ],
            minuten: 40,
            setzt: RI,
          },
          () => {
            bring(RI[0], 1, INN);
            g(
              1,
              'schrauben',
              mitte(RI[0]).map((v, i) => (i === 1 ? yI : i === 2 ? Math.min(v, W.zf + 1.8) : v)),
              INN,
              { dauer: 5 }
            );
            g(
              0,
              'halten',
              mitte(RI[0]).map((v, i) => (i === 1 ? 0 : i === 2 ? Math.min(v, 1.6) : v)),
              AUS,
              { dauer: 5 }
            );
          }
        );
      const B1 = reihen(rest, H.schalung).map((q, i) =>
        brett('neu-brett-' + (i + 1), 'neues Brett', q, -ta, 0, 'bestand:aussen', {}, H.schalung)
      );
      schritt(
        'schalung',
        'Schließen',
        'Außen mit Brettern schließen',
        {
          was: `Erst Windpapier über das Feld heften, mit zehn Zentimetern Überlappung ringsum. Dann ${B1.length} Bretter ${H.schalung === 'z' ? 'senkrecht' : 'waagrecht'} einpassen, so breit wie die alten, jedes mit zwei Schrauben je Holz.`,
          achten: `Die Fugen laufen in einer Linie mit denen der alten Bretter weiter. Je Brett bleiben zwei Millimeter Luft, Holz arbeitet.`,
          fehler: 'Das Papier weglassen. Durch jede Fuge zieht sonst im Winter der Wind.',
          werkzeug: ['Handsäge', 'Tacker', 'Akkuschrauber', 'Maßband'],
          material: [
            `${de(1.1 * rest.reduce((s, q) => s + (q[1] - q[0]) * (q[3] - q[2]), 0), 1)} m² Bretter`,
            'Windpapier',
            `${4 * B1.length} Schrauben 4 × 50`,
          ],
          minuten: 60,
          setzt: B1,
        },
        () => {
          bring(B1[0], 0, AUS);
          g(
            0,
            'schrauben',
            mitte(B1[0]).map((v, i) => (i === 1 ? 0 : v)),
            AUS,
            { dauer: 4 }
          );
          dann();
          const l = B1[B1.length - 1];
          if (l !== B1[0]) bring(l, 1, AUS);
          g(
            1,
            'schrauben',
            mitte(l).map((v, i) => (i === 1 ? 0 : v)),
            AUS,
            { dauer: 4 }
          );
          g(2, 'messen', [X((rest[0][0] + rest[0][1]) / 2), 0, Math.min(1.5, (rest[0][2] + rest[0][3]) / 2)], AUS, {
            dauer: 4,
          });
        }
      );
    }
    // ---- inside closed again
    if (innen) {
      const hz = hoelzerVon(q => !q.hilf),
        offen = N ? [N] : [],
        // (only what was opened: closing alone leaves the lining round the old opening as it is)
        feldJ = N
          ? gefache(offen, hz)
          : rest
              .flatMap(([p, q, z0, z1]) => ohne(p, q, Math.max(z0, zPl), z1, hz))
              .filter(q => q[1] - q[0] > 0.07 && q[3] - q[2] > 0.07),
        platten = [];
      feldJ.forEach((q, i) =>
        innenNeu.push(
          nimm({
            id: 'daemmung-' + (i + 1),
            name: 'Dämmung',
            p: [box('daemmung', q[0], q[1], yS[0] + 0.004, yS[1] - 0.004, q[2], q[3])],
            m: 'daemmung',
            mass: null,
            kg: 0.6,
            lager: 'klein',
          })
        )
      );
      for (const [p, q, z0, z1] of N ? feld(offen) : rest.map(([p, q, z0, z1]) => [p, q, Math.max(z0, W.zf), z1])) {
        const n = Math.max(1, Math.round((q - p) / 0.6));
        for (let i = 0; i < n; i++) platten.push([p + ((q - p) * i) / n, p + ((q - p) * (i + 1)) / n, z0, z1]);
      }
      const PL = platten.map((q, i) =>
        nimm({
          id: 'innen-' + (i + 1),
          name: 'Verkleidung innen',
          p: [box('bestand:innen', q[0], q[1], -T, -T + ti, q[2], q[3])],
          m: 'bestand:innen',
          mass: [Math.round(100 * (q[1] - q[0])), 1.4, Math.round(100 * (q[3] - q[2]))],
          kg: Math.max(0.5, Math.round((q[1] - q[0]) * (q[3] - q[2]) * 7 * 10) / 10),
          lager: 'platten',
        })
      );
      if (N && !nT)
        PL.push(
          nimm({
            id: 'brett-innen',
            name: 'Fensterbrett',
            p: [brettI()],
            m: 'bestand:rahmen',
            mass: [9, 2, Math.round(100 * (breit + 0.06))],
            kg: Math.max(0.5, Math.round((breit + 0.06) * 0.09 * 0.02 * HOLZ * 10) / 10),
            lager: 'bretter',
          })
        );
      schritt(
        'innen-zu',
        'Innen schließen',
        'Dämmen und innen schließen',
        {
          was: `Die Dämmung ohne Lücken zwischen die Hölzer stecken, darüber das Papier, die Stöße mit Klebeband dicht. Dann die ${N ? 'aufgehobenen Stücke der Verkleidung zuschneiden und wieder anschrauben' : 'Verkleidung einpassen'}${N && !nT ? ', zuletzt das Fensterbrett' : ''}.`,
          achten:
            'Das Papier liegt auf der warmen Seite, also innen, und ist ringsum dicht. Sonst wird die Dämmung im Winter nass.',
          fehler: 'Die Dämmung hineinstopfen. Zusammengedrückt wärmt sie nur noch halb so gut.',
          sicher: 'Handschuhe und Staubmaske.',
          werkzeug: ['Cutter', 'Tacker', 'Handsäge', 'Akkuschrauber'],
          material: ['Dämmung', 'Papier und Klebeband', 'Schrauben 4 × 40'],
          minuten: 90,
          setzt: innenNeu.concat(PL),
        },
        () => {
          bring(innenNeu[0] || PL[0], 2, INN);
          bring(PL[0], 1, INN, 3);
          g(1, 'schrauben', [mitte(PL[0])[0], -T, W.zf + 1.4], INN, { dauer: 4 });
          g(3, 'halten', [mitte(PL[0])[0] + 0.25, -T, W.zf + 1.2], INN, { dauer: 4 });
        }
      );
    } else if (N && !nT) {
      nimm({
        id: 'brett-innen',
        name: 'Fensterbrett',
        p: [brettI()],
        m: 'bestand:rahmen',
        mass: [9, 2, Math.round(100 * (breit + 0.06))],
        kg: 0.6,
        lager: 'bretter',
      });
      S[S.length - 1].setzt.push('brett-innen');
      S[S.length - 1].was += ' Innen kommt noch das Fensterbrett darauf.';
    }
    // ---- the step before a door that leads outside
    if (e && e.art === 'tuer') {
      nimm({
        id: 'bett',
        name: 'Schotterbett',
        p: [box('kies', e.a - 0.52, e.a + 0.52, 0, 0.72, -0.1, 0.002)],
        m: 'kies',
        mass: null,
        kg: 130,
        lager: 'schuett',
      });
      for (const [id, a0, a1] of [
        ['platte-1', e.a - 0.5, e.a - 0.002],
        ['platte-2', e.a + 0.002, e.a + 0.5],
      ])
        nimm({
          id,
          name: 'Trittplatte',
          p: [box('beton', a0, a1, 0, 0.7, 0.002, 0.08)],
          m: 'beton',
          mass: [50, 8, 70],
          kg: 62,
          lager: 'stein',
        });
      schritt(
        'trittplatte',
        'Anschließen',
        'Trittplatte vor die Tür',
        {
          was: `${aT ? 'Die alte Trittplatte aufnehmen. ' : ''}Vor der Schwelle ein Feld von 1,04 × 0,72 m zehn Zentimeter tief ausheben, Schotter einfüllen und feststampfen. Darauf die zwei Platten legen, je 50 × 70 cm, mit etwas Gefälle vom Haus weg.`,
          achten: `Bis zur Türschwelle bleibt eine Stufe von ${cm(W.zf - 0.08)}. Das Wasser läuft vom Haus weg.`,
          fehler: 'Die Platten auf den Mutterboden legen. Nach dem ersten Frost kippeln sie.',
          sicher: 'Eine Platte wiegt gut 60 kg: zu zweit, mit geradem Rücken oder mit der Sackkarre.',
          werkzeug: ['Spaten', 'Schubkarre', 'Handstampfer', 'Gummihammer', 'Wasserwaage'],
          material: ['zwei Platten 50 × 70 × 8 cm', 'etwa zwei Schubkarren Schotter'],
          minuten: 60,
          setzt: ['bett', 'platte-1', 'platte-2'],
        },
        () => {
          g(3, 'graben', [0.2, 0.4, 0], AUS, { dauer: 6 });
          g(0, 'stampfen', [-0.2, 0.35, 0], AUS, { dauer: 6 });
          dann();
          bring('platte-1', 1, AUS, 3);
          bring('platte-2', 1, AUS, 3);
          g(1, 'klopfen', [mitte('platte-1')[0], 0.35, 0.08], AUS, { dauer: 4 });
        }
      );
    }
    schritt(
      'fertig',
      'Fertig machen',
      'Streichen und aufräumen',
      {
        was: `Schnittkanten und neue Bretter zweimal im Ton der alten Wand streichen, besonders gründlich die Stirnseiten unten. ${aT && !N ? 'Die alte Trittplatte wegnehmen und Rasen säen. ' : ''}Sägespäne und Nägel aus dem Gras sammeln, Böcke wegräumen.`,
        achten: 'An den Stirnseiten zieht Holz das Wasser. Dort dreimal streichen, sonst fault es dort zuerst.',
        fehler: 'Bei Regen oder in der Mittagssonne streichen. Dann hält die Farbe nicht.',
        werkzeug: ['Pinsel', 'Magnet oder Rechen'],
        material: ['Farbe im Ton der Wand'],
        minuten: 60,
        nimmt: stand,
      },
      () => {
        const q = N || A;
        g(
          2,
          'streichen',
          [X(q.a0) - Math.sign(X(q.a0) || 1) * 0.02, 0.018, Math.min(1.6, (Math.max(q.s, 0.4) + q.h) / 2)],
          AUS,
          { dauer: 7 }
        );
        g(3, 'streichen', [X(q.a1), 0.018, Math.min(1.5, (Math.max(q.s, 0.4) + q.h) / 2)], AUS, { dauer: 7 });
      }
    );
    return {
      v: 1,
      typ: 'umbau',
      name: titel(L, c, job),
      ort: { w: W.id, a: o, sg },
      annahmen: [
        {
          text: `${H.haus || 'Das Haus'}: Wand ${cm(T)} dick, ${innen ? 'außen Bretter, innen verkleidet, dazwischen' : 'Bretter auf'} Kanthölzer 6 × 6 cm.`,
          art: 'angenommen',
        },
        {
          text: 'Die Ständer stehen alle 62,5 cm. Vor dem Anzeichnen nachsehen, wo sie wirklich sind.',
          art: 'angenommen',
        },
        { text: 'Zeiten und Mengen für zwei bis vier Leute mit Handwerkzeug.', art: 'angenommen' },
        ...(N && traegt && eigen
          ? [
              {
                text: `Sturz ${st.b} × ${st.h} cm für ${cm(breit)} Breite: überschlagen, nicht nachgewiesen.`,
                art: 'angenommen',
              },
            ]
          : []),
        {
          text: `Lage und Maße der Öffnung: aus dem Entwurf${A ? ', die alte Öffnung aus dem Modell' : ''}.`,
          art: 'modell',
        },
      ],
      teile,
      schritte: S,
      // for the model (gbau/gb_huelle.js zeige): the new opening of the draft it makes, the field of the wall its pieces fill
      neu: e ? e.id : null,
      was: e ? e.art : aT ? 'tuer' : 'fenster',
      feld: { w: W.id, a0: F[0], a1: F[1], s: W.zb, h: oben },
    };
  }
  return { auftraege, titel, plan, ohne, rects };
})();
if (typeof window !== 'undefined') window.GBHPLAN = GBHPLAN;
