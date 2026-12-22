// ===================== echt-bauen baukasten 1: building freely from real parts – the parts, how they touch, what they look like (GBFREI, pure) =====================
// Falko, 22.12.2026: crazy and original things that are in no catalogue, „aus Teilen bauen: Balken, Steine, Erde, Wasser, Seile und Glas
// frei zusammensetzen“ – with strict physics. A free building is one planned thing (type 'frei') with a list of parts in its own frame (x
// along the front, y to the front, z up from the ground, metres), so saving, undo, moving, cost and lists come by themselves.
//   part = { i: id, k: kind (ARTEN), a: [x, y, z], b: [x, y, z], q: [width, height] in cm, r: turn about its axis in degrees, v: variant,
//            s: sag of a rope in m }
// Every part is a body along the line a → b. A bar (post, beam, brace, board, round pole): the line is its middle; standing, q[0] lies
// along x and q[1] along y, turned by r. An area (deck, sheet, roof, glass): a → b is the way its boards or rafters run, q[0] its width,
// q[1] its thickness. A block (footing, stone): a is the middle of its foot, b of its top. Things made of several timbers (stairs, ladder,
// railing, hanging walkway) run along a line too: see kaesten and koerper below.
//   norm(L)            the list checked and cleaned (what is stored)            huelle(L)       bounding box
//   kaesten(p)         the part as oriented boxes: for touching and for picking kontakte(L, o)  who touches whom, where, how wide
//   koerper(K, p, N)   the parts of GBBAU the 3D model draws: box, prism, pipe, ball, and the shared 'stab' for whatever lies askew
//   baue(K, T0, o)     what GBBAU.build returns                                 text helpers: titel(p), mass(p)
// The calculation (gb_frei_statik.js), snapping (gb_frei_rast.js), the step-by-step plan (gb_frei_werk.js) and the examples
// (gb_frei_beispiele.js) stand on this module; it imports nothing.
export const GBFREI = (() => {
  // ---------------------------------------------------------------- vectors ----------------------------------------------------------------
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len = a => Math.hypot(a[0], a[1], a[2]),
    eins = a => {
      const l = len(a) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    },
    mitte = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
    lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const mm = v => Math.round(v * 1000) / 1000 + 0,
    klemm = (v, a, b) => Math.max(a, Math.min(b, v));
  const de = (v, n = 2) =>
    (+v)
      .toFixed(n)
      .replace(/(\.\d*?)0+$/, '$1')
      .replace(/\.$/, '')
      .replace('.', ',');
  // ---------------------------------------------------------------- the kinds ----------------------------------------------------------------
  // form: 'stab' a bar · 'flaeche' an area · 'block' · 'seil' · 'bau' (made of several timbers); Q: the sections offered (cm; an area:
  // its thicknesses), q: the one it starts with; lang: [least, most, usual length m]; rho: kg/m³; ph: its building phase; geh: one walks on it
  const ARTEN = {
    fundament: {
      name: 'Fundament',
      viele: 'Fundamente',
      der: 'das',
      form: 'block',
      ph: 1,
      q: [40, 40],
      Q: [
        [30, 30],
        [40, 40],
        [50, 50],
        [60, 60],
        [80, 80],
      ],
      lang: [0.05, 1.2, 0.8],
      rho: 2400,
      m: 'beton',
      V: [
        ['punkt', 'Punktfundament (Beton, 80 cm tief)'],
        ['platte', 'Gehwegplatte im Kiesbett'],
      ],
      text: 'Beton bis unter den Frost, oben ein Stützenfuß aus Stahl: Holz steht nie in der Erde.',
    },
    pfosten: {
      name: 'Pfosten',
      viele: 'Pfosten',
      der: 'der',
      form: 'stab',
      ph: 2,
      q: [10, 10],
      Q: [
        [8, 8],
        [10, 10],
        [12, 12],
        [14, 14],
        [16, 16],
        [20, 20],
      ],
      lang: [0.1, 7, 2.2],
      rho: 500,
      m: 'holz',
      text: 'Steht auf einem Fundament, einem Stein oder einem Balken.',
    },
    balken: {
      name: 'Balken',
      viele: 'Balken',
      der: 'der',
      form: 'stab',
      ph: 2,
      q: [8, 16],
      Q: [
        [6, 12],
        [8, 12],
        [8, 16],
        [8, 20],
        [10, 20],
        [12, 20],
        [12, 24],
        [14, 28],
        [16, 32],
      ],
      lang: [0.2, 8, 3],
      rho: 500,
      m: 'holz',
      text: 'Liegt hochkant auf Pfosten oder anderen Balken und trägt.',
    },
    strebe: {
      name: 'Strebe',
      viele: 'Streben',
      der: 'die',
      form: 'stab',
      ph: 2,
      q: [8, 8],
      Q: [
        [6, 8],
        [8, 8],
        [8, 10],
        [10, 10],
        [10, 12],
      ],
      lang: [0.2, 5, 0.85],
      rho: 500,
      m: 'holz',
      text: 'Schräg zwischen Pfosten und Balken: erst sie macht den Bau steif.',
    },
    rund: {
      name: 'Rundholz',
      viele: 'Rundhölzer',
      der: 'das',
      form: 'stab',
      ph: 2,
      rund: true,
      q: [12, 12],
      Q: [
        [6, 6],
        [8, 8],
        [10, 10],
        [12, 12],
        [14, 14],
        [16, 16],
        [20, 20],
      ],
      lang: [0.2, 8, 3],
      rho: 550,
      m: 'scheit',
      text: 'Ein geschälter Stamm: stehend, liegend oder schräg angelehnt.',
    },
    brett: {
      name: 'Brett',
      viele: 'Bretter',
      der: 'das',
      form: 'stab',
      ph: 3,
      q: [14, 2.8],
      Q: [
        [10, 2.4],
        [14, 2.8],
        [16, 4],
        [20, 5],
        [30, 5],
      ],
      lang: [0.2, 6, 2],
      rho: 500,
      m: 'moebel',
      geh: true,
      text: 'Ein einzelnes Brett oder eine Bohle: flach zum Gehen und Sitzen, hochkant als Riegel.',
    },
    dielen: {
      name: 'Dielenbelag',
      viele: 'Dielenbeläge',
      der: 'der',
      form: 'flaeche',
      ph: 3,
      q: [200, 2.8],
      D: [2.4, 2.8, 4, 5],
      lang: [0.3, 6, 2],
      rho: 500,
      m: 'moebel',
      geh: true,
      text: 'Dielen mit Fuge auf Balken: die Fläche, auf der man steht.',
    },
    platte: {
      name: 'Platte',
      viele: 'Platten',
      der: 'die',
      form: 'flaeche',
      ph: 3,
      q: [125, 2.2],
      D: [1.5, 1.8, 2.2, 2.7],
      lang: [0.2, 5, 2.5],
      rho: 620,
      m: 'fassH',
      geh: true,
      text: 'Holzplatte: liegend als Boden, stehend als Wand – festgeschraubt steift sie aus.',
    },
    dach: {
      name: 'Dachfläche',
      viele: 'Dachflächen',
      der: 'die',
      form: 'flaeche',
      ph: 4,
      q: [300, 12],
      D: [10, 12, 14, 16, 20],
      lang: [0.6, 7, 3],
      rho: 500,
      m: 'holz',
      V: [
        ['pappe', 'Bretter und Dachpappe'],
        ['blech', 'Bretter und Blech'],
        ['steg', 'Stegplatten'],
      ],
      text: 'Sparren mit Schalung und Deckung in einem Stück, liegt auf zwei Balken.',
    },
    glas: {
      name: 'Glasscheibe',
      viele: 'Glasscheiben',
      der: 'die',
      form: 'flaeche',
      ph: 4,
      q: [80, 0.8],
      D: [0.6, 0.8, 1, 1.2],
      lang: [0.2, 3, 1.2],
      rho: 2500,
      m: 'glas',
      V: [
        ['vsg', 'Verbundsicherheitsglas (VSG)'],
        ['float', 'einfaches Glas, alter Fensterflügel'],
      ],
      text: 'Stehend als Windschutz, über dem Kopf nur als Verbundsicherheitsglas.',
    },
    stein: {
      name: 'Stein',
      viele: 'Steine',
      der: 'der',
      form: 'block',
      ph: 1,
      q: [40, 30],
      Q: [
        [30, 20],
        [40, 30],
        [50, 30],
        [60, 40],
        [80, 50],
      ],
      lang: [0.05, 1.2, 0.2],
      rho: 2600,
      m: 'platte',
      V: [
        ['quader', 'behauener Quader'],
        ['feld', 'Feldstein, Findling'],
      ],
      text: 'Liegt durch sein Gewicht: auf dem Boden, gestapelt, als Auflager.',
    },
    seil: {
      name: 'Seil',
      viele: 'Seile',
      der: 'das',
      form: 'seil',
      ph: 5,
      q: [1.2, 1.2],
      Q: [
        [0.8, 0.8],
        [1, 1],
        [1.2, 1.2],
        [1.6, 1.6],
        [2, 2],
        [2.4, 2.4],
      ],
      lang: [0.2, 20, 3],
      rho: 7850,
      m: 'stahl',
      V: [
        ['stahl', 'Stahlseil'],
        ['tau', 'Tau (Polypropylen, Hanf-Farbe)'],
      ],
      text: 'Zieht, kann aber nicht drücken: zum Abspannen, Aufhängen, als Handlauf.',
    },
    gelaender: {
      name: 'Geländer',
      viele: 'Geländer',
      der: 'das',
      form: 'bau',
      ph: 5,
      q: [8, 100],
      Q: [
        [8, 90],
        [8, 100],
        [8, 110],
      ],
      lang: [0.4, 8, 2],
      rho: 60,
      m: 'moebel',
      V: [
        ['staebe', 'senkrechte Stäbe'],
        ['bretter', 'waagerechte Bretter'],
        ['seile', 'Seile'],
      ],
      text: 'Ab einem Meter Höhe nötig: Pfosten, Handlauf, senkrechte Stäbe.',
    },
    treppe: {
      name: 'Treppe',
      viele: 'Treppen',
      der: 'die',
      form: 'bau',
      ph: 5,
      q: [80, 24],
      Q: [
        [60, 24],
        [80, 24],
        [100, 24],
      ],
      lang: [0.3, 6, 2],
      rho: 120,
      m: 'holz',
      geh: true,
      text: 'Zwei Wangen mit Stufen: unten auf festem Grund, oben an die Kante geschraubt.',
    },
    leiter: {
      name: 'Leiter',
      viele: 'Leitern',
      der: 'die',
      form: 'bau',
      ph: 5,
      q: [45, 8],
      Q: [
        [40, 8],
        [45, 8],
        [50, 8],
      ],
      lang: [0.6, 5, 2.4],
      rho: 60,
      m: 'holz',
      geh: true,
      text: 'Steil angelehnt, oben festgeschraubt, die Holme einen Meter über die Kante.',
    },
    haengesteg: {
      name: 'Hängesteg',
      viele: 'Hängestege',
      der: 'der',
      form: 'seil',
      ph: 5,
      q: [80, 1.6],
      Q: [
        [60, 1.2],
        [60, 1.6],
        [80, 1.6],
        [80, 2],
        [100, 2],
        [100, 2.4],
      ],
      lang: [1.5, 14, 6],
      rho: 500,
      m: 'moebel',
      geh: true,
      text: 'Bretter auf zwei Tragseilen mit Handseilen: hängt durch und zieht kräftig an beiden Enden.',
    },
    erde: {
      name: 'Erde',
      viele: 'Erdhügel',
      der: 'die',
      form: 'block',
      ph: 1,
      q: [120, 120],
      Q: [
        [80, 80],
        [120, 120],
        [160, 120],
        [200, 200],
        [300, 200],
      ],
      lang: [0.1, 1.5, 0.4],
      rho: 1700,
      m: 'erde',
      V: [
        ['huegel', 'geschüttet, mit Böschung'],
        ['kasten', 'eingefasst (zwischen Brettern oder Steinen)'],
      ],
      text: 'Schwer und nie steiler als ihre Böschung – es sei denn, etwas hält sie.',
    },
    wasser: {
      name: 'Wasser',
      viele: 'Wasserflächen',
      der: 'das',
      form: 'block',
      ph: 6,
      q: [100, 100],
      Q: [
        [60, 60],
        [100, 100],
        [150, 100],
        [200, 150],
      ],
      lang: [0.05, 1, 0.25],
      rho: 1000,
      m: 'wasser',
      text: 'Bleibt nur, wo ein Becken es hält: ringsum und darunter dicht.',
    },
  };
  const KINDS = Object.keys(ARTEN),
    MAX = 220; // parts of one building
  // what can stand on something, lie on it, be screwed to it
  const istStab = p => ARTEN[p.k].form === 'stab',
    istFlaeche = p => ARTEN[p.k].form === 'flaeche',
    istBlock = p => ARTEN[p.k].form === 'block';
  // ---------------------------------------------------------------- the list, checked ----------------------------------------------------------------
  function eines(e, ids) {
    const A = e && typeof e === 'object' ? ARTEN[e.k] : null;
    if (!A) return null;
    const pt = q =>
      Array.isArray(q) && q.length === 3 && q.every(Number.isFinite)
        ? [mm(klemm(q[0], -30, 30)), mm(klemm(q[1], -30, 30)), mm(klemm(q[2], -3, 14))]
        : null;
    const a = pt(e.a),
      b = pt(e.b);
    if (!a || !b) return null;
    const L = len(sub(b, a));
    if (L < 0.03 || L > A.lang[1] * 1.6 + 0.01) return null;
    const cm = (v, d, lo, hi) => (Number.isFinite(v) ? Math.round(klemm(v, lo, hi) * 10) / 10 : d);
    const q = Array.isArray(e.q) ? e.q : [],
      fl = A.form === 'flaeche';
    let i = Number.isInteger(e.i) && e.i > 0 && e.i < 1e6 && !ids.has(e.i) ? e.i : 0;
    if (!i) for (i = 1; ids.has(i);) i++;
    ids.add(i);
    const r = {
      i,
      k: e.k,
      a,
      b,
      q: [cm(q[0], A.q[0], fl ? 10 : 0.5, fl ? 700 : A.form === 'block' ? 400 : 120), cm(q[1], A.q[1], 0.4, 400)],
    };
    if (A.rund || (A.form === 'seil' && e.k === 'seil')) r.q[1] = r.q[0];
    if (Number.isFinite(e.r) && Math.round(e.r) % 360 !== 0)
      r.r = ((((Math.round(e.r * 10) / 10) % 360) + 540) % 360) - 180;
    if (A.V) r.v = A.V.some(v => v[0] === e.v) ? e.v : A.V[0][0];
    if (A.form === 'seil') {
      const s = Number.isFinite(e.s) ? klemm(e.s, 0, L * 0.4) : e.k === 'haengesteg' ? L / 10 : 0;
      r.s = e.k === 'haengesteg' ? Math.max(mm(s), mm(L * 0.04)) : mm(s);
    }
    return r;
  }
  function norm(L) {
    const ids = new Set(),
      out = [];
    for (const e of Array.isArray(L) ? L.slice(0, MAX) : []) {
      const p = eines(e, ids);
      if (p) out.push(p);
    }
    return out;
  }
  const frei = L => L.reduce((m, p) => Math.max(m, p.i), 0) + 1;
  // a new part of a kind with its usual section
  function neu(k, a, b, o = {}) {
    const A = ARTEN[k];
    return eines(Object.assign({ k, a, b, q: A.q.slice() }, o), new Set());
  }
  // ---------------------------------------------------------------- a part's own frame ----------------------------------------------------------------
  // u along the line, v across (lying: level), w = u × v (lying: up)
  function rahmen(p) {
    const d = sub(p.b, p.a),
      L = len(d) || 1e-6,
      u = mul(d, 1 / L);
    let v = Math.abs(u[2]) > 0.9995 ? [1, 0, 0] : eins(cross([0, 0, 1], u)),
      w = cross(u, v);
    if (p.r) {
      const c = Math.cos((p.r * Math.PI) / 180),
        s = Math.sin((p.r * Math.PI) / 180),
        v0 = v,
        w0 = w;
      v = add(mul(v0, c), mul(w0, s));
      w = sub(mul(w0, c), mul(v0, s));
    }
    return { a: p.a, u, v, w, L };
  }
  const steht = p => Math.abs(rahmen(p).u[2]) > 0.94, // closer than 20° to plumb
    liegt = p => Math.abs(rahmen(p).u[2]) < 0.35; // flatter than 20°
  // the sag of a rope at the share t of its way (a parabola)
  const durchhang = (p, t) => 4 * (p.s || 0) * t * (1 - t);
  const seilPunkt = (p, t) => {
    const q = lerp(p.a, p.b, t);
    q[2] -= durchhang(p, t);
    return q;
  };
  // the part as oriented boxes { c, u, v, w, hu, hv, hw, zu } – zu: 'k' touches others and is picked, 'f' only touches (feet and heads of
  // things made of several timbers), 'g' only picked
  const KC = new WeakMap();
  function kaesten(p) {
    let K = KC.get(p);
    if (K) return K;
    const R = rahmen(p),
      A = ARTEN[p.k],
      hb = p.q[0] / 200,
      hh = p.q[1] / 200,
      box = (c, u, v, w, hu, hv, hw, zu) => ({ c, u, v, w, hu, hv, hw, zu });
    if (A.form === 'stab' || A.form === 'flaeche' || A.form === 'block')
      K = [box(mitte(p.a, p.b), R.u, R.v, R.w, R.L / 2, hb, hh, 'k')];
    else if (p.k === 'gelaender') {
      const H = p.q[1] / 100;
      K = [box(add(mitte(p.a, p.b), mul(R.w, H / 2)), R.u, R.v, R.w, R.L / 2, hb, H / 2, 'k')];
    } else if (p.k === 'treppe') {
      const T = treppenMass(p),
        z = [0, 0, 1];
      K = [
        box(add(p.a, add(mul(T.u, 0.12), [0, 0, 0.01])), T.u, T.v, z, 0.12, hb, 0.01, 'f'),
        box(add(p.b, add(mul(T.u, -0.02), [0, 0, -0.14])), T.u, T.v, z, 0.02, hb, 0.1, 'f'),
        box(add(mitte(p.a, p.b), mul(R.w, -0.1)), R.u, R.v, R.w, R.L / 2, hb, 0.14, 'g'),
      ];
    } else if (p.k === 'leiter') {
      K = [
        box(p.a, R.u, R.v, R.w, 0.03, hb, 0.04, 'f'),
        box(p.b, R.u, R.v, R.w, 0.06, hb, 0.05, 'f'),
        box(add(mitte(p.a, p.b), mul(R.u, 0.45)), R.u, R.v, R.w, R.L / 2 + 0.45, hb, 0.05, 'g'),
      ];
    } else {
      // ropes and the hanging walkway: their ends touch, their way (in pieces along the sag) is picked and carries boards
      const steg = p.k === 'haengesteg',
        n = p.s > 0.001 ? Math.max(4, Math.min(16, Math.round(R.L / 0.5))) : 1,
        dick = steg ? 0.05 : Math.max(0.015, hb),
        breit = steg ? hb : Math.max(0.015, hb),
        ende = steg ? 0.06 : 0.03;
      K = [
        box(p.a, R.u, R.v, R.w, ende, breit, steg ? 0.08 : 0.03, 'f'),
        box(p.b, R.u, R.v, R.w, ende, breit, steg ? 0.08 : 0.03, 'f'),
      ];
      for (let i = 0; i < n; i++) {
        const q0 = seilPunkt(p, i / n),
          q1 = seilPunkt(p, (i + 1) / n),
          S = rahmen({ a: q0, b: q1 });
        K.push(box(mitte(q0, q1), S.u, S.v, S.w, S.L / 2, breit, dick, steg ? 'g' : 'k'));
      }
    }
    KC.set(p, K);
    return K;
  }
  // stairs: n rises between the ground and the edge (the last one onto the edge itself), how deep a tread goes
  function treppenMass(p) {
    const dx = p.b[0] - p.a[0],
      dy = p.b[1] - p.a[1],
      lauf = Math.hypot(dx, dy),
      H = Math.max(0.05, p.b[2] - p.a[2]),
      n = Math.max(1, Math.round(H / 0.18)),
      u = lauf > 0.01 ? [dx / lauf, dy / lauf, 0] : [1, 0, 0];
    return { u, v: [-u[1], u[0], 0], lauf, H, n, st: H / n, au: lauf / n };
  }
  // ---------------------------------------------------------------- touching ----------------------------------------------------------------
  const achsen = B => [B.u, B.v, B.w],
    halbe = B => [B.hu, B.hv, B.hw];
  const reicht = (B, n) => B.hu * Math.abs(dot(B.u, n)) + B.hv * Math.abs(dot(B.v, n)) + B.hw * Math.abs(dot(B.w, n));
  const EX = [1, 0, 0],
    EY = [0, 1, 0],
    EZ = [0, 0, 1];
  function aabb(B) {
    const x = reicht(B, EX),
      y = reicht(B, EY),
      z = reicht(B, EZ);
    return [B.c[0] - x, B.c[0] + x, B.c[1] - y, B.c[1] + y, B.c[2] - z, B.c[2] + z];
  }
  // the faces of a box made larger by g on every side, as polygons
  function flaechen(B, g) {
    const A = achsen(B),
      h = halbe(B).map(v => v + g),
      out = [];
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3,
        k = (i + 2) % 3;
      for (const s of [-1, 1]) {
        const c = add(B.c, mul(A[i], s * h[i])),
          e = mul(A[j], h[j]),
          f = mul(A[k], h[k]);
        out.push([add(add(c, e), f), add(sub(c, e), f), sub(sub(c, e), f), sub(add(c, e), f)]);
      }
    }
    return out;
  }
  function schneide(poly, n, d) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i],
        q = poly[(i + 1) % poly.length],
        a = dot(p, n) - d,
        b = dot(q, n) - d;
      if (a <= 0) out.push(p);
      if ((a < 0 && b > 0) || (a > 0 && b < 0)) out.push(lerp(p, q, a / (a - b)));
    }
    return out;
  }
  function inBox(poly, B, g) {
    const A = achsen(B),
      h = halbe(B);
    let P = poly;
    for (let i = 0; i < 3 && P.length; i++) {
      const m = dot(B.c, A[i]);
      P = schneide(P, A[i], m + h[i] + g);
      if (P.length) P = schneide(P, mul(A[i], -1), -(m - h[i] - g));
    }
    return P;
  }
  // two boxes: null, or { n: from A to B, tief: how far they overlap along n (negative: the gap), c, e1, e2, a, b: the patch where they
  // touch, a × b m along e1 and e2 }
  function beruehrung(A, B, tol = 0.015) {
    const d = sub(B.c, A.c),
      AA = achsen(A),
      BA = achsen(B);
    let best = null;
    const test = (n, bias) => {
      const s = dot(d, n),
        t = reicht(A, n) + reicht(B, n) - Math.abs(s);
      if (t < -tol) return false;
      if (!best || t + bias < best.t + best.bias) best = { t, bias, n: s >= 0 ? n : mul(n, -1) };
      return true;
    };
    for (const n of AA) if (!test(n, 0)) return null;
    for (const n of BA) if (!test(n, 1e-6)) return null;
    for (const p of AA)
      for (const q of BA) {
        const c = cross(p, q),
          l = len(c);
        if (l > 0.12 && !test(mul(c, 1 / l), 0.012)) return null;
      }
    const g = tol / 2 + 0.0005,
      P = [];
    for (const f of flaechen(A, g)) for (const q of inBox(f, B, g)) P.push(q);
    for (const f of flaechen(B, g)) for (const q of inBox(f, A, g)) P.push(q);
    const n = best.n;
    if (!P.length) return null;
    let pat = null;
    for (const x of [...AA, ...BA]) {
      const y = sub(x, mul(n, dot(x, n)));
      if (len(y) < 0.3) continue;
      const e1 = eins(y),
        e2 = cross(n, e1);
      let a0 = 1e9,
        a1 = -1e9,
        b0 = 1e9,
        b1 = -1e9;
      for (const q of P) {
        const s = dot(q, e1),
          t = dot(q, e2);
        if (s < a0) a0 = s;
        if (s > a1) a1 = s;
        if (t < b0) b0 = t;
        if (t > b1) b1 = t;
      }
      const F = (a1 - a0) * (b1 - b0);
      if (!pat || F < pat.F - 1e-9) pat = { F, e1, e2, a0, a1, b0, b1 };
    }
    if (!pat) return null;
    let c0 = 1e9,
      c1 = -1e9;
    for (const q of P) {
      const s = dot(q, n);
      if (s < c0) c0 = s;
      if (s > c1) c1 = s;
    }
    const c = add(add(mul(pat.e1, (pat.a0 + pat.a1) / 2), mul(pat.e2, (pat.b0 + pat.b1) / 2)), mul(n, (c0 + c1) / 2));
    return {
      n,
      tief: best.t,
      c,
      e1: pat.e1,
      e2: pat.e2,
      a: Math.max(0.005, pat.a1 - pat.a0 - 2 * g),
      b: Math.max(0.005, pat.b1 - pat.b0 - 2 * g),
    };
  }
  // who touches whom: { K: [{ p, q, n: from p to q, c, e1, e2, a, b, tief }], an: Map id → its contacts, boden: Map id → { z } what stands
  // in or on the ground }. o.boden(x, y): the ground's height in the building's frame (without it: level at 0)
  function kontakte(L, o = {}) {
    const grund = o.boden || (() => 0),
      B = L.map(p => ({ p, K: kaesten(p).filter(k => k.zu !== 'g'), A: null }));
    for (const e of B) e.A = e.K.map(aabb);
    const K = [],
      an = new Map(L.map(p => [p.i, []])),
      boden = new Map(),
      t = 0.016;
    for (let i = 0; i < B.length; i++)
      for (let j = i + 1; j < B.length; j++) {
        // (two pieces of one rope chain never meet here: a part does not touch itself)
        for (let x = 0; x < B[i].K.length; x++)
          for (let y = 0; y < B[j].K.length; y++) {
            const a = B[i].A[x],
              b = B[j].A[y];
            if (a[0] > b[1] + t || b[0] > a[1] + t || a[2] > b[3] + t || b[2] > a[3] + t) continue;
            if (a[4] > b[5] + t || b[4] > a[5] + t) continue;
            const r = beruehrung(B[i].K[x], B[j].K[y]);
            if (!r) continue;
            const e = Object.assign({ p: B[i].p.i, q: B[j].p.i, kp: x, kq: y }, r);
            K.push(e);
            an.get(e.p).push(e);
            an.get(e.q).push(e);
          }
      }
    for (const e of B) {
      const A = ARTEN[e.p.k];
      let z = null;
      e.K.forEach((k, x) => {
        const g = grund(k.c[0], k.c[1]),
          u = e.A[x][4];
        // a footing stands in the ground, everything else on it (2 cm; a post pushed in deeper stands in the earth)
        if (u <= g + 0.02 && e.A[x][5] > g - 0.3 && (A.form !== 'seil' || k.zu === 'f'))
          if (!z || u < z.u) z = { u, z: g, x };
      });
      if (z) boden.set(e.p.i, z);
    }
    return { K, an, boden };
  }
  // the other part of a contact, and the contact's normal pointing away from part i
  const andere = (e, i) => (e.p === i ? e.q : e.p),
    weg = (e, i) => (e.p === i ? e.n : mul(e.n, -1));
  // what hangs together with the ground: the ids that have a way down (over anything that touches)
  function getragen(L, K) {
    const ok = new Set(K.boden.keys()),
      Q = [...ok];
    while (Q.length) {
      const i = Q.pop();
      for (const e of K.an.get(i) || []) {
        const j = andere(e, i);
        if (!ok.has(j)) {
          ok.add(j);
          Q.push(j);
        }
      }
    }
    return ok;
  }
  // ---------------------------------------------------------------- weight ----------------------------------------------------------------
  const BRETT = 0.14, // a deck board's width …
    FUGE = 0.006; // … and the gap
  const SPAR = 0.7; // rafters of a roof area: at most this far apart
  const dielenZahl = p => Math.max(1, Math.round((p.q[0] / 100 + FUGE) / (BRETT + FUGE))),
    sparrenZahl = p => Math.max(2, Math.ceil(p.q[0] / 100 / SPAR - 0.01) + 1);
  function volumen(p) {
    const L = len(sub(p.b, p.a)),
      A = ARTEN[p.k];
    if (A.rund || p.k === 'seil') return (Math.PI / 4) * (p.q[0] / 100) ** 2 * L;
    if (p.k === 'erde' && p.v !== 'kasten') {
      const w = p.q[0] / 100,
        d = p.q[1] / 100,
        e = Math.min(L, w / 2.2, d / 2.2);
      return L * ((w - e) * (d - e));
    }
    return (p.q[0] / 100) * (p.q[1] / 100) * L;
  }
  function kg(p) {
    const L = len(sub(p.b, p.a)),
      A = ARTEN[p.k];
    if (p.k === 'dach') {
      const n = sparrenZahl(p),
        F = (p.q[0] / 100) * L;
      return n * 0.06 * (p.q[1] / 100) * L * 500 + F * (p.v === 'steg' ? 3 : 0.024 * 500 + (p.v === 'blech' ? 7 : 6));
    }
    if (p.k === 'seil') return volumen(p) * (p.v === 'tau' ? 900 : 4400);
    if (p.k === 'gelaender') return L * (p.v === 'seile' ? 12 : 22);
    if (p.k === 'treppe')
      return 2 * 0.05 * 0.24 * (L + 0.2) * 500 + treppenMass(p).n * 0.045 * 0.27 * (p.q[0] / 100) * 500;
    if (p.k === 'leiter') return (L + 0.9) * 0.04 * 0.08 * 2 * 500 + (L / 0.28) * 0.45;
    if (p.k === 'haengesteg') return L * ((p.q[0] / 100) * 0.04 * 500 * 0.95 + 3);
    return volumen(p) * A.rho;
  }
  // ---------------------------------------------------------------- the bodies ----------------------------------------------------------------
  // where the end of a bar meets another part's face askew the bar is cut to that face, as a carpenter does: { n, d } a plane, or null
  function schnittEbene(p, ende, N) {
    if (!N || !N.K) return null;
    const P = ende ? p.b : p.a,
      R = rahmen(p),
      u = ende ? R.u : mul(R.u, -1);
    let best = null;
    for (const e of N.K.an.get(p.i) || []) {
      const j = andere(e, p.i),
        q = N.by.get(j);
      if (!q || (ARTEN[q.k].form !== 'stab' && ARTEN[q.k].form !== 'block' && ARTEN[q.k].form !== 'flaeche')) continue;
      for (const B of kaesten(q)) {
        // the face of the other part nearest to the end's middle, looking towards the bar
        const A = achsen(B),
          h = halbe(B),
          d = sub(P, B.c);
        for (let i = 0; i < 3; i++) {
          const s = dot(d, A[i]),
            sg = s >= 0 ? 1 : -1,
            ab = Math.abs(s) - h[i],
            n = mul(A[i], sg),
            c = -dot(n, u);
          // (the end's middle on the face, inside the face's outline, the bar running into it)
          if (Math.abs(ab) > 0.012 || c < 0.25) continue;
          const j1 = (i + 1) % 3,
            j2 = (i + 2) % 3;
          if (Math.abs(dot(d, A[j1])) > h[j1] + 0.03 || Math.abs(dot(d, A[j2])) > h[j2] + 0.03) continue;
          if (!best || c > best.c) best = { c, n, d: dot(B.c, n) + h[i] };
        }
      }
    }
    if (!best && N.K.boden.has(p.i) && P[2] < N.K.boden.get(p.i).z + 0.03 && Math.abs(u[2]) > 0.25)
      best = { c: -u[2], n: [0, 0, 1], d: N.K.boden.get(p.i).z };
    return best && best.c < 0.9995 ? best : null;
  }
  // the four corners of a bar's end, moved along the bar onto the cutting plane
  function ecken(p, R, ende, E, hb, hh) {
    const P = ende ? p.b : p.a,
      out = [],
      m = 4 * Math.max(hb, hh);
    for (let i = 0; i < 4; i++) {
      let q = add(add(P, mul(R.v, i === 0 || i === 3 ? -hb : hb)), mul(R.w, i < 2 ? -hh : hh));
      if (E) q = add(q, mul(R.u, klemm((E.d - dot(q, E.n)) / dot(R.u, E.n), -m, m)));
      out.push(q);
    }
    return out;
  }
  const gerade = v => Math.abs(v) < 1e-6 || Math.abs(Math.abs(v) - 1) < 1e-6,
    mm4 = v => Math.round(v * 1e4) / 1e4 + 0;
  // one timber from p.a to p.b: a box where it lies square, a prism (its ends cut to fit) where it slopes in a plane x–z or y–z, else the
  // shared form for slanting bars, { t: 'stab', von, bis, q, n } (gb_bau.js K.stab) – its ends reach a little into what they meet
  function holz(K, m, p, R, hb, hh, E0, E1, x) {
    if (!E0 && !E1 && [R.u, R.v, R.w].every(a => a.every(gerade))) {
      const c = mitte(p.a, p.b),
        r = [EX, EY, EZ].map(
          n => (Math.abs(dot(R.u, n)) * R.L) / 2 + Math.abs(dot(R.v, n)) * hb + Math.abs(dot(R.w, n)) * hh
        ),
        g = Math.abs(R.u[0]) > 0.5 ? 'x' : Math.abs(R.u[1]) > 0.5 ? 'y' : 'z';
      return K.box(m, c[0] - r[0], c[0] + r[0], c[1] - r[1], c[1] + r[1], c[2] - r[2], c[2] + r[2], g, x);
    }
    // across the plane of the slope the bar is level and as wide everywhere: a prism
    const ax = Math.abs(Math.abs(R.v[1]) - 1) < 1e-6 ? 'y' : Math.abs(Math.abs(R.v[0]) - 1) < 1e-6 ? 'x' : null,
      eben = E => !E || Math.abs(dot(E.n, R.v)) < 1e-6;
    if (ax && eben(E0) && eben(E1)) {
      const A = ecken(p, R, 0, E0, hb, hh),
        B = ecken(p, R, 1, E1, hb, hh),
        m0 = (ax === 'y' ? p.a[1] : p.a[0]) - hb,
        b = q => [mm4(ax === 'y' ? q[0] : q[1]), mm4(q[2])];
      return K.prism(m, ax, m0, m0 + 2 * hb, [b(A[0]), b(B[0]), b(B[3]), b(A[3])], x);
    }
    const mehr = E => (E ? Math.min(0.12, (hh * Math.sqrt(Math.max(0, 1 - E.c * E.c))) / Math.max(0.3, E.c)) : 0);
    K.stab(
      m,
      sub(p.a, mul(R.u, mehr(E0))).map(mm4),
      add(p.b, mul(R.u, mehr(E1))).map(mm4),
      [2 * hb, 2 * hh],
      Object.assign({ n: R.w.map(mm4) }, x)
    );
  }
  // a round pole: a pipe where it lies square, else the slanting bar with rund: its number of sides (gb_3d.js draws it round)
  function rundholz(K, m, p, R, r, E0, E1, x) {
    const ax = R.u.findIndex(v => Math.abs(Math.abs(v) - 1) < 1e-6);
    if (ax >= 0) return K.pipe(m, 'xyz'[ax], mitte(p.a, p.b), R.L, r, Object.assign({ cap: true }, x));
    const mehr = E => (E ? Math.min(0.12, (r * Math.sqrt(Math.max(0, 1 - E.c * E.c))) / Math.max(0.3, E.c)) : 0);
    K.stab(
      m,
      sub(p.a, mul(R.u, mehr(E0))).map(mm4),
      add(p.b, mul(R.u, mehr(E1))).map(mm4),
      [2 * r, 2 * r],
      Object.assign({ rund: r > 0.03 ? 12 : 6 }, x)
    );
  }
  // a rope along points: round pieces, each a little into the next
  function seilzug(K, m, pts, r, x) {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1],
        b = pts[i],
        u = eins(sub(b, a)),
        e = pts.length > 2 ? r * 0.5 : 0;
      rundholz(K, m, { a: sub(a, mul(u, e)), b: add(b, mul(u, e)) }, rahmen({ a, b }), r, null, null, x);
    }
  }
  // a timber of a thing made of several: from A to B, b × h m (r: turned about its line)
  function latte(K, m, A, B, b, h, x, r) {
    const p = { a: A, b: B, r };
    holz(K, m, p, rahmen(p), b / 2, h / 2, null, null, x);
  }
  // the same marks with a role: was names what a piece of a thing is (gb_frei_werk.js sets them one after another; g is a box's grain)
  const als = (x, was) => Object.assign({}, x, { was });
  const N0 = { K: null, by: new Map() };
  // what the 3D model shows of a part. N: { K: kontakte(L), by: Map id → part } – with it ends are cut to fit
  function koerper(K, p, N = N0) {
    const A = ARTEN[p.k],
      R = rahmen(p),
      hb = p.q[0] / 200,
      hh = p.q[1] / 200,
      // f: which part of the free building it belongs to; ph: its building phase (K.stab does not set it by itself)
      x = { f: p.i, ph: A.ph };
    if (A.form === 'stab') {
      const E0 = schnittEbene(p, 0, N),
        E1 = schnittEbene(p, 1, N);
      if (A.rund) rundholz(K, A.m, p, R, hb, E0, E1, x);
      else holz(K, A.m, p, R, hb, hh, E0, E1, x);
      return;
    }
    if (p.k === 'fundament') return fundament(K, p, R, hb, hh, N, x);
    if (p.k === 'stein') {
      if (p.v === 'feld')
        K.ball(A.m, mitte(p.a, p.b), Math.max(hb, hh), 1, 2, {
          knorrig: 11 + (p.i % 17),
          s: [hb / Math.max(hb, hh), hh / Math.max(hb, hh)],
          sz: R.L / 2 / Math.max(hb, hh),
          rot: ((p.r || 0) * Math.PI) / 180,
          ...x,
        });
      // (laid dry: a joint of a finger's breadth round every stone)
      else holz(K, A.m, p, Object.assign({}, R, { L: R.L - 0.008 }), hb - 0.006, hh - 0.006, null, null, x);
      return;
    }
    if (p.k === 'erde') return erde(K, p, R, hb, hh, x);
    if (p.k === 'wasser') {
      const z = p.b[2];
      return holz(
        K,
        'wasser',
        { a: [p.b[0], p.b[1], z - 0.02], b: p.b, r: p.r },
        Object.assign(rahmen(p), { L: 0.02 }),
        hb,
        hh,
        null,
        null,
        x
      );
    }
    if (p.k === 'dielen') {
      const n = dielenZahl(p),
        st = (2 * hb + FUGE) / n;
      for (let i = 0; i < n; i++) {
        const o = mul(R.v, -hb + st * i + (st - FUGE) / 2);
        holz(K, A.m, { a: add(p.a, o), b: add(p.b, o), r: p.r }, R, (st - FUGE) / 2, hh, null, null, als(x, 'brett'));
      }
      return;
    }
    if (p.k === 'platte' || p.k === 'glas')
      return holz(K, A.m, p, R, hb, hh, null, null, Object.assign({ glass: p.k === 'glas' }, x));
    if (p.k === 'dach') return dach(K, p, R, hb, hh, x);
    if (p.k === 'gelaender') return gelaender(K, p, R, x);
    if (p.k === 'treppe') return treppe(K, p, x);
    if (p.k === 'leiter') return leiter(K, p, R, x);
    if (p.k === 'seil') {
      const n = p.s > 0.001 ? Math.max(8, Math.min(28, Math.round(R.L / 0.3))) : 1,
        m = p.v === 'tau' ? 'stab' : 'stahl',
        pts = [];
      for (let i = 0; i <= n; i++) pts.push(seilPunkt(p, i / n));
      seilzug(K, m, pts, hb, x);
      // its ends: a thimble round the eye bolt
      for (const q of [p.a, p.b]) K.ball(m, q, Math.max(0.018, hb * 2), 1, 1, x);
      return;
    }
    if (p.k === 'haengesteg') return haengesteg(K, p, R, x);
  }
  function fundament(K, p, R, hb, hh, N, x) {
    const z1 = p.b[2],
      c = [p.a[0], p.a[1]],
      oben = N.K ? (N.K.an.get(p.i) || []).map(e => ({ e, q: N.by.get(andere(e, p.i)) })).filter(q => q.q) : [],
      holzAuf = oben.find(o => weg(o.e, p.i)[2] > 0.7 && ARTEN[o.q.k].form === 'stab');
    // the shoe: the post stands 3 cm above the concrete, out of the wet
    const fuss = holzAuf ? 0.03 : 0;
    const Q = (a, b, z0, zt, m, g) => {
      const q = { a: [c[0], c[1], z0], b: [c[0], c[1], zt], r: p.r };
      holz(K, m, q, Object.assign({}, R, { L: zt - z0 }), a, b, null, null, Object.assign({}, x, g));
    };
    if (p.v === 'platte') {
      Q(hb + 0.06, hh + 0.06, z1 - 0.08 - fuss, z1 - 0.045 - fuss, 'kies');
      Q(hb, hh, z1 - 0.045 - fuss, z1 - fuss, 'platte');
    } else Q(hb, hh, p.a[2], z1 - fuss, 'beton');
    if (fuss) {
      const f = { was: 'fuss' };
      Q(0.05, 0.05, z1 - 0.008, z1, 'stahl', f);
      K.pipe('stahl', 'z', [c[0], c[1], z1 - fuss + (fuss - 0.008) / 2], fuss - 0.008, 0.012, als(x, 'fuss'));
      Q(0.06, 0.06, z1 - fuss, z1 - fuss + 0.006, 'stahl', f);
    }
  }
  function erde(K, p, R, hb, hh, x) {
    if (p.v === 'kasten') return holz(K, 'erde', p, R, hb, hh, null, null, x);
    // a heap: a flat dome (its lower half in the ground)
    const r = Math.max(hb, hh);
    K.ball('erde', p.a, r, 1, 3, {
      knorrig: 3 + (p.i % 11),
      s: [hb / r, hh / r],
      sz: R.L / r / 1.12,
      rot: ((p.r || 0) * Math.PI) / 180,
      ...x,
    });
  }
  const DACHM = { pappe: 'dach_pappe', blech: 'dach_blech', steg: 'dach_glas' };
  function dach(K, p, R, hb, hh, x) {
    const n = sparrenZahl(p),
      steg = p.v === 'steg',
      ab = (z, d, m, ueb, g) =>
        // a layer lying on the rafters, z above their middle
        holz(
          K,
          m,
          {
            a: add(sub(p.a, mul(R.u, ueb)), mul(R.w, z + d / 2)),
            b: add(add(p.b, mul(R.u, ueb)), mul(R.w, z + d / 2)),
            r: p.r,
          },
          Object.assign({}, R, { L: R.L + 2 * ueb }),
          hb + ueb,
          d / 2,
          null,
          null,
          Object.assign({ glass: steg }, als(x, g))
        );
    for (let i = 0; i < n; i++) {
      const o = mul(R.v, -hb + 0.03 + ((2 * hb - 0.06) * i) / (n - 1));
      holz(K, 'holz', { a: add(p.a, o), b: add(p.b, o), r: p.r }, R, 0.03, hh, null, null, als(x, 'sparren'));
    }
    if (steg) ab(hh, 0.016, DACHM.steg, 0.04, 'deckung');
    else {
      ab(hh, 0.024, 'schal', 0.02, 'schalung');
      ab(hh + 0.024, 0.01, DACHM[p.v] || DACHM.pappe, 0.04, 'deckung');
    }
  }
  function gelaender(K, p, R, x) {
    const H = p.q[1] / 100,
      n = Math.max(1, Math.ceil(R.L / 1.25 - 0.01)),
      // (on a slope the posts stay plumb)
      am = (t, h, s = 0) => add(add(add(p.a, mul(R.u, t)), [0, 0, h]), mul(R.v, s)),
      e = 0.04;
    for (let i = 0; i <= n; i++) {
      const t = e + ((R.L - 2 * e) * i) / n;
      latte(K, 'holz', am(t, 0), am(t, H - 0.04), 0.08, 0.08, als(x, 'pfosten'));
    }
    latte(K, 'moebel', am(-0.02, H - 0.02), am(R.L + 0.02, H - 0.02), 0.12, 0.04, als(x, 'handlauf'));
    if (p.v === 'bretter') {
      for (let h = 0.16; h < H - 0.14; h += 0.2)
        latte(K, 'moebel', am(0, h, 0.05), am(R.L, h, 0.05), 0.024, 0.12, als(x, 'riegel'));
      return;
    }
    if (p.v === 'seile') {
      for (let h = 0.12; h < H - 0.06; h += 0.115)
        seilzug(K, 'stahl', [am(e, h), am(R.L - e, h)], 0.004, als(x, 'riegel'));
      return;
    }
    // two rails and upright bars not more than 11 cm apart: a child's head does not fit through, and nothing to climb on
    for (const h of [0.1, H - 0.1]) latte(K, 'moebel', am(e, h), am(R.L - e, h), 0.04, 0.06, als(x, 'riegel'));
    for (let i = 0; i < n; i++) {
      const t0 = e + ((R.L - 2 * e) * i) / n + 0.04,
        t1 = e + ((R.L - 2 * e) * (i + 1)) / n - 0.04,
        k = Math.max(0, Math.ceil((t1 - t0) / 0.14) - 1);
      for (let j = 1; j <= k; j++) {
        const t = t0 + ((t1 - t0) * j) / (k + 1);
        latte(K, 'moebel', am(t, 0.13), am(t, H - 0.13), 0.028, 0.028, als(x, 'stab'));
      }
    }
  }
  function treppe(K, p, x) {
    const T = treppenMass(p),
      hb = p.q[0] / 200,
      am = (l, z, s = 0) => add(add([p.a[0], p.a[1], p.a[2] + z], mul(T.u, l)), mul(T.v, s));
    // two strings beside the treads: cut level at the ground and plumb at the edge
    const k = T.H / Math.max(0.05, T.lauf),
      f = 0.24 * Math.sqrt(1 + k * k),
      quer = Math.abs(T.u[0]) > 0.999999 ? 'y' : Math.abs(T.u[1]) > 0.999999 ? 'x' : null;
    for (const s of [-1, 1]) {
      const z = l => k * l + 0.05, // the string's upper edge, 5 cm above the line of the treads' noses
        l0 = Math.min(T.lauf * 0.5, (f - 0.05) / k),
        P = [
          [0, 0],
          [l0, 0],
          [T.lauf, z(T.lauf) - f],
          [T.lauf, z(T.lauf) - 0.06],
          [Math.max(0, T.lauf - 0.06 / k), z(T.lauf) - 0.06],
          [0, z(0)],
        ].filter((q, i, L) => !i || Math.hypot(q[0] - L[i - 1][0], q[1] - L[i - 1][1]) > 0.004),
        o0 = s * (hb - 0.025) - 0.025,
        o1 = o0 + 0.05;
      if (quer) {
        const g = quer === 'y' ? 0 : 1,
          m = quer === 'y' ? 1 : 0,
          b = q => [mm4(p.a[g] + T.u[g] * q[0]), mm4(p.a[2] + q[1])],
          e0 = p.a[m] + T.v[m] * o0,
          e1 = p.a[m] + T.v[m] * o1;
        K.prism('holz', quer, Math.min(e0, e1), Math.max(e0, e1), P.map(b), als(x, 'wange'));
      } else {
        const c = 0.05 - f / 2;
        latte(
          K,
          'holz',
          am(0.06, c + 0.06 * k, (o0 + o1) / 2),
          am(T.lauf, z(T.lauf) - f / 2, (o0 + o1) / 2),
          0.05,
          0.24,
          als(x, 'wange')
        );
      }
    }
    for (let i = 1; i < T.n; i++) {
      const l = T.au * i;
      latte(
        K,
        'moebel',
        am(l - T.au / 2 + 0.01, T.st * i - 0.0225, -hb + 0.05),
        am(l - T.au / 2 + 0.01, T.st * i - 0.0225, hb - 0.05),
        Math.min(0.29, T.au + 0.04),
        0.045,
        als(x, 'stufe')
      );
    }
  }
  function leiter(K, p, R, x) {
    const hb = p.q[0] / 200,
      n = Math.max(2, Math.round(R.L / 0.28)),
      oben = 0.9;
    for (const s of [-1, 1]) {
      const o = mul(R.v, s * (hb - 0.02));
      latte(K, 'holz', add(p.a, o), add(add(p.b, o), mul(R.u, oben)), 0.04, p.q[1] / 100, x);
    }
    for (let i = 1; i <= n; i++) {
      const c = add(p.a, mul(R.u, (R.L * i) / n - 0.02)),
        a = add(c, mul(R.v, -hb + 0.03)),
        b = add(c, mul(R.v, hb - 0.03));
      rundholz(K, 'moebel', { a, b }, rahmen({ a, b }), 0.0175, null, null, x);
    }
  }
  function haengesteg(K, p, R, x) {
    const hb = p.q[0] / 200,
      r = p.q[1] / 200,
      n = Math.max(6, Math.round(R.L / 0.35)),
      N = Math.max(4, Math.round(R.L / 0.155)),
      an = (t, s, h) => add(add(seilPunkt(p, t), mul(R.v, s)), [0, 0, h]),
      kette = (s, h, k) => {
        const L = [];
        for (let i = 0; i <= n; i++) {
          const q = add(lerp(p.a, p.b, i / n), mul(R.v, s));
          q[2] += h - durchhang(p, i / n) * k;
          L.push(q);
        }
        return L;
      };
    for (const s of [-1, 1]) {
      const lr = s < 0 ? '1' : '2';
      seilzug(K, 'stahl', kette(s * (hb - 0.06), -0.045 - r, 1), r, als(x, 'tragseil' + lr)); // carrying ropes under the boards
      seilzug(K, 'stab', kette(s * (hb + 0.02), 1, 0.85), 0.011, als(x, 'handseil' + lr)); // hand ropes a metre up
      const h = Math.max(3, Math.round(R.L / 0.8));
      for (let i = 1; i < h; i++) {
        const t = i / h;
        seilzug(
          K,
          'stab',
          [an(t, s * (hb - 0.02), -0.04), an(t, s * (hb + 0.02), 1 + durchhang(p, t) * 0.15)],
          0.005,
          als(x, 'haenger' + lr)
        );
      }
    }
    for (let i = 0; i < N; i++) {
      const t0 = i / N + 0.006 / R.L,
        t1 = (i + 1) / N - 0.006 / R.L,
        c = seilPunkt(p, (t0 + t1) / 2),
        S = rahmen({ a: seilPunkt(p, t0), b: seilPunkt(p, t1) }),
        m = add(c, mul(S.w, -0.02)),
        a = add(m, mul(R.v, -hb)),
        b = add(m, mul(R.v, hb));
      // (a board across the walkway: its width lies along the ropes)
      holz(
        K,
        'moebel',
        { a, b },
        { a, u: R.v, v: mul(S.u, -1), w: S.w, L: 2 * hb },
        S.L / 2,
        0.02,
        null,
        null,
        als(x, 'brett')
      );
    }
  }
  // ---------------------------------------------------------------- walking on it, bumping into it ----------------------------------------------------------------
  // floors [x0, x1, y0, y1, z, { x, y, w } | null, kind]: level rectangles; w: a turn in degrees about (x, y) for what lies askew
  function gehen(p) {
    const A = ARTEN[p.k],
      R = rahmen(p),
      hb = p.q[0] / 200,
      out = [],
      // a rectangle along a level direction u from the point c: [l0, l1] along it, ± b across
      feld = (c, u, l0, l1, b, z, art) => {
        const w = (Math.atan2(u[1], u[0]) * 180) / Math.PI,
          k = Math.round(w / 90);
        if (Math.abs(w - k * 90) < 0.05) {
          const s = [
              [1, 0],
              [0, 1],
              [-1, 0],
              [0, -1],
            ][((k % 4) + 4) % 4],
            x = [c[0] + s[0] * l0, c[0] + s[0] * l1],
            y = [c[1] + s[1] * l0, c[1] + s[1] * l1],
            bx = Math.abs(s[1]) * b,
            by = Math.abs(s[0]) * b;
          out.push([Math.min(...x) - bx, Math.max(...x) + bx, Math.min(...y) - by, Math.max(...y) + by, z, null, art]);
        } else out.push([l0, l1, -b, b, z, { x: c[0], y: c[1], w }, art]);
      };
    if (!A.geh && !['dach', 'stein', 'balken', 'rund', 'erde', 'fundament'].includes(p.k)) return out;
    if (p.k === 'treppe') {
      const T = treppenMass(p);
      for (let i = 1; i < T.n; i++)
        feld([p.a[0], p.a[1]], T.u, T.au * (i - 1), T.au * i + 0.03, hb - 0.03, p.a[2] + T.st * i);
      return out;
    }
    const uh = Math.hypot(R.u[0], R.u[1]),
      u = uh > 0.02 ? [R.u[0] / uh, R.u[1] / uh] : [1, 0];
    if (p.k === 'leiter') {
      const n = Math.max(2, Math.round(R.L / 0.28)),
        l = R.L * uh;
      for (let i = 1; i <= n; i++)
        feld(
          [p.a[0], p.a[1]],
          u,
          (l * (i - 1)) / n - 0.05,
          (l * i) / n + 0.05,
          hb,
          p.a[2] + ((p.b[2] - p.a[2]) * i) / n - 0.02,
          'ladder'
        );
      return out;
    }
    if (p.k === 'haengesteg') {
      const n = Math.max(4, Math.round(R.L / 0.4));
      for (let i = 0; i < n; i++) {
        const z = seilPunkt(p, (i + 0.5) / n)[2];
        feld([p.a[0], p.a[1]], u, (R.L * uh * i) / n - 0.02, (R.L * uh * (i + 1)) / n + 0.02, hb, z);
      }
      return out;
    }
    if (A.form === 'block') {
      // (stones and heaps: their top; a footing hardly stands out of the ground)
      if (p.k === 'fundament' && p.b[2] < 0.2) return out;
      const e = p.k === 'erde' && p.v !== 'kasten' ? Math.min(R.L * 1.1, hb * 0.9, (p.q[1] / 200) * 0.9) : 0.02;
      const w = ((p.r || 0) * Math.PI) / 180;
      feld([p.b[0], p.b[1]], [Math.cos(w), Math.sin(w)], -hb + e, hb - e, p.q[1] / 200 - e, p.b[2]);
      return out;
    }
    // what lies flat and is wide enough for a foot: its upper side, a slope in level strips of 15 cm rise
    if (Math.abs(R.u[2]) > 0.6 || Math.abs(R.w[2]) < 0.7) return out;
    const b = hb,
      hw = p.q[1] / 200,
      dz = Math.abs(p.b[2] - p.a[2]),
      n = Math.max(1, Math.ceil(dz / 0.15)),
      l = R.L * uh,
      auf = (hw + (p.k === 'dach' ? 0.034 : 0)) / Math.max(0.5, Math.abs(R.w[2]));
    if (b < 0.045) return out;
    for (let i = 0; i < n; i++)
      feld([p.a[0], p.a[1]], u, (l * i) / n, (l * (i + 1)) / n, b, p.a[2] + ((p.b[2] - p.a[2]) * (i + 0.5)) / n + auf);
    return out;
  }
  // walls for the walker: [x0, x1, y0, y1, z0, z1, { x, y, w } | null]
  function stossen(p) {
    const out = [],
      A = ARTEN[p.k];
    if (['treppe', 'seil', 'wasser', 'fundament', 'haengesteg', 'leiter'].includes(p.k)) {
      if (p.k === 'haengesteg') {
        // the hand ropes keep one on the walkway
        const R = rahmen(p),
          w = (Math.atan2(R.u[1], R.u[0]) * 180) / Math.PI,
          n = Math.max(3, Math.round(R.L / 0.8));
        for (let i = 0; i < n; i++) {
          const z = seilPunkt(p, (i + 0.5) / n)[2];
          for (const s of [-1, 1])
            out.push([
              (R.L * i) / n,
              (R.L * (i + 1)) / n,
              s * (p.q[0] / 200 + 0.02) - 0.02,
              s * (p.q[0] / 200 + 0.02) + 0.02,
              z + 0.1,
              z + 1,
              { x: p.a[0], y: p.a[1], w },
            ]);
        }
      }
      return out;
    }
    for (const B of kaesten(p)) {
      const b = aabb(B);
      if (b[5] - b[4] < 0.12 && b[5] - b[4] < 0.3) continue; // boards and decks: floors, not walls
      if (A.form === 'flaeche' && Math.abs(B.w[2]) > 0.7) continue;
      const auf = Math.abs(B.u[2]) > 0.94;
      if (auf || Math.abs(B.u[2]) < 0.05) {
        // upright or level: its true outline, turned
        const u = auf ? B.v : B.u,
          w = (Math.atan2(u[1], u[0]) * 180) / Math.PI,
          k = Math.round(w / 90),
          hx = auf ? B.hv : B.hu,
          hy = auf ? B.hw : Math.abs(B.w[2]) > 0.7 ? B.hv : B.hw;
        if (Math.abs(w - k * 90) < 0.05) out.push(b.concat([null]));
        else out.push([-hx, hx, -hy, hy, b[4], b[5], { x: B.c[0], y: B.c[1], w }]);
      } else {
        // leaning: in pieces
        const n = Math.max(2, Math.ceil((2 * B.hu * Math.abs(B.u[2])) / 0.4));
        for (let i = 0; i < n; i++)
          out.push(
            aabb(
              Object.assign({}, B, { c: add(B.c, mul(B.u, -B.hu + (2 * B.hu * (i + 0.5)) / n)), hu: B.hu / n })
            ).concat([null])
          );
      }
    }
    return out;
  }
  // ---------------------------------------------------------------- lists: timber by the piece, the rest by area or piece ----------------------------------------------------------------
  function liste(K, p) {
    const L = len(sub(p.b, p.a)),
      F = (p.q[0] / 100) * L,
      m = v => Math.ceil(v * 20) / 20;
    switch (p.k) {
      case 'fundament':
        if (p.v === 'platte')
          K.fl('Material', `Gehwegplatten ${de(p.q[0], 0)} × ${de(p.q[1], 0)} cm mit Kiesbett`, 1, 'Stück');
        else {
          const v = volumen(p);
          K.fl(
            'Material',
            `Beton für Fundamente (${de(p.q[0], 0)} × ${de(p.q[1], 0)} × ${Math.round(L * 100)} cm)`,
            v,
            'm³'
          );
          K.fl('Material', 'Stützenfüße aus verzinktem Stahl', 1, 'Stück');
        }
        break;
      case 'stein':
        K.fl(
          'Material',
          `Natursteine ${de(p.q[0], 0)} × ${de(p.q[1], 0)} × ${Math.round(L * 100)} cm (${Math.round(kg(p))} kg)`,
          1,
          'Stück'
        );
        break;
      case 'erde':
        K.fl('Material', 'Erde, geschüttet und verdichtet', volumen(p), 'm³');
        break;
      case 'wasser':
        break;
      case 'dielen':
        K.fl('Material', `Dielen ${de(p.q[1], 1)} cm stark, Lärche`, F);
        K.fl('Material', 'Terrassenschrauben, Edelstahl', Math.round(F * 28), 'Stück');
        break;
      case 'platte':
        K.fl('Material', `Holzplatte ${Math.round(p.q[1] * 10)} mm, wetterfest`, F);
        break;
      case 'dach':
        K.holz('Dach', 'Sparren', [6, p.q[1]], L, sparrenZahl(p));
        if (p.v === 'steg') K.fl('Material', 'Stegplatten 16 mm mit Profilen', F);
        else {
          K.fl('Dach', 'Dachschalung (Rauspund 24 mm)', F);
          K.fl('Dach', p.v === 'blech' ? 'Stehfalzblech' : 'Dachpappe', F);
        }
        break;
      case 'glas':
        K.fl(
          'Material',
          p.v === 'vsg' ? `VSG-Scheibe ${Math.round(p.q[1] * 10)} mm` : 'Glasscheibe, alter Fensterflügel',
          F
        );
        break;
      case 'seil':
        K.fl(
          'Material',
          `${p.v === 'tau' ? 'Tau' : 'Stahlseil'} ${Math.round(p.q[0] * 10)} mm mit Endbeschlägen`,
          m(L * 1.05 + 0.4),
          'm'
        );
        break;
      case 'gelaender':
        K.holz('Tragwerk', 'Geländerpfosten', [8, 8], p.q[1] / 100 + 0.15, Math.max(1, Math.ceil(L / 1.25 - 0.01)) + 1);
        K.holz('Tragwerk', 'Handlauf', [12, 4], L, 1);
        if (p.v === 'seile')
          K.fl(
            'Material',
            'Stahlseil 6 mm mit Endbeschlägen',
            m(L * Math.floor((p.q[1] / 100 - 0.18) / 0.115 + 1)),
            'm'
          );
        else if (p.v === 'bretter')
          K.holz('Tragwerk', 'Geländerbretter', [12, 2.4], L, Math.ceil((p.q[1] / 100 - 0.3) / 0.2));
        else {
          K.holz('Tragwerk', 'Geländerriegel', [4, 6], L, 2);
          K.holz('Tragwerk', 'Geländerstäbe', [2.8, 2.8], p.q[1] / 100 - 0.26, Math.max(1, Math.round(L / 0.14) - 1));
        }
        break;
      case 'treppe': {
        const T = treppenMass(p);
        K.holz('Tragwerk', 'Treppenwangen', [5, 24], L + 0.2, 2);
        if (T.n > 1) K.holz('Tragwerk', 'Trittstufen', [29, 4.5], p.q[0] / 100 - 0.1, T.n - 1);
        break;
      }
      case 'leiter':
        K.holz('Tragwerk', 'Leiterholme', [4, p.q[1]], L + 0.9, 2);
        K.fl('Material', 'Leitersprossen, Hartholz 35 mm', Math.max(2, Math.round(L / 0.28)), 'Stück');
        break;
      case 'haengesteg':
        K.holz('Tragwerk', 'Stegbretter', [14, 4], p.q[0] / 100, Math.max(4, Math.round(L / 0.155)));
        K.fl('Material', `Stahlseil ${Math.round(p.q[1] * 10)} mm mit Endbeschlägen`, m(2 * L * 1.05 + 4), 'm');
        K.fl(
          'Material',
          'Tau 22 mm mit Endbeschlägen',
          m(2 * L * 1.05 + 2 * Math.max(3, Math.round(L / 0.8)) * 1.3),
          'm'
        );
        break;
      default:
        K.holz('Tragwerk', ARTEN[p.k].name, p.q.slice(), L, 1);
    }
  }
  // ---------------------------------------------------------------- words ----------------------------------------------------------------
  const quer = p =>
    p.k === 'seil'
      ? `Ø ${de(p.q[0] * 10, 0)} mm`
      : p.k === 'rund'
        ? `Ø ${de(p.q[0], 0)} cm`
        : `${de(p.q[0], 1)} × ${de(p.q[1], 1)} cm`;
  const titel = p => ARTEN[p.k].name;
  function mass(p) {
    const L = len(sub(p.b, p.a)),
      A = ARTEN[p.k];
    if (A.form === 'flaeche')
      return `${de(p.q[0] / 100)} × ${de(L)} m · ${p.k === 'glas' ? de(p.q[1] * 10, 0) + ' mm' : de(p.q[1], 1) + ' cm'}`;
    if (A.form === 'block')
      return `${de(p.q[0], 0)} × ${de(p.q[1], 0)} × ${Math.round(L * 100)} cm · ${Math.round(kg(p))} kg`;
    if (p.k === 'gelaender') return `${de(L)} m lang, ${de(p.q[1], 0)} cm hoch`;
    if (p.k === 'treppe') {
      const T = treppenMass(p);
      return `${T.n} Stufen zu ${de(T.st * 100, 1)} cm, ${de(p.q[0], 0)} cm breit`;
    }
    if (p.k === 'leiter') return `${de(L)} m, ${de(p.q[0], 0)} cm breit`;
    if (p.k === 'haengesteg') return `${de(L)} m, ${de(p.q[0], 0)} cm breit, hängt ${de(p.s * 100, 0)} cm durch`;
    return `${quer(p)}, ${de(L)} m lang`;
  }
  // ---------------------------------------------------------------- the whole ----------------------------------------------------------------
  function huelle(L) {
    const H = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
    for (const p of L)
      for (const B of kaesten(p)) {
        const b = aabb(B);
        for (let i = 0; i < 6; i += 2) {
          H[i] = Math.min(H[i], b[i]);
          H[i + 1] = Math.max(H[i + 1], b[i + 1]);
        }
      }
    return L.length ? H : [-0.5, 0.5, -0.5, 0.5, 0, 0.5];
  }
  // the list moved by (dx, dy, dz) – new parts, the old ones stay as they are
  const schiebe = (L, d) => L.map(p => Object.assign({}, p, { a: add(p.a, d).map(mm), b: add(p.b, d).map(mm) }));
  // moved so that the middle of its outline is the building's own middle: { L, d: [dx, dy] } what was subtracted
  function zentriere(L) {
    const H = huelle(L),
      d = [mm((H[0] + H[1]) / 2), mm((H[2] + H[3]) / 2)];
    return Math.abs(d[0]) < 0.0005 && Math.abs(d[1]) < 0.0005
      ? { L, d: [0, 0] }
      : { L: schiebe(L, [-d[0], -d[1], 0]), d };
  }
  // EXT.werk: the step-by-step plan (gb_frei_werk.js), EXT.pruefe: the calculation (gb_frei_statik.js) – they register themselves
  const EXT = { werk: null, pruefe: null };
  function baue(K, T0, o) {
    const L = o.teile || [],
      N = { K: kontakte(L), by: new Map(L.map(p => [p.i, p])) },
      H = huelle(L);
    for (const p of L) {
      K.phase(ARTEN[p.k].ph);
      koerper(K, p, N);
      liste(K, p);
      for (const w of gehen(p)) K.W.push(w);
      for (const c of stossen(p)) K.C.push(c);
    }
    const hw = o.w / 2,
      hd = o.d / 2,
      r2 = v => Math.round(v * 100) / 100,
      hoch = Math.max(0.1, H[5]);
    const B = {
      typ: T0.id,
      o,
      parts: K.P,
      cols: K.C,
      walks: K.W,
      doors: [],
      foot: {
        hx: hw,
        hy: hd,
        ver: 0,
        roof: [-hw, hw, -hd, hd],
        door: null,
        bare: false,
        bareX: 0,
        drape: false,
        klasse: 0,
        straeucher: null,
      },
      facts: {
        name: o.name || T0.name,
        kind: 'klein',
        grund: r2(o.w * o.d),
        innen: 0,
        raum: 0,
        wand: r2(hoch),
        wandMittel: r2(hoch),
        first: r2(hoch),
        dach: 0,
        feuer: false,
        funken: false,
        klein: true,
        flaeche: false,
        linie: false,
        terrasse: false,
        aufenthalt: false,
        geschlossen: false,
        glas: false,
        anbau: null,
      },
      list: K.L,
      extra: null,
      innen: null,
      frei: { teile: L, kontakte: N.K },
    };
    // the names of its building phases for „Aufbau“ (gb_aufbau.js): what is there of each
    const da = n => [...new Set(L.filter(p => ARTEN[p.k].ph === n).map(p => ARTEN[p.k].viele))].join(', ');
    B.phasen = {
      1: [
        'fundament',
        'Fundamente',
        'Fundament',
        `${da(1)}: 80 cm tief gründen, alle Oberkanten auf eine Höhe bringen. Beton zwei Tage ruhen lassen.`,
      ],
      2: [
        'tragwerk',
        'Tragwerk',
        'Tragwerk',
        `${da(2)}: Pfosten ins Lot stellen und abstützen, Balken auflegen, zuletzt die Streben. Erst sie machen den Bau steif.`,
      ],
      3: ['belag', 'Belag', 'Belag', `${da(3)}: mit Fuge verlegen, an jedem Balken zwei Schrauben.`],
      4: ['dach', 'Dach und Glas', 'Dach', `${da(4)}: von unten nach oben decken, gegen den Wind festschrauben.`],
      5: ['ausbau', 'Geländer, Zugang, Seile', 'Ausbau', `${da(5)}: erst wenn das Tragwerk fest steht.`],
      6: [
        'wasser',
        'Wasser',
        'Wasser',
        'Zuletzt das Wasser einlassen: Es zeigt, ob der Rand überall gleich hoch liegt.',
      ],
    };
    // the calculation when someone asks for it (once per building), the plan for the crew
    let P = null;
    B.pruefung = () => P || (P = EXT.pruefe ? EXT.pruefe(L, { nutz: o.nutz }) : null);
    if (EXT.werk) B.werk = () => EXT.werk(B);
    return B;
  }
  return {
    ARTEN,
    KINDS,
    MAX,
    EXT,
    norm,
    frei,
    neu,
    rahmen,
    steht,
    liegt,
    istStab,
    istFlaeche,
    istBlock,
    kaesten,
    aabb,
    beruehrung,
    kontakte,
    andere,
    weg,
    getragen,
    durchhang,
    seilPunkt,
    treppenMass,
    dielenZahl,
    sparrenZahl,
    volumen,
    kg,
    koerper,
    gehen,
    stossen,
    liste,
    quer,
    titel,
    mass,
    huelle,
    schiebe,
    zentriere,
    baue,
    v: { add, sub, mul, dot, cross, len, eins, mitte, lerp, mm, klemm },
    de,
  };
})();
if (typeof window !== 'undefined') window.GBFREI = GBFREI;
