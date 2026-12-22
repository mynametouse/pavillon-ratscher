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
        return {
          v: 1,
          typ: B.typ,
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
      Q = L.map(p => ({ p, u: mitte([p]).c[achse] + (p.t === 'stein' && huelle(p)[4] > unten + 0.045 ? 0.15 : 0) })).sort(
        (a, b) => a.u - b.u
      ),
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
      gr = grube(
        W,
        'graben',
        Gr.map(q => [q[0], q[1], q[2], q[3]]),
        tief
      ),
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
      setzt: [gr, Ha],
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
        nimmt: [erst ? fl : null, L[L.length - 1].i >= Math.floor(nL / 2) && !W.weg ? ((W.weg = 1), Ha) : null],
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
      const Q = reihenweise(bel, 0.44, 42)
        .map((q, j) => ({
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
    let fehlt = 0;
    for (const p of B.parts) if (bleibt.get(p) !== 1) fehlt++;
    if (fehlt || bleibt.size !== B.parts.length)
      F.push(`die Teile sind nicht der fertige Bau: ${fehlt} von ${B.parts.length} fehlen, ${bleibt.size} im Plan`);
    return F;
  }
  // ---------------------------------------------------------------- which types ----------------------------------------------------------------
  const PLAENE = {
    trockenmauer: B => (B.o.bauart === 'stuetz' ? terrasse(B) : trockenmauer(B)),
    hangterrasse: terrasse,
  };
  const hat = typ => !!PLAENE[typ];
  const plan = B => (B && PLAENE[B.typ] ? PLAENE[B.typ](B) : null);
  return { hat, plan, pruefe, karren, PLAENE, seiteWk };
})();
if (typeof window !== 'undefined') window.GBGELWERK = GBGELWERK;
