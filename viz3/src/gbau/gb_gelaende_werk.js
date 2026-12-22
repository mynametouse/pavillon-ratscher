// ===================== echt-bauen, Thema „gelaende“ 2: how walls, terraces, ponds and beds are built, step by step (GBGELWERK, pure) =====================
// Falko, 22.12.2026: „auch zeigen wie die Spielfigur oder Helfer samt Material und Vorbereitung das ganze Stück für Stück gut dokumentiert
// umsetzen“. For every type of gb_gelaende.js and for what the catalogue had before (ponds, brook, raised bed, slabs, deck, gravel) a WERKPLAN
// as docs/plans/auftraege/echt-bauen.md describes it – made from the very parts gb_bau.js drew (the same objects): staking out, digging with
// the soil in m³ and wheelbarrows, ballast in rammed layers, liner and fleece, stones course by course, water at the end.
//   GBGELWERK.hat(typ)  → is there a plan of our own for this type          GBGELWERK.plan(B) → WERKPLAN | null   (gb_bau.js: B.werk())
//   GBGELWERK.pruefe(W, B) → [broken rules in words]  the laws of the contract: every part set once, helpers taken away again, what carries
//                             stands before what it carries (3 cm), the sum is the finished thing, heavy pieces are carried by two
// What is only there for a while (pegs, strings, the open pit, the heap of soil) are parts too (hilf). A part that opens the ground says so:
// a pit is a helper named `loch-…`: its outline as a thin box, tief: how deep (m) – gg/gg_loch.js draws the hole with its walls from it.
import { GBGEL } from './gb_gelaende.js';
import { GBMULDE } from './gb_mulde.js';
export const GBGELWERK = (() => {
  const { MASS, huelle, rnd } = GBGEL;
  const de = (v, n = 1) => v.toFixed(n).replace('.', ','),
    m = v => de(v, Math.abs(v * 10 - Math.round(v * 10)) < 1e-6 ? 1 : 2) + ' m',
    cm = v => Math.round(v * 100) + ' cm',
    r5 = v => Math.max(5, Math.round(v / 5) * 5),
    karren = V => Math.max(1, Math.ceil((V * MASS.AUF) / MASS.KARRE)),
    lose = V => Math.max(1, Math.ceil(V / MASS.KARRE)); // of bulk goods that come loose
  // soil by the cubic metre as one digs it: „0,9 m³, das sind etwa 15 Schubkarren“
  const erd = V => `${de(V, V < 1 ? 2 : 1)} m³ Boden, das sind etwa ${karren(V)} Schubkarren`;
  // ---------------------------------------------------------------- a plan in the making ----------------------------------------------------------------
  function werk(B) {
    const T = [],
      S = [],
      ids = new Set(),
      by = new Map(),
      frei = new Set(B.parts);
    for (const p of B.parts) {
      const k = p.wk || '';
      if (!by.has(k)) by.set(k, []);
      by.get(k).push(p);
    }
    const W = {
      B,
      o: B.o,
      gel: (B.extra && B.extra.gel) || {},
      T,
      S,
      frei,
      // the parts of a group of gb_gelaende.js, or those a test picks out of what is not used yet
      von: k => (by.get(k) || []).filter(p => frei.has(p)),
      wo: f => [...frei].filter(f),
      gruppen: re => [...by.keys()].filter(k => re.test(k)),
      // a piece: kg of one stone or board (stueck: how many of them)
      teil(id, name, p, x = {}) {
        const L = Array.isArray(p) ? p.filter(Boolean) : [p];
        if (!L.length) return null;
        while (ids.has(id)) id += '_';
        ids.add(id);
        for (const q of L) frei.delete(q);
        T.push(Object.assign({ id, name, p: L, m: L[0].m, mass: null, kg: null, lager: 'klein' }, x));
        return id;
      },
      // one part of the drawing in several pieces (a deck in its boards, a bed's side in planks): they stand for it
      auf: [],
      teileAuf(p, Q) {
        frei.delete(p);
        W.auf.push({ von: p, durch: Q });
      },
      // a helper: there only for a while
      hilf: (id, name, p, x = {}) => W.teil(id, name, p, Object.assign({ hilf: true, lager: 'klein' }, x)),
      schritt(s) {
        const q = Object.assign(
          {
            was: '',
            achten: '',
            fehler: '',
            sicher: '',
            werkzeug: [],
            material: [],
            leute: 1,
            minuten: 30,
            warten: 0,
            setzt: [],
            nimmt: [],
            griffe: [],
          },
          s
        );
        q.setzt = q.setzt.flat(3).filter(Boolean);
        q.nimmt = q.nimmt.flat(3).filter(Boolean);
        q.griffe = q.griffe.flat(3).filter(Boolean);
        // pm: person-minutes – shared by those who take part; without it minuten holds
        const wer = new Set(q.griffe.flatMap(g => (g.mit == null ? [g.wer] : [g.wer, g.mit])));
        q.leute = Math.max(1, wer.size);
        q.minuten = r5(q.pm ? q.pm / q.leute : q.minuten);
        delete q.pm;
        S.push(q);
        return q;
      },
      plan(name, annahmen = []) {
        S.forEach((s, i) => {
          s.nr = i + 1;
          s.id = 's' + (i + 1);
        });
        const wo = new Map(T.flatMap(t => t.p.map(p => [p, t.id])));
        return {
          v: 1,
          typ: B.typ,
          // parts of the drawing set in pieces: [number in B.parts, [ids of the pieces]]
          geteilt: W.auf.map(e => [B.parts.indexOf(e.von), [...new Set(e.durch.map(p => wo.get(p)))]]),
          name: name || B.facts.name,
          annahmen: [
            ...annahmen,
            { text: `Schubkarre mit 80 Litern; gelöster Boden braucht ein Viertel mehr Platz.`, art: 'angenommen' },
            { text: 'Arbeitszeiten für Ungeübte, ohne Anfahrt und Materialkauf.', art: 'angenommen' },
            {
              text: 'Der Garten ist im Modell eben; Bodenart und Leitungen im Boden sind nicht bekannt.',
              art: 'modell',
            },
          ],
          teile: T,
          schritte: S,
        };
      },
    };
    return W;
  }
  // a grip: who does what where; n: from the place towards the person
  const G = (wer, art, an, n, x = {}) => {
    const l = Math.hypot(n[0], n[1]) || 1;
    return Object.assign(
      {
        wer,
        art,
        an: an.map(v => Math.round(v * 1000) / 1000),
        n: [n[0] / l, n[1] / l],
        teil: null,
        mit: null,
        dauer: 4,
        zeit: 0,
      },
      x
    );
  };
  const mitte = P => {
    const h = P.map(huelle),
      f = i => [Math.min(...h.map(q => q[2 * i])), Math.max(...h.map(q => q[2 * i + 1]))];
    const [x, y, z] = [f(0), f(1), f(2)];
    return { c: [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2], a: [...x, ...y, ...z] };
  };
  // the weight of a stone from its box (kg)
  const gewicht = p => {
    const [x0, x1, y0, y1, z0, z1] = huelle(p);
    return Math.round((x1 - x0) * (y1 - y0) * (z1 - z0) * 0.72 * MASS.DICHTE * 1000);
  };
  const steine = L => L.filter(p => p.t === 'stein');
  // stones side by side: one by one – and by twos or threes where a face has more than `viele` of them
  function haufenweise(L, achse, viele = 16) {
    const unten = Math.min(...L.map(p => huelle(p)[4])),
      // (of two thin stones on each other the lower one first)
      Q = L.map(p => ({
        p,
        u: mitte([p]).c[achse] + (p.t === 'stein' && huelle(p)[4] > unten + 0.045 ? 0.15 : 0),
      })).sort((a, b) => a.u - b.u),
      n = Math.max(1, Math.ceil(Q.length / viele)),
      out = [];
    for (let i = 0; i < Q.length; i += n) out.push(Q.slice(i, i + n).map(e => e.p));
    return out;
  }
  // slabs of an area, row after row from the front: one by one as long as there are not too many
  function reihenweise(L, tiefe, viele = 40) {
    const Q = L.map(p => ({ p, c: mitte([p]).c })).sort(
        (a, b) => Math.round(b.c[1] / tiefe) - Math.round(a.c[1] / tiefe) || a.c[0] - b.c[0]
      ),
      n = Math.max(1, Math.ceil(Q.length / viele)),
      out = [];
    for (let i = 0; i < Q.length; i += n) out.push(Q.slice(i, i + n).map(e => e.p));
    return out;
  }
  // the grips of a step one after the other: bring – fetched, carried, set (two people for what is heavy) –, g – a grip at the same moment
  // as the last one, dann – the next moment
  function folge() {
    const L = [];
    let zeit = 0;
    const F = {
      L,
      g(wer, art, an, n, x = {}) {
        L.push(G(wer, art, an, n, Object.assign({ zeit }, x)));
        return F;
      },
      dann() {
        zeit++;
        return F;
      },
      bring(id, wer, an, n, mit = null, art = 'setzen') {
        if (!id) return F;
        const x = mit == null ? { teil: id } : { teil: id, mit };
        F.g(wer, 'holen', an, n, Object.assign({ dauer: 3 }, x)).dann();
        F.g(wer, 'tragen', an, n, Object.assign({ dauer: 4 }, x)).dann();
        return F.g(wer, art, an, n, Object.assign({ dauer: 3 }, x)).dann();
      },
    };
    return F;
  }
  // ---------------------------------------------------------------- helpers one sees ----------------------------------------------------------------
  const pflock = (x, y, h = 0.28) => ({
    t: 'pipe',
    m: 'gel_pflock',
    ax: 'z',
    c: [x, y, h / 2 - 0.1],
    len: h + 0.2,
    r: 0.02,
    seg: 6,
    cap: true,
  });
  const schnur = (x0, y0, x1, y1, z = 0.2) =>
    Math.abs(x1 - x0) > Math.abs(y1 - y0)
      ? {
          t: 'pipe',
          m: 'gel_schnur',
          ax: 'x',
          c: [(x0 + x1) / 2, (y0 + y1) / 2, z],
          len: Math.abs(x1 - x0),
          r: 0.004,
          seg: 4,
        }
      : {
          t: 'pipe',
          m: 'gel_schnur',
          ax: 'y',
          c: [(x0 + x1) / 2, (y0 + y1) / 2, z],
          len: Math.abs(y1 - y0),
          r: 0.004,
          seg: 4,
        };
  // pegs at the corners of rectangles, strings from peg to peg
  function schnurgeruest(W, R, id = '') {
    const [x0, x1, y0, y1] = R,
      e = 0.3,
      P = W.hilf('pfloecke' + id, '8 Holzpflöcke', [
        pflock(x0, y0 - e),
        pflock(x0 - e, y0),
        pflock(x1, y0 - e),
        pflock(x1 + e, y0),
        pflock(x1 + e, y1),
        pflock(x1, y1 + e),
        pflock(x0, y1 + e),
        pflock(x0 - e, y1),
      ]),
      L = W.hilf('schnur' + id, 'Maurerschnur', [
        schnur(x0, y0 - e, x0, y1 + e),
        schnur(x1, y0 - e, x1, y1 + e),
        schnur(x0 - e, y0, x1 + e, y0),
        schnur(x0 - e, y1, x1 + e, y1),
      ]);
    return [P, L];
  }
  // open pits and trenches, one helper for every rectangle (gg/gg_loch.js); → their ids
  const grube = (W, id, R, tief, name = 'offener Graben') =>
    R.map((r, i) =>
      W.hilf(
        'loch-' + id + (R.length > 1 ? '-' + (i + 1) : ''),
        name,
        [{ t: 'box', m: 'sack', a: [r[0], r[1], r[2], r[3], 0.012, 0.018], g: 'x' }],
        { lager: 'schuett', kg: 0.2, tief: Array.isArray(tief) ? tief[i] : tief }
      )
    );
  // the heap of soil from V m³ as dug, somewhere beside the place
  function haufen(W, id, name, V, x, y, mat = 'gel_erde') {
    const r = Math.min(1.7, Math.cbrt((V * MASS.AUF) / 1.05));
    return W.hilf(
      id,
      name,
      [
        {
          t: 'ball',
          m: mat,
          c: [x, y, 0],
          r,
          sz: 0.5,
          det: 2,
          knorrig: Math.round(V * 100),
          s: [1.15, 0.95],
          rot: 0.4,
        },
      ],
      {
        lager: 'schuett',
        kg: Math.round(V * 1800),
      }
    );
  }
  // the turf laid aside in a stack
  const soden = (W, x, y, n = 4) =>
    W.hilf(
      'soden',
      'Rasensoden',
      Array.from({ length: n }, (_, i) => ({
        t: 'box',
        m: 'gel_rasen',
        a: [x - 0.3, x + 0.3, y - 0.2, y + 0.2, i * 0.06, i * 0.06 + 0.055],
        g: 'x',
      })),
      {
        lager: 'schuett',
      }
    );
  // ---------------------------------------------------------------- words that come back ----------------------------------------------------------------
  const LEITUNG = 'Vor dem Graben klären, ob dort eine Leitung liegt.',
    RUECKEN =
      'Aus den Knien heben, Handschuhe und Sicherheitsschuhe tragen. Steine über 25 kg heben zwei oder sie werden gerollt.',
    RUETTLER = 'Beim Stampfen die Füße weg vom Stampfer, Gehörschutz bei einer Rüttelplatte.';
  const seiteWk = p => {
    const h = mitte([p]).c;
    return h;
  };
  // ---------------------------------------------------------------- the dry-stone wall ----------------------------------------------------------------
  function trockenmauer(B) {
    const W = werk(B),
      { o, gel } = W,
      hw = o.w / 2,
      T = gel.T,
      n = gel.n,
      Z = gel.Z,
      R = [-hw, hw, -T / 2, T / 2],
      Rg = [-hw - 0.1, hw + 0.1, -T / 2 - 0.1, T / 2 + 0.1],
      V = gel.aushub,
      oben = T - 2 * gel.an * gel.H;
    const [P, S] = schnurgeruest(W, Rg);
    W.schritt({
      phase: 'Vorbereiten',
      titel: 'Mauer abstecken',
      was: `Acht Pflöcke einschlagen und die Schnur spannen: ${m(o.w + 0.2)} lang, ${cm(T + 0.2)} breit – rundum 10 cm mehr als der Mauerfuß (${m(o.w)} × ${cm(T)}).`,
      achten: 'Beide Diagonalen sind gleich lang, dann ist das Rechteck im Winkel.',
      fehler:
        'Die Pflöcke genau an die Ecken schlagen – dort stehen sie beim Graben im Weg. 30 cm daneben, die Schnüre kreuzen sich über der Ecke.',
      sicher: LEITUNG,
      werkzeug: ['Maßband', 'Fäustel', 'Schnur'],
      material: ['8 Holzpflöcke', `${Math.ceil(4 * (o.w + 1))} m Maurerschnur`],
      pm: 2 * 20,
      setzt: [P, S],
      griffe: [
        G(0, 'messen', [-hw, T / 2 + 0.1, 0.02], [0, 1], { dauer: 4 }),
        G(1, 'halten', [hw, T / 2 + 0.1, 0.02], [0, 1], { dauer: 4 }),
        G(0, 'haemmern', [-hw - 0.4, T / 2 + 0.1, 0.18], [0, 1], { teil: P, dauer: 4, zeit: 1 }),
        G(1, 'haemmern', [hw + 0.4, T / 2 + 0.1, 0.18], [0, 1], { teil: P, dauer: 4, zeit: 1 }),
      ],
    });
    const gr = grube(W, 'graben', [Rg], 0.32),
      H = haufen(W, 'aushub', `Aushub, ${de(V * MASS.AUF, 1)} m³ lose`, V, 0, -T / 2 - 1.9),
      So = soden(W, -hw + 0.4, T / 2 + 1.3);
    W.schritt({
      phase: 'Fundament',
      titel: 'Graben ausheben',
      was: `Zuerst die Grasnarbe in Soden abstechen, dann den Graben 32 cm tief ausheben: ${erd(V)}. Die Sohle bleibt gewachsener Boden – nicht auflockern.`,
      achten: `Zollstock und Latte: von der Latte bis zur Sohle überall 32 cm.`,
      fehler: 'Eine zu tiefe Stelle mit losem Boden auffüllen – er setzt sich. Mit Schotter ausgleichen.',
      sicher: 'Den Aushub mindestens 60 cm neben die Kante legen, sonst rutscht er zurück.',
      werkzeug: ['Spaten', 'Schaufel', 'Schubkarre', 'Zollstock'],
      pm: 2 * (V * 100),
      setzt: [So, gr, H],
      griffe: [
        G(0, 'graben', [-hw * 0.5, 0, 0], [0, 1], { teil: gr[0], dauer: 7 }),
        G(1, 'schaufeln', [hw * 0.4, 0, 0], [0, 1], { teil: H, dauer: 7 }),
        G(2, 'tragen', [-hw + 0.4, T / 2 + 1.3, 0.2], [0, 1], { teil: So, dauer: 5 }),
      ],
    });
    const g1 = W.teil('schotter1', 'Schotter, untere Lage', W.von('grund1'), { lager: 'schuett', kg: 60 }),
      g2 = W.teil('schotter2', 'Schotter, obere Lage', W.von('grund2'), { lager: 'schuett', kg: 60 }),
      Vs = (o.w + 0.2) * (T + 0.2) * 0.31;
    W.schritt({
      phase: 'Fundament',
      titel: 'Schotter einbauen und stampfen',
      was: `${de(Vs, 2)} m³ Schotter 0/32 in zwei Lagen zu 15 cm einfüllen (etwa ${lose(Vs * 1.25)} Schubkarren) und jede Lage stampfen, bis sie nicht mehr nachgibt.`,
      achten:
        'Der Schuhabsatz hinterlässt keinen Abdruck mehr; die Oberfläche liegt bündig mit dem Rasen und ist waagerecht.',
      fehler:
        'Alles auf einmal einfüllen: der Stampfer wirkt nur 15 bis 20 cm tief, darunter bleibt es locker und die Mauer sackt.',
      sicher: RUETTLER,
      werkzeug: ['Schaufel', 'Rechen', 'Handstampfer', 'Wasserwaage'],
      material: [`${de(Vs, 2)} m³ Schotter 0/32`],
      pm: 2 * (30 + Vs * 70),
      setzt: [g1, g2],
      nimmt: [gr],
      griffe: [
        G(1, 'schaufeln', [-hw * 0.4, 0, -0.1], [0, 1], { teil: g1, dauer: 6 }),
        G(0, 'stampfen', [hw * 0.3, 0, -0.14], [0, 1], { teil: g1, dauer: 6, zeit: 1 }),
        G(1, 'schaufeln', [-hw * 0.4, 0, 0], [0, 1], { teil: g2, dauer: 5, zeit: 2 }),
        G(0, 'stampfen', [hw * 0.3, 0, 0.012], [0, 1], { teil: g2, dauer: 6, zeit: 3 }),
        G(2, 'wasserwaage', [0, 0, 0.012], [0, 1], { dauer: 4, zeit: 4 }),
      ],
    });
    // the frames that give the batter: two laths leaning in at each end, strings between them
    const an = gel.an,
      zt = o.h + 0.15,
      latte = (x, s) => ({
        t: 'prism',
        m: 'gel_pflock',
        ax: 'x',
        a0: x - 0.012,
        a1: x + 0.012,
        poly: [
          [s * (T / 2 + 0.03), 0],
          [s * (T / 2 + 0.075), 0],
          [s * (T / 2 + 0.075 - an * zt), zt],
          [s * (T / 2 + 0.03 - an * zt), zt],
        ],
      }),
      xl = hw + 0.16,
      quer = x => ({
        t: 'box',
        m: 'gel_pflock',
        a: [x - 0.012, x + 0.012, -T / 2 - 0.06 + an * zt, T / 2 + 0.06 - an * zt, zt - 0.09, zt - 0.04],
        g: 'y',
      }),
      L1 = W.hilf(
        'lehren',
        'zwei Lattengerüste mit Anlauf',
        [-xl, xl].flatMap(x => [latte(x, 1), latte(x, -1), quer(x)]),
        { lager: 'holz', mass: [2.4, 4.8, Math.round(zt * 100)] }
      ),
      zs = Math.max(0.12, Z[1] + 0.02),
      L2 = W.hilf(
        'leitschnur',
        'Leitschnüre vorn und hinten',
        [1, -1].map(s => schnur(-xl, s * (T / 2 + 0.035 - an * zs), xl, s * (T / 2 + 0.035 - an * zs), zs))
      );
    W.schritt({
      phase: 'Mauer',
      titel: 'Lattengerüste stellen',
      was: `An jedes Ende ein Gerüst aus Latten: unten ${cm(T)} weit, oben ${cm(oben)} – beide Seiten lehnen 10 cm je Meter nach innen. Dazwischen vorn und hinten eine Schnur spannen; sie wandert Lage für Lage nach oben.`,
      achten: 'Wasserwaage mit einem 1 cm dicken Klötzchen: auf 10 cm Höhe liegt die Latte 1 cm zurück.',
      fehler: 'Senkrecht mauern. Ohne Anlauf drückt jede Bewegung im Boden die Mauer nach außen.',
      werkzeug: ['Akkuschrauber', 'Wasserwaage', 'Zollstock', 'Schnur'],
      material: ['6 Dachlatten', '8 Schrauben 4 × 50'],
      pm: 2 * 30,
      setzt: [L1, L2],
      nimmt: [S],
      griffe: [
        G(0, 'halten', [-xl, T / 2, 0.5], [0, 1], { teil: L1, dauer: 5 }),
        G(1, 'schrauben', [-xl, T / 2 - an * zt, zt - 0.06], [0, 1], { teil: L1, dauer: 5 }),
        G(2, 'wasserwaage', [xl, T / 2, 0.4], [0, 1], { teil: L1, dauer: 4, zeit: 1 }),
      ],
    });
    // ---- course by course ----
    const halb = Math.max(1, Math.floor(n / 2));
    for (let i = 0; i < n; i++) {
      const A = W.von('lage' + i),
        St = steine(A),
        koepfe = St.filter(p => p.ax === 'x'),
        vorn = St.filter(p => p.ax === 'y' && p.a1 > p.a0),
        hinten = St.filter(p => p.ax === 'y' && p.a1 < p.a0),
        kern = A.filter(p => p.t !== 'stein'),
        L = i + 1,
        kg = Math.max(...St.map(gewicht)),
        zi = Z[i + 1];
      const K = koepfe.map((p, e) => {
          const g = gewicht(p);
          return {
            id: W.teil(`l${L}k${e}`, `Kopfstein ${e ? 'rechts' : 'links'}, Lage ${L}`, p, { lager: 'stein', kg: g }),
            p,
            g,
            x: mitte([p]).c[0],
          };
        }),
        gruppe = (Q, na, kurz) =>
          haufenweise(Q, 0).map((q, j) => ({
            id: W.teil(`l${L}${kurz}${j}`, `${q.length} ${q.length > 1 ? 'Steine' : 'Stein'} ${na}, Lage ${L}`, q, {
              lager: 'stein',
              kg: Math.max(...q.map(gewicht)),
              stueck: q.length,
            }),
            p: q,
          })),
        F = gruppe(vorn, 'vorn', 'v'),
        R0 = gruppe(hinten, 'hinten', 'h'),
        k = W.teil(`l${L}kern`, `Hintermauerung Lage ${L}`, kern, { lager: 'stein', kg: 4 }),
        ym = T / 2 - an * Math.max(0, zi);
      const was =
        i === 0
          ? `Die größten Steine zuerst, bis ${kg} kg: an jedes Ende ein Kopfstein, dann zwischen die Schnüre die Steine für beide Seiten – die längste Seite in die Mauer, 7 cm tief im Schotter gebettet. Den Raum dazwischen mit Bruch satt ausfüllen.`
          : i === halb
            ? `Lage ${L}, bis ${cm(zi)} hoch. In dieser Lage kommt je Meter ein Binder dazu: ein langer Stein, der quer liegt, mindestens drei Viertel der Mauer tief, einmal von vorn, einmal von hinten. Er hält beide Seiten zusammen.`
            : i === n - 1
              ? `Letzte Lage mit flachen Steinen, bis ${cm(zi)} hoch. Jetzt genau auf die Höhe achten: Die Deckplatten sollen überall aufliegen.`
              : `Schnur auf ${cm(zi)} setzen. Kopfsteine an beide Enden – ${i % 2 ? 'diesmal die kurzen' : 'diesmal die langen'} –, dann beide Seiten, dann die Mitte ausfüllen. Jede Fuge liegt über einem Stein, nie über einer Fuge.`;
      W.schritt({
        phase: 'Mauer',
        titel: i === 0 ? 'Unterste Lage setzen' : `Lage ${L} setzen`,
        was,
        achten:
          i === 0
            ? 'Draufsteigen: Kein Stein kippelt. Die Oberseiten liegen waagerecht oder fallen leicht zur Mitte.'
            : i === halb
              ? 'Von oben sieht man jeden Meter einen Stein, der weit über die Mitte reicht.'
              : 'Mit der flachen Hand drücken: Jeder Stein sitzt auf mindestens zwei Steinen und wackelt nicht.',
        fehler:
          i === 0
            ? 'Kleine Steine nach unten legen. Die unterste Lage trägt alles und wird später nie mehr erreicht.'
            : i === 1
              ? 'Kreuzfugen: Fugen, die über zwei Lagen durchlaufen, reißen auf. Mindestens 10 cm versetzen.'
              : i === halb
                ? 'Die Mitte nur mit Erde füllen: Regen spült sie aus, die Mauer bekommt einen Bauch.'
                : 'Mit dem Keil von vorn einen kippelnden Stein festklemmen – der Keil gehört von hinten darunter.',
        sicher: i === 0 ? RUECKEN : 'Beim Behauen von Steinen Schutzbrille tragen.',
        werkzeug: ['Gummihammer', 'Steinhammer', 'Schnur', 'Wasserwaage'],
        material: [`${St.length} Mauersteine bis ${kg} kg`, 'kleine Steine und Bruch'],
        pm: 2 * (15 + o.w * (Z[i + 1] - Z[i]) * 2 * 190),
        setzt: [...K.map(e => e.id), ...F.map(e => e.id), ...R0.map(e => e.id), k],
        griffe: [
          ...K.map((e, j) =>
            G(j, e.g > 25 ? 'tragen' : 'setzen', [e.x, ym, zi], [0, 1], {
              teil: e.id,
              mit: e.g > 25 ? 2 + j : null,
              dauer: 5,
              zeit: 0,
            })
          ),
          ...F.slice(0, 2).map((e, j) => {
            const g = Math.max(...e.p.map(gewicht)),
              c = mitte(e.p).c;
            return G(j, 'setzen', [c[0], ym, c[2]], [0, 1], {
              teil: e.id,
              mit: g > 25 ? 2 + j : null,
              dauer: 6,
              zeit: 1,
            });
          }),
          G(1, 'klopfen', [F.length ? mitte(F[0].p).c[0] : 0, ym, zi], [0, 1], { dauer: 4, zeit: 2 }),
          G(2, 'legen', [0, 0, zi], [0, -1], { teil: k, dauer: 5, zeit: 2 }),
          i % 2 === 0 ? G(0, 'wasserwaage', [hw * 0.4, ym - 0.1, zi], [0, 1], { dauer: 3, zeit: 3 }) : null,
        ],
      });
    }
    // ---- coping, joints, tidy up ----
    const D = steine(W.von('deck')).sort((a, b) => mitte([a]).c[0] - mitte([b]).c[0]),
      DT = D.map((p, i) => {
        const g = gewicht(p),
          h = huelle(p);
        return {
          id: W.teil('deck' + (i + 1), `Deckstein ${i + 1}`, p, {
            lager: 'stein',
            kg: g,
            mass: [Math.round((h[3] - h[2]) * 100), 7, Math.round((h[1] - h[0]) * 100)],
          }),
          p,
          g,
        };
      }),
      kgD = Math.max(...DT.map(e => e.g));
    W.schritt({
      phase: 'Abdecken',
      titel: 'Decksteine auflegen',
      was: `Gerüste abnehmen, dann ${DT.length} Decksteine quer über die Mauer legen: 7 cm stark, bis ${kgD} kg. Sie stehen an beiden Seiten 3 cm über und halten den Regen aus dem Kern. Oberkante ${cm(o.h)}.`,
      achten: 'Kein Deckstein kippelt, wenn man sich darauf setzt; das Wasser läuft leicht nach außen ab.',
      fehler: 'Zu kleine Platten nehmen – sie lösen sich beim ersten Draufsetzen. Lieber wenige große.',
      sicher: 'Decksteine immer zu zweit tragen und auf Kanthölzern ablegen, damit keine Finger darunter geraten.',
      werkzeug: ['Gummihammer', 'Wasserwaage', '2 Kanthölzer'],
      material: [`${DT.length} Decksteine, zusammen ${m(o.w)}`],
      pm: 2 * (20 + DT.length * 8),
      setzt: DT.map(e => e.id),
      nimmt: [L1, L2],
      griffe: [
        ...DT.slice(0, 3).map((e, j) =>
          G(0, 'tragen', [mitte([e.p]).c[0], T / 2 - an * o.h, o.h], [0, 1], { teil: e.id, mit: 1, dauer: 6, zeit: j })
        ),
        G(2, 'klopfen', [mitte([DT[0].p]).c[0], T / 2 - an * o.h, o.h], [0, 1], { dauer: 4, zeit: 1 }),
      ],
    });
    W.schritt({
      phase: 'Abschluss',
      titel: 'Fugen auszwicken, aufräumen',
      was: `Offene Fugen von außen mit kleinen Steinen auskeilen. Den Rand neben der Mauer mit Boden und den Soden schließen; der übrige Aushub (${karren(V)} Karren) wird anderswo gebraucht, etwa für ein Beet.`,
      achten: 'Mit dem Gummihammer die Mauer entlang klopfen: Kein Stein klappert mehr.',
      fehler:
        'Die Fugen mit Mörtel schließen. Eine Trockenmauer muss atmen und Wasser durchlassen – und in den Fugen wohnen Eidechsen.',
      werkzeug: ['Fäustel', 'Schaufel', 'Schubkarre', 'Besen'],
      material: ['Zwicker (flache kleine Steine)', 'nach Wunsch Hauswurz, Mauerpfeffer, Thymian für die Fugen'],
      pm: 2 * (30 + o.w * 10),
      nimmt: [H, So, P],
      griffe: [
        G(0, 'klopfen', [-hw * 0.3, T / 2 - an * 0.3, 0.3], [0, 1], { dauer: 5 }),
        G(1, 'schaufeln', [hw * 0.4, T / 2 + 0.15, 0], [0, 1], { dauer: 6 }),
        G(2, 'schauen', [0, T / 2, o.h * 0.6], [0, 1], { dauer: 4, zeit: 1 }),
      ],
    });
    return W.plan('Trockenmauer, frei stehend', [
      {
        text: `Mauerdicke am Fuß ${cm(T)}, oben ${cm(oben)}, Anlauf 10 % je Seite – Faustwerte für Trockenmauern bis 1 m.`,
        art: 'angenommen',
      },
      {
        text: 'Fundament 30 cm Schotter statt frostfrei 80 cm: Eine Mauer ohne Mörtel verträgt kleine Bewegungen.',
        art: 'angenommen',
      },
      { text: `Naturstein mit ${de(MASS.DICHTE)} t je m³ (Sandstein, Muschelkalk).`, art: 'angenommen' },
    ]);
  }
  // ---------------------------------------------------------------- a terrace, a wall with a bed behind it ----------------------------------------------------------------
  const BELAG_NAME = { rasen: 'Rasen', kies: 'Kies', platten: 'Naturstein', dielen: 'Holzdielen', beet: 'Beet' };
  function terrasse(B) {
    const W = werk(B),
      { o, gel } = W,
      art = gel.wand,
      stuetz = gel.art === 'stuetz',
      hw = o.w / 2,
      hd = o.d / 2,
      h = o.h,
      tW = gel.tW,
      an = art === 'stein' ? MASS.ANLAUF : 0,
      ver = B.foot.ver || 0,
      tief = art === 'palisaden' ? gel.ein + 0.1 : 0.32,
      Rg = [-hw - 0.1, hw + 0.1, gel.bank ? -hd : -hd - 0.1, hd + 0.1],
      name = stuetz ? 'Mauer' : 'Terrasse',
      hinten = gel.bank ? '' : ' und hinten';
    // ---- staking out ----
    const [P, S] = schnurgeruest(W, Rg);
    W.schritt({
      phase: 'Vorbereiten',
      titel: `${name} abstecken`,
      was:
        `Mit acht Pflöcken und Schnur die Außenkante abstecken: ${m(o.w)} breit, ${m(o.d)} tief.` +
        (gel.bank ? ` Davon laufen hinten ${m(MASS.BOESCH * h)} als Böschung aus.` : '') +
        (gel.stufen > 1 ? ` Vor der Mauer den Platz der Treppe anzeichnen: ${m(gel.bT)} breit, ${m(ver)} weit.` : ''),
      achten:
        'Beide Diagonalen sind gleich lang. Die Höhe der fertigen Fläche an einem Pflock anzeichnen und mit der Schlauchwaage übertragen.',
      fehler:
        'Die Pflöcke genau an die Ecken schlagen – dort stehen sie beim Graben im Weg. 30 cm daneben, die Schnüre kreuzen sich über der Ecke.',
      sicher: LEITUNG,
      werkzeug: ['Maßband', 'Fäustel', 'Schnur', 'Schlauchwaage'],
      material: ['8 Holzpflöcke', `${Math.ceil(2 * (o.w + o.d) + 4)} m Maurerschnur`],
      pm: 60,
      setzt: [P, S],
      griffe: [
        G(0, 'messen', [-hw, hd + 0.1, 0.02], [0, 1]),
        G(1, 'halten', [hw, hd + 0.1, 0.02], [0, 1]),
        G(0, 'haemmern', [-hw - 0.4, hd + 0.1, 0.18], [0, 1], { teil: P, zeit: 1 }),
        G(1, 'haemmern', [hw + 0.4, hd + 0.1, 0.18], [0, 1], { teil: P, zeit: 1 }),
      ],
    });
    // ---- topsoil off, the trench ----
    const Vm = gel.mutter,
      fl = grube(W, 'planum', [[-hw, hw, -hd, hd]], MASS.MUTTER, 'abgetragene Fläche'),
      Hm = haufen(W, 'mutterboden', `Mutterboden, ${de(Vm * MASS.AUF)} m³ lose`, Vm, -hw - 2, 0, 'gel_mutter'),
      So = soden(W, -hw - 1.2, hd + 0.8, 6);
    W.schritt({
      phase: 'Vorbereiten',
      titel: 'Mutterboden abtragen',
      was: `Grasnarbe in Soden abstechen, dann die obersten 15 cm Mutterboden abtragen: ${erd(Vm)}. Beides getrennt neben die Baustelle legen – es kommt am Ende obenauf.`,
      achten: 'Unten ist nur noch heller, fester Boden ohne Wurzeln zu sehen.',
      fehler: 'Auf die Wiese aufschütten: Das Gras fault, und die Fläche sackt in den ersten Jahren ungleich.',
      sicher: 'Die Schubkarre nur drei Viertel voll laden und eine Bohle als Fahrweg legen.',
      werkzeug: ['Spaten', 'Schaufel', 'Schubkarre'],
      pm: Vm * 150,
      setzt: [So, fl, Hm],
      griffe: [
        G(0, 'graben', [-hw * 0.4, hd * 0.3, 0], [0, 1], { teil: fl[0], dauer: 7 }),
        G(3, 'schaufeln', [hw * 0.3, -hd * 0.2, 0], [0, 1], { teil: Hm, dauer: 7 }),
        G(2, 'tragen', [-hw - 1.2, hd + 0.8, 0.3], [0, 1], { teil: So, dauer: 5 }),
      ],
    });
    const Gr = W.B.parts.filter(p => p.wk === 'grund2').map(huelle),
      breitG = Gr[0][3] - Gr[0][2] - 0.1, // so far in the trenches reach
      gr = grube(
        W,
        'graben',
        Gr.map(q => [q[0], q[1], q[2], q[3]]),
        tief
      ),
      innen =
        gr.length > 1
          ? grube(
              W,
              'mitte',
              [[-hw + breitG, hw - breitG, gel.bank ? -hd : -hd + breitG, hd - breitG]],
              MASS.MUTTER,
              'abgetragene Fläche'
            )
          : [],
      Va = gel.aushub * (tief / 0.32),
      Ha = haufen(W, 'aushub', `Aushub, ${de(Va * MASS.AUF)} m³ lose`, Va, hw + 2, -hd * 0.2);
    W.schritt({
      phase: 'Fundament',
      titel: gel.stufen > 1 ? 'Gräben für Mauer und Treppe' : 'Graben für die Mauer',
      was:
        `Vorn, an beiden Seiten${hinten}${gel.stufen > 1 ? ' und unter der Treppe' : ''} ${cm(tief)} tief ausheben, ${cm(art === 'palisaden' ? 0.32 : tW + 0.2)} breit: ${erd(Va)}.` +
        ` Dieser Aushub wird später die Auffüllung.`,
      achten: 'Die Sohle ist eben und fest. Ein Gefälle von 1 cm je Meter zur tiefsten Ecke führt Wasser ab.',
      fehler: 'Eine zu tiefe Stelle mit losem Boden auffüllen – er setzt sich. Mit Schotter ausgleichen.',
      sicher: 'Den Aushub 60 cm von der Kante weg lagern, sonst rutscht er zurück.',
      werkzeug: ['Spaten', 'Schaufel', 'Schubkarre', 'Zollstock'],
      pm: Va * 200,
      setzt: [gr, innen, Ha],
      nimmt: [fl], // (what is left of it lies between the trenches)
      griffe: [
        G(0, 'graben', [-hw * 0.5, hd - tW / 2, 0], [0, 1], { teil: gr[0], dauer: 7 }),
        G(1, 'graben', [hw - tW / 2, 0, 0], [1, 0], { teil: gr[gr.length > 2 ? 2 : 0], dauer: 7 }),
        G(3, 'schaufeln', [hw * 0.4, hd - tW / 2, 0], [0, 1], { teil: Ha, dauer: 6, zeit: 1 }),
      ],
    });
    // ---- ballast ----
    const g1 = W.von('grund1'),
      g2 = W.von('grund2'),
      vol = L =>
        L.reduce((s, p) => s + (p.a1 - p.a0) * (p.poly[1][0] - p.poly[0][0]) * (p.poly[2][1] - p.poly[1][1]), 0),
      V1 = vol(g1),
      V2 = vol(g2),
      s1 = W.teil('schotter1', 'Schotter, untere Lage', g1, { lager: 'schuett', kg: 60 });
    if (art !== 'palisaden') {
      const s2 = W.teil('schotter2', 'Schotter, obere Lage', g2, { lager: 'schuett', kg: 60 });
      W.schritt({
        phase: 'Fundament',
        titel: 'Schotter einbauen und stampfen',
        was: `${de(V1 + V2)} m³ Schotter 0/32 in zwei Lagen zu 15 cm einfüllen (etwa ${lose((V1 + V2) * 1.25)} Schubkarren) und jede Lage fest stampfen.`,
        achten:
          'Der Absatz hinterlässt keinen Abdruck mehr. Mit Latte und Wasserwaage ringsum auf einer Höhe, bündig mit dem Rasen.',
        fehler:
          'Alles auf einmal einfüllen: Der Stampfer wirkt nur 15 bis 20 cm tief, darunter bleibt es locker und die Mauer sackt.',
        sicher: RUETTLER,
        werkzeug: ['Schaufel', 'Rechen', 'Handstampfer', 'Wasserwaage', 'Richtlatte'],
        material: [`${de(V1 + V2)} m³ Schotter 0/32`],
        pm: 60 + (V1 + V2) * 140,
        setzt: [s1, s2],
        nimmt: [gr],
        griffe: [
          G(1, 'schaufeln', [-hw * 0.4, hd - tW / 2, -0.1], [0, 1], { teil: s1, dauer: 6 }),
          G(0, 'stampfen', [hw * 0.3, hd - tW / 2, -0.14], [0, 1], { teil: s1, dauer: 6, zeit: 1 }),
          G(1, 'schaufeln', [-hw * 0.4, hd - tW / 2, 0], [0, 1], { teil: s2, zeit: 2, dauer: 5 }),
          G(0, 'stampfen', [hw * 0.3, hd - tW / 2, 0.012], [0, 1], { teil: s2, dauer: 6, zeit: 3 }),
          G(2, 'wasserwaage', [hw - tW / 2, 0, 0.012], [1, 0], { zeit: 4 }),
        ],
      });
    }
    // ---- the fill: which layers are in when the wall stands at height z ----
    const nL = gel.nL,
      zF = i => mitte(W.B.parts.filter(p => p.wk === 'fuell' + i)).a[5];
    let naechste = 0,
      rohr = null;
    const fuellSchritt = (z, alle) => {
      const L = [];
      while (naechste < nL && (alle || zF(naechste) <= z + 0.04)) {
        const i = naechste++,
          A = W.von('fuell' + i),
          dr = A.filter(p => p.m === 'gel_draen'),
          bo = A.filter(p => p.m !== 'gel_draen');
        L.push({
          i,
          d: W.teil('draen' + (i + 1), `Dränagekies, Schicht ${i + 1}`, dr, { lager: 'schuett', kg: 60 }),
          b: W.teil('boden' + (i + 1), `Füllboden, Schicht ${i + 1}`, bo, { lager: 'schuett', kg: 60 }),
          z: mitte(A).a[5],
        });
      }
      return L;
    };
    const fuellVon = L => (L.length ? L[L.length - 1].z : 0),
      Vje = (gel.fuell + gel.mutter) / nL;
    const fuell = (L, x = {}) => {
      if (!L.length) return;
      const erst = L[0].i === 0,
        z = fuellVon(L);
      if (erst)
        rohr = W.teil('draenrohr', 'Dränrohr DN 100 mit Vlies', W.von('rohr'), {
          lager: 'klein',
          kg: 3,
          mass: [10, 10, Math.round((o.w - 1) * 100)],
        });
      W.schritt({
        phase: 'Hinterfüllen',
        titel: erst
          ? 'Drainage legen, hinterfüllen'
          : L[L.length - 1].i === nL - 1
            ? 'Bis unter den Belag auffüllen'
            : `Weiter auffüllen bis ${cm(z)}`,
        was:
          (erst
            ? `Hinter die Mauer ein Dränrohr mit Gefälle zu einer Ecke legen und ins Freie führen. Vlies an den Boden stellen, davor 20 cm Dränagekies. `
            : 'Vlies hochziehen, 20 cm Dränagekies an die Mauer, dahinter Boden. ') +
          `Den Füllboden in Schichten von höchstens 25 cm einbauen (${de(Vje * L.length)} m³, etwa ${karren(Vje * L.length)} Karren) und stampfen – bis ${cm(z)}.`,
        achten: 'Beim Drüberlaufen gibt der Boden nicht nach; zwischen Boden und Mauer steht überall Kies.',
        fehler: erst
          ? 'Boden direkt an die Mauer schütten: Er hält Wasser, friert und drückt sie um. Wasser ist der größte Feind jeder Stützmauer.'
          : 'Zu nah an der Mauer stampfen. Auf den letzten 50 cm nur von Hand, sonst schiebt sie sich nach vorn.',
        sicher: RUETTLER,
        werkzeug: ['Schaufel', 'Schubkarre', 'Handstampfer', ...(erst ? ['Schere', 'Wasserwaage'] : ['Rechen'])],
        material: [
          ...(erst ? [`${m(o.w)} Dränrohr DN 100`, `${Math.ceil(gel.lauf * h * 1.2)} m² Filtervlies`] : []),
          `${de(gel.lauf * MASS.DRAEN * (z - (erst ? 0 : 0)) * (L.length / Math.max(1, L[L.length - 1].i + 1)), 2)} m³ Dränagekies 16/32`,
          `${de(Vje * L.length)} m³ Füllboden`,
        ],
        pm: 30 + Vje * L.length * 110 + gel.lauf * 6 * L.length,
        setzt: [erst ? rohr : null, ...L.flatMap(e => [e.d, e.b])],
        nimmt: [erst ? innen : null, L[L.length - 1].i >= Math.floor(nL / 2) && !W.weg ? ((W.weg = 1), Ha) : null],
        griffe: [
          erst
            ? G(0, 'legen', [-hw * 0.4, hd - tW - 0.1, 0.06], [0, -1], { teil: rohr, dauer: 5 })
            : G(0, 'schaufeln', [-hw * 0.3, hd - tW - 0.1, z - 0.1], [0, -1], { teil: L[0].d, dauer: 5 }),
          G(3, 'schaufeln', [hw * 0.3, 0, z - 0.1], [0, -1], { teil: L[0].b, dauer: 6, zeit: 1 }),
          G(1, 'stampfen', [-hw * 0.2, -0.1, z], [0, -1], { teil: L[0].b, dauer: 6, zeit: 2 }),
        ],
        ...x,
      });
    };
    // ---- the walls ----
    let lehre = null;
    if (art === 'stein') {
      const zt = h + 0.12,
        lt = (x, y, sx, sy) =>
          sy
            ? {
                t: 'prism',
                m: 'gel_pflock',
                ax: 'x',
                a0: x - 0.02,
                a1: x + 0.02,
                poly: [
                  [hd + 0.035, 0],
                  [hd + 0.07, 0],
                  [hd + 0.07 - an * zt, zt],
                  [hd + 0.035 - an * zt, zt],
                ],
              }
            : {
                t: 'prism',
                m: 'gel_pflock',
                ax: 'y',
                a0: y - 0.02,
                a1: y + 0.02,
                poly: [
                  [sx * (hw + 0.035), 0],
                  [sx * (hw + 0.07), 0],
                  [sx * (hw + 0.07 - an * zt), zt],
                  [sx * (hw + 0.035 - an * zt), zt],
                ],
              },
        yh = gel.bank ? gel.yb : -hd + 0.4,
        zs = 0.2,
        ys = hd + 0.04 - an * zs;
      lehre = [
        W.hilf(
          'lehren',
          'Latten mit 12 % Anlauf',
          [
            lt(-hw + 0.25, 0, 0, 1),
            lt(hw - 0.25, 0, 0, 1),
            lt(0, hd - 0.25, -1, 0),
            lt(0, yh, -1, 0),
            lt(0, hd - 0.25, 1, 0),
            lt(0, yh, 1, 0),
          ],
          { lager: 'holz', mass: [2.4, 4.8, Math.round(zt * 100)] }
        ),
        W.hilf('leitschnur', 'Leitschnur', [
          schnur(-hw + 0.25, ys, hw - 0.25, ys, zs),
          ...[-1, 1].map(s => schnur(s * (hw + 0.04 - an * zs), yh, s * (hw + 0.04 - an * zs), hd - 0.25, zs)),
        ]),
      ];
      W.schritt({
        phase: 'Mauer',
        titel: 'Latten mit Anlauf stellen',
        was: `An die Ecken Latten stellen, die 12 cm je Meter nach hinten lehnen – oben also ${cm(an * h)} zurück. Dazwischen die Leitschnur spannen. Die Mauer lehnt sich so gegen den Boden, den sie hält.`,
        achten: 'Wasserwaage unten anlegen und senkrecht halten: In 50 cm Höhe sind 6 cm Luft bis zur Latte.',
        fehler: 'Senkrecht mauern. Der Erddruck schiebt eine senkrechte Trockenmauer mit den Jahren nach vorn.',
        werkzeug: ['Akkuschrauber', 'Wasserwaage', 'Zollstock', 'Schnur'],
        material: ['6 Dachlatten', '6 Pflöcke zum Abstützen'],
        pm: 60,
        setzt: lehre,
        nimmt: [S],
        griffe: [
          G(0, 'halten', [-hw + 0.25, hd, 0.4], [0, 1], { teil: lehre[0], dauer: 5 }),
          G(1, 'wasserwaage', [-hw + 0.25, hd, 0.5], [0, 1], { teil: lehre[0], dauer: 5 }),
          G(2, 'schrauben', [hw, hd - 0.25, 0.25], [1, 0], { teil: lehre[0], dauer: 5 }),
        ],
      });
      const n = gel.n,
        Z = gel.Z,
        halb = Math.floor(n / 2);
      for (let i = 0; i < n; i++) {
        const A = W.von('lage' + i),
          St = steine(A),
          kern = A.filter(p => p.t !== 'stein'),
          L = i + 1,
          zi = Z[i + 1],
          kg = Math.max(...St.map(gewicht)),
          seiten = [
            ['v', 'vorn', St.filter(p => p.ax === 'y' && p.a1 > p.a0), 0, [0, 1]],
            ['l', 'links', St.filter(p => p.ax === 'x' && p.a1 < p.a0), 1, [-1, 0]],
            ['r', 'rechts', St.filter(p => p.ax === 'x' && p.a1 > p.a0), 1, [1, 0]],
            ['h', 'hinten', St.filter(p => p.ax === 'y' && p.a1 < p.a0), 0, [0, -1]],
          ],
          T0 = seiten.flatMap(([kz, na, Q, ac, nn]) =>
            haufenweise(Q, ac).map((q, j) => ({
              id: W.teil(`l${L}${kz}${j}`, `${q.length} ${q.length > 1 ? 'Steine' : 'Stein'} ${na}, Lage ${L}`, q, {
                lager: 'stein',
                kg: Math.max(...q.map(gewicht)),
                stueck: q.length,
              }),
              q,
              nn,
              c: mitte(q).c,
              a: mitte(q).a,
            }))
          ),
          k = W.teil(`l${L}kern`, `Hintermauerung Lage ${L}`, kern, { lager: 'stein', kg: 4 }),
          // the corners first
          T1 = [...T0.filter(e => Math.abs(e.c[0]) > hw - 0.9 && e.c[1] > hd - 0.9), ...T0].filter(
            (e, j, Q) => Q.indexOf(e) === j
          ),
          an2 = e =>
            e.nn[1] ? [e.c[0], e.nn[1] > 0 ? e.a[3] : e.a[2], e.c[2]] : [e.nn[0] > 0 ? e.a[1] : e.a[0], e.c[1], e.c[2]],
          V = T0.filter(e => e.nn[1] > 0),
          SR = T0.filter(e => e.nn[0]);
        W.schritt({
          phase: 'Mauer',
          titel: i === 0 ? 'Unterste Lage setzen' : `Lage ${L} setzen`,
          was:
            i === 0
              ? `Die größten Steine zuerst, bis ${kg} kg, 7 cm tief in den Schotter gebettet und leicht nach hinten geneigt. An den Ecken beginnen; der Eckstein hat zwei gerade Seiten. Dahinter Bruch satt einlegen.`
              : i === n - 1
                ? `Letzte Lage mit flachen Steinen, bis ${cm(zi)} hoch. Genau auf die Höhe achten, damit die Decksteine überall aufliegen.`
                : `Schnur auf ${cm(zi)} setzen. An der Ecke läuft diesmal ${i % 2 ? 'die Seitenmauer' : 'die Vordermauer'} durch, so verzahnen sich beide.` +
                  (gel.bank
                    ? ' Hinten beginnt die Lage erst, wo die Böschung sie erreicht: Die Seitenmauer steigt in Stufen an.'
                    : '') +
                  (i === halb
                    ? ' In dieser Lage je Meter ein langer Binder, der bis in den Kies nach hinten reicht.'
                    : ''),
          achten:
            i === 0
              ? 'Draufsteigen: Kein Stein kippelt. Die Oberseiten fallen leicht nach hinten, zum Boden hin.'
              : 'Mit der flachen Hand drücken: Jeder Stein sitzt auf mindestens zwei Steinen und wackelt nicht.',
          fehler:
            i === 0
              ? 'Die schönsten Steine nach unten legen. Unten zählt Größe, die schönen kommen in Augenhöhe und an die Ecken.'
              : i === 1
                ? 'Kreuzfugen: Fugen, die über zwei Lagen durchlaufen, reißen auf. Mindestens 10 cm versetzen.'
                : i === halb
                  ? 'Hinter den Steinen Erde statt Bruch: Sie rieselt durch die Fugen, und dahinter wird es hohl.'
                  : 'Einen kippelnden Stein von vorn verkeilen. Der Keil gehört von hinten darunter, sonst fällt er heraus.',
          sicher: i === 0 ? RUECKEN : 'Beim Behauen von Steinen Schutzbrille tragen.',
          werkzeug: ['Gummihammer', 'Steinhammer', 'Schnur', 'Wasserwaage'],
          material: [`${St.length} Mauersteine bis ${kg} kg`, 'Bruch für die Hintermauerung'],
          pm: 30 + gel.lauf * (Z[i + 1] - Z[i]) * 210,
          setzt: [...T1.map(e => e.id), k],
          griffe: [
            ...V.slice(0, 2).map((e, j) => {
              const g = Math.max(...e.q.map(gewicht));
              return G(j, g > 25 ? 'tragen' : 'setzen', an2(e), e.nn, {
                teil: e.id,
                mit: g > 25 ? 2 + j : null,
                dauer: 6,
              });
            }),
            ...SR.slice(0, 2).map((e, j) => {
              const g = Math.max(...e.q.map(gewicht));
              return G(j, 'setzen', an2(e), e.nn, { teil: e.id, mit: g > 25 ? 2 + j : null, dauer: 6, zeit: 1 });
            }),
            V.length ? G(1, 'klopfen', an2(V[0]), [0, 1], { zeit: 2 }) : null,
            G(2, 'legen', [0, hd - 0.3, Math.max(0, zi - 0.05)], [0, -1], { teil: k, dauer: 5, zeit: 2 }),
          ],
        });
        if (i < n - 1) fuell(fuellSchritt(zi, false));
      }
      fuell(fuellSchritt(h, true));
      // coping
      // the two corners in front, then between them, then the sides from front to back
      const roh = steine(W.von('deck')).map(p => ({ p, g: gewicht(p), c: mitte([p]).c, a: mitte([p]).a })),
        vorn = roh.filter(e => e.a[3] > hd - 0.2 && e.c[1] > hd - 0.6).sort((a, b) => a.c[0] - b.c[0]),
        D = [
          vorn[0],
          vorn[vorn.length - 1],
          ...vorn.slice(1, -1),
          ...roh.filter(e => !vorn.includes(e)).sort((a, b) => b.c[1] - a.c[1]),
        ].filter((e, i, L) => e && L.indexOf(e) === i);
      D.forEach((e, i) => (e.i = i));
      D.forEach(e => (e.id = W.teil('deck' + (e.i + 1), `Deckstein ${e.i + 1}`, e.p, { lager: 'stein', kg: e.g })));
      const kgD = Math.max(...D.map(e => e.g));
      W.schritt({
        phase: 'Abdecken',
        titel: 'Decksteine auflegen',
        was: `Latten abnehmen. ${D.length} Decksteine, 7 cm stark und bis ${kgD} kg, auf die Mauer legen – zuerst die beiden Ecken vorn, dann dazwischen, dann die Seiten. Sie stehen vorn 3 cm über. Oberkante ${cm(h)}.`,
        achten: 'Die Richtlatte liegt auf allen Decksteinen auf; keiner kippelt beim Draufsteigen.',
        fehler:
          'Kleine Reststücke an die Kante legen. Dort wird am meisten getreten – kleine Stücke gehören in die Mitte.',
        sicher: 'Zu zweit tragen und auf Kanthölzern ablegen, damit keine Finger darunter geraten.',
        werkzeug: ['Gummihammer', 'Richtlatte', 'Wasserwaage', '2 Kanthölzer'],
        material: [`${D.length} Decksteine 7 cm`],
        pm: 40 + D.length * 16,
        setzt: D.map(e => e.id),
        nimmt: lehre,
        griffe: [
          ...D.slice(0, 3).map((e, j) =>
            G(0, 'tragen', [e.c[0], e.a[3], h], [0, 1], { teil: e.id, mit: 1, dauer: 6, zeit: j })
          ),
          G(2, 'klopfen', [D[0].c[0], D[0].a[3], h], [0, 1], { zeit: 1 }),
        ],
      });
    } else if (art === 'palisaden') {
      const na = ['vorn', 'links', 'rechts', 'hinten'],
        lat = hh => ({
          t: 'box',
          m: 'gel_pflock',
          a: [-hw - 0.15, hw + 0.15, hd + 0.005, hd + 0.03, hh - 0.05, hh],
          g: 'x',
        }),
        st = x => ({
          t: 'box',
          m: 'gel_pflock',
          a: [x - 0.024, x + 0.024, hd + 0.03, hd + 0.054, -0.2, Math.min(h, 0.5) + 0.05],
          g: 'z',
        }),
        zl = Math.min(h, 0.5),
        L = W.hilf('richtlatte', 'Richtlatte mit zwei Pfählen', [st(-hw + 0.1), st(hw - 0.1), lat(zl)], {
          lager: 'holz',
          mass: [2.4, 5, Math.round((o.w + 0.3) * 100)],
        });
      W.schritt({
        phase: 'Mauer',
        titel: 'Sauberkeitsschicht und Richtlatte',
        was: `10 cm Schotter auf die Sohle geben und stampfen: Darauf stehen die Hölzer, ohne im Nassen zu faulen. Vorn eine Richtlatte in ${cm(zl)} Höhe an zwei Pfähle schrauben.`,
        achten: `Von der Oberkante der Latte bis zum Schotter sind es überall ${cm(zl + gel.ein)}.`,
        fehler:
          'Die Hölzer in den blanken Lehm stellen. Unten steht dann Wasser, und nach wenigen Jahren sind sie durch.',
        werkzeug: ['Schaufel', 'Handstampfer', 'Akkuschrauber', 'Wasserwaage'],
        material: [`${de(V1, 2)} m³ Schotter 0/32`, '1 gerade Latte', '2 Pfähle'],
        pm: 90,
        setzt: [s1, L],
        nimmt: [S],
        griffe: [
          G(1, 'schaufeln', [-hw * 0.4, hd - 0.1, -tief + 0.1], [0, 1], { teil: s1, dauer: 5 }),
          G(0, 'stampfen', [hw * 0.2, hd - 0.1, -gel.ein], [0, 1], { teil: s1, dauer: 5, zeit: 1 }),
          G(2, 'schrauben', [-hw + 0.1, hd + 0.06, zl - 0.03], [0, 1], { teil: L, zeit: 2 }),
          G(1, 'wasserwaage', [0, hd + 0.05, zl], [0, 1], { teil: L, zeit: 2 }),
        ],
      });
      const lang = h + gel.ein,
        kgP = Math.round(lang * 0.0113 * 620);
      for (let r = 0; r < 4; r++) {
        const A = W.von('reihe' + r);
        if (!A.length) continue;
        const ac = r === 0 || r === 3 ? 0 : 1,
          nn = [
            [0, 1],
            [-1, 0],
            [1, 0],
            [0, -1],
          ][r],
          Q = haufenweise(A, ac, 26).map((q, j) => ({
            id: W.teil(`p${r}${j}`, `${q.length} Palisaden ${na[r]}`, q, {
              lager: 'holz',
              kg: kgP,
              stueck: q.length,
              mass: [12, 12, Math.round(lang * 100)],
            }),
            c: mitte(q).c,
          }));
        W.schritt({
          phase: 'Mauer',
          titel: `Palisaden ${na[r]} stellen`,
          was:
            r === 0
              ? `${A.length} Rundhölzer, Ø 12 cm und ${m(lang)} lang, dicht an dicht an die Latte stellen: ${cm(gel.ein)} stehen im Boden, ${cm(h)} schauen heraus. In der Ecke anfangen, jedes mit dem Gummihammer auf Höhe klopfen und an die Latte heften.`
              : `${A.length} Hölzer an der ${na[r] === 'hinten' ? 'Rückseite' : 'Seite ' + na[r]} stellen.` +
                (gel.bank && r < 3
                  ? ' Zur Böschung hin werden sie Stück für Stück kürzer – vorher anzeichnen und sägen.'
                  : ' Wieder an einer Ecke beginnen und an einer Schnur ausrichten.'),
          achten: 'Wasserwaage an jedes fünfte Holz: lotrecht in beide Richtungen, die Köpfe auf einer Höhe.',
          fehler:
            'Zu flach einbinden. Ein Drittel der ganzen Länge gehört in den Boden, sonst drückt die Erde die Reihe um.',
          sicher: 'Handschuhe tragen: Imprägniertes Holz splittert, der Staub gehört nicht in die Lunge.',
          werkzeug: ['Gummihammer', 'Wasserwaage', 'Akkuschrauber', 'Handsäge'],
          material: [`${A.length} Palisaden Ø 12 cm, ${r === 0 || !gel.bank ? m(lang) : 'bis ' + m(lang)}`],
          pm: 30 + A.length * 7,
          setzt: Q.map(e => e.id),
          griffe: [
            G(0, 'setzen', [Q[0].c[0], ac ? Q[0].c[1] : hd * nn[1], h * 0.6], nn, { teil: Q[0].id, dauer: 6 }),
            G(1, 'klopfen', [Q[0].c[0], ac ? Q[0].c[1] : hd * nn[1], h], nn, { zeit: 1 }),
            G(
              2,
              'wasserwaage',
              [Q[Math.min(1, Q.length - 1)].c[0], ac ? Q[Math.min(1, Q.length - 1)].c[1] : hd * nn[1], h * 0.6],
              nn,
              { zeit: 1 }
            ),
          ],
        });
      }
      const s2 = W.teil('schotter2', 'Schotter um die Hölzer', g2, { lager: 'schuett', kg: 60 });
      W.schritt({
        phase: 'Mauer',
        titel: 'Graben verfüllen, Noppenbahn anheften',
        was: `Den Graben beidseits der Hölzer mit Schotter füllen (${de(V2)} m³) und in 15-cm-Lagen einstampfen. Dann innen eine Noppenbahn anheften, Noppen zum Holz: Die nasse Erde bleibt vom Holz weg.`,
        achten: 'An einem Holz rütteln: Die ganze Reihe bleibt starr.',
        fehler: 'Nur an einer Seite stampfen – die Reihe wandert. Immer abwechselnd innen und außen.',
        sicher: RUETTLER,
        werkzeug: ['Schaufel', 'Handstampfer', 'Tacker', 'Schere'],
        material: [`${de(V2)} m³ Schotter 0/32`, `${Math.ceil(gel.lauf * h)} m² Noppenbahn`],
        pm: 60 + V2 * 160,
        setzt: [s2],
        nimmt: [gr, L],
        griffe: [
          G(1, 'schaufeln', [-hw * 0.4, hd + 0.05, 0], [0, 1], { teil: s2, dauer: 6 }),
          G(0, 'stampfen', [hw * 0.3, hd + 0.05, 0.01], [0, 1], { teil: s2, dauer: 6, zeit: 1 }),
          G(2, 'haemmern', [0, hd - 0.13, h * 0.8], [0, -1], { dauer: 5, zeit: 1 }),
        ],
      });
      while (naechste < nL) fuell(fuellSchritt(naechste < nL - 2 ? zF(naechste + 1) : h, naechste >= nL - 2));
    } else {
      const n = gel.n;
      for (let i = 0; i < n; i++) {
        const zi = gel.Z[i + 1],
          K = W.gruppen(new RegExp('^lage' + i + '\\.k\\d+d$')).map(k => ({
            nr: +k.match(/k(\d+)d/)[1],
            d: W.von(k),
            s: W.von(k.replace(/d$/, 's')),
          })),
          Q = K.map((e, j) => {
            const q = mitte(e.d);
            return Object.assign(e, {
              q,
              di: W.teil(`r${i + 1}korb${j + 1}`, `Drahtkorb ${j + 1}, Reihe ${i + 1}`, e.d, {
                lager: 'klein',
                kg: 9,
                mass: [
                  Math.round((q.a[1] - q.a[0]) * 100),
                  Math.round((q.a[5] - q.a[4]) * 100),
                  Math.round((q.a[3] - q.a[2]) * 100),
                ],
              }),
              si: W.teil(`r${i + 1}fuell${j + 1}`, `Steine für Korb ${j + 1}, Reihe ${i + 1}`, e.s, {
                lager: 'stein',
                kg: 6,
              }),
            });
          }),
          nn = q => (q.a[3] > hd - 0.01 ? [0, 1] : q.c[0] < 0 ? [-1, 0] : [1, 0]),
          at = (q, z) => (nn(q)[1] ? [q.c[0], q.a[3], z] : [nn(q)[0] > 0 ? q.a[1] : q.a[0], q.c[1], z]),
          Vk = Q.reduce((s, e) => s + (e.q.a[1] - e.q.a[0]) * (e.q.a[3] - e.q.a[2]) * (e.q.a[5] - e.q.a[4]), 0);
        W.schritt({
          phase: 'Mauer',
          titel: n > 1 ? `Körbe der ${i ? 'oberen' : 'unteren'} Reihe aufstellen` : 'Drahtkörbe aufstellen',
          was: `${Q.length} Drahtkörbe aufklappen, an den Kanten mit Spiralen verbinden und ${i ? 'auf die untere Reihe stellen, die Stöße um einen halben Korb versetzt denken' : 'auf den Schotter stellen'}. Nachbarkörbe miteinander verdrahten, sonst klaffen sie später.`,
          achten: 'Die Oberkanten laufen an der Schnur; die Ecken sind im rechten Winkel.',
          fehler:
            'Die Körbe einzeln füllen und erst dann verbinden. Gefüllt bauchen sie aus und passen nicht mehr aneinander.',
          sicher: 'Handschuhe tragen, die Drahtenden sind scharf.',
          werkzeug: ['Kombizange', 'Schnur', 'Wasserwaage'],
          material: [`${Q.length} Gabionenkörbe`, 'Spiralschließen und Distanzhalter'],
          pm: 30 + Q.length * 20,
          setzt: Q.map(e => e.di),
          nimmt: i ? [] : [S],
          griffe: [
            ...Q.slice(0, 2).map((e, j) => G(j, 'setzen', at(e.q, zi - 0.1), nn(e.q), { teil: e.di, dauer: 6 })),
            G(2, 'schrauben', at(Q[0].q, zi - 0.05), nn(Q[0].q), { dauer: 5, zeit: 1 }),
            G(1, 'wasserwaage', at(Q[Math.min(1, Q.length - 1)].q, zi), nn(Q[Math.min(1, Q.length - 1)].q), {
              zeit: 1,
            }),
          ],
        });
        W.schritt({
          phase: 'Mauer',
          titel: n > 1 ? `Körbe der ${i ? 'oberen' : 'unteren'} Reihe füllen` : 'Körbe füllen und schließen',
          was: `${de(Vk)} m³ frostfeste Steine 60/120 einlegen – ${de(Vk * 1.6)} t. An den Ansichtsseiten jeden Stein von Hand dicht setzen, dahinter schütten. Nach jedem Drittel Distanzhalter einhängen, die Vorder- und Rückseite zusammenhalten. Dann die Deckel schließen.`,
          achten: 'Kein Stein passt durch die Maschen, vorn sind keine Löcher; der Draht beult nicht aus.',
          fehler: 'Die Distanzhalter vergessen: Die Vorderseite bekommt einen Bauch, der nicht mehr zurückgeht.',
          sicher: RUECKEN,
          werkzeug: ['Schaufel', 'Schubkarre', 'Gummihammer', 'Kombizange'],
          material: [`${de(Vk * 1.6)} t Gabionensteine 60/120`],
          pm: 30 + Vk * 330,
          setzt: Q.map(e => e.si),
          griffe: [
            G(1, 'schaufeln', at(Q[0].q, zi - 0.1), nn(Q[0].q), { teil: Q[0].si, dauer: 6 }),
            G(0, 'legen', at(Q[0].q, zi - 0.2), nn(Q[0].q), { teil: Q[0].si, dauer: 7, zeit: 1 }),
            G(2, 'legen', at(Q[Math.min(1, Q.length - 1)].q, zi - 0.2), nn(Q[Math.min(1, Q.length - 1)].q), {
              teil: Q[Math.min(1, Q.length - 1)].si,
              dauer: 7,
              zeit: 1,
            }),
            G(0, 'schrauben', at(Q[0].q, zi), nn(Q[0].q), { zeit: 2 }),
          ],
        });
        if (i < n - 1) fuell(fuellSchritt(zi, false));
      }
      while (naechste < nL) fuell(fuellSchritt(naechste < nL - 2 ? zF(naechste + 1) : h, naechste >= nL - 2));
    }
    // ---- the steps ----
    const mSt = gel.stufen - 1;
    if (mSt >= 1) {
      for (let j = 1; j <= mSt; j++) {
        const A = W.von('stufe' + j),
          St = steine(A),
          fu = A.filter(p => p.t !== 'stein'),
          yv = Math.max(...St.map(p => huelle(p)[3])),
          vor = St.filter(p => huelle(p)[3] > yv - 0.06),
          rest = St.filter(p => !vor.includes(p)),
          z = j * gel.s,
          V = vor.map((p, i) => ({
            id: W.teil(`stufe${j}s${i + 1}`, `Blockstufe ${j}, Stein ${i + 1}`, p, { lager: 'stein', kg: gewicht(p) }),
            p,
            g: gewicht(p),
          })),
          R2 = rest.map((p, i) => ({
            id: W.teil(`stufe${j}w${i + 1}`, `Wangenstein ${i + 1}, Stufe ${j}`, p, { lager: 'stein', kg: gewicht(p) }),
            p,
            g: gewicht(p),
          })),
          f = fu.length ? W.teil(`stufe${j}kern`, `Bruch hinter Stufe ${j}`, fu, { lager: 'schuett', kg: 30 }) : null,
          x = gel.xT;
        W.schritt({
          phase: 'Treppe',
          titel:
            j === 1 ? 'Antrittsstufe setzen' : j === mSt ? `Stufe ${j} setzen – oben angekommen` : `Stufe ${j} setzen`,
          was:
            (j === 1
              ? `Drei Blocksteine nebeneinander in ein Splittbett auf den Schotter setzen, 5 cm tief im Boden. Auftritt ${cm(gel.a)}, Steigung ${de(gel.s * 100)} cm.`
              : `Die nächsten drei Blocksteine liegen hinten 6 cm auf der unteren Stufe auf, die Fugen versetzt. Trittfläche jetzt ${cm(z)} hoch.`) +
            (R2.length ? ` An beiden Seiten Wangensteine bis zur Mauer, dazwischen Bruch einstampfen.` : ''),
          achten: 'Jede Stufe hat 1 bis 2 % Gefälle nach vorn: Eine Murmel rollt langsam zur Kante.',
          fehler:
            j === 1
              ? 'Die unterste Stufe auf den Rasen legen. Sie trägt die ganze Treppe und sackt zuerst.'
              : 'Verschieden hohe Stufen. Schon 1 cm Unterschied lässt einen stolpern – jede einzeln nachmessen.',
          sicher: `Ein Block wiegt bis ${Math.max(...V.map(e => e.g))} kg: zu zweit mit Tragegurt oder Sackkarre bewegen.`,
          werkzeug: ['Sackkarre', 'Tragegurte', 'Gummihammer', 'Wasserwaage', 'Zollstock'],
          material: [`${St.length} Blocksteine`, 'Splitt 2/5', ...(f ? ['Bruch'] : [])],
          pm: 60 + St.length * 24,
          setzt: [...V.map(e => e.id), ...R2.map(e => e.id), f],
          griffe: [
            G(0, 'tragen', [x, yv, z], [0, 1], { teil: V[1] ? V[1].id : V[0].id, mit: 1, dauer: 7 }),
            G(2, 'klopfen', [x, yv - 0.1, z], [0, 1], { zeit: 1 }),
            G(0, 'wasserwaage', [x + 0.3, yv - 0.1, z], [0, 1], { zeit: 2 }),
          ],
        });
      }
    }
    // ---- bank, covering, planting ----
    const bank = W.von('bank'),
      bett = W.von('bett'),
      bel = W.von('belag'),
      pfl = W.von('pflanzen'),
      bT = bank.length
        ? W.teil('boeschung', 'Mutterboden und Rasen auf der Böschung', bank, { lager: 'schuett', kg: 60 })
        : null,
      A2 = gel.nutz || (o.w - 0.8) * Math.max(0.4, o.d - MASS.BOESCH * h - 0.4);
    if (bT)
      W.schritt({
        phase: 'Gestalten',
        titel: 'Böschung anlegen',
        was: `Hinten die Auffüllung flach auslaufen lassen: auf 1 m Höhe 1,5 m weit. Den Mutterboden vom Haufen 15 cm dick darüberziehen, die Soden auflegen oder ansäen und andrücken.`,
        achten: 'Man kann bequem hinaufgehen und später mit dem Mäher fahren.',
        fehler: 'Steiler als 1 : 1,5 anlegen. Beim ersten Starkregen rutscht der Mutterboden herunter.',
        sicher: 'Quer zur Böschung arbeiten, nicht bergab ziehen.',
        werkzeug: ['Schaufel', 'Rechen', 'Schubkarre'],
        material: ['Mutterboden vom Haufen', 'Rasensoden oder Rasensaat'],
        pm: 60 + o.w * h * 1.5 * 25,
        setzt: [bT],
        nimmt: [So, Hm],
        griffe: [
          G(3, 'schaufeln', [-hw * 0.3, -hd + h, h * 0.5], [0, -1], { teil: bT, dauer: 6 }),
          G(2, 'abziehen', [hw * 0.3, -hd + h, h * 0.5], [0, -1], { teil: bT, dauer: 6, zeit: 1 }),
        ],
      });
    const art2 = gel.belag,
      be = bett.length
        ? W.teil('bett', art2 === 'dielen' ? 'Kiesbett und Lagerhölzer' : 'Splittbett', bett, {
            lager: art2 === 'dielen' ? 'holz' : 'schuett',
            kg: 12,
          })
        : null;
    if (art2 === 'platten') {
      const Q = reihenweise(bel, 0.44, 42).map((q, j) => ({
        id: W.teil('platten' + (j + 1), `${q.length} Natursteinplatten`, q, {
          lager: 'platten',
          kg: Math.min(60, Math.max(...q.map(gewicht))),
          stueck: q.length,
        }),
        c: mitte(q).c,
      }));
      W.schritt({
        phase: 'Belag',
        titel: 'Splittbett abziehen',
        was: `5 cm Splitt 2/5 auf die gestampfte Fläche geben und über zwei Rohren mit der Latte abziehen – mit 2 % Gefälle nach vorn, das sind ${cm(0.02 * (gel.bank ? o.d - 1.5 * h : o.d))} auf die ganze Tiefe.`,
        achten: 'Die Latte liegt überall auf, ohne Mulden. Danach nicht mehr betreten.',
        fehler: 'Das Bett feststampfen. Die Platten werden eingeklopft, dafür muss der Splitt locker sein.',
        werkzeug: ['Schaufel', 'Abziehlatte', '2 Rohre', 'Wasserwaage'],
        material: [`${de(A2 * 0.05, 2)} m³ Splitt 2/5`],
        pm: 30 + A2 * 10,
        setzt: [be],
        griffe: [
          G(0, 'abziehen', [0, 0, h - 0.02], [0, -1], { teil: be, dauer: 7 }),
          G(1, 'schaufeln', [-hw * 0.5, hd * 0.2, h - 0.02], [0, -1], { teil: be, dauer: 5 }),
        ],
      });
      W.schritt({
        phase: 'Belag',
        titel: 'Natursteinplatten legen',
        was: `${bel.length} Platten von einer Ecke aus legen und wie ein Puzzle anordnen, bevor sie eingeklopft werden. Fugen 2 bis 3 cm, nie vier Ecken an einem Punkt. Die Fugen mit Splitt füllen oder mit Thymian bepflanzen.`,
        achten: 'Latte über je drei Platten: keine steht vor; mit dem Fuß auf jede Ecke treten – nichts kippelt.',
        fehler: 'Von beiden Seiten zur Mitte legen: Dort bleiben dann nur schmale Reststücke.',
        sicher: 'Knieschoner tragen, Platten hochkant und zu zweit tragen.',
        werkzeug: ['Gummihammer', 'Richtlatte', 'Wasserwaage', 'Steinhammer'],
        material: [`${de(A2)} m² Natursteinplatten 3–4 cm`, 'Fugensplitt'],
        pm: 60 + A2 * 60,
        setzt: Q.map(e => e.id),
        griffe: [
          ...Q.slice(0, 2).map((e, j) => G(j, 'legen', [e.c[0], e.c[1], h], [0, -1], { teil: e.id, dauer: 6 })),
          G(0, 'klopfen', [Q[0].c[0], Q[0].c[1], h], [0, -1], { zeit: 1 }),
          G(2, 'wasserwaage', [Q[Math.min(1, Q.length - 1)].c[0], Q[Math.min(1, Q.length - 1)].c[1], h], [0, -1], {
            zeit: 1,
          }),
        ],
      });
    } else if (art2 === 'dielen') {
      const Q = haufenweise(bel, 1, 24).map((q, j) => ({
        id: W.teil('dielen' + (j + 1), `${q.length} Dielen`, q, {
          lager: 'bretter',
          kg: Math.round((huelle(q[0])[1] - huelle(q[0])[0]) * 0.145 * 0.028 * 600),
          stueck: q.length,
          mass: [14.5, 2.8, Math.round((huelle(q[0])[1] - huelle(q[0])[0]) * 100)],
        }),
        c: mitte(q).c,
      }));
      W.schritt({
        phase: 'Belag',
        titel: 'Lagerhölzer auslegen',
        was: `Auf 5 cm Kies die Lagerhölzer 6 × 7 cm im Abstand von höchstens 50 cm legen, unter jedes einen Streifen Gummi oder Sperrbahn. Mit 2 % Gefälle nach vorn ausrichten.`,
        achten: 'Die Richtlatte liegt quer auf allen Hölzern auf.',
        fehler: 'Die Hölzer direkt in den Kies drücken. Sie sollen aufliegen und abtrocknen können.',
        werkzeug: ['Säge', 'Richtlatte', 'Wasserwaage', 'Schaufel'],
        material: ['Lagerhölzer 6 × 7 cm', `${de(A2)} m² Kies 8/16, 5 cm`, 'Sperrbahn-Streifen'],
        pm: 40 + A2 * 10,
        setzt: [be],
        griffe: [
          G(0, 'legen', [-hw * 0.3, 0, h - 0.05], [0, -1], { teil: be, dauer: 6 }),
          G(1, 'wasserwaage', [hw * 0.2, 0, h - 0.03], [0, -1], { zeit: 1 }),
        ],
      });
      W.schritt({
        phase: 'Belag',
        titel: 'Dielen verschrauben',
        was: `${bel.length} Lärchendielen quer zu den Lagern legen, mit 6 mm Fuge, je Lager zwei Edelstahlschrauben. Vorbohren, sonst reißen die Enden.`,
        achten: 'Alle Fugen laufen gleich breit durch; die Schraubenköpfe sitzen bündig.',
        fehler: 'Verzinkte Schrauben: Die Gerbsäure der Lärche färbt sie schwarz und frisst sie an.',
        werkzeug: ['Akkuschrauber', 'Bohrer 4 mm', 'Schnur', 'Abstandhalter 6 mm'],
        material: [`${bel.length} Dielen 14,5 × 2,8 cm`, 'Terrassenschrauben 5 × 80, Edelstahl'],
        pm: 40 + bel.length * 9,
        setzt: Q.map(e => e.id),
        griffe: [
          G(0, 'legen', [0, Q[0].c[1], h], [0, -1], { teil: Q[0].id, dauer: 5 }),
          G(1, 'schrauben', [-hw * 0.4, Q[0].c[1], h], [0, -1], { teil: Q[0].id, dauer: 6, zeit: 1 }),
          G(2, 'schrauben', [hw * 0.4, Q[0].c[1], h], [0, -1], { teil: Q[0].id, dauer: 6, zeit: 1 }),
        ],
      });
    } else {
      const be2 = W.teil('belag', BELAG_NAME[art2] || 'Belag', bel, { lager: 'schuett', kg: 60 }),
        pf = pfl.length
          ? haufenweise(pfl, 0, 9).map((q, j) =>
              W.teil('pflanzen' + (j + 1), `${q.length} Stauden`, q, { lager: 'klein', kg: 1, stueck: q.length })
            )
          : [],
        T2 = {
          rasen: [
            'Rasen anlegen',
            `Mutterboden 6 cm dick auftragen, abrechen, 25 g Saat je m² einharken und walzen – oder die Soden vom Anfang auflegen.`,
            'Nach zwei bis drei Wochen steht ein grüner Flaum; bis dahin nicht betreten.',
            'Bei Trockenheit einmal stark gießen statt jeden Tag ein wenig.',
            ['Rechen', 'Schaufel', 'Gießkanne'],
            [`${de(A2 * 0.06, 2)} m³ Mutterboden`, 'Rasensaat oder Soden'],
            'abziehen',
          ],
          kies: [
            'Kies einbringen',
            `Ein Vlies auf die gestampfte Fläche, darauf 5 cm Kies 8/16, das sind ${de(A2 * 0.05, 2)} m³. Bis knapp unter die Decksteine abziehen, damit nichts herunterrollt.`,
            'Beim Gehen sinkt man höchstens einen Fingerbreit ein.',
            'Mehr als 5 cm Kies: Stühle und Schubkarre bleiben stecken.',
            ['Schaufel', 'Rechen', 'Schubkarre'],
            [`${de(A2 * 0.05, 2)} m³ Kies 8/16`, `${Math.ceil(A2 * 1.1)} m² Vlies`],
            'abziehen',
          ],
          beet: [
            'Beet bepflanzen und mulchen',
            `Mutterboden auflockern und ${pfl.length} Stauden setzen: polsterwüchsige an die Kante, damit sie über die Mauer hängen, höhere dahinter. Angießen und 5 cm mulchen.`,
            'Die Ballen sitzen bündig mit der Erde, nicht tiefer als vorher im Topf.',
            'Durstige Pflanzen wählen: Hinter einer Mauer ist es trocken. Lavendel, Katzenminze und Fetthenne mögen das.',
            ['Pflanzkelle', 'Schaufel', 'Gießkanne'],
            [`${pfl.length} Stauden`, 'Rindenmulch oder Häcksel'],
            'legen',
          ],
        }[art2];
      W.schritt({
        phase: 'Gestalten',
        titel: T2[0],
        was: T2[1],
        achten: T2[2],
        fehler: T2[3],
        werkzeug: T2[4],
        material: T2[5],
        pm: 40 + A2 * 14 + pfl.length * 3,
        setzt: [be2, ...pf],
        griffe: [
          G(2, T2[6], [-hw * 0.2, hd - 0.7, h], [0, -1], { teil: be2, dauer: 6 }),
          G(1, 'schaufeln', [hw * 0.3, hd - 0.8, h], [0, -1], { teil: be2, dauer: 5 }),
          pf.length ? G(2, 'legen', [hw * 0.1, hd - 0.5, h], [0, -1], { teil: pf[0], dauer: 5, zeit: 1 }) : null,
        ],
      });
    }
    // ---- railing ----
    const ge = W.von('gelaender');
    if (ge.length) {
      const po = ge.filter(p => p.m === 'holz'),
        lt = ge.filter(p => p.m !== 'holz'),
        a = W.teil('pfosten', `${po.length} Geländerpfosten`, po, {
          lager: 'holz',
          kg: 3,
          stueck: po.length,
          mass: [7, 7, 86],
        }),
        b = W.teil('holme', 'Handlauf und Knieleisten', lt, { lager: 'bretter', kg: 9, stueck: lt.length }),
        q = mitte(po);
      W.schritt({
        phase: 'Geländer',
        titel: 'Geländer aufstellen',
        was: `${po.length} Pfosten 7 × 7 cm im Abstand von höchstens 1,40 m in verschraubte Pfostenträger stellen, darauf der Handlauf in 90 cm Höhe, dazwischen zwei Knieleisten.`,
        achten: 'Sich seitlich dagegenlehnen: Das Geländer gibt nicht nach.',
        fehler:
          'Die Pfosten auf lose Decksteine dübeln. Die Träger gehören durch den Deckstein in ein Punktfundament dahinter.',
        sicher:
          'Für kleine Kinder senkrechte Stäbe mit höchstens 12 cm Abstand statt Knieleisten – an Leisten klettern sie hoch.',
        werkzeug: ['Akkuschrauber', 'Bohrer', 'Wasserwaage', 'Handsäge'],
        material: [
          `${po.length} Pfosten 7 × 7, 90 cm`,
          'Handlauf 9 × 4 cm',
          'Knieleisten 9 × 2,2 cm',
          `${po.length} Pfostenträger`,
        ],
        pm: 60 + po.length * 25,
        setzt: [a, b],
        griffe: [
          G(0, 'halten', [q.a[0], q.a[3], h + 0.5], [0, -1], { teil: a, dauer: 5 }),
          G(1, 'schrauben', [q.a[0], q.a[3], h + 0.08], [0, -1], { teil: a, dauer: 6 }),
          G(0, 'schrauben', [q.a[0] + 0.5, q.a[3], h + 0.88], [0, -1], { teil: b, dauer: 6, zeit: 1 }),
          G(2, 'wasserwaage', [q.a[0], q.a[3], h + 0.6], [0, -1], { zeit: 1 }),
        ],
      });
    }
    // what is still lying about
    const da = new Set(W.T.filter(t => t.hilf).map(t => t.id));
    for (const s of W.S) for (const id of s.nimmt) da.delete(id);
    W.schritt({
      phase: 'Abschluss',
      titel: 'Ränder schließen, aufräumen',
      was:
        `Am Mauerfuß Boden und Soden andrücken, Pflöcke ziehen, Reste wegfahren.` +
        (gel.fuell + gel.mutter > Va + 0.3
          ? ` Die Auffüllung braucht ${de((gel.fuell + gel.mutter) * MASS.AUF)} m³ losen Boden; aus dem Graben kommen ${de(Va * MASS.AUF)} m³ – der Rest vom Teich oder vom Erdbauer.`
          : ''),
      achten: 'Nach dem ersten starken Regen nachsehen: Aus dem Dränrohr kommt Wasser, vor der Mauer steht keines.',
      fehler: 'Das Rohrende zuschütten. Es bleibt frei und bekommt ein Gitter gegen Mäuse.',
      werkzeug: ['Schaufel', 'Rechen', 'Besen', 'Schubkarre'],
      pm: 90,
      nimmt: [...da],
      griffe: [
        G(1, 'schaufeln', [hw * 0.3, hd + 0.2, 0], [0, 1], { dauer: 5 }),
        G(0, 'schauen', [0, hd, h * 0.6], [0, 1], { dauer: 4, zeit: 1 }),
        G(2, 'schauen', [hw * 0.2, hd, h * 0.6], [0, 1], { dauer: 4, zeit: 1 }),
      ],
    });
    const wn = { stein: 'Naturstein', palisaden: 'Holzpalisaden', gabionen: 'Gabionen' }[art];
    return W.plan(
      stuetz
        ? 'Trockenmauer mit Beet dahinter'
        : `Hangterrasse, Stützmauer aus ${wn === 'Naturstein' ? 'Naturstein' : wn}`,
      [
        {
          text: `Stützmauer bis 1 m Höhe ohne Verkehr und ohne Haus darüber – Faustwerte, keine Statik.`,
          art: 'angenommen',
        },
        {
          text: `Hinter der Mauer 20 cm Dränagekies, Böschung 1 : 1,5, Boden mittlerer Festigkeit.`,
          art: 'angenommen',
        },
        {
          text:
            art === 'palisaden'
              ? `Einbindetiefe ${cm(gel.ein)}: ein Drittel der Länge.`
              : 'Fundament 30 cm Schotter; Mauern ohne Mörtel vertragen kleine Bewegungen.',
          art: 'angenommen',
        },
      ]
    );
  }
  // ================================================================ what the catalogue had before ================================================================
  // (their parts carry no wk: they are picked by material and place)
  const ANNAHME_FL = {
    text: 'Unterbau für Fußgänger und Gartenmöbel; für ein Auto braucht es 30 bis 40 cm Schotter.',
    art: 'angenommen',
  };
  // the first two steps of every area: staking out, taking the ground out
  function auskoffern(W, tief, x = {}) {
    const o = W.o,
      hw = o.w / 2,
      hd = o.d / 2,
      A = o.w * o.d,
      V = A * tief,
      [P, S] = schnurgeruest(W, [-hw, hw, -hd, hd]);
    W.schritt({
      phase: 'Vorbereiten',
      titel: 'Fläche abstecken',
      was: `Acht Pflöcke und die Schnur setzen: ${m(o.w)} × ${m(o.d)}, das sind ${de(A)} m². Die Schnur gleich auf die fertige Höhe spannen, mit 2 cm Gefälle je Meter ${x.weg || 'weg vom Haus'}.`,
      achten: `Beide Diagonalen sind gleich lang, hier ${m(Math.hypot(o.w, o.d))}. Dann ist die Fläche im rechten Winkel.`,
      fehler: 'Die Höhe erst beim Belag festlegen. Dann fehlt am Ende das Gefälle, und das Wasser steht.',
      sicher: LEITUNG,
      werkzeug: ['Maßband', 'Fäustel', 'Schnur', 'Wasserwaage'],
      material: ['8 Holzpflöcke', `${Math.ceil(2 * (o.w + o.d) + 5)} m Maurerschnur`],
      pm: 50,
      setzt: [P, S],
      griffe: folge()
        .g(0, 'messen', [-hw, hd, 0.02], [0, 1], { mit: 1, dauer: 5 })
        .dann()
        .g(0, 'haemmern', [-hw - 0.3, hd, 0.18], [0, 1], { teil: P })
        .g(1, 'haemmern', [hw + 0.3, hd, 0.18], [0, 1], { teil: P }).L,
    });
    const lo = grube(W, 'flaeche', [[-hw, hw, -hd, hd]], tief, 'ausgehobene Fläche'),
      H = haufen(W, 'aushub', `Aushub, ${de(V * MASS.AUF)} m³ lose`, V, hw + 2.1, -hd * 0.3),
      So = soden(W, -hw - 1, hd * 0.4, 5);
    W.schritt({
      phase: 'Unterbau',
      titel: `${cm(tief)} tief ausheben`,
      was: `Grasnarbe in Soden abstechen und stapeln, dann ${cm(tief)} tief ausheben: ${erd(V)}. ${x.wohin || 'Der Boden passt gut hinter eine Mauer, in ein Hochbeet oder auf einen Hügel.'}`,
      achten:
        'Die Sohle hat schon dasselbe Gefälle wie später der Belag und ist fest; weiche Stellen ausheben und mit Schotter füllen.',
      fehler: `Nur die Grasnarbe abheben. ${x.zuflach || 'Ohne Unterbau heben sich im ersten Winter einzelne Stellen, der Belag wird wellig.'}`,
      sicher: 'Die Schubkarre nur drei Viertel voll laden. Aus den Knien heben, nicht aus dem Rücken.',
      werkzeug: ['Spaten', 'Schaufel', 'Schubkarre', 'Abziehlatte'],
      pm: 20 + V * 170,
      setzt: [So, lo, H],
      griffe: folge()
        .g(0, 'graben', [-hw * 0.4, 0, 0], [0, 1], { teil: lo[0], dauer: 7 })
        .g(1, 'graben', [hw * 0.35, -hd * 0.3, 0], [0, 1], { teil: lo[0], dauer: 7 })
        .g(3, 'schaufeln', [hw * 0.6, hd * 0.3, 0], [1, 0], { teil: H, dauer: 7 })
        .dann()
        .g(2, 'legen', [-hw - 1, hd * 0.4, 0.3], [-1, 0], { teil: So, dauer: 4 }).L,
    });
    return { P, S, lo, H, So, V, A, hw, hd };
  }
  // ballast under an area, seen only until something lies on it
  function tragschicht(W, F, dick, id = 'tragschicht') {
    const sch = W.hilf(
        id,
        `Schotter ${cm(dick)}`,
        [{ t: 'plane', m: 'fl_kies', a: [-F.hw, F.hw, -F.hd, F.hd], z: 0.014, cell: 0.45 }],
        { lager: 'schuett', kg: 60 }
      ),
      V = F.A * dick;
    W.schritt({
      phase: 'Unterbau',
      titel: 'Schotter einbauen und stampfen',
      was: `${cm(dick)} Schotter 0/32 einbringen, ${dick > 0.12 ? 'in zwei Lagen, ' : ''}zusammen ${de(V)} m³ oder ${lose(V * 1.25)} Schubkarren, und jede Lage feststampfen.`,
      achten: 'Der Absatz hinterlässt keinen Abdruck mehr. Eine Latte liegt überall auf, Abweichung höchstens 1 cm.',
      fehler: 'Auf das Stampfen verzichten, weil es fest aussieht. Loser Schotter sackt noch um ein Fünftel zusammen.',
      sicher: RUETTLER,
      werkzeug: ['Schubkarre', 'Schaufel', 'Rechen', 'Handstampfer oder Rüttelplatte', 'Abziehlatte'],
      material: [`${de(V * 1.25)} m³ Schotter 0/32, lose`],
      pm: 30 + V * 130,
      setzt: [sch],
      nimmt: [F.lo],
      griffe: folge()
        .g(1, 'schaufeln', [-F.hw * 0.4, 0, 0.01], [0, 1], { teil: sch, dauer: 6 })
        .g(3, 'schaufeln', [F.hw * 0.4, -F.hd * 0.2, 0.01], [0, 1], { teil: sch, dauer: 6 })
        .dann()
        .g(0, 'stampfen', [-F.hw * 0.2, F.hd * 0.2, 0.01], [0, 1], { dauer: 7 })
        .g(2, 'abziehen', [F.hw * 0.3, F.hd * 0.3, 0.01], [0, 1], { dauer: 6 }).L,
    });
    return sch;
  }
  // ---------------------------------------------------------------- gravel ----------------------------------------------------------------
  function kiesflaeche(B) {
    const W = werk(B),
      o = B.o,
      F = auskoffern(W, 0.15, {
        weg: 'zu einer Seite',
        zuflach: 'Dann drückt sich der Kies in den Mutterboden, und nach einem Jahr wächst das Gras hindurch.',
      }),
      { hw, hd, A } = F,
      sch = tragschicht(W, F, 0.1),
      band = W.wo(p => p.m === 'stahl'),
      seiten = [
        ['vorn', p => mitte([p]).c[1] > hd - 0.05, [0, 1]],
        ['rechts', p => mitte([p]).c[0] > hw - 0.05, [1, 0]],
        ['hinten', p => mitte([p]).c[1] < -hd + 0.05, [0, -1]],
        ['links', p => mitte([p]).c[0] < -hw + 0.05, [-1, 0]],
      ].map(([na, f, nn]) => {
        const L = band.filter(p => W.frei.has(p) && f(p)),
          c = L.length ? mitte(L).c : [0, 0, 0];
        return {
          id: W.teil('band-' + na, `Stahlband ${na}`, L, {
            lager: 'blech',
            kg: Math.max(1, Math.round(L.length * 3.3)),
          }),
          nn,
          c,
        };
      }),
      Fo = folge();
    seiten.forEach((e, i) => Fo.bring(e.id, i % 2, [e.c[0], e.c[1], 0.07], e.nn, i % 2 ? 2 : 3));
    Fo.g(0, 'haemmern', [seiten[0].c[0] + 0.4, hd, 0.07], [0, 1], { dauer: 5 });
    W.schritt({
      phase: 'Rand',
      titel: 'Rand aus Stahlband setzen',
      was: `Rundum ${m(2 * (o.w + o.d))} Stahlband aufstellen, 7 cm schauen heraus. Alle 50 cm einen Erdnagel dahinter einschlagen und die Stöße überlappen lassen.`,
      achten: 'Die Oberkante läuft genau an der Schnur und liegt 2 cm über dem späteren Kies.',
      fehler: 'Den Rand weglassen. Der Kies wandert in den Rasen und ruiniert später das Messer vom Mäher.',
      sicher: 'Handschuhe tragen, die Schnittkanten sind scharf.',
      werkzeug: ['Fäustel mit Holzklotz', 'Wasserwaage', 'Blechschere'],
      material: [`${m(2 * (o.w + o.d))} Stahlband 15 cm`, `${Math.ceil((o.w + o.d) * 4)} Erdnägel`],
      pm: 30 + (o.w + o.d) * 14,
      setzt: seiten.map(e => e.id),
      nimmt: [F.S],
      griffe: Fo.L,
    });
    const vl = W.hilf(
      'vlies',
      'Trennvlies',
      [
        {
          t: 'plane',
          m: 'gel_vlies',
          a: [-hw + 0.01, hw - 0.01, -hd + 0.01, hd - 0.01],
          z: 0.024,
          cell: 0.45,
        },
      ],
      { lager: 'klein', kg: 4 }
    );
    W.schritt({
      phase: 'Belag',
      titel: 'Trennvlies auslegen',
      was: `${Math.ceil(A * 1.1)} m² wasserdurchlässiges Vlies glatt auslegen, die Bahnen 10 cm überlappen und am Band hochziehen. Es hält Kies und Schotter auseinander.`,
      achten: 'Keine Falten: Sie arbeiten sich später durch den Kies nach oben.',
      fehler: 'Teichfolie oder Mülltüten nehmen. Das Wasser kann nicht mehr versickern, es bilden sich Pfützen.',
      werkzeug: ['Schere oder Cuttermesser', 'Maßband'],
      material: [`${Math.ceil(A * 1.1)} m² Trennvlies 150 g`],
      pm: 20 + A * 1.5,
      setzt: [vl],
      nimmt: [sch],
      griffe: folge()
        .g(2, 'legen', [-hw * 0.4, 0, 0.02], [0, 1], { teil: vl, dauer: 6 })
        .g(1, 'halten', [hw * 0.4, 0, 0.02], [0, 1], { teil: vl, dauer: 6 })
        .dann()
        .g(2, 'schneiden', [hw - 0.1, hd - 0.1, 0.03], [0, 1], { dauer: 4 }).L,
    });
    const bett = W.wo(p => p.m === 'fl_kies')[0],
      n = Math.max(2, Math.min(5, Math.round(o.w / 1.2))),
      kiesel = W.wo(p => /^kiesel/.test(p.m)),
      ST = Array.from({ length: n }, (_, i) => {
        const x0 = -hw + (o.w * i) / n,
          x1 = -hw + (o.w * (i + 1)) / n;
        return {
          pl: Object.assign({}, bett, { a: [x0, x1, bett.a[2], bett.a[3]] }),
          k: kiesel.filter(p => p.c[0] >= x0 - (i ? 0 : 1) && p.c[0] < x1 + (i === n - 1 ? 1 : 0)),
          x: (x0 + x1) / 2,
        };
      });
    W.teileAuf(
      bett,
      ST.map(e => e.pl)
    );
    const T = ST.map((e, i) =>
        W.teil('kies' + (i + 1), `Kies, Abschnitt ${i + 1} von ${n}`, [e.pl, ...e.k], { lager: 'schuett', kg: 60 })
      ),
      Fk = folge();
    ST.forEach((e, i) =>
      Fk.g(i % 2 ? 3 : 1, 'schaufeln', [e.x, hd * 0.2, 0.05], [0, 1], { teil: T[i], dauer: 5 }).dann()
    );
    Fk.g(0, 'abziehen', [0, -hd * 0.2, 0.05], [0, -1], { dauer: 6 }).g(
      2,
      'abziehen',
      [hw * 0.5, hd * 0.3, 0.05],
      [0, 1],
      { dauer: 6 }
    );
    W.schritt({
      phase: 'Belag',
      titel: 'Kies verteilen',
      was: `5 cm Kies 8/16 einbringen, ${de(A * 0.05, 2)} m³ oder etwa ${lose(A * 0.05)} Schubkarren. Von einer Seite aus arbeiten und mit dem Rechen gleichmäßig verteilen.`,
      achten: 'Beim Gehen sinkt man höchstens einen Fingerbreit ein, die Schubkarre rollt noch.',
      fehler:
        'Zu dick aufschütten oder runden Kies nehmen: Man läuft wie am Strand. Gebrochener Splitt verkeilt sich besser.',
      werkzeug: ['Schubkarre', 'Schaufel', 'Rechen'],
      material: [`${de(A * 0.05, 2)} m³ Kies 8/16`],
      pm: 20 + A * 5,
      setzt: T,
      nimmt: [vl],
      griffe: Fk.L,
    });
    W.schritt({
      phase: 'Abschluss',
      titel: 'Rand schließen, aufräumen',
      was: 'Außen am Band Boden andrücken und die Soden wieder anlegen, bündig mit der Oberkante. Pflöcke ziehen, den Aushub wegfahren.',
      achten: 'Der Mäher fährt mit einem Rad auf dem Band entlang, ohne hängen zu bleiben.',
      fehler: 'Den Aushub liegen lassen, bis er bewachsen ist. Dann trennt niemand mehr Gras und Erde.',
      werkzeug: ['Schaufel', 'Gießkanne', 'Schubkarre'],
      pm: 60 + F.V * 60,
      nimmt: [F.P, F.H, F.So],
      griffe: folge()
        .g(1, 'legen', [-hw * 0.4, hd + 0.15, 0], [0, 1], { dauer: 5 })
        .g(3, 'schaufeln', [hw + 1.2, -hd * 0.3, 0.2], [0, 1], { dauer: 6 })
        .dann()
        .g(0, 'schauen', [0, 0, 0.05], [0, 1], { dauer: 4 }).L,
    });
    return W.plan('Kiesfläche', [
      ANNAHME_FL,
      { text: '10 cm Schotter und 5 cm Kies auf versickerndem Boden.', art: 'angenommen' },
    ]);
  }
  // ---------------------------------------------------------------- slabs in chippings ----------------------------------------------------------------
  function plattenflaeche(B) {
    const W = werk(B),
      o = B.o,
      F = auskoffern(W, 0.24),
      { hw, hd, A } = F,
      sch = tragschicht(W, F, 0.15),
      bett = W.teil(
        'bett',
        'Splittbett',
        W.wo(p => p.m === 'fl_kies'),
        { lager: 'schuett', kg: 60 }
      ),
      schienen = W.hilf(
        'schienen',
        'zwei Abziehrohre',
        [-0.55, 0.55].map(k => ({
          t: 'pipe',
          m: 'zink',
          ax: 'y',
          c: [hw * k, 0, 0.032],
          len: o.d * 0.96,
          r: 0.012,
          seg: 8,
          cap: true,
        })),
        { lager: 'blech', kg: 3, mass: [2.4, 2.4, Math.round(o.d * 96)] }
      );
    W.schritt({
      phase: 'Belag',
      titel: 'Splittbett abziehen',
      was: `Zwei Rohre als Lehre auf den Schotter legen, im Gefälle ausrichten und dazwischen 5 cm Splitt 2/5 einfüllen: ${de(A * 0.05, 2)} m³. Mit einer geraden Latte über die Rohre abziehen.`,
      achten: 'Die Fläche ist glatt wie ein Tisch. Danach nicht mehr betreten.',
      fehler: 'Das Bett feststampfen. Die Platten werden eingeklopft, dafür muss der Splitt locker sein.',
      werkzeug: ['Abziehlatte', '2 Rohre', 'Schaufel', 'Wasserwaage'],
      material: [`${de(A * 0.05, 2)} m³ Splitt 2/5`],
      pm: 30 + A * 9,
      setzt: [bett, schienen],
      nimmt: [sch],
      griffe: folge()
        .g(1, 'schaufeln', [-hw * 0.3, hd * 0.4, 0.03], [0, 1], { teil: bett, dauer: 5 })
        .dann()
        .g(0, 'abziehen', [0, 0, 0.03], [0, 1], { teil: bett, dauer: 7 })
        .g(2, 'wasserwaage', [hw * 0.55, hd * 0.5, 0.04], [0, 1], { dauer: 4 }).L,
    });
    // the slabs, row by row, beginning at the back (at the house)
    const S = W.wo(p => p.m === 'platte'),
      R = new Map();
    for (const p of S) {
      const y = Math.round(p.a[2] * 1000);
      if (!R.has(y)) R.set(y, []);
      R.get(y).push(p);
    }
    const reihen = [...R.entries()].sort((a, b) => a[0] - b[0]).map(e => e[1].sort((p, q) => p.a[0] - q.a[0])),
      kg = p => Math.round((p.a[1] - p.a[0]) * (p.a[3] - p.a[2]) * 0.035 * 2500),
      viele = Math.max(1, Math.ceil(S.length / 60)),
      platte = (L, r, i) =>
        W.teil(
          `platte${r + 1}-${i + 1}`,
          L.length > 1 ? `${L.length} Platten, Reihe ${r + 1}` : `Platte ${i + 1}, Reihe ${r + 1}`,
          L,
          {
            lager: 'platten',
            kg: Math.max(1, ...L.map(kg)),
            stueck: L.length,
            mass: [Math.round((L[0].a[3] - L[0].a[2]) * 100), 4, Math.round((L[0].a[1] - L[0].a[0]) * 100)],
          }
        ),
      TR = reihen.map((L, r) => {
        const out = [],
          n = r ? viele : 1;
        for (let i = 0; i < L.length; i += n) out.push(platte(L.slice(i, i + n), r, out.length));
        return out;
      }),
      yr = r => (reihen[r][0].a[2] + reihen[r][0].a[3]) / 2,
      xm = i => mitte([reihen[0][Math.min(i, reihen[0].length - 1)]]).c[0],
      F1 = folge();
    TR[0].slice(0, 3).forEach((id, i) => F1.bring(id, i % 2, mitte([reihen[0][i]]).c, [0, 1], null, 'legen'));
    F1.g(0, 'klopfen', [xm(0), yr(0), 0.055], [0, 1], { dauer: 5 }).g(2, 'wasserwaage', [xm(1), yr(0), 0.055], [0, 1], {
      dauer: 5,
    });
    const kgM = Math.max(...S.map(kg));
    W.schritt({
      phase: 'Belag',
      titel: 'Erste Reihe legen',
      was: `Hinten an der geraden Kante beginnen: ${reihen[0].length} Platten entlang der Schnur legen, mit 1,5 cm Fuge. Jede mit dem Gummihammer einklopfen, bis sie an der Schnur anliegt. Eine ganze Platte wiegt ${kgM} kg.`,
      achten:
        'Längs liegt die Reihe in der Waage, quer fällt sie 2 cm je Meter; mit dem Fuß auf jede Ecke treten, nichts kippelt.',
      fehler: 'Die erste Reihe nach Augenmaß legen. Jeder Fehler wächst mit jeder Reihe.',
      sicher: 'Knieschoner tragen und die Platten hochkant am Körper heben.',
      werkzeug: ['Gummihammer', 'Wasserwaage', 'Schnur', 'Fugenkreuze oder Keile'],
      material: [`${reihen[0].length} Natursteinplatten 60 × ${Math.round((o.d / reihen.length) * 100)} × 3,5 cm`],
      pm: 30 + reihen[0].length * 16,
      setzt: TR[0],
      nimmt: [schienen],
      griffe: F1.L,
    });
    const rest = TR.slice(1).flat();
    if (rest.length) {
      const F2 = folge();
      [1, 2]
        .filter(r => TR[r])
        .forEach(r => F2.bring(TR[r][0], r % 2, [mitte([reihen[r][0]]).c[0], yr(r), 0.055], [0, 1], null, 'legen'));
      F2.g(0, 'klopfen', [0, yr(Math.min(2, reihen.length - 1)), 0.055], [0, 1], { dauer: 5 }).g(
        3,
        'schneiden',
        [hw + 0.6, yr(1), 0.3],
        [1, 0],
        { dauer: 6 }
      );
      W.schritt({
        phase: 'Belag',
        titel: `Reihe 2${reihen.length > 2 ? ' bis ' + reihen.length : ''} legen`,
        was: `Jede zweite Reihe um eine halbe Platte versetzt legen, zusammen ${S.length - reihen[0].length} Platten. Vom Verlegten aus arbeiten, nie im Splitt knien. Randstücke anzeichnen und mit der Trennscheibe schneiden.`,
        achten: 'Alle drei Reihen eine Latte quer darüber: Keine Platte steht vor, das Gefälle stimmt noch.',
        fehler: 'Eine zu tiefe Platte höher klopfen wollen. Herausnehmen, Splitt nachfüllen, neu einklopfen.',
        sicher: 'Beim Trennen Brille, Gehörschutz und Staubmaske tragen. Nass schneiden, der Staub ist giftig.',
        werkzeug: ['Gummihammer', 'Richtlatte', 'Winkelschleifer mit Diamantscheibe', 'Schnur'],
        material: [
          `${S.length - reihen[0].length} Natursteinplatten 60 × ${Math.round((o.d / reihen.length) * 100)} × 3,5 cm`,
        ],
        pm: 30 + (S.length - reihen[0].length) * 12,
        setzt: rest,
        griffe: F2.L,
      });
    }
    W.schritt({
      phase: 'Abschluss',
      titel: 'Fugen füllen, Ränder schließen',
      was: `Fugensplitt oder Sand quer über die Fugen kehren, wässern, nach ein paar Tagen nachfüllen. Außen einen schrägen Keil aus Magerbeton oder festem Schotter anlegen, darüber Boden und Soden.`,
      achten: 'Beim Abspritzen läuft das Wasser vom Haus weg und versickert in den Fugen.',
      fehler: 'Fugen mit Mörtel schließen. Er reißt im ersten Winter, und das Wasser bleibt darunter stehen.',
      werkzeug: ['Besen', 'Gießkanne', 'Schaufel', 'Schubkarre'],
      material: [`${Math.max(1, Math.ceil((A * 4) / 25))} Sack Fugensplitt`],
      pm: 60 + A * 8 + F.V * 40,
      nimmt: [F.P, F.S, F.H, F.So],
      griffe: folge()
        .g(2, 'abziehen', [-hw * 0.3, 0, 0.06], [0, 1], { dauer: 6 })
        .g(3, 'schaufeln', [hw + 1.2, -hd * 0.3, 0.2], [0, 1], { dauer: 6 })
        .dann()
        .g(1, 'giessen', [hw * 0.3, hd * 0.3, 0.06], [0, 1], { dauer: 5 })
        .g(0, 'schauen', [0, 0, 0.06], [0, 1], { dauer: 4 }).L,
    });
    return W.plan('Plattenterrasse', [
      ANNAHME_FL,
      { text: '15 cm Schotter, 5 cm Splitt, 3,5 cm Platten: zusammen 24 cm.', art: 'angenommen' },
    ]);
  }
  // ---------------------------------------------------------------- a timber deck ----------------------------------------------------------------
  // (gb_bau.js: from 28 cm point foundations, bearers, joists, boards; lower decks lie on concrete slabs under every joist)
  function holzdeck(B) {
    const W = werk(B),
      o = B.o,
      h = o.h,
      hw = o.w / 2,
      hd = o.d / 2,
      A = o.w * o.d,
      hoch = W.wo(p => p.wk === 'tragbalken').length > 0,
      Fu = W.wo(p => p.m === 'beton').sort((a, b) => b.a[2] - a.a[2] || a.a[0] - b.a[0]),
      fm = i => {
        const p = Fu[Math.min(i, Fu.length - 1)];
        return [(p.a[0] + p.a[1]) / 2, (p.a[2] + p.a[3]) / 2];
      },
      weg = []; // helpers that go at the very end
    let F = null,
      S,
      Vf = 0;
    if (hoch) {
      const [P, S0] = schnurgeruest(W, [-hw, hw, -hd, hd]);
      S = S0;
      W.schritt({
        phase: 'Vorbereiten',
        titel: 'Deck abstecken',
        was: `Pflöcke und Schnur setzen: ${m(o.w)} × ${m(o.d)}. Die Schnur auf ${cm(h)} über dem Boden spannen, das ist die Oberkante der Dielen. 1 cm Gefälle je Meter vom Haus weg genügt.`,
        achten: `Beide Diagonalen sind gleich lang, hier ${m(Math.hypot(o.w, o.d))}.`,
        fehler: 'Bis an die Hauswand bauen. 2 cm Luft lassen, sonst bleibt die Wand feucht.',
        sicher: LEITUNG,
        werkzeug: ['Maßband', 'Fäustel', 'Schnur', 'Wasserwaage'],
        material: ['8 Holzpflöcke', `${Math.ceil(2 * (o.w + o.d) + 5)} m Maurerschnur`],
        pm: 50,
        setzt: [P, S],
        griffe: folge()
          .g(0, 'messen', [-hw, hd, 0.02], [0, 1], { mit: 1, dauer: 5 })
          .dann()
          .g(0, 'haemmern', [-hw - 0.3, hd, 0.18], [0, 1], { teil: P })
          .g(1, 'haemmern', [hw + 0.3, hd, 0.18], [0, 1], { teil: P }).L,
      });
      Vf = Fu.length * 0.3 * 0.3 * 0.8;
      const lo = grube(
          W,
          'fundament',
          Fu.map((p, i) => {
            const [x, y] = fm(i);
            return [x - 0.15, x + 0.15, y - 0.15, y + 0.15];
          }),
          0.8,
          'Loch für ein Punktfundament'
        ),
        H = haufen(W, 'aushub', `Aushub, ${de(Vf * MASS.AUF)} m³ lose`, Vf, hw + 1.6, -hd * 0.3);
      weg.push(P, H);
      W.schritt({
        phase: 'Fundament',
        titel: `${Fu.length} Löcher graben`,
        was: `Alle 1,40 m ein Loch, 30 × 30 cm und 80 cm tief bis in den gewachsenen Boden, zusammen ${erd(Vf)}. So tief friert der Boden hier selten, und das Deck bleibt liegen.`,
        achten: 'Die Löcher liegen in geraden Reihen unter der Schnur, die Sohle ist fest.',
        fehler:
          'Nur 30 cm tief graben. Der Frost hebt jedes Fundament verschieden hoch, im Frühjahr ist das Deck schief.',
        sicher: 'Offene Löcher abdecken, wenn ihr geht.',
        werkzeug: ['Spaten', 'Handbagger oder Erdbohrer', 'Zollstock', 'Schubkarre'],
        pm: Fu.length * 45,
        setzt: [lo, H],
        griffe: folge()
          .g(0, 'graben', [...fm(0), 0], [0, 1], { teil: lo[0], dauer: 8 })
          .g(1, 'graben', [...fm(1), 0], [0, 1], { teil: lo[Math.min(1, lo.length - 1)], dauer: 8 })
          .g(3, 'schaufeln', [...fm(2), 0], [0, 1], { teil: H, dauer: 8 }).L,
      });
      const TF = Fu.map((p, i) =>
          W.teil('fundament' + (i + 1), `Punktfundament ${i + 1}`, p, { lager: 'schuett', kg: 60 })
        ),
        sack = Math.ceil((Vf * 320) / 25);
      W.schritt({
        phase: 'Fundament',
        titel: 'Betonieren',
        was: `10 cm Schotter in jedes Loch, dann ${de(Vf, 2)} m³ Beton: ein Teil Zement, vier Teile Kies, wenig Wasser. Die Köpfe mit einem Schalrohr ${cm(Math.max(0.01, Fu[0].a[5]))} über den Boden ziehen und alle auf eine Höhe bringen.`,
        achten: 'Eine Latte von Kopf zu Kopf liegt überall auf. Zwei Tage warten, bevor Last darauf kommt.',
        fehler: 'Zu nasser Beton. Er läuft schön, wird aber nie richtig fest.',
        sicher: 'Frischer Beton ätzt: Handschuhe und Brille tragen, Spritzer sofort abwaschen.',
        werkzeug: ['Mischkübel', 'Schaufel', 'Eimer', 'Wasserwaage', 'Richtlatte'],
        material: [`${sack} Sack Zement zu 25 kg`, `${de(Vf * 1.85, 1)} t Kies 0/16`, `${Fu.length} Schalrohre`],
        pm: 60 + Fu.length * 22,
        warten: 48,
        setzt: TF,
        nimmt: [lo],
        griffe: folge()
          .g(3, 'mischen', [hw + 1.2, hd + 0.8, 0.3], [0, 1], { dauer: 8 })
          .g(1, 'giessen', [...fm(0), 0.1], [0, 1], { teil: TF[0], dauer: 7 })
          .dann()
          .g(0, 'wasserwaage', [...fm(1), Fu[0].a[5]], [0, 1], { dauer: 5 }).L,
      });
    } else {
      F = auskoffern(W, 0.15, {
        zuflach: 'Dann friert der weiche Boden auf und hebt einzelne Platten, das Deck wird krumm.',
      });
      S = F.S;
      weg.push(F.P, F.H, F.So);
      const sch = tragschicht(W, F, 0.12),
        TF = Fu.map((p, i) =>
          W.teil('fundament' + (i + 1), `Betonplatte ${i + 1}`, p, { lager: 'platten', kg: 9, mass: [24, 5, 24] })
        ),
        Fp = folge();
      weg.push(sch);
      TF.slice(0, 2).forEach((id, i) => Fp.bring(id, i, [...fm(i), Fu[i].a[5]], [0, 1], null, 'legen'));
      Fp.g(0, 'klopfen', [...fm(2), Fu[0].a[5]], [0, 1], { dauer: 5 }).g(
        2,
        'wasserwaage',
        [...fm(1), Fu[0].a[5]],
        [0, 1],
        {
          dauer: 5,
        }
      );
      W.schritt({
        phase: 'Fundament',
        titel: `${Fu.length} Betonplatten auslegen`,
        was: `Unter jeden späteren Balken alle 1,40 m eine Betonplatte in etwas Splitt legen und mit dem Gummihammer auf eine Höhe klopfen. Für Balken auf tiefen Fundamenten ist das Deck mit ${cm(h)} zu flach.`,
        achten: 'Eine lange Latte liegt in beiden Richtungen auf allen Platten auf.',
        fehler: 'Die Balken direkt auf den Schotter legen. Sie liegen im Nassen und faulen in wenigen Jahren.',
        sicher: 'Platten nahe am Körper tragen, nicht über die Zehen halten.',
        werkzeug: ['Gummihammer', 'Wasserwaage', 'Richtlatte', 'Schnur'],
        material: [`${Fu.length} Betonplatten`, `${Math.max(1, Math.ceil(Fu.length / 8))} Sack Splitt 2/5`],
        pm: 20 + Fu.length * 9,
        setzt: TF,
        griffe: Fp.L,
      });
    }
    const lang = L => Math.max(L[0].a[1] - L[0].a[0], L[0].a[3] - L[0].a[2]),
      balken = (p, i, na, id) =>
        W.teil(id + (i + 1), `${na} ${i + 1}`, p, {
          lager: 'holz',
          kg: Math.round(lang([p]) * 0.06 * 0.12 * 500),
          mass: [6, 12, Math.round(lang([p]) * 100)],
        });
    if (hoch) {
      const L = W.wo(p => p.wk === 'tragbalken').sort((a, b) => b.a[2] - a.a[2]),
        T = L.map((p, i) => balken(p, i, 'Tragbalken', 'tragbalken')),
        Fb = folge();
      T.slice(0, 2).forEach((id, i) => Fb.bring(id, 0, [0, mitte([L[i]]).c[1], L[i].a[5]], [0, 1], 1));
      Fb.g(2, 'wasserwaage', [0.4, mitte([L[0]]).c[1], L[0].a[5]], [0, 1], { dauer: 5 }).g(
        0,
        'schrauben',
        [...fm(0), L[0].a[4] + 0.03],
        [0, 1],
        { dauer: 5 }
      );
      W.schritt({
        phase: 'Unterbau',
        titel: `${L.length} Tragbalken auflegen`,
        was: `${L.length} Balken 6 × 12 cm, ${m(lang(L))} lang, hochkant auf die Fundamentreihen legen und mit Winkeln anschrauben. Unter jedes Auflager kommt ein Stück Sperrbahn.`,
        achten: 'Die Richtlatte liegt quer auf allen Tragbalken auf; mit Kunststoffplättchen ausgleichen.',
        fehler: 'Holz direkt auf den Beton legen. Es saugt Wasser und fault von unten.',
        sicher: 'Lange Balken zu zweit tragen und beim Ablegen auf die Finger achten.',
        werkzeug: ['Akkuschrauber', 'Wasserwaage', 'Richtlatte', 'Handsäge'],
        material: [
          `${L.length} Balken 6 × 12 cm, ${m(lang(L))}`,
          `${Fu.length} Balkenwinkel mit Schrauben`,
          'Sperrbahn für die Auflager',
        ],
        pm: 30 + L.length * 25,
        setzt: T,
        griffe: Fb.L,
      });
    }
    const vl = W.hilf(
        'vlies',
        'Unkrautvlies',
        [
          {
            t: 'box',
            m: 'gel_vlies',
            a: [-hw + 0.03, hw - 0.03, -hd + 0.03, hd - 0.03, 0.016, 0.02],
            g: 'x',
          },
        ],
        { lager: 'klein', kg: 4 }
      ),
      J = W.wo(p => p.m === 'holz').sort((a, b) => a.a[0] - b.a[0]),
      TJ = J.map((p, i) => balken(p, i, 'Balken', 'balken')),
      FB = folge();
    weg.push(vl);
    TJ.slice(0, 2).forEach((id, i) => FB.bring(id, 0, [mitte([J[i]]).c[0], hd, h - 0.05], [0, 1], 1));
    FB.g(2, 'wasserwaage', [0, 0, h - 0.028], [0, 1], { dauer: 5 }).g(
      0,
      'schrauben',
      [mitte([J[0]]).c[0], hd - 0.15, h - 0.1],
      [0, 1],
      { dauer: 5 }
    );
    W.schritt({
      phase: 'Unterbau',
      titel: hoch ? 'Balken quer darüber legen' : 'Balken auflegen',
      was: `Zuerst Unkrautvlies auslegen. Dann ${J.length} Balken 6 × 12 cm hochkant ${hoch ? 'quer über die Tragbalken' : 'auf die Betonplatten'} legen, ${m(lang(J))} lang, höchstens 50 cm auseinander, und ${hoch ? 'an jeder Kreuzung mit einem Winkel verschrauben' : 'ein Stück Gummi unter jedes Auflager schieben'}.`,
      achten: 'Die Richtlatte liegt quer auf allen Balken auf, kein Balken steht vor.',
      fehler:
        'Die Balken weiter auseinander legen, um Holz zu sparen. Die Dielen federn, und die Schrauben lockern sich.',
      sicher: 'Lange Balken zu zweit tragen und beim Ablegen auf die Finger achten.',
      werkzeug: ['Akkuschrauber', 'Wasserwaage', 'Richtlatte', 'Handsäge'],
      material: [
        `${J.length} Balken 6 × 12 cm, ${m(lang(J))}`,
        `${Math.ceil(A * 1.1)} m² Vlies`,
        hoch ? 'Winkel und Schrauben für jede Kreuzung' : `${Fu.length} Gummipads`,
      ],
      pm: 40 + J.length * 18,
      setzt: [vl, ...TJ],
      griffe: FB.L,
    });
    // boards out of the one deck of the model
    const deck = W.wo(p => p.m === 'boden' && p.a[1] - p.a[0] > o.w - 0.01 && p.a[3] - p.a[2] > o.d - 0.01)[0],
      nB = Math.max(4, Math.round(o.d / 0.15)),
      st = o.d / nB,
      BR = Array.from({ length: nB }, (_, i) =>
        Object.assign({}, deck, {
          a: [-hw, hw, hd - (i + 1) * st + 0.003, hd - i * st - 0.003, deck.a[4], deck.a[5]],
        })
      ),
      je = Math.max(1, Math.ceil(nB / 26)),
      TB = [],
      zwei = o.w > 3;
    W.teileAuf(deck, BR);
    for (let i = 0; i < nB; i += i ? je : 1) {
      const L = BR.slice(i, i + (i ? je : 1));
      TB.push(
        W.teil('diele' + (TB.length + 1), L.length > 1 ? `${L.length} Dielen` : `Diele ${i + 1}`, L, {
          lager: 'bretter',
          kg: Math.round(o.w * 0.145 * 0.028 * 600),
          stueck: L.length,
          mass: [14.5, 2.8, Math.round(o.w * 100)],
        })
      );
    }
    const y1 = hd - st / 2;
    W.schritt({
      phase: 'Belag',
      titel: 'Erste Diele ausrichten',
      was: `Die vorderste Diele bestimmt alle anderen: ${m(o.w)} lang, genau nach der Schnur ausrichten, vorbohren und auf jedem Balken mit zwei Edelstahlschrauben befestigen.`,
      achten: 'Einmal von der Seite an der Kante entlangschauen: Sie ist schnurgerade.',
      fehler: 'Verzinkte Schrauben nehmen. Die Gerbsäure der Lärche färbt sie schwarz und frisst sie an.',
      werkzeug: ['Akkuschrauber', 'Bohrer 4 mm', 'Schnur', 'Winkel'],
      material: ['1 Diele 14,5 × 2,8 cm', `${J.length * 2} Terrassenschrauben 5 × 80, Edelstahl`],
      pm: 30,
      setzt: [TB[0]],
      griffe: folge()
        .bring(TB[0], 0, [0, y1, h], [0, 1], 1, 'legen')
        .g(0, 'bohren', [-hw + 0.1, y1, h], [0, 1], { dauer: 4 })
        .dann()
        .g(1, 'schrauben', [-hw + 0.1, y1, h], [0, 1], { teil: TB[0], dauer: 5 })
        .g(3, 'schrauben', [hw - 0.1, y1, h], [0, 1], { teil: TB[0], dauer: 5 }).L,
    });
    const F2 = folge();
    TB.slice(1, 3).forEach((id, i) =>
      F2.bring(id, i, [0, hd - (i + 1.5) * st * je, h], [0, 1], zwei ? i + 2 : null, 'legen')
    );
    F2.g(0, 'schrauben', [-hw * 0.5, 0, h], [0, 1], { dauer: 6 })
      .g(1, 'schrauben', [hw * 0.5, 0, h], [0, 1], { dauer: 6 })
      .g(2, 'messen', [0, -hd * 0.3, h], [0, 1], { dauer: 4 });
    W.schritt({
      phase: 'Belag',
      titel: `Die übrigen ${nB - 1} Dielen verschrauben`,
      was: `Diele an Diele legen, mit 6 mm Fuge – ein Abstandhalter macht alle gleich. ${nB - 1} Dielen, je Balken zwei Schrauben, bündig versenkt, nicht tiefer.`,
      achten: 'Nach jeder fünften Diele links und rechts nachmessen: gleich weit bis zur Hinterkante.',
      fehler: 'Ohne Fuge verlegen. Im nassen Herbst quillt das Holz und wölbt sich hoch.',
      sicher: 'Schutzbrille beim Bohren und Sägen.',
      werkzeug: ['Akkuschrauber', 'Bohrer 4 mm', 'Abstandhalter 6 mm', 'Handkreissäge'],
      material: [`${nB - 1} Dielen 14,5 × 2,8 cm`, `${(nB - 1) * J.length * 2} Terrassenschrauben`],
      pm: 20 + (nB - 1) * J.length * 2.2,
      setzt: TB.slice(1),
      griffe: F2.L,
    });
    const Stf = W.wo(p => p.m === 'boden' && p.a[2] >= hd - 0.001 && p.a[3] > hd + 0.1),
      Bl = W.wo(p => p.m === 'boden' && !Stf.includes(p)),
      TBl = Bl.map((p, i) =>
        W.teil('blende' + (i + 1), 'Blendbrett', p, {
          lager: 'bretter',
          kg: Math.round(lang([p]) * 0.14 * 0.022 * 600),
          mass: [14, 2.2, Math.round(lang([p]) * 100)],
        })
      ),
      TS = Stf.length ? W.teil('stufe', 'Trittstufe', Stf, { lager: 'holz', kg: 16 }) : null,
      F3 = folge();
    TBl.slice(0, 2).forEach((id, i) => {
      const c = mitte([Bl[i]]).c,
        seit = Math.abs(c[0]) > 0.1;
      F3.bring(id, 0, [c[0], c[1], h - 0.1], seit ? [Math.sign(c[0]), 0] : [0, Math.sign(c[1])], 1);
    });
    F3.g(0, 'schrauben', [hw * 0.4, hd, h - 0.1], [0, 1], { dauer: 5 });
    if (TS) F3.dann().bring(TS, 2, [0, hd + 0.15, h / 2], [0, 1]);
    W.schritt({
      phase: 'Abschluss',
      titel: TS ? 'Blende und Trittstufe anbringen' : 'Blende anbringen',
      was:
        `Rundum ein Blendbrett vor die Balkenköpfe schrauben, unten 2 cm Luft lassen. ` +
        (TS
          ? `Vor das Deck kommt eine Trittstufe von 1 m Breite, ${cm(h / 2)} hoch: So sind beide Schritte gleich.`
          : 'Das Deck liegt so flach, dass es keine Stufe braucht.'),
      achten: 'Unter dem Deck zieht noch Luft durch: Eine Hand passt unter die Blende.',
      fehler: 'Rundum dicht machen. Ohne Luft darunter bleibt das Holz nass und lebt nur halb so lange.',
      werkzeug: ['Akkuschrauber', 'Handsäge', 'Schleifpapier'],
      material: [`${m(2 * (o.w + o.d))} Blendbrett 14 × 2,2 cm`, ...(TS ? ['Holz für die Trittstufe'] : [])],
      pm: 90,
      setzt: [...TBl, TS],
      nimmt: [S],
      griffe: F3.L,
    });
    W.schritt({
      phase: 'Abschluss',
      titel: 'Kanten brechen, aufräumen',
      was: 'Alle Kanten leicht rund schleifen, Schnittflächen mit Wachs oder Öl schützen, Bohrmehl wegfegen. Der Aushub geht ins Hochbeet oder auf einen Hügel.',
      achten: 'Mit der flachen Hand über das Holz streichen: kein Splitter, keine vorstehende Schraube.',
      fehler: 'Mit Lack streichen. Er blättert ab. Lärche darf grau werden, oder man ölt sie jedes Jahr.',
      werkzeug: ['Schleifklotz', 'Pinsel', 'Besen', 'Schubkarre'],
      material: ['Hartwachs oder Terrassenöl'],
      pm: 60 + (Vf || F.V) * 40,
      nimmt: weg,
      griffe: folge()
        .g(2, 'streichen', [-hw * 0.5, hd - 0.05, h], [0, 1], { dauer: 6 })
        .g(3, 'schaufeln', [hw + 1.0, -hd * 0.3, 0.2], [0, 1], { dauer: 6 })
        .dann()
        .g(0, 'schauen', [0, 0, h], [0, 1], { dauer: 4 }).L,
    });
    return W.plan('Holzterrasse', [
      {
        text: 'Nutzlast 2 kN je m² (200 kg) auf Balken 6 × 12 cm mit 1,40 m Stützweite; für einen Badezuber reicht das nicht.',
        art: 'angenommen',
      },
      hoch
        ? { text: 'Frosttiefe 80 cm.', art: 'angenommen' }
        : { text: 'Flaches Deck auf Schotter: Es darf sich im Winter ein wenig bewegen.', art: 'angenommen' },
    ]);
  }
  // ---------------------------------------------------------------- a raised bed ----------------------------------------------------------------
  function hochbeet(B) {
    const W = werk(B),
      o = B.o,
      h = o.h,
      hw = o.w / 2,
      hd = o.d / 2,
      nR = Math.max(3, Math.round(h / 0.14)),
      rh = h / nR,
      V = (o.w + 0.1) * (o.d + 0.1) * 0.08,
      zwei = o.w > 2.9;
    const lo = grube(W, 'beet', [[-hw - 0.05, hw + 0.05, -hd - 0.05, hd + 0.05]], 0.08, 'abgehobene Grasnarbe'),
      So = soden(W, hw + 0.9, 0, 4);
    W.schritt({
      phase: 'Vorbereiten',
      titel: 'Platz wählen, Grasnarbe abheben',
      was: `Ein Platz mit mindestens sechs Stunden Sonne, die lange Seite am besten von Nord nach Süd. ${m(o.w + 0.1)} × ${m(o.d + 0.1)} anzeichnen und die Grasnarbe 8 cm tief abstechen: ${erd(V)}. Die Soden kommen später umgedreht ins Beet.`,
      achten: 'Von allen Seiten bleiben 60 cm Weg, für die Schubkarre an einer Seite 80 cm.',
      fehler: 'Das Beet unter einen Baum stellen. Die Wurzeln wachsen von unten hinein und trinken alles aus.',
      werkzeug: ['Spaten', 'Maßband', 'Schubkarre'],
      pm: 30 + V * 240,
      setzt: [lo, So],
      griffe: folge()
        .g(0, 'graben', [-hw * 0.4, 0, 0], [0, 1], { teil: lo[0], dauer: 7 })
        .g(1, 'messen', [hw, hd, 0.02], [0, 1], { dauer: 5 })
        .dann()
        .g(1, 'legen', [hw + 0.9, 0, 0.2], [1, 0], { teil: So, dauer: 4 }).L,
    });
    const po = W.wo(p => p.m === 'holz' && p.g === 'z').sort((a, b) => b.a[2] - a.a[2] || a.a[0] - b.a[0]),
      TP = po.map((p, i) =>
        W.teil('pfosten' + (i + 1), `Eckpfosten ${i + 1}`, p, {
          lager: 'holz',
          kg: Math.max(1, Math.round(0.07 * 0.07 * h * 600)),
          mass: [7, 7, Math.round((h - 0.02) * 100)],
        })
      ),
      wand = W.wo(p => p.m === 'moebel' && p.a[4] < 0.001 && p.a[5] > h - 0.01),
      // each side in boards, course by course
      REI = Array.from({ length: nR }, () => []);
    for (const p of wand) {
      const L = Array.from({ length: nR }, (_, i) =>
          Object.assign({}, p, { a: [p.a[0], p.a[1], p.a[2], p.a[3], i * rh + (i ? 0.001 : 0), (i + 1) * rh] })
        ),
        quer = p.a[1] - p.a[0] > p.a[3] - p.a[2] + 0.2 || Math.abs(mitte([p]).c[0]) < 0.01,
        c = mitte([p]).c,
        na = quer ? (c[1] > 0 ? 'vorn' : 'hinten') : c[0] > 0 ? 'rechts' : 'links',
        l = quer ? p.a[1] - p.a[0] : p.a[3] - p.a[2];
      W.teileAuf(p, L);
      L.forEach((q, i) =>
        REI[i].push({
          id: W.teil(`bohle-${na}-${i + 1}`, `Bohle ${na}, Reihe ${i + 1}`, q, {
            lager: 'bretter',
            kg: Math.round(l * rh * 0.04 * 600 * 10) / 10,
            mass: [Math.round(rh * 100), 4, Math.round(l * 100)],
          }),
          an: [c[0], c[1], (i + 0.6) * rh],
          n: quer ? [0, Math.sign(c[1])] : [Math.sign(c[0]), 0],
          na,
        })
      );
    }
    const FOLGE = ['vorn', 'hinten', 'links', 'rechts'];
    for (const R of REI) R.sort((a, b) => FOLGE.indexOf(a.na) - FOLGE.indexOf(b.na));
    W.schritt({
      phase: 'Kasten',
      titel: 'Eckpfosten und erste Bohlenreihe',
      was: `Vier Pfosten 7 × 7 cm, ${m(h - 0.02)} lang, in die Ecken stellen und die unterste Reihe Bohlen von außen anschrauben: vorn und hinten ${m(o.w)}, an den Seiten ${m(o.d - 0.08)}. Je Ecke zwei Schrauben, vorbohren.`,
      achten: 'Beide Diagonalen des Kastens sind gleich lang, die Reihe liegt ringsum in der Waage.',
      fehler:
        'Die Pfosten außen anbringen. Die Erde drückt nach außen und zieht die Bohlen von den Schrauben; innen halten die Pfosten dagegen.',
      werkzeug: ['Akkuschrauber', 'Bohrer 4 mm', 'Winkel', 'Wasserwaage', 'Handsäge'],
      material: ['4 Pfosten 7 × 7 cm', '4 Lärchenbohlen 4 cm stark', '16 Schrauben 6 × 100, Edelstahl'],
      pm: 90,
      setzt: [...TP, ...REI[0].map(e => e.id)],
      nimmt: [lo],
      griffe: folge()
        .bring(TP[0], 0, [po[0].a[0], hd, h * 0.5], [0, 1])
        .bring(REI[0][0].id, 0, REI[0][0].an, REI[0][0].n, 1)
        .g(0, 'halten', [-hw + 0.05, hd, rh], [0, 1], { dauer: 5 })
        .g(1, 'schrauben', [-hw + 0.05, hd, rh * 0.5], [0, 1], { teil: REI[0][0].id, dauer: 5 })
        .dann()
        .g(2, 'wasserwaage', [0, hd, rh], [0, 1], { dauer: 4 }).L,
    });
    const F2 = folge();
    REI[1].slice(0, 2).forEach((e, i) => F2.bring(e.id, i, e.an, e.n, zwei ? i + 2 : null));
    F2.g(0, 'schrauben', [hw - 0.05, hd, h * 0.6], [0, 1], { dauer: 5 }).g(
      1,
      'schrauben',
      [-hw + 0.05, hd, h * 0.6],
      [0, 1],
      { dauer: 5 }
    );
    W.schritt({
      phase: 'Kasten',
      titel: `Bohlenreihen 2 bis ${nR}`,
      was: `Reihe für Reihe weiter bis ${cm(h)}: ${(nR - 1) * 4} Bohlen, Kante auf Kante. ${o.w > 1.9 ? 'Die langen Seiten in der Mitte mit einem Gewindestab quer durchs Beet verbinden, sonst drückt die Erde sie auseinander.' : 'So kurz halten die Ecken den Druck der Erde allein aus.'}`,
      achten: 'Von oben gesehen stehen alle Bohlen übereinander, nichts wölbt sich.',
      fehler: 'Die Fugen mit Silikon abdichten. Überschüssiges Wasser muss hinaus.',
      werkzeug: ['Akkuschrauber', 'Bohrer 4 mm', 'Schraubzwinge'],
      material: [
        `${(nR - 1) * 4} Lärchenbohlen 4 cm stark`,
        `${(nR - 1) * 16} Schrauben 6 × 100, Edelstahl`,
        ...(o.w > 1.9 ? [`Gewindestab M10, ${m(o.d + 0.06)}, mit Scheiben`] : []),
      ],
      pm: 20 + (nR - 1) * 28,
      setzt: REI.slice(1).flatMap(R => R.map(e => e.id)),
      griffe: F2.L,
    });
    const lang = p => Math.max(p.a[1] - p.a[0], p.a[3] - p.a[2]),
      rand = W.wo(p => p.m === 'moebel').sort((a, b) => b.a[3] - a.a[3] || a.a[0] - b.a[0]),
      TRa = rand.map((p, i) =>
        W.teil('rand' + (i + 1), 'Randbrett', p, {
          lager: 'bretter',
          kg: Math.round(lang(p) * 0.1 * 0.03 * 600 * 10) / 10,
          mass: [10, 3, Math.round(lang(p) * 100)],
        })
      ),
      gi = W.hilf(
        'gitter',
        'Wühlmausgitter',
        [{ t: 'box', m: 'zink', a: [-hw + 0.045, hw - 0.045, -hd + 0.045, hd - 0.045, 0.004, 0.009], g: 'x' }],
        { lager: 'klein', kg: 3 }
      );
    W.schritt({
      phase: 'Kasten',
      titel: 'Gitter, Folie, Rand',
      was: `Den Boden mit ${de(o.w * o.d)} m² engmaschigem Gitter auslegen und innen 10 cm hochziehen. Die Wände innen mit Noppenbahn verkleiden, Noppen zum Holz. Obenauf ein Randbrett, 10 cm breit, zum Abstellen und Aufstützen.`,
      achten: 'Zwischen Gitter und Holz passt nirgends ein Finger hindurch.',
      fehler: 'Die Folie auch auf den Boden legen. Dann steht das Wasser im Beet, und Regenwürmer kommen nicht hinein.',
      sicher: 'Handschuhe tragen, die Drahtenden stechen.',
      werkzeug: ['Drahtschere', 'Tacker', 'Akkuschrauber'],
      material: [
        `${de(o.w * o.d * 1.2)} m² Wühlmausgitter`,
        `${de(2 * (o.w + o.d) * h)} m² Noppenbahn`,
        '4 Randbretter 10 × 3 cm',
      ],
      pm: 90,
      setzt: [gi, ...TRa],
      griffe: folge()
        .bring(gi, 0, [0, hd - 0.1, 0.05], [0, 1], null, 'legen')
        .g(1, 'haemmern', [-hw + 0.1, hd - 0.05, h * 0.7], [0, 1], { dauer: 5 })
        .dann()
        .bring(TRa[0], 2, [0, hd, h + 0.02], [0, 1], zwei ? 1 : null)
        .g(0, 'schrauben', [0.4, hd, h + 0.03], [0, 1], { dauer: 4 }).L,
    });
    // the filling: rough below, fine on top – only the soil shows in the end
    const erdT = W.wo(p => p.m === 'erde')[0],
      z1 = erdT.a[5],
      I = [-hw + 0.045, hw - 0.045, -hd + 0.045, hd - 0.045],
      sch = (id, na, mt, a, b, kg) =>
        W.hilf(id, na, [{ t: 'box', m: mt, a: [...I, a, b], g: 'x' }], { lager: 'schuett', kg }),
      H1 = sch('aeste', 'Äste und Zweige', 'scheit', 0.01, h * 0.34, 20),
      H2 = sch('haecksel', 'Häcksel, Laub, Soden', 'gel_mulch', h * 0.34, h * 0.56, 30),
      vol = f => de(o.w * o.d * h * f, 2);
    W.schritt({
      phase: 'Füllen',
      titel: 'Äste und Häcksel einfüllen',
      was: `Unten ${cm(h * 0.34)} grobe Äste (${vol(0.34)} m³) dicht packen und festtreten, darauf die Soden mit dem Gras nach unten, dann ${cm(h * 0.22)} Häcksel und Laub. Das verrottet langsam und wärmt das Beet von unten.`,
      achten: 'Beim Drauftreten gibt es kaum noch nach, sonst sackt das Beet im ersten Sommer stark zusammen.',
      fehler: 'Nussbaum- oder Thujazweige nehmen: Sie enthalten Stoffe, die das Wachstum hemmen.',
      werkzeug: ['Astschere', 'Schaufel', 'Schubkarre'],
      material: [`${vol(0.34)} m³ Äste und Zweige`, `${vol(0.22)} m³ Häcksel und Laub`],
      pm: 30 + o.w * o.d * h * 110,
      setzt: [H1, H2],
      nimmt: [So, gi],
      griffe: folge()
        .g(3, 'schaufeln', [-hw * 0.3, hd, h + 0.05], [0, 1], { teil: H1, dauer: 6 })
        .g(1, 'legen', [hw * 0.4, hd, h], [0, 1], { teil: H1, dauer: 6 })
        .dann()
        .g(3, 'schaufeln', [0, hd, h + 0.05], [0, 1], { teil: H2, dauer: 6 }).L,
    });
    // (the drawn soil box stands for compost below and earth on top)
    const zm = Math.max(erdT.a[4] + 0.05, h * 0.74),
      E1 = Object.assign({}, erdT, { a: [...erdT.a.slice(0, 4), erdT.a[4], zm] }),
      E2 = Object.assign({}, erdT, { a: [...erdT.a.slice(0, 4), zm, z1] });
    W.teileAuf(erdT, [E1, E2]);
    const TE1 = W.teil('kompost', 'halb reifer Kompost', E1, { lager: 'schuett', kg: 60 }),
      TE2 = W.teil('erde', 'gute Erde', E2, { lager: 'schuett', kg: 60 });
    W.schritt({
      phase: 'Füllen',
      titel: 'Kompost und Erde auffüllen',
      was: `Auf die Häcksel ${cm(h * 0.18)} groben Kompost, zum Schluss ${cm(z1 - zm)} gute Gartenerde mit reifem Kompost gemischt, zusammen ${vol((z1 - h * 0.56) / h)} m³. Oben 7 cm Rand frei lassen, sonst läuft beim Gießen alles über.`,
      achten: 'Kräftig wässern: Wo die Erde einsinkt, gleich nachfüllen.',
      fehler: 'Nur billige Blumenerde nehmen. Sie besteht meist aus Torf und trocknet im Juli steinhart aus.',
      sicher: 'Die Karre auf einer Bohle an das Beet fahren und mit der Schaufel einfüllen, nicht am Rand auskippen.',
      werkzeug: ['Schubkarre', 'Schaufel', 'Rechen', 'Gießkanne'],
      material: [`${vol(0.18)} m³ Kompost`, `${vol((z1 - zm) / h)} m³ Gartenerde`],
      pm: 20 + o.w * o.d * h * 90,
      setzt: [TE1, TE2],
      nimmt: [H1, H2],
      griffe: folge()
        .g(3, 'schaufeln', [-hw * 0.3, hd, h + 0.05], [0, 1], { teil: TE1, dauer: 6 })
        .dann()
        .g(1, 'schaufeln', [hw * 0.3, hd, h + 0.05], [0, 1], { teil: TE2, dauer: 6 })
        .dann()
        .g(2, 'abziehen', [0, hd - 0.2, z1], [0, 1], { dauer: 5 }).L,
    });
    const Q = haufenweise([...W.frei], 0, 7).map((q, i) =>
        W.teil('pflanzen' + (i + 1), 'Pflanzen', q, { lager: 'klein', kg: 1, stueck: q.length })
      ),
      FP = folge();
    Q.slice(0, 3).forEach((id, i) =>
      FP.g(i % 2 ? 0 : 2, 'legen', [mitte(W.T.find(t => t.id === id).p).c[0], hd - 0.2, z1], [0, 1], {
        teil: id,
        dauer: 4,
      }).dann()
    );
    FP.g(2, 'giessen', [0, hd - 0.2, z1], [0, 1], { dauer: 5 });
    W.schritt({
      phase: 'Bepflanzen',
      titel: 'Bepflanzen und angießen',
      was: 'Im ersten Jahr Hungrige: Tomaten mit Stab an die Enden, dazwischen Salat, Zwiebeln, Erdbeeren. Frostempfindliches erst nach den Eisheiligen Mitte Mai. Alles gut angießen und mulchen.',
      achten: 'Nach einem Tag stehen die Blätter wieder aufrecht.',
      fehler: 'Zu eng setzen. Ein Salat braucht so viel Platz, wie er später groß ist: 25 bis 30 cm.',
      werkzeug: ['Pflanzkelle', 'Gießkanne'],
      material: ['Jungpflanzen', 'Tomatenstäbe', 'Mulch'],
      pm: 60,
      setzt: Q,
      griffe: FP.L,
    });
    return W.plan('Hochbeet', [
      { text: `${nR} Bohlen von ${de(rh * 100)} cm Höhe je Seite, 4 cm stark, Lärche.`, art: 'angenommen' },
      { text: 'Die Füllung sackt im ersten Jahr um etwa 15 %, im Frühjahr nachfüllen.', art: 'angenommen' },
    ]);
  }
  // ---------------------------------------------------------------- ponds ----------------------------------------------------------------
  // a basin, seen as a hole with a round outline and terraces (gg/gg_mulde.js draws it from `mulde`; without it a box). nach: the hole it
  // turns into – dug deeper, lined, filled – so that nobody has to see it closed in between
  const mulde = (W, id, name, M, x = {}) =>
    W.hilf(
      'loch-' + id,
      name,
      [
        {
          t: 'box',
          m: 'sack',
          a: [
            Math.min(...M.D.map(d => d[0] - d[2])),
            Math.max(...M.D.map(d => d[0] + d[2])),
            Math.min(...M.D.map(d => d[1] - d[2])),
            Math.max(...M.D.map(d => d[1] + d[2])),
            0.012,
            0.018,
          ],
          g: 'x',
        },
      ],
      {
        lager: 'schuett',
        kg: 0.2,
        tief: x.tief || M.tief,
        mulde: {
          D: M.D,
          P: M.P,
          stoff: x.stoff || 'erde',
          von: x.von || 0,
          wasser: x.wasser == null ? null : x.wasser,
        },
        nach: x.nach ? 'loch-' + x.nach : null,
      }
    );
  // a line of sand along the outline
  function sandlinie(W, D, e = 0) {
    const L = [];
    for (let i = 0; i < D.length; i++) {
      const [x, y, r0] = D[i],
        r = r0 + e,
        k = Math.max(10, Math.round((2 * Math.PI * r) / 0.13));
      for (let j = 0; j < k; j++) {
        const px = x + Math.cos((j / k) * 6.2832) * r,
          py = y + Math.sin((j / k) * 6.2832) * r;
        if (GBMULDE.rand(D, px, py) > -e + 0.004) continue;
        if (L.some(q => Math.hypot(q.c[0] - px, q.c[1] - py) < 0.075)) continue;
        L.push({ t: 'ball', m: 'gel_vlies', c: [px, py, 0.012], r: 0.024, sz: 0.5, det: 0 });
      }
    }
    return W.hilf('sandlinie', 'Linie aus Sand', L, { lager: 'schuett', kg: 5 });
  }
  const kugel = p =>
    ((4 / 3) * Math.PI * p.r ** 3 * (p.sz == null ? 1 : p.sz) * ((p.s && p.s[0] * p.s[1]) || 1) * 2600 * 10) / 10;
  // field stones on the bank: the big ones one by one, the small ones by the handful; → [{ id, p, kg }]
  function feldsteine(W, L, D, viele = 26) {
    const c = [D.reduce((s, d) => s + d[0], 0) / D.length, D.reduce((s, d) => s + d[1], 0) / D.length],
      lang = D.length > 8,
      Q = L.map(p => ({ p, kg: kugel(p), u: lang ? p.c[0] : Math.atan2(p.c[1] - c[1], p.c[0] - c[0]) })).sort(
        (a, b) => a.u - b.u
      ),
      n = Math.max(1, Math.ceil(Q.length / viele)),
      out = [];
    for (let i = 0; i < Q.length; i += n) {
      const E = Q.slice(i, i + n),
        kg = Math.max(...E.map(e => e.kg));
      out.push({
        id: W.teil(
          'stein' + (out.length + 1),
          E.length > 1 ? `${E.length} Feldsteine` : 'Feldstein',
          E.map(e => e.p),
          {
            lager: 'stein',
            kg: Math.max(1, Math.round(kg)),
            stueck: E.length,
          }
        ),
        p: E.reduce((a, b) => (b.kg > a.kg ? b : a)).p,
        kg: Math.round(kg),
      });
    }
    return out;
  }
  // from the place outwards: where a person stands who works on the bank there
  const hinaus = (D, x, y) => {
    let b = D[0],
      s = -1e9;
    for (const d of D) {
      const q = d[2] - Math.hypot(x - d[0], y - d[1]);
      if (q > s) {
        s = q;
        b = d;
      }
    }
    const n = [x - b[0], y - b[1]];
    return Math.hypot(...n) < 1e-6 ? [0, 1] : n;
  };
  function teich(B) {
    const W = werk(B),
      o = B.o,
      frei = B.typ === 'teichfrei',
      D = W.wo(p => p.m === 'w_ufer').map(p => [p.c[0], p.c[1], p.r]),
      M = GBMULDE.teich(D),
      I = GBMULDE.inhalt(M, 0),
      unten = GBMULDE.inhalt(M, 0.27).raum,
      V = I.raum,
      A = I.flaeche,
      l = B.extra.teich || GBMULDE.liter(M),
      fw = o.w + (frei ? 1 : 2.4),
      fd = o.d + (frei ? 1.8 : 2.4),
      // the deepest place, and one on the front bank
      T0 = D.reduce((a, b) => (b[2] > a[2] ? b : a)),
      vorn = (x, e = 0) => {
        let y = -1e9;
        for (const d of D)
          if (Math.abs(x - d[0]) < d[2]) y = Math.max(y, d[1] + Math.sqrt(d[2] ** 2 - (x - d[0]) ** 2));
        return [x, y + e, 0];
      },
      xl = T0[0] - T0[2] * 0.4,
      xr = T0[0] + T0[2] * 0.4,
      x1 = Math.max(...D.map(d => d[0] + d[2])),
      x0 = Math.min(...D.map(d => d[0] - d[2])),
      liter = String(l).replace(/(\d)(\d{3})$/, '$1 $2');
    const SL = sandlinie(W, D, 0.03);
    W.schritt({
      phase: 'Vorbereiten',
      titel: 'Platz wählen, Umriss legen',
      was: `Mit dem Gartenschlauch den Umriss auslegen, von allen Seiten ansehen, dann mit Sand nachziehen: ${de(A)} m². Gut sind fünf Stunden Sonne am Tag, etwas Schatten am Mittag und Abstand zu Laubbäumen. ${frei ? 'Dieses Stück geht in die nächsten über, abgesteckt wird der ganze Teich auf einmal.' : ''}`.trim(),
      achten: 'Alle Buchten sind weiter als 1 m. In engen Ecken legt sich die Folie in dicke Falten.',
      fehler: 'Die tiefste Stelle im Garten nehmen. Bei Starkregen läuft dort Erde und Dünger hinein.',
      sicher: LEITUNG + ' Näher als 10 m an einem Bach vorher die Wasserbehörde fragen.',
      werkzeug: ['Gartenschlauch', 'Eimer mit Sand', 'Maßband'],
      material: ['1 Eimer heller Sand'],
      pm: 45,
      setzt: [SL],
      griffe: folge()
        .g(0, 'legen', vorn(xl), [0, 1], { dauer: 5 })
        .g(1, 'messen', vorn(xr), [0, 1], { dauer: 5 })
        .dann()
        .g(0, 'giessen', vorn(xl + 0.4), [0, 1], { teil: SL, dauer: 5 }).L,
    });
    const L1 = mulde(W, 'mulde1', 'Mulde, 25 cm tief', M, { tief: 0.27, nach: 'mulde2' }),
      H1 = haufen(
        W,
        'aushub1',
        `Mutterboden, ${de((V - unten) * MASS.AUF)} m³ lose`,
        V - unten,
        x1 + 1.8,
        -o.d * 0.12,
        'gel_mutter'
      ),
      So = soden(W, x0 - 1, o.d * 0.2, 6);
    W.schritt({
      phase: 'Ausheben',
      titel: 'Sumpfzone ausheben',
      was: `Soden abstechen, dann die ganze Fläche ausheben: am Rand eine 10 cm tiefe Stufe für den Kies, dahinter 25 cm tief. Das sind ${erd(V - unten)}. Den dunklen Boden getrennt lagern, er ist gut für Beete.`,
      achten: `Der Rand liegt ringsum gleich hoch: Latte und Wasserwaage quer über die Mulde legen. Wasser verzeiht keine 2 cm.`,
      fehler: 'Senkrechte Wände graben. Sie brechen nach, und Tiere kommen nicht mehr heraus.',
      sicher: 'Die Schubkarre nur drei Viertel voll laden und auf einer Bohle fahren.',
      werkzeug: ['Spaten', 'Schaufel', 'Schubkarre', 'Richtlatte', 'Wasserwaage'],
      pm: 30 + (V - unten) * 170,
      setzt: [So, L1, H1],
      nimmt: [SL],
      griffe: folge()
        .g(0, 'graben', vorn(xl, -0.3), [0, 1], { teil: L1, dauer: 8 })
        .g(1, 'graben', vorn(xr, -0.3), [0, 1], { teil: L1, dauer: 8 })
        .g(3, 'schaufeln', [x1 - 0.2, T0[1], 0], [1, 0], { teil: H1, dauer: 8 })
        .dann()
        .g(2, 'wasserwaage', vorn(T0[0], -0.05), [0, 1], { dauer: 5 }).L,
    });
    const L2 = mulde(W, 'mulde2', `Mulde, ${cm(M.tief)} tief`, M, { von: 0.27, nach: 'vlies' }),
      H2 = haufen(W, 'aushub2', `heller Unterboden, ${de(unten * MASS.AUF)} m³ lose`, unten, x1 + 1.6, o.d * 0.35 + 1);
    W.schritt({
      phase: 'Ausheben',
      titel: M.flach ? 'Flachwasser und Tiefe ausheben' : 'Tiefe Stelle ausheben',
      was:
        (M.flach
          ? `Innen eine zweite Stufe 50 cm tief, in der Mitte bis ${cm(M.tief)}: noch einmal ${erd(unten)}. `
          : `In der Mitte bis ${cm(M.tief)} tief ausheben: noch einmal ${erd(unten)}. `) +
        `Die Wände schräg lassen, höchstens 60 Grad, die Stufen fallen leicht nach außen ab.`,
      achten:
        M.tief >= 0.8
          ? `Die tiefe Stelle ist unten eben und mindestens 60 cm breit. Bei ${cm(M.tief)} Tiefe friert sie nicht durch.`
          : `Für mehr Tiefe ist der Teich zu schmal. Im strengen Winter friert er durch: gut für Libellen und Molche, nichts für Fische.`,
      fehler: 'Die Stufen nach innen abfallen lassen. Sand, Erde und Pflanzen rutschen dann in die Tiefe.',
      sicher: 'Den Aushub 60 cm von der Kante weg lagern. Nachts die Mulde absperren.',
      werkzeug: ['Spaten', 'Schaufel', 'Schubkarre', 'Zollstock'],
      pm: 20 + unten * 200,
      setzt: [L2, H2],
      nimmt: [L1],
      griffe: folge()
        .g(0, 'graben', [T0[0] - 0.25, T0[1], 0], [-1, 0.6], { teil: L2, dauer: 8 })
        .g(1, 'graben', [T0[0] + 0.25, T0[1], 0], [1, 0.6], { teil: L2, dauer: 8 })
        .g(3, 'schaufeln', vorn(xr, -0.1), [0, 1], { teil: H2, dauer: 8 })
        .dann()
        .g(2, 'messen', vorn(T0[0], -0.1), [0, 1], { dauer: 4 }).L,
    });
    const L3 = mulde(W, 'vlies', 'Mulde mit Sand und Vlies', M, { stoff: 'vlies', von: M.tief, nach: 'folie' });
    W.schritt({
      phase: 'Abdichten',
      titel: 'Sand und Schutzvlies',
      was: `Steine und Wurzeln absammeln, 5 cm Sand anwerfen und glatt streichen, etwa ${de(A * 1.2 * 0.05)} m³. Darauf ${Math.round(fw * fd)} m² Schutzvlies, die Bahnen 10 cm überlappt.`,
      achten: 'Mit der flachen Hand über den Sand streichen: Nichts sticht, nichts ist spitz.',
      fehler: 'Am Vlies sparen. Eine Wurzel oder ein Stein bohrt sich unter dem Druck des Wassers durch die Folie.',
      werkzeug: ['Schaufel', 'Reibebrett', 'Schere'],
      material: [`${de(A * 1.2 * 0.05)} m³ Sand`, `${Math.round(fw * fd)} m² Teichvlies 500 g`],
      pm: 30 + A * 9,
      setzt: [L3],
      nimmt: [L2],
      griffe: folge()
        .g(1, 'schaufeln', vorn(xr, -0.2), [0, 1], { dauer: 5 })
        .g(0, 'streichen', vorn(xl, -0.3), [0, 1], { dauer: 6 })
        .dann()
        .g(0, 'legen', vorn(xl, -0.15), [0, 1], { teil: L3, dauer: 6 })
        .g(2, 'legen', vorn(xr, -0.15), [0, 1], { teil: L3, dauer: 6 }).L,
    });
    const L4 = mulde(W, 'folie', 'Mulde mit Folie', M, { stoff: 'folie', von: M.tief, nach: 'wasser' }),
      FR = W.hilf(
        'folienrand',
        'Rand der Folie',
        D.map(d => ({
          t: 'pipe',
          m: 'gel_folie',
          ax: 'z',
          c: [d[0], d[1], 0.004],
          len: 0,
          r: d[2] + 0.4,
          seg: 24,
          scheibe: true,
        })),
        { lager: 'klein', kg: 2 }
      ),
      kgF = Math.round(fw * fd * 1.25);
    W.schritt({
      phase: 'Abdichten',
      titel: 'Folie einlegen',
      was: `Eine Folie aus einem Stück, EPDM 1 mm, ${m(fw)} × ${m(fd)}: Länge und Breite des Teichs, dazu zweimal die Tiefe und ringsum 30 cm Rand. Sie wiegt ${kgF} kg. In der Mitte ablegen, zu viert auseinanderziehen und locker in die Mulde sinken lassen.`,
      achten: 'Rundum liegen mindestens 30 cm auf dem Rasen, die Folie hängt nirgends frei über einer Stufe.',
      fehler: 'Gleich zuschneiden. Erst wenn das Wasser drin ist, liegt sie richtig. Abgeschnitten wird zum Schluss.',
      sicher: 'Schuhe ausziehen oder glatte Sohlen tragen. Die gefaltete Folie tragen vier.',
      werkzeug: ['weiche Besen'],
      material: [`Teichfolie EPDM 1 mm, ${m(fw)} × ${m(fd)}`],
      pm: 60 + A * 5,
      setzt: [FR, L4],
      nimmt: [L3],
      griffe: folge()
        .g(0, 'halten', vorn(xl, 0.35), [0, 1], { teil: FR, mit: 1, dauer: 6 })
        .g(2, 'halten', [x0 - 0.3, T0[1] - 0.2, 0.05], [-1, 0], { teil: FR, dauer: 6 })
        .g(3, 'halten', [x1 + 0.3, T0[1] - 0.2, 0.05], [1, 0], { teil: FR, dauer: 6 })
        .dann()
        .g(0, 'legen', vorn(xl, -0.1), [0, 1], { teil: L4, dauer: 6 })
        .g(1, 'legen', vorn(xr, -0.1), [0, 1], { teil: L4, dauer: 6 }).L,
    });
    const L5 = mulde(W, 'wasser', 'Mulde, ein Drittel voll', M, {
      stoff: 'folie',
      von: M.tief,
      wasser: Math.max(0.3, M.tief * 0.62),
    });
    W.schritt({
      phase: 'Abdichten',
      titel: 'Ein Drittel Wasser, Falten legen',
      was: `Wasser einlaufen lassen, bis die Tiefe gefüllt ist. Das Gewicht zieht die Folie in die Mulde. Dabei die Falten von Hand sammeln und zu wenigen großen, flachen Falten legen. Der ganze Teich fasst rund ${liter} Liter.`,
      achten: 'Die Folie liegt überall an, keine Falte steht wie ein Segel im Wasser.',
      fehler: 'Ohne Pause ganz voll laufen lassen. Dann bewegt sich die Folie nicht mehr.',
      werkzeug: ['Gartenschlauch', 'weiche Besen'],
      material: [`${de(l / 3000)} m³ Wasser, am besten aus der Regentonne`],
      pm: 90,
      warten: Math.max(1, Math.round(l / 900)),
      setzt: [L5],
      nimmt: [L4],
      griffe: folge()
        .g(1, 'giessen', vorn(xr, 0.05), [0, 1], { teil: L5, dauer: 7 })
        .g(0, 'legen', vorn(xl, -0.15), [0, 1], { dauer: 6 })
        .dann()
        .g(2, 'legen', [x0 + 0.2, T0[1] * 0.5, 0], [-1, 0], { dauer: 6 }).L,
    });
    const TD = W.teil(
        'damm',
        'Rand unter dem Kies',
        W.wo(p => p.m === 'w_damm'),
        { lager: 'schuett', kg: 60 }
      ),
      TU = W.teil(
        'ufer',
        'Kiesrand',
        [...W.wo(p => p.m === 'w_ufer'), ...W.wo(p => /^w_stein/.test(p.m) && p.knorrig == null)],
        {
          lager: 'schuett',
          kg: 60,
        }
      ),
      TW = W.teil(
        'wasser',
        'Wasser',
        W.wo(p => p.m === 'w_wasser'),
        { lager: 'schuett', kg: 60 }
      ),
      um = D.reduce((s, d) => s + 2 * Math.PI * d[2], 0) * (D.length > 8 ? 0.2 : 0.62);
    W.schritt({
      phase: 'Ufer',
      titel: 'Kiesrand anlegen, voll füllen',
      was: `Kies 16/32 auf die schmale Randstufe geben, rundum etwa ${m(Math.round(um))}. Die Folie hinter dem Kies senkrecht hochstellen und erst jetzt eine Handbreit darüber abschneiden. Dann das Wasser bis an den Kies steigen lassen.`,
      achten: 'Das Ende der Folie steht überall höher als das Wasser und berührt außen keine Erde.',
      fehler:
        'Rasen oder Erde bis ins Wasser reichen lassen. Sie saugen den Teich wie ein Docht leer, jeden Tag ein paar Eimer.',
      werkzeug: ['Schaufel', 'Schere', 'Gartenschlauch', 'Wasserwaage'],
      material: [`${de(um * 0.2 * 0.08 + 0.05)} m³ Kies 16/32`],
      pm: 40 + um * 9,
      warten: Math.max(1, Math.round((l * 2) / 2700)),
      setzt: [TD, TU, TW],
      nimmt: [L5, FR],
      griffe: folge()
        .g(1, 'schaufeln', vorn(xl, 0), [0, 1], { teil: TU, dauer: 6 })
        .g(3, 'schaufeln', vorn(xr, 0), [0, 1], { teil: TU, dauer: 6 })
        .dann()
        .g(0, 'schneiden', vorn(T0[0], 0.05), [0, 1], { dauer: 5 })
        .g(2, 'giessen', [x0, T0[1] * 0.5, 0.05], [-1, 0], { teil: TW, dauer: 6 }).L,
    });
    const ST = feldsteine(
        W,
        W.wo(p => /^w_stein/.test(p.m)),
        D
      ),
      gr = ST.slice().sort((a, b) => b.kg - a.kg),
      Fs = folge(),
      nSt = ST.reduce((s, e) => s + W.T.find(t => t.id === e.id).stueck, 0);
    [gr[0], ...ST.filter(e => e !== gr[0]).slice(0, 2)].filter(Boolean).forEach((e, i) => {
      const n = hinaus(D, e.p.c[0], e.p.c[1]);
      Fs.bring(e.id, i % 2, [e.p.c[0], e.p.c[1], 0.1], n, e.kg > 25 ? 2 : null);
    });
    if (!Fs.L.length) Fs.g(0, 'legen', vorn(xl, 0), [0, 1]);
    if (ST.length)
      W.schritt({
        phase: 'Ufer',
        titel: 'Ufersteine setzen',
        was: `${nSt} Feldsteine an die Wasserlinie legen, der schwerste wiegt etwa ${gr[0].kg} kg. Die großen zuerst, jeder liegt breit im Kies und kippelt nicht. Hinten etwa jede fünfte Stelle frei lassen, das Ufer sieht so gewachsen aus.`,
        achten: 'Man kann auf jeden großen Stein treten, ohne dass er sich bewegt.',
        fehler: 'Eine Perlenkette gleich großer Steine legen. Große und kleine mischen, in Gruppen, mit Lücken.',
        sicher: RUECKEN,
        werkzeug: ['Schubkarre', 'Handschuhe', 'Vliesreste als Unterlage'],
        material: [`${nSt} Feldsteine`],
        pm: 20 + nSt * 5,
        setzt: ST.map(e => e.id),
        griffe: Fs.L,
      });
    const SCH = W.wo(p => p.m === 'w_halm' || p.m === 'w_kolben'),
      RO = W.wo(p => ['w_blatt', 'w_rosa', 'w_weiss'].includes(p.m)),
      TS = SCH.length
        ? haufenweise(SCH, 0, 6).map((q, i) =>
            W.teil('schilf' + (i + 1), 'Rohrkolben und Schilf', q, { lager: 'klein', kg: 2 })
          )
        : [],
      TR = RO.length
        ? haufenweise(RO, 0, 3).map((q, i) =>
            W.teil('seerose' + (i + 1), 'Seerose im Korb', q, { lager: 'klein', kg: 6 })
          )
        : [],
      Fp = folge();
    [...TS.slice(0, 2), ...TR.slice(0, 1)].forEach((id, i) => {
      const c = mitte(W.T.find(t => t.id === id).p).c,
        n = hinaus(D, c[0], c[1]);
      Fp.bring(id, i % 2 ? 2 : 0, [c[0], c[1], 0.08], n);
    });
    if (!Fp.L.length) Fp.g(2, 'legen', vorn(xl, -0.1), [0, 1]);
    W.schritt({
      phase: 'Bepflanzen',
      titel: 'Wasserpflanzen einsetzen',
      was: `Zwischen April und Juni pflanzen, in Körben mit magerer Erde und Kies obenauf: Rohrkolben und Sumpfdotterblume in die Sumpfzone, Tannenwedel ins Flachwasser${M.tief >= 0.5 ? ', die Seerose an die tiefste Stelle' : ''}. Vier bis fünf Pflanzen je Quadratmeter reichen.`,
      achten: 'Nach drei bis vier Wochen wird das grüne Wasser von allein klar.',
      fehler: 'Blumenerde nehmen oder düngen. Davon leben nur die Algen.',
      sicher: 'Barfuß oder in Badeschuhen ins Wasser, nie allein.',
      werkzeug: ['Pflanzkörbe', 'Schere'],
      material: ['Wasserpflanzen aus dem Handel, nicht aus der Natur', 'Pflanzkörbe', 'Teicherde'],
      pm: 60 + A * 6,
      setzt: [...TS, ...TR],
      griffe: Fp.L,
    });
    W.schritt({
      phase: 'Abschluss',
      titel: 'Ausstieg, Sicherung, aufräumen',
      was: `An einer flachen Stelle den Kies bis ins Wasser ziehen oder ein raues Brett hineinlegen: Igel und Mäuse kommen so wieder heraus. Außen Boden und Soden bis an den Kies anlegen. Aus den ${de(V * MASS.AUF)} m³ Aushub wird ein Hügel, ein Beet oder die Füllung einer Terrasse.`,
      achten:
        'Eine Woche lang den Wasserstand messen. Ein Zentimeter am Tag ist Verdunstung, mehr ist ein Leck am Rand.',
      fehler: 'Sofort Fische einsetzen. Sie fressen Laich und Larven, und der Teich braucht erst ein Jahr.',
      sicher:
        'Kleine Kinder ertrinken schon in 20 cm Wasser: Zaun mit Tor oder ein festes Gitter knapp unter der Oberfläche.',
      werkzeug: ['Schaufel', 'Schubkarre', 'Zollstock'],
      pm: 60 + V * 45,
      nimmt: [So, H1, H2],
      griffe: folge()
        .g(1, 'legen', vorn(xl, 0.25), [0, 1], { dauer: 5 })
        .g(3, 'schaufeln', [x1 + 1.1, -o.d * 0.12, 0.2], [0, 1], { dauer: 7 })
        .dann()
        .g(0, 'schauen', vorn(T0[0], 0.1), [0, 1], { dauer: 4 }).L,
    });
    return W.plan(null, [
      { text: `Tiefe ${cm(M.tief)}: so viel, wie die Breite bei Wänden bis 60 Grad hergibt.`, art: 'angenommen' },
      { text: 'Der Boden steht von selbst (Lehm); in reinem Sand die Wände flacher graben.', art: 'angenommen' },
      { text: `Folie: Länge und Breite plus zweimal die Tiefe plus Rand.`, art: 'angenommen' },
    ]);
  }
  // ---------------------------------------------------------------- a brook ----------------------------------------------------------------
  function bachlauf(B) {
    const W = werk(B),
      o = B.o,
      D = W.wo(p => p.m === 'w_ufer').map(p => [p.c[0], p.c[1], p.r]),
      M = GBMULDE.bach(D),
      I = GBMULDE.inhalt(M, 0),
      V = I.raum,
      hw = o.w / 2,
      hd = o.d / 2,
      breit = (B.extra && B.extra.breit) || D[0][2] * 2,
      lh = Math.round((breit * 10 * 1250) / 500) * 500,
      yb = (x, e = 0) => {
        let y = -1e9;
        for (const d of D)
          if (Math.abs(x - d[0]) < d[2]) y = Math.max(y, d[1] + Math.sqrt(d[2] ** 2 - (x - d[0]) ** 2));
        return [x, y + e, 0];
      },
      SL = sandlinie(W, D, 0.03),
      PF = W.hilf('pfloecke', 'Pflöcke am Anfang und am Ende', [
        pflock(-hw - 0.15, 0, 0.34),
        pflock(hw + 0.15, 0, 0.3),
      ]),
      SN = W.hilf('schnur', 'Maurerschnur, waagerecht', [schnur(-hw - 0.15, 0, hw + 0.15, 0, 0.26)]);
    W.schritt({
      phase: 'Vorbereiten',
      titel: 'Verlauf und Gefälle abstecken',
      was: `Den Lauf mit Sand auf den Rasen zeichnen, ${m(o.w)} lang, das Wasser etwa ${cm(breit)} breit, in weiten Bögen. Die Schnur waagerecht spannen und messen, wie der Boden fällt: 1 bis 2 cm je Meter genügen, mehr Höhe nehmen Staustufen auf.`,
      achten: 'Von der Terrasse aus sieht man das Wasser auf sich zukommen, nicht wegfließen.',
      fehler:
        'Durchgehend steil bauen. Steht die Pumpe, ist der Bach sofort leer. Besser flache Becken mit kleinen Stufen dazwischen.',
      sicher: LEITUNG + ' Einen echten Bach nie ohne die Wasserbehörde anzapfen oder umleiten.',
      werkzeug: ['Maßband', 'Schnur', 'Wasserwaage', 'Eimer mit Sand'],
      material: ['2 Pflöcke', '1 Eimer heller Sand'],
      pm: 45,
      setzt: [PF, SN, SL],
      griffe: folge()
        .g(0, 'haemmern', [-hw - 0.15, 0, 0.2], [-0.4, 1], { teil: PF, dauer: 4 })
        .g(1, 'halten', [hw + 0.15, 0, 0.26], [0.4, 1], { teil: SN, dauer: 4 })
        .dann()
        .g(0, 'wasserwaage', [0, 0.02, 0.26], [0, 1], { dauer: 5 })
        .g(2, 'giessen', yb(hw * 0.4), [0, 1], { teil: SL, dauer: 6 }).L,
    });
    const L1 = mulde(W, 'mulde', `Bachbett, ${cm(M.tief)} tief`, M, { nach: 'folie' }),
      H = haufen(W, 'aushub', `Aushub, ${de(V * MASS.AUF)} m³ lose`, V, -hw * 0.3, -hd - 1.3),
      So = soden(W, hw * 0.6, -hd - 1, 4);
    W.schritt({
      phase: 'Ausheben',
      titel: 'Bachbett ausheben',
      was: `Eine flache Rinne graben, ${cm(M.tief)} tief, am Rand eine kleine Stufe für den Kies: ${erd(V)}. Die Sohle abschnittsweise waagerecht anlegen, dann bleibt beim Abschalten überall Wasser stehen.`,
      achten: 'Beide Ufer sind quer gleich hoch: Latte und Wasserwaage alle 50 cm auflegen.',
      fehler: 'Ein V graben. Das Wasser läuft dann in einem dünnen Faden, und die Steine rutschen zur Mitte.',
      sicher: 'Aus den Knien heben, die Schubkarre nur drei Viertel voll laden.',
      werkzeug: ['Spaten', 'Schaufel', 'Richtlatte', 'Wasserwaage', 'Schubkarre'],
      pm: 30 + V * 220,
      setzt: [So, L1, H],
      nimmt: [SL, SN],
      griffe: folge()
        .g(0, 'graben', yb(-hw * 0.5, -0.15), [0, 1], { teil: L1, dauer: 8 })
        .g(1, 'graben', yb(hw * 0.35, -0.15), [0, 1], { teil: L1, dauer: 8 })
        .g(3, 'schaufeln', [-hw * 0.3, -hd - 0.4, 0.05], [0, -1], { teil: H, dauer: 7 })
        .dann()
        .g(2, 'wasserwaage', yb(0, -0.05), [0, 1], { dauer: 5 }).L,
    });
    const L2 = mulde(W, 'folie', 'Bachbett mit Folie', M, { stoff: 'folie', von: M.tief }),
      FR = W.hilf(
        'folienrand',
        'Rand der Folie',
        D.map(d => ({
          t: 'pipe',
          m: 'gel_folie',
          ax: 'z',
          c: [d[0], d[1], 0.004],
          len: 0,
          r: d[2] + 0.22,
          seg: 18,
          scheibe: true,
        })),
        { lager: 'klein', kg: 2 }
      ),
      fw = o.w + 0.6,
      fd = o.d + 1.2;
    W.schritt({
      phase: 'Abdichten',
      titel: 'Vlies und Folie auslegen',
      was: `Steine absammeln, Schutzvlies einlegen, darauf die Teichfolie, ${m(fw)} × ${m(fd)}. Reicht eine Bahn nicht, liegt die obere 30 cm über der unteren, wie Dachziegel in Fließrichtung. Am Teich hängt die Folie ein Stück ins Wasser.`,
      achten: 'Seitlich steht die Folie überall 10 cm höher als das spätere Wasser.',
      fehler: 'Die Bahnen verkehrt herum überlappen. Das Wasser läuft in den Spalt und unter die Folie.',
      werkzeug: ['Schere', 'weicher Besen'],
      material: [`${de(fw * fd)} m² Teichfolie EPDM 1 mm`, `${de(fw * fd)} m² Schutzvlies`],
      pm: 30 + o.w * 12,
      setzt: [FR, L2],
      nimmt: [L1],
      griffe: folge()
        .g(0, 'legen', yb(-hw * 0.5, 0.1), [0, 1], { teil: FR, mit: 1, dauer: 6 })
        .dann()
        .g(0, 'legen', yb(-hw * 0.3, -0.1), [0, 1], { teil: L2, dauer: 6 })
        .g(2, 'legen', yb(hw * 0.5, -0.1), [0, 1], { teil: L2, dauer: 6 }).L,
    });
    const ys = Math.max(...D.map(d => d[1] + d[2])) + 0.32,
      mm = lh <= 4000 ? 25 : lh <= 8000 ? 32 : 38,
      SCH = W.hilf(
        'schlauch',
        'Schlauch zur Quelle',
        [
          {
            t: 'pipe',
            m: 'gel_folie',
            ax: 'x',
            c: [0, ys, 0.02],
            len: o.w + 0.4,
            r: mm / 1000 / 1.6,
            seg: 8,
            cap: true,
          },
        ],
        { lager: 'klein', kg: 3 }
      ),
      PU = W.hilf(
        'pumpe',
        'Pumpe',
        [{ t: 'box', m: 'gel_folie', a: [hw + 0.2, hw + 0.45, ys - 0.1, ys + 0.1, 0, 0.16], g: 'x' }],
        { lager: 'klein', kg: 4 }
      );
    W.schritt({
      phase: 'Abdichten',
      titel: 'Schlauch und Pumpe',
      was: `Einen Spiralschlauch mit ${mm} mm neben dem Lauf 30 cm tief eingraben, von der Pumpe am unteren Ende bis zur Quelle. Bei ${cm(breit)} Wasserbreite braucht es eine Pumpe mit etwa ${String(lh).replace(/(\d)(\d{3})$/, '$1 $2')} Litern in der Stunde.`,
      achten: 'Der Schlauch macht keinen Knick, und an der Quelle steht sein Ende höher als das Wasser dort.',
      fehler: 'Den Schlauch unter die Folie legen. Bei einem Leck muss dann der ganze Bach wieder auf.',
      sicher: 'Strom am Wasser nur über einen FI-Schalter mit 30 mA. Den Anschluss macht der Elektriker.',
      werkzeug: ['Spaten', 'Schraubendreher', 'Schere'],
      material: [`${m(Math.ceil(o.w + 2))} Spiralschlauch ${mm} mm`, `Bachlaufpumpe ${lh} l/h`, 'Schlauchschellen'],
      pm: 40 + o.w * 12,
      setzt: [SCH, PU],
      griffe: folge()
        .g(0, 'graben', [-hw * 0.4, ys, 0], [0, 1], { teil: SCH, dauer: 6 })
        .g(1, 'graben', [hw * 0.4, ys, 0], [0, 1], { teil: SCH, dauer: 6 })
        .dann()
        .g(0, 'legen', [-hw * 0.2, ys, 0.02], [0, 1], { teil: SCH, dauer: 5 })
        .dann()
        .g(1, 'schrauben', [hw + 0.3, ys, 0.1], [0, 1], { teil: PU, dauer: 5 }).L,
    });
    const TD = W.teil(
        'damm',
        'Rand unter dem Kies',
        W.wo(p => p.m === 'w_damm'),
        { lager: 'schuett', kg: 60 }
      ),
      TU = W.teil(
        'kies',
        'Kiesbett',
        [...W.wo(p => p.m === 'w_ufer'), ...W.wo(p => /^w_stein/.test(p.m) && p.knorrig == null)],
        {
          lager: 'schuett',
          kg: 60,
        }
      );
    W.schritt({
      phase: 'Ufer',
      titel: 'Kies ins Bett füllen',
      was: `Den Boden mit gewaschenem Kies 16/32 bedecken, 5 bis 8 cm hoch, und an den Rändern bis auf die kleine Stufe ziehen: etwa ${de(I.flaeche * 0.07, 2)} m³, das sind ${lose(I.flaeche * 0.07)} Schubkarren.`,
      achten: 'Von der Folie ist nirgends mehr etwas zu sehen. Sonne und Frost machen sie sonst brüchig.',
      fehler: 'Ungewaschenen Kies nehmen. Das Wasser bleibt wochenlang trüb, und die Pumpe setzt sich zu.',
      werkzeug: ['Schaufel', 'Schubkarre', 'Gartenschlauch zum Waschen'],
      material: [`${de(I.flaeche * 0.07, 2)} m³ Kies 16/32, gewaschen`],
      pm: 20 + I.flaeche * 14,
      setzt: [TD, TU],
      nimmt: [L2],
      griffe: folge()
        .g(1, 'schaufeln', yb(-hw * 0.4, -0.05), [0, 1], { teil: TU, dauer: 6 })
        .g(3, 'schaufeln', yb(hw * 0.4, -0.05), [0, 1], { teil: TU, dauer: 6 })
        .dann()
        .g(2, 'abziehen', yb(0, -0.1), [0, 1], { dauer: 5 }).L,
    });
    const ST = feldsteine(
        W,
        W.wo(p => /^w_stein/.test(p.m)),
        D
      ),
      gr = ST.slice().sort((a, b) => b.kg - a.kg),
      nSt = ST.reduce((s, e) => s + W.T.find(t => t.id === e.id).stueck, 0),
      Fs = folge();
    [gr[0], ...ST.filter(e => e !== gr[0]).slice(0, 2)].filter(Boolean).forEach((e, i) => {
      const n = hinaus(D, e.p.c[0], e.p.c[1]);
      Fs.bring(e.id, i % 2, [e.p.c[0], e.p.c[1], 0.08], n, e.kg > 25 ? 2 : null);
    });
    if (ST.length)
      W.schritt({
        phase: 'Ufer',
        titel: 'Steine setzen',
        was: `${nSt} Feldsteine: die großen an die Außenseiten der Bögen, halb in den Kies gedrückt, die kleinen dazwischen. Zwei, drei flache mitten ins Bett legen. Wo es eng wird, fließt das Wasser schneller und plätschert.`,
        achten: 'Kein Stein liegt auf der blanken Folie, unter den großen liegt ein Stück Vlies.',
        fehler: 'Beide Ufer gleichmäßig mit Steinen besetzen. Ein echter Bach hat eine steile und eine flache Seite.',
        sicher: RUECKEN,
        werkzeug: ['Schubkarre', 'Handschuhe', 'Vliesreste'],
        material: [`${nSt} Feldsteine`],
        pm: 20 + nSt * 5,
        setzt: ST.map(e => e.id),
        griffe: Fs.L,
      });
    const BA = W.wo(p => p.m === 'w_bach').sort((a, b) => a.c[0] - b.c[0]),
      TB = haufenweise(BA, 0, 5).map((q, i) => W.teil('wasser' + (i + 1), 'Wasser', q, { lager: 'schuett', kg: 60 }));
    W.schritt({
      phase: 'Wasser',
      titel: 'Wasser marsch',
      was: `Becken oder Teich füllen und die Pumpe anschalten. Eine Stunde laufen lassen und dem Wasser zusehen: Wo es über den Rand will, die Folie höher ziehen, wo es verschwindet, einen Stein umsetzen.`,
      achten: `Pumpe aus: Unten kommen rund ${Math.max(5, Math.round((I.flaeche * 30) / 5) * 5)} Liter zurück, so viel Platz muss das Becken haben.`,
      fehler: 'Den Rand gleich mit Erde zudecken. Erst wenn eine Stunde lang nichts entweicht, ist der Bach dicht.',
      sicher: 'Die Pumpe nie trocken laufen lassen und vor jedem Handgriff den Stecker ziehen.',
      werkzeug: ['Gartenschlauch', 'Gießkanne'],
      pm: 90,
      setzt: TB,
      griffe: folge()
        .g(2, 'giessen', yb(-hw * 0.6, -0.1), [0, 1], { teil: TB[0], dauer: 6 })
        .dann()
        .g(0, 'legen', yb(0, -0.05), [0, 1], { dauer: 5 })
        .g(1, 'schauen', yb(hw * 0.5, 0.1), [0, 1], { dauer: 6 }).L,
    });
    W.schritt({
      phase: 'Abschluss',
      titel: 'Ränder schließen, bepflanzen',
      was: 'Folie hinter den Steinen senkrecht hochstellen, eine Handbreit über dem Wasser abschneiden, von außen Boden und Soden dagegen. Den Schlauchgraben füllen. Sumpfdotterblume, Bachbunge und Farn an die flachen Stellen setzen.',
      achten: 'Nirgends berührt Erde oder Rasen das Wasser, sonst saugen sie den Bach leer.',
      fehler:
        'Die Pumpe im Winter draußen lassen. Vor dem ersten Frost herausnehmen und in einem Eimer Wasser frostfrei lagern.',
      werkzeug: ['Schere', 'Schaufel', 'Pflanzkelle', 'Schubkarre'],
      material: ['Uferpflanzen'],
      pm: 60 + V * 60,
      nimmt: [FR, SCH, PU, PF, H, So],
      griffe: folge()
        .g(0, 'schneiden', yb(-hw * 0.4, 0.1), [0, 1], { dauer: 5 })
        .g(3, 'schaufeln', [hw * 0.3, ys, 0], [0, 1], { dauer: 6 })
        .dann()
        .g(2, 'legen', yb(hw * 0.2, 0.1), [0, 1], { dauer: 5 }).L,
    });
    return W.plan('Bachlauf', [
      { text: `Rinne ${cm(M.tief)} tief, 5 bis 8 cm Kies darin, das Wasser 5 bis 10 cm tief.`, art: 'angenommen' },
      { text: `Pumpe: 1 000 bis 1 500 Liter in der Stunde je 10 cm Wasserbreite.`, art: 'angenommen' },
      { text: 'Gemeint ist ein künstlicher Lauf im Kreis, nicht der Bach am Grundstück.', art: 'angenommen' },
    ]);
  }
  // ---------------------------------------------------------------- the laws ----------------------------------------------------------------
  const beruehrt = (a, b, e) =>
    a[0] <= b[1] + e &&
    b[0] <= a[1] + e &&
    a[2] <= b[3] + e &&
    b[2] <= a[3] + e &&
    a[4] <= b[5] + e &&
    b[4] <= a[5] + e;
  const ARTEN = new Set(
    'holen tragen setzen halten schrauben haemmern saegen bohren messen wasserwaage graben schaufeln stampfen mischen giessen streichen abziehen legen klopfen schneiden schauen'.split(
      ' '
    )
  );
  function pruefe(W, B) {
    const F = [],
      T = new Map(W.teile.map(t => [t.id, t])),
      steht = new Map(),
      gesetzt = new Map();
    if (T.size !== W.teile.length) F.push('doppelte Teil-id');
    W.schritte.forEach((s, i) => {
      const tag = `Schritt ${i + 1} „${s.titel}“: `;
      if (s.nr !== i + 1) F.push(tag + 'Nummer');
      for (const k of ['phase', 'titel', 'was', 'achten']) if (!s[k]) F.push(tag + 'ohne ' + k);
      if (!s.werkzeug.length) F.push(tag + 'ohne Werkzeug');
      if (!s.griffe.length) F.push(tag + 'ohne Griff');
      if (!(s.minuten > 0) || !(s.leute >= 1 && s.leute <= 4)) F.push(tag + 'Zeit oder Leute');
      for (const g of s.griffe) {
        if (!ARTEN.has(g.art)) F.push(tag + 'Griff ' + g.art);
        if (!g.an.every(Number.isFinite) || Math.abs(Math.hypot(...g.n) - 1) > 1e-6) F.push(tag + 'Griff ohne Ort');
        if (!(g.wer >= 0 && g.wer <= 3) || g.wer === g.mit) F.push(tag + 'Griff von wem');
        if (g.teil) {
          const t = T.get(g.teil);
          if (!t) F.push(tag + 'Griff an unbekanntem Teil ' + g.teil);
          else if (
            ['tragen', 'setzen'].includes(g.art) &&
            g.mit == null &&
            ((t.kg > 25 && t.lager !== 'schuett') || (t.mass && t.mass[2] > 300))
          )
            F.push(tag + t.name + ' trägt einer allein: ' + t.kg + ' kg');
        }
      }
      // (what is taken away goes when the step ends; what is set stands on what stood before it)
      const neu = [];
      for (const id of s.setzt) {
        const t = T.get(id);
        if (!t) {
          F.push(tag + 'unbekanntes Teil ' + id);
          continue;
        }
        if (gesetzt.has(id)) F.push(tag + t.name + ' zum zweiten Mal gesetzt');
        gesetzt.set(id, i);
        const H = t.p.map(huelle);
        // piece by piece: every part of it touches the ground, what stands, or a part of the same piece that does
        const offen = H.map((h, k) => k),
          fest = [];
        let weiter = true;
        while (offen.length && weiter) {
          weiter = false;
          for (let k = offen.length - 1; k >= 0; k--) {
            const h = H[offen[k]];
            let ok = h[4] <= 0.03;
            if (!ok) for (const L of steht.values()) if ((ok = L.some(q => beruehrt(h, q, 0.03)))) break;
            if (!ok) ok = fest.some(q => beruehrt(h, q, 0.03));
            if (ok) {
              fest.push(h);
              offen.splice(k, 1);
              weiter = true;
            }
          }
        }
        if (offen.length) F.push(tag + t.name + ' schwebt (' + H[offen[0]].map(v => v.toFixed(2)).join(' ') + ')');
        steht.set(id, H);
        neu.push(id);
      }
      for (const id of s.nimmt) {
        const t = T.get(id);
        if (!t || !steht.has(id)) F.push(tag + 'nimmt, was nicht steht: ' + id);
        else if (!t.hilf) F.push(tag + 'nimmt ein bleibendes Teil: ' + t.name);
        steht.delete(id);
      }
    });
    const bleibt = new Map();
    for (const t of W.teile) {
      if (!gesetzt.has(t.id)) F.push('nie gesetzt: ' + t.name);
      if (t.hilf) {
        if (steht.has(t.id)) F.push('Hilfsteil bleibt stehen: ' + t.name);
      } else for (const p of t.p) bleibt.set(p, (bleibt.get(p) || 0) + 1);
    }
    // a part of the drawing set in pieces: they lie inside it and fill it
    const inh = p =>
        p.t === 'plane'
          ? (p.a[1] - p.a[0]) * (p.a[3] - p.a[2])
          : p.t === 'box'
            ? (p.a[1] - p.a[0]) * (p.a[3] - p.a[2]) * (p.a[5] - p.a[4])
            : 0,
      ersetzt = new Set();
    for (const [i, L] of W.geteilt || []) {
      const von = B.parts[i],
        k = von && huelle(von),
        drin = p => huelle(p).every((v, j) => (j % 2 ? v <= k[j] + 0.002 : v >= k[j] - 0.002)),
        Q = L.flatMap(id => (T.get(id) ? T.get(id).p : [])).filter(
          p => von && p.m === von.m && !B.parts.includes(p) && drin(p)
        );
      if (!von || Math.abs(Q.reduce((s, p) => s + inh(p), 0) / inh(von) - 1) > 0.09)
        F.push('Teil ' + i + ' ist nicht vollständig aufgeteilt');
      ersetzt.add(von);
      for (const p of Q) bleibt.delete(p);
    }
    let fehlt = 0;
    for (const p of B.parts) if (bleibt.get(p) !== (ersetzt.has(p) ? undefined : 1)) fehlt++;
    if (fehlt || bleibt.size !== B.parts.length - ersetzt.size)
      F.push(`die Teile sind nicht der fertige Bau: ${fehlt} von ${B.parts.length} fehlen, ${bleibt.size} im Plan`);
    return F;
  }
  // ---------------------------------------------------------------- which types ----------------------------------------------------------------
  const PLAENE = {
    trockenmauer: B => (B.o.bauart === 'stuetz' ? terrasse(B) : trockenmauer(B)),
    hangterrasse: terrasse,
    kies: kiesflaeche,
    platten: plattenflaeche,
    holzdeck,
    hochbeet,
    teich,
    'teich-rund': teich,
    'teich-lang': teich,
    teichfrei: teich,
    wasserlauf: bachlauf,
  };
  const hat = typ => !!PLAENE[typ];
  const plan = B => (B && PLAENE[B.typ] ? PLAENE[B.typ](B) : null);
  return { hat, plan, pruefe, karren, PLAENE, seiteWk };
})();
if (typeof window !== 'undefined') window.GBGELWERK = GBGELWERK;
