// ===================== V44: ready-made workshops at the southern edge of the garden (FWERKST, pure) =====================
// Falko, 25.12.2026, 13:06: „Vielleicht wäre es sinnvoll …, ob man sozusagen fertige Werkstätten auswählen kann, wie man sonst auch fertige Ecken auswählen kann … Die Werkstatt soll immer so
// weit wie möglich hinten am Garten sein … Aber trotzdem soll sie zukünftig genug Raum bieten, um die Maschinen aufnehmen zu können, aber auch abschließbar zu sein … Und die Garage soll aber
// auch eine Rolle spielen, weil die haben wir jetzt schon.“ 13:15: the lean-to of today „beides zur Auswahl“, four shapes, at most 10.000 € without machines, 1.000 boards a year in three years.
// Coordinates are those of the garden's drawing (x to the right, y up, the garage's slab 0 … 4 × 0 … 4); headings w: 0 up, 90 right, 180 down. Today's lean-to stands at the southern fence (v51,
// Falko, 27.12.2026: „… wo sie heute eigentlich steht (am südzaun)“), a hall comes right before it, three metres off the border, so the lean-to goes when the hall is built. No tree has to go.
// Where the machines stand was searched (every scene of the film needs its floor, every way has to be free: viz3/test/unit/fert_werkstatt.test.mjs).
//   FWERKST.LISTE            [{ id, name, kurz, satz, bringt, acht, unterstand: 'mit' (it stays) | 'weg' (its wood goes into the new one), bau: [{ m, w, o, name }] roofs and halls
//                              (planner type werkschuppen), alt: today's lean-to stays, this far from its place, hof: the yard one works in, garage: [middle x, y, where its gate looks],
//                              boden: slabs [[x0, x1, y0, y1] …], blick: from where one sees it best (heading), nur: 'a' (no room for the router), lage: { a: with today's machines, b: with the router } }]
//   FWERKST.STUFEN           [{ id, name, gruppe: 'a' | 'b', lage?, satz }] the equipment, the first stages of FABLAUF and the ideas
//   FWERKST.mit(W, { bau, lage })   the same workshop with more roofs and places of its own
//   FWERKST.finde(id)        .stufe(id)        .geht(W, stage) has it room for this equipment        .unterstand(W) today's lean-to where it stands then, or null
//   FWERKST.seiten(options)  the walls of one hall in its own frame, front to +y        .GARAGE the same of today's garage        .pfosten(options) its posts [x, y]
//   FWERKST.waende(W)        its walls as thin rectangles, the gates left open        .raeume(W) → { halle, garage, dach … } inner rectangles        .durch(W) its hall opens into the garage
//   FWERKST.plan(W, st, wege, F)   → { P: the mill { x, y, w }, F, plan: FHALLE.plan in its frame, hin(x, y): that frame → drawing, wege: [{ von, nach, P, m, frei }] in the drawing, m }
//   FWERKST.sachen(W, st, F, wege) → { dinge: [{ typ, x, y, w, o, was }], heute: { key of today: [x, y, w] | null (away) }, garage: [x, y, w] }      all of it in the drawing
//   FWERKST.szenen(place, F)  the scenes of the film played there        .moebel(W, st, F) → [{ d, x, y, w, z, was, text }] what hangs and stands along the walls: tools, sandpaper, glue, oil, wood, light
//   FWERKST.ziel(minutes, boards, people) → { stunden, tage } eight hours a day
import { FHALLE } from './fert_halle.js';
import { FPLATZ } from './fert_platz.js';
import { LAGEN } from './fert_werkstatt_lagen.js';
export const FWERKST = (() => {
  const { min, max, abs, ceil, floor, hypot, sin, cos, PI, round } = Math,
    r2 = v => round(v * 100) / 100,
    D2R = PI / 180,
    n360 = a => ((a % 360) + 360) % 360;
  const HALLE = {
    dach: 'pult',
    zu: 'einzeln',
    sv: 'tor',
    sh: 'bretter',
    sl: 'fenster',
    sr: 'durch', // (v51: into the garage beside it; it was left open there, and the warmth of the stove went out over the lower roof of the garage)
    fugen: 'dicht',
    licht: 'halb',
    boden: 'kies',
    farbe: 'grau', // (untreated larch after two summers: it costs nothing and steps back behind the trees)
  };
  const STUFEN = [
    { id: 'heute', name: 'Heute', gruppe: 'a', satz: 'Eure Maschinen von heute, nur besser gestellt.' },
    // V58 (Falko, 29.12.2026): the block of whole panels, everything else as today
    { id: 'ganz', name: 'Ganze Platten', gruppe: 'a', satz: 'Eure Maschinen von heute, aber der Block kommt aus ganzen Platten, wie sie im Laden stehen.' }, // prettier-ignore
    { id: 'schnell', name: 'Schneller', gruppe: 'a', satz: 'Dieselben Maschinen, dazu Kleinteile für unter 200 €.' },
    // V49 (Falko, 26.12.2026, 0:30: „Denk einmal mit mir tiefer darüber nach wie wir noch effizienter Bretter produzieren können“): the same machines, the bench carries six boards
    // side by side, so a few places stand a little differently (lage: i)
    {
      id: 'ideen',
      name: 'Ideen',
      gruppe: 'a',
      lage: 'i',
      satz: 'Dieselben Maschinen: Der ganze Block wird fertig, bevor er zu Brettern wird. Gerechnet, noch nicht probiert.',
    },
    // V50 (Falko, 26.12.2026, 20:55: „… manuellen Fräsvorrichtungen, wo ich die fräse selbst … fahre“): the routing place stands near the mill, the table saw is only parked (lage: p)
    {
      id: 'fraesplatz',
      name: 'Fräsplatz von Hand',
      gruppe: 'a',
      lage: 'p',
      satz: 'Ein Tisch, auf dem das Brett bleibt, bis Flächen, Rille und Kanten gefräst sind. Gerechnet, noch nicht probiert.',
    },
    { id: 'halb', name: 'Mit Fräse', gruppe: 'b', satz: 'Die Portalfräse übernimmt Flächen, Rille und Kanten.' },
  ];
  // ---------------------------------------------------------------- the five ----------------------------------------------------------------
  const LISTE = [
    {
      id: 'umzug',
      name: 'Klein anfangen',
      kurz: 'Unterstand bleibt, die Garage kommt daneben',
      satz: 'Euer Unterstand bleibt mit allen Maschinen am Südzaun, wo er heute steht. Die Garage kommt daneben und wird der warme Raum mit Tür: für Öl, Gravur und Lager. Gearbeitet wird davor im Hof, so wie heute.',
      bringt: [
        'Das meiste habt ihr schon, nur die Garage zieht um',
        'Die Betonplatte vorn im Garten wird frei',
        'Später wächst daraus eine Halle',
      ],
      acht: 'Bei Regen steht die Arbeit im Hof still, und abschließen könnt ihr nur die Garage. Für die Fräse reicht der Platz nicht.',
      unterstand: 'mit',
      nur: 'a',
      alt: [0, 0],
      neben: [4.75, 2.9],
      bau: [],
      garage: [4.55, -38.5, 270],
      boden: [[1.3, 2.3, -39.5, -37.5]],
      hof: [-8.3, 2.4, -38, -31.7],
      tage: { bau: 4, leute: 2 },
    },
    {
      id: 'scheune',
      name: 'Offene Scheune',
      kurz: 'Großes Dach, die Garage als warmer Raum',
      satz: 'Ein Dach auf Pfosten, hinten Bretter, vorn offen zum Hof. Gesägt und geschliffen wird an der frischen Luft. Die Garage schließt daneben an, sie ist abschließbar und wird geheizt.',
      bringt: [
        'Am meisten Platz fürs Geld',
        'Staub und Lärm ziehen nach draußen',
        'Lässt sich später Seite für Seite schließen',
      ],
      acht: 'Abschließen könnt ihr nur die Garage. Was dort nicht hineinpasst, braucht eine Plane und ein Schloss.',
      unterstand: 'weg',
      bau: [{ m: [-5.65, -35], w: 0, name: 'Scheune', o: { w: 9.5, d: 5.5, h: 2.7, dach: 'pult', zu: 'einzeln', sv: 'offen', sh: 'bretter', sl: 'offen', sr: 'offen', licht: 'halb', boden: 'kies', farbe: 'grau' } }], // prettier-ignore
      garage: [1.25, -35.05, 270],
      boden: [[-10.2, -1.0, -36.05, -34.65]],
      tage: { bau: 9, leute: 2 },
    },
    {
      id: 'ell',
      name: 'L-Form mit Hof',
      kurz: 'Halle, Garage und dazwischen ein trockener Hof',
      satz: 'Die Halle liegt am Südrand, die Garage steht als Flügel davor. Im Winkel bleibt ein überdachter Hof, windgeschützt, zum Schleifen und Packen.',
      bringt: [
        'Laut und staubig in der Halle, sauber in der Garage',
        'Der Hof ist bei Regen trocken und im Sommer schattig',
        'Vom Garten aus wirkt sie klein',
      ],
      acht: 'Zwischen Hof und Garage liegt eine Stufe, dort kommt eine Rampe für den Rollwagen hin.',
      unterstand: 'weg',
      bau: [
        {
          m: [-7.4, -35],
          w: 0,
          name: 'Halle',
          o: Object.assign({}, HALLE, { w: 9, d: 5.5, h: 2.6, sr: 'bretter' }),
        },
        { m: [-5.1, -30.15], w: 0, name: 'Hofdach', o: { w: 5.4, d: 4, h: 2.5, dach: 'pult', zu: 'einzeln', sv: 'offen', sh: 'offen', sl: 'offen', sr: 'offen', licht: 'ganz', boden: 'kies' } }, // prettier-ignore
      ],
      garage: [-9.9, -30.05, 90],
      neben: [-0.75, 2],
      blick: 40,
      boden: [[-11.6, -3.2, -36.15, -34.75], [-7.8, -2.5, -30.75, -29.35]], // prettier-ignore
      tage: { bau: 12, leute: 2 },
    },
    {
      id: 'giebel',
      name: 'Halle mit Giebeldach',
      kurz: 'Alles unter einem Satteldach, oben Lager',
      satz: 'Eine geschlossene Halle mit Satteldach. Auf den Zangen unter dem Dach lagert das Holz, die Garage schließt sich als sauberer Raum an.',
      bringt: ['Ganz abschließbar', 'Unter dem Dach trocknet und lagert das Holz', 'Sieht aus wie ein Stück vom Dorf'],
      acht: 'Bei Sturm trägt das Dach nur mit Streben und tiefen Pfostenfundamenten. Beides ist eingerechnet.',
      unterstand: 'weg',
      bau: [{ m: [-5.9, -35], w: 0, name: 'Halle', o: Object.assign({}, HALLE, { w: 10, d: 5.5, h: 2.5, dach: 'sattel' }) }], // prettier-ignore
      garage: [1.25, -35, 270],
      boden: [[-10.6, -1.0, -36.05, -34.65]],
      tage: { bau: 14, leute: 2 },
    },
    {
      id: 'lang',
      name: 'Lange Halle',
      kurz: 'Eine Linie vom Holz bis zum Paket',
      satz: 'Elf Meter am Südrand, mit Schiebetor zum Hof und Lichtplatten im Dach. In der Mitte ein breiter Gang, am Ende geht es in die Garage: Öl, Gravur, Trocknen.',
      bringt: [
        'Platz für alles, auch für die Fräse',
        'Kurze Wege, zwei Leute stehen sich nicht im Weg',
        'Ganz abschließbar',
      ],
      acht: 'Die größte und teuerste. Fragt vorher beim Bauamt, was an dieser Stelle möglich ist.',
      unterstand: 'weg',
      bau: [{ m: [-6.4, -35], w: 0, name: 'Halle', o: Object.assign({}, HALLE, { w: 11, d: 5.5, h: 2.6 }) }],
      garage: [1.25, -35, 270],
      boden: [[-11.6, -1.0, -36.05, -34.65]],
      tage: { bau: 15, leute: 2 },
    },
  ];
  // (i says only what stands elsewhere than in a)
  for (const W of LISTE)
    W.lage = Object.assign({}, LAGEN[W.id], { i: Object.assign({}, LAGEN[W.id].a, LAGEN[W.id].i), p: Object.assign({}, LAGEN[W.id].a, LAGEN[W.id].p) }); // prettier-ignore
  const BY = new Map(LISTE.map(W => [W.id, W])),
    SBY = new Map(STUFEN.map(s => [s.id, s]));
  const W_ = W => (typeof W === 'string' ? BY.get(W) : W);
  // V52: the ticks of one's own (fert/fert_baukasten.js), as good as a stage; gruppe: with the router or without (gg/gg_werkbereich.js sets it)
  const EIGEN = { id: 'eigen', name: 'Eigene Auswahl', gruppe: 'a', satz: 'So, wie ihr sie angehakt habt.' };
  // ---------------------------------------------------------------- walls and rooms ----------------------------------------------------------------
  const PS = 0.12; // a post
  // the field its sliding gate fills, along the front (gbau/gb_mehr_werkbau.js: between two posts, a little to the right of the middle)
  function torFeld(o) {
    const n = max(1, ceil((o.w - PS) / 3.2 - 1e-6)),
      X = Array.from({ length: n + 1 }, (_, i) => -o.w / 2 + PS / 2 + ((o.w - PS) * i) / n);
    if (n < 2) return [(X[0] + X[1]) / 2, X[1] - PS / 2];
    const i = floor(n / 2);
    return [X[i] + PS / 2, X[i + 1] - PS / 2];
  }
  // a rectangle given in the frame of something that stands at m and looks to w (0 … 270)
  // its posts, front and back [x, y] in its own frame
  function pfosten(o) {
    const n = max(1, ceil((o.w - PS) / 3.2 - 1e-6)),
      L = [];
    for (let i = 0; i <= n; i++) for (const s of [1, -1]) L.push([-o.w / 2 + PS / 2 + ((o.w - PS) * i) / n, s * (o.d / 2 - PS / 2)]); // prettier-ignore
    return L;
  }
  const lege = ([a, b, c, d], [x, y], w) => {
    const q = round(n360(w) / 90) % 4;
    return (q === 0 ? [x + a, x + b, y + c, y + d] : q === 1 ? [x + c, x + d, y - b, y - a] : q === 2 ? [x - b, x - a, y - d, y - c] : [x - d, x - c, y + a, y + b]).map(r2); // prettier-ignore
  };
  // the walls of a hall with these options, in its own frame (its front to +y), the gate left open
  function seiten(o) {
    const { w, d } = o,
      t = PS,
      zu = k => o[k] && o[k] !== 'offen',
      L = [];
    if (o.zu !== 'einzeln') return L;
    if (zu('sh')) L.push([-w / 2, w / 2, -d / 2, -d / 2 + t]);
    // (v51: an end with a way through to the room beside it, gbau/gb_mehr_werkbau.js durchgang)
    const ende = (k, x0, x1) => {
      const b = Math.min(2.5, d - 0.9) / 2;
      if (o[k] === 'durch') L.push([x0, x1, -d / 2, -b], [x0, x1, b, d / 2]);
      else if (zu(k)) L.push([x0, x1, -d / 2, d / 2]);
    };
    ende('sl', -w / 2, -w / 2 + t);
    ende('sr', w / 2 - t, w / 2);
    if (o.sv === 'tor') {
      const [p, q] = torFeld(o);
      L.push([-w / 2, p, d / 2 - t, d / 2], [q, w / 2, d / 2 - t, d / 2]);
    } else if (zu('sv')) L.push([-w / 2, w / 2, d / 2 - t, d / 2]);
    return L;
  }
  // today's garage: four by four metres of sheet, a gate of 2.5 m in the side it looks to
  const GARAGE = [[-2, 2, -2, -1.94], [-2, -1.94, -2, 2], [1.94, 2, -2, 2], [-2, -1.25, 1.94, 2], [1.25, 2, 1.94, 2]], // prettier-ignore
    garage = ([x, y, w]) => GARAGE.map(r => lege(r, [x, y], w));
  // today's lean-to: boards at its back and at its western end, open to the yard
  const UNTER = [-5.6, 1.2, -40.5, -38];
  const unterstand = W => (W.alt ? UNTER.map((v, i) => r2(v + W.alt[i < 2 ? 0 : 1])) : null);
  const waende = W => {
    W = W_(W);
    const u = unterstand(W);
    return [...W.bau.flatMap(b => seiten(b.o).map(r => lege(r, b.m, b.w))), ...(u ? [[u[0], u[1], u[2], r2(u[2] + 0.1)], [u[0], r2(u[0] + 0.1), u[2], u[3]]] : []), ...garage(W.garage)]; // prettier-ignore
  };
  function raeume(W) {
    W = W_(W);
    const R = {};
    for (const b of W.bau) {
      // (as far as its walls let one; where it is open, to the edge of the roof)
      const { w, d } = b.o,
        t = k => (b.o[k] && b.o[k] !== 'offen' ? 0.14 : 0);
      R[b.name] = lege([-w / 2 + t('sl'), w / 2 - t('sr'), -d / 2 + t('sh'), d / 2 - t('sv')], b.m, b.w);
    }
    if (W.alt) R.Unterstand = unterstand(W);
    if (W.hof) R.Hof = W.hof.slice();
    R.Garage = lege([-1.92, 1.92, -1.92, 1.92], W.garage, W.garage[2]);
    return R;
  }
  // v51: does its hall open into the garage?
  const durch = W => W_(W).bau.some(b => b.o.sr === 'durch' || b.o.sl === 'durch');
  // the outline of all of it, with the step before its gates: here nothing else may stand
  const umriss = W => ((W = W_(W)), [...W.bau.map(b => lege([-b.o.w / 2 - 0.3, b.o.w / 2 + 0.3, -b.o.d / 2 - 0.3, b.o.d / 2 + 1.6], b.m, b.w)), ...(W.alt ? [[...unterstand(W)]] : []), ...(W.hof ? [W.hof.slice()] : []), lege([-2.3, 2.3, -2.3, 2.3], W.garage, W.garage[2])]); // prettier-ignore
  // may it have this equipment (st: a stage)
  const geht = (W, st) => ((W = W_(W)), !W.nur || W.nur === (SBY.get(st) || STUFEN[0]).gruppe);
  // ---------------------------------------------------------------- the ground plan ----------------------------------------------------------------
  const lageVon = (W, st) => {
    const s = SBY.get(st) || STUFEN[0];
    W = W_(W);
    return (s.lage && W.lage[s.lage]) || W.lage[s.gruppe] || W.lage.a;
  };
  // V52: the same workshop with more roofs and with places of its own (fert/fert_aufstellen.js): all that takes a workshop takes this one too
  const mit = (W, { bau = [], lage = null } = {}) => {
    W = W_(W);
    return Object.assign({}, W, bau.length && { bau: [...W.bau, ...bau] }, lage && { lage: { a: lage, b: lage, i: lage, p: lage }, nur: null }); // prettier-ignore
  };
  // from the drawing into the frame of the mill and back (there az says where a front looks, 0: +y)
  function rahmen(M) {
    const a = M[2] * D2R,
      s = sin(a),
      c = cos(a);
    return {
      rein: (x, y) => [(x - M[0]) * c - (y - M[1]) * s, (x - M[0]) * s + (y - M[1]) * c],
      hin: (x, y) => [M[0] + x * c + y * s, M[1] - x * s + y * c],
    };
  }
  // a rectangle of the drawing as something that stands in the way there
  function klotz(R, M, r) {
    const [x, y] = R.rein((r[0] + r[1]) / 2, (r[2] + r[3]) / 2),
      quer = round(M[2] / 90) % 2;
    return { x, y, az: 0, w: quer ? r[3] - r[2] : r[1] - r[0], d: quer ? r[1] - r[0] : r[3] - r[2] };
  }
  const FUSS = {
    ofen: [-0.35, 0.35, -0.35, 0.35],
    schrank: [-0.55, 0.55, -0.25, 0.25],
    trocken: [-0.6, 0.6, -0.3, 0.3],
  }; // what is no place of the film
  function plan(W, st, wege, F) {
    W = W_(W);
    const L = lageVon(W, st),
      M = L.saege,
      R = rahmen(M),
      fest = { trommel: null, kreis: null },
      sperr = waende(W).map(r => klotz(R, M, r));
    for (const [k, p] of Object.entries(L)) {
      if (k === 'saege') continue;
      if (!FHALLE.ORT[k]) {
        if (FUSS[k]) sperr.push(klotz(R, M, lege(FUSS[k], p, p[2])));
        continue;
      }
      const [x, y] = R.rein(p[0], p[1]);
      fest[k] = { x, y, az: n360(p[2] - M[2]) };
    }
    // (V52: the shelves, the wood, the ladder: no cart waits in them, none is pushed through them – Falko, 27.12.2026: „teilweise überlappen sich … der rollwagen und die maschinen“)
    for (const m of moebel(W, st, F)) if (m.z < 0.5 && !/^(ofen|schrank)$/.test(m.bei)) sperr.push(klotz(R, M, m.r));
    const E = FHALLE.plan(F, { stufe: st, fest, sperr }),
      Z = [];
    let a = null,
      m = 0;
    for (const f of F) {
      const q = E.ort[f.ort];
      if (!q || q.aussen) continue;
      if (a && a !== f.ort) {
        const w = FHALLE.weg(E, a, f.ort);
        if (w) {
          m += w.m;
          Z.push({ von: a, nach: f.ort, m: w.m, frei: w.frei, P: w.P.map(p => R.hin(p[0], p[1]).map(r2)) });
        }
      }
      a = f.ort;
    }
    return { P: { x: M[0], y: M[1], w: M[2] }, F, plan: E, hin: R.hin, wege: Z, m };
  }
  // ---------------------------------------------------------------- what is set up ----------------------------------------------------------------
  // the machines of today that move in: place of the film → key of the thing (garden/workshop.js)
  const HEUTE = { saege: 'h:ws-saege', trommel: 'h:ws-schleifer', kreis: 'h:ws-kreissaege' },
    // what else stands under the lean-to: benches and shelves are furnished anew (moebel), the rubble goes
    FORT = ['h:ws-bank-hinten', 'h:ws-bank-west', 'h:ws-bank-weiss', 'h:ws-schubladen', 'h:ws-bank-anbau', 'h:ws-tisch', 'h:kram']; // prettier-ignore
  function sachen(W, st, F, wege) {
    W = W_(W);
    const L = lageVon(W, st),
      D = [],
      heute = {};
    for (const b of W.bau) D.push({ typ: 'werkschuppen', x: b.m[0], y: b.m[1], w: b.w, o: b.o, was: b.name });
    for (const r of W.boden) D.push({ typ: 'platten', x: r2((r[0] + r[1]) / 2), y: r2((r[2] + r[3]) / 2), w: 0, o: { w: r2(r[1] - r[0]), d: r2(r[3] - r[2]) }, was: 'Weg für den Rollwagen' }); // prettier-ignore
    // (a lean-to that stays keeps its machines and benches; the rubble beside the annex goes, there the garage comes)
    if (!W.alt) {
      for (const [k, key] of Object.entries(HEUTE)) heute[key] = L[k] ? L[k].slice() : null;
      for (const k of FORT) heute[k] = null;
    } else {
      heute['h:kram'] = null;
      // (V52: one that is not ticked goes, one that has been moved stands there)
      const alt = (BY.get(W.id) || W).lage.a;
      for (const [k, key] of Object.entries(HEUTE))
        if (!L[k]) heute[key] = null;
        else if (alt[k] && String(alt[k]) !== String(L[k])) heute[key] = L[k].slice();
    }
    // (what is given no place stays where it is: the wood behind the hall at the fence)
    for (const k of ['aggregat', 'karre']) if (L[k]) heute['h:ws-' + k] = L[k].slice();
    // every place of the story as things of the planner (the table fert/fert_platz.js, the same the film finds them by)
    const da = new Set();
    for (const f of F) {
      const p = L[f.ort];
      if (!p || HEUTE[f.ort] || da.has(f.ort)) continue;
      const E = FPLATZ.dinge(f, wege).filter(e => !e.nur);
      if (!E.length) continue;
      da.add(f.ort);
      for (const e of E) {
        const q = FPLATZ.da({ x: p[0], y: p[1], az: p[2] }, e);
        D.push({ typ: e.typ, x: r2(q.x), y: r2(q.y), w: r2(n360(q.az)), o: Object.assign({}, e.o), was: FHALLE.ORT[f.ort].n, ort: f.ort }); // prettier-ignore
      }
    }
    if (L.trocken) D.push({ typ: 'ws-trockenregal', x: L.trocken[0], y: L.trocken[1], w: L.trocken[2], o: { boeden: '12' }, was: 'Trockenregal', ort: 'trocken' }); // prettier-ignore
    return { dinge: D, heute, garage: W.garage, neben: W.neben || NEBEN };
  }
  // v51: the mower and its two cans stand outside at a wall of the cleared garage: where in its own frame (0 … 4, its gate at y 4; garden/garage.js GARAGE.neben)
  const NEBEN = [4.75, 1.3];
  function maeher(W) {
    W = W_(W);
    const [lx, ly] = W.neben || NEBEN,
      a = (W.garage[2] * Math.PI) / 180,
      ay = [Math.sin(a), Math.cos(a)],
      ax = [ay[1], -ay[0]],
      wo = (x, y) => [W.garage[0] + ax[0] * (x - 2) + ay[0] * (y - 2), W.garage[1] + ax[1] * (x - 2) + ay[1] * (y - 2)],
      E = [wo(lx - 0.3, ly - 1.35), wo(lx + 0.3, ly + 0.95)];
    return [min(E[0][0], E[1][0]), max(E[0][0], E[1][0]), min(E[0][1], E[1][1]), max(E[0][1], E[1][1])];
  }
  // ---------------------------------------------------------------- along the walls ----------------------------------------------------------------
  // What a workshop needs beside its machines goes to the walls and under the roof, so that the floor stays free. Each piece takes the free stretch of wall nearest to where it is used:
  // [thing of the library, breadth, depth, height above the floor, near which place, in which room, what it is for, turned by]
  const STUECKE = [
    ['holzofen', 0.7, 0.7, 0, 'ofen', '', 'Kleiner Ofen für die kalten Monate, davor Blech am Boden'],
    ['holzkiste', 0.6, 0.45, 0, 'ofen', '', 'Eigene Abschnitte zum Heizen'],
    ['regal-stahl', 1.1, 0.5, 0, 'schrank', '', 'Leim, Öl, Salmiakgeist und Handschuhe, abschließbar und frostfrei'],
    ['werkzeugwand', 1.2, 0.1, 1.15, 'bank', '', 'Schleifer, Fräser und Schablonen, jedes an seinem Haken'],
    ['regal-stahl', 1.1, 0.5, 0, 'bank', '', 'Schleifpapier, Bänder und Fräser, nach Körnung sortiert'],
    ['werkzeugwand', 1.2, 0.1, 1.15, 'saege', '', 'Zwingen und Spanngurte neben dem Leimtisch'],
    ['regal-faecher', 1.1, 0.4, 0, 'ende', '', 'Kartons, Papier, Pflegesets und Etiketten'],
    ['besen', 0.5, 0.3, 0, 'ende', '', 'Besen und Schaufel'],
    // (V52: along the wall – a metre into the room it stood in the way of the cart)
    ['stehleiter', 1, 0.55, 0, 'platten', '', 'Leiter für das Lager unter dem Dach', 90],
    ['wanduhr', 0.35, 0.08, 2.0, 'ende', '', 'Uhr: Leim, Räuchern und Öl haben ihre Zeiten'],
  ];
  const trifft = (a, b, g = 0) => a[0] < b[1] + g && a[1] > b[0] - g && a[2] < b[3] + g && a[3] > b[2] - g;
  const abst = (r, p) => hypot((r[0] + r[1]) / 2 - p[0], (r[2] + r[3]) / 2 - p[1]);
  // the stretches of wall inside: [x0, y0, x1, y1, where it looks]
  function flaechen(W) {
    W = W_(W);
    const L = [];
    const kante = (r, q, m) => {
      const [x0, x1, y0, y1] = r,
        quer = x1 - x0 < y1 - y0;
      // the side of the wall that looks to the middle m of its room
      if (quer) L.push(m[0] > x0 ? [x1, y0, x1, y1, 90] : [x0, y0, x0, y1, 270]);
      else L.push(m[1] > y0 ? [x0, y1, x1, y1, 0] : [x0, y0, x1, y0, 180]);
      return q;
    };
    for (const b of W.bau) for (const r of seiten(b.o)) kante(lege(r, b.m, b.w), b, b.m);
    for (const r of garage(W.garage)) kante(r, null, W.garage);
    return L.filter(w => hypot(w[2] - w[0], w[3] - w[1]) > 0.7);
  }
  // the scenes the story F plays at the place id (none of its own: the film's)
  const szenenNamen = (id, F) => [...new Set(F.filter(f => f.ort === id).map(f => (f.weg ? f.szene + ':' + f.weg : f.szene)))]; // prettier-ignore
  function szenen(id, F) {
    const O = FHALLE.ORT[id],
      S = szenenNamen(id, F)
        .map(k => O.szenen[k])
        .filter(Boolean);
    return S.length ? S : [Object.values(O.szenen)[0]];
  }
  const orteVon = F => [...new Set(F.map(f => f.ort).filter(id => FHALLE.ORT[id]))];
  function moebel(W, st, F) {
    W = W_(W);
    const L = lageVon(W, st),
      wand = flaechen(W),
      // the floor that is taken: furniture of every place, the floor its people need, the gates
      M = [],
      frei = [];
    for (const id of orteVon(F)) {
      const p = L[id];
      if (!p) continue;
      for (const S of szenen(id, F)) {
        for (const r of S.moebel) M.push(lege(r, p, p[2]));
        for (const r of S.frei) frei.push(lege(r, p, p[2]));
        // (V52: and where its cart waits, at the gluing place the large one for the panels)
        if (S.wagen) {
          const [x, y, az] = S.wagen,
            [hx, hy] = id === 'platten' || id === 'leim' ? [0.4, 0.66] : [0.3, 0.55];
          frei.push(lege(az % 180 === 90 ? [x - hy, x + hy, y - hx, y + hx] : [x - hx, x + hx, y - hy, y + hy], p, p[2])); // prettier-ignore
        }
      }
    }
    for (const k of ['trocken', 'schrank', 'ofen']) if (L[k]) M.push(lege(FUSS[k], L[k], L[k][2]));
    // (V50: a machine of today that no board of this story needs stands there all the same)
    for (const k of ['trommel', 'kreis'])
      if (L[k] && !F.some(f => f.ort === k)) for (const r of szenen(k, [])[0].moebel) M.push(lege(r, L[k], L[k][2]));
    for (const b of W.bau)
      if (b.o.sv === 'tor') {
        const [p, q] = torFeld(b.o);
        frei.push(lege([p - 0.1, q + 0.1, b.o.d / 2 - 1.2, b.o.d / 2 + 1.2], b.m, b.w));
      }
    frei.push(lege([-1.25, 1.25, 0.8, 3.1], W.garage, W.garage[2]));
    const out = [];
    for (const [d, b, t, z, bei, , text, quer = 0] of STUECKE) {
      const p = L[bei];
      if (!p) continue;
      let best = null;
      // the stove and the cupboard have their place, the rest looks for one
      if (bei === 'ofen' && d === 'holzofen')
        best = { x: p[0], y: p[1], w: p[2], r: lege([-b / 2, b / 2, -t / 2, t / 2], p, p[2]) };
      else if (bei === 'schrank')
        best = { x: p[0], y: p[1], w: p[2], r: lege([-b / 2, b / 2, -t / 2, t / 2], p, p[2]) };
      else
        for (const [x0, y0, x1, y1, w] of wand) {
          const l = hypot(x1 - x0, y1 - y0);
          for (let s = b / 2 + 0.05; s <= l - b / 2 - 0.05; s += 0.1) {
            const x = x0 + ((x1 - x0) * s) / l + sin(w * D2R) * (t / 2 + 0.02),
              y = y0 + ((y1 - y0) * s) / l + cos(w * D2R) * (t / 2 + 0.02),
              r = lege([-b / 2, b / 2, -t / 2, t / 2], [x, y], w),
              a = abst(r, p);
            if (best && a >= best.a) continue;
            // what hangs may hang over a table, what stands wants its own floor
            const eng = z > 0.5 ? out.some(q => q.z > 0.5 && trifft(q.r, r, 0.1)) : M.some(q => trifft(q, r, 0.04)) || frei.some(q => trifft(q, r)) || out.some(q => q.z < 0.5 && trifft(q.r, r, 0.05)); // prettier-ignore
            if (!eng) best = { x, y, w, r, a };
          }
        }
      if (!best) continue;
      out.push({ d, x: r2(best.x), y: r2(best.y), w: (best.w + quer) % 360, z, r: best.r, text, bei });
    }
    return out;
  }
  // ---------------------------------------------------------------- warm in winter ----------------------------------------------------------------
  // V52 (Falko, 27.12.2026: „… luftoffen, wodurch die warme Luft des Werkstattofens verfliegen würde“): tight it is since V51 – and how far does the little stove reach? The room it stands in
  // loses so many watts for every degree: boards of 20 mm 3.1 W/m²K (1 / (0.17 + 0.02 / 0.13)), the bare sheets of the garage 5.9; with 6 cm of mineral wool or wood fibre 0.5. The air
  // changes once an hour, insulated half as often (assumed). OFEN: what such a stove gives, 6 kW (assumed)
  const OFEN = 6000;
  function waerme(W, st) {
    W = W_(W);
    const o = lageVon(W, st).ofen;
    if (!o) return null;
    const b = W.bau.find(q => (r => o[0] > r[0] && o[0] < r[1] && o[1] > r[2] && o[1] < r[3])(lege([-q.o.w / 2, q.o.w / 2, -q.o.d / 2, q.o.d / 2], q.m, q.w))), // prettier-ignore
      [w, d, h, u] = b ? [b.o.w, b.o.d, b.o.h, 3.1] : [4, 4, 2.2, 5.9],
      m2 = 2 * (w + d) * h + w * d,
      luft = w * d * h * 0.34,
      wk = m2 * u + luft,
      wkD = m2 * 0.5 + luft / 2;
    // (6 cm between the studs, a foil and thin boards before it: 9 to 14 € a square metre, estimated)
    return { raum: b ? 'Halle' : 'Garage', m2: round(m2), wk: round(wk), grad: round(OFEN / wk), gradD: round(OFEN / wkD), eur: [round((m2 * 9) / 50) * 50, round((m2 * 14) / 50) * 50] }; // prettier-ignore
  }
  // ---------------------------------------------------------------- what a goal takes ----------------------------------------------------------------
  function ziel(minuten, bretter, leute = 2) {
    const h = (minuten * bretter) / 60;
    return { stunden: round(h), tage: ceil(h / 8 / max(1, leute) - 1e-9) };
  }
  return { LISTE, STUFEN, HEUTE, GARAGE, waerme, seiten, pfosten, mit, finde: id => BY.get(id) || null, stufe: id => (id === 'eigen' ? EIGEN : SBY.get(id) || STUFEN[0]), geht, lageVon, unterstand, waende, raeume, umriss, durch, maeher, torFeld, plan, sachen, szenen, szenenNamen, moebel, flaechen, ziel, lege }; // prettier-ignore
})();
