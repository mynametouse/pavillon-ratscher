// ===================== echt-bauen: a winter garden at a gable, as a carpenter would fit it (GBWG, pure) =====================
// Falko, 22.12.2026: „Ein Wintergarten … darf nicht durchs Dach ragen, sondern muss so angebaut werden, … dass er auch real gebaut werden
// könnte.“ At a gable there is room for a saddle roof of the house's own pitch: its ridge lies under the house's ridge, its slopes run
// parallel to the verge boards and stay below them. Nothing of the house is cut, and its overhang keeps the joint at the wall dry.
// The frame stands on footings of its own; the house's wall only holds it upright (slotted holes: both may settle on their own).
//   GBWG.passt(wirt, w)     → { z, tan, mitte, seite, w } | null   whether it fits: z the highest point its roof's skin may have (over the
//                             ground), tan the slope, mitte / seite the clear height over the floor in the middle / at the side walls
//   GBWG.baue(K, T0, o)     → what GBBAU.build returns, with B.werk() – the WERKPLAN (docs/plans/auftraege/echt-bauen.md) | null
// wirt: the house's shape at that wall in the frame of the winter garden (x along the wall, z over the ground), gbau/gb_passung.js.
// Every timber, pane, board and slab is a piece (stueck) with a name, a weight and a place in the building order; the finished building
// is the sum of its pieces. Frame: x along the wall, s the distance from the wall (y = s − d/2), z over the ground, metres.
import { GBKAT } from './gb_katalog.js';
import { GBWGPLAN } from './gb_wg_plan.js';
export const GBWG = (() => {
  const LUFT = 0.08, // between the house's verge and the new roof's skin
    HAUT = 0.05, // covering with its bars
    SPARREN = 0.12,
    PFETTE = 0.16,
    RAEHM = 0.12,
    KERVE = 0.02, // the rafters' notch over a purlin
    BODEN = 0.12, // the floor over the ground: level with the house's slab
    UEB = 0.18, // the eaves' overhang
    VORN = 0.18, // the roof's overhang at the front
    KOPF = 0.15, // the footings' heads over the ground: the timber stays out of the splash water
    TIEF = 0.9; // … and their depth
  const MITTE = 2.1, // clear height under the ridge purlin, at least
    SEITE = 1.55, // … at the side walls (plants and benches stand there)
    // … and of the other annexes: a room one works in, a porch one walks into from the side
    SEITEN = { 'anbau-raum': 1.7, 'anbau-veranda': 1.75, 'anbau-vordach': 1.75 };
  const r2 = v => Math.round(v * 100) / 100,
    r3 = v => Math.round(v * 1000) / 1000;
  function passt(wirt, w, typ = 'anbau-wintergarten') {
    const f = wirt && wirt.art === 'giebel' && wirt.first,
      hoch = SEITEN[typ] || SEITE;
    if (!f || !(f.tan > 0.15)) return null;
    const cos = Math.cos(Math.atan(f.tan));
    for (let b = w; b >= 2.4 - 1e-9; b = Math.round((b - 0.1) * 100) / 100) {
      let z = f.z - LUFT;
      for (const [x, uk] of wirt.uk)
        if (Math.abs(x - f.x) <= b / 2 + UEB + 0.02) z = Math.min(z, uk - LUFT + f.tan * Math.abs(x - f.x));
      const innen = z - (HAUT + SPARREN) / cos, // the rafters' underside at the ridge
        mitte = innen + KERVE - PFETTE - BODEN,
        seite = innen - f.tan * (b / 2 - 0.05) + KERVE - RAEHM - BODEN;
      if (mitte >= MITTE && seite >= hoch) return { z, tan: f.tan, mitte: r2(mitte), seite: r2(seite), w: b };
    }
    return null;
  }
  // ---------------------------------------------------------------- pieces ----------------------------------------------------------------
  // kg per cubic metre (dry timber, stone, glass …); translucent panels are thin-walled: what a square metre of 16 mm weighs
  const RHO = {
    holz: 470,
    schal: 480,
    fassV: 470,
    moebel: 520,
    boden: 590,
    trimw: 520,
    platte: 2300,
    beton: 2300,
    dach_pappe: 1100,
    glas: 2500,
    wgsteg: 170,
    zink: 7100,
    stahl: 7800,
    kies: 1700,
    erde: 1500,
    ton: 1900,
  };
  const box = (m, x0, x1, y0, y1, z0, z1, g) => ({ t: 'box', m, a: [x0, x1, y0, y1, z0, z1].map(r3), g: g || null }),
    prism = (m, ax, a0, a1, poly) => ({ t: 'prism', m, ax, a0: r3(a0), a1: r3(a1), poly: poly.map(q => q.map(r3)) }),
    pipe = (m, ax, c, len, r, x = {}) => Object.assign({ t: 'pipe', m, ax, c: c.map(r3), len: r3(len), r }, x),
    ball = (m, c, r, sz = 1) => ({ t: 'ball', m, c, r, sz, det: 1 }),
    stab = (m, von, bis, q, n = null) =>
      Object.assign({ t: 'stab', m, von: von.map(r3), bis: bis.map(r3), q }, n ? { n } : null);
  function rauminhalt(p) {
    if (p.t === 'box') return (p.a[1] - p.a[0]) * (p.a[3] - p.a[2]) * (p.a[5] - p.a[4]);
    if (p.t === 'prism') {
      let a = 0;
      p.poly.forEach(([b, z], i) => {
        const [c, y] = p.poly[(i + 1) % p.poly.length];
        a += b * y - c * z;
      });
      return (Math.abs(a) / 2) * (p.a1 - p.a0);
    }
    if (p.t === 'stab')
      return Math.hypot(p.von[0] - p.bis[0], p.von[1] - p.bis[1], p.von[2] - p.bis[2]) * p.q[0] * p.q[1];
    if (p.t === 'pipe') return Math.PI * p.r * p.r * p.len * (p.half ? 0.04 : p.r > 0.02 && p.m === 'zink' ? 0.06 : 1);
    return 0;
  }
  // the building phases of „Aufbau zeigen“ (gbau/gb_aufbau.js reads B.phasen): [id, name, short, text]
  const phasen = q => (q.offen ? phasenOffen(q) : phasenZu(q));
  const phasenOffen = q => ({
    1: [
      'fundament',
      'Fundament',
      'Fundament',
      `${q.nFund} Punktfundamente ${Math.round(q.F * 100)} × ${Math.round(q.F * 100)} cm, ${Math.round(TIEF * 100)} cm tief, mit Pfostenschuhen aus Stahl.`,
    ],
    3: [
      'geruest',
      'Gerüst',
      'Gerüst',
      'Pfosten auf den Schuhen, darauf links und rechts ein Rähm, in den Ecken Kopfbänder. Am Haus nur gehalten, nicht angehängt.',
    ],
    4: [
      'dachstuhl',
      'Dachstuhl',
      'Dachstuhl',
      `${q.nSp} Sparrenpaare am Firstbrett, jedes Paar von zwei Zangen zusammengehalten, in derselben Neigung wie das Hausdach.`,
    ],
    5: [
      'dach',
      'Dach',
      'Dach',
      q.steg
        ? 'Stegplatten von der Traufe zum First, Deckprofile, Firsthaube und das Anschlussblech unter dem Dachüberstand des Hauses.'
        : 'Schalbretter, Vordeckbahn, Deckung, Firsthaube und das Anschlussblech unter dem Dachüberstand des Hauses.',
    ],
    7: [
      'anbau',
      q.ver ? 'Deck und Geländer' : 'Boden und Rinne',
      q.ver ? 'Deck' : 'Boden',
      q.ver
        ? 'Lagerhölzer auf dem Schotterbett, darüber die Dielen, dann die Geländerfelder; Fallrohre und Regentonnen.'
        : 'Die Kiesfläche einfüllen, Fallrohre und Regentonnen anschließen.',
    ],
  });
  const phasenZu = q => ({
    1: [
      'fundament',
      'Fundament',
      'Fundament',
      `${q.nFund} Punktfundamente ${Math.round(q.F * 100)} × ${Math.round(q.F * 100)} cm, ${Math.round(TIEF * 100)} cm tief in den gewachsenen Boden. Die Köpfe unter den Schwellen stehen 15 cm über dem Gelände, damit das Holz trocken bleibt. Randsteine halten dazwischen das Schotterbett.`,
    ],
    3: [
      'geruest',
      'Gerüst',
      'Gerüst',
      'Schwellen, Pfosten, Rähme und Riegel. Der Rahmen am Haus trägt sich selbst und wird an der Wand nur gehalten. Schräge Stützen bleiben, bis die Brüstung aussteift.',
    ],
    4: [
      'dachstuhl',
      'Dachstuhl',
      'Dachstuhl',
      `Die Firstpfette liegt genau unter dem First des Hauses, darauf ${q.nSp} Sparrenpaare in derselben Neigung wie das Hausdach.`,
    ],
    5: [
      'dach',
      'Dach',
      'Dach',
      q.raum
        ? 'Schalbretter von der Traufe zum First, eine Vordeckbahn, die Deckung, Firsthaube und das Anschlussblech unter dem Dachüberstand des Hauses.'
        : `${q.steg ? 'Stegplatten' : 'Scheiben aus Verbundsicherheitsglas'} von der Traufe zum First, Deckprofile, Firsthaube und das Anschlussblech unter dem Dachüberstand des Hauses.`,
    ],
    6: [
      'fassade',
      'Wände und Tür',
      'Wände',
      q.raum
        ? 'Senkrechte Bretter von der Schwelle bis unters Dach, Fenster einsetzen, die Tür einhängen, die Fuge zum Haus mit Band und Brett schließen.'
        : 'Brüstung verschalen, Fensterflügel und Giebeldreiecke einsetzen, die Tür einhängen, die Fuge zum Haus mit Band und Brett schließen.',
    ],
    7: ['anbau', 'Boden und Rinne', 'Boden', 'Den Boden ausbauen, Fallrohre und Regentonnen anschließen.'],
    8: ['innen', 'Einrichtung', 'Innen', 'Pflanztisch und Bank hineinstellen, die Kübelpflanzen einziehen lassen.'],
  });
  // ---------------------------------------------------------------- the building ----------------------------------------------------------------
  function baue(K, T0, o) {
    const fit = passt(o.wirt, o.w, T0.id),
      RAUM = T0.id === 'anbau-raum', // a closed room: boarded walls with windows, a tight roof, a wooden floor
      OFFEN = T0.kind === 'offen', // a porch on four posts or six: pairs of rafters tied across, no ridge purlin, no posts in the way
      VER = T0.id === 'anbau-veranda'; // … with a deck and railings
    if (!fit) return null;
    const w = fit.w,
      hw = w / 2,
      D = o.d,
      hd = D / 2,
      Y = s => s - hd,
      { z, tan } = fit,
      cos = Math.cos(Math.atan(tan)),
      zi = z - (HAUT + SPARREN) / cos, // the rafters' underside at the ridge
      hr = SPARREN / cos,
      u = x => zi - tan * Math.abs(x), // … and at x
      ob = x => u(x) + hr, // the rafters' upper edge
      zR1 = u(hw - 0.05) + KERVE, // the wall plates: top, bottom
      zR0 = zR1 - RAEHM,
      zP1 = zi + KERVE, // the ridge purlin
      zP0 = zP1 - PFETTE,
      zS0 = KOPF + 0.01, // the sills
      zS1 = zS0 + 0.1,
      dach = RAUM || (OFFEN && o.deck !== 'glas') ? 'dicht' : o.wgdach === 'vsg' ? 'vsg' : 'steg',
      wand = OFFEN ? 'offen' : RAUM ? 'bretter' : o.wgwand || 'fluegel',
      bruest = OFFEN ? 'offen' : RAUM ? 'zu' : o.wgbruest === 'ohne' ? 'ohne' : 'holz',
      boden = OFFEN ? (VER ? 'dielen' : 'kiesflaeche') : o.wgboden || (RAUM ? 'dielen' : 'platten'),
      F = dach === 'vsg' ? 0.4 : 0.3, // the footings' width
      sW = 0.12, // the frame at the house: its posts' middle from the wall
      sV = D - 0.05, // the front frame
      n = Math.max(2, Math.ceil((sV - sW) / 1.005 - 1e-6)), // bays: a translucent panel is 98 cm wide
      a = (sV - sW) / n,
      sP = Array.from({ length: n + 1 }, (_, i) => sW + a * i), // posts and rafters
      zB0 = bruest === 'ohne' ? zS1 : 0.8, // the parapet's rail
      zB1 = bruest === 'ohne' ? zS1 : 0.86,
      T = 0.05; // half a post
    // the door at the front, and the house's door behind
    const dbl = !OFFEN && String(o.tuer || '').startsWith('doppel') && w >= 3,
      bT = OFFEN ? Math.min(1.5, r2(w - 1.4)) : dbl ? Math.min(1.5, r2(w - 2)) : 0.9, // (a porch: the way in between the railings)
      xT = bT / 2 + T, // its posts
      zT = Math.min(2.1, r2(u(xT + T) - 0.14)), // the lintel's underside
      hausT = (o.wirt.oeff || []).filter(e => e.tuer && Math.abs((e.a + e.b) / 2) < hw - 0.6)[0] || null,
      xH = hausT ? Math.max(Math.abs(hausT.a), Math.abs(hausT.b)) + 0.12 : 0.52,
      zH = Math.min(r2(Math.max(2.1, hausT ? hausT.h + 0.08 : 0)), r2(u(xH + T) - 0.14));
    const S = [],
      L = [],
      C = [];
    // a piece: x.q the cross-section in cm and x.len the length in m of a timber (a row of the timber list), x.kg where the volume does not
    // say it, x.hilf: only for a time
    const st = (id, name, ph, lager, p, x = {}) => {
      const kg = x.kg != null ? x.kg : p.reduce((q, e) => q + rauminhalt(e) * (RHO[e.m] || 500), 0);
      S.push(
        Object.assign(
          {
            id,
            name,
            ph,
            lager,
            p: p.map(e => Object.assign({}, e, { ph: x.hilf ? 0 : ph })),
            m: p[0].m,
            mass: x.q ? [x.q[0], x.q[1], Math.round(x.len * 100)] : x.mass || null,
            kg: Math.max(0.2, Math.round(kg * 10) / 10),
          },
          x.hilf ? { hilf: true } : null,
          x.tuer ? { tuer: x.tuer } : null
        )
      );
      if (x.q && !x.hilf)
        L.push({ kat: x.kat || 'Tragwerk', bez: x.bez || name, q: x.q, len: Math.ceil(x.len * 20) / 20, n: 1, ph });
      return id;
    };
    const fl = (bez, m2, einheit, ph) => {
      if (m2 > 0) L.push({ kat: 'Wintergarten', bez, m2: r2(m2), einheit, ph });
    };
    // ---- the ground, the footings with their heads, edging stones between them
    st(
      'planum',
      'abgetragener Boden',
      1,
      'schuett',
      [
        OFFEN
          ? box('erde', -hw - 0.1, hw + 0.1, Y(0.02), Y(D + 0.1), 0.0, 0.012)
          : box('erde', -hw - 0.32, hw + 0.32, Y(0.02), Y(D + 0.32), 0.0, 0.012),
      ],
      { kg: 0 }
    );
    // a footing: below the ground F × F; its head carries the sill and ends flush with it inside, so the floor reaches up to the timber.
    // At the house: beside the slab with a strip of foam between, low enough to lie under the floor – a steel shoe lifts the door posts
    const FU = [],
      sH = 0.02 + F / 2,
      KB = 0.2, // the heads' width across the sill
      fund = (k, x, s, kopf, unter = null) => {
        FU.push([k, x, s, kopf, unter]);
      };
    // a porch: a footing under every post, its head low enough for the floor to run over it
    const oP = OFFEN ? [sW, ...(D > 2.55 ? [(sW + sV) / 2] : []), sV] : [];
    if (OFFEN) {
      for (const [k, sx] of [
        ['l', -1],
        ['r', 1],
      ])
        oP.forEach((s, i) => {
          const x = sx * (hw - T),
            m = i ? s : sH;
          fund(k + (i + 1), x, m, [x - F / 2, x + F / 2, m - F / 2, m + F / 2, 0.045]);
        });
      if (VER && o.gelaender)
        for (const [k, sx] of [
          ['1', -1],
          ['2', 1],
        ])
          fund('v' + k, sx * (bT / 2 + T), sV, [
            sx * (bT / 2 + T) - F / 2,
            sx * (bT / 2 + T) + F / 2,
            sV - F / 2,
            sV + F / 2,
            0.045,
          ]);
    } else
      for (const [k, sx] of [
        ['l', -1],
        ['r', 1],
      ]) {
        const x = sx * (hw - T),
          xk = sx < 0 ? [-hw - KB + 0.1, -hw + 0.1] : [hw - 0.1, hw + KB - 0.1];
        fund(k + '1', x, sH, [...xk, sH - F / 2, sH + F / 2, KOPF]);
        fund(k + '2', x, D / 2, [...xk, D / 2 - F / 2, D / 2 + F / 2, KOPF]);
        fund(k + '3', x, D - T, [...xk, D - T - F / 2, D - T + F / 2, KOPF]);
      }
    for (const [k, sx] of OFFEN
      ? []
      : [
          ['1', -1],
          ['2', 1],
        ]) {
      fund('h' + k, sx * xH, sH, [sx * xH - F / 2, sx * xH + F / 2, sH - F / 2, sH + F / 2, 0.045]);
      const x0 = sx < 0 ? -bT / 2 - KB : bT / 2;
      fund('v' + k, x0 + KB / 2, D - T, [x0, x0 + KB, D - 0.1, D - 0.1 + KB, KOPF]);
    }
    for (const [k, , , q] of FU)
      st('fund-' + k, 'Punktfundament', 1, 'schuett', [box('beton', q[0], q[1], Y(q[2]), Y(q[3]), -0.05, q[4], 'z')], {
        kg: Math.round((F * F * TIEF + (q[1] - q[0]) * (q[3] - q[2]) * Math.max(0, q[4])) * 2300),
      });
    st(
      'trenn',
      'Trennstreifen zum Haus',
      1,
      'klein',
      FU.filter(e => /^h|^[lr]1/.test(e[0])).map(([, , , q]) =>
        box('stoff', q[0], q[1], Y(0.001), Y(0.02), -0.05, Math.min(0.1, q[4]))
      ),
      { kg: 0.5 }
    );
    L.push({ kat: 'Fundament', bez: 'Punktfundamente (Beton)', m2: FU.length, einheit: 'Stück', ph: 1 });
    // edging stones 5 cm thick under the sills' inner half: they hold the gravel, keep mice and wind out
    let nRand = 0;
    const rand = (id, ax, fest, p0, p1, z1) => {
      const k = Math.max(1, Math.ceil((p1 - p0) / 1.0 - 1e-6)),
        b = (p1 - p0) / k;
      for (let i = 0; i < k; i++) {
        const p = p0 + b * i + 0.002,
          q = p0 + b * (i + 1) - 0.002;
        st(
          `rand-${id}${i}`,
          'Randstein',
          1,
          'stein',
          [
            ax === 'y'
              ? box('platte', fest, fest + 0.05, Y(p), Y(q), -0.05, z1, 'y')
              : box('platte', p, q, Y(fest), Y(fest + 0.05), -0.05, z1, 'x'),
          ],
          {
            mass: [5, 25, Math.round((q - p) * 100)],
            kg: Math.round((q - p) * 0.05 * 0.25 * 2300 * 10) / 10,
          }
        );
        nRand++;
      }
    };
    for (const [k, sx] of [
      ['l', -1],
      ['r', 1],
    ]) {
      if (OFFEN) {
        // the deck's edging stones stand outside the posts, the boards run over them
        if (VER) {
          rand(k + 'a', 'y', sx < 0 ? -hw - 0.05 : hw, 0.03, D + 0.05, BODEN - 0.0275);
          if (sx < 0) rand('v', 'x', D, -hw, hw, BODEN - 0.0275);
        }
        continue;
      }
      const x = sx < 0 ? -hw + 0.05 : hw - 0.1;
      rand(k + 'a', 'y', x, sH + F / 2, D / 2 - F / 2, KOPF);
      rand(k + 'b', 'y', x, D / 2 + F / 2, D - T - F / 2, KOPF);
      rand('v' + k, 'x', D - 0.1, sx < 0 ? -hw + 0.1 : bT / 2 + KB, sx < 0 ? -bT / 2 - KB : hw - 0.1, KOPF);
    }
    if (!OFFEN) rand('t', 'x', D - 0.1, -bT / 2, bT / 2, 0.03);
    // ---- the frame: sills on a strip of felt, posts, plates
    const Q = [10, 10];
    if (OFFEN) vorbau();
    else gestell();
    // a porch's posts on steel shoes, the plates on them, a brace in every corner
    function vorbau() {
      const zQ = KOPF + 0.05;
      for (const [k, sx] of [
        ['l', -1],
        ['r', 1],
      ]) {
        const wo = k === 'l' ? 'links' : 'rechts',
          x = sx * (hw - T);
        oP.forEach((s, i) =>
          st(
            `pfosten-${k}${i}`,
            (i ? (i === oP.length - 1 ? 'Eckpfosten vorn ' : 'Mittelpfosten ') : 'Pfosten am Haus ') + wo,
            3,
            'holz',
            [
              box('holz', x - T, x + T, Y(s - T), Y(s + T), zQ, zR0, 'z'),
              box('stahl', x - 0.045, x + 0.045, Y(s - 0.045), Y(s + 0.045), 0.045, zQ),
            ],
            {
              q: Q,
              len: zR0 - zQ,
              bez: 'Pfosten',
            }
          )
        );
        st(
          'raehm-' + k,
          'Rähm ' + wo,
          3,
          'holz',
          [box('holz', x - T, x + T, Y(0.06), Y(D + VORN - 0.04), zR0, zR1, 'y')],
          { q: [10, 12], len: D + VORN - 0.1, bez: 'Rähm' }
        );
        // braces from the posts up to the plate: 45°, half a metre
        const bug = Math.min(0.55, (oP[1] - oP[0]) / 2 - 0.12),
          B = [];
        oP.forEach((s, i) => {
          if (i) B.push([s - T, -1]);
          if (i < oP.length - 1) B.push([s + T, 1]);
        });
        B.forEach(([s, r], i) =>
          st(
            `kopfband-${k}${i}`,
            `Kopfband ${wo} ${i + 1}`,
            3,
            'holz',
            [
              stab(
                'holz',
                [x, Y(s + r * 0.02), zR0 - bug - 0.02],
                [x, Y(s + r * (bug + 0.02)), zR0 - 0.02],
                [0.08, 0.08]
              ),
            ],
            { q: [8, 8], len: bug * 1.42 + 0.1, bez: 'Kopfband' }
          )
        );
      }
      st(
        'schlossschrauben',
        'Schlüsselschrauben im Langloch',
        3,
        'klein',
        [-1, 1].flatMap(sx =>
          [0.7, 1.55].map(z => pipe('stahl', 'y', [sx * (hw - T), Y(sW + T + 0.004), z], 0.012, 0.016, { cap: true }))
        ),
        { kg: 0.8 }
      );
      if (nRand) fl('Randsteine 100 × 25 × 5', nRand, 'Stück', 1);
      fl('Pfostenschuhe', FU.length, 'Stück', 3);
      if (!(VER && o.gelaender)) return;
      // railings: a field between two posts is screwed together on the trestles and set as a whole; 1.5 m stay open in front
      for (const [k, sx] of [
        ['l', -1],
        ['r', 1],
      ])
        st(
          'gpfosten-' + k,
          'Geländerpfosten ' + (k === 'l' ? 'links' : 'rechts'),
          7,
          'holz',
          [
            box('holz', sx * (bT / 2 + T) - T, sx * (bT / 2 + T) + T, Y(sV - T), Y(sV + T), zQ, BODEN + 0.98, 'z'),
            box('stahl', sx * (bT / 2 + T) - 0.045, sx * (bT / 2 + T) + 0.045, Y(sV - 0.045), Y(sV + 0.045), 0.045, zQ),
          ],
          {
            q: Q,
            len: BODEN + 0.98 - zQ,
            bez: 'Geländerpfosten',
          }
        );
      const feld = (id, wo, ax, fest, p, q) => {
        const b = (lo, hi, t, u0, u1, g) =>
            ax === 'y'
              ? box('moebel', fest - t, fest + t, Y(lo), Y(hi), u0, u1, g)
              : box('moebel', lo, hi, Y(fest - t), Y(fest + t), u0, u1, g),
          nS = Math.max(1, Math.round((q - p) / 0.13)),
          e = (q - p) / nS;
        st(
          'feld-' + id,
          'Geländerfeld ' + wo,
          7,
          'holz',
          [
            b(p, q, 0.05, BODEN + 0.86, BODEN + 0.9, ax),
            b(p, q, 0.02, BODEN + 0.08, BODEN + 0.14, ax),
            ...Array.from({ length: nS - 1 }, (_, i) =>
              b(p + e * (i + 1) - 0.018, p + e * (i + 1) + 0.018, 0.018, BODEN + 0.14, BODEN + 0.86, 'z')
            ),
          ],
          { mass: [10, 82, Math.round((q - p) * 100)] }
        );
        L.push({ kat: 'Veranda', bez: 'Geländer', m2: r2(q - p), einheit: 'm', ph: 7 });
      };
      for (const [k, sx] of [
        ['l', -1],
        ['r', 1],
      ]) {
        const wo = k === 'l' ? 'links' : 'rechts';
        for (let i = 0; i + 1 < oP.length; i++)
          feld(k + i, oP.length > 2 ? `${wo} ${i + 1}` : wo, 'y', sx * (hw - T), oP[i] + T, oP[i + 1] - T);
        feld('v' + k, 'vorn ' + wo, 'x', sV, sx < 0 ? -(hw - 0.1) : bT / 2 + 0.1, sx < 0 ? -(bT / 2 + 0.1) : hw - 0.1);
      }
    }
    function gestell() {
      st(
        'pappe',
        'Streifen Dachpappe',
        3,
        'klein',
        // along the whole sills: over the heads and the edging stones, so no draught gets in under the timber
        [
          box('dach_pappe', -hw - 0.01, -hw + 0.11, Y(0.03), Y(D + 0.01), KOPF, zS0),
          box('dach_pappe', hw - 0.11, hw + 0.01, Y(0.03), Y(D + 0.01), KOPF, zS0),
          box('dach_pappe', -hw + 0.11, -bT / 2, Y(D - 0.11), Y(D + 0.01), KOPF, zS0),
          box('dach_pappe', bT / 2, hw - 0.11, Y(D - 0.11), Y(D + 0.01), KOPF, zS0),
        ],
        { kg: 1.5 }
      );
      fl('Randsteine 100 × 25 × 5', nRand, 'Stück', 1);
      for (const [k, x] of [
        ['l', -(hw - T)],
        ['r', hw - T],
      ]) {
        const wo = k === 'l' ? 'links' : 'rechts';
        st('schwelle-' + k, 'Schwelle ' + wo, 3, 'holz', [box('holz', x - T, x + T, Y(0.06), Y(D), zS0, zS1, 'y')], {
          q: Q,
          len: D - 0.06,
          bez: 'Schwelle',
        });
        sP.forEach((s, i) =>
          st(
            `pfosten-${k}${i}`,
            i === 0 ? `Eckpfosten am Haus ${wo}` : i === n ? `Eckpfosten vorn ${wo}` : `Pfosten ${wo} ${i}`,
            3,
            'holz',
            [box('holz', x - T, x + T, Y(s - T), Y(s + T), zS1, zR0, 'z')],
            {
              q: Q,
              len: zR0 - zS1,
              bez: 'Pfosten',
            }
          )
        );
        st(
          'raehm-' + k,
          'Rähm ' + wo,
          3,
          'holz',
          [box('holz', x - T, x + T, Y(0.06), Y(D + VORN - 0.04), zR0, zR1, 'y')],
          {
            q: [10, 12],
            len: D + VORN - 0.1,
            bez: 'Rähm',
          }
        );
        // the front sill from the corner to the door post
        const x0 = k === 'l' ? -(hw - 0.1) : xT - T,
          x1 = k === 'l' ? -(xT - T) : hw - 0.1;
        st(
          'schwelle-v' + k,
          'Schwelle vorn ' + wo,
          3,
          'holz',
          [box('holz', x0, x1, Y(sV - T), Y(sV + T), zS0, zS1, 'x')],
          { q: Q, len: x1 - x0, bez: 'Schwelle' }
        );
      }
      // a frame across: posts beside the door, the lintel, the stub that carries the ridge purlin
      const rahmen = (k, s, x, zt, unten, wo) => {
        for (const [q, sx] of [
          ['l', -1],
          ['r', 1],
        ]) {
          const xa = sx * x - T,
            xb = sx * x + T,
            teile = [
              prism('holz', 'y', Y(s - T), Y(s + T), [
                [xa, unten],
                [xb, unten],
                [xb, u(xb)],
                [xa, u(xa)],
              ]),
            ];
          if (k === 'h')
            teile.push(box('stahl', sx * x - 0.045, sx * x + 0.045, Y(s - 0.045), Y(s + 0.045), 0.045, unten));
          st(`stiel-${k}${q}`, `Türpfosten ${wo} ${q === 'l' ? 'links' : 'rechts'}`, 3, 'holz', teile, {
            q: Q,
            len: u(x - T) - unten,
            bez: 'Türpfosten',
          });
        }
        st(
          'sturz-' + k,
          'Sturzriegel ' + wo,
          3,
          'holz',
          [box('holz', -x + T, x - T, Y(s - T), Y(s + T), zt, zt + 0.12, 'x')],
          {
            q: [10, 12],
            len: 2 * x - 0.1,
            bez: 'Sturzriegel',
          }
        );
        st(
          'firststiel-' + k,
          'Firststiel ' + wo,
          3,
          'holz',
          [box('holz', -T, T, Y(s - T), Y(s + T), zt + 0.12, zP0, 'z')],
          {
            q: Q,
            len: zP0 - zt - 0.12,
            bez: 'Firststiel',
          }
        );
      };
      rahmen('h', sW, xH, zH, KOPF + 0.05, 'am Haus');
      // what holds the frame at the house: screws into its studs, in upright slotted holes – they carry no load
      st(
        'schlossschrauben',
        'Schlüsselschrauben im Langloch',
        3,
        'klein',
        [-1, 1]
          .flatMap(sx => [...[0.75, 1.75].map(z => [sx * xH, z]), [sx * (hw - T), 1.3]])
          .map(([x, z]) => pipe('stahl', 'y', [x, Y(sW + T + 0.004), z], 0.012, 0.016, { cap: true })),
        { kg: 1.2 }
      );
      rahmen('v', sV, xT, zT, zS1, 'vorn');
      for (const [k, sx] of [
        ['l', -1],
        ['r', 1],
      ]) {
        const wo = k === 'l' ? 'links' : 'rechts',
          x0 = sx < 0 ? -(hw - 0.1) : xT + T,
          x1 = sx < 0 ? -(xT + T) : hw - 0.1;
        st(
          'riegel-v' + k,
          'Riegel oben vorn ' + wo,
          3,
          'holz',
          [box('holz', x0, x1, Y(sV - T), Y(sV + T), zR0, zR1, 'x')],
          { q: [10, 12], len: x1 - x0, bez: 'Riegel' }
        );
        if (bruest === 'holz') {
          st(
            'brust-v' + k,
            'Brüstungsriegel vorn ' + wo,
            3,
            'holz',
            [box('holz', x0, x1, Y(sV - T), Y(sV + T), zB0, zB1, 'x')],
            { q: [10, 6], len: x1 - x0, bez: 'Brüstungsriegel' }
          );
          for (let i = 0; i < n; i++)
            st(
              `brust-${k}${i}`,
              `Brüstungsriegel ${wo} ${i + 1}`,
              3,
              'holz',
              [box('holz', sx * (hw - T) - T, sx * (hw - T) + T, Y(sP[i] + T), Y(sP[i + 1] - T), zB0, zB1, 'y')],
              {
                q: [10, 6],
                len: a - 0.1,
                bez: 'Brüstungsriegel',
              }
            );
        }
      }
    }
    // ---- the roof's timbers
    if (OFFEN)
      // no purlin: a ridge board the pairs of rafters lean against
      st(
        'firstpfette',
        'Firstbrett',
        4,
        'holz',
        [box('holz', -0.015, 0.015, Y(0.03), Y(D + VORN - 0.04), ob(0) - 0.17, ob(0) - 0.008, 'y')],
        { q: [3, 16], len: D + VORN - 0.07, kat: 'Dach' }
      );
    else
      st(
        'firstpfette',
        'Firstpfette',
        4,
        'holz',
        [box('holz', -0.04, 0.04, Y(0.03), Y(D + VORN - 0.04), zP0, zP1, 'y')],
        { q: [8, 16], len: D + VORN - 0.07, kat: 'Dach' }
      );
    const xE = hw + UEB, // the rafters' ends
      lSp = xE / cos,
      xF = OFFEN ? 0.0155 : 0.001; // where they meet: at the ridge board, or one another
    sP.forEach((s, i) => {
      for (const [k, sx] of [
        ['l', -1],
        ['r', 1],
      ])
        st(
          `sparren-${k}${i}`,
          `Sparren ${i + 1} ${k === 'l' ? 'links' : 'rechts'}`,
          4,
          'holz',
          [
            prism('holz', 'y', Y(s - 0.04), Y(s + 0.04), [
              [sx * xF, u(xF)],
              [sx * xE, u(xE)],
              [sx * xE, ob(xE)],
              [sx * xF, ob(xF)],
            ]),
          ],
          { q: [8, 12], len: lSp + 0.05, bez: 'Sparren', kat: 'Dach' }
        );
    });
    // a porch: every pair of rafters is held together by two planks across, high enough to walk under
    const zZ = Math.max(zR1 + 0.02, (boden === 'dielen' ? BODEN : 0.03) + 2.06);
    if (OFFEN)
      sP.forEach((s, i) => {
        const xb = Math.min(xE - 0.05, (ob(0) - zZ) / tan - 0.015),
          xt = Math.min(xE - 0.05, (ob(0) - zZ - 0.12) / tan - 0.015);
        for (const [k, q] of [
          ['a', -1],
          ['b', 1],
        ])
          st(
            `zange-${i}${k}`,
            `Zange ${i + 1} ${k === 'a' ? 'hinten' : 'vorn'}`,
            4,
            'holz',
            [
              prism('holz', 'y', Y(s + (q < 0 ? -0.08 : 0.04)), Y(s + (q < 0 ? -0.04 : 0.08)), [
                [-xb, zZ],
                [xb, zZ],
                [xt, zZ + 0.12],
                [-xt, zZ + 0.12],
              ]),
            ],
            { q: [4, 12], len: 2 * xb, bez: 'Zange', kat: 'Dach' }
          );
      });
    // a steel strap under the rafters of each slope, one rising to the front, one to the back: the light covering does not brace the roof
    for (const [k, sx] of [
      ['l', -1],
      ['r', 1],
    ]) {
      const p = [sx * (hw - 0.12), sx * 0.09].map(x => [x, u(x) - 0.002]),
        [s0, s1] = k === 'l' ? [sP[0], sP[n]] : [sP[n], sP[0]];
      st(
        'rispe-' + k,
        'Windrispenband ' + (k === 'l' ? 'links' : 'rechts'),
        4,
        'klein',
        [
          stab(
            'stahl',
            [p[0][0], Y(s0), p[0][1]],
            [p[1][0], Y(s1), p[1][1]],
            [0.04, 0.003],
            [r3(sx * Math.sin(Math.atan(tan))), 0, r3(cos)]
          ),
        ],
        { kg: 3 }
      );
    }
    // ---- the covering: panels between the rafters' middles, a strip over the front overhang, bars, ridge cap, flashing at the wall
    const dk = dach === 'dicht' ? 0.026 : dach === 'steg' ? 0.016 : 0.01,
      md = dach === 'steg' ? 'wgsteg' : 'glas',
      platteName = dach === 'steg' ? 'Stegplatte' : 'VSG-Scheibe',
      steg98 = dach === 'steg',
      haut = (x0, x1, z0, h) => [
        [x0, ob(x0) + z0],
        [x1, ob(x1) + z0],
        [x1, ob(x1) + z0 + h],
        [x0, ob(x0) + z0 + h],
      ],
      Ld = D + VORN - 0.05,
      bahnen = ['schindel', 'pappe'].includes(o.deck); // courses along the eaves, else sheets from the eaves to the ridge
    if (dach === 'dicht') {
      const nS = Math.round(xE / cos / 0.14),
        dx = xE / nS;
      for (const [k, sx] of [
        ['l', -1],
        ['r', 1],
      ]) {
        const wo = k === 'l' ? 'links' : 'rechts';
        for (let i = nS - 1; i >= 0; i--)
          st(
            `schalung-${k}${nS - 1 - i}`,
            'Schalbrett ' + wo,
            5,
            'bretter',
            [
              prism(
                'schal',
                'y',
                Y(0.03),
                Y(0.03 + Ld),
                haut(sx * (dx * i + 0.002), sx * (dx * (i + 1) - 0.002), 0, 0.022)
              ),
            ],
            {
              mass: [Math.round((dx / cos) * 1000) / 10, 2.2, Math.round(Ld * 100)],
            }
          );
        st(
          'vordeck-' + k,
          'Vordeckbahn ' + wo,
          5,
          'klein',
          [prism('dach_pappe', 'y', Y(0.025), Y(0.035 + Ld), haut(sx * 0.001, sx * (xE + 0.01), 0.022, 0.003))],
          { kg: r2(((Ld * xE) / cos) * 1.1) }
        );
        if (bahnen) {
          const nC = Math.max(3, Math.round(xE / cos / 0.5)),
            cx = xE / nC;
          for (let i = nC - 1; i >= 0; i--)
            st(
              `deckung-${k}${nC - 1 - i}`,
              `${o.deck === 'schindel' ? 'Schindelreihen' : 'Dachbahn'} ${wo} ${nC - i}`,
              5,
              'platten',
              [
                prism(
                  'dach_' + o.deck,
                  'y',
                  Y(0.02),
                  Y(0.04 + Ld),
                  haut(sx * (cx * i + (i ? 0 : 0.01)), sx * (cx * (i + 1) + 0.035), 0.0255 + 0.0008 * (nC - i), 0.004)
                ),
              ],
              {
                kg: r2(((Ld * cx) / cos) * 9),
              }
            );
        } else {
          const nB = Math.max(2, Math.ceil(Ld / 1.02)),
            b = Ld / nB;
          for (let i = 0; i < nB; i++)
            st(
              `deckung-${k}${i}`,
              `Blechtafel ${wo} ${i + 1}`,
              5,
              'blech',
              [
                prism(
                  'dach_blech',
                  'y',
                  Y(0.03 + b * i),
                  Y(0.03 + b * (i + 1)),
                  haut(sx * 0.015, sx * (xE + 0.045), 0.0255, 0.006)
                ),
                // the seam to the next sheet stands up
                prism(
                  'dach_blech',
                  'y',
                  Y(0.03 + b * (i + 1) - 0.022),
                  Y(0.03 + b * (i + 1) - 0.002),
                  haut(sx * 0.06, sx * (xE + 0.045), 0.0315, 0.014)
                ),
              ],
              { mass: [Math.round(b * 100), 0.1, Math.round((xE / cos) * 100)], kg: r2(((b * xE) / cos) * 5.5) }
            );
        }
      }
      const m2 = (2 * Ld * xE) / cos;
      L.push(
        { kat: 'Dach', bez: 'Dachschalung (Rauspund 20 mm)', m2: r2(m2), einheit: 'm²', ph: 5 },
        {
          kat: 'Dach',
          bez: GBKAT.nameOf(GBKAT.DECKUNG, bahnen ? o.deck : 'blech'),
          m2: r2(m2 * 1.05),
          einheit: 'm²',
          ph: 5,
        }
      );
    }
    for (const [k, sx] of [
      ['l', -1],
      ['r', 1],
    ]) {
      const wo = k === 'l' ? 'links' : 'rechts';
      for (let i = 0; i <= n && dach !== 'dicht'; i++) {
        // (98 cm wide, the joint on the rafter's middle; at the house one reaches to the wall: cut from a panel of 1.20 m)
        const f = steg98 ? Math.max(0.012, a - 0.98) / 2 : 0.006,
          s0 = i === 0 ? 0.03 : sP[i] + f,
          s1 = i < n ? sP[i + 1] - f : D + VORN;
        st(
          `platte-${k}${i}`,
          i < n ? `${platteName} ${wo} ${i + 1}` : `Randstreifen ${wo}`,
          5,
          'platten',
          [prism(md, 'y', Y(s0), Y(s1), haut(sx * 0.03, sx * (xE + 0.04), 0.006, dk))],
          { mass: [Math.round((s1 - s0) * 100), dk * 100, Math.round((xE / cos) * 100)] }
        );
      }
      (dach === 'dicht' ? [] : sP).forEach((s, i) =>
        st(
          `profil-${k}${i}`,
          `Deckprofil ${wo} ${i + 1}`,
          5,
          'blech',
          [prism('zink', 'y', Y(s - 0.03), Y(s + 0.03), haut(sx * 0.05, sx * (xE + 0.03), 0.006 + dk, 0.01))],
          { kg: 1.2 }
        )
      );
      // under the house's verge: a leg on the covering, a leg up the wall
      st(
        'blech-' + k,
        'Anschlussblech ' + wo,
        5,
        'blech',
        [
          prism('zink', 'y', Y(0.014), Y(0.15), haut(sx * 0.02, sx * (xE + 0.02), 0.012 + dk, 0.002)),
          prism('zink', 'y', Y(0.012), Y(0.015), haut(sx * 0.02, sx * (xE + 0.02), 0.012 + dk, 0.12)),
        ],
        { kg: 2.6 }
      );
      st(
        'wind-' + k,
        'Windbrett vorn ' + wo,
        5,
        'bretter',
        [
          prism('schal', 'y', Y(D + VORN - 0.04), Y(D + VORN - 0.018), [
            [sx * 0.002, ob(0) - 0.15],
            [sx * xE, ob(xE) - 0.15],
            [sx * xE, ob(xE)],
            [sx * 0.002, ob(0)],
          ]),
        ],
        { mass: [2, 15, Math.round(lSp * 100)] }
      );
    }
    {
      const t = 0.018 + dk;
      st(
        'first-haube',
        'Firsthaube',
        5,
        'blech',
        [
          prism('zink', 'y', Y(0.02), Y(D + VORN), [
            [-0.14, ob(0.14) + t],
            [0, ob(0) + t],
            [0.14, ob(0.14) + t],
            [0.14, ob(0.14) + t + 0.003],
            [0, ob(0) + t + 0.003],
            [-0.14, ob(0.14) + t + 0.003],
          ]),
        ],
        { kg: 3.4 }
      );
    }
    if (dach !== 'dicht') {
      fl(
        dach === 'steg' ? 'Stegplatten 16 mm (Polycarbonat)' : 'Überkopfglas VSG',
        (2 * (D + VORN) * xE) / cos,
        'm²',
        5
      );
      fl('Deckprofile mit Dichtung', (2 * (n + 1) * xE) / cos, 'm', 5);
    }
    fl('Firsthaube und Anschlussblech (Zink)', D + VORN + (2 * xE) / cos, 'm', 5);
    // ---- the parapet: panels that brace the frame, upright boards outside
    const felder = []; // the bays to fill: { k, ax: 'y' side | 'x' front, x | s, a0, a1, name }
    for (const [k, sx] of [
      ['l', -1],
      ['r', 1],
    ])
      for (let i = 0; i < n; i++)
        felder.push({
          id: k + i,
          ax: 'y',
          fest: sx * (hw - T),
          aus: sx,
          a0: sP[i] + T,
          a1: sP[i + 1] - T,
          wo: `${k === 'l' ? 'links' : 'rechts'} ${i + 1}`,
        });
    felder.push(
      { id: 'vl', ax: 'x', fest: sV, aus: 1, a0: -(hw - 0.1), a1: -(xT + T), wo: 'vorn links' },
      { id: 'vr', ax: 'x', fest: sV, aus: 1, a0: xT + T, a1: hw - 0.1, wo: 'vorn rechts' }
    );
    // a box in a bay: along a0…a1, across the wall t0…t1 (outward positive from its middle line)
    const imFeld = (f, m, p, q, t0, t1, z0, z1, g) => {
      const lo = f.fest + Math.min(f.aus * t0, f.aus * t1),
        hi = f.fest + Math.max(f.aus * t0, f.aus * t1);
      return f.ax === 'y' ? box(m, lo, hi, Y(p), Y(q), z0, z1, g) : box(m, p, q, Y(lo), Y(hi), z0, z1, g);
    };
    if (OFFEN) fl('Winkelverbinder und Holzschrauben', 1, 'Satz', 3);
    else if (RAUM) waende();
    else if (bruest === 'holz') {
      for (const f of felder)
        st(
          'steif-' + f.id,
          'Aussteifungsplatte ' + f.wo,
          3,
          'platten',
          [imFeld(f, 'schal', f.a0 + 0.003, f.a1 - 0.003, -0.05, -0.035, zS1, zB0, 'x')],
          { mass: [Math.round((f.a1 - f.a0) * 100), 1.5, Math.round((zB0 - zS1) * 100)] }
        );
      // boards outside: over the posts' faces, 14 cm wide with 4 mm between them, from below the sill to the rail
      const reihe = (k, name, ax, fest, aus, p, q) => {
        const nB = Math.max(1, Math.ceil((q - p) / 0.144 - 0.02)),
          b = (q - p) / nB; // (the last one is sawn narrower in earnest; here they share it)
        for (let i = 0; i < nB; i++)
          st(
            `brett-${k}${i}`,
            `Brüstungsbrett ${name}`,
            6,
            'bretter',
            [
              imFeld(
                { ax, fest, aus },
                'fassV',
                p + b * i + 0.002,
                p + b * (i + 1) - 0.002,
                T,
                T + 0.02,
                zS0 - 0.03,
                zB1 - 0.01,
                'z'
              ),
            ],
            {
              mass: [Math.round((b - 0.004) * 1000) / 10, 2, Math.round((zB1 - 0.01 - zS0 + 0.03) * 100)],
            }
          );
        return (q - p) * (zB1 - zS0 + 0.02);
      };
      const m2 =
        reihe('l', 'links', 'y', -(hw - T), -1, 0.07, D) +
        reihe('r', 'rechts', 'y', hw - T, 1, 0.07, D) +
        reihe('vl', 'vorn links', 'x', sV, 1, -hw - 0.02, -(xT - T)) +
        reihe('vr', 'vorn rechts', 'x', sV, 1, xT - T, hw + 0.02);
      // the window board on the rail
      for (const f of felder)
        st(
          'sims-' + f.id,
          'Fensterbank ' + f.wo,
          6,
          'bretter',
          [imFeld(f, 'boden', f.a0, f.a1, -0.07, 0.09, zB1, zB1 + 0.022, f.ax)],
          { mass: [16, 2.2, Math.round((f.a1 - f.a0) * 100)] }
        );
      L.push({ kat: 'Wände', bez: 'Brüstung, Bretter 20 mm', m2: r2(m2 * 1.08), einheit: 'm²', ph: 6 });
      fl(
        'Dreischichtplatten 15 mm (Aussteifung)',
        felder.reduce((q, f) => q + (f.a1 - f.a0) * (zB0 - zS1), 0),
        'm²',
        3
      );
    } else
      for (const f of felder.filter((e, i) => e.ax === 'y' && (i % n === 0 || i % n === n - 1))) {
        // no parapet: crossed steel straps brace the bays at the corners
        const h0 = zS1 + 0.02,
          h1 = zR0 - 0.02,
          p = Y(f.a0 + 0.01),
          q = Y(f.a1 - 0.01),
          x = f.fest - f.aus * 0.035;
        st(
          'kreuz-' + f.id,
          'Stahlband-Kreuz ' + f.wo,
          3,
          'klein',
          [
            prism('stahl', 'x', x - 0.002, x + 0.002, [
              [p, h0],
              [p + 0.03, h0],
              [q, h1],
              [q - 0.03, h1],
            ]),
            prism('stahl', 'x', x - 0.006, x - 0.002, [
              [q, h0],
              [q - 0.03, h0],
              [p, h1],
              [p + 0.03, h1],
            ]),
          ],
          { kg: 1 }
        );
        fl('Stahlband-Kreuze mit Spannschloss', 1, 'Stück', 3);
      }
    // ---- a room's walls: panels inside from the sill to the plate, upright boards with strips over their joints outside, windows
    function waende() {
      const m = Math.floor((n - 1) / 2),
        F2 =
          { keine: [], eins: ['r' + m], zwei: ['l' + m, 'r' + m] }[o.fenster] ||
          felder.filter(f => f.ax === 'y').map(f => f.id),
        z0 = zS0 - 0.03;
      let m2 = 0,
        nF = 0,
        plM2 = 0;
      for (const f of felder) {
        const fe = F2.includes(f.id),
          b = f.a1 - f.a0,
          bw = Math.min(0.72, b - 0.14),
          c = (f.a0 + f.a1) / 2;
        f.fe = fe ? [c - bw / 2, c + bw / 2, 0.95, Math.min(1.62, zR0 - 0.08)] : null;
        const pl = (p, q, u0, u1) => imFeld(f, 'schal', p, q, -0.05, -0.035, u0, u1, 'x'),
          A0 = f.a0 + 0.003,
          A1 = f.a1 - 0.003;
        st(
          'steif-' + f.id,
          (fe ? 'Wandplatte mit Ausschnitt ' : 'Wandplatte ') + f.wo,
          3,
          'platten',
          fe
            ? [
                pl(A0, A1, zS1, f.fe[2]),
                pl(A0, A1, f.fe[3], zR0),
                pl(A0, f.fe[0], f.fe[2], f.fe[3]),
                pl(f.fe[1], A1, f.fe[2], f.fe[3]),
              ]
            : [pl(A0, A1, zS1, zR0)],
          {
            mass: [Math.round(b * 100), 1.5, Math.round((zR0 - zS1) * 100)],
          }
        );
        plM2 += b * (zR0 - zS1);
        if (!fe) continue;
        for (const [id, na, u0] of [
          ['brust-', 'Fensterriegel unten ', f.fe[2] - 0.06],
          ['kopf-', 'Fensterriegel oben ', f.fe[3]],
        ])
          st(id + f.id, na + f.wo, 3, 'holz', [imFeld(f, 'holz', f.a0, f.a1, -T + 0.015, T, u0, u0 + 0.06, f.ax)], {
            q: [10, 6],
            len: b,
            bez: 'Fensterriegel',
          });
        const [p, q, u0, u1] = [f.fe[0] + 0.006, f.fe[1] - 0.006, f.fe[2] + 0.006, f.fe[3] - 0.006],
          R = 0.055;
        st(
          'fluegel-' + f.id + '0',
          'Fenster ' + f.wo,
          6,
          'glas',
          [
            imFeld(f, 'trimw', p, p + R, 0.01, 0.055, u0, u1, 'z'),
            imFeld(f, 'trimw', q - R, q, 0.01, 0.055, u0, u1, 'z'),
            imFeld(f, 'trimw', p + R, q - R, 0.01, 0.055, u0, u0 + R, f.ax),
            imFeld(f, 'trimw', p + R, q - R, 0.01, 0.055, u1 - R, u1, f.ax),
            imFeld(f, 'glas', p + R - 0.008, q - R + 0.008, 0.028, 0.034, u0 + R - 0.008, u1 - R + 0.008),
          ],
          { mass: [Math.round((q - p) * 100), 5, Math.round((u1 - u0) * 100)] }
        );
        // the sill board: out over the boards
        st(
          'sims-' + f.id,
          'Fensterbrett ' + f.wo,
          6,
          'bretter',
          [imFeld(f, 'boden', f.fe[0] - 0.04, f.fe[1] + 0.04, T, T + 0.075, f.fe[2] - 0.022, f.fe[2], f.ax)],
          { mass: [8, 2.2, Math.round((f.fe[1] - f.fe[0] + 0.08) * 100)] }
        );
        nF++;
      }
      // boards: evenly from edge to edge, so that a window's edge is a board's edge; oben(x): how high they go
      const reihe = (k, name, f, kanten, oben) => {
        let nr = 0;
        for (let e = 0; e + 1 < kanten.length; e++) {
          const [p, fe] = kanten[e],
            q = kanten[e + 1][0],
            nB = Math.max(1, Math.round((q - p) / 0.145)),
            b = (q - p) / nB;
          for (let i = 0; i < nB; i++) {
            const A0 = p + b * i + 0.002,
              A1 = p + b * (i + 1) - 0.002,
              stueck = (u0, u1) =>
                u1
                  ? imFeld(f, 'fassV', A0, A1, T, T + 0.02, u0, u1, 'z')
                  : prism('fassV', 'y', Y(f.fest + T), Y(f.fest + T + 0.02), [
                      [A0, u0],
                      [A1, u0],
                      [A1, oben(A1)],
                      [A0, oben(A0)],
                    ]),
              teile =
                f.ax === 'x'
                  ? [stueck(fe || z0)]
                  : fe
                    ? [stueck(z0, fe[2] - 0.022), stueck(fe[3], oben())]
                    : [stueck(z0, oben())];
            const h = teile.reduce(
              (v, t) => v + (t.t === 'box' ? t.a[5] - t.a[4] : (oben(A0) + oben(A1)) / 2 - (fe || z0)),
              0
            );
            // the strip over the joint before this board
            if (nr && (i || kanten[e][1] === undefined)) {
              const x = p + b * i;
              teile.push(
                ...teile.slice().map(t =>
                  t.t === 'box'
                    ? imFeld(f, 'fassV', x - 0.022, x + 0.022, T + 0.02, T + 0.038, t.a[4], t.a[5], 'z')
                    : prism('fassV', 'y', Y(f.fest + T + 0.02), Y(f.fest + T + 0.038), [
                        [x - 0.022, fe || z0],
                        [x + 0.022, fe || z0],
                        [x + 0.022, oben(x + 0.022)],
                        [x - 0.022, oben(x - 0.022)],
                      ])
                )
              );
            }
            st(`brett-${k}${nr}`, `Wandbrett ${name}`, 6, 'bretter', teile, {
              mass: [Math.round(b * 1000) / 10, 2, Math.round(h * 100)],
            });
            m2 += b * h;
            nr++;
          }
        }
      };
      for (const [k, sx, wo] of [
        ['l', -1, 'links'],
        ['r', 1, 'rechts'],
      ]) {
        const kanten = [[0.07]];
        for (const f of felder) if (f.id[0] === k && f.fe) kanten.push([f.fe[0] - 0.0, f.fe], [f.fe[1] + 0.0]);
        kanten.push([D]);
        reihe(k, wo, { ax: 'y', fest: sx * (hw - T), aus: sx }, kanten, () => zR1 - 0.022);
      }
      const vorn = { ax: 'x', fest: sV, aus: 1 },
        dachU = x => ob(Math.min(Math.abs(x), hw + 0.02)) - 0.004;
      reihe('vl', 'vorn links', vorn, [[-hw - 0.02], [-(xT - T)]], dachU);
      reihe('vr', 'vorn rechts', vorn, [[xT - T], [hw + 0.02]], dachU);
      reihe('vo', 'über der Tür', vorn, [[-(xT - T), zT + 0.012], [0, zT + 0.012], [xT - T]], dachU);
      L.push({ kat: 'Wände', bez: 'Boden-Deckelschalung', m2: r2(m2 * 1.35), einheit: 'm²', ph: 6 });
      fl('Dreischichtplatten 15 mm (Aussteifung)', plM2, 'm²', 3);
      if (nF) L.push({ kat: 'Türen und Fenster', bez: 'Fenster 70 × 65 cm', m2: nF, einheit: 'Stück', ph: 6 });
    }
    // ---- what the bays are filled with
    const zF0 = bruest === 'holz' ? zB1 + 0.022 : zS1,
      zF1 = zR0;
    let nFl = 0,
      glasM2 = 0;
    for (const f of RAUM || OFFEN ? [] : felder) {
      const b = f.a1 - f.a0;
      if (wand === 'fluegel') {
        const k = Math.max(1, Math.round(b / 0.47)),
          bf = (b - 0.008 * (k + 1)) / k;
        for (let i = 0; i < k; i++) {
          const p = f.a0 + 0.008 + i * (bf + 0.008),
            q = p + bf,
            z0 = zF0 + 0.008,
            z1 = zF1 - 0.008,
            R = 0.05,
            zq = z0 + (z1 - z0) * 0.64;
          st(
            `fluegel-${f.id}${i}`,
            `Fensterflügel ${f.wo}${k > 1 ? (i ? ' b' : ' a') : ''}`,
            6,
            'glas',
            [
              imFeld(f, 'trimw', p, p + R, -0.005, 0.035, z0, z1, 'z'),
              imFeld(f, 'trimw', q - R, q, -0.005, 0.035, z0, z1, 'z'),
              imFeld(f, 'trimw', p + R, q - R, -0.005, 0.035, z0, z0 + R + 0.015, f.ax),
              imFeld(f, 'trimw', p + R, q - R, -0.005, 0.035, z1 - R, z1, f.ax),
              imFeld(f, 'trimw', p + R, q - R, 0, 0.03, zq - 0.014, zq + 0.014, f.ax),
              imFeld(f, 'glas', p + R - 0.008, q - R + 0.008, 0.012, 0.016, z0 + R, z1 - R + 0.008),
            ],
            { mass: [Math.round(bf * 100), 4, Math.round((z1 - z0) * 100)] }
          );
          nFl++;
        }
      } else {
        const m = wand === 'steg' ? 'wgsteg' : 'glas',
          dicke = wand === 'steg' ? 0.016 : 0.008;
        st(
          'scheibe-' + f.id,
          `${wand === 'steg' ? 'Stegplatte' : 'Scheibe'} ${f.wo}`,
          6,
          'glas',
          [
            imFeld(f, m, f.a0 + 0.006, f.a1 - 0.006, 0, dicke, zF0 + 0.006, zF1 - 0.006),
            imFeld(f, 'holz', f.a0, f.a1, 0.02, 0.045, zF0, zF0 + 0.025, f.ax),
            imFeld(f, 'holz', f.a0, f.a1, 0.02, 0.045, zF1 - 0.025, zF1, f.ax),
            imFeld(f, 'holz', f.a0, f.a0 + 0.025, 0.02, 0.045, zF0 + 0.025, zF1 - 0.025, 'z'),
            imFeld(f, 'holz', f.a1 - 0.025, f.a1, 0.02, 0.045, zF0 + 0.025, zF1 - 0.025, 'z'),
          ],
          { mass: [Math.round(b * 100), dicke * 100, Math.round((zF1 - zF0) * 100)] }
        );
        glasM2 += b * (zF1 - zF0);
      }
    }
    if (nFl) fl('Fensterflügel gebraucht (vorhanden)', nFl, 'Stück', 6);
    if (glasM2)
      fl(wand === 'steg' ? 'Stegplatten 16 mm (Polycarbonat)' : 'Isolierglas in Holzleisten', glasM2, 'm²', 6);
    // the front gable: a trapeze over the side bays, a field on each side of the stub over the door
    const mg = RAUM ? 'schal' : wand === 'steg' ? 'wgsteg' : 'glas';
    for (const [k, sx] of OFFEN
      ? []
      : [
          ['l', -1],
          ['r', 1],
        ]) {
      const wo = k === 'l' ? 'links' : 'rechts',
        A = [xT + T + 0.004, hw - 0.11],
        I = [T + 0.004, xT - T - 0.004];
      const gi = RAUM ? [Y(sV - 0.05), Y(sV - 0.035)] : [Y(sV), Y(sV + 0.01)];
      st('giebel-a' + k, (RAUM ? 'Giebelplatte außen ' : 'Giebelscheibe außen ') + wo, 6, RAUM ? 'platten' : 'glas', [
        prism(mg, 'y', ...gi, [
          [sx * A[0], zR1 + 0.004],
          [sx * A[1], zR1 + 0.004],
          [sx * A[1], Math.max(zR1 + 0.012, u(A[1]) - 0.004)],
          [sx * A[0], u(A[0]) - 0.004],
        ]),
      ]);
      st(
        'giebel-i' + k,
        (RAUM ? 'Giebelplatte über der Tür ' : 'Giebelscheibe über der Tür ') + wo,
        6,
        RAUM ? 'platten' : 'glas',
        [
          prism(mg, 'y', ...gi, [
            [sx * I[0], zT + 0.124],
            [sx * I[1], zT + 0.124],
            [sx * I[1], u(I[1]) - 0.004],
            [sx * I[0], u(I[0]) - 0.004],
          ]),
        ]
      );
      // the joint to the house: a board over the band
      st(
        'fuge-' + k,
        'Fugenbrett zum Haus ' + wo,
        6,
        'bretter',
        [box('fassV', sx < 0 ? -hw - 0.022 : hw, sx < 0 ? -hw : hw + 0.022, Y(0.004), Y(0.068), zS0 - 0.03, zR0, 'z')],
        { mass: [6.4, 2.2, Math.round((zR0 - zS0 + 0.03) * 100)] }
      );
    }
    if (!RAUM && !OFFEN)
      fl('Scheiben der Giebeldreiecke', 2 * ((hw - 0.1 - xT) * 0.2 + (xT - T) * (zi - zT - 0.2)), 'm²', 6);
    if (!OFFEN) fl('Fugendichtband und Deckbrett zum Haus', 2 * (zR0 - zS0) + (2 * xE) / cos, 'm', 6);
    fl('Schlüsselschrauben im Langloch (an die Hauswand)', OFFEN ? 4 : 6, 'Stück', 3);
    if (!OFFEN) fl('Winkelverbinder und Holzschrauben', 1, 'Satz', 3);
    fl('Windrispenband', 2 * Math.hypot(D, hw / cos), 'm', 4);
    // ---- the door: a casing, a threshold, the leaves (in the finished building the leaves hang from B.doors)
    const zD0 = BODEN + 0.012,
      blatt = (x0, x1, key) => {
        const y0 = Y(sV + 0.005),
          y1 = Y(sV + 0.045),
          R = 0.09;
        if (RAUM) {
          // a boarded door: upright boards, two rails and a brace rising from the lower hinge
          const nB = Math.round((x1 - x0) / 0.15),
            b = (x1 - x0) / nB,
            zo = zT - 0.012;
          return [
            ...Array.from({ length: nB }, (_, i) =>
              box('fassV', x0 + b * i + 0.0015, x0 + b * (i + 1) - 0.0015, y0 + 0.018, y1, zD0, zo, 'z')
            ),
            box('schal', x0 + 0.03, x1 - 0.03, y0, y0 + 0.018, zD0 + 0.22, zD0 + 0.34, 'x'),
            box('schal', x0 + 0.03, x1 - 0.03, y0, y0 + 0.018, zo - 0.34, zo - 0.22, 'x'),
            stab('schal', [x0 + 0.08, y0 + 0.009, zD0 + 0.36], [x1 - 0.08, y0 + 0.009, zo - 0.36], [0.018, 0.1]),
          ].map(e => Object.assign(e, { key }));
        }
        return [
          box('moebel', x0, x0 + R, y0, y1, zD0, zT - 0.012, 'z'),
          box('moebel', x1 - R, x1, y0, y1, zD0, zT - 0.012, 'z'),
          box('moebel', x0 + R, x1 - R, y0, y1, zD0, zD0 + 0.2, 'x'),
          box('moebel', x0 + R, x1 - R, y0, y1, zT - 0.012 - R, zT - 0.012, 'x'),
          box('glas', x0 + R - 0.01, x1 - R + 0.01, y0 + 0.016, y0 + 0.022, zD0 + 0.2, zT - 0.012 - R + 0.01),
        ].map(e => Object.assign(e, { key }));
      };
    if (!OFFEN)
      st(
        'tuerschwelle',
        'Türschwelle',
        6,
        'bretter',
        [box('boden', -bT / 2, bT / 2, Y(sV - 0.08), Y(sV + 0.07), 0.03, BODEN + 0.01, 'x')],
        { mass: [15, 10, Math.round(bT * 100)] }
      );
    const doors = [];
    for (const [k, x0, x1, dir] of OFFEN
      ? []
      : dbl
        ? [
            ['a', -bT / 2 + 0.004, -0.002, 1],
            ['b', 0.002, bT / 2 - 0.004, -1],
          ]
        : [['a', -bT / 2 + 0.004, bT / 2 - 0.004, 1]]) {
      st(
        'tuer-' + k,
        dbl ? `Türflügel ${dir > 0 ? 'links' : 'rechts'}` : 'Tür',
        6,
        RAUM ? 'platten' : 'glas',
        blatt(x0, x1, k),
        {
          tuer: k,
          kg: Math.round((x1 - x0) * 34),
          mass: [Math.round((x1 - x0) * 100), 4, Math.round((zT - zD0) * 100)],
        }
      );
      doors.push({
        key: k,
        x: dir > 0 ? -bT / 2 : bT / 2,
        y: Y(sV + 0.025),
        dir,
        w: dbl ? bT / 2 : bT,
        z0: zD0,
        z1: zT,
        sign: dir,
        glass: !RAUM,
        out: true,
      });
    }
    if (!OFFEN)
      L.push({
        kat: 'Türen und Fenster',
        bez: `${dbl ? 'Doppeltür' : 'Tür'} ${RAUM ? 'aus Brettern' : 'mit Glas'} ${Math.round(bT * 100)} × ${Math.round((zT - BODEN) * 100)} cm`,
        m2: 1,
        einheit: 'Stück',
        ph: 6,
      });
    // ---- the floor
    const bx1 = OFFEN ? hw : hw - 0.1,
      bx0 = -bx1,
      s0 = 0.03,
      s1 = OFFEN ? D : D - 0.1,
      ue = OFFEN ? 0.055 : 0; // a deck's boards run over the edging stones
    if (boden !== 'kiesflaeche')
      st('schotter', 'Schotterbett', 7, 'schuett', [box('kies', bx0, bx1, Y(s0), Y(s1), 0.0, 0.045)], {
        kg: Math.round((bx1 - bx0) * (s1 - s0) * 0.15 * 1700),
      });
    if (boden === 'kiesflaeche') {
      st(
        'kiesboden',
        'Kiesfläche',
        7,
        'schuett',
        [box('kies', bx0 - 0.15, bx1 + 0.15, Y(0.02), Y(D + 0.15), 0.0, 0.03)],
        { kg: Math.round((w + 0.3) * (D + 0.13) * 0.1 * 1600) }
      );
      fl('Splitt und Schotter', (w + 0.3) * (D + 0.13), 'm²', 7);
    } else if (boden === 'platten') {
      st('splitt', 'Splittbett', 7, 'schuett', [box('kies', bx0, bx1, Y(s0), Y(s1), 0.045, BODEN - 0.04)], {
        kg: Math.round((bx1 - bx0) * (s1 - s0) * 0.04 * 1600),
      });
      // slabs of 40 cm; what is left over (from 5 cm) is one cut piece, less goes into the joints
      const teil = (p, q) => {
        const voll = Math.floor((q - p + 0.05) / 0.4),
          rest = q - p - voll * 0.4,
          b = rest < 0.05 ? (q - p) / voll : 0.4,
          out = Array.from({ length: voll }, (_, i) => [p + b * i, p + b * (i + 1)]);
        if (rest >= 0.05) out.push([p + voll * 0.4, q]);
        return out;
      };
      // rows from the door to the house: the cut pieces end up at the house wall, where one hardly sees them
      teil(0, s1 - s0)
        .map(([p, q]) => [s1 - q, s1 - p])
        .forEach(([p, q], j) =>
          teil(bx0, bx1).forEach(([e, f], i) =>
            st(
              `bodenplatte-${j}-${i}`,
              'Bodenplatte',
              7,
              'stein',
              [box('platte', e + 0.002, f - 0.002, Y(p + 0.002), Y(q - 0.002), BODEN - 0.04, BODEN, 'x')],
              { mass: [Math.round((f - e) * 100), 4, Math.round((q - p) * 100)] }
            )
          )
        );
      fl('Gehwegplatten 40 × 40 × 4', (bx1 - bx0) * (s1 - s0) * 1.05, 'm²', 7);
      fl('Splitt und Schotter', (bx1 - bx0) * (s1 - s0), 'm²', 7);
    } else if (boden === 'dielen') {
      const nL = Math.max(3, Math.ceil((bx1 - bx0) / 0.5) + 1);
      for (let i = 0; i < nL; i++) {
        const x = bx0 + 0.04 + ((bx1 - bx0 - 0.08) * i) / (nL - 1);
        st(
          'lager-' + i,
          'Lagerholz ' + (i + 1),
          7,
          'holz',
          [box('holz', x - 0.03, x + 0.03, Y(s0 + 0.01), Y(s1), 0.048, BODEN - 0.027, 'y')],
          { q: [6, 4.5], len: s1 - s0, bez: 'Lagerholz', kat: 'Boden' }
        );
      }
      const nD = Math.round((s1 + ue - s0) / 0.145),
        b = (s1 + ue - s0) / nD;
      for (let i = 0; i < nD; i++)
        st(
          'diele-' + i,
          'Diele',
          7,
          'bretter',
          [
            box(
              'boden',
              bx0 - ue,
              bx1 + ue,
              Y(s0 + b * i + 0.002),
              Y(s0 + b * (i + 1) - 0.002),
              BODEN - 0.027,
              BODEN,
              'x'
            ),
          ],
          { mass: [Math.round(b * 1000) / 10, 2.7, Math.round((bx1 - bx0 + 2 * ue) * 100)] }
        );
      L.push({
        kat: 'Boden',
        bez: 'Dielen 27 mm',
        m2: r2((bx1 - bx0 + 2 * ue) * (s1 + ue - s0) * 1.08),
        einheit: 'm²',
        ph: 7,
      });
    } else {
      st('kiesboden', 'Kiesschicht', 7, 'schuett', [box('kies', bx0, bx1, Y(s0), Y(s1), 0.045, BODEN - 0.01)], {
        kg: Math.round((bx1 - bx0) * (s1 - s0) * 0.07 * 1600),
      });
      fl('Splitt und Schotter', (bx1 - bx0) * (s1 - s0), 'm²', 7);
    }
    // ---- outside: a strip of gravel against splash water, two slabs to step on before the door
    if (!OFFEN) {
      st(
        'traufkies',
        'Kiesstreifen',
        7,
        'schuett',
        [
          box('kies', -hw - 0.32, -hw + 0.05, Y(0.02), Y(D + 0.32), 0.0, 0.03),
          box('kies', hw - 0.05, hw + 0.32, Y(0.02), Y(D + 0.32), 0.0, 0.03),
          box('kies', -hw + 0.05, -bT / 2, Y(D - 0.05), Y(D + 0.32), 0.0, 0.03),
          box('kies', bT / 2, hw - 0.05, Y(D - 0.05), Y(D + 0.32), 0.0, 0.03),
        ],
        { kg: Math.round((2 * D + w) * 0.3 * 0.1 * 1600) }
      );
      {
        const nT = Math.max(2, Math.round(bT / 0.5)),
          b = bT / nT;
        for (let i = 0; i < nT; i++)
          st(
            'tritt-' + i,
            'Trittplatte vor der Tür',
            7,
            'stein',
            [
              box(
                'platte',
                -bT / 2 + b * i + 0.004,
                -bT / 2 + b * (i + 1) - 0.004,
                Y(D + 0.04),
                Y(D + 0.54),
                -0.01,
                0.05,
                'x'
              ),
            ],
            { mass: [Math.round(b * 100), 6, 50] }
          );
        fl('Trittplatten 50 × 50', nT, 'Stück', 7);
      }
    }
    // ---- gutters on both sides, a butt at each front corner: water for the plants without a tap
    const zG = ob(xE) - 0.075,
      xG = xE + 0.05,
      sF = D + 0.1;
    if (o.regen !== false)
      for (const [k, sx] of [
        ['l', -1],
        ['r', 1],
      ]) {
        const wo = k === 'l' ? 'links' : 'rechts',
          tx = sx * (xG - 0.08),
          ts = D + 0.36;
        st(
          'rinne-' + k,
          'Dachrinne ' + wo,
          5,
          'blech',
          [pipe('zink', 'y', [sx * xG, Y((0.05 + D + VORN) / 2), zG], D + VORN - 0.05, 0.05, { half: true })],
          { kg: 3.2 }
        );
        st(
          'rohr-' + k,
          'Fallrohr ' + wo,
          7,
          'blech',
          [pipe('zink', 'z', [sx * xG, Y(sF), (zG + 0.94) / 2], zG - 0.94, 0.03)],
          { kg: 1.4 }
        );
        st(
          'tonne-' + k,
          'Regentonne ' + wo,
          7,
          'klein',
          [
            pipe('tonne', 'z', [tx, Y(ts), 0.47], 0.9, 0.29, { r2: 0.26, cap: true }),
            pipe('tonne', 'z', [tx, Y(ts), 0.93], 0.03, 0.3, { cap: true }),
          ],
          { kg: 9 }
        );
        C.push([tx - 0.29, tx + 0.29, Y(ts - 0.29), Y(ts + 0.29), 0, 0.95]);
        L.push(
          { kat: 'Regen', bez: 'Dachrinne (halbrund, Zink)', m2: r2(D + VORN), einheit: 'm', ph: 5 },
          { kat: 'Regen', bez: 'Fallrohr', m2: r2(zG - 0.94), einheit: 'm', ph: 7 },
          { kat: 'Regen', bez: 'Regentonne 200 l', m2: 1, einheit: 'Stück', ph: 7 }
        );
      }
    // ---- a plant table on the left, a bench on the right, citrus and olive between them
    if (!RAUM && !OFFEN && o.innen !== 'kahl') {
      const t0 = 0.5,
        t1 = Math.min(D - 0.55, t0 + 1.9),
        xi = hw - 0.12,
        beine = (x0, x1, p, q, h) => [
          ...[x0 + 0.04, x1 - 0.04].flatMap(x =>
            [p + 0.08, q - 0.08].map(s =>
              box('moebel', x - 0.03, x + 0.03, Y(s - 0.03), Y(s + 0.03), BODEN, BODEN + h, 'z')
            )
          ),
        ],
        leisten = (x0, x1, p, q, h) =>
          [0, 1, 2, 3].map(i =>
            box(
              'moebel',
              x0 + ((x1 - x0) * i) / 4 + 0.006,
              x0 + ((x1 - x0) * (i + 1)) / 4 - 0.006,
              Y(p),
              Y(q),
              BODEN + h,
              BODEN + h + 0.028,
              'y'
            )
          );
      st('pflanztisch', 'Pflanztisch', 8, 'klein', [
        ...beine(-xi, -xi + 0.5, t0, t1, 0.72),
        ...leisten(-xi, -xi + 0.5, t0, t1, 0.72),
      ]);
      st('bank', 'Bank', 8, 'klein', [
        ...beine(xi - 0.46, xi, t0 + 0.2, t0 + 1.6, 0.42),
        ...leisten(xi - 0.46, xi, t0 + 0.2, t0 + 1.6, 0.42),
      ]);
      C.push(
        [-xi, -xi + 0.5, Y(t0), Y(t1), 0, BODEN + 0.75],
        [xi - 0.46, xi, Y(t0 + 0.2), Y(t0 + 1.6), 0, BODEN + 0.45]
      );
      const kuebel = (id, name, x, s, zf, gr, art) => {
        const pr = 0.21 * gr,
          ph = 0.34 * gr,
          th = (art === 'olive' ? 0.6 : 0.5) * gr,
          cr = (art === 'olive' ? 0.33 : 0.3) * gr,
          m = art === 'olive' ? 'blattgrau' : 'blattdunkel',
          zt = zf + ph,
          y = Y(s),
          p = [
            pipe('ton', 'z', [x, y, zf + ph / 2], ph, pr, { r2: pr * 0.78, cap: true }),
            pipe('erde', 'z', [x, y, zf + ph - 0.015], 0.02, pr * 0.92, { cap: true }),
            pipe('stamm', 'z', [x, y, zt + th / 2], th, 0.018 * gr),
            ball(m, [x, y, zt + th + cr * 0.75], cr, 0.95),
            ball(m, [x + cr * 0.4, y + cr * 0.15, zt + th + cr * 0.5], cr * 0.6),
            ball(m, [x - cr * 0.35, y - cr * 0.3, zt + th + cr * 0.55], cr * 0.62),
          ];
        if (art === 'zitrus')
          for (const [dx, dy, dz] of [
            [0.26, 0.1, 0.55],
            [-0.2, 0.24, 0.8],
            [0.05, -0.29, 0.62],
            [-0.27, -0.08, 0.45],
            [0.18, -0.2, 1.0],
          ])
            p.push(
              ball(
                dz > 0.7 ? 'zitrone' : 'orange',
                [x + dx * cr * 1.15, y + dy * cr * 1.15, zt + th + cr * dz],
                0.035 * gr
              )
            );
        st(id, name, 8, 'klein', p, { kg: Math.round(38 * gr * gr * gr) });
        if (zf < BODEN + 0.1) C.push([x - pr, x + pr, y - pr, y + pr, zf, zt + th]);
      };
      kuebel('zitrone', 'Zitronenbaum', xi - 0.27, D - 0.42, BODEN, 1, 'zitrus');
      kuebel('olive', 'Olivenbaum', -xi + 0.27, D - 0.36, BODEN, 1, 'olive');
      kuebel('topf-1', 'Orangenbäumchen', -xi + 0.25, t0 + 0.45, BODEN + 0.75, 0.55, 'zitrus');
      kuebel('topf-2', 'junger Olivenbaum', -xi + 0.25, t0 + 1.15, BODEN + 0.75, 0.5, 'olive');
      L.push({ kat: 'Ausstattung', bez: 'Pflanztisch, Bank, Kübelpflanzen', m2: 1, einheit: 'Satz', ph: 8 });
    }
    // ---- colliders, the floor to walk on
    if (OFFEN)
      for (const sx of [-1, 1]) {
        for (const s of oP) C.push([sx * (hw - T) - T, sx * (hw - T) + T, Y(s - T), Y(s + T), 0, zR0]);
        if (VER && o.gelaender) {
          C.push([sx * (hw - T) - T, sx * (hw - T) + T, Y(sW), Y(sV), 0, BODEN + 0.95]);
          C.push([sx < 0 ? -hw : bT / 2, sx < 0 ? -bT / 2 : hw, Y(sV - T), Y(sV + T), 0, BODEN + 0.95]);
        }
      }
    else
      for (const sx of [-1, 1]) {
        C.push([Math.min(sx * (hw - 0.1), sx * hw), Math.max(sx * (hw - 0.1), sx * hw), Y(0.05), Y(D), 0, zR1]);
        C.push([sx < 0 ? -hw : xT - T, sx < 0 ? -(xT - T) : hw, Y(D - 0.1), Y(D), 0, zR1]);
        C.push([sx * xH - T, sx * xH + T, Y(sW - T), Y(sW + T), 0, zH]);
      }
    // ---------------------------------------------------------------- as GBBAU.build gives it ----------------------------------------------------------------
    const parts = S.filter(e => !e.tuer).flatMap(e => e.p),
      q = { nFund: FU.length, F, nSp: n + 1, steg: dach === 'steg', raum: RAUM, offen: OFFEN, ver: VER },
      maxZ = Math.max(
        ...parts.map(p => (p.t === 'box' ? p.a[5] : p.t === 'prism' ? Math.max(...p.poly.map(e => e[1])) : 0))
      );
    const B = {
      typ: T0.id,
      o,
      parts,
      cols: C,
      walks: VER
        ? [[bx0 - ue, bx1 + ue, Y(-0.06), Y(D + ue), BODEN]]
        : OFFEN
          ? []
          : [[bx0, bx1, Y(-0.06), Y(D + 0.04), BODEN]],
      doors,
      foot: {
        hx: hw,
        hy: hd,
        ver: 0,
        roof: [-xE - 0.1, xE + 0.1, Y(0), Y(D + VORN)],
        door: [-bT / 2, bT / 2],
        bare: true,
        bareX: 0,
        drape: false,
        klasse: 0,
        straeucher: null,
      },
      facts: {
        name: T0.name,
        kind: OFFEN ? 'offen' : 'haus',
        grund: r2(w * D),
        innen: OFFEN ? 0 : r2((w - 0.2) * (D - 0.15)),
        raum: r2(w * D * ((zR1 + zi) / 2)),
        wand: r2(zR1),
        wandMittel: r2((zR1 + maxZ) / 2),
        first: r2(maxZ),
        dach: r2((2 * (D + VORN) * xE) / cos),
        feuer: false,
        funken: false,
        klein: false,
        flaeche: false,
        linie: false,
        terrasse: false,
        aufenthalt: false,
        geschlossen: !OFFEN,
        glas: !RAUM && !OFFEN,
        anbau: {
          art: OFFEN ? T0.anbau : 'raum',
          form: 'giebel',
          an: o.an || '',
          wand: r2(zi),
          auf: false,
          ueber: false,
          kehle: false,
          licht: r2(zR0 - (OFFEN && !VER ? 0.03 : BODEN)),
          mitte: r2((OFFEN ? zZ : zP0) - (OFFEN && !VER ? 0.03 : BODEN)),
          neig: Math.round(((Math.atan(tan) * 180) / Math.PI) * 10) / 10,
          flacher: false,
          tiefer: false,
          breite: w,
          gewollt: o.w,
        },
      },
      list: L,
      extra: null,
      innen: null,
      phasen: phasen(q),
    };
    // the building plan, made when asked for: every piece with its place in the order (gbau/gb_wg_plan.js)
    let WP = null;
    B.werk = () =>
      WP ||
      (WP = GBWGPLAN.plan({
        typ: T0.id,
        S,
        o,
        w,
        hw,
        D,
        Y,
        n,
        a,
        sP,
        sW,
        sV,
        xT,
        xH,
        bT,
        dbl,
        zT,
        zH,
        zR0,
        zR1,
        zP0,
        zP1,
        zi,
        zS0,
        zS1,
        zB0,
        zB1,
        oP,
        zZ,
        xE,
        xG,
        zG,
        F,
        FU,
        TIEF,
        KOPF,
        BODEN,
        VORN,
        tan,
        cos,
        u,
        ob,
        lSp,
        dach,
        wand,
        bruest,
        boden,
        felder,
        nFl,
        hausT,
        wirt: o.wirt,
        fit,
        box,
        prism,
        pipe,
        st: null,
      }));
    return B;
  }
  // the annexes this builds at a gable
  const TYPEN = new Set(['anbau-wintergarten', 'anbau-raum', 'anbau-veranda', 'anbau-vordach']);
  return { passt, baue, TYPEN, MASS: { LUFT, HAUT, SPARREN, PFETTE, RAEHM, KERVE, BODEN, UEB, VORN, KOPF, TIEF } };
})();
if (typeof window !== 'undefined') window.GBWG = GBWG;
